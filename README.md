# ODYSSEY

**An interactive software engineering education platform.**

> LEARN → VISUALIZE → UNDERSTAND → EXPERIMENT → BUILD → EXECUTE → DEBUG → MASTER

Odyssey teaches software engineering by letting people *run* things, not just read about them.
Every important concept is something a learner can execute, manipulate, inspect and break.

---

## Current status

| | |
|---|---|
| **Phase** | Phase 0 — Product Discovery & Requirement Analysis |
| **Phase 0 status** | Complete, awaiting owner review |
| **Code written** | None. Deliberately. Phase 0 and 1 are no-code phases. |
| **Started** | 2026-12-03 |
| **Next gate** | Owner reviews Phase 0 → approve → Phase 1 (technical research & feasibility) |

**Do not start implementation yet.** Phase 1 exists to answer the open technical
questions in [`docs/phase0/07-research-questions.md`](docs/phase0/07-research-questions.md).
Several of them can invalidate parts of the current plan. Building first and researching
second is the main way this project fails.

---

## The one-paragraph version

A learner with zero programming knowledge should be able to enter Odyssey and leave it able
to write real code, read it, debug it, query databases, design object-oriented systems and
reason about distributed architecture. The difference from existing platforms is that Odyssey
runs **real engines** — a real PostgreSQL, a real compiler — and shows the learner what
*actually* happened, never a pre-recorded cartoon pretending to be execution.

## Scope right now

Odyssey's full vision spans eight modules. **We are building one of them first, properly.**

- **v0.1 (MVP): SQL Mastery Studio** — a real PostgreSQL running in the browser via
  WebAssembly, a full SQL curriculum, a query workspace, and honest visual execution.
- **v0.2+ :** the remaining seven modules, in the dependency order set out in
  [`docs/phase0/05-feature-inventory-and-dependencies.md`](docs/phase0/05-feature-inventory-and-dependencies.md).

Why one module and not eight: [`ADR-0001`](docs/decisions/ADR-0001-mvp-first-scoping.md).
Why SQL first: [`ADR-0002`](docs/decisions/ADR-0002-sql-studio-as-anchor.md).

---

## Documentation

Start at **[`docs/README.md`](docs/README.md)** — it is the index for everything.

The three documents worth reading before any others:

1. [`01-product-vision-and-scope.md`](docs/phase0/01-product-vision-and-scope.md) — what Odyssey is, and what it is explicitly not.
2. [`06-risk-register.md`](docs/phase0/06-risk-register.md) — the honest list of what can kill this project.
3. [`09-phase1-research-plan.md`](docs/phase0/09-phase1-research-plan.md) — what happens next.

---

## Non-negotiable product rules

These are carried forward into every phase. They exist because they are the easy things to
quietly abandon under deadline pressure, and abandoning them turns Odyssey into another
ordinary tutorial site.

1. **Real execution, never faked.** No simulated query results, no invented execution traces,
   no fabricated performance numbers.
2. **Label what the learner is looking at.** A curated teaching animation and a trace of the
   learner's own code are different things and must never be presented as the same thing.
3. **A logical pipeline is not a physical query plan.** If we show stages we derived, we say so.
   If we show the engine's real plan, we say that. (See [`R3`](docs/phase0/06-risk-register.md).)
4. **Opening a lesson is not mastering it.** Mastery comes from assessment and independent work.
5. **Free to the learner, and self-hostable.** No mandatory paid API, no paywalled learning,
   no ads, no premium-only modules.
6. **Hosting is not free, and we say so.** Infrastructure cost is documented, not hidden.
7. **No untrusted code in the application process.** Ever.

---

## Repository layout (planned)

Only `docs/` exists today. The rest is created in Phase 4, not before.

```
odyssey/
├─ README.md            ← you are here
├─ docs/                ← all product, architecture and research documentation
│  ├─ phase0/           ← product discovery (complete)
│  └─ decisions/        ← architecture decision records + decision log
└─ (application code — Phase 4 onward, intentionally absent)
```

---

## Version control

This project is **not** yet a git repository, by choice — the owner runs all git commands.
To put Phase 0 under version control, run these from `E:\odyssey`:

```sh
git init                 # create a new local repository in this folder
git add docs README.md    # stage only the docs (no blanket 'git add .')
git status               # confirm exactly what is staged before committing
```

Then review and commit. Nothing here touches a remote until you decide to add one.

---

## Running the application (v0.1 development build)

```
npm install
npm run dev        # Vite dev server
npm run build      # production build + the ADR-0010 payload budget check
npm run check      # typecheck, token lint, provenance lint, contrast gate, unit tests
npm run test:e2e   # Playwright, at 375 / 768 / 1280
```

### Workspace layout (ADR-0006)

```
apps/web/                   the shipped application; the SQL studio lives in src/studios/sql
packages/contracts/         the platform vocabulary. Types only, zero runtime dependencies
packages/provenance/        Tagged<T>, the four constructors, S4's refusal rule, mintReal
packages/curriculum/        exercise checking — including what Odyssey refuses to mark
packages/progress/          attempts, hints, completion and history, as a pure reduction
packages/ui/                design tokens and primitives
packages/engine-sql/        the SQL adapter boundary and the PGlite engine behind it
packages/persistence/       local-first storage and the three load states
```

### The engine

Pressing **Run query** starts **PGlite 0.6.1** — real PostgreSQL 19.0 compiled to WebAssembly —
inside a Web Worker in the page, seeds a deterministic 22,685-row dataset, and runs your SQL.
Results, timings and execution plans are the engine's own. ADR-0007 records the decision.

Reading a lesson downloads none of it. The first visit is **93 KiB gzip** of JavaScript; the
engine's 3.8 MiB arrives only when a learner asks for it, and on a slow or unreported
connection they are asked first, with the measured cost in front of them. The build fails if
the engine ever reappears in the initial download.

There is still no mock that returns rows. When the engine is absent — declined, cancelled, or
a failed download — the product says so and shows nothing.
