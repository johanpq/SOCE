package br.com.soce.dto;

import java.math.BigDecimal;

import br.com.soce.model.Classificacao;

public record ClassificacaoResponse(
        Integer posicao,
        Long participanteId,
        String participanteNome,
        Integer jogos,
        Integer vitorias,
        Integer empates,
        Integer derrotas,
        Integer golsPro,
        Integer golsContra,
        Integer saldoGols,
        BigDecimal pontos) {

    public static ClassificacaoResponse de(Integer posicao, Classificacao classificacao) {
        return new ClassificacaoResponse(
                posicao,
                classificacao.getParticipante().getId(),
                classificacao.getParticipante().getNome(),
                classificacao.getJogos(),
                classificacao.getVitorias(),
                classificacao.getEmpates(),
                classificacao.getDerrotas(),
                classificacao.getGolsPro(),
                classificacao.getGolsContra(),
                classificacao.getSaldoGols(),
                classificacao.getPontos());
    }
}
