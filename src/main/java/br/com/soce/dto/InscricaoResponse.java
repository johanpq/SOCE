package br.com.soce.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Stream;

import br.com.soce.model.Competicao;
import br.com.soce.model.Equipe;
import br.com.soce.model.Inscricao;
import br.com.soce.model.Modalidade;
import br.com.soce.model.Pagamento;
import br.com.soce.model.Participante;
import br.com.soce.model.StatusInscricao;
import br.com.soce.model.Usuario;

public record InscricaoResponse(
        Long id,
        Long competicaoId,
        String competicaoNome,
        Long participanteId,
        String participanteNome,
        Modalidade modalidade,
        BigDecimal valor,
        StatusInscricao status,
        LocalDateTime dataInicio,
        LocalDateTime dataFinalizacao,
        List<AtletaResponse> atletas,
        PagamentoResponse pagamento) {

    public static InscricaoResponse de(Inscricao inscricao, Pagamento pagamento) {
        Competicao competicao = inscricao.getCompeticao();
        Participante participante = inscricao.getParticipante();
        List<AtletaResponse> atletas = inscricao.getAtletasInscritos().stream()
                .flatMap(InscricaoResponse::atletas)
                .distinct()
                .toList();
        return new InscricaoResponse(
                inscricao.getId(),
                competicao.getId(),
                competicao.getNome(),
                participante == null ? null : participante.getId(),
                participante == null ? null : participante.getNome(),
                competicao.getModalidade(),
                inscricao.getValor(),
                inscricao.getStatus(),
                inscricao.getDataInicio(),
                inscricao.getDataFinalizacao(),
                atletas,
                PagamentoResponse.de(pagamento));
    }

    private static Stream<AtletaResponse> atletas(Participante participante) {
        if (participante instanceof Usuario usuario) {
            return Stream.of(AtletaResponse.de(usuario));
        }
        if (participante instanceof Equipe equipe) {
            return equipe.getAtletas().stream().map(AtletaResponse::de);
        }
        return Stream.empty();
    }
}
