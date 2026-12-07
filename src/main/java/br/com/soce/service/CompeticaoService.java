package br.com.soce.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.soce.dto.CompeticaoRequest;
import br.com.soce.exception.AcessoNegadoException;
import br.com.soce.exception.RegraNegocioException;
import br.com.soce.exception.RecursoNaoEncontradoException;
import br.com.soce.model.Competicao;
import br.com.soce.model.Modalidade;
import br.com.soce.model.StatusCompeticao;
import br.com.soce.model.TipoUsuario;
import br.com.soce.model.Usuario;
import br.com.soce.repository.CompeticaoRepository;
import br.com.soce.repository.UsuarioRepository;

@Service
public class CompeticaoService {

    private final CompeticaoRepository competicaoRepository;
    private final UsuarioRepository usuarioRepository;

    public CompeticaoService(
            CompeticaoRepository competicaoRepository,
            UsuarioRepository usuarioRepository) {
        this.competicaoRepository = competicaoRepository;
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional
    public Competicao criar(CompeticaoRequest req, Long usuarioId) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new AcessoNegadoException("Usuário não encontrado"));
        Integer quantidadeMembros = validarMembros(req);
        Competicao competicao = new Competicao(req.nome(), req.tipo(), req.modalidade());
        competicao.setOrganizador(usuario);
        competicao.setStatus(StatusCompeticao.ABERTA);
        competicao.setDescricao(req.descricao());
        competicao.setDataInicio(req.dataInicio());
        competicao.setDataFim(req.dataFim());
        competicao.setQuantidadeMembros(quantidadeMembros);
        competicao.setTaxa(req.taxa());
        return competicaoRepository.save(competicao);
    }

    @Transactional(readOnly = true)
    public List<Competicao> listar(StatusCompeticao status) {
        return status == null
                ? competicaoRepository.findAll()
                : competicaoRepository.findByStatus(status);
    }

    @Transactional(readOnly = true)
    public Competicao buscar(Long id) {
        return competicaoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Competição não encontrada: " + id));
    }

    @Transactional
    public Competicao atualizar(Long id, CompeticaoRequest req, Long usuarioId) {
        Competicao competicao = buscar(id);
        Usuario usuario = carregarUsuario(usuarioId);
        verificarPermissao(competicao, usuario);
        if (competicao.getStatus() == StatusCompeticao.ENCERRADA) {
            throw new RegraNegocioException("Não é possível atualizar uma competição encerrada");
        }
        if (req.tipo() != competicao.getTipo()) {
            throw new RegraNegocioException("O tipo da competição não pode ser alterado");
        }
        if (req.modalidade() != competicao.getModalidade() && !competicao.getInscricoes().isEmpty()) {
            throw new RegraNegocioException("Não é possível alterar a modalidade com inscrições existentes");
        }
        Integer quantidadeMembros = validarMembros(req);
        competicao.setNome(req.nome());
        competicao.setDescricao(req.descricao());
        competicao.setDataInicio(req.dataInicio());
        competicao.setDataFim(req.dataFim());
        competicao.setModalidade(req.modalidade());
        competicao.setQuantidadeMembros(quantidadeMembros);
        competicao.setTaxa(req.taxa());
        return competicaoRepository.save(competicao);
    }

    @Transactional
    public void excluir(Long id, Long usuarioId) {
        Competicao competicao = buscar(id);
        verificarPermissao(competicao, carregarUsuario(usuarioId));
        if (competicao.getStatus() != StatusCompeticao.ABERTA || !competicao.getInscricoes().isEmpty()) {
            throw new RegraNegocioException("Só é possível excluir competições abertas e sem inscrições");
        }
        competicaoRepository.delete(competicao);
    }

    @Transactional
    public Competicao iniciar(Long id, Long usuarioId) {
        Competicao competicao = buscar(id);
        verificarPermissao(competicao, carregarUsuario(usuarioId));
        if (competicao.getStatus() != StatusCompeticao.ABERTA) {
            throw new RegraNegocioException("Só é possível iniciar uma competição aberta");
        }
        competicao.setStatus(StatusCompeticao.EM_ANDAMENTO);
        return competicaoRepository.save(competicao);
    }

    @Transactional
    public Competicao encerrar(Long id, Long usuarioId) {
        Competicao competicao = buscar(id);
        verificarPermissao(competicao, carregarUsuario(usuarioId));
        if (competicao.getStatus() != StatusCompeticao.EM_ANDAMENTO) {
            throw new RegraNegocioException("Só é possível encerrar uma competição em andamento");
        }
        competicao.setStatus(StatusCompeticao.ENCERRADA);
        return competicaoRepository.save(competicao);
    }

    private Usuario carregarUsuario(Long usuarioId) {
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new AcessoNegadoException("Usuário não encontrado"));
    }

    private void verificarPermissao(Competicao competicao, Usuario usuario) {
        Long organizadorId = competicao.getOrganizador() == null
                ? null
                : competicao.getOrganizador().getId();
        boolean ehOrganizador = organizadorId != null && organizadorId.equals(usuario.getId());
        if (!ehOrganizador && usuario.getTipoUsuario() != TipoUsuario.ADMIN) {
            throw new AcessoNegadoException("Você não tem permissão para gerenciar esta competição");
        }
    }

    private Integer validarMembros(CompeticaoRequest req) {
        if (req.modalidade() == Modalidade.EQUIPE
                && (req.quantidadeMembros() == null || req.quantidadeMembros() < 2)) {
            throw new RegraNegocioException("Competições em equipe exigem no mínimo 2 membros");
        }
        return req.modalidade() == Modalidade.INDIVIDUAL ? null : req.quantidadeMembros();
    }
}
