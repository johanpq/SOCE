package br.com.soce.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.soce.dto.InscricaoRequest;
import br.com.soce.dto.InscricaoResponse;
import br.com.soce.dto.PagamentoRequest;
import br.com.soce.service.InscricaoService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/inscricoes")
public class InscricaoController {

    private final InscricaoService inscricaoService;

    public InscricaoController(InscricaoService inscricaoService) {
        this.inscricaoService = inscricaoService;
    }

    @PostMapping
    public ResponseEntity<InscricaoResponse> criar(
            @Valid @RequestBody InscricaoRequest req,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(inscricaoService.criar(req, usuarioId(jwt)));
    }

    @PostMapping("/{id}/pagamento")
    public InscricaoResponse pagar(
            @PathVariable Long id,
            @Valid @RequestBody PagamentoRequest req,
            @AuthenticationPrincipal Jwt jwt) {
        return inscricaoService.pagar(id, req, usuarioId(jwt));
    }

    @PatchMapping("/{id}/cancelar")
    public InscricaoResponse cancelar(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {
        return inscricaoService.cancelar(id, usuarioId(jwt));
    }

    @GetMapping("/minhas")
    public List<InscricaoResponse> listarMinhas(@AuthenticationPrincipal Jwt jwt) {
        return inscricaoService.listarMinhas(usuarioId(jwt));
    }

    @GetMapping("/competicao/{competicaoId}")
    public List<InscricaoResponse> listarPorCompeticao(
            @PathVariable Long competicaoId,
            @AuthenticationPrincipal Jwt jwt) {
        return inscricaoService.listarPorCompeticao(competicaoId, usuarioId(jwt));
    }

    private Long usuarioId(Jwt jwt) {
        return ((Number) jwt.getClaim("usuarioId")).longValue();
    }
}
