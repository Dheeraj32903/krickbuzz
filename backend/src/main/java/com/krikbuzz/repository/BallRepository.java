package com.krikbuzz.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.krikbuzz.entity.Ball;

public interface BallRepository extends JpaRepository<Ball, Long> {
    List<Ball> findByMatchIdAndSeqGreaterThanOrderBySeqAsc(String matchId, long since);
    Optional<Ball> findByMatchIdAndSeq(String matchId, long seq);
    List<Ball> findTop20ByMatchIdOrderBySeqDesc(String matchId);
    List<Ball> findByMatchIdAndInningsNumberAndOverNumberOrderBySeqAsc(String matchId, int inningsNumber, int overNumber);
    boolean existsByMatchIdAndInningsNumberAndOverNumber(String matchId, int inningsNumber, int overNumber);

    @Query("SELECT COALESCE(SUM(b.totalRuns), 0) FROM Ball b "
            + "WHERE b.match.id = :matchId AND b.inningsNumber = :inningsNumber AND b.overNumber = :overNumber")
    int sumTotalRunsByMatchAndInningsAndOver(
            @Param("matchId") String matchId,
            @Param("inningsNumber") int inningsNumber,
            @Param("overNumber") int overNumber);

    List<Ball> findByMatchIdAndInningsNumberAndWicketTrueOrderBySeqAsc(String matchId, int inningsNumber);
    List<Ball> findTop12ByMatchIdAndInningsNumberOrderBySeqDesc(String matchId, int inningsNumber);
    List<Ball> findByMatchIdAndInningsNumberOrderBySeqAsc(String matchId, int inningsNumber);

    @Modifying
    @Query("DELETE FROM Ball b WHERE b.match.id = :matchId")
    void deleteByMatchId(@Param("matchId") String matchId);
}
