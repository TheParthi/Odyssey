# Per-lesson review notes — all six studios

**GENERATED. Do not edit by hand.** `node scripts/review-notes.mjs` rewrites this file
from the curriculum modules the application itself imports, so nothing here can drift
from what a learner sees. Regenerate it after any content change.

**Status: NO LESSON IN THIS DOCUMENT HAS BEEN REVIEWED BY A HUMAN.** Every lesson reports
`not reviewed yet` on the page, every `reviewedBy` in the curriculum is `null`, and gate
`G-E` is open. This document is the *instrument* for that review. It is not a record of
one, and a filled-in verdict column is the only thing that would make it one.

## How to use it

For each lesson you are assigned:

1. Open the lesson in the product and read it as a learner would, in order.
2. Work every exercise. The ones marked **executed** run your answer; the ones marked
   **self-marked** do not, and those are where a wrong model answer hides longest.
3. Check each claim in the **Numbers claimed** row against the product. They are
   re-measured by the answer-key tests on every run, so a mismatch is a defect in the
   tests as much as in the prose — say so if you find one.
4. Answer the four questions under the lesson. Write the answer down even when it is
   "fine": a review with no record of what was looked at is not a review.

The four questions, for every lesson:

- **Q1 — objective.** Does the lesson deliver the objective stated for it, or something near it?
- **Q2 — reasoning.** Is anything *correct in its answer and wrong in its reasoning*? This is
  the error class Phase 1 produced and it reads perfectly, so it is asked first and loudest.
- **Q3 — the exercises.** Could a learner pass them without understanding, or fail them while
  understanding?
- **Q4 — what is missing.** What would a learner still not know that the objective implies they should?

---

## SQL Studio (`M04`)

**Engine** — PGlite 0.6.1 — real PostgreSQL in WebAssembly

**7 lessons.** Units: Reading data · Grouping and evidence · Joining tables

### `sql-01-select` — Choosing columns

| | |
|---|---|
| Unit | Reading data |
| Objective | Ask a database for specific columns, and know what comes back. |
| Prose blocks | 4 (prose, example, prose, caution) |
| Numbers claimed | — none in prose — |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/sql |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `sql-01-x1` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 2 | `sql-01-x2` | predict | machine | A number, locked before execution and then compared with what the engine produced. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `sql-02-where` — Filtering rows

| | |
|---|---|
| Unit | Reading data |
| Objective | Keep only the rows you want, and understand why the step you imagined may not exist. |
| Prose blocks | 4 (prose, prose, caution, prose) |
| Numbers claimed | `22,685` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/sql |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `sql-02-x1` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 2 | `sql-02-x2` | write-query | executed | Both the learner’s query and a reference query are run against the real engine and their result sets compared. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `sql-03-order-limit` — Ordering and limiting

| | |
|---|---|
| Unit | Reading data |
| Objective | Control the order rows come back in, and cap how many you get. |
| Prose blocks | 4 (prose, example, prose, caution) |
| Numbers claimed | `10` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/sql |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `sql-03-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `sql-03-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 3 | `sql-03-x3` | write-query | executed | Both the learner’s query and a reference query are run against the real engine and their result sets compared. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `sql-04-group` — Grouping rows

| | |
|---|---|
| Unit | Grouping and evidence |
| Objective | Collapse many rows into one per group, and know how many groups to expect. |
| Prose blocks | 4 (prose, example, prose, caution) |
| Numbers claimed | `300` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/sql |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `sql-04-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `sql-04-x2` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |
| 3 | `sql-04-x3` | write-query | executed | Both the learner’s query and a reference query are run against the real engine and their result sets compared. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `sql-05-plan` — Reading an execution plan

| | |
|---|---|
| Unit | Grouping and evidence |
| Objective | Read what the engine says it did, and tell that apart from what you assumed. |
| Prose blocks | 4 (prose, example, prose, caution) |
| Numbers claimed | `50000`, `4303`, `18382`, `18,382` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/sql |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `sql-05-x1` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 2 | `sql-05-x2` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `sql-06-join` — Joining two tables

| | |
|---|---|
| Unit | Joining tables |
| Objective | Combine two tables on a key, and notice when the join multiplies rows. |
| Prose blocks | 7 (prose, example, prose, prose, caution, prose, prose) |
| Numbers claimed | `22,578 rows`, `4,537,`, `129`, `129 rows`, `2,859`, `22,578`, `22,685`, `107`, `24,256 rows`, `1,678`, `4,537` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/sql |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `sql-06-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `sql-06-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 3 | `sql-06-x3` | write-query | executed | Both the learner’s query and a reference query are run against the real engine and their result sets compared. |
| 4 | `sql-06-x4` | write-query | executed | Both the learner’s query and a reference query are run against the real engine and their result sets compared. |
| 5 | `sql-06-x5` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `sql-07-join-fix` — Fixing a join that lies

| | |
|---|---|
| Unit | Joining tables |
| Objective | Diagnose a join that runs, returns too many rows, and quietly inflates a total — then repair its condition. |
| Prose blocks | 8 (prose, prose, example, prose, prose, caution, prose, prose) |
| Numbers claimed | `4,537`, `2026`, `13,611`, `13,611 rows`, `7,912,981,164`, `4,537,`, `127,919`, `133,035`, `4,537 rows`, `2,536,213,307`, `2,536,213,307,`, `2,637,659,662`, `2,739,108,195`, `3.12`, `4%` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/sql |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `sql-07-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `sql-07-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 3 | `sql-07-x3` | write-query | executed | Both the learner’s query and a reference query are run against the real engine and their result sets compared. |
| 4 | `sql-07-x4` | write-query | executed | Both the learner’s query and a reference query are run against the real engine and their result sets compared. |
| 5 | `sql-07-x5` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

---

## Data Structures Studio (`M03-A`)

**Engine** — dsa-ref@1 — reference structures, counters incremented at the comparison site

**7 lessons.** Units: Arrays, and what growing costs · Linked structures · Searching · Binary search trees

### `dsa-01-array` — A list that has to grow

| | |
|---|---|
| Unit | Arrays, and what growing costs |
| Objective | Explain what happens underneath when you append to a list, and read the cost of it off a real counter. |
| Prose blocks | 5 (prose, prose, example, prose, caution) |
| Numbers claimed | `32`, `30`, `16`, `500`, `30,` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/dsa |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `dsa-01-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `dsa-01-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 3 | `dsa-01-x3` | write-operations | executed | The learner’s operations and the reference operations are both executed from the same start state and the structures compared. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `dsa-02-front-vs-back` — Where you insert changes what it costs

| | |
|---|---|
| Unit | Arrays, and what growing costs |
| Objective | Measure the difference between adding at the end of an array and adding at the front, and say why the gap exists. |
| Prose blocks | 4 (prose, prose, example, caution) |
| Numbers claimed | `34`, `3,`, `2,`, `1,` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/dsa |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `dsa-02-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `dsa-02-x2` | write-operations | executed | The learner’s operations and the reference operations are both executed from the same start state and the structures compared. |
| 3 | `dsa-02-x3` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `dsa-03-list` — Pointers instead of slots

| | |
|---|---|
| Unit | Linked structures |
| Objective | Explain why a linked list makes front insertion cheap and indexing impossible, using the engine’s own read counts. |
| Prose blocks | 5 (prose, prose, prose, caution, example) |
| Numbers claimed | `28` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/dsa |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `dsa-03-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `dsa-03-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 3 | `dsa-03-x3` | write-operations | executed | The learner’s operations and the reference operations are both executed from the same start state and the structures compared. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `dsa-04-binary-search` — Halving, measured against the logarithm

| | |
|---|---|
| Unit | Searching |
| Objective | Compare a measured comparison count with the bound that is supposed to predict it, and say which of the two is evidence. |
| Prose blocks | 5 (prose, prose, prose, example, caution) |
| Numbers claimed | `31`, `62`, `32`, `5,`, `32,`, `7,` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/dsa |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `dsa-04-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `dsa-04-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 3 | `dsa-04-x3` | write-operations | executed | The learner’s operations and the reference operations are both executed from the same start state and the structures compared. |
| 4 | `dsa-04-x4` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `dsa-05-bst` — A tree that remembers the comparisons

| | |
|---|---|
| Unit | Binary search trees |
| Objective | Describe how a binary search tree places a value, and show that its in-order walk is sorted by construction. |
| Prose blocks | 5 (prose, prose, prose, example, caution) |
| Numbers claimed | `10`, `20,`, `30,`, `40,`, `50,`, `60,`, `70,`, `80` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/dsa |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `dsa-05-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `dsa-05-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 3 | `dsa-05-x3` | write-operations | executed | The learner’s operations and the reference operations are both executed from the same start state and the structures compared. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `dsa-06-shape` — The same seven values, two different trees

| | |
|---|---|
| Unit | Binary search trees |
| Objective | Show that insertion order, not contents, decides a tree’s height, and measure what that does to a search. |
| Prose blocks | 5 (prose, prose, prose, caution, example) |
| Numbers claimed | `21`, `50,`, `30,`, `70,`, `20,`, `40,`, `60,`, `80`, `10`, `20` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/dsa |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `dsa-06-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `dsa-06-x2` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 3 | `dsa-06-x3` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `dsa-07-silent-wrong` — A delete that is accepted and still wrong

| | |
|---|---|
| Unit | Binary search trees |
| Objective | Run a plausible but incorrect delete, find the damage with an invariant rather than by eye, and repair it. |
| Prose blocks | 6 (prose, prose, example, prose, caution, prose) |
| Numbers claimed | `50`, `20`, `30,`, `40,`, `20,`, `60,`, `70,`, `80`, `40`, `60`, `80,` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/dsa |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `dsa-07-x1` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 2 | `dsa-07-x2` | write-operations | executed | The learner’s operations and the reference operations are both executed from the same start state and the structures compared. |
| 3 | `dsa-07-x3` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 4 | `dsa-07-x4` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

---

## Programming Studio (`M01`)

**Engine** — ody@1 — a tree-walking interpreter, no eval

**8 lessons.** Units: Values and decisions · Repetition and structure · Organising data · Errors and evidence

### `prog-01-values` — Values, names and printing

| | |
|---|---|
| Unit | Values and decisions |
| Objective | Store a value under a name, combine values, and predict what a program prints before running it. |
| Prose blocks | 5 (prose, prose, example, caution, prose) |
| Numbers claimed | `2.5`, `21` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/prog |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `prog-01-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `prog-01-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 3 | `prog-01-x3` | write-program | executed | The learner’s program is run against cases. Nothing looks at the source text. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `prog-02-conditions` — Choosing what to do

| | |
|---|---|
| Unit | Values and decisions |
| Objective | Write a program that takes a different path depending on its data. |
| Prose blocks | 4 (prose, prose, example, caution) |
| Numbers claimed | `15,`, `3,`, `1,`, `2,`, `4,`, `13,`, `14,`, `15` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/prog |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `prog-02-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `prog-02-x2` | write-program | executed | The learner’s program is run against cases. Nothing looks at the source text. |
| 3 | `prog-02-x3` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `prog-03-loops` — Doing it again

| | |
|---|---|
| Unit | Repetition and structure |
| Objective | Repeat work with `for` and `while`, and say which one a problem calls for. |
| Prose blocks | 5 (prose, prose, example, caution, prose) |
| Numbers claimed | `0,`, `20`, `10` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/prog |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `prog-03-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `prog-03-x2` | write-program | executed | The learner’s program is run against cases. Nothing looks at the source text. |
| 3 | `prog-03-x3` | choice | machine | One correct option; marked by comparison, no execution involved. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `prog-04-functions` — Naming a piece of work

| | |
|---|---|
| Unit | Repetition and structure |
| Objective | Write functions that take arguments and return values, and explain why that matters. |
| Prose blocks | 5 (prose, prose, example, caution, prose) |
| Numbers claimed | `1,`, `2,`, `6,`, `24,`, `120,`, `720`, `120` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/prog |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `prog-04-x1` | write-program | executed | The learner’s program is run against cases. Nothing looks at the source text. |
| 2 | `prog-04-x2` | write-program | executed | The learner’s program is run against cases. Nothing looks at the source text. |
| 3 | `prog-04-x3` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `prog-05-collections` — Lists and dictionaries

| | |
|---|---|
| Unit | Organising data |
| Objective | Choose between a list and a dictionary, and use each correctly. |
| Prose blocks | 5 (prose, prose, example, caution, prose) |
| Numbers claimed | `2,` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/prog |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `prog-05-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `prog-05-x2` | write-program | executed | The learner’s program is run against cases. Nothing looks at the source text. |
| 3 | `prog-05-x3` | choice | machine | One correct option; marked by comparison, no execution involved. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `prog-06-objects` — Objects: data and behaviour together

| | |
|---|---|
| Unit | Organising data |
| Objective | Define a class, create objects from it, and say when a class is better than loose variables. |
| Prose blocks | 5 (prose, prose, example, prose, caution) |
| Numbers claimed | — none in prose — |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/prog |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `prog-06-x1` | write-program | executed | The learner’s program is run against cases. Nothing looks at the source text. |
| 2 | `prog-06-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `prog-07-errors` — When it goes wrong

| | |
|---|---|
| Unit | Errors and evidence |
| Objective | Read an error, locate its cause from the call stack, and handle the ones you expect. |
| Prose blocks | 5 (prose, prose, example, prose, caution) |
| Numbers claimed | `2,` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/prog |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `prog-07-x1` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 2 | `prog-07-x2` | write-program | executed | The learner’s program is run against cases. Nothing looks at the source text. |
| 3 | `prog-07-x3` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `prog-08-testing` — Proving it works

| | |
|---|---|
| Unit | Errors and evidence |
| Objective | Write cases that could fail, and explain why a passing test is not proof of much. |
| Prose blocks | 5 (prose, prose, example, prose, caution) |
| Numbers claimed | — none in prose — |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/prog |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `prog-08-x1` | write-program | executed | The learner’s program is run against cases. Nothing looks at the source text. |
| 2 | `prog-08-x4` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

---

## Engineering Practice Studio (`M09 t1–2`)

**Engine** — A Git object model with a real three-way merge

**7 lessons.** Units: Version control · Debugging and testing · APIs and security

### `eng-01-commits` — What a commit actually is

| | |
|---|---|
| Unit | Version control |
| Objective | Explain the difference between the working tree, the index and a commit, and say why the index exists. |
| Prose blocks | 5 (prose, prose, example, prose, caution) |
| Numbers claimed | — none in prose — |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/eng |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `eng-01-x1` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 2 | `eng-01-x2` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `eng-02-branches` — Branches, and why a merge sometimes makes no commit

| | |
|---|---|
| Unit | Version control |
| Objective | Create a branch, merge it, and explain when Git fast-forwards instead of making a merge commit. |
| Prose blocks | 4 (prose, example, prose, caution) |
| Numbers claimed | — none in prose — |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/eng |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `eng-02-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `eng-02-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `eng-03-conflicts` — A real conflict, and how to end one

| | |
|---|---|
| Unit | Version control |
| Objective | Produce a merge conflict, read what Git wrote into the file, and finish the merge honestly. |
| Prose blocks | 6 (prose, prose, example, prose, caution, prose) |
| Numbers claimed | `30`, `60`, `10` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/eng |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `eng-03-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `eng-03-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 3 | `eng-03-x3` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `eng-04-debugging` — Debugging from evidence

| | |
|---|---|
| Unit | Debugging and testing |
| Objective | Work from a stack trace and a reproduction to a cause, instead of changing things to see what happens. |
| Prose blocks | 6 (prose, prose, prose, prose, example, caution) |
| Numbers claimed | — none in prose — |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/eng |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `eng-04-x1` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 2 | `eng-04-x2` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `eng-05-testing` — Tests that could fail

| | |
|---|---|
| Unit | Debugging and testing |
| Objective | Say what a test is evidence of, and recognise the ones that pass whatever the code does. |
| Prose blocks | 4 (prose, prose, prose, caution) |
| Numbers claimed | — none in prose — |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/eng |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `eng-05-x1` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 2 | `eng-05-x3` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `eng-06-http` — HTTP, and what a status code is for

| | |
|---|---|
| Unit | APIs and security |
| Objective | Read a request and response, and choose a status code that tells the caller what to do. |
| Prose blocks | 4 (prose, prose, prose, caution) |
| Numbers claimed | `200`, `201`, `400`, `401`, `403`, `404`, `409`, `500` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/eng |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `eng-06-x1` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 2 | `eng-06-x2` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `eng-07-secure` — Authentication, authorisation and the inputs you did not expect

| | |
|---|---|
| Unit | APIs and security |
| Objective | Tell authentication from authorisation, and say why input must be treated as data rather than code. |
| Prose blocks | 5 (prose, prose, prose, caution, prose) |
| Numbers claimed | — none in prose — |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/eng |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `eng-07-x1` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 2 | `eng-07-x2` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

---

## System Design Studio (`M07`)

**Engine** — A stated queueing model (M/M/1)

**4 lessons.** Units: Load and capacity · Structure and trade-offs

### `sys-01-capacity` — Capacity, before anything else

| | |
|---|---|
| Unit | Load and capacity |
| Objective | Work out how much traffic a design can carry, and find the component that decides the answer. |
| Prose blocks | 5 (prose, prose, example, prose, caution) |
| Numbers claimed | `10ms`, `100`, `200`, `5ms`, `50%`, `100%` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/sysdesign |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `sys-01-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `sys-01-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 3 | `sys-01-x3` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `sys-02-queueing` — Why 90% busy is not 10% spare

| | |
|---|---|
| Unit | Load and capacity |
| Objective | Explain why latency rises sharply well before a component reaches capacity, and plan around it. |
| Prose blocks | 6 (prose, prose, prose, example, caution, prose) |
| Numbers claimed | `90%`, `10%`, `50%`, `99%`, `100%`, `180`, `200`, `100ms`, `10ms`, `100`, `20ms`, `60`, `70%` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/sysdesign |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `sys-02-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `sys-02-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 3 | `sys-02-x3` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `sys-03-caching` — What a cache is actually for

| | |
|---|---|
| Unit | Structure and trade-offs |
| Objective | Say when a cache helps and when it does nothing, and show which by changing the design. |
| Prose blocks | 5 (prose, example, prose, caution, prose) |
| Numbers claimed | `50ms`, `20`, `80%`, `100`, `20%` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/sysdesign |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `sys-03-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `sys-03-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `sys-04-tradeoffs` — Trade-offs, and what the model will not tell you

| | |
|---|---|
| Unit | Structure and trade-offs |
| Objective | Choose between designs on explicit grounds, and name the questions the numbers cannot answer. |
| Prose blocks | 5 (prose, prose, prose, caution, prose) |
| Numbers claimed | `400` |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/sysdesign |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `sys-04-x1` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 2 | `sys-04-x2` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

---

## Low-Level Design Studio (`M05`)

**Engine** — A design checker over the learner’s own diagram

**4 lessons.** Units: Responsibilities and dependencies · Relationships

### `lld-01-responsibility` — One class, one reason to change

| | |
|---|---|
| Unit | Responsibilities and dependencies |
| Objective | Spot a class doing several jobs, and say what splitting it would buy. |
| Prose blocks | 5 (prose, example, prose, caution, prose) |
| Numbers claimed | — none in prose — |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/lld |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `lld-01-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `lld-01-x2` | choice | machine | One correct option; marked by comparison, no execution involved. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `lld-02-abstractions` — Depending on an idea instead of a thing

| | |
|---|---|
| Unit | Responsibilities and dependencies |
| Objective | Explain what a concrete dependency costs, and when an interface is worth introducing. |
| Prose blocks | 4 (prose, prose, example, caution) |
| Numbers claimed | — none in prose — |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/lld |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `lld-02-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `lld-02-x2` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `lld-03-substitution` — When a subtype cannot keep the promise

| | |
|---|---|
| Unit | Relationships |
| Objective | Recognise an inheritance relationship that breaks its parent’s contract, and restructure it. |
| Prose blocks | 5 (prose, example, prose, prose, caution) |
| Numbers claimed | — none in prose — |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/lld |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `lld-03-x1` | choice | machine | One correct option; marked by comparison, no execution involved. |
| 2 | `lld-03-x2` | predict | machine | A number, locked before execution and then compared with what the engine produced. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

### `lld-04-coupling` — Two classes that cannot be separated

| | |
|---|---|
| Unit | Relationships |
| Objective | Find a dependency cycle and decide which direction the design actually needs. |
| Prose blocks | 5 (prose, prose, example, prose, caution) |
| Numbers claimed | — none in prose — |
| Reviewed by | **null — not reviewed** |
| Source | docs/content/lld |

| # | Exercise | Kind | Marked | How |
|---|---|---|---|---|
| 1 | `lld-04-x1` | predict | machine | A number, locked before execution and then compared with what the engine produced. |
| 2 | `lld-04-x2` | explain | self | Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own. |

**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**

> _Reviewer, write here. Initials and date._

---

## Totals

| | |
|---|---|
| Lessons | 37 |
| Exercises | 100 |
| `choice` exercises | 29 (machine) |
| `explain` exercises | 23 (self) |
| `predict` exercises | 26 (machine) |
| `write-operations` exercises | 6 (executed) |
| `write-program` exercises | 9 (executed) |
| `write-query` exercises | 7 (executed) |
| Lessons reviewed by a human | **0** |

An **executed** exercise is one Odyssey marks by running something. A **self**-marked one
is one it will not pretend to grade. The second number is the one a reviewer should spend
their time on, because nothing else checks it.
