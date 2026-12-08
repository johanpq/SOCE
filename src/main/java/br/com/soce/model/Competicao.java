package br.com.soce.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "competicoes")
public class Competicao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nome;

    @Column(length = 2000)
    private String descricao;

    @Column(name = "data_inicio")
    private LocalDate dataInicio;

    @Column(name = "data_fim")
    private LocalDate dataFim;

    @Column(name = "quantidade_membros")
    private Integer quantidadeMembros;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false)
    private TipoCompeticao tipo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Modalidade modalidade;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal taxa = BigDecimal.ZERO;

    @ManyToOne
    @JoinColumn(name = "organizador_id")
    private Usuario organizador;

    @Enumerated(EnumType.STRING)
    private StatusCompeticao status = StatusCompeticao.ABERTA;

    @OneToMany(mappedBy = "competicao", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Classificacao> classificacoes = new ArrayList<>();

    @OneToOne(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "resultado_id", unique = true)
    private Resultado resultado;

    @OneToMany(mappedBy = "competicao", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Inscricao> inscricoes = new ArrayList<>();

    @ManyToMany(mappedBy = "minhasCompeticoes")
    private List<Usuario> usuariosInscritos = new ArrayList<>();

    protected Competicao() {
    }

    public Competicao(String nome, TipoCompeticao tipo, Modalidade modalidade) {
        this.nome = nome;
        this.tipo = tipo;
        this.modalidade = modalidade;
    }

    public Long getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getDescricao() {
        return descricao;
    }

    public void setDescricao(String descricao) {
        this.descricao = descricao;
    }

    public LocalDate getDataInicio() {
        return dataInicio;
    }

    public void setDataInicio(LocalDate dataInicio) {
        this.dataInicio = dataInicio;
    }

    public LocalDate getDataFim() {
        return dataFim;
    }

    public void setDataFim(LocalDate dataFim) {
        this.dataFim = dataFim;
    }

    public Integer getQuantidadeMembros() {
        return quantidadeMembros;
    }

    public void setQuantidadeMembros(Integer quantidadeMembros) {
        this.quantidadeMembros = quantidadeMembros;
    }

    public TipoCompeticao getTipo() {
        return tipo;
    }

    public void setTipo(TipoCompeticao tipo) {
        this.tipo = tipo;
    }

    public Modalidade getModalidade() {
        return modalidade;
    }

    public void setModalidade(Modalidade modalidade) {
        this.modalidade = modalidade;
    }

    public BigDecimal getTaxa() {
        return taxa;
    }

    public void setTaxa(BigDecimal taxa) {
        this.taxa = taxa == null ? BigDecimal.ZERO : taxa;
    }

    public Usuario getOrganizador() {
        return organizador;
    }

    public void setOrganizador(Usuario organizador) {
        this.organizador = organizador;
    }

    public StatusCompeticao getStatus() {
        return status;
    }

    public void setStatus(StatusCompeticao status) {
        this.status = status;
    }

    public List<Classificacao> getClassificacoes() {
        return classificacoes;
    }

    public void setClassificacoes(List<Classificacao> classificacoes) {
        this.classificacoes = classificacoes == null ? new ArrayList<>() : classificacoes;
    }

    public Resultado getResultado() {
        return resultado;
    }

    public void setResultado(Resultado resultado) {
        this.resultado = resultado;
    }

    public List<Inscricao> getInscricoes() {
        return inscricoes;
    }

    public void setInscricoes(List<Inscricao> inscricoes) {
        this.inscricoes = inscricoes == null ? new ArrayList<>() : inscricoes;
    }

    public List<Usuario> getUsuariosInscritos() {
        return usuariosInscritos;
    }

    public void setUsuariosInscritos(List<Usuario> usuariosInscritos) {
        this.usuariosInscritos = usuariosInscritos == null ? new ArrayList<>() : usuariosInscritos;
    }

    public void adicionarInscricao(Inscricao inscricao) {
        if (inscricao != null && !inscricoes.contains(inscricao)) {
            inscricoes.add(inscricao);
            inscricao.setCompeticao(this);
        }
    }

    public void adicionarClassificacao(Classificacao classificacao) {
        if (classificacao != null && !classificacoes.contains(classificacao)) {
            classificacoes.add(classificacao);
            classificacao.setCompeticao(this);
        }
    }
}
