# Data Structures Studio — transition readiness

> ## `[SUPERSEDED IN PART — 2026-12-06]`
>
> This document was written on 2026-12-05 as a **readiness inventory**, and its §5 concluded
> *"Can implementation start? **No.**"* — not for want of authorisation, but because §4 listed
> five unanswered questions, two of which touched the platform's most load-bearing contract.
>
> **Those five questions are now answered**, in
> [`ADR-0015`](../decisions/ADR-0015-dsa-execution-and-provenance.md), which was written before
> any DSA code existed — the order §5 insisted on. The studio was then built, and what it does
> is recorded in [`12-dsa-studio-build.md`](12-dsa-studio-build.md).
>
> **Everything below is left exactly as it was written.** §1–§4 are still accurate and are the
> reasoning `ADR-0015` answers; §5's verdict is the part that no longer holds, and it is kept
> because a superseded conclusion is evidence about how the next one was reached.


| | |
|---|---|
| **Date** | 2026-12-05 |
| **Status** | **Planning only. Nothing built.** No route, page, component, registry entry, placeholder, schema, execution engine, lesson, token block or test for DSA exists or was created by this document |
| **What this is** | An inventory: what Odyssey already provides that a second studio can stand on, and what a Data Structures Studio must invent for itself |
| **What this is NOT** | A technology choice, an architecture decision, a roadmap, or an authorisation to start. Each of those needs its own research and the owner's word |
| **Verified 2026-12-05** | The registry contains exactly **one** `available` studio and **five** `planned` ones; the `dsa` entry is `planned` (`registry.ts:34–39`). **No DSA implementation file, route, page, component, schema, engine, lesson or test exists** — `find -iname '*dsa*'` returns only this document, and no `/dsa` route is referenced anywhere in `apps/web/src`. Two DSA *identifiers* do pre-date this document and are deliberately left alone: the `planned` registry row, and the `dsa` accent token block that gives the rail its colour. Neither is an implementation, and neither was added here |

---

## 0. The governing constraint, in the owner's words

> *"The future Data Structures Studio must have its own dedicated educational workflow, not a copy
> of SQL Studio with different lesson content."*

`ADR-0006` already says the same thing from the platform's side, and the registry comment states it
plainly: *"the platform owns this list and nothing else about a studio. A studio's layout, pedagogy
and interaction model are its own, because a query plan and a network packet trace are not the same
kind of object and should not be forced into one shell."*

So the question this document answers is not *"how much can we reuse?"* — maximising reuse is how a
second studio becomes a reskin. The question is **where the seam honestly falls**: what is genuinely
platform, and what is genuinely domain.

---

## 1. What a Data Structures Studio must eventually support

Taken from the owner's brief, unaltered, because these are the requirements the reuse analysis has
to be measured against:

| # | Capability |
|---|---|
| 1 | Data-structure concepts and their operations |
| 2 | Step-by-step execution |
| 3 | Interactive visualisations |
| 4 | State inspection |
| 5 | Input experimentation |
| 6 | Complexity analysis |
| 7 | Debugging, and exploring *incorrect* operations |
| 8 | Exercises and progressive assessment |
| 9 | Evidence-based progress |

---

## 2. Shared contracts that can be reused as they stand

Read from `packages/contracts/src`, not recalled. Each row names the actual type.

| Contract | Where | Why it transfers unchanged |
|---|---|---|
| `Provenance` = `real \| derived \| modelled \| curated` | `provenance.ts:9` | Domain-free. *"This is what the structure did"* versus *"this is what we infer it did"* versus *"this is a teaching illustration"* is exactly the distinction a visualised linked list needs, and it is the distinction that stops a drawn animation from being mistaken for a measurement |
| `Tagged<T>` | `provenance.ts:16` | Generic in `T`. A node count, a comparison count and a height are all `Tagged<number>` |
| `Engine<TProgram, TState, TOut>` | `engine.ts:40` | **Already generic in all three.** `TProgram` need not be SQL text; for DSA it is an operation or an operation sequence. `ownedProvenance` is how an engine declares what it is allowed to mint — the rule that keeps `real` honest |
| `Step<TState>` with `state: Tagged<TState>` and `rowsOut?: Tagged<number>` | `engine.ts:4` | **This is the single most valuable piece of reuse available.** A step with a *provenance-tagged state snapshot* is precisely what step-by-step execution of a data structure is. `rowsOut` is SQL-shaped and simply goes unused |
| `Timeline<TState>` with `reversible: boolean` | `engine.ts:13` | `reversible` was written for SQL, where it is usually false. For DSA it is usually **true** — stepping backwards through an insertion is a core affordance. The flag already exists to carry that difference |
| `Refusal` — `{ step, label, reason }` | `engine.ts:20` | The product's thesis, in a type. A visualisation that cannot corroborate a stage must refuse rather than invent. This is *more* important in DSA, not less: a drawn box is far easier to fabricate than a row count |
| `ProgramFault` — `{ message, offset?, remedy? }` | `engine.ts:57` | An invalid operation (`pop` on an empty stack) is the same shape as invalid SQL. `offset` locates it in the author's input; `remedy` is the plain-English next action `Q-G2` requires |
| `EngineUnavailable` | `engine.ts:50` | The WASM/storage-unavailable path (`AC-MVP-29`) is a platform concern |
| `StudioDescriptor`, `status: 'available' \| 'planned'` | `studio.ts:8` | The registry contract. A DSA entry already exists as `planned`; flipping it is a one-line change **and must be the last step, not the first** |
| `Envelope` | `studio.ts:38` | Needs scrutiny, not assumption — see §4.1 |
| `Lesson`, `LessonBlock`, `ExerciseBase` | `curriculum.ts:85–96` | The lesson container, its prose/example/caution blocks, and an exercise's prompt / hints / explanation are pedagogy-general |
| `ChoiceExercise`, `PredictExercise` | `curriculum.ts:28, 36` | Both transfer directly, and `PredictExercise` transfers *well*: "how many comparisons will this binary search make?" is the same shape as "how many rows will this return?", with the same lock-before-reveal rule (`Q-G3`) |
| `ExplainExercise` | `curriculum.ts:71` | Transfers |
| Whole packages | `@odyssey/ui`, `@odyssey/persistence`, `@odyssey/progress`, `@odyssey/provenance` | Tokens, components, the export/persistence contract, progress storage and the provenance labelling rules are platform. A studio changes **one** token, `--c-accent`, per `ADR-0006` |
| The quality apparatus | `lint:tokens`, `lint:provenance`, `lint:contrast`, `lint:timeouts`, the budget check, the Playwright projects, the axe audit | All domain-free. A second studio inherits every one of them on its first day, which is the strongest argument that the platform/studio seam was drawn in the right place |

---

## 3. What must be domain-specific, and why reuse would be wrong

| Capability | Why SQL Studio's version cannot be adapted |
|---|---|
| **The execution engine** | PGlite answers *"what did PostgreSQL do?"* by asking PostgreSQL. **There is no PostgreSQL for data structures.** Nobody can ask an authority what a linked list "really did" — the operations are the authority. This inverts the product's central mechanic and it is the deepest difference between the two studios. It is also the question that most needs research before any technology is named: *what counts as `real` when the engine is the implementation under study?* |
| **`WriteQueryExercise`** | `curriculum.ts:55` is SQL-specific down to its field names — `referenceSql`, `expectedColumns`, `expectedRowCount`, `ordered`. The *idea* — mark by executing, never by matching text (`AC-MVP-06`) — is platform. The **fields are not.** A DSA equivalent would need its own kind with its own shape, as a sibling, not a rename |
| **The visualisation** | `ExecutionSpine` is a ladder of stages with row-count bars. A data structure is a **graph with identity**: nodes that persist, move and are compared across steps. A bar chart cannot express a rotation. This is a new component, not a variant |
| **Interactivity** | SQL Studio's visualisation is **read-only** by nature — you cannot drag a row count. A DSA visualisation is manipulable: insert here, delete that node, step back. That is a different interaction model, and `Q-G2`'s state requirements apply to all of it |
| **Complexity analysis** | Has **no analogue at all** in SQL Studio. Odyssey has no concept of asymptotic cost, no way to express measured-versus-theoretical, and no provenance vocabulary for it — see §4.2, which is the hardest open question in this document |
| **Debugging incorrect operations** | SQL Studio's fault path is *the engine rejected your query*. DSA's is *your operation was accepted and corrupted the structure* — a silent wrong, which is pedagogically the more valuable case and has no existing machinery |
| **The lesson layout** | SQL Studio's panes are Read / Write / Schema / Result. A DSA workspace plausibly needs structure, operations, state inspector and complexity. Copying the pane set is exactly the reskin the owner forbade |

---

## 4. The open questions that must be answered before any technology is chosen

Listed because they are unresolved, not to be resolved here. Each needs its own research spike and
the owner's decision; **none** may be settled by picking a library first and reasoning backwards.

### 4.1 What does `real` mean when there is no external authority?

The sharpest question in the project's second studio. In SQL, `real` means *PostgreSQL said so* —
the envelope records which engine, which version, which dataset. For a data structure, the
implementation **is** the thing being taught. Options exist (an instrumented reference
implementation whose counters are measured rather than asserted; executing in a worker and
recording an operation log; treating the structure's own state as `real` and any drawn layout as
`derived`), and choosing between them is an architecture decision requiring research and approval.
Until it is answered, `Envelope` cannot be said to transfer: its fields are `engineTag`,
`engineVersion`, `serverVersion`, `datasetId`, `datasetHash`, `planDigest` — several of which may
be meaningless or need replacing.

### 4.2 Does provenance have enough vocabulary for complexity?

`real | derived | modelled | curated` has four values. A measured comparison count is plausibly
`real`; an asymptotic bound is a **mathematical claim**, which is none of the four — it is not
measured, not derived from a measurement, not a teaching illustration, and not a curated dataset
figure. Either `modelled` stretches to cover it (and its meaning must be written down before it is
used that way), or the vocabulary needs a fifth value, which is a change to the **platform's most
load-bearing contract** and affects SQL Studio too. **This must be decided before a DSA lesson
prints a single `O(n log n)`.**

### 4.3 What is the refusal rule for a visualisation with no plan to check against?

`S4` works because PostgreSQL's `EXPLAIN (ANALYZE)` provides `Actual Rows` to corroborate a derived
stage, and Odyssey refuses when it does not. A DSA visualisation has no independent corroborator.
Without an answer, either every frame is `real` (overclaiming) or every frame is `modelled`
(underclaiming, and the product's thesis evaporates). **There is no obvious right answer, and it is
the question most likely to be skipped.**

### 4.4 Is `Timeline` enough for a reversible, branching exploration?

`Timeline<TState>` is a linear array of steps with a `reversible` flag. "Try it wrong and see" is
naturally a *tree*: from step 4, do the correct thing and the incorrect thing and compare. Whether
that is a new contract, a studio-local structure, or a platform extension is unresolved.

### 4.5 What does "evidence-based progress" mean when there is no query to run?

`AC-MVP-06` is satisfied in SQL by *running* the learner's query. The DSA equivalent — marking by
executing the learner's operations against the reference implementation — looks analogous, but the
`WriteQueryExercise` fields do not transfer (§3), so the exercise contract itself is open.

---

## 5. Readiness assessment, stated plainly

| Question | Answer |
|---|---|
| Is the platform ready to host a second studio? | **Substantially, yes.** Tokens, components, persistence, progress, provenance, the registry, the shell, and the entire quality apparatus are domain-free and already generic in the right places. `Engine<TProgram, TState, TOut>` and `Step<TState>` were written for this and hold up |
| Is the *educational* design ready? | **No, and not nearly.** §4 lists five unanswered questions, two of which (§4.1, §4.2) touch the platform's most load-bearing contract |
| Can implementation start? | **No.** Not for want of authorisation alone: starting before §4.1 and §4.2 are answered would mean inventing a provenance meaning in code and discovering later that it contradicts SQL Studio's |
| What is the honest next step? | A **research-only** spike on §4.1 and §4.2, producing an ADR proposal for the owner to accept or reject. No code, no route, no registry change, no library chosen |
| What must not happen first | A placeholder page, a `dsa` route, a registry flip from `planned` to `available`, a library choice, or a lesson file. Any of those would make the architecture decision implicitly and in the wrong order |

**Nothing in this document is an authorisation to begin.** Phase 2 and every other gated phase stay
gated.
