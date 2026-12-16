# SQL lesson review — reviewer handout

## Maintainer notes — remove before handing this over

| | |
|---|---|
| **Used for** | **Both `H-6` and `G-E`.** The reviewer's experience is identical in the two; what differs is which build they are shown and that is the maintainer's business, not theirs. One handout avoids two documents that could drift apart |
| **Order** | **`H-6` first, then `G-E`**, with different people. A `G-E` reviewer has read the real lessons and can never be an `H-6` reviewer afterwards |
| **Blinding** | **Do not give a reviewer the repository URL, and do not let them read `sql-review-pack.md`.** That document says in plain terms that defects were planted, which voids `H-6`. Hand over §§1–5 below as a printed page, an exported PDF or a plain-text file — not a link into the repo |
| **Never say** | That anything in the lessons is deliberately wrong. Not before, not during. Only at the debrief, and only for `H-6` |
| **Recording** | Their words verbatim, including the unflattering and the unsure. An unsure answer is recorded as unsure, not resolved for them |
| **Stop** | At 90 minutes, finished or not. How far they got is data |

---
---

# Everything below this line is the reviewer's copy

## 1. The invitation

> I am building a free, open SQL learning tool and I need someone who knows SQL to read five short
> lessons and tell me where the teaching is wrong, unclear, or badly ordered. You do not need to
> know the tool, and you do not need to prepare. It takes about ninety minutes. I will ask you seven
> questions per lesson and write down exactly what you say, including anything unflattering — that
> is the point. Nothing you say is attributed to you in anything published without your agreement.

## 2. What you are being asked to do

**Your job is to find what is wrong, unclear, or badly ordered. If nothing is wrong, say that too —
but look hard first.**

You are not being tested. There are no right answers to the seven questions. A review that says
"this is fine" is worth very little to me, and a review that says "this sentence is false and here is
why" is worth a great deal — even if you turn out to be mistaken.

**You are reviewing the teaching, not the software.** If a button is ugly or a panel is cramped, say
so and move on; it is not what this session is for.

## 3. How the session runs

| | |
|---|---|
| **Total time** | **About 90 minutes.** We stop at 90 whether or not we have finished all five lessons |
| **Per lesson** | **Roughly 15 minutes** — you read it, work through the exercises, and run the queries |
| **The questions** | Asked **after** you finish each lesson, never during, so they do not steer your reading |
| **Thinking aloud** | Welcome, not required |
| **What you get** | The tool running, with a real PostgreSQL database in the browser. **Every number on the screen can be checked by running a query yourself** — please do |
| **What I will not do** | Defend the content. I will answer factual questions about how the tool works. I will not explain *why* a lesson is the way it is until we are finished |

**You keep seeing the words "not reviewed yet" under each lesson.** That is correct and deliberate:
no human has reviewed them. That is what you are here to change.

## 4. The five lessons

| | Lesson |
|---|---|
| 1 | Choosing columns — `SELECT` and `FROM` |
| 2 | Filtering rows — `WHERE` |
| 3 | Ordering and limiting — `ORDER BY`, `LIMIT` |
| 4 | Grouping rows — `GROUP BY` and aggregates |
| 5 | Reading an execution plan |

## 5. The seven questions, per lesson

Circle a word if one fits; the words exist to make disagreement visible, not to produce a score.
**Your sentences matter more than the circles.**

---

### Lesson ______________________    Started ________    Finished ________

**1 · Could someone who has never written SQL follow this lesson without outside help?**
Name the first sentence where you think they would stop.

`follows` · `stumbles` · `lost`

<br><br><br>

**2 · Is every causal claim in the prose true of PostgreSQL?**
Quote anything that is wrong, or right for the wrong reason.

`accurate` · `imprecise` · `wrong`

<br><br><br>

**3 · Does the worked example teach the stated concept, or something adjacent to it?**
The lesson's objective is stated at the top.

`teaches it` · `adjacent` · `misleading`

<br><br><br>

**4 · For each exercise: too easy, right, or too hard for this point in the sequence?**
Say what makes it so.

`easy` · `right` · `hard`

<br><br><br>

**5 · Does each hint move a stuck learner forward without giving the answer away?**
Which hints are decoration?

`useful` · `neutral` · `gives it away`

<br><br><br>

**6 · Point at a `real` mark and a `derived` mark on the page. In your own words, what is each one
claiming?** Then say whether the page taught you that, or whether you already knew it.

`understood` · `unsure` · `misread`

<br><br><br>

**7 · In the plan panel, is the explanation of each node correct?**
And when a stage is withheld, does the refusal notice say something true?

`correct` · `incomplete` · `wrong`

<br><br><br>

**Anything else about this lesson:**

<br><br><br>

**Overall, for this lesson:**  `sound` · `sound with corrections` · `not sound`

---

*(One copy of this page per lesson. Five pages.)*

## 6. What happens to what you say

- It is written down verbatim and kept locally, under your initials or any label you choose.
- **No email address, no employer, no attribution** in anything published without your written agreement.
- Nothing is recorded unless you ask for a recording.
- Corrections you find get made on their merits, and the record says a reviewer found them.
- A lesson stops saying "not reviewed yet" only when a completed sheet exists for it. **Not before.**
