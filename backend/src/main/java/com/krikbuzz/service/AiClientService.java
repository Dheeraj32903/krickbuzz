package com.krikbuzz.service;

import java.util.Map;
import com.krikbuzz.dto.BallResponse;

public interface AiClientService {
    record ModerationResult(boolean allowed, String reason) {}
    void generateAndSaveCommentaryAsync(String matchId, long seq, BallResponse ball, String battingTeam, String bowlingTeam);
    ModerationResult moderateMessage(String text);
    String askMatch(String question, Map<String, Object> verifiedContext);
}
