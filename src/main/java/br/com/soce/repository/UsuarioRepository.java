package br.com.soce.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.soce.model.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
}
