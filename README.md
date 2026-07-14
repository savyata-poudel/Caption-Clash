# Spin & Snap

A viral social gaming web app — spin a wheel, get a challenge, caption a photo, battle friends, climb the leaderboard.

## Monorepo layout

```
Caption Clash/
  backend/    Node.js + Express + TypeScript + Prisma + Socket.io API
  frontend/   React 19 + Vite + TypeScript + Tailwind + Framer Motion SPA
  docs/       Shared API contract (REST + Socket.io events) both sides implement against
```

## Getting started (local dev)

### 1. Database
Provision a Postgres instance (recommended: [Neon](https://neon.tech) free tier). Copy the connection string.

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env      # fill in DATABASE_URL at minimum
npx prisma migrate dev
npm run prisma:seed
npm run dev                # http://localhost:4000
```

### 3. Frontend
```bash
cd frontend
npm install
cp .env.example .env       # defaults point at localhost:4000
npm run dev                 # http://localhost:5173
```

## Required credentials for full functionality

| Feature | Env var(s) | Without it |
|---|---|---|
| Database | `DATABASE_URL` | Backend cannot start |
| Auth tokens | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Required, generate any random string |
| Image uploads | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Falls back to accepting a plain image URL |
| Google login | `GOOGLE_CLIENT_ID` | Endpoint returns "not configured" |
| AI suggestions | `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` | Falls back to curated joke/prompt templates (still fun, just not LLM-generated) |

## Deployment

- **Frontend → Vercel**: import the repo, set root directory to `frontend`, framework preset Vite, add `VITE_API_URL` / `VITE_SOCKET_URL` pointing at your deployed backend.
- **Backend → Render or Railway**: root directory `backend`, build command `npm install && npm run build && npx prisma migrate deploy`, start command `npm start`. Add all env vars from the table above.
- **Database → Neon**: use the pooled connection string for `DATABASE_URL`.

See `backend/README.md` and `frontend/README.md` for details specific to each app.
