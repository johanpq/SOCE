package br.com.soce.dto;

import jakarta.validation.constraints.NotNull;

public record InscricaoRequest(
        @NotNull Long competicaoId,
        Long equipeId) {
}
