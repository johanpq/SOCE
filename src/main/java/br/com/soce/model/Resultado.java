package br.com.soce.model;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "resultados")
public class Resultado {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToMany
    @JoinTable(
            name = "resultado_vencedores",
            joinColumns = @JoinColumn(name = "resultado_id"),
            inverseJoinColumns = @JoinColumn(name = "participante_id"))
    private List<Participante> vencedores = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "resultado_premios", joinColumns = @JoinColumn(name = "resultado_id"))
    @Column(name = "premio", nullable = false, precision = 12, scale = 2)
    private List<BigDecimal> premios = new ArrayList<>();

    protected Resultado() {
    }

    public Long getId() {
        return id;
    }

    public List<Participante> getVencedores() {
        return vencedores;
    }

    public void setVencedores(List<Participante> vencedores) {
        this.vencedores = vencedores == null ? new ArrayList<>() : vencedores;
    }

    public List<BigDecimal> getPremios() {
        return premios;
    }

    public void setPremios(List<BigDecimal> premios) {
        this.premios = premios == null ? new ArrayList<>() : premios;
    }
}
