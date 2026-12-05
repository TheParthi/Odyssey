# 05 — ADR-0004 and ADR-0005: Independent Review

Owner review · Odyssey · 2026-12-04

Both ADRs are **Proposed**, neither supersedes anything, and both were read in full for this
review. An ADR — architecture decision record — is a short document stating one decision, why it
was taken, what was rejected and what it costs. The value of the form is that a future reader can
reconstruct the reasoning; the danger is that a well-written one feels settled before it is.

---

## ADR-0004 — Define shared contracts early; make provenance mandatory

### Is the decision sound?

**Mostly yes, and in two unequal halves.**

**Part 1 — define the contracts at v0.1, implement only what v0.1 needs.** [ANALYSIS] Sound. The
ADR's central move is to split Phase 0's decision `D-013` into two activities that `D-013`
conflated: *implementing* shared infrastructure (expensive early, cheap late — so defer, which
`D-013` got right) and *defining* a shared vocabulary (cheap early, expensive late — which
`D-013` deferred wrongly). The asymmetry table in the Context section is the strongest piece of
reasoning in Phase 0.5. Five engines each inventing their own word for "step" is a real and
well-attested failure mode, and unifying vocabularies retroactively genuinely does mean rewriting
every consumer. The ADR also explicitly preserves `R12` ("no shared engine is built before its
second consumer exists"), so it refines `D-013` without reversing it — which is what it claims.

**Part 2 — provenance is mandatory, non-defaulting, non-downgradable and test-asserted.** The
*mandatory and non-defaulting* half is sound and important. **The *non-downgradable* and
*mislabelling fails the build* half is over-claimed.**

### Where it is weak

**W-A: the enforcement claim exceeds the evidence.** The Consequences section states that
"honesty becomes a build-time property instead of a habit… a violation fails a test rather than
requiring someone to notice it". Three paragraphs later the Negative section concedes
"enforceability depends on the stack, which is not yet chosen (`RQ-12`)". **The ADR therefore
asserts a property in its benefits that it admits is unverified in its costs.** Making a field
required is easy in any reasonable stack. Making a `modelled` value structurally incapable of
reaching a `real` display path, across every rendering route, for years, is a much stronger
guarantee and needs type-level techniques plus lint rules plus review discipline. Calling it a
build-time property before `RQ-21` runs is precisely the kind of overclaim Odyssey exists to
avoid — and it is being made about Odyssey's own honesty mechanism, which makes it the worst
possible place for it.

**W-B: the `real`/`derived` boundary is undefined at the exact case it exists for.** The four
categories are clear in general and ambiguous in the one case that matters most. Phase 0's `R3`
established that a SQL engine does not expose intermediate result sets, so showing per-stage rows
requires decomposing the query into separate executions. Those rows come from **real** engine
executions of queries **we** wrote. `real` or `derived`? The table does not say. The Rules do not
say. `R3` is the product's hardest honesty problem and the provenance contract does not resolve
it. [VERIFIED: no resolution appears in ADR-0004 or in Doc 06.]

**W-C: the "friction is the feature" line is unfalsifiable as written.** "If it is ever felt as an
obstacle to be worked around, that is the mechanism working." That sentence makes every complaint
about the mechanism into evidence for it. Some friction *is* the feature; some is a design defect.
The ADR gives no way to tell them apart, and one real case already exists — when an entire panel
is one provenance (all of a simulation is `modelled`), a per-value tag is noise, not protection.

**W-D: a cheaper alternative was not considered.** Alternative D rejects "provenance only on
visualisations" as too narrow, which is right. It does not consider **provenance declared per
panel or per view, with per-value override** — which keeps the guarantee, keeps `curated` and
`real` separable, and removes most of the friction. That is the obvious middle option between
Alternative C (convention) and the chosen design, and it is absent.

### What is strong and should not be weakened

- The cheap-to-define / expensive-to-retrofit asymmetry.
- Rejecting Alternative C (convention) with the reason given: *"conventions survive while the
  author remembers them"*. For a ten-module, multi-year, possibly-contributed project protecting
  its only real differentiator, that is correct and decisive.
- The `curated` category, and the rule that `curated` and `real` may never appear in one view.
  Mixing a hand-made teaching animation with a learner's own trace is the single most likely way
  this product would accidentally lie, and this rule forecloses it.
- Provenance conveyed to assistive technology, not only visually. Rare, correct, and cheap to
  honour only if designed in from the start.
- The review condition. *"A stack that cannot express the product's defining property is a poor
  fit for the product"* is the right response to a failed `RQ-21` — better than weakening the
  contract — and it is the sharpest sentence in either ADR.

### Classification

**ACCEPT WITH CONDITIONS.**

1. Restate the enforcement claim as an **aim**, not a property: "provenance is a mandatory field
   from v0.1; mechanical enforcement of non-downgradability is a goal to be tested by `RQ-21` and
   weighed in the stack decision." Delete "honesty becomes a build-time property" until it is.
2. Resolve the `real`/`derived` boundary. Proposed rule: **the tag describes the claim being
   made, not the mechanism producing it.** A decomposed pipeline stage is therefore `derived` —
   real rows, our decomposition, our claim about what the engine did. That resolves `R3`'s
   honesty problem inside the provenance contract rather than beside it.
3. Add a required reason field to `modelled`, distinguishing "necessarily modelled" from "we
   could not run it here". The second should feel like a defect; the first should not.
4. Evaluate per-panel provenance with per-value override as Alternative E, and record the outcome.
5. Replace "friction is the feature" with a test: friction that prevents a false claim is the
   feature; friction that repeats a true claim is a defect.

**Confidence:** high on Part 1, medium-high on Part 2 with these conditions, low on Part 2 as
written. **Reversibility:** the vocabulary is cheap to revise; a provenance field threaded through
the code is costly to remove, by design.

---

## ADR-0005 — v0.2 is a thin second domain, not more SQL

### Is the decision sound?

**The insight is sound. The decision is premature.**

The insight: *"A contract with one implementation is not a contract. It is that implementation's
shape with a more impressive name."* That is true, well put, and a genuine consequence of
accepting ADR-0004. If the contracts are defined against the SQL engine alone, nobody can know
whether they are domain-neutral, and every module built on them inherits the distortion at
increasing cost. The ADR is right that this question should be answered early rather than late.

The decision — that v0.2 must therefore be a thin slice of a second subject — does not follow
with the confidence the ADR gives it, for four reasons.

### Where it is weak

**W-E: the cheaper validator was never considered.** Four alternatives are recorded (keep
Phase 0's v0.2; make the integrated slice the MVP; go to full M01; jump to DSA). **A fifth is
missing: a contract conformance stub** — a deliberately fake second engine, perhaps 200 lines,
implementing the same vocabulary over invented executions, with a test suite asserting the
contracts hold for both. That would test domain-neutrality for a fraction of a real second
module's cost. The honest counter-argument is that a stub contains only what you already
imagined, so it cannot surface genuinely unforeseen needs — that is real, and it is why the stub
is a cheaper *validator*, not an equivalent one. But the counter-argument is weaker than the ADR
implies, and it is nowhere in the document because the option was never raised. [VERIFIED: no
mention of a stub, conformance test or fake engine in ADR-0005 or Doc 06.]

**W-F: it leans on an overstated margin.** The Context section says SQL "won decisively — 54
against 45, 41 and 33 — and ranked first or joint-first on 10 of 12 criteria", then builds its
reusability argument on the one criterion SQL lost. As Document 04 of this review shows, the
matrix double-counts tractability five times and the de-correlated margin is about 5%, not 20%.
The reusability point survives intact; the word "decisively" does not, and an ADR should not rest
on a number its own method cannot support.

**W-G: it commits an uncommitted version roughly 18 months out.** On Doc 10's own estimate v0.1
is 8–14 months away and v0.2 follows. Deciding v0.2's content now, before a single learner has
touched v0.1, buys nothing: the decision can be taken later with strictly more information and
no penalty for having waited.

**W-H: its own review condition concedes the point.** *"Revisit if v0.1's learner feedback shows
SQL depth is the dominant unmet need."* And in Evidence still needed: *"Spike S2 and v0.1's real
learner feedback, which may argue for SQL depth over a second domain."* The ADR therefore states
that the evidence which should decide this question does not yet exist — which is an argument for
deferring the decision, not for taking it provisionally. It is the clearest self-refutation in the
document set, and it is mine.

### What is strong and should be kept

- The contract-validation argument itself. It must not be lost; it is the reason `OD-03` has a
  follow-on at all.
- "Thin means thin" — one browser-executable language, a handful of units, not M01. The instinct
  to constrain is right and should carry into whatever form this eventually takes.
- The honest acknowledgement that it resembles the integrated-slice MVP that Doc 10 rejected, and
  the sequencing distinction (by v0.2, one domain already works). The distinction is valid.
- The fallback discipline: if no browser-executable runtime is viable, the answer is **not** to add
  a server at v0.2, because that discards ADR-0002's central advantage. Correct, and worth keeping
  as a standing rule regardless of this ADR's fate.

### Classification

**DEFER** — with the reasoning preserved.

Specifically: mark ADR-0005 `Deferred`, not `Rejected`, and record three things from it as live
items rather than decisions —

1. **A requirement:** the shared contracts must acquire a second consumer before a third module
   depends on them. That is the durable content of this ADR and it should survive as a constraint
   on the roadmap.
2. **A question:** can a conformance stub validate domain-neutrality sufficiently, or is a real
   second engine required? This belongs in Phase 1 as a cheap design exercise, not in a version
   decision.
3. **A gate:** revisit v0.2's content when v0.1 ships and S2's learner data exists — the exact
   condition the ADR's own review clause names.

**Confidence:** high. **Reversibility:** full; deferring is strictly more reversible than
accepting, and nothing about the project gets harder by waiting.

---

## Summary

| | ADR-0004 | ADR-0005 |
|---|---|---|
| Insight | Strong | Strong |
| Decision | Right, over-stated in one half | Premature |
| Alternatives considered | Four, one important omission (per-panel provenance) | Four, one decisive omission (conformance stub) |
| Internally consistent? | **No** — benefits assert what costs concede is unverified | **No** — review condition concedes the decision needs evidence that does not exist |
| Classification | **ACCEPT WITH CONDITIONS** | **DEFER** |
| Owner decision | `OD-03` (and `OD-05` for its mechanism) | `OD-04` |

Neither should be rewritten. Both are `Proposed`, so the correct action is an owner decision
recorded against them — amendment conditions for ADR-0004, a `Deferred` status for ADR-0005 —
not an edit to the ADR text. **No change has been made to either file by this review.**
