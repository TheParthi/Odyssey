# Gate `G-E` — the human review of the thirty-nine lessons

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
| What is reviewed | The **real** thirty-nine lessons | A **planted-error variant** of them |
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
| **Must** | **For the SQL lessons:** write SQL unaided — joins, grouping, aggregates — and read an `EXPLAIN ANALYZE` plan. **For the Data Structures lessons:** reason about arrays, linked lists and binary search trees, and about asymptotic cost, without help. Either competence qualifies someone for **that half**; nobody needs both. Be willing to call someone else's teaching wrong |
| **Must not** | Have authored any of the content. **The maintainer cannot review their own lessons**, and that is the whole reason this gate exists |
| **Need not** | Be a teacher, know PostgreSQL internals, or have seen Odyssey before |
| **Time** | **90–120 minutes per studio**, so 9–12 hours for all six — which is why **splitting the studios between several reviewers is now the only workable shape**. A reviewer qualified for SQL is not necessarily qualified for system design, and nobody should be asked to cover all six. Reviewing a subset is fine and is **better than a rushed full pass**: a lesson is marked reviewed individually, so three carefully reviewed lessons are worth more than thirty-nine skimmed ones. A skim recorded as a review is the dishonesty this product is built against |

## 3. What a reviewer is given

1. The running application — `npm run dev`, or the production preview — with the real engine working, so **every number on screen can be checked against the database itself.**
2. The form in §5. One page per lesson, **nine questions** each.
3. This instruction: *"Your job is to find what is wrong, unclear, or badly ordered. If nothing is wrong, say that too — but look hard first."*

They are **not** given the answer keys, the repository, `sql-review-pack.md`, or any hint about
what the author thinks the weak points are.

## 4. The lessons, and the specific thing to look hardest at in each

`[CORRECTED 2026-12-06]` This paragraph previously said the notes existed only for SQL and Data
Structures. That was true when it was written and stopped being true when §4.3–4.6 were added
the same day; it was not updated, and the documentation audit did not catch it. **Every lesson
now has a row** — all thirty-nine, including `sql-08-insert` and `sql-09-update-delete`.

### 4.1 SQL

Given to the reviewer **after** they have formed their own view of a lesson, never before.

| Lesson | Title | The claim most worth attacking |
|---|---|---|
| `sql-01-select` | Choosing columns | It says the column order you ask for is the order you get, and that `SELECT *` is a liability in anything kept. Is the second point made without scaring a beginner off? |
| `sql-02-where` | Filtering rows | It claims the 22,685-row intermediate stage **does not exist**, and that Odyssey refuses to draw it. **Is that explanation causally correct, and does a beginner come away with the right model or just an impression that the tool is being fussy?** |
| `sql-03-order-limit` | Ordering and limiting | It says `LIMIT` is applied after the ordering. Is the ordering of the lesson itself right — does `ORDER BY` come before `LIMIT` in the teaching as well as in the SQL? |
| `sql-04-group` | Grouping rows | It says the row count is the number of groups, and elsewhere that a department with nobody in it produces **no group at all, which is not the same as a group whose count is zero.** Is that distinction made clearly enough to survive? |
| `sql-05-plan` | Reading an execution plan | The excerpt is `curated` and the Plan tab is `real`. **Does the reviewer understand the difference without being told, and is the claim about which number the engine measures correct?** |
| `sql-06-join` | Joining two tables | It claims an inner join **silently drops** the 107 employees with no department, and prints three reconciliations (22,578 + 107 = 22,685 · 2,859 + 1,678 = 4,537 · 22,578 + 1,678 = 24,256). **Check the arithmetic against the database, then ask the harder question: does a beginner leave understanding that a join returns pairs, or only that this dataset has these numbers in it?** |
| `sql-07-join-fix` | Fixing a join that lies | Added for `J2` step 6. It hands the learner a query that runs, returns 13,611 rows and a total of 7,912,981,164 that is **3.12× too large**, and asks them to repair the ON condition. **Two things to attack: is the diagnosis path (row count → plan → grain → predicate) the one a competent person would actually follow, and is the `DISTINCT` section honest about why masking fails rather than merely asserting it?** |
| `sql-08-insert` | Adding rows | Added 2026-12-06 — writing data, which `M04`'s scope includes and the lessons had not taught (`../validation/25-…` §1). It runs in a **separate writable workspace** — eight rows in one table, with the lesson tables not visible from it — and says an exercise check **resets that workspace**. **Attack two things: does a beginner understand why their own experiments disappear when they press Check, and does "a refused statement changes nothing" survive the multi-row case — one bad row in a three-row INSERT?** Run it and see |
| `sql-09-update-delete` | Changing and removing rows | It claims a missing WHERE changes every row **without a warning**, and that `= null` changes **none** without an error. Both are checkable in the workspace. **The harder question: the explanation of exercise 2 accepts `where id = 5` as a pass because it leaves the same table, then says it is not a statement you would want to rerun. Is passing it right, or is the exercise marking the wrong thing?** |

### 4.2 Data Structures

Added 2026-12-06. Every figure in these lessons is a counter the engine incremented while
working, so **a reviewer can check any of them by changing the operations and re-running** —
which is the most useful thing to do with this half of the curriculum.

| Lesson | Title | The claim most worth attacking |
|---|---|---|
| `dsa-01-array` | A list that has to grow | It claims 32 appends cost **30 moves**, and calls that amortisation. **Does a beginner come away understanding why the rare expensive copy does not dominate, or only that a number was smaller than they expected?** |
| `dsa-02-front-vs-back` | Where you insert changes what it costs | 34 moves against 6, for the same eight values. The arithmetic is given as 28 shifting + 6 growth — check it, then ask whether the lesson earns its claim that this is *the most common reason a program is unexpectedly slow* |
| `dsa-03-list` | Pointers instead of slots | It claims `push_front` costs **0 reads** and `push_back` **28**. **The harder question: does the lesson make clear that losing random access is a real cost, or does it read as an advertisement for linked lists?** |
| `dsa-04-binary-search` | Halving, measured against the logarithm | The lesson's centre is that a measured 5, a derived log₂ 32 = 5, and a curated O(log n) are **three different kinds of statement**. **Is that distinction actually taught, or merely displayed?** This is the lesson most likely to be too clever |
| `dsa-05-bst` | A tree that remembers the comparisons | It says the in-order walk is sorted *by construction*, not by sorting. Check that the explanation holds at a single node before it is generalised |
| `dsa-06-shape` | The same seven values, two different trees | 21 comparisons against 10, height 6 against 2. **Does the lesson make clear that the degenerate tree is entirely correct and merely slow?** Confusing *wrong* with *slow* is the misconception this lesson could easily create |
| `dsa-07-silent-wrong` | A delete that is accepted and still wrong | The hardest one, and the one carrying the studio's thesis. It claims both deletes cost **identically** and that exactly **one of three invariants** fails. Verify both against the engine. **Then the real question: does a beginner leave able to recognise a silent wrong in their own code, or only able to recall this specific BST bug?** |

`[CONSTRAINT]` **The asymptotic bounds have not been reviewed either.** Every one is `curated`,
cited to CLRS, and carries `reviewedBy: null`. A reviewer competent to check them should say so on
the form; a reviewer who is not should leave them alone rather than wave them through.

### 4.3 Programming

Added 2026-12-06, completing §4 to all thirty-seven lessons as they stood that day; the two *Changing data* lessons added later the same day have their rows in §4.1. This studio carries the highest risk
of the failure mode that matters most here: **prose that is correct and still teaches nothing**.
Every figure is the interpreter's own step count or output, so a reviewer can check any of them by
editing the starter and running it.

| Lesson | Title | The claim most worth attacking |
|---|---|---|
| `prog-01-values` | Values, names and printing | It teaches `=` as *put this value under this name* and calls `==` the confusion "most" beginners make. **Does the lesson earn that claim, or assert it?** Also check the refusal: `"total: " + 5` is an error *by design*, and the lesson has to make that read as honesty rather than as a missing feature |
| `prog-02-conditions` | Choosing what to do | The whole lesson turns on `elif` running **at most one** branch, demonstrated by FizzBuzz with the tests in the wrong order. **Is the wrong order shown clearly enough that a learner could predict the output before running it** — which is what the `predict` exercise then asks them to do? |
| `prog-03-loops` | Doing it again | It claims the engine took **10 steps** for the accumulator and defines a step as *one statement actually executed*. Check that definition against the Steps panel on a loop with a `break`. **Then the pedagogy: is "use `for` when you know what you are looping over" a rule a beginner can actually apply?** |
| `prog-04-functions` | Naming a piece of work | Recursion is introduced in the **first example of the lesson**, before the learner has written a function. **Is that the right order, or is `fact` doing two jobs at once — teaching `return` and teaching self-reference?** This is the sequencing question most worth a second opinion in this studio |
| `prog-05-collections` | Lists and dictionaries | *"The question is never which is better but which matches the question you will ask of the data"* — the best sentence in the studio if it lands. **Does the worked counting pattern actually demonstrate it, or does it demonstrate `.get(word, 0)`?** Check the off-by-one caution too: last position of a list of 3 is 2 |
| `prog-06-objects` | Objects: data and behaviour together | It says a class with one method and no state is *a function wearing a costume*, and it introduces inheritance in two sentences. **Two sentences is either admirable restraint or an abdication — say which.** The `self` exercise is a `choice`, so a learner can be right about `self` without understanding it |
| `prog-07-errors` | When it goes wrong | *"The line that failed is often not the line with the bug"* is the studio's most valuable claim. **Is it demonstrated or merely stated?** The example's stack shows `<program>` then `average`; check that a learner can read the direction of that stack without being told which end is innermost |
| `prog-08-testing` | Proving it works | The honesty lesson: *could it have failed* rather than *does it pass*. It also turns the same caution on Odyssey itself. **Does a learner finish able to generate edge cases for an unfamiliar function, or only able to agree that edge cases matter?** The `explain` exercise about days-in-a-month is where that shows |

`[CONSTRAINT]` **Ody is not Python**, and the lessons say so. A reviewer who knows Python should
check that nothing written here would mislead a learner who moves to Python next — and should flag
any place the lesson implies Ody *is* Python.

### 4.4 Engineering Practice

Two lessons in this studio teach from a **model** rather than from the real tool, and both say so.
The review question is whether the model's boundary is clear enough that a learner does not later
believe they have used Git, or served HTTP, when they have not.

| Lesson | Title | The claim most worth attacking |
|---|---|---|
| `eng-01-commits` | What a commit actually is | The three places — working tree, index, commit — and the claim that *"I committed and my change is missing" is nearly always a missing `add`*. **Is the index justified, or merely described?** The caution declaring this to be Git's model and not Git is load-bearing: check that a learner could not finish believing they have used Git |
| `eng-02-branches` | Branches, and why a merge sometimes makes no commit | *"A branch is a name pointing at one commit"* and fast-forward explained as *main had not moved*. **Check the fast-forward explanation against the log output the lesson shows** — and ask whether a learner could now predict when a merge commit appears, which is the whole objective |
| `eng-03-conflicts` | A real conflict, and how to end one | The strongest claim in the studio: the **merge base** is why Git knew this was a disagreement, and it is *invisible in the file*. **Is the three-version picture actually taught, or is the lesson really about conflict-marker syntax?** Also check `<<<<<<< main` above and `>>>>>>> tuning` below, against the real console output |
| `eng-04-debugging` | Debugging from evidence | Five steps, no execution of its own — it points at the Programming Studio's debugger. **Is a procedure taught without a worked example still teaching?** The caution about fixing the symptom (`if` around an empty list) is the one claim worth testing on a learner |
| `eng-05-testing` | Tests that could fail | It overlaps `prog-08-testing` deliberately. **Say whether the overlap is reinforcement or repetition** — and whether a learner who did `prog-08` learns anything new here. It also claims Odyssey's own answer-key tests break the code on purpose; that claim is checkable in the repository |
| `eng-06-http` | HTTP, and what a status code is for | *Returning `200` with `{"error": "not found"}` is the most common API mistake there is* — a strong empirical claim with no citation. **Challenge it.** Also check the `401` / `403` distinction, which is where this lesson is most likely to be subtly wrong |
| `eng-07-secure` | Authentication, authorisation and the inputs you did not expect | Names **insecure direct object reference** and gives one rule for it. The last paragraph turns the lesson on Odyssey itself: no server, no account, and *a different risk instead*. **Check that paragraph hardest** — a product describing its own security posture in a teaching lesson is exactly where a comfortable half-truth would live |

`[CONSTRAINT]` **`M09` tranche 3 — build, containers, CI/CD, deployment, operations — is not
implemented**, and the studio has a Scope pane saying so. A reviewer should check that pane names
the absence plainly enough that a learner knows what they have *not* covered.

### 4.5 System Design

Every figure in this studio is **`modelled`**, from a stated M/M/1 formula, and nothing here
observed a real system. The reviewer's job is not to check the arithmetic — it is reproducible —
but to judge whether the lessons teach where a model stops being evidence.

| Lesson | Title | The claim most worth attacking |
|---|---|---|
| `sys-01-capacity` | Capacity, before anything else | *"Adding instances multiplies capacity; it does not make any single request faster."* Check the opening design's reported **50% utilisation** by changing the replica count. **Then the real question: is the bottleneck definition — whichever component reaches 100% first — taught well enough that a learner stops optimising the wrong component?** |
| `sys-02-queueing` | Why 90% busy is not 10% spare | The studio's centre: `wait = service × u / (1 − u)`, 90% utilisation giving **100 ms for 10 ms of work**, and a stated industry habit of targeting 60–70%. **Two things to attack: whether the formula's assumptions are stated plainly enough to stop a learner quoting the number as a measurement, and whether the 60–70% figure is defensible or folklore** |
| `sys-03-caching` | What a cache is actually for | It makes the same point twice, in opposite directions — a cache in front of the bottleneck changes everything, a cache anywhere else changes nothing. **Is the second half as convincing as the first?** The caution admits the model says nothing about staleness, which is *the* hard part of caching. **Does admitting it excuse it?** |
| `sys-04-tradeoffs` | Trade-offs, and what the model will not tell you | The lesson whose entire content is the model's limits: nothing here models failure, retries, timeouts, partitions, cold starts, consistency or operational burden. **Ask whether a learner leaves this studio over-confident or appropriately humble** — and whether *"we are accepting X to get Y, and we will know it was wrong if Z"* is a sentence they could now actually write |

`[CONSTRAINT]` A reviewer who sizes real systems should say explicitly **whether this studio's
model is honest about its own scope or quietly flattering**. That judgement is the single most
valuable thing this block can produce, and no test can make it.

### 4.6 Low-Level Design

The findings in this studio are **structural facts computed from the learner's own diagram** —
concern counts, a declared-and-unsupported method, a dependency cycle — and the studio refuses to
turn them into a score. The review question is whether a learner can tell a counted fact from a
design judgement afterwards.

| Lesson | Title | The claim most worth attacking |
|---|---|---|
| `lld-01-responsibility` | One class, one reason to change | It replaces *"a class should do one thing"* with *"one reason to change"*, and counts **four concerns** in the opening `Order`. Check that count against the diagram. **Then attack the counting itself: is "concern" defined well enough that two reviewers would count the same four?** The caution about one-method classes is the necessary other half — check it is given equal weight |
| `lld-02-abstractions` | Depending on an idea instead of a thing | *"The dependency points from policy to detail"* — and the finding vanishes when the class becomes an interface. **The claim worth attacking is the caution**: an interface with one implementation is *usually just indirection*. That is a contested position in the field, stated here as settled |
| `lld-03-substitution` | When a subtype cannot keep the promise | The `Penguin`/`Bird` example is the most-used example in all of design teaching, and the lesson knows it. **Does it earn its reuse?** The real content is that *the hierarchy is wrong rather than the subtype*, and that `canFly()` removes the error while keeping the broken relationship. **Check whether a learner could now distinguish those two fixes unaided** |
| `lld-04-coupling` | Two classes that cannot be separated | A cycle shown as a path, `Order → Customer → Order`, computed from declared fields. The claim: *cycles are rarely designed; they accumulate one convenient field at a time*. **Attack the asymmetry** — the lesson says an order genuinely needs its customer but a customer may not need its last order. Is that a design truth or this example's convenience? |

`[CONSTRAINT]` **The studio never shows a score, by decision.** A reviewer should say whether the
absence of a score reads as integrity or as evasion — a learner who wants to know *how good is my
design* is given counts and asked to judge for themselves, and whether that is teaching or
abdication is exactly the kind of question `G-E` exists to answer.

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

8 JOIN REASONING          (lessons 6 and 7 only; write N/A on the others)
  Does the lesson teach that a join returns one row per matching PAIR, rather than
  leaving the reader with a rule of thumb about this dataset?
                                                          teaches it / rule of thumb / no
  For lesson 7: could you follow the diagnosis without being told the answer —
  row count, then plan, then grain, then predicate?        followed / lost at step ___
  Is any number on the page wrong when you check it against the database?
                                                          all check out / wrong: ________
  ______________________________________________________________

9 DOES THE LESSON OVERSTATE WHAT IT KNOWS?
  Mark anything the page asserts more confidently than the evidence on screen supports —
  a figure with no provenance mark, a claim of mastery, a "correct" that is really
  "matches the reference", a refusal that reads as a limitation rather than a reason.
                                                          honest / overstates / unsure
  ______________________________________________________________
  FALSE POSITIVES: anything you flagged above and then satisfied yourself was fine.
  Record it anyway — it is as useful as a real finding and it is how we tell a
  demanding reviewer from a wrong one.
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
3. **Only then** does a lesson's `reviewedBy` change from `null` to the reviewer's chosen name — which is what removes *"not reviewed yet"* from the page. One lesson at a time. A reviewer who covered three lessons lifts the line on three, not seven.
4. The session itself is reported **whatever it says**, per `D-3` item 7's standard applied to this activity too.

### The `reviewedBy` rules, in full

| Rule | |
|---|---|
| 1 | **A completed form from a real person is the only thing that sets it.** It is one string in a data file and it is the single easiest lie in the product to tell |
| 2 | **One lesson, one form.** `reviewedBy` is per lesson, never per curriculum, never per session, never inferred from "they looked at all of it" |
| 3 | **The author may never set it for their own lesson**, under any phrasing — not *"self-reviewed"*, not *"reviewed by maintainer"*, not a second pass by the same person after a gap |
| 4 | **An automated check is not a review.** 679 unit tests and 877 browser tests verify the **numbers**; nothing in CI can verify the **teaching**, and a green pipeline must never be cited as `reviewedBy` |
| 5 | **A `Correct but needs changes` verdict does not set it.** It is set after the changes are made, and the form that produced them is filed with the result |
| 6 | **The name is the reviewer's to choose**, including initials or a pseudonym. What is recorded is that a real person stood behind it, not who they are |
| 7 | **It is reversible.** If a later reviewer finds the lesson wrong, `reviewedBy` goes back to `null` and the page says *not reviewed yet* again |

`[PROHIBITION]` Until rule 1 is satisfied for a given lesson, **nothing may describe that lesson
as reviewed** — not this document, not an acceptance matrix, not a release note, not a commit
message, and not a verbal summary. The page prints *"not reviewed yet"* from
`reviewedBy: null` in the data precisely so that the claim cannot drift from the fact. All seven
lessons carry `null` as of 2026-12-05.

## 7. What this does not close

A completed `G-E` review says **this content was reviewed and corrected.** It says nothing about
whether reviewing *works* — that is `H-6`, and until `H-6` reports, review-process efficacy stays
**`UNVALIDATED`** by owner decision. Both statements can be true at once, and keeping them apart
is the point.
