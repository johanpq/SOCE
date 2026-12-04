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
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import br.com.soce.dto.CompeticaoRequest;
import br.com.soce.dto.CompeticaoResponse;
import br.com.soce.model.StatusCompeticao;
import br.com.soce.service.CompeticaoService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/competicoes")
public class CompeticaoController {

    private final CompeticaoService competicaoService;

    public CompeticaoController(CompeticaoService competicaoService) {
        this.competicaoService = competicaoService;
    }

    @PostMapping
    public ResponseEntity<CompeticaoResponse> criar(
            @Valid @RequestBody CompeticaoRequest req,
            // TEMPORÁRIO: a feat/auth substituirá este cabeçalho pela identidade autenticada.
            @RequestHeader("X-Usuario-Id") Long usuarioId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(CompeticaoResponse.de(competicaoService.criar(req, usuarioId)));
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

    @PutMapping("/{id}")
    public CompeticaoResponse atualizar(
            @PathVariable Long id,
            @Valid @RequestBody CompeticaoRequest req,
            @RequestHeader("X-Usuario-Id") Long usuarioId) {
        return CompeticaoResponse.de(competicaoService.atualizar(id, req, usuarioId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(
            @PathVariable Long id,
            @RequestHeader("X-Usuario-Id") Long usuarioId) {
        competicaoService.excluir(id, usuarioId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/iniciar")
    public CompeticaoResponse iniciar(
            @PathVariable Long id,
            @RequestHeader("X-Usuario-Id") Long usuarioId) {
        return CompeticaoResponse.de(competicaoService.iniciar(id, usuarioId));
    }

    @PatchMapping("/{id}/encerrar")
    public CompeticaoResponse encerrar(
            @PathVariable Long id,
            @RequestHeader("X-Usuario-Id") Long usuarioId) {
        return CompeticaoResponse.de(competicaoService.encerrar(id, usuarioId));
    }
}
