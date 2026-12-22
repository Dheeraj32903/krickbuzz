package com.krikbuzz.service;

import java.util.List;
import com.krikbuzz.dto.LeaderboardEntryResponse;

public interface LeaderboardService {
    List<LeaderboardEntryResponse> getLeaderboard(String matchId);
}
