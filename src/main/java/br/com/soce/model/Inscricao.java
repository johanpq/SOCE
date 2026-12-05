package br.com.soce.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "inscricoes")
public class Inscricao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valor = BigDecimal.ZERO;

    @ManyToMany
    @JoinTable(
            name = "inscricao_atletas",
            joinColumns = @JoinColumn(name = "inscricao_id"),
            inverseJoinColumns = @JoinColumn(name = "participante_id"))
    private List<Participante> atletasInscritos = new ArrayList<>();

    @Column(name = "data_inicio")
    private LocalDateTime dataInicio;

    @Column(name = "data_finalizacao")
    private LocalDateTime dataFinalizacao;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(nullable = false)
    private boolean ativo = true;

    @ManyToOne(optional = false)
    @JoinColumn(name = "competicao_id", nullable = false)
    private Competicao competicao;

    @Enumerated(EnumType.STRING)
    private StatusInscricao status = StatusInscricao.PENDENTE_PAGAMENTO;

    @ManyToOne
    @JoinColumn(name = "participante_id")
    private Participante participante;

    protected Inscricao() {
    }

    public Inscricao(BigDecimal valor, LocalDateTime dataInicio, boolean ativo) {
        this.valor = valor == null ? BigDecimal.ZERO : valor;
        this.dataInicio = dataInicio;
        this.ativo = ativo;
    }

    @PrePersist
    @PreUpdate
    private void atualizarTimestamp() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public void setValor(BigDecimal valor) {
        this.valor = valor == null ? BigDecimal.ZERO : valor;
    }

    public List<Participante> getAtletasInscritos() {
        return atletasInscritos;
    }

    public void setAtletasInscritos(List<Participante> atletasInscritos) {
        this.atletasInscritos = atletasInscritos == null ? new ArrayList<>() : atletasInscritos;
    }

    public LocalDateTime getDataInicio() {
        return dataInicio;
    }

    public void setDataInicio(LocalDateTime dataInicio) {
        this.dataInicio = dataInicio;
    }

    public LocalDateTime getDataFinalizacao() {
        return dataFinalizacao;
    }

    public void setDataFinalizacao(LocalDateTime dataFinalizacao) {
        this.dataFinalizacao = dataFinalizacao;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public boolean isAtivo() {
        return ativo;
    }

    public void setAtivo(boolean ativo) {
        this.ativo = ativo;
    }

    public Competicao getCompeticao() {
        return competicao;
    }

    public void setCompeticao(Competicao competicao) {
        this.competicao = competicao;
    }

    public StatusInscricao getStatus() {
        return status;
    }

    public void setStatus(StatusInscricao status) {
        this.status = status;
    }

    public Participante getParticipante() {
        return participante;
    }

    public void setParticipante(Participante participante) {
        this.participante = participante;
    }
}
