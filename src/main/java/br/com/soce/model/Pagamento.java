package br.com.soce.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "pagamentos")
public class Pagamento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false)
    @JoinColumn(name = "inscricao_id", nullable = false, unique = true)
    private Inscricao inscricao;

    @Column(precision = 12, scale = 2)
    private BigDecimal valor;

    @Enumerated(EnumType.STRING)
    private MetodoPagamento metodo;

    private LocalDateTime dataPagamento;

    private String codigoTransacao;

    protected Pagamento() {
    }

    public Pagamento(Inscricao inscricao, BigDecimal valor, MetodoPagamento metodo) {
        this.inscricao = inscricao;
        this.valor = valor;
        this.metodo = metodo;
        this.dataPagamento = LocalDateTime.now();
        this.codigoTransacao = UUID.randomUUID().toString();
    }

    public Long getId() {
        return id;
    }

    public Inscricao getInscricao() {
        return inscricao;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public MetodoPagamento getMetodo() {
        return metodo;
    }

    public LocalDateTime getDataPagamento() {
        return dataPagamento;
    }

    public String getCodigoTransacao() {
        return codigoTransacao;
    }
}
