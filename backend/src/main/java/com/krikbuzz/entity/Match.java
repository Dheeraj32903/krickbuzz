package com.krikbuzz.entity;

import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "matches")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Match {
    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(name = "team_a", nullable = false, length = 80)
    private String teamA;

    @Column(name = "team_b", nullable = false, length = 80)
    private String teamB;

    @Column(nullable = false, length = 20)
    private String status; // LIVE, PAUSED, COMPLETED

    @Builder.Default
    @Column(name = "current_innings", nullable = false)
    private int currentInnings = 1;

    @Column(name = "target_runs")
    private Integer targetRuns;

    @Column(length = 160)
    private String result;

    @Builder.Default
    @Column(name = "overs_limit", nullable = false)
    private int oversLimit = 20;

    @Builder.Default
    @Column(name = "next_seq", nullable = false)
    private long nextSeq = 0L;

    @Builder.Default
    @Column(name = "sim_enabled", nullable = false)
    private boolean simEnabled = true;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
