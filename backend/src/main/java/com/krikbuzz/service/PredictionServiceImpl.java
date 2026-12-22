package com.krikbuzz.service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.krikbuzz.dto.PredictionRequest;
import com.krikbuzz.dto.PredictionResponse;
import com.krikbuzz.entity.Match;
import com.krikbuzz.entity.Prediction;
import com.krikbuzz.entity.PredictionScore;
import com.krikbuzz.entity.User;
import com.krikbuzz.exception.BadRequestException;
import com.krikbuzz.exception.ConflictException;
import com.krikbuzz.exception.ResourceNotFoundException;
import com.krikbuzz.mapper.DtoMapper;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.repository.PredictionRepository;
import com.krikbuzz.repository.PredictionScoreRepository;
import com.krikbuzz.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class PredictionServiceImpl implements PredictionService {
    private final MatchRepository matchRepository;
    private final BallRepository ballRepository;
    private final PredictionRepository predictionRepository;
    private final PredictionScoreRepository predictionScoreRepository;
    private final AuthService authService;
    private final ScoreCalculator scoreCalculator;
    private final DtoMapper dtoMapper;

    @Override
    @Transactional
    public PredictionResponse submitPrediction(String matchId, PredictionRequest request) {
        Long userId = SecurityUtils.requireCurrentUserId();
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
        User user = authService.getUserEntityById(userId);

        if ("COMPLETED".equalsIgnoreCase(match.getStatus())) {
            throw new ConflictException("Predictions are closed: match is COMPLETED");
        }
        if (request.getInnings() < 1 || request.getInnings() > 2) {
            throw new BadRequestException("Innings must be 1 or 2");
        }
        if (request.getInnings() < match.getCurrentInnings()) {
            throw new ConflictException("Predictions are locked for completed innings " + request.getInnings());
        }
        if (request.getOver() > match.getOversLimit()) {
            throw new BadRequestException("Over cannot exceed match limit of " + match.getOversLimit());
        }
        if (ballRepository.existsByMatchIdAndInningsNumberAndOverNumber(
                matchId, request.getInnings(), request.getOver())) {
            throw new ConflictException("Predictions are locked: over " + request.getOver() + " has already started");
        }
        if (predictionRepository.existsByMatchIdAndUserIdAndInningsNumberAndOverNumber(
                matchId, user.getId(), request.getInnings(), request.getOver())) {
            throw new ConflictException("You have already predicted innings "
                    + request.getInnings() + " over " + request.getOver());
        }

        Prediction saved = predictionRepository.save(Prediction.builder()
                .match(match)
                .user(user)
                .inningsNumber(request.getInnings())
                .overNumber(request.getOver())
                .bucket(request.getBucket())
                .build());
        return dtoMapper.toPredictionResponse(saved, null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PredictionResponse> getMyPredictions(String matchId) {
        Long userId = SecurityUtils.requireCurrentUserId();
        if (!matchRepository.existsById(matchId)) {
            throw new ResourceNotFoundException("Match not found: " + matchId);
        }
        List<Prediction> predictions = predictionRepository
                .findByMatchIdAndUserIdOrderByInningsNumberDescOverNumberDesc(matchId, userId);
        Map<Long, PredictionScore> scoresByPredictionId = predictionScoreRepository
                .findByMatchIdAndUserId(matchId, userId).stream()
                .collect(Collectors.toMap(ps -> ps.getPrediction().getId(), ps -> ps));
        return predictions.stream()
                .map(p -> dtoMapper.toPredictionResponse(p, scoresByPredictionId.get(p.getId())))
                .toList();
    }

    @Override
    @Transactional
    public void scoreCompletedOver(String matchId, int inningsNumber, int overNumber) {
        List<Prediction> predictions = predictionRepository
                .findByMatchIdAndInningsNumberAndOverNumber(matchId, inningsNumber, overNumber);
        if (predictions.isEmpty()) return;
        int actualRuns = ballRepository.sumTotalRunsByMatchAndInningsAndOver(matchId, inningsNumber, overNumber);
        for (Prediction prediction : predictions) {
            if (predictionScoreRepository.existsByPredictionId(prediction.getId())) continue;
            int points = scoreCalculator.scorePrediction(prediction.getBucket(), actualRuns);
            predictionScoreRepository.save(PredictionScore.builder()
                    .prediction(prediction)
                    .match(prediction.getMatch())
                    .user(prediction.getUser())
                    .inningsNumber(inningsNumber)
                    .overNumber(overNumber)
                    .actualRuns(actualRuns)
                    .points(points)
                    .build());
        }
        log.info("Scored {} predictions for match={}, innings={}, over={}, actualRuns={}",
                predictions.size(), matchId, inningsNumber, overNumber, actualRuns);
    }
}
