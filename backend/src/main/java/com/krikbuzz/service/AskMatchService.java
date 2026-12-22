package com.krikbuzz.service;

import com.krikbuzz.dto.AskResponse;

public interface AskMatchService {
    AskResponse ask(String matchId, String question);
}
