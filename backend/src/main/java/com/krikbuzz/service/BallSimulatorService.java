package com.krikbuzz.service;

import com.krikbuzz.dto.BallResponse;

public interface BallSimulatorService {
    void scheduledTick();
    BallResponse bowlNextBall(String matchId);
    void setSimulationEnabled(String matchId, boolean enabled);
}
