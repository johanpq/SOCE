package br.com.soce.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.soce.model.Partida;

public interface PartidaRepository extends JpaRepository<Partida, Long> {

    List<Partida> findByCompeticaoIdOrderByRodadaAscIdAsc(Long competicaoId);

    boolean existsByCompeticaoId(Long competicaoId);

    Optional<Partida> findByIdAndCompeticaoId(Long id, Long competicaoId);
}
