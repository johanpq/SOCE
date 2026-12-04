package br.com.soce.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;

@DataJpaTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:soce-jpa-test;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class EntidadesJpaTest {

    @Autowired
    private EntityManager entityManager;

    @Test
    void persisteECarregaHerancaEAssociacoesPrincipais() {
        Usuario usuario = new Usuario(
                "Ana atleta", "ana@example.com", "12345678900", "senha-segura", TipoUsuario.USER);
        usuario.setEndereco(new Endereco("São Paulo", "Centro", "Rua A", "10"));

        Equipe equipe = new Equipe("Equipe Azul", "equipe@example.com");
        equipe.adicionarAtleta(usuario);

        Competicao competicao = new Competicao(
                "Torneio de teste", TipoCompeticao.CHAVEAMENTO, Modalidade.EQUIPE);
        usuario.adicionarCompeticao(competicao);

        Classificacao classificacao = new Classificacao(1, new BigDecimal("15.50"), true);
        classificacao.setAtletas(List.of(usuario, equipe));
        competicao.adicionarClassificacao(classificacao);

        Resultado resultado = new Resultado();
        resultado.setVencedores(List.of(equipe));
        resultado.setPremios(List.of(new BigDecimal("100.00")));
        competicao.setResultado(resultado);

        LocalDateTime inicio = LocalDateTime.of(2026, 12, 1, 9, 0);
        Inscricao inscricao = new Inscricao(new BigDecimal("25.00"), inicio, true);
        inscricao.setAtletasInscritos(List.of(usuario, equipe));
        competicao.adicionarInscricao(inscricao);

        entityManager.persist(usuario);
        entityManager.persist(equipe);
        entityManager.persist(competicao);
        entityManager.flush();

        Long usuarioId = usuario.getId();
        Long equipeId = equipe.getId();
        Long competicaoId = competicao.getId();

        entityManager.clear();

        Participante participanteUsuario = entityManager.find(Participante.class, usuarioId);
        Participante participanteEquipe = entityManager.find(Participante.class, equipeId);
        assertInstanceOf(Usuario.class, participanteUsuario);
        assertInstanceOf(Equipe.class, participanteEquipe);

        Usuario usuarioCarregado = entityManager.find(Usuario.class, usuarioId);
        assertEquals("São Paulo", usuarioCarregado.getEndereco().getCidade());
        assertEquals(TipoUsuario.USER, usuarioCarregado.getTipoUsuario());
        assertEquals(1, usuarioCarregado.getMinhasCompeticoes().size());
        assertEquals(1, usuarioCarregado.getMinhasEquipes().size());

        Equipe equipeCarregada = entityManager.find(Equipe.class, equipeId);
        assertEquals(usuarioId, equipeCarregada.getAtletas().get(0).getId());

        Competicao competicaoCarregada = entityManager.find(Competicao.class, competicaoId);
        assertEquals(TipoCompeticao.CHAVEAMENTO, competicaoCarregada.getTipo());
        assertEquals(Modalidade.EQUIPE, competicaoCarregada.getModalidade());
        assertEquals(usuarioId, competicaoCarregada.getUsuariosInscritos().get(0).getId());

        Classificacao classificacaoCarregada = competicaoCarregada.getClassificacoes().get(0);
        assertEquals(1, classificacaoCarregada.getEtapa());
        assertEquals(new BigDecimal("15.50"), classificacaoCarregada.getPontos());
        assertEquals(2, classificacaoCarregada.getAtletas().size());

        assertNotNull(competicaoCarregada.getResultado());
        assertEquals(equipeId, competicaoCarregada.getResultado().getVencedores().get(0).getId());
        assertEquals(new BigDecimal("100.00"), competicaoCarregada.getResultado().getPremios().get(0));

        Inscricao inscricaoCarregada = competicaoCarregada.getInscricoes().get(0);
        assertEquals(new BigDecimal("25.00"), inscricaoCarregada.getValor());
        assertEquals(inicio, inscricaoCarregada.getDataInicio());
        assertTrue(inscricaoCarregada.isAtivo());
        assertNotNull(inscricaoCarregada.getUpdatedAt());
        assertEquals(2, inscricaoCarregada.getAtletasInscritos().size());
    }
}
