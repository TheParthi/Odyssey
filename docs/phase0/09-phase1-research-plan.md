# 09 — Phase 1 Research Plan

Phase 0 · Odyssey · 2026-12-03 · **Proposed — requires owner approval before starting**

---

## Purpose and rules

Phase 1 answers the open questions in document 07 with **evidence**, so that Phase 2
architecture rests on measurement rather than assumption.

**Rules for this phase**

1. **No production code.** Every spike is throwaway, lives in a `spikes/` directory, and is
   deleted or clearly quarantined at the end. A spike that quietly becomes the product is how
   unresearched decisions get locked in permanently.
2. **Measure, do not estimate.** Any number that ends up in the architecture must have been
   observed on real hardware. Every `[UNVALIDATED]` target in document 04 is a target here.
3. **Record the evidence, not just the conclusion.** Candidates, numbers, trade-offs, licence,
   and why the loser lost.
4. **A negative result is a successful spike.** Discovering PGlite is too large, or System B is
   infeasible, saves months. That is the phase working as designed.
5. **Timebox everything.** A spike that overruns its box is itself the finding — report and stop.

---

## Sequencing

Order is set by dependency, then by how much each answer would change everything downstream.

```
  STAGE 1 ─ validate the idea, in parallel with engine work
    S1 Engine benchmark (RQ-01) ─────┐
    S2 Learner validation (RQ-10) ───┤ independent, run concurrently
                                     │
  STAGE 2 ─ the differentiator       ▼
    S3 Parser & decomposition (RQ-04) ──▶ S4 Intermediate rows (RQ-02)
                                                    │
  STAGE 3 ─ build-ability                           ▼
    S5 Authoring format (RQ-07)   S6 Editor (RQ-03)   S7 Persistence (RQ-05)
                                     │
  STAGE 4 ─ decide the stack         ▼
    S8 Frontend stack (RQ-12)  ← depends on S1, S4, S6
                                     │
  STAGE 5 ─ confirm the deferrals    ▼
    S9 Judge0 / exec infra (RQ-08)   S10 System B, Python only (RQ-11, RQ-13)
                                     │
  STAGE 6 ─ close the gaps           ▼
    S11 Accessibility (RQ-06)   S12 Measurement vs privacy (RQ-09)
                                     │
                                     ▼
                        Dependency register + licence audit
                        Risk re-score · Phase 1 report · GATE
```

**S1 and S2 run first and together** because S1 is the hardest technical constraint and S2
tests whether the product idea is true at all. S2 is the cheapest item in the phase and the
only one that can invalidate the premise — it should not be last.

---

## The spikes

| ID | Spike | Answers | Timebox | Output |
|---|---|---|---|---|
| **S1** | **WASM SQL engine benchmark** — boot PGlite, sql.js and SQLite-WASM; load a ~50k-row schema; run the curriculum's hardest queries; capture `EXPLAIN (ANALYZE, FORMAT JSON)`; measure compressed payload, cold boot, query latency. Test on the owner's laptop, throttled, on real Safari, and on a real phone. | `RQ-01`, `R5`, NFR-101/103/104/105 | 3–4 days | Benchmark table with measured numbers; engine recommendation |
| **S2** | **Learner validation** — moderated sessions, ~5 beginners (P1) and ~3 experienced (P3). Run journey J1 on a paper or clickable mock. Observe where they stall; test whether a pipeline view creates understanding or confusion. | `RQ-10`, `R11`, AC-MVP-08 | 3–4 days | Findings report, including anything that contradicts our personas |
| **S3** | **SQL parser evaluation** — `libpg_query` (WASM), `pgsql-ast-parser`, `node-sql-parser`. Test dialect fidelity, CTE/recursive/window/subquery coverage, error positions, bundle size, licence. | `RQ-04` | 2–3 days | Parser recommendation with coverage matrix |
| **S4** | **Intermediate-rows prototype** — implement decomposition (approach A) over ~20 queries of rising complexity against the S1 engine. Compare each derived stage to the real `EXPLAIN ANALYZE` plan. Record every divergence and every outright failure. Define the refusal boundary for FR-315. | `RQ-02`, `R3` — **the most important spike** | 5–7 days | Divergence report; go/no-go on the derived pipeline; the honest labelling design |
| **S5** | **Authoring format trial** — draft the format, then **write two real lessons in it** (one beginner `SELECT`, one window function), including exercises, expected results and hints. Assess whether a non-programmer could do it. Measure actual authoring time. | `RQ-07`, `R6` | 3–4 days | Format spec + two real lessons + a measured per-lesson cost estimate |
| **S6** | **Editor evaluation** — CodeMirror 6 vs Monaco. Bundle size, schema-aware completion, keyboard and screen-reader behaviour, mobile, licence. | `RQ-03`, NFR-402 | 2 days | Recommendation |
| **S7** | **Persistence spike** — engine-native persistence, IndexedDB, OPFS. Establish real quotas, Safari eviction behaviour, and what happens on quota exhaustion mid-lesson. | `RQ-05`, FR-107 | 2 days | Persistence design |
| **S8** | **Frontend stack decision** — decided *after* engine, parser, visualisation and editor are known. Weigh static-deployability, bundle control, visualisation rendering performance, accessibility, longevity, and **the owner's existing familiarity** (a real factor against `R10`). | `RQ-12` | 2 days | ADR |
| **S9** | **Execution-infrastructure reality check** — confirm Judge0's licence and its self-host vs distribute obligations; price realistic minimum hosting; enumerate what isolation must be added. Evaluate Pyodide / QuickJS-WASM browser-side alternatives that would preserve the zero-cost model. | `RQ-08`, `R4`, `R7`, `R9` | 3 days | Cost + licence + security report; confirm or revise M02 deferral |
| **S10** | **System B feasibility, Python only** — capture a step-level trace via `sys.settrace`; normalise to an event model; measure trace volume for a realistic DSA solution; assess backward navigation. Also confirm Python Tutor's actual licence. **C/C++/Rust/Go explicitly excluded.** | `RQ-11`, `RQ-13`, `R1` | 4–5 days | Go/no-go for one language; honest statement of what will never be supported |
| **S11** | **Accessible visualisation** — prototype the stage-data table equivalent; validate **with a screen-reader user**. | `RQ-06`, `R8` | 2–3 days | Approach, or a documented limitation |
| **S12** | **Measurement vs privacy** — choose explicitly between opt-in aggregate telemetry, no telemetry with moderated testing, or local-only learner-visible metrics. | `RQ-09`, `R13` | 1 day | ADR |

**Total: roughly 32–41 working days.** At a realistic solo part-time pace this is **2–3 calendar
months**, not a fortnight. Stated plainly because an optimistic figure here would quietly become
a deadline later.

---

## Minimum viable Phase 1

If the full phase is too long to sustain, this is the smallest honest subset that still lets
Phase 2 proceed. It is **not** the recommended path, because it defers the deferral-confirming
spikes (S9, S10) and therefore leaves `R1` and `R4` unexamined.

**S1 → S3 → S4 → S5 → S6 → S7 → S8**, plus S2 if at all possible — about 19–25 days.

S2 is listed as near-mandatory even in the reduced plan: it is cheap, and it is the only spike
that tests whether anyone actually wants this.

---

## Phase 1 deliverables

Mapping to the deliverables the brief required of Phase 1:

| Required deliverable | Produced by |
|---|---|
| Technology Research Report | S1, S3, S6, S7, S8 consolidated |
| Open-Source Dependency Register | all spikes; version, licence, maintenance, obligations, adopt/integrate/fork/reference/reject |
| Licence Audit | S9 plus the register; every copyleft obligation documented |
| Technical Feasibility Report | S4 (the differentiator), S10 (System B), S9 (infrastructure) |
| Proof-of-Concept Recommendations | per-spike recommendations with evidence |
| Technical Risk Assessment | re-scored document 06 |
| *(added)* Learner validation findings | S2 — the brief omitted user research from Phase 1; it belongs here |
| *(added)* Measured NFR targets | S1; replaces every `[UNVALIDATED]` in document 04 |

For every major technology decision, the register records: candidates, evidence, advantages,
disadvantages, alternatives, integration difficulty, security implications, licence, final
recommendation, and reason for selection. Each candidate is classified as **adopt directly /
integrate as a library / fork and customise / use as architectural reference / reject.**

---

## Decision gates

Phase 1 ends at a review, not at a date. Phase 2 begins only when:

1. All MVP-blocking questions (`RQ-01`, `RQ-02`, `RQ-04`, `RQ-07`) are closed **with evidence**.
2. Every `[UNVALIDATED]` NFR target is confirmed or revised against measurements.
3. The dependency register and licence audit are complete.
4. The risk register is re-scored.
5. The owner has reviewed and approved.

### Findings that would change the plan

Written in advance so the response is reasoned rather than reactive.

| If Phase 1 finds… | Then |
|---|---|
| No WASM engine meets payload **and** `EXPLAIN` needs | Choose: lower the curriculum ceiling with SQLite, or reconsider a hosted engine and accept the cost. Document the trade honestly. |
| Decomposition cannot be made honest (S4) | Drop the derived pipeline. Ship the real physical plan only. **Do not fake it.** Revise document 01 §5 and the differentiator claim. |
| Beginners do not understand the pipeline view (S2) | The core premise needs rework before any building. This is the finding most worth having early. |
| Authoring a lesson costs far more than estimated (S5) | Cut MVP curriculum breadth, or invest in authoring tooling first. `R6` materialising. |
| System B infeasible even for Python (S10) | Remove it from the product vision permanently and say so publicly. M03 ships as System A only. |
| Execution infrastructure cost or risk is unacceptable (S9) | Restrict the platform to browser-executable languages, permanently and openly. |

---

## What happens after Phase 1

Phase 2 (architecture) designs only what v0.1 needs, plus the module boundaries that later
modules will plug into. It does **not** design all eight modules' internals — that is
speculative architecture against unvalidated requirements (`R12`).

Phase 2's required outputs — ADRs, system architecture, database design, API and event
contracts, security architecture, infrastructure — are scoped to the MVP, with explicit
extension points where M01–M08 will attach.
