package br.com.soce.model;

import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class UsuarioTest {

    @Test
    void senhaDeveSerArmazenadaComoHashEValidada() {
        Usuario usuario = new Usuario("Ana", "ana@example.com", "12345678900", "senha-segura", TipoUsuario.USER);

        assertNotEquals("senha-segura", usuario.getSenha());
        assertTrue(usuario.getSenha().startsWith("$2"));
        assertTrue(usuario.verificarSenha("senha-segura"));
    }

    @Test
    void senhaComFormatoDeHashTambemDeveSerTratadaComoTextoDeEntrada() {
        String senha = new BCryptPasswordEncoder().encode("senha-original");
        Usuario usuario = new Usuario("Ana", "ana@example.com", "12345678900", senha, TipoUsuario.USER);

        assertNotEquals(senha, usuario.getSenha());
        assertTrue(usuario.verificarSenha(senha));
    }
}
