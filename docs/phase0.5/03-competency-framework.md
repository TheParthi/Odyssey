# 03 — Learning & Competency Framework

Phase 0.5 · Odyssey · 2026-12-03

Phase 0 asserted that mastery requires assessment (FR-503, FR-504) and left it there. It had no
model of *what* is being measured or *how* progression is established. This document supplies
it.

---

## 1. Critique of the proposed eight-stage progression

The brief proposed: exposure → conceptual understanding → prediction → application → debugging
→ independent problem solving → transfer → demonstrated mastery.

This is a good progression and two items do not survive scrutiny.

**"Exposure" is not a competency.** It is an activity — the learner opened a page. Including it
as a level invites exactly the failure Phase 0 forbade: treating consumption as attainment. It
is tracked as **engagement data**, never as a competency level.

**"Demonstrated mastery" is not a level either.** It is the *evidence standard* applied at
whatever level is claimed. Treating it as a terminal stage implies the earlier levels do not
require demonstration — the opposite of our intent. Every level requires demonstration.

Removing both leaves six genuine, measurable levels, with "transfer" correctly as the apex.

---

## 2. The competency model `[RECOMMENDED]`

Six levels. Each has a definition, the evidence that establishes it, and how it can be faked —
because a level that can be reached by guessing is not a measurement.

| L | Level | The learner can… | Evidence required | Defeated by |
|---|---|---|---|---|
| **L1** | **Conceptual** | State what a thing is and what it is for, in their own words | Correctly answer items that require *discrimination*, not recall — e.g. pick which of four situations needs a `LEFT JOIN` | Multiple choice with one plausible answer. Needs ≥3 plausible distractors. |
| **L2** | **Predictive** | Say what will happen *before* running it | Predict-the-output over unseen inputs; then execute and compare | Running first. **Prediction must be locked before execution is permitted.** |
| **L3** | **Applicative** | Produce a correct solution to a posed problem | Write code or a query validated by **real execution against real expected results** | Trial-and-error until green. Mitigated by recording attempt count. |
| **L4** | **Diagnostic** | Find and fix a defect in code that is not theirs | **`[OWNER-APPROVED Q-4.2]` Awarded on a verified repair** (the defect is genuinely fixed, confirmed by real execution). The learner is still **required to state the cause before the fix** — for their own benefit and to deter random mutation — but that statement is recorded as **self-report and is not award-gating**, because it cannot be verified automatically (`RQ-15`, deferred). | Random mutation. Deterred by requiring a stated cause and by recording attempt counts; **not fully eliminated** — see §5.1. |
| **L5** | **Independent** | Solve an unfamiliar problem with no scaffolding | Unseen problem, no hints used, first-attempt success recorded separately | Hint usage. Tracked and disqualifying for L5. |
| **L6** | **Transfer** | Apply the concept in a context never taught | **`[OWNER-APPROVED Q-4.1]` Awarded on: L3-or-above performance on an item from a domain in which the learner was never taught the concept** — auto-gradable, the tests pass or they do not. **This is an explicitly labelled *proxy* for transfer.** Written justification is kept as **optional, unscored, learner-visible reflection** and is *not* award-gating. | Nothing — this is the hardest to fake and the hardest to author |

### Why L6 matters disproportionately

Transfer is the whole point. A learner who can only solve problems shaped like the ones they
practised has memorised shapes — the exact failure Odyssey exists to fix (Document 01 §3).
**L6 is the only level that distinguishes understanding from pattern-matching**, and almost no
platform attempts it, because authoring transfer items is expensive and cannot be templated.

`[CONSTRAINT]` L6 items cannot be auto-generated. They are the most expensive content in the
product and the most valuable. Budget accordingly (`R6`, Document 07).

### 2.1 What L4 and L6 do and do not establish `[OWNER-APPROVED Q-4.1, Q-4.2]`

Stated plainly, because the earlier wording claimed more than the mechanism delivers.

| | L4 and L6 **do** establish | L4 and L6 **do not** establish |
|---|---|---|
| Evidence | The learner produced a correct, verified result — a working repair, or correct application in an untaught domain | That the learner can *articulate why*, or that their reasoning was sound rather than lucky |
| Basis | Real execution against real expected results | — |
| Status of the explanation | Recorded, visible to the learner, useful pedagogically | **Not evidence.** Self-report, unscored, never award-gating |

**L6 is a labelled proxy for transfer, not a measurement of transfer.** The competency record must
say so wherever an L6 claim is displayed. Claiming to measure the quality of reasoning without a
mechanism that can evaluate reasoning would be exactly the overclaiming this product exists to avoid.

**Correction of an earlier finding.** An earlier owner-review draft asserted that L6 was *unawardable
by construction*. That was overstated: L6's evidence has two parts, and because the application half
is auto-gradable, a mastery claim never rested on self-report alone. The genuine defect — now fixed
above — was narrower: one **required** component of the L4 and L6 evidence standards could not be
verified. See `docs/phase0.5-owner-review/09-comprehensive-owner-review-record.md` §1.

---

## 3. What is *not* a competency signal

`[CONFIRMED]`, extending Phase 0 FR-503.

| Not evidence | Why |
|---|---|
| Opening a lesson | Attendance |
| Watching an animation to completion | Attendance with a timer |
| Time spent | Confounded by distraction, reading speed and difficulty |
| Streak length | Measures habit, not capability |
| Problems attempted | Measures effort |
| Copying a reference solution that then passes | Measures typing |
| Passing after six hinted attempts | Evidence of L3-with-support at best; never L5 |

These are recorded as **engagement**, shown to the learner as engagement, and never contribute
to a competency claim. The separation must be structural, not a label — see `AC-05-09`.

---

## 4. Assessment types

| Type | Levels | Auto-gradable | Cost | Notes |
|---|---|---|---|---|
| Discriminating multiple choice | L1 | Yes | Low | ≥3 plausible distractors or it is worthless |
| Predict-the-output | L2 | Yes | Low | Prediction locked before execution |
| Predict-the-result-set (SQL) | L2 | Yes | Low | M04's highest-value cheap item |
| Write-to-spec | L3 | Yes | Medium | Validated on real execution, order-insensitive unless ordering is the point |
| Find-the-bug | L4 | Partly | Medium | Cause must be stated; cause checking is weakly automatable |
| Repair-the-failing-test | L4 | Yes | Medium | Strong M09 fit |
| Unseen problem | L5 | Yes | High | Needs a reserve pool never used in teaching |
| Cross-domain transfer | L6 | Partly | **Very high** | Hand-authored |
| Explain-your-decision | L4–L6 | **No** | Low to author | See §5 |
| Project milestone | L3–L6 | Partly | Very high | M10; Document 04 |
| Code review exercise | L4, L6 | Partly | High | Also serves X2 |

---

## 5. The explanation problem `[OPEN]` `RQ-15`

The most important evidence of understanding is a learner **explaining why** — and it is free
to author and impossible to auto-grade without an LLM, which principle 9 forbids as a mandatory
dependency.

Options, honestly stated:

| Option | Verdict |
|---|---|
| Self-assessment: learner writes, then compares to a reference explanation and self-scores | `[RECOMMENDED]` for v1. Honest, zero cost, genuinely useful — the act of writing then comparing produces most of the learning. Weak as *measurement*. |
| Structured explanation: select from decomposed claim components | `[RECOMMENDED]` to trial. Partly gradable, much cheaper than free text, retains some rigour. |
| Peer review | `[DEFERRED]`. Needs a community that does not exist. |
| Optional self-hosted LLM grading | `[OPTIONAL]`, never mandatory. Must be opt-in and clearly labelled as machine-assessed. |
| Mandatory paid LLM grading | `[REJECTED]` — violates principle 9 |

**Honest position:** explanation contributes to L4–L6 as *self-reported, visibly labelled*
evidence, and a mastery claim is never founded on self-report alone. We will not pretend to
measure what we cannot measure.

---

## 6. Mastery criteria

A learner may claim a competency at level L for concept C when:

1. Every prerequisite of C is held at **L3 or above** (advisory for navigation — Phase 0 FR-409
   stands: nothing is *gated* — but binding for a mastery *claim*).
2. Evidence exists at level L per §2.
3. For **L5 and above**: achieved **without hints** and on **previously unseen** items.
4. For **L3 and above**: at least one piece of evidence is **not** the first attempt on an item
   the learner had already seen the solution to.
5. Evidence is **not stale** — see §7.

**Explicitly rejected:** percentage-complete bars as mastery, module "completion" as mastery,
and any single-item determination at L5 or L6.

---

## 7. Decay and spaced repetition `[RECOMMENDED]`

Competency decays. A claim is not permanent.

- Evidence older than a configurable horizon marks the competency **"needs refresh"**.
  **`[OWNER-APPROVED Q-4.4]` There is no default horizon.** The former "90 days" figure is
  **withdrawn**: it had no evidential basis, and a number the same section admitted was unfounded
  should not have been a default. The horizon is configurable, ships **unset**, and decay is not
  enforced at v0.1. A default may be introduced once `RQ-16` provides a basis — not revoked. Revoking something a learner earned is
  punitive and would be read as dishonest.
- Refresh is a single unseen item at the claimed level.
- Spaced repetition schedules refresh items using a transparent, locally computed algorithm
  (`[CONFIRMED]` principle: no opaque scheduling).
- Decay is **shown with its reasoning**: "last demonstrated 94 days ago" rather than a silent
  score change.

`[OPEN]` `RQ-16` — **no horizon default exists.** The former 90-day figure had no evidential basis
and was withdrawn under owner decision Q-4 condition 4. `RQ-16` must supply a basis before any
default is set.

---

## 8. Prerequisites and the knowledge graph

`[RECOMMENDED]` Concepts form a directed acyclic graph with typed edges:

| Edge | Meaning |
|---|---|
| `requires` | Hard: the concept is unintelligible without it (joins require tables) |
| `assumes` | Soft: easier with it (window functions assume `GROUP BY`) |
| `reinforces` | Lateral: practising one strengthens the other (recursion ↔ tree traversal) |
| `transfers-to` | **The L6 edge.** Powers cross-domain transfer items. |

Phase 0 FR-409 is `[CONFIRMED]` unchanged: the graph **advises**, it never gates. P3 must be
able to deep-link into window functions and skip everything.

`[DEFERRED]` The full cross-module graph. Building it before three modules exist is `R12`
(premature abstraction). What *is* required at v0.1 is the **minimum shared contract** — a
stable concept-identifier scheme and edge vocabulary — so that M04's content does not need
rewriting when M01 arrives. **Defining a contract is cheap; implementing an engine is not.**
This distinction is the refinement Phase 0.5 makes to Phase 0's decision `D-013`.

---

## 9. Cross-module progression

| Stage | Modules | Competency destination |
|---|---|---|
| Understand the machine | M08 | L2 on execution, memory, networking |
| Write code | M01 → M02 | L3–L4 in one language |
| Reason about execution | M03 System B, M08 | L4 on tracing and debugging |
| Solve problems | M03 | L5 on core DSA |
| Work with data | **M04** | L5 on SQL, L6 via transfer items |
| Design objects | M05 | L4–L5 |
| Design systems | M06 → M07 | L4–L5, L6 under failure scenarios |
| Work like an engineer | M09 | L4–L5 on Git, testing, debugging, deployment |
| **Build and ship** | **M10** | **L6 — the only place transfer is unavoidable** |

**M10 is where the competency model terminates**, because a project cannot be completed by
pattern-matching. That is the structural reason Phase 0 was incomplete without it: it had no
level-6-forcing experience anywhere in the product.

---

## 10. Independent verification of skill `[RECOMMENDED]`

What a learner can take away. Constrained by Document 01 §2: **no credential implying
accreditation we do not have.**

| Artifact | Status |
|---|---|
| **Competency record** — every claim, its level, the evidence, the date, hints used, attempt counts | `[RECOMMENDED]` |
| **Exportable, open-format, learner-owned** | `[CONFIRMED]` — Phase 0 FR-506, principle 12 |
| **Project evidence** — what they built, decisions made, tests written | `[RECOMMENDED]` — M10 |
| Verifiable record a third party can check against a self-hosted instance | `[OPTIONAL]` `[OPEN]` — `RQ-17` |
| "Certified" / accredited credential | `[REJECTED]` — we cannot confer it |
| Score or ranking against other learners | `[REJECTED]` — measures cohort, not capability |

The honest claim is: *"here is what this learner demonstrated, at what level, on what evidence,
when."* That is more informative than a certificate and is defensible, because every element is
traceable to a real execution.

---

## 10.1 Reconciliation with Phase 0's success criteria `[OWNER-APPROVED Q-4.6]`

Phase 0 (`docs/phase0/01-product-vision-and-scope.md` §8) defines eight measurable success criteria
for the *product*. This document defines six competency levels for the *learner*. Neither referenced
the other, which left Odyssey with two unrelated ways of deciding whether it was working. They are
compatible; the mapping was simply never written down.

| Phase 0 §8 success criterion | v0.1 target | Competency relationship |
|---|---|---|
| Median queries executed per active learner per session | ≥ 8 | **Engagement, not competency.** Recorded in the engagement store (§11) and never contributing to a claim. |
| Share of executions where the learner opens the pipeline view | ≥ 40% | **Engagement.** Measures whether the visualisation earns its cost, not learning. |
| Share of learners passing assessment on first independent attempt | 50–75% | **L5 (Independent)** — unseen item, no hints, first attempt. This metric *is* the L5 award condition measured in aggregate. |
| Learners completing the joins module who correctly predict `LEFT JOIN` duplicate-key behaviour | ≥ 70% | **L2 (Predictive)** on the duplicate-row join — the terminal concept of the v0.1 curriculum under owner decision Q-11. This is the product's single most important learning measurement. |
| Share of failed queries followed by a successful one in the same session | ≥ 60% | **Weak L4 signal at best.** Recovery after failure is encouraging but is not a diagnostic award: the learner fixed their *own* code, not someone else's, and no cause was stated. Treated as engagement. |
| Visualised stages contradicted by the engine's real plan | **0 tolerated** | Not a competency metric — the honesty invariant (`NFR-207`, provenance contract). Independent of this model. |
| Time for a stranger to self-host from the README | ≤ 15 min | Not a competency metric (`R18`). |
| Mandatory paid dependencies | 0 | Not a competency metric (principle 9). |

**Three consequences worth stating.**

1. **Four of the eight success criteria are engagement measures**, and §3 of this document forbids
   engagement from contributing to a competency claim. That is not a contradiction — product success
   and learner competency are different questions — but the two must never be reported in a way that
   lets one stand in for the other.
2. **Only two success criteria are competency measures** (L5 aggregate, L2 on duplicate-key joins).
   Those two are the ones that would tell the owner the premise is working.
3. `[CONSTRAINT]` Phase 0 §8 already notes that the first six criteria *"require analytics we have
   not designed"*, tracked as `RQ-09`. **No spike for `RQ-09` is authorised** under owner decision
   Q-8 — `S12` was explicitly left optional and unauthorised. **Until `S12` runs, six of the eight
   success criteria are unmeasurable**, including both competency measures. This dependency is
   recorded, not resolved, and it is listed in the owner decision sheet.

---

## 11. Minimum viable competency engine for v0.1

Deliberately small, per `R12`. What M04 alone genuinely needs:

| Required at v0.1 | Deferred |
|---|---|
| Concept identifiers + edge vocabulary (the **contract**) | Full cross-module knowledge graph |
| L1–L5 evidence capture for SQL | L6 authoring at scale |
| Attempt counts, hint usage, unseen-item tracking | Adaptive path generation |
| Mastery determination per §6 | Spaced-repetition scheduling |
| Engagement data stored **separately** from competency | Interview readiness view (X2) |
| Export in an open format | Decay enforcement |

**One thing must be right from day one even though it is deferred logic:** engagement and
competency must be *structurally separate stores*, not one store with a flag. Every product
that conflated them did so because the separation was a label that eroded. Getting this wrong
at v0.1 would quietly undo FR-503 later.
