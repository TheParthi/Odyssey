# SQL Studio — problem bank, curriculum and verification report, 2026-12-07

Workstream 2 of the queue in `26-work-queue-and-ledger.md`. Every number below was computed from
the repository on 2026-12-07. Nothing has been committed, pushed, tagged or deployed.

This report replaces the first-stage version of the same day (23 problems). The per-entry record
of all 377 checklist rows is the generated `29-sql-checklist-reconciliation.md`.

## 1. Audit of what existed before this workstream

| Part | State found | Kept / changed |
|---|---|---|
| Engine | PGlite 0.6.1 (PostgreSQL in WebAssembly) in a worker, curated 22,685-row staffing dataset, real EXPLAIN ANALYZE, stage reconciliation that refuses unsupported stages | Kept. One real defect found and fixed (§6) |
| Lessons | 9 guided lessons in 4 units (`sql-curriculum.ts`) | Kept unchanged; 3 lessons added for areas 1–3 (§3) |
| Problem bank | none | Built (§2) |
| Progress | per-lesson progress in `useProgress.ts` | Kept; the bank uses its own key `odyssey:sql-bank:v1` |

## 2. Problem bank

### Catalogue (all 377 entries)

| Measure | Value |
|---|---|
| Rows transcribed from the Combined SQL Practice Checklist | 377, numbered 1–377 with no gaps; none removed, merged or renumbered |
| TakeUForward / LeetCode / both | 91 / 324 / 38 — matches the PDF header |
| Scope | 56 first-release, 35 future, 286 unclassified (no section in the PDF; not guessed) |
| Workspaces | **56 of 56 first-release entries**; 0 outside it |
| Source-verified (a person opened the original page and compared it) | **0 of 377** |

### Source check (automated, not verification)

LeetCode refuses automated requests (HTTP 403) and TakeUForward publishes no index of its SQL
problems, so Odyssey opened no original page. LeetCode numbers were cross-checked against the
public index `kaysss/leetcode-problem-set` (Hugging Face, MIT licence, retrieved 2026-12-07). The
extract used is kept as `apps/web/src/content/sql-bank/source/leetcode-index.extract.csv` with
its provenance, and `npm run lint:sql-bank` fails when the generated file is stale.

| Result | References |
|---|---|
| In the index, difficulty agrees with the checklist | 305 |
| In the index, difficulty conflicts | 0 |
| Not in the index (numbers newer than the index) | 19 |
| TakeUForward, no public index | 91 |
| Checklist title worded differently from the index | 39 (checklist wording kept, index title shown beside it) |

A link `https://leetcode.com/problems/<slug>/` is shown only for an index match, built from the
index's own slug by the rule its README documents. The page says plainly that nobody has opened
it. No statement, example or editorial was copied from either platform; every workspace's
scenario, schema, data and solution are Odyssey's own, and the page credits the original entry.

### The 56 workspaces, by area

| Area | Count | Problems (catalogue id) |
|---|---|---|
| 4 INSERT/UPDATE/DELETE | 2 | salary-raise (tuf85), deprecated-settings (tuf87) |
| 6 Filtering | 1 | big-countries (lc595) |
| 7 Conditions and NULL | 7 | salaries-outside-range (tuf45), non-referred-customers (lc584), excluded-categories (tuf77), valid-triangle (tuf53), festival-bonus (tuf60), tree-nodes (tuf22), swap-seats (tuf55) |
| 8 Sorting and limiting | 2 | odd-non-boring (lc620), highest-order-customer (lc586) |
| 9 Aggregates | 11 | unique-subjects (lc2356), order-count (tuf61), first-login (lc511), project-experience (tuf23), follower-count (tuf54), daily-leads (tuf67), work-time (tuf69), call-pairs (tuf82), average-selling-price (tuf26), immediate-delivery (lc1173), contest-participation (lc1633) |
| 10 Grouping and HAVING | 10 | email-duplicates (lc182), large-classes (tuf21), profitable-2021 (tuf47), high-report-managers (tuf27), actor-director-duos (tuf72), a-and-b-not-c (tuf38), apples-and-oranges (lc1445), team-scores (tuf32), bank-balances (tuf64), q1-only-products (tuf51) |
| 11 Joins | 16 | earning-more-than-manager (lc181), low-bonus (lc577), visitors-without-purchase (lc1581), employee-departments (tuf76), user-category-pairs (tuf91), confirmed-salaries (tuf78), department-top-salary (tuf20), immediate-first-orders (lc1174), biggest-single-number (lc619), closest-points (tuf81), employee-salaries (tuf2), warmer-days (tuf4), customer-orders-overview (tuf19), free-seat-streaks (lc603), missing-salary-records (tuf68), unique-id-lookup (tuf79) |
| 12 Multi-table queries | 4 | students-and-courses (lc1280), suggested-pages (tuf30), boolean-expressions (lc1440), overlapping-logins (tuf90) |
| 13 Duplicates and identity | 1 | top-travellers (lc1407) |
| 14 Arithmetic in queries | 2 | warehouse-volume (lc1571), search-quality (lc1211) |

Every workspace has:

- an Odyssey-written statement and scenario;
- a schema with types, keys and relationships;
- at least 3 datasets, one of them with an empty answer. The 4 `singleRow` problems instead have one dataset whose single row holds a NULL;
- expected output measured on PostgreSQL;
- a reference query explained line by line in six parts: what, why, how, alternatives, trade-off and when;
- at least one alternative;
- two debugging entries. Each is either a real PostgreSQL error, or a wrong-result query proven wrong on a named dataset;
- two experiments;
- hints, mistakes, edge cases, complexity and a practice task.

### Data-change contract (tuf85, tuf87)

A data-changing problem carries `change: { stateQuery, affected }`.

- **How it runs:** the learner's statement runs on a private copy of the chosen dataset. The copy is rebuilt before and after the statement.
- **How it is judged:** on the table the statement leaves behind (read by `stateQuery`) and on PostgreSQL's affected-row count. Both are compared with the measured values.
- **What the page shows:** the before and after states, with each row labelled in words as deleted, updated, inserted or unchanged.

## 3. Curriculum: the 14 areas

| Area | Lessons | Problems |
|---|---|---|
| 1 Relational fundamentals | sql-00a *What a database holds* | none filed (no checklist row teaches this) |
| 2 Tables, types and keys | sql-00b *Columns, types and keys* | none filed |
| 3 Creating tables | sql-00c *Creating a table* (runs CREATE TABLE in the writable workspace) | none filed |
| 4 INSERT/UPDATE/DELETE | sql-08, sql-09 | 2 |
| 5 SELECT | sql-01 | none filed (every checklist problem also filters, groups or joins) |
| 6–14 | sql-02 … sql-07 | 54 |

The three new lessons form a *Foundations* unit placed first in the SQL studio, which now has
12 lessons in 5 units.

- **Measured figures:** the figures these lessons print were measured on the engine when written: 4,537 departments, 22,685 employees, `7/2` = 3, and a NULL `dept_id` being allowed.
- **Tested:** their write-query exercises run in `answer-keys.test.ts` like every other one. CREATE TABLE in the workspace is pinned by the workspace-routing test.

### Features used before a lesson teaches them

These features appear in references but have no guided lesson yet:

- CASE, in both the simple and the searched form;
- COALESCE;
- CROSS JOIN and FULL JOIN;
- self-joins;
- ROUND and `::numeric`;
- `%` and `abs()`;
- date − integer;
- the `time` type;
- a comparison used as a boolean value.

Each one is **taught minimally inside the problem that uses it**:

- the line note that introduces it says what it does, why it is needed and the alternative;
- an experiment or debugging entry shows its edge case.

A guided lesson for each is deferred to the units the 35 future-scope rows need: subqueries, CTEs, window functions, set operations, and string and date functions. No first-release reference uses a subquery.

## 4. Decisions taken in this stage

| Decision | Why |
|---|---|
| `singleRow: true` for aggregates with no GROUP BY (lc1173, lc1174, lc619, tuf81) | PostgreSQL returns one row even on empty input, so the "empty answer" rule cannot hold; the test instead requires one dataset whose row holds a NULL |
| Anti-join (LEFT JOIN … IS NULL) instead of a subquery for tuf20, lc1174 and lc619 | Subqueries are future scope; the anti-join is taught in area 11 and the logical trace can show it |
| CROSS JOIN + COUNT(DISTINCT) for lc1633, with the scalar subquery as an equivalent alternative | Same reason; the alternative is run and shown equal on every dataset |
| `date − 1` taught in the warmer-days notes | The one date operation the first release needs |
| The `time` type in overlapping-logins, not `timestamp` | A timestamp comes back through the browser as a local-time Date, which would make the expected output depend on the time zone |
| The logical trace accepts brackets inside an ON condition | Needed for `abs(...)` and `IN (a, b)`. A FROM item that is a subquery, a function or a bracketed join is still refused (`logical-trace.test.ts`) |
| `SQL_FIRST` stays *Choosing columns*, although Foundations is now first in the list | Keeps the studio's default landing and every existing deep link unchanged |
| The Hugging Face index is a cross-check, never "source verified" | An index row proves that the number and title exist; only a person opening the page can confirm the problem matches |

## 5. Verification (all run 2026-12-07)

| Check | Result |
|---|---|
| `problems.integration.test.ts` — every problem on a real PGlite (detail below) | 743 passed (56 problems) |
| `npm run check` — typecheck, e2e typecheck, the lints (detail below) and all unit tests | all lints green. Unit tests: the first run had 1 timeout, and 5 worker processes crashed (exit 0x80000003) under memory pressure. An immediate re-run passed 1,676 of 1,676 tests in 46 files |
| `e2e/sql-workspaces.spec.ts` — every workspace in a browser (detail below) | desktop-1280 alone: 56 of 56 passed (1.5 min); in the full run below, 168 of 168 (56 × 3 viewports) |
| `e2e/sql-bank.spec.ts` — three problems with hand-worked expected values | passed on all 3 viewports in the full run below |
| `npm run lint:deps` (online, with `npm audit`) | 16 direct dependencies pinned, 149 locked packages hashed, no install scripts, 0 advisories at any level |
| `status.test.ts` — the "verified in a browser" credit (detail below) | passed |

What each check covers:

- **`problems.integration.test.ts`**, on a real PGlite:
  - datasets load, and their row counts match;
  - expected output is exact;
  - alternatives agree or differ exactly as stated;
  - debugging errors match PostgreSQL's real message;
  - experiments behave as stated;
  - the logical trace (or the change check) ends in the engine's own result;
  - every line has its six-part note.
- **`npm run check` lints:** token, provenance, timeout, contrast and deps (offline), plus `lint:sql-bank`, which checks that the catalogue, source check and reconciliation files are current.
- **`e2e/sql-workspaces.spec.ts`:**
  - the reference matches on the default dataset and on every dataset;
  - the trace steps to its last step and back, or the change view shows the affected-row count.
- **`status.test.ts`:**
  - "verified in a browser" is credited only through the two browser specs;
  - the sweep must still loop over the registry.

### 5a. Full Playwright run

All six studios, 3 viewports (mobile-375, tablet-768, desktop-1280), against a fresh production build:

| Run | Result |
|---|---|
| First | 1,180 passed, **3 failed**, 14 skipped, 15.8 min. The 3 failures were one test on 3 viewports, `learning.spec.ts` "the curriculum outline shows real position and completion". It pins the outline at 9 lessons on purpose, so that adding a lesson makes someone look at the outline. |
| Fix | I looked at the outline at 1280 and 375 px: 12 items, no horizontal overflow, every item at least 44 px tall. I updated the pinned count to 12. The progress check now targets the current lesson, because Foundations is listed first but the studio still opens on *Choosing columns*. |
| Second, after the fix | **1,183 passed, 0 failed, 14 skipped** (viewport-only tests, skipped on the other viewports by design), 12.4 min |

Not checked: a person reading any content for teaching quality; any original problem page.

## 6. Engine defect found and fixed (earlier in this workstream)

PGlite's object-mode rows key values by column name, so `select e.name, m.name …` silently lost
one column. Learner queries now run with `rowMode: 'array'`. Regression test:
`pglite-engine.integration.test.ts` "keeps two output columns that share a name".

## 7. Pending

- Educational review of all 56 workspaces, the 12 lessons and the 14-area map. Every page says the review is pending.
- Source verification of all 377 rows, by a person opening the original pages. None is done yet.
- The 35 future-scope rows and the 286 unclassified rows are catalogued only.
