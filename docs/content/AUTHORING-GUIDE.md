# Authoring guide — adding a unit to Odyssey

| | |
|---|---|
| **For** | Someone who knows SQL, has never seen this repository, and wants to add a lesson or a unit |
| **Criterion this answers** | **`Q-G8`** — *"one authoring guide sufficient for a stranger to add a unit"*, which is also the measurement for risk `R18` (contributor onboarding) |
| **Honest status** | **The commands in §1 have been run and verified on a clean copy (§1.2). No stranger has used this guide.** `Q-G8` is satisfied by a stranger succeeding with it, not by its existence, so the criterion stays open until someone who did not write Odyssey uses it and reports where it failed them. The test package for that is §11 |
| **You will need** | Node (this repo is developed on v24), about 2 GB free disk for `node_modules`, and a browser |

---

## 1. Get it running

> ### Read this first — as of 2026-12-05 the clone does not contain the application
>
> `git clone` of `https://github.com/TheParthi/Odyssey.git` gives you **`README.md`,
> `.gitattributes` and `docs/` and nothing else.** `apps/`, `packages/`, `e2e/`, `scripts/`,
> `package.json` and `package-lock.json` are all **untracked** in the owner's working tree, so
> there is no code and no `package.json` on the remote and `npm install` has nothing to install.
>
> **Verified, not assumed:** cloning the repository into an empty directory produced exactly
> those three entries, and `test -f package.json` failed.
>
> **Until the owner commits and pushes the application, ask them for the working tree
> directly.** Everything below works once you have it — that has been tested on a clean copy
> with no `node_modules` (§1.2).

### 1.1 The commands

```bash
git clone https://github.com/TheParthi/Odyssey.git   # see the warning above
cd Odyssey
npm ci               # or `npm install` if there is no lockfile
npm run dev          # http://localhost:5173
npm run check        # typecheck + 3 lints + 144 tests, ~1 minute
```

`npm ci` is preferred over `npm install`: it installs exactly what `package-lock.json` pins, which
is what CI does, so your results match everyone else's.

### 1.2 What has actually been tested

On 2026-12-05, on a **clean copy of the working tree in a different directory with no
`node_modules`**, every command below was run and its real exit code recorded:

| Command | Result |
|---|---|
| `npm ci` | **exit 0**, 0 vulnerabilities |
| `npm run check` | **exit 0** — 15 test files, **144 tests passed** |
| `npm run dev` | Vite ready in 316 ms; `GET /` returned **200** and the page title `Odyssey` |
| `npx vite build` (in `apps/web`) | **exit 0** |
| `npx playwright test` | **exit 0** — **202 passed, 2 skipped** |
| `node scripts/check-budget.mjs` | initial JS **95.3 KiB gzip** against a 180 KiB budget |

**This was not a newcomer test.** It was run by the person who wrote the guide, so it proves the
**commands work**; it proves nothing about whether the **explanations** are followable. That part
of `Q-G8` needs someone else — see §11.

`npm run check` is the gate. It runs the TypeScript build, three custom lints and the whole unit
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
npm run check          # typecheck, 3 lints, 144 unit tests
npx playwright test    # 202 browser tests at 375 / 768 / 1280 — builds the app first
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
2. **CI exists and has never run.** `.github/workflows/check.yml` is in the working tree; it cannot execute until the application and `package-lock.json` are committed and pushed. Until then `npm run check` is real and **manual**, so run it yourself.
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

1. A link to this guide, and nothing else.
2. The working tree, by whatever means works — **until the application is committed and pushed,
   `git clone` is not one of them** (§1).
3. A time budget of **90 minutes** and this instruction: *"add one new lesson to the SQL
   curriculum and get `npm run check` passing. Tell me every point at which you were unsure."*

### 11.3 The six things being tested, and what counts as passing

| # | Claim under test | Passes if |
|---|---|---|
| 1 | **The guide can be followed from the beginning** | They reach a running application without asking a question the guide should have answered |
| 2 | **All commands work** | Every command in §1.1 runs on *their* machine and OS. §1.2 proves it on the author's; this is the one that counts |
| 3 | **They can start the application** | The SQL studio renders and a query runs against the real engine |
| 4 | **They can create and validate an educational unit** | A new lesson appears in the app, its figures are correct, and `npm run check` is green — **with the answer-key test having failed at least once first**, because that failure is how the number is found |
| 5 | **Exercise kinds and provenance are understandable** | Without being told, they choose a defensible exercise kind and tag their figure `curated` with a source. **Reaching for `real` and being stopped by the lint is a pass** — the lint taught them |
| 6 | **Error messages help them recover** | For each failure they hit, they can say what the message told them to do. A message that needed the author explained is a defect |

### 11.4 What is recorded

Verbatim, per sticking point: **where** they stopped, **what** they expected, **what** they did
next, and **how long** it took. Plus the obvious one: did they finish inside 90 minutes.

`[CONSTRAINT]` **No step is demonstrated for them**, and a question is answered only after the
point at which they were stuck has been written down. Helping early destroys the measurement.

### 11.5 Reporting

The result is written up **whatever it is**, into `../validation/`, and `Q-G8` moves to **PASS**
only if claims 1–6 all pass for a newcomer who finished. A newcomer who gave up is a **FAIL** of
the criterion and a finding about the guide — which is the more useful outcome of the two.
