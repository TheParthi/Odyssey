# ADR-0008 — Provenance enforcement: branded types, a minting boundary, and a build-time lint

| | |
|---|---|
| **Status** | **Proposed** — awaiting owner review of the Phase 2 architecture package |
| **Date** | 2026-12-05 |
| **Phase** | 2 (architecture) |
| **Implements** | **ADR-0004 condition 5** — provenance must be mechanically enforceable, not a convention |
| **Related** | `Q-1` · `Q-2` · `phase1/08-s13-provenance.md` · `phase1/03-s4-decomposition.md` · `phase0.5/06` §4 |

---

## Context

`Q-2` settled the semantics: **provenance describes the nature of the claim, not the mechanism.**
`S4` demonstrated it empirically — the 22,740-row fan-out is `real` as the result of its own query and
`derived` as a claim about the original query. Same number, two provenance values.

ADR-0004 was accepted **with conditions**, condition 5 being that this be enforced rather than
documented. `S13` tested whether that is possible and answered yes, with two caveats that this ADR
carries forward rather than hides.

## Decision

### 1. `Tagged<T>` is the only way a value reaches the interface

```ts
type Provenance = 'real' | 'derived' | 'modelled' | 'curated';

type Tagged<T> =
  | { provenance: 'real';     value: T; engine: string; executedAt: string }
  | { provenance: 'derived';  value: T; derivedFrom: string; reconciledWith?: string }
  | { provenance: 'modelled'; value: T; reason: string }
  | { provenance: 'curated';  value: T; source: string; reviewedBy: string | null };
```

A **discriminated union, not a field on a struct.** The required evidence differs per variant, so the
compiler rejects a `real` tag with no engine and a `modelled` tag with no reason. `S13` verified this.

### 2. `real` can only be minted in one file, and the rule is enforced

`real` means *this came out of an execution*. Content authors must not be able to assert it —
`S5` built the authoring format on that premise.

**`mintReal()` lives in exactly one module, and only the engine adapter may import it.**

`S13`'s `import-rule.mjs` enforced this and **caught 3 of 3 illegal importers.** Generalised here to
the ADR-0006 dependency rule: `provenance` exposes `mintReal` only to `packages/engine-*`, checked in
CI as a build step, not a review habit.

### 3. The four classes caught at build time, and the two that are not

`S13` enumerated four violation classes and **caught 4 of 4**, using `@ts-expect-error` as a proof
device: `tsc` errors on an *unused* directive, so a clean exit proves each violation really was
caught.

| | Class | Caught by |
|---|---|---|
| V1 | Untagged value reaching a display boundary | Type system |
| V2 | Wrong evidence for the variant | Type system |
| V3 | Re-tagging `derived` as `real` | Type system |
| V4 | `real` minted outside the adapter | **Lint (import rule)** |
| **V5** | **Tag assigned from a runtime string, defeating the union** | **Lint only.** `S13` §5 |
| **V6** | **A correctly tagged value whose tag is factually wrong** | **Nothing. Undetectable** |

`[CONSTRAINT]` **V6 is undetectable by any mechanism and this ADR does not pretend otherwise.** A
`derived` stage that reconciles against the wrong plan node is well-typed and false. The mitigation is
not the type system: it is `S4`'s refusal rule (§4) plus content CI (ADR-0011). **Condition 5 is
discharged for the enumerated classes and explicitly not for V6.**

### 4. The refusal rule is part of the contract, not a UI nicety

`S4` measured it over the whole v0.1 corpus — 15 queries, 25 stages:

> **A derived stage may be shown only if the engine's plan contains a node whose `Actual Rows` equals
> the stage's row count. Otherwise it is refused, or labelled `modelled` with a reason — never `real`,
> never `derived`.**

**22 SHOW, 3 REFUSE.** All three refusals were the same stage kind — the pre-filter/pre-aggregation
`FROM` stage — caused by filter pushdown and aggregate pushdown, both ordinary planner behaviour.

`ExecutionResult.refusals: {step, reason}[]` already exists in the validated contract. **A refusal is a
first-class result, and `Q-G2` requires it to name a next action.** A refused step renders as a stated
refusal with its reason, never as a gap.

`[CONSTRAINT]` **`S4` §7 limitation 1 stands: the rule is self-referential.** It uses the plan's
`Actual Rows` both to detect divergence and to decide what to show, so a coincidental row-count match
would pass while still being a fiction. It did not occur on this corpus and the corpus is too small to
say how often it would. **Carried as residual `R3`.**

### 5. Provenance is visible to the learner, not just to the compiler

`C-12`'s premise is that the product can show `real` and `derived` side by side honestly. Every
displayed value carries a visible, consistent provenance affordance — distinguished by **label and
shape, never by colour alone** (`Q-10`; global accessibility floor). ADR-0013 owns the visual
treatment.

`[CONSTRAINT]` **Whether a learner actually distinguishes them is an `S2` question and `S2` is held.**
This ADR makes the distinction expressible and legible. **It does not claim the distinction lands.**

## Consequences

| | |
|---|---|
| **Enables** | ADR-0004 condition 5 dischargeable in production code; `S4`'s refusal rule implementable as specified |
| **Costs** | Every value crossing into the UI must be wrapped. `S13` measured the ergonomic cost as real but small; the alternative is a convention that decays |
| **Accepts** | **V5 is lint-only and V6 is undetectable.** Both recorded in the risk register |
| **`R16`** (modelled presented as real) | Mitigation becomes mechanical for V1–V4, and `R16` is **not** closed, because V6 is its exact shape |

## Alternatives considered

| Alternative | Why not |
|---|---|
| A `provenance` field on a plain object | Does not require per-variant evidence. `S13` measured V2 passing silently under this design |
| Runtime validation only | Fails after shipping instead of before merging, and V4 would be undetectable |
| Documentation and review | **This is what ADR-0004 condition 5 exists to replace.** `S5` §4 is the counter-example: a lesson taught something no learner could observe, it read perfectly, and only execution caught it |
| Tag at the rendering layer | Loses the minting boundary, which is the one rule that stops an author asserting `real` |

## Evidence still needed

| | |
|---|---|
| `S13` re-run in the production build pipeline | It passed against a research harness only. ~2 h, after ADR-0007 |
| A V5 lint rule written for production | `S13` proved it is detectable by lint; **no production rule exists yet** |
| Whether learners distinguish the tags | `S2` / `H-4`. **Held** |

## Review condition

**Revisit if:** a seventh violation class appears · the V5 lint proves unimplementable without false
positives · `S2` shows learners read the affordance as noise, which would be a presentation failure
rather than an enforcement one.
