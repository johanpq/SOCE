package br.com.soce.dto;

import br.com.soce.model.TipoUsuario;
import br.com.soce.model.Usuario;

public record UsuarioAdminResponse(
        Long id,
        String nome,
        String email,
        TipoUsuario tipoUsuario,
        boolean ativo) {

    public static UsuarioAdminResponse de(Usuario usuario) {
        return new UsuarioAdminResponse(
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getTipoUsuario(),
                usuario.isAtivo());
    }
}
