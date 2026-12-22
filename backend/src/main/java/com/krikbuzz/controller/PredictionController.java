package com.krikbuzz.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import com.krikbuzz.dto.PredictionRequest;
import com.krikbuzz.dto.PredictionResponse;
import com.krikbuzz.service.PredictionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@Validated
@RequiredArgsConstructor
@RequestMapping("/api/matches/{id}/predictions")
@Tag(name = "3. Predictions", description = "Over run bucket predictions (0-5, 6-10, 11+)")
public class PredictionController {

    private final PredictionService predictionService;

    @Operation(summary = "Submit a prediction before an over begins")
    @PostMapping
    public ResponseEntity<PredictionResponse> submitPrediction(
            @PathVariable String id,
            @Valid @RequestBody PredictionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(predictionService.submitPrediction(id, request));
    }

    @Operation(summary = "Get logged-in fan's predictions and scores for a match")
    @GetMapping("/me")
    public ResponseEntity<List<PredictionResponse>> getMyPredictions(@PathVariable String id) {
        return ResponseEntity.ok(predictionService.getMyPredictions(id));
    }
}
