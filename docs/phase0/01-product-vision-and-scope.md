# 01 — Product Vision & Scope

Phase 0 · Odyssey · 2026-12-03

---

## 1. Product identity

| | |
|---|---|
| **Name** | Odyssey `[CONFIRMED]` |
| **Category** | Interactive software engineering education platform |
| **Core loop** | LEARN → VISUALIZE → UNDERSTAND → EXPERIMENT → BUILD → EXECUTE → DEBUG → MASTER |
| **Operating model** | Free to the learner, open-source, self-hostable `[CONFIRMED]` |
| **MVP anchor** | Module 04 — SQL Mastery Studio `[CONFIRMED]` |

The name was chosen because the product's shape is a *journey*: a learner enters without
programming knowledge and leaves able to reason about distributed systems. No single-point
name (a foundation, a summit) describes a path. Odyssey does.

---

## 2. The problem we are actually solving

Existing platforms teach programming through four mechanisms: written tutorials, recorded
video, coding questions with hidden test cases, and multiple-choice quizzes. All four share
one defect — **the learner never sees what the machine actually did.**

The consequence is a specific and very common failure mode: people who can pass a quiz on
`JOIN` syntax but cannot predict what a `LEFT JOIN` returns when the right table has
duplicate keys. They have memorised a shape without building a mental model of the machine.
When the shape stops matching the problem, they are stuck, and they cannot debug because
debugging *is* reasoning about actual execution.

Odyssey's bet: **if you can watch the real machine do the real work, step by step, with your
own inputs, you build the mental model instead of memorising the shape.**

This is why "real execution, never faked" is rule #1 and not a nice-to-have. A fabricated
animation teaches the shape again — it is a video with extra steps. The entire value of the
product is that what you see is what actually happened.

### What makes this different from the obvious comparisons

| Product | What it does well | What Odyssey adds |
|---|---|---|
| LeetCode / HackerRank | Problem volume, judging | Shows *why* a solution behaves as it does; visualises the learner's own wrong code |
| Python Tutor | Genuine step-through visualisation | Curriculum, assessment, progression, SQL, design modules |
| Compiler Explorer | Real compilers, real output | Pedagogy — it is a tool for experts, not a teacher |
| DB Fiddle / SQLZoo | Real query execution | Visual execution of the query pipeline, and a structured curriculum |
| Khan Academy / Coursera | Structured pedagogy, progression | Real engines, real execution, real experimentation |
| draw.io / Excalidraw | Diagramming | Simulation — architectures that actually run traffic and fail |

No existing product combines genuine execution with genuine pedagogy. That gap is the
product thesis.

---

## 3. Product principles

Carried from the brief, with our commentary on which ones are load-bearing.

| # | Principle | Status | Note |
|---|---|---|---|
| 1 | Visual learning is fundamental, not decoration | `[CONFIRMED]` | Load-bearing. This is the differentiator. |
| 2 | Every important concept has an interactive experience | `[CONFIRMED]` | Scope driver — "important" must be curated, or content cost explodes (see `R6`) |
| 3 | Real code execution is supported | `[CONFIRMED]` | Load-bearing |
| 4 | Actual execution and educational animation are distinguished | `[CONFIRMED]` | Load-bearing. The product's integrity rests on this. |
| 5 | Users can experiment with their own code | `[CONFIRMED]` | |
| 6 | Incorrect implementations are educational opportunities | `[CONFIRMED]` | Strong differentiator; most platforms only reward correctness |
| 7 | Multiple programming languages supported | `[CONFIRMED]` long-term | Explicitly **not** in MVP |
| 8 | The complete educational experience is free | `[CONFIRMED]` | Free *to the learner*. See §7 on cost honesty. |
| 9 | Prefer open-source and self-hosted infrastructure | `[CONFIRMED]` | |
| 10 | No mandatory paid AI or compiler APIs | `[CONFIRMED]` | |
| 11 | No artificial premium-only restrictions | `[CONFIRMED]` | |
| 12 | Built for maintainability, extensibility, security, scale | `[CONFIRMED]` | Tempered by `R10` — this is a one-person project today |

---

## 4. Full module inventory

All eight modules remain the product vision. Only M04 is in the MVP.

| ID | Module | MVP? | Build complexity | Primary risk |
|---|---|---|---|---|
| **M01** | Programming Foundations | No — v0.3 | Medium | Content authoring volume |
| **M02** | Programming Language Academy (12 languages) | No — v0.5+ | **Very high** | Sandboxing cost + security |
| **M03** | DSA Mastery Studio (dual visualisation) | No — v0.4 | **Very high** | System B is research-grade (`R1`) |
| **M04** | **SQL Mastery Studio** | **YES — v0.1** | Medium–high | Pipeline-vs-plan honesty (`R3`) |
| **M05** | LLD Academy (OOP, patterns, UML studio) | No — v0.6 | High | Diagram↔code consistency |
| **M06** | HLD Academy | No — v0.7 | Medium | Mostly content, low technical risk |
| **M07** | System Design Simulation Lab | No — v0.8 | **Very high** | Simulation fidelity and honest labelling |
| **M08** | CS Fundamentals (OS, DBMS, networks, Git) | No — v0.9 | Medium | Content volume |
| **MX** | Unified Learning Engine (progress, assessment, paths) | **Partial — v0.1** | Medium | Must not be over-built before it has 8 consumers |

### Why this order

Not by appeal, but by **dependency and risk**. M04 first because it is the only module that
delivers the full product promise — real engine, real execution, real visualisation — with no
server-side sandbox and no unsolved research problem. M02 and M03's System B are deferred
because they are where the project could stall for months; they get spike-tested long before
they get built. M06 is cheap but deferred because a content-only module does not prove the
product thesis. Full reasoning: [`05-feature-inventory-and-dependencies.md`](05-feature-inventory-and-dependencies.md) §2.

---

## 5. MVP scope — v0.1, SQL Mastery Studio

**MVP goal:** a learner who has never written SQL can reach confident competence with joins,
grouping, subqueries and window functions, having executed every single query themselves
against a real PostgreSQL database, and having *seen* how each query was resolved.

### In scope `[CONFIRMED]` unless noted

**Execution core**
- A real relational engine running client-side in WebAssembly `[CONFIRMED]`
- PostgreSQL via PGlite as the primary engine `[RECOMMENDED]` — pending `RQ-01`
- Real `EXPLAIN` / `EXPLAIN ANALYZE` plan retrieval `[CONFIRMED]`
- Per-learner database persistence across sessions `[RECOMMENDED]` (IndexedDB) — `RQ-05`
- Database reset / restore-to-clean for every exercise `[CONFIRMED]`

**SQL workspace**
- Query editor with SQL syntax highlighting `[CONFIRMED]`
- Schema-aware autocomplete `[RECOMMENDED]` — `RQ-03`
- Schema browser (tables, columns, types, keys, indexes) `[CONFIRMED]`
- Result grid with row counts and execution time `[CONFIRMED]`
- Plain-English error explanation layered over raw engine errors `[CONFIRMED]`
- Query history, per learner `[CONFIRMED]`
- Multi-statement scripts `[RECOMMENDED]`

**Visual execution** — the differentiator
- Logical pipeline visualisation: scan → filter → join → group → aggregate → having → sort → limit `[CONFIRMED]`
- Real intermediate row sets at each stage `[OPEN]` — **this is the MVP's hardest problem**, see `RQ-02` and `R3`
- Real physical plan tree from the engine, with actual row counts and timings `[CONFIRMED]`
- Explicit, unmissable labelling of *logical pipeline* vs *physical plan* `[CONFIRMED]`
- Join visualisation showing which rows matched and which did not `[CONFIRMED]`
- `GROUP BY` visualisation showing rows entering each group and the resulting aggregate `[CONFIRMED]`
- Stage-by-stage playback controls (step forward/back, restart) `[CONFIRMED]`

**Curriculum** — fundamentals through window functions, transactions, indexes and normalisation
- Structured lessons with objectives, prerequisites, worked examples `[CONFIRMED]`
- Executable exercise per lesson, validated against real result sets `[CONFIRMED]`
- 3 real-world practice databases for the MVP `[RECOMMENDED]` — e-commerce, food delivery, employees
- Assessment that establishes mastery independent of lesson completion `[CONFIRMED]`

**Platform minimum**
- Local-first learner progress; account optional `[RECOMMENDED]` — `RQ-05`
- Design system sufficient for the SQL workspace only `[CONFIRMED]`
- Keyboard-navigable, WCAG 2.1 AA for non-canvas UI `[CONFIRMED]`
- Self-host in one documented command `[CONFIRMED]`

### Explicitly NOT in the MVP `[OUT OF SCOPE]`

Each of these is a real part of the vision, deferred on purpose. Listed so that "not built
yet" is never mistaken for "forgotten".

| Excluded from v0.1 | Why |
|---|---|
| All 11 non-SQL languages, Judge0, any server-side sandbox | Needs hosted infrastructure + container isolation. Cost and security risk with no MVP payoff. |
| DSA problems and both DSA visualisation systems | M03. System B is unsolved (`R1`). |
| LLD / UML studio, HLD content, simulation lab | M05–M07. No dependency on them to prove the thesis. |
| Multiple SQL engines (SQLite *and* Postgres) | One engine, done correctly. Second engine is `[OPTIONAL]` v0.2. |
| Accounts, social features, leaderboards, streaks, achievements | Gamification without a product is decoration. |
| Mobile-native apps | Responsive web only. |
| AI tutor / LLM hints | Rule 10 forbids mandatory paid AI. An `[OPTIONAL]` self-hosted model is a post-MVP question. |
| Import/export of arbitrary user databases | `[OPTIONAL]` v0.2 — file-size and safety questions unresolved. |
| Collaborative / multiplayer editing | No evidence of need at this stage. |

---

## 6. Requirement classification summary

As the brief required, these are kept distinct rather than blended into one wish-list.

**Confirmed requirements** — the name Odyssey; MVP-first scoping; SQL Studio as anchor;
real execution never faked; the labelling honesty rules; free to learner; self-hostable;
no mandatory paid API; mastery proven by assessment rather than page views.

**Recommended requirements** — PGlite as primary engine; IndexedDB local-first persistence;
three practice databases; account-optional; CodeMirror or Monaco for the editor; query-decomposition
approach to intermediate row sets.

**Optional enhancements** — second SQL engine; database import/export; AI hinting; gamification;
collaborative editing; mobile apps; multi-dialect comparison.

**Open questions** — nine, all registered in document 07, four of them MVP-blocking.

**Technical constraints** — WASM payload size affects first load; browser storage quotas bound
database size; client-side engines cannot model true multi-user concurrency, which limits how
far transaction/locking lessons can go honestly; `EXPLAIN ANALYZE` reflects the WASM build's
performance, not a production server's.

**Out of scope** — as tabulated in §5.

---

## 7. The cost and "free" position

The brief requires the product be completely free. We commit to that **for the learner** and
state the rest plainly, because claiming zero cost would be the first dishonest thing in a
product whose entire premise is honesty.

| Phase | Real infrastructure cost | Why |
|---|---|---|
| MVP (v0.1) | **≈ $0–5 / month** | PGlite runs in the learner's browser. No execution server exists. Needs only static hosting + bandwidth. |
| v0.2–v0.4 | Low | Still client-side; cost is bandwidth and optional progress-sync storage |
| v0.5+ (M02 languages) | **Materially non-zero** | Judge0-class workers need real CPU, memory limits and container isolation. This is where hosting stops being free. |

This is a genuine, and pleasant, strategic consequence of choosing SQL as the anchor: the MVP
is almost free to operate *and* delivers real execution. The expensive, risky infrastructure is
deferred until the product has proven it deserves to exist.

**Licensing note to carry into Phase 1:** Judge0 is GPL-3.0. Self-hosting it is unproblematic,
but bundling or distributing it imposes copyleft obligations that must be understood *before*
M02 is designed, not after. Tracked as `RQ-08`.

---

## 8. Measurable success criteria

Vanity metrics (signups, page views) are excluded deliberately — they measure traffic, not learning.

| Goal | Metric | v0.1 target |
|---|---|---|
| Learners actually execute | Median queries executed per active learner per session | ≥ 8 |
| Visualisation earns its cost | Share of executions where the learner opens the pipeline view | ≥ 40% |
| Learning is real | Share of learners passing assessment on first independent attempt | 50–75% (below = too hard; above = too easy) |
| Concepts land | Learners completing the joins module who correctly predict `LEFT JOIN` duplicate-key behaviour | ≥ 70% |
| Errors teach | Share of failed queries followed by a successful one in the same session | ≥ 60% |
| Honesty holds | Visualised stages contradicted by the engine's real plan | **0 tolerated** |
| Self-hosting works | Time for a stranger to self-host from the README | ≤ 15 minutes |
| It is genuinely free | Mandatory paid dependencies | 0 |

`[CONSTRAINT]` The first six require analytics we have not designed, and analytics on a
privacy-respecting local-first product is itself an open question. Tracked as `RQ-09`.

---

## 9. What would make us abandon or pivot

Stated in advance, so the decision is evidence-driven rather than sunk-cost-driven.

- **Pivot the engine** if Phase 1 shows PGlite cannot deliver usable `EXPLAIN ANALYZE` or
  acceptable load size → fall back to sql.js/SQLite and accept a reduced curriculum ceiling.
- **Pivot the visualisation** if `RQ-02` proves real intermediate row sets cannot be obtained
  without misrepresenting the engine → ship the honest physical plan tree only, and drop the
  derived-pipeline feature rather than fake it. The product survives this; its integrity would not survive the alternative.
- **Abandon M02 as specified** if sandboxing cost or risk is unacceptable for a solo maintainer
  → support browser-executable languages only (JS, TS, Python via Pyodide) and say so openly.
- **Abandon M03 System B as specified** if spikes confirm it is research-grade → restrict it to
  1–2 languages, permanently, and never claim 12.
