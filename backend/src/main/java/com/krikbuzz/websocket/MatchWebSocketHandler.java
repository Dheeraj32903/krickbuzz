package com.krikbuzz.websocket;

import java.io.IOException;
import java.net.URI;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.dto.BallResponse;
import com.krikbuzz.dto.ChatResponse;
import com.krikbuzz.dto.MatchResponse;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.mapper.DtoMapper;
import com.krikbuzz.repository.BallRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class MatchWebSocketHandler extends TextWebSocketHandler {

    private final BallRepository ballRepository;
    private final DtoMapper dtoMapper;
    private final ObjectMapper objectMapper;

    private final Map<String, Set<ClientState>> matchRooms = new ConcurrentHashMap<>();
    private final Map<String, ClientState> sessionStates = new ConcurrentHashMap<>();

    private static class ClientState {
        final WebSocketSession session;
        final String matchId;
        volatile boolean replaying = true;
        volatile long lastSentSeq;
        final Queue<QueuedEvent> pendingEvents = new ConcurrentLinkedQueue<>();
        final Queue<String> pendingNonSeqEvents = new ConcurrentLinkedQueue<>();

        ClientState(WebSocketSession session, String matchId, long since) {
            this.session = session;
            this.matchId = matchId;
            this.lastSentSeq = since;
        }
    }

    private record QueuedEvent(long seq, String payload) {}

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String matchId = getQueryParam(session.getUri(), "matchId", "demo");
        long since = parseLongParam(getQueryParam(session.getUri(), "since", "0"), 0L);

        ClientState state = new ClientState(session, matchId, since);
        sessionStates.put(session.getId(), state);
        matchRooms.computeIfAbsent(matchId, k -> ConcurrentHashMap.newKeySet()).add(state);

        try {
            List<Ball> missed = ballRepository.findByMatchIdAndSeqGreaterThanOrderBySeqAsc(matchId, since);
            for (Ball ball : missed) {
                BallResponse dto = dtoMapper.toBallResponse(ball);
                sendSafe(state, wrapEvent("ball", ball.getSeq(), dto));
                state.lastSentSeq = Math.max(state.lastSentSeq, ball.getSeq());
            }

            synchronized (state) {
                QueuedEvent queued;
                while ((queued = state.pendingEvents.poll()) != null) {
                    if (queued.seq() > state.lastSentSeq) {
                        sendSafe(state, queued.payload());
                        state.lastSentSeq = queued.seq();
                    }
                }
                String nonSeqPayload;
                while ((nonSeqPayload = state.pendingNonSeqEvents.poll()) != null) {
                    sendSafe(state, nonSeqPayload);
                }
                state.replaying = false;
            }
        } catch (Exception ex) {
            log.error("WS replay failed for session={}", session.getId(), ex);
            session.close(CloseStatus.SERVER_ERROR);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        ClientState state = sessionStates.remove(session.getId());
        if (state != null) {
            Set<ClientState> room = matchRooms.get(state.matchId);
            if (room != null) {
                room.remove(state);
            }
        }
    }

    public void broadcastBall(String matchId, BallResponse ball) {
        String payload = wrapEvent("ball", ball.getSeq(), ball);
        Set<ClientState> room = matchRooms.get(matchId);
        if (room == null || room.isEmpty()) return;
        for (ClientState state : room) {
            synchronized (state) {
                if (state.replaying) {
                    state.pendingEvents.add(new QueuedEvent(ball.getSeq(), payload));
                } else if (ball.getSeq() > state.lastSentSeq) {
                    sendSafe(state, payload);
                    state.lastSentSeq = ball.getSeq();
                }
            }
        }
    }

    public void broadcastCommentary(String matchId, long seq, String commentary) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("matchId", matchId);
        data.put("seq", seq);
        data.put("commentary", commentary);
        broadcastNonSeqEvent(matchId, "commentary", seq, data);
    }

    public void broadcastChat(String matchId, ChatResponse message) {
        broadcastNonSeqEvent(matchId, "chat", null, message);
    }

    public boolean hasActiveViewers(String matchId) {
        Set<ClientState> room = matchRooms.get(matchId);
        if (room == null || room.isEmpty()) return false;
        for (ClientState state : room) {
            if (state.session.isOpen()) return true;
        }
        return false;
    }

    public void broadcastMatchReset(String matchId, MatchResponse match) {
        String payload = wrapEvent("match_reset", 0L, match);
        Set<ClientState> room = matchRooms.get(matchId);
        if (room == null || room.isEmpty()) return;
        for (ClientState state : room) {
            synchronized (state) {
                state.lastSentSeq = 0L;
                state.pendingEvents.clear();
                state.pendingNonSeqEvents.clear();
                sendSafe(state, payload);
            }
        }
    }

    private void broadcastNonSeqEvent(String matchId, String type, Long seq, Object data) {
        String payload = wrapEvent(type, seq, data);
        Set<ClientState> room = matchRooms.get(matchId);
        if (room == null || room.isEmpty()) return;
        for (ClientState state : room) {
            synchronized (state) {
                if (state.replaying) {
                    state.pendingNonSeqEvents.add(payload);
                } else {
                    sendSafe(state, payload);
                }
            }
        }
    }

    private String wrapEvent(String type, Long seq, Object data) {
        try {
            Map<String, Object> envelope = new LinkedHashMap<>();
            envelope.put("type", type);
            if (seq != null) envelope.put("seq", seq);
            envelope.put("data", data);
            return objectMapper.writeValueAsString(envelope);
        } catch (Exception ex) {
            log.error("Failed to serialize WS event type={}", type, ex);
            return "{}";
        }
    }

    private void sendSafe(ClientState state, String payload) {
        if (!state.session.isOpen()) return;
        try {
            state.session.sendMessage(new TextMessage(payload));
        } catch (IOException ex) {
            log.warn("Failed to send WS message to session={}", state.session.getId());
        }
    }

    private String getQueryParam(URI uri, String key, String defaultValue) {
        if (uri == null) return defaultValue;
        String value = UriComponentsBuilder.fromUri(uri).build().getQueryParams().getFirst(key);
        return (value == null || value.isBlank()) ? defaultValue : value;
    }

    private long parseLongParam(String raw, long defaultValue) {
        try {
            return Math.max(0L, Long.parseLong(raw));
        } catch (NumberFormatException ex) {
            return defaultValue;
        }
    }
}
