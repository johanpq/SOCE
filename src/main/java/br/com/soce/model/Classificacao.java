package br.com.soce.model;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "classificacoes")
public class Classificacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToMany
    @JoinTable(
            name = "classificacao_atletas",
            joinColumns = @JoinColumn(name = "classificacao_id"),
            inverseJoinColumns = @JoinColumn(name = "participante_id"))
    private List<Participante> atletas = new ArrayList<>();

    @Column(nullable = false)
    private Integer etapa;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal pontos = BigDecimal.ZERO;

    @Column(nullable = false)
    private boolean compareceu;

    @ManyToOne(optional = false)
    @JoinColumn(name = "competicao_id", nullable = false)
    private Competicao competicao;

    protected Classificacao() {
    }

    public Classificacao(Integer etapa, BigDecimal pontos, boolean compareceu) {
        this.etapa = etapa;
        this.pontos = pontos == null ? BigDecimal.ZERO : pontos;
        this.compareceu = compareceu;
    }

    public Long getId() {
        return id;
    }

    public List<Participante> getAtletas() {
        return atletas;
    }

    public void setAtletas(List<Participante> atletas) {
        this.atletas = atletas == null ? new ArrayList<>() : atletas;
    }

    public Integer getEtapa() {
        return etapa;
    }

    public void setEtapa(Integer etapa) {
        this.etapa = etapa;
    }

    public BigDecimal getPontos() {
        return pontos;
    }

    public void setPontos(BigDecimal pontos) {
        this.pontos = pontos == null ? BigDecimal.ZERO : pontos;
    }

    public boolean isCompareceu() {
        return compareceu;
    }

    public void setCompareceu(boolean compareceu) {
        this.compareceu = compareceu;
    }

    public Competicao getCompeticao() {
        return competicao;
    }

    public void setCompeticao(Competicao competicao) {
        this.competicao = competicao;
    }
}
