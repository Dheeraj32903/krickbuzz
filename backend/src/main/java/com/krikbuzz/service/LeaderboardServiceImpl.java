package com.krikbuzz.service;

import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.krikbuzz.dto.LeaderboardEntryResponse;
import com.krikbuzz.exception.ResourceNotFoundException;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.repository.PredictionScoreRepository;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class LeaderboardServiceImpl implements LeaderboardService {
    private final MatchRepository matchRepository;
    private final PredictionScoreRepository predictionScoreRepository;

    @Override
    @Transactional(readOnly = true)
    public List<LeaderboardEntryResponse> getLeaderboard(String matchId) {
        if (!matchRepository.existsById(matchId)) {
            throw new ResourceNotFoundException("Match not found: " + matchId);
        }
        List<Object[]> rows = predictionScoreRepository.findLeaderboardByMatchId(matchId);
        List<LeaderboardEntryResponse> result = new ArrayList<>();
        int rank = 1;
        for (Object[] row : rows) {
            result.add(LeaderboardEntryResponse.builder()
                    .rank(rank++)
                    .userId(((Number) row[0]).longValue())
                    .name((String) row[1])
                    .points(((Number) row[2]).longValue())
                    .scoredPredictions(((Number) row[3]).longValue())
                    .correctPredictions(((Number) row[4]).longValue())
                    .build());
        }
        return result;
    }
}
