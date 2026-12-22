package com.krikbuzz.mapper;

import org.springframework.stereotype.Component;
import com.krikbuzz.dto.BallResponse;
import com.krikbuzz.dto.ChatResponse;
import com.krikbuzz.dto.MatchResponse;
import com.krikbuzz.dto.PredictionResponse;
import com.krikbuzz.dto.UserResponse;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.ChatMessage;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.entity.Prediction;
import com.krikbuzz.entity.PredictionScore;
import com.krikbuzz.entity.User;
import com.krikbuzz.service.ScoreCalculator;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class DtoMapper {
    private final ScoreCalculator scoreCalculator;

    public UserResponse toUserResponse(User user) {
        if (user == null) return null;
        return UserResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .build();
    }

    public MatchResponse toMatchResponse(Match match, Innings currentInnings, int nextPredictableOver) {
        if (match == null) return null;
        String battingTeam = currentInnings != null ? currentInnings.getBattingTeam() : match.getTeamA();
        String bowlingTeam = currentInnings != null ? currentInnings.getBowlingTeam() : match.getTeamB();
        int runs = currentInnings != null ? currentInnings.getTotalRuns() : 0;
        int wickets = currentInnings != null ? currentInnings.getWickets() : 0;
        int legalBalls = currentInnings != null ? currentInnings.getLegalBalls() : 0;
        return MatchResponse.builder()
                .id(match.getId())
                .title(match.getTitle())
                .teamA(match.getTeamA())
                .teamB(match.getTeamB())
                .status(match.getStatus())
                .currentInnings(match.getCurrentInnings())
                .battingTeam(battingTeam)
                .bowlingTeam(bowlingTeam)
                .striker(currentInnings != null ? currentInnings.getStrikerName() : null)
                .nonStriker(currentInnings != null ? currentInnings.getNonStrikerName() : null)
                .currentBowler(currentInnings != null ? currentInnings.getCurrentBowlerName() : null)
                .runs(runs)
                .wickets(wickets)
                .legalBalls(legalBalls)
                .overs(scoreCalculator.formatOvers(legalBalls))
                .runRate(scoreCalculator.calculateRunRate(runs, legalBalls))
                .oversLimit(match.getOversLimit())
                .targetRuns(match.getTargetRuns())
                .result(match.getResult())
                .latestSeq(match.getNextSeq())
                .currentOverNumber(scoreCalculator.currentOverNumber(legalBalls))
                .nextPredictableOver(nextPredictableOver)
                .simEnabled(match.isSimEnabled())
                .build();
    }

    public BallResponse toBallResponse(Ball ball) {
        if (ball == null) return null;
        int legalBalls = scoreCalculator.parseOversToLegalBalls(ball.getScoreSnapshotOvers());
        return BallResponse.builder()
                .id(ball.getId())
                .matchId(ball.getMatch().getId())
                .innings(ball.getInningsNumber())
                .seq(ball.getSeq())
                .over(ball.getOverNumber())
                .ballInOver(ball.getBallInOver())
                .runsOffBat(ball.getRunsOffBat())
                .extraRuns(ball.getExtraRuns())
                .extraType(ball.getExtraType())
                .totalRuns(ball.getTotalRuns())
                .legal(ball.isLegal())
                .wicket(ball.isWicket())
                .wicketType(ball.getWicketType())
                .batsman(ball.getBatsmanName())
                .nonStriker(ball.getNonStrikerName())
                .bowler(ball.getBowlerName())
                .scoreRuns(ball.getScoreSnapshotRuns())
                .scoreWickets(ball.getScoreSnapshotWickets())
                .scoreOvers(ball.getScoreSnapshotOvers())
                .runRate(scoreCalculator.calculateRunRate(ball.getScoreSnapshotRuns(), legalBalls))
                .aiCommentary(ball.getAiCommentary())
                .createdAt(ball.getCreatedAt())
                .build();
    }

    public PredictionResponse toPredictionResponse(Prediction prediction, PredictionScore score) {
        if (prediction == null) return null;
        return PredictionResponse.builder()
                .id(prediction.getId())
                .matchId(prediction.getMatch().getId())
                .innings(prediction.getInningsNumber())
                .over(prediction.getOverNumber())
                .bucket(prediction.getBucket())
                .actualRuns(score != null ? score.getActualRuns() : null)
                .points(score != null ? score.getPoints() : null)
                .createdAt(prediction.getCreatedAt())
                .build();
    }

    public ChatResponse toChatResponse(ChatMessage message) {
        if (message == null) return null;
        return ChatResponse.builder()
                .id(message.getId())
                .matchId(message.getMatch().getId())
                .userId(message.getUser().getId())
                .userName(message.getUser().getName())
                .userRole(message.getUser().getRole())
                .text(message.getMessageText())
                .createdAt(message.getCreatedAt())
                .build();
    }
}
