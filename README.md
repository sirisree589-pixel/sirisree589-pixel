# Krikbuzz Live

Krikbuzz Live is a mobile-first live cricket match centre designed for the moments when a whole country opens the same screen at once. The experience combines a fast scorecard, delivery-by-delivery commentary, fan predictions, a leaderboard, community chat, and an AI match co-pilot.

## What is shipped

- A responsive live scorecard for Mumbai Meteors vs Delhi Dynamos.
- Ball-by-ball feed with sequence-ready delivery records and AI commentary labels.
- Live demo playback that adds a new delivery every three seconds and stops cleanly when the demo innings reaches its prepared end.
- Score, wickets, overs, run rate, required rate, last-six form, and partnership snapshot.
- Prediction UI for the next over with three run buckets, lock countdown, and a scored confirmation state.
- Fan leaderboard with rank movement and the current fan highlighted.
- Community tab with chat composition, keyboard submit, moderation messaging, and accessible controls.
- “Ask the match” with answers grounded in stored match facts and an explicit refusal for unsupported questions.
- Sign-in entry point and API/system status surfaces for the full product flow.
- Responsive layout for desktop, tablet, and small phone widths.

## AI walkthrough

### 1. How does a reconnecting fan get missed balls?

Every delivery is treated as an append-only event with a monotonically increasing `seq` value. The browser stores the last sequence it has rendered. When the connection drops, it reconnects to:

```text
/ws?matchId=demo&since=<last-rendered-seq>
```

The WebSocket hub first queries the durable ball store for every row where `seq` is greater than `since`, sends those rows in ascending order, and only then subscribes the client to the live fan-out stream. This ordering is important: replay and live delivery cannot race each other and create a hole or duplicate. The same recovery path is available over HTTP:

```text
GET /api/matches/demo/balls?since=<last-rendered-seq>
```

The client should de-duplicate by `seq` and acknowledge a delivery only after it has been rendered. At scale, the hub can keep a short per-match replay window in Redis while Postgres remains the source of truth. If Redis is unavailable, the durable store is still sufficient for reconnect recovery.

### 2. How do we stop the AI from inventing stats?

The AI is not given an open-ended prompt such as “talk about the game.” Each commentary request receives a typed ball payload containing only the delivery, current innings totals, and the previous delivery context. Commentary is generated asynchronously after the ball is committed, so it can never delay score fan-out. If generation fails, the score and delivery still publish and the commentary field remains empty until a retry succeeds.

“Ask the match” uses a two-stage flow:

1. Parse the question into an allowlisted intent such as `current_score`, `top_scorer`, `required_rate`, or `wickets`.
2. Query the stored match facts for that intent and pass the exact result to the model as the only answerable context.

The response is validated for required facts before it reaches the browser. If there is no matching fact, the assistant says it cannot answer from the live scorecard instead of estimating. The UI repeats that contract with the “Grounded in live data” label. This is the key guardrail: the model may phrase a fact, but it cannot create the fact.

Chat moderation follows the same fail-closed principle. A message is checked before insertion; disallowed content returns HTTP 422 and is never broadcast. Normal chat is rate-limited to five messages per ten-second window per authenticated fan.

### 3. What breaks first at 100,000 fans?

The first bottleneck is not Postgres writes; it is maintaining 100,000 individual socket connections and serializing every event repeatedly. The production shape is:

- Stateless API instances behind a load balancer.
- Dedicated WebSocket gateway instances with connection limits and heartbeat cleanup.
- Redis Streams or Redis Pub/Sub for cross-instance match fan-out.
- One durable append to Postgres per delivery, not one database write per connected fan.
- A compact event payload for the hot path; commentary and summaries run on a worker queue.
- CDN delivery for static assets and a short-lived cache for read-heavy scorecard queries.
- Backpressure and slow-consumer handling so one bad connection cannot block a match room.

At very large fan counts, the gateway can shard rooms by match and use regional fan-out. The database remains the authoritative replay log, while Redis is the low-latency distribution layer.

## Required API contract

The intended API surface is deliberately small and testable:

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Returns `{ "status": "ok" }`. |
| POST | `/api/auth/signup` | Creates a fan and returns a bearer token plus user. |
| POST | `/api/auth/login` | Authenticates a fan or admin. |
| GET | `/api/matches` | Lists active and recent matches. |
| GET | `/api/matches/:id/balls?since=<seq>` | Returns every stored ball after the supplied sequence. |
| WebSocket | `/ws?matchId=<id>&since=<seq>` | Replays missed balls, then emits live ball messages. |
| POST | `/api/matches/:id/predictions` | Stores one locked prediction per fan per over. |
| GET | `/api/matches/:id/leaderboard` | Returns prediction points and ranks. |
| POST | `/api/matches/:id/chat` | Moderates, rate-limits, stores, and broadcasts fan chat. |
| POST | `/api/matches/:id/ask` | Returns a grounded `{ "answer": "..." }`. |
| POST | `/api/matches/:id/simulate` | Admin-only manual ball injection for testing. |

A production backend should enforce role checks from the bearer token rather than trusting browser state. The browser UI in this build is intentionally demo-friendly so the match centre can be explored immediately, while the contract and recovery model are documented for connecting the API service.

## Prediction scoring

Predictions are accepted before an over begins and locked as soon as the first delivery of that over is recorded. A correct bucket earns 10 points; an adjacent bucket earns 3 points. A unique database constraint on `(match_id, innings, over, user_id)` prevents duplicate picks, and the server calculates the winning bucket from legal runs stored for that over.

## Local run

The project uses Vite, React, TypeScript, Tailwind utilities, and Lucide icons. The app can be opened in the Bolt preview immediately. No external account is required to explore the demo match.

## Product decisions

- Dark green-black surfaces keep score and lime live states visually dominant without using distracting gradients.
- Important match facts are above the fold; deeper tools are progressively disclosed through tabs and cards.
- The most recent ball is visually distinct from the historical feed so a fan can glance and orient themselves quickly.
- Empty/error states are represented by disabled submit states, explicit grounded refusals, and status messaging rather than silent failure.
- Keyboard-friendly inputs and labelled icon controls support quick use during a live over.
