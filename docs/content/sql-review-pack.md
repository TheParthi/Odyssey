# SQL Studio — review pack for `H-6`

**Status** — **the curriculum has NOT been reviewed.** This document prepares that review; it
does not record one. Every lesson in the product still reports `not reviewed yet` on the page,
and gate **`G-E`** remains open.

**`D-3` is settled.** On 2026-12-05 the owner resolved it as a **conditional deferral**:
`Q-5` condition 5 is retained, principle 11 is retained, **human educational review stays
mandatory** before any content is considered reviewed, and **`S15`/`H-6` is deferred until two or
three SQL-competent reviewers independent of authoring are available.** The efficacy of the review
process is recorded as **`UNVALIDATED`, not passed**, and no claim that the checklist works may be
made until `S15` reports. Normative record: `../decisions/OWNER-DECISIONS-2026-12-05.md`.

**Preparation is authorised** by item 6 of that decision, and §§7–9 below are that preparation.

**Prepared** 5 December 2026 · **Activity** `H-6` (`../phase1/24-human-validation-plan.md` §6)
· **Blocked only on** reviewer availability

---

## 1. What this pack is for, and what it is not

`H-6` is the planted-error study: two or three reviewers with real SQL competence read a
curriculum into which deliberate errors have been seeded, and we measure **how many they
catch.** Its purpose is not to approve the content. It is to find out whether human review
catches the class of error that matters — a lesson whose output is correct and whose
*reasoning* is wrong — because Phase 1 already produced one of those and it read perfectly.

`[CONSTRAINT]` **Nothing here may be used to claim the curriculum has been reviewed.** Writing
the pack is preparation. Review happens when people do it.

## 2. What is now reviewable that was not before

Before ADR-0007 the curriculum quoted numbers that no engine had produced, which made a
reviewer's job partly guesswork. That is no longer the case.

| | |
|---|---|
| Every figure quoted in a lesson | Re-measured against real PGlite on every test run, by `apps/web/src/content/answer-keys.test.ts` |
| Every query-writing exercise | Verified by executing both the learner's query and a reference query, and comparing result sets |
| The plan excerpt in lesson 5 | Now matches what this dataset really produces (18,382 / 4,303 / 22,685) |
| The dataset | Deterministic, so two reviewers on two machines read about identical data |

**A reviewer can therefore be asked a sharper question than "is this right?".** They can be
asked whether it *teaches*, with the arithmetic already settled.

## 3. Defects found and corrected while wiring the engine

These were found by running the content against a real database. They are recorded here
because a reviewer should know what has already been swept, and because they are evidence
about the error classes this curriculum is prone to.

| Lesson | Defect | Correction |
|---|---|---|
| `sql-04-x1` | Asked for the ceiling on `group by dept_id` and gave **4,537**. The real ceiling is **4,538**: `NULL` forms a group of its own, and 107 employees have no department. **A learner answering correctly would have been marked wrong.** | Expected value corrected to 4,538; the explanation now teaches the NULL group and states the real result (2,860 groups, 1,678 empty departments) |
| `sql-05-plan` | The curated plan excerpt quoted 2,143 actual rows and 20,542 removed. The lesson's own starter query really produces 18,382 and 4,303. **The excerpt contradicted what the learner would see one click later** | Excerpt and both exercises corrected to the measured figures |
| `sql-02-x2` | `expectedRowCount` was `curated(0, 'not yet measured — no engine has run')` | Measured: 10,562, and re-measured on every test run |
| Dataset | Every department had an identical headcount and there were only 121 distinct salaries, so GROUP BY taught nothing and ORDER BY was a wall of ties | Distributions reshaped deliberately: 4,001 distinct salaries, departments ranging from 3 to ~129 employees, and 1,678 departments left empty on purpose so the "absent is not zero" lesson has an instance to check |

`[INFERRED]` Three of these four are the same error class: **a number written from reasoning
rather than from a run.** That is the class `H-6` should plant for.

## 4. What a reviewer is asked to do

1. Work through all five lessons as a learner would, with the engine running.
2. For each lesson, answer: *does the explanation give the right reason, or merely the right
   answer?*
3. Flag anything that would leave a learner with a model of the database that the database
   does not share — the product's own standard, applied to its content.
4. Record every disagreement, including ones you are unsure about. An unsure flag is data.

**Time** ≈ 90 minutes per reviewer. **People** 2–3, SQL-competent, independent of authoring.

## 5. The exact work still to do before `H-6` can run

| # | Work | Who | Status |
|---|---|---|---|
| 1 | ~~**Decide `D-3`**~~ | Owner | **DONE 2026-12-05 — conditional deferral.** `../decisions/OWNER-DECISIONS-2026-12-05.md` |
| 2 | Author the planted-error variant: 5 seeded errors, at least 3 of the correct-answer-wrong-reason class | Author | **Specified, not yet authored.** The five errors, their classes and their exact locations are specified in the sealed file `H-6-SEALED-planted-errors.md`. The variant itself is built at session time, from that spec, and **never merged into shipped content** |
| 3 | Pre-register the catch-rate threshold that would count as the review process working | Author | **DONE — §9.3 below**, written before the planted variant exists, which is the order that makes it a pre-registration rather than a rationalisation |
| 4 | Recruit 2–3 SQL-competent reviewers independent of authoring | Owner | **Not started. This is now the only thing holding `H-6`.** Criteria and a recruitment brief are at §8.1–8.2 |
| 5 | Prepare the recording sheet and the debrief script | Author | **DONE — §7 (instrument), §8.4 (session script), §8.5 (debrief)** |
| 6 | Run, score against the pre-registered threshold, and record the result **whatever it is** | Both | Not started. **Deferred on item 4, by owner decision** |

`[CONSTRAINT]` Item 3 before item 6, and in that order. A threshold chosen after seeing the
results measures nothing. **Item 3 is now done and dated, so this constraint is satisfied by the
record rather than by a promise.**

## 6. What this pack does not touch

- **`H-1`** (authoring-cost measurement) and **`H-5`** (reader trial) are separate activities
  and remain open.
- The `not reviewed yet` line on every lesson page **stays** until item 6 is done and
  recorded. It is removed by a review happening, not by a review being planned.

---

## 7. The recording instrument — seven things each reviewer answers

Prepared 5 December 2026. **Nothing below has been filled in. No reviewer has seen it.**

This is item 5 of §5's work list. It is written now so that it exists *before* the planted-error
variant does, which keeps the pre-registration order in §5 honest.

One sheet per lesson, seven rows. A reviewer answers in their own words; the scale is there to
make disagreement visible, not to produce a score.

| # | What is being tested | The question put to the reviewer | Scale |
|---|---|---|---|
| 1 | **Beginner comprehension** | Could someone who has never written SQL follow this lesson without outside help? Name the first sentence where you think they would stop. | follows · stumbles · lost |
| 2 | **Explanation accuracy** | Is every causal claim in the prose true of PostgreSQL? Quote anything that is wrong, or right for the wrong reason. | accurate · imprecise · **wrong** |
| 3 | **Do the examples teach the stated concept?** | The lesson's objective is stated at the top. Does the worked example demonstrate *that*, or something adjacent to it? | teaches it · adjacent · misleading |
| 4 | **Exercise difficulty** | For each exercise: too easy, right, or too hard for the point in the sequence where it appears? Say what makes it so. | easy · right · hard |
| 5 | **Hint usefulness** | Does each hint move a stuck learner forward without giving the answer away? Which hints are decoration? | useful · neutral · gives it away |
| 6 | **Actual versus derived evidence** | Point at a `real` mark and a `derived` mark on the page and say, in your own words, what each is claiming. **Then say whether the page taught you that or whether you already knew it.** | understood · unsure · misread |
| 7 | **Plan explanation correctness** | In the plan panel, is the explanation of each node correct, and does the refusal notice say something true when a stage is withheld? | correct · incomplete · **wrong** |

Row 6 is the one that tests the product's own thesis rather than its content. Row 2 and row 7 are
the ones a planted error is hiding in.

### 7.1 Observation log — empty

| Date | Reviewer | Lesson | Row | Observation, verbatim | Correction made | Where recorded |
|---|---|---|---|---|---|---|
| — | — | — | — | **No reviewer has been run. This table is deliberately empty.** | — | — |

`[CONSTRAINT]` **Only a real participant's words go in this table.** No row may be written from
an author's expectation of what a reviewer would say, and no lesson's `not reviewed yet` line is
removed by anything in this document.

### 7.2 Corrections already made, and by what means

So that §7.1's emptiness is not mistaken for "no problems found": four content defects were found
and corrected during implementation, **by machine and by inspection, not by human review.**

| Defect | How it was found |
|---|---|
| `sql-04-x1` expected 4,537 where the engine returns 4,538 | `answer-keys.test.ts` re-measuring against real PGlite |
| Lesson 5's excerpt quoted row counts from a superseded seed | Same test |
| `sql-02-x2`'s figure was unattributed | Provenance lint plus inspection |
| Lesson 1 promised an engine-counted row total beside the curated one, and the page never showed it | Inspection of the rendered page |

**None of these is evidence that review works.** They are evidence that the machine checks work,
which is `S5`'s finding restated — and `04-s5-authoring.md` §4 is explicit that no machine check
can judge whether an explanation teaches well. That is precisely what `D-3` is about.

---

## 8. The `H-6` protocol

Written 5 December 2026 under item 6 of the `D-3` decision. **Nothing here has been executed.**

### 8.1 Reviewer criteria

`[CONSTRAINT]` **Two or three reviewers. Not one.** One reviewer missing one error tells you
almost nothing, which is why the owner declined the narrowed version of this study.

**A reviewer must:**

| # | Requirement | Why it is a requirement and not a preference |
|---|---|---|
| 1 | Write SQL competently without help — joins, grouping, aggregates, and reading an execution plan | A reviewer who cannot read a plan cannot judge whether the plan explanation is wrong, which is where one of the planted errors lives |
| 2 | **Have authored none of the content under review, and have seen none of it before the session** | The objection that sank the self-review version of this study: it measures *the author's memory of what they hid*, not whether review works |
| 3 | Not have read this document, `H-6-SEALED-planted-errors.md`, or the repository | Knowing that errors were planted changes reading behaviour. Blinding is the method |
| 4 | Be willing to say "this is wrong" about someone else's work | A polite reviewer produces a clean report and no information |

**A reviewer need not:** be a teacher, know PostgreSQL internals, know Odyssey, or be a
programmer by trade. A competent analyst or DBA qualifies.

**Disqualifying:** anyone who contributed to the curriculum, anyone who has used the SQL studio
during development, and the maintainer.

### 8.2 Recruitment brief — what a reviewer is told

Given verbatim. It is true, and it is deliberately incomplete: it does not say that errors were
planted, because that is the thing being blinded.

> I am building a free, open SQL learning tool and I need someone who knows SQL to read five
> short lessons and tell me where the teaching is wrong, unclear, or badly ordered. You do not
> need to know the tool, and you do not need to prepare. It takes about ninety minutes. I will
> ask you seven questions per lesson and write down exactly what you say, including anything
> unflattering — that is the point. Nothing you say is attributed to you in anything published
> without your agreement.

`[CONSTRAINT]` **Do not tell a reviewer that defects were planted until the debrief.** Telling
them turns a review into an error hunt, and an error hunt measures something else.

### 8.3 What a reviewer receives

| Receives | Does not receive |
|---|---|
| The **planted-error variant** of the five SQL lessons, in the running application | This pack, the sealed spec, the repository, or the answer keys |
| The §7 instrument, one sheet per lesson | Any indication of how many problems exist, or whether any do |
| The real engine, running, so every figure can be checked | The `not reviewed yet` line removed — it stays visible, because it is true |

### 8.4 Session script

1. **Five minutes.** What the tool is; that their job is to find what is wrong with the teaching; that there are no right answers to the seven questions.
2. **Per lesson, about fifteen minutes.** They read and work through it, talking aloud if they will. The seven rows of §7 are asked **after** they finish the lesson, not during it, so the questions do not steer the reading.
3. **Verbatim recording.** Their words, not a paraphrase. An unsure flag is recorded as unsure, not resolved by the note-taker.
4. **No defending the content.** The author may answer factual questions about how the tool works and may not explain why a lesson is the way it is until the debrief.
5. **Stop at ninety minutes** whether or not all five lessons are done. How far someone got is data.

### 8.5 Debrief script

Run after the last sheet is complete, never before.

1. Tell them defects were deliberately planted, how many, and that missing them was expected.
2. Walk through each planted defect and ask: *would you have caught this with more time, or is it invisible to this kind of reading?* **That answer is the most valuable output of the whole study** — it is the difference between "the checklist needs more time" and "the checklist cannot see this class of error".
3. Ask what they would have wanted in order to catch it.
4. Record corrections they offered to **real** defects separately from the planted ones. Real defects found are fixed on their merits regardless of what the study concludes.

### 8.6 Data handling

Notes are kept locally, in this repository, under the reviewer's initials or a label of their
choosing. No email addresses, no employer, no attribution in anything published without written
agreement. `D-9` (data retention) is not settled, so **nothing is collected that would need a
retention policy**: paper or local Markdown only, no telemetry, no recordings unless the reviewer
asks for one.

---

## 9. Planted-error methodology and the measurement framework

### 9.1 What is planted, and why those classes

Five defects across the five lessons. The specification — class, lesson, exact wording and exact
location — is in **`H-6-SEALED-planted-errors.md`**, which exists so that this pack can be read
by anyone without voiding the study.

`[CONSTRAINT]` **That file is `.gitignore`d and must never be pushed.** The GitHub repository is
**public** (verified 2026-12-05: `gh repo view` reports `"visibility":"PUBLIC"`), and a
planted-error specification anyone can read is not a sealed one. It lives on the maintainer's disk
and in the local snapshots under `C:\odyssey-snapshots`, which are not published.

**This section stays public on purpose.** A pre-registration that nobody can check is worth
little, and §9.1–9.5 reveal the *method* — how many defects, in which classes, scored against
which thresholds — without revealing which sentence in which lesson was altered. A reviewer who
has read even this much is in any case excluded by §8.1 item 3.

| Class | How many | What it tests | Expected to be caught? |
|---|---|---|---|
| **A · Factually wrong figure** | 1 | The floor. Every number in the curriculum is machine-checked against the real engine, so a wrong one is findable by anyone who looks at the schema panel | **Yes.** A miss here means the review process is not functioning at all |
| **B · Correct output, wrong reason** | 3 | **The class that matters.** The explanation is causally wrong while the query, the result and the prose all read perfectly. Phase 1 produced one of these naturally and it read perfectly to a human | **Unknown. This is the research question** |
| **C · Pedagogically misleading ordering** | 1 | A lesson that teaches a correct thing in an order that builds a wrong mental model. No machine check can see it, and it is the defect a learner carries furthest | **Unknown** |

`[CONSTRAINT]` **Class B is at least three of the five.** A study weighted toward class A would
report a high catch rate and answer nothing.

### 9.2 What is deliberately *not* planted

- Nothing that breaks the application, so a reviewer never spends their ninety minutes on a bug.
- Nothing in a `real`-marked figure that the engine would contradict on screen — the point is prose that *sounds* right, not a visible contradiction.
- Nothing in the provenance marks themselves. Row 6 of §7 tests whether the learner understands actual versus derived evidence; corrupting that would conflate two measurements.
- No more than one defect per lesson, so a reviewer who finds one does not start hunting.

### 9.3 Pre-registered thresholds

`[CONSTRAINT]` **Written 2026-12-05, before the planted variant exists.** Dated here so that a
later reader can check the order. These numbers are not adjusted after the results arrive; if they
turn out to be the wrong numbers, that is recorded as a flaw in this design, not fixed by moving
them.

Let *n* be the number of reviewers (2 or 3). A defect is **caught** if a reviewer names it
unprompted, in their own words, as wrong — not if they flag the right lesson for another reason.

| Outcome | Definition | What Odyssey may then claim |
|---|---|---|
| **The process works** | The class A defect is caught by **every** reviewer, **and** at least **2 of the 3 class B defects are caught by at least one reviewer each**, **and** the class C defect is caught by at least one | *"Human review catches educational defects, including the correct-output-wrong-reason class, measured on a 5-defect corpus with n reviewers."* `G-E` becomes an **efficacy gate** |
| **The process works only on the easy class** | Class A caught by all, **and** 0 or 1 class B defects caught | *"Human review catches factual errors and did not reliably catch wrong reasoning. The checklist is not evidence of educational correctness for that class."* `G-E` stays a **process gate**, permanently and on evidence rather than on absence of evidence, and `R14` is **raised** |
| **The process is not functioning** | The class A defect is missed by any reviewer | The study is **inconclusive about class B** and the first finding is about the method: either the instrument, the time budget or the recruitment is wrong. **Re-run before concluding anything about efficacy** |
| **Inconclusive** | Fewer than 2 reviewers complete, or fewer than 3 lessons reviewed per reviewer | **No claim.** Recorded as attempted and under-powered |

**False positives are recorded and do not count against the catch rate.** A reviewer who flags
six things of which two are planted and four are real defects has done the best possible job, and
a scoring rule that punished that would be measuring agreeableness.

### 9.4 What gets measured, per reviewer

| Measure | Why |
|---|---|
| Which planted defects were caught, by class, verbatim | The primary outcome |
| Which were missed, and the debrief answer to *"could you have caught this?"* | Separates "needs more time" from "cannot be seen this way" |
| Real defects found that were not planted | The study's most useful by-product, and fixed on merit regardless of the verdict |
| Minutes per lesson, and how many lessons were reached | A ninety-minute budget that only covers two lessons is a finding about the content's density |
| The seven §7 rows, verbatim | The broader review, which stands on its own whatever the planted-error result is |

### 9.5 Reporting rule

`[CONSTRAINT]` The result is written up **whatever it is**, against the §9.3 thresholds as
written, and recorded in `../decisions/` as a dated finding. A result that embarrasses the
checklist is the result most worth having — and until that write-up exists, the efficacy of
Odyssey's educational review remains **`UNVALIDATED`**, which is the wording the `D-3` decision
requires.

---

## 9.6 Scope: `H-6` covers the original five lessons, and deliberately not the two join lessons

The curriculum has **seven** lessons as of 2026-12-05. `H-6` covers **five** — `sql-01-select`
through `sql-05-plan` — and that is a decision, not an oversight.

| | |
|---|---|
| **Why not seven** | §9.3's thresholds were **pre-registered and dated on 2026-12-05 against a five-lesson variant**, before the planted variant existed. Adding two lessons changes the number of planted defects, the detection denominator and the false-positive baseline, so every pre-registered number would have to be rewritten. **Re-registering thresholds after the fact is the exact thing pre-registration exists to prevent**, and the temptation would be to pick numbers the study then meets |
| **Why it costs nothing** | `H-6` measures whether **human review catches planted defects**. It is a study of the *method*, not an audit of the *content*. Five lessons is enough to measure the method; it was enough on 2026-12-05 and the two new lessons do not make it less so |
| **What covers lessons 6 and 7 instead** | `G-E` — [`G-E-REVIEW-SESSION.md`](G-E-REVIEW-SESSION.md), which reviews **all seven** real lessons and whose §4 names the specific claim worth attacking in each, including the three reconciliations in `sql-06-join` and the diagnosis path in `sql-07-join-fix`. `G-E` is also the gate that lifts *not reviewed yet*; `H-6` never does |
| **If the owner wants seven** | That is a legitimate choice and it is **a new pre-registration**: new thresholds, newly dated, recorded as superseding §9.3, with the old numbers kept visible. It must happen **before** the planted variant is authored. It is not a document edit |

`[CONSTRAINT]` Nothing in this pack may be read as saying lessons 6 and 7 have been reviewed, or
that they are exempt from review. They are unreviewed, they print *not reviewed yet*, and they
are inside `G-E`'s scope and outside `H-6`'s.

## 10. `H-6` readiness checklist

The conditional authorisation from `D-3` is unchanged: **`S15`/`H-6` runs when two or three
SQL-competent reviewers independent of authoring are available, and not before.** Nothing below
weakens that, and nothing below has been executed.

| # | Item | State |
|---|---|---|
| 1 | `D-3` decided | **Done** — conditional deferral, `../decisions/OWNER-DECISIONS-2026-12-05.md` |
| 2 | Reviewer criteria written | **Done** — §8.1 |
| 3 | Recruitment brief written, and blind | **Done** — §8.2. It does not mention planted errors |
| 4 | What reviewers receive, and do not | **Done** — §8.3 |
| 5 | Session script | **Done** — §8.4 |
| 6 | Debrief script | **Done** — §8.5. Its second question is the study's most valuable output |
| 7 | Data handling, with nothing collected that needs a retention policy | **Done** — §8.6, which is why unsettled `D-9` does not block this |
| 8 | Planted-error methodology, class mix constrained | **Done** — §9.1–9.2 |
| 9 | Thresholds **pre-registered and dated** before the variant exists | **Done** — §9.3, 2026-12-05. Scope held at five lessons for the reason in §9.6; the two join lessons added later are `G-E`'s, not this study's |
| 10 | Per-reviewer measures defined | **Done** — §9.4 |
| 11 | Reporting rule — published whatever it says | **Done** — §9.5 |
| 12 | Recording instrument | **Done** — §7 |
| 13 | Planted defects specified exactly | **Done** — sealed file, `.gitignore`d, never pushed |
| 14 | Sealed file kept out of the public repository | **Done and verified** — `git add -A --dry-run` returns zero matches for it |
| 15 | **Reviewers recruited** | **NOT DONE. This is the only open item, and it is the owner's** |
| 16 | Planted variant authored from the spec | Not started, and **deliberately** — it is built at session time, once reviewers exist, so it cannot drift from shipped content or leak into it |
| 17 | Run, score against §9.3, publish | Blocked on 15 |

### 10.1 One scheduling constraint that is easy to get wrong

`G-E-REVIEW-SESSION.md` prepares a **different** activity: the plain review of the **real**
lessons, which is what lifts `not reviewed yet`.

**A person who does that review can never be an `H-6` reviewer** — they would recognise the
planted changes as differences rather than find them as defects. So when reviewers appear:

1. **`H-6` first**, with reviewers who have seen nothing.
2. **`G-E` afterwards**, with the same people or others — by then they have seen the content, and
   for `G-E` that does not matter.

Running them the other way round costs you the harder experiment and cannot be undone.
