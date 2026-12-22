package com.krikbuzz.entity;

import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "prediction_scores", indexes = {
    @Index(name = "idx_prediction_scores_match_user", columnList = "match_id, user_id")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PredictionScore {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "prediction_id", nullable = false, unique = true)
    private Prediction prediction;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "match_id", nullable = false)
    private Match match;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "innings_number", nullable = false)
    private int inningsNumber;

    @Column(name = "over_number", nullable = false)
    private int overNumber;

    @Column(name = "actual_runs", nullable = false)
    private int actualRuns;

    @Column(nullable = false)
    private int points;

    @CreationTimestamp
    @Column(name = "scored_at", nullable = false, updatable = false)
    private Instant scoredAt;
}
