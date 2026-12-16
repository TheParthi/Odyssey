# `AC-MVP-24` — the visualisation's accessible equivalent: what exists, and the choice that is yours

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Status** | **Decision package. No alternative selected. No status changed. `AC-MVP-24` remains BLOCKED.** |
| **Criterion, verbatim** | *"Visualisation has an accessible data equivalent, validated with a screen-reader user — **or** the limitation is documented plainly."* (`docs/phase0/08-acceptance-criteria.md:109`) |
| **Gate** | `G-F` — the only criterion still holding it open |
| **What is NOT claimed here** | No screen-reader session has taken place. Nobody has validated anything with assistive technology. |

---

## 1. The criterion's own structure

The criterion is a disjunction, and that matters more than anything else in this document. Read it
with the `or` in view:

> **(i)** Visualisation has an accessible data equivalent, validated with a screen-reader user
> **— or —**
> **(ii)** the limitation is documented plainly.

**The documented-limitation alternative is explicitly permitted by the original criterion.** It is
not a concession, a weakening, or an interpretation I am proposing: it is the second half of the
sentence as the owner wrote it in Phase 0. Choosing (ii) satisfies `AC-MVP-24` as written. That is
the single fact this decision turns on, and it is why this is a decision rather than a defect.

What the criterion does *not* offer is a third road where the equivalent is asserted to be validated
without a validator. Either a person using a screen reader works through the visualisation, or the
limitation is written down. Nothing in between is available.

---

## 2. What accessible equivalent actually exists today

The visualisation is `ExecutionSpine` (`apps/web/src/studios/sql/ExecutionSpine.tsx`, 85 lines) —
the stage ladder in the Execution tab of the results panel. I read the component and its markup
rather than inferring from the rendered picture.

### 2.1 The markup, as it stands

| Element | What it is | In the accessibility tree? |
|---|---|---|
| `<ol class="spine__list">` | The ladder | **Yes** — announced as a list with an item count |
| `<li class="spine__row">` | One execution stage | **Yes** — announced as a list item, in execution order |
| `<svg class="pmark">` | The provenance shape (solid / hollow / dashed / underscored / hatched) | **No** — `aria-hidden="true"`, `focusable="false"`, deliberately |
| `<span class="spine__label">` | The stage's name | **Yes**, as text |
| `<span class="spine__track">` → `__bar` / `__gap` | The bar, or the hatched gap where a stage was refused | **No text.** Pure CSS geometry |
| `<span class="spine__count">` | The row count | **Yes**, as text — `22,578` |
| `<span class="spine__word">` | The provenance word — `real`, `derived`, `refused` | **Yes**, as text |
| `<span class="spine__reason">` | The attribution, or the refusal's reason in prose | **Yes**, as text |

### 2.2 What this means, stated precisely

**Every quantity and every judgment the visualisation communicates is also present as text in the
same DOM order.** The bar is scaled from the count that sits beside it; it adds emphasis, not
information. The provenance shape is a redundant third channel over the word (`ProvenanceMark`'s own
comment: *"Provenance has THREE independent channels: shape, text label, and colour — in that order
of authority"*, per `ADR-0013` §3). Where `S4`'s refusal rule fires, the break in the ladder is
visual, and the words `refused` and the reason are textual.

So the honest claim available today is: **a text equivalent exists, is complete in content, and has
never been exercised by a screen reader.** The gap is not missing information. The gap is that
nobody has heard it.

### 2.3 The two things I can say are weaker than they should be

Found by reading, not by audit — axe reports no violation on this surface:

1. **The `<ol>` has no accessible name.** A screen-reader user arriving in the Execution tab hears
   *"list, four items"*. The tab itself is labelled "Execution", which supplies context, but the
   ladder does not name itself.
2. **A row is a run of six spans with no semantic relationship between them.** It reads as a
   single sentence — *"filter, 22,578, derived, corroborated by the Hash Join node"*. That is
   intelligible. It is not the same as a table where a user can ask "what column is this?".

Neither is a WCAG 2.1 AA failure. Both are exactly the class of thing that only a real listener can
weigh, which is why I have left them alone rather than guessing at a fix. **Changing them is part of
alternative (i)'s work, not a prerequisite to the decision.**

---

## 3. What can be verified automatically, and what cannot

| Question | Automatable? | Current evidence |
|---|---|---|
| Do axe's WCAG 2.1 A/AA rules pass on the spine, in both themes, at 375 / 768 / 1280? | **Yes** | **Passing.** `e2e/accessibility.spec.ts` scans the Execution tab with a real refusal, a real plan and history present |
| Is every number in the picture also in the text? | **Yes** — assertable against the DOM | Verified by reading; **not yet pinned by a regression test** |
| Is the bar free of information the text lacks? | **Yes**, structurally — the bar's width is computed from the printed count | Verified by reading the component |
| Is the reading order the execution order? | **Yes** | The `<ol>` is rendered in stage order |
| Does a screen-reader user *understand the execution story* from that text? | **No.** Not by any tool | **No evidence. This is the whole gap.** |
| Is "list, four items" adequate orientation in practice? | **No** | Needs a listener |
| Does the refusal read as a deliberate lacuna rather than as missing data? | **No** | Needs a listener — and this is the product's thesis, so it is the most important unanswered question of the lot |

The last three rows are why a passing axe run cannot close this criterion, and why I am not
offering one as though it could.

---

## 4. The two alternatives, with their consequences

### Alternative (i) — validate with a screen-reader user

| | |
|---|---|
| **What it requires** | One participant who uses a screen reader as their normal way of working — NVDA + Firefox or JAWS + Chrome on Windows, or VoiceOver + Safari on macOS. A 45–60 minute session: reach lesson 5, run a query, read the result count, open the Execution tab, describe what happened in the run, and say what the refused stage means. Their answers recorded verbatim |
| **What it produces** | The only evidence that satisfies clause (i). A real finding list — almost certainly including §2.3's two items and probably more I cannot predict |
| **Then what** | Fix what they find, re-test, and `AC-MVP-24` moves to **PASS** on clause (i). Gate `G-F` closes |
| **Cost** | Finding the participant is the hard part, not the session. I cannot recruit one |
| **Risk** | Their findings may need more than cosmetic fixes — a table-shaped equivalent, for instance. That is real work, scoped only after the session |
| **Long-term consequence** | The strongest. A product whose central claim is honesty about what happened should be able to say that a non-sighted learner can hear what happened. This is the alternative that makes that sentence true |

### Alternative (ii) — document the limitation plainly

| | |
|---|---|
| **What it requires** | A short, plainly worded statement in the repository — and, I would argue, in the product UI next to the spine — saying: the stage ladder has a complete text equivalent; it has not been validated with a screen-reader user; here is what is known to be weak (§2.3); here is how to report a problem |
| **What it produces** | Satisfaction of clause (ii) **as the criterion is written**. `AC-MVP-24` moves to **PASS on clause (ii)**, recorded as such, never as "accessible equivalent validated" |
| **Then what** | Gate `G-F` closes. The limitation stays tracked as an open improvement, not as a failed criterion |
| **Cost** | Low. One document, one UI note, one regression test asserting the text equivalent stays complete |
| **Risk** | **The honest risk is reputational, not procedural.** A public repository that documents an unvalidated accessibility claim is being candid; a reader may still read it as "they did not do the work". That reading would be fair |
| **Long-term consequence** | Weaker than (i), and *not dishonest* — provided the wording never drifts from "not validated" into "accessible". The failure mode to guard against is a later reader seeing PASS in the matrix and forgetting which clause it passed on |

### What I will not do

Choose. The criterion's author wrote the `or` deliberately, and which half to stand on is a
judgment about what this project is for — not an engineering question with a correct answer.

---

## 5. If you want a third shape, it is available but it is not in the criterion

You could ask for **(ii) now, (i) before v1.0**: document the limitation plainly to close `G-F` for
v0.1, and carry clause (i) as a committed, dated obligation for the first release that calls itself
finished. The criterion permits (ii) alone, so this is strictly more than it demands. I mention it
because it is the shape that matches how `D-3` was handled — a deferral with its conditions written
down rather than a silent pass — and because it is the only version where the matrix never has to
record something softer than the truth.

---

## 6. What happens after you choose

| Choice | My next actions |
|---|---|
| **(i)** | Write the participant brief and observation sheet (as for `H-6`); add the regression test pinning text-equivalence; hold `AC-MVP-24` at **BLOCKED — awaiting participant** until a real session happens; then fix findings and re-test |
| **(ii)** | Write the limitation statement, in the repository and beside the spine in the UI; add the text-equivalence regression test; set `AC-MVP-24` to **PASS (clause ii — documented limitation; not validated with assistive technology)**, in those words, in both matrices; close `G-F` with that wording recorded |
| **(ii) then (i)** | All of (ii), plus a dated obligation row in the decision log and the risk register naming the v1.0 condition |

Nothing in this list happens without your word.
