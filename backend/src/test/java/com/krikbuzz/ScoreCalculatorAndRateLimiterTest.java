package com.krikbuzz;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;
import com.krikbuzz.exception.RateLimitExceededException;
import com.krikbuzz.service.RateLimiterService;
import com.krikbuzz.service.ScoreCalculator;

class ScoreCalculatorAndRateLimiterTest {

    @Test
    void formatsOversAndRunRateCorrectly() {
        ScoreCalculator calc = new ScoreCalculator();
        assertEquals("0.0", calc.formatOvers(0));
        assertEquals("0.5", calc.formatOvers(5));
        assertEquals("1.0", calc.formatOvers(6));
        assertEquals("2.3", calc.formatOvers(15));
        assertEquals(0.0, calc.calculateRunRate(0, 0));
        assertEquals(12.0, calc.calculateRunRate(12, 6));
        assertEquals(8.0, calc.calculateRunRate(20, 15));
        assertEquals(1, calc.currentOverNumber(0));
        assertEquals(1, calc.currentOverNumber(5));
        assertEquals(2, calc.currentOverNumber(6));
    }

    @Test
    void scoresPredictionBucketsCorrectly() {
        ScoreCalculator calc = new ScoreCalculator();
        assertEquals(10, calc.scorePrediction("0-5", 4));
        assertEquals(3, calc.scorePrediction("0-5", 8));
        assertEquals(0, calc.scorePrediction("0-5", 14));
        assertEquals(10, calc.scorePrediction("6-10", 6));
        assertEquals(10, calc.scorePrediction("6-10", 10));
        assertEquals(3, calc.scorePrediction("6-10", 3));
        assertEquals(3, calc.scorePrediction("6-10", 12));
        assertEquals(10, calc.scorePrediction("11+", 11));
        assertEquals(3, calc.scorePrediction("11+", 10));
        assertEquals(0, calc.scorePrediction("11+", 2));
    }

    @Test
    void rateLimiterAllowsFiveMessagesAndBlocksSixth() {
        RateLimiterService limiter = new RateLimiterService();
        for (int i = 0; i < 5; i++) {
            assertDoesNotThrow(() -> limiter.checkChatLimit(1L));
        }
        assertThrows(RateLimitExceededException.class, () -> limiter.checkChatLimit(1L));
        // Separate user is unaffected
        assertDoesNotThrow(() -> limiter.checkChatLimit(2L));
    }
}
