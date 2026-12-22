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
public class ChatResponse {
    private Long id;
    private String matchId;
    private Long userId;
    private String userName;
    private String userRole;
    private String text;
    private Instant createdAt;
}
