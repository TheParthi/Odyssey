# `J2` step 6, `J1` step 7, and the flaky test — what was actually done

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Scope** | Three engineering items: the `J2` step 6 gap, a `J1` step 7 gap found while re-reading the journeys against the code, and the `mobile-375` timeout of 2026-12-05 |
| **Status** | All three closed as engineering work. **`Q-G1` is still `PARTIAL`** — §4 says precisely why, and the reason is no longer "a step cannot be demonstrated" |
| **Decisions** | `D-026`, `D-027`, `D-028` in [`DECISION-LOG.md`](../decisions/DECISION-LOG.md) |

---

## 1. The `J2` step 6 gap, and the smallest thing that closed it

`J2` of `docs/phase0/02-personas-and-journeys.md` §2, step 6: *"She fixes the join condition and
the fan-out disappears from the visualisation."*

The previous pass reported this step as **not demonstrable**, and that was the honest reading.
`sql-06-join` joins `departments` to `employees`, where a department genuinely has many
employees: the fan-out is a property of the world, not of a mistakable predicate, so there is no
corrected condition that makes it disappear. A lesson cannot teach a repair that does not exist.

### 1.1 What was considered

| Option | Verdict |
|---|---|
| Accept 6/7 on `J2` permanently | Rejected. The step is a real capability and the gap was in the fixture, not in the journey |
| Replace `staffing-v2` with an orders/customers dataset, as `J2`'s prose imagines | Rejected. It invalidates every answer key in six lessons and every figure in their prose, to serve one step |
| Add the **smallest fixture** in which a wrong predicate is both plausible and repairable | **Chosen.** One table, three rows per department, nothing else |

### 1.2 The fixture, and why it is this shape

```sql
create table budgets (
  id       integer primary key,
  dept_id  integer not null references departments(id),
  period   text    not null,
  amount   integer not null
);
```

Three rows per department — `2026-Q1`, `2026-Q2`, `2026-Q3` — for all 4,537 departments, so
**13,611 rows** and a grain of exactly 3:1. Every property it needs was a deliberate choice:

| Property | Why it has to be true |
|---|---|
| **Exactly** three rows per department, with none missing | The learner can check `13,611 = 3 × 4,537` by hand. A ragged grain would make the fan-out a number they have to take on trust |
| The three `amount` values for one department **differ** (budgets grow 4% a quarter) | This is what makes `select distinct` fail to hide the fan-out — `J2` step 5's trap. With equal amounts, `DISTINCT` would have "fixed" it and taught the wrong lesson |
| No department is without a budget row | A `LEFT JOIN` therefore changes nothing here, which closes off a plausible-but-wrong repair and is asserted as a test |
| The wrong predicate is an **omission**, not an error | `on b.dept_id = d.id` is not a typo. It is a correct, complete-looking condition that under-specifies the pairing, which is the common shape of a real join bug |
| Cheap | +13,611 rows, **+90 ms** of seeding measured in Node (339 ms → 429 ms for the whole seed). The dataset went from 27,222 to 40,833 rows |

`departments` and `employees` are **untouched**. `SEED_VERSION` moved to `staffing-v2.seed.5`,
and every figure in lessons 1–6 is re-measured against the real engine on every test run — all
of them still hold, which is the evidence that nothing was broken rather than the hope.

### 1.3 The numbers, measured before a word of the lesson was written

| | Rows | `sum(amount)` |
|---|---|---|
| `on b.dept_id = d.id` — the forgotten predicate | **13,611** | **7,912,981,164** |
| `on b.dept_id = d.id and b.period = '2026-Q1'` — repaired | **4,537** | **2,536,213,307** |
| Ratio | exactly **3.00** | **3.12** |

The ratio of totals is 3.12 rather than a clean 3 because later quarters are larger, and the
lesson says so rather than rounding it into a tidier claim. Four identities reconcile, and the
lesson asks the learner to check them instead of believing them:

```
2,536,213,307 (Q1) + 2,637,659,662 (Q2) + 2,739,108,195 (Q3) = 7,912,981,164
                                              3 × 4,537      =        13,611
```

Each is asserted **as SQL**, inside `answer-keys.test.ts`, rather than compared in JavaScript —
a bigint total crossing that boundary is exactly the kind of detail that turns a real failure
into a passing test.

### 1.4 The lesson, and what the learner actually does

`sql-07-join-fix`, unit `sql-u3`, `CONTENT_VERSION` → `sql-v0.4.0`. The broken query is the
lesson's `starter`, so the learner is **handed the bug** rather than told about it:

1. Run it. 13,611 rows, no error. Add `sum()` and the Q1 budget looks like 7.9 billion.
2. Diagnose rather than guess: 13,611 is 3 × 4,537, and the Plan tab says `Hash Join`,
   `Actual Rows` **13,611**, fed by a scan of 4,537 departments.
3. Try `DISTINCT` and watch it fail — `distinct d.name, b.amount` is still 13,611, and
   `distinct d.name` gives 4,537 by throwing away the column that was asked for.
4. Find the omission in the ON condition and repair it. 4,537 rows, the right total, and the
   fan-out gone from both the spine and the plan.
5. Check the arithmetic. Explain, out loud, why a join multiplies rows.

Five exercises: a prediction (13,611), a diagnosis (`choice`), the repair (`write-query`, 4,537
rows), the correct total (`write-query`, one row whose **value** is what distinguishes it — a
row-count check would have passed the broken query), and `J2` step 7 as an `explain`.

---

## 2. A second gap, found by reading the journey instead of the tests

While re-scoring `J1`, step 7 turned out not to be met: *"a plain-English error above the raw
engine error, **pointing at the position**."*

The heading (*"The database rejected that query."*) and PostgreSQL's own message were both
there. The **position** was not. PostgreSQL reports a 1-based character offset, the engine
already parsed it onto `SqlFault.offset` — and the studio then **dropped it** when building the
fault state, so the product could say what was wrong but never where.

It now echoes the learner's own line with a caret beneath it, names the character and, for a
multi-line query, the line and column. Two rules it follows:

- **When the engine reported no offset, it renders nothing.** A write statement is refused by
  Odyssey itself before PostgreSQL ever sees it, so there is no engine position — and inventing
  one would be a fabricated claim about what the engine said. Asserted as its own test.
- **The caret row is `aria-hidden`** with an equivalent sentence beside it, because a column of
  spaces and a `^` is meaningless to a screen reader. Same rule as the execution spine. The
  fault state's `axe-core` scan was clean on its first run with the block present.

---

## 3. The flaky test — what it actually was

### 3.1 What was observed

On the cold full run of 2026-12-05, `execution.spec.ts:247` *the schema panel shows the engine's
own count beside the manifest's* failed on **`mobile-375` only**, after the full 150 s:

```
Error: locator.click: Test timeout of 150000ms exceeded.
  - waiting for getByRole('tab', { name: 'Schema', exact: true })
    - locator resolved to <button role="tab" … id="tab-schema" …>Schema</button>
    - attempting click action
    - waiting for element to be visible, enabled and stable
```

### 3.2 What it was not

| Hypothesis | Ruled out by |
|---|---|
| The element is missing or covered | The locator **resolved**, and the log stopped at *stable* rather than at visibility or hit-testing |
| A viewport-specific layout bug | The same test passed in the **same run** on `tablet-768` (12.2 s) and `desktop-1280` (11.3 s) |
| A regression from the change set | The immediately preceding full run of the same tree was 310 passed / 2 skipped with this test green on all three projects |
| An animation that never settles | The application contains **no `setInterval`, no `setTimeout` and no `requestAnimationFrame`** anywhere in `apps/web/src`, and the one CSS animation (`spine-in`) is `forwards` and finite. Nothing on the page can move that tab forever |
| A slow engine | The engine had already finished — `1 row` was visible before the click was attempted |

### 3.3 `[SUPERSEDED 2026-12-05]` The first diagnosis, and the run that refuted it

§3.4 of the first revision of this document ended: *"If it recurs with the fix in place, §3.3 is
wrong and this section should be rewritten."* **It recurred.** This section is that rewrite, and
the original diagnosis is kept below rather than deleted, because a superseded diagnosis is
evidence about how the second one was reached.

**What was originally claimed.** `locator.click()` waits for the element to be *stable* — the same
bounding box across two consecutive animation frames — and that wait cannot complete while the
renderer is not producing frames. The suite runs `fullyParallel` at Playwright's default of half
the cores (**8 workers** on this 16-core, 15.4 GB machine), each booting its own Chromium *and*
its own PGlite: eight PostgreSQL 19.0 WebAssembly builds, `initdb`-ed and seeded at once. The
oversubscription was measured, not inferred:

| Run | Tests | Slowest single test | Wall clock |
|---|---|---|---|
| Two specs, 8 workers | 136 | **15.1 s** | 1.2 min |
| Full suite, 8 workers | 312 | **39.7 s**, plus one at 150 s (the timeout) | 4.7 min |

**Why that is not the cause.** The double run required by the brief was executed, and **run 1
failed**: `execution.spec.ts:161` on `mobile-375`, 1 failed / 2 skipped / 351 passed in 3.7 min,
with run 2 green at 352 / 2. The call log is the same signature as the original — the locator
resolves to the right button, and the log stops at *waiting for element to be visible, enabled
and stable* for the remaining ~140 s:

```
locator resolved to <button role="tab" ... aria-selected="false">Execution (1 refused)</button>
attempting click action
  waiting for element to be visible, enabled and stable
```

And then the measurement that refutes §3.3 as the explanation:

| Evidence | Value |
|---|---|
| The failing test, `mobile-375`, run 1 | **150.0 s** (the test timeout) |
| The **same test**, `tablet-768`, **same run** | **9.4 s** |
| The **same test**, `desktop-1280`, **same run** | **9.8 s** |
| The same test, `mobile-375`, run 2 | **10.3 s** |
| **Every other `mobile-375` test in run 1** | **9.2 – 18.3 s** — its normal band |

A starved machine does not slow one test by 15× and leave its 117 siblings on the same worker
inside their normal band. Contention is real — those tests take 9–11 s in the full suite against
7–8 s with two specs — but it is **second-order, and it is not what hung this test**.

### 3.3a What it actually is

The hang is in the product's own responsive CSS, and it is confirmed by reading it rather than by
inference. [`SqlStudio.css`](../../apps/web/src/studios/sql/SqlStudio.css) below 768 px:

```css
/* Only the active pane is in the layout. */
.studio [data-pane] { display: none; }
.studio[data-active-pane='result'] [data-pane='result'] { display: flex; ... }
```

Every tab in the results panel — `Rows`, `Execution`, `Plan`, `History` — lives inside the
`result` pane. Below 768 px, whenever another pane is the active one, those tabs are **in the DOM
with no bounding box at all**. `locator.click()` resolves the element, then waits for it to be
*visible*, and that wait can never finish. Nothing bounds it, so it runs until the test timeout.

Every observed property follows from this and from nothing else:

| Observed | Explained by |
|---|---|
| `mobile-375` only, never tablet or desktop | The rule is inside a `max-width` media query; above it every pane is laid out at once |
| Permanent, consuming the whole remaining budget | There is no intermediate timeout between the click and the test |
| The locator **resolves**, so strict mode is satisfied | The element is attached; it is its ancestor that is `display: none` |
| The log stops at *visible, enabled and stable* | It never reaches *scrolling into view* or *performing click* |
| Siblings unaffected | Nothing about CPU is involved |

What is **not** established is the trigger — what left a pane other than `result` active at that
moment, when the test had just asserted the `Result` pane tab was selected. Playwright's error
context for run 1 was overwritten by run 2 before it could be read, which is why §3.8 exists.
**The mechanism is confirmed; the trigger is not.** That is the honest division, and the fix in
§3.5 is written to be correct either way.

### 3.4 Reproduction attempts, reported including the ones that failed

| Attempt | Result |
|---|---|
| The failing test alone, `--project=mobile-375 --repeat-each=3 --workers=1` | **3 passed**, 4.3 s / 4.8 s / 6.0 s. Exit 0 |
| `execution.spec.ts` only, all three projects, `--workers=8 --repeat-each=2` | 104 passed, 4 skipped, 1.1 min. **Did not reproduce** |
| `execution.spec.ts` + `accessibility.spec.ts`, `--workers=8` | 136 passed, 2 skipped, 1.2 min. **Did not reproduce** |
| **The full suite, twice, after the first fix** | **Run 1 failed at `:161`**; run 2 green. This *is* the reproduction, and it is what produced §3.3a |

The forced-contention attempts never reproduced it, which is consistent with §3.3a: contention
was never the mechanism, so forcing it was always the wrong lever.

`[CORRECTION]` Both forced-contention runs were served by a **stale preview server** left
listening on port 4173 by an earlier run, which `playwright.config.ts` deliberately reuses when
`CI` is unset. They therefore exercised the pre-`budgets` build. That does not affect what they
measured — the same code, the same machine, the same worker count — but it is why every
verification run in this task was made with `CI=1`, which forces a fresh build and a fresh
server. **A stale server silently testing the wrong build is its own reliability hazard**, and
anyone running this suite locally should know the config trades that risk for iteration speed.

### 3.5 The fix

Two parts. The first was in place when run 1 failed and was **not enough**; the second is what
closes it.

**Part 1 — bound the click, fall back to the keyboard.** In [`e2e/actions.ts`](../../e2e/actions.ts):

```ts
export async function activate(locator: Locator, page: Page): Promise<void> {
  try {
    await locator.click({ timeout: 15_000 });
  } catch {
    await locator.focus();
    await page.keyboard.press('Enter');
  }
}
```

**Why it was not enough:** it was wired into `showPane` only. **Nine** raw
`getByRole('tab', ...).click()` calls remained in `execution.spec.ts` and `accessibility.spec.ts`,
and the hang simply moved from `:247` to one of them. A fix applied to the failing line rather
than to the hazard relocates the failure; that is the lesson of run 1.

**Part 2 — make the precondition true instead of assuming it.** `openResultsTab()` now owns every
results-tab interaction, at all nine call sites:

```ts
export async function openResultsTab(page: Page, name: string | RegExp): Promise<void> {
  await showPane(page, 'Result');
  if (await page.getByRole('tab', { name: 'Result', exact: true }).isVisible()) {
    await expect(page.locator('.studio')).toHaveAttribute('data-active-pane', 'result', {
      timeout: 10_000,
    });
  }
  const tab = page.getByRole('tab', { name });
  await expect(tab).toBeVisible({ timeout: 15_000 });
  await activate(tab, page);
  await expect(tab).toHaveAttribute('aria-selected', 'true', { timeout: 10_000 });
}
```

It brings the result pane forward, **asserts that it really is the pane in the layout** — only
where the narrow layout's pane tablist exists, since above 768 px `data-active-pane` says nothing
about what is visible — bounds the visibility wait, activates with the keyboard fallback, and
asserts the tab actually became selected. Three things it deliberately is **not**:

| Not | Why |
|---|---|
| `force: true` or `dispatchEvent` | Both skip actionability entirely and would hide a control that is genuinely covered, disabled or absent — a real bug made invisible |
| A larger timeout anywhere | The brief forbids it and it is the wrong instrument. `timeout: 150_000` is **unchanged**; what changed is that no single interaction can now consume it |
| Silent | Every step asserts, so a swallowed activation fails **at the control**, within 15 s, with a legible message — instead of surfacing as a 150 s timeout |

The duplicate local `showPane` in `accessibility.spec.ts`, which clicked with no assertion at all,
was deleted in favour of the shared one.

### 3.6 Workers were **not** capped, and the evidence for that

A cap was the obvious candidate and was held back twice, and after §3.3a the case against it is
stronger than it was:

1. **Contention is not the mechanism.** §3.3's table shows the hang is a layout precondition, not
   a CPU budget. Capping workers would have made a 150 s hang into a *less frequent* 150 s hang
   and left the defect in place — the textbook way to convert a real bug into a rare one.
2. **One test measures responsiveness and would be weakened by a cap.** `execution.spec.ts`
   *the page stays responsive while the engine works* opens the provenance dialog with
   `click({ timeout: 5_000 })`, and that 5 s budget **is the assertion**: it is the evidence the
   engine really is on a background thread.
3. **The two full runs in §5 are the evidence a cap is not needed** at the default worker count
   with the §3.5 fix in place.

The lever is still recorded for the day it is needed: `workers: 4` in `playwright.config.ts`, with
the §3.3 measurements as its justification, and a note that it changes what test 2 above measures.

### 3.8 Tracing, and why it is off by default

Run 1's error context was overwritten by run 2 before it could be read, which is the only reason
§3.3a had to be reasoned out of the reporter's call log instead of read off a trace. The obvious
remedy, `trace: 'retain-on-failure'`, was applied — and then measured, on the same tree, same
machine, same worker count:

| Configuration | Result | Wall clock |
|---|---|---|
| `trace: 'retain-on-failure'`, full suite | 352 passed, 2 skipped | **10.7 min** |
| `trace: 'retain-on-failure'`, full suite again | 352 passed, 2 skipped | **9.6 min** |
| `trace: 'off'`, full suite | 352 passed, 2 skipped | **3.9 min** |
| `execution.spec.ts`, `mobile-375` only, trace off | 19 passed, 1 skipped | 29.3 s |
| `execution.spec.ts`, `mobile-375` only, trace on | 19 passed, 1 skipped | 40.7 s |

**2.6× on the whole suite**, paid on every green run to serve the rare red one. Playwright
discards a passing test's trace, but it records it first, and eight workers recording at once is
where the 2.6× comes from. The single-spec measurement understates it badly (+39%), which is
itself worth noting: instrumentation overhead measured at one worker does not predict it at eight.

So tracing is **off by default and one variable away**:
`ODYSSEY_TRACE=1 npx playwright test`. A failure still writes an error context without it. The
cost of the compromise is that the *first* occurrence of a new hang may again have to be diagnosed
from the call log — accepted knowingly, in exchange for a suite that stays usable.

### 3.7 A real defect the new dataset exposed in the tests

Run 1 of the double run failed **six** tests across all three projects, and all six were one
cause: `page.getByText('1 row')` is a **substring** match, and the schema panel now reads
*"13,611 rows"* for `budgets` — which contains `11 row`. Strict mode then found two matches and
refused to guess.

That was a latent fragility in the tests, not a product defect, and it took a third table to
surface it. Both assertions are now scoped to `.results__count`. It is recorded here because a
test that passes for the wrong reason is worth knowing about: these two were matching the
**result count** only because nothing else on the page happened to contain the substring.

## 4. `J1` and `J2` rescored against their actual documented steps

Scored by reading each step's own words against the running product and the engine's output, not
against a memory of the previous score. Every **YES** below has a test behind it or a probe
recorded in this document.

### 4.1 `J1` — first contact to first understood query (8 steps)

| Step | What it asks | Verdict | Evidence |
|---|---|---|---|
| 1 | Lands on the page; one line of what this is, a Start, **no signup** | **YES** | The studio index. No account exists anywhere in the product |
| 2 | Clicks Start; **real Postgres boots and a populated table is on screen** | **YES, by an owner-approved deviation** | The engine is **opt-in** — owner decision `D-1`, logged `D-019`, [ADR-0007](../decisions/ADR-0007-sql-execution-engine.md) §4. The learner is asked first, with the measured 3.84 MiB cost shown, and can keep reading without it. So the journey works, but **not by this step's literal wording**, and that is a decision rather than a gap |
| 3 | Reads the lesson; plain words, real table beside it | **YES** | Every lesson; the schema explorer is open at 1280 and a tab below it |
| 4 | Runs the prefilled `SELECT`; real rows, row count, timing | **YES** | `.results__count` and the envelope, both from the engine |
| 5 | **Opens the pipeline view; the engine reading the table and handing rows back** | **YES — verified, previously scored PARTIAL** | Probed directly: `select name, salary from employees`, which is `sql-01-select`'s own query, returns **`refusals: []`**, `FROM 22,685 derived` reconciled against `Seq Scan: 22685`, and `RESULT 22,685 real`. **The earlier PARTIAL was pessimistic** — the refusal fires on the *filtered* query, not on this one, and step 5 is about this one |
| 6 | Adds `WHERE`; the pipeline shows a filter stage **and which rows were dropped** | **YES** | `WHERE 18,382 derived` reconciled against `Seq Scan: 18382`, and `PlanView.tsx:52` renders PostgreSQL's own **`Rows Removed by Filter` = 4,303**. Both halves are the engine's own numbers |
| 7 | Makes a typo; **plain-English error above the raw engine error, pointing at the position** | **YES — closed in this task** | §2. Heading, raw message, and now the character position with a caret. Two tests, including one asserting that **no position is shown when the engine reported none** |
| 8 | Fixes it; the lesson marks the **exercise** complete, not the concept mastered | **YES** | Exercise outcomes never say mastered; forbidden by rule 4 and asserted by `learning.spec.ts` |

**`J1`: 8 of 8, with step 2 met by an approved deviation.** Steps 5 and 7 both improved in this
task — 5 by measurement, 7 by work.

### 4.2 `J2` — the wrong query becomes the lesson (7 steps)

| Step | What it asks | Verdict | Evidence, or precisely why not |
|---|---|---|---|
| 1 | She writes a JOIN and gets far too many rows. **It ran**, so there is no error to read | **YES** | `sql-07-join-fix`'s starter: 13,611 rows, no fault. Asserted |
| 2 | The result panel notes the row count **and that it differs from the expected shape** | **PARTIAL** | The count: yes, `.results__count`. The mismatch: **no, and deliberately not.** For a query typed freely into the editor the product **holds no expectation**, and manufacturing one would be the product asserting something it does not know — the one thing this codebase refuses to do. The mismatch *is* delivered, by the `predict` exercise that makes the learner commit to a number first and then shows them the engine's. That is the workflow satisfying the step; it is not the result panel satisfying it, and the difference is recorded rather than smoothed over |
| 3 | She opens the pipeline view; **the fan-out drawn** — one row becoming several | **PARTIAL** | The fan-out is **visible and corroborated at both ends**: the plan shows `Hash Join · Actual Rows 13,611` fed by a `Hash` of 4,537, and the spine shows the stage at 13,611, shown rather than refused. But it is shown **as numbers, not as a drawing** — there is no per-key visual of one row becoming three. Closing it means a third `SpineStage` variant carrying an input cardinality, which changes the spine's provenance contract, its CSS and the **text equivalent that two `AC-MVP-24` regression tests pin**. That is a visualisation feature, and adding one unreviewed at the end of a release-preparation task is how things break. The data it needs is already there: `Hash: 4,537` and `Hash Join: 13,611` |
| 4 | She sees the cause is her **model of the data**, not her syntax | **YES** | The lesson says it; exercise `sql-07-x2` tests it, with specific feedback for the two plausible wrong answers |
| 5 | She adds `DISTINCT`, sees it **mask rather than fix**, and the lesson names the trap | **YES** | A `caution` block, and a test that runs both: `distinct d.name, b.amount` is still 13,611; `distinct d.name` is 4,537 having discarded the column that was asked for. The fixture was shaped to make this true |
| 6 | **She fixes the join condition and the fan-out disappears from the visualisation** | **YES — closed in this task; previously not demonstrable** | §1. Measured both ways in a real browser: 13,611 → 4,537 in `.results__count`, in the plan's `Hash Join`, and in the spine. The repair exercise is marked **by execution**, accepts the `WHERE` route as well as the `ON` route, and **rejects the unrepaired query** |
| 7 | She can **explain, out loud, why a join multiplies rows** | **YES at the product level; UNVALIDATED at the learner level** | `sql-07-x5` is an `explain` exercise with a model answer and five key points, and Odyssey **does not grade free text** and says so. So the product does everything it can for this step. Whether a real learner can then do it is not something any test can answer — it is `G-E`/`H-6` territory, and efficacy stays `UNVALIDATED` by owner decision `D-022` |

**`J2`: 5 of 7 fully, 2 partial.** Step 6 — the one that was impossible — is closed.

### 4.3 So why is `Q-G1` still `PARTIAL`

The criterion asks for the workflow to work **end to end** across `J1`'s 8 steps and `J2`'s 7,
for ≥ 3 concepts. The ≥ 3 concepts clause has been met since before this task. Two `J2` steps
are partial, so the step clause is not met, so **`Q-G1` is `PARTIAL` and is not marked PASS.**

What is different from the previous report is the *kind* of gap:

| | Before | Now |
|---|---|---|
| `J2` step 6 | **Not demonstrable on this dataset** | **Closed**, with tests |
| `J2` step 2 | Partial | Partial — **by design**, because the product holds no expectation for a free-typed query |
| `J2` step 3 | Partial | Partial — **a scoped, costed visualisation feature**, with the data already available |
| `J1` step 5 | Partial | **YES**, verified by probe |
| `J1` step 7 | Assumed met | Found **not** met, and closed |

Neither remaining partial is a content gap and neither needs a person. Step 2 is a principled
refusal; step 3 is a bounded piece of engineering that was deliberately not started here.

---

## 5. Verification — every command, and its real result

Run on 2026-12-05 against the working tree described in
[`08-uncommitted-change-set.md`](08-uncommitted-change-set.md), with `CI=1` so that each browser
run built the app fresh and started its own preview server rather than reusing one.

| Command | Exit | Real result |
|---|---|---|
| `npm run check` | **0** | Solution typecheck (`tsc --build --force`), **`e2e/` typecheck**, `lint:tokens`, `lint:provenance`, `lint:timeouts`, `lint:contrast` (165 pairs × 2 themes × 6 studios), then **179 unit tests in 15 files, all passing** in 11.6 s |
| `npm run build` | **0** | Production build |
| `node scripts/check-budget.mjs` | **0** | **initial JS 101.5 KiB gzip against a 180 KiB budget**; on demand 290.3 KiB gzip, disclosed before the opt-in rather than budgeted |
| `CI=1 npx playwright test` — **run 1** | **0** | **352 passed, 2 skipped, 354 total**, 4.1 min, across 375 / 768 / 1280 |
| `CI=1 npx playwright test` — **run 2** | **0** | **352 passed, 2 skipped, 354 total**, 3.9 min |

**The two skips are deliberate and are the same two every run:** `execution.spec.ts:305`, a
tablet-layout test, skipped on the mobile and desktop projects by
`test.skip(testInfo.project.name !== 'tablet-768', ...)`. Nothing is skipped for being unreliable,
no test is quarantined, and `retries` is not configured — so a pass here is a first-attempt pass.

Inside those 354:

| Subset | Count |
|---|---|
| `accessibility.spec.ts` — the `axe-core` WCAG 2.1 AA audit | **87** (29 × 3 viewports), zero violations |
| `join-fix.spec.ts` — `sql-07-join-fix`, one test per `J2` step plus the honesty cases | **33** (11 × 3 viewports) |

### 5.1 What these runs do **not** establish

- **Three green full runs of the fixed code is evidence, not proof.** The hang this task chased
  appeared in roughly one run in three. Two green runs lower the probability that it survives;
  they do not reduce it to zero. What makes the difference is §3.5: a recurrence can no longer
  consume a 150 s budget silently — it fails at the control, within 15 s, naming visibility.
- **The trigger in §3.3a is still unidentified.** If a `data-active-pane` assertion ever fails,
  that is the trigger surfacing, and it should be read as new information rather than as flake.
- **Nothing here is a human, a device or a screen reader.** `G-E`, `H-6`, `Q-G6`, `Q-G8` and the
  `AC-MVP-24` screen-reader session are all prepared and all unexecuted. A green suite is not a
  reviewed curriculum.
- **These runs happened on one machine** — Windows 11, 16 cores, 15.4 GB. The Linux evidence is
  CI's, and CI has not run on this tree because nothing has been pushed.
