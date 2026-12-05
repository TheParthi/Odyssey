# `S13` · Provenance enforcement prototype — evidence record

| | |
|---|---|
| **Research question** | Can ADR-0004's provenance contract be enforced **mechanically**, at build time? |
| **Status** | **COMPLETE** |
| **Result** | **Hypothesis FALSIFIED — favourably.** All four enumerated violation classes are caught at build time. **But the spike found two classes nobody had enumerated, and one of them is undetectable.** |
| **Depends on** | `S8` (ran in plain TypeScript instead — see §7) |
| **Executed** | 2026-12-04 · TypeScript 7.0.2, `strict` + `exactOptionalPropertyTypes` + `noUncheckedIndexedAccess` |
| **Artefacts** | `s13/contract.ts`, `s13/violations.ts`, `s13/lint-provenance.mjs`, **`s13/import-rule.mjs`** |
| **Raw evidence** | `evidence/s13-provenance.json`, **`s13-import-rule.json`** |

---

## 1. Hypothesis, as stated in Doc 14

> Some violation classes are catchable by types; others need lint or runtime checks. The claim that
> "honesty becomes a build-time property" is **optimistic**.

**Falsification condition:** false if **all** ADR-0004 violation classes are catchable at build time.

## 2. Method — and why the method itself is the evidence

Each violation was written as **real TypeScript**, preceded by `@ts-expect-error`.

The proof device: **`tsc` reports an error on an `@ts-expect-error` directive that is *unused*.** So
`tsc` exiting **0** does not mean the file compiled quietly — it means **every single violation
actually produced the error it claimed to expect.** A violation that silently type-checked would have
failed the build with *"Unused '@ts-expect-error' directive"*.

This removes the usual weakness of such a demonstration: you cannot pass by writing violations that
are not really violations.

## 3. The contract, as prototyped

```ts
export type Provenance = 'real' | 'derived' | 'modelled' | 'curated';

export type Tagged<T> =
  | {provenance: 'real';     value: T; engine: string; executedAt: string}
  | {provenance: 'derived';  value: T; from: string}
  | {provenance: 'modelled'; value: T; reason: string}
  | {provenance: 'curated';  value: T; source: string};

declare const RealBrand: unique symbol;
export type RealOnly<T> = Tagged<T> & {provenance: 'real'} & {[RealBrand]: true};

export function mintReal<T>(value: T, engine: string): RealOnly<T> { /* … */ }
```

Two mechanisms do the work:

- A **discriminated union** makes each provenance value carry its own obligatory evidence field —
  `modelled` cannot exist without a `reason`, which is owner decision `Q-2`'s condition 2 expressed
  as a type.
- A **branded type** (`unique symbol`) makes `RealOnly<T>` unforgeable by structural typing. A
  `derived` value cannot be passed where a real-execution surface is expected, because it lacks a
  property no literal can supply.

## 4. Results — real

| Class | Violation | From ADR-0004? | Caught by | Evidence |
|---|---|---|---|---|
| **V1** | Missing provenance | **Yes** | **Type system — build time** | `tsc` exit 0, directive satisfied |
| **V2** | `modelled` without a `reason` | **Yes** | **Type system — build time** | Union requires the field |
| **V3** | Downgrade at render: `derived` shown on the real-execution surface | **Yes** | **Type system — build time** | **`TS2345` reproduced on demand** — brand missing |
| **V4** | Mixing `curated` into `real` | **Yes** | **Type system — build time** | `tsc` exit 0, directive satisfied |
| **V5** | `real` tag hand-minted via an **`as`-cast**, bypassing `mintReal()` | **No — found here** | **Lint only — test time** | `tsc` **accepts it**; `lint-provenance.mjs` exits 1 with **2 findings** |
| **V6** | `mintReal()` genuinely called, **on modelled data** | **No — found here** | **NOTHING** | The minting function really ran; no static tool can know the input was simulated |

## 5. The falsification, stated carefully

**All four ADR-0004 classes are build-time catchable. The hypothesis is falsified.**

ADR-0004's aim — *"honesty becomes a build-time property"* — is **better supported than the ADR's own
conditions assumed.** Condition 5 of the owner's `Q-1` approval required validating the enforcement
mechanism before asserting automatic build failure. **That validation has now been done, and it
passes for the enumerated classes.**

**But the falsification is narrower than it sounds**, because the enumeration was incomplete:

- **V5** is caught, but by **lint, not the compiler.** So the honest statement is *"build-time plus a
  mandatory lint rule in CI"*, not *"the type system alone"*. If CI's lint step is skipped, V5 ships.
- **V6 is not catchable by any mechanism.** If an author calls `mintReal(simulatedRows, 'pglite')`,
  the type system sees a correct call and the lint sees a correct call. The only control is **human
  review of every `mintReal()` call site**, which is a process control, not a build-time property.

## 6. What this means for the ADR's central claim

| Claim | Status after `S13` |
|---|---|
| The four enumerated violation classes fail the build | **VERIFIED** |
| "Honesty is a build-time property" | **Mostly true, with two named exceptions** |
| The exceptions are mechanically closable | **One by lint (V5), one not at all (V6)** |
| ADR-0004 `Q-1` condition 5 | **Discharged for the enumerated classes** |

### 6.1 The required control — now written and tested

`S13`'s first pass concluded that `mintReal()` call sites must become a reviewed surface, enforced by
a lint rule on import paths, and recorded that **the rule had not been written.** It has now been
written and run against a fixture tree with one legal importer and three illegal ones.

| Fixture file | Form | Legal? | Caught? |
|---|---|---|---|
| `src/engine/adapter.ts` | `import {mintReal}` | **the only allowed importer** | correctly ignored |
| `src/content/unit.ts` | `import {mintReal}` | no | ✅ **caught, line 1** |
| `src/ui/panel.tsx` | `import { mintReal as mk }` — **aliased** | no | ✅ **caught, line 1** |
| `src/util/helper.ts` | `const {mintReal} = require(...)` — **CommonJS** | no | ✅ **caught, line 1** |
| `src/engine/plan.ts` | `import type {Tagged}` — **type-only** | yes | correctly ignored |
| `src/ui/clean.tsx` | no provenance import | yes | correctly ignored |

**3 of 3 illegal importers caught. 0 missed. 0 false positives.** The rule survives aliasing and
`require()`, and does not fire on a type-only import — which matters, because importing the `Tagged`
type is legitimate everywhere.

**Verdict: the control is mechanically enforceable**, and `S13`'s open item is closed.

`[CONSTRAINT]` **V6 is narrowed, not closed.** Inside `src/engine/adapter.ts`, `mintReal()` can still
be called on simulated data and no tool can tell. **What the rule buys is a reduction in the reviewed
surface — from the whole codebase to one file.** That is a real and large gain for a one-maintainer
project, and it is not the same as detection. **Human review of that one file remains the only control
for V6.**

## 7. Limitations — including one dependency deviation

1. **`[DEVIATION]` `S13` was authorised to run after `S8`, so it would exercise the chosen stack's
   real build pipeline. `S8` is blocked on owner input, so `S13` ran in plain TypeScript instead.**
   The findings are **portable** — they rest on `tsc` semantics, not on a bundler — but **the chosen
   stack's own build pipeline is untested.** Re-running inside the real toolchain once `S8` resolves
   is ~2 hours.
2. **The contract is a prototype, not the product's contract.** It covers the shape of a tagged
   value, not the full set of claims the product makes.
3. **Six classes, enumerated by the same agent that wrote the contract.** There may be a V7.
4. **No runtime check was prototyped.** Everything here is static. A runtime assertion layer —
   verifying that a `real` tag's `engine` and `executedAt` correspond to an execution that actually
   happened — was not built.
5. **Both lint rules are regex-grade tools**, not AST rules. The `as`-cast rule found the two casts in
   the test file; the import rule caught aliased and `require()` forms. **Both would miss a determined
   obfuscation** — a dynamic `import()` with a computed path, or a re-export through an intermediate
   module. An AST-based ESLint rule would close that and was not written.

## 8. What the evidence supports

| Decision | Support |
|---|---|
| ADR-0004 | **Strengthened.** Status may move from "Accepted with conditions" toward settled **on condition 5 specifically** — the owner's call, not this document's. |
| `Q-1` condition 5 | **Discharged for V1–V4.** |
| `Q-2` condition "modelled requires a reason" | **Enforced in types** — it is now impossible to express a reasonless `modelled` value. |
| `R14` | Mitigation strengthened at the *plumbing* level. **Severity unchanged** — V6 means a determined or careless author can still mislabel simulated data as real. |
| `S18`'s contract conformance | Built on this contract; its C3 check is the runtime counterpart of V2. |
| `S5`'s "authors cannot mint real" rule | **Enforced** — `mintReal` is the only legal path, and it is not available to content. |
| **New requirement** | **A reviewed-import lint rule for `mintReal` call sites.** ✅ **Written and tested — §6.1.** 3 of 3 illegal importers caught, including aliased and `require()` forms, no false positives. |
