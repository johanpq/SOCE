package br.com.soce.model;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "equipes")
public class Equipe extends Participante {

    @ManyToMany
    @JoinTable(
            name = "equipe_atletas",
            joinColumns = @JoinColumn(name = "equipe_id"),
            inverseJoinColumns = @JoinColumn(name = "usuario_id"))
    private List<Usuario> atletas = new ArrayList<>();

    @ManyToOne
    @JoinColumn(name = "proprietario_id")
    private Usuario proprietario;

    protected Equipe() {
    }

    public Equipe(String nome) {
        this(nome, "equipe-" + UUID.randomUUID() + "@soce.invalid");
    }

    public Equipe(String nome, String email) {
        super(nome, email);
    }

    public List<Usuario> getAtletas() {
        return atletas;
    }

    public void setAtletas(List<Usuario> atletas) {
        this.atletas = atletas == null ? new ArrayList<>() : atletas;
    }

    public void adicionarAtleta(Usuario atleta) {
        if (atleta != null && !atletas.contains(atleta)) {
            atletas.add(atleta);
            atleta.getMinhasEquipes().add(this);
        }
    }

    public void removerAtleta(Usuario atleta) {
        if (atletas.remove(atleta) && atleta != null) {
            atleta.getMinhasEquipes().remove(this);
        }
    }

    public Usuario getProprietario() {
        return proprietario;
    }

    public void setProprietario(Usuario proprietario) {
        this.proprietario = proprietario;
    }
}
