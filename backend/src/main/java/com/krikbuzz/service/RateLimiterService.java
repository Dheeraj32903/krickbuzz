package com.krikbuzz.service;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;
import com.krikbuzz.exception.RateLimitExceededException;

@Component
public class RateLimiterService {
    private static final int MAX_MESSAGES = 5;
    private static final long WINDOW_MS = 10_000L;
    private final Map<Long, Deque<Long>> userTimestamps = new ConcurrentHashMap<>();

    public void checkChatLimit(Long userId) {
        long now = System.currentTimeMillis();
        Deque<Long> timestamps = userTimestamps.computeIfAbsent(userId, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && (now - timestamps.peekFirst()) >= WINDOW_MS) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= MAX_MESSAGES) {
                throw new RateLimitExceededException(
                        "Rate limit exceeded: maximum 5 chat messages per 10 seconds");
            }
            timestamps.addLast(now);
        }
    }
}
