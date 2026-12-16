# Authoring guide — adding a unit to Odyssey

| | |
|---|---|
| **For** | Someone who knows SQL, has never seen this repository, and wants to add a lesson or a unit |
| **Criterion this answers** | **`Q-G8`** — *"one authoring guide sufficient for a stranger to add a unit"*, which is also the measurement for risk `R18` (contributor onboarding) |
| **Honest status** | **The commands in §1 have been run and verified on a clean clone of the public repository (§1). No stranger has used this guide.** `Q-G8` is satisfied by a stranger succeeding with it, not by its existence, so the criterion stays open until someone who did not write Odyssey uses it and reports where it failed them. The test package for that is §11 |
| **You will need** | Node (this repo is developed on v24), about 2 GB free disk for `node_modules`, and a browser |

---

## 1. Get it running

> ### The clone contains the application, as of 2026-12-05
>
> Until 2026-12-05 it did not: the remote held `README.md` and `docs/` and nothing else, and this
> guide carried a warning saying so. Commit **`6645708`** pushed the application, and a clean clone
> was then run from start to finish to check that the five commands below actually work for someone
> who has never seen this repository.
>
> **Measured on a clean clone into an empty directory, 2026-12-05:**
>
> | Step | Real result |
> |---|---|
> | `git clone` | **2.3 s**, and `apps/`, `packages/`, `e2e/`, `scripts/`, `package.json` and `package-lock.json` are all present |
> | `npm ci` | **6.9 s**, 109 packages, **0 vulnerabilities** |
> | `npm run check` | **two** typechecks (the solution, then `e2e/`), **five** lints, **679 tests in 36 files, all passing**. The clean-clone run was timed at **8.6 s** when the suite held 157 tests; it has grown steadily since — six studios' worth of content now — and that timing is not re-measured on every change |
> | `npm run dev` | ready in **292 ms**, `http://localhost:5173/` returns **HTTP 200** |
>
> The same commands also run on Linux in CI on every push:
> [`.github/workflows/check.yml`](../../.github/workflows/check.yml), first green run
> [47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814).

### 1.1 The commands

```bash
git clone https://github.com/TheParthi/Odyssey.git
cd Odyssey
npm ci               # the lockfile is committed; this is what CI runs
npm run dev          # http://localhost:5173
npm run check        # 2 typechecks + 5 lints + 679 tests
```

`npm ci` is preferred over `npm install`: it installs exactly what `package-lock.json` pins, which
is what CI does, so your results match everyone else's.

### 1.2 What has actually been tested

On 2026-12-05, on a **clean copy of the working tree in a different directory with no
`node_modules`**, every command below was run and its real exit code recorded:

| Command | Result |
|---|---|
| `npm ci` | **exit 0**, 0 vulnerabilities |
| `npm run check` | **exit 0** — 27 test files, **551 tests passed** |
| `npm run dev` | Vite ready in 316 ms; `GET /` returned **200** and the page title `Odyssey` |
| `npx vite build` (in `apps/web`) | **exit 0** |
| `npx playwright test` | **exit 0** — **877 passed, 14 skipped** (6.1 min, 4 workers, 2026-12-06). It was 202 before the WCAG audit, the keyboard-execute test, the two join lessons and the six studios existed |
| `node scripts/check-budget.mjs` | initial JS **74.6 KiB gzip** against a 180 KiB budget (measured 2026-12-06) |

**This was not a newcomer test.** It was run by the person who wrote the guide, so it proves the
**commands work**; it proves nothing about whether the **explanations** are followable. That part
of `Q-G8` needs someone else — see §11.

`npm run check` is the gate. It runs the TypeScript build, a separate typecheck of `e2e/`, **four** custom lints and the whole unit
suite, including the one that re-measures every number in the curriculum against a real
PostgreSQL. **If it is green before you start and red after, you broke something; the output says
what.**

## 2. Where content lives

| Path | What it is |
|---|---|
| `apps/web/src/content/sql-curriculum.ts` | **The SQL curriculum. This is the file you edit.** Content is data, not code |
| `apps/web/src/content/dataset.ts` | The dataset learners query, and its documented row counts |
| `apps/web/src/content/answer-keys.test.ts` | Re-measures your numbers against the real engine. You do not edit this; it checks you |
| `packages/contracts/src/curriculum.ts` | The shape a lesson must have. Read this once; the compiler will enforce it anyway |
| `packages/engine-sql/src/dataset.ts` | The schema and seed SQL, and `SEED_VERSION` |

Content is **data**. You are writing object literals, not components, and you cannot write a
lesson that breaks the application without the compiler stopping you first.

## 3. The shape of a lesson

```ts
const myLesson: Lesson = {
  id: 'sql-06-joins',            // stable, URL-visible: /#/sql/sql-06-joins
  title: 'Joining two tables',
  objective: 'One sentence: what the learner can do afterwards.',
  provenance: AUTHOR,            // see §5
  starter: 'select ...',         // optional: what the editor opens with
  blocks: [
    { kind: 'prose',   body: '…' },
    { kind: 'example', body: 'select …' },   // rendered as code
    { kind: 'caution', body: '…' },          // the trap a learner falls into
  ],
  exercises: [ /* §4 */ ],
};
```

Then add it to a unit's `lessons` array in `SQL_CURRICULUM`. Order in the array is the order
learners walk, and it is what "next lesson" means. Nothing is gated: every lesson is
deep-linkable and skippable.

**Bump `CONTENT_VERSION`** at the top of the file when you change content. It travels in the
reproducibility envelope beside every result, so a figure can be traced to the content that
claimed it.

## 4. The four exercise kinds, and when each is honest

| Kind | Use it when | What Odyssey does |
|---|---|---|
| `choice` | There is one right answer and each wrong answer is wrong for a *specific, teachable* reason | Marks it. **`wrongFeedback` is required per option** — "Not quite" alone is not teaching |
| `predict` | You want the learner to commit before seeing evidence | The learner **locks** the number first; it cannot be changed afterwards. If the engine already ran in that lesson, the lock is kept but recorded as **not a prediction** |
| `write-query` | The learner should write SQL | **Verified by execution.** You supply `referenceSql`; Odyssey runs *both* queries against the same real PostgreSQL and compares result sets, so a different correct query passes |
| `explain` | The answer is prose and no machine can grade it | Shows a model answer and key points, and the learner marks their own. It is recorded as **self-marked**, never as verified |

`referenceSql` is **required** on `write-query` — the type makes an unverifiable one impossible to
write. Set `ordered: true` only when row order is part of the answer (an `ORDER BY` lesson);
otherwise comparison is order-insensitive, as it should be.

Every exercise needs `hints` (revealed one at a time, each narrowing without giving the answer
away) and `explanation` (shown whether they got it right or wrong — this is the teaching, not the
score).

## 5. Provenance — the one rule that is not negotiable

Every number a lesson asserts carries a tag saying **what kind of claim it is**. This is the
product's whole point, and the lint will stop you getting it wrong.

| Tag | Means | How you write it |
|---|---|---|
| `real` | An engine produced this, here, now | **You cannot write this.** Only the engine mints `real`, and a lint confines that to two files |
| `derived` | Calculated from something real | `derived(value, from, reconciledWith)` |
| `modelled` | An illustration, not a measurement | `modelled(value, reason)` |
| `curated` | A human wrote it down from a source | `curated(value, source, reviewedBy)` |

In practice you will write `curated(…)`. Two constants exist for the two sources that recur:

```ts
curated(22685, MANIFEST)   // the dataset manifest says so
curated(10562, MEASURED)   // 'measured against pglite@0.6.1 over staffing-v2.seed.4'
```

**`reviewedBy` stays `null`** until a human has actually reviewed your lesson. That is what puts
*"not reviewed yet"* on the page, and it is true until §7 happens. Do not pass a name to make the
line go away.

## 6. Your numbers will be checked, by a real database

`answer-keys.test.ts` starts real PGlite, seeds the real dataset, runs every `referenceSql` you
wrote, and asserts your `expectedRowCount` matches what PostgreSQL actually returned.

**You do not have to get the numbers right by hand — and you should not try.** Write the query,
run `npm run check`, and the failure tells you the real number:

```
expected 4537 to be 4538
```

Then write the real one down. Four content defects in the existing curriculum were found exactly
this way, including one that read perfectly.

**Do not change the seed** (`packages/engine-sql/src/dataset.ts`) to make a number convenient.
Changing `SEED_VERSION` invalidates every documented figure in the curriculum at once, and the
test will tell you so loudly.

## 7. Your lesson is not finished when the tests pass

`[CONSTRAINT]` **Automated checks verify that the numbers are right. Nothing automated can judge
whether the teaching is right**, and Odyssey does not pretend otherwise.

A lesson is `not reviewed yet` until a human who did not write it has reviewed it against the
checklist. That requirement is owner policy, recorded at
`../decisions/OWNER-DECISIONS-2026-12-05.md`, and it was deliberately **kept** rather than
dropped. The review instrument is §7 of `sql-review-pack.md`.

So: tests green means **shippable code**. It does not mean **reviewed content**.

## 8. Before you open a pull request

```bash
npm run check          # 2 typechecks, 5 lints, 679 unit tests
npx playwright test    # 456 browser tests at 375 / 768 / 1280 — builds the app first
```

Then check these by eye, because no lint covers them:

- [ ] The objective is one sentence and names a **capability**, not a topic.
- [ ] There is a `caution` block naming the trap. A lesson with no trap is usually a lesson with no insight.
- [ ] Every wrong choice has feedback that says why **that** answer is wrong.
- [ ] Every hint narrows without answering.
- [ ] Every number is tagged, and `reviewedBy` is `null`.
- [ ] You did not use the word "saved" about anything stored in a browser. Say where it lives.
- [ ] No emoji as interface iconography anywhere.

## 9. What to do when something does not work

| Symptom | Cause, almost always |
|---|---|
| `npm run check` fails on a number | Your figure disagrees with the engine. The engine is right |
| Typecheck complains about a missing property | A required field on `Lesson` or an exercise. The error names it |
| `lint:provenance` fails | Something tried to mint `real`. Only the engine may |
| `lint:tokens` fails | A hard-coded colour or size in CSS. Use a token from `packages/ui/src/tokens.css` |
| The lesson does not appear | It is not in a unit's `lessons` array, or the `id` is duplicated |
| The engine never starts in the browser | It is opt-in on slow or unknown connections. Press the button in the results panel |
| First run in a browser is slow | ~5.5 MB of engine, once. A second visit is served from cache in about 1.9 s — measured, `../validation/01-sql-studio-technical-validation.md` |

## 10. Where this guide is likely to fail you

Recorded honestly, because `Q-G8` is about a stranger succeeding, and guessing where they will
trip is cheaper than pretending there is nowhere:

1. **Windows paths.** Development happens on Windows with Git Bash; some tooling disagrees about `C:/` versus `/c/`. If a script cannot find a path, that is probably why.
2. **CI exists and has run.** `.github/workflows/check.yml` executed for the first time on commit `6645708` and passed every step: [run 47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814). It runs on every push to `main`, on every pull request, and on demand. Run `npm run check` yourself anyway — it is the same gate, and ten seconds locally beats a red badge later.
3. **`node_modules` is large** and the first `npm install` is slow, largely because of PGlite and Playwright's browser download.
4. **This guide assumes the SQL studio.** A second studio exists in the navigation and has no content model of its own yet.
5. **Nobody has followed this guide yet.** If a step is wrong, the step is wrong — not you. Say so in an issue, and that report is itself the evidence `Q-G8` is waiting for.

---

## 11. The `Q-G8` newcomer test package

`Q-G8` is measured by **a stranger succeeding**, so this section is the test, ready to run. It
exists so that nobody has to design the test on the day a willing newcomer appears.

### 11.1 Who counts as a newcomer

| Must | Must not |
|---|---|
| Write SQL competently without help | Have contributed to Odyssey |
| Be comfortable with a terminal, `git` and Node | Have seen this repository before |
| Be willing to say "this step is confusing" | Be coached through a step by the author |

**One newcomer is enough for `Q-G8`** — unlike `H-6`, which needs two or three, because this
criterion asks *can a stranger do it*, not *how often do strangers catch things*.

### 11.2 What they are given

1. **The repository URL and nothing else:** `https://github.com/TheParthi/Odyssey.git`.
   **Finding this guide is part of the test** — if a newcomer cannot locate it from a clone, that is
   a finding about discoverability, and handing them a direct link would hide it. `README.md` is
   where they should find the pointer.
2. A time budget of **90 minutes** and this instruction: *"add one new lesson to the SQL curriculum
   and get `npm run check` passing. Tell me every point at which you were unsure."*
3. At the **60-minute mark**, if they have a lesson rendering, one further instruction — the
   error-recovery step of §11.3 claim 7.

### 11.3 The seven things being tested, and what counts as passing

| # | Claim under test | Passes if |
|---|---|---|
| 1 | **The clone gives a working application** | `git clone` yields source, not only documentation. Verified on 2026-12-05 against commit `6645708`; this re-checks it on their machine and network |
| 2 | **Dependencies install** | `npm ci` completes on *their* OS and Node version. §1 proves it on Windows and CI proves it on Linux; a third platform is the point of this claim |
| 3 | **They can find this guide unaided** | They locate `docs/content/AUTHORING-GUIDE.md` from the clone without being told where it is, and say how they found it |
| 4 | **They can start the application** | The SQL studio renders and a query runs against the real engine |
| 5 | **They can create and validate an educational unit** | A new lesson appears in the app, its figures are correct, and `npm run check` is green — **with the answer-key test having failed at least once first**, because that failure is how the number is found |
| 6 | **Exercise kinds and provenance are understandable** | Without being told, they choose a defensible exercise kind and tag their figure `curated` with a source. **Reaching for `real` and being stopped by the lint is a pass** — the lint taught them |
| 7 | **They recover from an authoring error** | See §11.3.1. They diagnose and fix it from the tool output alone, and can say what the message told them to do |

#### 11.3.1 The intentional authoring error

At the 60-minute mark, the newcomer is asked to make **one** of the following changes to their own
lesson and then run `npm run check` again. The maintainer picks whichever their lesson allows and
**does not say what will happen.**

| Injected error | What should happen | What is being measured |
|---|---|---|
| **A** Change one printed figure in their lesson to a plausible wrong number | `answer-keys.test.ts` fails and names the lesson, the expected value and the engine's value | Whether the failure message is enough to locate and fix it without help |
| **B** Tag a hand-written figure `real` instead of `curated` | `lint:provenance` fails, because only the engine may mint `real` | Whether the lint's message teaches the provenance rule rather than merely blocking |
| **C** Add a hard-coded colour or spacing value to any CSS they touched | `lint:tokens` fails and names the file | Whether a newcomer understands the token rule from the error alone |

`[CONSTRAINT]` **The maintainer does not say which check will catch it, or that any check will.**
A newcomer who cannot tell from the output which of their edits broke it is a finding about the
error messages, and that is worth more than a clean pass.

### 11.4 What is recorded

Verbatim, per sticking point: **where** they stopped, **what** they expected, **what** they did
next, and **how long** it took. Plus:

| Measure | Why |
|---|---|
| **Total completion time**, and whether they finished inside 90 minutes | The headline result |
| **Time to a running application** | Separates setup friction from authoring friction |
| **Time to find this guide**, and how they found it | Claim 3. "I grepped for it" and "I read the README" are different answers |
| **Every obstacle**, in their words, and whether they resolved it unaided | The guide's actual defect list |
| **Every failure they could not recover from** | Each one is a `Q-G8` blocker, not a note |
| **Their OS, Node version and shell** | A third platform's results are only interpretable with this |

`[CONSTRAINT]` **No step is demonstrated for them**, and a question is answered only after the
point at which they were stuck has been written down. Helping early destroys the measurement.

### 11.5 The observation and issue template

One sheet, filled in by the **maintainer while watching**, not by the newcomer afterwards. The
newcomer is asked only for the words in quotes; everything else is observed. Plain text or paper.

```
ODYSSEY - Q-G8 NEWCOMER TEST
Observer: ____________   Newcomer (initials or chosen name): ______   Date: __________
Their OS / Node version / shell: ______________________________________
Repository URL given: https://github.com/TheParthi/Odyssey.git      (and nothing else)
Clock started at: ______

TIMELINE  (write the wall-clock time, not a duration; durations are computed later)
  clone finished                        ____    claim 1  pass / fail
  npm ci finished                       ____    claim 2  pass / fail
  found AUTHORING-GUIDE.md              ____    claim 3  pass / fail
    how they found it, their words: ___________________________________
  application rendering, a query ran    ____    claim 4  pass / fail
  first answer-key FAILURE seen         ____    (expected; absence of one is itself a finding)
  new lesson rendering in the app       ____
  npm run check green                   ____    claim 5  pass / fail
  provenance choice made                ____    claim 6  pass / fail
    tag they reached for first: curated / real / derived / asked
  60-MINUTE MARK - error injected: A / B / C    ____
  recovered from it                     ____    claim 7  pass / fail
  finished / gave up                    ____    inside 90 minutes?  yes / no

STICKING POINTS  (one block each, verbatim; add as many as happen)
  #__  at ____   where they stopped: ______________________________________
       what they expected: _______________________________________________
       what they did next: _______________________________________________
       resolved unaided?  yes / no / asked after ____ min
       their words: "_____________________________________________________"

UNRECOVERABLE FAILURES  (each one is a Q-G8 blocker, not a note)
  ______________________________________________________________________

WHAT THE TOOL OUTPUT TOLD THEM  (claim 7's real measurement)
  Which check caught the injected error?  answer-keys / lint:provenance /
                                          lint:tokens / lint:timeouts / contrast / tsc
  Could they tell from the message alone which of their edits broke it?  yes / no
  Their words: "________________________________________________________"

OBSERVER NOTES  (anything you were tempted to help with, and did not)
  ______________________________________________________________________

VERDICT
  [ ] All seven claims pass, finished inside 90 minutes      -> Q-G8 PASS
  [ ] Finished, but one or more claims failed                -> Q-G8 FAIL + fix list
  [ ] Gave up                                                -> Q-G8 FAIL + fix list
```

`[CONSTRAINT]` The verdict box is filled in **from the claim marks above it**, never from an
impression of how the session felt. A session that felt smooth with claim 3 failed is a FAIL.

### 11.6 Reporting

The result is written up **whatever it is**, into `../validation/`, and `Q-G8` moves to **PASS**
only if claims 1–7 all pass for a newcomer who finished. A newcomer who gave up is a **FAIL** of
the criterion and a finding about the guide — which is the more useful outcome of the two.
