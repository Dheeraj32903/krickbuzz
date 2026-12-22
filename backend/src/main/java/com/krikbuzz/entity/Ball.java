package com.krikbuzz.entity;

import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "balls",
    uniqueConstraints = {
        @UniqueConstraint(columnNames = {"match_id", "seq"})
    },
    indexes = {
        @Index(name = "idx_balls_match_seq", columnList = "match_id, seq"),
        @Index(name = "idx_balls_match_innings_over", columnList = "match_id, innings_number, over_number")
    }
)
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Ball {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "match_id", nullable = false)
    private Match match;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "innings_id", nullable = false)
    private Innings innings;

    @Column(name = "innings_number", nullable = false)
    private int inningsNumber;

    @Column(nullable = false)
    private long seq;

    @Column(name = "over_number", nullable = false)
    private int overNumber;

    @Column(name = "ball_in_over", nullable = false)
    private int ballInOver;

    @Column(name = "runs_off_bat", nullable = false)
    private int runsOffBat;

    @Column(name = "extra_runs", nullable = false)
    private int extraRuns;

    @Column(name = "extra_type", nullable = false, length = 20)
    private String extraType;

    @Column(name = "total_runs", nullable = false)
    private int totalRuns;

    @Column(name = "is_legal", nullable = false)
    private boolean legal;

    @Column(name = "is_wicket", nullable = false)
    private boolean wicket;

    @Column(name = "wicket_type", length = 40)
    private String wicketType;

    @Column(name = "batsman_name", nullable = false, length = 80)
    private String batsmanName;

    @Column(name = "non_striker_name", length = 80)
    private String nonStrikerName;

    @Column(name = "bowler_name", nullable = false, length = 80)
    private String bowlerName;

    @Column(name = "score_snapshot_runs", nullable = false)
    private int scoreSnapshotRuns;

    @Column(name = "score_snapshot_wickets", nullable = false)
    private int scoreSnapshotWickets;

    @Column(name = "score_snapshot_overs", nullable = false, length = 16)
    private String scoreSnapshotOvers;

    @Column(name = "ai_commentary", columnDefinition = "TEXT")
    private String aiCommentary;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}
