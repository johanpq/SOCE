package br.com.soce.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.com.soce.model.Equipe;

public interface EquipeRepository extends JpaRepository<Equipe, Long> {

    List<Equipe> findAllByProprietarioId(Long proprietarioId);

    @Modifying
    @Query(value = "DELETE FROM inscricao_atletas WHERE participante_id = :equipeId", nativeQuery = true)
    void removerAssociacoesInscricoes(@Param("equipeId") Long equipeId);

    @Modifying
    @Query(value = "DELETE FROM classificacao_atletas WHERE participante_id = :equipeId", nativeQuery = true)
    void removerAssociacoesClassificacoes(@Param("equipeId") Long equipeId);

    @Modifying
    @Query(value = "DELETE FROM resultado_vencedores WHERE participante_id = :equipeId", nativeQuery = true)
    void removerAssociacoesResultados(@Param("equipeId") Long equipeId);
}
