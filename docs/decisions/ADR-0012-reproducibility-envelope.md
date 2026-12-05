# ADR-0012 — Reproducibility: every execution carries the envelope that makes it re-runnable

| | |
|---|---|
| **Status** | **Proposed** — awaiting owner review of the Phase 2 architecture package |
| **Date** | 2026-12-05 |
| **Phase** | 2 (architecture) |
| **Related** | `phase1/10-s17-reproducibility.md` · `phase0.5/06` §5 · ADR-0004 · ADR-0008 |

---

## Context

`phase0.5/06` §5 proposed a reproducible-execution envelope as a `[RECOMMENDED]` addition absent from
Phase 0. `S17` tested whether it is both constructible and useful, across a **real major version
boundary**: PGlite 0.5.14 (PostgreSQL **18.6**) against 0.6.1 (PostgreSQL **19.0**).

| Measured | Result |
|---|---|
| 11 queries across the version pair | **Zero divergence** in results |
| A deliberately forced probe | **Diverged the plan while returning identical rows** — and the envelope **detected it** |
| Envelope fields | Constructible from data both engines already expose |

The second row is the finding. **Same answer, different plan, and the difference was machine-visible.**
Without the envelope, a replay would have silently compared two different executions.

## Decision

### 1. Every execution result carries an envelope

Recorded at execution time, stored with the result, and exported with learner work (ADR-0009 §3):

| Field | Example | Why |
|---|---|---|
| `engineTag` | `PGlite 0.6.1` | The package version the learner's result came from |
| `version` | `PostgreSQL 19.0 … emcc 6.0.13 … 32-bit` | **Server major version and the WASM toolchain.** `S17` recorded both; the toolchain string distinguishes builds the version string does not |
| `settings.server_version` | `19.0` | Directly comparable without parsing |
| `datasetId` + content hash | `employees-5000-v2` | **`S5` §4 is why.** Changing the dataset moved a join count 4548 → 4537 and invalidated two published numbers |
| `contentVersion` | unit id + revision | A result is only meaningful against the lesson that produced it |
| `executedAt` | ISO-8601 | Already required by `Tagged<'real'>` (ADR-0008) |
| `planDigest` | hash of the plan node/row-count shape | **What made the forced divergence detectable** |
| `refusals` | `{step, reason}[]` | **`S4`'s requirement:** a replay must distinguish *refused* from *absent* |

### 2. The envelope is how divergence is detected, not just recorded

On replay or comparison, mismatching `planDigest` with matching output is reported as **plan
divergence, not as a failure.** `S17`'s forced probe is exactly this case: the learner's answer is
still right, and the *explanation* may no longer be.

`[CONSTRAINT]` This matters because `S4`'s refusal rule reconciles derived stages against plan nodes.
**If the plan shape changes, a previously showable stage may become refusable.** The envelope is what
turns that from a silent inconsistency into a reported one.

### 3. A refusal is recorded, with its reason

`S4` §8 states the requirement: *"a refused stage must record why it was refused, so a replay can tell
refusal from absence."* Already in the validated contract as `ExecutionResult.refusals`.

### 4. Dataset identity is content-addressed

`S5`'s dataset change silently invalidated two hard-coded numbers in published teaching material, in
two different files, and content CI caught both. **The envelope carries the dataset's content hash so
a result can never be silently attributed to a different dataset.**

`[CONSTRAINT]` **`22` `A1` is the cautionary case.** `S4` used its own inline fixture while
`S5`/`S17`/`S18` used the shared `dataset.mjs`, producing **22,740 / 4,548** and **22,685 / 4,537** for
what reads like the same query, with no record stating why. **Three datasets, two sets of figures, one
audit finding.** The hash makes that confusion impossible in the product.

## Consequences

| | |
|---|---|
| **Enables** | Honest replay; `Q-2`'s provenance claims auditable after the fact; version-change detection |
| **Costs** | Every result carries metadata — bytes, and a field set that must stay in step with the engine |
| **Accepts** | **One version pair tested.** `S17` §7 limitation 1: a real major boundary, but one data point. **Divergence frequency across many versions is unknown** |
| **`R17`** (dependency abandonment) | Partly addressed: a pinned engine version is recorded in every result, so an engine change is detectable rather than invisible |
| **Blocks nothing** | Field names depend on the engine; the structure does not |

## Alternatives considered

| Alternative | Why not |
|---|---|
| Record only the result | `S17`'s forced probe shows two different executions can return identical rows. **A result alone cannot tell them apart** |
| Version string only | Would have missed the forced divergence — same version, different plan |
| Full plan text in every result | Larger and more brittle than a digest. The digest detects change; the plan is fetchable when needed |
| Replay tooling in v0.1 | `phase0.5/06` §8 defers full replay and validation tooling. **Envelope fields now, tooling later** |
| No envelope until replay is built | Retrofitting means every result recorded before it is unreplayable — the exact asymmetry ADR-0004 was written about |

## Evidence still needed

| | |
|---|---|
| More than one version pair | `S17` §7. **Frequency of version-induced divergence unmeasured** |
| Envelope fields for the chosen engine | Depends on ADR-0007. **The 18.6/19.0 fields are PGlite's** |
| Export/replay round-trip | Specified, unbuilt |

## Review condition

**Revisit if:** the chosen engine exposes no plan (then `planDigest` is absent and divergence
detection weakens to output comparison — a direct consequence of ADR-0007's open question) · a second
version pair shows divergence is common rather than rare.
