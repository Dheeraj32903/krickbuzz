package com.krikbuzz.configuration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.entity.User;
import com.krikbuzz.repository.InningsRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class SeedConfig implements CommandLineRunner {

    private final MatchRepository matchRepository;
    private final InningsRepository inningsRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.name:Match Admin}")
    private String adminName;

    @Value("${app.admin.email:}")
    private String adminEmail;

    @Value("${app.admin.password:}")
    private String adminPassword;

    @Override
    @Transactional
    public void run(String... args) {
        seedDemoMatch();
        seedAdminUser();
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

    private void seedAdminUser() {
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            log.warn("ADMIN_EMAIL/ADMIN_PASSWORD not set; skipping bootstrap ADMIN seed.");
            return;
        }
        String normalized = adminEmail.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalized)) {
            return;
        }
        userRepository.save(User.builder()
                .name(adminName)
                .email(normalized)
                .passwordHash(passwordEncoder.encode(adminPassword))
                .role("ADMIN")
                .build());
        log.info("Seeded bootstrap ADMIN user from environment: {}", normalized);
    }
}
