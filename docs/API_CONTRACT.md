# Spin & Snap — API Contract

Backend base URL (dev): `http://localhost:4000`
All authenticated requests send `Authorization: Bearer <accessToken>`.
Responses: `{ success: true, data }` or `{ success: false, error: { message, code } }`.
Paginated list responses: `{ success: true, data: T[], meta: { page, limit, total, hasMore } }`.

## Auth
- `POST /api/auth/register` `{ email, username, password }` → `{ user, accessToken, refreshToken }`
- `POST /api/auth/login` `{ email, password }` → `{ user, accessToken, refreshToken }`
- `POST /api/auth/google` `{ idToken }` → `{ user, accessToken, refreshToken }`
- `POST /api/auth/refresh` `{ refreshToken }` → `{ accessToken, refreshToken }`
- `POST /api/auth/forgot-password` `{ email }` → `{ message }`
- `POST /api/auth/reset-password` `{ token, password }` → `{ message }`
- `POST /api/auth/logout` → `{ message }`
- `GET /api/auth/me` → `{ user }`

## Users
- `GET /api/users/:username` → public profile (stats, badges, recent games, gallery)
- `PATCH /api/users/me` `{ username?, bio?, avatarUrl? }`
- `POST /api/users/me/avatar` multipart upload → Cloudinary URL
- `GET /api/users/:username/friends`
- `POST /api/users/:username/follow` / `DELETE /api/users/:username/follow`
- `GET /api/users/search?q=`

## Friends
- `POST /api/friends/request` `{ addresseeUsername }`
- `POST /api/friends/:id/accept`
- `POST /api/friends/:id/decline`
- `DELETE /api/friends/:id`
- `GET /api/friends` (mine, with status filter)

## Challenges & Wheel
- `GET /api/challenges` list of wheel segments (12 types)
- `GET /api/challenges/daily` today's daily challenge
- `POST /api/challenges/spin` → server-authoritative random result `{ challenge, serverSeed }`

## Images
- `GET /api/images/random?category=&exclude=` for caption game
- `POST /api/images` multipart upload (community upload → Cloudinary, pending approval)
- `GET /api/images` admin/paginated list with filters

## Captions
- `POST /api/captions` `{ text, imageId, challengeId?, roomId?, round?, isDaily? }`
- `GET /api/captions?imageId=&challengeId=&roomId=&trending=&page=&limit=`
- `GET /api/captions/:id`
- `DELETE /api/captions/:id` (own or admin)
- `POST /api/captions/:id/like` / `DELETE /api/captions/:id/like`
- `POST /api/captions/:id/comments` `{ text }`
- `GET /api/captions/:id/comments`

## Voting
- `POST /api/votes` `{ captionId }` (rejects self-vote, one vote per round)
- `GET /api/votes/results?roomId=|imageId=` aggregated results + winner

## Rooms (Friend Challenges) — REST bootstrap, Socket.io for live play
- `POST /api/rooms` `{ visibility, capacity, challengeId?, roundTimeSec?, totalRounds? }` → room + code + QR payload
- `POST /api/rooms/join` `{ code }` or `{ roomId }`
- `GET /api/rooms/:code`
- `GET /api/rooms/public` browse public rooms
- `DELETE /api/rooms/:id` (host only, cancels)

## Leaderboards
- `GET /api/leaderboard?scope=GLOBAL|FRIENDS|WEEKLY|MONTHLY|ALL_TIME&page=&limit=`

## Daily Challenge / Streak
- `POST /api/daily/claim` claim login bonus + streak increment

## Achievements
- `GET /api/achievements` all definitions
- `GET /api/users/:username/achievements` unlocked list

## Notifications
- `GET /api/notifications?page=&limit=`
- `POST /api/notifications/:id/read`
- `POST /api/notifications/read-all`

## Search
- `GET /api/search?q=&type=users|captions|challenges`

## AI (pluggable; falls back to deterministic templates if no provider key set)
- `POST /api/ai/challenge-idea`
- `POST /api/ai/image-prompt`
- `POST /api/ai/suggest-caption` `{ imageId }`
- `POST /api/ai/roast` `{ text }`

## Admin (requires isAdmin)
- `GET /api/admin/stats` analytics overview
- `GET /api/admin/users?query=&page=` / `PATCH /api/admin/users/:id` (ban/unban/role)
- `GET /api/admin/images/pending` / `POST /api/admin/images/:id/approve` / `reject`
- `GET /api/admin/reports` / `POST /api/admin/reports/:id/resolve`
- `POST /api/admin/challenges` create/edit challenge definitions

---

## Socket.io — namespace `/rooms`

Client emits:
- `room:join` `{ roomId, token }`
- `room:leave` `{ roomId }`
- `room:ready` `{ roomId }`
- `room:start` `{ roomId }` (host only)
- `caption:submit` `{ roomId, text }`
- `vote:cast` `{ roomId, captionId }`

Server emits:
- `room:state` full room snapshot (members, status, round, timer)
- `room:member_joined` / `room:member_left`
- `round:started` `{ round, image, challenge, endsAt }`
- `round:caption_submitted` `{ userId }` (no text leak until voting)
- `voting:started` `{ captions: [{id, text, authorId}] }` shuffled, anonymized
- `voting:tally` live vote counts
- `round:result` `{ winnerCaptionId, winnerUserId, xpAwarded, tally }`
- `game:finished` `{ finalScores }`
- `error` `{ message }`

Global namespace `/` (authenticated on connect):
- `notification:new` pushed on any new Notification row
- `presence:friends` list of online friend IDs

---

## Design tokens (Tailwind) — shared by frontend

```
colors.background.dark  = #0B1020
colors.surface.dark     = #171C30
colors.accent.purple    = #7C3AED
colors.accent.cyan      = #06B6D4
colors.accent.pink      = #EC4899
colors.accent.yellow    = #FACC15
```
Light mode: white background, same accent hues at adjusted saturation, soft shadows (`shadow-glow-*` utilities), rounded-2xl/3xl cards, glassmorphism via `bg-white/10 backdrop-blur-xl border border-white/20`.
