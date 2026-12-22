package com.krikbuzz.service;

import java.util.List;
import com.krikbuzz.dto.ChatRequest;
import com.krikbuzz.dto.ChatResponse;

public interface ChatService {
    ChatResponse postMessage(String matchId, ChatRequest request);
    List<ChatResponse> getRecentMessages(String matchId);
}
