package br.com.soce.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.soce.dto.ClassificacaoResponse;
import br.com.soce.dto.ResultadoFinalResponse;
import br.com.soce.service.ClassificacaoService;

@RestController
@RequestMapping("/api/competicoes/{competicaoId}")
public class ClassificacaoController {

    private final ClassificacaoService classificacaoService;

    public ClassificacaoController(ClassificacaoService classificacaoService) {
        this.classificacaoService = classificacaoService;
    }

    @GetMapping("/classificacao")
    public List<ClassificacaoResponse> listar(@PathVariable Long competicaoId) {
        return classificacaoService.listar(competicaoId);
    }

    @PostMapping("/resultado-final")
    public ResponseEntity<ResultadoFinalResponse> finalizar(
            @PathVariable Long competicaoId,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(classificacaoService.finalizar(competicaoId, usuarioId(jwt)));
    }

    @GetMapping("/resultado-final")
    public ResultadoFinalResponse buscarResultadoFinal(@PathVariable Long competicaoId) {
        return classificacaoService.buscarResultadoFinal(competicaoId);
    }

    private Long usuarioId(Jwt jwt) {
        return ((Number) jwt.getClaim("usuarioId")).longValue();
    }
}
