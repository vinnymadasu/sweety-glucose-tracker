# Sweety: blood glucose tracker

Sweety is a small web app where a person with diabetes records up to four blood glucose readings a day and
sees daily, month-to-date and monthly reports. It has a **Node.js + Express** API, a **PostgreSQL** database
and a **React** frontend.

![Reports page: daily, month-to-date and monthly reports with a chart of the month](docs/screenshots/04-reports.png)

## Features

**Required**

- Sign up and log in. Passwords are hashed with bcrypt and never stored in plain text. Each user sees only their own readings.
- Add, view, edit and delete readings. Each reading has a date, one of four time slots (Morning (fasting), After breakfast, After lunch, After dinner) and a value in mg/dl.
- Every validation rule from the brief, with a clear message under the field that failed (see [Validation](#validation)).
- Daily, month-to-date and monthly reports: highest, lowest, average (1 decimal) and number of readings. The daily report lists each reading with its slot. An empty period shows a friendly message.
- A seed script with a demo user and sample readings, and API tests against a real PostgreSQL database.

**Bonus tasks done:** a line chart of the month's readings (Recharts), pagination on `GET /api/readings`, and a `docker-compose.yml` that starts PostgreSQL and the app.

## Getting started

### 1. Prerequisites

- **Node.js 20 or newer** (npm comes with it)
- **PostgreSQL 14 or newer**, installed locally or run with Docker (step 4)

### 2. Install

```bash
git clone https://github.com/vinnymadasu/sweety-glucose-tracker.git
cd sweety-glucose-tracker
npm install          # installs the server and the client (npm workspaces)
```

### 3. Configure

```bash
cp .env.example .env         # Windows PowerShell: Copy-Item .env.example .env
```

Then set `JWT_SECRET` in `.env` to a long random string. Every variable is explained in [`.env.example`](.env.example).

### 4. Set up the database

The app needs two databases: `sweety` for the app and `sweety_test` for the tests.

**Option A: local PostgreSQL**

```bash
createdb -U postgres sweety
createdb -U postgres sweety_test
```

If your PostgreSQL user or password is not `postgres`/`postgres`, change `DATABASE_URL` and `TEST_DATABASE_URL` in `.env`.

**Option B: Docker**

```bash
docker compose up -d db      # PostgreSQL 16 on localhost:5432, creates both databases
```

Then create the tables and the demo data:

```bash
npm run migrate      # creates the tables (the server also runs pending migrations when it starts)
npm run seed         # demo user with readings for last month and this month
```

Demo login: **demo@sweety.app** / **sweety123**

### 5. Run

```bash
npm run dev
```

This starts the API on <http://localhost:4000> and the React app on <http://localhost:5173>. Open the second
one. Vite forwards `/api` requests to the API, so the login cookie works without any CORS setup.

To run them separately: `npm run dev -w server` and `npm run dev -w client`.

### 6. Test

```bash
npm test
```

The tests run against `TEST_DATABASE_URL` and empty that database before each test, so never point it at real data.
They cover sign-up and login (bcrypt hashing, httpOnly cookie, duplicate email), all five validation rules with their
exact messages, editing, deleting, privacy between users, pagination, the three report date ranges, rounding and
empty reports.

### Production build and Docker

```bash
npm run build        # builds the React app into client/dist
npm start            # the API also serves the built app on http://localhost:4000
```

Or run everything in containers:

```bash
docker compose up --build                                  # PostgreSQL + the app on http://localhost:4000
docker compose exec app node server/scripts/seed.js        # optional demo data
```

## Validation

The browser checks the simple rules for instant feedback. The API checks every rule again, and the database
constraints are the last line of defence.

| Rule | Message shown | Checked in |
|---|---|---|
| Value is required | "Please enter a glucose value." | form, API |
| Value must be a whole number between 40 and 600 | "Value must be between 40 and 600 mg/dl." (decimals: "Value must be a whole number (no decimals).") | form, API, database `CHECK` |
| Only one reading per slot per day | "You already have an After lunch reading for this date." | API, database `UNIQUE (user_id, reading_date, slot)` |
| Maximum 4 readings per day | "You can add only 4 readings per day." | API (and the unique constraint: four slots means at most four a day) |
| Date cannot be in the future | "Date cannot be in the future." | form (date picker `max`), API |

## Reports

Each report shows the highest, lowest and average reading (rounded to 1 decimal by PostgreSQL) and the number of readings.

| Report | Date range | Example (selected date 15 Oct 2026) |
|---|---|---|
| Daily | The selected date | 15 Oct 2026 |
| Month-to-date | 1st of the month to the selected date | 1 Oct – 15 Oct 2026 |
| Monthly | The whole previous month | 1 Sep – 30 Sep 2026 |

## API

All endpoints except sign-up and login need the login cookie (or an `Authorization: Bearer <token>` header).
Errors come back as `{ "message": "...", "errors": { "field": "..." } }`.

| Method | Path | What it does |
|---|---|---|
| POST | `/api/auth/register` | Sign up `{ name, email, password }` and log in |
| POST | `/api/auth/login` | Log in `{ email, password }` |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/me` | The logged-in user |
| GET | `/api/readings?page=1&limit=20&from=&to=` | Your readings, newest day first, paginated (`limit` up to 200) |
| POST | `/api/readings` | Add `{ date: "2026-10-15", slot: "after_lunch", value: 142 }` |
| GET / PUT / DELETE | `/api/readings/:id` | Read, edit or delete one of your readings |
| GET | `/api/reports?date=2026-10-15` | All three reports for a date (defaults to today) |
| GET | `/api/reports/daily` `…/month-to-date` `…/monthly` `?date=` | One report |

Slots: `morning_fasting`, `after_breakfast`, `after_lunch`, `after_dinner`.

## Project structure

```
server/
  src/
    app.js                Express app: security headers, routes, error handler, serves the built client
    index.js              starts the server (runs pending migrations first)
    config.js             settings from .env
    db/                   connection pool, migration runner, SQL migrations
    auth/                 sign-up, login, logout, JWT cookie middleware
    readings/             validation rules and messages, slots, repository, routes
    reports/              report ranges and queries
    lib/dates.js          date helpers (today in a time zone, month ranges)
  scripts/seed.js         demo user + sample readings
  test/                   API and unit tests (Vitest + Supertest)
client/
  src/
    pages/                Login, Sign up, Readings, Reports
    components/           reading form, report card, month chart, form field
    api.js                fetch wrapper (sends the login cookie)
    shared.js             slots, date formatting, client-side validation
docker-compose.yml        PostgreSQL (+ the app)
docs/screenshots/         screenshots of the app
```

## Screenshots

A 2-minute screen recording of the app is in [`docs/demo/sweety-demo.mp4`](docs/demo/sweety-demo.mp4): sign-up, adding readings, every validation message, edit and delete, pagination, reports and the chart.

| | |
|---|---|
| ![Sign up](docs/screenshots/01-signup.png) | ![Readings with pagination](docs/screenshots/02-readings.png) |
| ![Validation messages](docs/screenshots/03-validation.png) | ![Reports and chart](docs/screenshots/04-reports.png) |
| ![Editing a reading](docs/screenshots/05-edit.png) | ![Empty report](docs/screenshots/06-empty-report.png) |

## Notes

### Assumptions

- **"Today" means today in India.** The future-date rule uses `APP_TIMEZONE` (default `Asia/Kolkata`) on the server, so a reading saved just after midnight lands on the right day. The date picker also stops at the device's today.
- **A full day gets the 4-a-day message.** With four slots, a fifth reading always repeats a slot. When a day already has four readings, the app says "You can add only 4 readings per day." because that is the real reason.
- **Values are whole numbers in mg/dl.** A decimal such as 120.5 gets its own message, "Value must be a whole number (no decimals)", because "between 40 and 600" would confuse someone who typed 120.5.
- **Editing follows the same rules.** A reading can move to another date or slot; the one-per-slot and 4-a-day checks ignore the reading being edited.
- **The monthly report is the whole previous calendar month,** whatever day is selected, as in the brief's example. Reports default to today and refuse future dates.
- **Login lasts 7 days** in an httpOnly, SameSite=Lax cookie, so page scripts cannot read the token. Emails are stored in lower case, so `Asha@x.com` and `asha@x.com` are the same account.
- **bcrypt through `bcryptjs`:** the same algorithm and hash format (`$2b$`, cost 10) in pure JavaScript, so `npm install` needs no C++ build tools on Windows.
- **Deleting is permanent,** after an inline "Delete? Yes / No" confirmation.

### What I would improve with more time

- Frontend tests with React Testing Library for the reading form, and one end-to-end test (Playwright).
- Login hardening: rate limiting, password reset, email verification and CSRF tokens.
- A time zone saved per user instead of one for the whole server.
- Showing values outside a target range, with ranges agreed with a doctor, and an mmol/L option.
- The remaining bonus tasks: the doctor role, Redis caching of reports and a BullMQ reminder job.
- A GitHub Actions pipeline that runs the tests against a PostgreSQL service.

### Use of AI assistance

An AI coding assistant (Claude, by Anthropic) was used to build this project. It generated most of the code,
the tests, the seed data and this README from the assignment brief, and captured the screenshots and the
screen recording. The assumptions above are the design decisions; each is visible in the code and covered by the tests.
