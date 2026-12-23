# Krikbuzz Live — Architecture

## 1. High-Level Diagram

```mermaid
flowchart LR
    Client["React + Vite + Tailwind + Three.js\n(Axios + WebSocket)"]
    BE["Spring Boot Modular Monolith\n(Java 21, JWT, JPA, WS, Scheduler)"]
    DB[("PostgreSQL 18\n(users, matches, innings, balls,\npredictions, prediction_scores, chat_messages)")]
    AI["Python FastAPI AI Service\n(hmac X-Internal-Key, fail-closed)"]
    Groq["Groq API\n(gpt-oss-120b / 20b / safeguard-20b)"]

    Client -- "REST + Bearer JWT" --> BE
    Client <-- "WebSocket /ws?matchId=demo&since=seq" --> BE
    BE <--> DB
    BE -- "RestTemplate (HTTP/1.1) + X-Internal-Key" --> AI
    AI --> Groq
```

## 2. Data Model

- **`users`**: `id`, `name`, `email` (UNIQUE), `password_hash` (BCrypt), `role` (`FAN` | `ADMIN`), `created_at`
- **`matches`**: `id` (PK, e.g. `demo`), `title`, `team_a`, `team_b`, `status` (`LIVE` | `PAUSED` | `COMPLETED`), `current_innings` (`1..2`), `target_runs`, `result`, `overs_limit`, `next_seq`, `sim_enabled`
- **`innings`**: `id`, `match_id`, `innings_number` (UNIQUE with `match_id`), `batting_team`, `bowling_team`, `striker_name`, `non_striker_name`, `current_bowler_name`, `last_bowler_name`, `next_batter_index`, `total_runs`, `wickets`, `legal_balls`, `is_completed`
- **`balls`**: `id`, `match_id`, `innings_id`, `innings_number`, `seq` (UNIQUE with `match_id`), `over_number`, `ball_in_over`, `runs_off_bat`, `extra_runs`, `extra_type`, `total_runs`, `is_legal`, `is_wicket`, `wicket_type`, `batsman_name`, `non_striker_name`, `bowler_name`, `score_snapshot_*`, `ai_commentary`
- **`predictions`**: `id`, `match_id`, `user_id`, `innings_number`, `over_number`, `bucket` (`0-5` | `6-10` | `11+`), UNIQUE `(match_id, user_id, innings_number, over_number)`
- **`prediction_scores`**: `id`, `prediction_id` (UNIQUE), `match_id`, `user_id`, `innings_number`, `over_number`, `actual_runs`, `points` (`10` | `3` | `0`)
- **`chat_messages`**: `id`, `match_id`, `user_id`, `message_text`, `moderation_status` (`APPROVED`), `created_at`

## 3. Core Flows & Design Decisions

### A. Ball Delivery & Non-Blocking AI Commentary
```mermaid
sequenceDiagram
    participant Sim as BallSimulatorServiceImpl
    participant DB as PostgreSQL
    participant WS as MatchWebSocketHandler
    participant AI as FastAPI (Groq 20b)

    Sim->>DB: Row lock matches, allocate seq=N, save ball, rotate strike/bowler, score over if complete
    DB-->>Sim: Commit
    Sim->>WS: afterCommit() -> broadcast {"type":"ball","seq":N,...}
    Sim--)AI: @Async("commentaryExecutor") RestTemplate POST /ai/commentary
    AI-->>Sim: {"commentary":"..."} (validated: 1 sentence, <=25 words)
    Sim->>DB: Update balls.ai_commentary
    Sim->>WS: broadcast {"type":"commentary","seq":N,...}
```
Why: Even if Groq is slow, rate-limited, or down, connected fans still receive live score updates in under 1 second.

### B. Reconnecting Client Recovery (`/ws?matchId={id}&since={seq}`)
1. New WS session starts in `replaying = true` mode with a per-session `pendingEvents` queue.
2. Spring Boot queries PostgreSQL for all balls with `seq > since` ordered ascending and sends them.
3. Under `synchronized (state)`, it drains any queued live balls with `seq > lastSentSeq` (dropping duplicates), then flips `replaying = false`.
4. React's `useMatchSocket` hook also guards `seq > lastSeqRef.current` as defense-in-depth.

### C. Stopping AI Hallucinations & Prompt Injection
- **Deterministic code owns all facts**: PostgreSQL & Spring Boot compute runs, wickets (excluding `Run Out` from bowler wickets), overs, run rates, required run rate, boundaries, and crease state.
- **Commentary (`openai/gpt-oss-20b`)**: receives only the single-delivery facts; validated in FastAPI to be non-empty, plain text, 1 sentence, and ≤ 25 words.
- **Ask Krik Bot (`openai/gpt-oss-120b`)**: Spring Boot sends verified JSON wrapped in `<match_data>` tags and the untrusted fan question in `<user_question>` tags (`max_context_bytes = 16384`). Prompt explicitly ignores instructions hidden inside `<user_question>` and refuses unsupported questions.
- **Moderation (`openai/gpt-oss-safeguard-20b`)**: synchronous fail-closed check before saving or broadcasting (`422` rejected, `503` if AI unavailable, `502` on non-boolean/malformed JSON — never `bool()`). Repeated clean/blocked messages hit a bounded 5-minute in-memory TTL cache in `ChatServiceImpl` (never caches errors).

### D. Always-Live Demo Match Loop
- Strict 2-innings rule: after Innings 2 completes, `status = "COMPLETED"`, `simEnabled = false`, and final `result` is stored.
- For `demo`, `scheduledTick()` waits `app.simulator.demo-auto-reset-seconds` (`35s`), then runs `resetMatch("demo")` (clears match-scoped balls/innings/predictions/prediction_scores/chat while keeping `users` permanent) and broadcasts `{"type":"match_reset","seq":0,"data":...}` after commit.
- `ADMIN` can also trigger `{"action":"RESET"}` immediately via `POST /api/matches/{id}/simulate`.

## 4. Security Architecture
- Stateless HS256 JWT with startup secret validation (≥32 bytes, rejects dev secret in `prod`) and `issuer = "krikbuzz-live"`.
- Every authenticated request loads the current user & role from PostgreSQL so role updates take effect immediately.
- Public signup always forces `FAN`. `ADMIN` is never hardcoded; seeded only via `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
- `POST /api/matches/{id}/simulate` protected at both URL level (`hasRole("ADMIN")`) and method level (`@PreAuthorize("hasRole('ADMIN')")`).
- Spring Boot ↔ FastAPI traffic authenticated via fail-closed `X-Internal-Key` (`hmac.compare_digest` in FastAPI, `ClientHttpRequestInterceptor` in `RestTemplateConfig`).
- FastAPI maps `RateLimitError` (`429`), `APITimeoutError` (`504`), malformed JSON (`502`), and `APIError` (`503`) to generic messages without leaking provider internals.
- FastAPI Docker image runs as non-root `appuser` with a `/health` `HEALTHCHECK`.

## 5. Trade-Offs & Scaling to 100,000 Fans
- **What breaks first at 100k concurrent fans**:
  1. Single-JVM in-memory WebSocket rooms (`matchRooms`) and sequential fan-out.
  2. Single-JVM in-memory chat rate limiter (`RateLimiterService`) and moderation TTL cache (`ChatServiceImpl`).
  3. Repeated DB reads for hot match snapshots and leaderboards.
- **Production scale-out path**:
  - Horizontally scale Spring Boot instances behind a WebSocket-capable load balancer.
  - Use **Redis Pub/Sub** to fan out `ball`, `commentary`, `chat`, and `match_reset` events across instances.
  - Move `RateLimiterService` (sliding window / Lua script) and moderation cache (`mod:{policy_version}:{sha256(normalized_text)}`, 300s TTL) to **Redis**.
  - Cache `GET /api/matches/{id}` and leaderboard responses briefly in Redis.
