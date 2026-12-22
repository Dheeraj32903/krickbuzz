package com.krikbuzz.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SimulateRequest {

    @Builder.Default
    private String action = "STEP"; // STEP, START, PAUSE
}
