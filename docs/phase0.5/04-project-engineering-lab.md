# 04 — Project Engineering Lab Specification (M10)

Phase 0.5 · Odyssey · 2026-12-03 · `[RECOMMENDED]` — new module

> **Implementation status, 2026-12-06.** This is the specification, not a description of what
> exists. **Three** of the ten projects are implemented to the full twelve-part workflow — the
> task tracker on `ody@1`, the library reporting tool on PGlite with its own `library-v1`
> dataset, and a small HTTP API on `odyssey-http@1`. Projects **4 to 10 are not built** and sit
> behind the evaluation gate. **Part 11 of the twelve-part structure (deployment) is marked
> `not-implementable` in the interface** rather than quietly skipped. What is built is recorded
> in [`validation/21-completion-sprint-2026-12-06.md`](../validation/21-completion-sprint-2026-12-06.md) §2.

---

## 1. Why this module exists

**This is the largest omission found in Phase 0.** Phase 0's learning arc ended at "can reason
about distributed systems" and never reached "has built something." Ten modules of concepts do
not produce an engineer, and the gap is not small — it is where most self-taught learners
actually stall.

Three independent arguments converge on the same conclusion:

1. **The competency model needs it.** Document 03 defines L6 (transfer) as the apex, and no
   other module forces L6. Lessons and exercises can all be completed by pattern-matching if
   the learner is determined enough. A project cannot.
2. **Persona P2 needs it.** The career switcher's actual goal is *evidence of capability*. A
   competency record is good; a thing they built, with decisions they can defend, is what gets
   them hired. Phase 0 gave them nothing to show.
3. **The product's thesis needs it.** "Understanding how to engineer software" is the stated
   destination (Document 01 §7). Engineering is integrative by definition. A product that only
   ever teaches concepts in isolation has not tested its own claim.

---

## 2. What it is not

The failure mode here is severe and extremely common, so it is stated before the design.

| Not | Why |
|---|---|
| **A follow-along tutorial** | "Type what I type" teaches typing. The learner must make decisions, not transcribe them. This is risk `R21` and it is the default outcome unless actively prevented. |
| **A code-along video with checkpoints** | Same failure in a different wrapper. |
| **A blank "build an e-commerce site" prompt** | The opposite failure. Unscaffolded projects defeat beginners, who stall at setup and never recover. |
| **A boilerplate generator** | Scaffolding that writes the interesting parts removes the learning. |
| **An auto-graded code dump** | A test suite can verify behaviour. It cannot assess whether the design was reasonable. See §6. |

---

## 3. Design principles

| # | Principle | Consequence |
|---|---|---|
| 1 | **The learner implements the meaningful parts.** | Scaffolding provides environment, fixtures and boring glue. Never the logic the project exists to teach. |
| 2 | **Every project requires real decisions with real trade-offs.** | Each milestone contains at least one choice with no single right answer, and asks the learner to justify it. |
| 3 | **Decisions are recorded, then reviewed against consequences.** | The learner writes a one-line rationale; later milestones expose what that choice cost. This is the highest-value mechanic in the module. |
| 4 | **Projects are completable but not prescriptive.** | Multiple valid architectures pass. |
| 5 | **Failure is scheduled, not accidental.** | Each project includes injected defects, a performance wall, and a requirement change — because that is what real projects do. |
| 6 | **Evidence is the output.** | What was built, what was decided, what was tested, what was learned. |

---

## 4. Project progression `[RECOMMENDED]`

Ordered by *engineering concern introduced*, not by topic. Each adds exactly one new concern so
the learner is never overwhelmed by novelty.

| # | Project | New concern | Prerequisites |
|---|---|---|---|
| 1 | CLI task tracker | Structure, I/O, tests from the start | M01 |
| 2 | Library data tool | Persistence, schema design, real queries | M04 |
| 3 | REST API for the library | HTTP, contracts, status codes, validation | M09 |
| 4 | Authentication + authorisation | Identity, sessions/tokens, secure defaults | M09 |
| 5 | E-commerce backend | Domain modelling, transactions, money, consistency | M04, M05 |
| 6 | Food-delivery order service | State machines, concurrent state, idempotency | M05 |
| 7 | Chat service | Real-time, connection state, ordering, delivery guarantees | M06 |
| 8 | Notification system | Queues, retries, failure handling, at-least-once semantics | M06 |
| 9 | Ride-booking matching | Geospatial, matching, latency budgets, contention | M06, M07 |
| 10 | Distributed service split | Service boundaries, partial failure, observability | M06, M07, M09 |

**Projects 5 and 6 deliberately mirror Dendo-class domains** — food delivery and ride booking —
because they are rich in genuinely hard engineering (money, state machines, idempotency,
concurrent updates) rather than merely CRUD. `[CONSTRAINT]` They must be generic domain
exercises containing no real product, business or customer specifics.

---

## 5. Project structure

Every project uses the same twelve-part shape, so the learner learns a repeatable engineering
process rather than ten unrelated builds.

| Part | Contents | Learner does |
|---|---|---|
| 1 Requirements | Ambiguous, realistic, incomplete — on purpose | Asks clarifying questions; records assumptions |
| 2 Non-functional requirements | Scale, latency, consistency expectations | Identifies what constrains the design |
| 3 Architecture | Component choice, boundaries | **Decides and justifies** |
| 4 Data model | Schema, keys, indexes, constraints | **Designs it** |
| 5 API contract | Endpoints, payloads, errors, status codes | **Designs it** |
| 6 Milestones | 4–7 vertical slices, each independently working | Implements |
| 7 Tests | Required at each milestone, not bolted on at the end | Writes them |
| 8 Debugging scenario | Injected defect with a realistic symptom | Diagnoses and fixes |
| 9 Change request | A requirement change mid-project | Adapts; discovers the cost of earlier choices |
| 10 Quality review | Checklist against the code they wrote | Self-reviews and refactors |
| 11 Deployment | Container, config, run it | Deploys |
| 12 Extensions | Open-ended stretch work | Optional |

### The decision journal — the module's core mechanic

At parts 3, 4 and 5 the learner records each significant choice in one line, with its reason.
At part 9, the change request is **selected to interact with those choices.** A learner who
denormalised for read speed discovers the write-path cost. One who chose a rigid schema
discovers migration pain.

Nothing is punished. The journal is reopened with the consequence made visible, and the learner
updates it. **This is how trade-off reasoning is taught rather than merely described** — and it
is cheap to author relative to its value, because the scaffolding is the same every time.

---

## 6. Evaluation `[OPEN]` `RQ-18`

The hard problem. A test suite verifies behaviour. It cannot tell whether the design was sound,
and design is most of what this module teaches.

| Mechanism | What it establishes | Honest limit |
|---|---|---|
| Automated functional tests | The thing works | Says nothing about how |
| Automated milestone gates | Slices work independently | Behaviour only |
| Injected-defect resolution | L4 diagnostic competency | Genuine and automatable |
| Change-request accommodation | Design was extensible enough | Partly automatable |
| Static quality checks | Structural signals: duplication, complexity, coupling | Proxy, not judgment |
| Rubric self-assessment against a worked reference | Reflective learning | Self-reported |
| Decision-journal completeness | Reasoning took place | Not reasoning *quality* |
| **Human review** | Actual design quality | **Does not scale with one maintainer** |

**Honest position `[RECOMMENDED]`.** M10 produces **evidence, not a grade.** It reports what
passed, what was diagnosed, what was adapted, what the learner decided and how they assessed
themselves — all traceable. It does not assert "good engineer." Any claim it cannot support, it
does not make.

`[REJECTED]` Mandatory LLM grading (violates principle 9). `[OPTIONAL]` Opt-in self-hosted LLM
review, clearly labelled machine-generated. `[DEFERRED]` Peer review — needs a community that
does not exist.

---

## 7. Execution requirements `[OPEN]` `RQ-14`

M10 is the most execution-hungry module in the product, and **the honest answer today is that
we do not know how much of it can run in a browser.**

| Need | Browser-feasible? |
|---|---|
| Run the learner's code | Python/JS via WASM: plausible. Compiled languages: needs infrastructure. |
| Real database | **Yes** — the MVP already proves this (PGlite/SQLite in WASM) |
| HTTP server + client | `[OPEN]` — service workers may suffice for a teaching-grade API |
| Test runner | Plausible in-browser for interpreted languages |
| Git operations | `[OPEN]` — in-browser Git implementations exist; must be verified, not assumed |
| Containers | **No.** Cannot run a real container in a browser. Either real infrastructure or an honestly-labelled model. |
| Deployment | **No** real deployment without infrastructure |

`[CONSTRAINT]` Where a step cannot be genuinely executed, it is **labelled modelled** with
assumptions stated (principle 10), or the project stops at the last honestly-executable step
and says so. **We will not render a fake deployment and call it a deployment.**

This is the primary reason M10 sits at v1.0: it depends on the execution-infrastructure
questions that `RQ-08` and `RQ-14` must answer first.

---

## 8. Risks

| ID | Risk | Mitigation | Residual |
|---|---|---|---|
| `R21` | Degenerates into copy-along tutorials | Principle 1 enforced in the content review checklist (Doc 07); no milestone ships whose core logic is provided | **Medium** — this is a content-discipline risk, and discipline erodes |
| `R22` | Evaluation credibility — evidence read as certification | §6: report evidence, never a grade; no "certified" language anywhere | Low |
| `R23` | Effort — ten projects of this depth is `XXL` | Ship **2–3 projects well** at v1.0, not ten. Shared twelve-part structure amortises authoring. | Medium |
| `R24` | Scaffolding rot — environments break as tooling moves | Pin versions; `R19` review cadence | Medium |

---

## 9. Scope commitment

| Item | Status |
|---|---|
| M10 in the product vision | **`[CONFIRMED]`** — adopted by owner decision `OD-02` (Choice B), clarified by owner decision **Q-1**. Vision adoption only; **not implementation authorisation.** |
| M10 in committed delivery scope | **Not committed.** v1.0, after M09. |
| First delivery if accepted | **Projects 1–3 only** (CLI → data tool → REST API), as a vertical proof of the twelve-part structure |
| Projects 4–10 | `[DEFERRED]` — **candidates, not planned work.** Gated on the first three validating the format with real learners. |

**`[OWNER-APPROVED Q-1]` The project count, settled.** "Accept the full M10 concept" means:

- **All ten projects stay in the concept as *candidates*** — the progression in §4 is retained in full
  and nothing is deleted from the learning vision.
- **Only 2–3 projects are ever committed** (projects 1–3: CLI → data tool → REST API), per `R23`.
- **The evaluation gate before project 4 is preserved and is not removable.** It is the module's only
  real protection against `R21` (degenerating into copy-along tutorials), because its stated
  mitigation is "content discipline" and the document itself concedes discipline erodes.
- Committing all ten would have added an estimated **280–560 hours** (7 × 40–80 h) and would have
  removed that gate. Both were rejected.
- The twelve-part structure, the project format, the decision journal and the mid-project requirement
  change are all **accepted in full** — they are the substance of the concept and are what make the
  gate meaningful.

**The module is only worth building if the first three projects demonstrably avoid `R21`.** If
learners transcribe rather than decide, the format is wrong and more projects would multiply the
error. That test comes before project 4.
