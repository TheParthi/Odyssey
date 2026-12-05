# Phase 1 product feasibility findings

| | |
|---|---|
| **Question** | Is the product a good idea, and can it be delivered at the quality Doc 15 requires? |
| **Answer** | **Unknown, and Phase 1 could not have answered it.** The *premise* is unvalidated because `S2` is held. What Phase 1 can say is narrower and still useful. |
| **Basis** | `S4`, `S5`, `S6`, `S7`, `S16`, `S18`, plus Doc 15 and `Q-11` |

---

## 1. The honest headline

`[CONSTRAINT]` **No learner has used anything built in Phase 1. No participant was contacted. `S2`
(learner validation), `S5`'s reader trial and `S11` (accessible visualisation) are all HELD on
participants, and none was started.**

Therefore:

| Claim | Status |
|---|---|
| The product premise is validated | **NO. `S2` is held.** Nothing in Phase 1 validated it, and nothing should be read as doing so. |
| Learners want to see what the engine really did | **Unvalidated assumption.** It remains the product's founding bet. |
| A refusal (*"we cannot show you this step"*) reads as honesty rather than as a bug | **Unvalidated.** `S4` built it; no learner has seen one. |
| Prediction locking makes L2 measurable | **Unvalidated with learners.** The format supports it; nobody has been locked into a prediction. |
| Educational correctness is achievable | **Partially evidenced, not validated.** See §3. |

**This is the single largest gap in Phase 1, and it is a gap by authorisation, not by omission.**
`Q-8` held `S2` deliberately.

## 2. What Phase 1 *can* say about product feasibility

### 2.1 The differentiator survives contact with a real engine

`S4` is the strongest product-feasibility result. The product's thesis — *see what the engine really
did* — was tested against the engine, and the engine disagreed with the teaching model **three times
out of fifteen queries**, including on **the single most important query in the curriculum**:

> `u12-dup-fanout` — the double-`LEFT JOIN`-then-`SUM` query the curriculum exists to teach. Our model
> says the join fans out to 22,740 rows and grouping collapses it to 40. **The engine aggregated
> first and never computed the fan-out at all.**

The product can still teach that lesson honestly, because **the 22,740 is obtainable by a separate
real execution** — which is owner decision `Q-2` confirmed empirically: *provenance describes the
claim, not the mechanism.*

**The product-level consequence:** the thesis is deliverable, but only with a refusal rule that
sometimes tells a learner *"the engine did not take this step."* **Whether that reads as rigour or as
a broken feature is an `S2` question.** It is the highest-stakes unvalidated assumption in the
product.

### 2.2 Content quality is machine-defensible in a way nobody had tested

`S5` §4: content CI caught **a real educational defect in the second unit ever authored** — an
exercise the learner could not possibly satisfy, with prose that read perfectly. Then the fix exposed
**two stale hard-coded numbers** in two different files, one of them in prose no exercise validator
would touch.

**This is the strongest evidence Phase 1 produced for Doc 15's quality standard being reachable.** It
is also sharply bounded: CI checks claims that are *mechanically checkable against a dataset*. It
cannot check whether this is the right way to teach fan-out, or whether the named misconceptions are
the ones learners actually hold. **`S15` is not authorised, so that question is entirely unexamined.**

### 2.3 Authoring probably needs two roles, not one

`S5` §5 — a finding that was not planned and that changes a product assumption:

| | |
|---|---|
| YAML + Markdown, declarative sections, no code in a unit | Supports "a non-programmer can author" |
| Exercise validation requires a correct SQL query and knowledge of row sets | **Against** |
| Prose must be *educationally correct about engine behaviour* — unit 12 requires understanding hash joins | **Strongly against** |

`[OPEN]` **The format appears to split into a prose/pedagogy author and a SQL-correct technical
author, and it does not currently distinguish them.** This matters for `R18` (contributor onboarding
leans on "content as data") and for `R6` (if every unit needs two people, the cost model changes).
**It is a Phase 2/3 design question and it is new.**

### 2.4 Accessibility is reachable, and one default would have broken it

`S6` measured that **Monaco traps plain Tab** — 13 consecutive presses, focus never leaving the
editor — in its default configuration. `AC-MVP-22` requires keyboard-only operation **including
execute**, and execute is the one control a learner cannot do without.

CodeMirror's trail is clean, one Tab in and one Tab out, and its schema-aware completion offers
`departments` first with no custom provider.

**Product consequence:** the accessible choice is also the small one and the one with better
completion. That is an unusually clean alignment, and it is measured rather than asserted. **But no
screen reader was run and no mobile viewport was tested**, so `AC-MVP-23` (WCAG AA) and `Q-G5` (three
breakpoints) remain **unverified**.

### 2.5 "Your progress is saved" cannot be said

`S7` found `navigator.storage.persist()` **denied, silently, with no prompt** — on a fresh profile,
which is exactly persona P1 on day one. Both IndexedDB and OPFS are destroyed by the same user
action. A fresh profile is **indistinguishable from a new learner.**

| Product consequence | |
|---|---|
| **Export must exist in v0.1** | Justified by measurement, not caution |
| **First-run copy must be honest about where work lives** | On measured behaviour, "saved" is an overstatement unless it says *where* |
| **A cold start can be detected and acknowledged** | Every loss mode reached is detectable on next load — which converts a silent failure into an honest one |

This connects directly to **principle 12** (*the learner keeps what they produce*): Phase 1 found that
the browser will not keep it for us.

## 3. Doc 15's professional first-release standard

Doc 15 defines nine gates `G-A`…`G-I` and ten criteria `Q-G1`…`Q-G10`. Phase 1 was explicitly **not**
authorised to design UX or build studios, so most criteria could only be *prepared for*, not met.

| Criterion | Phase 1 contribution | Status |
|---|---|---|
| `Q-G2` every state names a next action | `S5`'s format makes `on_failure` structural in every exercise | **Supported** |
| `Q-G5` three breakpoints | CodeMirror measured at **375 / 360 / 768 px**: no overflow, no horizontal page scroll, tap-to-type works. **Soft keyboard and real devices unmeasured**; default font is 13 px, below the 16 px mobile convention | **Partially evidenced** |
| `Q-G6` performance baseline | `S1` §6 sets the numbers: 621 ms first content / **330,793 ms engine-ready on 3G uncompressed, 95,929 ms with brotli** / 9,019 ms cold boot / 3.66 MiB compressed, **4.47 MiB transferred** | **Baseline set, `[UNVALIDATED]` as targets** |
| `Q-G8` a stranger can author a unit | **Not started.** Needs the fourth participant | **No evidence** |
| `Q-G9` content CI green as a release gate | `S5`'s validator is the working prototype, 13/13 with a real catch | **Prototype exists** |
| `Q-G1`, `Q-G3`, `Q-G4`, `Q-G7`, `Q-G10` | Untouched — all require design or learners | **No evidence** |

**4 of 10 criteria now have evidence**, up from 3 after the second research pass.

`[CONSTRAINT]` **Four of ten criteria have evidence. Six do not.** Doc 15 itself records that only
3 of 10 are fully automatable and that `Q-G8` is not automatable at all, so this is the expected shape
of a research phase — but it means **"professionally designed first release" is understood as a
requirement and unproven as an outcome.**

### Studio architecture — preserved, not progressed

Doc 15 requires **dedicated domain-specific studios** with distinct workflows and interaction models,
and states that *a generic screen with interchangeable lesson content is not an acceptable studio
architecture.*

`S18` tested a **shared contract** across SQL and a stub stack machine. **It did not design a studio
and does not propose a generic one.** Shared platform and design-system foundations are explicitly
allowed by Doc 15; the contract is exactly that layer. **Nothing in Phase 1 moves toward a generic
studio, and nothing in Phase 1 progresses studio design either** — correctly, per §12 of the brief.

## 4. Curriculum boundary — `Q-11` held

| | |
|---|---|
| Curriculum scope changed in Phase 1? | **No.** ~12 units, terminating at duplicate-row join behaviour |
| Deferred content deleted? | **No.** Window functions, transactions, indexes and normalisation remain documented as v0.15 |
| Units authored | **2**, both inside the boundary — `sql-03-where-filtering` and `sql-12-duplicate-row-join` (the terminal concept) |
| Did `Q-11` have measurable effects? | **Yes, two.** `S3`: it removed the grammar (`WITH RECURSIVE`, window frames) that would have forced the expensive WASM parser — the first measured case of `Q-11` reducing *technical* risk. `S8`: it reduces the cost of the sql.js branch, since a 12-unit curriculum does not need window functions. |

`[OPEN]` **The `AC-MVP-13` vs `Q-11` conflict is unresolved and remains visible.** Phase 1 neither
resolved nor obscured it. See `17-owner-decision-sheet.md` item 6.

## 5. Where research contradicts the product vision

Recorded as the brief requires, without adjusting the conclusion to protect the plan.

| Vision statement | What the evidence says |
|---|---|
| *"A learner on a weak connection can use this"* | **Contradicted for the executing path.** ~80 s `[DERIVED]` to a first query on 3G, 331 s measured uncompressed. The *reading* path is fine at 0.6 s. |
| *"The learner keeps what they produce"* (principle 12) | **Contradicted by the browser.** `persist()` denied; both stores cleared together. Only achievable with export, which does not exist yet. |
| *"Monaco wins on out-of-the-box completion"* (Doc 14 hypothesis) | **Falsified.** Monaco's bundled SQL mode has **no schema knowledge**; CodeMirror's `lang-sql` offered the real table name first with zero custom code. |
| *"Content as data means a non-programmer can contribute"* | **Weakened.** The harder units require understanding hash joins to author correctly. |
| *"Honesty becomes a build-time property"* (ADR-0004) | **Mostly upheld, with a hole.** 4 of 4 enumerated classes catch at build time; `mintReal()` called on simulated data is **undetectable by any tool.** |
| *"Plan shapes do not replay"* (Doc 14 hypothesis) | **Upheld — but not by the version change.** 18.6 → 19.0 moved nothing; a single settings change moved `Hash Join` → `Merge Join` with identical rows. |

## 6. Product verdict

> **Phase 1 establishes that the product can be built honestly. It establishes nothing about whether
> anyone wants it.**

| | |
|---|---|
| **Deliverable at Doc 15's quality standard?** | **Not yet demonstrable.** 4 of 10 criteria have evidence (§3); the other 6 need design or learners. |
| **Premise validated?** | **No, and explicitly so.** `S2` is held by the owner's own decision. |
| **Any evidence against the premise?** | **None found.** Equally, none for it. |
| **Biggest product unknown** | Whether a learner reads a refusal as honesty. It is the hinge of the whole thesis and it costs one `S2` session to start testing. |
| **Biggest product correction** | Authoring is probably a two-role job. This is new, and it touches `R6` and `R18` together. |
