# Project memory

## Product intent & audience

- Krikbuzz Live: mobile-first real-time cricket match centre; fans keep it open through a match.
- Core surfaces: live scoreboard, ball-by-ball feed, per-over predictions + leaderboard, fan chat, "Ask the match" AI Q&A.
- Built to an evaluation problem statement: contract tests for API/WS, 50-client realtime fan-out, reconnect replay, grounded AI.
- Current state: polished demo-mode frontend with simulated live match; production backend (auth, persistence, WS hub, LLM) documented but not connected.

## Brand personality & voice

- Energetic, fan-first, live-sport tone; feels "alive" ball by ball.
- Trustworthy AI: grounded answers, refuses unknown stats, no invented numbers.

## Visual design & UX direction

- Tailwind + lucide-react icons only; no extra UI/icon packages unless necessary.
- Mobile-first layout that scales to tablet/desktop; distinctive, not cookie-cutter (per `.bolt/prompt` global instructions).
- Ball-by-ball playback as the visual centerpiece; distinct loading, empty, and error states; sign-in modal; match status controls.
- AI commentary/chat presentation shows moderation and refusal states explicitly.
- Keyboard and screen-reader basics expected (M7).

## Decisions, constraints & rationale

- Stack: Vite + React (JSX, hooks, `@/` path alias to `src/`).
- Ball simulator drives an always-live demo match (`id: demo`), ≥1 ball every 3s, looping forever.
- Every delivery stored with increasing `seq`; reconnecting clients send last seq and replay missed balls in order before live ones — the core realtime design.
- Predictions: per-over run buckets (0–5, 6–10, 11+), locked at over start, one per fan per over, scored 10/3 for exact/adjacent bucket.
- AI: commentary generated per ball from ball data only, never blocking the live feed; Q&A answers strictly from stored match data.
- Rate limit for chat: 5 messages / 10s; AI moderation blocks abuse (HTTP 422).
- Auth via Bearer token with fan/admin roles enforced server-side; auth credentials belong in secure storage only — never hardcode tokens/credentials in code or docs.
- Docs: `README.md` contains an AI walkthrough; `ARCHITECTURE.md` covers reconnect replay, AI grounding, scaling, data model, API contract.
- Code hygiene: lint, type check, and production build kept passing; unused imports removed.

## Open questions & assumptions

- Backend not yet connected: API endpoints, WebSocket hub, persistent storage, and real LLM integration are contract-documented but pending implementation.
- Choice of backend runtime (Node/Express vs. FastAPI etc.), database, and LLM provider undecided.
- Redis pub/sub for multi-instance WS scaling (G1) and innings summary (G2) treated as stretch; bonuses (notifications, PWA, voice) not started.
- Assumed admin-only simulate endpoint will be wired once auth/backend exists.