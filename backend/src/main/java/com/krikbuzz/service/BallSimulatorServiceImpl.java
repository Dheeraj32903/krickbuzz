package com.krikbuzz.service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Random;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;
import com.krikbuzz.dto.BallResponse;
import com.krikbuzz.dto.MatchResponse;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.exception.ConflictException;
import com.krikbuzz.exception.ResourceNotFoundException;
import com.krikbuzz.mapper.DtoMapper;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.ChatMessageRepository;
import com.krikbuzz.repository.InningsRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.repository.PredictionRepository;
import com.krikbuzz.repository.PredictionScoreRepository;
import com.krikbuzz.websocket.MatchWebSocketHandler;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class BallSimulatorServiceImpl implements BallSimulatorService {

    private static final int MAX_INNINGS = 2;

    private static final List<String> TEAM_A_BATTERS = List.of(
            "R. Sharma", "V. Kohli", "S. Yadav", "H. Pandya", "R. Pant",
            "R. Jadeja", "S. Gill", "A. Patel", "J. Bumrah", "K. Yadav", "M. Siraj");
    private static final List<String> TEAM_B_BATTERS = List.of(
            "T. Head", "M. Marsh", "S. Smith", "G. Maxwell", "M. Stoinis",
            "J. Inglis", "P. Cummins", "M. Starc", "A. Zampa", "J. Hazlewood", "N. Ellis");
    private static final List<String> TEAM_A_BOWLERS = List.of(
            "J. Bumrah", "M. Siraj", "H. Pandya", "K. Yadav", "A. Patel");
    private static final List<String> TEAM_B_BOWLERS = List.of(
            "M. Starc", "P. Cummins", "J. Hazlewood", "A. Zampa", "G. Maxwell");
    private static final List<String> WICKET_TYPES = List.of(
            "Caught", "Bowled", "LBW", "Caught Behind", "Run Out");

    private final Random random = new Random();
    private final MatchRepository matchRepository;
    private final InningsRepository inningsRepository;
    private final BallRepository ballRepository;
    private final PredictionRepository predictionRepository;
    private final PredictionScoreRepository predictionScoreRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ScoreCalculator scoreCalculator;
    private final PredictionService predictionService;
    private final MatchWebSocketHandler webSocketHandler;
    private final AiClientService aiClientService;
    private final DtoMapper dtoMapper;
    private final TransactionTemplate transactionTemplate;

    @Value("${app.simulator.enabled:true}")
    private boolean globalSimulatorEnabled;

    @Value("${app.simulator.demo-auto-reset-seconds:35}")
    private int demoAutoResetSeconds;

    private volatile Instant demoCompletedAt;

    @Override
    @Scheduled(fixedRateString = "${app.simulator.interval-ms:3000}", initialDelay = 3000)
    public void scheduledTick() {
        if (!globalSimulatorEnabled) return;
        for (Match match : matchRepository.findBySimEnabledTrueAndStatus("LIVE")) {
            try {
                transactionTemplate.executeWithoutResult(status -> bowlNextBall(match.getId()));
            } catch (ConflictException ex) {
                log.debug("Skipping completed match={}: {}", match.getId(), ex.getMessage());
            } catch (Exception ex) {
                log.error("Simulator tick failed for match={}: {}", match.getId(), ex.getMessage());
            }
        }
        checkDemoAutoReset();
    }

    private void checkDemoAutoReset() {
        if (demoAutoResetSeconds <= 0) return;
        matchRepository.findById("demo").ifPresent(demo -> {
            if ("COMPLETED".equalsIgnoreCase(demo.getStatus())) {
                Instant now = Instant.now();
                if (demoCompletedAt == null) {
                    demoCompletedAt = now;
                    log.info("Demo match completed; auto-resetting in {}s", demoAutoResetSeconds);
                } else if (Duration.between(demoCompletedAt, now).getSeconds() >= demoAutoResetSeconds) {
                    try {
                        transactionTemplate.executeWithoutResult(status -> resetMatch("demo"));
                    } catch (Exception ex) {
                        log.error("Auto-reset failed for demo match: {}", ex.getMessage());
                    }
                }
            } else {
                demoCompletedAt = null;
            }
        });
    }

    @Override
    @Transactional
    public BallResponse bowlNextBall(String matchId) {
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));

        if ("COMPLETED".equalsIgnoreCase(match.getStatus())) {
            throw new ConflictException("Match " + matchId + " is already COMPLETED: " + match.getResult());
        }
        if (match.getCurrentInnings() > MAX_INNINGS) {
            completeMatch(match);
            throw new ConflictException("Match " + matchId + " is already COMPLETED");
        }

        Innings innings = inningsRepository
                .findByMatchIdAndInningsNumber(matchId, match.getCurrentInnings())
                .orElseGet(() -> createInnings(match, match.getCurrentInnings()));

        if (innings.isCompleted()) {
            if (innings.getInningsNumber() >= MAX_INNINGS) {
                completeMatch(match);
                throw new ConflictException("Match " + matchId + " is already COMPLETED");
            }
            innings = startSecondInnings(match, innings);
        }

        boolean isTeamA = innings.getBattingTeam().equals(match.getTeamA());
        List<String> batters = isTeamA ? TEAM_A_BATTERS : TEAM_B_BATTERS;
        List<String> bowlers = isTeamA ? TEAM_B_BOWLERS : TEAM_A_BOWLERS;

        // Ensure crease state is initialized (handles matches created before this upgrade)
        ensureCreaseInitialized(innings, batters, bowlers);

        String striker = innings.getStrikerName();
        String nonStriker = innings.getNonStrikerName();
        String bowler = innings.getCurrentBowlerName();

        int currentLegalBalls = innings.getLegalBalls();
        int overNumber = scoreCalculator.currentOverNumber(currentLegalBalls);
        Outcome outcome = generateOutcome();

        int newLegalBalls = outcome.legal() ? currentLegalBalls + 1 : currentLegalBalls;
        int ballInOver = outcome.legal() ? ((newLegalBalls - 1) % 6) + 1 : 0;
        int totalRunsThisBall = outcome.runsOffBat() + outcome.extraRuns();
        int newTotalRuns = innings.getTotalRuns() + totalRunsThisBall;
        int newWickets = outcome.wicket() ? Math.min(10, innings.getWickets() + 1) : innings.getWickets();

        long nextSeq = match.getNextSeq() + 1;
        match.setNextSeq(nextSeq);
        innings.setTotalRuns(newTotalRuns);
        innings.setWickets(newWickets);
        innings.setLegalBalls(newLegalBalls);

        Ball savedBall = ballRepository.save(Ball.builder()
                .match(match)
                .innings(innings)
                .inningsNumber(innings.getInningsNumber())
                .seq(nextSeq)
                .overNumber(overNumber)
                .ballInOver(ballInOver)
                .runsOffBat(outcome.runsOffBat())
                .extraRuns(outcome.extraRuns())
                .extraType(outcome.extraType())
                .totalRuns(totalRunsThisBall)
                .legal(outcome.legal())
                .wicket(outcome.wicket())
                .wicketType(outcome.wicketType())
                .batsmanName(striker)
                .nonStrikerName(nonStriker)
                .bowlerName(bowler)
                .scoreSnapshotRuns(newTotalRuns)
                .scoreSnapshotWickets(newWickets)
                .scoreSnapshotOvers(scoreCalculator.formatOvers(newLegalBalls))
                .build());

        // Apply cricket crease rules:
        // 1. Dismissed striker is replaced by next batter in batting order.
        String nextStriker = striker;
        String nextNonStriker = nonStriker;
        if (outcome.wicket() && newWickets < 10 && innings.getNextBatterIndex() < batters.size()) {
            nextStriker = batters.get(innings.getNextBatterIndex());
            innings.setNextBatterIndex(innings.getNextBatterIndex() + 1);
        }

        // 2. Rotate strike on odd completed runs (batter runs or byes/leg-byes).
        int runningRuns = ("NONE".equals(outcome.extraType()) || "BYE".equals(outcome.extraType()) || "LEG_BYE".equals(outcome.extraType()))
                ? totalRunsThisBall
                : outcome.runsOffBat();
        if (runningRuns % 2 == 1) {
            String tmp = nextStriker;
            nextStriker = nextNonStriker;
            nextNonStriker = tmp;
        }

        boolean overCompleted = outcome.legal() && (newLegalBalls % 6 == 0);
        boolean targetChased = innings.getInningsNumber() == 2
                && match.getTargetRuns() != null
                && newTotalRuns >= match.getTargetRuns();
        boolean inningsEnded = newWickets >= 10
                || newLegalBalls >= (match.getOversLimit() * 6)
                || targetChased;

        // 3. End-of-over strike rotation & bowler change (no consecutive overs by same bowler).
        if (overCompleted && !inningsEnded) {
            String tmp = nextStriker;
            nextStriker = nextNonStriker;
            nextNonStriker = tmp;

            innings.setLastBowlerName(bowler);
            innings.setCurrentBowlerName(pickNextBowler(bowlers, bowler, overNumber));
        }

        innings.setStrikerName(nextStriker);
        innings.setNonStrikerName(nextNonStriker);

        if (overCompleted || inningsEnded) {
            predictionService.scoreCompletedOver(matchId, innings.getInningsNumber(), overNumber);
        }

        if (inningsEnded) {
            innings.setCompleted(true);
            inningsRepository.save(innings);
            if (innings.getInningsNumber() == 1) {
                startSecondInnings(match, innings);
            } else {
                completeMatch(match);
            }
        } else {
            inningsRepository.save(innings);
        }
        matchRepository.save(match);

        BallResponse ballResponse = dtoMapper.toBallResponse(savedBall);
        String battingTeam = innings.getBattingTeam();
        String bowlingTeam = innings.getBowlingTeam();

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                webSocketHandler.broadcastBall(matchId, ballResponse);
                aiClientService.generateAndSaveCommentaryAsync(
                        matchId, ballResponse.getSeq(), ballResponse, battingTeam, bowlingTeam);
            }
        });
        return ballResponse;
    }

    @Override
    @Transactional
    public void setSimulationEnabled(String matchId, boolean enabled) {
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
        if (enabled && "COMPLETED".equalsIgnoreCase(match.getStatus())) {
            throw new ConflictException("Cannot restart a COMPLETED match.");
        }
        match.setSimEnabled(enabled);
        match.setStatus(enabled ? "LIVE" : "PAUSED");
        matchRepository.save(match);
    }

    @Override
    @Transactional
    public MatchResponse resetMatch(String matchId) {
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));

        // Clear match-scoped state in FK-safe order while keeping user accounts permanent.
        predictionScoreRepository.deleteByMatchId(matchId);
        predictionRepository.deleteByMatchId(matchId);
        ballRepository.deleteByMatchId(matchId);
        chatMessageRepository.deleteByMatchId(matchId);
        inningsRepository.deleteByMatchId(matchId);

        match.setStatus("LIVE");
        match.setCurrentInnings(1);
        match.setNextSeq(0L);
        match.setTargetRuns(null);
        match.setResult(null);
        match.setSimEnabled(true);
        matchRepository.save(match);

        Innings freshInnings = createInnings(match, 1);
        if ("demo".equals(matchId)) {
            demoCompletedAt = null;
        }

        MatchResponse response = dtoMapper.toMatchResponse(match, freshInnings, 1);
        log.info("Reset match={} to LIVE Innings 1 (fresh chat, predictions, balls)", matchId);

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    webSocketHandler.broadcastMatchReset(matchId, response);
                }
            });
        }
        return response;
    }

    private void ensureCreaseInitialized(Innings innings, List<String> batters, List<String> bowlers) {
        if (innings.getStrikerName() == null || innings.getStrikerName().isBlank()) {
            innings.setStrikerName(batters.get(0));
        }
        if (innings.getNonStrikerName() == null || innings.getNonStrikerName().isBlank()) {
            innings.setNonStrikerName(batters.get(1));
        }
        if (innings.getCurrentBowlerName() == null || innings.getCurrentBowlerName().isBlank()) {
            innings.setCurrentBowlerName(bowlers.get(0));
        }
        if (innings.getNextBatterIndex() < 2) {
            innings.setNextBatterIndex(Math.min(batters.size(), innings.getWickets() + 2));
        }
    }

    private String pickNextBowler(List<String> bowlers, String lastBowler, int completedOverNumber) {
        String candidate = bowlers.get(completedOverNumber % bowlers.size());
        if (candidate.equals(lastBowler) && bowlers.size() > 1) {
            candidate = bowlers.get((completedOverNumber + 1) % bowlers.size());
        }
        return candidate;
    }

    private Innings startSecondInnings(Match match, Innings firstInnings) {
        match.setTargetRuns(firstInnings.getTotalRuns() + 1);
        match.setCurrentInnings(2);
        matchRepository.save(match);
        return inningsRepository.findByMatchIdAndInningsNumber(match.getId(), 2)
                .orElseGet(() -> createInnings(match, 2));
    }

    private void completeMatch(Match match) {
        match.setStatus("COMPLETED");
        match.setSimEnabled(false);
        Innings first = inningsRepository.findByMatchIdAndInningsNumber(match.getId(), 1).orElse(null);
        Innings second = inningsRepository.findByMatchIdAndInningsNumber(match.getId(), 2).orElse(null);
        if (first != null && second != null) {
            if (second.getTotalRuns() > first.getTotalRuns()) {
                int wl = Math.max(1, 10 - second.getWickets());
                match.setResult(second.getBattingTeam() + " won by " + wl + " wicket" + (wl == 1 ? "" : "s"));
            } else if (first.getTotalRuns() > second.getTotalRuns()) {
                int m = first.getTotalRuns() - second.getTotalRuns();
                match.setResult(first.getBattingTeam() + " won by " + m + " run" + (m == 1 ? "" : "s"));
            } else {
                match.setResult("Match Tied");
            }
        } else {
            match.setResult("Match Completed");
        }
        matchRepository.save(match);
        if ("demo".equals(match.getId())) {
            demoCompletedAt = Instant.now();
        }
        log.info("Match {} COMPLETED: {}", match.getId(), match.getResult());
    }

    private Innings createInnings(Match match, int inningsNumber) {
        boolean teamABatsFirst = (inningsNumber == 1);
        List<String> batters = teamABatsFirst ? TEAM_A_BATTERS : TEAM_B_BATTERS;
        List<String> bowlers = teamABatsFirst ? TEAM_B_BOWLERS : TEAM_A_BOWLERS;
        return inningsRepository.save(Innings.builder()
                .match(match)
                .inningsNumber(inningsNumber)
                .battingTeam(teamABatsFirst ? match.getTeamA() : match.getTeamB())
                .bowlingTeam(teamABatsFirst ? match.getTeamB() : match.getTeamA())
                .strikerName(batters.get(0))
                .nonStrikerName(batters.get(1))
                .currentBowlerName(bowlers.get(0))
                .nextBatterIndex(2)
                .totalRuns(0)
                .wickets(0)
                .legalBalls(0)
                .completed(false)
                .build());
    }

    private record Outcome(int runsOffBat, int extraRuns, String extraType, boolean legal, boolean wicket, String wicketType) {}

    private Outcome generateOutcome() {
        int roll = random.nextInt(100);
        if (roll < 26) return new Outcome(0, 0, "NONE", true, false, null);
        if (roll < 56) return new Outcome(1, 0, "NONE", true, false, null);
        if (roll < 68) return new Outcome(2, 0, "NONE", true, false, null);
        if (roll < 71) return new Outcome(3, 0, "NONE", true, false, null);
        if (roll < 82) return new Outcome(4, 0, "NONE", true, false, null);
        if (roll < 88) return new Outcome(6, 0, "NONE", true, false, null);
        if (roll < 92) return new Outcome(0, 1, "WIDE", false, false, null);
        if (roll < 94) return new Outcome(0, 1, "NO_BALL", false, false, null);
        if (roll < 96) return new Outcome(0, random.nextBoolean() ? 1 : 2, "LEG_BYE", true, false, null);
        return new Outcome(0, 0, "NONE", true, true, WICKET_TYPES.get(random.nextInt(WICKET_TYPES.size())));
    }
}
