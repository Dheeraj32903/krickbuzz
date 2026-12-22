package com.krikbuzz;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.dto.LoginRequest;
import com.krikbuzz.dto.SignupRequest;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.entity.User;
import com.krikbuzz.exception.ConflictException;
import com.krikbuzz.repository.InningsRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.repository.UserRepository;
import com.krikbuzz.service.AiClientService;
import com.krikbuzz.service.BallSimulatorService;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityAndSimulatorTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MatchRepository matchRepository;

    @Autowired
    private InningsRepository inningsRepository;

    @Autowired
    private BallSimulatorService ballSimulatorService;

    @MockitoBean
    private AiClientService aiClientService;

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Test
    void rejectsMalformedExpiredWrongPasswordAndReflectsRoleChange() throws Exception {
        // Malformed token -> 401
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer not-a-valid-jwt"))
                .andExpect(status().isUnauthorized());

        // Missing token on protected endpoint -> 401
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());

        // Expired token -> 401
        String expired = Jwts.builder()
                .setIssuer("krikbuzz-live")
                .setSubject("admin@krikbuzz.test")
                .setIssuedAt(new Date(System.currentTimeMillis() - 120_000))
                .setExpiration(new Date(System.currentTimeMillis() - 60_000))
                .setId(UUID.randomUUID().toString())
                .signWith(Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8)), SignatureAlgorithm.HS256)
                .compact();

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + expired))
                .andExpect(status().isUnauthorized());

        // Signup a new user (always FAN)
        SignupRequest signup = SignupRequest.builder()
                .name("Role Check User")
                .email("rolecheck@krikbuzz.test")
                .password("StrongPass123!")
                .build();

        MvcResult res = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(signup)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("FAN"))
                .andReturn();

        String token = objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();

        // Wrong password -> 401
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(LoginRequest.builder()
                                .email("rolecheck@krikbuzz.test")
                                .password("WrongPassword!")
                                .build())))
                .andExpect(status().isUnauthorized());

        // FAN cannot simulate -> 403
        mockMvc.perform(post("/api/matches/demo/simulate")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        // Promote user in DB to ADMIN; existing JWT should reflect current DB role immediately
        User user = userRepository.findByEmailIgnoreCase("rolecheck@krikbuzz.test").orElseThrow();
        user.setRole("ADMIN");
        userRepository.save(user);

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));

        // Invalid future innings (innings 3) prediction -> 400
        mockMvc.perform(post("/api/matches/demo/predictions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"innings\":3,\"over\":1,\"bucket\":\"6-10\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void simulatorStopsAfterTwoInningsAndSetsCompletedResult() {
        String matchId = "two-innings-test";
        Match match = matchRepository.save(Match.builder()
                .id(matchId)
                .title("Test 2-Over Match")
                .teamA("India")
                .teamB("Australia")
                .status("LIVE")
                .currentInnings(1)
                .oversLimit(1)
                .nextSeq(0L)
                .simEnabled(true)
                .build());

        inningsRepository.save(Innings.builder()
                .match(match)
                .inningsNumber(1)
                .battingTeam("India")
                .bowlingTeam("Australia")
                .totalRuns(0)
                .wickets(0)
                .legalBalls(0)
                .completed(false)
                .build());

        // Drive match until completion (1 over per innings -> finishes quickly)
        for (int i = 0; i < 60; i++) {
            Match m = matchRepository.findById(matchId).orElseThrow();
            if ("COMPLETED".equals(m.getStatus())) break;
            ballSimulatorService.bowlNextBall(matchId);
        }

        Match finished = matchRepository.findById(matchId).orElseThrow();
        assertEquals("COMPLETED", finished.getStatus());
        assertFalse(finished.isSimEnabled());
        assertNotNull(finished.getResult());
        assertEquals(2, inningsRepository.findByMatchIdOrderByInningsNumberAsc(matchId).size());

        // Bowling after COMPLETED must throw ConflictException (never creates a 3rd innings)
        assertThrows(ConflictException.class, () -> ballSimulatorService.bowlNextBall(matchId));
    }

    @Test
    void simulatorTracksStrikerNonStrikerAndRotatesBowlerAcrossOvers() {
        String matchId = "rules-test";
        Match match = matchRepository.save(Match.builder()
                .id(matchId)
                .title("Cricket Rules Test")
                .teamA("India")
                .teamB("Australia")
                .status("LIVE")
                .currentInnings(1)
                .oversLimit(2)
                .nextSeq(0L)
                .simEnabled(true)
                .build());

        inningsRepository.save(Innings.builder()
                .match(match)
                .inningsNumber(1)
                .battingTeam("India")
                .bowlingTeam("Australia")
                .totalRuns(0)
                .wickets(0)
                .legalBalls(0)
                .completed(false)
                .build());

        String over1Bowler = null;
        String over2Bowler = null;
        for (int i = 0; i < 20; i++) {
            var ball = ballSimulatorService.bowlNextBall(matchId);
            assertNotNull(ball.getBatsman());
            assertNotNull(ball.getNonStriker());
            assertNotEquals(ball.getBatsman(), ball.getNonStriker());
            if (ball.getOver() == 1) over1Bowler = ball.getBowler();
            if (ball.getOver() == 2) {
                over2Bowler = ball.getBowler();
                break;
            }
        }
        assertNotNull(over1Bowler);
        assertNotNull(over2Bowler);
        assertNotEquals(over1Bowler, over2Bowler, "Same bowler must not bowl consecutive overs");
    }
}
