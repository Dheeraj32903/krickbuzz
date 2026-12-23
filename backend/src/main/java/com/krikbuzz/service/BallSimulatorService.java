package com.krikbuzz.service;

import com.krikbuzz.dto.BallResponse;
import com.krikbuzz.dto.MatchResponse;

public interface BallSimulatorService {
    void scheduledTick();
    BallResponse bowlNextBall(String matchId);
    void setSimulationEnabled(String matchId, boolean enabled);
    MatchResponse resetMatch(String matchId);
}
