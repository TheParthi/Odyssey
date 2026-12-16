# `AC-MVP-24` — the accessible equivalent, and the limitation we are declaring

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Status** | **Clause (ii) satisfied — the documented-limitation route, chosen by the owner on 2026-12-05** |
| **Criterion, verbatim** | *"Visualisation has an accessible data equivalent, validated with a screen-reader user — **or** the limitation is documented plainly."* (`docs/phase0/08-acceptance-criteria.md:109`) |
| **What is claimed** | A complete textual equivalent of the execution visualisation **exists** |
| **What is NOT claimed** | That it has been validated with a screen-reader user. **It has not.** No session with assistive technology has taken place, and no participant feedback exists |
| **Outstanding** | Actual screen-reader-user validation, **before the next major release** |

---

## 1. Why this document is the evidence, and not a shortcut

The criterion is a disjunction, and the owner chose its second half. That half is not a
concession invented here — it is the second clause of the sentence as written in Phase 0, and
gate `G-F` repeats it (*"accessible data equivalent **or** a documented limitation"*).

What the criterion does not offer is a third road where the equivalent is asserted to be
validated without a validator. So this document says exactly two things: what exists, and what
has not happened. The wording in both the repository and the product is *"an equivalent exists,
unvalidated"* — **never** *"accessible"*.

---

## 2. The equivalent that exists

The visualisation is `ExecutionSpine` (`apps/web/src/studios/sql/ExecutionSpine.tsx`) — the
ladder of execution stages in the Execution tab. Read from the component, not inferred from the
picture:

| Element | What it is | In the accessibility tree? |
|---|---|---|
| `<ol class="spine__list">` | The ladder | **Yes** — a list, announced with its item count, in execution order |
| `<li class="spine__row">` | One stage | **Yes** |
| `.spine__label` | The stage's name — `FROM`, `WHERE`, `RESULT` | **Yes**, as text |
| `.spine__count` | The row count — `22,578` | **Yes**, as text |
| `.spine__word` | The provenance word — `real`, `derived`, `refused` | **Yes**, as text |
| `.spine__reason` | The attribution, or a refusal's reason in prose | **Yes**, as text |
| `.spine__track` → `__bar` / `__gap` | The bar, or the hatched gap where a stage was refused | **No text at all.** Pure CSS geometry, scaled **from** the count beside it |
| `<svg class="pmark">` | The provenance shape | **No** — `aria-hidden="true"`, `focusable="false"`, deliberately |

**Every quantity and every judgment the diagram communicates is also text, in the same reading
order.** The bar adds emphasis, not information: its width is computed from the printed number.
The provenance shape is a third redundant channel over the word — `ProvenanceMark`'s own
comment states the order of authority as shape, text, colour, per `ADR-0013` §3, precisely so
the product survives colour blindness and a greyscale printout.

### 2.1 Pinned by test, so it cannot quietly stop being true

`e2e/accessibility.spec.ts`, describe block *"AC-MVP-24: the visualisation has a text
equivalent, and says it is unvalidated"* — two tests, at all three viewports:

1. **Text equivalence.** For every rendered stage: the label, the provenance word and the
   attribution are non-empty text; a shown stage's count contains a digit; and
   `.spine__track`'s `innerText` is **empty**, which is the assertion that the bar carries no
   information the text lacks. Every `.pmark` must keep `aria-hidden="true"`.
2. **The limitation is on the page.** `.results__a11y` is visible, contains *"also written out
   as text"* and *"not yet been checked with anyone who uses a screen reader"*, and must
   **not** contain *"fully accessible"*, *"screen-reader tested"* or *"validated with"*.

The second test exists to stop the wording drifting. A future edit that upgrades the sentence to
a claim of accessibility fails the build.

### 2.2 Automated accessibility results on this surface

`axe-core` 4.14.1 reports **zero violations** on the Execution tab, in both themes, at 375 /
768 / 1280, with a live refusal, a real plan and history present. **That is not evidence of
conformance** — axe detects a part of WCAG, and nothing it checks is a substitute for a person
listening.

---

## 3. The known concerns, stated plainly

Found by reading the markup, not by audit. **axe reports no violation for either**, and neither
is a WCAG 2.1 AA failure. Both are deliberately **recorded rather than fixed**, because what
the right fix is depends on what a real listener finds hard — and guessing would replace an
honest limitation with an untested assertion.

### 3.1 The ordered list has no accessible name

A screen-reader user who reaches the Execution tab hears *"list, four items"*. The tab itself is
labelled *Execution*, which supplies some context, but the ladder does not announce what it is.

Why it is not simply fixed: the obvious remedy is a name on the `<ol>`, and the right words are
a judgment about what someone needs to hear at that moment — *"execution stages"*, *"what the
engine did, stage by stage"*, or something a listener suggests that nobody here would have
thought of. A name chosen without a listener is a guess that then looks settled.

### 3.2 One execution-spine row reads as a run-on sentence

A row is a run of six spans with no semantic relationship between them, so it is announced as a
single sentence — *"filter, 22,578, derived, corroborated by the Hash Join node"*. That is
intelligible. It is **not** the same as a table, where a user can ask *"which column is this?"*
and navigate cell by cell.

Why it is not simply fixed: converting the spine to a `<table>` with headers would help a
screen-reader user navigate and would change the visual component materially — the spine is the
one memorable element of the product's art direction. Whether the trade is worth it is exactly
the question a session answers, and it is the wrong question to settle by assumption.

---

## 4. What would close clause (i), and what it needs

| | |
|---|---|
| **Participant** | One person who uses a screen reader as their normal way of working — NVDA + Firefox or JAWS + Chrome on Windows, or VoiceOver + Safari on macOS. Not a sighted person driving a screen reader for the first time |
| **Session** | 45–60 minutes. Reach `sql-06-join`, run the join, read the result count, open the Execution tab, describe what happened in the run in their own words, and say what a refused stage means. Answers recorded verbatim |
| **What it settles** | §3.1's wording, §3.2's table question, and whatever neither of us anticipated — which is the actual value of the session |
| **Then** | Fix the findings, re-test, and `AC-MVP-24` moves to **PASS on clause (i)**; this document is superseded and says so |
| **Who can arrange it** | The owner. Nobody here can recruit a participant, and no amount of engineering substitutes for one |

**Deadline recorded: before the next major release.** Tracked as an obligation, not an
aspiration — see `docs/decisions/DECISION-LOG.md`.

---

## 5. How `AC-MVP-24` must be written in every record

> **`AC-MVP-24` — PASS (clause ii: documented limitation; a textual equivalent exists and has
> NOT been validated with a screen-reader user).**

That full form, or nothing. The failure mode this document guards against is a later reader
seeing **PASS** in a matrix and forgetting which half of the `or` it passed on.

---

## 6. The screen-reader validation procedure, ready to run

§4 says what closing clause (i) needs. This is the session itself, written out so that the day
a participant is available nobody has to design it. **Nothing in this section has been
executed.** No participant has been recruited, no session has been held, and no finding below
the dotted lines exists yet.

### 6.1 Who the participant must be

| | Requirement | Why the line is there |
|---|---|---|
| **Primary** | Uses a screen reader as their **normal** way of working, daily or near-daily | A sighted person driving NVDA for the first time measures their own unfamiliarity, not the product's |
| **Stack** | **NVDA + Firefox** or **JAWS + Chrome** on Windows, or **VoiceOver + Safari** on macOS — whichever is theirs | Table and list semantics are announced differently by each, and §3.1 and §3.2 are both semantics questions |
| **SQL** | **Not required.** Any level, including none | The question is whether the equivalent conveys what the diagram conveys, not whether they can read a plan |
| **Must not** | Have authored or reviewed Odyssey's content or markup | Same independence rule as `G-E` |
| **How many** | **One is enough to close clause (i).** Two is better and the second is where disagreement shows up | One real session settles more than any amount of further automated testing can |
| **Compensation** | This is paid work at the participant's own rate, arranged by the owner | Recorded here so it is not quietly assumed to be a favour |

### 6.2 The session, step by step

45–60 minutes. Screen reader and browser are **theirs**, on **their** machine, against the
production build at a named commit. Verbatim recording, with their consent, of what they say —
never of their screen.

| # | What they are asked to do | What is being measured | Pins to |
|---|---|---|---|
| 1 | Open `/#/sql/sql-02-where` and tell us what this page is for | Whether the shell, headings and landmarks orient someone who cannot see the layout | — |
| 2 | Find the query editor and run the query that is already in it | `AC-MVP-22` from the other side: keyboard-only operation **as actually announced** | `AC-MVP-22` |
| 3 | Say how many rows came back, and how you know | Whether `.results__count` is reachable and unambiguous | — |
| 4 | Open the Execution tab. **Without being told what it is**, describe what happened in the run | **The core question of this whole document.** Does the text equivalent convey the same account as the diagram? | §2 |
| 5 | What is this list a list *of*? | **§3.1 directly.** The ordered list has no accessible name; this is the question that says whether that matters | §3.1 |
| 6 | Read me one row of it. Then: which part was the stage, which was the count, which was the reason? | **§3.2 directly.** The run-on row. If they cannot separate the fields, §3.2 is a defect and not a note | §3.2 |
| 7 | Navigate to `sql-02-where`'s refused stage. What is it telling you? | Whether a **refusal** reads as a reason or as a malfunction. The product's thesis depends on the difference | `ADR-0008` §5 |
| 8 | Open `sql-07-join-fix`, run its starter query, and say whether the result looks right | The newest surface, and the one with the largest result. Also whether 13,611 is announced as a number or as digits | — |
| 9 | Make a deliberate typo and run it. What went wrong, and where? | The fault state, including the caret row — which is `aria-hidden` with a sentence beside it. Does the sentence do the job? | `J1` step 7 |
| 10 | Anything that annoyed you that we have not asked about | Where the real findings come from | — |

`[CONSTRAINT]` **No step is demonstrated and no question is answered until the participant has
said what they understood.** Prompting produces the answer we hoped for and destroys the
measurement — the same rule as `Q-G8`.

### 6.3 The recording form

```
ODYSSEY - AC-MVP-24 SCREEN-READER SESSION
Participant (initials or chosen name): ______   Date: __________
Screen reader + version : ______________________________________
Browser + version       : ______________________________________
OS + version            : ______________________________________
Their own machine?  yes / no        Commit under test: ____________
Consent to verbatim quotes recorded?  yes / no

Per step, their words - not a summary:
  step 1  "______________________________________________________"
  step 2  "______________________________________________________"
  step 3  "______________________________________________________"
  step 4  "______________________________________________________"   <- the central one
  step 5  "______________________________________________________"   <- section 3.1
  step 6  "______________________________________________________"   <- section 3.2
  step 7  "______________________________________________________"
  step 8  "______________________________________________________"
  step 9  "______________________________________________________"
  step 10 "______________________________________________________"

THE THREE QUESTIONS THIS SESSION EXISTS TO ANSWER
  A. Does the text equivalent convey the same account as the diagram?  yes / partly / no
  B. Does the unnamed list (3.1) actually cost them anything?          yes / no / unsure
  C. Does the run-on row (3.2) actually cost them anything?            yes / no / unsure

FINDINGS  (one line each, in their words where possible)
  ____________________________________________________________________

VERDICT
  [ ] Equivalent is adequate; 3.1 and 3.2 settled  -> fix anything found, re-test,
      then AC-MVP-24 moves to PASS on clause (i) and this document is superseded
  [ ] Equivalent is inadequate  -> findings are product defects, clause (ii) stands,
      and the limitation wording is updated to say what is now known
  [ ] Not run  -> clause (ii) stands unchanged
```

### 6.4 What must not be written into that form

| | |
|---|---|
| A guess at what a screen-reader user would say | The whole document exists because we do not know |
| A sighted person's session relabelled | It is not the same measurement and must not be filed as one |
| An automated result | `axe-core` reports **zero violations** on this surface already, and that is exactly why it cannot answer questions A, B or C |
| A partial session reported as complete | Steps 4, 5 and 6 are the ones that matter; a session that stopped before step 6 is a partial session and says so |

`[STATUS]` **Not run. No participant recruited.** `AC-MVP-24` stands at clause (ii) in the
wording §5 fixes, and the obligation remains dated: **before the next major release.**
