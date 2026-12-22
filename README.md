# 📋 ApplyTrack — Job Application Tracker (MERN)

ApplyTrack is a full-stack web app that helps job seekers keep every job application in one place: what they applied for, where each one stands, and when to follow up.

## The problem

When you apply to many internships and jobs, the details end up scattered across emails, spreadsheets and notes. It becomes hard to answer simple questions:

- Which companies have I applied to, and what stage is each one at?
- Who do I need to follow up with this week?
- How many of my applications actually get a response?

ApplyTrack answers these on one dashboard.

![Dashboard with fictitious demo data](docs/screenshots/dashboard.png)

*Demo data: the applications shown, including the Frigga Cloud interview, are fictitious.*

---

## Features

| Area | What it does |
|---|---|
| **Accounts** | Register, log in and log out. Passwords are hashed with bcrypt; sessions use JWT. Each user only ever sees their own data. |
| **Applications (CRUD)** | Add, view, edit and delete applications: company, role, status, location, job URL, salary, applied date, follow-up date, notes. |
| **Status pipeline** | `Wishlist → Applied → Interview → Offer / Rejected`. Change status straight from the list with a dropdown. |
| **Dashboard stats** | Count per status, total, and a **response rate** (share of submitted applications that reached interview, offer or rejection). Click a stat card to filter by it. |
| **Follow-up reminders** | Shows the next 5 upcoming follow-up dates for applications that are still open. |
| **Search, filter, sort, paginate** | Search by company / role / location (debounced), filter by status, sort by newest / oldest / company / recently updated, 10 per page. |
| **Validation** | The client checks the main rules for instant feedback; the server checks everything (zod plus the Mongoose model) and is the source of truth. Field-level error messages. |
| **Error handling** | One error middleware returns a consistent JSON shape; the UI shows readable messages, a retry button, and logs out automatically on an expired session. If the API is unreachable on load, the session is kept and a retry is offered. |

### Main user workflows

1. **Sign up / log in** → lands on the dashboard.
2. **Add an application** → “+ New application” → fill the form → it appears in the list and the stats update.
3. **Move it through the pipeline** → change the status dropdown on the card (e.g. Applied → Interview).
4. **Find something** → search, filter by status (dropdown or stat card), change the sort.
5. **Edit or delete** → “Edit” opens the pre-filled form; “Delete” asks for confirmation.

---

## Tech stack

- **MongoDB** with **Mongoose** — data storage and schema/model layer
- **Express.js** (v5) — REST API
- **React** (v19) with **Vite** and **React Router** — frontend
- **Node.js** (22.22+ or 24.15+) — runtime
- **zod** — request validation · **jsonwebtoken** + **bcryptjs** — auth · **helmet**, **cors**, **express-rate-limit** — security basics · **axios** — HTTP client
- **Testing:** Vitest, Supertest, mongodb-memory-server (API) · Vitest + React Testing Library (UI) · Playwright (scripted browser check, not part of the repo)

---

## Architecture

```
┌──────────────────────┐   HTTP + JSON    ┌───────────────────────────────────────────┐     ┌──────────┐
│  React (Vite)         │  Authorization:  │  Express API                               │     │          │
│                       │  Bearer <JWT>    │                                            │     │ MongoDB  │
│  pages/ ─ components/ │ ───────────────► │  routes → middleware → controllers → models│ ──► │          │
│  context/AuthContext  │ ◄─────────────── │  (auth, validate)        (Mongoose)        │     │ users    │
│  api/ (axios)         │                  │  errorHandler (one JSON error format)      │     │ apps     │
└──────────────────────┘                  └───────────────────────────────────────────┘     └──────────┘
```

**Request lifecycle (e.g. `PATCH /api/applications/:id`):**

1. `requireAuth` reads the JWT, verifies it and loads the user into `req.user`.
2. `validate(updateApplicationSchema)` checks and cleans the body with zod (unknown fields are rejected, so a user cannot overwrite `user`).
3. The controller loads the application **filtered by both `_id` and `user`** — another user's ID returns 404, so data never leaks between accounts.
4. Mongoose saves it; the controller returns the updated document.
5. Any error thrown anywhere ends up in `errorHandler`, which returns `{ "error": { "message", "details?" } }` with the right status code.

### Folder structure

```
applytrack/
├── server/                      # Express + MongoDB API
│   ├── src/
│   │   ├── app.js               # builds the Express app (imported by tests)
│   │   ├── server.js            # connects to MongoDB and starts listening
│   │   ├── seed.js              # creates a demo user with sample data
│   │   ├── config/              # env variables, DB connection
│   │   ├── models/              # User, Application (Mongoose schemas)
│   │   ├── validators/          # zod schemas for request bodies / queries
│   │   ├── middleware/          # auth (JWT), validate, errorHandler
│   │   ├── controllers/         # request handlers (business logic)
│   │   ├── routes/              # URL → middleware → controller
│   │   └── utils/               # ApiError, asyncHandler
│   └── tests/                   # API tests against an in-memory MongoDB
├── client/                      # React frontend
│   └── src/
│       ├── api/                 # axios instance + endpoint wrappers
│       ├── context/             # AuthContext (current user, login/logout)
│       ├── components/          # reusable UI (form, list, modal, stats…)
│       ├── pages/               # Login, Register, Dashboard
│       ├── utils/               # constants, date helpers
│       └── __tests__/           # component and helper tests
└── docs/                        # WALKTHROUGH.md (study guide), screenshots/
```

### Data model

**User** — `name`, `email` (unique, lowercase), `password` (bcrypt hash, never returned), timestamps.

**Application** — `user` (ref → User, indexed), `company`*, `role`*, `status` (`wishlist|applied|interview|offer|rejected`, default `applied`), `location`, `jobUrl`, `salary`, `appliedDate`, `followUpDate`, `notes`, timestamps. Compound index on `{ user, status, appliedDate }` for the main list query.

### API reference

All `/api/applications` routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Description | Success |
|---|---|---|---|
| GET | `/api/health` | API + DB status | 200 |
| POST | `/api/auth/register` | `{ name, email, password }` → `{ token, user }` | 201 |
| POST | `/api/auth/login` | `{ email, password }` → `{ token, user }` | 200 |
| GET | `/api/auth/me` | Current user | 200 |
| GET | `/api/applications` | Query: `status`, `search`, `sort` (`newest\|oldest\|company\|updated`), `page`, `limit` → `{ items, total, page, limit, totalPages }` | 200 |
| GET | `/api/applications/stats` | `{ total, byStatus, responseRate, upcomingFollowUps }` | 200 |
| POST | `/api/applications` | Create (company + role required) | 201 |
| GET | `/api/applications/:id` | Get one | 200 |
| PATCH | `/api/applications/:id` | Partial update | 200 |
| DELETE | `/api/applications/:id` | Delete | 204 |

**Error format** (every error except 429):

```json
{ "error": { "message": "Validation failed", "details": [{ "field": "company", "message": "Company is required" }] } }
```

| Status | When |
|---|---|
| 400 | Validation failed, malformed JSON, invalid ID |
| 401 | Missing/invalid/expired token, wrong login |
| 404 | Unknown route, or application not found / not yours |
| 409 | Email already registered |
| 413 | Request body larger than 100 KB |
| 429 | More than 100 login/register requests from one IP in 15 minutes (plain-text body, not the JSON format above) |
| 500 | Unexpected error (details logged on the server, not sent to the client) |

---

## Setup and installation

**Prerequisites:** Node.js 22.22+ (or 24.15+; some dependencies do not support older versions) and a MongoDB database, either local (`mongodb://127.0.0.1:27017`) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
git clone <repository-url> applytrack
cd applytrack
npm install && npm run install:all   # root tools + server and client dependencies
```

Create the server environment file:

```bash
cp server/.env.example server/.env
```

Then edit `server/.env`:

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/applytrack` | MongoDB connection string |
| `JWT_SECRET` | any long random string | Signs login tokens. In production the API refuses to start if this is missing or still the example value |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `TRUST_PROXY` | `1` | Optional. Number of reverse proxies in front of the API, so rate limiting counts each visitor separately. Defaults to 1 in production, 0 otherwise |

The client needs no `.env` in development. For production set `VITE_API_URL` (see `client/.env.example`).

## Running the application

Open two terminals:

```bash
npm run dev:server     # API on http://localhost:5000
```

```bash
npm run dev:client     # React app on http://localhost:5173 (proxies /api to :5000)
```

Optional — load fictitious demo data (user `demo@applytrack.dev` / `demo12345`):

```bash
npm run seed
```

Production build of the frontend: `npm run build --prefix client` (output in `client/dist`).

---

## Testing

```bash
npm install            # root dev tools (ESLint)
npm run lint           # ESLint over server and client
npm test               # runs server tests, then client tests
npm run build          # production build of the React app
```

GitHub Actions is set up to run the same three checks on every push (`.github/workflows/ci.yml`). The first test run downloads a MongoDB binary, so it needs internet access.

**CI status:** CI was not run. The same commands pass locally from a clean copy.

**API tests (25)** — `server/tests/` — run against a throwaway **in-memory MongoDB**, so they never touch real data. They check both the HTTP response and what was actually written to the database:

- register (password hashed, never returned), duplicate email (409), invalid input (400 with field details)
- login success / wrong password, `/me` with valid, missing and garbage tokens
- create with defaults and confirm the document exists in MongoDB
- validation: missing fields, bad status, bad URL, unknown fields like `user` rejected
- list: status filter, search, sort order, pagination, regex characters in search treated literally (`C++`)
- update, empty update (400), delete (and confirm it is gone from the DB)
- **data isolation:** user B cannot read, edit, delete or list user A's applications
- stats: per-status counts, response-rate maths, follow-ups excluding closed applications
- dates: null and empty dates, follow-up before applied date rejected (also on partial updates), follow-ups due today
- configuration: production refuses a missing or example `JWT_SECRET`
- malformed IDs, malformed JSON, malformed URLs, oversized bodies, over-long passwords, unknown routes

**UI tests (13)** — `client/src/__tests__/` — form validation rules, form blocks submission when invalid, submits a clean payload, pre-fills when editing, shows server errors; date helpers in different time zones; session restore when the API is down or rejects the token; dashboard ignores out-of-date responses and steps back from a page that no longer exists.

**Browser check** — a Playwright script drove the production build with a real, temporary MongoDB: register, login (including a wrong password), create, edit, clear a date, search, filter, sort, paginate, change status, delete and cancel delete, logout, an invalid token, the API going down and coming back, and a 375 px wide screen. All of these passed on 22 Dec 2026. The screenshots below come from a separate, shorter script run the same day.

### Bugs found and fixed during testing

- **Null dates became 1 Jan 1970:** sending `appliedDate: null` stored the Unix epoch. Null and empty dates now both mean "no date".
- **Follow-up before the applied date** was only blocked in the browser; the API accepted it. The model now checks it, including on partial updates.
- **A short API outage logged users out:** any error while restoring the session deleted the token. Now only a 401 does.
- **Slow responses could overwrite newer ones** when filters changed quickly. Out-of-date responses are now ignored.
- **Empty last page:** changing the status of the only item on the last page left an empty page with no way back.
- **Dates showed one day early** for users west of UTC, and the default "Applied on" date was yesterday during the early morning in India.
- **Oversized requests returned 500** instead of 413.
- **Long passwords were silently cut off** at bcrypt's 72-byte limit; they are now rejected.
- **Production accepted the example `JWT_SECRET`** published in `.env.example`, which would have let anyone forge logins. The API now refuses to start with it.
- **Rate limiting treated all visitors as one** behind a reverse proxy; see `TRUST_PROXY`.
- **Wishlist items showed “Applied on …”** for jobs not applied to yet; they now show “Saved on …”.

---

## Screenshots

> **Demo data.** Every application shown, including the Frigga Cloud interview, is fictitious sample data from `server/src/seed.js` or the browser script. None of it reflects a real application, interview, offer or rejection, or any link with the companies named.

| Dashboard | Login with error |
|---|---|
| ![Dashboard with demo data](docs/screenshots/dashboard.png) | ![Login with a demo account](docs/screenshots/login.png) |

| Form validation | Filtered by “Interview” |
|---|---|
| ![Form validation over demo data](docs/screenshots/form-validation.png) | ![Filtered demo data](docs/screenshots/filter-interview.png) |

---

## AI assistance disclosure — Claude Code

Claude Code, an AI coding assistant, was used extensively on this project, separately from Code0:

- **Initial version:** it wrote the application code, tests and documentation from the assignment brief.
- **Audit and fixes:** it reviewed the project, found and fixed the bugs listed under [Testing](#bugs-found-and-fixed-during-testing), and added regression tests.
- **Testing:** it ran the lint, build, automated tests and browser check reported in this README, in a cloud environment.

These results come from Claude Code's runs. They are not a statement that the author has personally verified the work. A study guide to the code is in [docs/WALKTHROUGH.md](docs/WALKTHROUGH.md).

---

## AI development experience — Code0

This section records three activities carried out by an AI assistant using Code0 (Code-Zero, which runs on Claude) in VS Code. The checks described below were done by the assistant, not by the candidate. It does not claim that the candidate personally understands or has verified this work. The candidate still has to review the changes, run the tests and be able to explain the implementation independently.

### 1. Explaining the PATCH request lifecycle
- **Request:** explain the end-to-end lifecycle of `PATCH /api/applications/:id`, including authentication, validation and ownership checks, without changing files.
- **What the assistant did:** it read `server/src/routes/application.routes.js`, `server/src/middleware/auth.js`, `server/src/middleware/validate.js` and `server/src/controllers/application.controller.js`, along with the related validator, model, error-handler and client API files. It then described the order of checks: JWT authentication (401), the strict partial zod schema (400), the ObjectId check (400), the ownership-scoped `findOne` (404 for another user's record), and model-level date validation (400).
- **Files changed:** none.

### 2. Reviewing the PATCH tests
- **Request:** review the existing PATCH tests, especially ownership and date validation, and identify a missing regression case.
- **What the assistant did:** it compared the tests in `server/tests/applications.test.js` with the strict `updateApplicationSchema` and with `app.set(req.body)` in the controller. It found that ownership reassignment via a `user` field was tested only on create, not on PATCH. It also found that only one direction of the partial-update date-order rule was tested: it was tested when `appliedDate` changes, but not when `followUpDate` alone moves before the stored `appliedDate`. It proposed one regression test for each gap.
- **Files changed:** none.

### 3. Adding the two regression tests
- **Request:** add the proposed tests to `server/tests/applications.test.js` only.
- **What the assistant did:** it added two tests:
  - **Ownership test:** a PATCH that tries to reassign `user` is rejected with 400, and the owner and status in the database are unchanged. Another user's PATCH returns 404 and leaves the record unchanged.
  - **Date test:** a PATCH that sets only `followUpDate` before the stored `appliedDate` is rejected with 400 on `followUpDate`, and both dates in the database are unchanged.
- **Verification:** the assistant first inspected the edits statically against the implementation. It then ran the following local validation itself, after the edit.
- **Files changed:** `server/tests/applications.test.js`.

### Local validation run by the assistant (after activity 3)
These results are separate from Claude Code's earlier cloud checks described in the disclosure above. They were run by the assistant, not the candidate.

- **Environment:** macOS, Node v24.14.0, npm 11.9.0.
- **`npm ci`:** completed for the root, `server` and `client`. The client install printed `EBADENGINE` warnings for some transitive packages.
- **`npm run lint`:** exited 0.
- **`npm test`:** 27 server tests passed, including the two new regression tests, and 13 client tests passed.
- **`npm run build`:** succeeded.

The candidate still needs to review the changes, run the tests and be able to explain the implementation independently.

---

## Database setup and deployment

There are **no schema migrations**. Mongoose creates the collections and indexes (unique `email`, `{ user, status, appliedDate }`) the first time the API connects to a database. The only data script is the optional demo seed (`npm run seed`), which is **not** run automatically and should not be run against a real production database (it resets the demo account).

To deploy (e.g. API on Render, frontend on Vercel):

1. Create a MongoDB Atlas cluster and copy its connection string.
2. API: root directory `server`, build `npm install`, start `npm start`, env vars `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN=<frontend URL>`, `NODE_ENV=production`.
3. Frontend: root directory `client`, build `npm run build`, output `dist`, env var `VITE_API_URL=<API URL>`. `client/vercel.json` rewrites all routes to `index.html` for client-side routing.

## Known limitations

- **JWT in `localStorage`:** simple and fine for a demo, but an httpOnly cookie would be safer against XSS in a production app. There is no refresh token; users log in again when the token expires (7 days by default).
- **No password reset or email verification.**
- **Not deployed yet.** The deployment steps above have not been tried on a real host, including the `TRUST_PROXY` default.
- **Search uses a case-insensitive regex**, which is fine for one user's data but would need a MongoDB text index (or Atlas Search) at large scale.
- **Delete is permanent** (with a confirm dialog); there is no undo or soft delete.
- **Follow-ups are shown on the dashboard only**; no email or push notifications.
- **"Today" for follow-up reminders is the UTC day**, so around midnight a follow-up can appear or disappear a few hours early or late for the user.
- **No end-to-end test suite in CI;** the browser check was a separate Playwright script that is not in the repo.
- **Data fetching on the dashboard uses `useEffect`;** a data library such as TanStack Query would add caching and request de-duplication.

## Possible next steps

Kanban board with drag-and-drop between statuses · CSV export · reminder emails for follow-ups · interview rounds per application.

## Author

**Chaitanya Dhamdhere** — [github.com/chaitu0608](https://github.com/chaitu0608)
