package com.krikbuzz.dto;

import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PredictionResponse {
    private Long id;
    private String matchId;
    private int innings;
    private int over;
    private String bucket;
    private Integer actualRuns;
    private Integer points;
    private Instant createdAt;
}
