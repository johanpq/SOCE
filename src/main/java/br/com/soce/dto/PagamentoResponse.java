package br.com.soce.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import br.com.soce.model.MetodoPagamento;
import br.com.soce.model.Pagamento;

public record PagamentoResponse(
        Long id,
        BigDecimal valor,
        MetodoPagamento metodo,
        LocalDateTime dataPagamento,
        String codigoTransacao) {

    public static PagamentoResponse de(Pagamento pagamento) {
        return pagamento == null
                ? null
                : new PagamentoResponse(
                        pagamento.getId(),
                        pagamento.getValor(),
                        pagamento.getMetodo(),
                        pagamento.getDataPagamento(),
                        pagamento.getCodigoTransacao());
    }
}
