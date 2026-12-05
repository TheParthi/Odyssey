# ADR-0004 — Define shared contracts early; make provenance mandatory

| | |
|---|---|
| **Status** | **Accepted with conditions** — owner decisions `OD-03` and `OD-05` (`C-12`, `C-13`), 2026-12-04. See §Owner decision. |
| **Date** | 2026-12-03 |
| **Phase** | 0.5 |
| **Refines** | Decision `D-013` (learning engine built minimally, generalised on the second consumer) |
| **Supersedes** | Nothing. `D-013` is refined, not reversed. |
| **Related** | ADR-0001; Phase 0.5 Documents 06, 09, 11 |

---

## Context

Phase 0 decision `D-013` held that shared learning infrastructure should be built minimally and
generalised only on a second real consumer, justified by risk `R12` — abstractions designed
against imagined requirements are fitted to guesses and paid for by every later module.

That judgment was correct. It also conflated two activities with very different cost profiles:

| | Cost if done early | Cost if done late |
|---|---|---|
| **Implementing** shared engines | High — speculative abstractions, paid for repeatedly | Low |
| **Defining** shared contracts | **Very low** — a vocabulary and a few field names | **High** — every module invents its own; retrofitting means rewriting all of them |

Phase 0.5's review of the expanded architecture (10 modules, 5 domain engines) made the second
row concrete. Five engines will emit execution events, timelines, errors and assessment results.
If each invents its own vocabulary, the platform becomes ten websites behind one logo, and
unifying them later means rewriting all of them.

A second and sharper concern emerged. Phase 0 expressed the product's honesty guarantees —
genuine execution, real distinguished from derived distinguished from modelled, curated
animations never conflated with real traces — as **prose, across nine documents** (rules 1–3
and 13, NFR-201–208, FR-304/305). Prose erodes under deadline pressure, and nothing in Phase 0
would have *failed a build* if a modelled value had been rendered as a real one.

Given that these guarantees are the entire product thesis, leaving them to editorial discipline
across ten modules and years of work is the single largest structural weakness found in
Phase 0.

---

## Decision

**Two parts.**

### 1. Define the minimum shared contracts at v0.1; implement only what v0.1 needs

Written down now (cheap): execution lifecycle · timeline and step identity · navigation and
playback · state-inspection shape · error and refusal reporting · provenance · accessibility
representation · assessment result · concept identifiers and edge vocabulary · reproducibility
envelope fields.

Implemented now: **only the SQL studio's own use of them.** No cross-engine event bus, no
generalised trace store, no shared instrumentation framework, no knowledge-graph engine.

`R12` stands in full. No shared engine is built before its second consumer exists.

### 2. Provenance is mandatory, non-defaulting, non-downgradable and test-asserted

Every displayable value carries one of four provenance values:

| Value | Meaning | Display obligation |
|---|---|---|
| `real` | Direct output of a genuine engine execution | May be shown unqualified |
| `derived` | Computed by us from real data, using our own logic | Must state it is a teaching decomposition that the engine may not match |
| `modelled` | Our model; no real execution occurred | Must be labelled `modelled`, assumptions one action away |
| `curated` | Hand-authored educational animation | Must be unmistakably distinct from a learner's own trace |

Rules: no default value · an element without provenance does not render · `curated` and `real`
may never appear in one view · `derived` may sit beside `real` only with the distinction visible
· provenance cannot be downgraded on any render path · every module's tests assert provenance
correctness · **mislabelling is a release blocker, not a cosmetic defect** · provenance is
conveyed to assistive technology, not only visually.

---

## Consequences

### Positive

- **Honesty becomes a build-time property instead of a habit.** This is the point. A violation
  fails a test rather than requiring someone to notice it in review, three years and nine
  modules from now.
- Retrofitting provenance into five engines later — the realistic alternative — is avoided.
- Contract definition costs days; it removes a class of rewrite that would cost months.
- Gives the accessibility requirement (NFR-406) and the reproducibility requirement a concrete
  place to attach, instead of being per-module afterthoughts.
- The provenance vocabulary is itself a *teaching* asset: learners come to read `modelled`
  versus `real` as meaningful, which reinforces the product's thesis rather than merely
  complying with it.

### Negative, and accepted

- A small amount of design work at v0.1 that v0.1 alone does not strictly need. Accepted: this
  is precisely the trade the Context section argues for, and the quantity is days, not weeks.
- Risk of the contracts being *wrong*, since they are defined against one real consumer. Bounded
  deliberately: only the vocabulary is fixed, not the implementation, and a contract may be
  revised by ADR when the second consumer arrives.
- Mandatory provenance adds friction to every display path. **This friction is the feature.**
  If it is ever felt as an obstacle to be worked around, that is the mechanism working.
- Enforceability depends on the stack, which is not yet chosen (`RQ-12`). See the review condition.

### Neutral

- No change to committed module scope. v0.1 remains the SQL Mastery Studio.

---

## Alternatives considered

**A. Leave `D-013` as written — minimal everything, generalise later.**
Rejected. It is right about implementation and wrong about definition. It would leave the
product's core guarantee as prose, and would require unifying five engines' vocabularies
retroactively.

**B. Build the full shared platform now** — event model, trace store, learning engine, knowledge graph.
Rejected. This is `R12` exactly, and now also `R25`. It designs abstractions for nine modules
that do not exist, against requirements that are unvalidated.

**C. Provenance as a documented convention rather than an enforced contract.**
Rejected, and this was the closest call. It is cheaper and it is what most projects do. It also
fails in the specific way that matters: conventions survive while the author remembers them.
Across ten modules, years, and any future contributor, a convention protecting the product's
only real differentiator is not protection.

**D. Provenance only on visualisations, not all displayable values.**
Rejected as too narrow. A fabricated *number* in a results panel or a metrics tile is as
dishonest as a fabricated animation, and M07's simulation output is mostly numbers.

---

## Evidence still needed

- `RQ-21` (spike S13) — can the four-value contract be enforced mechanically in the chosen
  stack, and are all four violation classes caught at build or test time?
- `RQ-22` (spike S17) — are the reproducibility envelope fields sufficient to replay and
  reconcile a stored execution?
- `RQ-24`, `RQ-12` — interactions with the authoring format and the stack choice.

## Review condition

Revisit if `RQ-21` shows the contract cannot be mechanically enforced in the chosen stack. The
response is **not** to weaken the contract to a convention: it is to **weigh enforceability as
a criterion in the stack decision itself**, and only then fall back to a mandatory field plus a
test suite. A stack that cannot express the product's defining property is a poor fit for the
product.


---

## Owner decision — 2026-12-04

**Recorded, not rewritten.** Every section above is the original Phase 0.5 text, unaltered. This
section records the owner's decision and its conditions, per ADR discipline: an accepted ADR's
reasoning is never edited after the fact.

**Decision: ACCEPTED WITH CONDITIONS** (`OD-03`; mechanism accepted at v0.1 via `OD-05`/`C-12`, and
the contract definitions via `OD-05`/`C-13`).

### Conditions, as approved

| # | Condition | Effect on this ADR |
|---|---|---|
| 1 | Domain-specific execution semantics remain independent | No change — already Doc 06 §2 and §6 (*"five honest engines sharing a timeline contract"*; *"No engine may emit provenance it does not own"*) |
| 2 | Provenance must be explicit | No change — Decision part 2, rule 1 |
| 3 | Simulated results must never be represented as real execution | No change — rule 4's intent |
| 4 | Automated conformance testing must be **validated** | `RQ-21` / spike `S13`, authorised under owner decision Q-8 *after* `S8` |
| 5 | **Automatic build failure for every contract violation must not be assumed without validating the enforcement mechanism** | **Qualifies the Decision.** "Non-downgradable", "enforced by test" and "mislabelling is a release blocker" are **aims and policy**, not established properties, until `S13` reports. What is committed at v0.1 is provenance as a **mandatory, non-defaulting field**. The Consequences section's claim that *"honesty becomes a build-time property"* is **not accepted as written** and is read as an aspiration. |
| 6 | Multiple genuinely different learning domains should eventually validate the shared contract | Retained as a **constraint on the roadmap**: the contracts must gain a second consumer before a third module depends on them. The *means* is open — see ADR-0005's deferral and spike `S18`. |

### The `real` / `derived` boundary — resolved by owner decision Q-2

The ADR did not define where `real` ends and `derived` begins at the one case the contract exists for
(a decomposed SQL pipeline stage, `R3`). Owner decision **Q-2** settles it:

> **Provenance describes the nature of the claim being made, not the mechanism that produced the
> value.** A decomposed pipeline stage is therefore **`derived`** — the rows come from a real
> execution, but the claim *"this is what the engine did at this stage"* is ours.

All four categories — `real`, `derived`, `modelled`, `curated` — are preserved. The full mapping table
is in Doc 06 §4. A required short **reason** is added to every `modelled` value.

### Still open

- `RQ-21` / `S13` — whether the four violation classes are mechanically catchable.
- Per-panel provenance with per-value override was never evaluated as an alternative
  (owner-review Doc 05, W-D). Not blocking; worth considering during `S8`.
