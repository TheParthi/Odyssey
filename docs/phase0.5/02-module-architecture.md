# 02 — Complete Product Module Architecture

Phase 0.5 · Odyssey · 2026-12-03

---

## 1. Changes to the Phase 0 inventory

Phase 0 defined eight modules plus one cross-cutting engine. Phase 0.5 makes four changes.

| Change | What | Why |
|---|---|---|
| **M08 narrowed** | "CS Fundamentals" becomes **CS Foundations** (theory only). Git, testing, CI/CD, Docker, HTTP, security practice move out. | Phase 0 made M08 a grab-bag of unrelated things. Theory ("how does a CPU execute an instruction") and practice ("resolve this merge conflict") are different disciplines, taught differently, assessed differently, and ageing at different rates. |
| **M09 added** | **Engineering Practice** — Git, testing, debugging, APIs, auth, build/packaging, containers, CI/CD, deployment, observability, secure coding, refactoring, incidents. | These are what a working engineer does daily and what self-taught learners most conspicuously lack. Distributing them across other modules — Phase 0's approach — guarantees none is taught properly. Full spec: Document 05. |
| **M10 added** | **Project Engineering Lab** — integrative, multi-milestone projects. | **Phase 0's single largest omission.** Its arc ended at understanding and never reached building. Full spec: Document 04. |
| **X2 added** | **Interview & Career mode** — a cross-cutting *mode*, explicitly **not** a module. | Reasoning in §4. |

**Module IDs M01–M07 are unchanged**, deliberately. Renumbering so SQL becomes "M05" would
invalidate every reference in Phase 0 and in ADR-0002 for cosmetic tidiness. Stable identifiers
beat tidy ones.

---

## 2. The inventory

| ID | Module | Status | In roadmap at | Primary risk |
|---|---|---|---|---|
| M01 | Programming Foundations | `[CONFIRMED]` | v0.3 | Content volume |
| M02 | Programming Language Academy | `[CONFIRMED]` `[DEFERRED]` | v0.5+ | Sandbox cost + security (`R4`) |
| M03 | DSA Mastery Studio | `[CONFIRMED]` | A: v0.4 · B: **v0.7** *(corrected G-2; this table previously said v0.6, contradicting Document 10's roadmap. Document 10 is the sole statement of committed scope and is the authority.)* | System B is research-grade (`R1`) |
| **M04** | **SQL Mastery Studio** | `[CONFIRMED]` | **v0.1 — MVP** | Pipeline-vs-plan honesty (`R3`) |
| M05 | LLD Academy | `[CONFIRMED]` | v0.7 | Diagram↔code consistency |
| M06 | HLD Academy | `[CONFIRMED]` | v0.8 | Content-bound; low technical risk |
| M07 | System Design Simulation Lab | `[CONFIRMED]` | v0.9 | Simulation fidelity + honest labelling |
| M08 | CS Foundations *(narrowed)* | `[CONFIRMED]` *(scope changed)* | v0.8 | Content volume |
| **M09** | **Engineering Practice** | `[RECOMMENDED]` **new** | v0.6 | Environment realism; content ageing (`R19`) |
| **M10** | **Project Engineering Lab** | `[RECOMMENDED]` **new** | v1.0 | Evaluation credibility; effort |
| X1 | Learning & Competency Engine | `[CONFIRMED]` | minimal v0.1, grows | Premature abstraction (`R12`) |
| **X2** | **Interview & Career mode** | `[RECOMMENDED]` **new** | v0.7+ | Must not become the product's centre |
| **X3** | **Content Platform** | `[RECOMMENDED]` **new (elevated)** | v0.1 minimal, real at v0.3 | The mitigation for `R6` |

**X3 is an elevation, not an invention.** Phase 0 had content authoring as requirement FR-410
and research question `RQ-07`. Treating the mitigation for a top-three critical risk as a file
format question was an internal contradiction in Phase 0. It is now a first-class subsystem
(Document 07).

---

## 3. Module specifications

### M04 — SQL Mastery Studio `[CONFIRMED]` · **MVP**

| | |
|---|---|
| **Purpose** | Teach relational thinking and SQL through genuine execution against a real engine |
| **Audience** | P1, P2, P3, P5 — the only module critical to all three primary personas at once |
| **Learning outcomes** | Model data relationally; write correct queries up to window functions; read a real execution plan; reason about index effect; explain *why* a result has the rows it has. **At v0.1 the last outcome only** (explain *why* a result has the rows it has) — the others arrive with v0.15+ content. |
| **Functional scope** | Unchanged from Phase 0 FR-1xx–FR-4xx as the **module's** scope: fundamentals → DDL/DML → joins → aggregation → subqueries → CTEs → recursive CTEs → window functions → indexes → optimisation → transactions → ACID → isolation → locks → normalisation → views → triggers → procedures → plans → design |
| **v0.1 curriculum** | `[OWNER-APPROVED Q-11]` **~12 units only: fundamentals → DDL/DML (minimal) → joins → aggregation/grouping, terminating at the duplicate-row `LEFT JOIN`.** Engine, workspace and visualisation capability are **not** reduced — only the published curriculum is. |
| **Deferred to v0.15** | `[OWNER-APPROVED Q-11]` Subqueries, CTEs, recursive CTEs, window functions, indexes, optimisation, transactions/ACID/isolation/locks, normalisation, views, triggers, procedures, plan reading, schema design. **Content-only release** — no new engine, UI or research work. Deferred, not deleted. |
| **Interactive experiences** | Query workspace; schema browser; stage-by-stage pipeline; real plan tree; join fan-out visual; group/having visual; index A/B comparison; transaction commit/rollback |
| **Execution** | Real PostgreSQL-compatible engine in WASM, client-side. `[OPEN]` engine choice `RQ-01` |
| **Visualisation** | Logical pipeline (derived, labelled) **and** physical plan (real engine output), with divergence surfaced |
| **Dependencies** | Platform foundation only. No execution server. |
| **Risks** | `R3` honesty; `R5` WASM payload; `R15` data loss *(new)* |
| **Limits** | No genuine concurrency; `EXPLAIN ANALYZE` reflects the WASM build, not a production server |
| **Future** | Second engine; dialect comparison; import/export; 7 more practice databases |

### M08 — CS Foundations `[CONFIRMED]` *(scope narrowed)*

| | |
|---|---|
| **Purpose** | Make computer science theory concrete and manipulable instead of textbook-abstract |
| **Audience** | **P7 (CS student)** primarily; P1 and P2 for grounding |
| **Outcomes** | Explain how an instruction executes; reason about the memory hierarchy; explain stack vs heap; reason about scheduling and context switching; diagnose a deadlock; trace an HTTP request through DNS/TCP/TLS; explain how data is represented |
| **Scope** | Computer architecture · binary and number systems · Boolean algebra and logic gates · CPU, registers, instruction execution · memory hierarchy · RAM, stack, heap · operating systems · processes and threads · scheduling and context switching · concurrency and synchronisation · deadlocks · networking · TCP/IP, DNS, HTTP, TLS · storage and filesystems · virtualisation · compilers and interpreters · runtimes · data representation |
| **Moved out to M09** | Git, testing, REST practice, CI/CD, Docker, secure coding, monitoring |
| **Execution** | Mostly none. This is the one module where **simulation is the honest default** — you cannot run a real CPU pipeline or a real scheduler in a browser. |
| **Visualisation** | Interactive models: logic-gate builder; register/instruction stepper; stack-vs-heap allocation; scheduler timeline; deadlock graph; packet journey |
| **Honesty requirement** | **Every M08 interactive is a model and must be labelled `modelled` with its assumptions stated.** This module carries the highest fabrication risk in the product precisely because the real thing is unobservable. |
| **Dependencies** | Platform foundation; no execution infrastructure |
| **Risks** | `R18` *(new)* mislabelling models as real; content volume (`R6`) |

#### Which M08 concepts earn an interactive, and which stay text

Being selective here is how `R6` is survived. Interactivity is expensive; it must buy understanding.

| Interactive — the mental model is the whole lesson | Text + diagram — interactivity adds nothing |
|---|---|
| Logic gates → adder (build it, see it work) | History of computing |
| Instruction execution through registers (step it) | Instruction-set taxonomies |
| Stack vs heap allocation (watch frames and objects) | Memory terminology glossaries |
| Scheduling / context switching (timeline, change the policy) | Scheduler algorithm catalogues |
| Deadlock (create one from four conditions) | Formal deadlock proofs |
| Cache hit/miss and locality (change access pattern, see effect) | Cache taxonomy |
| DNS → TCP → TLS → HTTP request journey | RFC detail |
| Binary/hex/two's-complement/float representation (convert, see bits) | Number-system history |
| Virtual↔physical address translation | Hypervisor product comparisons |

### M09 — Engineering Practice `[RECOMMENDED]` **new**

Purpose, scope and the read/interact/execute/debug/build determination per topic: **Document 05.**

| | |
|---|---|
| **Purpose** | Teach what an engineer actually does between "I understand the concept" and "it is running in production" |
| **Audience** | P2 and P7 critically; P1 after M01; P3 for gaps |
| **Outcomes** | Use Git confidently including conflicts; write meaningful tests; debug from a stack trace; design and consume a REST API; containerise an app; build a CI pipeline; read logs and metrics; investigate an incident; recognise and repay technical debt |
| **Execution** | Substantial and the hard part: a realistic Git repository, test runner, HTTP client/server and container lifecycle. `[OPEN]` `RQ-14` — how much is genuinely executable in-browser vs necessarily simulated |
| **Risks** | `R19` *(new)* fastest-ageing content in the product; `R20` *(new)* simulated environments that teach habits which do not transfer |
| **Dependencies** | M01 (needs a language); partially M04 |

### M10 — Project Engineering Lab `[RECOMMENDED]` **new**

Full specification: **Document 04.**

| | |
|---|---|
| **Purpose** | Integrate everything into building real software, with real engineering decisions made by the learner |
| **Audience** | P2 above all — this is where "evidence of capability" comes from |
| **Outcomes** | Take a requirement to a working, tested, deployed system; make and defend architecture decisions; produce portfolio evidence |
| **Dependencies** | **The most dependent module in the product**: M01, M04, M05, M06, M09. Correctly last. |
| **Risks** | `R21` *(new)* degenerating into copy-along tutorials; `R22` *(new)* evaluation credibility without human review |

### M01–M03, M05–M07 — carried forward

Unchanged from Phase 0 document 05 except as noted.

| Module | Note from this review |
|---|---|
| **M01 Programming Foundations** | `[CONFIRMED]`. Browser-executable language only (Pyodide or JS) to preserve the zero-cost, zero-sandbox position. Gains the memory-model visuals shared with M08. |
| **M02 Language Academy** | `[CONFIRMED]` `[DEFERRED]`. **New hard rule:** a language is not listed as supported until its execution *and* instrumentation have been demonstrated. Starts at 2–3 languages. We will not advertise 12 and ration them. |
| **M03 DSA Studio** | `[CONFIRMED]`. System A at v0.4, System B at v0.6, one language. **Reaffirmed:** an incorrect trace is never replaced by the reference solution's trace. Divergence detection is a feature, not an error path. |
| **M05 LLD Academy** | `[CONFIRMED]` with one honesty correction below. |
| **M06 HLD Academy** | `[CONFIRMED]`. Lowest technical risk; almost pure content. Case studies must state trade-offs explicitly, not just final architectures. |
| **M07 Simulation Lab** | `[CONFIRMED]`. Every metric is modelled output and labelled as such, with assumptions one action away. Never presented as a production measurement. |

#### M05 correction — no round-trip consistency guarantee

The original brief asked for diagram-to-code generation, code-to-diagram visualisation and
object-interaction execution, while warning against promising consistency that cannot be
enforced. **That warning is correct and binding.** Bidirectional diagram↔code synchronisation
is an unsolved problem in commercial CASE tooling with far more resources.

`[CONFIRMED]` M05 supports **one-directional generation** (diagram → starter code) and
**one-directional visualisation** (code → diagram), each labelled with its direction and
generation time. **No automatic round-trip consistency is claimed.** Where a diagram and code
have diverged, the product says they have diverged; it does not silently reconcile them.
`[REJECTED]`: automatic bidirectional sync.

---

## 4. Interview & Career — mode, not module `[RECOMMENDED]`

The brief asked whether interview preparation deserves a dedicated experience. **It deserves a
dedicated experience. It does not deserve a module.** This is a considered disagreement with the
most obvious reading of the brief.

**Why not a module.** A module needs its own curriculum. An interview-prep curriculum is
necessarily a *restatement* of M03, M04, M05, M06 and M08 content in interview form. That
produces three failures:

1. **Content duplication**, against a product whose top-three risk is content volume. Every
   interview lesson is a second copy of something, with a second maintenance cost.
2. **It inverts the product's purpose.** The moment interview prep is a destination, it
   competes with understanding for the learner's attention — and it wins, because it feels
   more urgent. The platform then optimises for passing screens, which is what we exist to
   replace (Document 01 §2).
3. **It fragments mastery.** A learner "finishing interview prep" without the underlying
   modules would hold a mastery claim the competency model cannot support.

**What it is instead.** A cross-cutting **mode** applied over existing content:

| Capability | Status |
|---|---|
| Timed assessment over any module's existing items | `[RECOMMENDED]` |
| Mock interview flow: clarify → approach → implement → analyse → defend | `[RECOMMENDED]` |
| **Explain-your-decision prompts** — the learner states *why*, which is what interviews actually test | `[RECOMMENDED]` — highest value, lowest cost |
| Code-review exercises (read someone else's code, find the defect) | `[RECOMMENDED]` |
| Practical debugging under time pressure | `[RECOMMENDED]` |
| Readiness view: competency coverage across modules, with gaps named | `[RECOMMENDED]` |
| A separate interview curriculum | `[REJECTED]` — duplicates content, inverts purpose |
| Company-specific question banks | `[REJECTED]` — ages instantly, pure memorisation, no understanding value |

**Consequence:** interview readiness becomes a *view over demonstrated competency* rather than
a separate thing to grind. That is both cheaper to build and truer to the product thesis.

---

## 5. Cross-cutting subsystems

| ID | Subsystem | Role | Document |
|---|---|---|---|
| X1 | Learning & Competency Engine | Competency levels, assessment, prerequisites, weak-area detection, transparent recommendation | 03 |
| X2 | Interview & Career mode | A lens over X1 and module content | §4 above |
| X3 | Content Platform | Authoring, validation, educational review, versioning, publishing | 07 |
| — | Shared platform contracts | Execution lifecycle, event timeline, playback, state inspection, accessibility representation, reproducibility | 06 |
| — | Design system & shell | Navigation, workspace patterns, search, responsive, a11y | 08 |

---

## 6. Dependency map

```
            ┌───────────────────────────────────────────────┐
            │ PLATFORM FOUNDATION                            │
            │ shell · design system · split workspace        │
            │ routing · progress · minimal assessment        │
            │ X3 content platform · shared contracts (Doc 06)│
            └───┬──────────────┬──────────────────┬──────────┘
                │              │                  │
      ┌─────────▼────┐  ┌──────▼───────┐   ┌──────▼─────────┐
      │ M04 SQL ●MVP │  │ M08 CS Found.│   │ M06 HLD        │
      │ no exec svr  │  │ M01 Foundat. │   │ content-bound  │
      └─────────┬────┘  └──────┬───────┘   └──────┬─────────┘
                │              │                  │
                │     ┌────────▼────────┐         │
                │     │ EXECUTION INFRA │         │
                │     │ sandbox·workers │         │
                │     │ (needs a server)│         │
                │     └────────┬────────┘         │
                │              │                  │
        ┌───────▼──────┐ ┌─────▼──────┐  ┌────────▼───────┐
        │ animation    │ │ M02 Langs  │  │ M07 Simulation │
        │ control layer│ │ M03 DSA A/B│  │ Lab            │
        │ (from M04)   │ └─────┬──────┘  └────────────────┘
        └──────────────┘       │
                         ┌─────▼──────┐   ┌───────────────┐
                         │ M09 Eng.   │──▶│ M05 LLD       │
                         │ Practice   │   └───────┬───────┘
                         └─────┬──────┘           │
                               └────────┬─────────┘
                                        │
                              ┌─────────▼──────────┐
                              │ M10 PROJECT LAB    │
                              │ integrates         │
                              │ M01·M04·M05·M06·M09│
                              └────────────────────┘
```

**What the map confirms.** M04 still depends on nothing but the platform foundation — the
central argument of ADR-0002 survives the expanded architecture untouched. M10 is the most
dependent module in the product and is correctly last. M09 sits between the execution
infrastructure and M10, which is why it lands at v0.6.

---

## 7. Honest effort impact

| Scope | Phase 0 estimate | Phase 0.5 estimate |
|---|---|---|
| Platform foundation + M04 (v0.1) | 1× | **1×** — unchanged |
| Full vision | ~25–40× *(withdrawn)* | **at least an order of magnitude larger than the MVP (the multiple is not estimable with the data available — correction G-3)** |

The two new modules and the elevated content platform add roughly 10–15× the MVP in effort.
**This expands the vision and changes committed scope by nothing.** v0.1 is identical to what
Phase 0 specified.

Stating it plainly: Phase 0.5 made the destination further away and more worth reaching. It did
not make the next step bigger. If the two cannot be held apart, Phase 0.5 has done harm rather
than good — which is why Document 10's roadmap, not this document, is the statement of
commitment.
