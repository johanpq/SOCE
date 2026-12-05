package br.com.soce.dto;

import br.com.soce.model.Usuario;

public record AtletaResponse(Long id, String nome) {

    public static AtletaResponse de(Usuario atleta) {
        return new AtletaResponse(atleta.getId(), atleta.getNome());
    }
}
