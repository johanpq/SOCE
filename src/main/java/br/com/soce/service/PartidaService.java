package br.com.soce.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.soce.dto.PartidaResponse;
import br.com.soce.dto.ResultadoPartidaRequest;
import br.com.soce.exception.AcessoNegadoException;
import br.com.soce.exception.ConflitoException;
import br.com.soce.exception.RegraNegocioException;
import br.com.soce.exception.RecursoNaoEncontradoException;
import br.com.soce.model.Classificacao;
import br.com.soce.model.Competicao;
import br.com.soce.model.Participante;
import br.com.soce.model.Partida;
import br.com.soce.model.StatusCompeticao;
import br.com.soce.model.StatusPartida;
import br.com.soce.model.TipoCompeticao;
import br.com.soce.model.TipoUsuario;
import br.com.soce.model.Usuario;
import br.com.soce.repository.CompeticaoRepository;
import br.com.soce.repository.InscricaoRepository;
import br.com.soce.repository.PartidaRepository;
import br.com.soce.repository.UsuarioRepository;

@Service
@Transactional
public class PartidaService {

    private final PartidaRepository partidaRepository;
    private final InscricaoRepository inscricaoRepository;
    private final CompeticaoRepository competicaoRepository;
    private final UsuarioRepository usuarioRepository;

    public PartidaService(
            PartidaRepository partidaRepository,
            InscricaoRepository inscricaoRepository,
            CompeticaoRepository competicaoRepository,
            UsuarioRepository usuarioRepository) {
        this.partidaRepository = partidaRepository;
        this.inscricaoRepository = inscricaoRepository;
        this.competicaoRepository = competicaoRepository;
        this.usuarioRepository = usuarioRepository;
    }

    public List<PartidaResponse> gerar(Long competicaoId, Long usuarioId) {
        Competicao competicao = carregarCompeticao(competicaoId);
        verificarPermissao(competicao, carregarUsuario(usuarioId));
        validarCompeticaoEmAndamento(competicao);

        List<Participante> participantes = inscricaoRepository
                .findParticipantesConfirmados(competicaoId).stream()
                .sorted(Comparator.comparing(Participante::getId))
                .toList();
        if (participantes.size() < 2) {
            throw new RegraNegocioException("São necessários pelo menos 2 participantes confirmados");
        }
        if (partidaRepository.existsByCompeticaoId(competicaoId)) {
            throw new ConflitoException("As partidas desta competição já foram geradas");
        }

        List<Partida> partidas = competicao.getTipo() == TipoCompeticao.CHAVEAMENTO
                ? gerarChaveamento(competicao, participantes)
                : gerarPontosCorridos(competicao, participantes);

        for (Participante participante : participantes) {
            Classificacao classificacao = new Classificacao(1, BigDecimal.ZERO, true);
            classificacao.setParticipante(participante);
            classificacao.setAtletas(List.of(participante));
            competicao.adicionarClassificacao(classificacao);
        }
        competicaoRepository.save(competicao);
        return partidaRepository.saveAll(partidas).stream()
                .map(PartidaResponse::de)
                .toList();
    }

    private List<Partida> gerarPontosCorridos(Competicao competicao, List<Participante> participantes) {
        List<Participante> rotacao = new ArrayList<>(participantes);
        if (rotacao.size() % 2 != 0) {
            rotacao.add(null);
        }
        List<Partida> partidas = new ArrayList<>();
        int totalRodadas = rotacao.size() - 1;
        for (int rodada = 0; rodada < totalRodadas; rodada++) {
            for (int indice = 0; indice < rotacao.size() / 2; indice++) {
                Participante primeiro = rotacao.get(indice);
                Participante segundo = rotacao.get(rotacao.size() - 1 - indice);
                if (primeiro == null || segundo == null) {
                    continue;
                }
                Participante mandante = rodada % 2 == 0 ? primeiro : segundo;
                Participante visitante = rodada % 2 == 0 ? segundo : primeiro;
                partidas.add(new Partida(competicao, rodada + 1, mandante, visitante));
            }
            Participante ultimo = rotacao.remove(rotacao.size() - 1);
            rotacao.add(1, ultimo);
        }
        return partidas;
    }

    private List<Partida> gerarChaveamento(Competicao competicao, List<Participante> participantes) {
        int vagas = 1;
        while (vagas < participantes.size()) {
            vagas *= 2;
        }

        List<List<Partida>> rodadas = new ArrayList<>();
        int partidasNaRodada = vagas / 2;
        int numeroRodada = 1;
        while (partidasNaRodada > 0) {
            List<Partida> partidasRodada = new ArrayList<>();
            for (int indice = 0; indice < partidasNaRodada; indice++) {
                partidasRodada.add(new Partida(competicao, numeroRodada, null, null));
            }
            rodadas.add(partidasRodada);
            partidasNaRodada /= 2;
            numeroRodada++;
        }

        List<Partida> primeiraRodada = rodadas.get(0);
        for (int indice = 0; indice < participantes.size(); indice++) {
            Partida partida = primeiraRodada.get(indice / 2);
            if (indice % 2 == 0) {
                partida.setMandante(participantes.get(indice));
            } else {
                partida.setVisitante(participantes.get(indice));
            }
        }
        for (Partida partida : primeiraRodada) {
            if (partida.getMandante() == null || partida.getVisitante() == null) {
                partida.setStatus(StatusPartida.FINALIZADA);
            }
        }
        propagarAvancosAutomaticos(rodadas);
        return rodadas.stream().flatMap(List::stream).toList();
    }

    private void propagarAvancosAutomaticos(List<List<Partida>> rodadas) {
        for (int indiceRodada = 1; indiceRodada < rodadas.size(); indiceRodada++) {
            List<Partida> anterior = rodadas.get(indiceRodada - 1);
            List<Partida> atual = rodadas.get(indiceRodada);
            for (int indice = 0; indice < atual.size(); indice++) {
                Partida primeiroFilho = anterior.get(indice * 2);
                Partida segundoFilho = anterior.get(indice * 2 + 1);
                if (primeiroFilho.getStatus() != StatusPartida.FINALIZADA
                        || segundoFilho.getStatus() != StatusPartida.FINALIZADA) {
                    continue;
                }
                Partida partida = atual.get(indice);
                partida.setMandante(vencedor(primeiroFilho));
                partida.setVisitante(vencedor(segundoFilho));
                if (partida.getMandante() == null || partida.getVisitante() == null) {
                    partida.setStatus(StatusPartida.FINALIZADA);
                }
            }
        }
    }

    private void avancarVencedores(Long competicaoId) {
        List<Partida> partidas = partidaRepository.findByCompeticaoIdOrderByRodadaAscIdAsc(competicaoId);
        Map<Integer, List<Partida>> rodadas = new HashMap<>();
        partidas.forEach(partida -> rodadas.computeIfAbsent(partida.getRodada(), ignorado -> new ArrayList<>())
                .add(partida));
        int totalRodadas = rodadas.keySet().stream().max(Integer::compareTo).orElse(0);
        for (int rodada = 2; rodada <= totalRodadas; rodada++) {
            List<Partida> anterior = rodadas.get(rodada - 1);
            List<Partida> atual = rodadas.get(rodada);
            if (anterior == null || atual == null) {
                continue;
            }
            for (int indice = 0; indice < atual.size(); indice++) {
                Partida primeiroFilho = anterior.get(indice * 2);
                Partida segundoFilho = anterior.get(indice * 2 + 1);
                if (primeiroFilho.getStatus() != StatusPartida.FINALIZADA
                        || segundoFilho.getStatus() != StatusPartida.FINALIZADA) {
                    continue;
                }
                Partida partida = atual.get(indice);
                partida.setMandante(vencedor(primeiroFilho));
                partida.setVisitante(vencedor(segundoFilho));
                if (partida.getMandante() == null || partida.getVisitante() == null) {
                    partida.setStatus(StatusPartida.FINALIZADA);
                }
            }
        }
    }

    private Participante vencedor(Partida partida) {
        if (partida.getGolsMandante() == null || partida.getGolsVisitante() == null) {
            if (partida.getMandante() == null) {
                return partida.getVisitante();
            }
            if (partida.getVisitante() == null) {
                return partida.getMandante();
            }
            return null;
        }
        return partida.getGolsMandante() > partida.getGolsVisitante()
                ? partida.getMandante()
                : partida.getVisitante();
    }

    @Transactional(readOnly = true)
    public List<PartidaResponse> listar(Long competicaoId) {
        carregarCompeticao(competicaoId);
        return partidaRepository.findByCompeticaoIdOrderByRodadaAscIdAsc(competicaoId).stream()
                .map(PartidaResponse::de)
                .toList();
    }

    public PartidaResponse registrarResultado(
            Long competicaoId,
            Long partidaId,
            ResultadoPartidaRequest req,
            Long usuarioId) {
        Competicao competicao = carregarCompeticao(competicaoId);
        verificarPermissao(competicao, carregarUsuario(usuarioId));
        Partida partida = partidaRepository.findByIdAndCompeticaoId(partidaId, competicaoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException(
                        "Partida não encontrada: " + partidaId));
        validarCompeticaoEmAndamento(competicao);
        if (partida.getStatus() == StatusPartida.FINALIZADA
                && competicao.getTipo() == TipoCompeticao.CHAVEAMENTO) {
            throw new RegraNegocioException("Esta partida do chaveamento já foi finalizada");
        }
        if (partida.getMandante() == null || partida.getVisitante() == null) {
            throw new RegraNegocioException("A partida ainda aguarda participantes");
        }
        if (competicao.getTipo() == TipoCompeticao.CHAVEAMENTO
                && req.golsMandante().equals(req.golsVisitante())) {
            throw new RegraNegocioException("Partidas de chaveamento não podem terminar empatadas");
        }

        partida.setGolsMandante(req.golsMandante());
        partida.setGolsVisitante(req.golsVisitante());
        partida.setStatus(StatusPartida.FINALIZADA);
        partida.setDataResultado(LocalDateTime.now());
        Partida salva = partidaRepository.save(partida);
        if (competicao.getTipo() == TipoCompeticao.CHAVEAMENTO) {
            avancarVencedores(competicaoId);
        } else {
            recalcularClassificacao(competicao);
        }
        return PartidaResponse.de(salva);
    }

    private void recalcularClassificacao(Competicao competicao) {
        Map<Long, Classificacao> porParticipante = new HashMap<>();
        for (Classificacao classificacao : competicao.getClassificacoes()) {
            Participante participante = classificacao.getParticipante();
            if (participante != null) {
                porParticipante.put(participante.getId(), classificacao);
            }
            classificacao.setPontos(BigDecimal.ZERO);
            classificacao.setJogos(0);
            classificacao.setVitorias(0);
            classificacao.setEmpates(0);
            classificacao.setDerrotas(0);
            classificacao.setGolsPro(0);
            classificacao.setGolsContra(0);
        }

        for (Partida finalizada : partidaRepository.findByCompeticaoIdOrderByRodadaAscIdAsc(competicao.getId())) {
            if (finalizada.getStatus() != StatusPartida.FINALIZADA) {
                continue;
            }
            if (finalizada.getMandante() == null || finalizada.getVisitante() == null) {
                continue;
            }
            Classificacao mandante = porParticipante.get(finalizada.getMandante().getId());
            Classificacao visitante = porParticipante.get(finalizada.getVisitante().getId());
            if (mandante == null || visitante == null) {
                throw new RegraNegocioException("A classificação dos participantes da partida não foi gerada");
            }
            int golsMandante = Objects.requireNonNull(finalizada.getGolsMandante());
            int golsVisitante = Objects.requireNonNull(finalizada.getGolsVisitante());
            mandante.setJogos(mandante.getJogos() + 1);
            visitante.setJogos(visitante.getJogos() + 1);
            mandante.setGolsPro(mandante.getGolsPro() + golsMandante);
            mandante.setGolsContra(mandante.getGolsContra() + golsVisitante);
            visitante.setGolsPro(visitante.getGolsPro() + golsVisitante);
            visitante.setGolsContra(visitante.getGolsContra() + golsMandante);

            if (golsMandante > golsVisitante) {
                mandante.setVitorias(mandante.getVitorias() + 1);
                visitante.setDerrotas(visitante.getDerrotas() + 1);
                mandante.setPontos(mandante.getPontos().add(BigDecimal.valueOf(3)));
            } else if (golsMandante < golsVisitante) {
                visitante.setVitorias(visitante.getVitorias() + 1);
                mandante.setDerrotas(mandante.getDerrotas() + 1);
                visitante.setPontos(visitante.getPontos().add(BigDecimal.valueOf(3)));
            } else {
                mandante.setEmpates(mandante.getEmpates() + 1);
                visitante.setEmpates(visitante.getEmpates() + 1);
                mandante.setPontos(mandante.getPontos().add(BigDecimal.ONE));
                visitante.setPontos(visitante.getPontos().add(BigDecimal.ONE));
            }
        }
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

    private void validarCompeticaoEmAndamento(Competicao competicao) {
        if (competicao.getStatus() != StatusCompeticao.EM_ANDAMENTO) {
            throw new RegraNegocioException("A competição não está em andamento");
        }
    }
}
