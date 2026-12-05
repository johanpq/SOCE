package br.com.soce.service;

import java.util.Locale;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.soce.dto.LoginRequest;
import br.com.soce.dto.RegistroRequest;
import br.com.soce.dto.TokenResponse;
import br.com.soce.exception.ConflitoException;
import br.com.soce.model.TipoUsuario;
import br.com.soce.model.Usuario;
import br.com.soce.repository.UsuarioRepository;

@Service
public class AutenticacaoService {

    private static final String CREDENCIAIS_INVALIDAS = "Credenciais inválidas";

    private final UsuarioRepository usuarioRepository;
    private final JwtService jwtService;

    public AutenticacaoService(UsuarioRepository usuarioRepository, JwtService jwtService) {
        this.usuarioRepository = usuarioRepository;
        this.jwtService = jwtService;
    }

    @Transactional
    public TokenResponse registrar(RegistroRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String cpf = request.cpf().trim();
        if (usuarioRepository.existsByEmailIgnoreCase(email) || usuarioRepository.existsByCpf(cpf)) {
            throw new ConflitoException("Email ou CPF já cadastrado");
        }

        Usuario usuario = new Usuario(request.nome().trim(), email, cpf, request.senha(), TipoUsuario.USER);
        try {
            usuarioRepository.saveAndFlush(usuario);
        } catch (DataIntegrityViolationException exception) {
            throw new ConflitoException("Email ou CPF já cadastrado");
        }
        return jwtService.emitir(usuario);
    }

    @Transactional(readOnly = true)
    public TokenResponse autenticar(LoginRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(email)
                .filter(Usuario::isAtivo)
                .filter(candidato -> candidato.verificarSenha(request.senha()))
                .orElseThrow(() -> new BadCredentialsException(CREDENCIAIS_INVALIDAS));
        return jwtService.emitir(usuario);
    }
}