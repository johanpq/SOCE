package br.com.soce.service;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.soce.dto.ClassificacaoResponse;
import br.com.soce.dto.ResultadoFinalResponse;
import br.com.soce.exception.AcessoNegadoException;
import br.com.soce.exception.RegraNegocioException;
import br.com.soce.exception.RecursoNaoEncontradoException;
import br.com.soce.model.Classificacao;
import br.com.soce.model.Competicao;
import br.com.soce.model.Partida;
import br.com.soce.model.Participante;
import br.com.soce.model.Resultado;
import br.com.soce.model.StatusCompeticao;
import br.com.soce.model.StatusPartida;
import br.com.soce.model.TipoCompeticao;
import br.com.soce.model.TipoUsuario;
import br.com.soce.model.Usuario;
import br.com.soce.repository.ClassificacaoRepository;
import br.com.soce.repository.CompeticaoRepository;
import br.com.soce.repository.PartidaRepository;
import br.com.soce.repository.UsuarioRepository;

@Service
@Transactional
public class ClassificacaoService {

    private static final Comparator<Classificacao> ORDENACAO = Comparator
            .comparing(Classificacao::getPontos, Comparator.nullsFirst(Comparator.reverseOrder()))
            .thenComparing(Classificacao::getVitorias, Comparator.reverseOrder())
            .thenComparing(Classificacao::getSaldoGols, Comparator.reverseOrder())
            .thenComparing(Classificacao::getGolsPro, Comparator.reverseOrder())
            .thenComparing(classificacao -> classificacao.getParticipante().getNome());

    private final ClassificacaoRepository classificacaoRepository;
    private final CompeticaoRepository competicaoRepository;
    private final PartidaRepository partidaRepository;
    private final UsuarioRepository usuarioRepository;

    public ClassificacaoService(
            ClassificacaoRepository classificacaoRepository,
            CompeticaoRepository competicaoRepository,
            PartidaRepository partidaRepository,
            UsuarioRepository usuarioRepository) {
        this.classificacaoRepository = classificacaoRepository;
        this.competicaoRepository = competicaoRepository;
        this.partidaRepository = partidaRepository;
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional(readOnly = true)
    public List<ClassificacaoResponse> listar(Long competicaoId) {
        carregarCompeticao(competicaoId);
        return classificacoesOrdenadas(competicaoId);
    }

    public ResultadoFinalResponse finalizar(Long competicaoId, Long usuarioId) {
        Competicao competicao = carregarCompeticao(competicaoId);
        verificarPermissao(competicao, carregarUsuario(usuarioId));
        if (competicao.getStatus() != StatusCompeticao.EM_ANDAMENTO) {
            throw new RegraNegocioException("A competição não está em andamento");
        }
        List<Partida> partidas = partidaRepository.findByCompeticaoIdOrderByRodadaAscIdAsc(competicaoId);
        if (partidas.isEmpty() || partidas.stream()
                .anyMatch(partida -> partida.getStatus() != StatusPartida.FINALIZADA)) {
            throw new RegraNegocioException("Todas as partidas devem estar finalizadas");
        }
        List<ClassificacaoResponse> classificacao = classificacoesOrdenadas(competicaoId);
        if (classificacao.isEmpty()) {
            throw new RegraNegocioException("A classificação final não está disponível");
        }

        Participante participanteCampeao;
        if (competicao.getTipo() == TipoCompeticao.CHAVEAMENTO) {
            Partida finalPartida = partidas.stream()
                .max(Comparator.comparing(Partida::getRodada))
                .orElseThrow(() -> new RegraNegocioException("A final do chaveamento não foi gerada"));
            participanteCampeao = finalPartida.getGolsMandante() > finalPartida.getGolsVisitante()
                ? finalPartida.getMandante()
                : finalPartida.getVisitante();
        } else {
            participanteCampeao = classificacaoRepository.findByCompeticaoId(competicaoId).stream()
                .filter(item -> item.getParticipante() != null
                    && item.getParticipante().getId().equals(classificacao.get(0).participanteId()))
                .map(Classificacao::getParticipante)
                .findFirst()
                .orElseThrow(() -> new RegraNegocioException("O campeão não está na classificação"));
        }
        if (participanteCampeao == null) {
            throw new RegraNegocioException("O campeão não está definido");
        }
        Resultado resultado = new Resultado();
        resultado.setVencedores(List.of(participanteCampeao));
        competicao.setResultado(resultado);
        competicao.setStatus(StatusCompeticao.ENCERRADA);
        competicaoRepository.save(competicao);
        return new ResultadoFinalResponse(
                competicao.getId(),
                participanteCampeao.getId(),
                participanteCampeao.getNome(),
                classificacao);
    }

    @Transactional(readOnly = true)
    public ResultadoFinalResponse buscarResultadoFinal(Long competicaoId) {
        Competicao competicao = carregarCompeticao(competicaoId);
        Resultado resultado = competicao.getResultado();
        if (resultado == null || resultado.getVencedores().isEmpty()) {
            throw new RecursoNaoEncontradoException("Resultado final não encontrado");
        }
        Participante campeao = resultado.getVencedores().get(0);
        return new ResultadoFinalResponse(
                competicao.getId(),
                campeao.getId(),
                campeao.getNome(),
                classificacoesOrdenadas(competicaoId));
    }

    private List<ClassificacaoResponse> classificacoesOrdenadas(Long competicaoId) {
        List<Classificacao> classificacoes = classificacaoRepository.findByCompeticaoId(competicaoId).stream()
                .filter(classificacao -> classificacao.getParticipante() != null)
                .sorted(ORDENACAO)
                .toList();
        return java.util.stream.IntStream.range(0, classificacoes.size())
                .mapToObj(index -> ClassificacaoResponse.de(index + 1, classificacoes.get(index)))
                .toList();
    }

    private Competicao carregarCompeticao(Long id) {
        return competicaoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Competição não encontrada: " + id));
    }

    private Usuario carregarUsuario(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new AcessoNegadoException("Usuário autenticado não encontrado"));
    }

    private void verificarPermissao(Competicao competicao, Usuario usuario) {
        Long organizadorId = competicao.getOrganizador() == null
                ? null
                : competicao.getOrganizador().getId();
        if (!usuario.getId().equals(organizadorId) && usuario.getTipoUsuario() != TipoUsuario.ADMIN) {
            throw new AcessoNegadoException("Você não tem permissão para gerenciar esta competição");
        }
    }
}
