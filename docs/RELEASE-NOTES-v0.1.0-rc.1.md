# Odyssey v0.1.0-rc.1 — release notes (draft, unpublished)

| | |
|---|---|
| **Prepared** | 2026-12-06 |
| **Status** | **Draft. Not tagged, not published, not deployed.** The licence question is settled (`D-A`, 2026-12-06: proprietary). What remains before anything is published is the owner's authorisation of the seven commits |
| **Commit** | To be the head of `main` after the seven prepared commits land — [`validation/22-publication-plan.md`](validation/22-publication-plan.md) |

---

## What this is

Odyssey teaches software engineering by letting you run things. Six studios, each with a real
execution engine and its own idea of what counts as evidence, plus a Project Lab where you build
something on those same engines.

**It is a release candidate, which here means something specific: the code does what it claims and
the claims are checked by tests, and nobody outside this repository has checked whether any of it
teaches well.**

## What you get

| Studio | What runs when you press the button |
|---|---|
| **SQL** | Real PostgreSQL 19.0, compiled to WebAssembly, in a worker in your browser. Your query, the engine's own plan, the engine's own timings. The execution spine **refuses** to draw a stage the plan cannot corroborate, and draws a join fan-out as the bar overrunning the rows that reached it |
| **Data Structures** | Instrumented structures whose counters increment where the comparison happens. A reversible timeline, with invariants checked after every step |
| **Programming** | `ody`, a teaching language interpreted here — no `eval`, no `Function` — with a debugger showing the current line, the variables in scope and a real call stack |
| **Engineering Practice** | A Git object model with genuine three-way merges, showing the merge base. A Scope pane names what it does not cover |
| **System Design** | A stated M/M/1 queueing model. Its assumptions are a pane, not a footnote, and at capacity it says *unbounded* rather than inventing a number |
| **Low-Level Design** | A checker over your own class model. Findings derived from counts, never a score, and code generated from your diagram |
| **Project Lab** | Three projects to the full twelve-part workflow, with a decision journal whose consequences appear when a requirement changes |

**39 lessons, 110 exercises.** Every figure a lesson prints is re-measured against the real engine
by the test suite, so a number in the text and a number on your screen cannot drift apart.

Everything you do stays in your browser. No account, no server, no analytics, no network calls
after the files load. You can export it all, and you can delete it all, from the interface.

## Read this before you use it

- **No lesson has been reviewed by a human.** All 39 say so on their own page, from the data.
- **Only Chromium has been tested**, at 375 / 768 / 1280. Firefox and Safari have never been run.
- **Nothing has been measured on a mid-range device.** Every timing here comes from one machine.
- **Your work lives in one browser.** Clear site data and it is gone; export is the only backup.
- **The SQL engine is a 450 KiB gzip download** (3.8 MiB unpacked). You are asked first, with the
  measured cost shown. Reading a lesson downloads none of it.
- The full list is [`KNOWN-LIMITATIONS.md`](KNOWN-LIMITATIONS.md), and it is the honest one.

## Installing it

For the owner and invited collaborators — the repository is private, and no licence to run or
host it is granted to anyone else:

```bash
git clone https://github.com/TheParthi/Odyssey.git
cd Odyssey
npm ci
npm run dev        # http://localhost:5173
```

Node 20 or later. Nothing else — no database, no Docker, no global tools. The owner hosts it by
building and copying `apps/web/dist/` to any static host: [`DEPLOYMENT.md`](DEPLOYMENT.md). Hash
routing means no rewrite rule.

## Verification behind this candidate

`npm run check` exit 0 — two typechecks, five lints, the unit suite. Production build inside the
180 KiB initial-JS budget. The full Playwright suite at three viewports **against the production
build**, with retries off. Exact commands, counts and the 14 viewport-specific skips:
[`validation/21-completion-sprint-2026-12-06.md`](validation/21-completion-sprint-2026-12-06.md) §7
and [`validation/24-release-candidate-verification.md`](validation/24-release-candidate-verification.md).

A green suite means the numbers are the engine's. It does not mean the teaching works. That is
`G-E`, it is mandatory for `0.1.0`, and it is open.

## Licence

**Proprietary. © 2026 Parthiban Gunasekaran (TheParthi). All rights reserved.**

No permission is granted to use, copy, modify, distribute or host Odyssey or its educational
content. There is deliberately no `LICENSE` file — see [`../COPYRIGHT.md`](../COPYRIGHT.md) and
[`decisions/ADR-0016-proprietary-all-rights-reserved.md`](decisions/ADR-0016-proprietary-all-rights-reserved.md).
Odyssey does not take outside contributions.

**Free to the learner still holds.** When the built application is published it will be free to
use, with no subscription, no paywalled lesson, no advertising and no tracking.
