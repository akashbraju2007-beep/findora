# FINDORA — The AI Lost & Found Detective

FINDORA is a full-stack, AI-powered Lost & Found investigation platform that connects lost belongings with their rightful owners by pairing lost-item and found-item reports across images, descriptions, distinguishing marks, timestamps, categories, and locations.

---

## Features

- **Multimodal AI Investigation Engine** — Automatically compares newly filed lost and found reports against opposite-type listings using visual analysis, distinguishing marks, category alignment, geographic proximity, and time deltas to generate calibrated confidence scores and human-readable reasoning.
- **Multi-Step Lost & Found Reporting Wizards** — Structured 3-step intake flows supporting photo uploads, 9 item categories (`Electronics`, `Bags`, `Wallets`, `Documents`, `Keys`, `Clothing`, `Accessories`, `Books`, `Other`), last-seen/found locations, timestamps, distinguishing characteristics, and unique report codes (`FND-L-*` / `FND-F-*`).
- **Interactive AI Correlation Showcase** — Animated investigation hero displaying side-by-side case pairings, visual/location/timeline sub-scores, and live recovery metrics.
- **Discover & Case Inspector** — Filterable catalog of active reports by type, category, and search query, with detailed inspection modals, match breakdowns, and on-demand AI match re-scans.
- **Investigator Dashboard** — Personal command center tracking submitted reports, AI-detected matches, claim/recovery status updates, and real-time notifications.
- **Authentication & Account Recovery** — Supports email/password registration, sign-in, password reset codes, and Google Sign-In (Firebase Authentication with automatic Google Identity Services fallback and server-side token verification).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Lucide Icons |
| **Backend** | Node.js, Express (`server.ts`), TSX |
| **Database** | PostgreSQL, Drizzle ORM (`pg`, `drizzle-orm`, `drizzle-kit`) |
| **AI Matching** | Google Gemini multimodal API (`@google/genai`) |
| **Authentication** | Firebase Authentication, Firebase Admin SDK, Google Identity Services, HMAC-signed email sessions |

---

## Project Structure

```text
.
├── index.html                  # App entry HTML & metadata
├── server.ts                   # Express API server & Vite middleware host
├── vite.config.ts              # Vite build & Tailwind CSS configuration
├── package.json                # Dependencies & scripts
├── .env.example                # Environment variable template
└── src/
    ├── App.tsx                 # Main application shell & view routing
    ├── main.tsx                # React bootstrap
    ├── index.css               # Global Tailwind v4 theme tokens
    ├── assets/images/          # Bundled item photography assets
    ├── components/
    │   ├── Navbar.tsx                  # Top navigation & account menu
    │   ├── LandingPage.tsx             # Hero, live stats & recent AI matches
    │   ├── HeroInvestigationVisual.tsx # Animated AI correlation display
    │   ├── ReportWizard.tsx            # 3-step Lost / Found reporting flow
    │   ├── DiscoverPage.tsx            # Searchable & filterable item catalog
    │   ├── ItemDetailModal.tsx         # Case details, matches & recovery actions
    │   ├── HowItWorksPage.tsx          # Investigation workflow walkthrough
    │   ├── DashboardPage.tsx           # User reports, matches & notifications
    │   └── AuthModal.tsx               # Sign-in, sign-up, reset & Google auth
    ├── db/
    │   ├── index.ts            # PostgreSQL pool & Drizzle client
    │   ├── schema.ts           # Users, items, matches & notifications tables
    │   ├── queries.ts          # Parameterized database operations
    │   └── drizzle.config.ts   # Drizzle Kit configuration
    ├── lib/
    │   ├── api.ts              # Typed client API wrapper
    │   ├── firebase.ts         # Client Firebase Auth & GIS fallback
    │   ├── firebase-admin.ts   # Server-side Firebase token verification
    │   ├── matching.ts         # Deterministic candidate ranking & validation
    │   ├── matching.test.ts    # Unit tests (node:test)
    │   └── types.ts            # Shared TypeScript interfaces
    ├── middleware/
    │   └── auth.ts             # Bearer token & Firebase ID token middleware
    └── server/
        └── ai-matcher.ts       # Server-side Gemini multimodal match engine
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- **PostgreSQL** database (local instance or Cloud SQL)
- **Gemini API key** for multimodal item matching
- **Firebase project** (optional, required for Google Sign-In)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and populate your values:

```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Server-side API key used by `src/server/ai-matcher.ts` |
| `APP_URL` | Optional | Public URL of the running application |
| `SESSION_SECRET` | Recommended | Secret used to sign email/password session tokens |
| `DATABASE_URL` or `SQL_HOST` / `PG*` | Yes | PostgreSQL connection configuration for Drizzle ORM |

> **Google Sign-In note:** If deploying to a custom or local domain, add that domain under **Firebase Console → Authentication → Settings → Authorized domains** (and to your Google OAuth 2.0 Client ID's Authorized JavaScript origins).

### 3. Push Database Schema

```bash
npx drizzle-kit push --config=src/db/drizzle.config.ts
```

### 4. Run Locally

```bash
npm run dev
```

The Express + Vite server runs on `http://localhost:3000`.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Express API + Vite dev server on port 3000 |
| `npm run build` | Build production frontend assets into `dist/` |
| `npm start` | Run the production server (`tsx server.ts`) |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |
| `npx tsx --test src/lib/matching.test.ts` | Run unit tests for matching, filtering, and validation logic |

---

## Core API Endpoints

- `GET /api/stats` — Live platform recovery and investigation metrics
- `GET /api/items` — List lost/found items with optional type, category, and search filters
- `POST /api/items` — Create a new lost or found item report and trigger AI matching
- `POST /api/items/:id/match` — Run an on-demand AI investigation scan for a report
- `PATCH /api/items/:id/status` — Update report status (e.g., mark as recovered)
- `POST /api/auth/register` / `POST /api/auth/login` — Email/password authentication
- `POST /api/auth/google-token` — Verify Google OAuth access tokens and issue a session
- `GET /api/dashboard` — Fetch authenticated user's reports, matches, and notifications

---

## Security Practices

- All AI API keys, database credentials, and token-signing secrets remain strictly server-side.
- Database queries are parameterized through Drizzle ORM.
- Google OAuth fallback tokens are validated server-side against the app's configured OAuth client ID audience and require a verified email address.
- Session tokens are held in memory on the client rather than persisted in `localStorage`.

---

## License

Apache-2.0
