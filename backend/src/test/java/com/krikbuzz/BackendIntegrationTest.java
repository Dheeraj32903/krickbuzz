package com.krikbuzz;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.dto.LoginRequest;
import com.krikbuzz.dto.SignupRequest;
import com.krikbuzz.entity.User;
import com.krikbuzz.exception.ServiceUnavailableException;
import com.krikbuzz.repository.UserRepository;
import com.krikbuzz.service.AiClientService;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class BackendIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockitoBean
    private AiClientService aiClientService;

    private static String fanToken;
    private static String adminToken;

    @Test
    @Order(1)
    void healthEndpointReturnsOk() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    @Order(2)
    void signupAndLoginWorkAndEnforceRbac() throws Exception {
        // Fan signup
        SignupRequest signup = SignupRequest.builder()
                .name("Ravi Fan")
                .email("ravi@krikbuzz.test")
                .password("FanPass123!")
                .build();

        MvcResult signupRes = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(signup)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("FAN"))
                .andReturn();

        fanToken = objectMapper.readTree(signupRes.getResponse().getContentAsString()).get("token").asText();

        // Duplicate email rejected with 409
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(signup)))
                .andExpect(status().isConflict());

        // Unauthenticated simulate -> 401
        mockMvc.perform(post("/api/matches/demo/simulate"))
                .andExpect(status().isUnauthorized());

        // FAN simulate -> 403
        mockMvc.perform(post("/api/matches/demo/simulate")
                        .header("Authorization", "Bearer " + fanToken))
                .andExpect(status().isForbidden());

        // Create test ADMIN directly in test DB and log in -> 200
        userRepository.save(User.builder()
                .name("Test Admin")
                .email("admin@krikbuzz.test")
                .passwordHash(passwordEncoder.encode("AdminPass123!"))
                .role("ADMIN")
                .build());

        LoginRequest adminLogin = LoginRequest.builder()
                .email("admin@krikbuzz.test")
                .password("AdminPass123!")
                .build();

        MvcResult adminRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(adminLogin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andReturn();

        adminToken = objectMapper.readTree(adminRes.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    @Order(3)
    void demoMatchSeededAndAdminCanSimulateWithIncreasingSeq() throws Exception {
        mockMvc.perform(get("/api/matches"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("demo"));

        // Submit prediction BEFORE over 1 starts
        mockMvc.perform(post("/api/matches/demo/predictions")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"innings\":1,\"over\":1,\"bucket\":\"6-10\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bucket").value("6-10"));

        // Duplicate prediction -> 409
        mockMvc.perform(post("/api/matches/demo/predictions")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"innings\":1,\"over\":1,\"bucket\":\"11+\"}"))
                .andExpect(status().isConflict());

        // Admin steps 1 ball -> seq=1
        mockMvc.perform(post("/api/matches/demo/simulate")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"STEP\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ball.seq").value(1));

        // Predicting over 1 AFTER ball 1 was bowled -> 409 locked
        mockMvc.perform(post("/api/matches/demo/predictions")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"innings\":1,\"over\":1,\"bucket\":\"0-5\"}"))
                .andExpect(status().isConflict());

        // Complete over 1 (step until legalBalls >= 6)
        for (int i = 0; i < 15; i++) {
            MvcResult res = mockMvc.perform(get("/api/matches/demo")).andReturn();
            int legalBalls = objectMapper.readTree(res.getResponse().getContentAsString()).get("legalBalls").asInt();
            if (legalBalls >= 6) break;
            mockMvc.perform(post("/api/matches/demo/simulate")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"action\":\"STEP\"}"))
                    .andExpect(status().isOk());
        }

        // Recovery API returns { "balls": [...] } with seq > 1 strictly ordered
        MvcResult ballsRes = mockMvc.perform(get("/api/matches/demo/balls?since=1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balls").isArray())
                .andReturn();
        JsonNode balls = objectMapper.readTree(ballsRes.getResponse().getContentAsString()).get("balls");
        long prevSeq = 1;
        for (JsonNode b : balls) {
            long seq = b.get("seq").asLong();
            org.junit.jupiter.api.Assertions.assertTrue(seq > prevSeq);
            prevSeq = seq;
        }

        // Leaderboard should now contain Ravi Fan (scored after over 1 completed)
        mockMvc.perform(get("/api/matches/demo/leaderboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Ravi Fan"));
    }

    @Test
    @Order(4)
    void chatModerationAndFailClosedAndRateLimitWork() throws Exception {
        // Rejected abusive message -> 422
        when(aiClientService.moderateMessage("bad word test"))
                .thenReturn(new AiClientService.ModerationResult(false, "Abusive language"));
        mockMvc.perform(post("/api/matches/demo/chat")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"bad word test\"}"))
                .andExpect(status().isUnprocessableEntity());

        // AI service down -> 503 fail closed
        when(aiClientService.moderateMessage("ai down test"))
                .thenThrow(new ServiceUnavailableException("AI unavailable"));
        mockMvc.perform(post("/api/matches/demo/chat")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"ai down test\"}"))
                .andExpect(status().isServiceUnavailable());

        // Approved messages (already consumed 2 rate limit slots above, so 3 more succeed, 6th hits 429)
        when(aiClientService.moderateMessage(anyString()))
                .thenReturn(new AiClientService.ModerationResult(true, ""));
        for (int i = 1; i <= 3; i++) {
            mockMvc.perform(post("/api/matches/demo/chat")
                            .header("Authorization", "Bearer " + fanToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"text\":\"Nice shot " + i + "!\"}"))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.userName").value("Ravi Fan"));
        }

        // 6th message within 10s -> 429 Too Many Requests
        mockMvc.perform(post("/api/matches/demo/chat")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"Too fast!\"}"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    @Order(5)
    void askMatchReturnsGroundedAnswerFormat() throws Exception {
        when(aiClientService.askMatch(anyString(), anyMap()))
                .thenReturn("India have completed 1 over.");

        mockMvc.perform(post("/api/matches/demo/ask")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"How many overs are completed?\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answer").value("India have completed 1 over."));
    }
}
