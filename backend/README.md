# BriefReady Backend

Express + Mongoose (MongoDB Atlas) backend for BriefReady.

## Environment Variables

Copy `.env.example` to `.env` and fill in the values:

- `MONGODB_URI` — MongoDB Atlas connection string
- `GEMINI_API_KEY` — Gemini API key from Google AI Studio
- `GEMINI_MODEL` — e.g. `gemini-3.5-flash-lite`
- `FRONTEND_URL` — allowed CORS origin (e.g. `http://localhost:5173`)
- `JWT_SECRET` — long random string used to sign session cookies

## Run Locally

```bash
npm install
npm run dev
```

Run unit tests:

```bash
npm test
```

## Authentication

- Passwords are hashed with `bcrypt` (minimum 8 characters).
- Sessions use a signed JWT stored in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production, 1-day expiry).
- State-changing requests check the `Origin` header against `FRONTEND_URL`.
- Saved projects under `/api/projects` belong to the logged-in user (`ownerId`). Accessing another user's project returns `404`.
- This replaces the earlier `x-owner-key` approach.

## API Routes

- `GET /api/health` — returns `{ ok, database }`
- `POST /api/auth/register` — create account and set session cookie
- `POST /api/auth/login` — log in and set session cookie
- `POST /api/auth/logout` — clear session cookie
- `GET /api/auth/me` — return the logged-in user (protected)
- `POST /api/review` — analyze an initial request (`mode: "review"`) or follow-up reply (`mode: "reply"`)
- `POST /api/projects` — create a project (protected)
- `GET /api/projects` — list projects belonging to the logged-in user (protected)
- `GET /api/projects/:id` — get one project (protected, `404` if another user's)
- `PATCH /api/projects/:id` — update whitelisted fields: `title`, `points`, `brief` (protected, `404` if another user's)
- `DELETE /api/projects/:id` — delete one project (protected, `404` if another user's)
