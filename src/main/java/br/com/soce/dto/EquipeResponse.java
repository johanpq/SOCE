package br.com.soce.dto;

import java.util.List;

import br.com.soce.model.Equipe;

public record EquipeResponse(Long id, String nome, List<AtletaResponse> atletas) {

    public static EquipeResponse de(Equipe equipe) {
        return new EquipeResponse(
                equipe.getId(),
                equipe.getNome(),
                equipe.getAtletas().stream().map(AtletaResponse::de).toList());
    }
}
