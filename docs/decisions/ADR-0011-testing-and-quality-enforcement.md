# ADR-0011 — Testing: four gates in CI, each prototyped in Phase 1 and each with a known blind spot

| | |
|---|---|
| **Status** | **Proposed** — awaiting owner review of the Phase 2 architecture package |
| **Date** | 2026-12-05 |
| **Phase** | 2 (architecture) |
| **Related** | `phase1/04-s5-authoring.md` · `phase1/08-s13-provenance.md` · `phase1/11-s18-conformance.md` · `Q-10` (`Q-G9`) · `R14` · `R16` |

---

## Context

Phase 1 did not plan a test strategy; it built four working prototypes while answering other
questions, and each caught something real. This ADR promotes them to release gates and records what
each one **cannot** see.

## Decision

### Gate 1 — Contract conformance, with negative tests mandatory

`S18` ran a contract suite against a **deliberately alien** second engine — a stack machine with no
rows, no tables and no optimiser. **18/18 passed.** Then a vacuity check found **3 of the 18 passed
without asserting anything**, and 4 negative tests were written; **4/4 caught their injected
violation.**

`[CONSTRAINT]` **A green conformance suite with vacuous checks is worse than no suite, because it
reports confidence it has not earned.** So:

- Every engine adapter satisfies the suite
- **Every conformance assertion has a paired negative test** that fails when the behaviour is removed
- A vacuity check runs in CI and **fails the build** on any non-asserting test

**Cannot see:** whether the contract is right. `S18` §5 is explicit — it tested a contract, not a
product decision.

### Gate 2 — Provenance lint

`S13` caught **4 of 4** enumerated violation classes at build time and the `mintReal` import rule
caught **3 of 3** illegal importers, proven with the `@ts-expect-error` device: `tsc` errors on an
*unused* directive, so exit 0 proves each violation was really caught.

- `tsc --strict` plus the import rule run in CI
- The proof-device tests ship as tests, so the enforcement is itself tested
- **A V5 lint rule must be written** — `S13` proved runtime-string tagging is detectable by lint, and
  no production rule exists

**Cannot see: V6** — a correctly typed tag that is factually wrong. **Undetectable** (ADR-0008 §3).

### Gate 3 — Content CI, and this is the one that caught a real defect

`S5` built a validator that executes **every authored expectation and every factual prose claim**
against the real engine. Final run **13 checks, 13 pass.**

The **first** run was 9 pass / 2 fail, and one failure was not a test bug:

> Unit 12 taught *"a department with no employees gets one row of NULLs from the LEFT JOIN, so
> `count(*)` reports 1, not 0"*, with an exercise requiring the learner to fix exactly that.
> **In the dataset, every department had employees.** The lesson, exercise, hint and feedback were all
> teaching something **the learner could not observe** — and nothing about the prose looked wrong.

Fixing the dataset changed the join count 4548 → 4537, and CI immediately failed **two** places that
number was hard-coded — a `unit.yaml` expectation **and** a prose claim in a different file.

**`Q-G9` requires content CI green as a release gate. This is that gate.** No unit ships without it.

`[CONSTRAINT]` **`04` §4 states the ceiling and this ADR restates it: content CI checks claims that
are mechanically checkable against a dataset. It cannot judge whether an explanation is
pedagogically sound.** `S15` — the planted-error study that would measure human review — is
**unauthorised**. `R14`'s human control remains unmeasured.

### Gate 4 — Rendered verification, and it must be rendered

`Q-10`'s criteria and `Q-G5`'s three breakpoints cannot be checked by reading source.

| Check | Basis |
|---|---|
| Three breakpoints: **375 / 768 / 1280 px**, no overflow, no horizontal page scroll | `S6` §5.1 measured CodeMirror passing at 375 / 360 / 768 |
| **Keyboard reaches execute** | `AC-MVP-22`. `S6` found Monaco traps plain Tab — a **WCAG 2.1.2** concern on the one interaction the product cannot do without |
| Contrast 4.5:1 body, 3:1 UI; focus ring present; no colour-only meaning | `Q-10`; global floor |
| **All eight states** per interactive element | ADR-0013 |
| Console errors: **0** | `S6` measured 0 for CodeMirror |
| **A viewport meta tag exists** | `S6` §5.1: its absence silently forced a **981 px** layout viewport on a 375 px profile. **Nothing errored.** A whole gate can fail while every component passes |

Playwright **1.65.2**, the same version Phase 1 used.

`[CONSTRAINT]` **Playwright's `page.accessibility` API is removed in this version** (`S6` §6), so even
an accessibility-tree snapshot is unavailable. **No screen-reader verification is possible in CI.**
`H-7` needs a person.

### What CI will not do

| | |
|---|---|
| Claim accessibility compliance | It can check contrast, focus and keyboard paths. **WCAG AA is not provable by these four gates** |
| Claim educational correctness | Gate 3's ceiling, above |
| Claim performance targets met | `NFR-102`/`NFR-103` **fail by measurement**. CI records numbers; it does not pass them |
| Replace human review | `H-6`, `H-7`, `H-12` all remain unexecuted |

## Consequences

| | |
|---|---|
| **Enables** | A release gate that is mechanical rather than discretionary, buildable now |
| **Costs** | Negative tests roughly double conformance-suite authoring. `S18`'s vacuity finding is the justification |
| **Accepts** | Three named blind spots: V6, pedagogy, screen readers |
| **`R14`** | Mitigation materially strengthened with a demonstrated catch. **Severity unchanged** — CI cannot judge pedagogy and `S15` is unauthorised |
| **`R16`** | Mitigated for V1–V4. **Not closed** |

## Alternatives considered

| Alternative | Why not |
|---|---|
| Unit tests on application code only | Would have caught **none** of what Phase 1's four prototypes caught |
| Trust review for content correctness | `S5` §4 is the counter-example: the defect read perfectly and review would have passed it |
| Conformance suite without negative tests | `S18` measured 3 of 18 passing vacuously. **This is the alternative that was tried and found wanting** |
| Visual regression snapshots | Brittle across platforms, and they check *change*, not *quality*. `Q-10` asks about quality |
| Axe or similar for accessibility | Useful, and it finds a subset. **Does not substitute for `H-7`**; may be added |

## Evidence still needed

| | |
|---|---|
| `S13` and `S18` re-run in the production pipeline | `00` §7 item 7, ~2 h |
| A production V5 lint rule | Detectable per `S13`; **unwritten** |
| `H-7` screen-reader testing | **Not possible in CI.** Needs a person |
| `H-6` planted-error review | **`S15` unauthorised** |

## Review condition

**Revisit if:** the vacuity check proves unable to detect a non-asserting test in a real suite · a
later Playwright release restores an accessibility API · `S15` is authorised, which would add a fifth
gate.
