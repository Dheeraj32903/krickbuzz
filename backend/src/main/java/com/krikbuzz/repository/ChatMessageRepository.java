package com.krikbuzz.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.krikbuzz.entity.ChatMessage;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findTop50ByMatchIdOrderByCreatedAtDesc(String matchId);

    @Modifying
    @Query("DELETE FROM ChatMessage c WHERE c.match.id = :matchId")
    void deleteByMatchId(@Param("matchId") String matchId);
}
