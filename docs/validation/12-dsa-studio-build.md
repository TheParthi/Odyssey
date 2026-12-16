# Data Structures Studio — what was built, and what it is honestly worth

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Status** | **Engineering complete. Human validation not started.** The studio runs, executes real operations and is covered by tests; **no lesson has been reviewed by anybody**, which is the same position SQL Studio is in |
| **Authorised by** | The owner's execution directive of 2026-12-06, which authorises building the next studio "once its genuine dependencies are satisfied" and reversible technical decisions with recorded rationale |
| **Governing decision** | [`ADR-0015`](../decisions/ADR-0015-dsa-execution-and-provenance.md), written **before** any DSA code existed, as [`09-dsa-transition-readiness.md`](09-dsa-transition-readiness.md) §5 required |
| **Supersedes** | `09-dsa-transition-readiness.md` §5's *"Can implementation start? **No.**"* — the five questions it blocked on are answered in `ADR-0015` |

---

## 1. The order the work was done in, and why that order

`09-dsa-transition-readiness.md` §5 was explicit that the wrong first step would make the
architecture decision implicitly: *"What must not happen first: a placeholder page, a `dsa`
route, a registry flip from `planned` to `available`, a library choice, or a lesson file."*

So:

| # | Step | Why it had to come before the next |
|---|---|---|
| 1 | **`ADR-0015`** — what `real` means with no external authority, and four decisions following from it | Writing an engine first would have decided this in code and discovered the contradiction with SQL Studio later |
| 2 | **One contract change**: `Lesson`/`Unit`/`Curriculum`/`lessonOrder` generic in the exercise type, defaulting to `Exercise` | So a DSA-specific exercise kind needs no dead branches in SQL Studio (`Q-G10`) |
| 3 | **`packages/engine-dsa`** and its 36 tests, in Node, with no browser | A studio built on an unverified engine cannot be verified afterwards |
| 4 | **The curriculum**, every figure measured from the engine *first* | Writing prose first invites rounding a measurement to the number already written |
| 5 | **`dsa-answer-keys.test.ts`**, 38 tests re-measuring every printed figure | So a drifting implementation fails the build instead of misleading a learner |
| 6 | **The workspace** | — |
| 7 | **The registry flip** to `available`, one line, last | It is a claim that the previous six steps happened |

---

## 2. What `real` means here, in one paragraph

The engine is `dsa-ref@1`: instrumented reference implementations running in a Web Worker.
A counter is incremented **at the site that does the work** — the comparison site increments
`comparisons`, the assignment site increments `writes` — so a count is a residue of an execution
rather than a claim about one. Nothing in the package may set a counter to a number it did not
reach by counting, and the only comparison primitive available to a structure is
`Recorder.compare`, so an uncounted comparison is not writable.

**Three different kinds of claim appear in the Cost panel and are visibly distinguished:**

| Claim | Provenance | Why |
|---|---|---|
| *"this run made 11 comparisons"* | **`real`**, engine `dsa-ref@1` | Counted while working |
| *"1.38 comparisons per operation"* | **`derived`** | Reasoned from that count and the program length |
| *"binary search is O(log n)"* | **`curated`**, cited to CLRS, `reviewedBy: null` | A theorem. No execution can produce one |

Where a node is **drawn** is `derived`, never `real`: the engine's snapshots contain no
coordinates at all, which is asserted by a test rather than left as an intention.

---

## 3. What the studio actually does

Seven lessons, four units, **28 exercises**. Its workspace is **Lesson / Operations / Structure /
Inspector / Cost** — not SQL Studio's Read / Write / Result / Schema — with a step control
across the structure pane that SQL Studio has no equivalent of and could not have.

| Capability the owner's brief asked for | How it is met | Evidence |
|---|---|---|
| Data-structure concepts and operations | Dynamic array, singly linked list, BST. 15 operations across them | `VOCABULARY` in `program.ts` |
| **Step-by-step execution** | Every primitive step emits a state snapshot; a 32-append program produces 40 inspectable frames | `dsa.spec.ts` step tests |
| **Interactive visualisation** | Array slots with capacity, list chain with node identity, SVG tree with in-order columns | `StructureView.tsx` |
| **State inspection** | Inspector: length/capacity/elements, head, height, in-order walk, plus a text equivalent | `Inspector` |
| **Input experimentation** | The learner writes any operation sequence and runs it | `OpsEditor` |
| **Complexity analysis** | Measured counters beside cited bounds, never merged | `CostPanel`, §2 above |
| **Debugging incorrect operations** | `delete_naive`: accepted, cost-identical, and it breaks the ordering invariant | Lesson 7, §4 below |
| Exercises and assessment | 28 exercises; `write-operations` marked by **executing both sequences** and comparing structures | `verify.ts` |
| Evidence-based progress | The shared `@odyssey/progress` store, including `Q-G3` prediction locking | `useProgress` |

### 3.1 The engine refuses rather than invents

Three operations are **declined** with a learner-readable reason instead of answered:

| Operation | Why it is refused |
|---|---|
| `bsearch` on an unsorted array | Binary search on unsorted data is not slow, it is **confidently wrong**. Running it would produce a plausible nonsense answer |
| `get` outside the elements that exist | A real array hands back whatever is in memory. This engine declines rather than invent a value |
| `insert` or `remove` at an index outside the structure | An array cannot have a hole in it |

A refusal is rendered as a refusal, never as a failure — the engine declining is it behaving
correctly, and dressing that as a wrong answer would teach the opposite of the lesson.

---

## 4. The lesson the studio exists for

`dsa-07-silent-wrong` is the one that justifies the whole provenance apparatus. Deleting a
two-child BST node by promoting the smallest value of its **left** subtree — a very easy thing
to type by accident — produces this, measured:

| | Correct `delete 50` | Naive `delete_naive 50` |
|---|---|---|
| Operation outcome | succeeded | **succeeded** |
| Refusals | 0 | **0** |
| Comparisons / reads / writes / links | 11 / 13 / 8 / 7 | **11 / 13 / 8 / 7 — identical** |
| Still a tree (no cycle) | holds | **holds** |
| Everything reachable | holds | **holds** |
| In-order walk | 20, 30, 40, 60, 70, 80 | **30, 40, 20, 60, 70, 80** |
| *"an in-order walk comes out sorted"* | holds | **BROKEN** |

**The costs are identical, so the bug cannot be found by timing it.** The structure is still a
valid tree, so a structural check passes. A test asserting `delete` returned `true` passes.
Exactly one thing notices, and it is the invariant the engine checks after every step.

That is `ADR-0015` decision 3 earning its place: a data structure has no external authority, but
it does have rules it must obey, and checking them is what makes a *silent* wrong visible.

---

## 5. Verification

| Command | Result |
|---|---|
| `npm run check` | **exit 0** — two typechecks, four lints, **285 unit tests in 19 files** |
| `npm run build` · `check-budget.mjs` | **exit 0** — initial JS **73.2 KiB gzip** against a 180 KiB budget |
| `npx playwright test` | see [`13-full-verification-2026-12-06.md`](13-full-verification-2026-12-06.md) |

**The bundle got smaller while a studio was added.** Two eagerly-imported studios measured
120.3 KiB initial; code-splitting them (`App.tsx`) brought the entry chunk to **73.2 KiB**, below
the 101.5 KiB it was before this work. The fourth studio would otherwise have broken the budget.

### 5.1 Three defects a rendered page found that the test suite did not

All three were live while every unit test was green, which is the argument for `Skill`-level
visual verification being mandatory rather than optional.

| Defect | How it presented | Fixed in |
|---|---|---|
| **The Inspector was 0px tall.** The Cost panel took its natural 1360px inside a 734px column and squeezed it to nothing | Lesson 7's entire payload — the broken-invariant report — was invisible at desktop widths | `DsaStudio.css`, `flex-basis: 0` on both; regression test in `dsa.spec.ts` |
| **The step buttons closed over a stale index.** Rapid clicks all computed the same `index + 1` | Three quick clicks on Forward advanced one step | `WorkspacePanels.tsx`, delta applied functionally; regression test |
| **Lesson prose printed its own markup.** `**bold**` and `` `code` `` were rendered verbatim | Visible as literal asterisks — **in SQL Studio too, since it shipped** | New shared `learning/RichText.tsx`, used by both studios |

The third is the uncomfortable one: it was a pre-existing defect in the shipped studio, on every
lesson, and no test caught it because every test asserted on the source string — which was being
displayed faithfully, just not as anybody intended.

### 5.1a Two consequences of code-splitting, both closed

Splitting the studios was the right call on the budget, and it was not free. Both costs surfaced
in the first full run afterwards and both are closed rather than worked around.

| Consequence | Why it happened | Closed by |
|---|---|---|
| **A product failure state with no next action.** A studio whose chunk fails to download left React's `Suspense` fallback on screen **forever** | Before splitting, the workspace was in the entry chunk; there was no second request to fail, so no state to handle | [`StudioBoundary.tsx`](../../apps/web/src/app/StudioBoundary.tsx) — names the failure, says progress is not lost, offers a way back. `Q-G2` requires this, and without it the split would have been a regression |
| **46 `mobile-375` test failures**, all from one helper | `showPane` existed in **four copies plus three inline variants**, each shaped *"if the pane tab is visible, click it"*. Splitting opened a gap in which no tab exists yet, so every copy silently did nothing — harmless above 768px, fatal below it | One helper in `e2e/actions.ts` that waits for a workspace first. Fixing only the shared copy cut 46 to 18; the duplicates kept the defect alive, which is `D-030`'s lesson repeated |

The second is worth stating plainly: **the first fix did not work because the thing being fixed
existed seven times.** That is now recorded as `D-032`.

### 5.2 The cross-studio conformance suite

`apps/web/src/learning/conformance.test.ts`, **27 tests**, is the directive's *"lightweight
conformance suite where a second full studio is unnecessary"*. It asserts over **both** curricula
that the rules a studio may **not** own still hold: every lesson `curated` and `reviewedBy: null`;
ids unique and studio-prefixed; every exercise carrying a prompt, a hint and an explanation; every
wrong choice given its own distinct reason; every predicted figure tagged and **never `real`**; and
— the one that matters most — that an execution-only exercise comes back `needs-engine` from the
**shared** checker in both studios, so `AC-MVP-06` cannot drift apart between them.

It also asserts the two studios are not one reskinned: no shared lesson id, **no shared prose**,
and disjoint exercise vocabularies.

---

## 6. What this does **not** establish

- **No lesson has been reviewed by a human.** All seven carry `reviewedBy: null` and the
  interface says *not reviewed yet* as a fact about the data. `G-E` now covers **fourteen**
  lessons, not seven.
- **No asymptotic claim has been checked by anybody.** Every bound is `curated` with
  `reviewedBy: null`, cited to CLRS by an author who was not reviewed either.
- **`real` here rests on our own implementation being correct**, which `ADR-0015` records as the
  price of decision 1. The invariant checks and the answer-key re-measurement are controls, not
  proofs. A bug in the reference implementation would produce a confidently wrong `real` value.
- **No device measurement, no newcomer test, no screen-reader session** has happened for this
  studio any more than for SQL Studio.
- **Three structures, not a syllabus.** No heap, no hash table, no graph, no sorting algorithm,
  no self-balancing tree. Lesson 6 states the absence of a balanced tree in the product rather
  than implying the problem is solved.
- **The remaining four studios are `planned` and nothing has been built for them.**
