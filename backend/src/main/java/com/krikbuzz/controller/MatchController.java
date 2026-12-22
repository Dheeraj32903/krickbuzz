package com.krikbuzz.controller;

import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.krikbuzz.dto.BallResponse;
import com.krikbuzz.dto.MatchResponse;
import com.krikbuzz.service.MatchService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/matches")
@Tag(name = "2. Matches", description = "Live match list, scoreboard snapshot, and ball history recovery")
public class MatchController {

    private final MatchService matchService;

    @Operation(summary = "Get all available matches")
    @GetMapping
    public ResponseEntity<List<MatchResponse>> getMatches() {
        return ResponseEntity.ok(matchService.getAllMatches());
    }

    @Operation(summary = "Get current match scoreboard snapshot")
    @GetMapping("/{id}")
    public ResponseEntity<MatchResponse> getMatch(@PathVariable String id) {
        return ResponseEntity.ok(matchService.getMatchById(id));
    }

    @Operation(summary = "Get all balls with sequence number greater than since")
    @GetMapping("/{id}/balls")
    public ResponseEntity<Map<String, List<BallResponse>>> getBallsSince(
            @PathVariable String id,
            @RequestParam(defaultValue = "0") long since) {
        return ResponseEntity.ok(Map.of("balls", matchService.getBallsSince(id, since)));
    }
}
