package com.krikbuzz.dto;

import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BallResponse {
    private Long id;
    private String matchId;
    private int innings;
    private long seq;
    private int over;
    private int ballInOver;
    private int runsOffBat;
    private int extraRuns;
    private String extraType;
    private int totalRuns;
    private boolean legal;
    private boolean wicket;
    private String wicketType;
    private String batsman;
    private String nonStriker;
    private String bowler;
    private int scoreRuns;
    private int scoreWickets;
    private String scoreOvers;
    private double runRate;
    private String aiCommentary;
    private Instant createdAt;
}
