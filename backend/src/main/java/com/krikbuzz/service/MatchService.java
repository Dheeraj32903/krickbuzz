package com.krikbuzz.service;

import java.util.List;
import com.krikbuzz.dto.BallResponse;
import com.krikbuzz.dto.MatchResponse;

public interface MatchService {
    List<MatchResponse> getAllMatches();
    MatchResponse getMatchById(String matchId);
    List<BallResponse> getBallsSince(String matchId, long since);
}
