package br.com.soce.dto;

import java.math.BigDecimal;

import br.com.soce.model.Competicao;
import br.com.soce.model.Modalidade;
import br.com.soce.model.StatusCompeticao;
import br.com.soce.model.TipoCompeticao;

public record CompeticaoResponse(
        Long id,
        String nome,
        String descricao,
        TipoCompeticao tipo,
        Modalidade modalidade,
        Integer quantidadeMembros,
        BigDecimal taxa,
        StatusCompeticao status,
        Long organizadorId) {

    public static CompeticaoResponse de(Competicao competicao) {
        Long organizadorId = competicao.getOrganizador() == null
                ? null
                : competicao.getOrganizador().getId();
        return new CompeticaoResponse(
                competicao.getId(),
                competicao.getNome(),
                competicao.getDescricao(),
                competicao.getTipo(),
                competicao.getModalidade(),
                competicao.getQuantidadeMembros(),
                competicao.getTaxa(),
                competicao.getStatus(),
                organizadorId);
    }
}
