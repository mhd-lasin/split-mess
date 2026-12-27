<div align="center">
  <img src="./client/public/favicon.svg" alt="Split Mess Logo" width="84" height="84" />
  <h1>Split Mess</h1>
  <p>
    <strong>Mobile-first PWA expense ledger &amp; deterministic settlement engine for shared flats and communal dining messes.</strong>
  </p>
  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=000" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=fff" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=fff" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=node.js&logoColor=fff" alt="Node.js Express" />
    <img src="https://img.shields.io/badge/PostgreSQL-16_%7C_PGlite-4169E1?style=flat-square&logo=postgresql&logoColor=fff" alt="PostgreSQL 16 & PGlite" />
    <img src="https://img.shields.io/badge/PWA-Installable-0E33F3?style=flat-square&logo=pwa&logoColor=fff" alt="Installable PWA" />
  </p>
</div>

---

## Why Split Mess?

Managing shared living expenses in communal flats (groceries, cooking gas, drinking water, maintenance) breaks down quickly in spreadsheets and generic bill-splitting apps:

- **Unequal participation:** Some roommates eat in the shared mess while others only share cooking gas or water — and external neighbors may share drinking water alone.
- **Floating-point rounding drift:** Naive `amount / members` floating-point math loses pennies across a month, leaving settlement totals unbalanced.
- **Out-of-pocket confusion & rollover errors:** Tracking who paid vendors out of pocket and carrying forward unpaid dues or overpaid credits into the next month is tedious and error-prone.

**Split Mess** solves this with **isolated expense pools**, strict **zero-float integer Fils arithmetic (`1 AED = 100 Fils`)**, live **conservation auditing (`0.00` fils lost)**, instant **out-of-pocket credit offsets**, and automated **monthly cycle rollovers** — wrapped in an installable mobile-first PWA with both Light and Dark themes.

---

## Key Features & Engineering Highlights

### Financial Engine & Domain Logic
- **Zero-Float Integer Arithmetic (Fils Precision):** Every monetary value is stored and computed as exact integer **Fils** (`1 AED = 100 Fils`). Indivisible splits (e.g., `AED 100.00 / 3`) use deterministic integer division and modulo remainder allocation so member shares always sum to the exact expense total (`deltaFils === 0`).
- **Multi-Pool Expense Isolation:** Four dedicated pools — **Mess & Groceries (`MESS`)**, **Cooking Gas (`GAS`)**, **Drinking Water (`WATER`)**, and **Room Maintenance (`MAINTENANCE`)** — split expenses strictly among active members enrolled in that pool.
- **Instant Out-of-Pocket Credit Offsets:** Logging a vendor slip immediately updates the payer's live net position (`NetPayable = PoolObligations − OutOfPocketPaid − OpeningCredit`) across the dashboard and settlement matrix.
- **Monthly Billing Cycles & Automated Rollovers:** Room Admins can audit the settlement matrix, export a formatted **WhatsApp Settlement Summary** in one tap, and close the billing cycle — writing immutable `settlement_snapshots` and automatically rolling unsettled debits/credits forward into the next month's opening balances.

### Mobile-First Fintech UI & PWA
- **Day & Night Design System:** Crafted for `375px–430px` viewports with persistent Light & Dark mode switching, zero horizontal scroll, offline-ready vector SVG icons (`lucide-react`), concentric cycle-volume orbs, interactive weekly date filtering, and a semi-circular SVG category breakdown chart.
- **Thumb-Friendly Navigation:** Glassmorphic bottom dock with a centered quick-add `+` action button, 4-digit PIN keypad login (with keyboard support and error shake feedback), branded splash loader, offline banner, and full PWA manifest/service worker support.
- **Receipt & Avatar Management:** Direct mobile camera capture (`<input capture="environment">`) and image upload with full-screen slip lightbox preview, receipt export, edit, and delete controls.

### Security & Production Hardening
- **4-Digit PIN + HttpOnly JWT Sessions:** PINs are hashed with `bcryptjs` (12 salt rounds); sessions use `HS256` JWTs in `HttpOnly`, `SameSite` cookies validated against active database users on every request.
- **Dual-Layer Brute-Force Protection:** Combines a per-account (IP-independent) failed-PIN lockout with an IPv6-safe per-IP + account rate limiter (`express-rate-limit`), preventing `X-Forwarded-For` header spoofing against 4-digit PINs without locking out roommates on shared Wi-Fi.
- **Defense-in-Depth Headers & Upload Sandboxing:** Strict Content-Security-Policy, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, HSTS in production, 100KB body limits, `zod` input validation, 5MB upload cap with magic-byte MIME verification, UUID filenames, and authenticated receipt serving under `Content-Security-Policy: sandbox`.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Mobile-First PWA (React 19 + Vite + Tailwind)"]
        UI["Overview · Expenses · Settlement · Profile"]
        Theme["Light / Dark Theme & Offline SW"]
    end

    subgraph Server["Express + TypeScript REST API"]
        Sec["Security Headers · Rate Limiters · JWT Auth"]
        Routes["/auth · /cycles · /pools · /expenses · /settlement"]
        Engine["Zero-Float Integer Fils Settlement Engine"]
        Upload["Multer + Magic-Byte Validator"]
    end

    subgraph Storage["Persistence Layer"]
        PG["PostgreSQL 16 (Cloud / Docker)"]
        PGlite["Embedded PGlite Fallback (Local Dev)"]
        FS["Sandboxed Receipt & Avatar Storage"]
    end

    Client <-->|"REST JSON + HttpOnly Cookie"| Sec
    Sec --> Routes
    Routes --> Engine
    Routes --> Upload
    Engine <--> PG
    Engine <--> PGlite
    Upload --> FS
```

---

## Database Schema

Normalized 7-table PostgreSQL schema ([server/src/db/schema.sql](./server/src/db/schema.sql)) enforcing positive-amount checks, cycle format validation (`YYYY-MM`), and integer Fils storage:

| Table | Purpose |
| :--- | :--- |
| `users` | Flatmate identities, roles (`admin`, `member`, `external`), bcrypt PIN hashes, avatars, active status |
| `billing_cycles` | Monthly billing windows (`YYYY-MM`), open/closed status, total cycle spend in `BIGINT` fils |
| `expense_pools` | Discrete shared pools (`MESS`, `GAS`, `WATER`, `MAINTENANCE`) |
| `pool_members` | Many-to-many active pool enrollments controlling who participates in each split |
| `expenses` | Individual vendor slips, integer `amount_fils`, payer, pool, date, and optional receipt path |
| `member_balances` | Live per-cycle opening balance/credit, pool obligation, out-of-pocket paid, and net payable |
| `settlement_snapshots` | Immutable audit records persisted when a billing cycle is closed |

---

## API Overview

| Group | Endpoints | Description |
| :--- | :--- | :--- |
| **Auth** | `GET /api/auth/users`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/register`, `POST /api/auth/members`, `PATCH /api/auth/pin`, `POST /api/auth/avatar` | PIN authentication, session validation, profile/avatar management, and admin roommate management |
| **Cycles** | `GET /api/cycles/current`, `POST /api/cycles/close` | Active billing cycle lookup and admin month-close with automated rollover |
| **Pools** | `GET /api/pools`, `PUT /api/pools/:poolId/members/:userId` | Pool totals, enrolled rosters, and admin enrollment toggles |
| **Expenses** | `GET /api/expenses`, `POST /api/expenses`, `PUT /api/expenses/:id`, `DELETE /api/expenses/:id` | Multi-part expense slip CRUD with optional receipt upload |
| **Settlement** | `GET /api/settlement/current` | Real-time integer Fils settlement matrix, pool breakdowns, and conservation audit |
| **Health** | `GET /api/health` | Service health check endpoint for cloud hosting probes |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS 3, Lucide React, Vite PWA Plugin (`workbox`) |
| **Backend** | Node.js, Express 4, TypeScript, Zod, Multer, bcryptjs, jsonwebtoken, express-rate-limit |
| **Database** | PostgreSQL 16 (`pg` connection pool + SSL support) with automatic persistent embedded **PGlite** fallback |
| **Testing & QA** | Playwright headless mobile viewport verification, strict TypeScript (`tsc -b`), integer conservation audit |

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js 20+** and **npm**
- *(Optional)* Docker Desktop for PostgreSQL 16 — if PostgreSQL isn't running locally, Split Mess automatically falls back to persistent embedded **PGlite** storage so you can run the full stack immediately.

### 1. Clone & Install
```bash
git clone https://github.com/mhd-lasin/split-mess.git
cd split-mess
npm install
```

### 2. Configure Environment
Copy `.env.example` into both `server/.env` and root `.env`:
```bash
cp .env.example server/.env
cp .env.example .env
```

*(Optional)* Start PostgreSQL 16 via Docker Compose:
```bash
docker compose up -d
```

### 3. Initialize the Database
```bash
# Create tables, 4 base pools, and current open billing cycle
npm run db:migrate

# (Optional) Load sample 8-member demo data (default PIN: 1234)
npm run db:seed

# Or reset back to a completely empty zero-state database
npm run db:clean
```

### 4. Run Dev Servers
Start the API server (`http://localhost:4000`) and Vite frontend (`http://localhost:5173`) in two terminals:
```bash
npm run server:dev
npm run client:dev
```

---

## Production Build & Deployment

Split Mess serves both the Express API and the compiled Vite SPA from a single Node.js process, making it straightforward to deploy on **Render**, **Railway**, or any Docker/VPS host with a managed PostgreSQL database (e.g., Neon, Supabase, Render Postgres).

### Required Production Environment Variables
```env
NODE_ENV=production
PORT=4000
DATABASE_URL="postgresql://<user>:<password>@<host>:5432/<db>?sslmode=require"
JWT_SECRET="<generate-with-openssl-rand-hex-32>"
CORS_ORIGIN="https://your-app-domain.com"
ALLOW_SELF_REGISTRATION=false
TRUST_PROXY_HOPS=1
```

### Build & Start Commands
```bash
npm run db:migrate
npm run build
NODE_ENV=production npm start
```

---

## Project Structure

```text
split-mess/
├── client/                     # React 19 + TypeScript + Tailwind mobile-first PWA
│   ├── public/                 # Branded SVG favicon, PWA manifest, 192/512 PNG icons
│   └── src/
│       ├── components/         # BrandMark, AppIcon, Navigation, PinLogin, AddExpenseModal, ReceiptLightbox
│       ├── context/            # AuthContext, ThemeContext (Light/Dark), DialogContext
│       ├── lib/                # Typed REST API client & currency/date formatters
│       └── pages/              # Dashboard (Overview), Expenses, Settlement, ProfilePage
├── server/                     # Express + TypeScript API & settlement engine
│   └── src/
│       ├── db/                 # PostgreSQL/PGlite dual client, schema.sql, migrate & seed scripts
│       ├── middleware/         # JWT cookie auth & magic-byte upload validation
│       ├── routes/             # auth, cycles, pools, expenses, settlement routers
│       ├── services/           # Deterministic integer Fils settlement & rollover engine
│       └── scripts/            # Database purge/reset utility (clean-database.ts)
├── docs/                       # Deep-dive engineering docs
├── docker-compose.yml          # Optional local PostgreSQL 16 container
└── .env.example                # Environment variable template
```

---

## Engineering Documentation

For deeper architectural specifications, see the [`docs/`](./docs) folder:
- [Product Requirements (PRD)](./docs/PRD.md)
- [System Architecture](./docs/ARCHITECTURE.md)
- [Database Design](./docs/DATABASE.md)
- [Security Model](./docs/SECURITY.md)
- [Design System](./docs/DESIGN_SYSTEM.md)
- [Testing Guide](./docs/TESTING.md)
