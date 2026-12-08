package br.com.soce.partida;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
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
        "spring.datasource.url=jdbc:h2:mem:partida-test;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "app.jwt.secret=soce-partida-test-secret-with-at-least-thirty-two-bytes"
})
@AutoConfigureMockMvc
class PartidaIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private JwtEncoder jwtEncoder;

    @Test
    void geraSeisPartidasEmTresRodadasEImpedeGeracaoDuplicada() throws Exception {
        Usuario organizador = salvarUsuario();
        List<Usuario> atletas = salvarUsuarios(4);
        Long competicaoId = criarCompeticao(organizador, "PONTOS_CORRIDOS");
        inscreverEPagarTodos(atletas, competicaoId);
        iniciar(competicaoId, organizador);

        JsonNode partidas = gerar(competicaoId, organizador, 201);
        assertEquals(6, partidas.size());
        Set<Integer> rodadas = new HashSet<>();
        Set<String> confrontos = new HashSet<>();
        for (JsonNode partida : partidas) {
            rodadas.add(partida.get("rodada").intValue());
            long mandanteId = partida.get("mandanteId").longValue();
            long visitanteId = partida.get("visitanteId").longValue();
            confrontos.add(Math.min(mandanteId, visitanteId) + ":" + Math.max(mandanteId, visitanteId));
        }
        assertEquals(3, rodadas.size());
        assertEquals(6, confrontos.size());
        gerar(competicaoId, organizador, 409);
    }

    @Test
    void geraTresPartidasComFolgaParaTresParticipantes() throws Exception {
        Usuario organizador = salvarUsuario();
        List<Usuario> atletas = salvarUsuarios(3);
        Long competicaoId = criarCompeticao(organizador, "PONTOS_CORRIDOS");
        inscreverEPagarTodos(atletas, competicaoId);
        iniciar(competicaoId, organizador);

        JsonNode partidas = gerar(competicaoId, organizador, 201);
        assertEquals(3, partidas.size());
        Set<Integer> rodadas = new HashSet<>();
        for (JsonNode partida : partidas) {
            rodadas.add(partida.get("rodada").intValue());
        }
        assertEquals(3, rodadas.size());
    }

        @Test
        void geraChaveamentoAvancaVencedoresEDefineCampeao() throws Exception {
                Usuario organizador = salvarUsuario();
                List<Usuario> atletas = salvarUsuarios(4);
                Long competicaoId = criarCompeticao(organizador, "CHAVEAMENTO");
                inscreverEPagarTodos(atletas, competicaoId);
                iniciar(competicaoId, organizador);

                JsonNode partidas = gerar(competicaoId, organizador, 201);
                assertEquals(3, partidas.size());
                List<JsonNode> semifinais = new ArrayList<>();
                JsonNode finalPartida = null;
                for (JsonNode partida : partidas) {
                        if (partida.get("rodada").intValue() == 1) {
                                semifinais.add(partida);
                        } else {
                                finalPartida = partida;
                        }
                }
                assertEquals(2, semifinais.size());
                assertTrue(finalPartida.get("mandanteId").isNull());
                assertTrue(finalPartida.get("visitanteId").isNull());

                for (JsonNode semifinal : semifinais) {
                        Usuario mandante = localizarAtleta(atletas, semifinal.get("mandanteId").longValue());
                        Usuario visitante = localizarAtleta(atletas, semifinal.get("visitanteId").longValue());
                        registrarPlacar(competicaoId, semifinal, mandante, 2, visitante, 0, organizador);
                }

                JsonNode atualizadas = objectMapper.readTree(mockMvc
                                .perform(get("/api/competicoes/{id}/partidas", competicaoId))
                                .andExpect(status().isOk())
                                .andReturn().getResponse().getContentAsString());
                JsonNode finalAtualizada = atualizadas.get(2);
                assertFalse(finalAtualizada.get("mandanteId").isNull());
                assertFalse(finalAtualizada.get("visitanteId").isNull());
                mockMvc.perform(put("/api/competicoes/{competicaoId}/partidas/{partidaId}/resultado",
                                                competicaoId, finalAtualizada.get("id").longValue())
                                                .header("Authorization", "Bearer " + token(organizador))
                                                .contentType(MediaType.APPLICATION_JSON)
                                                .content("""
                                                                {"golsMandante":1,"golsVisitante":1}
                                                                """))
                                .andExpect(status().isUnprocessableEntity());

                Usuario mandanteFinal = localizarAtleta(atletas, finalAtualizada.get("mandanteId").longValue());
                Usuario visitanteFinal = localizarAtleta(atletas, finalAtualizada.get("visitanteId").longValue());
                registrarPlacar(competicaoId, finalAtualizada, mandanteFinal, 1, visitanteFinal, 0, organizador);
                MvcResult resultado = mockMvc.perform(post("/api/competicoes/{id}/resultado-final", competicaoId)
                                                .header("Authorization", "Bearer " + token(organizador)))
                                .andExpect(status().isOk())
                                .andReturn();
                assertEquals(mandanteFinal.getId(), objectMapper.readTree(resultado.getResponse().getContentAsString())
                                .get("campeaoId").longValue());
        }

        @Test
        void avancaByeAutomaticamenteNoChaveamentoImpar() throws Exception {
                Usuario organizador = salvarUsuario();
                List<Usuario> atletas = salvarUsuarios(3);
                Long competicaoId = criarCompeticao(organizador, "CHAVEAMENTO");
                inscreverEPagarTodos(atletas, competicaoId);
                iniciar(competicaoId, organizador);

                JsonNode partidas = gerar(competicaoId, organizador, 201);
                assertEquals(3, partidas.size());
                JsonNode semifinal = null;
                JsonNode finalPartida = null;
                for (JsonNode partida : partidas) {
                        if (partida.get("rodada").intValue() == 1
                                        && !partida.get("mandanteId").isNull()
                                        && !partida.get("visitanteId").isNull()) {
                                semifinal = partida;
                        }
                        if (partida.get("rodada").intValue() == 2) {
                                finalPartida = partida;
                        }
                }
        assertTrue(finalPartida.get("mandanteId").isNull());
        assertTrue(finalPartida.get("visitanteId").isNull());

                Usuario mandante = localizarAtleta(atletas, semifinal.get("mandanteId").longValue());
                Usuario visitante = localizarAtleta(atletas, semifinal.get("visitanteId").longValue());
                registrarPlacar(competicaoId, semifinal, mandante, 1, visitante, 0, organizador);
                JsonNode atualizadas = objectMapper.readTree(mockMvc
                                .perform(get("/api/competicoes/{id}/partidas", competicaoId))
                                .andExpect(status().isOk())
                                .andReturn().getResponse().getContentAsString());
                JsonNode finalAtualizada = atualizadas.get(2);
                assertFalse(finalAtualizada.get("mandanteId").isNull());
                assertFalse(finalAtualizada.get("visitanteId").isNull());
        }

    @Test
    void rejeitaGeracaoAbertaChaveamentoPoucosConfirmadosEUsuarioSemPermissao() throws Exception {
        Usuario organizador = salvarUsuario();
        Usuario outroUsuario = salvarUsuario();
        List<Usuario> atletas = salvarUsuarios(2);

        Long aberta = criarCompeticao(organizador, "PONTOS_CORRIDOS");
        gerar(aberta, organizador, 422);

        Long chaveamento = criarCompeticao(organizador, "CHAVEAMENTO");
        iniciar(chaveamento, organizador);
        gerar(chaveamento, organizador, 422);

        Long poucosConfirmados = criarCompeticao(organizador, "PONTOS_CORRIDOS");
        inscreverEPagar(atletas.get(0), poucosConfirmados);
        inscrever(atletas.get(1), poucosConfirmados);
        iniciar(poucosConfirmados, organizador);
        gerar(poucosConfirmados, organizador, 422);

        Long semPermissao = criarCompeticao(organizador, "PONTOS_CORRIDOS");
        inscreverEPagarTodos(atletas, semPermissao);
        iniciar(semPermissao, organizador);
        gerar(semPermissao, outroUsuario, 403);
    }

    @Test
    void ignoraInscricaoPendenteAoMontarParticipantes() throws Exception {
        Usuario organizador = salvarUsuario();
        List<Usuario> atletas = salvarUsuarios(3);
        Long competicaoId = criarCompeticao(organizador, "PONTOS_CORRIDOS");
        inscreverEPagar(atletas.get(0), competicaoId);
        inscreverEPagar(atletas.get(1), competicaoId);
        inscrever(atletas.get(2), competicaoId);
        iniciar(competicaoId, organizador);

        JsonNode partidas = gerar(competicaoId, organizador, 201);
        assertEquals(1, partidas.size());
        for (JsonNode partida : partidas) {
            assertFalse(partida.get("mandanteId").longValue() == atletas.get(2).getId()
                    || partida.get("visitanteId").longValue() == atletas.get(2).getId());
        }
    }

    @Test
    void recalculaClassificacaoComDesempatePorSaldoEEdicaoIdempotente() throws Exception {
        Usuario organizador = salvarUsuario();
        List<Usuario> atletas = salvarUsuarios(4);
        Long competicaoId = criarCompeticao(organizador, "PONTOS_CORRIDOS");
        inscreverEPagarTodos(atletas, competicaoId);
        iniciar(competicaoId, organizador);
        JsonNode partidas = gerar(competicaoId, organizador, 201);
        assertEquals(200, mockMvc.perform(get("/api/competicoes/{id}/partidas", competicaoId))
                .andReturn().getResponse().getStatus());
        assertEquals(200, mockMvc.perform(get("/api/competicoes/{id}/classificacao", competicaoId))
                .andReturn().getResponse().getStatus());

        long inicio = System.nanoTime();
        JsonNode jogoTempo = encontrarPartida(partidas, atletas.get(0).getId(), atletas.get(3).getId());
        registrarPlacar(competicaoId, jogoTempo, atletas.get(0), 4, atletas.get(3), 0, organizador);
        mockMvc.perform(get("/api/competicoes/{id}/classificacao", competicaoId))
                .andExpect(status().isOk());
        assertTrue(Duration.ofNanos(System.nanoTime() - inicio).toMillis() < 3000);

        registrarPlacar(competicaoId,
                encontrarPartida(partidas, atletas.get(0).getId(), atletas.get(1).getId()),
                atletas.get(0), 1, atletas.get(1), 0, organizador);
        registrarPlacar(competicaoId,
                encontrarPartida(partidas, atletas.get(0).getId(), atletas.get(2).getId()),
                atletas.get(0), 0, atletas.get(2), 3, organizador);
        registrarPlacar(competicaoId,
                encontrarPartida(partidas, atletas.get(1).getId(), atletas.get(2).getId()),
                atletas.get(1), 1, atletas.get(2), 0, organizador);
        JsonNode jogoAtletasDoisQuatro = encontrarPartida(
                partidas, atletas.get(1).getId(), atletas.get(3).getId());
        registrarPlacar(competicaoId, jogoAtletasDoisQuatro,
                atletas.get(1), 5, atletas.get(3), 0, organizador);
        registrarPlacar(competicaoId,
                encontrarPartida(partidas, atletas.get(2).getId(), atletas.get(3).getId()),
                atletas.get(2), 0, atletas.get(3), 2, organizador);

        MvcResult primeiraTabela = mockMvc.perform(get("/api/competicoes/{id}/classificacao", competicaoId))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode classificacao = objectMapper.readTree(primeiraTabela.getResponse().getContentAsString());
        assertEquals(4, classificacao.size());
        assertEquals(atletas.get(1).getId(), classificacao.get(0).get("participanteId").longValue());
        assertEquals(atletas.get(0).getId(), classificacao.get(1).get("participanteId").longValue());
        assertEquals(6, classificacao.get(0).get("pontos").intValue());
        assertEquals(5, classificacao.get(0).get("saldoGols").intValue());
        assertEquals(6, classificacao.get(1).get("pontos").intValue());
        assertEquals(2, classificacao.get(1).get("saldoGols").intValue());
        assertEquals(3, classificacao.get(2).get("pontos").intValue());
        assertEquals(atletas.get(2).getId(), classificacao.get(2).get("participanteId").longValue());

        registrarPlacar(competicaoId, jogoAtletasDoisQuatro,
                atletas.get(1), 1, atletas.get(3), 2, organizador);
        JsonNode tabelaCorrigida = objectMapper.readTree(mockMvc
                .perform(get("/api/competicoes/{id}/classificacao", competicaoId))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        assertEquals(4, tabelaCorrigida.size());
        JsonNode atletaDoisCorrigido = localizarClassificacao(tabelaCorrigida, atletas.get(1).getId());
        assertEquals(3, atletaDoisCorrigido.get("pontos").intValue());
        assertEquals(3, atletaDoisCorrigido.get("jogos").intValue());
    }

    @Test
    void validaPlacarAutenticacaoResultadoFinalEEncerramento() throws Exception {
        Usuario organizador = salvarUsuario();
        List<Usuario> atletas = salvarUsuarios(2);
        Long competicaoId = criarCompeticao(organizador, "PONTOS_CORRIDOS");
        inscreverEPagarTodos(atletas, competicaoId);
        iniciar(competicaoId, organizador);
        JsonNode partidas = gerar(competicaoId, organizador, 201);
        JsonNode partida = partidas.get(0);

        mockMvc.perform(post("/api/competicoes/{id}/resultado-final", competicaoId)
                        .header("Authorization", "Bearer " + token(organizador)))
                .andExpect(status().isUnprocessableEntity());
        mockMvc.perform(put("/api/competicoes/{competicaoId}/partidas/{partidaId}/resultado",
                        competicaoId, partida.get("id").longValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"golsMandante":0,"golsVisitante":0}
                                """))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/competicoes/{competicaoId}/partidas/{partidaId}/resultado",
                        competicaoId, partida.get("id").longValue())
                        .header("Authorization", "Bearer " + token(organizador))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"golsMandante":-1,"golsVisitante":0}
                                """))
                .andExpect(status().isBadRequest());

        Usuario mandante = localizarAtleta(atletas, partida.get("mandanteId").longValue());
        Usuario visitante = localizarAtleta(atletas, partida.get("visitanteId").longValue());
        registrarPlacar(competicaoId, partida, mandante, 2, visitante, 0, organizador);
        MvcResult finalizado = mockMvc.perform(post("/api/competicoes/{id}/resultado-final", competicaoId)
                        .header("Authorization", "Bearer " + token(organizador)))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode resultado = objectMapper.readTree(finalizado.getResponse().getContentAsString());
        assertEquals(mandante.getId(), resultado.get("campeaoId").longValue());
        MvcResult consulta = mockMvc.perform(get("/api/competicoes/{id}/resultado-final", competicaoId))
                .andExpect(status().isOk())
                .andReturn();
        assertEquals(resultado.get("campeaoId").longValue(),
                objectMapper.readTree(consulta.getResponse().getContentAsString())
                        .get("campeaoId").longValue());
        assertEquals("ENCERRADA", objectMapper.readTree(mockMvc
                .perform(get("/api/competicoes/{id}", competicaoId))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("status").stringValue());
        mockMvc.perform(put("/api/competicoes/{competicaoId}/partidas/{partidaId}/resultado",
                        competicaoId, partida.get("id").longValue())
                        .header("Authorization", "Bearer " + token(organizador))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"golsMandante":1,"golsVisitante":0}
                                """))
                .andExpect(status().isUnprocessableEntity());
    }

    private Usuario salvarUsuario() {
        String identificador = UUID.randomUUID().toString();
        return usuarioRepository.saveAndFlush(new Usuario(
                "Atleta " + identificador,
                identificador + "@example.com",
                identificador.substring(0, 11),
                "senha-valida-123",
                TipoUsuario.USER));
    }

    private List<Usuario> salvarUsuarios(int quantidade) {
        List<Usuario> usuarios = new ArrayList<>();
        for (int i = 0; i < quantidade; i++) {
            usuarios.add(salvarUsuario());
        }
        return usuarios;
    }

    private Long criarCompeticao(Usuario organizador, String tipo) throws Exception {
        String nome = "Competição " + UUID.randomUUID();
        MvcResult result = mockMvc.perform(post("/api/competicoes")
                        .header("Authorization", "Bearer " + token(organizador))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CompeticaoPayload(
                                nome, tipo, "INDIVIDUAL", null, new BigDecimal("10.00")))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").longValue();
    }

    private void inscreverEPagar(Usuario atleta, Long competicaoId) throws Exception {
        long inscricaoId = inscrever(atleta, competicaoId);
        mockMvc.perform(post("/api/inscricoes/{id}/pagamento", inscricaoId)
                        .header("Authorization", "Bearer " + token(atleta))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"metodo":"PIX"}
                                """))
                .andExpect(status().isOk());
    }

    private void inscreverEPagarTodos(List<Usuario> atletas, Long competicaoId) throws Exception {
        for (Usuario atleta : atletas) {
            inscreverEPagar(atleta, competicaoId);
        }
    }

    private long inscrever(Usuario atleta, Long competicaoId) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/inscricoes")
                        .header("Authorization", "Bearer " + token(atleta))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new InscricaoPayload(competicaoId))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").longValue();
    }

    private void iniciar(Long competicaoId, Usuario organizador) throws Exception {
        mockMvc.perform(patch("/api/competicoes/{id}/iniciar", competicaoId)
                        .header("Authorization", "Bearer " + token(organizador)))
                .andExpect(status().isOk());
    }

    private JsonNode gerar(Long competicaoId, Usuario usuario, int statusEsperado) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/competicoes/{id}/partidas/gerar", competicaoId)
                        .header("Authorization", "Bearer " + token(usuario)))
                .andExpect(status().is(statusEsperado))
                .andReturn();
        if (statusEsperado != 201) {
            return objectMapper.createArrayNode();
        }
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private void registrarPlacar(
            Long competicaoId,
            JsonNode partida,
            Usuario participanteUm,
            int golsUm,
            Usuario participanteDois,
            int golsDois,
            Usuario organizador) throws Exception {
        boolean participanteUmMandante = partida.get("mandanteId").longValue() == participanteUm.getId();
        int golsMandante = participanteUmMandante ? golsUm : golsDois;
        int golsVisitante = participanteUmMandante ? golsDois : golsUm;
        mockMvc.perform(put("/api/competicoes/{competicaoId}/partidas/{partidaId}/resultado",
                        competicaoId, partida.get("id").longValue())
                        .header("Authorization", "Bearer " + token(organizador))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new PlacarPayload(golsMandante, golsVisitante))))
                .andExpect(status().isOk());
    }

    private JsonNode encontrarPartida(JsonNode partidas, long idUm, long idDois) {
        for (JsonNode partida : partidas) {
            long mandanteId = partida.get("mandanteId").longValue();
            long visitanteId = partida.get("visitanteId").longValue();
            if ((mandanteId == idUm && visitanteId == idDois)
                    || (mandanteId == idDois && visitanteId == idUm)) {
                return partida;
            }
        }
        throw new AssertionError("Partida não encontrada para os participantes informados");
    }

    private JsonNode localizarClassificacao(JsonNode classificacoes, long participanteId) {
        for (JsonNode classificacao : classificacoes) {
            if (classificacao.get("participanteId").longValue() == participanteId) {
                return classificacao;
            }
        }
        throw new AssertionError("Participante não encontrado na classificação");
    }

    private Usuario localizarAtleta(List<Usuario> atletas, long id) {
        return atletas.stream()
                .filter(atleta -> atleta.getId() == id)
                .findFirst()
                .orElseThrow();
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

    private record CompeticaoPayload(
            String nome,
            String tipo,
            String modalidade,
            Integer quantidadeMembros,
            BigDecimal taxa) {
    }

    private record InscricaoPayload(Long competicaoId) {
    }

    private record PlacarPayload(int golsMandante, int golsVisitante) {
    }
}
