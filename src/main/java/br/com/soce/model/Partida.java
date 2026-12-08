package br.com.soce.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "partidas")
public class Partida {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Competicao competicao;

    @Column(nullable = false)
    private Integer rodada;

    @ManyToOne
    private Participante mandante;

    @ManyToOne
    private Participante visitante;

    private Integer golsMandante;

    private Integer golsVisitante;

    @Enumerated(EnumType.STRING)
    private StatusPartida status = StatusPartida.AGENDADA;

    private LocalDateTime dataResultado;

    protected Partida() {
    }

    public Partida(Competicao competicao, Integer rodada, Participante mandante, Participante visitante) {
        this.competicao = competicao;
        this.rodada = rodada;
        this.mandante = mandante;
        this.visitante = visitante;
    }

    public Long getId() {
        return id;
    }

    public Competicao getCompeticao() {
        return competicao;
    }

    public Integer getRodada() {
        return rodada;
    }

    public Participante getMandante() {
        return mandante;
    }

    public void setMandante(Participante mandante) {
        this.mandante = mandante;
    }

    public Participante getVisitante() {
        return visitante;
    }

    public void setVisitante(Participante visitante) {
        this.visitante = visitante;
    }

    public Integer getGolsMandante() {
        return golsMandante;
    }

    public void setGolsMandante(Integer golsMandante) {
        this.golsMandante = golsMandante;
    }

    public Integer getGolsVisitante() {
        return golsVisitante;
    }

    public void setGolsVisitante(Integer golsVisitante) {
        this.golsVisitante = golsVisitante;
    }

    public StatusPartida getStatus() {
        return status;
    }

    public void setStatus(StatusPartida status) {
        this.status = status;
    }

    public LocalDateTime getDataResultado() {
        return dataResultado;
    }

    public void setDataResultado(LocalDateTime dataResultado) {
        this.dataResultado = dataResultado;
    }
}
