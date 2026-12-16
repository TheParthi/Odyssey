# Curriculum coverage matrix

**GENERATED. Do not edit by hand.** `node scripts/review-notes.mjs` rewrites it.

Every stated learning objective in the first release, the lesson that owns it, the
exercises that assess it, how each is marked, and what evidence exists that the
assessment works. Generated from the curriculum modules, so a lesson added without an
objective or an objective with no exercise shows up here as a gap rather than being
absent from the document.

All six curricula also pass `apps/web/src/learning/conformance.test.ts`, which holds every
studio to the platform rules a reviewer could otherwise only check by reading six
codebases: globally unique ids, a prompt and hint and explanation on every exercise, a
distinct reason for every wrong option, a model answer on every self-marked exercise, a
refusal to mark an execution-only exercise without executing it, and every lesson still
flagged unreviewed until a human reviews it.

**The evidence column is about machinery, not about teaching.** "Re-measured"
means a test runs the engine and checks the figure; it does not mean anyone has judged
whether the lesson teaches the objective. That judgement is `G-E` and it is open for all
39 lessons.

## SQL Studio (`M04`)

Answer keys: `answer-keys.test.ts` — walks the whole curriculum with `lessonOrder`, so every lesson is reached.

| Lesson | Objective | Exercises | Marking | Evidence the assessment runs | Human review |
|---|---|---|---|---|---|
| `sql-01-select` | Ask a database for specific columns, and know what comes back. | 2 (choice, predict) | machine | Predicted figures re-measured against the engine on every run (`answer-keys.test.ts`). | **open** |
| `sql-02-where` | Keep only the rows you want, and understand why the step you imagined may not exist. | 2 (choice, write-query) | machine + executed | Key figures re-measured against the engine on every run (`answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `sql-03-order-limit` | Control the order rows come back in, and cap how many you get. | 3 (predict, choice, write-query) | machine + executed | Key figures re-measured against the engine on every run (`answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `sql-04-group` | Collapse many rows into one per group, and know how many groups to expect. | 3 (predict, explain, write-query) | machine + self + executed | Key figures re-measured against the engine on every run (`answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `sql-05-plan` | Read what the engine says it did, and tell that apart from what you assumed. | 2 (choice, explain) | machine + self | Structural checks only (`conformance.test.ts`): unique ids, a prompt, hint and explanation on every exercise, a distinct reason for every wrong option. No figure here for an engine to reproduce. | **open** |
| `sql-06-join` | Combine two tables on a key, and notice when the join multiplies rows. | 5 (predict, choice, write-query, explain) | machine + executed + self | Key figures re-measured against the engine on every run (`answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `sql-07-join-fix` | Diagnose a join that runs, returns too many rows, and quietly inflates a total — then repair its condition. | 5 (predict, choice, write-query, explain) | machine + executed + self | Key figures re-measured against the engine on every run (`answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `sql-08-insert` | Put rows into a table, and read what the database refused and why. | 5 (choice, predict, write-query, choice, explain) | machine + executed + self | Runs in the writable workspace `scratch-v1`. The write exercise is **marked on the table it leaves** — reset, reference, read; reset, learner, read; compare — and verified both solvable and failable (`answer-keys.test.ts`); the engine facts the prose states are `scratch.integration.test.ts`. Added 2026-12-06. | **open** |
| `sql-09-update-delete` | Change and remove exactly the rows you mean to, and know what a missing WHERE does. | 5 (predict, write-query, choice, write-query, explain) | machine + executed + self | As `sql-08-insert`. Each wrong route the explanations name — cohort-only, `= null`, a bare DELETE — is executed and shown to fail. Added 2026-12-06. | **open** |

## Data Structures Studio (`M03-A`)

Answer keys: `dsa-answer-keys.test.ts` — walks the whole curriculum with `lessonOrder`, so every lesson is reached.

| Lesson | Objective | Exercises | Marking | Evidence the assessment runs | Human review |
|---|---|---|---|---|---|
| `dsa-01-array` | Explain what happens underneath when you append to a list, and read the cost of it off a real counter. | 3 (predict, choice, write-operations) | machine + executed | Key figures re-measured against the engine on every run (`dsa-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `dsa-02-front-vs-back` | Measure the difference between adding at the end of an array and adding at the front, and say why the gap exists. | 3 (predict, write-operations, explain) | machine + executed + self | Key figures re-measured against the engine on every run (`dsa-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `dsa-03-list` | Explain why a linked list makes front insertion cheap and indexing impossible, using the engine’s own read counts. | 3 (predict, choice, write-operations) | machine + executed | Key figures re-measured against the engine on every run (`dsa-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `dsa-04-binary-search` | Compare a measured comparison count with the bound that is supposed to predict it, and say which of the two is evidence. | 4 (predict, choice, write-operations, explain) | machine + executed + self | Key figures re-measured against the engine on every run (`dsa-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `dsa-05-bst` | Describe how a binary search tree places a value, and show that its in-order walk is sorted by construction. | 3 (predict, choice, write-operations) | machine + executed | Key figures re-measured against the engine on every run (`dsa-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `dsa-06-shape` | Show that insertion order, not contents, decides a tree’s height, and measure what that does to a search. | 3 (predict, explain) | machine + self | Predicted figures re-measured against the engine on every run (`dsa-answer-keys.test.ts`). | **open** |
| `dsa-07-silent-wrong` | Run a plausible but incorrect delete, find the damage with an invariant rather than by eye, and repair it. | 4 (choice, write-operations, predict, explain) | machine + executed + self | Key figures re-measured against the engine on every run (`dsa-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |

## Programming Studio (`M01`)

Answer keys: `prog-answer-keys.test.ts` — walks the whole curriculum with `lessonOrder`, so every lesson is reached.

| Lesson | Objective | Exercises | Marking | Evidence the assessment runs | Human review |
|---|---|---|---|---|---|
| `prog-01-values` | Store a value under a name, combine values, and predict what a program prints before running it. | 3 (predict, choice, write-program) | machine + executed | Key figures re-measured against the engine on every run (`prog-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `prog-02-conditions` | Write a program that takes a different path depending on its data. | 3 (predict, write-program, explain) | machine + executed + self | Key figures re-measured against the engine on every run (`prog-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `prog-03-loops` | Repeat work with `for` and `while`, and say which one a problem calls for. | 3 (predict, write-program, choice) | machine + executed | Key figures re-measured against the engine on every run (`prog-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `prog-04-functions` | Write functions that take arguments and return values, and explain why that matters. | 3 (write-program, explain) | executed + self | Key figures re-measured against the engine on every run (`prog-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `prog-05-collections` | Choose between a list and a dictionary, and use each correctly. | 3 (predict, write-program, choice) | machine + executed | Key figures re-measured against the engine on every run (`prog-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `prog-06-objects` | Define a class, create objects from it, and say when a class is better than loose variables. | 2 (write-program, choice) | executed + machine | Key figures re-measured against the engine on every run (`prog-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `prog-07-errors` | Read an error, locate its cause from the call stack, and handle the ones you expect. | 3 (choice, write-program, explain) | machine + executed + self | Key figures re-measured against the engine on every run (`prog-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |
| `prog-08-testing` | Write cases that could fail, and explain why a passing test is not proof of much. | 2 (write-program, explain) | executed + self | Key figures re-measured against the engine on every run (`prog-answer-keys.test.ts`); the written exercise is verified both solvable and failable. | **open** |

## Engineering Practice Studio (`M09 t1–2`)

Answer keys: `eng-answer-keys.test.ts` — walks the whole curriculum with `lessonOrder`, so every lesson is reached.

| Lesson | Objective | Exercises | Marking | Evidence the assessment runs | Human review |
|---|---|---|---|---|---|
| `eng-01-commits` | Explain the difference between the working tree, the index and a commit, and say why the index exists. | 2 (choice, explain) | machine + self | Structural checks only (`conformance.test.ts`): unique ids, a prompt, hint and explanation on every exercise, a distinct reason for every wrong option. No figure here for an engine to reproduce. | **open** |
| `eng-02-branches` | Create a branch, merge it, and explain when Git fast-forwards instead of making a merge commit. | 2 (predict, choice) | machine | Predicted figures re-measured against the engine on every run (`eng-answer-keys.test.ts`). | **open** |
| `eng-03-conflicts` | Produce a merge conflict, read what Git wrote into the file, and finish the merge honestly. | 3 (predict, choice, explain) | machine + self | Predicted figures re-measured against the engine on every run (`eng-answer-keys.test.ts`). | **open** |
| `eng-04-debugging` | Work from a stack trace and a reproduction to a cause, instead of changing things to see what happens. | 2 (choice, explain) | machine + self | Structural checks only (`conformance.test.ts`): unique ids, a prompt, hint and explanation on every exercise, a distinct reason for every wrong option. No figure here for an engine to reproduce. | **open** |
| `eng-05-testing` | Say what a test is evidence of, and recognise the ones that pass whatever the code does. | 2 (choice, explain) | machine + self | Structural checks only (`conformance.test.ts`): unique ids, a prompt, hint and explanation on every exercise, a distinct reason for every wrong option. No figure here for an engine to reproduce. | **open** |
| `eng-06-http` | Read a request and response, and choose a status code that tells the caller what to do. | 2 (choice, explain) | machine + self | Structural checks only (`conformance.test.ts`): unique ids, a prompt, hint and explanation on every exercise, a distinct reason for every wrong option. No figure here for an engine to reproduce. | **open** |
| `eng-07-secure` | Tell authentication from authorisation, and say why input must be treated as data rather than code. | 2 (choice, explain) | machine + self | Structural checks only (`conformance.test.ts`): unique ids, a prompt, hint and explanation on every exercise, a distinct reason for every wrong option. No figure here for an engine to reproduce. | **open** |

## System Design Studio (`M07`)

Answer keys: `sysdesign-answer-keys.test.ts` — walks the whole curriculum with `lessonOrder`, so every lesson is reached.

| Lesson | Objective | Exercises | Marking | Evidence the assessment runs | Human review |
|---|---|---|---|---|---|
| `sys-01-capacity` | Work out how much traffic a design can carry, and find the component that decides the answer. | 3 (predict, choice, explain) | machine + self | Predicted figures re-measured against the engine on every run (`sysdesign-answer-keys.test.ts`). | **open** |
| `sys-02-queueing` | Explain why latency rises sharply well before a component reaches capacity, and plan around it. | 3 (predict, choice, explain) | machine + self | Predicted figures re-measured against the engine on every run (`sysdesign-answer-keys.test.ts`). | **open** |
| `sys-03-caching` | Say when a cache helps and when it does nothing, and show which by changing the design. | 2 (predict, choice) | machine | Predicted figures re-measured against the engine on every run (`sysdesign-answer-keys.test.ts`). | **open** |
| `sys-04-tradeoffs` | Choose between designs on explicit grounds, and name the questions the numbers cannot answer. | 2 (choice, explain) | machine + self | Structural checks only (`conformance.test.ts`): unique ids, a prompt, hint and explanation on every exercise, a distinct reason for every wrong option. No figure here for an engine to reproduce. | **open** |

## Low-Level Design Studio (`M05`)

Answer keys: `lld-answer-keys.test.ts` — walks the whole curriculum with `lessonOrder`, so every lesson is reached.

| Lesson | Objective | Exercises | Marking | Evidence the assessment runs | Human review |
|---|---|---|---|---|---|
| `lld-01-responsibility` | Spot a class doing several jobs, and say what splitting it would buy. | 2 (predict, choice) | machine | Predicted figures re-measured against the engine on every run (`lld-answer-keys.test.ts`). | **open** |
| `lld-02-abstractions` | Explain what a concrete dependency costs, and when an interface is worth introducing. | 2 (predict, explain) | machine + self | Predicted figures re-measured against the engine on every run (`lld-answer-keys.test.ts`). | **open** |
| `lld-03-substitution` | Recognise an inheritance relationship that breaks its parent’s contract, and restructure it. | 2 (choice, predict) | machine | Predicted figures re-measured against the engine on every run (`lld-answer-keys.test.ts`). | **open** |
| `lld-04-coupling` | Find a dependency cycle and decide which direction the design actually needs. | 2 (predict, explain) | machine + self | Predicted figures re-measured against the engine on every run (`lld-answer-keys.test.ts`). | **open** |

## Project Engineering Lab (`M10`)

Not lessons, so not objectives in the same sense: a project is one long piece of work
with twelve parts. What is listed is what each project is marked by, and which part it
cannot deliver.

| Project | Engine | Milestones | Parts delivered | Not implementable | Human review |
|---|---|---|---|---|---|
| 1. A command-line task tracker | ody | 4 | 11 of 12 | 11 Deployment | **open** |
| 2. A library borrowing report | sql | 5 | 11 of 12 | 11 Deployment | **open** |
| 3. A REST API for the library | http | 5 | 11 of 12 | 11 Deployment | **open** |

**7 further projects are behind the evaluation gate**, which has not run.

## Gaps this matrix shows

Four checks run when this file is generated: every lesson states an objective, every
lesson carries at least one exercise, no lesson is assessed by self-marking alone, and
every lesson is reached by its studio's answer-key test. All four pass. That is the whole of
what this matrix can establish — none of it is evidence that a lesson teaches well.
