# Smart Subscription & Recurring Payment Manager

A full-stack web application for tracking recurring subscriptions, monitoring upcoming renewal dates, analyzing monthly spending reports, and preventing unexpected charges.

## Tech Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 3, Lucide Icons
- **Backend:** Node.js, Express 4, Helmet, CORS, Morgan
- **Database:** PostgreSQL (`pg`)
- **Testing & Quality:** Vitest, Supertest, `@vitest/coverage-v8`, ESLint 9

---

## Project Structure

```text
.
├── .env.example                 # Root environment template (Docker/CI ready)
├── .gitignore                   # Git ignore rules for Node, Vite, coverage, env
├── sonar-project.properties     # SonarQube scanner configuration
├── README.md
├── backend/
│   ├── .env.example             # Backend environment template
│   ├── eslint.config.js         # ESLint 9 configuration
│   ├── package.json
│   ├── vitest.config.js         # Vitest + LCOV coverage configuration
│   ├── src/
│   │   ├── app.js               # Express app factory (testable DI)
│   │   ├── server.js            # HTTP server entrypoint + graceful shutdown
│   │   ├── config/env.js        # Centralized env configuration
│   │   ├── constants/           # Categories, cycles, currencies, sort fields
│   │   ├── controllers/         # HTTP request handlers
│   │   ├── db/
│   │   │   ├── init.js          # Schema initializer & optional seeder CLI
│   │   │   ├── pool.js          # PostgreSQL connection pool
│   │   │   ├── schema.sql       # Relational DDL (subscriptions, payment_history)
│   │   │   └── seed.sql         # Sample dataset with relative renewal dates
│   │   ├── middleware/          # Error handler & 404 handler
│   │   ├── repositories/        # Parameterized PostgreSQL queries
│   │   ├── routes/              # Modular REST route definitions
│   │   ├── services/            # Business logic, analytics, reminders
│   │   └── utils/               # Billing math & strict input validation
│   └── tests/
│       ├── api.test.js          # Supertest API integration tests
│       ├── billing.test.js      # Unit tests for billing & renewal date logic
│       └── validation.test.js   # Unit tests for payload & filter validation
└── frontend/
    ├── .env.example             # Frontend environment template
    ├── eslint.config.js         # ESLint 9 React configuration
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js           # Vite dev server & /api proxy
    └── src/
        ├── App.jsx              # Main application state & navigation
        ├── components/          # Modals, badges, stat cards, layout, toast
        ├── constants/           # Category colors, billing cycles, currencies
        ├── pages/               # Dashboard, Subscriptions, Reports, Reminders
        ├── services/api.js      # Fetch client for REST API
        └── utils/formatters.js  # Currency, date, urgency, CSV export helpers
```

---

## Core Features

1. **Dashboard Overview:** Displays total subscriptions (active/paused/cancelled), monthly recurring expense, annual projection, upcoming renewals (14 days), overdue count, and category spending breakdown.
2. **Full Subscription CRUD:** Add, edit, pause/resume, inspect payment history, and delete subscriptions with client and server validation.
3. **Supported Categories:** `OTT`, `Mobile Recharge`, `Gym`, `Software`, and `Others`.
4. **Renewal Date Tracking:** Automatic countdown (`days_until_renewal`), urgency badges (`Overdue`, `Due Today`, `Due Soon`, `Reminder`), and one-click **Mark Renewed** that logs a payment record and advances the next renewal date by billing cycle.
5. **Monthly Spending Reports:** 3/6/12-month spending trend chart comparing recorded renewal payments vs. projected monthly baseline, category breakdown, billing cycle distribution, top subscriptions, and CSV export.
6. **Upcoming Renewal Reminders:** Filter reminders by upcoming window (`3`, `7`, `14`, `30`, `60` days) or per-subscription custom `reminder_days`, with optional overdue tracking.
7. **Search & Filtering:** Search across name, provider, payment method, and notes; filter by category, status, and billing cycle; sort by renewal date, amount, or name; and export filtered CSVs.

---

## Prerequisites

- **Node.js** 20+ (tested on Node v26.0.0) and **npm** 10+
- **PostgreSQL** 15+ running locally or accessible via connection string

---

## Setup & Execution

### 1. Create the PostgreSQL Database

Ensure PostgreSQL is running, then create the database:

```bash
psql -d postgres -c "CREATE DATABASE smart_subscriptions;"
```

*(If your PostgreSQL setup uses the `postgres` superuser, run `psql -U postgres -c "CREATE DATABASE smart_subscriptions;"`.)*

### 2. Configure Environment Variables

Copy the backend environment template and adjust credentials if needed:

```bash
cp backend/.env.example backend/.env
```

Default values in `backend/.env`:

```env
PORT=5050
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://rithviks@localhost:5432/smart_subscriptions
PGHOST=localhost
PGPORT=5432
PGDATABASE=smart_subscriptions
PGUSER=rithviks
PGPASSWORD=
```

*(Note: Port `5050` is used by default to avoid colliding with macOS AirPlay Receiver on port `5000`.)*

### 3. Install Dependencies & Initialize Database

**Backend:**

```bash
cd backend
npm install
npm run db:seed   # Creates schema tables and inserts sample data if empty
```

*(Use `npm run db:init` instead if you only want the schema without sample rows.)*

**Frontend:**

```bash
cd ../frontend
npm install
```

### 4. Run the Application

Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5050`):**

```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend UI (`http://localhost:5173`):**

```bash
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser. Vite proxies `/api/*` requests to `http://localhost:5050`.

---

## Testing & Code Quality Commands

**Backend:**

```bash
cd backend
npm test              # Run unit & Supertest API tests
npm run test:coverage # Run tests and generate coverage/lcov.info
npm run lint          # Run ESLint across src/ and tests/
```

**Frontend:**

```bash
cd frontend
npm run lint          # Run ESLint across src/
npm run build         # Verify production Vite bundle in dist/
```

---

## REST API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health & PostgreSQL connectivity check |
| `GET` | `/api/subscriptions` | List subscriptions (`search`, `category`, `status`, `billing_cycle`, `sort_by`, `sort_order`) |
| `GET` | `/api/subscriptions/:id` | Get subscription details & `payment_history` |
| `POST` | `/api/subscriptions` | Create a new subscription |
| `PUT` | `/api/subscriptions/:id` | Update an existing subscription |
| `PATCH` | `/api/subscriptions/:id/status` | Update status (`active`, `paused`, `cancelled`) |
| `POST` | `/api/subscriptions/:id/renew` | Record a renewal payment and advance `renewal_date` |
| `DELETE` | `/api/subscriptions/:id` | Delete a subscription |
| `GET` | `/api/dashboard/summary` | KPI totals, category spend, and upcoming renewals |
| `GET` | `/api/reports/monthly?months=6` | Monthly spending trend, category, and cycle breakdown |
| `GET` | `/api/reminders?days=14&mode=window` | Upcoming & overdue renewal reminders |

---

## DevOps Integration Readiness

This repository is structured for seamless integration with:

1. **GitHub:** Root `.gitignore` excludes `node_modules`, `.env`, `dist`, `coverage`, and `.scannerwork`. Separate `frontend/` and `backend/` modules enable clear PR checks and CODEOWNERS.
2. **Jenkins:** Deterministic `package.json` scripts (`npm ci`, `npm run lint`, `npm run test:coverage`, `npm run build`) allow pipeline stages without custom wrappers.
3. **SonarQube:** Pre-configured [`sonar-project.properties`](sonar-project.properties) points to `backend/src`, `frontend/src`, `backend/tests`, and `backend/coverage/lcov.info`.
4. **Docker:** 12-factor environment variable configuration (`PORT`, `DATABASE_URL` / `PG*`, `CORS_ORIGIN`, `VITE_API_URL`), `/api/health` readiness endpoint, automatic idempotent schema initialization on startup, and graceful `SIGINT`/`SIGTERM` shutdown.
