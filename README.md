# Krikbuzz Live — Real-Time Cricket Match Centre with AI

A mobile-first, real-time cricket match centre featuring live WebSocket scoreboards with sequence-based reconnect recovery, live batting/bowling scorecards, over predictions & leaderboard, rate-limited AI-moderated fan chat, and Groq-powered ball-by-ball commentary and data-grounded **Ask Krik Bot** Q&A.

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Axios, native WebSocket, Three.js (interactive 3D Krik Bot mascot with PNG fallback)
- **Main Backend**: Java 21, Spring Boot 3.4.5, Spring Security (JWT + BCrypt), Spring Data JPA, WebSocket, Swagger/OpenAPI, `RestTemplate`
- **Database**: PostgreSQL 18
- **AI Service**: Python, FastAPI, Pydantic, Groq API (3-model routing)

## Architecture

```text
React Frontend (5173)
   │  REST (Axios + Bearer JWT) & WebSocket (/ws?matchId=demo&since=seq)
   ▼
Spring Boot Backend (8080) ──► PostgreSQL (krikbuzz)
   │  RestTemplate + X-Internal-Key (fail-closed)
   ▼
Python FastAPI AI Service (8000) ──► Groq API (GROQ_API_KEY)
                                      ├─ openai/gpt-oss-120b           (Ask Krik Bot)
                                      ├─ openai/gpt-oss-20b            (Commentary)
                                      └─ openai/gpt-oss-safeguard-20b  (Moderation)
```

React communicates **only** with Spring Boot. Neither `GROQ_API_KEY` nor `INTERNAL_API_KEY` is ever exposed to the browser.

## Feature Status

| Requirement | Status | Notes |
| --- | --- | --- |
| **M1** Auth & server-side roles | Complete | BCrypt, HS256 JWT (issuer check, ≥32-byte startup check, live DB role lookup), self-signup forces `FAN`, `ADMIN`-only `/simulate` |
| **M2** Persisted deliveries & scoreboard | Complete | Always-live `demo` match (auto-loops after 35s cooldown), ≥1 ball/3s, legal-only overs (`x.y`), crease rules, run-outs excluded from bowler wickets, CRR & RRR, strict 2-innings completion |
| **M3** Real-time WebSocket & recovery | Complete | `/ws?matchId={id}&since={seq}`, `"type": "ball"`, ascending `seq`, replay-before-live queue, `match_reset` broadcast, client dedup |
| **M4** Over predictions & leaderboard | Complete | `0-5`, `6-10`, `11+`, row-locked locking on over start, 10/3/0 scoring, deterministic tie-broken leaderboard (`points DESC, correct DESC, name ASC`) |
| **M5** Fan chat, rate limit & AI moderation | Complete | Per-match chat, 5 msgs / 10s (`429`), sync AI moderation (`422`), strict-boolean validation (`502` on malformed output), fail-closed (`503`), 5-min TTL cache, `afterCommit` WS broadcast |
| **M6** AI commentary & Ask Krik Bot | Complete | Async Groq commentary (single sentence, ≤25 words, non-blocking), DB-grounded Ask the Match with `<match_data>`/`<user_question>` prompt-injection delimiters |
| **M7** Responsive UI, states & a11y | Complete | Mobile-first light/orange UI, real country flags, curved SVG bottom nav, live Scorecard, loading/empty/error states, ARIA labels, keyboard focus rings |

## Local Setup

### 1. Environment Variables
Copy `.env.example` files into local `.env` / shell env vars (**never commit secrets or API keys**):

- **`ai-service/.env`** (see `ai-service/.env.example`):
  ```env
  GROQ_API_KEY=your_groq_api_key_here
  GROQ_MODEL=openai/gpt-oss-120b
  GROQ_COMMENTARY_MODEL=openai/gpt-oss-20b
  GROQ_MODERATION_MODEL=openai/gpt-oss-safeguard-20b
  INTERNAL_API_KEY=change-me-to-a-long-random-shared-secret
  REQUEST_TIMEOUT_SECONDS=8.0
  MAX_CONTEXT_BYTES=16384
  MODERATION_POLICY_VERSION=v1
  ```
- **Spring Boot (`backend/`)**:
  - `DATABASE_URL` (default `jdbc:postgresql://localhost:5432/krikbuzz`)
  - `DATABASE_USERNAME`, `DATABASE_PASSWORD`
  - `JWT_SECRET` (32+ bytes; required in `prod` profile)
  - `ADMIN_EMAIL`, `ADMIN_PASSWORD` (optional bootstrap admin; never hardcoded in code)
  - `AI_SERVICE_URL` (default `http://localhost:8000`)
  - `INTERNAL_API_KEY` (must match `ai-service/.env`)
  - `CORS_ALLOWED_ORIGINS` (comma-separated, no trailing slashes)
- **Frontend (`frontend/.env.example`)**:
  - `VITE_API_URL` (defaults to `http://localhost:8080`)

### 2. PostgreSQL
Use local PostgreSQL 18 (database `krikbuzz`) or Docker:
```bash
docker compose up -d
```

### 3. Python FastAPI AI Service
```bash
cd ai-service
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### 4. Spring Boot Backend
```bash
cd backend
./mvnw spring-boot:run
```
Swagger UI: `http://localhost:8080/swagger-ui.html`

### 5. React Frontend
```bash
cd frontend
npm install
npm run dev
```
Open: `http://localhost:5173`

## Test Logins
- **Fan:** Sign up anytime via `/signup` (or `POST /api/auth/signup`); public registration always assigns `FAN`.
- **Admin:** Configured solely via `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables on startup (`SeedConfig.java`) — no admin password is committed to this repository.

## Running Automated Tests & Builds

```bash
# Backend (JUnit / MockMvc / H2 — 11 tests)
cd backend
./mvnw clean test

# AI Service (unittest / TestClient / mocked Groq — 12 tests)
cd ai-service
.venv\Scripts\python -m unittest discover -s tests -v

# Frontend production build
cd frontend
npm run build
```

## API Contract

| Method | Endpoint | Auth |
| --- | --- | --- |
| `GET` | `/api/health` | Public (`{"status":"ok"}`) |
| `POST` | `/api/auth/signup` | Public (assigns `FAN`, returns `{token, user}`) |
| `POST` | `/api/auth/login` | Public (returns `{token, user}`) |
| `GET` | `/api/auth/me` | Bearer JWT |
| `GET` | `/api/matches` | Public |
| `GET` | `/api/matches/{id}` | Public |
| `GET` | `/api/matches/{id}/balls?since={seq}` | Public (`{"balls":[...]}`) |
| `WS` | `/ws?matchId={id}&since={seq}` | Public (`"type":"ball"`, `"commentary"`, `"chat"`, `"match_reset"`) |
| `POST` | `/api/matches/{id}/predictions` | Bearer JWT |
| `GET` | `/api/matches/{id}/predictions/me` | Bearer JWT |
| `GET` | `/api/matches/{id}/leaderboard` | Public |
| `GET` | `/api/matches/{id}/chat` | Public (last 50 approved messages) |
| `POST` | `/api/matches/{id}/chat` | Bearer JWT (rate-limited + moderated) |
| `POST` | `/api/matches/{id}/ask` | Bearer JWT |
| `POST` | `/api/matches/{id}/simulate` | `ADMIN` only (`STEP`, `START`, `PAUSE`, `RESET`) |

## AI Usage Log
- **Runtime LLM (Groq via `ai-service` FastAPI)** — deterministic logic stays in Java/PostgreSQL; LLMs handle only unstructured language:
  - `openai/gpt-oss-20b`: async single-sentence ball commentary (≤25 words).
  - `openai/gpt-oss-safeguard-20b`: strict-boolean JSON chat moderation (`fail-closed`).
  - `openai/gpt-oss-120b`: grounded **Ask Krik Bot** Q&A from verified DB JSON.
- **Development assistance**: AI coding assistant used for code review, security hardening, test scaffolding, UI refactoring, and documentation.
