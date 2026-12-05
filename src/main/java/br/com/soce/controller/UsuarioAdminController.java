package br.com.soce.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.soce.dto.AtualizarStatusUsuarioRequest;
import br.com.soce.dto.UsuarioAdminResponse;
import br.com.soce.service.UsuarioAdminService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin/usuarios")
@PreAuthorize("hasRole('ADMIN')")
public class UsuarioAdminController {

    private final UsuarioAdminService usuarioAdminService;

    public UsuarioAdminController(UsuarioAdminService usuarioAdminService) {
        this.usuarioAdminService = usuarioAdminService;
    }

    @GetMapping
    public List<UsuarioAdminResponse> listar() {
        return usuarioAdminService.listar().stream()
                .map(UsuarioAdminResponse::de)
                .toList();
    }

    @PatchMapping("/{id}/status")
    public UsuarioAdminResponse atualizarStatus(
            @PathVariable Long id,
            @Valid @RequestBody AtualizarStatusUsuarioRequest request) {
        return UsuarioAdminResponse.de(usuarioAdminService.atualizarStatus(id, request.ativo()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        usuarioAdminService.excluir(id);
        return ResponseEntity.noContent().build();
    }
}
