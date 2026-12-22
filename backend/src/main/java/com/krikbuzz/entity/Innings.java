package com.krikbuzz.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "innings", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"match_id", "innings_number"})
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Innings {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "match_id", nullable = false)
    private Match match;

    @Column(name = "innings_number", nullable = false)
    private int inningsNumber;

    @Column(name = "batting_team", nullable = false, length = 80)
    private String battingTeam;

    @Column(name = "bowling_team", nullable = false, length = 80)
    private String bowlingTeam;

    @Builder.Default
    @Column(name = "total_runs", nullable = false)
    private int totalRuns = 0;

    @Builder.Default
    @Column(nullable = false)
    private int wickets = 0;

    @Builder.Default
    @Column(name = "legal_balls", nullable = false)
    private int legalBalls = 0;

    @Column(name = "striker_name", length = 80)
    private String strikerName;

    @Column(name = "non_striker_name", length = 80)
    private String nonStrikerName;

    @Column(name = "current_bowler_name", length = 80)
    private String currentBowlerName;

    @Column(name = "last_bowler_name", length = 80)
    private String lastBowlerName;

    @Builder.Default
    @Column(name = "next_batter_index", nullable = false)
    private int nextBatterIndex = 2;

    @Builder.Default
    @Column(name = "is_completed", nullable = false)
    private boolean completed = false;
}
