# Krikbuzz Live — Architecture

## 1. High-Level Diagram

```mermaid
flowchart LR
    Client["React + Vite + Tailwind\n(Axios + WebSocket)"]
    BE["Spring Boot Modular Monolith\n(Java 21, JWT, JPA, WS, Scheduler)"]
    DB[("PostgreSQL 18\n(users, matches, innings, balls,\npredictions, prediction_scores, chat_messages)")]
    AI["Python FastAPI AI Service\n(X-Internal-Key protected)"]
    Groq["Groq API\n(openai/gpt-oss-120b)"]

    Client -- "REST + Bearer JWT" --> BE
    Client <-- "WebSocket /ws?matchId=demo&since=seq" --> BE
    BE <--> DB
    BE -- "RestTemplate + X-Internal-Key" --> AI
    AI --> Groq
```

## 2. Data Model

- **`users`**: `id`, `name`, `email` (UNIQUE), `password_hash` (BCrypt), `role` (`FAN` | `ADMIN`), `created_at`
- **`matches`**: `id` (PK, e.g. `demo`), `title`, `team_a`, `team_b`, `status` (`LIVE` | `PAUSED` | `COMPLETED`), `current_innings` (1..2), `target_runs`, `result`, `overs_limit`, `next_seq`, `sim_enabled`
- **`innings`**: `id`, `match_id`, `innings_number` (UNIQUE with `match_id`), `batting_team`, `bowling_team`, `total_runs`, `wickets`, `legal_balls`, `is_completed`
- **`balls`**: `id`, `match_id`, `innings_id`, `innings_number`, `seq` (UNIQUE with `match_id`), `over_number`, `ball_in_over`, `runs_off_bat`, `extra_runs`, `extra_type`, `total_runs`, `is_legal`, `is_wicket`, `wicket_type`, `batsman_name`, `bowler_name`, `score_snapshot_*`, `ai_commentary`
- **`predictions`**: `id`, `match_id`, `user_id`, `innings_number`, `over_number`, `bucket` (`0-5` | `6-10` | `11+`), UNIQUE `(match_id, user_id, innings_number, over_number)`
- **`prediction_scores`**: `id`, `prediction_id` (UNIQUE), `match_id`, `user_id`, `innings_number`, `over_number`, `actual_runs`, `points` (10 | 3 | 0)
- **`chat_messages`**: `id`, `match_id`, `user_id`, `message_text`, `moderation_status` (`APPROVED`), `created_at`

## 3. Core Flows & Design Decisions

### A. Ball Delivery & Non-Blocking AI Commentary
```mermaid
sequenceDiagram
    participant Sim as BallSimulatorServiceImpl
    participant DB as PostgreSQL
    participant WS as MatchWebSocketHandler
    participant AI as FastAPI (Groq)

    Sim->>DB: Row lock matches, allocate seq=N, save ball, update innings, score over if complete
    DB-->>Sim: Commit
    Sim->>WS: afterCommit() -> broadcast {"type":"ball","seq":N,...}
    Sim--)AI: @Async("commentaryExecutor") RestTemplate POST /ai/commentary
    AI-->>Sim: {"commentary":"..."}
    Sim->>DB: Update balls.ai_commentary
    Sim->>WS: broadcast {"type":"commentary","seq":N,...}
```
Why: Even if Groq is slow or down, connected fans still receive live score updates in under 1 second.

### B. Reconnecting Client Recovery (`/ws?matchId={id}&since={seq}`)
1. New WS session starts in `REPLAYING` mode with a per-session pending queue.
2. Spring Boot queries PostgreSQL for all balls with `seq > since` ordered ascending and sends them.
3. Under a lock on the session state, it drains any queued live balls with `seq > lastSentSeq` (dropping duplicates), then flips to `LIVE`.
4. React's `useMatchSocket` hook also guards `seq > lastSeqRef.current` as defense-in-depth.

### C. Stopping AI Hallucinations
- **Commentary**: receives only the exact fields of that single delivery.
- **Ask the Match**: Spring Boot queries PostgreSQL and constructs a compact verified JSON snapshot (`runs_per_over`, `batter_runs_this_innings`, `bowler_wickets_this_innings`, `wickets_list`, `recent_balls_latest_first`). FastAPI's system prompt instructs Groq to answer strictly from that JSON and explicitly refuse missing facts.
- **Moderation**: synchronous fail-closed check before saving or broadcasting (`422` rejected, `503` if AI service is unavailable).

## 4. Security Architecture
- Stateless HS256 JWT with startup secret validation (≥32 bytes, rejects dev secret in `prod`).
- `issuer = "krikbuzz-live"` checked on parse.
- Every authenticated request loads the current user & role from PostgreSQL so role updates take effect immediately.
- Public signup always forces `FAN`. `ADMIN` is never hardcoded; it is seeded only when `ADMIN_EMAIL` / `ADMIN_PASSWORD` env vars are provided.
- `POST /api/matches/{id}/simulate` protected at both URL level (`hasRole("ADMIN")`) and method level (`@PreAuthorize("hasRole('ADMIN')")`).
- Spring Boot ↔ FastAPI traffic authenticated via `X-Internal-Key` header.

## 5. Trade-Offs & Scaling to 100,000 Fans
- **What breaks first at 100k concurrent fans**:
  1. Single-JVM in-memory WebSocket rooms (`matchRooms`) and sequential fan-out.
  2. Single-JVM in-memory chat rate limiter (`RateLimiterService`).
  3. Repeated DB reads for hot match snapshots and leaderboards.
- **Production scale-out path**:
  - Horizontally scale Spring Boot instances behind a WebSocket-capable load balancer.
  - Use **Redis Pub/Sub** to fan out `ball`, `commentary`, and `chat` events across instances.
  - Move `RateLimiterService` to **Redis** (sliding window / Lua script).
  - Cache `GET /api/matches/{id}` and leaderboard responses briefly in Redis.
