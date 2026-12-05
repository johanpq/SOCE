package br.com.soce.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.soce.dto.PartidaResponse;
import br.com.soce.dto.ResultadoPartidaRequest;
import br.com.soce.service.PartidaService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/competicoes/{competicaoId}/partidas")
public class PartidaController {

    private final PartidaService partidaService;

    public PartidaController(PartidaService partidaService) {
        this.partidaService = partidaService;
    }

    @PostMapping("/gerar")
    public ResponseEntity<List<PartidaResponse>> gerar(
            @PathVariable Long competicaoId,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(partidaService.gerar(competicaoId, usuarioId(jwt)));
    }

    @GetMapping
    public List<PartidaResponse> listar(@PathVariable Long competicaoId) {
        return partidaService.listar(competicaoId);
    }

    @PutMapping("/{partidaId}/resultado")
    public PartidaResponse registrarResultado(
            @PathVariable Long competicaoId,
            @PathVariable Long partidaId,
            @Valid @RequestBody ResultadoPartidaRequest req,
            @AuthenticationPrincipal Jwt jwt) {
        return partidaService.registrarResultado(competicaoId, partidaId, req, usuarioId(jwt));
    }

    private Long usuarioId(Jwt jwt) {
        return ((Number) jwt.getClaim("usuarioId")).longValue();
    }
}
