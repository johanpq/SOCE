package br.com.soce.service;

import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.soce.dto.EquipeRequest;
import br.com.soce.exception.AcessoNegadoException;
import br.com.soce.exception.RegraNegocioException;
import br.com.soce.exception.RecursoNaoEncontradoException;
import br.com.soce.model.Equipe;
import br.com.soce.model.Usuario;
import br.com.soce.repository.EquipeRepository;
import br.com.soce.repository.UsuarioRepository;

@Service
public class EquipeService {

    private final EquipeRepository equipeRepository;
    private final UsuarioRepository usuarioRepository;

    public EquipeService(EquipeRepository equipeRepository, UsuarioRepository usuarioRepository) {
        this.equipeRepository = equipeRepository;
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional
    public Equipe criar(EquipeRequest request, Long proprietarioId) {
        if (request.atletaIds().isEmpty()) {
            throw new RegraNegocioException("A equipe deve ter pelo menos um atleta");
        }

        Usuario proprietario = carregarUsuario(proprietarioId);
        Equipe equipe = new Equipe(request.nome().trim());
        equipe.setProprietario(proprietario);
        substituirAtletas(equipe, request.atletaIds());
        return equipeRepository.save(equipe);
    }

    @Transactional(readOnly = true)
    public List<Equipe> listar(Long proprietarioId) {
        return equipeRepository.findAllByProprietarioId(proprietarioId);
    }

    @Transactional(readOnly = true)
    public Equipe buscar(Long id, Long proprietarioId) {
        return verificarPropriedade(carregarEquipe(id), proprietarioId);
    }

    @Transactional
    public Equipe atualizar(Long id, EquipeRequest request, Long proprietarioId) {
        Equipe equipe = verificarPropriedade(carregarEquipe(id), proprietarioId);
        equipe.setNome(request.nome().trim());
        substituirAtletas(equipe, request.atletaIds());
        return equipeRepository.save(equipe);
    }

    @Transactional
    public void excluir(Long id, Long proprietarioId) {
        Equipe equipe = verificarPropriedade(carregarEquipe(id), proprietarioId);
        equipeRepository.removerAssociacoesInscricoes(id);
        equipeRepository.removerAssociacoesClassificacoes(id);
        equipeRepository.removerAssociacoesResultados(id);
        equipeRepository.delete(equipe);
    }

    private Usuario carregarUsuario(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new AcessoNegadoException("Usuário autenticado não encontrado"));
    }

    private Equipe carregarEquipe(Long id) {
        return equipeRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Equipe não encontrada: " + id));
    }

    private Equipe verificarPropriedade(Equipe equipe, Long proprietarioId) {
        Long idDono = equipe.getProprietario() == null ? null : equipe.getProprietario().getId();
        if (idDono == null || !idDono.equals(proprietarioId)) {
            throw new AcessoNegadoException("Você não tem permissão para gerenciar esta equipe");
        }
        return equipe;
    }

    private void substituirAtletas(Equipe equipe, List<Long> atletaIds) {
        Set<Long> idsUnicos = new LinkedHashSet<>(atletaIds);
        if (idsUnicos.size() != atletaIds.size()) {
            throw new RegraNegocioException("A lista de atletas não pode conter IDs duplicados");
        }

        Map<Long, Usuario> atletasEncontrados = new HashMap<>();
        usuarioRepository.findAllById(atletaIds)
                .forEach(atleta -> atletasEncontrados.put(atleta.getId(), atleta));
        if (atletasEncontrados.size() != idsUnicos.size()) {
            List<Long> ausentes = atletaIds.stream()
                    .filter(atletaId -> !atletasEncontrados.containsKey(atletaId))
                    .toList();
            throw new RecursoNaoEncontradoException("Atleta(s) não encontrado(s): " + ausentes);
        }

        equipe.getAtletas().stream()
                .filter(atleta -> !idsUnicos.contains(atleta.getId()))
                .toList()
                .forEach(equipe::removerAtleta);

        for (Long atletaId : atletaIds) {
            equipe.adicionarAtleta(atletasEncontrados.get(atletaId));
        }
    }
}
