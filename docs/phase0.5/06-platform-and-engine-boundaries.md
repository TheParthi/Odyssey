# 06 — Shared Platform & Engine Boundaries

Phase 0.5 · Odyssey · 2026-12-03

**This document defines requirements and contracts. It does not implement them.** No code, no
schemas committed to, no interfaces frozen. Per the brief: *"Do not prematurely implement these
contracts."*

---

## 1. Refining Phase 0's position

Phase 0 decision `D-013` held that the learning engine should be built minimally and
generalised on the second real consumer, not the first — justified by risk `R12` (abstractions
designed against imagined requirements).

**That position was right and incomplete.** It conflated two different things:

| | Cost if done early | Cost if done late |
|---|---|---|
| **Implementing** a shared engine | High — abstractions fitted to guesses, paid for by every later module | Low |
| **Defining** a shared contract | **Very low** — a naming scheme and an event vocabulary | **High** — every module invents its own; retrofitting means rewriting all of them |

Phase 0 correctly resisted premature *implementation* and under-weighted the cheapness of
premature *definition*. The brief's framing is sharper than Phase 0's and is adopted:
establish the **minimum shared contracts** necessary to prevent incompatible module
implementations, and implement **nothing** beyond what v0.1 needs.

`[RECOMMENDED]` Refine `D-013` accordingly. **Not a reversal** — `R12` stands, and no engine
gets built early. Recorded as change `C-04` in Document 13.

---

## 2. The architectural mistake to avoid

The brief warns against a universal execution engine assuming all domains behave alike. That
warning is correct, and the trap is specific:

- A **SQL execution** is one statement producing a result set, with a plan and no step sequence
  the engine will reveal.
- A **program execution** is a long sequence of line-level events with mutable state.
- A **DSA trace** is a program execution plus data-structure semantics layered on top.
- An **object interaction** is a sequence of method calls over an object graph.
- An **architecture simulation** is a discrete-event model over simulated time, with no real
  execution at all.

Forcing these into one engine would require the abstraction to be either so thin it does
nothing, or so loose that "execution event" means nothing in particular. **Both are worse than
five honest engines sharing a timeline contract.**

`[RECOMMENDED]` **Shared platform + domain-specific engines.** Shared: the things genuinely
common to all — identity, timeline, navigation, inspection, accessibility, reproducibility,
assessment reporting. Domain-specific: everything about what an event *means*.

---

## 3. What is genuinely shared

A capability belongs here only if it is identical across **at least three** domains. Anything
else stays domain-specific.

| Contract | What it covers | Shared? |
|---|---|---|
| **Execution lifecycle** | requested → preparing → running → completed / failed / timed-out / refused | ✅ all five domains |
| **Timeline** | An ordered sequence of steps with stable ids, navigable forward and backward | ✅ all five |
| **Navigation & playback** | step forward/back, jump to step, restart, play, pause, speed, scrub | ✅ all five |
| **State inspection** | "what is true at step N" — the *shape* is shared; the content is not | ✅ shape only |
| **Error reporting** | Structured: raw engine message + position + plain-English layer, raw never discarded | ✅ all five |
| **Refusal** | A first-class outcome: the engine declines and says why (Phase 0 FR-315) | ✅ all five |
| **Provenance** | `real` · `derived` · `modelled` · `curated` — see §4. **The most important shared contract.** *(corrected G-9: `curated` was omitted here while §4 and ADR-0004 define four values. `curated` is the category that guards Phase 0 rule 13, so its omission from this table was the worst possible place for it.)* | ✅ all five |
| **Accessibility representation** | Every visualisation exposes its underlying data as navigable structure | ✅ all five |
| **Reproducibility envelope** | See §5 | ✅ all five |
| **Assessment result** | Outcome, evidence reference, competency level, hints used, attempt number | ✅ all five |
| **Concept identifiers** | Stable ids + edge vocabulary (Document 03 §8) | ✅ all content |
| — | | |
| Event *semantics* | What a "step" means | ❌ domain-specific |
| Visual language | How a step is drawn | ❌ domain-specific |
| Instrumentation | How events are captured | ❌ domain-specific |
| State model | What state consists of | ❌ domain-specific |

---

## 4. The provenance contract — the most important one

`[RECOMMENDED]` Every displayed element carries a provenance value. This is the mechanism that
turns principles 1, 2, 3 and 10 from intentions into something enforceable by a test.

| Provenance | Meaning | Example | Display obligation |
|---|---|---|---|
| `real` | Direct output of a genuine engine execution | SQL result set; real `EXPLAIN ANALYZE`; captured Python trace | May be shown without qualification |
| `derived` | Computed by us *from* real data, using our own logic | SQL logical pipeline stages | Must state it is a teaching decomposition and that the engine may differ |
| `modelled` | Produced by our model; no real execution occurred | M07 simulation metrics; M08 CPU stepper; M09 container build | Must be labelled `modelled`, with assumptions reachable in one action |
| `curated` | Hand-authored educational animation | M03 System A | Must be unmistakably distinct from a learner's own trace |

### The `real` / `derived` boundary `[OWNER-APPROVED Q-2]`

The four categories were clear in general and undefined in the one case they exist for. Risk `R3`
establishes that a SQL engine does not expose intermediate result sets, so showing per-stage rows
requires decomposing the query into separate executions. Those rows come from a **real** engine
executing queries **we** constructed. `real` or `derived`? Nothing said.

> **The rule: provenance describes the nature of the *claim being made*, not the mechanism that
> produced the value.**

| Case | Tag | Why |
|---|---|---|
| A query the learner wrote, executed, result set shown | `real` | The claim is "the engine returned these rows", and it did |
| A real `EXPLAIN ANALYZE` plan, shown as the plan | `real` | Same |
| A pipeline stage's rows, obtained by executing a query **we** decomposed | **`derived`** | The rows came from a real execution, but the claim — "this is what the engine did at this stage" — is **ours**. The decomposition is our teaching model, and `R3` says the engine may not have done it this way at all. |
| A row count we computed from real output | `derived` | Our arithmetic over real data |
| M07 simulation metrics | `modelled` | No execution occurred |
| M03 System A animation | `curated` | Hand-authored |

This resolves `R3`'s honesty problem **inside** the provenance contract rather than beside it: the
derived pipeline is honestly labelled as our decomposition, and Phase 0 `FR-304`'s requirement that
the distinction be visible is what the `derived` display obligation already enforces.

`[OWNER-APPROVED Q-2]` **All four categories are preserved.** None is merged, renamed or removed.

**A required reason on `modelled`.** Every `modelled` value carries a short reason, so that
*"necessarily modelled — a browser cannot produce real lock contention"* is distinguishable from
*"we could not run it here"*. The first is honest; the second should feel like a defect.

### Rules

1. Provenance is **mandatory**, with no default. An element without provenance does not render.
2. Mixing `curated` and `real` in one view is **forbidden** (Phase 0 rule 13 / NFR-202).
3. `derived` may sit beside `real` **only** with the distinction made visible (Phase 0 FR-304).
4. Provenance is **not downgradable at render time** — a `modelled` value must not be displayed as
   `real` by any code path. **`[OWNER-APPROVED OD-03 condition]` This is an *aim*, not an established
   property.** Mechanical enforcement is unverified until `RQ-21` / spike `S13`, and the ADR's own
   Negative section concedes it depends on a stack not yet chosen. What **is** committed at v0.1 is
   provenance as a **mandatory, non-defaulting field**. Enforceability is to be weighed as a
   criterion in the stack decision itself (`S8`), not assumed.
5. Every module's test suite asserts provenance correctness. **Mislabelling is treated as a release
   blocker**, not a cosmetic defect — by policy, pending `RQ-21` evidence that it can be caught
   mechanically.

**Why this matters structurally.** Phase 0 stated the honesty rules as prose in nine documents.
Prose erodes. A mandatory, non-defaulting field turns a writing habit into a code-level rule. Whether
it can be made to *fail the build* is `RQ-21`'s question — **not a property to claim in advance.**
Even as a mandatory field alone it is the highest-leverage architectural requirement in Phase 0.5.

---

## 5. Reproducible execution `[RECOMMENDED]` — absent from Phase 0

Phase 0 had no reproducibility concept at all. This is a real gap: **a product claiming "what
you see actually happened" cannot verify that claim about a past execution it cannot reproduce.**
Without reproducibility, NFR-207 (reconciliation) can only test the present build, and no
learner, contributor or maintainer can ever investigate a disputed trace.

An execution record should carry, where technically possible:

| Field | Purpose |
|---|---|
| Source or query text | What ran |
| Input data / dataset identity + version | What it ran on |
| Engine identity and version | PGlite x.y.z, CPython 3.x — dialect and behaviour depend on it |
| Instrumentation version | Trace semantics change as the tracer changes |
| Event schema version | Lets stored traces be read by later code |
| Configuration | Limits, flags, isolation level |
| Random seed | **Required** for M07 simulation; without it, simulation is unreproducible by definition |
| Platform notes | Browser/OS where timings are involved |
| Content version | Which lesson revision produced the expectation |
| Timestamp | |

### Uses

1. **Validation** — a stored execution can be replayed and reconciled (NFR-207 becomes
   historically meaningful, not just build-local).
2. **Bug reports** — a learner can report "this trace looks wrong" with enough context to
   investigate.
3. **Content CI** — every lesson's exercises re-verified against the shipped engine on every
   build (Phase 0 AC-MVP-16), with failures attributable to engine, content or instrumentation.
4. **Honest timing claims** — performance numbers become interpretable rather than anecdotal.

`[CONSTRAINT]` Full reproducibility is **not always achievable**. Wall-clock timings vary by
machine; concurrency is non-deterministic; browser scheduling is not controllable. **Where
exact reproduction is impossible, the record says so** rather than implying determinism it does
not have.

`[DEFERRED]` Implementation. `[RECOMMENDED]` as an architectural requirement that Phase 2 must
design for — because retrofitting provenance and reproducibility into five engines later is
precisely the expensive mistake §1 describes.

---

## 6. Domain engine boundaries

Each engine owns its semantics entirely and conforms only to §3's contracts.

| Engine | Owns | Provenance it emits | Key constraint |
|---|---|---|---|
| **SQL** (M04) | Parsing, decomposition, plan interpretation, result sets | `real` results and plans; `derived` pipeline; `modelled` concurrency | Cannot expose true intermediate rows (`R3`) |
| **Program** (M01, M02, M09) | Compilation/interpretation, sandboxing, line-level tracing | `real` | Per-language instrumentation; needs infrastructure |
| **DSA trace** (M03) | Data-structure semantics over program events; divergence detection | `real` for System B; `curated` for System A | **Never substitutes an expected trace for an incorrect one** |
| **Object interaction** (M05) | Object graph, method dispatch, diagram generation | `real` where executed; `derived` for generated diagrams | One-directional only; no round-trip guarantee |
| **Simulation** (M07) | Discrete-event model, scheduling, failure propagation | `modelled` — **always** | Requires seed for reproducibility; never a production measurement |

**No engine may emit provenance it does not own.** The simulation engine cannot emit `real`.
The DSA engine cannot emit `curated` for a learner's own code. These are structural prohibitions.

---

## 7. Architectural constraints

| ID | Constraint | Status |
|---|---|---|
| AC-1 | Modular monolith. Distributed services require documented justification. | `[CONFIRMED]` Phase 0 NFR-704 |
| AC-2 | Learner code never executes in the application's server process. | `[CONFIRMED]` NFR-301 |
| AC-3 | Client-side execution preferred wherever it is honest and feasible — it preserves cost, security and offline posture simultaneously. | `[RECOMMENDED]` |
| AC-4 | Engines are independently testable without the UI. | `[RECOMMENDED]` |
| AC-5 | A module may not reach into another module's internals; only contracts. | `[RECOMMENDED]` |
| AC-6 | Content is data, never code. | `[CONFIRMED]` FR-410 |
| AC-7 | Shared contracts are **defined** at v0.1 and **implemented** only as v0.1 requires. | `[RECOMMENDED]` — this is the whole of §1 |
| AC-8 | Provenance is mandatory and non-defaulting. | `[RECOMMENDED]` — §4 |
| AC-9 | Every visualisation exposes an accessible data equivalent. | `[CONFIRMED]` FR-317 |

---

## 8. What v0.1 must actually do

Deliberately minimal — the point of §1 is that definition is cheap and implementation is not.

| Define (cheap, do now) | Implement (only as M04 needs) | Defer entirely |
|---|---|---|
| Provenance vocabulary | Provenance on SQL elements | Cross-engine event bus |
| Timeline + navigation contract | SQL timeline + playback | Generalised trace store |
| Error/refusal shape | SQL errors and refusals | Shared instrumentation framework |
| Concept id + edge vocabulary | SQL concept ids | Knowledge-graph engine |
| Assessment result shape | SQL assessment results | Cross-module competency rollup |
| Reproducibility envelope fields | Engine + content version capture | Full replay and validation tooling |
| Accessibility representation contract | SQL stage data as a table | Generalised a11y renderer |

**One sentence of guidance for Phase 2:** write the vocabulary down, implement one consumer,
and resist the urge to build the second consumer's abstraction before the second consumer
exists.
