package br.com.soce.equipe;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import br.com.soce.model.TipoUsuario;
import br.com.soce.model.Usuario;
import br.com.soce.repository.UsuarioRepository;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:equipe-test;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "app.jwt.secret=soce-equipe-test-secret-with-at-least-thirty-two-bytes"
})
@AutoConfigureMockMvc
class EquipeIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private JwtEncoder jwtEncoder;

    @Test
    void rejeitaEquipeSemAtletasComMensagemDeValidacao() throws Exception {
        Usuario proprietario = salvarUsuario();
        MvcResult result = mockMvc.perform(post("/api/equipes")
                        .header("Authorization", "Bearer " + token(proprietario))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Equipe vazia","atletaIds":[]}
                                """))
                .andExpect(status().isUnprocessableEntity())
                .andReturn();

        assertEquals(
                "A equipe deve ter pelo menos um atleta",
                objectMapper.readTree(result.getResponse().getContentAsString()).get("erro").stringValue());
    }

    @Test
    void criaListaVisualizaAtualizaAtletasEExcluiEquipePropria() throws Exception {
        Usuario proprietario = salvarUsuario();
        Usuario atletaAdicional = salvarUsuario();
        String proprietarioToken = token(proprietario);

        MvcResult criacao = mockMvc.perform(post("/api/equipes")
                        .header("Authorization", "Bearer " + proprietarioToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request("Equipe Azul", proprietario.getId())))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode criada = objectMapper.readTree(criacao.getResponse().getContentAsString());
        long equipeId = criada.get("id").longValue();
        assertEquals("Equipe Azul", criada.get("nome").stringValue());
        assertEquals(proprietario.getId().longValue(), criada.get("atletas").get(0).get("id").longValue());
        assertNull(criada.get("atletas").get(0).get("cpf"));
        assertNull(criada.get("atletas").get(0).get("email"));
        assertNull(criada.get("atletas").get(0).get("senha"));

        MvcResult lista = mockMvc.perform(get("/api/equipes")
                        .header("Authorization", "Bearer " + proprietarioToken))
                .andExpect(status().isOk())
                .andReturn();
        assertEquals(1, objectMapper.readTree(lista.getResponse().getContentAsString()).size());

        mockMvc.perform(put("/api/equipes/{id}", equipeId)
                        .header("Authorization", "Bearer " + proprietarioToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request("Equipe Azul Atualizada", proprietario.getId(), atletaAdicional.getId())))
                .andExpect(status().isOk());

        MvcResult atualizada = mockMvc.perform(get("/api/equipes/{id}", equipeId)
                        .header("Authorization", "Bearer " + proprietarioToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode atletasAtualizados = objectMapper.readTree(atualizada.getResponse().getContentAsString());
        assertEquals("Equipe Azul Atualizada", atletasAtualizados.get("nome").stringValue());
        assertEquals(2, atletasAtualizados.get("atletas").size());

        mockMvc.perform(put("/api/equipes/{id}", equipeId)
                        .header("Authorization", "Bearer " + proprietarioToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request("Equipe Azul Atualizada", atletaAdicional.getId())))
                .andExpect(status().isOk());
        MvcResult atletasRemovidos = mockMvc.perform(get("/api/equipes/{id}", equipeId)
                        .header("Authorization", "Bearer " + proprietarioToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode equipeAtualizada = objectMapper.readTree(atletasRemovidos.getResponse().getContentAsString());
        assertEquals(1, equipeAtualizada.get("atletas").size());
        assertEquals(atletaAdicional.getId().longValue(),
                equipeAtualizada.get("atletas").get(0).get("id").longValue());

        mockMvc.perform(delete("/api/equipes/{id}", equipeId)
                        .header("Authorization", "Bearer " + proprietarioToken))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/equipes/{id}", equipeId)
                        .header("Authorization", "Bearer " + proprietarioToken))
                .andExpect(status().isNotFound());
    }

    @Test
    void impedeAcessoEAlteracaoPorUsuarioQueNaoEProprietario() throws Exception {
        Usuario proprietario = salvarUsuario();
        Usuario outroUsuario = salvarUsuario();
        MvcResult criacao = mockMvc.perform(post("/api/equipes")
                        .header("Authorization", "Bearer " + token(proprietario))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request("Equipe Privada", proprietario.getId())))
                .andExpect(status().isCreated())
                .andReturn();
        long equipeId = objectMapper.readTree(criacao.getResponse().getContentAsString()).get("id").longValue();
        String tokenOutroUsuario = token(outroUsuario);

        MvcResult lista = mockMvc.perform(get("/api/equipes")
                        .header("Authorization", "Bearer " + tokenOutroUsuario))
                .andExpect(status().isOk())
                .andReturn();
        assertTrue(objectMapper.readTree(lista.getResponse().getContentAsString()).isEmpty());

        mockMvc.perform(get("/api/equipes/{id}", equipeId)
                        .header("Authorization", "Bearer " + tokenOutroUsuario))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/equipes/{id}", equipeId)
                        .header("Authorization", "Bearer " + tokenOutroUsuario)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request("Equipe Alterada", outroUsuario.getId())))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/equipes/{id}", equipeId)
                        .header("Authorization", "Bearer " + tokenOutroUsuario))
                .andExpect(status().isForbidden());
    }

    @Test
    void rejeitaAtletaInexistente() throws Exception {
        Usuario proprietario = salvarUsuario();

        mockMvc.perform(post("/api/equipes")
                        .header("Authorization", "Bearer " + token(proprietario))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request("Equipe Inválida", Long.MAX_VALUE)))
                .andExpect(status().isNotFound());
    }

    @Test
    void listaSomenteAtletasAtivosSemExporDadosPessoais() throws Exception {
        Usuario solicitante = salvarUsuario();
        Usuario inativo = salvarUsuario();
        inativo.setAtivo(false);
        usuarioRepository.save(inativo);
        Usuario administrador = salvarUsuario();
        administrador.setTipoUsuario(TipoUsuario.ADMIN);
        usuarioRepository.save(administrador);

        MvcResult result = mockMvc.perform(get("/api/atletas")
                        .header("Authorization", "Bearer " + token(solicitante)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode atletas = objectMapper.readTree(result.getResponse().getContentAsString());
        assertTrue(java.util.stream.StreamSupport.stream(atletas.spliterator(), false)
                .anyMatch(atleta -> atleta.get("id").longValue() == solicitante.getId()));
        assertTrue(java.util.stream.StreamSupport.stream(atletas.spliterator(), false)
                .noneMatch(atleta -> atleta.get("id").longValue() == inativo.getId()
                        || atleta.get("id").longValue() == administrador.getId()));
        assertTrue(java.util.stream.StreamSupport.stream(atletas.spliterator(), false)
                .allMatch(atleta -> atleta.size() == 2 && atleta.has("id") && atleta.has("nome")));
    }

    @Test
    void persisteEDevolveDatasIsoEPermiteTaxaZeroNaCompeticao() throws Exception {
        Usuario organizador = salvarUsuario();
        MvcResult criacao = mockMvc.perform(post("/api/competicoes")
                        .header("Authorization", "Bearer " + token(organizador))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Copa de Teste",
                                  "descricao": "Competição de integração",
                                  "dataInicio": "2027-04-12",
                                  "dataFim": "2027-04-20",
                                  "tipo": "PONTOS_CORRIDOS",
                                  "modalidade": "INDIVIDUAL",
                                  "taxa": 0
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();

        long id = objectMapper.readTree(criacao.getResponse().getContentAsString()).get("id").longValue();
        MvcResult consulta = mockMvc.perform(get("/api/competicoes/{id}", id))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode competicao = objectMapper.readTree(consulta.getResponse().getContentAsString());

        assertEquals("2027-04-12", competicao.get("dataInicio").stringValue());
        assertEquals("2027-04-20", competicao.get("dataFim").stringValue());
        assertEquals(0, competicao.get("taxa").decimalValue().compareTo(java.math.BigDecimal.ZERO));
    }

    private Usuario salvarUsuario() {
        String identificador = UUID.randomUUID().toString();
        return usuarioRepository.saveAndFlush(new Usuario(
                "Usuário " + identificador,
                identificador + "@example.com",
                identificador.substring(0, 11),
                "senha-valida-123",
                TipoUsuario.USER));
    }

    private String request(String nome, Long... atletaIds) throws Exception {
        return objectMapper.writeValueAsString(new EquipePayload(nome, atletaIds));
    }

    private String token(Usuario usuario) {
        Instant agora = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("soce")
                .issuedAt(agora)
                .expiresAt(agora.plus(1, ChronoUnit.MINUTES))
                .subject(usuario.getEmail())
                .claim("usuarioId", usuario.getId())
                .claim("perfil", "USER")
                .build();
        return jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }

    private record EquipePayload(String nome, Long[] atletaIds) {
    }
}
