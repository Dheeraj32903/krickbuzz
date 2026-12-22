package com.krikbuzz.service;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.krikbuzz.dto.BallResponse;
import com.krikbuzz.dto.MatchResponse;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.exception.ResourceNotFoundException;
import com.krikbuzz.mapper.DtoMapper;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.InningsRepository;
import com.krikbuzz.repository.MatchRepository;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MatchServiceImpl implements MatchService {

    private final MatchRepository matchRepository;
    private final InningsRepository inningsRepository;
    private final BallRepository ballRepository;
    private final ScoreCalculator scoreCalculator;
    private final DtoMapper dtoMapper;

    @Override
    @Transactional(readOnly = true)
    public List<MatchResponse> getAllMatches() {
        return matchRepository.findAll().stream()
                .map(this::toMatchResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public MatchResponse getMatchById(String matchId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
        return toMatchResponse(match);
    }

    @Override
    @Transactional(readOnly = true)
    public List<BallResponse> getBallsSince(String matchId, long since) {
        if (!matchRepository.existsById(matchId)) {
            throw new ResourceNotFoundException("Match not found: " + matchId);
        }
        return ballRepository.findByMatchIdAndSeqGreaterThanOrderBySeqAsc(matchId, Math.max(0L, since))
                .stream()
                .map(dtoMapper::toBallResponse)
                .toList();
    }

    private MatchResponse toMatchResponse(Match match) {
        Innings currentInnings = inningsRepository
                .findByMatchIdAndInningsNumber(match.getId(), match.getCurrentInnings())
                .orElse(null);

        int legalBalls = currentInnings != null ? currentInnings.getLegalBalls() : 0;
        int currentOver = scoreCalculator.currentOverNumber(legalBalls);
        boolean currentOverStarted = ballRepository.existsByMatchIdAndInningsNumberAndOverNumber(
                match.getId(), match.getCurrentInnings(), currentOver);
        int nextPredictableOver = currentOverStarted ? currentOver + 1 : currentOver;

        return dtoMapper.toMatchResponse(match, currentInnings, nextPredictableOver);
    }
}
