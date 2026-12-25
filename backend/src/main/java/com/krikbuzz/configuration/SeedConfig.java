package com.krikbuzz.configuration;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.repository.InningsRepository;
import com.krikbuzz.repository.MatchRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class SeedConfig implements CommandLineRunner {

    private final MatchRepository matchRepository;
    private final InningsRepository inningsRepository;

    @Override
    @Transactional
    public void run(String... args) {
        seedDemoMatch();
    }

    private void seedDemoMatch() {
        if (matchRepository.existsById("demo")) {
            return;
        }
        Match match = Match.builder()
                .id("demo")
                .title("India vs Australia - Live Demo T20")
                .teamA("India")
                .teamB("Australia")
                .status("LIVE")
                .currentInnings(1)
                .oversLimit(20)
                .nextSeq(0L)
                .simEnabled(true)
                .build();
        matchRepository.save(match);

        inningsRepository.save(Innings.builder()
                .match(match)
                .inningsNumber(1)
                .battingTeam("India")
                .bowlingTeam("Australia")
                .totalRuns(0)
                .wickets(0)
                .legalBalls(0)
                .completed(false)
                .build());
        log.info("Seeded permanent demo match with id='demo'");
    }
}

