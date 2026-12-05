package br.com.soce.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import br.com.soce.dto.LoginRequest;
import br.com.soce.dto.RegistroRequest;
import br.com.soce.model.TipoUsuario;
import br.com.soce.model.Usuario;
import br.com.soce.repository.UsuarioRepository;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:auth-test;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "app.jwt.secret=soce-test-secret-with-at-least-thirty-two-bytes"
})
@AutoConfigureMockMvc
class AutenticacaoIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private JwtDecoder jwtDecoder;

        @Autowired
        private JwtEncoder jwtEncoder;

    @Test
    void registrarArmazenaHashEEmiteTokenComIdentidadeEPerfil() throws Exception {
        RegistroRequest request = novoRegistro();
        String token = registrar(request);

        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(request.email()).orElseThrow();
        assertNotEquals(request.senha(), usuario.getSenha());
        assertTrue(usuario.getSenha().startsWith("$2"));
        assertTrue(usuario.verificarSenha(request.senha()));

        Jwt jwt = jwtDecoder.decode(token);
        assertEquals(request.email(), jwt.getSubject());
        assertEquals(usuario.getId().intValue(), ((Number) jwt.getClaim("usuarioId")).intValue());
        assertEquals(TipoUsuario.USER.name(), jwt.getClaimAsString("perfil"));
        assertFalse(jwt.getClaims().containsKey("senha"));
    }

    @Test
    void rejeitaEmailOuCpfDuplicado() throws Exception {
        RegistroRequest request = novoRegistro();
        registrar(request);

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new RegistroRequest(
                                "Outro nome", request.email(), novoCpf(), "senha-valida-123"))))
                .andExpect(status().isConflict());
        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new RegistroRequest(
                                "Outro nome", novoEmail(), request.cpf(), "senha-valida-123"))))
                .andExpect(status().isConflict());
    }

    @Test
    void loginValidoEmiteTokenECredenciaisInvalidasNaoRevelamQualFalhou() throws Exception {
        RegistroRequest request = novoRegistro();
        registrar(request);

        MvcResult login = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(request.email(), request.senha()))))
                .andExpect(status().isOk())
                .andReturn();
        String token = objectMapper.readTree(login.getResponse().getContentAsString())
                .get("accessToken").stringValue();
        assertEquals(request.email(), jwtDecoder.decode(token).getSubject());

        String senhaErrada = mensagemErroLogin(new LoginRequest(request.email(), "senha-incorreta"));
        String emailInexistente = mensagemErroLogin(new LoginRequest(novoEmail(), request.senha()));
        assertEquals(senhaErrada, emailInexistente);
        assertEquals("Credenciais inválidas", senhaErrada);
    }

    @Test
    void validaEntradaEProtegeEscritasComTokenEPerfilReconhecido() throws Exception {
        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"\",\"email\":\"invalido\",\"cpf\":\"123\",\"senha\":\"123\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/competicoes"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/competicoes")
                        .header("X-Usuario-Id", "1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoCompeticao()))
                .andExpect(status().isUnauthorized());

        String token = registrar(novoRegistro());
        mockMvc.perform(post("/api/competicoes")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoCompeticao()))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/competicoes")
                        .header("Authorization", "Bearer token-invalido")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoCompeticao()))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/competicoes")
                        .header("Authorization", "Bearer " + tokenComPerfil("GUEST"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoCompeticao()))
                .andExpect(status().isForbidden());
    }

    private String registrar(RegistroRequest request) throws Exception {
        MvcResult result = mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode response = objectMapper.readTree(result.getResponse().getContentAsString());
        return response.get("accessToken").stringValue();
    }

    private String mensagemErroLogin(LoginRequest request) throws Exception {
        MvcResult result = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("erro").stringValue();
    }

    private RegistroRequest novoRegistro() {
        return new RegistroRequest("Usuário de teste", novoEmail(), novoCpf(), "senha-valida-123");
    }

    private String novoEmail() {
        return UUID.randomUUID() + "@example.com";
    }

    private String novoCpf() {
        long valor = Math.abs(UUID.randomUUID().getLeastSignificantBits() % 100_000_000_000L);
        return String.format("%011d", valor);
    }

    private String corpoCompeticao() {
        return """
                {"nome":"Competição teste","descricao":"Teste","tipo":"PONTOS_CORRIDOS",
                 "modalidade":"INDIVIDUAL","taxa":0}
                """;
    }

        private String tokenComPerfil(String perfil) {
                Instant agora = Instant.now();
                JwtClaimsSet claims = JwtClaimsSet.builder()
                                .issuer("soce")
                                .issuedAt(agora)
                                .expiresAt(agora.plus(1, ChronoUnit.MINUTES))
                                .subject("teste@example.com")
                                .claim("usuarioId", 1)
                                .claim("perfil", perfil)
                                .build();
                return jwtEncoder.encode(JwtEncoderParameters.from(
                                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        }
}