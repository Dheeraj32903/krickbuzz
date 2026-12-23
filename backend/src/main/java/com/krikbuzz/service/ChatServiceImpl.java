package com.krikbuzz.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import com.krikbuzz.dto.ChatRequest;
import com.krikbuzz.dto.ChatResponse;
import com.krikbuzz.entity.ChatMessage;
import com.krikbuzz.entity.Match;
import com.krikbuzz.entity.User;
import com.krikbuzz.exception.ModerationRejectedException;
import com.krikbuzz.exception.ResourceNotFoundException;
import com.krikbuzz.mapper.DtoMapper;
import com.krikbuzz.repository.ChatMessageRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.security.SecurityUtils;
import com.krikbuzz.websocket.MatchWebSocketHandler;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ChatServiceImpl implements ChatService {
    private static final Duration MODERATION_CACHE_TTL = Duration.ofMinutes(5);
    private static final int MAX_MODERATION_CACHE_SIZE = 1000;

    private final MatchRepository matchRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final AuthService authService;
    private final RateLimiterService rateLimiterService;
    private final AiClientService aiClientService;
    private final MatchWebSocketHandler webSocketHandler;
    private final DtoMapper dtoMapper;

    // Single-instance TTL cache to avoid repeated Groq calls for common messages (e.g., "hello", "nice shot").
    // Swap for Redis when deploying multiple backend instances.
    private final Map<String, CachedModeration> moderationCache = new ConcurrentHashMap<>();

    private record CachedModeration(AiClientService.ModerationResult result, Instant expiresAt) {}

    @Override
    @Transactional
    public ChatResponse postMessage(String matchId, ChatRequest request) {
        Long userId = SecurityUtils.requireCurrentUserId();
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
        User user = authService.getUserEntityById(userId);
        rateLimiterService.checkChatLimit(user.getId());

        String text = request.getText().trim();
        AiClientService.ModerationResult moderation = moderateWithCache(text);
        if (!moderation.allowed()) {
            throw new ModerationRejectedException("Message rejected by moderation: " + moderation.reason());
        }

        ChatMessage saved = chatMessageRepository.save(ChatMessage.builder()
                .match(match)
                .user(user)
                .messageText(text)
                .moderationStatus("APPROVED")
                .build());

        ChatResponse response = dtoMapper.toChatResponse(saved);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                webSocketHandler.broadcastChat(matchId, response);
            }
        });
        return response;
    }

    private AiClientService.ModerationResult moderateWithCache(String text) {
        String key = text.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
        Instant now = Instant.now();

        CachedModeration cached = moderationCache.get(key);
        if (cached != null && cached.expiresAt().isAfter(now)) {
            return cached.result();
        }

        AiClientService.ModerationResult fresh = aiClientService.moderateMessage(text);
        if (moderationCache.size() >= MAX_MODERATION_CACHE_SIZE) {
            moderationCache.entrySet().removeIf(e -> !e.getValue().expiresAt().isAfter(now));
            if (moderationCache.size() >= MAX_MODERATION_CACHE_SIZE) {
                moderationCache.clear();
            }
        }
        moderationCache.put(key, new CachedModeration(fresh, now.plus(MODERATION_CACHE_TTL)));
        return fresh;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ChatResponse> getRecentMessages(String matchId) {
        if (!matchRepository.existsById(matchId)) {
            throw new ResourceNotFoundException("Match not found: " + matchId);
        }
        List<ChatResponse> responses = new ArrayList<>(chatMessageRepository
                .findTop50ByMatchIdOrderByCreatedAtDesc(matchId).stream()
                .map(dtoMapper::toChatResponse)
                .toList());
        Collections.reverse(responses);
        return responses;
    }
}
