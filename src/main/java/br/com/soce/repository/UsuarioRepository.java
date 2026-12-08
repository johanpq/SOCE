package br.com.soce.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.com.soce.model.Usuario;
import br.com.soce.model.TipoUsuario;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

	java.util.List<Usuario> findAllByTipoUsuarioAndAtivoTrueOrderByNomeAsc(TipoUsuario tipoUsuario);

	boolean existsByEmailIgnoreCase(String email);

	boolean existsByCpf(String cpf);

	java.util.Optional<Usuario> findByEmailIgnoreCase(String email);

	@Modifying
	@Query(value = "UPDATE competicoes SET organizador_id = NULL WHERE organizador_id = :usuarioId", nativeQuery = true)
	void removerComoOrganizador(@Param("usuarioId") Long usuarioId);

	@Modifying
	@Query(value = "DELETE FROM usuario_competicoes WHERE usuario_id = :usuarioId", nativeQuery = true)
	void removerAssociacoesCompeticoes(@Param("usuarioId") Long usuarioId);

	@Modifying
	@Query(value = "DELETE FROM equipe_atletas WHERE usuario_id = :usuarioId", nativeQuery = true)
	void removerAssociacoesEquipes(@Param("usuarioId") Long usuarioId);

	@Modifying
	@Query(value = "UPDATE equipes SET proprietario_id = NULL WHERE proprietario_id = :usuarioId", nativeQuery = true)
	void removerProprietarioEquipes(@Param("usuarioId") Long usuarioId);

	@Modifying
	@Query(value = "DELETE FROM inscricao_atletas WHERE participante_id = :usuarioId", nativeQuery = true)
	void removerAssociacoesInscricoes(@Param("usuarioId") Long usuarioId);

	@Modifying
	@Query(value = "DELETE FROM classificacao_atletas WHERE participante_id = :usuarioId", nativeQuery = true)
	void removerAssociacoesClassificacoes(@Param("usuarioId") Long usuarioId);

	@Modifying
	@Query(value = "DELETE FROM resultado_vencedores WHERE participante_id = :usuarioId", nativeQuery = true)
	void removerAssociacoesResultados(@Param("usuarioId") Long usuarioId);
}
