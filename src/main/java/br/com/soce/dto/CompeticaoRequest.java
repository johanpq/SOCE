package br.com.soce.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import br.com.soce.model.Modalidade;
import br.com.soce.model.TipoCompeticao;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record CompeticaoRequest(
        @NotBlank @Size(max = 255) String nome,
        @Size(max = 2000) String descricao,
        LocalDate dataInicio,
        LocalDate dataFim,
        @NotNull TipoCompeticao tipo,
        @NotNull Modalidade modalidade,
        Integer quantidadeMembros,
        @NotNull @PositiveOrZero BigDecimal taxa) {
}
