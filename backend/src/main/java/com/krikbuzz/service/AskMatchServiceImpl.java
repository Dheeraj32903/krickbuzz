package com.krikbuzz.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.krikbuzz.dto.AskResponse;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.exception.ResourceNotFoundException;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.InningsRepository;
import com.krikbuzz.repository.MatchRepository;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AskMatchServiceImpl implements AskMatchService {
    private final MatchRepository matchRepository;
    private final InningsRepository inningsRepository;
    private final BallRepository ballRepository;
    private final ScoreCalculator scoreCalculator;
    private final AiClientService aiClientService;

    @Override
    @Transactional(readOnly = true)
    public AskResponse ask(String matchId, String question) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
        Innings currentInnings = inningsRepository
                .findByMatchIdAndInningsNumber(matchId, match.getCurrentInnings())
                .orElse(null);

        Map<String, Object> context = new LinkedHashMap<>();
        context.put("match_id", match.getId());
        context.put("title", match.getTitle());
        context.put("team_a", match.getTeamA());
        context.put("team_b", match.getTeamB());
        context.put("status", match.getStatus());
        context.put("current_innings", match.getCurrentInnings());
        context.put("overs_limit", match.getOversLimit());
        if (match.getTargetRuns() != null) {
            context.put("target_runs", match.getTargetRuns());
        }
        if (match.getResult() != null) {
            context.put("result", match.getResult());
        }

        if (currentInnings != null) {
            context.put("batting_team", currentInnings.getBattingTeam());
            context.put("bowling_team", currentInnings.getBowlingTeam());
            context.put("striker", currentInnings.getStrikerName());
            context.put("non_striker", currentInnings.getNonStrikerName());
            context.put("current_bowler", currentInnings.getCurrentBowlerName());
            context.put("total_runs", currentInnings.getTotalRuns());
            context.put("wickets", currentInnings.getWickets());
            context.put("overs", scoreCalculator.formatOvers(currentInnings.getLegalBalls()));
            context.put("run_rate", scoreCalculator.calculateRunRate(
                    currentInnings.getTotalRuns(), currentInnings.getLegalBalls()));

            int totalBallsLimit = match.getOversLimit() * 6;
            context.put("balls_remaining", Math.max(0, totalBallsLimit - currentInnings.getLegalBalls()));
            if (match.getCurrentInnings() == 2 && match.getTargetRuns() != null) {
                context.put("runs_needed_to_win", Math.max(0, match.getTargetRuns() - currentInnings.getTotalRuns()));
            }

            List<Ball> inningsBalls = ballRepository
                    .findByMatchIdAndInningsNumberOrderBySeqAsc(matchId, currentInnings.getInningsNumber());

            context.put("runs_per_over", inningsBalls.stream()
                    .collect(Collectors.groupingBy(Ball::getOverNumber, TreeMap::new,
                            Collectors.summingInt(Ball::getTotalRuns))));

            Map<String, Integer> batterRuns = new LinkedHashMap<>();
            Map<String, Integer> boundariesByBatter = new LinkedHashMap<>();
            Map<String, Integer> bowlerWickets = new LinkedHashMap<>();
            for (Ball b : inningsBalls) {
                batterRuns.merge(b.getBatsmanName(), b.getRunsOffBat(), Integer::sum);
                if (b.getRunsOffBat() == 4 || b.getRunsOffBat() == 6) {
                    boundariesByBatter.merge(b.getBatsmanName(), 1, Integer::sum);
                }
                // Run-outs are team wickets and do NOT count as bowler wickets in cricket.
                boolean isRunOut = b.getWicketType() != null && "run out".equalsIgnoreCase(b.getWicketType().trim());
                if (b.isWicket() && !isRunOut) {
                    bowlerWickets.merge(b.getBowlerName(), 1, Integer::sum);
                }
            }
            context.put("batter_runs_this_innings", batterRuns);
            context.put("boundaries_by_batter", boundariesByBatter);
            context.put("bowler_wickets_this_innings", bowlerWickets);
            context.put("fours", inningsBalls.stream().filter(b -> b.getRunsOffBat() == 4).count());
            context.put("sixes", inningsBalls.stream().filter(b -> b.getRunsOffBat() == 6).count());
            context.put("extras", inningsBalls.stream().mapToLong(Ball::getExtraRuns).sum());
            context.put("wickets_list", ballRepository
                    .findByMatchIdAndInningsNumberAndWicketTrueOrderBySeqAsc(matchId, currentInnings.getInningsNumber())
                    .stream().map(b -> Map.of(
                            "over", b.getOverNumber() + "." + b.getBallInOver(),
                            "batsman", b.getBatsmanName(),
                            "bowler", b.getBowlerName(),
                            "type", b.getWicketType() != null ? b.getWicketType() : "Out"))
                    .toList());
            context.put("recent_balls_latest_first", ballRepository
                    .findTop12ByMatchIdAndInningsNumberOrderBySeqDesc(matchId, currentInnings.getInningsNumber())
                    .stream().map(b -> {
                        Map<String, Object> rb = new LinkedHashMap<>();
                        rb.put("seq", b.getSeq());
                        rb.put("over", b.getOverNumber());
                        rb.put("ball_in_over", b.getBallInOver());
                        rb.put("batsman", b.getBatsmanName());
                        rb.put("bowler", b.getBowlerName());
                        rb.put("runs_off_bat", b.getRunsOffBat());
                        rb.put("extra_type", b.getExtraType());
                        rb.put("extra_runs", b.getExtraRuns());
                        rb.put("total_runs", b.getTotalRuns());
                        rb.put("is_wicket", b.isWicket());
                        rb.put("score", b.getScoreSnapshotRuns() + "/" + b.getScoreSnapshotWickets());
                        return rb;
                    }).toList());
        }

        return AskResponse.builder()
                .answer(aiClientService.askMatch(question.trim(), context))
                .build();
    }
}
