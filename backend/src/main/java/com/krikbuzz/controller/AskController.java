package com.krikbuzz.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import com.krikbuzz.dto.AskRequest;
import com.krikbuzz.dto.AskResponse;
import com.krikbuzz.service.AskMatchService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@Validated
@RequiredArgsConstructor
@RequestMapping("/api/matches/{id}/ask")
@Tag(name = "6. Ask the Match AI", description = "Data-grounded Q&A powered by Groq")
public class AskController {

    private final AskMatchService askMatchService;

    @Operation(summary = "Ask a question grounded in verified match statistics")
    @PostMapping
    public ResponseEntity<AskResponse> ask(
            @PathVariable String id,
            @Valid @RequestBody AskRequest request) {
        return ResponseEntity.ok(askMatchService.ask(id, request.getQuestion()));
    }
}
