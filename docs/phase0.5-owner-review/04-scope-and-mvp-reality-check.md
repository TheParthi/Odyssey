# 04 — Product Scope and MVP Reality Check

Owner review · Odyssey · 2026-12-04

Three scopes are defined below, deliberately kept apart because Phase 0.5 keeps them apart in
principle and blurs them in practice: the full vision appears in ten module specifications, and
the committed scope appears in one roadmap table, with the same confident tone applied to both.

---

## 1. The three scopes

| | **Scope A — Full vision** | **Scope B — Initial MVP (v0.1)** | **Scope C — Immediate implementation scope** |
|---|---|---|---|
| **What it is** | Everything Phase 0.5 describes | The SQL Mastery Studio as Phase 0.5 specifies it | What should actually be built first |
| **Modules** | 10 modules + 3 cross-cutting subsystems + 1 mode | 1 module (M04 SQL) | Part of 1 module |
| **Content** | Thousands of units across 12 languages, DSA, SQL, LLD, HLD, simulation, CS theory, practice, projects | ~30 units: fundamentals → joins → grouping → subqueries → window functions → transactions → indexes | **~12 units: fundamentals → joins → grouping. Stop there.** |
| **Execution** | 5 domain engines; some requiring servers, containers, real deployment | 1 engine: Postgres or SQLite compiled to WebAssembly, running in the browser | Same 1 engine |
| **Effort** | 35–55× the MVP — a figure with no derivation (see §3) | 100–200 hours of content authoring plus the application | Roughly 40–80 hours of content plus the application |
| **Time** | "Plausibly 4–7 years, or never without contributors" (Doc 10 §7) | 8–14 months from today (Doc 10 §7) | **Materially less — the content half roughly halves** |
| **Status** | Vision. Not committed. | Committed. | **Recommended as the real commitment** |
| **Proves what** | A complete alternative to how software engineering is taught | That genuine in-browser execution with honest visualisation teaches SQL better than reading does | **The same thing. The thesis does not need window functions.** |

### Scope A — the full vision

Ten modules: Programming Foundations · Language Mastery (12 languages) · DSA Visualiser ·
SQL Mastery Studio · Low-Level Design · High-Level Design · System Design Simulation · CS
Fundamentals · Engineering Practice (proposed, `OD-01`) · Project Engineering Lab (proposed,
`OD-02`). Plus the content platform, the competency and progress subsystem, and the
accessibility/reproducibility layer, plus an Interview & Career mode spanning all of them.

This is a reasonable destination and an unreasonable plan. It is correctly labelled as a vision
in Doc 10, and the labelling is the only thing standing between it and `R2` (scope collapse).

### Scope B — the initial MVP as currently committed

One module, real Postgres or SQLite in the browser, ~30 content units through window functions,
transactions and indexes, with the execution timeline, query-plan view, prediction locking,
competency levels L1–L5, and — if `OD-05` passes — provenance tags, the written contracts and a
low-bandwidth mode.

This is a *good* MVP. My concern is not that it is wrong but that it is **larger than its own
purpose requires**, and that its content half is the part most likely to stall.

### Scope C — the immediate implementation scope (recommended)

Everything in Scope B **except** the curriculum beyond grouping. Concretely:

- The application: editor, execution, results, error display, timeline, provenance labels,
  progress storage, export.
- **~12 content units**: `SELECT` · filtering · ordering · `NULL` behaviour · one-table
  aggregation · `GROUP BY` · `HAVING` · inner joins · left joins · the duplicate-row trap ·
  joins plus grouping together · one diagnostic unit per cluster.
- L1–L5 assessment on those 12 units only.
- Everything else — subqueries, CTEs, window functions, transactions, indexes, query plans as a
  *taught* topic — moves to v0.15, authored **after** the first learners have used the first 12.

**Why stop at grouping.** The product's claim is that seeing real execution produces
understanding that reading cannot. The cleanest possible test of that claim is the duplicate-row
join: a learner who can predict, before running it, that joining on a non-unique key multiplies
rows — and can say why — has learned something that reading reliably fails to teach. That is
reachable in 12 units. Window functions are more content, not more proof. If the thesis fails at
unit 12, authoring units 13–30 first will have been pure waste; if it succeeds, the next 18 units
are easier to author because real learner behaviour will shape them.

---

## 2. The smallest credible MVP

**One sentence:** a browser page that runs real SQL against one small database, shows what the
engine actually did, requires a locked prediction before each execution, and teaches twelve units
ending in the duplicate-row join — nothing else.

**What makes it credible rather than a toy:**

1. The execution is genuinely real. This is the only non-negotiable.
2. Provenance is visible, so nothing is presented as more certain than it is.
3. Prediction is locked before execution, which is what makes understanding measurable rather
   than asserted.
4. The twelve units reach a genuinely hard idea, not just syntax.
5. Progress is exportable, so a learner cannot silently lose it.

**What can be removed without damaging credibility:** the query-plan view as a *taught topic*
(keep it as an inspector), the second database, import/export of databases, nine of the ten
practice databases, transactions, indexes, window functions, subqueries, CTEs, offline/PWA
support, and the entire interview mode.

**What cannot be removed:** real execution, provenance, prediction locking, and the last four
units. Remove the joins cluster and nothing is being tested but a nicer SQL playground, of which
several already exist.

---

## 3. Scope expansion between Phase 0 and Phase 0.5 — the honest account

| | Phase 0 | Phase 0.5 | Change |
|---|---|---|---|
| Modules in the vision | 8 | 10 | **+2** |
| Cross-cutting subsystems | 2 | 3 | **+1** |
| Modes | 0 | 1 | **+1** |
| Risks | 13 | 25 | **+12** |
| Research questions | 13 | 26 | **+13** |
| Phase 1 spikes | ~11 | 17 | **+6** |
| Phase 1 duration | not stated as a total | 46–55 days | **newly committed** |
| Committed v0.1 scope | baseline | baseline **+3 items** (C-12, C-13, C-14) | **+3** |
| Vision effort multiple | 25–40× | 35–55× | **+~40%** |

**Phase 0.5 claims the vision grew while commitment did not. That is 90% true and 10% false.**
The 10% is real: three items were added to v0.1, and Phase 1's duration went from unstated to a
3–4 month number. Those are commitments, and `OD-05` and `OD-08` are correctly the decisions that
gate them.

**Three honest observations about the expansion:**

1. **It is defensible in substance.** The two new modules fix a genuine hole (the journey never
   reached "has built something") and a genuine category error (practice taught as theory).
   Neither is decoration.

2. **The 35–55× figure has no derivation.** It appears in seven places across the document set
   and in none of them is it computed. It also fails a cross-check: 35–55 × (8–14 months) is
   23–64 years, against Doc 10's own "plausibly 4–7 years". Both numbers cannot be right. The
   figure should be replaced with "at least an order of magnitude larger than the MVP; the
   multiple is not estimable with the data available", which is the truth and is just as
   discouraging about attempting it alone.

3. **Nothing was removed.** Document 13 records 28 changes and **not one is subtractive**. Risk
   `R25` names the hazard — an expanded vision being read as committed scope — and the only real
   mitigation for that hazard is to cut something, which Phase 0.5 never does. Scope C above is
   my attempt to supply the missing subtraction.

---

## 4. Does the MVP decision still stand?

**Yes — the conclusion is correct, and the margin reported for it is not.**

Phase 0.5 scored four MVP candidates across twelve criteria: SQL Studio 54, Programming
Foundations 45, DSA Visualiser 41, Integrated Slice 33. [VERIFIED against Doc 10 §2.]

The scoring double-counts. Criteria 4, 5, 6, 7 and 11 (effort, technical uncertainty, content
cost, time to first outcome, dependency isolation) are five expressions of one underlying
property — tractability — and contribute 21 of SQL's 54 points, 39% of its total, from a single
factor counted five times. Criteria 8 and 9 (operating cost, security surface) are both
consequences of "needs no execution server". Treating each cluster as one measurement gives
roughly SQL 32.2 · Integrated 30.6 · Foundations 29.0 · DSA 25.4.

**The margin collapses from 9 points (20%) to about 1.6 points (5%).** SQL still wins. But "wins
decisively on a formal matrix" overstates what the matrix shows, and ADR-0005 leans on the word
"decisively" as part of its own argument. The honest statement is: *SQL wins on every weighting
tried, by a margin smaller than the method's own precision.*

The qualitative reasons for choosing SQL are stronger than the matrix anyway, and they are not
double-counted: no execution server is needed, the browser is the security sandbox, hosting is
near-free, there is no unsolved research, and the "genuine execution" thesis is testable in one
module. Those four facts decide it. The matrix adds the appearance of rigour, not the substance.

---

## 5. What would have to be true for Scope A ever to happen

Stated plainly because Phase 0.5 does not state it plainly in one place:

- **Contributors.** Doc 10 concedes v1.0 is "never without contributors". No contributor
  pipeline, contributor licence or content licence exists — the words "contributor licence" and
  "content licence" appear zero times across all 14 documents.
- **A content pipeline that is not you.** At 40–80 hours per project and 100–200 hours per
  module's units, content is the binding constraint, and `RQ-19` (template coverage) is the
  question that decides whether it is survivable.
- **Sustained motivation across 4–7 years** on an unpaid project, alongside other work.
- **A tranche-3 answer** for M09, or an honest decision to drop containers and deployment.

None of this argues against Scope A as a direction. It argues for never treating it as a plan,
and for the roadmap document remaining the only statement of commitment.

---

## 6. Recommendation

1. **Commit to Scope C**, not Scope B. Reduce the v0.1 curriculum from ~30 units to ~12 ending
   at the duplicate-row join. Move the rest to v0.15.
2. **Keep Scope A as written**, unreduced, clearly labelled, with the 35–55× figure removed.
3. **Make the subtraction explicit** in the decision log, so Phase 0.5 contains at least one
   reduction and `R25` has a real mitigation rather than a label.
4. **Soften the MVP matrix language** from "decisively" to "on every weighting tried", and either
   drop the totals or publish the de-correlated scores beside them.
