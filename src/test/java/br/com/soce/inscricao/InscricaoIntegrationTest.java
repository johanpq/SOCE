package br.com.soce.inscricao;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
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

import br.com.soce.model.Competicao;
import br.com.soce.model.Equipe;
import br.com.soce.model.Modalidade;
import br.com.soce.model.StatusCompeticao;
import br.com.soce.model.TipoCompeticao;
import br.com.soce.model.TipoUsuario;
import br.com.soce.model.Usuario;
import br.com.soce.repository.CompeticaoRepository;
import br.com.soce.repository.EquipeRepository;
import br.com.soce.repository.UsuarioRepository;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:inscricao-test;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "app.jwt.secret=soce-inscricao-test-secret-with-at-least-thirty-two-bytes"
})
@AutoConfigureMockMvc
class InscricaoIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private CompeticaoRepository competicaoRepository;

    @Autowired
    private EquipeRepository equipeRepository;

    @Autowired
    private JwtEncoder jwtEncoder;

    @Test
    void criaInscricaoIndividualPendenteEPagaComSucesso() throws Exception {
        Usuario atleta = salvarUsuario();
        Competicao competicao = salvarCompeticao(atleta, Modalidade.INDIVIDUAL, null);

        MvcResult criacao = mockMvc.perform(post("/api/inscricoes")
                        .header("Authorization", "Bearer " + token(atleta))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inscricaoRequest(competicao.getId(), null)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode pendente = objectMapper.readTree(criacao.getResponse().getContentAsString());
        assertEquals("PENDENTE_PAGAMENTO", pendente.get("status").stringValue());
        assertTrue(pendente.get("pagamento").isNull());
        assertEquals(atleta.getId(), pendente.get("participanteId").longValue());
        assertEquals(1, pendente.get("atletas").size());

        MvcResult pagamento = mockMvc.perform(post("/api/inscricoes/{id}/pagamento",
                        pendente.get("id").longValue())
                        .header("Authorization", "Bearer " + token(atleta))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"metodo":"PIX"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode confirmada = objectMapper.readTree(pagamento.getResponse().getContentAsString());
        assertEquals("CONFIRMADA", confirmada.get("status").stringValue());
        assertNotNull(confirmada.get("pagamento").get("codigoTransacao"));
        assertEquals(0, confirmada.get("pagamento").get("valor").decimalValue()
                .compareTo(new BigDecimal("10.00")));
    }

    @Test
    void validaModalidadeTamanhoDeEquipeEDuplicidadeDeAtletas() throws Exception {
        Usuario atletaIndividual = salvarUsuario();
        Usuario outroAtleta = salvarUsuario();
        Competicao individual = salvarCompeticao(atletaIndividual, Modalidade.INDIVIDUAL, null);
        Equipe equipeQualquer = salvarEquipe(atletaIndividual, atletaIndividual, outroAtleta);

        mockMvc.perform(post("/api/inscricoes")
                        .header("Authorization", "Bearer " + token(atletaIndividual))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inscricaoRequest(individual.getId(), equipeQualquer.getId())))
                .andExpect(status().isUnprocessableEntity());

        Competicao porEquipe = salvarCompeticao(atletaIndividual, Modalidade.EQUIPE, 2);
        mockMvc.perform(post("/api/inscricoes")
                        .header("Authorization", "Bearer " + token(atletaIndividual))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inscricaoRequest(porEquipe.getId(), null)))
                .andExpect(status().isUnprocessableEntity());

        Competicao equipeMaior = salvarCompeticao(atletaIndividual, Modalidade.EQUIPE, 3);
        mockMvc.perform(post("/api/inscricoes")
                        .header("Authorization", "Bearer " + token(atletaIndividual))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inscricaoRequest(equipeMaior.getId(), equipeQualquer.getId())))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(post("/api/inscricoes")
                        .header("Authorization", "Bearer " + token(atletaIndividual))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inscricaoRequest(individual.getId(), null)))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/inscricoes")
                        .header("Authorization", "Bearer " + token(atletaIndividual))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inscricaoRequest(individual.getId(), null)))
                .andExpect(status().isConflict());
    }

    @Test
    void rejeitaPagamentoDuplicadoDeOutroUsuarioECompeticaoEmAndamento() throws Exception {
        Usuario atleta = salvarUsuario();
        Usuario outroUsuario = salvarUsuario();
        Competicao competicao = salvarCompeticao(atleta, Modalidade.INDIVIDUAL, null);
        long inscricaoId = criarInscricao(atleta, competicao.getId());

        mockMvc.perform(post("/api/inscricoes/{id}/pagamento", inscricaoId)
                        .header("Authorization", "Bearer " + token(outroUsuario))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"metodo":"BOLETO"}
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/inscricoes/{id}/pagamento", inscricaoId)
                        .header("Authorization", "Bearer " + token(atleta))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"metodo":"CARTAO"}
                                """))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/inscricoes/{id}/pagamento", inscricaoId)
                        .header("Authorization", "Bearer " + token(atleta))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"metodo":"PIX"}
                                """))
                .andExpect(status().isUnprocessableEntity());

        Competicao emAndamento = salvarCompeticao(outroUsuario, Modalidade.INDIVIDUAL, null);
        long inscricaoPendente = criarInscricao(outroUsuario, emAndamento.getId());
        emAndamento.setStatus(StatusCompeticao.EM_ANDAMENTO);
        competicaoRepository.saveAndFlush(emAndamento);
        mockMvc.perform(post("/api/inscricoes/{id}/pagamento", inscricaoPendente)
                        .header("Authorization", "Bearer " + token(outroUsuario))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"metodo":"PIX"}
                                """))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void cancelaInscricaoPendenteMasNaoConfirmada() throws Exception {
        Usuario atleta = salvarUsuario();
        Competicao competicao = salvarCompeticao(atleta, Modalidade.INDIVIDUAL, null);
        long pendenteId = criarInscricao(atleta, competicao.getId());

        MvcResult cancelamento = mockMvc.perform(patch("/api/inscricoes/{id}/cancelar", pendenteId)
                        .header("Authorization", "Bearer " + token(atleta)))
                .andExpect(status().isOk())
                .andReturn();
        assertEquals("CANCELADA", objectMapper.readTree(cancelamento.getResponse().getContentAsString())
                .get("status").stringValue());

        long confirmadaId = criarInscricao(atleta, competicao.getId());
        mockMvc.perform(post("/api/inscricoes/{id}/pagamento", confirmadaId)
                        .header("Authorization", "Bearer " + token(atleta))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"metodo":"PIX"}
                                """))
                .andExpect(status().isOk());
        mockMvc.perform(patch("/api/inscricoes/{id}/cancelar", confirmadaId)
                        .header("Authorization", "Bearer " + token(atleta)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void impedeReinscricaoDeAtletaQueJaParticipaDeEquipeNaCompeticao() throws Exception {
        Usuario proprietarioUm = salvarUsuario();
        Usuario atletaCompartilhado = salvarUsuario();
        Usuario proprietarioDois = salvarUsuario();
        Competicao competicao = salvarCompeticao(proprietarioUm, Modalidade.EQUIPE, 2);
        Equipe primeiraEquipe = salvarEquipe(proprietarioUm, proprietarioUm, atletaCompartilhado);
        Equipe segundaEquipe = salvarEquipe(proprietarioDois, proprietarioDois, atletaCompartilhado);

        mockMvc.perform(post("/api/inscricoes")
                        .header("Authorization", "Bearer " + token(proprietarioUm))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inscricaoRequest(competicao.getId(), primeiraEquipe.getId())))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/inscricoes")
                        .header("Authorization", "Bearer " + token(proprietarioDois))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inscricaoRequest(competicao.getId(), segundaEquipe.getId())))
                .andExpect(status().isConflict());
    }

    @Test
    void listaPublicamenteSomenteAtletasConfirmadosEAplicaPrazoDeInscricao() throws Exception {
        Usuario atletaConfirmado = salvarUsuario();
        Usuario atletaPendente = salvarUsuario();
        Competicao competicao = salvarCompeticao(atletaConfirmado, Modalidade.INDIVIDUAL, null);
        inscreverEPagar(atletaConfirmado, competicao.getId());
        criarInscricao(atletaPendente, competicao.getId());

        MvcResult consulta = mockMvc.perform(get("/api/competicoes/{id}/participantes", competicao.getId()))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode participantes = objectMapper.readTree(consulta.getResponse().getContentAsString());
        assertEquals(1, participantes.size());
        assertEquals(atletaConfirmado.getNome(), participantes.get(0).get("nome").stringValue());

        Competicao gratuita = salvarCompeticao(atletaPendente, Modalidade.INDIVIDUAL, null);
        gratuita.setTaxa(BigDecimal.ZERO);
        competicaoRepository.saveAndFlush(gratuita);
        MvcResult inscricaoGratuita = mockMvc.perform(post("/api/inscricoes")
                        .header("Authorization", "Bearer " + token(atletaPendente))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inscricaoRequest(gratuita.getId(), null)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode confirmada = objectMapper.readTree(inscricaoGratuita.getResponse().getContentAsString());
        assertEquals("CONFIRMADA", confirmada.get("status").stringValue());
        assertTrue(confirmada.get("pagamento").isNull());

        competicao.setDataFim(LocalDate.now().minusDays(1));
        competicaoRepository.saveAndFlush(competicao);
        mockMvc.perform(post("/api/inscricoes")
                        .header("Authorization", "Bearer " + token(salvarUsuario()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inscricaoRequest(competicao.getId(), null)))
                .andExpect(status().isUnprocessableEntity());
    }

    private void inscreverEPagar(Usuario atleta, Long competicaoId) throws Exception {
        long inscricaoId = criarInscricao(atleta, competicaoId);
        mockMvc.perform(post("/api/inscricoes/{id}/pagamento", inscricaoId)
                        .header("Authorization", "Bearer " + token(atleta))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"metodo":"PIX"}
                                """))
                .andExpect(status().isOk());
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

    private Competicao salvarCompeticao(Usuario organizador, Modalidade modalidade, Integer quantidadeMembros) {
        String identificador = UUID.randomUUID().toString();
        Competicao competicao = new Competicao(
                "Competição " + identificador,
                TipoCompeticao.CHAVEAMENTO,
                modalidade);
        competicao.setOrganizador(organizador);
        competicao.setQuantidadeMembros(quantidadeMembros);
        competicao.setTaxa(new BigDecimal("10.00"));
        competicao.setStatus(StatusCompeticao.ABERTA);
        return competicaoRepository.saveAndFlush(competicao);
    }

    private Equipe salvarEquipe(Usuario proprietario, Usuario... atletas) {
        String identificador = UUID.randomUUID().toString();
        Equipe equipe = new Equipe("Equipe " + identificador, identificador + "@equipe.invalid");
        equipe.setProprietario(proprietario);
        for (Usuario atleta : atletas) {
            equipe.adicionarAtleta(atleta);
        }
        return equipeRepository.saveAndFlush(equipe);
    }

    private long criarInscricao(Usuario usuario, Long competicaoId) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/inscricoes")
                        .header("Authorization", "Bearer " + token(usuario))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inscricaoRequest(competicaoId, null)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").longValue();
    }

    private String inscricaoRequest(Long competicaoId, Long equipeId) throws Exception {
        return objectMapper.writeValueAsString(new InscricaoPayload(competicaoId, equipeId));
    }

    private String token(Usuario usuario) {
        Instant agora = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("soce")
                .issuedAt(agora)
                .expiresAt(agora.plus(1, ChronoUnit.MINUTES))
                .subject(usuario.getEmail())
                .claim("usuarioId", usuario.getId())
                .claim("perfil", usuario.getTipoUsuario().name())
                .build();
        return jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }

    private record InscricaoPayload(Long competicaoId, Long equipeId) {
    }
}
