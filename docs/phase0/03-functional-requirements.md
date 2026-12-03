# 03 — Functional Requirements Specification

Phase 0 · Odyssey · 2026-12-03

MVP requirements (`FR-1xx` – `FR-6xx`) are specified to implementable detail.
Post-MVP modules (`FR-7xx`+) are stated at epic level only — specifying them now would be
inventing detail that Phase 1 research will invalidate.

Every requirement is testable. Where one is not yet testable, it is `[OPEN]` with an owning
research question.

---

## Part A — MVP (v0.1, SQL Mastery Studio)

### FR-1xx · Execution engine

| ID | Requirement | Status |
|---|---|---|
| FR-101 | The system shall execute learner-authored SQL against a **real relational engine**, never a simulation or a lookup of precomputed results. | `[CONFIRMED]` |
| FR-102 | The engine shall run **client-side in WebAssembly**, requiring no server-side execution and no installation by the learner. | `[CONFIRMED]` |
| FR-103 | The engine shall be PostgreSQL-compatible via PGlite. | `[RECOMMENDED]` `RQ-01` |
| FR-104 | The system shall return the engine's **real** result set, row count and measured execution time. | `[CONFIRMED]` |
| FR-105 | The system shall return the engine's **real** query plan via `EXPLAIN`, and real execution metrics via `EXPLAIN ANALYZE`. | `[CONFIRMED]` `RQ-01` |
| FR-106 | The system shall support DDL (`CREATE`/`ALTER`/`DROP`), DML (`INSERT`/`UPDATE`/`DELETE`) and transactions (`BEGIN`/`COMMIT`/`ROLLBACK`). | `[CONFIRMED]` |
| FR-107 | The system shall persist each learner's database between sessions. | `[RECOMMENDED]` `RQ-05` |
| FR-108 | The system shall restore any exercise database to a clean, known state on demand, in one action. | `[CONFIRMED]` |
| FR-109 | The system shall enforce a query timeout and surface a clear message rather than hanging the browser tab. | `[CONFIRMED]` |
| FR-110 | The system shall report engine identity and version to the learner, so that dialect behaviour is never ambiguous. | `[CONFIRMED]` |
| FR-111 | The system shall remain functional with no network connection once loaded. | `[RECOMMENDED]` |

`[CONSTRAINT]` A single-user client-side engine cannot produce genuine lock contention between
concurrent sessions. Transaction and isolation lessons must therefore either use the engine's
real single-session transactional behaviour, or be clearly labelled as modelled. **Teaching
deadlocks as if two real clients were competing would violate rule 1.** See `FR-312`.

### FR-2xx · SQL workspace

| ID | Requirement | Status |
|---|---|---|
| FR-201 | The workspace shall provide a SQL editor with syntax highlighting. | `[CONFIRMED]` |
| FR-202 | The editor shall offer autocomplete for SQL keywords and for the **live schema's** table and column names. | `[RECOMMENDED]` `RQ-03` |
| FR-203 | The workspace shall provide a schema browser listing tables, columns, data types, primary keys, foreign keys and indexes, read from the live database. | `[CONFIRMED]` |
| FR-204 | The learner shall be able to preview a table's contents without writing a query. | `[CONFIRMED]` |
| FR-205 | Results shall display in a grid with column headers, types, row count, execution time and null values made visually distinct from empty strings. | `[CONFIRMED]` |
| FR-206 | On error, the system shall display a **plain-English explanation** above the engine's verbatim error, including position where available. | `[CONFIRMED]` |
| FR-207 | The system shall never suppress or rewrite the engine's original error text. | `[CONFIRMED]` |
| FR-208 | The workspace shall keep a per-learner query history, re-runnable in one action. | `[CONFIRMED]` |
| FR-209 | The workspace shall execute multi-statement scripts, reporting per-statement outcome. | `[RECOMMENDED]` |
| FR-210 | The workspace shall be fully keyboard operable, including execute, and shall not trap focus in the editor. | `[CONFIRMED]` |
| FR-211 | The workspace shall present editor, schema, results and visualisation in a **synchronised split layout**, not as separate pages. | `[CONFIRMED]` |
| FR-212 | The learner shall be able to compare two queries' results and plans side by side. | `[OPTIONAL]` v0.2 |

### FR-3xx · Visual execution — the differentiator

| ID | Requirement | Status |
|---|---|---|
| FR-301 | The system shall visualise query resolution as an ordered pipeline of stages (source → filter → join → group → aggregate → having → project → sort → limit), showing only the stages the query actually contains. | `[CONFIRMED]` |
| FR-302 | Each stage shall display the **real rows** entering and leaving it. | `[OPEN]` `RQ-02` — **MVP-blocking** |
| FR-303 | The system shall render the engine's **real physical plan** as a tree, annotated with actual row counts and timings from `EXPLAIN ANALYZE`. | `[CONFIRMED]` |
| FR-304 | The system shall label the logical pipeline and the physical plan as **distinct things**, and shall state that the logical pipeline is a teaching decomposition which the optimiser is free to reorder. | `[CONFIRMED]` — **integrity requirement** |
| FR-305 | Where the derived logical pipeline and the engine's real plan disagree in a way that would mislead, the system shall surface the discrepancy rather than hide it. | `[CONFIRMED]` |
| FR-306 | Join stages shall show which rows matched, which did not, and row multiplication (fan-out) where it occurs. | `[CONFIRMED]` |
| FR-307 | `GROUP BY` stages shall show the rows entering each group and the aggregate value produced. | `[CONFIRMED]` |
| FR-308 | `HAVING` stages shall show which groups were eliminated. | `[CONFIRMED]` |
| FR-309 | Subqueries and CTEs shall be visualised as nested or upstream pipelines. | `[CONFIRMED]` |
| FR-310 | Window-function stages shall show partitioning, ordering within partition, and the per-row computed value. | `[CONFIRMED]` |
| FR-311 | Index usage shall be shown from the real plan, including whether an index was used and the measured effect of adding or removing it. | `[CONFIRMED]` |
| FR-312 | Transaction lessons shall visualise commit and rollback using the engine's real behaviour. Any lock or concurrency scenario that the single-session engine cannot genuinely produce shall be labelled **"modelled"** and visually distinguished. | `[CONFIRMED]` |
| FR-313 | The visualisation shall provide step forward, step backward, restart and direct stage selection. | `[CONFIRMED]` |
| FR-314 | The visualisation shall operate on the learner's own arbitrary query, not only on curriculum queries. | `[CONFIRMED]` |
| FR-315 | Where a query is too complex to decompose reliably, the system shall say so and fall back to the real physical plan, rather than render a guess. | `[CONFIRMED]` |
| FR-316 | Visualisations shall remain legible when projected (large type, high contrast, no reliance on colour alone). | `[CONFIRMED]` |
| FR-317 | Visualisation state shall be inspectable as the underlying data (a table of rows per stage), so a learner using a screen reader is not excluded from the core value. | `[RECOMMENDED]` `RQ-06` |

### FR-4xx · Curriculum & content

| ID | Requirement | Status |
|---|---|---|
| FR-401 | The curriculum shall cover: database fundamentals; tables/rows/columns; data types; keys; `SELECT`; `WHERE`; `ORDER BY`; `LIMIT`; `DISTINCT`; `INSERT`/`UPDATE`/`DELETE`; aggregates; `GROUP BY`; `HAVING`; all join types; subqueries; CTEs; recursive CTEs; window functions; indexes; query optimisation; transactions; ACID; isolation levels; locks and deadlocks; normalisation; views; triggers; stored procedures; execution plans; database design. | `[CONFIRMED]` |
| FR-402 | Each learning unit shall declare learning objectives, prerequisites, explanation, worked example, an interactive element, an exercise, and explicit completion criteria. | `[CONFIRMED]` |
| FR-403 | Each unit shall define a technical term before using it. | `[CONFIRMED]` |
| FR-404 | Each exercise shall be validated by executing the learner's query and comparing the **real result set** against the expected result, not by string-matching the query text. | `[CONFIRMED]` |
| FR-405 | Exercise validation shall be order-insensitive unless the exercise is explicitly about ordering. | `[CONFIRMED]` |
| FR-406 | The system shall provide at least three populated real-world practice databases (e-commerce, food delivery, employees). | `[RECOMMENDED]` |
| FR-407 | Hints shall be progressive — a nudge before an answer — and hint usage shall be recorded. | `[CONFIRMED]` |
| FR-408 | Every lesson, exercise and dataset shall be addressable by a direct, shareable URL. | `[CONFIRMED]` (J3, J4) |
| FR-409 | No lesson shall be gated behind completion of another; prerequisites shall be advisory, not enforced. | `[CONFIRMED]` (J3) |
| FR-410 | Curriculum content shall be authored as **data/content files, not code**, so a contributor can add a lesson without modifying the application. | `[CONFIRMED]` `RQ-07` (J5) |
| FR-411 | Each unit shall offer predict-the-output and find-the-bug exercise types, not only write-a-query. | `[RECOMMENDED]` |
| FR-412 | Content shall link to authoritative external documentation where it exists, without replacing the internal experience. | `[RECOMMENDED]` |

### FR-5xx · Learning engine (MVP subset only)

`[CONSTRAINT]` Deliberately minimal. A full learning engine built for eight modules before
one module exists is speculative architecture. Built only to the MVP's genuine need.

| ID | Requirement | Status |
|---|---|---|
| FR-501 | The system shall record per learner: units viewed, exercises attempted, exercises passed, attempts per exercise, hints used, and timestamps. | `[CONFIRMED]` |
| FR-502 | Progress shall be stored locally and work **without an account**. | `[RECOMMENDED]` `RQ-05` |
| FR-503 | The system shall **not** mark a concept mastered on the basis of a unit being opened or an animation being watched. | `[CONFIRMED]` — rule 4 |
| FR-504 | Mastery shall require passing an independent assessment containing at least one item the learner has not previously seen. | `[CONFIRMED]` |
| FR-505 | The system shall surface weak areas, derived from real attempt and failure data. | `[RECOMMENDED]` |
| FR-506 | The learner shall be able to export their full learning history in an open format. | `[CONFIRMED]` |
| FR-507 | Recommendation logic shall be transparent, locally computed and explainable; no paid AI service. | `[CONFIRMED]` — rule 10 |
| FR-508 | Accounts, if later added, shall be optional and additive; no feature shall become account-only. | `[CONFIRMED]` |
| FR-509 | Streaks, badges, leaderboards. | `[OUT OF SCOPE]` v0.1 |

### FR-6xx · Platform & operations

| ID | Requirement | Status |
|---|---|---|
| FR-601 | The application shall be self-hostable from the repository with one documented command. | `[CONFIRMED]` |
| FR-602 | The application shall require no mandatory third-party paid service to run. | `[CONFIRMED]` |
| FR-603 | The application shall function as a static deployment for the MVP (no application server required). | `[RECOMMENDED]` |
| FR-604 | The application shall state its real infrastructure cost in its documentation. | `[CONFIRMED]` |
| FR-605 | All third-party dependencies shall be recorded in a dependency register with licence, version and maintenance status. | `[CONFIRMED]` |
| FR-606 | Errors shall be logged in a structured form for diagnosis without capturing learner query content by default. | `[RECOMMENDED]` |
| FR-607 | The application shall degrade with an explanatory message, not a blank screen, where WebAssembly or required storage is unavailable. | `[CONFIRMED]` |

---

## Part B — Post-MVP modules (epic level only)

Intentionally unelaborated. Each becomes a full specification at the start of its own cycle,
after the research questions gating it have been answered.

| ID | Module | Epic-level requirement | Gated by |
|---|---|---|---|
| FR-701 | M01 Foundations | Teach programming from zero with executed code and visualised memory, assuming no prior terminology. | Language execution choice |
| FR-702 | M02 Languages | Real compilation/interpretation for 12 languages in an isolated sandbox, with per-language curriculum and comparison tools. | `RQ-08` licence + cost + security. **Highest-cost module.** |
| FR-703 | M03 DSA — System A | A problem-specific, hand-authored curated animation per supported problem, matched to the actual algorithm and data structure. | Authoring format + content cost (`R6`) |
| FR-704 | M03 DSA — System B | Visualise the **learner's own actual code execution** — real lines, variables, calls, recursion, mutations — never substituting the curated animation. | `RQ-11`. **Research-grade; see `R1`.** |
| FR-705 | M05 LLD | Interactive UML/class design studio with object-interaction execution and diagram↔code consistency. | Diagram/codegen research |
| FR-706 | M06 HLD | Progressive architecture curriculum with case studies and explicit trade-off analysis. | None — content-bound, lowest risk |
| FR-707 | M07 Simulation Lab | Drag-and-drop architecture canvas with a discrete-event simulation engine modelling traffic, latency, failure and recovery; all outputs labelled as modelled with assumptions stated. | Simulation engine research |
| FR-708 | M08 CS Fundamentals | OS, DBMS, networks, architecture, concurrency, Git, HTTP, security, testing, CI/CD with interactive examples. | None — content-bound |
| FR-709 | MX Learning engine (full) | Paths, knowledge graph, spaced repetition, mock interviews, cross-module analytics. | Should follow ≥3 modules, not precede them |

---

## Traceability

| Journey | Requirements it depends on |
|---|---|
| J1 First understood query | FR-101/102/104, 201, 205, 206, 301, 302, 402, 403 |
| J2 Wrong query as lesson | FR-104, 205, 302, 306, 314, 404 |
| J3 Impatient expert | FR-303, 310, 311, 408, 409, 502 |
| J4 Classroom | FR-108, 316, 408, 502 |
| J5 Self-hosting | FR-410, 601, 603, 605 |

**FR-302 is load-bearing for three of the five MVP journeys and is `[OPEN]`.** It is therefore
the single highest-priority Phase 1 research question (`RQ-02`).
