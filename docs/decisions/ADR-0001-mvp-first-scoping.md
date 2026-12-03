# ADR-0001 — Build one module excellently before building eight

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-12-03 |
| **Decided by** | Owner, on the architect's recommendation |
| **Supersedes** | — |

---

## Context

The product brief describes an eight-module platform: programming foundations, a twelve-language
academy with real compilation, a DSA studio with two independent visualisation systems, a SQL
studio, an LLD academy with an interactive UML studio, an HLD academy, a system-design
simulation lab with a discrete-event engine, and a CS-fundamentals module — plus a unified
learning engine with paths, assessment, spaced repetition and a knowledge graph.

The brief also sets a phased methodology (Phase 0 → 9) and instructs explicitly: *"Do not
attempt to build everything in one enormous implementation."*

Those two parts of the brief are in tension. The scope statement invites maximum breadth; the
methodology section asks for controlled, sequenced delivery. This ADR resolves that tension.

### What the inventory actually showed

Working through the feature inventory (document 05) made the size concrete:

- The full vision is roughly **25–40× the effort** of the platform foundation plus one module.
- **M02 alone** — twelve languages with real compilation, sandboxing and per-language
  execution visualisation — exceeds the effort of the entire rest of the product.
- **M03's System B** (visualising the learner's own code across twelve languages) is not an
  implementable feature but an open research problem. The state of the art, after a decade of
  specialist work, handles Python and JavaScript well and C/C++ fragilely. Rust and Go step-level
  memory visualisation does not exist in any mainstream tool.
- The real cost centre is **content, not code**: curriculum and curated animations are the
  `XL`/`XXL` items while most engineering work is `M`/`L`.

### The constraint that matters most

This is a **single-maintainer project**, built by someone learning the domain as they go,
alongside several other active projects. That is not a reason to lower ambition, but it is a
hard input to sequencing. A plan that would work for a funded team of fifteen is not a plan
for one person; it is a way of guaranteeing nothing ships.

---

## Decision

**Odyssey will be built one module at a time, to genuine completeness, in a dependency- and
risk-ordered sequence. v0.1 contains the platform foundation and exactly one learning module.**

Specifically:

1. The eight-module vision is **retained in full** as the product's destination. Nothing is
   removed from the vision; items are sequenced, not cancelled.
2. v0.1 is **narrow and complete** rather than broad and partial.
3. Each version is **independently shippable and independently useful**.
4. Modules are sequenced by dependency and risk (document 05 §2), not by appeal. A module may
   not be started early because it is exciting.
5. Research-grade items are **spiked before they are scheduled**, and deferred until spiked.
6. Two deliberate departures from the brief's implied ordering:
   - M03 **System A ships without System B** (v0.4 vs v0.6).
   - M02 begins with **2–3 languages, not 12**.

---

## Consequences

### Positive

- Something real and complete exists early, which is the strongest available defence against
  `R10` (motivation decay over a multi-year scope). Having shipped once is what sustains a project.
- The MVP proves the entire product thesis — real engine, real execution, honest visualisation —
  end to end, on one module. If the thesis is wrong, we learn it in months, not years.
- Risk is front-loaded as *research* and back-loaded as *build*: the expensive and dangerous
  infrastructure (sandboxing, hosting cost, security) is deferred until the product has
  demonstrated it deserves to exist.
- Reuse becomes real rather than speculative. The animation control layer, split-workspace
  layout and assessment engine are built for a concrete first consumer in v0.1 and generalised
  against a concrete second consumer later — which is how abstractions become correct.
- The MVP is nearly free to run (≈ $0–5/month), because the chosen first module needs no
  execution server.

### Negative, and accepted

- The complete vision is **years** away. Honest, and better said now than discovered later.
- Early versions will be criticised as narrow. Accepted: narrow and excellent beats broad and
  broken, for a learning product more than most.
- A shared learning engine built for one module, then generalised, will need rework when the
  second and third modules arrive. This is accepted deliberately in preference to `R12`
  (abstractions designed against imagined requirements).
- Deferring M02 means "multi-language platform" cannot be claimed for some time. We will not
  claim it before it is true.

### Neutral

- The brief's phase methodology is unaffected; this ADR governs *scope per phase*, not the phases.

---

## Alternatives considered

**A. Build all eight modules in parallel, as the scope statement implies.**
Rejected. This is `R2` (scope collapse), the most common death of ambitious solo projects:
every module reaches ~30% and none becomes usable. A platform that is 30% of eight things
teaches nobody anything.

**B. Build the full architecture and shared engines first, then add modules.**
Rejected. Designing a generalised execution event model, learning engine and plugin system
before a single real consumer exists produces abstractions fitted to guesses (`R12`). The
cost of that mistake is paid repeatedly, by every later module forced to fit it.

**C. Build thin versions of all eight modules, then deepen each.**
Rejected, though more defensible than A. A shallow DSA studio without real execution
visualisation is a worse product than no DSA studio, because it makes the same promise as the
competition and breaks it. The differentiator only exists at depth.

**D. Start with the cheapest module (M06 HLD — almost pure content).**
Rejected. It would ship fastest and prove nothing. M06 requires no execution, no
visualisation and no honesty guarantees, so it tests none of the product's actual claims. The
first module must validate the thesis, not dodge it.

---

## Review condition

Revisit if the project gains sustained additional contributors, which changes the single-maintainer
constraint that drives this decision. Note that the mitigations for `R10` — one-command
self-hosting, data-driven content authoring, honest documentation — are precisely what would
make that outcome possible.
