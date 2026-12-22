# Implementation walkthrough

A study guide to how ApplyTrack works. Read each section with the named files open, then try the exercises. The README covers setup and the full API reference.

This guide was written with Claude Code. It describes the code; it is not a record of anyone having studied or verified it.

## 1. Architecture

```
React page → client/src/api → Express route → middleware → controller → Mongoose model → MongoDB
```

| Layer | Files | Job |
|---|---|---|
| Entry point | `server/src/server.js`, `app.js` | `server.js` connects to MongoDB and listens. `app.js` only builds the app, so tests can import it without opening a port. |
| Routes | `server/src/routes/` | Map a URL to its middleware and controller. `/stats` is declared before `/:id`, or "stats" would be read as an ID. |
| Middleware | `server/src/middleware/` | `auth.js` identifies the user, `validate.js` checks input, `errorHandler.js` formats errors. |
| Controllers | `server/src/controllers/` | The logic for each endpoint. |
| Models | `server/src/models/` | Database schemas, indexes and rules that depend on stored data. |
| Frontend | `client/src/` | `pages/` and `components/` draw the UI, `context/` holds the logged-in user, `api/` makes the requests. |

## 2. Authentication

Files: `models/User.js`, `controllers/auth.controller.js`, `middleware/auth.js`, `client/src/context/AuthContext.jsx`, `client/src/api/client.js`

1. **Register:** a `pre('save')` hook hashes the password with bcrypt. The field has `select: false`, so normal queries never return the hash.
2. **Login:** bcrypt compares the password with the hash. A wrong email and a wrong password give the same message, so the response text doesn't reveal which emails exist.
3. **Token:** the server signs a JWT containing the user's ID. A JWT is signed, not encrypted: anyone can read it, but changing it breaks the signature. In production, `config/env.js` refuses to start with a missing or example signing secret.
4. **Each request:** axios adds `Authorization: Bearer <token>`. `requireAuth` verifies it, loads the user and sets `req.user`.
5. **Page reload:** `AuthContext` calls `/api/auth/me`. A 401 deletes the token; any other failure keeps it and offers a retry.

**Authorization** is separate: `findOwned` in `application.controller.js` searches by the application's ID *and* the logged-in user's ID. Someone else's record returns 404, which doesn't reveal that it exists.

## 3. Validation

| Where | What it checks | Why there |
|---|---|---|
| `ApplicationForm.jsx`, `AuthForm.jsx` | Main rules | Instant feedback. Can be bypassed, so never trusted. |
| `server/src/validators/` (zod) | Types, lengths, allowed statuses, URLs, unknown fields | Rejects bad input before any logic runs. `.strict()` stops a client from setting `user`. |
| `models/Application.js` | Follow-up date is not before the applied date | A partial update may send only one date, so the check needs the stored one too. |

Failures go to `errorHandler`, which returns `{ "error": { "message", "details" } }`. `parseError` in `client/src/api/client.js` turns that into messages beside the form fields.

## 4. Data flow: changing a status

1. The dropdown in `ApplicationList.jsx` calls `handleStatusChange` in `Dashboard.jsx`.
2. That sends `PATCH /api/applications/:id` with `{ "status": "offer" }`.
3. The server runs `requireAuth` → `validate(updateApplicationSchema)` → `updateApplication`.
4. `findOwned` loads the record, `app.set()` applies the change, and `app.save()` runs the model checks and writes it.
5. The dashboard calls `reload()`, which increases `reloadKey`. The effect depends on that value, so it fetches the list and stats again.

Two details in the dashboard's effect:

- **`stale` flag:** if the filters change before a response arrives, the old response is ignored.
- **Page correction:** if the current page no longer exists, it moves back to the last page that does.

Search text goes through `useDebounce`, which waits 300 ms after typing stops. The server escapes it before building a regex, so `C++` is treated as plain text.

## 5. Tests

| Files | How they work |
|---|---|
| `server/tests/` (25 tests) | Supertest sends requests to the Express app, backed by a temporary in-memory MongoDB that is cleared after each test. |
| `client/src/__tests__/` (13 tests) | React Testing Library renders components in a simulated browser. The dashboard and session tests use mocked API calls. |

Run them with `npm test`. Good ones to start with:

- "does not let one user read, edit or delete another user's applications" in `applications.test.js`
- "ignores a slow response for an older filter" in `Dashboard.test.jsx`

**Gaps:** the repo has no browser test that covers frontend and backend together, and no tests for rate limiting or CORS.

## 6. Limitations to be able to discuss

- **Token in `localStorage`:** simple, but a script injected into the page could read it. An httpOnly cookie avoids that but needs CSRF protection.
- **Logout is client-side only:** the token is deleted from the browser but stays valid until it expires.
- **Regex search:** cannot use an index efficiently, so it would be slow on very large data.
- **Rate limit counts are in memory:** they reset on restart and are not shared between servers.
- **UTC dates:** "today" for follow-ups is the UTC day, not the user's.
- **Not deployed:** hosting settings, including `TRUST_PROXY`, are untested on a real host.

## 7. Exercises

Undo each change afterwards with `git restore <file>`.

1. Remove `user: req.user._id` from `findOwned` and run the server tests. Which one fails, and why?
2. Remove `if (stale) return;` from `Dashboard.jsx` and run the client tests.
3. Send a `PATCH` request with `{ "user": "x" }`. Which layer rejects it?
4. Trace what happens from submitting a wrong password to the message appearing.
5. Explain, without looking, why `/stats` comes before `/:id`.
