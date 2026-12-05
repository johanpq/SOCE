package br.com.soce.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record ResultadoPartidaRequest(
        @NotNull @PositiveOrZero Integer golsMandante,
        @NotNull @PositiveOrZero Integer golsVisitante) {
}
