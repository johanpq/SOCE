package br.com.soce.dto;

import jakarta.validation.constraints.NotNull;

public record AtualizarStatusUsuarioRequest(@NotNull Boolean ativo) {
}
