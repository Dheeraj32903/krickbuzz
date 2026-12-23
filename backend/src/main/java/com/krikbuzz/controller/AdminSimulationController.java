package com.krikbuzz.controller;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import com.krikbuzz.dto.SimulateRequest;
import com.krikbuzz.exception.BadRequestException;
import com.krikbuzz.service.BallSimulatorService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/matches/{id}/simulate")
@Tag(name = "7. Admin Simulation", description = "ADMIN-only match simulator controls")
public class AdminSimulationController {

    private final BallSimulatorService ballSimulatorService;

    @Operation(summary = "Control, step, or reset the ball simulator (ADMIN only)")
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> simulate(
            @PathVariable String id,
            @RequestBody(required = false) SimulateRequest request) {
        String action = (request == null || request.getAction() == null || request.getAction().isBlank())
                ? "STEP"
                : request.getAction().trim().toUpperCase();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("matchId", id);
        result.put("action", action);

        switch (action) {
            case "STEP" -> result.put("ball", ballSimulatorService.bowlNextBall(id));
            case "START" -> {
                ballSimulatorService.setSimulationEnabled(id, true);
                result.put("status", "LIVE");
            }
            case "PAUSE" -> {
                ballSimulatorService.setSimulationEnabled(id, false);
                result.put("status", "PAUSED");
            }
            case "RESET" -> result.put("match", ballSimulatorService.resetMatch(id));
            default -> throw new BadRequestException("Unsupported action: " + action + ". Use STEP, START, PAUSE, or RESET.");
        }
        return ResponseEntity.ok(result);
    }
}
