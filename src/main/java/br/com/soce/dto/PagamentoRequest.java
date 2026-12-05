package br.com.soce.dto;

import br.com.soce.model.MetodoPagamento;
import jakarta.validation.constraints.NotNull;

public record PagamentoRequest(
        @NotNull MetodoPagamento metodo) {
}
