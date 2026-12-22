package com.krikbuzz.service;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import com.krikbuzz.dto.BallResponse;
import com.krikbuzz.exception.ServiceUnavailableException;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.websocket.MatchWebSocketHandler;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiClientServiceImpl implements AiClientService {

    private final BallRepository ballRepository;
    private final MatchWebSocketHandler webSocketHandler;

    @Value("${app.ai.service-url:http://localhost:8000}")
    private String aiServiceUrl;

    @Value("${app.ai.internal-key:}")
    private String internalApiKey;

    @Value("${app.ai.connect-timeout-ms:3000}")
    private int connectTimeoutMs;

    @Value("${app.ai.read-timeout-ms:10000}")
    private int readTimeoutMs;

    private RestClient restClient;

    @PostConstruct
    public void init() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(connectTimeoutMs);
        factory.setReadTimeout(readTimeoutMs);

        RestClient.Builder builder = RestClient.builder()
                .baseUrl(aiServiceUrl)
                .requestFactory(factory);
        if (internalApiKey != null && !internalApiKey.isBlank()) {
            builder.defaultHeader("X-Internal-Key", internalApiKey);
        }
        this.restClient = builder.build();
    }

    @Override
    @Async("commentaryExecutor")
    public void generateAndSaveCommentaryAsync(
            String matchId, long seq, BallResponse ball, String battingTeam, String bowlingTeam) {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("batting_team", battingTeam);
            payload.put("bowling_team", bowlingTeam);
            payload.put("innings", ball.getInnings());
            payload.put("over", ball.getOver());
            payload.put("ball_in_over", ball.getBallInOver());
            payload.put("batsman", ball.getBatsman());
            payload.put("bowler", ball.getBowler());
            payload.put("runs_off_bat", ball.getRunsOffBat());
            payload.put("extra_runs", ball.getExtraRuns());
            payload.put("extra_type", ball.getExtraType());
            payload.put("total_runs", ball.getTotalRuns());
            payload.put("is_legal", ball.isLegal());
            payload.put("is_wicket", ball.isWicket());
            payload.put("wicket_type", ball.getWicketType());
            payload.put("score_display", ball.getScoreRuns() + "/" + ball.getScoreWickets()
                    + " (" + ball.getScoreOvers() + " ov)");

            @SuppressWarnings("unchecked")
            Map<String, Object> response = restClient.post()
                    .uri("/ai/commentary")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(Map.class);

            if (response != null && response.get("commentary") instanceof String commentary
                    && !commentary.isBlank()) {
                ballRepository.findByMatchIdAndSeq(matchId, seq).ifPresent(entity -> {
                    entity.setAiCommentary(commentary.trim());
                    ballRepository.save(entity);
                });
                webSocketHandler.broadcastCommentary(matchId, seq, commentary.trim());
            }
        } catch (Exception ex) {
            log.warn("AI commentary unavailable for match={}, seq={}: {}", matchId, seq, ex.getMessage());
        }
    }

    @Override
    public ModerationResult moderateMessage(String text) {
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restClient.post()
                    .uri("/ai/moderate")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("text", text))
                    .retrieve()
                    .body(Map.class);

            if (response == null || !(response.get("allowed") instanceof Boolean allowed)) {
                throw new ServiceUnavailableException("AI moderation service returned an invalid response");
            }
            String reason = response.get("reason") instanceof String r ? r : "Message violates chat guidelines";
            return new ModerationResult(allowed, reason);
        } catch (ServiceUnavailableException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("AI moderation failed (failing closed): {}", ex.getMessage());
            throw new ServiceUnavailableException(
                    "Chat moderation service is temporarily unavailable. Please try again shortly.");
        }
    }

    @Override
    public String askMatch(String question, Map<String, Object> verifiedContext) {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("question", question);
            payload.put("context", verifiedContext);

            @SuppressWarnings("unchecked")
            Map<String, Object> response = restClient.post()
                    .uri("/ai/ask")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(Map.class);

            if (response == null || !(response.get("answer") instanceof String answer) || answer.isBlank()) {
                throw new ServiceUnavailableException("AI assistant returned an empty response");
            }
            return answer.trim();
        } catch (ServiceUnavailableException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("AI ask-match failed: {}", ex.getMessage());
            throw new ServiceUnavailableException(
                    "Ask the Match AI service is temporarily unavailable. Please try again shortly.");
        }
    }
}
