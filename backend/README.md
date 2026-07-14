# Spin & Snap — Backend

Node.js + Express + TypeScript + Prisma (PostgreSQL) + Socket.io backend for the
"Spin & Snap" caption party game. Implements the full REST + Socket.io contract
in `docs/API_CONTRACT.md` against the schema in `prisma/schema.prisma`.

## Stack

- Express 4, TypeScript (strict), zod validation
- Prisma ORM → PostgreSQL (Neon-compatible; any Postgres works)
- Socket.io (default namespace for notifications/presence, `/rooms` namespace for live gameplay)
- JWT auth (short-lived access token + rotating refresh token), bcryptjs password hashing
- Cloudinary (optional) for image uploads, with a zero-config `imageUrl` fallback
- Google Sign-In (optional) via `google-auth-library`
- Pluggable AI service (OpenAI or Anthropic via plain `fetch`, optional) with a deterministic template fallback

## Getting started

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set a real DATABASE_URL (Neon/Supabase/local Postgres) and JWT secrets

npx prisma migrate dev      # creates tables from prisma/schema.prisma
npm run prisma:seed         # seeds challenge types, curated images, achievements

npm run dev                 # starts the API on http://localhost:4000 with reload
```

Other scripts: `npm run build` (tsc → dist/), `npm start` (run built dist/server.js),
`npm run typecheck`, `npm run prisma:studio`, `npm run prisma:generate`.

> This environment could not run `prisma migrate dev` / connect to a real database
> (no `DATABASE_URL` was configured here). `npm install` and `npx tsc --noEmit` were
> run and pass — see "Verification performed" below. You must supply a real
> Postgres `DATABASE_URL` and run the migrate + seed commands yourself before
> `npm run dev` will serve real data.

## Auth design

- **Access token**: JWT signed with `JWT_ACCESS_SECRET`, 15 min default expiry,
  payload `{ sub, username, isAdmin }`. Sent as `Authorization: Bearer <token>`.
- **Refresh token**: JWT signed with `JWT_REFRESH_SECRET`, 7 day default expiry,
  payload `{ sub, jti }`. A bcrypt hash of the *current* refresh token is stored
  on `User.refreshTokenHash` (a small field added to the given schema — see
  "Deviations" below) so tokens are rotated and revocable: `/api/auth/refresh`
  verifies the JWT signature **and** compares against the stored hash, then
  issues + stores a new one. `/api/auth/logout` clears the stored hash,
  invalidating the refresh token immediately.
- **Password reset**: `resetToken` / `resetTokenExpiry` on `User` (1 hour TTL).
  No email provider is configured, so the reset link is logged to the server
  console (`[password reset] user@email -> https://.../reset-password?token=...`).
- **Google Sign-In**: `POST /api/auth/google` verifies the Google `idToken`
  with `google-auth-library` only if `GOOGLE_CLIENT_ID` is set. If it isn't,
  the route returns `501 GOOGLE_AUTH_NOT_CONFIGURED` instead of crashing —
  this is checked per-request, never at server boot.

## What's real vs. what needs credentials

| Feature | Status |
|---|---|
| Register/login/JWT/refresh/logout | Fully implemented, no external deps |
| Password reset | Fully implemented; "email" is a console log (no SMTP configured) |
| Friends, follow, profiles, search | Fully implemented |
| Challenges, wheel spin, daily challenge + streak | Fully implemented |
| Captions, likes, comments, trending sort | Fully implemented |
| Voting (self-vote/one-vote-per-round rejection, results) | Fully implemented |
| Rooms REST bootstrap + full Socket.io game loop (server-authoritative round timers, auto LOBBY→IN_PROGRESS→VOTING→FINISHED, XP/coin awards) | Fully implemented, runs standalone with no external services |
| Leaderboards (GLOBAL/ALL_TIME live off `User`, WEEKLY/MONTHLY via `LeaderboardEntry`, FRIENDS) | Fully implemented |
| Achievements (9 seeded, auto-checked after gameplay actions) | Fully implemented |
| Notifications + `notification:new` / `presence:friends` sockets | Fully implemented |
| Admin (stats, user ban/promote, image moderation, reports, challenge CRUD) | Fully implemented |
| **Image uploads** (`/api/users/me/avatar`, `/api/images`) | Works out of the box via `imageUrl` in the request body. Uploads a real file to Cloudinary **only if** `CLOUDINARY_CLOUD_NAME`/`CLOUDINARY_API_KEY`/`CLOUDINARY_API_SECRET` are all set. |
| **Google Sign-In** | Returns `501 Not Configured` until `GOOGLE_CLIENT_ID` is set to a real OAuth client ID. |
| **AI endpoints** (`/api/ai/*`) | Work out of the box with curated, randomized joke/prompt template pools (never static, never blocks gameplay). Call a real OpenAI (`OPENAI_API_KEY`) or Anthropic (`ANTHROPIC_API_KEY`) model via plain `fetch` if either key is set; falls back to templates on any provider error. |

## Socket.io contract notes

- Default namespace `/`: requires `socket.handshake.auth.token` (an access
  token) at connect time — rejects the connection otherwise. On connect, joins
  a private `user:<id>` room (used to push `notification:new` and
  `achievement:unlocked`) and emits `presence:friends` (online friend ids);
  friends are notified of presence changes too.
- `/rooms` namespace: per the contract, only `room:join` carries a token
  (`{ roomId, token }`); the socket authenticates there and stays authenticated
  for the rest of its `/rooms` events (`room:leave`, `room:ready`,
  `room:start`, `caption:submit`, `vote:cast`) — matching the contract's
  payload shapes exactly.
- Game loop is server-authoritative, driven by `setTimeout` per room
  (`src/sockets/roomGameEngine.ts`): `round:started` (with `endsAt`) → players
  submit captions → auto-transitions to `voting:started` (shuffled, deduped)
  either when every member has submitted or the round timer elapses →
  `voting:tally` on each vote → `round:result` (winner + XP/coins awarded via
  `xpService`, `RoomMember.score` incremented) either when everyone has voted
  or the voting timer (20s, constant) elapses → next round or `game:finished`
  with `finalScores` after `totalRounds`.

## Deviations from the contract / schema (and why)

1. **Added `User.refreshTokenHash String?`** to `prisma/schema.prisma`. The
   contract requires `/api/auth/logout` and a `/api/auth/refresh` endpoint;
   without *some* server-side revocation record, refresh tokens would be
   valid until expiry even after logout. This is the only schema change.
2. **Voting-phase duration** isn't in the schema (only `Room.roundTimeSec`
   exists for the caption-writing phase), so the voting timer is a documented
   constant (`VOTING_TIME_SEC = 20` in `src/sockets/roomGameEngine.ts`) rather
   than a per-room configurable value.
3. **Trending caption sort** is computed in-app (vote/like weighted, decayed
   by recency) rather than in SQL, so it stays portable across any Postgres
   provider without raw SQL/extensions.
4. **Admin challenge routes** add `PATCH /api/admin/challenges/:id` alongside
   the contract's `POST /api/admin/challenges`, since the contract says
   "create/edit" but only lists one verb — edit needs a target id.
5. **`GET /api/images`** is reachable by any authenticated (or anonymous) user
   per the contract's placement under "Images" rather than "Admin", but
   non-admins are always constrained to `isApproved: true` results regardless
   of query params; the admin-only pending queue is
   `GET /api/admin/images/pending`.

## Verification performed in this environment

- `npm install` — installs cleanly.
- `npx tsc --noEmit` — passes with no type errors.
- `npx prisma migrate dev` / any live DB query — **not run** (no `DATABASE_URL`
  available in this sandbox); this is expected and does not indicate a problem
  with the code — run it yourself against a real Postgres instance.
