package com.krikbuzz.controller;

import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.krikbuzz.dto.LeaderboardEntryResponse;
import com.krikbuzz.service.LeaderboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/matches/{id}/leaderboard")
@Tag(name = "4. Leaderboard", description = "Match prediction points leaderboard")
public class LeaderboardController {

    private final LeaderboardService leaderboardService;

    @Operation(summary = "Get current prediction leaderboard for a match")
    @GetMapping
    public ResponseEntity<List<LeaderboardEntryResponse>> getLeaderboard(@PathVariable String id) {
        return ResponseEntity.ok(leaderboardService.getLeaderboard(id));
    }
}
