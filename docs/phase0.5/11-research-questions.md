# 11 — Updated Research Question Register

Phase 0.5 · Odyssey · 2026-12-03

Phase 0's thirteen questions (`RQ-01`–`RQ-13`) remain valid and are **not** restated here; see
`docs/phase0/07-research-questions.md`. This document adds thirteen new questions arising from
the Phase 0.5 review.

Each carries all eight required fields. A question whose answer changes nothing is not worth
asking, so **consequences of each outcome** is the field that justifies the rest.

---

## Priority

| ID | Question | Blocking | Phase |
|---|---|---|---|
| `RQ-20` | Storage durability — can we prevent silent total data loss? | **MVP** | 1 |
| `RQ-21` | Can the provenance contract be enforced mechanically? | **MVP** | 1–2 |
| `RQ-26` | Is low-bandwidth mode viable with a lazy-loaded engine? | **MVP** | 1 |
| `RQ-24` | Does one unit at two densities actually work? | High | 1–3 |
| `RQ-25` | Does the educational review checklist catch real errors? | High | 1 |
| `RQ-19` | Do DSA animation templates cover the problem space? | Gates M03 | 1 |
| `RQ-23` | How do we assess a dependency's real health? | High | 1 |
| `RQ-22` | Is the reproducibility envelope achievable? | Medium | 1–2 |
| `RQ-15` | Explanation assessment without a paid LLM? | Medium | **DEFERRED — pre-v0.6** *(corrected G-6; was "1–2". This question had no spike in Document 14 and was not on its deferred list either — it fell through a gap. No spike for it is authorised under owner decision Q-8, so it is now explicitly deferred with a named gate. Owner decision Q-4 conditions 1–2 are designed to work **without** its answer: L4 and L6 are awarded on auto-gradable performance, and explanation is recorded as optional unscored reflection. If `RQ-15` is ever answered favourably, explanation may be upgraded from reflection to evidence by a new ADR — never silently.)* |
| `RQ-16` | What is the competency decay horizon? | Low | later |
| `RQ-14` | How much of M09/M10 is genuinely browser-executable? | Gates M09/M10 | **pre-v0.6** *(corrected G-1; was "1". The question's own body and Document 14 both defer it out of Phase 1. `OD-01`'s tranche-3 RESEARCH REQUIRED condition depends on this question.)* |
| `RQ-18` | Can M10 be evaluated credibly without human review? | Gates M10 | later |
| `RQ-17` | A verifiable competency record without implying accreditation? | Low | later |

---

## MVP-blocking

### `RQ-20` — Storage durability and data-loss prevention `MVP-BLOCKING`

- **Question.** Under what real conditions does a learner lose their database, progress and competency record, and what can prevent silent loss? Extends Phase 0 `RQ-05` from *capacity* to *durability*.
- **Why it matters.** Risk `R15`, High. Local-first + account-optional + browser eviction can erase 40 hours of work with no warning or recovery. It destroys exactly what the competency model builds, and violates principle 12.
- **Evidence required.** Measured eviction behaviour per browser (Safari especially) under storage pressure, long idle, private browsing and "clear site data"; whether persistent-storage permission is granted and honoured; real quota ceilings; behaviour when quota is exhausted mid-lesson.
- **Method.** Instrumented test page storing a realistic database plus progress; run across Chrome, Firefox, Edge, Safari, iOS Safari on **real devices**; force pressure and idle; attempt persistent-storage requests; record what survives.
- **Timebox.** 3 days (absorbs part of Phase 0 S7).
- **Decision criteria.** Required: no loss path that is both plausible and *silent*. Prefer: a durable path on ≥ 3 of 5 targets.
- **Dependent requirements.** FR-107, FR-502, NFR-505, principle 12, `R15`.
- **Consequences.**
  - *Durable where persistence is granted* → proactive export prompts suffice; accounts stay deferred.
  - *Eviction unavoidable on a major browser* → first-run disclosure becomes mandatory, export prompts become aggressive, and **optional accounts move earlier purely as a backup target** (never as a feature gate).
  - *Loss is silent and unpreventable* → local-first is reconsidered for the competency record specifically, even if the database stays local.

### `RQ-21` — Mechanical enforcement of provenance `MVP-BLOCKING`

- **Question.** Can `real` / `derived` / `modelled` / `curated` be made mandatory, non-defaulting and non-downgradable *by the type system and tests*, rather than by review discipline?
- **Why it matters.** The whole product rests on honesty, and Phase 0 expressed it as prose across nine documents. Prose erodes; a compile error does not. This is the highest-leverage architectural question in Phase 0.5 (Document 06 §4).
- **Evidence required.** A demonstration that an element without provenance cannot render; that a `modelled` value cannot reach a `real` display path; that a lint or test catches an attempt.
- **Method.** Prototype the contract in the candidate stack: provenance as a required discriminated field on every displayable value; attempt to violate it in four ways and confirm each fails at build or test time.
- **Timebox.** 2 days, after the stack decision (`RQ-12`).
- **Decision criteria.** All four violations caught mechanically, with no ergonomic cost high enough to invite workarounds.
- **Dependent requirements.** NFR-201–208, FR-304, FR-305, `R16`, AC-8.
- **Consequences.**
  - *Enforceable* → honesty becomes a build-time property. Strongest possible outcome.
  - *Partly enforceable* → mandatory field plus a test suite; accept residual review dependence.
  - *Not enforceable in the chosen stack* → **weigh this against the stack choice itself.** A stack that cannot enforce the product's core property is a poor fit.

### `RQ-26` — Low-bandwidth mode and lazy engine loading `MVP-BLOCKING`

- **Question.** Can real content be read and lessons progressed before the WASM engine loads, with the engine fetched only at the first executable step — and does that keep P1 reachable?
- **Why it matters.** `R5` was raised to High. A multi-megabyte payload is worst for the exact persona we most need (mid-range laptop, weak connection). If this fails, the MVP is unreachable for its primary beginner audience.
- **Evidence required.** Measured time-to-first-content and time-to-engine-ready, separately, throttled; whether deferred loading breaks engine initialisation or persistence; whether progress indication is honest and legible.
- **Method.** Extend Phase 0 spike S1: implement deferred engine load, measure both metrics on throttled connections and mid-range hardware, including a real phone.
- **Timebox.** 2 days (extends S1).
- **Decision criteria.** First content ≤ 2 s throttled; engine-ready not blocking reading; no functional regression.
- **Dependent requirements.** NFR-101–104, Doc 08 §7, `R5`.
- **Consequences.**
  - *Works* → payload stops being the deciding factor in `RQ-01`, which may let the richer engine win.
  - *Fails* → payload becomes decisive; the SQLite fallback gains weight and the curriculum ceiling drops.

---

## High priority

### `RQ-19` — DSA animation template coverage *(gates M03)*

- **Question.** Does a small library of structural animation templates (array-with-pointers, linked-list, tree-traversal, graph-visit, DP-table, call-stack, decision-tree) cover most DSA problems, or does the long tail defeat it?
- **Why it matters.** **The single highest-leverage content question in the product.** Phase 0 priced System A as `XXL` assuming per-problem authoring. If 7–10 templates cover the bulk, the marginal cost per problem falls from *authoring an animation* to *declaring data and steps* — the difference between M03 being affordable and not. Directly attacks `R6`.
- **Evidence required.** Classification of ~60 representative problems against a candidate template set; the proportion requiring bespoke work; what the tail actually needs.
- **Method.** Paper exercise, no code: take 60 well-known problems across all structures, attempt to express each as (template + data + highlight steps), record coverage and failures.
- **Timebox.** 3 days.
- **Decision criteria.** ≥ 70% coverage with ≤ 10 templates → templates are viable. < 50% → M03 System A must be re-costed and re-sequenced.
- **Dependent requirements.** M03, Doc 07 §4, `R6`.
- **Consequences.**
  - *High coverage* → M03 becomes affordable and may move earlier than v0.4.
  - *Low coverage* → M03 ships a *small curated set* of excellent animations rather than broad coverage, and says so. Better than an unaffordable promise.

### `RQ-25` — Educational review efficacy

- **Question.** Does the nine-point review checklist (Doc 07 §5) actually catch incorrect educational content?
- **Why it matters.** `R14` is a newly-identified **critical** risk whose only mitigation is this checklist. An unvalidated mitigation for a critical risk is not a mitigation.
- **Evidence required.** Detection rate against deliberately planted errors.
- **Method.** Write 10 SQL units, plant 6 realistic educational errors across them (e.g. "`DISTINCT` fixes a fan-out join", "an index always speeds up reads", "`LEFT JOIN` cannot duplicate rows"). Set aside for several days, then review all 10 using only the checklist. Record which planted errors were caught.
- **Timebox.** 2 days plus a deliberate gap.
- **Decision criteria.** ≥ 5 of 6 caught → checklist is adequate for self-review. ≤ 3 → self-review is insufficient and `R14`'s residual rises; external review becomes a publishing prerequisite.
- **Dependent requirements.** Principle 11, Doc 07 §5, `R14`.
- **Consequences.** *Low detection* → either recruit a reviewer before publishing content, or restrict the initial curriculum to areas of genuine personal expertise. **Publishing unreviewable content is not an option.**

### `RQ-23` — Dependency health assessment

- **Question.** How do we assess a dependency's *real* health — not its licence — and what is the minimum bar for depending on one for the MVP's core?
- **Why it matters.** `R17`. The MVP rests on a young, effectively single-vendor WASM database engine. Phase 0's register recorded licence and "maintenance status" without defining the latter.
- **Evidence required.** For each candidate: release cadence, contributor count and concentration, bus factor, issue-response latency, breaking-change history, upstream-project size relative to the wrapper, governance.
- **Method.** Public repository metrics plus release-history review. **No assumption of licence or status** — verify both.
- **Timebox.** 2 days, folded into the dependency register.
- **Decision criteria.** Define a minimum bar before scoring, so it is not rationalised afterward. Proposed: active releases within 6 months, > 1 substantive contributor, a materially larger upstream.
- **Dependent requirements.** `RQ-01`, FR-605, NFR-709, `R17`.
- **Consequences.** *Candidate fails the bar* → keep the fallback engine genuinely viable, isolate behind the Doc 06 contract, and state the dependency risk in the project's own documentation.

### `RQ-24` — Progressive disclosure from a single source

- **Question.** Can one authored unit serve both a beginner (P1) and an experienced learner (P3) through progressive disclosure, without authoring two versions?
- **Why it matters.** Two versions doubles the content cost of the entire product (`R6`) to solve a presentation problem. Document 08 §4 commits to one source; that commitment is untested.
- **Evidence required.** Two real units authored at two densities from one source, trialled with one learner of each type.
- **Method.** Author 2 units with collapsible depth; observe a beginner and an experienced reader using each.
- **Timebox.** 2 days, combined with Phase 0 spike S5.
- **Decision criteria.** Both readers report the density appropriate; neither finds the other's material intrusive.
- **Dependent requirements.** Doc 08 §4, FR-403, `R6`.
- **Consequences.** *Fails* → either accept a worse experience for one persona, or accept doubled content cost for some units. **Choose explicitly; do not drift into authoring two versions by habit.**

---

## Medium and deferred

### `RQ-22` — Reproducibility envelope feasibility
*Can an execution record capture enough (source, dataset, engine version, instrumentation version, schema version, config, seed) to replay and validate a past execution?* Matters because a product claiming "this really happened" cannot verify that claim about an execution it cannot reproduce; it also makes NFR-207 historically meaningful and bug reports actionable. **Evidence:** a stored SQL execution replayed and reconciled after an engine upgrade. **Method:** capture the envelope in the S1/S4 spikes; attempt replay. **Timebox:** 2 days. **Criteria:** replay reproduces results exactly where determinism is expected; divergence attributable to a named field. **Depends:** Doc 06 §5, NFR-207. **Consequences:** *infeasible for timings* → record the limit honestly and claim reproducibility only for results and plans, not performance.

### `RQ-15` — Explanation assessment without a paid LLM
*How is a learner's written explanation assessed, given principle 9 forbids mandatory paid AI?* Matters because explanation is the best evidence of L4–L6 understanding and the only one not auto-gradable. **Evidence:** trial of self-assessment-against-reference versus structured component selection. **Method:** author both forms for 3 concepts; trial with 3 learners. **Timebox:** 2 days. **Criteria:** does the learner's self-score correlate with an expert's? Does writing-then-comparing produce reported insight? **Depends:** Doc 03 §5. **Consequences:** *weak correlation* → explanation contributes as visibly-labelled self-report only, never as the basis of a mastery claim.

### `RQ-16` — Competency decay horizon
*After how long should a demonstrated competency be marked "needs refresh"?* The 90-day default in Doc 03 §7 has **no evidential basis** and must not ship as though it does. **Evidence:** retention literature plus observed re-test performance. **Method:** literature review; later, measure re-test results by elapsed time. **Timebox:** 1 day now; real evidence needs live usage. **Criteria:** a defensible default, configurable, with the reasoning shown to the learner. **Consequences:** *no good basis* → make it configurable, label it a heuristic, and never silently change a learner's record.

### `RQ-14` — Browser-executable scope for M09/M10 *(gates both)*
*How much of Git, HTTP, test running, containers and deployment can be genuinely executed in a browser?* Determines whether M09/M10 are honest or heavily modelled, and how much infrastructure they need. **Evidence:** working demonstrations of in-browser Git (including a real merge conflict), a service-worker-backed HTTP exchange, and a test runner. **Method:** three small spikes; verify in-browser Git implementations rather than assuming them. **Timebox:** 4 days, **deferred to pre-v0.6, not Phase 1.** **Criteria:** real conflict resolution working → M09 tranche 1 is genuine. **Consequences:** *Git impractical* → tranche 1 shrinks to testing and debugging; Git becomes modelled with divergence stated (`R20`), or waits for infrastructure.

### `RQ-18` — M10 evaluation credibility *(gates M10)*
*Can project work be assessed credibly without human review at scale?* **Evidence:** whether automated gates, injected-defect resolution, change-request accommodation, static signals and decision-journal completeness together distinguish solid work from superficial. **Method:** assess 5 real submissions of project 1 both automatically and by hand; compare. **Timebox:** 3 days, post-v0.6. **Criteria:** automated evidence does not contradict human judgment. **Consequences:** *poor correlation* → M10 reports evidence only, never any quality claim (which is already the recommended position in Doc 04 §6; this would confirm it is the *only* defensible one).

### `RQ-17` — Verifiable competency record
*Can a third party verify a learner's record without us implying accreditation we do not have?* **Evidence:** a mechanism (signed export, verifiable against a self-hosted instance) plus a judgment on whether it reads as a credential. **Method:** design review. **Timebox:** 1 day, post-v1.0. **Criteria:** verifiable and unmistakably not a certificate. **Consequences:** *unavoidably reads as accreditation* → **do not build it.** Evidence-of-work export (already committed) is sufficient and honest.

---

## Register discipline `[CONFIRMED]`

Answers recorded against the `RQ-` id, with evidence and date. An answer contradicting a
decision produces a **new ADR superseding the old**; originals are never edited. A question
closed without evidence is not closed. New unknowns are added here on discovery.
