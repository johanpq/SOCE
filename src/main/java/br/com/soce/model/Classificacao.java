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

    @ManyToOne
    @JoinColumn(name = "participante_id")
    private Participante participante;

    private Integer jogos = 0;

    private Integer vitorias = 0;

    private Integer empates = 0;

    private Integer derrotas = 0;

    private Integer golsPro = 0;

    private Integer golsContra = 0;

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

    public Participante getParticipante() {
        return participante;
    }

    public void setParticipante(Participante participante) {
        this.participante = participante;
    }

    public Integer getJogos() {
        return jogos == null ? 0 : jogos;
    }

    public void setJogos(Integer jogos) {
        this.jogos = jogos;
    }

    public Integer getVitorias() {
        return vitorias == null ? 0 : vitorias;
    }

    public void setVitorias(Integer vitorias) {
        this.vitorias = vitorias;
    }

    public Integer getEmpates() {
        return empates == null ? 0 : empates;
    }

    public void setEmpates(Integer empates) {
        this.empates = empates;
    }

    public Integer getDerrotas() {
        return derrotas == null ? 0 : derrotas;
    }

    public void setDerrotas(Integer derrotas) {
        this.derrotas = derrotas;
    }

    public Integer getGolsPro() {
        return golsPro == null ? 0 : golsPro;
    }

    public void setGolsPro(Integer golsPro) {
        this.golsPro = golsPro;
    }

    public Integer getGolsContra() {
        return golsContra == null ? 0 : golsContra;
    }

    public void setGolsContra(Integer golsContra) {
        this.golsContra = golsContra;
    }

    public Integer getSaldoGols() {
        return getGolsPro() - getGolsContra();
    }
}
