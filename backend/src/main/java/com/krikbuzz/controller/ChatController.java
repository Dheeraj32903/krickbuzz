package com.krikbuzz.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import com.krikbuzz.dto.ChatRequest;
import com.krikbuzz.dto.ChatResponse;
import com.krikbuzz.service.ChatService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@Validated
@RequiredArgsConstructor
@RequestMapping("/api/matches/{id}/chat")
@Tag(name = "5. Fan Chat", description = "Rate-limited and AI-moderated live fan chat")
public class ChatController {

    private final ChatService chatService;

    @Operation(summary = "Send a chat message (5/10s rate limit, AI moderated)")
    @PostMapping
    public ResponseEntity<ChatResponse> postMessage(
            @PathVariable String id,
            @Valid @RequestBody ChatRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(chatService.postMessage(id, request));
    }

    @Operation(summary = "Get recent approved chat messages for a match")
    @GetMapping
    public ResponseEntity<List<ChatResponse>> getRecentMessages(@PathVariable String id) {
        return ResponseEntity.ok(chatService.getRecentMessages(id));
    }
}
