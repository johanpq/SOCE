package br.com.soce.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.transaction.annotation.Transactional;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import br.com.soce.model.Classificacao;
import br.com.soce.model.Competicao;
import br.com.soce.model.Equipe;
import br.com.soce.model.Inscricao;
import br.com.soce.model.Modalidade;
import br.com.soce.model.TipoCompeticao;
import br.com.soce.model.TipoUsuario;
import br.com.soce.model.Usuario;
import br.com.soce.repository.UsuarioRepository;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:admin-user-test;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "app.jwt.secret=soce-admin-test-secret-with-at-least-thirty-two-bytes"
})
@AutoConfigureMockMvc
class UsuarioAdminIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private JwtEncoder jwtEncoder;

    @Autowired
    private EntityManager entityManager;

    @Test
    void usuarioComumRecebeForbiddenEmTodasAsOperacoesAdministrativas() throws Exception {
        Usuario usuario = salvarUsuario(TipoUsuario.USER);
        String token = token(usuario, "USER");

        mockMvc.perform(get("/api/admin/usuarios")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/admin/usuarios/{id}/status", usuario.getId())
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ativo\":false}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/admin/usuarios/{id}", usuario.getId())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminListaSemExporSenhaAtivaDesativaEExcluiConta() throws Exception {
        Usuario admin = salvarUsuario(TipoUsuario.ADMIN);
        Usuario usuario = salvarUsuario(TipoUsuario.USER);
        String adminToken = token(admin, "ADMIN");

        MvcResult lista = mockMvc.perform(get("/api/admin/usuarios")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode contas = objectMapper.readTree(lista.getResponse().getContentAsString());
        assertTrue(contas.toString().contains(usuario.getEmail()));
        assertFalse(contas.toString().contains("senha"));
        assertFalse(contas.toString().contains(usuario.getSenha()));

        mockMvc.perform(patch("/api/admin/usuarios/{id}/status", usuario.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ativo\":false}"))
                .andExpect(status().isOk());
        assertFalse(usuarioRepository.findById(usuario.getId()).orElseThrow().isAtivo());
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","senha":"senha-valida-123"}
                                """.formatted(usuario.getEmail())))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(patch("/api/admin/usuarios/{id}/status", usuario.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/admin/usuarios/{id}", usuario.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());
        assertFalse(usuarioRepository.existsById(usuario.getId()));
    }

    @Test
    @Transactional
    void excluirUsuarioRemoveAssociacoesSemExcluirCompeticao() throws Exception {
        Usuario admin = salvarUsuario(TipoUsuario.ADMIN);
        Usuario usuario = salvarUsuario(TipoUsuario.USER);
        Equipe equipe = new Equipe("Equipe", UUID.randomUUID() + "@example.com");
        equipe.adicionarAtleta(usuario);
        entityManager.persist(equipe);

        Competicao competicao = new Competicao(
                "Competição", TipoCompeticao.CHAVEAMENTO, Modalidade.INDIVIDUAL);
        competicao.setOrganizador(usuario);
        usuario.adicionarCompeticao(competicao);

        Classificacao classificacao = new Classificacao(1, BigDecimal.TEN, true);
        classificacao.setAtletas(List.of(usuario));
        competicao.adicionarClassificacao(classificacao);

        Inscricao inscricao = new Inscricao(BigDecimal.ZERO, null, true);
        inscricao.setAtletasInscritos(List.of(usuario));
        competicao.adicionarInscricao(inscricao);

        entityManager.persist(competicao);
        entityManager.flush();
        Long usuarioId = usuario.getId();
        Long equipeId = equipe.getId();
        Long competicaoId = competicao.getId();
        entityManager.clear();

        mockMvc.perform(delete("/api/admin/usuarios/{id}", usuarioId)
                        .header("Authorization", "Bearer " + token(admin, "ADMIN")))
                .andExpect(status().isNoContent());

        entityManager.clear();
        Competicao mantida = entityManager.find(Competicao.class, competicaoId);
        Equipe equipeMantida = entityManager.find(Equipe.class, equipeId);
        assertNull(mantida.getOrganizador());
        assertTrue(mantida.getUsuariosInscritos().isEmpty());
        assertTrue(mantida.getClassificacoes().get(0).getAtletas().isEmpty());
        assertTrue(mantida.getInscricoes().get(0).getAtletasInscritos().isEmpty());
        assertTrue(equipeMantida.getAtletas().isEmpty());
        assertEquals(1, entityManager.createQuery("SELECT COUNT(c) FROM Competicao c", Long.class)
                .getSingleResult());
    }

    private Usuario salvarUsuario(TipoUsuario tipo) {
        String identificador = UUID.randomUUID().toString();
        return usuarioRepository.saveAndFlush(new Usuario(
                "Usuário teste",
                identificador + "@example.com",
                identificador.substring(0, 11),
                "senha-valida-123",
                tipo));
    }

    private String token(Usuario usuario, String perfil) {
        Instant agora = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("soce")
                .issuedAt(agora)
                .expiresAt(agora.plus(1, ChronoUnit.MINUTES))
                .subject(usuario.getEmail())
                .claim("usuarioId", usuario.getId())
                .claim("perfil", perfil)
                .build();
        return jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }
}
