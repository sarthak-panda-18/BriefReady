# BriefReady

**BriefReady** turns raw client project requests into structured, verified briefs that clearly show what is **Confirmed**, **Unclear**, or **Missing** — along with targeted clarification questions, versioned scopes, freelancer discovery, and negotiation tracking.

Built for the **client side** of a project workflow using the **MERN stack** (JavaScript only).

---

## How It Works

1. **Paste a raw request** — e.g. `"Mate, develop me a burger website!"`
2. **BriefReady analyzes it** — Redacts emails/phone numbers before calling the **Gemini API**, verifies every AI quote against the original text, and falls back to deterministic rules if the AI is unavailable.
3. **Structured brief & questions** — Every point is categorized as `confirmed`, `unclear`, or `missing` across 9 slots (`pages`, `features`, `content`, `design`, `deadline`, `budget`, `responsibilities`, `done`, `other`), ranked by priority.
4. **Create & approve Scope v1** — Clients pick categories, subcategories, skills, budget, currency (18 currencies including USD/INR/EUR/GBP), and deadline, then lock an approved scope version.
5. **Discover & assign freelancers** — Filter by field, rating, skill-match %, availability, and newcomer status (`< 3` works). View portfolios and assign a request.
6. **Track & negotiate safely**:
   - **Budget is locked** after assignment — the client cannot unilaterally change it. Only when a freelancer requests a higher price can the client approve (or adjust) or decline.
   - **Progress stages are read-only for clients** — stages (`Assigned → Negotiating → In Progress → Completed`) are updated by the assigned freelancer. Clients can cancel before completion.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router 7, plain CSS, Motion, Lenis |
| **Backend** | Node.js, Express 5, Mongoose 9 (MongoDB Atlas) |
| **AI** | Google Gemini API (structured JSON output via built-in `fetch`) |
| **Validation & Auth** | Zod 4, `bcrypt`, `jsonwebtoken` (`httpOnly` cookies), `cors` |
| **Testing** | Vitest 5 |
| **Hosting** | Vercel (separate `backend` and `frontend` projects) |

> No TypeScript, no Tailwind, and no third-party UI component libraries.

---

## Project Structure

```text
CodePulse R2/
├── backend/
│   ├── api/
│   │   └── index.js                # Vercel serverless entry point
│   ├── src/
│   │   ├── config/db.js            # Cached MongoDB Atlas connection
│   │   ├── constants/              # Slots & project catalog
│   │   ├── middleware/             # Auth, Origin check, rate limit, errors
│   │   ├── models/                 # User, Project, ClientProject, Freelancer,
│   │   │                           # WorkRequest, Activity, Report, Appeal
│   │   ├── routes/                 # Express API routes
│   │   ├── services/               # gemini, redact, verifier, rules, ranker,
│   │   │                           # replyMerge, scopeDetector, seedFreelancers
│   │   ├── validators/             # Zod schemas
│   │   ├── app.js                  # Express app configuration
│   │   └── server.js               # Local HTTP server entry
│   ├── tests/                      # Vitest unit & auth tests
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── dashboard/          # Overview, CreateProject, Workspace,
│   │   │   │                       # Freelancers, Tracking, Fields, Profile,
│   │   │   │                       # Strikes, BriefReview
│   │   │   ├── ui/                 # AnimatedSelect, AnimatedText, SidebarSubmenu
│   │   │   ├── BrandLogo.jsx       # Signature BR → BriefReady. intro animation
│   │   │   ├── Icons.jsx
│   │   │   ├── MotionPrimitives.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── constants/catalog.js    # Currencies, FX helpers, categories, locations
│   │   ├── context/AuthContext.jsx
│   │   ├── hooks/useTheme.js       # Light/dark theme with View Transition
│   │   ├── pages/                  # Landing, Login, Register, Review, Dashboard
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js              # Local /api proxy to backend port 3000
├── .gitignore
└── README.md
```

---

## Features

### Public / Guest
- **Landing page** with animated hero, theme toggle, and navigation.
- **Try without login** — Run the AI brief review tool on `/review` without creating an account.

### Authenticated Client Dashboard
- **Overview** — KPI cards (projects, approved scopes, freelancers, requests, account status) and recent activity feed.
- **Profile** — Avatar upload (compressed client-side to 256×256 JPEG), Individual / Company toggle, industry selector, searchable location dropdown, and bio.
- **New Project Wizard** — Multi-step form with multi-category selection, subcategories, quick & custom skills, 18 currencies, deadline picker, editable final brief, and Scope `v1` approval.
- **Project Workspace** — Approved vs. original brief viewer, versioned scope history, read-only deliverable progress viewer, client attachments, proposals (accept/reject), final agreement approval, deadline extension review, freelancer rating & review, and AI scope-change detection.
- **Freelancer Discovery** — Search, field filter chips, rating segmented filter, newcomer toggle (`< 3` works), project skill-match `%`, portfolio modals with case studies, and currency-aware hourly rates.
- **Request Tracking** — Locked initial budget, freelancer higher-price request simulation & approval/decline flow, read-only progress timeline (freelancer-owned), cancel request, and negotiation thread.
- **Trust & Safety** — 3-strike account gauge, strike history, report freelancer with evidence, and appeal submission.
- **Light & Dark Themes** — Smooth View Transition toggle across the entire app, with accessible contrast in both modes.

---

## Prerequisites

- **Node.js** 18+ (tested on Node 24)
- **MongoDB Atlas** free cluster (or local MongoDB URI)
- **Google Gemini API key** from Google AI Studio

---

## Environment Variables

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and fill in:

| Variable | Description |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `GEMINI_API_KEY` | Gemini API key (never committed or sent to frontend) |
| `GEMINI_MODEL` | Model name, e.g. `gemini-3.5-flash-lite` |
| `FRONTEND_URL` | Allowed CORS origin (e.g. `http://localhost:5173`) |
| `JWT_SECRET` | Long random secret used to sign JWT session cookies |

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

- In local development, Vite proxies `/api/*` directly to `http://localhost:3000` (configured in `frontend/vite.config.js`), so cookies work same-site automatically.
- In production, update `frontend/vercel.json` to rewrite `/api/:path*` to your deployed backend URL.

---

## Run Locally

Open two terminals:

### 1. Start the Backend (`http://localhost:3000`)

```bash
cd backend
npm install
npm run dev
```

Verify health:

```bash
curl http://localhost:3000/api/health
```

Expected response:

```json
{ "ok": true, "database": "connected" }
```

### 2. Start the Frontend (`http://localhost:5173`)

```bash
cd frontend
npm install
npm run dev
```

### 3. Run Tests & Production Build

```bash
# Backend unit & auth tests (Vitest)
cd backend
npm test

# Frontend production build (Vite)
cd frontend
npm run build
```

---

## API Overview

| Group | Endpoints |
| --- | --- |
| **Health** | `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/preferences`, `POST /api/auth/strikes/demo` |
| **Brief Review** | `POST /api/review` (`mode: "review"` or `mode: "reply"`) |
| **Legacy Projects** | `POST`, `GET`, `GET /:id`, `PATCH /:id`, `DELETE /:id` under `/api/projects` |
| **Client Projects** | `GET/POST /api/client-projects`, `PATCH /:id`, `POST /:id/approve`, `POST /:id/attachments`, `POST /:id/proposals/demo`, `PATCH /:id/proposals/:proposalId`, `POST /:id/agreement`, `POST /:id/messages`, `POST /:id/extensions/demo`, `PATCH /:id/extensions/:extId`, `POST /:id/review`, `POST /:id/detect-scope-change` |
| **Freelancers** | `GET /api/freelancers` (supports `q`, `field`, `minRating`, `newbiesOnly`, `sort`) |
| **Work Requests** | `GET/POST /api/requests`, `PATCH /:id/status` (client can only cancel), `POST /:id/messages` (budget locked), `POST /:id/price-request/demo`, `PATCH /:id/price-request` |
| **Profile & Activity** | `GET/PATCH /api/profile`, `GET /api/profile/activity` |
| **Trust & Safety** | Routes under `/api/trust` (reports, evidence, appeals) |

---

## Security & Design Rules

- **No secrets in git**: `.env` files, keys, and `.vercel/` are ignored by `.gitignore`.
- **PII redaction**: Emails and phone numbers are masked with equal-length `x` characters before sending text to Gemini or storing it.
- **No hallucinated facts**: Every `confirmed` point must contain a verified exact quote from the client message; unknown values show `"To be confirmed"`.
- **Safe rendering**: All user and AI text is rendered as plain text (no `dangerouslySetInnerHTML`).
- **Session security**: Passwords hashed with `bcrypt` (min 8 chars); JWT stored in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production, 1-day expiry); `Origin` header checked on state-changing requests.
- **Tenant isolation**: All projects, requests, and activity belong to the authenticated user (`ownerId`). Accessing another user's resource returns `404`.
- **AI fallback**: If Gemini fails or times out (15s), `/api/review` returns deterministic rule-based results with `limited: true`.
- **Role separation**:
  - Clients cannot edit deliverable task progress (updated by the freelancer).
  - Clients cannot move request tracking stages forward (only `Cancel request` is allowed).
  - Clients cannot lower or edit an assigned request's budget unless the freelancer submits a higher-price request.

---

## Deployment (Vercel)

Deploy `backend/` and `frontend/` as **two separate Vercel projects**:

1. **Backend project**
   - Root Directory: `backend`
   - Environment Variables: `MONGODB_URI`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `FRONTEND_URL`, `JWT_SECRET`
2. **Frontend project**
   - Root Directory: `frontend`
   - Update `frontend/vercel.json` so `/api/:path*` rewrites to your deployed backend URL (keeps cookies same-site).
   - Set `FRONTEND_URL` on the backend to your exact deployed frontend origin.

For backend-specific notes, see [backend/README.md](backend/README.md).
