package br.com.soce.service;

import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.soce.dto.InscricaoRequest;
import br.com.soce.dto.InscricaoResponse;
import br.com.soce.dto.AtletaResponse;
import br.com.soce.dto.PagamentoRequest;
import br.com.soce.exception.AcessoNegadoException;
import br.com.soce.exception.ConflitoException;
import br.com.soce.exception.RegraNegocioException;
import br.com.soce.exception.RecursoNaoEncontradoException;
import br.com.soce.model.Competicao;
import br.com.soce.model.Equipe;
import br.com.soce.model.Inscricao;
import br.com.soce.model.Modalidade;
import br.com.soce.model.Pagamento;
import br.com.soce.model.Participante;
import br.com.soce.model.StatusCompeticao;
import br.com.soce.model.StatusInscricao;
import br.com.soce.model.TipoUsuario;
import br.com.soce.model.Usuario;
import br.com.soce.repository.CompeticaoRepository;
import br.com.soce.repository.EquipeRepository;
import br.com.soce.repository.InscricaoRepository;
import br.com.soce.repository.PagamentoRepository;
import br.com.soce.repository.UsuarioRepository;

@Service
@Transactional
public class InscricaoService {

    private final InscricaoRepository inscricaoRepository;
    private final PagamentoRepository pagamentoRepository;
    private final CompeticaoRepository competicaoRepository;
    private final UsuarioRepository usuarioRepository;
    private final EquipeRepository equipeRepository;

    public InscricaoService(
            InscricaoRepository inscricaoRepository,
            PagamentoRepository pagamentoRepository,
            CompeticaoRepository competicaoRepository,
            UsuarioRepository usuarioRepository,
            EquipeRepository equipeRepository) {
        this.inscricaoRepository = inscricaoRepository;
        this.pagamentoRepository = pagamentoRepository;
        this.competicaoRepository = competicaoRepository;
        this.usuarioRepository = usuarioRepository;
        this.equipeRepository = equipeRepository;
    }

    public InscricaoResponse criar(InscricaoRequest req, Long usuarioId) {
        Usuario usuario = carregarUsuario(usuarioId);
        Competicao competicao = carregarCompeticao(req.competicaoId());
        validarCompeticaoAberta(competicao);

        Participante participante;
        List<Usuario> atletas;
        if (competicao.getModalidade() == Modalidade.INDIVIDUAL) {
            if (req.equipeId() != null) {
                throw new RegraNegocioException("Inscrições individuais não aceitam equipe");
            }
            participante = usuario;
            atletas = List.of(usuario);
        } else {
            if (req.equipeId() == null) {
                throw new RegraNegocioException("É obrigatório informar uma equipe para esta competição");
            }
            Equipe equipe = equipeRepository.findById(req.equipeId())
                    .orElseThrow(() -> new RecursoNaoEncontradoException(
                            "Equipe não encontrada: " + req.equipeId()));
            validarPermissaoEquipe(equipe, usuario);
            int atual = equipe.getAtletas().size();
            if (competicao.getQuantidadeMembros() == null
                    || atual != competicao.getQuantidadeMembros()) {
                throw new RegraNegocioException(
                        "A equipe deve ter exatamente " + competicao.getQuantidadeMembros()
                                + " atletas; atualmente tem " + atual);
            }
            participante = equipe;
            atletas = equipe.getAtletas();
        }

        List<Long> atletaIds = atletas.stream().map(Usuario::getId).toList();
        if (inscricaoRepository.existeAtletaInscrito(competicao.getId(), atletaIds)) {
            throw new ConflitoException("Um ou mais atletas já estão inscritos nesta competição");
        }

        Inscricao inscricao = new Inscricao(competicao.getTaxa(), LocalDateTime.now(), true);
        boolean gratuita = competicao.getTaxa().signum() == 0;
        inscricao.setStatus(gratuita ? StatusInscricao.CONFIRMADA : StatusInscricao.PENDENTE_PAGAMENTO);
        if (gratuita) {
            inscricao.setDataFinalizacao(LocalDateTime.now());
        }
        inscricao.setCompeticao(competicao);
        inscricao.setParticipante(participante);
        inscricao.setAtletasInscritos(new ArrayList<>(atletas));
        return resposta(inscricaoRepository.save(inscricao), null);
    }

    public InscricaoResponse pagar(Long inscricaoId, PagamentoRequest req, Long usuarioId) {
        Inscricao inscricao = carregarInscricao(inscricaoId);
        Usuario usuario = carregarUsuario(usuarioId);
        validarResponsavel(inscricao, usuario);
        if (inscricao.getStatus() != StatusInscricao.PENDENTE_PAGAMENTO) {
            throw new RegraNegocioException("A inscrição não está pendente de pagamento");
        }
        validarCompeticaoAberta(inscricao.getCompeticao());

        Pagamento pagamento = pagamentoRepository.save(
                new Pagamento(inscricao, inscricao.getValor(), req.metodo()));
        inscricao.setStatus(StatusInscricao.CONFIRMADA);
        inscricao.setDataFinalizacao(LocalDateTime.now());
        Inscricao salva = inscricaoRepository.save(inscricao);
        return resposta(salva, pagamento);
    }

    public InscricaoResponse cancelar(Long inscricaoId, Long usuarioId) {
        Inscricao inscricao = carregarInscricao(inscricaoId);
        Usuario usuario = carregarUsuario(usuarioId);
        validarResponsavel(inscricao, usuario);
        if (inscricao.getStatus() != StatusInscricao.PENDENTE_PAGAMENTO) {
            throw new RegraNegocioException("Somente inscrições pendentes podem ser canceladas");
        }

        inscricao.setStatus(StatusInscricao.CANCELADA);
        inscricao.setAtivo(false);
        inscricao.setDataFinalizacao(LocalDateTime.now());
        return resposta(inscricaoRepository.save(inscricao), pagamento(inscricao.getId()).orElse(null));
    }

    @Transactional(readOnly = true)
    public List<InscricaoResponse> listarMinhas(Long usuarioId) {
        return inscricaoRepository.findInscricoesDoAtleta(usuarioId).stream()
                .map(inscricao -> resposta(inscricao, pagamento(inscricao.getId()).orElse(null)))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AtletaResponse> listarParticipantesConfirmados(Long competicaoId) {
        carregarCompeticao(competicaoId);
        return inscricaoRepository.findParticipantesConfirmados(competicaoId).stream()
                .flatMap(participante -> {
                    if (participante instanceof Usuario atleta) {
                        return Stream.of(AtletaResponse.de(atleta));
                    }
                    if (participante instanceof Equipe equipe) {
                        return equipe.getAtletas().stream().map(AtletaResponse::de);
                    }
                    return Stream.empty();
                })
                .distinct()
                .sorted(java.util.Comparator.comparing(AtletaResponse::nome))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<InscricaoResponse> listarPorCompeticao(Long competicaoId, Long usuarioId) {
        Competicao competicao = carregarCompeticao(competicaoId);
        Usuario usuario = carregarUsuario(usuarioId);
        Long organizadorId = competicao.getOrganizador() == null
                ? null
                : competicao.getOrganizador().getId();
        if (!ehAdmin(usuario) && !usuario.getId().equals(organizadorId)) {
            throw new AcessoNegadoException("Você não tem permissão para listar as inscrições");
        }
        return inscricaoRepository.findByCompeticaoIdOrderByDataInicioDesc(competicaoId).stream()
                .map(inscricao -> resposta(inscricao, pagamento(inscricao.getId()).orElse(null)))
                .toList();
    }

    private Inscricao carregarInscricao(Long id) {
        return inscricaoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Inscrição não encontrada: " + id));
    }

    private Competicao carregarCompeticao(Long id) {
        return competicaoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Competição não encontrada: " + id));
    }

    private Usuario carregarUsuario(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado: " + id));
    }

    private void validarCompeticaoAberta(Competicao competicao) {
        if (competicao.getStatus() != StatusCompeticao.ABERTA) {
            throw new RegraNegocioException("A competição não está aberta");
        }
        if (competicao.getDataFim() != null && competicao.getDataFim().isBefore(LocalDate.now())) {
            throw new RegraNegocioException("O prazo de inscrição desta competição terminou");
        }
    }

    private void validarPermissaoEquipe(Equipe equipe, Usuario usuario) {
        Long proprietarioId = equipe.getProprietario() == null
                ? null
                : equipe.getProprietario().getId();
        if (!ehAdmin(usuario) && !usuario.getId().equals(proprietarioId)) {
            throw new AcessoNegadoException("Você não tem permissão para inscrever esta equipe");
        }
    }

    private void validarResponsavel(Inscricao inscricao, Usuario usuario) {
        Participante participante = inscricao.getParticipante();
        boolean responsavel = participante instanceof Usuario atleta
                && atleta.getId().equals(usuario.getId());
        if (participante instanceof Equipe equipe) {
            Long proprietarioId = equipe.getProprietario() == null
                    ? null
                    : equipe.getProprietario().getId();
            responsavel = usuario.getId().equals(proprietarioId);
        }
        if (!ehAdmin(usuario) && !responsavel) {
            throw new AcessoNegadoException("Você não tem permissão para gerenciar esta inscrição");
        }
    }

    private boolean ehAdmin(Usuario usuario) {
        return usuario.getTipoUsuario() == TipoUsuario.ADMIN;
    }

    private Optional<Pagamento> pagamento(Long inscricaoId) {
        return pagamentoRepository.findByInscricaoId(inscricaoId);
    }

    private InscricaoResponse resposta(Inscricao inscricao, Pagamento pagamento) {
        return InscricaoResponse.de(inscricao, pagamento);
    }
}
