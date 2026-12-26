# Odyssey full-stack plan (draft for owner approval)

Date: 22 Dec 2026. Status: built, and simpler than this plan in places. What was decided and built is in
[`ADR-0019`](../decisions/ADR-0019-saved-work-on-a-server.md); this file is kept as the starting point.

## 1. The problem

Today Odyssey is a static site. Every piece of learner data lives in the browser
(`localStorage` / IndexedDB): progress, attempts, submissions, saved code, notes,
drafts, project work, streak, profile. Clearing the cache, changing browser or device
loses all of it. The owner cannot see any learner data. Only Firebase holds the
account list.

## 2. The goal

- Every learner's data is stored on a server, tied to their account.
- Sign in on any device, any time (even months later) and continue exactly where they stopped.
- Cache clear, refresh or a new laptop never loses anything.
- An admin panel where the owner sees users, progress, solutions and stats.
- Code still runs in the browser (fast, keeps the server cheap). Only results and code are saved.

## 3. Architecture

```
Browser (existing Odyssey React app)
   │  HTTPS, Firebase ID token on every request
   ▼
API server (Node.js + TypeScript, Fastify) ── Docker container
   │  verifies the Firebase token (public keys, no secret needed)
   ▼
PostgreSQL database
   ▲
Admin panel (new route in the same web app, owner-only role)
```

- **Sign-in stays on Firebase Authentication** (free, working, tested). The API trusts only
  verified Firebase tokens. Firebase holds no learner data.
- **Same language as the frontend** (TypeScript), so shared types between app and API.
- **Everything in Docker + one setup script**, so the whole stack can move to another AWS
  account in about an hour (owner plans to move accounts when credits end).

## 4. Hosting on AWS (new account, owner creates it)

| Piece | Choice | Why |
|---|---|---|
| Server | 1 × EC2 t4g.small (ARM), Ubuntu, region ap-south-1 (Mumbai) | Small and cheap; close to Indian users |
| API + DB | Docker Compose: API container + PostgreSQL 17 container on the same machine | Cheapest; RDS adds cost |
| Backups | Nightly `pg_dump` to S3, kept 30 days; weekly copy to the owner's laptop | Moving accounts = restore one dump |
| HTTPS | Caddy (free automatic certificates) | |
| API address | `api.<your domain>`; until a domain exists, a free DuckDNS name | |
| Website | Stays on Cloudflare Pages (free, unlimited downloads for the C++ compiler) | |
| Cost guard | AWS Budget alerts at $5, $20, $50 | |

Cost: covered by new-account credits while they last; after that roughly ₹800–1,500/month.
Note: AWS Free plan accounts close at 6 months and delete data 90 days later unless
upgraded, so the migration must happen before month 6 (backups make this a restore).

## 5. Database (first version)

| Table | Holds |
|---|---|
| `users` | Firebase uid, email, name, created, last seen, role (learner / admin) |
| `profiles` | college, year, what they do, mobile (today asked on "A little about you") |
| `progress` | user, studio, problem id, status (seen / tried / solved), first solved at, tries |
| `submissions` | user, problem, language, code, result (pass/fail, tests passed), time — full history |
| `saved_code` | user, problem/workspace key, language, latest code (autosave) |
| `notes` | user, problem, note text |
| `activity_days` | user, date, problems solved that day → streak is computed from this |
| `project_work` | user, project, journal/work JSON |
| `settings` | user, theme and UI preferences (small JSON) |

Streak is computed on the server from `activity_days`, so it is the same on every device.

## 6. API (first version)

- `GET /me` — profile, settings, streak, summary counts.
- `PUT /me/profile`, `PUT /me/settings`
- `GET /progress?studio=` — all statuses for a studio.
- `POST /submissions` — saves code + result; updates progress and today's activity.
- `GET /submissions?problem=` — the learner's own history for a problem.
- `GET/PUT /code/:key` — autosaved code (debounced, every few seconds while typing).
- `GET/PUT /notes/:problem`
- `POST /import` — one-time upload of the learner's existing browser data after first sign-in.
- Admin (role = admin only): `GET /admin/users`, `GET /admin/users/:id` (progress,
  submissions, code), `GET /admin/stats` (sign-ups per day, active users, solved per studio).

Protection: every route needs a valid Firebase token; a learner can only read/write their
own rows; size limits on code (e.g. 200 KB); rate limits per user and per IP.

## 7. Frontend changes

- One "store" layer replaces direct `localStorage` use for learner data. It writes to the
  browser first (instant, works offline) and syncs to the API in the background; on sign-in
  it loads from the API. The server copy wins when they differ, except for newer unsynced edits.
- First sign-in after this release: the app offers "Move my progress from this browser to my
  account" and calls `/import`.
- Pure UI state (sidebar width, panel split) can stay local.
- New admin pages: users list, user detail (progress, solutions), stats.

## 8. Later (not in the first version)

- Gmail API emails (Odyssey-styled verification/reset) through the same API.
- Leaderboards, sharing solutions.

## 9. Build order

1. API + database + tests locally (Docker), Firebase token check.
2. Store layer in the web app + import of browser data; all existing tests stay green.
3. Admin panel.
4. AWS setup in the new account (with the owner), HTTPS, backups, budget alerts.
5. Preview deploy pointing to the API, full test pass, then production.

Rough time: several working sessions; each step is reported with real test results.

## 10. Owner decisions still open

1. Admin panel: owner only, or team too?
2. Show a notice on the live site now: "Progress is saved on this device until accounts sync arrives"?
3. API address: DuckDNS for now, or wait for the student domain?
