# ADR-0015 — What `real` means for a data structure, and the four decisions that follow

| | |
|---|---|
| **Status** | **Accepted — engineering, reversible.** Taken under the owner's execution directive of 2026-12-06, which authorises reversible technical decisions necessary to complete the approved scope, with the rationale recorded |
| **Date** | 2026-12-06 |
| **Phase** | 2 (architecture), unblocking Phase 3 (Data Structures Studio) |
| **Answers** | `09-dsa-transition-readiness.md` §4.1 – §4.5, which that document listed as *"unresolved, and none may be settled by picking a library first and reasoning backwards"* |
| **Related** | `ADR-0004` (vocabulary) · `ADR-0006` (one platform, many studios) · `ADR-0008` (provenance enforcement) · `ADR-0012` (reproducibility envelope) |

---

## Context

SQL Studio's central mechanic is that **an external authority answers the question.** `real` means
*PostgreSQL said so*, and `S4`'s refusal rule works because `EXPLAIN (ANALYZE)` supplies
`Actual Rows` to corroborate a derived stage.

**There is no PostgreSQL for data structures.** The implementation *is* the thing being taught, so
the readiness assessment concluded that starting to build before this was answered would mean
inventing a provenance meaning in code and discovering later that it contradicted SQL Studio's.
This ADR answers it first, as that document required.

---

## Decision 1 — `real` is *an execution happened*, not *an outsider vouched for it*

**A value is `real` when it was produced by running an instrumented reference implementation, and
the implementation was not told what to report.**

The engine is `dsa-ref@1`: plain TypeScript structures running in a **Web Worker**, which increment
counters as a side effect of doing the work and emit a state snapshot after each primitive step.

The honest reading of `Q-2` supports this. `Q-2` fixed that **provenance describes the claim, not
the mechanism**, and the claim a `real` counter makes is *"this many comparisons were executed"*.
That claim is true because the comparison site itself incremented the counter. Nothing asserts a
count; the count is a residue of the work. Compare PGlite, which is also *our* WebAssembly build of
PostgreSQL executing in *our* worker: what makes its answers `real` is that they are the output of
an execution, not that a third party signed them.

Two consequences recorded deliberately, because both are costs:

| Consequence | Why it is accepted |
|---|---|
| **A bug in the reference implementation produces a confidently wrong `real` value.** SQL Studio is partly insulated from this; DSA is not | Mitigated, not dissolved, by Decision 3's invariant checks and by the answer-key tests that re-measure every printed figure on every run. Stated in the studio's own interface, not only here |
| **No download, and therefore no opt-in gate.** There is no 3 MB WASM payload to disclose | This is an honest asymmetry between the studios, not a loosening. `AC-MVP-29`'s engine-unavailable path still exists: a Worker can fail to start, and that is handled |

### What is *not* `real`

| Thing | Provenance | Why |
|---|---|---|
| Counters, structure state per step, element order, node links, heights, capacity | **`real`**, engine `dsa-ref@1` | Residue of an actual execution |
| Where a node is **drawn** — x/y, lane, arrow path | **`derived`**, from the structure the engine reported | The engine has no opinion about pixels. Drawing coordinates are the single easiest place to fabricate, so they are tagged as reasoning, never as measurement |
| A worked example in prose | **`curated`** | Authored |

---

## Decision 2 — An asymptotic bound is `curated`, and the provenance enum does **not** gain a fifth value

§4.2 asked whether `real | derived | modelled | curated` has the vocabulary for complexity, and
observed that `O(n log n)` is a *mathematical claim*: not measured, not derived from a measurement,
not a teaching illustration.

**It is `curated`, and `curated` already has exactly the right two fields.** `curated` carries
`source` and `reviewedBy`, which is precisely what an asymptotic claim needs: a citation, and an
honest `null` until a competent human has checked it. A bound is an authored claim with a
provenance trail to literature — the same shape as a dataset figure quoted from a manifest.

**The enum is not extended.** A fifth value would change the platform's most load-bearing contract
and would reach into SQL Studio, every lint, the provenance key dialog, the CSS tokens and the two
`AC-MVP-24` regression tests — a very large blast radius to express something an existing value
already expresses correctly. Rejected on cost and on correctness.

So a lesson that prints a bound prints **three** differently-tagged things, and the interface
distinguishes them:

| Claim | Provenance |
|---|---|
| *"This run made 9 comparisons"* | `real` |
| *"Searching 512 sorted items is expected to need about 9 comparisons, because log₂ 512 = 9"* | `derived` from the measured count and the structure size |
| *"Binary search is O(log n)"* | `curated`, cited, `reviewedBy: null` |

A learner who sees a measured count agreeing with a bound is seeing **two different kinds of
statement agree**, which is the lesson. Collapsing them into one number would destroy it.

---

## Decision 3 — The refusal rule: a frame is shown only if the engine emitted it, and invariants are checked, not assumed

§4.3 is the question most likely to be skipped, because a DSA visualisation has no independent
corroborator. The answer has two halves.

**Half one — provenance of frames.** The visualisation renders **only** engine-emitted steps. A
lesson cannot ask for an intermediate state the engine did not produce; if it does, the stage is
**REFUSED** with a learner-readable reason, exactly as `S4` refuses a SQL stage with no corroborating
plan node. There is no interpolation between steps and no tweening that invents a position: motion
between two real states is a transition between two real states.

**Half two — the corroborator DSA actually has, which SQL does not.** A data structure has
**invariants**: a BST's in-order walk is sorted, a min-heap's every parent ≤ its children, a linked
list has no cycle and its length matches its node count, a dynamic array's `length ≤ capacity`.
After **every** step the engine checks the invariants of the structure it is operating on and
reports the result as `real`.

This turns `ADR-0008`'s refusal mechanism into something SQL Studio has no equivalent of, and it is
what makes the *silent wrong* teachable: an operation that was accepted and corrupted the structure
is detected and named, rather than drawn as though nothing happened.

---

## Decision 4 — `Timeline` stays linear; comparison is two timelines, not a tree

§4.4 asked whether "try it wrong and compare" needs a branching contract. **It does not, and a tree
would be the wrong shape.** Two independent executions placed side by side is what the learner
needs to see, and `Timeline<TState>` already supports it: `reversible: true`, because every step is
retained in memory and stepping backwards is a seek rather than a re-execution.

No contract change. A branching timeline is recorded as a thing deliberately not built.

---

## Decision 5 — `Lesson` becomes generic in its exercise type; the shared union is not widened

§4.5 observed that `WriteQueryExercise`'s fields (`referenceSql`, `expectedColumns`,
`expectedRowCount`, `ordered`) are SQL-specific, while the *principle* — mark by executing, never by
matching text (`AC-MVP-06`) — is platform.

Two options were available and the cheaper one is wrong:

| Option | Verdict |
|---|---|
| Add `WriteOperationsExercise` to the shared `Exercise` union | **Rejected.** Every exhaustive `switch` in SQL Studio would be forced to handle a kind it can never receive — dead branches in shipped code, which `Q-G10` forbids |
| Make `Lesson`, `Unit`, `Curriculum` and `lessonOrder` **generic in the exercise type, defaulting to `Exercise`** | **Accepted.** SQL's call sites are unchanged because the default is unchanged; DSA declares `Curriculum<DsaExercise>` and its own union. No dead branches anywhere |

`WriteOperationsExercise` is marked the same way `WriteQueryExercise` is: the learner's operation
sequence **and** the reference sequence are both executed against the same engine from the same
starting state, and the resulting structures are compared. A learner who reaches the right structure
by a different sequence passes, and should.

---

## Consequences

| | |
|---|---|
| **Enabled** | Phase 3 can begin. §4.1 – §4.5 are answered in the order the readiness document required: semantics first, then contracts, then code, then a registry flip last |
| **Platform changed** | One backwards-compatible generics change in `@odyssey/contracts`. The provenance enum, the minting boundary, every lint and all of SQL Studio are untouched |
| **New risk, named** | `real` now rests on our own implementation being correct. Decision 3's invariant checks and the answer-key re-measurement are the controls; neither is a proof |
| **Reversible** | Decisions 2, 4 and 5 are reversible by editing this ADR and the code it governs. Decision 1 is the one with teeth: if the owner rejects *execution without an external authority* as a basis for `real`, the DSA engine's provenance must be re-tagged and this ADR superseded |
| **Not decided here** | Which structures the curriculum covers, how the visualisation looks, and whether a bound's `reviewedBy` is ever filled in — that is `G-E`'s, and it needs a person |
