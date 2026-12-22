package com.krikbuzz.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MatchResponse {
    private String id;
    private String title;
    private String teamA;
    private String teamB;
    private String status;
    private int currentInnings;
    private String battingTeam;
    private String bowlingTeam;
    private int runs;
    private int wickets;
    private int legalBalls;
    private String overs;
    private double runRate;
    private int oversLimit;
    private Integer targetRuns;
    private long latestSeq;
    private int currentOverNumber;
    private int nextPredictableOver;
    private boolean simEnabled;
}
