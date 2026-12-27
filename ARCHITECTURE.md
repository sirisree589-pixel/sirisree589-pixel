# Krikbuzz Live architecture

## Runtime shape

```text
Fan browser
  ├─ HTTP API: auth, matches, balls, predictions, leaderboard, chat, ask
  └─ WebSocket gateway: replay since seq, then live fan-out
          │
          ├─ Postgres: users, matches, innings, balls, predictions, chat_messages
          ├─ Redis: cross-instance match-room fan-out and short replay cache
          └─ Worker queue: AI commentary, moderation, innings summary
```

## Data model

### matches

`id`, `status`, `team_a`, `team_b`, `start_time`, and `current_innings` describe the match room.

### balls

`id`, `match_id`, `innings`, `seq`, `over_number`, `ball_number`, `legal_ball`, `runs_bat`, `runs_total`, `wicket`, `striker`, `bowler`, and `ai_commentary` are append-only. A unique index on `(match_id, seq)` makes ordering and replay deterministic.

### predictions

`match_id`, `innings`, `over_number`, `user_id`, `bucket`, `points`, and `locked_at` store one pick per fan and over. The unique key `(match_id, innings, over_number, user_id)` prevents double submissions.

### chat_messages

`id`, `match_id`, `user_id`, `text`, `moderation_status`, and `created_at` support moderation before fan broadcasts. A database-backed rate-limit window or Redis counter enforces five messages per ten seconds.

## Delivery flow

1. The simulator creates one ball for `demo` at least every three seconds.
2. The API validates the admin identity and ball shape.
3. Postgres stores the delivery and assigns the next sequence.
4. The gateway publishes a compact `type: ball` event to the match room.
5. A worker generates commentary from only the committed delivery data.
6. Clients update scorecard facts immediately and attach commentary when it is available.

A reconnect is safe because the client sends its last rendered `seq`. The gateway queries `seq > since`, sends those events in order, registers the live subscription after replay, and de-duplicates by sequence on the client.

## Roles and security

- Fans can read match data, submit one prediction per over, ask questions, and chat.
- Admins can simulate deliveries and manage demo match state.
- Bearer tokens are validated at the API boundary. The role is server-derived from the authenticated user record.
- Chat content is moderated before persistence and fan broadcast.
- AI answers are backed by a typed intent plus database facts, never free-form database invention.
- Postgres row-level security should be enabled for all user-authored tables, with grants limited to the roles and columns each route needs.

## Failure handling

A ball write is the source-of-truth operation. If AI commentary fails, the event still reaches fans and a worker retry can fill the commentary later. If the WebSocket gateway fails, clients reconnect with `since` and recover through the same replay endpoint. If Redis fails, a durable database replay remains available; only cross-instance latency is degraded.

## Observability

Track delivery commit-to-fan latency, replay depth, socket count per gateway, dropped slow consumers, AI moderation latency, AI commentary retry count, question refusal rate, and prediction duplicate conflicts. Alert on missed sequence gaps and a live room with no delivery for more than the simulator interval.
