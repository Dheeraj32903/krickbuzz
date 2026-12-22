package com.krikbuzz.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.krikbuzz.entity.Innings;

public interface InningsRepository extends JpaRepository<Innings, Long> {
    Optional<Innings> findByMatchIdAndInningsNumber(String matchId, int inningsNumber);
    List<Innings> findByMatchIdOrderByInningsNumberAsc(String matchId);
}
