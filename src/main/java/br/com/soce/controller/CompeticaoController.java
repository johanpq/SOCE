package br.com.soce.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import br.com.soce.dto.CompeticaoRequest;
import br.com.soce.dto.CompeticaoResponse;
import br.com.soce.dto.AtletaResponse;
import br.com.soce.model.StatusCompeticao;
import br.com.soce.service.CompeticaoService;
import br.com.soce.service.InscricaoService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/competicoes")
public class CompeticaoController {

    private final CompeticaoService competicaoService;
    private final InscricaoService inscricaoService;

    public CompeticaoController(CompeticaoService competicaoService, InscricaoService inscricaoService) {
        this.competicaoService = competicaoService;
        this.inscricaoService = inscricaoService;
    }

    @PostMapping
    public ResponseEntity<CompeticaoResponse> criar(
            @Valid @RequestBody CompeticaoRequest req,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(CompeticaoResponse.de(competicaoService.criar(req, usuarioId(jwt))));
    }

    @GetMapping
    public List<CompeticaoResponse> listar(
            @RequestParam(required = false) StatusCompeticao status) {
        return competicaoService.listar(status).stream()
                .map(CompeticaoResponse::de)
                .toList();
    }

    @GetMapping("/{id}")
    public CompeticaoResponse buscar(@PathVariable Long id) {
        return CompeticaoResponse.de(competicaoService.buscar(id));
    }

    @GetMapping("/{id}/participantes")
    public List<AtletaResponse> listarParticipantes(@PathVariable Long id) {
        return inscricaoService.listarParticipantesConfirmados(id);
    }

    @PutMapping("/{id}")
    public CompeticaoResponse atualizar(
            @PathVariable Long id,
            @Valid @RequestBody CompeticaoRequest req,
            @AuthenticationPrincipal Jwt jwt) {
        return CompeticaoResponse.de(competicaoService.atualizar(id, req, usuarioId(jwt)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {
        competicaoService.excluir(id, usuarioId(jwt));
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/iniciar")
    public CompeticaoResponse iniciar(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {
        return CompeticaoResponse.de(competicaoService.iniciar(id, usuarioId(jwt)));
    }

    @PatchMapping("/{id}/encerrar")
    public CompeticaoResponse encerrar(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {
        return CompeticaoResponse.de(competicaoService.encerrar(id, usuarioId(jwt)));
    }

    private Long usuarioId(Jwt jwt) {
        return ((Number) jwt.getClaim("usuarioId")).longValue();
    }
}
