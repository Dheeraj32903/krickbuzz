package com.krikbuzz.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.krikbuzz.entity.PredictionScore;

public interface PredictionScoreRepository extends JpaRepository<PredictionScore, Long> {
    boolean existsByPredictionId(Long predictionId);

    @Query("SELECT ps.user.id, ps.user.name, SUM(ps.points), COUNT(ps.id), "
            + "SUM(CASE WHEN ps.points = 10 THEN 1 ELSE 0 END) "
            + "FROM PredictionScore ps WHERE ps.match.id = :matchId "
            + "GROUP BY ps.user.id, ps.user.name "
            + "ORDER BY SUM(ps.points) DESC, SUM(CASE WHEN ps.points = 10 THEN 1 ELSE 0 END) DESC, ps.user.name ASC")
    List<Object[]> findLeaderboardByMatchId(@Param("matchId") String matchId);

    List<PredictionScore> findByMatchIdAndUserId(String matchId, Long userId);

    @Modifying
    @Query("DELETE FROM PredictionScore ps WHERE ps.match.id = :matchId")
    void deleteByMatchId(@Param("matchId") String matchId);
}
