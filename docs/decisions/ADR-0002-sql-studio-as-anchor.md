# ADR-0002 — The SQL Mastery Studio is the MVP anchor module

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-12-03 |
| **Decided by** | Owner, on the architect's recommendation |
| **Depends on** | [ADR-0001](ADR-0001-mvp-first-scoping.md) |

---

## Context

`ADR-0001` establishes that v0.1 contains the platform foundation plus exactly one learning
module. This ADR selects it.

The product's thesis is that **watching a real machine do real work builds a mental model that
reading cannot.** The first module therefore has to do two jobs: deliver genuine value on its
own, and prove the thesis end to end. A module that dodges the hard claims would ship faster
and demonstrate nothing.

### Selection criteria

1. Does it prove the thesis — real engine, real execution, honest visualisation?
2. Does it depend on unsolved research?
3. Does it require server-side execution infrastructure, with its cost and security burden?
4. Is it genuinely valuable standalone?
5. Does it serve the primary personas?
6. Does what it builds get reused by later modules?

---

## Decision

**Module 04, the SQL Mastery Studio, is the MVP anchor.**

v0.1 delivers a real PostgreSQL-compatible engine running client-side in WebAssembly, a full
SQL curriculum from fundamentals through window functions, transactions and indexes, a
synchronised query workspace, and honest visual execution of the query pipeline alongside the
engine's real physical plan.

---

## Rationale

### 1. It is the only module that proves the thesis with no unsolved problem

Real relational engines compile to WebAssembly today and run entirely in the learner's
browser — PGlite (PostgreSQL, Apache-2.0) and sql.js (SQLite, MIT). This is not a simulation
or an approximation: it is the actual engine, with the actual planner, returning actual rows
and actual `EXPLAIN ANALYZE` output.

Every other candidate module either needs research we have not done (M03's System B) or
infrastructure we are deliberately deferring (M01, M02).

### 2. No execution server, which removes three problems at once

Because the engine runs in the learner's browser:

- **Cost** ≈ $0–5/month. Static hosting and bandwidth only.
- **Security** is largely solved by the architecture rather than by engineering. Learner SQL
  runs inside the browser's own sandbox. There is no server-side execution surface, no
  multi-tenant isolation problem, no abuse vector worth exploiting, and no threat model to
  write before shipping. This is a genuinely significant and under-appreciated advantage.
- **Zero installation**, which is precisely the wall that defeats persona P1. "Install
  PostgreSQL to learn SQL" is where beginners quit; this removes the wall entirely.

### 3. It serves all three primary personas simultaneously

The persona/module matrix (document 02) shows M04 is the only module critical to P1, P2 and P3
at once. SQL is interview-critical for P2 and P3, and approachable enough for P1 to start from
zero. It also serves P5, the educator, at near-zero extra cost — and one educator delivers sixty learners.

### 4. The hard parts get reused

The animation control layer (step, scrub, restart, timeline), the synchronised split-workspace
layout, the assessment engine and the content authoring format are all built here and are all
needed by M03 and beyond. Building the pipeline visualisation in the MVP is the first
implementation of a component the DSA studio requires — not a detour.

### 5. It is a complete, credible product by itself

"A free SQL learning environment with a real Postgres in your browser that shows you what the
database actually did" is a product someone would use and recommend even if Odyssey never
shipped another module. That property is what makes `ADR-0001`'s sequencing safe.

---

## The one hard problem this module does carry

Choosing SQL does not eliminate difficulty; it concentrates it in one honest place.

A SQL engine **does not expose intermediate result sets.** `EXPLAIN ANALYZE` returns a physical
plan with per-node row counts and timings — not the rows themselves. To show real rows at each
pipeline stage we must decompose the query and execute derived sub-queries. Those stages are
then *our logical decomposition*, not what the engine did: the optimiser legitimately reorders,
merges and short-circuits.

Presenting our decomposition as the engine's execution would be exactly the fabrication the
product forbids. This is risk `R3`, and it is resolved — pending `RQ-02` — by showing **both,
labelled unmistakably**:

- the **logical pipeline** — how SQL is defined to resolve, step by step, over the learner's real data;
- the **physical plan** — what the engine actually chose to do, from real `EXPLAIN ANALYZE` output;
- and **where they differ**, which is itself a more advanced and more valuable lesson than the
  original feature would have been.

If `RQ-02` shows the decomposition cannot be made honest, we ship the real physical plan alone
and drop the derived pipeline. Honesty outranks the feature.

---

## Consequences

### Positive
- Near-zero running cost for v0.1.
- Security burden largely dissolved by architecture rather than engineering.
- Zero-install, which unblocks the beginner persona specifically.
- Works offline after first load.
- Reusable foundations built against a real first consumer.
- Shippable, recommendable product at v0.1.

### Negative, and accepted
- **WASM payload** is the principal technical risk (`R5`). A full Postgres build is
  multi-megabyte, and persona P1's mid-range laptop and weak connection are the worst case.
  Mitigations and the sanctioned fallback to SQLite are in `RQ-01`.
- **No genuine concurrency.** A single-session client engine cannot produce real lock
  contention between competing clients. Lessons on isolation levels, locks and deadlocks must
  either use the engine's real single-session transactional behaviour or be labelled
  **"modelled"** (FR-312). We will not teach deadlocks as though two real clients were competing.
- **`EXPLAIN ANALYZE` timings reflect the WASM build**, not a production server. Useful for
  teaching relative cost and index effects; not a production benchmark. Must be said plainly.
- Odyssey will initially look like "a SQL site", not a platform. Accepted per `ADR-0001`.

---

## Alternatives considered

**M01 Programming Foundations** — strong persona fit for P1 and emotionally the obvious
beginning. Rejected as *first*: it needs a code execution and memory-visualisation path that
is itself unresearched, and it serves only one of three primary personas. It is scheduled next,
at v0.3, once browser-side execution (Pyodide or similar) has been assessed.

**M03 DSA Studio** — highest perceived value and the strongest interview draw. Rejected:
System B is research-grade (`R1`, the register's top critical risk) and System A's curated
animations are an `XXL` content cost that scales linearly with problem count forever. Starting
here risks months with nothing shippable. Scheduled at v0.4, System A only.

**M02 Language Academy** — the most impressive-sounding. Rejected emphatically: it brings
GPL-3.0 licensing questions, real hosting cost and the entire untrusted-code security burden
simultaneously (`R4`), and alone exceeds the effort of the rest of the product.

**M06 HLD Academy** — cheapest and fastest; almost pure content. Rejected: it requires no
execution, no visualisation and no honesty guarantees, so it validates none of the product's
actual claims. Shipping it first would feel like progress while proving nothing.

**M07 Simulation Lab** — the most distinctive long-term differentiator. Rejected as first:
`XXL` discrete-event simulation engine, and it depends on M06's concepts to be meaningful.

---

## Review condition

Revisit if `RQ-01` finds no WASM engine can meet both the payload and `EXPLAIN` requirements,
or if `RQ-02` finds the pipeline visualisation cannot be made honest. Neither outcome
necessarily unseats SQL as the anchor — both are addressed by narrowing the feature rather than
changing module — but both would materially change what v0.1 promises.
