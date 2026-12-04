package br.com.soce.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.soce.model.Competicao;
import br.com.soce.model.StatusCompeticao;

public interface CompeticaoRepository extends JpaRepository<Competicao, Long> {
    List<Competicao> findByStatus(StatusCompeticao status);
}
