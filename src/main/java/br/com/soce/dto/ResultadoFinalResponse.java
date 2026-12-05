package br.com.soce.dto;

import java.util.List;

public record ResultadoFinalResponse(
        Long competicaoId,
        Long campeaoId,
        String campeaoNome,
        List<ClassificacaoResponse> classificacaoFinal) {
}
