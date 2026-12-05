package br.com.soce.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.soce.dto.EquipeRequest;
import br.com.soce.dto.EquipeResponse;
import br.com.soce.service.EquipeService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/equipes")
public class EquipeController {

    private final EquipeService equipeService;

    public EquipeController(EquipeService equipeService) {
        this.equipeService = equipeService;
    }

    @PostMapping
    public ResponseEntity<EquipeResponse> criar(
            @Valid @RequestBody EquipeRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        EquipeResponse response = EquipeResponse.de(equipeService.criar(request, usuarioId(jwt)));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public List<EquipeResponse> listar(@AuthenticationPrincipal Jwt jwt) {
        return equipeService.listar(usuarioId(jwt)).stream()
                .map(EquipeResponse::de)
                .toList();
    }

    @GetMapping("/{id}")
    public EquipeResponse buscar(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return EquipeResponse.de(equipeService.buscar(id, usuarioId(jwt)));
    }

    @PutMapping("/{id}")
    public EquipeResponse atualizar(
            @PathVariable Long id,
            @Valid @RequestBody EquipeRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return EquipeResponse.de(equipeService.atualizar(id, request, usuarioId(jwt)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        equipeService.excluir(id, usuarioId(jwt));
        return ResponseEntity.noContent().build();
    }

    private Long usuarioId(Jwt jwt) {
        return ((Number) jwt.getClaim("usuarioId")).longValue();
    }
}
