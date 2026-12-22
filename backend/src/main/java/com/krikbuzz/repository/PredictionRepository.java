package com.krikbuzz.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.krikbuzz.entity.Prediction;

public interface PredictionRepository extends JpaRepository<Prediction, Long> {
    boolean existsByMatchIdAndUserIdAndInningsNumberAndOverNumber(String matchId, Long userId, int inningsNumber, int overNumber);
    List<Prediction> findByMatchIdAndInningsNumberAndOverNumber(String matchId, int inningsNumber, int overNumber);
    List<Prediction> findByMatchIdAndUserIdOrderByInningsNumberDescOverNumberDesc(String matchId, Long userId);
}
