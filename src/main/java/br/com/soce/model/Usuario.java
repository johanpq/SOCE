package br.com.soce.model;

import java.util.ArrayList;
import java.util.List;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "usuarios")
public class Usuario extends Participante {

    private static final BCryptPasswordEncoder PASSWORD_ENCODER = new BCryptPasswordEncoder();

    @Column(nullable = false, unique = true)
    private String cpf;

    @Column(name = "senha_hash", nullable = false)
    private String senha;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_usuario", nullable = false)
    private TipoUsuario tipoUsuario = TipoUsuario.USER;

    @Column(name = "ativo", nullable = false, columnDefinition = "boolean default true")
    private boolean ativo = true;

    @Embedded
    private Endereco endereco;

    @ManyToMany
    @JoinTable(
            name = "usuario_competicoes",
            joinColumns = @JoinColumn(name = "usuario_id"),
            inverseJoinColumns = @JoinColumn(name = "competicao_id"))
    private List<Competicao> minhasCompeticoes = new ArrayList<>();

    @ManyToMany(mappedBy = "atletas")
    private List<Equipe> minhasEquipes = new ArrayList<>();

    protected Usuario() {
    }

    public Usuario(String nome, String email, String cpf, String senha, TipoUsuario tipoUsuario) {
        super(nome, email);
        this.cpf = cpf;
        setSenha(senha);
        this.tipoUsuario = tipoUsuario == null ? TipoUsuario.USER : tipoUsuario;
    }

    public String getCpf() {
        return cpf;
    }

    public void setCpf(String cpf) {
        this.cpf = cpf;
    }

    public String getSenha() {
        return senha;
    }

    public void setSenha(String senha) {
        if (senha == null || senha.isBlank()) {
            throw new IllegalArgumentException("A senha não pode ser vazia.");
        }
        this.senha = PASSWORD_ENCODER.encode(senha);
    }

    public boolean verificarSenha(String senhaEmTexto) {
        return senhaEmTexto != null
                && this.senha != null
                && PASSWORD_ENCODER.matches(senhaEmTexto, this.senha);
    }

    public TipoUsuario getTipoUsuario() {
        return tipoUsuario;
    }

    public void setTipoUsuario(TipoUsuario tipoUsuario) {
        if (tipoUsuario == null) {
            throw new IllegalArgumentException("O tipo de usuário é obrigatório.");
        }
        this.tipoUsuario = tipoUsuario;
    }

    public boolean isAtivo() {
        return ativo;
    }

    public void setAtivo(boolean ativo) {
        this.ativo = ativo;
    }

    public Endereco getEndereco() {
        return endereco;
    }

    public void setEndereco(Endereco endereco) {
        this.endereco = endereco;
    }

    public List<Competicao> getMinhasCompeticoes() {
        return minhasCompeticoes;
    }

    public void setMinhasCompeticoes(List<Competicao> minhasCompeticoes) {
        this.minhasCompeticoes = minhasCompeticoes == null ? new ArrayList<>() : minhasCompeticoes;
    }

    public void adicionarCompeticao(Competicao competicao) {
        if (competicao != null && !minhasCompeticoes.contains(competicao)) {
            minhasCompeticoes.add(competicao);
            competicao.getUsuariosInscritos().add(this);
        }
    }

    public void removerCompeticao(Competicao competicao) {
        if (minhasCompeticoes.remove(competicao) && competicao != null) {
            competicao.getUsuariosInscritos().remove(this);
        }
    }

    public List<Equipe> getMinhasEquipes() {
        return minhasEquipes;
    }

    public void setMinhasEquipes(List<Equipe> minhasEquipes) {
        this.minhasEquipes = minhasEquipes == null ? new ArrayList<>() : minhasEquipes;
    }
}
