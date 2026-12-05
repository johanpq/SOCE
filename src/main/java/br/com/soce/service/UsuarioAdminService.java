package br.com.soce.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.soce.exception.RecursoNaoEncontradoException;
import br.com.soce.model.Usuario;
import br.com.soce.repository.UsuarioRepository;

@Service
public class UsuarioAdminService {

    private final UsuarioRepository usuarioRepository;

    public UsuarioAdminService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional(readOnly = true)
    public List<Usuario> listar() {
        return usuarioRepository.findAll();
    }

    @Transactional
    public Usuario atualizarStatus(Long id, boolean ativo) {
        Usuario usuario = buscar(id);
        usuario.setAtivo(ativo);
        return usuarioRepository.save(usuario);
    }

    @Transactional
    public void excluir(Long id) {
        Usuario usuario = buscar(id);
        usuarioRepository.removerComoOrganizador(id);
        usuarioRepository.removerAssociacoesCompeticoes(id);
        usuarioRepository.removerAssociacoesEquipes(id);
        usuarioRepository.removerProprietarioEquipes(id);
        usuarioRepository.removerAssociacoesInscricoes(id);
        usuarioRepository.removerAssociacoesClassificacoes(id);
        usuarioRepository.removerAssociacoesResultados(id);
        usuarioRepository.delete(usuario);
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado: " + id));
    }
}
