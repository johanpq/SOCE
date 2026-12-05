package br.com.soce.dto;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record EquipeRequest(
        @NotBlank @Size(max = 255) String nome,
        @NotNull List<@NotNull Long> atletaIds) {
}
