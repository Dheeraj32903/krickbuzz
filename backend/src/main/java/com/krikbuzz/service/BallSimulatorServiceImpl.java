package com.krikbuzz.service;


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
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.exception.ResourceNotFoundException;
import com.krikbuzz.mapper.DtoMapper;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.InningsRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.websocket.MatchWebSocketHandler;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class BallSimulatorServiceImpl implements BallSimulatorService {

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
    private final ScoreCalculator scoreCalculator;
    private final PredictionService predictionService;
    private final MatchWebSocketHandler webSocketHandler;
    private final AiClientService aiClientService;
    private final DtoMapper dtoMapper;
    private final TransactionTemplate transactionTemplate;

    @Value("${app.simulator.enabled:true}")
    private boolean globalSimulatorEnabled;

    @Override
    @Scheduled(fixedRateString = "${app.simulator.interval-ms:3000}", initialDelay = 3000)
    public void scheduledTick() {
        if (!globalSimulatorEnabled) return;
        for (Match match : matchRepository.findBySimEnabledTrueAndStatus("LIVE")) {
            try {
                // Run through TransactionTemplate to avoid Spring self-invocation bypassing @Transactional
                transactionTemplate.executeWithoutResult(status -> bowlNextBall(match.getId()));
            } catch (Exception ex) {
                log.error("Simulator tick failed for match={}: {}", match.getId(), ex.getMessage());
            }
        }
    }

    @Override
    @Transactional
    public BallResponse bowlNextBall(String matchId) {
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));

        Innings innings = inningsRepository
                .findByMatchIdAndInningsNumber(matchId, match.getCurrentInnings())
                .orElseGet(() -> createInnings(match, match.getCurrentInnings()));

        if (innings.isCompleted()) {
            innings = advanceInnings(match, innings);
        }

        int currentLegalBalls = innings.getLegalBalls();
        int overNumber = scoreCalculator.currentOverNumber(currentLegalBalls);
        Outcome outcome = generateOutcome();

        int newLegalBalls = outcome.legal() ? currentLegalBalls + 1 : currentLegalBalls;
        int ballInOver = outcome.legal() ? ((newLegalBalls - 1) % 6) + 1 : 0;
        int totalRunsThisBall = outcome.runsOffBat() + outcome.extraRuns();
        int newTotalRuns = innings.getTotalRuns() + totalRunsThisBall;
        int newWickets = outcome.wicket() ? Math.min(10, innings.getWickets() + 1) : innings.getWickets();

        boolean isTeamA = innings.getBattingTeam().equals(match.getTeamA());
        List<String> batters = isTeamA ? TEAM_A_BATTERS : TEAM_B_BATTERS;
        List<String> bowlers = isTeamA ? TEAM_B_BOWLERS : TEAM_A_BOWLERS;
        String batsman = batters.get(Math.min(innings.getWickets(), batters.size() - 1));
        String bowler = bowlers.get((overNumber - 1) % bowlers.size());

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
                .batsmanName(batsman)
                .bowlerName(bowler)
                .scoreSnapshotRuns(newTotalRuns)
                .scoreSnapshotWickets(newWickets)
                .scoreSnapshotOvers(scoreCalculator.formatOvers(newLegalBalls))
                .build());

        boolean overCompleted = outcome.legal() && (newLegalBalls % 6 == 0);
        boolean inningsEnded = newWickets >= 10
                || newLegalBalls >= (match.getOversLimit() * 6)
                || (match.getTargetRuns() != null
                    && innings.getInningsNumber() % 2 == 0
                    && newTotalRuns >= match.getTargetRuns());

        if (overCompleted || inningsEnded) {
            predictionService.scoreCompletedOver(matchId, innings.getInningsNumber(), overNumber);
        }

        if (inningsEnded) {
            innings.setCompleted(true);
            if (innings.getInningsNumber() % 2 == 1) {
                match.setTargetRuns(newTotalRuns + 1);
            }
            int nextInningsNum = innings.getInningsNumber() + 1;
            match.setCurrentInnings(nextInningsNum);
            inningsRepository.save(innings);
            createInnings(match, nextInningsNum);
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
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
        match.setSimEnabled(enabled);
        match.setStatus(enabled ? "LIVE" : "PAUSED");
        matchRepository.save(match);
    }

    private Innings advanceInnings(Match match, Innings current) {
        int nextNum = current.getInningsNumber() + 1;
        match.setCurrentInnings(nextNum);
        match.setTargetRuns(current.getInningsNumber() % 2 == 1 ? current.getTotalRuns() + 1 : null);
        matchRepository.save(match);
        return inningsRepository.findByMatchIdAndInningsNumber(match.getId(), nextNum)
                .orElseGet(() -> createInnings(match, nextNum));
    }

    private Innings createInnings(Match match, int inningsNumber) {
        boolean teamABatsFirst = (inningsNumber % 2 == 1);
        return inningsRepository.save(Innings.builder()
                .match(match)
                .inningsNumber(inningsNumber)
                .battingTeam(teamABatsFirst ? match.getTeamA() : match.getTeamB())
                .bowlingTeam(teamABatsFirst ? match.getTeamB() : match.getTeamA())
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
