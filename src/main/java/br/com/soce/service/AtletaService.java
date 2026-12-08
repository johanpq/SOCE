package br.com.soce.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.soce.model.TipoUsuario;
import br.com.soce.model.Usuario;
import br.com.soce.repository.UsuarioRepository;

@Service
public class AtletaService {

    private final UsuarioRepository usuarioRepository;

    public AtletaService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional(readOnly = true)
    public List<Usuario> listarDisponiveis() {
        return usuarioRepository.findAllByTipoUsuarioAndAtivoTrueOrderByNomeAsc(TipoUsuario.USER);
    }
}
