# Gate `G-E` — the human review of the five SQL lessons

| | |
|---|---|
| **Date prepared** | 2026-12-05 |
| **Status** | **No lesson has been reviewed.** This document prepares the session; it records none. Every lesson still prints `not reviewed yet` |
| **Authority** | Human educational review is **mandatory** — owner decision `D-3`, 2026-12-05, `../decisions/OWNER-DECISIONS-2026-12-05.md`, items 2 and 8 |
| **What this is not** | **This is not `H-6`.** `H-6` is the planted-error study that measures whether review *works*. This is the plain review of the **real** content, which is what `G-E` requires and what removes `not reviewed yet` |

---

## 1. Read this before scheduling anyone — the two activities collide

| | `G-E` review (this document) | `H-6` study (`sql-review-pack.md`) |
|---|---|---|
| What is reviewed | The **real** five lessons | A **planted-error variant** of them |
| Purpose | Is this content correct and teachable? | Does human review catch defects? |
| Outcome | Lessons may be marked reviewed | Efficacy of the checklist is measured |
| Reviewers needed | **1–2**, SQL-competent, not the author | **2–3**, SQL-competent, not the author, **and who have never seen the content** |

`[CONSTRAINT]` **A person who does this review can never be an `H-6` reviewer.** They would have
read the real lessons and would spot the planted changes as differences rather than as defects.

**Therefore, when reviewers become available, run `H-6` FIRST** — or use two separate groups. A
reviewer "spent" on the easier activity is gone from the harder one, and `H-6` is the one that
needs independence most.

## 2. Who is required

| | |
|---|---|
| **How many** | **One is enough to lift `not reviewed yet` from a lesson. Two is better**, because the first disagreement is where the value is |
| **Must** | Write SQL unaided — joins, grouping, aggregates, and read an `EXPLAIN ANALYZE` plan. Be willing to call someone else's teaching wrong |
| **Must not** | Have authored any of the content. **The maintainer cannot review their own lessons**, and that is the whole reason this gate exists |
| **Need not** | Be a teacher, know PostgreSQL internals, or have seen Odyssey before |
| **Time** | **60–90 minutes** for all five lessons. Shorter is a skim, and a skim recorded as a review is the dishonesty this product is built against |

## 3. What a reviewer is given

1. The running application — `npm run dev`, or the production preview — with the real engine working, so **every number on screen can be checked against the database itself.**
2. The form in §5. One page, five lessons, seven questions each.
3. This instruction: *"Your job is to find what is wrong, unclear, or badly ordered. If nothing is wrong, say that too — but look hard first."*

They are **not** given the answer keys, the repository, `sql-review-pack.md`, or any hint about
what the author thinks the weak points are.

## 4. The five lessons, and the specific thing to look hardest at in each

Given to the reviewer **after** they have formed their own view of a lesson, never before.

| Lesson | Title | The claim most worth attacking |
|---|---|---|
| `sql-01-select` | Choosing columns | It says the column order you ask for is the order you get, and that `SELECT *` is a liability in anything kept. Is the second point made without scaring a beginner off? |
| `sql-02-where` | Filtering rows | It claims the 22,685-row intermediate stage **does not exist**, and that Odyssey refuses to draw it. **Is that explanation causally correct, and does a beginner come away with the right model or just an impression that the tool is being fussy?** |
| `sql-03-order-limit` | Ordering and limiting | It says `LIMIT` is applied after the ordering. Is the ordering of the lesson itself right — does `ORDER BY` come before `LIMIT` in the teaching as well as in the SQL? |
| `sql-04-group` | Grouping rows | It says the row count is the number of groups, and elsewhere that a department with nobody in it produces **no group at all, which is not the same as a group whose count is zero.** Is that distinction made clearly enough to survive? |
| `sql-05-plan` | Reading an execution plan | The excerpt is `curated` and the Plan tab is `real`. **Does the reviewer understand the difference without being told, and is the claim about which number the engine measures correct?** |

## 5. The observation form

One copy per lesson. Plain text or paper; nothing to install.

```
ODYSSEY — LESSON REVIEW
Reviewer (initials or a name you choose): ______    Date: __________
Lesson id: ______________________    Minutes spent: ______

1 BEGINNER COMPREHENSION
  Could someone who has never written SQL follow this?    follows / stumbles / lost
  First sentence where they would stop:
  ______________________________________________________________

2 EXPLANATION ACCURACY  (is every causal claim true of PostgreSQL?)
                                                          accurate / imprecise / WRONG
  Quote anything wrong, or right for the wrong reason:
  ______________________________________________________________

3 DO THE EXAMPLES TEACH THE STATED OBJECTIVE?            teaches it / adjacent / misleading
  ______________________________________________________________

4 EXERCISE DIFFICULTY   (one line per exercise)
  #1 easy / right / hard  because ______________________________
  #2 easy / right / hard  because ______________________________
  #3 easy / right / hard  because ______________________________

5 HINT USEFULNESS       (which hints are decoration?)    useful / neutral / gives it away
  ______________________________________________________________

6 ACTUAL vs DERIVED EVIDENCE
  Point at a `real` mark and a `derived` or `curated` mark. In your own words, what is
  each one claiming?
  ______________________________________________________________
  Did this page teach you that, or did you already know it?   taught me / already knew
                                                     understood / unsure / misread

7 EXECUTION-PLAN EXPLANATION  (lesson 5, and the Plan tab anywhere)
  Is each node's explanation correct? When a stage is withheld, is the refusal notice true?
                                                          correct / incomplete / WRONG
  ______________________________________________________________

VERDICT FOR THIS LESSON
  [ ] Correct and teachable — may be marked reviewed
  [ ] Correct but needs changes before being marked reviewed   (list them above)
  [ ] Not correct — do not mark reviewed

Anything else, including things you are unsure about (an unsure flag is useful data):
  ______________________________________________________________
```

## 6. What happens to the answers

1. **Recorded verbatim** into `docs/validation/06-ge-review-results.md`, including anything unflattering, including disagreements between two reviewers left unresolved.
2. **Defects fixed on their merits**, each with a note saying which reviewer found it.
3. **Only then** does a lesson's `reviewedBy` change from `null` to the reviewer's chosen name — which is what removes *"not reviewed yet"* from the page. One lesson at a time. A reviewer who covered three lessons lifts the line on three, not five.
4. The session itself is reported **whatever it says**, per `D-3` item 7's standard applied to this activity too.

`[CONSTRAINT]` **No `reviewedBy` value may be set without a completed form from a real person.**
It is one string in a data file and it is the single easiest lie in the product to tell.

## 7. What this does not close

A completed `G-E` review says **this content was reviewed and corrected.** It says nothing about
whether reviewing *works* — that is `H-6`, and until `H-6` reports, review-process efficacy stays
**`UNVALIDATED`** by owner decision. Both statements can be true at once, and keeping them apart
is the point.
