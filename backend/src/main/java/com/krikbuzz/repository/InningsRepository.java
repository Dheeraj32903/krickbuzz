package com.krikbuzz.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.krikbuzz.entity.Innings;

public interface InningsRepository extends JpaRepository<Innings, Long> {
    Optional<Innings> findByMatchIdAndInningsNumber(String matchId, int inningsNumber);
    List<Innings> findByMatchIdOrderByInningsNumberAsc(String matchId);

    @Modifying
    @Query("DELETE FROM Innings i WHERE i.match.id = :matchId")
    void deleteByMatchId(@Param("matchId") String matchId);
}
