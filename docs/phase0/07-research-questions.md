# 07 — Research Question Register

Phase 0 · Odyssey · 2026-12-03

Every `[OPEN]` item in Phase 0 resolves to a question here. Each question states what we need
to know, why it matters, how it will be answered, and **what we will do differently depending
on the answer** — a research question whose answer changes nothing is not worth asking.

`MVP-BLOCKING` = v0.1 cannot be correctly designed until this is answered.

---

## Priority order

| ID | Question | Blocking? | Phase |
|---|---|---|---|
| `RQ-01` | Which WASM SQL engine, and does it meet our performance and `EXPLAIN` needs? | **MVP-BLOCKING** | 1 |
| `RQ-02` | Can we obtain real intermediate row sets without misrepresenting the engine? | **MVP-BLOCKING** | 1 |
| `RQ-04` | How do we parse and decompose SQL reliably? | **MVP-BLOCKING** | 1 |
| `RQ-07` | What is the content authoring format? | **MVP-BLOCKING** | 1–2 |
| `RQ-03` | Which editor component? | High | 1 |
| `RQ-05` | How is the learner's database and progress persisted? | High | 1 |
| `RQ-10` | Are the personas and the MVP critical path actually valid? | High | 1 |
| `RQ-06` | What is a genuinely equivalent accessible visualisation? | Medium | 1–3 |
| `RQ-09` | How do we measure success without violating our privacy stance? | Medium | 1 |
| `RQ-12` | Which frontend stack? | Medium | 1 |
| `RQ-08` | M02: Judge0 licence, cost and security reality | Low (early) | 1 |
| `RQ-11` | Is System B feasible at all, for one language? | Low (early) | 1 |
| `RQ-13` | Python Tutor licence and reusability | Low | 1 |

---

## MVP-blocking questions

### `RQ-01` — WASM SQL engine selection `MVP-BLOCKING`

**Question.** Which client-side WebAssembly SQL engine should the MVP use, and does it satisfy
FR-105 (real `EXPLAIN ANALYZE`), NFR-104 (≤ 8 MB) and NFR-103 (≤ 3 s to ready)?

**Why it matters.** Determines the curriculum ceiling, the first-load experience, and whether
the visualisation can rest on real plan data. Touches `R5`.

**Candidates**

| Candidate | Engine | Licence (verify) | Expected strength | Expected weakness |
|---|---|---|---|---|
| **PGlite** | PostgreSQL in WASM | Apache-2.0 | Full Postgres: window functions, recursive CTEs, rich `EXPLAIN ANALYZE`, real planner | Payload size; project maturity |
| **sql.js** | SQLite in WASM | MIT | Small, extremely mature and stable | Weaker `EXPLAIN`; narrower SQL surface; limits advanced curriculum |
| **wa-sqlite / official SQLite WASM** | SQLite in WASM | Public domain / MIT | Modern, good persistence story | Same SQL-surface limits |
| **Server-hosted Postgres** | Real server | — | No payload limit, true concurrency | Breaks zero-cost and zero-sandbox advantages. **Rejected unless all client options fail.** |

**Method.** Build a throwaway spike page per candidate: boot the engine, load a ~50k-row
schema, run the curriculum's hardest queries (recursive CTE, multiple window functions,
7-table join), capture `EXPLAIN (ANALYZE, FORMAT JSON)`, and measure compressed payload, cold
boot time and query latency — on the owner's own mid-range hardware *and* throttled, plus a
real Safari and a real mobile device.

**Decision rule.** PGlite if it meets `EXPLAIN ANALYZE` richness and lands within ~2× the
payload target with lazy loading. Otherwise SQLite, and we consciously lower the curriculum
ceiling and document that in the scope.

**Deliverable.** Benchmark table with real measured numbers, licence confirmation, recommendation.

---

### `RQ-02` — Real intermediate row sets `MVP-BLOCKING`

**Question.** Can we display the genuine rows entering and leaving each pipeline stage (FR-302)
without misrepresenting what the engine did (`R3`)?

**Why it matters.** This is the MVP's differentiator and it is load-bearing for journeys J1,
J2 and J3. If the answer is no, the headline feature changes shape.

**Approaches to test**

| # | Approach | Gives real rows? | Honesty risk |
|---|---|---|---|
| A | Decompose the query; execute derived sub-queries per stage | **Yes** | Stages are *our* logical decomposition, not the engine's plan. Must be labelled. |
| B | Read `EXPLAIN ANALYZE` plan tree + per-node actual row *counts* | Counts only, no rows | **None** — it is literally the engine's output |
| C | Hybrid: B as the truth, A as the teaching layer, both labelled | Yes, with provenance | Low, if labelling is unmissable |
| D | Instrument or patch the engine to emit real intermediate rows | Yes, perfectly | Very high effort; likely infeasible in WASM |

**Expected outcome.** C. Approach A alone is dishonest if unlabelled; B alone is honest but
pedagogically thin for a beginner; together they teach something strictly better than either —
"what you asked for" versus "what the database chose to do".

**Method.** Prototype A on ~20 representative queries of rising complexity. Record where
decomposition diverges from the real plan, and where it fails entirely (correlated subqueries,
optimiser-merged CTEs, pushed-down predicates). Define the refusal boundary for FR-315.

**Decision rule.** If A works on the common curriculum shapes with honest labelling, ship C.
If divergence is unpredictable or frequently misleading, **ship B only and drop the derived
pipeline.** Honesty outranks the feature (document 04 priority ordering).

---

### `RQ-04` — SQL parsing and decomposition `MVP-BLOCKING`

**Question.** What parses learner SQL into a structure we can decompose, validate and visualise?

**Why it matters.** Prerequisite for `RQ-02`, for schema-aware autocomplete, and for stage
identification. A weak parser silently caps the whole visualisation feature.

**Candidates.** `libpg_query` compiled to WASM (the real PostgreSQL grammar — highest
fidelity); `pgsql-ast-parser`; `node-sql-parser`; the engine's own parser if reachable through
PGlite.

**Evaluation criteria.** Dialect fidelity against our target engine; coverage of CTEs,
recursive CTEs, window functions and subqueries; error position reporting for FR-206; bundle
size; licence; maintenance status.

**Decision rule.** Strongly prefer the real PostgreSQL grammar if it is obtainable at
acceptable size — a hand-rolled or approximate parser will diverge from the engine, and
divergence here produces exactly the dishonesty `R3` warns about.

---

### `RQ-07` — Content authoring format `MVP-BLOCKING`

**Question.** In what format is curriculum content authored so that a lesson can be added
without touching application code (FR-410)?

**Why it matters.** This is the mitigation for `R6`, the risk most likely to kill the project.
It also determines whether persona P6 can ever contribute.

**Must express.** Objectives, prerequisites, prose with inline executable queries, starting
schema/dataset reference, exercise with expected result set, validation rules (including
order-insensitivity), progressive hints, edge cases, and visualisation hints.

**Candidates.** Markdown with structured frontmatter plus custom blocks; MDX; YAML/JSON lesson
files with separate prose; a small purpose-built schema.

**Decision rule.** Favour the most boring format a non-programmer can edit in a text editor
and that a schema can validate in CI. Authoring ergonomics beat expressive power here —
`XL`-scale content only gets written if writing it is pleasant.

---

## High-priority questions

### `RQ-03` — Editor component
Monaco (VS Code's editor — powerful, large, weaker mobile/accessibility story) vs CodeMirror 6
(smaller, strong accessibility and mobile, good SQL support). Criteria: bundle size, SQL
highlighting and schema-aware completion, keyboard accessibility (NFR-402), screen-reader
behaviour, mobile usability, licence. **Expected recommendation: CodeMirror 6**, on size and
accessibility — but to be measured, not assumed.

### `RQ-05` — Persistence
How the learner's database (FR-107) and progress (FR-502) survive across sessions. Candidates:
IndexedDB (engine-native persistence where offered), OPFS, export/import files. Must establish
real browser storage quotas, Safari's eviction behaviour, and what happens when quota is
exceeded mid-lesson. Decision also determines whether accounts are ever needed.

### `RQ-10` — Persona and critical-path validation
Addresses `R11`. Moderated sessions with ~5 learners matching P1 and ~3 matching P3. **Test J1
specifically: can a true beginner reach an understood filtering query in 10 minutes with no
help?** Watch for where they stall, and whether the pipeline view produces understanding or
confusion. Cheapest, highest-value research in Phase 1 — and the only item here that tests
whether the product idea is actually correct.

---

## Medium-priority questions

### `RQ-06` — Accessible equivalent for visualisation
Addresses `R8`. Is a semantic, navigable table of each stage's row data a genuine equivalent to
the animated pipeline (FR-317, NFR-406)? Must be validated **with a screen-reader user**, not
by us reasoning about it. If no honest equivalent exists, we state the limitation plainly
rather than claiming AA.

### `RQ-09` — Measurement vs privacy
Addresses `R13`. Choose explicitly: (a) opt-in aggregate, no query content, self-hosted; (b) no
telemetry, rely on moderated testing, revise document 01 §8 metrics; (c) local-only metrics the
learner can see and voluntarily share. **Quiet collection is not an option.**

### `RQ-12` — Frontend stack
Deliberately late. The stack should follow from the engine, editor, parser and visualisation
decisions, not precede them. Criteria: static-deployability (FR-603), bundle control, WASM
integration, rendering performance for the visualisation, accessibility, longevity, and the
owner's existing familiarity — a stack the sole maintainer already knows is worth real points
against `R10`.

---

## Early-but-deferred questions

These gate post-MVP modules. Researched in Phase 1 anyway, because the answers shape
architecture now and because a bad surprise here is better found early.

### `RQ-08` — Judge0 licence, cost and security *(gates M02)*
Confirm the licence (understood to be GPL-3.0) and its obligations for self-hosting **versus**
distribution. Establish real minimum server specs and monthly cost for a modest concurrent
load. Establish what isolation it provides by default and what must be added (containers,
gVisor, seccomp, cgroups, network egress blocking). Evaluate browser-side alternatives
(Pyodide, QuickJS-WASM) that would preserve the MVP's zero-cost, zero-sandbox advantage and
might cover M01 outright. Addresses `R4`, `R7`, `R9`.

### `RQ-11` — System B feasibility *(gates M03 System B)*
Addresses `R1`, the critical risk. **Scoped deliberately to one language — Python.** Can we
capture a faithful step-level trace (lines, variables, calls, recursion, mutations) via
`sys.settrace` or an equivalent, normalise it to an event model, and reconstruct a navigable
timeline? Measure trace volume for a realistic DSA solution, and whether backward navigation
is tractable. **Explicitly out of scope: C, C++, Rust, Go.** Output is a go/no-go for *one*
language, plus an honest statement of what will never be supported.

### `RQ-13` — Python Tutor reuse
Confirm the actual licence and terms (**must not be assumed permissive**), and assess whether
it is reusable as a dependency, a fork, or only as an architectural reference. Informs `RQ-11`.

---

## Register discipline

- Answers are recorded **here**, against the `RQ-` id, with evidence and date.
- An answer that contradicts a Phase 0 decision produces a **new ADR superseding the old one** —
  originals are never silently edited.
- A question closed without evidence is not closed.
- New unknowns found during Phase 1 are added here rather than carried in someone's head.
