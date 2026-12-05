package br.com.soce.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.soce.model.Classificacao;

public interface ClassificacaoRepository extends JpaRepository<Classificacao, Long> {

    List<Classificacao> findByCompeticaoId(Long competicaoId);
}
