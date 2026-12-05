# 08 — UX & Interaction Requirements

Phase 0.5 · Odyssey · 2026-12-03

Requirements and an interaction inventory for a later design phase. **No interface is designed
here**, per the brief.

---

## 1. The core UX problem

With ten modules and five domain engines, the default outcome is **eight unrelated websites
behind one logo**. Each module has its own workspace, its own visual language and its own
interaction grammar, and a learner crossing from SQL to DSA has to relearn how to operate the
product.

That outcome is not a styling failure; it is an architecture failure, and it is prevented by
deciding now **which interaction patterns are shared and which are legitimately domain-specific** —
the same discipline Document 06 applies to engines.

| Shared across all modules — learn once | Domain-specific — different because the domain is different |
|---|---|
| Navigation, search, module discovery | The visualisation canvas itself |
| Workspace shell and panel system | Editor type (SQL / code / diagram / architecture canvas) |
| **Execution controls** — run, stop, timing, outcome | What a "step" shows |
| **Playback controls** — step, scrub, restart, speed | Domain inspectors (schema browser vs call stack vs component config) |
| Result/output panel conventions | Result shape (result grid vs trace vs metrics) |
| Error presentation: plain-English over raw, raw never hidden | — |
| **Provenance badges** — `real` / `derived` / `modelled` / `curated` | — |
| Lesson layout, objectives, prerequisites | — |
| Exercise and assessment flow | — |
| Hint disclosure | — |
| Progress and competency display | — |
| Accessible data equivalent for any visualisation | — |

**One sentence for the design phase:** a learner who has used the SQL studio should be able to
operate the DSA studio's controls without instruction, while never mistaking one for the other.

---

## 2. Global UX principles `[RECOMMENDED]`

| # | Principle | Consequence |
|---|---|---|
| 1 | **Synchronised, not sequential.** | Phase 0 FR-211 `[CONFIRMED]`. Concepts are understood by seeing code, execution, state and output *together*. Never make the learner navigate between pages to understand one thing. |
| 2 | **Honest by display, not by footnote.** | Provenance is visible in the primary view, not in a tooltip or an "about" page. |
| 3 | **Nothing gated.** | Phase 0 FR-409 `[CONFIRMED]`. Prerequisites advise. P3 must be able to deep-link into window functions and skip everything. |
| 4 | **Density is a user setting, not a product opinion.** | P1 needs space and explanation; P3 needs density and no onboarding. §4. |
| 5 | **The learner is never stuck without a next action.** | Every error, empty and failure state names what to do. |
| 6 | **Interaction is never the only channel.** | Anything learnable by watching is learnable by reading the data (NFR-406). |
| 7 | **Keyboard-first.** | Phase 0 NFR-402 `[CONFIRMED]`. Including execute, step and panel focus. |
| 8 | **Respect the machine.** | Low-bandwidth and low-end hardware are first-class — §7. P1 is the persona most likely to be on both. |

---

## 3. Information architecture `[RECOMMENDED]`

```
Home / entry
├─ Learn               → modules → units (deep-linkable at every level)
├─ Practice            → exercises, problems, assessments
├─ Build               → M10 projects
├─ Workspaces          → direct entry: SQL · Code · DSA · UML · Architecture · Project
├─ Progress            → competency record, weak areas, refresh queue
└─ Search              → across concepts, units, problems, datasets
```

**Four verbs: Learn, Practice, Build, Progress.** They map to the competency model —
conceptual/predictive → applicative/diagnostic → independent/transfer → the record. A learner
can describe where they are in the product in one word, which is the test of whether an IA is
coherent.

`[RECOMMENDED]` Workspaces are reachable **directly**, not only through a lesson. P3 wants the
SQL workspace, not a curriculum. Phase 0 established this for lessons (FR-408); it extends to
workspaces.

### Search `[RECOMMENDED]`

| Requirement | Note |
|---|---|
| Search concepts, units, problems, datasets, SQL keywords | |
| Keyboard-invoked command palette | Serves P3 and keyboard-first users at once |
| Results state their module and competency level | |
| Works offline over local content | Consistent with the offline posture |
| Fuzzy, tolerant of partial terms | A beginner searching "group rows together" should find `GROUP BY` |

The last row matters more than it looks: **beginners do not know the term they are looking
for.** Search keyed only on exact vocabulary serves only people who already know the answer.

---

## 4. Skill level and density `[RECOMMENDED]`

The brief requires serving beginners and senior engineers without forcing experts through
beginner material. Phase 0's answer (no gating, deep links) is necessary but not sufficient —
it solves *navigation*, not *presentation*.

| Mechanism | Behaviour |
|---|---|
| Entry-level selection at first visit, changeable, never locked | "New to programming" / "Know some" / "Experienced" |
| **Progressive disclosure** | Explanations collapse to a dense summary with detail expandable. One content item, two densities — **not two content versions** (which would double `R6`) |
| Prerequisite banner, not a wall | "This assumes `GROUP BY` — review it" with a link |
| Skip-the-explanation default for experienced entry | Lands in the workspace with the exercise |
| Terminology layer | First use of a term is definable in place (FR-403) without interrupting a reader who knows it |

`[CONFIRMED]` Authoring **one** unit at two densities, never two units. The alternative doubles
the content cost of the entire product to serve a presentation problem.

---

## 5. Workspace patterns

### Shared shell

A workspace is: **source panel · action bar · output panel · visualisation panel · inspector**,
with persisted layout, collapsible panels, and keyboard focus movement between them.

| Workspace | Source | Output | Visualisation | Inspector |
|---|---|---|---|---|
| **SQL** (M04) | Query editor | Result grid | Pipeline + plan tree | Schema browser |
| Code (M01, M02) | Code editor | stdout / errors | Memory + execution state | Variables, call stack |
| DSA (M03) | Code editor | Test results | System A **or** System B *(never together)* | Data structure state, divergence |
| UML (M05) | Diagram canvas | Generated code | Object interaction | Class/relationship properties |
| Architecture (M06, M07) | Component canvas | Simulation metrics | Request flow, failure propagation | Component configuration |
| Project (M10) | Multi-file editor | Test + run output | Milestone progress | Requirements, decision journal |

### Non-negotiable: System A and System B are never simultaneous

`[CONFIRMED]` — Phase 0 rule 13, NFR-202, Document 06 §4. In the DSA workspace the two
visualisation systems occupy the **same panel**, by explicit switch, with a persistent and
visually distinct provenance badge. **They are never shown side by side**, because adjacency is
the fastest route to a learner conflating "what the algorithm does" with "what my broken code
did" — the precise confusion the rule exists to prevent.

---

## 6. Accessibility `[CONFIRMED]` + `[OPEN]`

Phase 0's NFR-4xx carries forward unchanged. Phase 0.5 adds specificity on the hard part.

| Requirement | Status |
|---|---|
| WCAG 2.1 AA on non-visualisation UI | `[CONFIRMED]` |
| Full keyboard operation including execute and step | `[CONFIRMED]` |
| Never colour alone; ≥ 4.5:1 contrast | `[CONFIRMED]` |
| `prefers-reduced-motion`; no information only in motion | `[CONFIRMED]` |
| Legible at projector scale and 200% zoom | `[CONFIRMED]` |
| **Accessible data equivalent for every visualisation** | `[OPEN]` `RQ-06` |
| Screen-reader announcement of execution state changes | `[RECOMMENDED]` — "step 3 of 7, filter stage, 12 rows" |
| Provenance conveyed to assistive technology, not only visually | `[RECOMMENDED]` — a `modelled` badge no screen reader announces is not a label |

**Honest position, unchanged from Phase 0:** the underlying stage/step **data** is the real
content and the animation is one rendering of it. Exposing that data as navigable structure is
an honest equivalent. **This must be validated with a screen-reader user, not asserted by us**
(`RQ-06`); if no honest equivalent exists, the limitation is documented rather than papered
over with an AA claim.

---

## 7. Responsive, low-bandwidth and low-end `[RECOMMENDED]`

| Context | Requirement |
|---|---|
| ≥ 1024 px | Full split workspace |
| 768–1024 px | Panels tab rather than tile; all functions reachable |
| < 768 px | Reading, lessons, assessment, progress supported. Full workspace reduced, **with the limitation stated** rather than silently degraded. |
| **Low-bandwidth mode** | Defer the engine until the first executable step; text content first; no decorative media; show real progress during engine load. **The binding floor is §7.1.** |
| **Low-end hardware** | Cap visualisation complexity; virtualise result grids (FR-109 `[CONFIRMED]`); degrade animation to stepping before degrading correctness |
| Offline | Works after first load (NFR-606 `[CONFIRMED]`) |

`[CONSTRAINT]` Phase 0 risk `R5` is a UX problem as much as an engineering one: **P1 — the
beginner on a mid-range laptop and a weak connection — is the persona least able to absorb a
multi-megabyte WASM payload and the one we most need to reach.** Low-bandwidth mode is not a
nice-to-have for this product; it is the mitigation that keeps the primary persona reachable.

### 7.1 Low-bandwidth mode — the v0.1 minimum scope `[OWNER-APPROVED Q-3]`

Change `C-14` added low-bandwidth mode to v0.1 but **no document defined its floor**, so "low-bandwidth
mode" could mean anything from four behaviours to a service-worker caching architecture. Owner
decision **Q-3** fixes the floor at exactly five items — the scope proposed in the owner-review report
and approved without expansion.

| # | Requirement | v0.1 status | Acceptance criterion |
|---|---|---|---|
| 1 | Lesson text, objectives and prerequisites render **without** the engine loaded. | **Required** | `AC-Q-C14-1` |
| 2 | Engine fetch begins at the **first executable step**, not at page load. | **Required** | `AC-Q-C14-2` |
| 3 | Engine load shows **real** progress — measured bytes, not an indeterminate spinner. | **Required** | `AC-Q-C14-3` |
| 4 | If the engine fails to load, the learner gets a **stated** limitation and can keep reading — never a dead page. | **Required** | `AC-Q-C14-4` |
| 5 | `time-to-first-content` and `time-to-engine-ready` measured and reported **separately**. | **Measurement**, not a product requirement | `AC-Q-C14-5` (= quality gate `Q-G6`); instrument in spike `S1` |

**Items 1–4 are product requirements decidable now. Item 5 is measurement**, already carried by `S1`'s
extension, and is the mechanism by which items 2 and 3 become checkable rather than asserted.

`[CONSTRAINT]` **Everything else is Phase 2** — caching strategy, partial or split engines,
service-worker design, pre-warming, CDN policy, compression choices. **`C-14` must not be expanded
beyond these five items without new evidence and a separate owner decision.** Item 5's *numbers* are
set by `S1`; the *obligation to measure them separately* is fixed now.

**What this floor deliberately does not promise:** that the product is usable on a weak connection.
It promises that the **reading path never depends on the engine** and that engine failure is **stated
rather than silent**. Whether the resulting experience is good enough for persona P1 is an `S1` and
`S2` question, not a Phase 0.5 claim.

---

## 8. Interaction inventory for the design phase

| Group | Interactions |
|---|---|
| Execution | run, stop, re-run, run with custom input, run against a case set, timeout notice, refusal notice |
| Playback | step forward, step back, jump to step, restart, play, pause, speed, scrub, timeline select |
| Inspection | select element → detail, hover → value, watch an expression, breakpoint, diff two runs |
| Editing | edit, autocomplete, format, multi-file, reset to starting state |
| Lesson | read, expand detail, define term in place, reveal hint, reveal solution, mark attempted |
| Assessment | **lock a prediction**, submit, see outcome, see divergence, retry, see competency effect |
| Diagram (M05) | add node, add relationship, edit properties, auto-layout, generate code, generate diagram |
| Canvas (M06/M07) | place component, connect, configure, run simulation, inject failure, read metrics, set seed |
| Project (M10) | view requirements, record a decision, submit a milestone, run tests, self-review |
| Navigation | search, command palette, deep link, breadcrumb, module switch, workspace switch |
| Progress | competency view, evidence detail, weak areas, refresh queue, export |
| Accessibility | panel focus movement, announce state change, toggle reduced motion, data-table view |

**"Lock a prediction" is load-bearing**, not an interaction detail: without it, L2 predictive
competency (Document 03) is unmeasurable, because a learner can always run first and then
"predict". The UI has to make prediction irreversible before execution is permitted.

---

## 9. What v0.1 needs

| Required | Deferred |
|---|---|
| Workspace shell + panel system (SQL only) | Other five workspace types |
| Shared execution + playback controls | Diagram and canvas interactions |
| Provenance badges | Command palette |
| Lesson layout, progressive disclosure, term definitions | Full search (basic SQL-content search only) |
| Exercise + assessment flow with prediction locking | Project workspace |
| Progress view (SQL competencies) | Cross-module progress |
| Design system: only what the above requires | Full component library |
| Low-bandwidth mode — **the five-item floor in §7.1**, items 1–4 as product requirements | — **required at v0.1**, per `R5`. **Scope fixed by owner decision Q-3**; caching, partial engines and service-worker design are Phase 2. |
| Keyboard operation, WCAG AA on non-canvas UI | — **required at v0.1** |
