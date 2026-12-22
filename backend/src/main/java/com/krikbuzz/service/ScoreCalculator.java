package com.krikbuzz.service;

import org.springframework.stereotype.Component;

@Component
public class ScoreCalculator {

    public String formatOvers(int legalBalls) {
        return (legalBalls / 6) + "." + (legalBalls % 6);
    }

    public int parseOversToLegalBalls(String overs) {
        if (overs == null || !overs.contains(".")) {
            return 0;
        }
        String[] parts = overs.split("\\.");
        return Integer.parseInt(parts[0]) * 6 + Integer.parseInt(parts[1]);
    }

    public double calculateRunRate(int totalRuns, int legalBalls) {
        if (legalBalls <= 0) {
            return 0.0;
        }
        return Math.round(((totalRuns * 6.0) / legalBalls) * 100.0) / 100.0;
    }

    public int currentOverNumber(int legalBalls) {
        return (legalBalls / 6) + 1;
    }

    public String toBucket(int runsInOver) {
        if (runsInOver <= 5) return "0-5";
        if (runsInOver <= 10) return "6-10";
        return "11+";
    }

    public int scorePrediction(String predictedBucket, int actualRuns) {
        String actualBucket = toBucket(actualRuns);
        if (predictedBucket.equals(actualBucket)) return 10;
        if ((predictedBucket.equals("0-5") && actualBucket.equals("6-10"))
                || (predictedBucket.equals("6-10") && actualBucket.equals("0-5"))
                || (predictedBucket.equals("6-10") && actualBucket.equals("11+"))
                || (predictedBucket.equals("11+") && actualBucket.equals("6-10"))) {
            return 3;
        }
        return 0;
    }
}
