package com.krikbuzz.service;

import java.util.List;
import com.krikbuzz.dto.PredictionRequest;
import com.krikbuzz.dto.PredictionResponse;

public interface PredictionService {
    PredictionResponse submitPrediction(String matchId, PredictionRequest request);
    List<PredictionResponse> getMyPredictions(String matchId);
    void scoreCompletedOver(String matchId, int inningsNumber, int overNumber);
}
