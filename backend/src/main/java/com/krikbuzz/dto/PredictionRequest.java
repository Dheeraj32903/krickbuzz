package com.krikbuzz.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PredictionRequest {

    @NotNull(message = "Innings is required")
    @Min(value = 1, message = "Innings must be at least 1")
    private Integer innings;

    @NotNull(message = "Over is required")
    @Min(value = 1, message = "Over must be at least 1")
    private Integer over;

    @NotBlank(message = "Bucket is required")
    @Pattern(regexp = "0-5|6-10|11\\+", message = "Bucket must be 0-5, 6-10, or 11+")
    private String bucket;
}
