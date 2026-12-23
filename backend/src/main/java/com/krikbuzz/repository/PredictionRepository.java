package com.krikbuzz.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.krikbuzz.entity.Prediction;

public interface PredictionRepository extends JpaRepository<Prediction, Long> {
    boolean existsByMatchIdAndUserIdAndInningsNumberAndOverNumber(String matchId, Long userId, int inningsNumber, int overNumber);
    List<Prediction> findByMatchIdAndInningsNumberAndOverNumber(String matchId, int inningsNumber, int overNumber);
    List<Prediction> findByMatchIdAndUserIdOrderByInningsNumberDescOverNumberDesc(String matchId, Long userId);

    @Modifying
    @Query("DELETE FROM Prediction p WHERE p.match.id = :matchId")
    void deleteByMatchId(@Param("matchId") String matchId);
}
