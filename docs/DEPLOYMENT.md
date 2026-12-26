# Running and hosting Odyssey

| | |
|---|---|
| **Date** | 2026-12-26, first written 2026-12-06 |
| **Audience** | **The owner, and anyone the owner invites.** Odyssey is proprietary — all rights reserved, no licence granted ([`ADR-0016`](decisions/ADR-0016-proprietary-all-rights-reserved.md), [`../COPYRIGHT.md`](../COPYRIGHT.md)). This document describes how *it* is run and hosted, not a permission to host it |
| **Verified on** | Windows 11, Node 24.20.0, npm 11.19.0. CI runs the same commands on `ubuntu-latest` with Node 24 |
| **Honest status** | The commands below were run by the person who wrote them. **No stranger has followed this document** — that is criterion `Q-G8`, and it is open |

---

## 1. What Odyssey is, for deployment purposes

**Two parts, and the second is optional.** The site is static files. The server that saves work to an account
(`apps/api`, [`ADR-0019`](decisions/ADR-0019-saved-work-on-a-server.md)) is separate and has its own guide:
[`deploy/api/README.md`](../deploy/api/README.md). This document is about the static files.

**The site is a pile of static files.** It has no runtime configuration. Optional
accounts use four public build-time values; without them there are no accounts. `npm run build` produces `apps/web/dist/`, and anything
that can serve a directory over HTTP can host it.

That has three consequences worth knowing before you start:

- **Without the saving server there is no backend to secure, scale or back up.** Learner progress lives in
  each learner's own browser. With it there is one, and its guide covers updates, backups and restoring.
- **There is nothing you must configure, and there are no secrets.** Accounts are switched on with four
  public Firebase values ([`FIREBASE-SETUP.md`](FIREBASE-SETUP.md)). If anything ever asks you to put a
  service account key or a password in this project, something is wrong.
- **It can be hosted from anything** — GitHub Pages, S3, Netlify, nginx, a USB stick — and it
  works offline once loaded.

---

## 2. Run it locally

```bash
git clone https://github.com/TheParthi/Odyssey.git
cd Odyssey
npm ci          # `ci` not `install`: it installs exactly the lockfile, nothing newer
npm run dev     # http://localhost:5173
```

**Requirements:** Node 20 or later (24 is what CI uses) and npm 10 or later. Nothing else — no
database, no Docker, no global tools.

### 2.1 Check it before you change anything

```bash
npm run check   # two typechecks, five lints, the whole unit suite
npm run build   # production build, and the bundle budget
```

`npm run check` is the gate CI runs. If it passes locally it passes in CI, because it is the
same command.

---

## 2.2 Supported environment, and what has not been tested

| | |
|---|---|
| **Build and development** | Node 20 or later, npm 10 or later. Verified on Node 24.20.0 / npm 11.19.0 (Windows 11) and on `ubuntu-latest` with Node 24 in CI |
| **Browser, tested** | **Chromium only.** The browser suite runs Playwright's Chromium at 375 / 768 / 1280 (`playwright.config.ts`), against the production build |
| **Browser, untested** | **Firefox and Safari have never been run.** No claim is made that Odyssey works in them. This is a known limitation, not a statement that it fails |
| **Browser capabilities required** | WebAssembly (`WebAssembly.compile`), dedicated Web Workers, `localStorage`, `structuredClone`, ES2022. PGlite runs **in memory** — no `dataDir`, so no OPFS or IndexedDB database is created |
| **Runtime configuration** | None. `ODYSSEY_BASE` and the optional `VITE_FIREBASE_*` values are **build-time** variables; the built output reads no configuration at runtime |
| **Network at runtime** | None after the files are served, unless accounts are on and somebody opens the account page or is signed in: then Google's Firebase Authentication |
| **Device class** | Unmeasured. `Q-G6` is the mid-range-device criterion and it is open — see [`04-mid-range-device-procedure.md`](validation/04-mid-range-device-procedure.md) |

---

## 3. Build and host it

```bash
npm run build                 # writes apps/web/dist/
npx vite preview --port 4173  # serve the built output to check it, from apps/web
```

For the live site use `npm run build:live` instead. It reads the four public Firebase values from
`apps/web/.env.live.local`, writes `apps/web/dist-live/` without source maps, and stops if the
administrator's email or a private key is in the result. The host must send the headers in
[`deploy/headers.json`](../deploy/headers.json) with every file; `vite preview` sends the same ones.
The admin page is not part of it: that runs only on the owner's computer.

Then copy `apps/web/dist/` wherever you serve static files from.

### 3.1 Serving requirements

| Requirement | Why |
|---|---|
| Serve `index.html` for the root path | Routing is hash-based (`#/sql/sql-01-select`), so the server only ever sees `/`. **No SPA rewrite rule is needed**, which is the main thing people get wrong with static hosting |
| Serve `.wasm` as `application/wasm` | PGlite is a WebAssembly build. Most servers do this already; some old nginx configurations do not |
| Allow Web Workers from the same origin | Three engines run in workers. A policy blocking them leaves the studios reporting that they cannot start — which they will say, rather than hanging |
| HTTPS, if you serve it to anyone else | Not required by the application, which asks for no permissions and sends nothing. Required by good practice |

### 3.2 Sub-path hosting

Serving from `https://example.com/odyssey/` rather than a domain root needs one environment
variable at build time:

```bash
ODYSSEY_BASE=/odyssey/ npm run build   # trailing slash required
```

Without it every asset URL in the built `index.html` points at the domain root and the page
loads nothing — which is the second thing people hit after the rewrite rule, and the reason this
is a variable rather than a line in `vite.config.ts` to edit.

**Verified**, 2026-12-06: built with `ODYSSEY_BASE=/Odyssey/`, served from
`http://localhost:4274/Odyssey/`, loaded in Chromium. The studio index renders, a SQL lesson
opens with its workspace mounted, and the console is clean. `scripts/check-budget.mjs` needed
fixing to see such a build at all — it matched `/assets/` anchored at the root and reported
finding no entry scripts.

---

## 4. What a learner's data is, and what backing it up means

This section is about a site built **without** `VITE_API_BASE`. With it, work is saved to the account and the
database is copied every night: see [`deploy/api/README.md`](../deploy/api/README.md) and [`PRIVACY.md`](PRIVACY.md).

Progress — attempts, hints revealed, predictions locked, the project decision journal — lives in
**`localStorage` in the learner's own browser**, keyed by origin. There is no copy anywhere else.

| Question | Answer |
|---|---|
| How do I back up learner progress? | You cannot, and neither can they, except by exporting it. The interface offers an export that writes their work to a file |
| What happens if they clear site data? | It is gone. The product says so rather than implying a save |
| What happens on another device? | They start fresh. There is no sync, and `D-C` (2026-12-06) made that a **permanent commitment** rather than a deferred feature |
| What do I need to do under GDPR? | With accounts off, nothing that follows from hosting this, because you receive no personal data. With accounts on, you hold names and email addresses in Firebase and the law where you are applies. Confirm that against your own circumstances rather than this sentence |

**Upgrading** a deployment is replacing the static files. Progress survives because it is in the
browser and keyed by origin, not by build. The progress record carries a `PROGRESS_VERSION`, and
an unreadable or future-versioned record is reported as a distinct state rather than silently
discarded.

---

## 5. Development

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server, hot reload |
| `npm run check` | The full gate: typecheck, `e2e/` typecheck, five lints, unit tests |
| `npm run test` | Unit tests only |
| `npm run test:e2e` | The browser suite — builds the app first, then runs Playwright at 375 / 768 / 1280 |
| `npm run test:accounts` | The accounts suite, against Firebase's local emulator. Not part of `check` or CI |
| `npm run test:saving` | Saving to the account, with the real server code and the same emulator. Not part of `check` or CI |
| `npm run build` | Production build and the bundle budget |
| `npm run build:live` | The build for the live site, from `apps/web/.env.live.local`, with its checks |
| `ODYSSEY_TRACE=1 npx playwright test` | The browser suite with traces retained. Off by default: measured at 2.6× the suite's runtime |

**First time running the browser suite:** `npx playwright install --with-deps chromium`.

### 5.1 The five lints, and why they exist

| Lint | Refuses |
|---|---|
| `lint:tokens` | A hard-coded colour, size or spacing value outside `tokens.css` |
| `lint:provenance` | Any file outside `packages/engine-*` importing `mintReal` — only an engine may claim a value is `real` |
| `lint:timeouts` | An assertion whose budget exceeds the test timeout containing it |
| `lint:contrast` | A token pair below WCAG contrast, across both themes and all six studios |
| `lint:deps` | An unpinned dependency, a lockfile that disagrees with `package.json`, a missing integrity hash, an install script, or a known advisory. `check` runs its `--offline` form so the gate does not depend on a network; `lint:deps` on its own also queries the advisory database. See [`DEPENDENCIES.md`](DEPENDENCIES.md) |

These are the mechanical half of the product's honesty rules. The other half is human review,
which is `G-E` and is open.

---

## 6. Deliberately absent

| Thing | Why |
|---|---|
| A Dockerfile for the site | Nothing to containerise (the saving server has one, in `deploy/api`): a static directory and no runtime. A container would add an abstraction over `cp -r`. `M09` tranche 3 — containers, CI/CD, deployment, operations — is research-required and not implemented, and shipping a Dockerfile would imply otherwise |
| An automatic deployment | Nothing has been deployed. `.github/workflows/pages.yml` exists and is **manual-dispatch only**: a push never triggers it, and it does nothing until the owner enables Pages. **Pages from a private repository needs a paid plan** (`ADR-0016`), so this is now unlikely to be the deployment route; the product ships as a built application served from a static host |
| Environment variables at runtime | There is none. `ODYSSEY_BASE` is read at build time only, and the built output contains no configuration to set |
| A health check endpoint for the site | It is static files. The saving server answers on `/health` |
| Monitoring, analytics or error reporting | Nothing is collected, by decision. `D-C` records the reasoning, [`PRIVACY.md`](PRIVACY.md) records what that means for a learner, and the Progress page's "What is running" figures are counted in memory and lost on reload |

**One deployment exists**, since 2026-12-22: the static files on Cloudflare Pages, sent by hand with
`wrangler pages deploy`. Nothing deploys by itself.

---

## 7. Contributing

**Odyssey does not take outside contributions.** Decision `D-A` on 2026-12-06 made the project
proprietary and both repositories private; `D-B`, the contributor agreement, closed with it — no
DCO, no CLA, because there is nothing to contribute to on clear terms
([`ADR-0016`](decisions/ADR-0016-proprietary-all-rights-reserved.md)).

For the owner, and for anyone the owner invites to author a lesson:
[`docs/content/AUTHORING-GUIDE.md`](content/AUTHORING-GUIDE.md) covers the provenance rules, the
exercise kinds and the answer-key tests that re-measure every printed figure. **`npm run check`
must pass** — it is the same command CI runs.

## 8. Reporting a security issue

For the static site the realistic surface is the code that executes what a
learner types. The saving server adds people's work and contact details: see [`../SECURITY.md`](../SECURITY.md). For the first — see
[`docs/validation/15-security-and-production-readiness.md`](validation/15-security-and-production-readiness.md),
which names where to look first and records the findings already known.

Until the owner chooses a disclosure address, report issues as a GitHub issue on the
repository, **without a working exploit** if the problem would affect anyone using a hosted copy.
With the repository private, a reporter will usually already be an invited collaborator. A
dedicated private channel remains unsettled and is noted in [`../SECURITY.md`](../SECURITY.md).
