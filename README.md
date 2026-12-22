# Krikbuzz Live — Real-Time Cricket Match Centre with AI

A mobile-first, real-time cricket match centre featuring live WebSocket scoreboards with sequence-based reconnect recovery, over predictions & leaderboard, rate-limited AI-moderated fan chat, and Groq-powered ball-by-ball commentary and data-grounded **Ask the Match** Q&A.

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Axios, native WebSocket
- **Main Backend**: Java 21, Spring Boot 3.4.5, Spring Security (JWT + BCrypt), Spring Data JPA, WebSocket, Swagger/OpenAPI, `RestTemplate`
- **Database**: PostgreSQL
- **AI Service**: Python, FastAPI, Pydantic, Groq API (`openai/gpt-oss-120b`)

## Architecture

```text
React Frontend (5173)
   │  REST (Axios + Bearer JWT) & WebSocket (/ws?matchId=demo&since=seq)
   ▼
Spring Boot Backend (8080) ──► PostgreSQL (krikbuzz)
   │  RestTemplate + X-Internal-Key
   ▼
Python FastAPI AI Service (8000) ──► Groq API (GROQ_API_KEY)
```

React communicates **only** with Spring Boot. Neither `GROQ_API_KEY` nor `INTERNAL_API_KEY` is ever exposed to the browser.

## Feature Status

| Requirement | Status | Notes |
| --- | --- | --- |
| **M1** Auth & server-side roles | Complete | BCrypt, HS256 JWT (issuer check, DB role lookup), self-signup forces `FAN`, `ADMIN`-only `/simulate` |
| **M2** Persisted deliveries & scoreboard | Complete | Permanent `demo` match, ≥1 ball every 3s, legal-only overs (`x.y`), extras, wickets, CRR, strict 2-innings completion |
| **M3** Real-time WebSocket & recovery | Complete | `/ws?matchId={id}&since={seq}`, `"type": "ball"`, ascending `seq`, replay-before-live queue, client dedup |
| **M4** Over predictions & leaderboard | Complete | `0-5`, `6-10`, `11+`, row-locked locking on over start, 10/3/0 scoring, persistent leaderboard |
| **M5** Fan chat, rate limit & AI moderation | Complete | Per-match chat, 5 msgs / 10s (`429`), sync AI moderation (`422`), fail-closed (`503`), `afterCommit` WS broadcast |
| **M6** AI commentary & Ask the Match | Complete | Async Groq commentary (non-blocking), DB-grounded Ask the Match refusing unsupported questions |
| **M7** Responsive UI, states & a11y | Complete | Mobile-first Tailwind UI, loading/empty/error states, ARIA labels, keyboard focus rings |

## Local Setup

### 1. Environment Variables
Copy `.env.example` values into your environment / `ai-service/.env`:
- **Never commit `.env` or API keys.**
- Required for `ai-service/.env`:
  ```env
  GROQ_API_KEY=your_groq_api_key_here
  GROQ_MODEL=openai/gpt-oss-120b
  INTERNAL_API_KEY=krikbuzz-local-internal-key
  ```
- Required for Spring Boot (`backend/`):
  - `DATABASE_URL` (default `jdbc:postgresql://localhost:5432/krikbuzz`)
  - `DATABASE_USERNAME`, `DATABASE_PASSWORD`
  - `JWT_SECRET` (32+ bytes; required in `prod` profile)
  - `ADMIN_EMAIL`, `ADMIN_PASSWORD` (optional bootstrap admin; never hardcoded in code)
  - `AI_SERVICE_URL` (default `http://localhost:8000`)
  - `INTERNAL_API_KEY` (must match `ai-service/.env`)
  - `CORS_ALLOWED_ORIGINS` (comma-separated, no trailing slashes)

### 2. PostgreSQL
Use your local PostgreSQL 18 (database `krikbuzz`) or Docker:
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

## Running Tests
```bash
cd backend
./mvnw clean test
```

## API Contract

| Method | Endpoint | Auth |
| --- | --- | --- |
| `GET` | `/api/health` | Public (`{"status":"ok"}`) |
| `POST` | `/api/auth/signup` | Public (assigns `FAN`) |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/matches` | Public |
| `GET` | `/api/matches/{id}` | Public |
| `GET` | `/api/matches/{id}/balls?since={seq}` | Public (`{"balls":[...]}`) |
| `WS` | `/ws?matchId={id}&since={seq}` | Public (`"type":"ball"`) |
| `POST` | `/api/matches/{id}/predictions` | Bearer JWT |
| `GET` | `/api/matches/{id}/leaderboard` | Public |
| `POST` | `/api/matches/{id}/chat` | Bearer JWT (rate-limited + moderated) |
| `POST` | `/api/matches/{id}/ask` | Bearer JWT |
| `POST` | `/api/matches/{id}/simulate` | `ADMIN` only |

## AI Usage Log
- **Groq (`openai/gpt-oss-120b`)** via `ai-service` FastAPI:
  - Ball-by-ball commentary (strictly grounded in single-ball payload, async).
  - Fan chat moderation (strict JSON `{allowed, reason}`, fail-closed).
  - Ask the Match Q&A (strictly grounded in verified PostgreSQL match JSON).
- **Development assistance**: AI coding assistant used for code review, security hardening, test generation, and documentation.
