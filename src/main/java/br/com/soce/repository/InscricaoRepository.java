package br.com.soce.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.com.soce.model.Inscricao;
import br.com.soce.model.Participante;

public interface InscricaoRepository extends JpaRepository<Inscricao, Long> {

    @Query("""
            select case when count(i) > 0 then true else false end
            from Inscricao i
            join i.atletasInscritos a
            where i.competicao.id = :competicaoId
              and (i.status is null
                   or i.status <> br.com.soce.model.StatusInscricao.CANCELADA)
              and a.id in :usuarioIds
            """)
    boolean existeAtletaInscrito(
            @Param("competicaoId") Long competicaoId,
            @Param("usuarioIds") List<Long> usuarioIds);

    @Query("""
            select distinct i
            from Inscricao i
            join i.atletasInscritos a
            where a.id = :usuarioId
            order by i.dataInicio desc
            """)
    List<Inscricao> findInscricoesDoAtleta(@Param("usuarioId") Long usuarioId);

    List<Inscricao> findByCompeticaoIdOrderByDataInicioDesc(Long competicaoId);

    @Query("""
            select distinct participante
            from Inscricao inscricao
            join inscricao.participante participante
            where inscricao.competicao.id = :competicaoId
              and inscricao.status = br.com.soce.model.StatusInscricao.CONFIRMADA
            order by participante.id
            """)
    List<Participante> findParticipantesConfirmados(@Param("competicaoId") Long competicaoId);
}
