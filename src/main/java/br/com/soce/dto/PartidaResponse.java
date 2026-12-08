package br.com.soce.dto;

import br.com.soce.model.Partida;
import br.com.soce.model.StatusPartida;

public record PartidaResponse(
        Long id,
        Integer rodada,
        Long mandanteId,
        String mandanteNome,
        Long visitanteId,
        String visitanteNome,
        Integer golsMandante,
        Integer golsVisitante,
        StatusPartida status) {

    public static PartidaResponse de(Partida partida) {
        return new PartidaResponse(
                partida.getId(),
                partida.getRodada(),
                partida.getMandante() == null ? null : partida.getMandante().getId(),
                partida.getMandante() == null ? null : partida.getMandante().getNome(),
                partida.getVisitante() == null ? null : partida.getVisitante().getId(),
                partida.getVisitante() == null ? null : partida.getVisitante().getNome(),
                partida.getGolsMandante(),
                partida.getGolsVisitante(),
                partida.getStatus());
    }
}
