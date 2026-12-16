# The uncommitted change set, path by path

| | |
|---|---|
| **Generated** | 2026-12-06, from the live working tree, and **regenerated after the final change**. Not written from memory and not summarised |
| **Updated** | 2026-12-06, after the completion sprint. The figures below are the sprint's, measured with `-uall` so every new file is counted individually rather than as a directory. **Group J** is the sprint's own change set, grouped for commit |
| **Branch / HEAD** | `main` / `664570850bc47501dd98cdd08032726856dce067` |
| **Against `origin/main`** | 0 ahead, 0 behind |
| **Paths** | **225** — 64 modified, 161 new, 0 deleted (was 163: 43 modified, 120 new) |
| **Tracked diff** | `64 files changed, 2796 insertions(+), 333 deletions(-)` |
| **Whitespace-only lines** | `--ignore-all-space` reports `43 files changed, 2149 insertions(+), 254 deletions(-)`, against `43 files changed, 2151 insertions(+), 256 deletions(-)` with whitespace counted. The difference is indentation-only change, not line-ending churn: a CRLF rewrite would show every line of a file as changed, and none does |
| **Committed, pushed or staged** | **Nothing.** The index is empty and `HEAD` is unchanged |

---

## Index - the groups, and the arithmetic that reconciles them

**This heading used to read *"every path, in exactly one group"*, and that was not true.** It is
corrected here rather than quietly, because the number it produced did not add up and a reader
checking it would have found that before anyone admitted it.

| Group | What | Sections |
|---|---|---|
| **A** | The JOIN curriculum and the dataset it needed | 5 |
| **H** | The Data Structures Studio, and the platform changes it needed | 13 |
| **I** | Four more studios, the project lab, the dashboard, and what they needed | 8 |
| **B** | The error position, for `J1` step 7 | 3 |
| **C** | Accessibility fixes from the WCAG audit | 4 |
| **D** | Test reliability and infrastructure | 7 |
| **E** | Acceptance, decision and normative records | 8 |
| **F** | External-validation packages, prepared in parallel | 5 |
| | **Sections in groups A-F** | **53** |
| **G** | New files, each listed with its purpose | 120 |

### Why 53 + 120 is not 163

| Step | Count |
|---|---|
| Sections in groups A-F | 53 |
| less **4 files described under more than one concern** - `e2e/studio.spec.ts` (H, I, D), `README.md` (H, E), `apps/web/src/studios/sql/SqlStudio.tsx` (I, B), `apps/web/src/app/Shell.tsx` (I, C) - 5 extra sections | **-5** |
| less **5 files that are new in this change set but whose *later* edits are shown as a diff**: `DsaStudio.tsx`, `DsaStudio.css`, `WorkspacePanels.css`, `e2e/prog.spec.ts`, `docs/validation/10-accessible-equivalent-limitation.md`. Each is also a row in group G, which is where it is counted | **-5** |
| **Distinct modified paths** | **43** - matches `git diff --name-only` exactly |
| Distinct new paths (group G) | **120** |
| **Distinct paths** | **163** |

**Why the four recurrences are kept rather than merged:** `e2e/studio.spec.ts` really was touched
for three separate reasons, and splitting one file's diff by reason is more useful to a reviewer
than pretending the reasons were one. **But a path can only be staged once**, so the groups below
are a reading order, not a staging order; the commit grouping that follows from them names each
path exactly once.

---

## Group A - The JOIN curriculum and the dataset it needed

`Q-G1` option A, and then `J2` step 6. `sql-06-join` closed steps 1-5 of `J2`; step 6 asks the learner to repair a wrong join condition and watch the fan-out disappear, which `departments` and `employees` cannot show because their fan-out is a property of the world. The `budgets` table was added for that one step and for nothing else: three rows per department, 13,611 rows, +90 ms of seeding. Every figure in both lessons is measured against the real engine and re-measured on every test run.

### `packages/engine-sql/src/dataset.ts`

`+43 / -3`

```diff
diff --git a/packages/engine-sql/src/dataset.ts b/packages/engine-sql/src/dataset.ts
index 3335ee5..b6cfd05 100644
--- a/packages/engine-sql/src/dataset.ts
+++ b/packages/engine-sql/src/dataset.ts
@@ -12,15 +12,30 @@
  * count teaches nothing about grouping and one with 121 distinct salaries makes ORDER BY a
  * wall of ties.
  *
- * The row counts are the ones the curated manifest claims (22,685 and 4,537). They are
- * asserted after seeding rather than assumed, because S22/A1 found two research fixtures
+ * The row counts are the ones the curated manifest claims (22,685, 4,537 and 13,611). They
+ * are asserted after seeding rather than assumed, because S22/A1 found two research fixtures
  * whose documented and measured counts disagreed with no recorded reason.
+ *
+ * `budgets` was added in seed.5 for `sql-07-join-fix`, and it exists for one reason the other
+ * two tables cannot serve. `J2` step 6 of `docs/phase0/02-personas-and-journeys.md` asks the
+ * learner to **fix an incorrect join condition and watch the fan-out disappear**. Over
+ * `departments` and `employees` that is impossible: the fan-out there is intrinsic to the data
+ * (a department really does have many employees), so no corrected predicate removes it.
+ * `budgets` holds exactly three rows per department — one per quarter — so
+ * `on b.dept_id = d.id` is a predicate a learner plausibly writes, it executes without error,
+ * it returns 13,611 rows instead of 4,537 and a total about 3.12x too large, and adding the
+ * forgotten `and b.period = '...'` removes the fan-out completely. Three rows per department
+ * also keeps it cheap: 13,611 rows, measured at 263 ms of seeding in Node against the base
+ * dataset's 339 ms.
  */
 export const EMPLOYEE_ROWS = 22_685;
 export const DEPARTMENT_ROWS = 4_537;
+/** Three quarters per department. The 3:1 grain is what makes a forgotten predicate visible. */
+export const BUDGET_PERIODS = ['2026-Q1', '2026-Q2', '2026-Q3'] as const;
+export const BUDGET_ROWS = DEPARTMENT_ROWS * BUDGET_PERIODS.length;
 
 /** Bumped whenever the generated data changes. Part of the dataset hash. */
-export const SEED_VERSION = 'staffing-v2.seed.4';
+export const SEED_VERSION = 'staffing-v2.seed.5';
 
 const FIRST_NAMES = [
   'Asha','Brian','Chitra','Daniel','Esha','Farid','Gita','Hari','Ida','Jonas',
@@ -55,6 +70,13 @@ create table employees (
   hired_on  date    not null
 );
 create index employees_dept_id_idx on employees (dept_id);
+create table budgets (
+  id       integer primary key,
+  dept_id  integer not null references departments(id),
+  period   text    not null,
+  amount   integer not null
+);
+create index budgets_dept_id_idx on budgets (dept_id);
 `;
 
 export const SEED_SQL = `
@@ -89,6 +111,23 @@ select
   date '2008-01-02' + ((g::bigint * 6151) % 6400)::int
 from generate_series(1, ${String(EMPLOYEE_ROWS)}) as g;
 
+-- Three budget rows per department, one per quarter, in department order: rows 1-3 belong to
+-- department 1, rows 4-6 to department 2, and so on. Every department gets all three, so the
+-- grain is exactly 3:1 and a join that forgets the period predicate returns exactly three
+-- times too many rows -- a number the learner can check rather than take on trust.
+--
+-- The amount grows 4% a quarter from a per-department base, so the three rows of one
+-- department are three DIFFERENT values. That matters: it is what makes SELECT DISTINCT
+-- fail to hide the fan-out, which is the trap J2 step 5 asks the lesson to name.
+insert into budgets (id, dept_id, period, amount)
+select
+  g,
+  (1 + ((g - 1) / ${String(BUDGET_PERIODS.length)}))::int,
+  (${sqlArray(BUDGET_PERIODS)})[1 + ((g - 1) % ${String(BUDGET_PERIODS.length)})]::text,
+  ((120000 + ((1 + ((g - 1) / ${String(BUDGET_PERIODS.length)}))::bigint * 7919) % 880000)
+     * (100 + 4 * ((g - 1) % ${String(BUDGET_PERIODS.length)})) / 100)::int
+from generate_series(1, ${String(BUDGET_ROWS)}) as g;
+
 analyze;
 `;
 
@@ -103,4 +142,5 @@ export interface DatasetIntegrity {
 export const DOCUMENTED_COUNTS: ReadonlyArray<{ table: string; rows: number }> = [
   { table: 'employees', rows: EMPLOYEE_ROWS },
   { table: 'departments', rows: DEPARTMENT_ROWS },
+  { table: 'budgets', rows: BUDGET_ROWS },
 ];
```

### `packages/engine-sql/src/pglite-engine.integration.test.ts`

`+2 / -0`

```diff
diff --git a/packages/engine-sql/src/pglite-engine.integration.test.ts b/packages/engine-sql/src/pglite-engine.integration.test.ts
index 68ee265..f5c34eb 100644
--- a/packages/engine-sql/src/pglite-engine.integration.test.ts
+++ b/packages/engine-sql/src/pglite-engine.integration.test.ts
@@ -10,6 +10,7 @@
 import { PGlite } from '@electric-sql/pglite';
 import { afterAll, beforeAll, describe, expect, it } from 'vitest';
 import {
+  BUDGET_ROWS,
   DEPARTMENT_ROWS,
   EMPLOYEE_ROWS,
   EngineDisposed,
@@ -46,6 +47,7 @@ describe('initialisation and dataset integrity', () => {
     expect(engine.integrity).toEqual([
       { table: 'employees', documented: EMPLOYEE_ROWS, counted: EMPLOYEE_ROWS, agrees: true },
       { table: 'departments', documented: DEPARTMENT_ROWS, counted: DEPARTMENT_ROWS, agrees: true },
+      { table: 'budgets', documented: BUDGET_ROWS, counted: BUDGET_ROWS, agrees: true },
     ]);
   });
 
```

### `apps/web/src/content/dataset.ts`

`+14 / -0`

```diff
diff --git a/apps/web/src/content/dataset.ts b/apps/web/src/content/dataset.ts
index 1972d89..467022c 100644
--- a/apps/web/src/content/dataset.ts
+++ b/apps/web/src/content/dataset.ts
@@ -32,5 +32,19 @@ export const DATASET: DatasetDescriptor = {
         { name: 'site', type: 'text', nullable: true },
       ],
     },
+    {
+      // Added in seed.5 for `sql-07-join-fix`. Three rows per department, one per quarter:
+      // the 3:1 grain is what lets a forgotten `and b.period = '...'` be seen rather than
+      // described. The learner needs `period` visible in the explorer to diagnose the bug,
+      // which is why the column list is the schema the engine actually holds.
+      name: 'budgets',
+      rowCount: curated(13611, 'staffing-v2 manifest', null),
+      columns: [
+        { name: 'id', type: 'integer', nullable: false },
+        { name: 'dept_id', type: 'integer', nullable: false },
+        { name: 'period', type: 'text', nullable: false },
+        { name: 'amount', type: 'integer', nullable: false },
+      ],
+    },
   ],
 };
```

### `apps/web/src/content/sql-curriculum.ts`

`+339 / -4`

```diff
diff --git a/apps/web/src/content/sql-curriculum.ts b/apps/web/src/content/sql-curriculum.ts
index b2e7ab9..b08342e 100644
--- a/apps/web/src/content/sql-curriculum.ts
+++ b/apps/web/src/content/sql-curriculum.ts
@@ -23,12 +23,12 @@ const MANIFEST = 'staffing-v2 manifest';
  * Where a number in this file came from.
  *
  * `MEASURED` means it was obtained by running the query against PGlite 0.6.1 over
- * `staffing-v2.seed.4` on 5 December 2026, and it is re-verified on every test run by
+ * `staffing-v2.seed.5` on 5 December 2026, and it is re-verified on every test run by
  * `apps/web/src/content/answer-keys.test.ts` — which executes the real engine. If the seed
  * changes and a key drifts, that test fails rather than the learner being marked against a
  * stale number.
  */
-const MEASURED = 'measured against pglite@0.6.1 over staffing-v2.seed.4';
+const MEASURED = 'measured against pglite@0.6.1 over staffing-v2.seed.5';
 
 const selecting: Lesson = {
   id: 'sql-01-select',
@@ -296,6 +296,328 @@ const plans: Lesson = {
   ],
 };
 
+/**
+ * `Q-G1` option A, approved by the owner on 2026-12-05.
+ *
+ * This lesson exists because the revised criterion cites `J2` of
+ * `docs/phase0/02-personas-and-journeys.md` §2, whose seventh step is *the learner can explain
+ * why a join multiplies rows*. No lesson in the curriculum could carry that step, so the
+ * criterion named a real gap rather than a wording problem.
+ *
+ * Every figure below was measured against PGlite 0.6.1 over `staffing-v2.seed.5` and is
+ * re-measured by `answer-keys.test.ts` on every test run. Three of them reconcile exactly, and
+ * the lesson says so because a learner can check the arithmetic:
+ *
+ *     22,578 joined + 107 employees with no department = 22,685 employees
+ *      2,859 departments represented + 1,678 with nobody = 4,537 departments
+ *     22,578 inner-join rows + 1,678 empty departments = 24,256 left-join rows
+ *
+ * It is also the first lesson whose stage ladder is **shown rather than refused**. The real
+ * plan contains `Hash Join · Actual Rows 22578`, so the derived FROM stage reconciles with a
+ * node the engine reported, and `S4`'s rule is satisfied instead of fired. Verified live, not
+ * assumed: `refusals: []`, `FROM 22,578 derived (reconciledWith "Hash Join: 22578")`,
+ * `RESULT 22,578 real`.
+ */
+const joining: Lesson = {
+  id: 'sql-06-join',
+  title: 'Joining two tables',
+  objective: 'Combine two tables on a key, and notice when the join multiplies rows.',
+  provenance: AUTHOR,
+  starter: 'select d.name as department, e.name as employee\nfrom departments d\njoin employees e on e.dept_id = d.id',
+  blocks: [
+    {
+      kind: 'prose',
+      body: 'So far every query has read one table. `employees` holds a `dept_id`; `departments` holds the `id` it points at. A JOIN is how you read both at once: you name the second table and the condition that connects a row in one to a row in the other.',
+    },
+    {
+      kind: 'example',
+      body: 'select d.name as department, e.name as employee\nfrom departments d\njoin employees e on e.dept_id = d.id',
+    },
+    {
+      kind: 'prose',
+      body: '`d` and `e` are aliases, and they are not decoration — both tables have a column called `name`, so without them you could not say which one you meant. The ON condition is the rule for pairing rows: an employee row joins the one department row whose `id` equals its `dept_id`.',
+    },
+    {
+      kind: 'prose',
+      body: 'Run it. It returns **22,578 rows** — not 4,537, which is how many departments there are. That is the whole lesson. A join does not return one row per department; it returns one row per **pair** that satisfies the condition, and a department with 129 employees contributes 129 rows.',
+    },
+    {
+      kind: 'caution',
+      body: 'This is the trap, and it is worth more than any syntax you will learn today. Ask "how many departments have staff?" and reach for `select distinct d.name` over that join: you get **2,859**, a correct answer to that question. Now ask "how many employees are there?" using the same join and you get 22,578 — but there are **22,685** employees. The 107 with no department have no matching row, so the join silently drops them. The query ran. No error appeared. The answer is still wrong.',
+    },
+    {
+      kind: 'prose',
+      body: 'A LEFT JOIN keeps every row from the left-hand table whether or not it finds a partner, filling the missing side with NULL. `departments d left join employees e` returns **24,256 rows** — the 22,578 pairs plus one row for each of the **1,678** departments that nobody works in. The numbers reconcile, and you can check them: 2,859 represented plus 1,678 empty is 4,537 departments; 22,578 joined plus 107 unassigned is 22,685 employees.',
+    },
+    {
+      kind: 'prose',
+      body: 'Open the Plan tab after running the join. You will see a `Hash Join` node, and its `Actual Rows` is 22,578 — the engine reporting its own output. This is the first lesson where the execution ladder is **drawn** rather than refused: the derived FROM stage has a real node to reconcile with, so Odyssey shows it instead of leaving a gap.',
+    },
+  ],
+  exercises: [
+    {
+      kind: 'predict',
+      id: 'sql-06-x1',
+      prompt:
+        'Lock a prediction before you run anything: how many rows does `departments d join employees e on e.dept_id = d.id` return?',
+      unit: 'rows',
+      expected: curated(22_578, MEASURED),
+      tolerance: 0,
+      hints: [
+        'It is not the number of departments, and it is not quite the number of employees.',
+        'Every pair that satisfies the condition is one row. Which employees have no pair?',
+      ],
+      explanation:
+        'One row per matching pair. Every employee with a department contributes exactly one row, so the count is the number of employees that have one: 22,685 minus the 107 with `dept_id is null` is 22,578.',
+    },
+    {
+      kind: 'choice',
+      id: 'sql-06-x2',
+      prompt: 'Why does that join return more rows than `departments` has?',
+      options: [
+        { id: 'a', label: 'The join duplicates department rows — one per employee in that department' },
+        { id: 'b', label: 'The join is misconfigured; a correct join returns one row per department' },
+        { id: 'c', label: 'PostgreSQL adds rows for employees whose department is missing' },
+      ],
+      correctId: 'a',
+      wrongFeedback: {
+        b: 'Nothing is misconfigured. One row per department is what a grouped query gives you, not what a join gives you — a join returns pairs, and the department side of a pair repeats as often as it has partners.',
+        c: 'The opposite happens: an inner join **drops** the 107 employees with no department. Keeping unmatched rows is what a LEFT JOIN does, and it keeps them on the left-hand side.',
+      },
+      hints: ['Count the pairs, not the departments.'],
+      explanation:
+        'The join produces pairs. A department with 129 employees — and the largest one here has exactly 129 — appears in 129 rows, with its name repeated in every one. Nothing is wrong; the result is simply a different shape from the table you started with.',
+    },
+    {
+      kind: 'write-query',
+      id: 'sql-06-x3',
+      prompt:
+        'Write the join from the lesson: each department name as `department` and each employee name as `employee`.',
+      goal: 'one row per department-employee pair, with both names',
+      starter: 'select d.name as department, e.name as employee\nfrom departments d\n',
+      expectedColumns: ['department', 'employee'],
+      expectedRowCount: curated(22_578, MEASURED),
+      referenceSql:
+        'select d.name as department, e.name as employee from departments d join employees e on e.dept_id = d.id',
+      hints: [
+        'One clause is missing, and it has two parts: the table to join, and the ON condition.',
+        'The condition connects `e.dept_id` to `d.id`.',
+      ],
+      explanation:
+        'Your query and the reference query are both executed against the same engine and the same data, and the result sets are compared — so a join written the other way round, `employees e join departments d`, passes too. It should: the pairs are the same pairs.',
+    },
+    {
+      kind: 'write-query',
+      id: 'sql-06-x4',
+      prompt:
+        'Now find what the inner join hides. List the `name` of every department that nobody works in.',
+      goal: 'the name of each department with no employees',
+      starter: 'select d.name\nfrom departments d\nleft join employees e on e.dept_id = d.id\n',
+      expectedColumns: ['name'],
+      expectedRowCount: curated(1_678, MEASURED),
+      referenceSql:
+        'select d.name from departments d left join employees e on e.dept_id = d.id where e.id is null',
+      hints: [
+        'The LEFT JOIN has already kept them. What do their employee columns contain?',
+        'A department with no partner has NULL on the employee side. Filter for that.',
+      ],
+      explanation:
+        'This is the LEFT JOIN idiom worth memorising: keep everything on the left, then filter for the rows where the right-hand side came back NULL. `where e.id is null` cannot be written as `= null` — NULL is not equal to anything, including itself. 1,678 empty departments, and 2,859 with staff, is 4,537.',
+    },
+    {
+      kind: 'explain',
+      id: 'sql-06-x5',
+      prompt:
+        'A colleague counts employees with `select count(distinct e.id) from departments d join employees e on e.dept_id = d.id` and gets 22,578. The real total is 22,685. Their query ran without error. Explain what went wrong and why nothing warned them.',
+      modelAnswer:
+        'The inner join only produces rows for pairs that satisfy the ON condition, so the 107 employees whose `dept_id` is NULL never appear in the result at all. `count(distinct e.id)` then faithfully counts what is in front of it — 22,578 distinct employees — and that figure is correct for the joined result and wrong for the question asked. Nothing warned them because nothing was invalid: the SQL was well-formed, the data was intact, and the engine did exactly what it was told. The mistake was in the shape of the query, not in its execution, and a database cannot tell that the question in your head was broader than the one you wrote. A LEFT JOIN from employees, or counting `employees` directly, answers the question actually asked.',
+      keyPoints: [
+        'an inner join drops rows with no match — here, 107 employees with a NULL dept_id',
+        'DISTINCT removed the fan-out, which made the wrong number look clean and plausible',
+        'the query was valid, so no error was possible — correctness of form is not correctness of meaning',
+        'the fix is a LEFT JOIN, or not joining at all for a question about one table',
+      ],
+      hints: [
+        'Count the employees who can never satisfy the ON condition.',
+        'Ask what an error message could possibly have said here.',
+      ],
+      explanation:
+        'This is the failure this whole studio exists to make visible. A query that errors teaches you something immediately. A query that runs and quietly answers a narrower question than you asked teaches you nothing until someone checks the number — which is why Odyssey shows you what the engine actually did, rather than letting a plausible result stand in for a verified one.',
+    },
+  ],
+};
+
+/**
+ * `sql-07-join-fix` — the lesson `J2` step 6 asks for, and the reason `budgets` exists.
+ *
+ * `J2` of `docs/phase0/02-personas-and-journeys.md` §2 runs: a join returns far too many
+ * rows (1), the panel notes it (2), the pipeline draws the fan-out (3), she sees the cause is
+ * her model of the data rather than her syntax (4), `DISTINCT` masks instead of fixing it (5),
+ * **she fixes the join condition and the fan-out disappears** (6), and she can explain why a
+ * join multiplies rows (7).
+ *
+ * Step 6 could not be demonstrated over `departments` and `employees`, and saying so was the
+ * honest reading at the time: a department really does have many employees, so the fan-out
+ * there is a property of the world and no corrected predicate removes it. `sql-06-join`
+ * therefore reaches step 5 and stops.
+ *
+ * `budgets` was added to the dataset to close exactly that step and nothing more. Every
+ * department has three budget rows, one per quarter, so:
+ *
+ *     on b.dept_id = d.id                            → 13,611 rows, total 7,912,981,164
+ *     on b.dept_id = d.id and b.period = '2026-Q1'   →  4,537 rows, total 2,536,213,307
+ *
+ * The first predicate is one a learner plausibly writes, it executes without error, and it
+ * returns a total about 3.12 times too large. The second is the same join with the forgotten
+ * half of its condition restored, and the fan-out is gone — exactly three rows per
+ * department become one. The totals reconcile against the quarters, which is the check the
+ * lesson asks the learner to make rather than take on trust:
+ *
+ *     2,536,213,307 (Q1) + 2,637,659,662 (Q2) + 2,739,108,195 (Q3) = 7,912,981,164
+ *
+ * Both queries are real: the wrong one and the corrected one are executed by the learner
+ * against PGlite, and every figure here is re-measured by `answer-keys.test.ts` on every run.
+ * The plan corroborates both — `Hash Join · Actual Rows 13611` before the fix and
+ * `4537` after — so the stage ladder is shown, not refused, on both sides of the diagnosis.
+ */
+const fixingAJoin: Lesson = {
+  id: 'sql-07-join-fix',
+  title: 'Fixing a join that lies',
+  objective: 'Diagnose a join that runs, returns too many rows, and quietly inflates a total — then repair its condition.',
+  provenance: AUTHOR,
+  starter:
+    "select d.name as department, b.amount\nfrom departments d\njoin budgets b on b.dept_id = d.id",
+  blocks: [
+    {
+      kind: 'prose',
+      body: 'There is a third table. `budgets` holds a planned amount per department per quarter: `dept_id`, `period` and `amount`. Open the Schema tab and look at it before you run anything. Every one of the 4,537 departments has three rows there — `2026-Q1`, `2026-Q2` and `2026-Q3` — so the table has **13,611** rows.',
+    },
+    {
+      kind: 'prose',
+      body: 'Here is the job. Someone asks you for each department’s **Q1** budget, and for the company total for Q1. The query in your editor is the one most people write first.',
+    },
+    {
+      kind: 'example',
+      body: "select d.name as department, b.amount\nfrom departments d\njoin budgets b on b.dept_id = d.id",
+    },
+    {
+      kind: 'prose',
+      body: 'Run it. It works. No error, no warning, 13,611 rows. Add `sum(b.amount)` and you get **7,912,981,164**. If you hand that number over as the Q1 budget, nothing in the database will contradict you — and it is wrong by a factor of three.',
+    },
+    {
+      kind: 'prose',
+      body: 'Now diagnose it instead of guessing. 13,611 is exactly 3 × 4,537, and you already know why: each department has three budget rows and the condition matches all three. Open the Plan tab and the engine says the same thing in its own words — `Hash Join`, `Actual Rows` **13,611**, fed by a scan of 4,537 departments. The pipeline is not hiding anything. The condition really does pair one department with three budgets, because that is all you asked it to do.',
+    },
+    {
+      kind: 'caution',
+      body: 'The tempting repair is `distinct`, and it is worth watching it fail. `select distinct d.name, b.amount` still returns **13,611** rows, because the three amounts differ — a department budgeted 127,919 in Q1 is budgeted 133,035 in Q2. Drop to `select distinct d.name` and you do get 4,537, which looks like success and is not: you have thrown away the amount you were asked for, and the total is as wrong as it was. `DISTINCT` removes duplicate rows. It cannot remove rows that were never duplicates.',
+    },
+    {
+      kind: 'prose',
+      body: 'The bug is in the ON condition, and it is an omission rather than a mistake. `b.dept_id = d.id` says which department a budget belongs to. It never says **which quarter** you wanted. Add the missing half — `join budgets b on b.dept_id = d.id and b.period = \'2026-Q1\'` — and the result is **4,537 rows**, one per department, totalling **2,536,213,307**. The fan-out is gone, not masked: three rows per department became one.',
+    },
+    {
+      kind: 'prose',
+      body: 'Check the arithmetic yourself, because a number you have checked is worth more than a number you were given. Q1 is 2,536,213,307, Q2 is 2,637,659,662 and Q3 is 2,739,108,195. They add up to 7,912,981,164 — the inflated total exactly. The broken query was not returning nonsense; it was faithfully returning **all three quarters at once**, and the ratio is 3.12 rather than a clean 3 only because budgets grow 4% a quarter.',
+    },
+  ],
+  exercises: [
+    {
+      kind: 'predict',
+      id: 'sql-07-x1',
+      prompt:
+        'Before you run the query in the editor: how many rows will `departments d join budgets b on b.dept_id = d.id` return?',
+      unit: 'rows',
+      expected: curated(13_611, MEASURED),
+      tolerance: 0,
+      hints: [
+        'There are 4,537 departments, and each has one budget row per quarter.',
+        'How many quarters are in the table?',
+      ],
+      explanation:
+        'Three quarters per department, every department present: 4,537 × 3 = 13,611. That is also the row count of `budgets` itself, which is the clue that the join filtered nothing at all.',
+    },
+    {
+      kind: 'choice',
+      id: 'sql-07-x2',
+      prompt:
+        'The query ran, returned 13,611 rows, and reported a Q1 total of 7,912,981,164. What is actually wrong with it?',
+      options: [
+        { id: 'a', label: 'The ON condition is incomplete — it pairs a department with every quarter, not just Q1' },
+        { id: 'b', label: 'The join type is wrong; this needs a LEFT JOIN' },
+        { id: 'c', label: '`budgets` contains duplicate rows that should be removed with DISTINCT' },
+      ],
+      correctId: 'a',
+      wrongFeedback: {
+        b: 'A LEFT JOIN changes which **unmatched** rows survive, and nothing here is unmatched — every department has budget rows. It would return the same 13,611 rows, with the same inflated total.',
+        c: 'There are no duplicates. The three rows for a department are three different quarters with three different amounts, and that is correct data. `DISTINCT` has nothing to remove, which is why it leaves the count at 13,611.',
+      },
+      hints: ['The query asked for a department’s budget. It never said which period.'],
+      explanation:
+        'The condition is true for three rows per department, so three rows come back per department. The engine did exactly as instructed; the instruction was missing a clause. This is the common shape of a join bug — not a wrong operator, but a predicate that under-specifies the pairing.',
+    },
+    {
+      kind: 'write-query',
+      id: 'sql-07-x3',
+      prompt:
+        'Fix it. Return one row per department — `department` and `amount` — for `2026-Q1` only.',
+      goal: 'one row per department, holding its Q1 budget amount',
+      starter:
+        "select d.name as department, b.amount\nfrom departments d\njoin budgets b on b.dept_id = d.id\n",
+      expectedColumns: ['department', 'amount'],
+      expectedRowCount: curated(4_537, MEASURED),
+      referenceSql:
+        "select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1'",
+      hints: [
+        'Nothing needs removing. One condition needs adding.',
+        "The period values are text: `'2026-Q1'`, `'2026-Q2'`, `'2026-Q3'`.",
+      ],
+      explanation:
+        'Restricting the period in the ON condition and restricting it in a `where` clause both pass here, and both are correct for an inner join — your query and the reference are executed against the same engine and their rows compared, so either route is accepted. The two stop being equivalent the moment the join becomes a LEFT JOIN, where a condition in `on` filters the pairing and the same condition in `where` filters the result, discarding the unmatched rows the LEFT JOIN was there to keep.',
+    },
+    {
+      kind: 'write-query',
+      id: 'sql-07-x4',
+      prompt:
+        'Now produce the number you were originally asked for: the company’s total Q1 budget, as a single column named `total`.',
+      goal: 'one row, one column, the correct Q1 total',
+      starter:
+        "select sum(b.amount) as total\nfrom departments d\njoin budgets b on b.dept_id = d.id\n",
+      expectedColumns: ['total'],
+      expectedRowCount: curated(1, MEASURED),
+      referenceSql:
+        "select sum(b.amount) as total from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1'",
+      hints: [
+        'One row comes back either way. Only the value differs — and the value is the whole point.',
+        'The same missing condition as the previous exercise.',
+      ],
+      explanation:
+        'This is checked by value, not by shape: both queries return a single row, so the only thing distinguishing a correct answer from the inflated one is 2,536,213,307 against 7,912,981,164. A row-count check would have passed the broken query. That is worth remembering the next time a total looks plausible — a wrong aggregate is the same shape as a right one.',
+    },
+    {
+      kind: 'explain',
+      id: 'sql-07-x5',
+      prompt:
+        'In your own words: why does a join multiply rows, and why did nothing warn you that this total was three times too large?',
+      modelAnswer:
+        'A join does not combine two tables into one row per left-hand row. It produces one row for every **pair** that satisfies the ON condition, so if a department matches three budget rows, that department appears three times — its name repeated, with a different amount beside it each time. The result is not one row per department; it is one row per matching pair, and the number of rows is decided by the condition, not by the size of either table. Nothing warned me because nothing was invalid. The SQL was well-formed, both tables existed, every column name was real, and the data was intact. `sum()` then faithfully added up what was in front of it — all three quarters — and returned a correct total of the wrong rows. A database can check that a query is legal; it cannot know that the question in my head was narrower than the one I wrote. The only things that catch this are checking the row count against what I expected, reading the engine’s own `Actual Rows`, or reconciling the number against something I already know.',
+      keyPoints: [
+        'a join returns one row per matching pair, not one row per row of either table',
+        'the row count is set by the ON condition — an under-specified condition multiplies rows',
+        'the query was valid, so no error was possible: legal form is not correct meaning',
+        'the aggregate was faithful to its input; the input was the wrong set of rows',
+        'what catches it: an expected row count, the plan’s Actual Rows, or arithmetic that reconciles',
+      ],
+      hints: [
+        'Count the pairs the condition makes true, not the departments.',
+        'Ask what an error message could have said here. Then ask what did catch it.',
+      ],
+      explanation:
+        'That sentence — said out loud, in your own words, without looking — is the output of this lesson. Everything else in it is scaffolding for it. A query that errors tells you immediately that you were wrong; a query that runs and answers a question you did not ask will let you be wrong for as long as nobody checks. Checking is the skill.',
+    },
+  ],
+};
+
 const readingData: Unit = {
   id: 'sql-u1',
   title: 'Reading data',
@@ -310,17 +632,30 @@ const groupingAndEvidence: Unit = {
   lessons: [grouping, plans],
 };
 
+/**
+ * Joins come after the plan lesson deliberately. The point of `sql-06-join` is not the
+ * syntax — it is that a join can run, return a clean number, and answer a narrower question
+ * than the one you asked. Seeing that requires the habit `sql-05-plan` builds: check what the
+ * engine reported before trusting what the result looks like.
+ */
+const joiningTables: Unit = {
+  id: 'sql-u3',
+  title: 'Joining tables',
+  summary: 'Read two tables at once, see what a join quietly drops, and repair one that lies.',
+  lessons: [joining, fixingAJoin],
+};
+
 /**
  * Bumped whenever a lesson's text, exercises or answer keys change. It travels in the
  * reproducibility envelope (ADR-0012) so a recorded run can be matched to the content a
  * learner actually saw.
  */
-export const CONTENT_VERSION = 'sql-v0.2.0';
+export const CONTENT_VERSION = 'sql-v0.4.0';
 
 export const SQL_CURRICULUM: Curriculum = {
   studioId: 'sql',
   title: 'SQL',
-  units: [readingData, groupingAndEvidence],
+  units: [readingData, groupingAndEvidence, joiningTables],
 };
 
 /** Where a learner starts. Named rather than indexed, so the type is never `| undefined`. */
```

### `apps/web/src/content/answer-keys.test.ts`

`+206 / -0`

```diff
diff --git a/apps/web/src/content/answer-keys.test.ts b/apps/web/src/content/answer-keys.test.ts
index 0be395f..6908a8d 100644
--- a/apps/web/src/content/answer-keys.test.ts
+++ b/apps/web/src/content/answer-keys.test.ts
@@ -113,6 +113,45 @@ describe('every query-writing exercise', () => {
   });
 });
 
+describe('sql-06-join: the three sums the lesson tells a learner to check', () => {
+  // The join lesson does something the other lessons do not: it prints arithmetic and invites
+  // the reader to verify it. If any one of these stops reconciling, the lesson is teaching a
+  // false identity, which is worse than a stale number.
+  it.each([
+    [
+      'joined rows + employees with no department = all employees',
+      'select (select count(*) from departments d join employees e on e.dept_id = d.id) + (select count(*) from employees where dept_id is null) = (select count(*) from employees) as ok',
+    ],
+    [
+      'departments represented + departments with nobody = all departments',
+      'select (select count(*) from (select distinct d.id from departments d join employees e on e.dept_id = d.id) q) + (select count(*) from departments d where not exists (select 1 from employees e where e.dept_id = d.id)) = (select count(*) from departments) as ok',
+    ],
+    [
+      'inner-join rows + empty departments = left-join rows',
+      'select (select count(*) from departments d join employees e on e.dept_id = d.id) + (select count(*) from departments d where not exists (select 1 from employees e where e.dept_id = d.id)) = (select count(*) from departments d left join employees e on e.dept_id = d.id) as ok',
+    ],
+  ])('%s', async (_label, sql) => {
+    const r = await engine.execute({ sql, datasetId: DATASET.id });
+    expect(r.output.value.rows[0]?.[0]).toBe(true);
+  });
+
+  it('shows the FROM stage rather than refusing it, because a real node corroborates it', async () => {
+    // Every earlier lesson's FROM stage is REFUSED under the S4 rule: no plan node reports the
+    // pre-filter cardinality, so Odyssey leaves a gap. The join is the first query in the
+    // curriculum where a node does report it - Hash Join, Actual Rows 22578 - so the derived
+    // stage reconciles and is drawn. The lesson text claims exactly this, so it is asserted.
+    const r = await engine.execute({
+      sql: 'select d.name as department, e.name as employee from departments d join employees e on e.dept_id = d.id',
+      datasetId: DATASET.id,
+    });
+    expect(r.refusals).toEqual([]);
+    const join = r.planNodes.find((n) => n.nodeType === 'Hash Join');
+    expect(join?.actualRows).toBe(22_578);
+    const from = r.timeline.steps.find((st) => st.label === 'FROM');
+    expect(from?.state.provenance ?? from?.rowsOut?.provenance).toBe('derived');
+  });
+});
+
 describe('numbers quoted in prose', () => {
   // A lesson that states a figure in its text is making a claim. These are the figures the
   // v0.1 lessons quote, each checked against the engine rather than against a memory of it.
@@ -124,8 +163,175 @@ describe('numbers quoted in prose', () => {
     ['departments with nobody in them', 'select count(*)::int as n from departments d where not exists (select 1 from employees e where e.dept_id = d.id)', 1_678],
     ['the ceiling on group by dept_id', 'select (select count(*) from departments) + 1 as n', 4_538],
     ['the top salary', 'select max(salary)::int as n from employees', 144_000],
+    // sql-06-join. Every one of these is printed in the lesson text, and three of them are
+    // printed as arithmetic a learner can check, so a drifting seed must break the build
+    // rather than quietly make the lesson wrong.
+    [
+      'rows the inner join returns',
+      'select count(*)::int as n from departments d join employees e on e.dept_id = d.id',
+      22_578,
+    ],
+    [
+      'rows the left join returns',
+      'select count(*)::int as n from departments d left join employees e on e.dept_id = d.id',
+      24_256,
+    ],
+    [
+      'departments actually represented in the join',
+      'select count(*)::int as n from (select distinct d.id from departments d join employees e on e.dept_id = d.id) q',
+      2_859,
+    ],
+    [
+      'the largest single department',
+      'select max(c)::int as n from (select count(*) as c from employees where dept_id is not null group by dept_id) q',
+      129,
+    ],
+    [
+      'departments count, which the lesson reconciles against',
+      'select count(*)::int as n from departments',
+      4_537,
+    ],
+    // sql-07-join-fix. The lesson hands the learner a broken query and asks them to diagnose
+    // it from the numbers, so every number it shows them has to be the engine's.
+    [
+      'budgets rows',
+      'select count(*)::int as n from budgets',
+      13_611,
+    ],
+    [
+      'rows the broken join returns',
+      'select count(*)::int as n from departments d join budgets b on b.dept_id = d.id',
+      13_611,
+    ],
+    [
+      'rows the repaired join returns',
+      "select count(*)::int as n from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1'",
+      4_537,
+    ],
+    [
+      'distinct name + amount, the masking attempt that fails',
+      'select count(*)::int as n from (select distinct d.name, b.amount from departments d join budgets b on b.dept_id = d.id) q',
+      13_611,
+    ],
+    [
+      'distinct name alone, which masks the count and keeps the wrong total',
+      'select count(*)::int as n from (select distinct d.name from departments d join budgets b on b.dept_id = d.id) q',
+      4_537,
+    ],
+    [
+      'the Q1 amount the lesson quotes for one department',
+      "select amount::int as n from budgets where dept_id = 1 and period = '2026-Q1'",
+      127_919,
+    ],
+    [
+      'the Q2 amount beside it, which is why DISTINCT cannot help',
+      "select amount::int as n from budgets where dept_id = 1 and period = '2026-Q2'",
+      133_035,
+    ],
   ])('%s', async (_label, sql, expected) => {
     const r = await engine.execute({ sql, datasetId: DATASET.id });
     expect(r.output.value.rows[0]?.[0]).toBe(expected);
   });
 });
+
+describe('sql-07-join-fix: the broken join, the repair, and the arithmetic between them', () => {
+  // This lesson is the one that carries J2 step 6, and its whole method is that the learner
+  // can check the numbers instead of believing them. Sums are asserted as SQL identities
+  // rather than compared in JavaScript, because a bigint total crossing the boundary is the
+  // kind of detail that turns a real failure into a passing test.
+  it.each([
+    [
+      'the broken total is the three quarters added together',
+      "select (select sum(b.amount) from departments d join budgets b on b.dept_id = d.id) = (select sum(amount) from budgets) as ok",
+    ],
+    [
+      'Q1 + Q2 + Q3 equals the broken total exactly',
+      "select (select sum(amount) from budgets where period = '2026-Q1') + (select sum(amount) from budgets where period = '2026-Q2') + (select sum(amount) from budgets where period = '2026-Q3') = (select sum(b.amount) from departments d join budgets b on b.dept_id = d.id) as ok",
+    ],
+    [
+      'the broken row count is exactly three times the repaired one',
+      "select (select count(*) from departments d join budgets b on b.dept_id = d.id) = 3 * (select count(*) from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1') as ok",
+    ],
+    [
+      'every department has all three quarters, so the grain really is 3:1',
+      'select not exists (select 1 from departments d join budgets b on b.dept_id = d.id group by d.id having count(*) <> 3) as ok',
+    ],
+    [
+      'no department is missing a budget row, so a LEFT JOIN would change nothing',
+      'select not exists (select 1 from departments d where not exists (select 1 from budgets b where b.dept_id = d.id)) as ok',
+    ],
+    [
+      'no department has a repeated amount, which is what defeats DISTINCT',
+      'select not exists (select 1 from budgets group by dept_id having count(distinct amount) <> 3) as ok',
+    ],
+  ])('%s', async (_label, sql) => {
+    const r = await engine.execute({ sql, datasetId: DATASET.id });
+    expect(r.output.value.rows[0]?.[0]).toBe(true);
+  });
+
+  it('quotes the two totals the lesson prints, to the rupee', async () => {
+    const r = await engine.execute({
+      sql:
+        "select (select sum(b.amount) from departments d join budgets b on b.dept_id = d.id) = 7912981164 " +
+        "and (select sum(b.amount) from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1') = 2536213307 " +
+        "and (select sum(amount) from budgets where period = '2026-Q2') = 2637659662 " +
+        "and (select sum(amount) from budgets where period = '2026-Q3') = 2739108195 as ok",
+      datasetId: DATASET.id,
+    });
+    expect(r.output.value.rows[0]?.[0]).toBe(true);
+  });
+
+  it('shows the stage ladder for BOTH the broken and the repaired join, and refuses neither', async () => {
+    // The lesson tells the learner to open the Plan tab and read Actual Rows on both sides of
+    // the diagnosis. If either side were refused under S4, that instruction would be a lie.
+    const broken = await engine.execute({
+      sql: 'select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id',
+      datasetId: DATASET.id,
+    });
+    expect(broken.refusals).toEqual([]);
+    expect(broken.planNodes.find((n) => n.nodeType === 'Hash Join')?.actualRows).toBe(13_611);
+
+    const repaired = await engine.execute({
+      sql:
+        "select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1'",
+      datasetId: DATASET.id,
+    });
+    expect(repaired.refusals).toEqual([]);
+    expect(repaired.planNodes.find((n) => n.nodeType === 'Hash Join')?.actualRows).toBe(4_537);
+  });
+
+  it('accepts the WHERE route as well as the ON route, which the explanation promises', async () => {
+    const exercise = WRITE_QUERY.find((e) => e.id === 'sql-07-x3')!;
+    const verdict = await verifyWriteQuery(
+      engine,
+      exercise,
+      "select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id where b.period = '2026-Q1'",
+      { referenceSql: exercise.referenceSql },
+    );
+    expect(verdict.status).toBe('pass');
+  });
+
+  it('marks the unrepaired query wrong, which is the exercise working', async () => {
+    const exercise = WRITE_QUERY.find((e) => e.id === 'sql-07-x3')!;
+    const verdict = await verifyWriteQuery(
+      engine,
+      exercise,
+      'select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id',
+      { referenceSql: exercise.referenceSql },
+    );
+    expect(verdict.status).toBe('fail');
+  });
+
+  it('marks the inflated total wrong even though its SHAPE is right', async () => {
+    // sql-07-x4 returns one row and one column whichever predicate you use. A row-count check
+    // would pass the broken query, so this asserts that the value is what decides it.
+    const exercise = WRITE_QUERY.find((e) => e.id === 'sql-07-x4')!;
+    const verdict = await verifyWriteQuery(
+      engine,
+      exercise,
+      'select sum(b.amount) as total from departments d join budgets b on b.dept_id = d.id',
+      { referenceSql: exercise.referenceSql },
+    );
+    expect(verdict.status).toBe('fail');
+  });
+});
```

---

## Group H - The Data Structures Studio, and the platform changes it needed

The second studio, built on 2026-12-06 under the owner's execution directive. ADR-0015 was written first, because 09-dsa-transition-readiness.md required the provenance semantics to be settled before any DSA code existed. The platform changes are two and both are backwards-compatible: Lesson/Unit/Curriculum generic in the exercise type, and the shared checker widened to settle a write-operations answer. Studios are now code-split, which took initial JS from 101.5 KiB to 72.9 KiB while adding a whole studio.

### `packages/contracts/src/curriculum.ts`

`+64 / -8`

```diff
diff --git a/packages/contracts/src/curriculum.ts b/packages/contracts/src/curriculum.ts
index 2e906df..c673a18 100644
--- a/packages/contracts/src/curriculum.ts
+++ b/packages/contracts/src/curriculum.ts
@@ -87,32 +87,88 @@ export interface LessonBlock {
   readonly body: string;
 }
 
-export interface Lesson {
+/**
+ * Write a sequence of operations that reaches a goal state.
+ *
+ * The data-structure sibling of `WriteQueryExercise`, and deliberately **not** a member of the
+ * `Exercise` union (ADR-0015 decision 5): adding it there would force every exhaustive `switch`
+ * in SQL Studio to carry a branch it can never reach, which `Q-G10` forbids. A studio that needs
+ * this kind declares its own union and parameterises `Lesson`.
+ *
+ * Marked the same way `WriteQueryExercise` is, for the same reason: `referenceOps` and the
+ * learner's own operations are **both executed** against the same engine from the same starting
+ * state, and the resulting structures are compared. A learner who arrives at the right structure
+ * by a different route passes.
+ */
+export interface WriteOperationsExercise extends ExerciseBase {
+  readonly kind: 'write-operations';
+  readonly goal: string;
+  /** Which structure the operations run against, e.g. `bst`. */
+  readonly structure: string;
+  /** The state the learner starts from, as an operation sequence. */
+  readonly setup: ReadonlyArray<string>;
+  readonly starter?: string;
+  /** The operations whose real resulting structure defines "right". Executed, never trusted. */
+  readonly referenceOps: ReadonlyArray<string>;
+  /** A measured counter the answer must also match, when the exercise is about cost. */
+  readonly expectedCounter?: { readonly name: string; readonly value: Tagged<number> };
+}
+
+/**
+ * Write a program that passes a set of cases.
+ *
+ * A sibling of `WriteQueryExercise` and `WriteOperationsExercise`, and not a member of the
+ * shared `Exercise` union for the same reason (ADR-0015 decision 5).
+ *
+ * `cases` is why this works at all. There are unboundedly many correct programs for any task,
+ * so `AC-MVP-06`'s rule — mark by executing, never by matching text — is not a nicety here but
+ * the only method available. More than one case is required by convention rather than by the
+ * type, because a single case is a target to hard-code against rather than a problem to solve.
+ */
+export interface WriteProgramExercise extends ExerciseBase {
+  readonly kind: 'write-program';
+  readonly goal: string;
+  readonly starter?: string;
+  /** Opaque to the platform: the studio's engine defines a case's shape and runs it. */
+  readonly cases: ReadonlyArray<unknown>;
+  /** Shown when the learner asks, after at least one real attempt. */
+  readonly referenceSolution?: string;
+}
+
+/**
+ * A lesson, generic in the exercise shapes its studio uses.
+ *
+ * The default is the shared `Exercise` union, so every existing call site is unchanged. A studio
+ * with a domain-specific exercise kind writes `Lesson<Exercise | MyKind>` (ADR-0015 decision 5).
+ */
+export interface Lesson<E = Exercise> {
   readonly id: string;
   readonly title: string;
   /** One sentence: what the learner will be able to do afterwards. */
   readonly objective: string;
   readonly blocks: ReadonlyArray<LessonBlock>;
-  readonly exercises: ReadonlyArray<Exercise>;
-  /** The query the lesson starts the learner with, if any. */
+  readonly exercises: ReadonlyArray<E>;
+  /** The program the lesson starts the learner with, if any. */
   readonly starter?: string;
   readonly provenance: Extract<Tagged<unknown>, { provenance: 'curated' }>;
 }
 
-export interface Unit {
+export interface Unit<E = Exercise> {
   readonly id: string;
   readonly title: string;
   readonly summary: string;
-  readonly lessons: ReadonlyArray<Lesson>;
+  readonly lessons: ReadonlyArray<Lesson<E>>;
 }
 
-export interface Curriculum {
+export interface Curriculum<E = Exercise> {
   readonly studioId: string;
   readonly title: string;
-  readonly units: ReadonlyArray<Unit>;
+  readonly units: ReadonlyArray<Unit<E>>;
 }
 
 /** Flat, ordered walk of a curriculum — what "next lesson" means. */
-export function lessonOrder(c: Curriculum): ReadonlyArray<{ unit: Unit; lesson: Lesson }> {
+export function lessonOrder<E>(
+  c: Curriculum<E>,
+): ReadonlyArray<{ unit: Unit<E>; lesson: Lesson<E> }> {
   return c.units.flatMap((unit) => unit.lessons.map((lesson) => ({ unit, lesson })));
 }
```

### `packages/curriculum/src/check.ts`

`+42 / -3`

```diff
diff --git a/packages/curriculum/src/check.ts b/packages/curriculum/src/check.ts
index bc79613..659709e 100644
--- a/packages/curriculum/src/check.ts
+++ b/packages/curriculum/src/check.ts
@@ -1,4 +1,8 @@
-import type { Exercise } from '@odyssey/contracts';
+import type {
+  Exercise,
+  WriteOperationsExercise,
+  WriteProgramExercise,
+} from '@odyssey/contracts';
 import { label } from '@odyssey/provenance';
 
 /** What the learner submitted. One shape per exercise kind. */
@@ -6,8 +10,21 @@ export type Answer =
   | { readonly kind: 'choice'; readonly optionId: string }
   | { readonly kind: 'predict'; readonly value: number | null }
   | { readonly kind: 'write-query'; readonly sql: string }
+  | { readonly kind: 'write-operations'; readonly source: string }
+  | { readonly kind: 'write-program'; readonly source: string }
   | { readonly kind: 'explain'; readonly text: string };
 
+/**
+ * Every exercise shape this package can settle.
+ *
+ * `WriteOperationsExercise` is not a member of the shared `Exercise` union by design
+ * (ADR-0015 decision 5), but marking it is emphatically **not** a per-studio concern: the rule
+ * that an exercise whose answer can only be known by running it must be run, never text-matched,
+ * is the platform's (`AC-MVP-06`). So it is settled here, through the same code path, which is
+ * what stops the two studios drifting apart on the one rule that matters most.
+ */
+export type AnyExercise = Exercise | WriteOperationsExercise | WriteProgramExercise;
+
 /**
  * `needs-engine` is a first-class outcome, not an error. It is what the product says when the
  * only honest way to grade an answer is to run it. Since ADR-0007 there IS an engine, so this
@@ -35,7 +52,7 @@ export type CheckOutcome =
   | { readonly status: 'empty'; readonly message: string };
 
 /** True when Odyssey can decide this exercise by itself, with no engine and no human. */
-export function isAutoCheckable(e: Exercise): boolean {
+export function isAutoCheckable(e: AnyExercise): boolean {
   return e.kind === 'choice' || e.kind === 'predict';
 }
 
@@ -47,12 +64,15 @@ export function answerIsEmpty(a: Answer): boolean {
       return a.value === null || Number.isNaN(a.value);
     case 'write-query':
       return a.sql.trim().length === 0;
+    case 'write-operations':
+    case 'write-program':
+      return a.source.trim().length === 0;
     case 'explain':
       return a.text.trim().length === 0;
   }
 }
 
-export function check(exercise: Exercise, answer: Answer): CheckOutcome {
+export function check(exercise: AnyExercise, answer: Answer): CheckOutcome {
   if (exercise.kind !== answer.kind) {
     throw new Error(`check: a ${answer.kind} answer cannot settle a ${exercise.kind} exercise`);
   }
@@ -103,6 +123,25 @@ export function check(exercise: Exercise, answer: Answer): CheckOutcome {
           'compared.',
       };
 
+    case 'write-operations':
+      return {
+        status: 'needs-engine',
+        message:
+          'Odyssey will not mark this by comparing your operations to an answer key. Press Run: ' +
+          'your operations and the reference operations are both executed against the same ' +
+          'engine from the same starting state, and the two resulting structures are compared. ' +
+          'A different route to the right structure passes.',
+      };
+
+    case 'write-program':
+      return {
+        status: 'needs-engine',
+        message:
+          'Odyssey will not mark this by reading your code. Press Run: your program is executed ' +
+          'against every case below, and what it actually produces is what is compared. Any ' +
+          'program that passes every case is right, however you wrote it.',
+      };
+
     case 'explain':
       return {
         status: 'self-check',
```

### `packages/curriculum/src/index.ts`

`+1 / -1`

```diff
diff --git a/packages/curriculum/src/index.ts b/packages/curriculum/src/index.ts
index ae6082f..db1d370 100644
--- a/packages/curriculum/src/index.ts
+++ b/packages/curriculum/src/index.ts
@@ -1,3 +1,3 @@
 export { check, isAutoCheckable, answerIsEmpty } from './check.js';
-export type { Answer, CheckOutcome } from './check.js';
+export type { AnyExercise, Answer, CheckOutcome } from './check.js';
 export { lessonAt, nextLesson, previousLesson, requiredExerciseIds } from './navigate.js';
```

### `apps/web/src/App.tsx`

`+106 / -11`

```diff
diff --git a/apps/web/src/App.tsx b/apps/web/src/App.tsx
index 5554de4..27d6bfa 100644
--- a/apps/web/src/App.tsx
+++ b/apps/web/src/App.tsx
@@ -1,14 +1,61 @@
+import { StateMessage } from '@odyssey/ui';
+import { Suspense, lazy } from 'react';
 import { Shell } from './app/Shell.js';
+import { StudioBoundary } from './app/StudioBoundary.js';
 import { StudioIndex } from './app/StudioIndex.js';
 import { useRoute } from './app/route.js';
-import { SqlStudio } from './studios/sql/SqlStudio.js';
 import { STUDIO_BY_ID } from './studios/registry.js';
 
+/**
+ * Studios are code-split, one chunk each.
+ *
+ * Not a micro-optimisation. A learner opens one studio; eagerly bundling all of them puts every
+ * curriculum and every workspace into the entry chunk, and `ADR-0010`'s budget is what notices.
+ * Measured on 2026-12-06: two eagerly-imported studios put initial JS at **120.3 KiB gzip**
+ * against a 180 KiB budget, so the fourth studio would have broken it. Split, the entry chunk
+ * carries the shell and the registry and nothing a learner has not asked for.
+ *
+ * Splitting makes opening a studio a network request, so it needs both of the states below:
+ * `Suspense` while it arrives, and `StudioBoundary` for when it does not.
+ */
+const SqlStudio = lazy(() =>
+  import('./studios/sql/SqlStudio.js').then((m) => ({ default: m.SqlStudio })),
+);
+const DsaStudio = lazy(() =>
+  import('./studios/dsa/DsaStudio.js').then((m) => ({ default: m.DsaStudio })),
+);
+const ProgStudio = lazy(() =>
+  import('./studios/prog/ProgStudio.js').then((m) => ({ default: m.ProgStudio })),
+);
+const EngStudio = lazy(() =>
+  import('./studios/eng/EngStudio.js').then((m) => ({ default: m.EngStudio })),
+);
+const SysStudio = lazy(() =>
+  import('./studios/sysdesign/SysStudio.js').then((m) => ({ default: m.SysStudio })),
+);
+const LldStudio = lazy(() =>
+  import('./studios/lld/LldStudio.js').then((m) => ({ default: m.LldStudio })),
+);
+const ProjectStudio = lazy(() =>
+  import('./studios/projects/ProjectStudio.js').then((m) => ({ default: m.ProjectStudio })),
+);
+/**
+ * Split like a studio, and for a sharper reason: the dashboard reports progress across all six
+ * curricula, so it imports all six. Measured on 2026-12-06, importing it eagerly took initial
+ * JS from 73.7 KiB to **125.8 KiB** — every learner downloading every lesson's text to read the
+ * front page. Lazy, that content lands in the dashboard's own chunk.
+ */
+const Dashboard = lazy(() =>
+  import('./app/Dashboard.js').then((m) => ({ default: m.Dashboard })),
+);
+
 export function App() {
   const [route, setRoute] = useRoute();
-  const studio =
-    route.view === 'studio' ? (STUDIO_BY_ID.get(route.studioId) ?? null) : null;
+  const isProjects = route.view === 'studio' && route.studioId === 'projects';
+  const isDashboard = route.view === 'studio' && route.studioId === 'progress';
+  const studio = route.view === 'studio' ? (STUDIO_BY_ID.get(route.studioId) ?? null) : null;
   const available = studio !== null && studio.status === 'available';
+  const lessonId = route.view === 'studio' ? route.lessonId : null;
 
   function open(id: string) {
     const target = STUDIO_BY_ID.get(id);
@@ -16,19 +63,67 @@ export function App() {
     setRoute({ view: 'studio', studioId: id, lessonId: null });
   }
 
+  const home = () => setRoute({ view: 'index' });
+  const goToLesson = (studioId: string) => (id: string) =>
+    setRoute({ view: 'studio', studioId, lessonId: id });
+
   return (
     <Shell
       studio={available ? studio : null}
-      onHome={() => setRoute({ view: 'index' })}
+      onHome={home}
       onOpenStudio={open}
+      onOpenProjects={() => setRoute({ view: 'studio', studioId: 'projects', lessonId: null })}
+      projectsActive={isProjects}
+      onOpenProgress={() => setRoute({ view: 'studio', studioId: 'progress', lessonId: null })}
+      progressActive={isDashboard}
     >
-      {available && studio !== null ? (
-        <SqlStudio
-          lessonId={route.view === 'studio' ? route.lessonId : null}
-          onLessonChange={(lessonId) =>
-            setRoute({ view: 'studio', studioId: studio.id, lessonId })
-          }
-        />
+      {isDashboard ? (
+        <StudioBoundary key="progress" studioTitle="Progress" onHome={home}>
+          <Suspense fallback={<StateMessage kind="loading" heading="Opening your progress…" />}>
+            <Dashboard
+              onOpenStudio={open}
+              onOpenProjects={() =>
+                setRoute({ view: 'studio', studioId: 'projects', lessonId: null })
+              }
+            />
+          </Suspense>
+        </StudioBoundary>
+      ) : isProjects ? (
+        <StudioBoundary key="projects" studioTitle="Project Lab" onHome={home}>
+          <Suspense
+            fallback={
+              <StateMessage kind="loading" heading="Opening the Project Lab…">
+                <p>Its workspace is a separate download, so it arrives a moment after the shell.</p>
+              </StateMessage>
+            }
+          >
+            <ProjectStudio />
+          </Suspense>
+        </StudioBoundary>
+      ) : available && studio !== null ? (
+        <StudioBoundary key={studio.id} studioTitle={studio.title} onHome={home}>
+          <Suspense
+            fallback={
+              <StateMessage kind="loading" heading={`Opening the ${studio.title} studio…`}>
+                <p>Its workspace is a separate download, so it arrives a moment after the shell.</p>
+              </StateMessage>
+            }
+          >
+            {studio.id === 'dsa' ? (
+              <DsaStudio lessonId={lessonId} onLessonChange={goToLesson(studio.id)} />
+            ) : studio.id === 'programming' ? (
+              <ProgStudio lessonId={lessonId} onLessonChange={goToLesson(studio.id)} />
+            ) : studio.id === 'engineering' ? (
+              <EngStudio lessonId={lessonId} onLessonChange={goToLesson(studio.id)} />
+            ) : studio.id === 'system-design' ? (
+              <SysStudio lessonId={lessonId} onLessonChange={goToLesson(studio.id)} />
+            ) : studio.id === 'lld' ? (
+              <LldStudio lessonId={lessonId} onLessonChange={goToLesson(studio.id)} />
+            ) : (
+              <SqlStudio lessonId={lessonId} onLessonChange={goToLesson(studio.id)} />
+            )}
+          </Suspense>
+        </StudioBoundary>
       ) : (
         <StudioIndex onOpen={open} />
       )}
```

### `apps/web/src/studios/registry.ts`

`+15 / -5`

```diff
diff --git a/apps/web/src/studios/registry.ts b/apps/web/src/studios/registry.ts
index 429a144..e067c3d 100644
--- a/apps/web/src/studios/registry.ts
+++ b/apps/web/src/studios/registry.ts
@@ -35,35 +35,45 @@ export const STUDIOS: ReadonlyArray<Studio> = [
     accent: 'dsa',
     title: 'Data Structures',
     summary: 'Watch a structure change as the algorithm touches it, step by step.',
-    status: 'planned',
+    /**
+     * Flipped from `planned` on 2026-12-06, and deliberately last:
+     * `09-dsa-transition-readiness.md` §5 required the provenance semantics to be settled
+     * before any code existed, so the order was ADR-0015, then the engine and its tests, then
+     * the curriculum and its re-measured figures, then the workspace, then this line.
+     */
+    status: 'available',
   },
   {
     id: 'programming',
     accent: 'programming',
     title: 'Programming',
     summary: 'Run a program and inspect the state it moved through, not just what it printed.',
-    status: 'planned',
+    /** Flipped 2026-12-06, after the Ody interpreter and its 41 tests existed. */
+    status: 'available',
   },
   {
     id: 'system-design',
     accent: 'system-design',
     title: 'System Design',
     summary: 'Build a system under load and find where it stops being able to answer.',
-    status: 'planned',
+    /** Flipped 2026-12-06. Every figure it shows is `modelled`, and it says so. */
+    status: 'available',
   },
   {
     id: 'lld',
     accent: 'lld',
     title: 'Low-Level Design',
     summary: 'Shape a design, then change a requirement and see what it costs you.',
-    status: 'planned',
+    /** Flipped 2026-12-06. Reports structural facts, never a score. */
+    status: 'available',
   },
   {
     id: 'engineering',
     accent: 'engineering',
     title: 'Engineering Practice',
     summary: 'Review, debug and reason about code someone else wrote.',
-    status: 'planned',
+    /** Flipped 2026-12-06. M09 tranches 1 and 2 only; tranche 3 stays research-required. */
+    status: 'available',
   },
 ];
 
```

### `apps/web/src/studios/sql/LessonPanel.tsx`

`+2 / -1`

```diff
diff --git a/apps/web/src/studios/sql/LessonPanel.tsx b/apps/web/src/studios/sql/LessonPanel.tsx
index 58467b6..2fd466d 100644
--- a/apps/web/src/studios/sql/LessonPanel.tsx
+++ b/apps/web/src/studios/sql/LessonPanel.tsx
@@ -3,6 +3,7 @@ import { label } from '@odyssey/provenance';
 import type { WriteQueryVerdict } from '@odyssey/engine-sql';
 import type { Progress } from '@odyssey/progress';
 import { Button } from '@odyssey/ui';
+import { RichText } from '../../learning/RichText.js';
 import { ExerciseCard } from './ExerciseCard.js';
 import './LessonPanel.css';
 
@@ -51,7 +52,7 @@ export function LessonPanel({
 
       {lesson.blocks.map((b, i) => (
         <p className="lesson__block u-measure" data-kind={b.kind} key={i}>
-          {b.body}
+          <RichText>{b.body}</RichText>
         </p>
       ))}
 
```

### `e2e/acceptance.spec.ts`

`+1 / -5`

```diff
diff --git a/e2e/acceptance.spec.ts b/e2e/acceptance.spec.ts
index bec8f70..4d4488b 100644
--- a/e2e/acceptance.spec.ts
+++ b/e2e/acceptance.spec.ts
@@ -1,4 +1,5 @@
 import { expect, test, type Page } from '@playwright/test';
+import { showPane } from './actions.js';
 
 /**
  * THE ACCEPTANCE GAPS, CLOSED IN A REAL BROWSER.
@@ -13,11 +14,6 @@ import { expect, test, type Page } from '@playwright/test';
 const LESSON_1 = '/#/sql/sql-01-select';
 const LESSON_2 = '/#/sql/sql-02-where';
 
-async function showPane(page: Page, name: 'Read' | 'Write' | 'Result' | 'Schema') {
-  const tab = page.getByRole('tab', { name, exact: true });
-  if (await tab.isVisible()) await tab.click();
-}
-
 const predict = (page: Page) => page.locator('section[aria-label="Exercise 2"]');
 
 test.describe('Q-G3 — locking a prediction', () => {
```

### `e2e/reliability.spec.ts`

`+1 / -11`

```diff
diff --git a/e2e/reliability.spec.ts b/e2e/reliability.spec.ts
index d3804cc..51d0c31 100644
--- a/e2e/reliability.spec.ts
+++ b/e2e/reliability.spec.ts
@@ -1,4 +1,5 @@
 import { expect, test, type ConsoleMessage, type Page } from '@playwright/test';
+import { showPane } from './actions.js';
 
 /**
  * `Q-G7` — NO UNHANDLED REJECTION AND NO CONSOLE ERROR ON THE TEN CORE FLOWS.
@@ -31,17 +32,6 @@ async function grantEngine(page: Page): Promise<void> {
   await page.addInitScript(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
 }
 
-async function showPane(page: Page, name: 'Read' | 'Write' | 'Result' | 'Schema'): Promise<void> {
-  const tab = page.getByRole('tab', { name, exact: true });
-  if (await tab.isVisible()) {
-    await tab.click();
-    return;
-  }
-  if (name === 'Schema') {
-    const drawer = page.getByRole('button', { name: /^Schema: / });
-    if (await drawer.isVisible()) await drawer.click();
-  }
-}
 
 async function run(page: Page, sql: string): Promise<void> {
   await showPane(page, 'Write');
```

### `e2e/studio.spec.ts`

`+43 / -4`

```diff
diff --git a/e2e/studio.spec.ts b/e2e/studio.spec.ts
index b33d41e..22998f6 100644
--- a/e2e/studio.spec.ts
+++ b/e2e/studio.spec.ts
@@ -1,10 +1,10 @@
 import { expect, test } from '@playwright/test';
+import { showPane } from './actions.js';
 
-/** On the 375px layout the four panes are tabs, so reaching the editor means selecting one.
+/** On the 375px layout the panes are tabs, so reaching the editor means selecting one.
  *  On wider layouts the tablist is hidden and every pane is already on screen. */
 async function openWritePane(page: import('@playwright/test').Page) {
-  const tab = page.getByRole('tab', { name: 'Write' });
-  if (await tab.isVisible()) await tab.click();
+  await showPane(page, 'Write');
 }
 
 // ADR-0011 §4 — rendered verification. These run at 375, 768 and 1280 (playwright.config.ts),
@@ -139,8 +139,10 @@ test('the studio accent is applied and the active studio is marked in the rail',
 
 test('every studio in the rail declares its own accent, and they are all different', async ({ page }) => {
   await page.goto('/');
+  // `li[data-studio]`, not every rail item: the rail also carries the Project Lab, which is
+  // not a studio and deliberately declares no accent of its own.
   const accents = await page.evaluate(() =>
-    [...document.querySelectorAll('.rail__list > li')].map((li) =>
+    [...document.querySelectorAll('.rail__list > li[data-studio]')].map((li) =>
       getComputedStyle(li).getPropertyValue('--c-accent').trim(),
     ),
   );
@@ -179,3 +181,40 @@ test('no element renders unreadable text on its own background', async ({ page }
   });
   expect(invisible).toEqual([]);
 });
+
+/**
+ * AC-MVP-22 — "keyboard-only operation of every function INCLUDING EXECUTE."
+ *
+ * The editor prints "Press Ctrl+Enter, or Cmd+Enter, to run" on screen, so this is a promise
+ * the product makes to a keyboard user in visible text. It was implemented in SqlEditor.tsx and
+ * nothing tested it, which is how a promise like that rots. Gate G-F.
+ *
+ * This runs the real engine: no mouse click lands on Run query anywhere below.
+ */
+test('a query can be run from the keyboard alone, with no pointer at all (AC-MVP-22)', async ({
+  page,
+}) => {
+  await page.addInitScript(() => {
+    Object.defineProperty(navigator, 'connection', {
+      configurable: true,
+      value: { effectiveType: '4g', downlink: 30, rtt: 50, addEventListener() {}, removeEventListener() {} },
+    });
+  });
+  await page.goto('/#/sql/sql-02-where');
+  await page.evaluate(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
+  await page.reload();
+  await openWritePane(page);
+
+  // By accessible name, not by tag: lesson 2 has a second textarea for its write-query
+  // exercise, and a keyboard user distinguishes them by their labels, so the test should too.
+  const editor = page.getByRole('textbox', { name: 'Your SQL query' });
+  await editor.focus();
+  await expect(editor).toBeFocused();
+
+  await editor.fill('select count(*) as n from employees');
+  await page.keyboard.press('Control+Enter');
+
+  // The engine has to download and start, so this is the slow assertion in the suite.
+  await expect(page.locator('.results__count')).toContainText(/row/, { timeout: 120_000 });
+  await expect(page.locator('.results__count')).toContainText('1 row');
+});
```

### `tsconfig.json`

`+15 / -0`

```diff
diff --git a/tsconfig.json b/tsconfig.json
index 0b2abd6..f8bae64 100644
--- a/tsconfig.json
+++ b/tsconfig.json
@@ -19,6 +19,21 @@
     {
       "path": "./packages/engine-sql"
     },
+    {
+      "path": "./packages/engine-dsa"
+    },
+    {
+      "path": "./packages/engine-prog"
+    },
+    {
+      "path": "./packages/engine-git"
+    },
+    {
+      "path": "./packages/engine-sysdesign"
+    },
+    {
+      "path": "./packages/engine-lld"
+    },
     {
       "path": "./packages/persistence"
     },
```

### `apps/web/tsconfig.json`

`+15 / -0`

```diff
diff --git a/apps/web/tsconfig.json b/apps/web/tsconfig.json
index 3af6ba6..b8fd42c 100644
--- a/apps/web/tsconfig.json
+++ b/apps/web/tsconfig.json
@@ -24,6 +24,21 @@
     {
       "path": "../../packages/engine-sql"
     },
+    {
+      "path": "../../packages/engine-dsa"
+    },
+    {
+      "path": "../../packages/engine-git"
+    },
+    {
+      "path": "../../packages/engine-lld"
+    },
+    {
+      "path": "../../packages/engine-sysdesign"
+    },
+    {
+      "path": "../../packages/engine-prog"
+    },
     {
       "path": "../../packages/persistence"
     },
```

### `apps/web/package.json`

`+5 / -0`

```diff
diff --git a/apps/web/package.json b/apps/web/package.json
index 0fa35b5..b7ae8b7 100644
--- a/apps/web/package.json
+++ b/apps/web/package.json
@@ -10,6 +10,11 @@
   },
   "dependencies": {
     "@odyssey/contracts": "0.1.0-dev",
+    "@odyssey/engine-git": "0.1.0-dev",
+    "@odyssey/engine-lld": "0.1.0-dev",
+    "@odyssey/engine-sysdesign": "0.1.0-dev",
+    "@odyssey/engine-dsa": "0.1.0-dev",
+    "@odyssey/engine-prog": "0.1.0-dev",
     "@odyssey/engine-sql": "0.1.0-dev",
     "@odyssey/persistence": "0.1.0-dev",
     "@odyssey/provenance": "0.1.0-dev",
```

### `README.md`

`+57 / -19`

```diff
diff --git a/README.md b/README.md
index b47a37f..ff84214 100644
--- a/README.md
+++ b/README.md
@@ -36,12 +36,27 @@ runs **real engines** — a real PostgreSQL, a real compiler — and shows the l
 
 ## Scope right now
 
-Odyssey's full vision spans eight modules. **We are building one of them first, properly.**
+Odyssey's full vision spans eight modules. **Six studios of the first release are built; the rest are honestly absent.**
 
-- **v0.1 (MVP): SQL Mastery Studio** — a real PostgreSQL running in the browser via
-  WebAssembly, a full SQL curriculum, a query workspace, and honest visual execution.
-- **v0.2+ :** the remaining seven modules, in the dependency order set out in
-  [`docs/phase0/05-feature-inventory-and-dependencies.md`](docs/phase0/05-feature-inventory-and-dependencies.md).
+**Six studios and a project lab**, each with its own workspace, its own execution model, and
+its own idea of what evidence looks like:
+
+| Studio | What it runs | What makes it its own |
+|---|---|---|
+| **SQL** | Real PostgreSQL 19.0, in WebAssembly | An execution spine that **refuses** a stage the query plan cannot corroborate |
+| **Data Structures** | Instrumented implementations; counters incremented where the work happens | A reversible step timeline, and invariants checked after every step |
+| **Programming** | **Ody**, Odyssey's own teaching language, interpreted here | A debugger: current line, variables in scope, and a real call stack |
+| **Engineering Practice** | A Git object model with genuine three-way merges | Conflicts the merge algorithm produced, with the merge base shown |
+| **System Design** | A queueing model whose assumptions are a pane, not a footnote | Everything tagged `modelled`; *unbounded* rather than a made-up number at capacity |
+| **Low-Level Design** | A design checker over your own class model | Findings derived from counts, never a score; code generated from the diagram |
+| **Project Lab** | The twelve-part project structure | A decision journal whose consequences appear only when a requirement changes |
+
+**Nobody has reviewed any of the 37 lessons.** Every one says so on its own page, because the
+data says `reviewedBy: null` rather than because a disclaimer was written. That is gate `G-E`,
+it is mandatory, and it is open.
+
+Later versions add the remaining modules in the dependency order set out in
+[`docs/phase0/05-feature-inventory-and-dependencies.md`](docs/phase0/05-feature-inventory-and-dependencies.md).
 
 Why one module and not eight: [`ADR-0001`](docs/decisions/ADR-0001-mvp-first-scoping.md).
 Why SQL first: [`ADR-0002`](docs/decisions/ADR-0002-sql-studio-as-anchor.md).
@@ -58,6 +73,11 @@ The three documents worth reading before any others:
 2. [`06-risk-register.md`](docs/phase0/06-risk-register.md) — the honest list of what can kill this project.
 3. [`09-phase1-research-plan.md`](docs/phase0/09-phase1-research-plan.md) — what happens next.
 
+**Adding a lesson?** Read **[`docs/content/AUTHORING-GUIDE.md`](docs/content/AUTHORING-GUIDE.md)**.
+It is the only document you need: five commands to a running application, where the content lives,
+the four exercise kinds and when each one is honest, the provenance rule, and how the test suite
+re-measures every figure you print against the real engine.
+
 ---
 
 ## Non-negotiable product rules
@@ -90,23 +110,22 @@ odyssey/
 ├─ docs/                ← all product, architecture and research documentation
 │  ├─ phase0/           ← product discovery (complete)
 │  └─ decisions/        ← architecture decision records + decision log
-└─ (application code — Phase 4 onward, intentionally absent)
+├─ apps/web/              the application — React + Vite, the SQL studio lives here
+├─ packages/              contracts, provenance, the PGlite engine, UI, persistence, progress
+└─ e2e/ scripts/          the browser suite, and the lints and budget checks
 ```
 
 ---
 
 ## Version control
 
-This project is **not** yet a git repository, by choice — the owner runs all git commands.
-To put Phase 0 under version control, run these from `E:\odyssey`:
+This project **is** a git repository, on `main`, with a public remote at
+[`TheParthi/Odyssey`](https://github.com/TheParthi/Odyssey). CI runs on every push and every
+pull request: [`.github/workflows/check.yml`](.github/workflows/check.yml).
 
-```sh
-git init                 # create a new local repository in this folder
-git add docs README.md    # stage only the docs (no blanket 'git add .')
-git status               # confirm exactly what is staged before committing
-```
-
-Then review and commit. Nothing here touches a remote until you decide to add one.
+The owner runs every command that changes git state — staging, committing, pushing, branching.
+Nothing stages itself, and there is no blanket `git add .` anywhere in this project's
+instructions.
 
 ---
 
@@ -116,33 +135,52 @@ Then review and commit. Nothing here touches a remote until you decide to add on
 npm install
 npm run dev        # Vite dev server
 npm run build      # production build + the ADR-0010 payload budget check
-npm run check      # typecheck, token lint, provenance lint, contrast gate, unit tests
+npm run check      # typecheck, 4 lints (tokens, provenance, test timeouts, contrast), unit tests
 npm run test:e2e   # Playwright, at 375 / 768 / 1280
 ```
 
 ### Workspace layout (ADR-0006)
 
 ```
-apps/web/                   the shipped application; the SQL studio lives in src/studios/sql
+apps/web/                   the shipped application; each studio lives in src/studios/<id>
+apps/web/src/learning/      what the studios share: inline prose rendering, conformance tests
 packages/contracts/         the platform vocabulary. Types only, zero runtime dependencies
 packages/provenance/        Tagged<T>, the four constructors, S4's refusal rule, mintReal
 packages/curriculum/        exercise checking — including what Odyssey refuses to mark
 packages/progress/          attempts, hints, completion and history, as a pure reduction
 packages/ui/                design tokens and primitives
 packages/engine-sql/        the SQL adapter boundary and the PGlite engine behind it
+packages/engine-dsa/        instrumented data structures; counters are residue, not assertions
+packages/engine-prog/       the Ody interpreter: lexer, parser, evaluator, test harness
+packages/engine-git/        a real Git object model, including three-way merge
+packages/engine-sysdesign/  a queueing model that states its assumptions
+packages/engine-lld/        a design checker: structural facts, no score
 packages/persistence/       local-first storage and the three load states
 ```
 
+Every engine runs in Node with no browser, which is why every figure a lesson prints can be
+re-measured by a test rather than trusted.
+
 ### The engine
 
 Pressing **Run query** starts **PGlite 0.6.1** — real PostgreSQL 19.0 compiled to WebAssembly —
-inside a Web Worker in the page, seeds a deterministic 22,685-row dataset, and runs your SQL.
+inside a Web Worker in the page, seeds a deterministic 40,833-row dataset, and runs your SQL.
 Results, timings and execution plans are the engine's own. ADR-0007 records the decision.
 
-Reading a lesson downloads none of it. The first visit is **93 KiB gzip** of JavaScript; the
+Reading a lesson downloads none of it. The first visit is **74.0 KiB gzip** of JavaScript —
+*less* than when there was one studio, because every studio, the project lab and the dashboard
+are code-split, so opening SQL downloads none of the other five; the
 engine's 3.8 MiB arrives only when a learner asks for it, and on a slow or unreported
 connection they are asked first, with the measured cost in front of them. The build fails if
 the engine ever reappears in the initial download.
 
 There is still no mock that returns rows. When the engine is absent — declined, cancelled, or
 a failed download — the product says so and shows nothing.
+
+The Data Structures engine is different in one honest respect and the product does not pretend
+otherwise: it is a few kilobytes of TypeScript rather than a 3.8 MiB WebAssembly build, so there
+is **no download and no opt-in gate**. It still runs in a Web Worker, and a worker that fails to
+start is reported rather than hidden. What makes its numbers `real` is the same thing as PGlite's
+— they are the residue of an execution that happened — not that an outside authority vouched for
+them. Where a node is *drawn* is tagged `derived`, and an asymptotic bound is tagged `curated`
+and cited, because no execution can produce a theorem.
```

---

## Group I - Four more studios, the project lab, the dashboard, and what they needed

Programming (M01), Engineering Practice (M09 tranches 1-2), System Design (M07), Low-Level Design (M05), the M10 project lab and a cross-studio dashboard. Five new engines, each tested in Node before its studio existed. The platform changes are small and additive: a write-program exercise kind, a [data-studio-workspace] contract, and a clear() on the progress store. Initial JS is 74.0 KiB with six studios, against 101.5 KiB with one, because everything is code-split.

### `apps/web/src/studios/sql/SqlStudio.tsx`

`+8 / -1`

```diff
diff --git a/apps/web/src/studios/sql/SqlStudio.tsx b/apps/web/src/studios/sql/SqlStudio.tsx
index b20dfd5..486a93d 100644
--- a/apps/web/src/studios/sql/SqlStudio.tsx
+++ b/apps/web/src/studios/sql/SqlStudio.tsx
@@ -141,6 +141,13 @@ export function SqlStudio({
           kind: 'fault',
           message,
           ...(fault?.remedy === undefined ? {} : { remedy: fault.remedy }),
+          // J1 step 7 asks for the plain-English line ABOVE the raw engine error, "pointing at
+          // the position". PostgreSQL reports a 1-based character offset for most syntax and
+          // name faults; it was already captured on SqlFault and was being dropped here, so
+          // the interface could say what went wrong but not where. Carrying the learner's own
+          // text through with it is what lets the panel point at the character rather than
+          // describe it: nothing is re-parsed and nothing is guessed.
+          ...(fault?.offset === undefined ? {} : { offset: fault.offset, sql: text }),
         });
         setHistory((h) =>
           remember(h, {
@@ -325,7 +332,7 @@ export function SqlStudio({
   );
 
   return (
-    <div className="studio" data-active-pane={pane}>
+    <div className="studio" data-studio-workspace="sql" data-active-pane={pane}>
       <div className="studio__tabs" role="tablist" aria-label="Workspace panes">
         {PANES.map((p) => (
           <button
```

### `apps/web/src/studios/dsa/DsaStudio.tsx` - new file, 420 lines

### `apps/web/src/studios/dsa/DsaStudio.css` - new file, 330 lines

### `apps/web/src/studios/dsa/WorkspacePanels.css` - new file, 240 lines

### `apps/web/src/app/Shell.tsx`

`+53 / -0`

```diff
diff --git a/apps/web/src/app/Shell.tsx b/apps/web/src/app/Shell.tsx
index 098edbb..49e23a6 100644
--- a/apps/web/src/app/Shell.tsx
+++ b/apps/web/src/app/Shell.tsx
@@ -22,11 +22,20 @@ export function Shell({
   studio,
   onHome,
   onOpenStudio,
+  onOpenProjects,
+  projectsActive = false,
+  onOpenProgress,
+  progressActive = false,
   children,
 }: {
   studio: Studio | null;
   onHome: () => void;
   onOpenStudio: (id: string) => void;
+  /** The Project Lab is not a studio: it is one long piece of work, so it sits apart. */
+  onOpenProjects: () => void;
+  projectsActive?: boolean;
+  onOpenProgress: () => void;
+  progressActive?: boolean;
   children: ReactNode;
 }) {
   // Lazy initialiser, NOT an effect. Reading the stored choice in an effect left a window in
@@ -83,6 +92,43 @@ export function Shell({
           })}
         </ul>
 
+        <p className="rail__section">You</p>
+        <ul className="rail__list">
+          {/* Neither of these declares `data-studio`: they are not studios and must not claim
+              a studio accent. Giving the Project Lab engineering's made two rail entries share
+              one colour, which the "every studio declares its own accent" test caught. */}
+          <li>
+            <Tooltip label="Where you are, across every studio">
+              <button
+                className="rail__item"
+                type="button"
+                aria-current={progressActive ? 'page' : undefined}
+                onClick={onOpenProgress}
+              >
+                <span className="rail__icon">
+                  <StudioIcon studio="dsa" />
+                </span>
+                <span className="rail__name">Progress</span>
+              </button>
+            </Tooltip>
+          </li>
+          <li>
+            <Tooltip label="Project Lab — build something end to end">
+              <button
+                className="rail__item"
+                type="button"
+                aria-current={projectsActive ? 'page' : undefined}
+                onClick={onOpenProjects}
+              >
+                <span className="rail__icon">
+                  <StudioIcon studio="engineering" />
+                </span>
+                <span className="rail__name">Project Lab</span>
+              </button>
+            </Tooltip>
+          </li>
+        </ul>
+
         <div className="rail__foot">
           <Select
             label="Theme"
@@ -123,6 +169,13 @@ export function Shell({
         </header>
 
         <main className="shell__main" id="workspace">
+          {/* A studio page's top-level heading. The studio index renders its own visible <h1>;
+              a studio page's visible hierarchy starts at the lesson title, which is an <h2>,
+              so without this the page had no <h1> at all and a screen-reader user had no
+              top-level landmark to orient by. Hidden rather than drawn because the studio name
+              is already on screen in the breadcrumb — this adds the semantics, not a second
+              copy of the words. G-F / AC-MVP-23. */}
+          {studio !== null && <h1 className="u-visually-hidden">{studio.title} studio</h1>}
           {children}
         </main>
       </div>
```

### `packages/progress/src/store.ts`

`+17 / -0`

```diff
diff --git a/packages/progress/src/store.ts b/packages/progress/src/store.ts
index 2a55611..2017978 100644
--- a/packages/progress/src/store.ts
+++ b/packages/progress/src/store.ts
@@ -69,4 +69,21 @@ export class ProgressStore {
   export(progress: Progress): string {
     return JSON.stringify(progress, null, 2);
   }
+
+  /**
+   * Remove everything Odyssey has stored for this learner.
+   *
+   * The crumb goes too. Keeping it would make the next visit report progress as *lost* —
+   * which is the state for *something went wrong*, and a deletion the learner asked for is
+   * not that. Telling someone their data was lost when they deleted it is a small lie that
+   * would undermine every other state this store distinguishes.
+   */
+  clear(): void {
+    try {
+      localStorage.removeItem(KEY);
+      localStorage.removeItem(CRUMB);
+    } catch {
+      /* Storage refused. There is nothing further to try, and nothing was claimed. */
+    }
+  }
 }
```

### `e2e/studio.spec.ts`

`+43 / -4`

```diff
diff --git a/e2e/studio.spec.ts b/e2e/studio.spec.ts
index b33d41e..22998f6 100644
--- a/e2e/studio.spec.ts
+++ b/e2e/studio.spec.ts
@@ -1,10 +1,10 @@
 import { expect, test } from '@playwright/test';
+import { showPane } from './actions.js';
 
-/** On the 375px layout the four panes are tabs, so reaching the editor means selecting one.
+/** On the 375px layout the panes are tabs, so reaching the editor means selecting one.
  *  On wider layouts the tablist is hidden and every pane is already on screen. */
 async function openWritePane(page: import('@playwright/test').Page) {
-  const tab = page.getByRole('tab', { name: 'Write' });
-  if (await tab.isVisible()) await tab.click();
+  await showPane(page, 'Write');
 }
 
 // ADR-0011 §4 — rendered verification. These run at 375, 768 and 1280 (playwright.config.ts),
@@ -139,8 +139,10 @@ test('the studio accent is applied and the active studio is marked in the rail',
 
 test('every studio in the rail declares its own accent, and they are all different', async ({ page }) => {
   await page.goto('/');
+  // `li[data-studio]`, not every rail item: the rail also carries the Project Lab, which is
+  // not a studio and deliberately declares no accent of its own.
   const accents = await page.evaluate(() =>
-    [...document.querySelectorAll('.rail__list > li')].map((li) =>
+    [...document.querySelectorAll('.rail__list > li[data-studio]')].map((li) =>
       getComputedStyle(li).getPropertyValue('--c-accent').trim(),
     ),
   );
@@ -179,3 +181,40 @@ test('no element renders unreadable text on its own background', async ({ page }
   });
   expect(invisible).toEqual([]);
 });
+
+/**
+ * AC-MVP-22 — "keyboard-only operation of every function INCLUDING EXECUTE."
+ *
+ * The editor prints "Press Ctrl+Enter, or Cmd+Enter, to run" on screen, so this is a promise
+ * the product makes to a keyboard user in visible text. It was implemented in SqlEditor.tsx and
+ * nothing tested it, which is how a promise like that rots. Gate G-F.
+ *
+ * This runs the real engine: no mouse click lands on Run query anywhere below.
+ */
+test('a query can be run from the keyboard alone, with no pointer at all (AC-MVP-22)', async ({
+  page,
+}) => {
+  await page.addInitScript(() => {
+    Object.defineProperty(navigator, 'connection', {
+      configurable: true,
+      value: { effectiveType: '4g', downlink: 30, rtt: 50, addEventListener() {}, removeEventListener() {} },
+    });
+  });
+  await page.goto('/#/sql/sql-02-where');
+  await page.evaluate(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
+  await page.reload();
+  await openWritePane(page);
+
+  // By accessible name, not by tag: lesson 2 has a second textarea for its write-query
+  // exercise, and a keyboard user distinguishes them by their labels, so the test should too.
+  const editor = page.getByRole('textbox', { name: 'Your SQL query' });
+  await editor.focus();
+  await expect(editor).toBeFocused();
+
+  await editor.fill('select count(*) as n from employees');
+  await page.keyboard.press('Control+Enter');
+
+  // The engine has to download and start, so this is the slow assertion in the suite.
+  await expect(page.locator('.results__count')).toContainText(/row/, { timeout: 120_000 });
+  await expect(page.locator('.results__count')).toContainText('1 row');
+});
```

### `e2e/prog.spec.ts` - new file, 225 lines

---

## Group B - The error position, for `J1` step 7

`J1` step 7 asks for *a plain-English error above the raw engine error, pointing at the position.* The heading and the raw message were already there. PostgreSQL's 1-based character offset was already parsed onto `SqlFault` and was then dropped before it reached the interface, so the product could say what was wrong but not where. It now echoes the learner's own line with a caret under it, renders nothing at all when the engine reported no offset, and keeps the caret row out of the accessibility tree with an equivalent sentence beside it.

### `apps/web/src/studios/sql/SqlStudio.tsx`

`+8 / -1`

```diff
diff --git a/apps/web/src/studios/sql/SqlStudio.tsx b/apps/web/src/studios/sql/SqlStudio.tsx
index b20dfd5..486a93d 100644
--- a/apps/web/src/studios/sql/SqlStudio.tsx
+++ b/apps/web/src/studios/sql/SqlStudio.tsx
@@ -141,6 +141,13 @@ export function SqlStudio({
           kind: 'fault',
           message,
           ...(fault?.remedy === undefined ? {} : { remedy: fault.remedy }),
+          // J1 step 7 asks for the plain-English line ABOVE the raw engine error, "pointing at
+          // the position". PostgreSQL reports a 1-based character offset for most syntax and
+          // name faults; it was already captured on SqlFault and was being dropped here, so
+          // the interface could say what went wrong but not where. Carrying the learner's own
+          // text through with it is what lets the panel point at the character rather than
+          // describe it: nothing is re-parsed and nothing is guessed.
+          ...(fault?.offset === undefined ? {} : { offset: fault.offset, sql: text }),
         });
         setHistory((h) =>
           remember(h, {
@@ -325,7 +332,7 @@ export function SqlStudio({
   );
 
   return (
-    <div className="studio" data-active-pane={pane}>
+    <div className="studio" data-studio-workspace="sql" data-active-pane={pane}>
       <div className="studio__tabs" role="tablist" aria-label="Workspace panes">
         {PANES.map((p) => (
           <button
```

### `apps/web/src/studios/sql/ResultsPanel.tsx`

`+76 / -1`

```diff
diff --git a/apps/web/src/studios/sql/ResultsPanel.tsx b/apps/web/src/studios/sql/ResultsPanel.tsx
index 082811a..2913b4b 100644
--- a/apps/web/src/studios/sql/ResultsPanel.tsx
+++ b/apps/web/src/studios/sql/ResultsPanel.tsx
@@ -31,7 +31,15 @@ export type RunState =
   | { readonly kind: 'needs-consent' }
   | { readonly kind: 'engine-absent'; readonly reason: EngineUnavailable }
   | { readonly kind: 'running'; readonly since: number }
-  | { readonly kind: 'fault'; readonly message: string; readonly remedy?: string }
+  | {
+      readonly kind: 'fault';
+      readonly message: string;
+      readonly remedy?: string;
+      /** `SqlFault.offset` — PostgreSQL's position minus one, so **0-based**. */
+      readonly offset?: number;
+      /** The query the fault came from, so the position can be pointed at rather than named. */
+      readonly sql?: string;
+    }
   | { readonly kind: 'done'; readonly execution: SqlExecution; readonly host: string | null };
 
 /** The timeline the spine draws, assembled from the engine's result and its refusals. */
@@ -202,6 +210,9 @@ export function ResultsPanel({
         next="Read the message below, change the query and run it again."
       >
         <p className="u-mono">{run.message}</p>
+        {run.offset !== undefined && run.sql !== undefined && (
+          <FaultPosition offset={run.offset} sql={run.sql} />
+        )}
         {run.remedy !== undefined && <p>{run.remedy}</p>}
         <p>
           That message is PostgreSQL&rsquo;s own, not a rewrite of it. Reading database errors is
@@ -257,6 +268,26 @@ export function ResultsPanel({
           {execution.timelineLimitation !== null && (
             <p className="results__limitation">{execution.timelineLimitation}</p>
           )}
+          {/*
+            AC-MVP-24, owner decision of 2026-12-05: the documented-limitation route, which the
+            criterion permits in terms — "an accessible data equivalent, validated with a
+            screen-reader user — OR the limitation is documented plainly".
+
+            It is stated here, on the surface it is about, and not only in a document nobody
+            reads. The equivalent is real: every number and every judgment above is text in the
+            same reading order, and the bars and marks are redundant channels. What has not
+            happened is a session with somebody who actually uses a screen reader, so the
+            honest claim is "equivalent exists, unvalidated" — never "accessible".
+          */}
+          <p className="results__a11y">
+            Everything in the diagram above is also written out as text, in the same order, so a
+            screen reader has the same figures and the same wording. That equivalent has{' '}
+            <strong>not yet been checked with anyone who uses a screen reader</strong>, and two
+            things are known to be weaker than they should be: the list of stages does not
+            announce what it is, and each row reads as one long sentence rather than labelled
+            fields. Validation with a screen-reader user is outstanding work before the next
+            major release — see <code>docs/validation/10-accessible-equivalent-limitation.md</code>.
+          </p>
           <p className="results__timing">
             Your query took {execution.metrics.queryMs.toFixed(1)} ms, measured around the call.
             {execution.metrics.planFromSeparateRun && execution.metrics.planExecutionMs !== null
@@ -305,3 +336,47 @@ export function ResultsPanel({
     </div>
   );
 }
+
+/**
+ * Point at the character PostgreSQL named, rather than describing it.
+ *
+ * `J1` step 7 wants the position, not just the message. PostgreSQL gives a 1-based character
+ * offset into the statement it was handed, so the only honest way to show it is to echo the
+ * learner's own line and put a caret under it. Nothing here re-parses the SQL or guesses a
+ * cause: if the engine reported no offset, this renders nothing at all.
+ *
+ * The caret row is `aria-hidden` and a sentence carries the same information in words, because
+ * a column of spaces and a `^` is meaningless to a screen reader — the same rule the execution
+ * spine follows.
+ */
+function FaultPosition({ offset, sql }: { offset: number; sql: string }) {
+  // `SqlFault.offset` is ZERO-based: `pglite-engine.ts` stores PostgreSQL's 1-based `position`
+  // minus one. Everything shown to the learner is converted back to 1-based, because that is
+  // what PostgreSQL itself prints and what every other tool will agree with. The off-by-one
+  // this comment exists to prevent was real, and the browser test now pins the exact number.
+  const i = Math.max(0, offset);
+  const before = sql.slice(0, i);
+  const multiline = sql.includes('\n');
+  const lineNumber = before.split('\n').length;
+  const lineStart = before.lastIndexOf('\n') + 1;
+  const column = i - lineStart + 1;
+  const line = sql.split('\n')[lineNumber - 1] ?? '';
+  if (line.length === 0) return null;
+  const at = line.slice(column - 1, column + 12).trim();
+  const where = multiline
+    ? `line ${String(lineNumber)}, column ${String(column)}`
+    : `column ${String(column)}`;
+  return (
+    <div className="results__at">
+      <p>
+        PostgreSQL stopped at <strong>character {i + 1}</strong> of your query &mdash; {where}.
+      </p>
+      <pre className="results__at-line u-mono" aria-hidden="true">
+        {`${line}\n${' '.repeat(column - 1)}^`}
+      </pre>
+      <p className="u-visually-hidden">
+        That is {where}, at {at === '' ? 'the end of the line' : `“${at}”`}.
+      </p>
+    </div>
+  );
+}
```

### `apps/web/src/studios/sql/ResultsPanel.css`

`+29 / -0`

```diff
diff --git a/apps/web/src/studios/sql/ResultsPanel.css b/apps/web/src/studios/sql/ResultsPanel.css
index 39e91c3..037505b 100644
--- a/apps/web/src/studios/sql/ResultsPanel.css
+++ b/apps/web/src/studios/sql/ResultsPanel.css
@@ -54,6 +54,35 @@
   padding-left: var(--s-3);
 }
 
+/* AC-MVP-24's documented limitation. Same quiet treatment as the two notes above it - this is
+   a disclosure, not a warning, and it should not shout over the learner's own results. The
+   lacuna border is deliberate: a known gap is exactly what the lacuna colour means here. */
+.results__a11y {
+  font-size: var(--t-12);
+  line-height: var(--lh-prose);
+  color: var(--c-text-muted);
+  max-width: var(--measure);
+  border-left: 2px solid var(--c-lacuna);
+  padding-left: var(--s-3);
+}
+.results__a11y code { font-family: var(--f-mono); }
+
+/* The engine's own error position, echoed with a caret under it (J1 step 7). Quiet: the raw
+   message above it is what the learner is being taught to read, and this only locates it. */
+.results__at { display: flex; flex-direction: column; gap: var(--s-1); }
+.results__at p { font-size: var(--t-14); color: var(--c-text-muted); margin: 0; }
+.results__at-line {
+  margin: 0;
+  padding: var(--s-2) var(--s-3);
+  font-size: var(--t-12);
+  line-height: var(--lh-prose);
+  color: var(--c-text);
+  background: var(--c-surface-raised);
+  border-left: 2px solid var(--c-danger);
+  overflow-x: auto;
+  white-space: pre;
+}
+
 .results__history { display: flex; flex-direction: column; gap: var(--s-3); }
 .results__history-none { font-size: var(--t-14); color: var(--c-text-muted); }
 .results__history-item {
```

---

## Group C - Accessibility fixes from the WCAG audit

Four real defects axe found, plus the `AC-MVP-24` documented-limitation note. Unchanged by this task and carried forward from the previous one.

### `apps/web/src/app/Shell.tsx`

`+53 / -0`

```diff
diff --git a/apps/web/src/app/Shell.tsx b/apps/web/src/app/Shell.tsx
index 098edbb..49e23a6 100644
--- a/apps/web/src/app/Shell.tsx
+++ b/apps/web/src/app/Shell.tsx
@@ -22,11 +22,20 @@ export function Shell({
   studio,
   onHome,
   onOpenStudio,
+  onOpenProjects,
+  projectsActive = false,
+  onOpenProgress,
+  progressActive = false,
   children,
 }: {
   studio: Studio | null;
   onHome: () => void;
   onOpenStudio: (id: string) => void;
+  /** The Project Lab is not a studio: it is one long piece of work, so it sits apart. */
+  onOpenProjects: () => void;
+  projectsActive?: boolean;
+  onOpenProgress: () => void;
+  progressActive?: boolean;
   children: ReactNode;
 }) {
   // Lazy initialiser, NOT an effect. Reading the stored choice in an effect left a window in
@@ -83,6 +92,43 @@ export function Shell({
           })}
         </ul>
 
+        <p className="rail__section">You</p>
+        <ul className="rail__list">
+          {/* Neither of these declares `data-studio`: they are not studios and must not claim
+              a studio accent. Giving the Project Lab engineering's made two rail entries share
+              one colour, which the "every studio declares its own accent" test caught. */}
+          <li>
+            <Tooltip label="Where you are, across every studio">
+              <button
+                className="rail__item"
+                type="button"
+                aria-current={progressActive ? 'page' : undefined}
+                onClick={onOpenProgress}
+              >
+                <span className="rail__icon">
+                  <StudioIcon studio="dsa" />
+                </span>
+                <span className="rail__name">Progress</span>
+              </button>
+            </Tooltip>
+          </li>
+          <li>
+            <Tooltip label="Project Lab — build something end to end">
+              <button
+                className="rail__item"
+                type="button"
+                aria-current={projectsActive ? 'page' : undefined}
+                onClick={onOpenProjects}
+              >
+                <span className="rail__icon">
+                  <StudioIcon studio="engineering" />
+                </span>
+                <span className="rail__name">Project Lab</span>
+              </button>
+            </Tooltip>
+          </li>
+        </ul>
+
         <div className="rail__foot">
           <Select
             label="Theme"
@@ -123,6 +169,13 @@ export function Shell({
         </header>
 
         <main className="shell__main" id="workspace">
+          {/* A studio page's top-level heading. The studio index renders its own visible <h1>;
+              a studio page's visible hierarchy starts at the lesson title, which is an <h2>,
+              so without this the page had no <h1> at all and a screen-reader user had no
+              top-level landmark to orient by. Hidden rather than drawn because the studio name
+              is already on screen in the breadcrumb — this adds the semantics, not a second
+              copy of the words. G-F / AC-MVP-23. */}
+          {studio !== null && <h1 className="u-visually-hidden">{studio.title} studio</h1>}
           {children}
         </main>
       </div>
```

### `apps/web/src/app/Shell.css`

`+16 / -1`

```diff
diff --git a/apps/web/src/app/Shell.css b/apps/web/src/app/Shell.css
index 82ba5be..b12608d 100644
--- a/apps/web/src/app/Shell.css
+++ b/apps/web/src/app/Shell.css
@@ -180,7 +180,22 @@
 @media (max-width: 1023px) {
   .shell { grid-template-columns: calc(var(--tap-min) + var(--s-4)) minmax(0, 1fr); }
   .rail { padding: var(--s-2); align-items: stretch; }
-  .rail__brand-name, .rail__name, .rail__soon, .rail__section { display: none; }
+  /* Visually hidden, NOT display:none. `display: none` took these labels out of the
+     accessibility tree as well as off the screen, which left the collapsed rail as six
+     unnamed buttons (axe: critical 4.1.2). Keeping them in the tree makes each button's
+     accessible name its own real text, so WCAG 2.5.3 (Label in Name) holds automatically at
+     every width and no aria-label has to duplicate the words. G-F / AC-MVP-23. */
+  .rail__brand-name, .rail__name, .rail__soon {
+    position: absolute;
+    width: 1px;
+    height: 1px;
+    padding: 0;
+    overflow: hidden;
+    clip-path: inset(50%);
+    white-space: nowrap;
+    border: 0;
+  }
+  .rail__section { display: none; }
   .rail__brand, .rail__item { justify-content: center; padding: 0; }
   .rail__foot .select__control { padding-inline: 0; font-size: var(--t-12); }
   .rail__foot .select__chevron { display: none; }
```

### `apps/web/src/app/StudioIndex.css`

`+8 / -1`

```diff
diff --git a/apps/web/src/app/StudioIndex.css b/apps/web/src/app/StudioIndex.css
index bce4c1d..5eb2aa1 100644
--- a/apps/web/src/app/StudioIndex.css
+++ b/apps/web/src/app/StudioIndex.css
@@ -50,7 +50,14 @@
   background: var(--c-surface-raised);
   color: var(--c-text-muted);
 }
-.index__item[data-status='planned'] .index__item-text { opacity: 0.75; }
+/* A planned studio reads dimmer by COLOUR, not by opacity. `opacity: 0.75` here composited
+   --c-text-secondary down to roughly 3.4:1 against --c-bg, under the 4.5:1 body floor, and axe
+   reported it as a serious 1.4.3 failure. --c-text-muted is still visibly quieter than
+   --c-text-secondary and measures 4.93:1 light / 6.46:1 dark. G-F / AC-MVP-23. */
+.index__item[data-status='planned'] .index__item-text,
+.index__item[data-status='planned'] .index__item-sum {
+  color: var(--c-text-muted);
+}
 .index__item-title { font-size: var(--t-20); margin-bottom: var(--s-1); }
 .index__item-sum { font-size: var(--t-16); color: var(--c-text-secondary); }
 
```

### `packages/ui/src/Panel.tsx`

`+26 / -3`

```diff
diff --git a/packages/ui/src/Panel.tsx b/packages/ui/src/Panel.tsx
index 2d591c3..ba05210 100644
--- a/packages/ui/src/Panel.tsx
+++ b/packages/ui/src/Panel.tsx
@@ -1,4 +1,4 @@
-import type { ReactNode } from 'react';
+import { useId, type ReactNode } from 'react';
 import './Panel.css';
 
 /**
@@ -18,13 +18,36 @@ export function Panel({
   as?: 'section' | 'aside' | 'div';
   scroll?: boolean;
 }) {
+  const titleId = useId();
   return (
     <Tag className="panel">
       <header className="panel__head">
-        <h2 className="panel__title">{title}</h2>
+        <h2 className="panel__title" id={titleId}>
+          {title}
+        </h2>
         {aside !== undefined && <div className="panel__aside">{aside}</div>}
       </header>
-      <div className={scroll ? 'panel__body panel__body--scroll' : 'panel__body'}>{children}</div>
+      {scroll ? (
+        /**
+         * A scrolling panel body is focusable, which is not decoration.
+         *
+         * `overflow: auto` with nothing focusable inside is a region a mouse can scroll and a
+         * keyboard cannot: axe reported it as a serious WCAG 2.1.1 / 2.1.3 failure on the
+         * narrow layouts, where the schema panel is the one that scrolls. `tabindex=0` makes it
+         * a tab stop so the arrow keys work, and it is labelled by the panel's own heading so
+         * that landing there announces what it is rather than "group".
+         */
+        <div
+          className="panel__body panel__body--scroll"
+          tabIndex={0}
+          role="region"
+          aria-labelledby={titleId}
+        >
+          {children}
+        </div>
+      ) : (
+        <div className="panel__body">{children}</div>
+      )}
     </Tag>
   );
 }
```

---

## Group D - Test reliability and infrastructure

The 2026-12-05 flake investigation, and the suites the new content needs. `e2e/actions.ts` is the hardened activation helper the flake produced; the rest is coverage.

### `playwright.config.ts`

`+53 / -1`

```diff
diff --git a/playwright.config.ts b/playwright.config.ts
index 3c88515..6b39eba 100644
--- a/playwright.config.ts
+++ b/playwright.config.ts
@@ -4,8 +4,60 @@ import { defineConfig, devices } from '@playwright/test';
 export default defineConfig({
   testDir: './e2e',
   fullyParallel: true,
+  /**
+   * 150s, not Playwright's 30s default.
+   *
+   * Twenty-six assertions across this suite wait 60-120s for the engine to download, compile
+   * WASM, run initdb and seed 40,833 rows. Under a 30s TEST timeout none of those budgets was
+   * reachable: the test died at 30s first, so the suite passed only while the machine was idle
+   * and failed under load for a reason that looked like a product defect. Five accessibility
+   * tests failed exactly that way before this line existed.
+   *
+   * 150s is the largest assertion budget (120s) plus headroom for navigation and setup.
+   * `scripts/lint-test-timeouts.mjs` fails the build if any assertion ever asks for longer.
+   */
+  timeout: 150_000,
+  /**
+   * Four workers, not Playwright's default of half the logical cores (8 here).
+   *
+   * **This is a measurement, not a preference.** Every worker drives its own Chromium, and the
+   * heaviest tests boot PGlite — a WASM PostgreSQL that compiles, runs `initdb` and seeds
+   * 40,833 rows — so eight workers can hold eight Postgres heaps at once. Free physical memory
+   * was sampled every 5 s through four full runs on a 15,773 MB machine and reached a floor of
+   * **1 MB**, with the headless browsers alone peaking at 6.4 GB.
+   *
+   * What that cost: two of those four runs failed, each once, each in `accessibility.spec.ts`
+   * (the spec with the most concurrent engine boots), and each in a shape that is not a product
+   * defect — `locator.focus: Target page, context or browser has been closed` on a locator that
+   * had *already resolved*, and a `page.evaluate` in the animation-settle helper that never
+   * returned inside 150 s. A browser that is killed and a browser that stops answering are the
+   * two things memory exhaustion looks like.
+   *
+   * The alternatives were considered and rejected: `retries` would turn exactly these events
+   * into silent passes, and a larger `timeout` would turn the second one into a slower pass
+   * while leaving the first untouched. Neither addresses a machine that has run out of memory.
+   * `--workers=N` on the command line still overrides this for a deliberate experiment.
+   */
+  workers: 4,
   reporter: [['list']],
-  use: { baseURL: 'http://localhost:4173' },
+  /**
+   * Tracing is off by default and one environment variable away.
+   *
+   * Two 150s hangs on `mobile-375` were diagnosable only from the `list` reporter's call log,
+   * and the second one's error context was overwritten by the next run before it could be read,
+   * so `trace: 'retain-on-failure'` was the obvious answer. **Measured, it is not:** the same
+   * 354-test suite on the same tree ran in 3.9 min with tracing off and 9.6-10.7 min with
+   * retain-on-failure, a 2.6x cost paid on every green run to serve the rare red one. Playwright
+   * discards the trace when a test passes, but it records it first, and eight workers all
+   * recording at once is what the 2.6x is.
+   *
+   * So: off by default, and `ODYSSEY_TRACE=1 npx playwright test` when something is being
+   * chased. Playwright still writes an error context for a failure without this.
+   */
+  use: {
+    baseURL: 'http://localhost:4173',
+    trace: process.env.ODYSSEY_TRACE === undefined ? 'off' : 'retain-on-failure',
+  },
   webServer: {
     command: 'npm run build && npx vite preview --port 4173 --strictPort',
     url: 'http://localhost:4173',
```

### `e2e/execution.spec.ts`

`+89 / -26`

```diff
diff --git a/e2e/execution.spec.ts b/e2e/execution.spec.ts
index 9228264..f64936e 100644
--- a/e2e/execution.spec.ts
+++ b/e2e/execution.spec.ts
@@ -1,4 +1,5 @@
 import { expect, test, type BrowserContext, type Page } from '@playwright/test';
+import { activate, openResultsTab, showPane } from './actions.js';
 
 /**
  * THE ENGINE, IN A REAL BROWSER.
@@ -28,25 +29,6 @@ async function reportConnection(
   }, connection);
 }
 
-/**
- * Bring a pane into view.
- *
- * The workspace has three layouts: tabs at 375, columns with the schema in a drawer at 768,
- * and three open columns at 1280. A test that only knew about one of them would pass by
- * accident on the others.
- */
-async function showPane(page: Page, name: 'Read' | 'Write' | 'Result' | 'Schema') {
-  const tab = page.getByRole('tab', { name, exact: true });
-  if (await tab.isVisible()) {
-    await tab.click();
-    return;
-  }
-  if (name === 'Schema') {
-    const drawer = page.getByRole('button', { name: /^Schema: / });
-    if (await drawer.isVisible()) await drawer.click();
-  }
-}
-
 /**
  * Throttle the whole network stack through CDP.
  *
@@ -71,7 +53,7 @@ async function runQuery(page: Page, sql: string) {
   await showPane(page, 'Write');
   const editor = page.getByRole('textbox', { name: 'Your SQL query' });
   await editor.fill(sql);
-  await page.getByRole('button', { name: 'Run query' }).click();
+  await activate(page.getByRole('button', { name: 'Run query' }), page);
 }
 
 test.describe('the slow-connection opt-in', () => {
@@ -176,18 +158,18 @@ test.describe('real execution', () => {
 
     // 8-10. The execution timeline: a refusal where the engine gives no evidence, a derived
     // stage that reconciles with a plan node, and a real result.
-    await page.getByRole('tab', { name: /^Execution/ }).click();
+    await openResultsTab(page, /^Execution/);
     await expect(page.getByText(/never existed as a separate step/)).toBeVisible();
     await expect(page.locator('.spine__row[data-provenance="derived"]')).toBeVisible();
     await expect(page.locator('.spine__row[data-provenance="real"]')).toBeVisible();
 
     // 11-12. PostgreSQL's own plan, with its own numbers.
-    await page.getByRole('tab', { name: 'Plan' }).click();
+    await openResultsTab(page, 'Plan');
     await expect(page.getByText('Seq Scan on employees')).toBeVisible();
     await expect(page.getByText('Removed by filter')).toBeVisible();
 
     // 13. A measured duration.
-    await page.getByRole('tab', { name: /^Execution/ }).click();
+    await openResultsTab(page, /^Execution/);
     await expect(page.getByText(/measured around the call/)).toBeVisible();
 
     // 14. An experiment: change the query and see the numbers move.
@@ -196,7 +178,7 @@ test.describe('real execution', () => {
     await expect(page.getByText('18,382 rows')).toHaveCount(0);
 
     // 15. History remembers both runs and can put one back.
-    await page.getByRole('tab', { name: /^History/ }).click();
+    await openResultsTab(page, /^History/);
     await expect(page.getByRole('button', { name: 'Put this back in the editor' }).first()).toBeVisible();
 
     // 16. The reproducibility envelope travels with the result.
@@ -241,7 +223,58 @@ test.describe('real execution', () => {
     // And the session survives it.
     await runQuery(page, 'select count(*) as n from employees');
     await showPane(page, 'Result');
-    await expect(page.getByText('1 row')).toBeVisible();
+    // Scoped to the result panel, not the page. `getByText('1 row')` is a SUBSTRING match, and
+    // the schema panel now reads "13,611 rows" for the `budgets` table — which contains
+    // "11 row". A page-wide text match for a row count was always going to collide with a
+    // count somewhere else on screen; it took a third table to prove it.
+    await expect(page.locator('.results__count')).toContainText('1 row');
+  });
+
+  test('J1 step 7 — the fault names the position, and points at the character', async ({
+    page,
+  }) => {
+    // J1 step 7: *a plain-English error above the raw engine error, pointing at the position.*
+    // The heading and the raw message were already there; the position was captured on
+    // `SqlFault` and dropped before it reached the interface. This asserts all three.
+    await page.goto(LESSON);
+    await runQuery(page, 'select nope from employees');
+    await showPane(page, 'Result');
+    await expect(page.getByText('The database rejected that query.')).toBeVisible({
+      timeout: 90_000,
+    });
+    await expect(page.getByText(/column "nope" does not exist/)).toBeVisible();
+
+    // PostgreSQL reports `position: 8` for `select nope from employees` — the first character
+    // of the offending token, 1-based. Verified directly against PGlite, not assumed. It is
+    // asserted as the exact number because `SqlFault.offset` is stored ZERO-based, and an
+    // off-by-one would be invisible to a loose digit match. One was found exactly this way.
+    const at = page.locator('.results__at');
+    await expect(at).toBeVisible();
+    await expect(at).toContainText('PostgreSQL stopped at character 8 of your query');
+    await expect(at).toContainText('column 8');
+
+    // The caret row is decorative and must be hidden from assistive technology, with the same
+    // information available as a sentence — the rule the execution spine follows.
+    const caret = page.locator('.results__at-line');
+    await expect(caret).toHaveAttribute('aria-hidden', 'true');
+    await expect(caret).toContainText('^');
+    const spoken = await at.locator('.u-visually-hidden').innerText();
+    expect(spoken).toMatch(/column \d+/);
+  });
+
+  test('a fault with no reported position shows no caret rather than guessing one', async ({
+    page,
+  }) => {
+    await page.goto(LESSON);
+    // A write is refused by Odyssey itself, before PostgreSQL sees it, so there is no engine
+    // position to show. The panel must then show none — inventing one would be a fabricated
+    // claim about what the engine said.
+    await runQuery(page, 'update employees set salary = 1');
+    await showPane(page, 'Result');
+    await expect(page.getByText('The database rejected that query.')).toBeVisible({
+      timeout: 90_000,
+    });
+    await expect(page.locator('.results__at')).toHaveCount(0);
   });
 
   test('the schema panel shows the engine’s own count beside the manifest’s', async ({ page }) => {
@@ -300,11 +333,36 @@ test.describe('real execution', () => {
     await expect(page.getByRole('dialog')).toBeVisible();
     await page.keyboard.press('Escape');
     await showPane(page, 'Result');
-    await expect(page.getByText('1 row')).toBeVisible({ timeout: 90_000 });
+    await expect(page.locator('.results__count')).toContainText('1 row', { timeout: 90_000 });
     await expect(page.getByText(/ran on the background thread/)).toBeVisible();
   });
 });
 
+test.describe('when the studio itself cannot be downloaded', () => {
+  /**
+   * The failure code-splitting introduced. Before the studios were split the workspace was in
+   * the entry chunk and there was no second request to fail; now there is, and a learner who
+   * is offline when they open a studio would otherwise sit in front of a `Suspense` fallback
+   * that never resolves. `Q-G2` forbids a state with no next action, so there is a boundary.
+   */
+  test('a studio that cannot be downloaded says so, and offers a way out', async ({
+    page,
+    context,
+  }) => {
+    await page.goto('/#/');
+    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
+    await context.setOffline(true);
+    await page.goto(LESSON);
+    await expect(page.getByText(/workspace could not be downloaded/)).toBeVisible({
+      timeout: 60_000,
+    });
+    await expect(page.getByRole('button', { name: 'Back to the studios' })).toBeVisible();
+    // It never claims the learner's work is gone, because it is not.
+    await expect(page.getByText(/has not been lost/)).toBeVisible();
+    await context.setOffline(false);
+  });
+});
+
 test.describe('when the download goes wrong', () => {
   test('a failed download says so, and never claims the engine is ready', async ({
     page,
@@ -312,6 +370,10 @@ test.describe('when the download goes wrong', () => {
   }) => {
     await reportConnection(page, { effectiveType: '4g', downlink: 30 });
     await page.goto(LESSON);
+    // Wait for the workspace before cutting the network. Studios are code-split, so going
+    // offline first stops the studio's own chunk arriving and this test would be measuring the
+    // wrong failure — that one is covered by `a studio that cannot be downloaded says so`.
+    await expect(page.locator('.studio')).toBeAttached({ timeout: 30_000 });
     // The engine's assets are fetched inside the worker, where `page.route` cannot reach.
     // Cutting the network at the stack is both simpler and closer to what actually happens.
     await context.setOffline(true);
@@ -328,6 +390,7 @@ test.describe('when the download goes wrong', () => {
   test('offline is a failure the learner can read, and the lesson survives it', async ({ page, context }) => {
     await reportConnection(page, { effectiveType: '4g', downlink: 30 });
     await page.goto(LESSON);
+    await expect(page.locator('.studio')).toBeAttached({ timeout: 30_000 });
     await context.setOffline(true);
     await runQuery(page, 'select 1 as a');
     await showPane(page, 'Result');
```

### `e2e/learning.spec.ts`

`+8 / -7`

```diff
diff --git a/e2e/learning.spec.ts b/e2e/learning.spec.ts
index 94e0cd4..8777886 100644
--- a/e2e/learning.spec.ts
+++ b/e2e/learning.spec.ts
@@ -1,4 +1,5 @@
 import { expect, test, type Page } from '@playwright/test';
+import { showPane } from './actions.js';
 
 /**
  * The learning workflow, driven the way a learner drives it. These assert FUNCTION, not
@@ -10,8 +11,7 @@ async function openStudio(page: Page) {
   await page.evaluate(() => localStorage.clear());
   await page.reload();
   await page.getByRole('button', { name: /Open the SQL studio/ }).click();
-  const readTab = page.getByRole('tab', { name: 'Read' });
-  if (await readTab.isVisible()) await readTab.click();
+  await showPane(page, 'Read');
 }
 
 const ex = (page: Page, n: number) => page.locator(`section[aria-label="Exercise ${String(n)}"]`);
@@ -87,8 +87,7 @@ test('progress survives a reload', async ({ page }) => {
   await expect(page.locator('.studio__lesson-progress')).toContainText('1/2');
 
   await page.reload();
-  const readTab = page.getByRole('tab', { name: 'Read' });
-  if (await readTab.isVisible()) await readTab.click();
+  await showPane(page, 'Read');
   await expect(page.locator('.studio__lesson-progress')).toContainText('1/2');
   await expect(ex(page, 1)).toContainText('Done');
 });
@@ -144,7 +143,10 @@ test('the curriculum outline shows real position and completion', async ({ page
 
   await page.getByRole('button', { name: 'Curriculum' }).click();
   const outline = page.locator('dialog.dialog');
-  await expect(outline.locator('.outline__item')).toHaveCount(5);
+  // Six: the five v0.1 lessons plus sql-06-join, added for Q-G1 option A. This number is
+  // deliberately literal rather than derived from the curriculum - if someone adds a lesson,
+  // this test should make them look at the outline and confirm it still reads well.
+  await expect(outline.locator('.outline__item')).toHaveCount(7);
   await expect(outline.locator('.outline__item[aria-current="true"]')).toContainText('Choosing columns');
   await expect(outline.locator('.outline__item').first()).toContainText('1/2');
   await expect(outline.locator('.outline__item').first()).toHaveAttribute('data-status', 'in-progress');
@@ -157,8 +159,7 @@ test('moving to the next lesson swaps the content and the starter query', async
   await page.getByRole('button', { name: /Next: Filtering rows/ }).click();
   await expect(page.getByRole('heading', { name: 'Filtering rows' })).toBeVisible();
 
-  const writeTab = page.getByRole('tab', { name: 'Write' });
-  if (await writeTab.isVisible()) await writeTab.click();
+  await showPane(page, 'Write');
   await expect(page.locator('.editor__area')).toHaveValue(/where salary > 50000/);
 });
 
```

### `e2e/studio.spec.ts`

`+43 / -4`

```diff
diff --git a/e2e/studio.spec.ts b/e2e/studio.spec.ts
index b33d41e..22998f6 100644
--- a/e2e/studio.spec.ts
+++ b/e2e/studio.spec.ts
@@ -1,10 +1,10 @@
 import { expect, test } from '@playwright/test';
+import { showPane } from './actions.js';
 
-/** On the 375px layout the four panes are tabs, so reaching the editor means selecting one.
+/** On the 375px layout the panes are tabs, so reaching the editor means selecting one.
  *  On wider layouts the tablist is hidden and every pane is already on screen. */
 async function openWritePane(page: import('@playwright/test').Page) {
-  const tab = page.getByRole('tab', { name: 'Write' });
-  if (await tab.isVisible()) await tab.click();
+  await showPane(page, 'Write');
 }
 
 // ADR-0011 §4 — rendered verification. These run at 375, 768 and 1280 (playwright.config.ts),
@@ -139,8 +139,10 @@ test('the studio accent is applied and the active studio is marked in the rail',
 
 test('every studio in the rail declares its own accent, and they are all different', async ({ page }) => {
   await page.goto('/');
+  // `li[data-studio]`, not every rail item: the rail also carries the Project Lab, which is
+  // not a studio and deliberately declares no accent of its own.
   const accents = await page.evaluate(() =>
-    [...document.querySelectorAll('.rail__list > li')].map((li) =>
+    [...document.querySelectorAll('.rail__list > li[data-studio]')].map((li) =>
       getComputedStyle(li).getPropertyValue('--c-accent').trim(),
     ),
   );
@@ -179,3 +181,40 @@ test('no element renders unreadable text on its own background', async ({ page }
   });
   expect(invisible).toEqual([]);
 });
+
+/**
+ * AC-MVP-22 — "keyboard-only operation of every function INCLUDING EXECUTE."
+ *
+ * The editor prints "Press Ctrl+Enter, or Cmd+Enter, to run" on screen, so this is a promise
+ * the product makes to a keyboard user in visible text. It was implemented in SqlEditor.tsx and
+ * nothing tested it, which is how a promise like that rots. Gate G-F.
+ *
+ * This runs the real engine: no mouse click lands on Run query anywhere below.
+ */
+test('a query can be run from the keyboard alone, with no pointer at all (AC-MVP-22)', async ({
+  page,
+}) => {
+  await page.addInitScript(() => {
+    Object.defineProperty(navigator, 'connection', {
+      configurable: true,
+      value: { effectiveType: '4g', downlink: 30, rtt: 50, addEventListener() {}, removeEventListener() {} },
+    });
+  });
+  await page.goto('/#/sql/sql-02-where');
+  await page.evaluate(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
+  await page.reload();
+  await openWritePane(page);
+
+  // By accessible name, not by tag: lesson 2 has a second textarea for its write-query
+  // exercise, and a keyboard user distinguishes them by their labels, so the test should too.
+  const editor = page.getByRole('textbox', { name: 'Your SQL query' });
+  await editor.focus();
+  await expect(editor).toBeFocused();
+
+  await editor.fill('select count(*) as n from employees');
+  await page.keyboard.press('Control+Enter');
+
+  // The engine has to download and start, so this is the slow assertion in the suite.
+  await expect(page.locator('.results__count')).toContainText(/row/, { timeout: 120_000 });
+  await expect(page.locator('.results__count')).toContainText('1 row');
+});
```

### `package.json`

`+8 / -5`

```diff
diff --git a/package.json b/package.json
index 8f842a4..68f8bce 100644
--- a/package.json
+++ b/package.json
@@ -14,23 +14,26 @@
     "dev": "npm run dev -w @odyssey/web",
     "build": "npm run build -w @odyssey/web",
     "typecheck": "tsc --build --force",
+    "typecheck:e2e": "tsc --noEmit -p e2e/tsconfig.json",
     "test": "vitest run",
     "test:e2e": "playwright test",
     "lint:tokens": "node scripts/lint-tokens.mjs",
     "lint:provenance": "node scripts/lint-provenance.mjs",
-    "check": "npm run typecheck && npm run lint:tokens && npm run lint:provenance && npm run lint:contrast && npm run test",
+    "lint:timeouts": "node scripts/lint-test-timeouts.mjs",
+    "check": "npm run typecheck && npm run typecheck:e2e && npm run lint:tokens && npm run lint:provenance && npm run lint:timeouts && npm run lint:contrast && npm run test",
     "lint:contrast": "node scripts/check-contrast.mjs"
   },
   "devDependencies": {
+    "@axe-core/playwright": "4.14.1",
     "@playwright/test": "1.65.2",
+    "@testing-library/jest-dom": "6.9.1",
+    "@testing-library/react": "16.3.3",
     "@types/react": "19.2.7",
     "@types/react-dom": "19.2.3",
     "@vitejs/plugin-react": "6.3.1",
+    "jsdom": "31.0.1",
     "typescript": "7.0.2",
     "vite": "8.4.1",
-    "vitest": "5.1.2",
-    "jsdom": "31.0.1",
-    "@testing-library/react": "16.3.3",
-    "@testing-library/jest-dom": "6.9.1"
+    "vitest": "5.1.2"
   }
 }
```

### `package-lock.json`

`+89 / -0`

```diff
diff --git a/package-lock.json b/package-lock.json
index 05d248f..de2ce33 100644
--- a/package-lock.json
+++ b/package-lock.json
@@ -12,6 +12,7 @@
         "packages/*"
       ],
       "devDependencies": {
+        "@axe-core/playwright": "4.14.1",
         "@playwright/test": "1.65.2",
         "@testing-library/jest-dom": "6.9.1",
         "@testing-library/react": "16.3.3",
@@ -35,7 +36,12 @@
         "@fontsource/ibm-plex-mono": "5.3.0",
         "@odyssey/contracts": "0.1.0-dev",
         "@odyssey/curriculum": "0.1.0-dev",
+        "@odyssey/engine-dsa": "0.1.0-dev",
+        "@odyssey/engine-git": "0.1.0-dev",
+        "@odyssey/engine-lld": "0.1.0-dev",
+        "@odyssey/engine-prog": "0.1.0-dev",
         "@odyssey/engine-sql": "0.1.0-dev",
+        "@odyssey/engine-sysdesign": "0.1.0-dev",
         "@odyssey/persistence": "0.1.0-dev",
         "@odyssey/progress": "0.1.0-dev",
         "@odyssey/provenance": "0.1.0-dev",
@@ -51,6 +57,22 @@
       "dev": true,
       "license": "MIT"
     },
+    "node_modules/@axe-core/playwright": {
+      "version": "4.14.1",
+      "resolved": "https://registry.npmjs.org/@axe-core/playwright/-/playwright-4.14.1.tgz",
+      "integrity": "sha512-cSN1ijrWLnlOof22sPN4RtWGSoPpt7GzOVyOKomyhnPsy1fPNoRdBiJAUziuCRs8KoK50kKufiMUFt7itAuwOg==",
+      "dev": true,
+      "license": "MPL-2.0",
+      "dependencies": {
+        "axe-core": "~4.14.1"
+      },
+      "engines": {
+        "node": ">=22.12.0"
+      },
+      "peerDependencies": {
+        "playwright-core": ">= 1.0.0"
+      }
+    },
     "node_modules/@babel/code-frame": {
       "version": "7.29.17",
       "resolved": "https://registry.npmjs.org/@babel/code-frame/-/code-frame-7.29.17.tgz",
@@ -166,10 +188,30 @@
       "resolved": "packages/curriculum",
       "link": true
     },
+    "node_modules/@odyssey/engine-dsa": {
+      "resolved": "packages/engine-dsa",
+      "link": true
+    },
+    "node_modules/@odyssey/engine-git": {
+      "resolved": "packages/engine-git",
+      "link": true
+    },
+    "node_modules/@odyssey/engine-lld": {
+      "resolved": "packages/engine-lld",
+      "link": true
+    },
+    "node_modules/@odyssey/engine-prog": {
+      "resolved": "packages/engine-prog",
+      "link": true
+    },
     "node_modules/@odyssey/engine-sql": {
       "resolved": "packages/engine-sql",
       "link": true
     },
+    "node_modules/@odyssey/engine-sysdesign": {
+      "resolved": "packages/engine-sysdesign",
+      "link": true
+    },
     "node_modules/@odyssey/persistence": {
       "resolved": "packages/persistence",
       "link": true
@@ -1095,6 +1137,16 @@
         "node": ">=12"
       }
     },
+    "node_modules/axe-core": {
+      "version": "4.14.1",
+      "resolved": "https://registry.npmjs.org/axe-core/-/axe-core-4.14.1.tgz",
+      "integrity": "sha512-FHfa+lmNjQZfJz1q8wKqIDwC6DExcHt/pkjNQb09a3NPjCKg2rhu5qb2S4r76ASyFNNtuFooJpZe37OgudVGtQ==",
+      "dev": true,
+      "license": "MPL-2.0",
+      "engines": {
+        "node": ">=4"
+      }
+    },
     "node_modules/bcp-47": {
       "version": "2.1.2",
       "resolved": "https://registry.npmjs.org/bcp-47/-/bcp-47-2.1.2.tgz",
@@ -2383,6 +2435,36 @@
         "@odyssey/provenance": "0.1.0-dev"
       }
     },
+    "packages/engine-dsa": {
+      "name": "@odyssey/engine-dsa",
+      "version": "0.1.0-dev",
+      "dependencies": {
+        "@odyssey/contracts": "0.1.0-dev",
+        "@odyssey/provenance": "0.1.0-dev"
+      }
+    },
+    "packages/engine-git": {
+      "name": "@odyssey/engine-git",
+      "version": "0.1.0-dev",
+      "dependencies": {
+        "@odyssey/contracts": "0.1.0-dev"
+      }
+    },
+    "packages/engine-lld": {
+      "name": "@odyssey/engine-lld",
+      "version": "0.1.0-dev",
+      "dependencies": {
+        "@odyssey/contracts": "0.1.0-dev"
+      }
+    },
+    "packages/engine-prog": {
+      "name": "@odyssey/engine-prog",
+      "version": "0.1.0-dev",
+      "dependencies": {
+        "@odyssey/contracts": "0.1.0-dev",
+        "@odyssey/provenance": "0.1.0-dev"
+      }
+    },
     "packages/engine-sql": {
       "name": "@odyssey/engine-sql",
       "version": "0.1.0-dev",
@@ -2392,6 +2474,13 @@
         "@odyssey/provenance": "0.1.0-dev"
       }
     },
+    "packages/engine-sysdesign": {
+      "name": "@odyssey/engine-sysdesign",
+      "version": "0.1.0-dev",
+      "dependencies": {
+        "@odyssey/contracts": "0.1.0-dev"
+      }
+    },
     "packages/persistence": {
       "name": "@odyssey/persistence",
       "version": "0.1.0-dev",
```

### `.github/workflows/check.yml`

`+6 / -5`

```diff
diff --git a/.github/workflows/check.yml b/.github/workflows/check.yml
index f7687a9..6f159a0 100644
--- a/.github/workflows/check.yml
+++ b/.github/workflows/check.yml
@@ -4,9 +4,10 @@
 # starts real PGlite in Node) AND "content CI green". Until this file existed, every check was
 # real and every check was MANUAL, so "CI" was not a true word. This makes it true.
 #
-# HONEST STATUS: this workflow has never run. It cannot run until the owner commits and pushes
-# — including `package-lock.json`, which is currently untracked and which `npm ci` requires.
-# Nobody may describe CI as green on the strength of this file alone.
+# STATUS: this workflow has run. The first execution on commit 6645708 passed every step;
+# the run URL is recorded in docs/validation/03-ci-change-set.md §8. A green badge still
+# means only what the steps below actually check — see docs/validation/05 for what is not
+# machine-verifiable.
 name: check
 
 on:
@@ -36,8 +37,8 @@ jobs:
       - name: Install
         run: npm ci
 
-      # typecheck + lint:tokens + lint:provenance + lint:contrast + the unit suite, which
-      # includes the test that re-measures every curriculum figure against real PGlite.
+      # typecheck + lint:tokens + lint:provenance + lint:timeouts + lint:contrast + the unit suite,
+      # which includes the test that re-measures every curriculum figure against real PGlite.
       - name: Check
         run: npm run check
 
```

---

## Group E - Acceptance, decision and normative records

Status moved only where new evidence moved it. Historical CI figures are banner-marked and left alone.

### `docs/phase0.5/15-professional-first-release-standard.md`

`+3 / -3`

```diff
diff --git a/docs/phase0.5/15-professional-first-release-standard.md b/docs/phase0.5/15-professional-first-release-standard.md
index 445222e..800696d 100644
--- a/docs/phase0.5/15-professional-first-release-standard.md
+++ b/docs/phase0.5/15-professional-first-release-standard.md
@@ -65,7 +65,7 @@ an aspiration.
 |---|---|---|---|
 | **G-A · Product design** | Token set defined and used on every v0.1 surface; **zero ad-hoc values** | Review + lint | 📋 new |
 | **G-B · UX completeness** | Every interaction in Doc 08 §8's twelve groups that v0.1 claims is implemented, keyboard-reachable, and has defined loading / empty / error / success states | **Enumeration** against Doc 08 §8 | 📋 new |
-| **G-C · Functional completeness** | **No non-functional control ships.** No empty buttons, no decorative features, no placeholder panels | Enumeration | 📋 new |
+| **G-C · Functional completeness** | **No non-functional control ships.** No empty buttons, no decorative features, no placeholder panels. **`[OWNER-APPROVED EXCEPTION 2026-12-05]`** — one, and only one: the five `planned` studios in the rail and on the studio index. They stay, visibly badged *Soon*, `disabled`, and non-navigable. The exception is explicit and conditional, not an unconditional PASS; its full terms are in `../decisions/G-C-DISCLOSED-EXCEPTION.md` | Enumeration | 📋 new |
 | **G-D · Execution correctness** | `AC-MVP-01` / `02` / `03` / `06` / `07` | Already specified | ✅ exists (Phase 0) |
 | **G-E · Educational correctness** | `educationally-reviewed` required to publish; the nine-point checklist actually used | Doc 07 §5; efficacy via spike `S15` | ✅ exists · 🔬 **unvalidated** |
 | **G-F · Accessibility** | WCAG 2.1 AA on non-visualisation UI; keyboard-complete; accessible data equivalent **or** a documented limitation | `AC-MVP-22` / `23` / `24` / `25` | ✅ exists · 🔬 needs an `S11` participant |
@@ -94,7 +94,7 @@ ten places where nothing testable existed.
 
 | ID | Criterion | Why it was needed | Gate |
 |---|---|---|---|
-| **`Q-G1`** | All ten of Doc 08 §2.3's steps demonstrably work **end to end for ≥ 3 concepts**, not just a single filtering query | `AC-MVP-08/09` specify two journeys; one worked example is not a working workflow | G-B |
+| **`Q-G1`** | The end-to-end learning workflow of **`J1` (8 steps)** and **`J2` (7 steps)**, `../phase0/02-personas-and-journeys.md` §2, demonstrably works **end to end for ≥ 3 concepts**, not just a single filtering query | `AC-MVP-08/09` specify two journeys; one worked example is not a working workflow. **`[AMENDED 2026-12-05, owner decision: option A]`** — the original wording cited *"all ten of Doc 08 §2.3's steps"*. `08-ux-and-interaction.md` has **no §2.3** in any committed revision and **no ten-step list exists anywhere in the baseline**; the coverage column's own `AC-MVP-08/09` resolve to `J1` and `J2`, which are the real step lists. The substantive clause — ≥ 3 concepts, end to end, not just filtering — is **unchanged**. See `../decisions/Q-G1-OWNER-DECISION.md` and `../decisions/Q-G1-CITATION-CORRECTION.md` | G-B |
 | **`Q-G2`** | **Every** error, empty and failure state **names a next action** — verified by **enumeration**, not assertion | `AC-MVP-19` + Doc 08 §2 principle 5 existed as prose with nothing to check | G-B, G-C |
 | **`Q-G3`** | **Prediction locking verified by test** | **L2 predictive competency is unmeasurable without it** (Doc 08 §8). The single most load-bearing interaction in the product had no test. | G-B, G-D |
 | **`Q-G4`** | **P12 non-silence**: first-run disclosure of where work is stored, an explicit persistent-storage request, and a **proactive export prompt** | `AC-MVP-18` covers persistence, not the learner *knowing*. Carries principle 12 and risk `R15`. | G-B |
@@ -197,7 +197,7 @@ has been run**, because no code exists.
 
 | ID | Method | Who / what performs it | Automatable? |
 |---|---|---|---|
-| `Q-G1` | Three scripted end-to-end runs over distinct concepts, each covering all ten §2.3 steps | Integration test + manual walkthrough | Partly |
+| `Q-G1` | Scripted end-to-end runs over ≥ 3 distinct concepts, covering `J1`'s 8 and `J2`'s 7 steps **`[AMENDED 2026-12-05]`** | Integration test + manual walkthrough | Partly |
 | `Q-G2` | **Enumeration**: list every state, assert each names a next action | Checklist + test per state | Partly — the *presence* of a message automates; its *usefulness* does not |
 | `Q-G3` | Test asserting a locked prediction cannot be altered after execution begins | Unit + integration test | **Yes** |
 | `Q-G4` | Three behaviours observed on a clean profile: disclosure, storage request, export prompt | Manual + test | Partly |
```

### `docs/decisions/DECISION-LOG.md`

`+68 / -5`

```diff
diff --git a/docs/decisions/DECISION-LOG.md b/docs/decisions/DECISION-LOG.md
index ed2f2da..46464c6 100644
--- a/docs/decisions/DECISION-LOG.md
+++ b/docs/decisions/DECISION-LOG.md
@@ -51,6 +51,57 @@ value of this log is that it stays honest about what we changed our minds about,
 
 ---
 
+## 2026-12-05 — the three SQL Studio release decisions
+
+| ID | Decision | Status | Rationale and consequences |
+|---|---|---|---|
+| D-023 | **`Q-G1` settled: option A.** The unsupported citation *"all ten of Doc 08 §2.3's steps"* is replaced by the documented workflows **`J1` (8 steps)** and **`J2` (7 steps)** of [`../phase0/02-personas-and-journeys.md`](../phase0/02-personas-and-journeys.md) §2. The substantive clause — ≥ 3 concepts, end to end, not just filtering — is **unchanged**. A JOIN lesson (`sql-06-join`) was authored so `J2` can be demonstrated at all. | Accepted — owner decision | [Q-G1-OWNER-DECISION](Q-G1-OWNER-DECISION.md), [Q-G1-CITATION-CORRECTION](Q-G1-CITATION-CORRECTION.md). `08-ux-and-interaction.md` has **no §2.3** in either committed revision and **no ten-step list exists in the repository or any commit of its history** — re-verified 2026-12-05. Option C was therefore unavailable. **This is the stricter reading, not the convenient one:** it replaces an un-auditable phrase with 15 enumerated steps, and it keeps `Q-G1` **PARTIAL** rather than letting it pass. Honest score today: **`J1` 7 of 8** (step 5 PARTIAL by approved design, per `S4` / [ADR-0008](ADR-0008-provenance-enforcement.md) §5) and **`J2` 4 of 7 fully, 6 of 7 at least partially** — up from 3 of 7, because the join lesson now exists. `J2` step 6 is **not** demonstrated: the fan-out in `staffing-v2` is intrinsic to the data, so there is no wrong join condition to fix. |
+| D-024 | **`G-C` settled: retain the five `planned` studios in the navigation, badged *Soon*, disabled and non-navigable, as a single explicit owner-approved exception.** `G-C` is recorded as **PASS with a disclosed exception**, never as an unconditional PASS. | Accepted — owner decision | [G-C-DISCLOSED-EXCEPTION](G-C-DISCLOSED-EXCEPTION.md), which lists seven conditions, all currently verified, and the argument against. The standard calls `G-C` *"the gate most likely to be quietly violated"*, so an unrecorded exception **would be** that violation. The exception covers those five entries and nothing else, and expires per studio the moment that studio becomes `available`. A studio abandoned rather than built must be **removed**, not left badged indefinitely. |
+| D-025 | **`AC-MVP-24` settled: the documented-limitation route — clause (ii) of the criterion's own `or`.** A complete textual equivalent of the execution visualisation exists; it has **not** been validated with a screen-reader user, and the product says so on the surface it concerns. **Actual screen-reader-user validation is recorded as outstanding work before the next major release.** | Accepted — owner decision | [10-accessible-equivalent-limitation](../validation/10-accessible-equivalent-limitation.md), [AC-MVP-24-OWNER-DECISION](AC-MVP-24-OWNER-DECISION.md). Clause (ii) is **explicitly permitted by the original Phase 0 wording** and by gate `G-F`'s own text, so this satisfies the criterion rather than waiving it. Two known concerns are **documented rather than fixed**, deliberately: the stage list has no accessible name, and a row reads as one run-on sentence. Both remedies are judgments a real listener should make, and a fix chosen without one would replace an honest limitation with an untested assertion. Two regression tests pin what clause (ii) actually promises — that the text equivalent stays complete, and that the wording never drifts into a claim of accessibility. **No participant feedback exists and none is claimed.** |
+
+### What `D-025` obliges, and when
+
+| Obligation | Deadline | Who |
+|---|---|---|
+| A recorded session with somebody who uses a screen reader as their normal way of working, against `sql-06-join`'s execution ladder | **Before the next major release** | The owner arranges the participant; nobody here can recruit one |
+| Fix what they find, re-test, move `AC-MVP-24` to PASS on clause (i), and supersede the limitation document | After the session | — |
+
+## 2026-12-05 — closing the engineering half of `Q-G1`
+
+These are **engineering** decisions taken under the three owner decisions above, not new owner
+decisions. They are logged because each one changed the product or the dataset, and because two
+of them are the kind of judgement a later reader will want the reasoning for.
+
+| # | Decision | Status | Why, and what it cost |
+|---|---|---|---|
+| D-026 | **`J2` step 6 is closed by adding a 13,611-row `budgets` table to `staffing-v2` (seed.5) and one lesson, `sql-07-join-fix`.** | Accepted — engineering | `J2` step 6 is *she fixes the join condition and the fan-out disappears.* Over `departments` and `employees` that is **not demonstrable**, and the earlier report said so honestly: a department really does have many employees, so the fan-out is a property of the world and no corrected predicate removes it. The alternatives were (a) accept 6/7 on `J2` permanently, (b) replace the dataset, (c) add the smallest fixture that makes a *repairable* wrong predicate possible. (c) was chosen. `budgets` holds exactly three rows per department, one per quarter, so `on b.dept_id = d.id` returns **13,611 rows and a total 3.12x too large**, executes without error, and adding the forgotten `and b.period = '...'` returns **4,537 rows** and removes the fan-out completely. **Cost, measured not estimated:** +13,611 rows (27,222 → 40,833), **+90 ms** of seeding in Node, one new table in the schema explorer, and a `SEED_VERSION` bump that invalidates no existing answer key — `departments` and `employees` are untouched and all 179 unit tests re-measure them. **Rejected:** inventing a dataset with a fan-out that looks fixable but is not, which would have taught a false model |
+| D-027 | **The engine's error position is surfaced in the interface (`J1` step 7).** | Accepted — engineering | `J1` step 7 asks for *a plain-English error above the raw engine error, **pointing at the position***. The heading and the raw message were already there; the position was **parsed onto `SqlFault` and then dropped** before it reached the panel, so the product could say what was wrong but not where. That was a real gap in a documented journey step, found by reading the journey against the code rather than by a test failing. The panel now echoes the learner's own line with a caret under it, and **renders nothing at all when the engine reported no offset** — a write blocked by Odyssey itself has no engine position, and inventing one would be a fabricated claim about what PostgreSQL said. The caret row is `aria-hidden` with an equivalent sentence beside it, the same rule the execution spine follows |
+| D-028 | **`H-6` stays scoped to the original five lessons; the two join lessons are `G-E`'s.** | Accepted — engineering, and reversible by the owner | `H-6`'s detection thresholds were **pre-registered and dated on 2026-12-05** before the planted variant existed. Extending the study to seven lessons changes the defect count, the detection denominator and the false-positive baseline, so every pre-registered number would need rewriting — which is precisely what pre-registration exists to prevent, and the temptation would be to choose numbers the study then meets. `H-6` measures whether review *works*; five lessons is enough for that. **All seven** real lessons are inside `G-E`, which is the gate that lifts *not reviewed yet*. Recorded in [`sql-review-pack.md`](../content/sql-review-pack.md) §9.6. If the owner wants seven, that is a **new, newly dated pre-registration** made before the variant is authored, not a document edit |
+| D-029 | **The browser suite is typechecked, and `e2e/` becomes part of `npm run check`.** | Accepted — engineering | `tsconfig.json` is a solution file listing eight library and app projects; **`e2e/` was in none of them**, so a type error in a spec or in a shared helper surfaced only as a runtime failure in Playwright, or not at all. That is the same class of hazard as the vacuous `tsc --noEmit -p tsconfig.json` already recorded in `CORRECTIONS-2026-12-04.md`. `e2e/tsconfig.json` is `noEmit` and non-composite, so nothing is added to the solution and no build output changes; `e2e/globals.d.ts` declares the two Node surfaces the suite reads (`process.env`, `fs/promises` `readFile`) rather than adding `@types/node` to typecheck two lines. `typecheck:e2e` runs inside `check`, which `.github/workflows/check.yml` already invokes, so CI gains it without a workflow edit. It passes clean on the current tree |
+| D-030 | **Results-panel tabs are opened only through `openResultsTab()`, which asserts the pane precondition.** | Accepted — engineering | Below 768 px `SqlStudio.css` lays out only the active workspace pane (`.studio [data-pane] { display: none }`), so every results tab resolves in the DOM with **no bounding box** whenever another pane is active, and `locator.click()` waits for a visibility that can never arrive until the test timeout. That is the mechanism behind both 150 s hangs (`execution.spec.ts:247`, then `:161` after the first fix was wired into `showPane` alone and the hazard simply relocated). The helper brings the result pane forward, asserts `data-active-pane="result"` where the narrow layout exists, bounds the visibility wait, activates with a keyboard fallback and asserts the tab became selected — so a real regression fails **at the control within 15 s** instead of consuming the 150 s budget. `timeout: 150_000` is unchanged and **workers were not capped**: contention is measurable but second-order, and in the run that failed, every other `mobile-375` test finished inside its normal 9–18 s band. Evidence and the superseded first diagnosis: [`11-j2-step6-and-test-reliability.md`](../validation/11-j2-step6-and-test-reliability.md) §3 |
+| D-031 | **Studios are code-split, one chunk each.** | Accepted — engineering | Two eagerly-imported studios measured **120.3 KiB gzip** of initial JS against a 180 KiB budget, so the fourth would have broken it. `React.lazy` per studio took the entry chunk to **73.2 KiB** — *below* the 101.5 KiB it was before the second studio existed — with a designed `Suspense` loading state rather than a blank frame. The cost is recorded in `D-032`, because splitting had a consequence in the test suite that the suite was badly placed to survive |
+| D-032 | **One `showPane` helper, in `e2e/actions.ts`, used by every spec.** | Accepted — engineering | There were **four** copies of it plus three inline variants, all with the same shape: *if the pane tab is visible, click it.* Code-splitting (`D-031`) introduced a gap between the shell painting and the workspace arriving, during which no tab exists — so every copy silently did nothing, which is harmless above 768px and fatal below it, where the caller is then left interacting with a pane `display: none` has removed. **46 `mobile-375` tests failed** on the first full run after the split. Fixing the shared copy alone cut it to 18, because the duplicates kept the defect alive — the same lesson as `D-030`, where fixing the failing line relocated the hang instead of closing it. The helper now waits for a workspace to be attached before deciding, and duplication of it is what the fix actually removed |
+| D-033 | **Programming Studio runs Ody, Odyssey's own teaching language — not Python.** | Accepted — engineering | M01 needs real execution, and the options were a WASM Python (a multi-megabyte dependency, and `R17` already records one young single-vendor WASM engine as a risk) or an interpreter of our own. An interpreter was chosen: ~1,400 lines, no new dependency, **no `eval` and no `Function`**, a step budget enforced *inside* the evaluator so `while True` stops with a location rather than a timeout, and a recorded call stack per step that makes the debugger possible at all. The syntax is Python-shaped so a beginner spends attention on ideas rather than punctuation — and the product **never calls it Python**, naming the language and version on every result, because claiming to run Python and running a subset is precisely the dishonesty this product exists against. An e2e test asserts the word Python appears nowhere in the studio |
+| D-034 | **Engineering Practice implements Git's model, not a Git simulation.** | Accepted — engineering | `M09` tranche 1 is *"Git, including real conflicts"*, and the value is entirely in the conflicts being real. A scripted conflict teaches the ceremony; a three-way merge with a genuine merge base teaches why one side changing is not a conflict and both sides changing is. So: content-addressed commits, branches as pointers, an index that stores **content** (a set of paths was the first attempt and was wrong — it made `add` a label rather than a snapshot, contradicting the lesson written for it, and the answer-key test caught it). What it is **not** is Git: no remotes, no packfiles, no rename detection, a short digest rather than SHA-1 — and the studio says so in prose and in its envelope |
+| D-035 | **System Design produces only `modelled` figures, with its assumptions as a pane.** | Accepted — engineering | `phase0.5/02` names M07 the product's highest fabrication risk *"precisely because the real thing is unobservable"*. A number here can be invented with nothing to contradict it, so the defence is a model small enough to state in full: arrival rates, capacity as replicas × 1000/serviceMs, and M/M/1 queueing — all arithmetic a learner can check on paper. `assumptions()` returns the six assumptions in words and the studio shows them as a **pane**, not a footnote. Every figure is tagged `modelled`; an e2e test asserts **no `real` tag appears anywhere in the analysis**. At 100% utilisation it reports *unbounded* rather than a large finite number, because any finite latency there would be a fiction |
+| D-036 | **LLD reports structural facts and never a score.** | Accepted — engineering | *"Is this a good design"* has no measurable answer, so a studio that graded designs would be inventing authority. What **is** computable: concerns per class, concrete dependencies, unsupported methods, cycles. Each finding states the count it came from and is phrased as something to consider; a clean model produces **no findings at all**, which a test asserts, because a checker that always has something to say is a horoscope. `phase0.5/02` lists diagram↔code consistency as M05's open risk, answered structurally: the **code view is generated from the model**, so there is no second copy to drift |
+| D-037 | **M10 ships one project, not two or three.** | Accepted — engineering, and the owner may disagree | `04` §R23 says ship *"2–3 projects well"*. Project 1 (CLI task tracker) is complete and genuinely executable on the Ody engine: four vertical milestones, a decision journal whose consequences are revealed only at the change request, an injected defect whose symptom is realistic, and a change request chosen to interact with the recorded decisions. Project 2 needs the SQL engine wired into this workspace and project 3 needs an HTTP execution capability Odyssey does not have — shipping either as prose with no execution would be the placeholder the brief forbids. **Part 11 (deployment) of the twelve-part structure is marked not-implementable** rather than faked, for the same reason tranche 3 is out of scope. Both the remaining nine projects and the absent part are listed in the interface |
+| D-038 | **A stacked studio column neutralises its own flex ratios with equal specificity.** | Accepted — engineering | The three-column layout sizes two stacked panes by ratio: `.X__col--reference > *:first-child { flex: 3 1 0 }`. At 768 the columns stack and those ratios must stop applying — and the first attempt, `.X__col > * { flex: none }`, **loses on specificity** (one class against one class plus a pseudo-class), so it never applied however late it appeared in the file. Two panes then shared one column by ratio while their content was taller, and the second pane's empty-state message **painted on top of the first pane's buttons**. The button was visible, enabled, stable and reported uncovered at its unscrolled position; `page.click()` simply never landed, and the test spent its whole 150 s budget on the first click with no action named in the report. Diagnosed with `elementsFromPoint` at the button's centre *after* scrolling it into view, which named `DIV.smsg` as the topmost element. The override now lists `:first-child` and `:last-child` explicitly so it wins. **Four studios carried this**, and `SqlStudio.css` already documents the same class of defect at the same breakpoint — found there in 2026 by an end-to-end test, and reintroduced here by copying the layout without the fix |
+| D-039 | **The progress dashboard was outside the accessibility audit, and is now inside it in three states.** | Accepted — engineering | The axe suite scanned 37 lessons, every studio workspace, the rail, the provenance dialog and the project lab — and not the one screen reachable from all of them. It was missed because it was the last screen built and the audit's scan list is hand-written, which is a real weakness of a hand-written list and worth saying. Its two states share almost no markup: the populated one adds a `<dl>` of figures and a bar drawn from a CSS custom property, the empty one a `StateMessage`; a deletion adds a `role="status"` that exists nowhere else. All three are now scanned, because scanning whichever state happens to load first would have covered a third of it |
+| D-040 | **The browser suite runs on four workers, not eight.** | Accepted — engineering, on a measurement that overturned the first reading | One test failed in one run with `locator.focus: Target page, context or browser has been closed`, 1.1 s in, **after** the locator had already resolved the correct `<textarea>` with the correct content — the page existed and then ceased to. Nothing in the test closes a context. The first investigation pointed away from memory: the suite re-ran clean, and the heaviest spec re-run at `--repeat-each 2` — deliberately worse than the failing conditions — passed **312 of 312**. **The sampler is what settled it.** Free physical memory, taken every 5 s through four full runs on a 15,773 MB machine, reached a floor of **1 MB**, with the headless browsers alone peaking at **6.4 GB**: eight workers can hold eight PGlite instances, each a compiled WASM PostgreSQL with `initdb` run and 40,833 rows seeded. Across those four runs two failed, each once, each in `accessibility.spec.ts`, and each in one of the two shapes memory exhaustion takes — a browser killed, and a `page.evaluate` that never returned inside 150 s. So: `workers: 4`. **Not `retries`**, which would turn exactly these events into silent passes, and **not a larger `timeout`**, which would turn the second into a slower pass and leave the first untouched; neither addresses a machine with no memory left. **The cap cost almost nothing**: two clean runs at 5.0 and 4.8 min, against 4.5 and 5.4 min at eight workers — the suite was memory-bound, not CPU-bound. **And the largest consumer is not the suite:** measured mid-run, the editor held **4,853 MB** across 17 processes against the suite's 2,148 MB at four workers, so `workers` is the only one of those numbers this repository controls rather than the whole cause. Per worker the suite holds ~525 MB and does not grow across a run, so there is no evidence of a leak. `--workers=N` still overrides it for a deliberate experiment. Full evidence: [`17-full-verification-2026-12-06b.md`](../validation/17-full-verification-2026-12-06b.md) §3 |
+
+### What `D-026` does **not** do
+
+| | |
+|---|---|
+| It does not make `Q-G1` PASS | `J2` steps 2 and 3 remain partial for reasons stated precisely in [`11-j2-step6-and-test-reliability.md`](../validation/11-j2-step6-and-test-reliability.md) §4. Step 6 is closed; the criterion is not |
+| It does not mark `sql-07-join-fix` reviewed | It carries `reviewedBy: null` like the other six and prints *not reviewed yet*. It **adds** to `G-E`'s scope rather than reducing it |
+| It does not change any existing lesson's figures | `departments` and `employees` are byte-identical under seed.5. Every figure in lessons 1–6 is re-measured against the real engine on every test run and all of them still hold |
+| It does not add a visualisation | The execution spine, its provenance contract and its text equivalent are untouched, which is also why `J2` step 3 stays partial |
+
+**`Q-5` condition 5, principle `P11` and the `S15` conditions of `D-022` are untouched by all three decisions above.** None of them weakens a human-validation requirement, and `G-E` remains BLOCKED and mandatory.
+
+
 ## Pending decisions
 
 Each is owned by a research question and must not be settled by assumption.
@@ -73,8 +124,20 @@ Each is owned by a research question and must not be settled by assumption.
 
 ## Phase status
 
-| Phase | Status |
-|---|---|
-| Phase 0 — Discovery & Requirements | **Complete, awaiting owner review** (AC-P0-23) |
-| Phase 1 — Technical Research & Feasibility | Planned, not started |
-| Phases 2–9 | Not started |
+This table was stale for one day and is corrected here rather than quietly: it still read
+*"Phase 1 — planned, not started"* after `docs/phase1/` had been written and the engine chosen.
+A phase is marked complete below only where a named artefact exists; where a gate depends on a
+person, that is said instead of being rounded up.
+
+| Phase | Status | What says so |
+|---|---|---|
+| Phase 0 — Discovery & requirements | **Complete, owner review open** | `docs/phase0/` (9 documents). `AC-P0-23` is an owner sign-off and is **not** satisfied |
+| Phase 1 — Technical research & feasibility | **Complete on evidence, gate 5 open** | `docs/phase1/` (29 records), `ADR-0007`. Gates 1–4 of §*Decision gates* are closed with measurements; **gate 5, the owner's review and approval, is open** |
+| Phase 2 — Architecture | **Complete for v0.1 scope** | `ADR-0001`–`ADR-0015`, the package boundaries, and `scripts/lint-provenance.mjs` which enforces one of them mechanically |
+| Phase 3 — Design system | **Complete** | `packages/ui`, `packages/tokens`, `scripts/lint-tokens.mjs`, `scripts/lint-contrast.mjs` |
+| Phase 4 — Curriculum | **Partial — blocked by `G-E`** | 37 lessons across six curricula, every printed figure re-measured by an answer-key test. **No lesson has been reviewed by a person**; all 37 carry `reviewedBy: null` |
+| Phase 5 — Implementation | **Complete for the scope taken** | Six studios, a project lab, a dashboard. The scope *not* taken is listed in [`16-first-release-status.md`](../validation/16-first-release-status.md) §4.2 rather than left implied |
+| Phase 6 — Testing | **Complete (automated half)** | 551 unit tests, 684 browser tests at three viewports, four custom lints. The half it is not: see [`17-full-verification-2026-12-06b.md`](../validation/17-full-verification-2026-12-06b.md) §6 |
+| Phase 7 — Security & reliability | **Complete as review; gaps named** | [`15-security-and-production-readiness.md`](../validation/15-security-and-production-readiness.md), including the four items it does **not** claim to have fixed |
+| Phase 8 — Deployment preparation | **Prepared, not performed** | [`DEPLOYMENT.md`](../DEPLOYMENT.md). Nothing has been deployed anywhere |
+| Phase 9 — Release | **Blocked** | `G-E` (37 human reviews), `H-6`, `Q-G6`, `Q-G8`, `AC-MVP-24`, and four owner decisions. None of these is an engineering task |
```

### `docs/decisions/CORRECTIONS-2026-12-04.md`

`+18 / -0`

```diff
diff --git a/docs/decisions/CORRECTIONS-2026-12-04.md b/docs/decisions/CORRECTIONS-2026-12-04.md
index 3d467b3..e489b1a 100644
--- a/docs/decisions/CORRECTIONS-2026-12-04.md
+++ b/docs/decisions/CORRECTIONS-2026-12-04.md
@@ -106,3 +106,21 @@ Separate from the `G-*` corrections: these are changes the **decisions** require
    `../phase0.5-owner-review/09-comprehensive-owner-review-record.md` §1). A review that got three
    things wrong about its own findings is not a review whose remaining findings should be taken on
    trust.
+
+---
+
+## Addendum, 2026-12-05 — `Q-G1`'s citation
+
+| | |
+|---|---|
+| **ID** | `C-10` |
+| **What was wrong** | `Q-G1`, in `../phase0.5/15-professional-first-release-standard.md` §3, required *"all ten of **Doc 08 §2.3's** steps"*. `../phase0.5/08-ux-and-interaction.md` has **no §2.3** — not in either committed revision (`05c95b2`, `08f76d8`), each of which returns **zero** occurrences of the string `2.3`. Its §2 is **eight principles**, not ten steps. **No ten-step list exists anywhere in the repository or in any commit of its history**, and no numbered list under `docs/` reaches item 10 |
+| **Where it came from** | Transcribed verbatim from `../phase0.5-owner-review/09-comprehensive-owner-review-record.md:207` §F.3 and adopted by owner decision `Q-10`. The likeliest source of "ten" is the immediate neighbourhood: §F.3 is itself a list of **ten** criteria, and `Q-G7` in the same table counts **ten** core flows |
+| **Correction applied** | The citation now reads **`J1` (8 steps) and `J2` (7 steps), `../phase0/02-personas-and-journeys.md` §2** — which is what the row's own coverage column, `AC-MVP-08/09`, already resolved to. Marked in place as `[AMENDED 2026-12-05, owner decision: option A]`, and the verification-method row in §5 is amended to match |
+| **What was NOT changed** | The substantive clause: **≥ 3 concepts, end to end, not just a single filtering query.** It is unchanged, and the amendment makes `Q-G1` **harder** to pass, not easier — fifteen enumerated steps can be audited where "ten steps of a section that does not exist" could only ever pass by default |
+| **Owner decision** | Option A, 2026-12-05. Logged as `D-023` in [`DECISION-LOG.md`](DECISION-LOG.md). Full analysis in [`Q-G1-OWNER-DECISION.md`](Q-G1-OWNER-DECISION.md); the investigation is in [`Q-G1-CITATION-CORRECTION.md`](Q-G1-CITATION-CORRECTION.md) |
+| **The verbatim record** | `09-comprehensive-owner-review-record.md` is **not** edited. It is a verbatim record and stays one; the correction lives here and in the normative standard, exactly as `D-3` was handled |
+| **Consequence** | `Q-G1` stays **PARTIAL**. The amendment did not close it — it made the gap nameable. `J1` scores 7 of 8 and `J2` 4 of 7 fully, so a JOIN lesson was authored (`sql-06-join`) and `J2` still has two partial steps and one that this dataset cannot demonstrate |
+
+`[CONSTRAINT]` **No ten steps were invented.** The option that would have recovered the original
+number required a list only the owner could supply, and it does not exist.
```

### `docs/validation/02-sql-studio-acceptance-matrix.md`

`+27 / -16`

```diff
diff --git a/docs/validation/02-sql-studio-acceptance-matrix.md b/docs/validation/02-sql-studio-acceptance-matrix.md
index bcedc1e..668c95f 100644
--- a/docs/validation/02-sql-studio-acceptance-matrix.md
+++ b/docs/validation/02-sql-studio-acceptance-matrix.md
@@ -10,7 +10,7 @@
 | **Date** | 2026-12-05 |
 | **Criteria** | The ten criteria `Q-G1`…`Q-G10` adopted by owner decision **`Q-10`**, verbatim from `docs/phase0.5/15-professional-first-release-standard.md` §3 |
 | **Classification** | **PASS** · **PARTIAL** · **FAIL** · **BLOCKED** (waiting on an owner decision or a person) · **NOT VERIFIED** (no evidence either way) |
-| **Evidence base** | `npm run check` — typecheck, three lints, **144 unit tests in 15 files, all passing** · `npx playwright test` — **202 passing, 2 skipped**, across 375 / 768 / 1280 · `docs/validation/01-sql-studio-technical-validation.md` for the measurements · direct code inspection where no test exists |
+| **Evidence base** | `npm run check` — **two** typechecks (the project solution, then `e2e/`), **four** lints (`tokens`, `provenance`, `timeouts`, `contrast`), **551 unit tests in 27 files, all passing** · `npx playwright test` — **673 passing, 14 skipped**, across 375 / 768 / 1280 · `npm run build` — initial JS **74.0 KiB gzip against a 180 KiB budget** · `docs/validation/01-sql-studio-technical-validation.md` for the measurements · direct code inspection where no test exists |
 | **Verdict** | **SQL Studio is NOT complete**, and what remains is no longer code. **Six criteria pass, three are partial, none fails**, one is not verifiable on this hardware. What remains needs people, not commits: **a human review of each lesson** (gate `G-E`, mandatory by the `D-3` decision of 2026-12-05), **a stranger** to test the authoring guide (`Q-G8`), **one green CI run**, which needs a push (`Q-G9`), **a mid-range device** (`Q-G6`), and **the owner to say what `Q-G1`'s "ten steps" were**, since that citation resolves to nothing in the repository |
 
 ---
@@ -19,7 +19,7 @@
 
 | ID | Criterion, in short | Class | Evidence, and what is missing |
 |---|---|---|---|
-| **`Q-G1`** | The full workflow works end to end for **≥ 3 concepts** | **PARTIAL** | **The substantive clause is met.** Three distinct concepts have engine-verified `write-query` exercises: filtering (`sql-02-x2`), ordering and limiting (`sql-03-x3`), grouping and aggregation (`sql-04-x3`), each with a `referenceSql` run by the real engine — `e2e/learning.spec.ts` drives two of these end to end. **What cannot be checked:** the criterion says "all ten of Doc 08 §2.3's steps", and **no such step list exists** anywhere in the repository. `docs/phase0.5/08-ux-and-interaction.md` §2 is eight *principles*, not ten steps, and there is no §2.3. The citation is dangling, inherited from `docs/phase0.5-owner-review/09-comprehensive-owner-review-record.md:207`. **Recorded as a documentation defect**; the criterion cannot pass as written until the owner says what the ten steps are |
+| **`Q-G1`** | **`[AMENDED 2026-12-05, owner decision D-023: option A]`** The end-to-end workflow of **`J1` (8 steps)** and **`J2` (7 steps)**, `../phase0/02-personas-and-journeys.md` §2, works end to end for **≥ 3 concepts** | **PARTIAL** | **The ≥ 3 concepts clause is met**: filtering (`sql-02-x2`), ordering and limiting (`sql-03-x3`), grouping (`sql-04-x3`), joining (`sql-06-x3`, `sql-06-x4`) and repairing a join (`sql-07-x3`, `sql-07-x4`) all have `referenceSql` executed by the real engine. The original citation — *"all ten of Doc 08 §2.3's steps"* — named a section that exists in no committed revision, so option C was unavailable; see `../decisions/CORRECTIONS-2026-12-04.md` `C-10`. **Rescored against the real step lists on 2026-12-05, after `sql-07-join-fix`: `J1` 8 of 8** (step 2 by the owner-approved opt-in deviation `D-019`; **step 5 re-measured as a full YES** — `sql-01-select`'s own query returns `refusals: []` with `FROM 22,685 derived` reconciled against `Seq Scan: 22685`, so the earlier PARTIAL was pessimistic; **step 7 was found NOT met and was closed** — the engine's character position was parsed and then dropped before it reached the panel, `D-027`). **`J2` 5 of 7 fully** — **step 6 is closed**, which is the headline: `sql-07-join-fix` hands the learner a predicate that runs, returns 13,611 rows instead of 4,537 and a total 3.12× too large, and the repair removes the fan-out completely, verified in a real browser at 13,611 → 4,537 in the result count, the plan's `Hash Join` and the spine. **Steps 2 and 3 remain partial, and neither is a content gap:** step 2 because the product holds **no expectation** for a freely typed query and manufacturing one would be an invented claim — the mismatch is delivered by the `predict` exercise instead; step 3 because the fan-out is shown as stage cardinality (`Hash` 4,537 → `Hash Join` 13,611) rather than **drawn** row by row, and closing it means a new `SpineStage` variant that would change the spine's provenance contract and the text equivalent two `AC-MVP-24` tests pin. Full rescoring: [`11-j2-step6-and-test-reliability.md`](11-j2-step6-and-test-reliability.md) §4 |
 | **`Q-G2`** | Every error, empty and failure state **names a next action** — verified by **enumeration** | **PASS** | **Closed in this session, by the compiler rather than by a test.** `StateMessage`'s props are now a discriminated union: `next` — prose naming what to do — is **required** for the four kinds that strand a learner (`empty`, `fault`, `blocked`, `lost`) and optional for the two that do not (`loading`, `refusal`, where the next action is to wait and where nothing has failed). The change **immediately found nine dead ends** the old optional prop allowed, every one of which now names its next action. The enumeration is the type, which covers states not yet written; `e2e/acceptance.spec.ts` spot-checks two of them in the browser |
 | **`Q-G3`** | **Prediction locking verified by test** | **PASS** | **Implemented in this session.** A `predict` exercise now shows an estimate field and a **Lock my prediction** control; **Check my answer is disabled until it is locked**, the input is *removed* rather than disabled once it is, and the check runs against the locked value, never against the field. Irreversibility is enforced in the **pure reducer** — a second `prediction-locked` event is ignored — so it holds without the UI. The honest half: `LessonProgress.firstExecutedAt` records when the engine first produced a result in that lesson and **survives a reload**, so a prediction locked after a run is kept but marked *"This is not being counted as a prediction"*. Tests: 5 reducer tests in `packages/progress/src/reduce.test.ts`, 4 browser tests in `e2e/acceptance.spec.ts` × 3 viewports, plus two rewritten tests in `e2e/learning.spec.ts` |
 | **`Q-G4`** | **P12 non-silence**: first-run storage disclosure · explicit persistent-storage request · **proactive export prompt** | **PASS — 3 of 3** | First-run disclosure was already there. **Added in this session:** `packages/persistence/src/export.ts` and `apps/web/src/studios/sql/WorkspaceActions.tsx` give the learner **Export my queries** — a plain `.sql` file with one commented block per lesson, so it opens in any database tool, and an empty export explains itself rather than being a zero-byte download — and **Ask the browser to keep this**, which calls `navigator.storage.persist()` and reports **what the browser actually answered**, refusal included. `estimate()` is never consulted (`S7` measured it under-reporting ~400×). The loss message's promise is now true. Tests: 11 unit tests, 3 browser tests × 3 viewports, including a real file download whose contents are read and asserted |
@@ -27,31 +27,42 @@
 | **`Q-G6`** | `time-to-first-content` and `time-to-engine-ready` measured **separately**, on **real mid-range hardware** | **NOT VERIFIED** | The two numbers are now measured separately — that half is done: **148 ms** to first content, **1,907 ms** from Run to first result, cold on LAN; and on a throttled cold link **2,591 ms / 117,606 ms** (§1 of the validation doc). **But the criterion says "real mid-range hardware", and this is a developer laptop.** A 4× CPU-throttle proxy moved engine start by only 5%, and the most likely reason is that Chrome's CPU throttling did not reach the Web Worker PGlite runs in — so the proxy gives no confidence and is not offered as a substitute |
 | **`Q-G7`** | **No unhandled rejection and no console error** on the ten core flows | **PASS** | **Closed in this session.** `e2e/reliability.spec.ts` names the ten flows in a `FLOWS` array, asserts the array has ten entries, and runs each in its own page with a `console` + `pageerror` recorder that must end empty. **33 tests pass** (eleven × three viewports), covering studio entry, deep link, lesson navigation, schema explorer, declining the engine, real execution, invalid SQL, plan reading, exercise answer plus reload recovery, and theme plus provenance key |
 | **`Q-G8`** | **One authoring guide sufficient for a stranger to add a unit** | **PARTIAL** | **Written in this session:** `docs/content/AUTHORING-GUIDE.md` — five commands to a running app, where content lives, the four exercise kinds and when each is honest, the provenance rule, how the answer-key test re-measures your numbers against the real engine (with the advice *not* to work them out by hand), the pre-PR checklist, a troubleshooting table, and a closing section naming the five places it is most likely to fail a newcomer. **Still PARTIAL, and it cannot be otherwise:** the criterion is a *stranger succeeding*, not a document existing, and no stranger has used it. Its own status line says so |
-| **`Q-G9`** | **Engines independently testable without the UI**; content CI green | **PARTIAL** | **First half: PASS, strongly.** `packages/engine-sql` is tested with no browser and no React — `pglite-engine.integration.test.ts` starts real PGlite in Node and runs real SQL, and `apps/web/src/content/answer-keys.test.ts` re-measures **every figure printed in the curriculum** against the live engine. `S18`'s domain-neutral engine contract is conformance-tested. **Second half: a pipeline now exists and has never run.** `.github/workflows/check.yml` was added in this session — typecheck, three lints, 144 unit tests, 202 browser tests on Linux, and the budget check. It cannot execute until the owner commits and pushes, **including `package-lock.json`, which is currently untracked and which `npm ci` requires.** "Content CI green" therefore remains **unproven**, and this row stays PARTIAL until a run exists to point at |
+| **`Q-G9`** | **Engines independently testable without the UI**; content CI green | **PASS** | **First half: PASS, strongly.** `packages/engine-sql` is tested with no browser and no React — `pglite-engine.integration.test.ts` starts real PGlite in Node and runs real SQL, and `apps/web/src/content/answer-keys.test.ts` re-measures **every figure printed in the curriculum** against the live engine. `S18`'s domain-neutral engine contract is conformance-tested. **Second half: PASS as of 2026-12-05 — the pipeline ran on GitHub and passed.** `.github/workflows/check.yml`, run [47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814) on commit `6645708`: **success in 2 m 43 s** on `ubuntu-latest`. `npm ci` installed 109 packages; typecheck, three lints, **144 unit tests**, the build, the budget check (**95.2 KiB gzip against 180**) and **202 browser tests, 2 skipped** all passed, every number identical to the local run at the time. Two things genuinely unverified before that run are now verified: **PGlite executes real SQL on Linux**, and `playwright install --with-deps` works on the runner. **`[HISTORICAL — do not update]`** These are that run's own figures, from 2026-12-05 on commit `6645708`. It predates `lint:timeouts`, the WCAG audit and `sql-06-join`, so three lints, 144 unit tests and 202 browser tests are **correct for this run**. Current figures are in §0 of `05-consolidated-acceptance-matrix.md`; a future run will show two typechecks, four lints, 179 unit tests and 352 browser tests. |
 | **`Q-G10`** | A token set exists and **every** v0.1 surface uses it — no ad-hoc values | **PASS** | `scripts/lint-tokens.mjs` passes; `scripts/check-contrast.mjs` reports **165 distinct pairs passing across 2 themes × 6 studios**; `scripts/lint-provenance.mjs` confines `mintReal` to 2 permitted uses. Enforced mechanically on every `npm run check`, not asserted |
 
-**Counts: 6 PASS · 3 PARTIAL · 0 FAIL · 1 NOT VERIFIED · 0 BLOCKED.** No criterion now fails.
+**Counts: 7 PASS · 2 PARTIAL · 0 FAIL · 1 NOT VERIFIED · 0 BLOCKED.** No criterion fails. `Q-G9` became PASS on 2026-12-05 when the first real CI run succeeded ([47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814)); see `05-consolidated-acceptance-matrix.md` for the per-step output.
 
 ## 2. The gates
 
 | Gate | Position |
 |---|---|
 | **G-A · Product design** | `Q-G10` **PASS** · `Q-G5` **PASS** → **closed** |
-| **G-B** | `Q-G2` **PASS** · `Q-G3` **PASS** · `Q-G4` **PASS** · `Q-G5` **PASS** · `Q-G1` **PARTIAL** on a dangling citation → **open only on a documentation question** |
-| **G-E · Educational correctness** | **OPEN — and `D-3` is now settled, so it is open for a different and better-defined reason.** The owner's decision of 2026-12-05 (`docs/decisions/OWNER-DECISIONS-2026-12-05.md`) **retained** `Q-5` condition 5 and principle 11, kept human educational review **mandatory**, and **deferred `S15`/`H-6` on reviewer availability**. So: (1) **no lesson has been reviewed**, and every lesson keeps its `not reviewed yet` line; (2) review-process efficacy is recorded as **`UNVALIDATED`, not passed**, and no claim that the checklist works may be made; (3) `G-E` stays a **process** gate for now, and becomes an **efficacy** gate the moment `S15` reports. **The only thing `H-6` now waits on is two or three SQL-competent reviewers independent of authoring** — its protocol, planted-error methodology and pre-registered thresholds are prepared (`docs/content/sql-review-pack.md` §§7–9, `docs/content/H-6-SEALED-planted-errors.md`) |
-| **G-G · Performance** | **Open on `Q-G6`** — the two numbers are measured separately, but not on mid-range hardware |
-| **G-H · Reliability and testing** | `Q-G7` **PASS** · `Q-G9` **PARTIAL** — engines are independently testable, and a CI workflow now exists but **has never run**, so "content CI green" is still a claim without a run behind it |
-| **G-I · Documentation** | **Open on `Q-G8`** — the authoring guide now exists; the criterion needs **a stranger** to use it successfully, and that is the part no amount of writing closes |
+| **G-B · UX completeness** | `Q-G2` **PASS** · `Q-G3` **PASS** · `Q-G4` **PASS** · `Q-G5` **PASS** · `Q-G1` **PARTIAL** → **open on `Q-G1`**, and the gap is now two deliberate ones rather than a missing capability. `J2` step 6 — the step this dataset could not demonstrate — was closed on 2026-12-05 by `sql-07-join-fix` and the `budgets` fixture (`D-026`). What is left is `J2` step 2, a principled refusal to invent an expectation, and `J2` step 3, a scoped visualisation feature deliberately not started. **Neither needs a person** |
+| **G-C · Functional completeness** | **PASS with one owner-approved disclosed exception: five labelled, disabled, non-navigable roadmap entries** (`../decisions/G-C-DISCLOSED-EXCEPTION.md`, decision `D-024`). That full form, never a bare PASS. All **27** other interactive controls in `apps/web/src` and `packages/ui/src` have a handler — enumerated, not sampled; the only other `disabled` attributes are state-dependent and correct |
+| **G-D · Execution correctness** | **PASS.** `AC-MVP-01` — `lint:provenance` confines `mintReal` to 2 permitted uses and no mock returns rows · `AC-MVP-02` — the Plan tab is real engine output, tagged `real` · `AC-MVP-03` — the `S4` rule, `reconcile.ts`, and the live refusal *"No plan node produced 22,685 rows"* · `AC-MVP-06` — `e2e/learning.spec.ts`, *"a written query is marked by running it, not by matching text"*, and `e2e/join-lesson.spec.ts` proves a differently-written join still passes · `AC-MVP-07` — `decompose.test.ts` plus the visible fallback |
+| **G-E · Educational correctness** | **BLOCKED — mandatory, and `D-3` was settled in the direction that keeps it binding.** The owner's decision of 2026-12-05 (`../decisions/OWNER-DECISIONS-2026-12-05.md`, logged `D-022`) **retained** `Q-5` condition 5 and principle `P11`, kept human educational review **mandatory**, and **deferred `S15`/`H-6`** on reviewer availability. So: (1) **no lesson has been reviewed** — all **six**, including `sql-06-join`, carry `reviewedBy: null` in data, so the page says *not reviewed yet* as a fact rather than as prose; (2) efficacy is recorded **`UNVALIDATED`, not passed**; (3) `G-E` is a **process** gate today and becomes an **efficacy** gate the moment `S15` reports. **`H-6` waits only on two or three SQL-competent reviewers independent of authorship** — protocol, planted-error methodology and pre-registered thresholds are prepared (`../content/sql-review-pack.md` §§7–9, `../content/REVIEWER-HANDOUT.md`, and the sealed specification which stays out of the public repository) |
+| **G-F · Accessibility** | **PASS, with `AC-MVP-24` on clause (ii) and that fact recorded in full.** `AC-MVP-22` **PASS** — keyboard-only operation including execute, verified with no pointer event at all · `AC-MVP-23` **PASS for its automated audit requirement and nothing more** — `axe-core` 4.14.1, `wcag2a + wcag2aa + wcag21a + wcag21aa`, no rule disabled, zero violations; **not** a claim of complete WCAG 2.1 AA conformance · `AC-MVP-24` **PASS (clause ii: documented limitation; a textual equivalent exists and has NOT been validated with a screen-reader user)** — decision `D-025`, `../validation/10-accessible-equivalent-limitation.md`; a real session is outstanding work **before the next major release** · `AC-MVP-25` **PASS** |
+| **G-G · Performance** | **Open on `Q-G6`** — the two numbers are measured separately, but not on mid-range hardware. The bundle budget **is** a CI assertion and passes |
+| **G-H · Reliability and testing** | `Q-G7` **PASS** · `Q-G9` **PASS** — engines are independently testable, and the CI workflow **ran on GitHub and passed** ([47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814), 2026-12-05). **Gate closed** |
+| **G-I · Documentation** | **Open on `Q-G8`** — the authoring guide now exists and `README.md` points at it; the criterion needs **a stranger** to use it successfully, and that is the part no amount of writing closes |
+
+**Four gates closed** (`G-A`, `G-D`, `G-F`, `G-H`) · **one PASS with a recorded exception** (`G-C`) ·
+**four open** (`G-B`, `G-E`, `G-G`, `G-I`), of which only **`G-E` is mandatory for release**.
 
 ## 3. Why SQL Studio is still not complete
 
-Three reasons, and none of them is now a missing feature:
+Four reasons, and none of them is a missing feature:
 
-1. **`G-E` is open: no lesson has been reviewed by a human for pedagogy.** `D-3` is settled, and it was settled in the direction that *keeps* this gate binding — human review stays mandatory, and the owner's decision says in terms that educational validation is **not** complete merely because the automated tests pass. The 144 unit tests and 202 browser tests verify that the **numbers** are right; they say nothing about whether the **teaching** is right. The brief's rule stands: no mandatory release gate may be open when the studio is called complete.
-2. **`Q-G8` needs a stranger.** The guide is written; the criterion is someone who did not write Odyssey following it to a merged unit, and reporting where it failed them.
-3. **`Q-G6` needs a mid-range device**, and `Q-G9` needs **one green CI run**, which needs a push — and pushing is yours, not mine.
+1. **`G-E` is BLOCKED: no lesson has been reviewed by a human for pedagogy** — and that now includes `sql-06-join` and `sql-07-join-fix`, the two newest and least examined of the **seven**. `D-3` was settled in the direction that *keeps* this gate binding: human review stays mandatory, and the owner's decision says in terms that educational validation is **not** complete merely because the automated tests pass. The unit and browser suites verify that the **numbers** are right; they say nothing about whether the **teaching** is right. No mandatory release gate may be open when the studio is called complete.
+2. **`Q-G1` is PARTIAL, and for better reasons than before.** `J2` step 6 is **closed** — `sql-07-join-fix` demonstrates a wrong join condition that runs, misleads, and is repairable, and the repair is verified by execution. `J1` is now 8 of 8, including step 7, which this task found unmet and fixed. What remains is `J2` step 2 (the product deliberately holds no expectation for a free-typed query) and `J2` step 3 (the fan-out is shown as cardinality, not drawn). Both are recorded with their cost in [`11-j2-step6-and-test-reliability.md`](11-j2-step6-and-test-reliability.md) §4.
+3. **`Q-G8` needs a stranger.** The guide is written and `README.md` now points at it; the criterion is somebody who did not write Odyssey following it to a working unit and reporting where it failed them.
+4. **`Q-G6` needs a real mid-range device.** Desktop CPU throttling is not a substitute and is not offered as one.
 
-`Q-G1`'s PARTIAL is a different kind of thing: the work is done for three concepts, and what is missing is a resolvable **citation** in the owner-review record.
+**`AC-MVP-24` is no longer in this list**, and it is worth being precise about why. It passes on
+**clause (ii)** of its own `or` — the limitation is documented plainly — which the Phase 0 wording
+permits in terms. A textual equivalent exists; **nobody who uses a screen reader has ever tried
+it**, and a real session is recorded as outstanding work before the next major release (`D-025`).
+That is a satisfied criterion with a named debt, not a closed question.
 
 ## 4. What was closed in this session, with evidence
 
@@ -72,6 +83,6 @@ Three reasons, and none of them is now a missing feature:
 
 - **No human has reviewed a single lesson for pedagogy.** `answer-keys.test.ts` verifies that the **numbers** are right; nothing verifies that the **teaching** is right. That is `D-3`.
 - **No WAN measurement and no mid-range device measurement.** Both need hardware this machine does not have, and the CPU-throttle proxy is reported as having probably not reached the worker at all.
-- **CI exists on disk and has never executed.** Every check is still, today, run by hand.
+- **CI is green, and that is the limit of what it proves.** It ran on Linux on 2026-12-05 and every check passed. It says nothing about pedagogy, about a real device, or about whether a stranger can author a lesson.
 - **The authoring guide has never been tested on a stranger**, so `R18` remains unmeasured — the guide is the instrument, not the measurement.
-- The initial JS bundle is **95.3 KiB gzip** against a 180 KiB budget; the on-demand engine chunks total **289.9 KiB gzip** and are disclosed before the opt-in rather than budgeted.
+- The initial JS bundle is **74.0 KiB gzip** against a 180 KiB budget — **down** from 101.5 KiB despite six studios, a project lab and a dashboard now existing, because each is code-split one chunk at a time (`D-031`); the on-demand chunks total **430.6 KiB gzip** and are disclosed before the opt-in rather than budgeted.
```

### `docs/validation/03-ci-change-set.md`

`+84 / -4`

```diff
diff --git a/docs/validation/03-ci-change-set.md b/docs/validation/03-ci-change-set.md
index fcd2d93..1ffb643 100644
--- a/docs/validation/03-ci-change-set.md
+++ b/docs/validation/03-ci-change-set.md
@@ -1,11 +1,14 @@
-# `Q-G9` — the CI workflow, verified locally, and the commit-ready change set
+# `Q-G9` — the CI workflow, the change set, and the first real CI run
+
+
+> **`[HISTORICAL RECORD — figures are not to be updated]`** Every number in this document describes the state of the repository at commit `6645708` and CI run 47510299814 on 2026-12-05: three lints, 144 unit tests, 202 browser tests, 95.3 KiB initial JS. All four are **correct for that moment** and are deliberately left alone. `lint:timeouts`, the WCAG audit and the `sql-06-join` lesson all came afterwards. For current figures see §0 of [`05-consolidated-acceptance-matrix.md`](05-consolidated-acceptance-matrix.md). The one thing corrected here is §4's count of the `scripts/` directory, which describes the directory as it is rather than a measurement taken then.
 
 | | |
 |---|---|
 | **Date** | 2026-12-05 |
-| **Status** | **Ready. Nothing committed, nothing pushed.** `git status` shows the same 179 paths before and after this document. **Recount before you stage** — `git add -A --dry-run | wc -l` — because every document written since changes it; it was 175 when this file was first drafted and 179 when acceptance closed |
+| **Status** | **DONE — committed, pushed, and CI passed.** Commit `664570850bc47501dd98cdd08032726856dce067` (`6645708`), 179 files, **17,036 insertions and 4 deletions**, pushed to `origin/main` on 2026-12-05. First CI run [47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814): **success in 2 m 43 s**. Repository visibility unchanged (**PUBLIC**), no history rewritten, no force-push, all 5 earlier commits preserved. The sealed file returns **HTTP 404** on GitHub |
 | **Workflow** | `.github/workflows/check.yml` |
-| **Claim this does NOT make** | **CI is not green.** It has never run. It cannot run until the owner pushes, and only GitHub reporting a successful run may be called green |
+| **Claim this makes now** | **CI is green, verified by GitHub**, not by a local run: see §8. It proves the checks pass on Linux. It proves nothing about pedagogy, real devices, or whether a stranger can author a lesson |
 
 ---
 
@@ -71,7 +74,7 @@ pull_request, and `workflow_dispatch` so the owner can run it by hand after the
 | `apps/web` | 50 | The application |
 | `packages/*` | 74 | `ui` 24 · `engine-sql` 22 · `persistence` 8 · `provenance` 7 · `progress` 7 · `contracts` 7 · `curriculum` 6 |
 | `e2e/` | 5 | `studio`, `learning`, `execution`, `reliability`, `acceptance` |
-| `scripts/` | 5 | three lints, the budget check, the warm-cache measurement |
+| `scripts/` | 6 | four lints (tokens, provenance, test timeouts, contrast), the budget check, the warm-cache measurement |
 | Root | 7 | `package.json`, **`package-lock.json`**, `tsconfig.json`, `tsconfig.base.json`, `vitest.config.ts`, `playwright.config.ts`, `README.md` |
 | `.github/workflows/check.yml` | 1 | The pipeline |
 | `.gitignore` | 1 | Excludes `node_modules`, `dist`, `test-results`, `playwright-report`, **and the sealed `H-6` spec — see §5** |
@@ -150,3 +153,80 @@ git push origin main
 3. The same push unblocks `Q-G8`'s newcomer test, because `git clone` would then give a stranger a
    working application.
 4. **Nothing about the repository's visibility changes**, and nothing in this change set touches it.
+
+---
+
+## 8. What actually happened, 2026-12-05
+
+### Checks run before staging
+
+| Check | Result |
+|---|---|
+| Deletions in the change set | **none** |
+| Binary files | **none** |
+| `node_modules`, `dist`, `dist-types`, `test-results`, `playwright-report`, `*.tsbuildinfo`, snapshots, archives | **none present** |
+| Secrets, API keys, tokens, `.env`, private keys | **none.** The one grep hit was the word "passwordless" in this document's own prose |
+| Emails, absolute user-home paths, personal information | **none** |
+| `git add -A --dry-run | grep -ci sealed` | **0** |
+| Sealed file tracked? | `git ls-files` returns nothing; `git check-ignore` confirms `.gitignore:14` |
+| Planted-error content leaked into any committed file | **no.** Searched for each defect's distinguishing string. The one hit, `2,860`, is the **correct** figure already taught in lesson 4 — not a leak |
+| Change-set size | 179 paths, **841 KiB** |
+
+### Two real defects found and fixed before committing
+
+1. **Line-ending churn of my own making.** 25 of the 179 files had been written with CRLF by my
+   editing tools. With `.gitattributes` set to `* -text`, Git stores bytes exactly as they are, so
+   committing would have recorded a **1,089-line** diff across eight documents whose real change was
+   **100 insertions**. Each file was matched to the convention of its own committed version — which
+   is mixed in this repository: `12-risk-register-update.md` is committed as CRLF and the rest as LF.
+   Afterwards `git diff` and `git diff --ignore-all-space` agreed exactly, which is the proof that no
+   churn was left.
+2. **A duplicated decision id.** `DECISION-LOG.md` assigned **`D-020`** twice — once to the NFR split
+   and once to the `D-3` deferral. The second is now **`D-022`**.
+
+### The commit
+
+    6645708  Add the SQL Studio implementation and its acceptance record
+    179 files changed, 17036 insertions(+), 4 deletions(-)
+
+The only 4 deleted lines are the two roadmap rows and two pending-decision rows that were struck
+through and superseded. **No file was deleted.**
+
+### The CI run
+
+[47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814) — **success**, 2 m 43 s,
+on `ubuntu-latest`:
+
+| Step | Real output |
+|---|---|
+| `npm ci` | added 109 packages, audited 118, **in 2 s** |
+| `npm run typecheck` | `tsc --build --force`, passed |
+| `lint:tokens` | no hard-coded visual values outside `tokens.css` |
+| `lint:provenance` | `mintReal` confined; **2 permitted uses** |
+| `lint:contrast` | **165 distinct pairs pass across 2 themes × 6 studios** |
+| `npm test` | **15 files, 144 tests, all passed** |
+| `npm run build` | built in **680 ms** |
+| Budget | **initial JS 95.2 KiB gzip against 180**; on demand 289.9 KiB |
+| `playwright install --with-deps chromium` | succeeded |
+| `playwright test` | **202 passed, 2 skipped** |
+
+Every number is identical to the local run. **§3's two unverified items are now verified:** PGlite
+starts and executes real SQL on Linux, and `--with-deps` works on the runner.
+
+One non-blocking annotation: GitHub is deprecating Node 20 and forcing `actions/checkout@v4` and
+`actions/setup-node@v4` to run on Node 24. Bump both to `@v5` when convenient. It did not affect
+this run.
+
+### The clean-clone test that the push made possible
+
+| Step | Real result |
+|---|---|
+| `git clone` into an empty directory | **2.3 s**; `apps/`, `packages/`, `e2e/`, `scripts/`, `package.json`, `package-lock.json` all present |
+| `npm ci` | **6.9 s**, 109 packages, **0 vulnerabilities** |
+| `npm run check` | **8.3 s**, **144 tests passed** |
+| `npm run dev` | ready in **292 ms**, `http://localhost:5173/` returns **HTTP 200** |
+
+This closed a defect in `docs/content/AUTHORING-GUIDE.md`, whose opening warning said a clone
+contained no application. That was true when written and is false now; it has been replaced with the
+measurements above. **`Q-G8` still needs a newcomer** — the commands are verified, the criterion is a
+stranger succeeding.
```

### `README.md`

`+57 / -19`

```diff
diff --git a/README.md b/README.md
index b47a37f..ff84214 100644
--- a/README.md
+++ b/README.md
@@ -36,12 +36,27 @@ runs **real engines** — a real PostgreSQL, a real compiler — and shows the l
 
 ## Scope right now
 
-Odyssey's full vision spans eight modules. **We are building one of them first, properly.**
+Odyssey's full vision spans eight modules. **Six studios of the first release are built; the rest are honestly absent.**
 
-- **v0.1 (MVP): SQL Mastery Studio** — a real PostgreSQL running in the browser via
-  WebAssembly, a full SQL curriculum, a query workspace, and honest visual execution.
-- **v0.2+ :** the remaining seven modules, in the dependency order set out in
-  [`docs/phase0/05-feature-inventory-and-dependencies.md`](docs/phase0/05-feature-inventory-and-dependencies.md).
+**Six studios and a project lab**, each with its own workspace, its own execution model, and
+its own idea of what evidence looks like:
+
+| Studio | What it runs | What makes it its own |
+|---|---|---|
+| **SQL** | Real PostgreSQL 19.0, in WebAssembly | An execution spine that **refuses** a stage the query plan cannot corroborate |
+| **Data Structures** | Instrumented implementations; counters incremented where the work happens | A reversible step timeline, and invariants checked after every step |
+| **Programming** | **Ody**, Odyssey's own teaching language, interpreted here | A debugger: current line, variables in scope, and a real call stack |
+| **Engineering Practice** | A Git object model with genuine three-way merges | Conflicts the merge algorithm produced, with the merge base shown |
+| **System Design** | A queueing model whose assumptions are a pane, not a footnote | Everything tagged `modelled`; *unbounded* rather than a made-up number at capacity |
+| **Low-Level Design** | A design checker over your own class model | Findings derived from counts, never a score; code generated from the diagram |
+| **Project Lab** | The twelve-part project structure | A decision journal whose consequences appear only when a requirement changes |
+
+**Nobody has reviewed any of the 37 lessons.** Every one says so on its own page, because the
+data says `reviewedBy: null` rather than because a disclaimer was written. That is gate `G-E`,
+it is mandatory, and it is open.
+
+Later versions add the remaining modules in the dependency order set out in
+[`docs/phase0/05-feature-inventory-and-dependencies.md`](docs/phase0/05-feature-inventory-and-dependencies.md).
 
 Why one module and not eight: [`ADR-0001`](docs/decisions/ADR-0001-mvp-first-scoping.md).
 Why SQL first: [`ADR-0002`](docs/decisions/ADR-0002-sql-studio-as-anchor.md).
@@ -58,6 +73,11 @@ The three documents worth reading before any others:
 2. [`06-risk-register.md`](docs/phase0/06-risk-register.md) — the honest list of what can kill this project.
 3. [`09-phase1-research-plan.md`](docs/phase0/09-phase1-research-plan.md) — what happens next.
 
+**Adding a lesson?** Read **[`docs/content/AUTHORING-GUIDE.md`](docs/content/AUTHORING-GUIDE.md)**.
+It is the only document you need: five commands to a running application, where the content lives,
+the four exercise kinds and when each one is honest, the provenance rule, and how the test suite
+re-measures every figure you print against the real engine.
+
 ---
 
 ## Non-negotiable product rules
@@ -90,23 +110,22 @@ odyssey/
 ├─ docs/                ← all product, architecture and research documentation
 │  ├─ phase0/           ← product discovery (complete)
 │  └─ decisions/        ← architecture decision records + decision log
-└─ (application code — Phase 4 onward, intentionally absent)
+├─ apps/web/              the application — React + Vite, the SQL studio lives here
+├─ packages/              contracts, provenance, the PGlite engine, UI, persistence, progress
+└─ e2e/ scripts/          the browser suite, and the lints and budget checks
 ```
 
 ---
 
 ## Version control
 
-This project is **not** yet a git repository, by choice — the owner runs all git commands.
-To put Phase 0 under version control, run these from `E:\odyssey`:
+This project **is** a git repository, on `main`, with a public remote at
+[`TheParthi/Odyssey`](https://github.com/TheParthi/Odyssey). CI runs on every push and every
+pull request: [`.github/workflows/check.yml`](.github/workflows/check.yml).
 
-```sh
-git init                 # create a new local repository in this folder
-git add docs README.md    # stage only the docs (no blanket 'git add .')
-git status               # confirm exactly what is staged before committing
-```
-
-Then review and commit. Nothing here touches a remote until you decide to add one.
+The owner runs every command that changes git state — staging, committing, pushing, branching.
+Nothing stages itself, and there is no blanket `git add .` anywhere in this project's
+instructions.
 
 ---
 
@@ -116,33 +135,52 @@ Then review and commit. Nothing here touches a remote until you decide to add on
 npm install
 npm run dev        # Vite dev server
 npm run build      # production build + the ADR-0010 payload budget check
-npm run check      # typecheck, token lint, provenance lint, contrast gate, unit tests
+npm run check      # typecheck, 4 lints (tokens, provenance, test timeouts, contrast), unit tests
 npm run test:e2e   # Playwright, at 375 / 768 / 1280
 ```
 
 ### Workspace layout (ADR-0006)
 
 ```
-apps/web/                   the shipped application; the SQL studio lives in src/studios/sql
+apps/web/                   the shipped application; each studio lives in src/studios/<id>
+apps/web/src/learning/      what the studios share: inline prose rendering, conformance tests
 packages/contracts/         the platform vocabulary. Types only, zero runtime dependencies
 packages/provenance/        Tagged<T>, the four constructors, S4's refusal rule, mintReal
 packages/curriculum/        exercise checking — including what Odyssey refuses to mark
 packages/progress/          attempts, hints, completion and history, as a pure reduction
 packages/ui/                design tokens and primitives
 packages/engine-sql/        the SQL adapter boundary and the PGlite engine behind it
+packages/engine-dsa/        instrumented data structures; counters are residue, not assertions
+packages/engine-prog/       the Ody interpreter: lexer, parser, evaluator, test harness
+packages/engine-git/        a real Git object model, including three-way merge
+packages/engine-sysdesign/  a queueing model that states its assumptions
+packages/engine-lld/        a design checker: structural facts, no score
 packages/persistence/       local-first storage and the three load states
 ```
 
+Every engine runs in Node with no browser, which is why every figure a lesson prints can be
+re-measured by a test rather than trusted.
+
 ### The engine
 
 Pressing **Run query** starts **PGlite 0.6.1** — real PostgreSQL 19.0 compiled to WebAssembly —
-inside a Web Worker in the page, seeds a deterministic 22,685-row dataset, and runs your SQL.
+inside a Web Worker in the page, seeds a deterministic 40,833-row dataset, and runs your SQL.
 Results, timings and execution plans are the engine's own. ADR-0007 records the decision.
 
-Reading a lesson downloads none of it. The first visit is **93 KiB gzip** of JavaScript; the
+Reading a lesson downloads none of it. The first visit is **74.0 KiB gzip** of JavaScript —
+*less* than when there was one studio, because every studio, the project lab and the dashboard
+are code-split, so opening SQL downloads none of the other five; the
 engine's 3.8 MiB arrives only when a learner asks for it, and on a slow or unreported
 connection they are asked first, with the measured cost in front of them. The build fails if
 the engine ever reappears in the initial download.
 
 There is still no mock that returns rows. When the engine is absent — declined, cancelled, or
 a failed download — the product says so and shows nothing.
+
+The Data Structures engine is different in one honest respect and the product does not pretend
+otherwise: it is a few kilobytes of TypeScript rather than a 3.8 MiB WebAssembly build, so there
+is **no download and no opt-in gate**. It still runs in a Web Worker, and a worker that fails to
+start is reported rather than hidden. What makes its numbers `real` is the same thing as PGlite's
+— they are the residue of an execution that happened — not that an outside authority vouched for
+them. Where a node is *drawn* is tagged `derived`, and an asymptotic bound is tagged `curated`
+and cited, because no execution can produce a theorem.
```

### `docs/validation/05-consolidated-acceptance-matrix.md`

`+173 / -54`

```diff
diff --git a/docs/validation/05-consolidated-acceptance-matrix.md b/docs/validation/05-consolidated-acceptance-matrix.md
index 9013bd2..604c140 100644
--- a/docs/validation/05-consolidated-acceptance-matrix.md
+++ b/docs/validation/05-consolidated-acceptance-matrix.md
@@ -6,22 +6,111 @@
 | **Supersedes** | Nothing. `02-sql-studio-acceptance-matrix.md` stays as the working record; this is the single consolidated view the closure brief asked for, with the seven required fields per row |
 | **Scope** | The ten criteria `Q-G1`…`Q-G10` adopted by owner decision **`Q-10`**, and the quality gates `G-A`…`G-I` |
 | **Status words** | **PASS** · **PARTIAL** · **FAIL** · **BLOCKED** (waiting on a named person or decision) · **NOT VERIFIED** (no evidence either way) |
-| **Snapshot** | `C:\odyssey-snapshots\2026-12-05e-final-acceptance`, archive hash `47c0e8d2…0744b`, 384 files, verified by `sha256sum -c` and by extraction |
-| **Git state** | Branch `main`, HEAD `571ae82`. **178 paths** uncommitted. Nothing staged, committed or pushed |
+| **Snapshot** | `C:\odyssey-snapshots\2026-12-06b-first-release` — see its README for the archive digest and verification by extraction. **All ten earlier snapshots preserved and re-verified; all ten archives match**; none deleted, moved or overwritten. Verifying them found that six of their *checksum files* were unusable by `sha256sum -c` — recorded in [`../BACKUP.md`](../BACKUP.md) §8 and fixed additively, originals untouched |
+| **Git state** | Branch `main`, HEAD `6645708` — identical to `origin/main`, 0 ahead, 0 behind. **35 paths** uncommitted (22 modified, 13 new), 0 deletions; nothing staged, committed or pushed. Full grouped diffs: [`08-uncommitted-change-set.md`](08-uncommitted-change-set.md) |
 
 ## The one-line verdict
 
-**SQL Studio's engineering is complete. Its acceptance is not, and the remainder is not code.**
-Six criteria PASS, three are PARTIAL — two of them on things only a person can close, one on a
-citation only you can resolve — and one is NOT VERIFIED for want of a device. Four gates are closed, three are open. Every open item below names exactly who
-or what closes it.
+**Three owner decisions were taken on 2026-12-05 and are implemented. What remains needs a
+person or a device — not code.**
+
+Across the ten `Q-10` criteria: **seven PASS, two PARTIAL** — `Q-G8` needs a newcomer, and `Q-G1`
+is **PARTIAL on substance now rather than on a citation** — and **one NOT VERIFIED** for want of a
+device. Of the **nine** gates: **four closed** (`G-A`, `G-D`, `G-F`, `G-H`), **one PASS with a
+recorded exception** (`G-C`), **four open** (`G-B`, `G-E`, `G-G`, `G-I`), and **`G-E` is the only
+one mandatory for release**.
+
+The three decisions, and what each cost:
+
+| Decision | Chosen | Implemented as |
+|---|---|---|
+| **`Q-G1`** | **Option A** — cite `J1` and `J2` | The normative criterion is amended in place and marked as amended; `C-10` is logged in the corrections register; **a JOIN lesson was authored** (`sql-06-join`: five exercises, five engine-measured figures and three reconciliation identities, all re-measured on every test run). `Q-G1` **stays PARTIAL**: `J1` 7/8, `J2` 4/7 fully. Option A was chosen *because* it is the harder reading, and it is behaving like one |
+| **`G-C`** | **Retain, as a disclosed exception** | Seven conditions, each verified, in `G-C-DISCLOSED-EXCEPTION.md`. Recorded as *"PASS with one owner-approved disclosed exception"*, never as a bare PASS |
+| **`AC-MVP-24`** | **Clause (ii)** — documented limitation | A limitation note on the page itself, a 127-line record, and **two regression tests**: one pinning that the text equivalent stays complete, one forbidding the wording from drifting into a claim of accessibility. A real screen-reader session is **due before the next major release** |
+
+The last engineering gap — **`G-F` · `AC-MVP-23`**, *"WCAG 2.1 AA, verified by audit"*, which had no
+audit — is closed: an `axe-core` audit now runs in the suite and **found four real accessibility
+defects**, all fixed. **`AC-MVP-24` is now settled too**, on the documented-limitation clause of its own `or` (`D-025`) — so gate `G-F` is closed, with a dated debt rather than an open question.
+
+One further engineering defect was found and fixed on 2026-12-05, in the **test harness rather than
+the product**: twenty-six assertions across five spec files asked for 60–120 s while Playwright's
+default **test** timeout was 30 s, so those budgets were unreachable and the suite passed only on an
+idle machine. A single `timeout: 150_000` in `playwright.config.ts` fixes it, and a new lint,
+`scripts/lint-test-timeouts.mjs`, now **fails the build** if any assertion ever asks for longer than
+its test allows. The full suite is green at **673 passed, 14 skipped**, twice in a row. Every skip is a viewport
+guard: a test about one breakpoint does not run at the other two.
+
+**Start at §0.** It is the authoritative table; every open item there names exactly who or what
+closes it.
 
 ---
 
-## 1. Engineering work — finished, and verifiable by anyone with the repository
+## 0. The authoritative table — every criterion and gate, seven fields each
+
+**This table is the single authoritative record.** Sections 1–7 below are its supporting detail;
+where they disagree with this table, this table is correct. Nothing here was promoted from
+PARTIAL, BLOCKED or NOT VERIFIED without new reproducible evidence recorded in the Evidence column.
+
+**Closure class** — what kind of thing closes the row: **ENG** engineering only · **OWNER** a
+decision only the owner can make · **PERSON** an external participant · **DEVICE** physical
+hardware.
+
+### 0.1 The ten `Q-10` criteria
+
+| ID | Original requirement | Status | Evidence | Exact remaining gap | Class | Exact closure condition |
+|---|---|---|---|---|---|---|
+| **`Q-G1`** | **`[AMENDED 2026-12-05, D-023: option A]`** `[RESCORED after `sql-07-join-fix`]` The end-to-end learning workflow of **`J1` (8 steps)** and **`J2` (7 steps)**, `../phase0/02-personas-and-journeys.md` §2, works end to end for **≥ 3 concepts**, not just a single filtering query | **PARTIAL** | ≥ 3 concepts met, and now five. **`J1` 8 of 8** — step 5 re-measured as a full YES, step 7 found unmet and closed (`D-027`), step 2 by the approved opt-in deviation `D-019`. **`J2` 5 of 7 fully** — **step 6 closed** by `sql-07-join-fix` and the `budgets` fixture (`D-026`); steps 2 and 3 partial, one by principle and one as a scoped visualisation feature. §3 has both reasons in full | — | Build the `J2` step 3 fan-out visualisation, or disclose 5-of-7 | Engineering, not owner |
+| **`Q-G2`** | Every error, empty and failure state names a next action | **PASS** | Enumerated, not sampled: every `StateMessage` call site carries an action. `e2e/reliability.spec.ts` drives each state | — | — | Closed |
+| **`Q-G3`** | Prediction locking, verified by test | **PASS** | `vitest run` — **551 tests** pass, including the prediction-lock suite | — | — | Closed |
+| **`Q-G4`** | P12 non-silence: disclosure, persistence request, export | **PASS** | `e2e/studio.spec.ts` — *"first visit says where work lives; it never says 'saved' unqualified"* | — | — | Closed |
+| **`Q-G5`** | Three breakpoints, and < 768 px states its limitation | **PASS** | The whole Playwright suite runs at 375 / 768 / 1280; **673 passed, 14 skipped** (2026-12-06, after all six studios). The 14 skips are layout-specific tests, each on the viewports it does not apply to | — | — | Closed |
+| **`Q-G6`** | First content and engine ready, **measured on real mid-range hardware** | **NOT VERIFIED** | No measurement on a real mid-range device exists. Desktop numbers exist and are **not** a substitute | A physical measurement | **DEVICE** | A real Android device — ≥ 4 GB RAM, Snapdragon 6-series or Dimensity 700-class, Android 12+, Chrome — runs the documented procedure and the real numbers are recorded. **Desktop CPU/network throttling does not close this row** |
+| **`Q-G7`** | No unhandled rejection and no console error on the ten core flows | **PASS** | `e2e/reliability.spec.ts` — all ten flows, console and `unhandledrejection` captured, 33 tests green on 2026-12-05. **Narrow caveat, disclosed:** the criterion is about the application logging nothing, and it is met. It is **not** a claim that the suite is flake-free — the final cold run timed one unrelated test out under machine load (`execution.spec.ts:247` on `mobile-375`; passed 3/3 in isolation). Recorded in `08-uncommitted-change-set.md` § *Final verification run* | — | Make `execution.spec.ts:247` resilient to a saturated machine, or cap worker count | Closed on its own wording; flake open as test-infrastructure work |
+| **`Q-G8`** | One authoring guide sufficient for a stranger | **PARTIAL** | The guide exists; its commands are verified against a genuine clean clone; `README.md` now points to it. **No stranger has used it** | A newcomer's actual attempt | **PERSON** | A person who has not seen this repository clones, installs, starts it, finds the guide, authors a unit, states the exercise and provenance requirements, and recovers from the planted authoring error — with their **real** time, obstacles and failures recorded. **Simulating a newcomer does not close this row** |
+| **`Q-G9`** | Engines independently testable without the UI **and** content CI green | **PASS** | Both halves. Engine suite starts real PGlite in Node with no DOM. CI ran on GitHub and passed: [**run 47510299814**](https://github.com/TheParthi/Odyssey/actions/runs/47510299814) on commit `6645708` — `npm ci`, typecheck, **the three lints that existed then**, 144 unit tests, build, bundle budget, browser install, full Playwright suite. **`[HISTORICAL]`** Those are the run's own figures and stay as they are; `lint:timeouts` and `sql-06-join` came after it | — | — | **Closed on real GitHub Actions evidence.** This row is not to be re-opened or softened |
+| **`Q-G10`** | A token set exists and every v0.1 surface uses it | **PASS** | `lint:tokens` — *"no hard-coded visual values outside tokens.css"*; `lint:contrast` — *"165 distinct pairs pass across 2 themes x 6 studios"* | — | — | Closed |
+
+### 0.2 The four `G-F` accessibility criteria, separately — because they are not one row
+
+| ID | Original requirement | Status | Evidence | Exact remaining gap | Class | Exact closure condition |
+|---|---|---|---|---|---|---|
+| **`AC-MVP-22`** | Keyboard-only operation of every function **including execute** | **PASS** | `e2e/accessibility.spec.ts` + `e2e/studio.spec.ts:192` — Tab reachability over 120 stops, focus visibility over 40 stops, and a real query executed by `Ctrl+Enter` **with no pointer event at all**, in both themes at three viewports | — | — | Closed |
+| **`AC-MVP-23`** | WCAG 2.1 AA on non-visualisation UI, **verified by audit** | **PASS — for its automated audit requirement, and for nothing more** | `axe-core` 4.14.1 via `@axe-core/playwright` 4.14.1, `wcag2a + wcag2aa + wcag21a + wcag21aa`, **no rule disabled**, against the production build at 375 / 768 / 1280: **114 tests, zero violations** (2026-12-06, 38 tests × 3 viewports, re-run green inside the full 456-test suite; every lesson in **both** studios is audited, and so is the Data Structures workspace's own executed state — the step control, the drawn structure, the invariant list and the three-provenance cost panel, none of which has a counterpart in SQL Studio). Four real defects found and fixed. Evidence: [`07-accessibility-audit.md`](07-accessibility-audit.md) | **Nothing for the defined criterion.** But axe detects only a part of WCAG — roughly a third to a half of issues by published estimates — so this is **not** a claim of complete WCAG 2.1 AA conformance, and §4 of the audit lists what was checked by hand instead | — | Closed **as defined**. A conformance *claim* beyond the automated audit would need a manual WCAG 2.1 AA evaluation that nobody has performed |
+| **`AC-MVP-24`** | *"Visualisation has an accessible data equivalent, validated with a screen-reader user — **or** the limitation is documented plainly"* | **PASS (clause ii: documented limitation; a textual equivalent exists and has NOT been validated with a screen-reader user)** — that full form, or nothing | **Owner decision `D-025`, 2026-12-05: the documented-limitation route**, which the Phase 0 wording and gate `G-F`'s own text permit in terms. The equivalent is real and is **pinned by two regression tests** — every stage's label, provenance word, attribution and count are text in the same reading order, `.spine__track`'s `innerText` is asserted **empty** so a bar can never carry a figure the text lacks, and every `.pmark` must stay `aria-hidden`. The limitation is stated **on the page**, in `.results__a11y`, and a second test forbids the wording drifting into *"fully accessible"*, *"screen-reader tested"* or *"validated with"*. axe reports zero violations on the surface, which is **not** conformance evidence. Record: [`10-accessible-equivalent-limitation.md`](10-accessible-equivalent-limitation.md) | **A real screen-reader session has never happened, and two concerns are documented rather than fixed**: the stage list has no accessible name, and a row reads as one run-on sentence. Both remedies are judgments a listener should make | **PERSON** | Clause (i): a person who uses a screen reader as their normal way of working completes a recorded session against `sql-06-join`'s ladder, their findings are fixed and re-tested, and this row moves to PASS on clause (i). **Due before the next major release.** Nobody here can recruit the participant |
+| **`AC-MVP-25`** | `prefers-reduced-motion` respected; no information available only through animation | **PASS** | The spine's staggered entrance has a designed reduced state (appears complete in one step); every figure it animates is also printed as text | — | — | Closed |
+
+### 0.3 The nine gates
+
+| Gate | Requirement | Status | Evidence | Exact remaining gap | Class | Exact closure condition |
+|---|---|---|---|---|---|---|
+| **`G-A`** Product design | Tokens on every v0.1 surface; zero ad-hoc values | **CLOSED** | `Q-G10` PASS · `Q-G5` PASS · `lint:tokens` green | — | — | Closed |
+| **`G-B`** UX completeness | Every claimed interaction implemented, keyboard-reachable, with all four states | **OPEN on a documentation question only** | `Q-G2` `Q-G3` `Q-G4` `Q-G5` all PASS | `Q-G1`'s dangling citation | **OWNER** | The `Q-G1` decision |
+| **`G-C`** Functional completeness | **No non-functional control ships** | **PASS with one owner-approved disclosed exception: five labelled, disabled, non-navigable roadmap entries** — that full form, never a bare PASS | **Owner decision `D-024`, 2026-12-05.** All **27** other interactive controls in `apps/web/src` and `packages/ui/src` have a handler — enumerated, not sampled. The exception's seven conditions are each verified: `disabled` on the real element; **no route exists** for any of the five, so they are unreachable by click, keyboard or URL; a `Soon` badge; the tooltip *"— not built yet"*; dimming by colour token (4.93:1 / 6.46:1) rather than `opacity`; axe clean with each button named by its own text at every width; and every other `disabled` in the codebase state-dependent and correct. Terms: [`G-C-DISCLOSED-EXCEPTION.md`](../decisions/G-C-DISCLOSED-EXCEPTION.md) | **None for v0.1.** The exception expires per studio automatically when that studio becomes `available`, and does not survive into a later release standard without re-approval | — | Closed **as an exception**, which must be quoted in full wherever `G-C` is stated. A studio abandoned rather than built must be **removed**, not left badged |
+| **`G-D`** Execution correctness | `AC-MVP-01` / `02` / `03` / `06` / `07` | **PASS** | `01` — `lint:provenance` confines `mintReal` to 2 uses; no mock returns rows · `02` — the Plan tab is real engine output, tagged `real` · `03` — the `S4` rule and the live refusal *"No plan node produced 22,685 rows"* · `06` — `e2e/learning.spec.ts`, *"a written query is marked by running it, not by matching text"* · `07` — `decompose.test.ts` plus the visible fallback | — | — | Closed |
+| **`G-E`** Educational correctness | `educationally-reviewed` to publish; the nine-point checklist actually used | **BLOCKED — mandatory for release** | All **thirty-seven** lessons across six studios — 7 SQL, 7 Data Structures, 8 Programming, 7 Engineering Practice, 4 System Design, 4 Low-Level Design — carry `reviewedBy: null` in data, so the UI says *not reviewed yet* by fact, not by prose. Every asymptotic bound the DSA studio prints is `curated` and unreviewed for the same reason. `D-3` is settled in the direction that keeps this binding: review stays **mandatory**, efficacy is recorded **`UNVALIDATED`**, not passed | Thirty-seven actual human reviews | **PERSON** | Each lesson reviewed by a competent human against the nine points — conceptual correctness, beginner comprehension, example accuracy, exercise difficulty, hint usefulness, actual-vs-derived execution evidence, plan explanations — and `reviewedBy` set from a real review. **Run `H-6` first.** No lesson's status changes before its review happens |
+| **`G-F`** Accessibility | WCAG 2.1 AA; keyboard-complete; accessible equivalent **or** documented limitation | **CLOSED — on the documented-limitation half of its own disjunction** | §0.2 above. `AC-MVP-22` PASS · `AC-MVP-23` PASS for its automated requirement only · `AC-MVP-24` PASS on clause (ii), `D-025` · `AC-MVP-25` PASS | **A screen-reader session is outstanding work before the next major release.** The gate is closed; the debt is named and dated | **PERSON**, for the debt | `AC-MVP-24` clause (i). Until then every record must carry the clause-(ii) wording in full |
+| **`G-G`** Performance | NFR budgets as CI assertions, on real mid-range hardware | **OPEN** | Bundle budget **is** a CI assertion and passes — initial JS **74.0 KiB** gzip against a 180 KiB budget — **down** from 101.5 KiB while **five more studios, a project lab and a dashboard** were added, because every one of them is code-split (`D-031`) | `Q-G6` | **DEVICE** | `Q-G6`'s device measurement |
+| **`G-H`** Reliability and testing | Engines testable without the UI; content CI green; core flows clean | **CLOSED** | `Q-G7` PASS · `Q-G9` PASS on real GitHub Actions evidence | — | — | Closed |
+| **`G-I`** Documentation | Self-host ≤ 15 min **+** an authoring guide sufficient for a stranger | **OPEN** | `AC-MVP-12` self-host steps verified against a clean clone; the authoring guide exists and is linked from `README.md` | `Q-G8` | **PERSON** | `Q-G8`'s newcomer attempt |
+
+### 0.4 Deferrals and conditions that must survive every future edit of this document
+
+| Item | What it says | Why it must not be quietly dropped |
+|---|---|---|
+| **`Q-5` condition 5** | **Retained.** Not waived, not reinterpreted | It is the condition that keeps human review mandatory rather than advisory |
+| **`D-3`** | Conditional deferral, logged as **`D-022`** in `DECISION-LOG.md`: human review stays mandatory; `S15`/`H-6` deferred on reviewer availability; efficacy recorded **`UNVALIDATED`**, never "passed" | The deferral is of the *measurement*, not of the obligation |
+| **`P11`** | Open, and tracked | Closing it silently would be the exact failure mode this project exists to attack |
+| **`H-6` reviewer independence** | 2–3 SQL-competent reviewers **independent of authorship**. The planted-error specification stays **sealed** and never enters the public repository | Independence is what makes the result mean anything; exposure destroys the experiment permanently |
+| **`G-C`** | **Settled 2026-12-05 (`D-024`) as an explicit exception**, not as a clean PASS. Every record must quote it in full: *"PASS with one owner-approved disclosed exception: five labelled, disabled, non-navigable roadmap entries"* | Shortening it to a bare PASS is exactly the quiet violation the gate warns about. The exception expires per studio when that studio ships, and does not survive into a later release standard without re-approval |
+| **`Q-G9`** | **PASS on real GitHub Actions evidence** — run 47510299814 | This is the one row backed by a third party's execution. It is not to be softened for tidiness |
+
+---
+
+## 1. Engineering work that is finished, and verifiable by anyone with the repository
 
 These rows need no person, no device and no push. Each command below was run on 2026-12-05 and its
-real result is quoted.
+real result is quoted. The WCAG 2.1 AA automated audit joined them on 2026-12-05 — `G-F` ·
+`AC-MVP-23`, §4 and [`07-accessibility-audit.md`](07-accessibility-audit.md).
 
 ### `Q-G2` — every error, empty and failure state names a next action
 
@@ -66,7 +155,7 @@ real result is quoted.
 | **Original requirement** | The three breakpoints behave as specified, and the narrow layout **says** what it is not showing |
 | **Current implementation** | Single-panel tabbed layout below 768 px, with a note: *"This screen shows one panel at a time… a wider screen shows all three at once — nothing here is missing, but you will be switching tabs."* |
 | **Verification performed** | The **entire** e2e suite runs at 375 / 768 / 1280; that is how the two real 768-px layout defects were found and fixed. The note is asserted **present at 375 and absent above it**. Confirmed by computed style in the live app: `display: none` at 1280 |
-| **Evidence / commands** | `npx playwright test` — 202 passed, 2 skipped |
+| **Evidence / commands** | `npx playwright test` — **673 passed, 14 skipped** (2026-12-06), twice in a row. An earlier revision of this row said 202, which was the count before the WCAG audit, the keyboard-execute test, the two join lessons and the Data Structures studio existed, and it contradicted §0.1 of this same document |
 | **Status** | **PASS** |
 | **Remaining action** | None |
 | **Needs** | Nobody |
@@ -88,7 +177,7 @@ real result is quoted.
 | Field | |
 |---|---|
 | **Original requirement** | A design token set exists, and **every** v0.1 surface uses it — no ad-hoc values |
-| **Current implementation** | Slate + Violet token set; three lint scripts enforce it mechanically on every `npm run check` |
+| **Current implementation** | Slate + Violet token set; **three** of the four lint scripts bear on it — `lint:tokens`, `lint:contrast` and `lint:provenance` — and they run mechanically on every `npm run check`. The fourth, `lint:timeouts`, guards the test harness rather than the tokens |
 | **Verification performed** | `lint-tokens.mjs` passes · `check-contrast.mjs` reports **165 distinct pairs passing across 2 themes × 6 studios** · `lint-provenance.mjs` confines `mintReal` to its **2 permitted uses**. One undefined token (`--c-surface-sunken`) was found this way and fixed |
 | **Evidence / commands** | `npm run lint:tokens` · `npm run lint:contrast` · `npm run lint:provenance` |
 | **Status** | **PASS** |
@@ -101,7 +190,7 @@ real result is quoted.
 |---|---|
 | **Original requirement** | The engines are testable **without the UI** |
 | **Current implementation** | `packages/engine-sql` runs under Node with no browser and no React. `pglite-engine.integration.test.ts` starts real PGlite and runs real SQL. `apps/web/src/content/answer-keys.test.ts` **re-measures every figure printed in the curriculum** against the live engine. `S18`'s domain-neutral engine contract is conformance-tested |
-| **Verification performed** | The integration subset alone: **45 tests pass**. Whole unit suite: **144 tests in 15 files** |
+| **Verification performed** | The integration subset alone: **45 tests pass**. Whole unit suite: **179 tests in 15 files** |
 | **Evidence / commands** | `npx vitest run packages/engine-sql/src/pglite-engine.integration.test.ts apps/web/src/content/answer-keys.test.ts` |
 | **Status** | **PASS** (this half) |
 | **Remaining action** | None |
@@ -112,10 +201,13 @@ real result is quoted.
 | What | Result | Command |
 |---|---|---|
 | Typecheck, strict, composite | exit 0 | `npx tsc --build --force` |
-| Production build | exit 0, `dist` 21 MB | `npx vite build` |
-| Bundle budget | **initial JS 95.3 KiB gzip against a 180 KiB budget** | `node scripts/check-budget.mjs` |
+| All four lints | `lint:tokens` — *no hard-coded visual values outside tokens.css* · `lint:provenance` — *mintReal confined; 2 permitted use(s)* · `lint:timeouts` — *every assertion budget fits inside its 150000ms test* · `lint:contrast` — *165 distinct pairs pass across 2 themes x 6 studios* | `npm run check` |
+| Unit suite | **27 files, 551 tests, all pass** | `vitest run` |
+| Browser suite, all three viewports | **673 passed, 14 skipped**, twice in a row (2026-12-06), on 4 workers. Every skip is a viewport guard | `npx playwright test` |
+| Production build | exit 0 | `npm run build` — **this is the real command, and the one CI runs.** A plain `npx vite build` at the repository root **fails** with `[UNRESOLVED_ENTRY] Cannot resolve entry module index.html`, because the root is a workspace and the app is in `apps/web`. An earlier revision of this document printed the failing command beside a passing result; that was my error, corrected here |
+| Bundle budget | **initial JS 74.0 KiB gzip against a 180 KiB budget** — lower than it was with one studio, because all six, the project lab and the dashboard are code-split; on-demand chunks 430.6 KiB, disclosed before opt-in rather than budgeted | `node scripts/check-budget.mjs` |
 | The application itself, in a browser | `S4` refusal live: *"No plan node produced 22,685 rows, so the FROM stage never existed as a separate step."* alongside `WHERE 18,382 derived` and `RESULT 18,382 real`; plan tab `real`; schema `curated` manifest vs `real` counted, *"agrees with the manifest"*; envelope `pglite@0.6.1 · PostgreSQL 19.0 · dataset staffing-v2 · content sql-v0.2.0 · ran on the background thread` | manual inspection against `vite preview` |
-| Snapshot integrity | all **four** earlier archives match their recorded SHA-256; a fifth taken, verified, nothing deleted | `sha256sum` |
+| Snapshot integrity | all **six** earlier archives match their recorded SHA-256; a **seventh** taken, verified by hash and by extraction, nothing deleted. Three older hash files hold a bare BOM-prefixed digest with no filename, so `sha256sum -c` cannot parse them — those were compared by hand and match. A format problem, not corruption | `sha256sum`, `tar -xzf` |
 
 ---
 
@@ -126,7 +218,7 @@ real result is quoted.
 | Field | |
 |---|---|
 | **Original requirement** | Each lesson is reviewed by a human for pedagogical soundness before it counts as reviewed. Reaffirmed, not relaxed, by the owner's **`D-3`** decision of 2026-12-05 |
-| **Current implementation** | `docs/content/G-E-REVIEW-SESSION.md`: the reviewer criteria, what reviewers are given, the five lessons with **the claim in each most worth attacking**, a seven-question observation form, and the rule that `reviewedBy` moves off `null` **only** on a completed form. Every lesson still renders `not reviewed yet`, driven by data rather than by prose |
+| **Current implementation** | `docs/content/G-E-REVIEW-SESSION.md`: the reviewer criteria, what reviewers are given, the seven SQL lessons with **the claim in each most worth attacking** (the seven Data Structures lessons are in scope for `G-E` and their per-lesson notes are not written yet), a seven-question observation form, and the rule that `reviewedBy` moves off `null` **only** on a completed form. Every lesson still renders `not reviewed yet`, driven by data rather than by prose |
 | **Verification performed** | **None, and none is claimed.** No lesson has been reviewed by any human |
 | **Evidence / commands** | The observation log in `docs/content/sql-review-pack.md` §7 is **deliberately empty**. §7.2 lists the four defects found by machine and inspection, which are not a substitute |
 | **Status** | **BLOCKED** |
@@ -154,24 +246,24 @@ real result is quoted.
 | **Verification performed** | The guide's own commands were run cold and the results recorded. **No stranger has used it**, so the criterion itself is untested |
 | **Evidence / commands** | §1.2 of the guide holds the recorded cold-run table |
 | **Status** | **PARTIAL** — and it cannot be otherwise; a document existing is not a stranger succeeding |
-| **Remaining action** | Run §11 with one newcomer. **It is blocked behind the push**: today a clone gives docs and no app, which would fail the test on step one |
-| **Needs** | **A newcomer, and a GitHub push first** |
+| **Remaining action** | Run §11 with one newcomer. **The push unblocked it**: a clean clone of the public repository was run end to end on 2026-12-05 — clone 2.3 s, `npm ci` 6.9 s and 0 vulnerabilities, `npm run check` 8.3 s with 144 tests passing, `npm run dev` ready in 292 ms and serving HTTP 200 — **the figures of that clone, on that date, kept as measured**. The guide's five commands work for someone starting from nothing |
+| **Needs** | **A newcomer.** Nothing else now blocks it |
 
 ---
 
-## 3. Blocked on a push, a device, or a decision
+## 3. Closed by the push, and what a device or a decision still blocks
 
 ### `Q-G9`, second half — content CI green
 
 | Field | |
 |---|---|
 | **Original requirement** | Content CI is **green** |
-| **Current implementation** | `.github/workflows/check.yml`: checkout, Node 24 with npm cache, `npm ci`, `npm run check`, build, budget, `playwright install --with-deps`, the e2e suite, failure artefacts. `permissions: contents: read`, `timeout-minutes: 20`. Its header comment states it has never run |
-| **Verification performed** | Every workflow step was **run locally** and passed. Linux compatibility audited: **160 relative imports, 0 case mismatches**. `reuseExistingServer` now returns `false` under CI, after a stale preview server silently served an old bundle to a passing suite during development |
-| **Evidence / commands** | `docs/validation/03-ci-change-set.md` §2–3 · the change set is §4, **178 paths**, recounted today |
-| **Status** | **PARTIAL.** CI is **not green**; it has never run, and will not be called green until GitHub reports a successful run |
-| **Remaining action** | Commit and push the change set, **including `package-lock.json`, which is untracked today and which `npm ci` requires**. Exact commands are in §6 of the change-set document, including the guard `git diff --staged --name-only \| grep SEALED  # must print NOTHING` |
-| **Needs** | **A GitHub push — yours to run.** Two things PGlite-on-Linux and `playwright install --with-deps` remain genuinely unverified until the first run |
+| **Current implementation** | `.github/workflows/check.yml`: checkout, Node 24 with npm cache, `npm ci`, `npm run check`, build, budget, `playwright install --with-deps chromium`, the e2e suite, failure artefacts. `permissions: contents: read`, `timeout-minutes: 20` |
+| **Verification performed** | **It ran, on GitHub, and it passed.** Run [47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814) on commit `6645708`, **success in 2 m 43 s**. On Linux: `npm ci` installed 109 packages in 2 s · typecheck · `lint:tokens` · `lint:provenance` *2 permitted uses* · `lint:contrast` *165 pairs across 2 themes × 6 studios* · **144 tests in 15 files** · build in 680 ms · budget **95.2 KiB gzip against 180** · **202 Playwright tests passed, 2 skipped**. Every number matched the local run exactly. **`[HISTORICAL — do not update]`** These are that run's own figures, from 2026-12-05 on commit `6645708`. It predates `lint:timeouts`, the WCAG audit and `sql-06-join`, so three lints, 144 unit tests and 202 browser tests are **correct for this run**. Current figures are in §0 of `05-consolidated-acceptance-matrix.md`; a future run will show four lints, 157 and 310. |
+| **Evidence / commands** | `gh run view 47510299814 --log` · `conclusion: success` |
+| **Status** | **PASS** |
+| **Remaining action** | None. Two things that were **genuinely unverified** until this run are now verified: **PGlite starts and executes real SQL on Linux** (`e2e/execution.spec.ts` passed), and **`playwright install --with-deps` works on `ubuntu-latest`** |
+| **Needs** | Nobody. One non-blocking annotation: GitHub is deprecating Node 20 and forcing `actions/checkout@v4` and `actions/setup-node@v4` onto Node 24. Bump to `@v5` when convenient |
 
 ### `Q-G6` — first content and engine ready, measured on real mid-range hardware
 
@@ -187,63 +279,90 @@ real result is quoted.
 
 ### `Q-G1` — the full workflow works end to end for ≥ 3 concepts
 
+`[AMENDED 2026-12-05 — owner decision: option A, logged as `D-023`]`
+`[RESCORED 2026-12-05 — after `sql-07-join-fix`; `D-026`, `D-027`]`
+
 | Field | |
 |---|---|
-| **Original requirement** | As written: the full workflow works end to end for **≥ 3 concepts**, across **"all ten of Doc 08 §2.3's steps"** |
-| **Current implementation** | The substantive clause is met. Three distinct concepts have engine-verified `write-query` exercises — filtering (`sql-02-x2`), ordering and limiting (`sql-03-x3`), grouping and aggregation (`sql-04-x3`) — each with a `referenceSql` executed by the real engine; `e2e/learning.spec.ts` drives two of them end to end |
-| **Verification performed** | **The citation was traced and it resolves to nothing.** Origin: `docs/phase0.5-owner-review/09-comprehensive-owner-review-record.md:207`. Four negative checks, including `git show 05c95b2:…` and `git show 08f76d8:…`, prove `docs/phase0.5/08-ux-and-interaction.md` **never had a §2.3** in any committed version; its §2 is eight *principles*, not ten steps. The real step lists are in `docs/phase0/02-personas-and-journeys.md` §2 — **J1 = 8 steps, J2 = 7 steps**. "Ten" most likely leaked from §F.3's ten criteria or `Q-G7`'s ten core flows |
-| **Evidence / commands** | `docs/decisions/Q-G1-CITATION-CORRECTION.md` — §2 the negative checks, §3 the real lists, §6 the honest score under the recommended reading |
-| **Status** | **PARTIAL — on a documentation defect, not on missing work.** The criterion cannot pass as written because what it cites does not exist. Nothing was invented to fill it and the criterion was not weakened |
-| **Remaining action** | **Owner decides** between: **(A)** re-cite `J1`/`J2` — recommended, and *stricter*: honest score **J1 7/8** (step 5 "opens the pipeline view" is PARTIAL **by approved design**, per `S4`/`ADR-0008` §5) and **J2 3/7**, because **no join lesson exists**, so reaching PASS requires authoring a join unit; **(B)** drop the step count and keep the ≥ 3 concepts clause; **(C)** supply the ten steps you meant |
-| **Needs** | **You** — one decision. Nothing else is blocked behind it |
+| **Criterion, as it now reads** | The full workflow works end to end for **≥ 3 concepts**, across the documented **`J1` (8 steps)** and **`J2` (7 steps)** of `docs/phase0/02-personas-and-journeys.md` §2. The original citation — *"all ten of Doc 08 §2.3's steps"* — was **replaced, not weakened**: it named a section that has never existed in any committed revision, proven by four negative checks in `docs/decisions/Q-G1-CITATION-CORRECTION.md` §2 |
+| **≥ 3 concepts** | **Met, and now five.** Filtering (`sql-02-x2`), ordering and limiting (`sql-03-x3`), grouping (`sql-04-x3`), joining (`sql-06-x3`, `sql-06-x4`) and repairing a join (`sql-07-x3`, `sql-07-x4`) each have a `referenceSql` the real engine executes |
+| **`J1` — 8 of 8** | Step 2 is met by the **owner-approved opt-in deviation** (`D-1`, logged `D-019`, `ADR-0007` §4): the learner is asked before 3.84 MiB is downloaded, so the journey works but not by the step's literal wording. **Step 5 was re-measured and is a full YES** — `sql-01-select`'s own query returns `refusals: []`, `FROM 22,685 derived` reconciled against `Seq Scan: 22685`, `RESULT 22,685 real`; the earlier PARTIAL was pessimistic, because the `S4` refusal fires on the *filtered* query and step 5 is not about that one. **Step 6 is a full YES** — the filter stage is drawn and `PlanView.tsx:52` renders PostgreSQL's own `Rows Removed by Filter` = **4,303**. **Step 7 was found NOT met and was closed in this task** (`D-027`): the engine's 1-based character position was parsed onto `SqlFault` and then dropped before it reached the panel, so the product could say what was wrong but never where |
+| **`J2` — 5 of 7 fully, 2 partial** | **Step 6 is closed, and it was previously not demonstrable.** `budgets` — three rows per department, 13,611 rows, +90 ms of seeding — makes a wrong predicate both plausible and repairable: `on b.dept_id = d.id` runs without error, returns **13,611 rows** instead of 4,537 and a total **3.12× too large**, and adding the forgotten `and b.period = '...'` removes the fan-out completely. Verified in a real browser at 13,611 → 4,537 in the result count, in the plan's `Hash Join` and in the spine. Steps 1, 4, 5 and 7 are also YES; **steps 2 and 3 are partial** |
+| **Why step 2 is partial, precisely** | The result panel reports the count. It does **not** report that the count differs from an expected shape, because for a query typed freely into the editor **the product holds no expectation** — and manufacturing one would be the product asserting something it does not know, which is the one thing this codebase refuses to do. The mismatch is delivered by the `predict` exercise, which makes the learner commit first. That is the workflow satisfying the step, not the result panel, and the difference is recorded rather than smoothed over |
+| **Why step 3 is partial, precisely** | The fan-out is **visible and corroborated at both ends** — `Hash: 4,537` feeding `Hash Join: 13,611` in the real plan, and the spine stage shown rather than refused — but it is shown **as numbers, not drawn** row by row. Closing it needs a third `SpineStage` variant carrying an input cardinality, which changes the spine's provenance contract, its CSS, **and the text equivalent that two `AC-MVP-24` regression tests pin**. That is a visualisation feature, and starting one unreviewed at the end of a release-preparation task is how things break. The data it needs already exists |
+| **Evidence / commands** | `npx playwright test e2e/join-fix.spec.ts` (11 × 3) · `npx playwright test e2e/join-lesson.spec.ts` (7 × 3) · `npm run test` — `answer-keys.test.ts` re-measures every printed figure and four reconciliation identities against the live engine · [`11-j2-step6-and-test-reliability.md`](11-j2-step6-and-test-reliability.md) §4 for the full rescoring |
+| **Status** | **PARTIAL — not marked PASS.** The step clause is not fully met, so the criterion is not met. What changed is the *kind* of gap: no step is now undemonstrable, no gap is in the content, and neither remaining partial needs a person |
+| **Remaining action** | Either build the fan-out visualisation for `J2` step 3 — scoped and costed above — or record 5-of-7 as a disclosed limitation. **An engineering decision, not an owner decision**, and it blocks nothing else |
+| **Needs** | Nobody |
 
 ---
 
 ## 4. The gates
 
+`[CORRECTION 2026-12-05]` **Earlier versions of this matrix tracked six gates and said it covered
+`G-A`…`G-I`. There are nine.** `G-C`, `G-D` and `G-F` were never assessed here. They are below, with
+real evidence, and **one of them — `G-F` — is a genuinely open gate that was not being reported.**
+That omission was mine; it is recorded rather than quietly filled in.
+
 | Gate | Status | What closes it | Needs |
 |---|---|---|---|
 | **G-A · Product design** | **CLOSED** | `Q-G10` PASS · `Q-G5` PASS | — |
-| **G-B · Interaction** | **OPEN on a documentation question only** | `Q-G2` `Q-G3` `Q-G4` `Q-G5` all PASS; `Q-G1` PARTIAL on the dangling citation | **You** — the `Q-G1` decision |
-| **G-E · Educational correctness** | **OPEN — mandatory** | A human review of each of the five lessons. `D-3` is settled **in the direction that keeps this binding**: review stays mandatory and efficacy is `UNVALIDATED`, not passed. `G-E` is a **process** gate today and becomes an **efficacy** gate the moment `S15` reports | **Independent reviewers**, after `H-6` |
+| **G-B · UX completeness** | **OPEN on `Q-G1`, and on two deliberate gaps rather than a missing capability** | `Q-G2` `Q-G3` `Q-G4` `Q-G5` all PASS. `Q-G1` is **PARTIAL**: the dangling citation is resolved (`D-023`), `J1` is 8 of 8, and `J2` step 6 — the step that could not be demonstrated at all — is closed with tests (`D-026`). What remains is step 2, where the product deliberately holds no expectation for a free-typed query, and step 3, a scoped visualisation feature | **Nobody** |
+| **G-C · Functional completeness** | **PASS, with one explicit owner-approved exception — not an unconditional PASS** | *"No non-functional control ships."* All **27** interactive controls in `apps/web/src` and `packages/ui/src` have a handler — enumerated, not sampled. No empty button, no decorative control, no placeholder panel. **The exception, approved by the owner on 2026-12-05 and logged as `D-024`: the five `planned` studios in the left rail** (`Shell.tsx:71`) are retained as disclosed roadmap. Seven conditions were verified and are what the exception is conditional on: `disabled` on the real element, **no route exists for any of them** (grep returns nothing), a `Soon` badge, a *— not built yet* tooltip, dimming by colour token rather than `opacity` (4.93:1 and 6.46:1), axe-clean including the disabled rail, and a handler on every one of the other 27 controls. The argument against retaining them is recorded alongside, not omitted. Full record and per-studio expiry: [`G-C-DISCLOSED-EXCEPTION.md`](../decisions/G-C-DISCLOSED-EXCEPTION.md) | **Nobody.** Each studio's exception expires when that studio ships or is dropped |
+| **G-D · Execution correctness** | **PASS** | `AC-MVP-01` no fabricated results anywhere — `lint:provenance` confines `mintReal` to 2 uses and there is no mock that returns rows · `AC-MVP-02` plans are real engine output — confirmed live, the Plan tab is tagged `real` · `AC-MVP-03` zero visualised stages contradict the engine — the `S4` rule, `reconcile.ts`, and the live refusal *"No plan node produced 22,685 rows"* · `AC-MVP-06` exercise validation **runs** the query — `e2e/learning.spec.ts`, *"a written query is marked by running it, not by matching text"* · `AC-MVP-07` refuses and falls back to the real plan, verified by `decompose.test.ts` and visible in the running app | — |
+| **G-E · Educational correctness** | **OPEN — mandatory** | A human review of each of the thirty-seven lessons. `D-3` is settled **in the direction that keeps this binding**: review stays mandatory and efficacy is `UNVALIDATED`, not passed. A **process** gate today; an **efficacy** gate the moment `S15` reports | **Independent reviewers**, after `H-6` |
+| **G-F · Accessibility** | **CLOSED — on the documented-limitation half of its own disjunction** | `AC-MVP-22` **PASS**: keyboard-only operation **including execute** — Tab reachability, focus visibility over 40 stops, and a real query run by `Ctrl+Enter` with **no pointer event at all**, in both themes at three viewports. `AC-MVP-23` **PASS for its automated requirement only**: `axe-core` **4.14.1** via `@axe-core/playwright` **4.14.1**, `wcag2a + wcag2aa + wcag21a + wcag21aa` with **no rule disabled**, against the production build at 375 / 768 / 1280, covering the shell, rail, dialog, both themes, **all fourteen lessons across both studios** in their panes, hints, wrong-answer feedback, a correct answer and its explanation, a locked and a correct prediction, the empty result pane, the in-flight engine-starting state, the opt-in notice, real results, the execution spine with a live refusal, the real plan, history and fault states, and — new on 2026-12-06 — the Data Structures step control, drawn structure, broken-invariant report and cost panel — **114 tests, zero violations**. **Four real defects were found and fixed**: unnamed rail buttons below 768 px (critical 4.1.2), a keyboard-inaccessible scroll region (2.1.1/2.1.3), planned-card text at 3.39:1 from an `opacity` rule (1.4.3), and a studio page with no `h1`. `AC-MVP-25` **PASS**. `AC-MVP-24` **PASS (clause ii: documented limitation; a textual equivalent exists and has NOT been validated with a screen-reader user)** — owner decision `D-025`, with two regression tests pinning both halves of that claim. Evidence: [`07-accessibility-audit.md`](07-accessibility-audit.md), [`10-accessible-equivalent-limitation.md`](10-accessible-equivalent-limitation.md) | **A real screen-reader session, before the next major release.** The gate is closed; the debt is dated, not dissolved |
 | **G-G · Performance** | **OPEN** | `Q-G6` on mid-range hardware | **A real device** |
-| **G-H · Reliability and testing** | **OPEN** | `Q-G7` PASS; `Q-G9` PARTIAL — engines are independently testable, CI exists and **has never run** | **A GitHub push** |
-| **G-I · Documentation** | **OPEN** | `Q-G8` — the guide exists; a stranger must succeed with it | **A newcomer, after the push** |
+| **G-H · Reliability and testing** | **CLOSED** | `Q-G7` PASS · `Q-G9` PASS — engines independently testable, and CI ran on GitHub and passed ([47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814)) | — |
+| **G-I · Documentation** | **OPEN** | `Q-G8` — the guide exists, its commands are verified against a clean clone, and a stranger must still succeed with it | **A newcomer** |
 
-**Counts across the ten criteria: 6 PASS · 3 PARTIAL · 0 FAIL · 1 NOT VERIFIED · 0 BLOCKED.**
-`Q-G9` appears in two places above because its two halves have different statuses — the engine half
-passes, the CI half does not — but it counts once, as PARTIAL. `G-E` and `H-6` are gate-level and
-BLOCKED on people, not criteria. No status here was reached by lowering a bar.
+**Of nine gates: four closed — `G-A`, `G-D`, `G-H`, and `G-F` on the documented-limitation half of
+its own disjunction — plus `G-C` PASS under one explicit, owner-approved, recorded exception.
+Four remain open: `G-B`, `G-E`, `G-G`, `G-I`.**
+`G-E` is the only one that is **mandatory** for release, and it needs independent human reviewers.
 
----
+## 5. What is left, in order
+
+**The push happened.** Commit `6645708`, pushed to `main` on 2026-12-05, and CI went green on the
+first run. That closed `Q-G9` and gate `G-H`, and it unblocked `Q-G8` — a clean clone now gives a
+working application, verified end to end.
 
-## 5. What one action unblocks the most
+What is left, shortest path first. **Every item below is prepared as far as it can be without the
+person, device or decision it needs**; the right-hand column is the document to open on the day.
+
+| | Item | Needs | Prepared in |
+|---|---|---|---|
+| 1 | **`Q-G1` — decided, and its hardest step closed.** Option A applied (`D-023`); `J2` step 6 closed by `sql-07-join-fix` (`D-026`); `J1` step 7 closed (`D-027`). Still **PARTIAL** on `J2` steps 2 and 3 | **Nobody.** An engineering call on whether to build the fan-out visualisation | [`11-j2-step6-and-test-reliability.md`](11-j2-step6-and-test-reliability.md) §4 |
+| 2 | **`H-6`** — is the review checklist effective? | **2–3 independent SQL-competent reviewers** | [`sql-review-pack.md`](../content/sql-review-pack.md) §§8–9 for the protocol and pre-registered thresholds; [`REVIEWER-HANDOUT.md`](../content/REVIEWER-HANDOUT.md) for the page you hand over |
+| 3 | **`G-E`** — human review of the thirty-seven lessons. **The only mandatory gate still open** | **1–2 reviewers, different people, after `H-6`** | [`G-E-REVIEW-SESSION.md`](../content/G-E-REVIEW-SESSION.md); same handout |
+| 4 | **`Q-G8`** — a stranger authors a unit | **One newcomer, 90 minutes** | [`AUTHORING-GUIDE.md`](../content/AUTHORING-GUIDE.md) §11 — seven claims, the injected-error step, and what to record |
+| 5 | **`Q-G6`** — mid-range device | **A real Android phone** | [`04-mid-range-device-procedure.md`](04-mid-range-device-procedure.md) — nine measurements, all selectors verified to exist |
+| 6 | **`AC-MVP-24` clause (i)** — a real screen-reader session. **Not a release blocker:** `G-F` is closed on clause (ii) by owner decision `D-025` | **You**, to find a participant | One person who uses a screen reader as their normal way of working, 45–60 minutes against `sql-06-join`'s execution ladder, answers recorded verbatim. **Due before the next major release** |
 
-**The push.** It is the only item that unblocks two things at once: `Q-G9` cannot be green without a
-CI run, and `Q-G8` cannot even begin, because today a clone of the public repository gives
-documentation and no application — the newcomer test would fail on step one, for a reason that has
-nothing to do with the guide.
+**`AC-MVP-23` is no longer on this list.** The WCAG 2.1 AA automated audit was built, it found and
+fixed four real defects, and it is green: [`07-accessibility-audit.md`](07-accessibility-audit.md).
+It was the last open item that needed nobody.
 
-Order, if you want the shortest path to a closed studio:
+Two things are **not** blockers and are noted so they are not mistaken for any:
 
-1. **Push** — unblocks `Q-G9` (then wait for GitHub to report green) and makes `Q-G8` possible.
-2. **Decide `Q-G1`** — one choice between three options, no work behind it unless you pick (A), which asks for a join unit.
-3. **`H-6`, then `G-E`** — in that order, with reviewers who did not write the lessons.
-4. **`Q-G6`** — whenever a mid-range Android phone is to hand.
+- **The Node 20 annotation on the CI run.** Nothing is broken; GitHub already forces Node 24. Assessment and a three-line proposed diff: [`06-actions-node24-upgrade.md`](06-actions-node24-upgrade.md). Not applied.
+- **Four modified acceptance records**, uncommitted pending your approval.
 
 ## 6. What this document does not claim
 
-- **No lesson has been reviewed by a human.** The 144 unit tests and 202 browser tests verify the **numbers**; nothing yet verifies the **teaching**.
-- **CI is not green.** It has never executed. Every check above was run by hand on one Windows laptop.
+- **No lesson has been reviewed by a human** — all **37** of them, across six studios. The 551 unit tests and 673 browser tests verify the **numbers**; nothing yet verifies the **teaching**.
+- **CI is green, and that is all it proves.** It ran on Linux and every check passed. It does not test pedagogy, it does not test a real phone, and it does not test whether a stranger can author a lesson.
 - **The review checklist is not known to be effective.** `UNVALIDATED`, per `D-3`, and it stays that way until `S15` reports real findings.
-- **Nothing has been committed or pushed**, and no planted error has been revealed.
+- **A green axe run is not WCAG 2.1 AA conformance.** The audit detects a third to a half of WCAG issues by count. Meaningful alternative text, logical heading structure, sensible focus *order*, understandable error messages, zoom and reflow, text spacing and motion actuation are **not** verified and are not claimed. `07-accessibility-audit.md` §6 lists them.
+- **No planted error has been revealed**, and the sealed specification is not in the public repository (verified: HTTP 404).
 
 ---
 
 ## 7. Data Structures Studio — deliberately not started
 
 The brief's condition is that DSA Studio stays unstarted until the mandatory gates are satisfied.
-**They are not.** `G-E` is mandatory and open; `G-H` and `G-I` are open on a push and a newcomer.
+**They are not.** `G-E` is mandatory and open; `G-B`, `G-F`, `G-G` and `G-I` are open too. `G-H` closed
+on 2026-12-05 when CI went green, and `G-F`'s engineering half closed the same day.
 So no DSA work was begun, and **no implementation handoff was written** — writing one now would be
 planning work the gates have not authorised.
 
```

---

### `docs/BACKUP.md`

`+34 / -0`

The local snapshot store was not in the backup record at all, and verifying it found that the
checksum files of six of the ten snapshots cannot be read by `sha256sum -c` — BOM and CRLF, and
three of them a bare hash with no filename. **Every archive is intact**; the records of them
were not usable. No original checksum file was altered. §8 also states the thing the old §6
understated: `C:` and `E:` are partitions of one physical SSD, so ten verified snapshots and the
working tree share a single disk.

```diff
diff --git a/docs/BACKUP.md b/docs/BACKUP.md
index 7753b1d..1c88ae4 100644
--- a/docs/BACKUP.md
+++ b/docs/BACKUP.md
@@ -123,3 +123,37 @@ cd s17/old && tar -xzf pglite-0.5.14-node_modules.tgz      # restores PGlite 0.5
 ```
 
 Reproduction instructions for every spike: `docs/phase1/15-research-limitations.md` §5.2–5.3a.
+
+---
+
+## 8. The local snapshot store, and what verifying it actually found
+
+| | |
+|---|---|
+| **Added** | 2026-12-06 |
+| **Where** | `C:\odyssey-snapshots` — ten snapshots as of this date, each a `tar.gz` of the working tree plus its checksums and `git status -uall`. **None has been deleted, moved or overwritten** |
+| **Why it is separate from §1** | This store holds the work while it is **uncommitted by instruction**. The two GitHub repositories hold only what has been pushed, and nothing has been pushed since `6645708` |
+| **Verified** | **All ten archives are intact**, by recomputing SHA-256 and comparing against the hash recorded at capture |
+
+**What verifying it found — part of it already known, and credited:** the checksum files of the
+six earliest snapshots carry a UTF-8 BOM and CRLF line endings, and three of those store a bare
+hash with no filename field, so `sha256sum -c` fails on all six — reporting, misleadingly, that
+the archive is missing.
+
+The bare-digest problem was **already recorded on 2026-12-05** in
+[`validation/05-consolidated-acceptance-matrix.md`](validation/05-consolidated-acceptance-matrix.md)
+§*Snapshot integrity*, for the three snapshots it then affected, and those three were compared by
+hand and matched. What today's run added is that the defect is **broader than three** — BOM and
+CRLF make three *more* files unverifiable for a different reason than the missing filename — and
+that it was never fixed, only noted. **A backup whose verification command fails is a backup
+nobody verifies.** The archives themselves were fine; the records of them were not usable.
+
+Each snapshot now carries an additional `SHA256SUMS.archive.posix.txt` (LF, no BOM, correct
+format). **No original checksum file was altered or removed** — a historical record that is
+wrong is still the historical record. The full account, including the per-snapshot table, is in
+`C:\odyssey-snapshots\VERIFICATION-2026-12-06.md`, which is outside this repository because the
+store is.
+
+**The single-provider risk in §6 is now worse than it reads, not better:** the snapshot store is
+on `C:`, and `C:` and `E:` are partitions of the same physical SSD. Ten verified snapshots and
+the working tree share one disk. An external destination remains the open item.
```

---

## Group F - External-validation packages, prepared in parallel

Every package that needs a person or a device, made ready so that none of them has to be designed on the day. **None has been executed.**

### `docs/content/sql-review-pack.md`

`+17 / -1`

```diff
diff --git a/docs/content/sql-review-pack.md b/docs/content/sql-review-pack.md
index be2f020..cad3808 100644
--- a/docs/content/sql-review-pack.md
+++ b/docs/content/sql-review-pack.md
@@ -295,6 +295,22 @@ requires.
 
 ---
 
+## 9.6 Scope: `H-6` covers the original five lessons, and deliberately not the two join lessons
+
+The curriculum has **seven** lessons as of 2026-12-05. `H-6` covers **five** — `sql-01-select`
+through `sql-05-plan` — and that is a decision, not an oversight.
+
+| | |
+|---|---|
+| **Why not seven** | §9.3's thresholds were **pre-registered and dated on 2026-12-05 against a five-lesson variant**, before the planted variant existed. Adding two lessons changes the number of planted defects, the detection denominator and the false-positive baseline, so every pre-registered number would have to be rewritten. **Re-registering thresholds after the fact is the exact thing pre-registration exists to prevent**, and the temptation would be to pick numbers the study then meets |
+| **Why it costs nothing** | `H-6` measures whether **human review catches planted defects**. It is a study of the *method*, not an audit of the *content*. Five lessons is enough to measure the method; it was enough on 2026-12-05 and the two new lessons do not make it less so |
+| **What covers lessons 6 and 7 instead** | `G-E` — [`G-E-REVIEW-SESSION.md`](G-E-REVIEW-SESSION.md), which reviews **all seven** real lessons and whose §4 names the specific claim worth attacking in each, including the three reconciliations in `sql-06-join` and the diagnosis path in `sql-07-join-fix`. `G-E` is also the gate that lifts *not reviewed yet*; `H-6` never does |
+| **If the owner wants seven** | That is a legitimate choice and it is **a new pre-registration**: new thresholds, newly dated, recorded as superseding §9.3, with the old numbers kept visible. It must happen **before** the planted variant is authored. It is not a document edit |
+
+`[CONSTRAINT]` Nothing in this pack may be read as saying lessons 6 and 7 have been reviewed, or
+that they are exempt from review. They are unreviewed, they print *not reviewed yet*, and they
+are inside `G-E`'s scope and outside `H-6`'s.
+
 ## 10. `H-6` readiness checklist
 
 The conditional authorisation from `D-3` is unchanged: **`S15`/`H-6` runs when two or three
@@ -311,7 +327,7 @@ weakens that, and nothing below has been executed.
 | 6 | Debrief script | **Done** — §8.5. Its second question is the study's most valuable output |
 | 7 | Data handling, with nothing collected that needs a retention policy | **Done** — §8.6, which is why unsettled `D-9` does not block this |
 | 8 | Planted-error methodology, class mix constrained | **Done** — §9.1–9.2 |
-| 9 | Thresholds **pre-registered and dated** before the variant exists | **Done** — §9.3, 2026-12-05 |
+| 9 | Thresholds **pre-registered and dated** before the variant exists | **Done** — §9.3, 2026-12-05. Scope held at five lessons for the reason in §9.6; the two join lessons added later are `G-E`'s, not this study's |
 | 10 | Per-reviewer measures defined | **Done** — §9.4 |
 | 11 | Reporting rule — published whatever it says | **Done** — §9.5 |
 | 12 | Recording instrument | **Done** — §7 |
```

### `docs/content/G-E-REVIEW-SESSION.md`

`+76 / -9`

```diff
diff --git a/docs/content/G-E-REVIEW-SESSION.md b/docs/content/G-E-REVIEW-SESSION.md
index 70a5319..ec080d5 100644
--- a/docs/content/G-E-REVIEW-SESSION.md
+++ b/docs/content/G-E-REVIEW-SESSION.md
@@ -1,4 +1,4 @@
-# Gate `G-E` — the human review of the five SQL lessons
+# Gate `G-E` — the human review of the thirty-seven lessons
 
 | | |
 |---|---|
@@ -13,7 +13,7 @@
 
 | | `G-E` review (this document) | `H-6` study (`sql-review-pack.md`) |
 |---|---|---|
-| What is reviewed | The **real** five lessons | A **planted-error variant** of them |
+| What is reviewed | The **real** thirty-seven lessons | A **planted-error variant** of them |
 | Purpose | Is this content correct and teachable? | Does human review catch defects? |
 | Outcome | Lessons may be marked reviewed | Efficacy of the checklist is measured |
 | Reviewers needed | **1–2**, SQL-competent, not the author | **2–3**, SQL-competent, not the author, **and who have never seen the content** |
@@ -30,21 +30,30 @@ needs independence most.
 | | |
 |---|---|
 | **How many** | **One is enough to lift `not reviewed yet` from a lesson. Two is better**, because the first disagreement is where the value is |
-| **Must** | Write SQL unaided — joins, grouping, aggregates, and read an `EXPLAIN ANALYZE` plan. Be willing to call someone else's teaching wrong |
+| **Must** | **For the SQL lessons:** write SQL unaided — joins, grouping, aggregates — and read an `EXPLAIN ANALYZE` plan. **For the Data Structures lessons:** reason about arrays, linked lists and binary search trees, and about asymptotic cost, without help. Either competence qualifies someone for **that half**; nobody needs both. Be willing to call someone else's teaching wrong |
 | **Must not** | Have authored any of the content. **The maintainer cannot review their own lessons**, and that is the whole reason this gate exists |
 | **Need not** | Be a teacher, know PostgreSQL internals, or have seen Odyssey before |
-| **Time** | **60–90 minutes** for all five lessons. Shorter is a skim, and a skim recorded as a review is the dishonesty this product is built against |
+| **Time** | **90–120 minutes per studio**, so 9–12 hours for all six — which is why **splitting the studios between several reviewers is now the only workable shape**. A reviewer qualified for SQL is not necessarily qualified for system design, and nobody should be asked to cover all six. Reviewing a subset is fine and is **better than a rushed full pass**: a lesson is marked reviewed individually, so three carefully reviewed lessons are worth more than thirty-seven skimmed ones. A skim recorded as a review is the dishonesty this product is built against |
 
 ## 3. What a reviewer is given
 
 1. The running application — `npm run dev`, or the production preview — with the real engine working, so **every number on screen can be checked against the database itself.**
-2. The form in §5. One page, five lessons, seven questions each.
+2. The form in §5. One page per lesson, **nine questions** each.
 3. This instruction: *"Your job is to find what is wrong, unclear, or badly ordered. If nothing is wrong, say that too — but look hard first."*
 
 They are **not** given the answer keys, the repository, `sql-review-pack.md`, or any hint about
 what the author thinks the weak points are.
 
-## 4. The five lessons, and the specific thing to look hardest at in each
+## 4. The lessons, and the specific thing to look hardest at in each
+
+`[INCOMPLETE — 2026-12-06]` Per-lesson attack notes exist for SQL and Data Structures. The
+four studios added on 2026-12-06 — Programming, Engineering Practice, System Design and
+Low-Level Design, 23 lessons between them — are **in scope for `G-E` and do not yet have their
+notes written**. A reviewer taking one of those studios reviews against the nine points without
+the author's own list of weak spots, which is a less efficient review rather than an invalid
+one. Writing those notes is outstanding authoring work, recorded rather than skipped.
+
+### 4.1 SQL
 
 Given to the reviewer **after** they have formed their own view of a lesson, never before.
 
@@ -55,6 +64,28 @@ Given to the reviewer **after** they have formed their own view of a lesson, nev
 | `sql-03-order-limit` | Ordering and limiting | It says `LIMIT` is applied after the ordering. Is the ordering of the lesson itself right — does `ORDER BY` come before `LIMIT` in the teaching as well as in the SQL? |
 | `sql-04-group` | Grouping rows | It says the row count is the number of groups, and elsewhere that a department with nobody in it produces **no group at all, which is not the same as a group whose count is zero.** Is that distinction made clearly enough to survive? |
 | `sql-05-plan` | Reading an execution plan | The excerpt is `curated` and the Plan tab is `real`. **Does the reviewer understand the difference without being told, and is the claim about which number the engine measures correct?** |
+| `sql-06-join` | Joining two tables | It claims an inner join **silently drops** the 107 employees with no department, and prints three reconciliations (22,578 + 107 = 22,685 · 2,859 + 1,678 = 4,537 · 22,578 + 1,678 = 24,256). **Check the arithmetic against the database, then ask the harder question: does a beginner leave understanding that a join returns pairs, or only that this dataset has these numbers in it?** |
+| `sql-07-join-fix` | Fixing a join that lies | Added for `J2` step 6. It hands the learner a query that runs, returns 13,611 rows and a total of 7,912,981,164 that is **3.12× too large**, and asks them to repair the ON condition. **Two things to attack: is the diagnosis path (row count → plan → grain → predicate) the one a competent person would actually follow, and is the `DISTINCT` section honest about why masking fails rather than merely asserting it?** |
+
+### 4.2 Data Structures
+
+Added 2026-12-06. Every figure in these lessons is a counter the engine incremented while
+working, so **a reviewer can check any of them by changing the operations and re-running** —
+which is the most useful thing to do with this half of the curriculum.
+
+| Lesson | Title | The claim most worth attacking |
+|---|---|---|
+| `dsa-01-array` | A list that has to grow | It claims 32 appends cost **30 moves**, and calls that amortisation. **Does a beginner come away understanding why the rare expensive copy does not dominate, or only that a number was smaller than they expected?** |
+| `dsa-02-front-vs-back` | Where you insert changes what it costs | 34 moves against 6, for the same eight values. The arithmetic is given as 28 shifting + 6 growth — check it, then ask whether the lesson earns its claim that this is *the most common reason a program is unexpectedly slow* |
+| `dsa-03-list` | Pointers instead of slots | It claims `push_front` costs **0 reads** and `push_back` **28**. **The harder question: does the lesson make clear that losing random access is a real cost, or does it read as an advertisement for linked lists?** |
+| `dsa-04-binary-search` | Halving, measured against the logarithm | The lesson's centre is that a measured 5, a derived log₂ 32 = 5, and a curated O(log n) are **three different kinds of statement**. **Is that distinction actually taught, or merely displayed?** This is the lesson most likely to be too clever |
+| `dsa-05-bst` | A tree that remembers the comparisons | It says the in-order walk is sorted *by construction*, not by sorting. Check that the explanation holds at a single node before it is generalised |
+| `dsa-06-shape` | The same seven values, two different trees | 21 comparisons against 10, height 6 against 2. **Does the lesson make clear that the degenerate tree is entirely correct and merely slow?** Confusing *wrong* with *slow* is the misconception this lesson could easily create |
+| `dsa-07-silent-wrong` | A delete that is accepted and still wrong | The hardest one, and the one carrying the studio's thesis. It claims both deletes cost **identically** and that exactly **one of three invariants** fails. Verify both against the engine. **Then the real question: does a beginner leave able to recognise a silent wrong in their own code, or only able to recall this specific BST bug?** |
+
+`[CONSTRAINT]` **The asymptotic bounds have not been reviewed either.** Every one is `curated`,
+cited to CLRS, and carries `reviewedBy: null`. A reviewer competent to check them should say so on
+the form; a reviewer who is not should leave them alone rather than wave them through.
 
 ## 5. The observation form
 
@@ -98,6 +129,27 @@ Lesson id: ______________________    Minutes spent: ______
                                                           correct / incomplete / WRONG
   ______________________________________________________________
 
+8 JOIN REASONING          (lessons 6 and 7 only; write N/A on the others)
+  Does the lesson teach that a join returns one row per matching PAIR, rather than
+  leaving the reader with a rule of thumb about this dataset?
+                                                          teaches it / rule of thumb / no
+  For lesson 7: could you follow the diagnosis without being told the answer —
+  row count, then plan, then grain, then predicate?        followed / lost at step ___
+  Is any number on the page wrong when you check it against the database?
+                                                          all check out / wrong: ________
+  ______________________________________________________________
+
+9 DOES THE LESSON OVERSTATE WHAT IT KNOWS?
+  Mark anything the page asserts more confidently than the evidence on screen supports —
+  a figure with no provenance mark, a claim of mastery, a "correct" that is really
+  "matches the reference", a refusal that reads as a limitation rather than a reason.
+                                                          honest / overstates / unsure
+  ______________________________________________________________
+  FALSE POSITIVES: anything you flagged above and then satisfied yourself was fine.
+  Record it anyway — it is as useful as a real finding and it is how we tell a
+  demanding reviewer from a wrong one.
+  ______________________________________________________________
+
 VERDICT FOR THIS LESSON
   [ ] Correct and teachable — may be marked reviewed
   [ ] Correct but needs changes before being marked reviewed   (list them above)
@@ -111,11 +163,26 @@ Anything else, including things you are unsure about (an unsure flag is useful d
 
 1. **Recorded verbatim** into `docs/validation/06-ge-review-results.md`, including anything unflattering, including disagreements between two reviewers left unresolved.
 2. **Defects fixed on their merits**, each with a note saying which reviewer found it.
-3. **Only then** does a lesson's `reviewedBy` change from `null` to the reviewer's chosen name — which is what removes *"not reviewed yet"* from the page. One lesson at a time. A reviewer who covered three lessons lifts the line on three, not five.
+3. **Only then** does a lesson's `reviewedBy` change from `null` to the reviewer's chosen name — which is what removes *"not reviewed yet"* from the page. One lesson at a time. A reviewer who covered three lessons lifts the line on three, not seven.
 4. The session itself is reported **whatever it says**, per `D-3` item 7's standard applied to this activity too.
 
-`[CONSTRAINT]` **No `reviewedBy` value may be set without a completed form from a real person.**
-It is one string in a data file and it is the single easiest lie in the product to tell.
+### The `reviewedBy` rules, in full
+
+| Rule | |
+|---|---|
+| 1 | **A completed form from a real person is the only thing that sets it.** It is one string in a data file and it is the single easiest lie in the product to tell |
+| 2 | **One lesson, one form.** `reviewedBy` is per lesson, never per curriculum, never per session, never inferred from "they looked at all of it" |
+| 3 | **The author may never set it for their own lesson**, under any phrasing — not *"self-reviewed"*, not *"reviewed by maintainer"*, not a second pass by the same person after a gap |
+| 4 | **An automated check is not a review.** 551 unit tests and 673 browser tests verify the **numbers**; nothing in CI can verify the **teaching**, and a green pipeline must never be cited as `reviewedBy` |
+| 5 | **A `Correct but needs changes` verdict does not set it.** It is set after the changes are made, and the form that produced them is filed with the result |
+| 6 | **The name is the reviewer's to choose**, including initials or a pseudonym. What is recorded is that a real person stood behind it, not who they are |
+| 7 | **It is reversible.** If a later reviewer finds the lesson wrong, `reviewedBy` goes back to `null` and the page says *not reviewed yet* again |
+
+`[PROHIBITION]` Until rule 1 is satisfied for a given lesson, **nothing may describe that lesson
+as reviewed** — not this document, not an acceptance matrix, not a release note, not a commit
+message, and not a verbal summary. The page prints *"not reviewed yet"* from
+`reviewedBy: null` in the data precisely so that the claim cannot drift from the fact. All seven
+lessons carry `null` as of 2026-12-05.
 
 ## 7. What this does not close
 
```

### `docs/content/AUTHORING-GUIDE.md`

`+126 / -36`

```diff
diff --git a/docs/content/AUTHORING-GUIDE.md b/docs/content/AUTHORING-GUIDE.md
index ea15b69..5e6666a 100644
--- a/docs/content/AUTHORING-GUIDE.md
+++ b/docs/content/AUTHORING-GUIDE.md
@@ -4,35 +4,41 @@
 |---|---|
 | **For** | Someone who knows SQL, has never seen this repository, and wants to add a lesson or a unit |
 | **Criterion this answers** | **`Q-G8`** — *"one authoring guide sufficient for a stranger to add a unit"*, which is also the measurement for risk `R18` (contributor onboarding) |
-| **Honest status** | **The commands in §1 have been run and verified on a clean copy (§1.2). No stranger has used this guide.** `Q-G8` is satisfied by a stranger succeeding with it, not by its existence, so the criterion stays open until someone who did not write Odyssey uses it and reports where it failed them. The test package for that is §11 |
+| **Honest status** | **The commands in §1 have been run and verified on a clean clone of the public repository (§1). No stranger has used this guide.** `Q-G8` is satisfied by a stranger succeeding with it, not by its existence, so the criterion stays open until someone who did not write Odyssey uses it and reports where it failed them. The test package for that is §11 |
 | **You will need** | Node (this repo is developed on v24), about 2 GB free disk for `node_modules`, and a browser |
 
 ---
 
 ## 1. Get it running
 
-> ### Read this first — as of 2026-12-05 the clone does not contain the application
+> ### The clone contains the application, as of 2026-12-05
 >
-> `git clone` of `https://github.com/TheParthi/Odyssey.git` gives you **`README.md`,
-> `.gitattributes` and `docs/` and nothing else.** `apps/`, `packages/`, `e2e/`, `scripts/`,
-> `package.json` and `package-lock.json` are all **untracked** in the owner's working tree, so
-> there is no code and no `package.json` on the remote and `npm install` has nothing to install.
+> Until 2026-12-05 it did not: the remote held `README.md` and `docs/` and nothing else, and this
+> guide carried a warning saying so. Commit **`6645708`** pushed the application, and a clean clone
+> was then run from start to finish to check that the five commands below actually work for someone
+> who has never seen this repository.
 >
-> **Verified, not assumed:** cloning the repository into an empty directory produced exactly
-> those three entries, and `test -f package.json` failed.
+> **Measured on a clean clone into an empty directory, 2026-12-05:**
 >
-> **Until the owner commits and pushes the application, ask them for the working tree
-> directly.** Everything below works once you have it — that has been tested on a clean copy
-> with no `node_modules` (§1.2).
+> | Step | Real result |
+> |---|---|
+> | `git clone` | **2.3 s**, and `apps/`, `packages/`, `e2e/`, `scripts/`, `package.json` and `package-lock.json` are all present |
+> | `npm ci` | **6.9 s**, 109 packages, **0 vulnerabilities** |
+> | `npm run check` | **two** typechecks (the solution, then `e2e/`), **four** lints, **551 tests in 27 files, all passing**. The clean-clone run was timed at **8.6 s** when the suite held 157 tests; it has grown steadily since — six studios' worth of content now — and that timing is not re-measured on every change |
+> | `npm run dev` | ready in **292 ms**, `http://localhost:5173/` returns **HTTP 200** |
+>
+> The same commands also run on Linux in CI on every push:
+> [`.github/workflows/check.yml`](../../.github/workflows/check.yml), first green run
+> [47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814).
 
 ### 1.1 The commands
 
 ```bash
-git clone https://github.com/TheParthi/Odyssey.git   # see the warning above
+git clone https://github.com/TheParthi/Odyssey.git
 cd Odyssey
-npm ci               # or `npm install` if there is no lockfile
+npm ci               # the lockfile is committed; this is what CI runs
 npm run dev          # http://localhost:5173
-npm run check        # typecheck + 3 lints + 144 tests, ~1 minute
+npm run check        # 2 typechecks + 4 lints + 551 tests
 ```
 
 `npm ci` is preferred over `npm install`: it installs exactly what `package-lock.json` pins, which
@@ -46,17 +52,17 @@ On 2026-12-05, on a **clean copy of the working tree in a different directory wi
 | Command | Result |
 |---|---|
 | `npm ci` | **exit 0**, 0 vulnerabilities |
-| `npm run check` | **exit 0** — 15 test files, **144 tests passed** |
+| `npm run check` | **exit 0** — 27 test files, **551 tests passed** |
 | `npm run dev` | Vite ready in 316 ms; `GET /` returned **200** and the page title `Odyssey` |
 | `npx vite build` (in `apps/web`) | **exit 0** |
-| `npx playwright test` | **exit 0** — **202 passed, 2 skipped** |
-| `node scripts/check-budget.mjs` | initial JS **95.3 KiB gzip** against a 180 KiB budget |
+| `npx playwright test` | **exit 0** — **673 passed, 14 skipped** (4.8 min, 4 workers). It was 202 before the WCAG audit, the keyboard-execute test, the two join lessons and the six studios existed |
+| `node scripts/check-budget.mjs` | initial JS **74.0 KiB gzip** against a 180 KiB budget |
 
 **This was not a newcomer test.** It was run by the person who wrote the guide, so it proves the
 **commands work**; it proves nothing about whether the **explanations** are followable. That part
 of `Q-G8` needs someone else — see §11.
 
-`npm run check` is the gate. It runs the TypeScript build, three custom lints and the whole unit
+`npm run check` is the gate. It runs the TypeScript build, a separate typecheck of `e2e/`, **four** custom lints and the whole unit
 suite, including the one that re-measures every number in the curriculum against a real
 PostgreSQL. **If it is green before you start and red after, you broke something; the output says
 what.**
@@ -174,8 +180,8 @@ So: tests green means **shippable code**. It does not mean **reviewed content**.
 ## 8. Before you open a pull request
 
 ```bash
-npm run check          # typecheck, 3 lints, 144 unit tests
-npx playwright test    # 202 browser tests at 375 / 768 / 1280 — builds the app first
+npm run check          # 2 typechecks, 4 lints, 551 unit tests
+npx playwright test    # 456 browser tests at 375 / 768 / 1280 — builds the app first
 ```
 
 Then check these by eye, because no lint covers them:
@@ -206,7 +212,7 @@ Recorded honestly, because `Q-G8` is about a stranger succeeding, and guessing w
 trip is cheaper than pretending there is nowhere:
 
 1. **Windows paths.** Development happens on Windows with Git Bash; some tooling disagrees about `C:/` versus `/c/`. If a script cannot find a path, that is probably why.
-2. **CI exists and has never run.** `.github/workflows/check.yml` is in the working tree; it cannot execute until the application and `package-lock.json` are committed and pushed. Until then `npm run check` is real and **manual**, so run it yourself.
+2. **CI exists and has run.** `.github/workflows/check.yml` executed for the first time on commit `6645708` and passed every step: [run 47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814). It runs on every push to `main`, on every pull request, and on demand. Run `npm run check` yourself anyway — it is the same gate, and ten seconds locally beats a red badge later.
 3. **`node_modules` is large** and the first `npm install` is slow, largely because of PGlite and Playwright's browser download.
 4. **This guide assumes the SQL studio.** A second studio exists in the navigation and has no content model of its own yet.
 5. **Nobody has followed this guide yet.** If a step is wrong, the step is wrong — not you. Say so in an issue, and that report is itself the evidence `Q-G8` is waiting for.
@@ -231,33 +237,117 @@ criterion asks *can a stranger do it*, not *how often do strangers catch things*
 
 ### 11.2 What they are given
 
-1. A link to this guide, and nothing else.
-2. The working tree, by whatever means works — **until the application is committed and pushed,
-   `git clone` is not one of them** (§1).
-3. A time budget of **90 minutes** and this instruction: *"add one new lesson to the SQL
-   curriculum and get `npm run check` passing. Tell me every point at which you were unsure."*
+1. **The repository URL and nothing else:** `https://github.com/TheParthi/Odyssey.git`.
+   **Finding this guide is part of the test** — if a newcomer cannot locate it from a clone, that is
+   a finding about discoverability, and handing them a direct link would hide it. `README.md` is
+   where they should find the pointer.
+2. A time budget of **90 minutes** and this instruction: *"add one new lesson to the SQL curriculum
+   and get `npm run check` passing. Tell me every point at which you were unsure."*
+3. At the **60-minute mark**, if they have a lesson rendering, one further instruction — the
+   error-recovery step of §11.3 claim 7.
 
-### 11.3 The six things being tested, and what counts as passing
+### 11.3 The seven things being tested, and what counts as passing
 
 | # | Claim under test | Passes if |
 |---|---|---|
-| 1 | **The guide can be followed from the beginning** | They reach a running application without asking a question the guide should have answered |
-| 2 | **All commands work** | Every command in §1.1 runs on *their* machine and OS. §1.2 proves it on the author's; this is the one that counts |
-| 3 | **They can start the application** | The SQL studio renders and a query runs against the real engine |
-| 4 | **They can create and validate an educational unit** | A new lesson appears in the app, its figures are correct, and `npm run check` is green — **with the answer-key test having failed at least once first**, because that failure is how the number is found |
-| 5 | **Exercise kinds and provenance are understandable** | Without being told, they choose a defensible exercise kind and tag their figure `curated` with a source. **Reaching for `real` and being stopped by the lint is a pass** — the lint taught them |
-| 6 | **Error messages help them recover** | For each failure they hit, they can say what the message told them to do. A message that needed the author explained is a defect |
+| 1 | **The clone gives a working application** | `git clone` yields source, not only documentation. Verified on 2026-12-05 against commit `6645708`; this re-checks it on their machine and network |
+| 2 | **Dependencies install** | `npm ci` completes on *their* OS and Node version. §1 proves it on Windows and CI proves it on Linux; a third platform is the point of this claim |
+| 3 | **They can find this guide unaided** | They locate `docs/content/AUTHORING-GUIDE.md` from the clone without being told where it is, and say how they found it |
+| 4 | **They can start the application** | The SQL studio renders and a query runs against the real engine |
+| 5 | **They can create and validate an educational unit** | A new lesson appears in the app, its figures are correct, and `npm run check` is green — **with the answer-key test having failed at least once first**, because that failure is how the number is found |
+| 6 | **Exercise kinds and provenance are understandable** | Without being told, they choose a defensible exercise kind and tag their figure `curated` with a source. **Reaching for `real` and being stopped by the lint is a pass** — the lint taught them |
+| 7 | **They recover from an authoring error** | See §11.3.1. They diagnose and fix it from the tool output alone, and can say what the message told them to do |
+
+#### 11.3.1 The intentional authoring error
+
+At the 60-minute mark, the newcomer is asked to make **one** of the following changes to their own
+lesson and then run `npm run check` again. The maintainer picks whichever their lesson allows and
+**does not say what will happen.**
+
+| Injected error | What should happen | What is being measured |
+|---|---|---|
+| **A** Change one printed figure in their lesson to a plausible wrong number | `answer-keys.test.ts` fails and names the lesson, the expected value and the engine's value | Whether the failure message is enough to locate and fix it without help |
+| **B** Tag a hand-written figure `real` instead of `curated` | `lint:provenance` fails, because only the engine may mint `real` | Whether the lint's message teaches the provenance rule rather than merely blocking |
+| **C** Add a hard-coded colour or spacing value to any CSS they touched | `lint:tokens` fails and names the file | Whether a newcomer understands the token rule from the error alone |
+
+`[CONSTRAINT]` **The maintainer does not say which check will catch it, or that any check will.**
+A newcomer who cannot tell from the output which of their edits broke it is a finding about the
+error messages, and that is worth more than a clean pass.
 
 ### 11.4 What is recorded
 
 Verbatim, per sticking point: **where** they stopped, **what** they expected, **what** they did
-next, and **how long** it took. Plus the obvious one: did they finish inside 90 minutes.
+next, and **how long** it took. Plus:
+
+| Measure | Why |
+|---|---|
+| **Total completion time**, and whether they finished inside 90 minutes | The headline result |
+| **Time to a running application** | Separates setup friction from authoring friction |
+| **Time to find this guide**, and how they found it | Claim 3. "I grepped for it" and "I read the README" are different answers |
+| **Every obstacle**, in their words, and whether they resolved it unaided | The guide's actual defect list |
+| **Every failure they could not recover from** | Each one is a `Q-G8` blocker, not a note |
+| **Their OS, Node version and shell** | A third platform's results are only interpretable with this |
 
 `[CONSTRAINT]` **No step is demonstrated for them**, and a question is answered only after the
 point at which they were stuck has been written down. Helping early destroys the measurement.
 
-### 11.5 Reporting
+### 11.5 The observation and issue template
+
+One sheet, filled in by the **maintainer while watching**, not by the newcomer afterwards. The
+newcomer is asked only for the words in quotes; everything else is observed. Plain text or paper.
+
+```
+ODYSSEY - Q-G8 NEWCOMER TEST
+Observer: ____________   Newcomer (initials or chosen name): ______   Date: __________
+Their OS / Node version / shell: ______________________________________
+Repository URL given: https://github.com/TheParthi/Odyssey.git      (and nothing else)
+Clock started at: ______
+
+TIMELINE  (write the wall-clock time, not a duration; durations are computed later)
+  clone finished                        ____    claim 1  pass / fail
+  npm ci finished                       ____    claim 2  pass / fail
+  found AUTHORING-GUIDE.md              ____    claim 3  pass / fail
+    how they found it, their words: ___________________________________
+  application rendering, a query ran    ____    claim 4  pass / fail
+  first answer-key FAILURE seen         ____    (expected; absence of one is itself a finding)
+  new lesson rendering in the app       ____
+  npm run check green                   ____    claim 5  pass / fail
+  provenance choice made                ____    claim 6  pass / fail
+    tag they reached for first: curated / real / derived / asked
+  60-MINUTE MARK - error injected: A / B / C    ____
+  recovered from it                     ____    claim 7  pass / fail
+  finished / gave up                    ____    inside 90 minutes?  yes / no
+
+STICKING POINTS  (one block each, verbatim; add as many as happen)
+  #__  at ____   where they stopped: ______________________________________
+       what they expected: _______________________________________________
+       what they did next: _______________________________________________
+       resolved unaided?  yes / no / asked after ____ min
+       their words: "_____________________________________________________"
+
+UNRECOVERABLE FAILURES  (each one is a Q-G8 blocker, not a note)
+  ______________________________________________________________________
+
+WHAT THE TOOL OUTPUT TOLD THEM  (claim 7's real measurement)
+  Which check caught the injected error?  answer-keys / lint:provenance /
+                                          lint:tokens / lint:timeouts / contrast / tsc
+  Could they tell from the message alone which of their edits broke it?  yes / no
+  Their words: "________________________________________________________"
+
+OBSERVER NOTES  (anything you were tempted to help with, and did not)
+  ______________________________________________________________________
+
+VERDICT
+  [ ] All seven claims pass, finished inside 90 minutes      -> Q-G8 PASS
+  [ ] Finished, but one or more claims failed                -> Q-G8 FAIL + fix list
+  [ ] Gave up                                                -> Q-G8 FAIL + fix list
+```
+
+`[CONSTRAINT]` The verdict box is filled in **from the claim marks above it**, never from an
+impression of how the session felt. A session that felt smooth with claim 3 failed is a FAIL.
+
+### 11.6 Reporting
 
 The result is written up **whatever it is**, into `../validation/`, and `Q-G8` moves to **PASS**
-only if claims 1–6 all pass for a newcomer who finished. A newcomer who gave up is a **FAIL** of
+only if claims 1–7 all pass for a newcomer who finished. A newcomer who gave up is a **FAIL** of
 the criterion and a finding about the guide — which is the more useful outcome of the two.
```

### `docs/validation/04-mid-range-device-procedure.md`

`+68 / -2`

```diff
diff --git a/docs/validation/04-mid-range-device-procedure.md b/docs/validation/04-mid-range-device-procedure.md
index a785d31..f7cbf93 100644
--- a/docs/validation/04-mid-range-device-procedure.md
+++ b/docs/validation/04-mid-range-device-procedure.md
@@ -18,7 +18,7 @@ the measurement is repeatable and arguable rather than vague:
 | | Requirement | Why this line |
 |---|---|---|
 | **Class** | A phone that cost roughly **₹12,000–20,000 / $150–250** new, **2–4 years old** | This is persona **P1**'s hardware. Doc 08 §7 names low-end hardware as first-class, and `R24` is about exactly this |
-| **RAM** | **4 GB**, not 8 | PGlite instantiates a WASM heap and seeds 27,222 rows. 4 GB with a browser already open is where this gets interesting |
+| **RAM** | **4 GB**, not 8 | PGlite instantiates a WASM heap and seeds **40,833 rows** (seed.5, which added the 13,611-row `budgets` table on 2026-12-05). 4 GB with a browser already open is where this gets interesting |
 | **SoC** | Snapdragon 6-series / Dimensity 700-class or older | Single-thread performance is what WASM instantiation and `initdb` depend on |
 | **Browser** | **Chrome for Android**, current stable | It is what the persona has, and it is the only Android browser that supports remote inspection, which §4 needs |
 | **OS** | Android 12 or later | Below that, WASM and OPFS behaviour diverge enough to need its own entry |
@@ -73,8 +73,9 @@ first five **three times**, reporting all three. One number from one run on a ph
 | **1** | **First page load** | Open `/#/sql/sql-02-where` on a cleared profile. `performance.getEntriesByName('first-contentful-paint')[0].startTime`, and separately when `.lesson__title` becomes visible | The lesson is **readable**. `Q-G6` cares that this is reported apart from the engine, not that it hits a number |
 | **2** | **Lesson navigation** | Curriculum → another lesson. Time from tap to the new `.lesson__title` painting | No visible stall. The engine must not be touched — confirm nothing downloads |
 | **3** | **PGlite download** | Accept the opt-in. Time from tap to the last `progress` message. Record **bytes reported** and whether a percentage was shown | The panel never claims readiness while downloading. On a content-encoded response **no percentage** is shown — that is correct, not a bug |
-| **4** | **Engine initialisation** | From the last byte to `.schema__counted` appearing. This is WASM compile + `initdb` + schema + seeding 22,685 + 4,537 rows | It completes. **This is the number most likely to be bad on 4 GB, and the one worth knowing** |
+| **4** | **Engine initialisation** | From the last byte to `.schema__counted` appearing. This is WASM compile + `initdb` + schema + seeding 22,685 + 4,537 + 13,611 = **40,833** rows. Seed.5 added `budgets`; on the developer laptop that cost **90 ms** of the seed step in Node, and **this row is where a 4 GB phone will show what it really costs** | It completes. **This is the number most likely to be bad on 4 GB, and the one worth knowing** |
 | **5** | **First query execution** | `select count(*) from employees`, tap Run, to `.results__count` | Returns `1 row`, and the envelope shows the real PostgreSQL version |
+| **5b** | **The heaviest query in the curriculum** | Open `/#/sql/sql-07-join-fix` and run its starter, `departments d join budgets b on b.dept_id = d.id`. **13,611 rows rendered**, which is 3x the largest result any earlier lesson produces | It returns, the result table scrolls, and the row count is 13,611. Record the time. This is the worst case a learner can reach by following the curriculum, so if anything on 4 GB falls over it will be here |
 | **6** | **Repeated execution** | The same query five more times, then `select name, salary from employees where salary > 90000 order by salary desc limit 50` | Later runs are not slower than the first. A rising curve means a leak |
 | **7** | **Memory** | `performance.memory.usedJSHeapSize` after load, after engine ready, and after ten queries. Also whether Chrome ever discards the tab | **No reload of the tab.** A discarded tab on 4 GB is the headline finding if it happens |
 | **8** | **UI responsiveness** | While a query runs, scroll the lesson and tap a tab. Record whether either blocks | **Must not block.** The engine is in a Worker precisely so this holds; if it blocks on a real device, that design claim is wrong |
@@ -85,6 +86,71 @@ first five **three times**, reporting all three. One number from one run on a ph
 One table of the §2 fields, one table of the §4 results with all three repetitions, and a verdict
 per row. Written into `docs/validation/` as `05-mid-range-device-results.md`.
 
+### 5.1 The results template, ready to fill in
+
+Copy this whole block into `05-mid-range-device-results.md` and fill it in **on the day**. Leave a
+cell empty rather than estimating it; an empty cell is data and an estimate is not.
+
+```
+# Q-G6 - mid-range device results
+
+## Device and conditions  (procedure section 2 - all nine fields required)
+Device model / marketing name : ______________________________________
+SoC / cores / RAM             : ______________________________________
+Android version and build     : ______________________________________
+Browser and exact version     : ______________________________________
+Network (type, measured down, RTT) : _________________________________
+Battery % / charging? / thermal state : _______________________________
+Other tabs or apps open       : ______________________________________
+Server reached                : http://__________:4173  (production build)
+Date, time, timezone          : ______________________________________
+Seed version on the build     : staffing-v2.seed.5  (40,833 rows)
+Commit measured               : ______________________________________
+
+## The measurements
+| # | What | run 1 | run 2 | run 3 | verdict | note |
+|---|------|-------|-------|-------|---------|------|
+| 1 | first page load - FCP           | | | | pass/fail | |
+| 1 | first page load - .lesson__title| | | | pass/fail | |
+| 2 | lesson navigation              | | | | pass/fail | engine untouched? y/n |
+| 3 | PGlite download                | | | | pass/fail | bytes: ____  % shown? y/n |
+| 4 | engine initialisation          | | | | pass/fail | 40,833 rows seeded |
+| 5 | first query execution          | | | | pass/fail | version string: ______ |
+| 5b| sql-07-join-fix, 13,611 rows   | | | | pass/fail | rows returned: ______ |
+| 6 | repeated execution (x6)        | | | | pass/fail | rising curve? y/n |
+| 7 | memory after load / ready / 10q| | | | pass/fail | tab discarded? y/n |
+| 8 | UI responsiveness during a run | n/a | n/a | n/a | pass/fail | blocked? y/n |
+| 9 | worker lifecycle               | n/a | n/a | n/a | pass/fail | survived backgrounding? y/n |
+
+## The two numbers Q-G6 actually asks for, reported SEPARATELY
+time-to-first-content : ______ ms   (row 1, median of three)
+time-to-engine-ready  : ______ ms   (row 4, median of three)
+These are never added together, and neither is ever reported alone as "load time".
+
+## Verdict
+[ ] Rows 1 and 4 reported separately from real device runs, no row failed  -> Q-G6 PASS
+[ ] One or more rows failed  -> Q-G6 FAIL, and each failure is a finding about the product
+[ ] Not run  -> Q-G6 stays NOT VERIFIED
+
+## Findings, verbatim
+______________________________________________________________________
+```
+
+### 5.2 Acceptance criteria, stated as pass/fail rather than as targets
+
+`Q-G6` sets **no time budget** — it requires the two numbers to be *measured separately on real
+mid-range hardware*. So acceptance is about the measurement being real and complete, not about a
+threshold, and the criteria are:
+
+| | Criterion | Fails if |
+|---|---|---|
+| 1 | Row 1 and row 4 are reported as **two separate numbers**, from the device's own `performance` timeline | They are summed, or either is taken from the laptop's clock |
+| 2 | All nine §2 fields are filled in | Any field is empty or estimated |
+| 3 | Rows 1–5 each have **three runs** on a cleared profile | Fewer runs, or a warm profile |
+| 4 | The build served is the **production** build at a named commit | `npm run dev` was used |
+| 5 | No row is a failure | Any row fails — and that failure is reported as a product finding, not smoothed over |
+| 6 | The device meets §1 | A flagship, a tablet, an emulator, or a throttled desktop was used |
+
 `Q-G6` moves to **PASS** when rows 1 and 4 are reported separately with real device numbers and
 no row is a failure. A row that fails is a **finding about the product**, not about the procedure,
 and is recorded as such.
```

### `docs/validation/10-accessible-equivalent-limitation.md` - new file, 221 lines

---

## Group G - new files, with their purpose

Each is a primary record or a test file in its own right. The executable groups above are quoted in full; pasting these a second time would double the length of this document without adding a fact.

| File | Lines | What it is |
|---|---|---|
| `packages/engine-dsa/package.json` | 15 | The DSA engine package manifest |
| `packages/engine-dsa/tsconfig.json` | 6 | Its project reference |
| `packages/engine-dsa/src/types.ts` | 132 | Counters, invariant results, snapshots and frames. The snapshot type carries NO coordinates, which is what makes the drawn layout derived rather than real |
| `packages/engine-dsa/src/recorder.ts` | 70 | The instrumentation. A structure's only comparison primitive, so an uncounted comparison is not writable |
| `packages/engine-dsa/src/invariants.ts` | 166 | The structural rules, checked after every step. The corroborator DSA has and SQL does not |
| `packages/engine-dsa/src/program.ts` | 147 | The operation vocabulary and its parser, reporting faults at a real character offset |
| `packages/engine-dsa/src/engine.ts` | 204 | The Engine implementation. Mints real, and REFUSES three operations rather than invent an answer |
| `packages/engine-dsa/src/verify.ts` | 147 | Marks a write-operations answer by executing it, comparing canonical structures rather than text |
| `packages/engine-dsa/src/worker-protocol.ts` | 35 | The message shapes crossing the worker boundary, shared so neither side drifts |
| `packages/engine-dsa/src/structures/array.ts` | 188 | A dynamic array with a real backing store and a real capacity |
| `packages/engine-dsa/src/structures/list.ts` | 153 | A singly linked list with stable node identity across steps |
| `packages/engine-dsa/src/structures/tree.ts` | 264 | A BST with the correct delete AND the usual wrong one, which is lesson 7 |
| `packages/engine-dsa/src/index.ts` | 36 | The package surface |
| `packages/engine-dsa/src/dsa-engine.integration.test.ts` | 301 | 36 tests, in Node, no browser |
| `apps/web/src/content/dsa-curriculum.ts` | 835 | Seven lessons, 28 exercises. Every printed figure measured before it was written |
| `apps/web/src/content/dsa-answer-keys.test.ts` | 386 | 38 tests re-measuring every printed figure against the engine |
| `apps/web/src/learning/RichText.tsx` | 40 | Inline emphasis in lesson prose, rendered rather than printed. Fixes a defect present in SQL Studio since it shipped |
| `apps/web/src/learning/RichText.test.ts` | 31 | The tokeniser's tests |
| `apps/web/src/learning/conformance.test.ts` | 238 | The cross-studio conformance suite: 27 tests over BOTH curricula |
| `apps/web/src/studios/dsa/DsaStudio.tsx` | 420 | The workspace: Lesson / Operations / Structure / Inspector / Cost |
| `apps/web/src/studios/dsa/DsaStudio.css` | 330 | Its layout, including the reference column fix |
| `apps/web/src/studios/dsa/StructureView.tsx` | 251 | The drawing. Derived coordinates, no interpolation between steps |
| `apps/web/src/studios/dsa/StructureView.css` | 158 | Its styles, tokens only |
| `apps/web/src/studios/dsa/WorkspacePanels.tsx` | 310 | The step scrubber, the inspector and the three-provenance cost panel |
| `apps/web/src/studios/dsa/WorkspacePanels.css` | 240 | Their styles |
| `apps/web/src/studios/dsa/OpsEditor.tsx` | 113 | The operations editor, its vocabulary reference, and the fault caret |
| `apps/web/src/studios/dsa/OpsEditor.css` | 102 | Its styles |
| `apps/web/src/studios/dsa/DsaExerciseCard.tsx` | 336 | One exercise, routed through the SHARED checker so AC-MVP-06 cannot drift |
| `apps/web/src/studios/dsa/DsaExerciseCard.css` | 169 | Its styles |
| `apps/web/src/studios/dsa/useDsaEngine.ts` | 152 | Owns the worker, including the AC-MVP-29 failure path |
| `apps/web/src/studios/dsa/engine.worker.ts` | 66 | The worker entry point |
| `e2e/dsa.spec.ts` | 306 | The studio end to end, 24 tests x 3 viewports, including two regressions for defects only a rendered page revealed |
| `docs/decisions/ADR-0015-dsa-execution-and-provenance.md` | 150 | What real means with no external authority, and the four decisions that follow. Written BEFORE any DSA code |
| `docs/decisions/OWNER-DECISION-REGISTER.md` | 157 | The four owner-only policy choices, with recommendations. None decided |
| `docs/validation/12-dsa-studio-build.md` | 183 | What was built, what it is honestly worth, and the three defects a rendered page found |
| `apps/web/src/app/StudioBoundary.tsx` | 52 | Catches a studio whose chunk fails to download. Q-G2: a Suspense fallback that never resolves is a state with no next action |
| `docs/validation/13-full-verification-2026-12-06.md` | 87 | Every command run on 2026-12-06 and its real result, including what the runs are NOT evidence of |
| `packages/engine-prog/package.json` | 13 | The Ody interpreter package |
| `packages/engine-prog/tsconfig.json` | 6 | Its project reference |
| `packages/engine-prog/src/lexer.ts` | 258 | Ody's lexer, including INDENT/DEDENT and a named refusal for tab indentation |
| `packages/engine-prog/src/ast.ts` | 97 | The syntax tree; every node carries the offset a fault points at |
| `packages/engine-prog/src/parser.ts` | 423 | Recursive descent. Every failure carries a position AND a remedy |
| `packages/engine-prog/src/values.ts` | 213 | Runtime values, scopes, truthiness, and JSON-safe snapshots |
| `packages/engine-prog/src/interpreter.ts` | 1020 | The evaluator. No eval, no Function, no DOM, no network; the step budget lives here so a runaway program reports WHERE it was |
| `packages/engine-prog/src/harness.ts` | 174 | Marking by execution: output, variable and call cases |
| `packages/engine-prog/src/worker-protocol.ts` | 21 | The message shapes crossing the worker boundary |
| `packages/engine-prog/src/index.ts` | 46 | The package surface |
| `packages/engine-prog/src/interpreter.test.ts` | 322 | 41 tests in Node, no browser |
| `packages/engine-git/package.json` | 10 | The Git model package |
| `packages/engine-git/tsconfig.json` | 6 | Its project reference |
| `packages/engine-git/src/repo.ts` | 329 | Commits, branches, a real three-way merge, and an index that stores CONTENT |
| `packages/engine-git/src/session.ts` | 266 | The command session; an unknown command is refused by name, never ignored |
| `packages/engine-git/src/index.ts` | 21 | The package surface |
| `packages/engine-git/src/repo.test.ts` | 342 | 28 tests, including the conflict suite that makes the merge base visible |
| `packages/engine-sysdesign/package.json` | 10 | The system-design model package |
| `packages/engine-sysdesign/tsconfig.json` | 6 | Its project reference |
| `packages/engine-sysdesign/src/model.ts` | 234 | Capacity, M/M/1 queueing, and assumptions() returning the list in words |
| `packages/engine-sysdesign/src/index.ts` | 23 | The package surface |
| `packages/engine-sysdesign/src/model.test.ts` | 257 | 21 tests; arithmetic only, and says so |
| `packages/engine-lld/package.json` | 10 | The design-checker package |
| `packages/engine-lld/tsconfig.json` | 6 | Its project reference |
| `packages/engine-lld/src/design.ts` | 251 | Structural facts: concerns, concrete dependencies, unsupported methods, cycles. Code generated from the model |
| `packages/engine-lld/src/index.ts` | 25 | The package surface |
| `packages/engine-lld/src/design.test.ts` | 272 | 17 tests, including that a clean model produces NO findings |
| `apps/web/src/content/prog-curriculum.ts` | 835 | 8 Programming lessons in Ody |
| `apps/web/src/content/prog-answer-keys.test.ts` | 408 | Runs a reference solution AND a wrong one against every exercise's own cases |
| `apps/web/src/content/eng-curriculum.ts` | 643 | 7 Engineering Practice lessons; tranche 3 listed as absent |
| `apps/web/src/content/eng-answer-keys.test.ts` | 231 | Re-runs every command output the lessons quote |
| `apps/web/src/content/sysdesign-curriculum.ts` | 435 | 4 System Design lessons; every figure modelled |
| `apps/web/src/content/sysdesign-answer-keys.test.ts` | 227 | Recomputes every printed figure from the lesson's own design |
| `apps/web/src/content/lld-curriculum.ts` | 402 | 4 Low-Level Design lessons |
| `apps/web/src/content/lld-answer-keys.test.ts` | 154 | Recomputes every count from the lesson's own model |
| `apps/web/src/content/projects.ts` | 467 | M10: the twelve-part structure, project 1, and the nine not built |
| `apps/web/src/studios/prog/ProgStudio.tsx` | 495 | Lesson / Code / Output / Debugger / Tests |
| `apps/web/src/studios/prog/ProgStudio.css` | 535 | Its layout, including the tablet specificity fix |
| `apps/web/src/studios/prog/Debugger.tsx` | 143 | Current line, variables in scope, and a real call stack per step |
| `apps/web/src/studios/prog/Debugger.css` | 160 | Its styles; the code listing is keyboard-reachable |
| `apps/web/src/studios/prog/ProgExerciseCard.tsx` | 279 | Exercises routed through the shared checker |
| `apps/web/src/studios/prog/ProgExerciseCard.css` | 189 | Its styles |
| `apps/web/src/studios/prog/useProgEngine.ts` | 113 | Owns the Ody worker and its failure path |
| `apps/web/src/studios/prog/engine.worker.ts` | 24 | The worker entry |
| `apps/web/src/studios/eng/EngStudio.tsx` | 463 | Lesson / Console / Repository / Scope |
| `apps/web/src/studios/eng/EngStudio.css` | 472 | Its layout |
| `apps/web/src/studios/sysdesign/SysStudio.tsx` | 489 | Lesson / Design / Analysis / Assumptions |
| `apps/web/src/studios/sysdesign/SysStudio.css` | 513 | Its layout |
| `apps/web/src/studios/lld/LldStudio.tsx` | 429 | Lesson / Model / Code / Findings |
| `apps/web/src/studios/lld/LldStudio.css` | 412 | Its layout |
| `apps/web/src/studios/projects/ProjectStudio.tsx` | 504 | The project lab: brief, build, journal, debug, change, review |
| `apps/web/src/studios/projects/ProjectStudio.css` | 408 | Its layout |
| `apps/web/src/app/Dashboard.tsx` | 200 | Progress across studios, keeping verified and self-marked apart |
| `apps/web/src/app/Dashboard.css` | 176 | Its styles |
| `apps/web/src/app/curricula.ts` | 55 | Every curriculum in one place, for the dashboard. Lazily loaded |
| `e2e/prog.spec.ts` | 225 | The Programming studio end to end |
| `e2e/studios.spec.ts` | 228 | Engineering Practice, System Design and LLD end to end |
| `e2e/projects.spec.ts` | 182 | The project lab, including the journal's reveal ordering |
| `e2e/dashboard.spec.ts` | 81 | The dashboard and the data controls |
| `docs/DEPLOYMENT.md` | 170 | Running and self-hosting, and what is deliberately absent |
| `docs/validation/14-master-execution-register.md` | 171 | The execution register for this programme, now with its third checkpoint |
| `docs/validation/15-security-and-production-readiness.md` | 187 | The security review, with findings and gaps named |
| `docs/validation/16-first-release-status.md` | 114 | What exists, what it does, and what it is not |
| `e2e/tsconfig.json` | 20 | The browser suite was typechecked by nothing: the root tsconfig is a solution file and e2e/ was in none of its eight projects. This project is now part of npm run check, so CI runs it too |
| `e2e/globals.d.ts` | 16 | The two Node surfaces the suite actually reads - process.env.CI and fs/promises readFile - declared locally rather than by adding a dependency to typecheck two lines |
| `e2e/actions.ts` | 143 | The hardened activation helper: a bounded click with a keyboard fallback, and the evidence for why, written where the next person to hit it will read it |
| `e2e/join-fix.spec.ts` | 197 | `sql-07-join-fix` driven end to end against the real engine - 11 tests x 3 viewports, one per `J2` step plus the honesty cases |
| `e2e/join-lesson.spec.ts` | 149 | `sql-06-join` driven end to end - 7 tests x 3 viewports |
| `e2e/accessibility.spec.ts` | 700 | The `axe-core` audit: every surface, every state, both themes, all seven lessons |
| `scripts/lint-test-timeouts.mjs` | 62 | Fails the build if any assertion asks for more time than its test has. Negative-tested with a planted 900 s assertion |
| `docs/validation/07-accessibility-audit.md` | 266 | The WCAG 2.1 AA audit: tool and version, every surface scanned, four real defects with root causes, and what remains outside automated verification |
| `docs/validation/10-accessible-equivalent-limitation.md` | 221 | `AC-MVP-24` clause (ii) in full, the two known concerns, and now the screen-reader session procedure ready to run |
| `docs/validation/11-j2-step6-and-test-reliability.md` | 446 | This task: how `J2` step 6 was closed, the `J1` step 7 gap, and the flake investigation with its measurements |
| `docs/validation/09-dsa-transition-readiness.md` | 162 | Data Structures Studio readiness - **planning only**. No DSA artefact of any kind exists |
| `docs/validation/06-actions-node24-upgrade.md` | 84 | The Actions upgrade, written out and **not applied**. Excluded from every commit group by design |
| `docs/validation/08-uncommitted-change-set.md` | 4838 | This document, generated from the live working tree |
| `docs/decisions/G-C-DISCLOSED-EXCEPTION.md` | 75 | Decision `D-024`: the one owner-approved exception to `G-C`, its seven verified conditions, and the argument against it |
| `docs/decisions/Q-G1-OWNER-DECISION.md` | 154 | The A/B/C analysis the `Q-G1` decision came from |
| `docs/decisions/AC-MVP-24-OWNER-DECISION.md` | 149 | The analysis the `AC-MVP-24` decision came from |
| `docs/decisions/OWNER-DECISIONS-PENDING-2026-12-05.md` | 175 | The decision package as it was put to the owner. Superseded in substance by `D-023`-`D-025`; kept as the record of what was asked |
| `docs/content/REVIEWER-HANDOUT.md` | 137 | The `H-6` reviewer's copy, below a maintainer divider. Leakage-checked |
| `docs/validation/17-full-verification-2026-12-06b.md` | 178 | Every command of the final verification and its real result, the two failed runs, and the memory measurements that explained them |
| `docs/validation/18-external-validation-register.md` | 55 | The five person-dependent gates in one place: participant required, instrument ready, **all five `NOT STARTED`** |

---

## Proposed commit groups

**Nothing here has been committed, staged or pushed.** This is the proposal, awaiting the owner's
authorisation. Unlike the reading groups above, **every path appears exactly once**: the partition
was generated from `git status --porcelain -uall` and checked - 163 paths in, 163 out, no path in
two commits and none left over.

| Commit | Subject | Paths |
|---|---|---|
| **C1** | `feat(sql): the JOIN curriculum and the dataset one of its steps needs` | 7 |
| **C2** | `fix(sql): point a fault at the character PostgreSQL named, never at a guess` | 2 |
| **C3** | `fix(a11y): the defects the WCAG audit found, and the audit itself` | 7 |
| **C4** | `feat(core): make the exercise type generic, and render emphasis as elements` | 7 |
| **C5** | `feat(dsa): the Data Structures Studio, with a reversible step timeline` | 32 |
| **C6** | `feat(studios): programming, engineering practice, system design, low-level design` | 51 |
| **C7** | `feat(app): the project lab, the progress dashboard, and code splitting` | 18 |
| **C8** | `test: suite infrastructure, the worker cap, and a lint for timeouts` | 12 |
| **C9** | `docs: the records, the decisions, and the external-validation packages` | 26 |
| **EXCLUDED** | `(not committed)` | 1 |
| | **Total** | **163** |

### C1 - `feat(sql): the JOIN curriculum and the dataset one of its steps needs`

`Q-G1` option A and `J2` step 6. `sql-06-join` closed steps 1-5; step 6 asks the learner to repair a wrong join condition and watch the fan-out disappear, which `departments` and `employees` cannot show. The 13,611-row `budgets` table exists for that one step.

| | Path |
|---|---|
| mod | `apps/web/src/content/answer-keys.test.ts` |
| mod | `apps/web/src/content/dataset.ts` |
| mod | `apps/web/src/content/sql-curriculum.ts` |
| new | `e2e/join-fix.spec.ts` |
| new | `e2e/join-lesson.spec.ts` |
| mod | `packages/engine-sql/src/dataset.ts` |
| mod | `packages/engine-sql/src/pglite-engine.integration.test.ts` |

### C2 - `fix(sql): point a fault at the character PostgreSQL named, never at a guess`

`J1` step 7. The 1-based offset was already on `SqlFault` and was being dropped. Nothing is re-parsed and no position is inferred: with no reported position there is **no caret**, which has its own test.

| | Path |
|---|---|
| mod | `apps/web/src/studios/sql/ResultsPanel.tsx` |
| mod | `apps/web/src/studios/sql/SqlStudio.tsx` |

### C3 - `fix(a11y): the defects the WCAG audit found, and the audit itself`

Four real defects: labels hidden from the accessibility tree by `display:none`, a planned studio dimmed by `opacity` below the contrast floor, a scrollable region unreachable by keyboard, and an unnamed panel. Plus the audit that found them, now covering **228 scans per run** including the progress dashboard in three states.

| | Path |
|---|---|
| mod | `apps/web/src/app/Shell.css` |
| mod | `apps/web/src/app/StudioIndex.css` |
| mod | `apps/web/src/studios/sql/ResultsPanel.css` |
| new | `docs/validation/07-accessibility-audit.md` |
| new | `docs/validation/10-accessible-equivalent-limitation.md` |
| new | `e2e/accessibility.spec.ts` |
| mod | `packages/ui/src/Panel.tsx` |

### C4 - `feat(core): make the exercise type generic, and render emphasis as elements`

`Lesson`/`Unit`/`Curriculum` become generic in the exercise type so a studio can add a kind without dead branches in the others (`ADR-0015` decision 5). `RichText` renders `**bold**` and backticked code as React elements with **no `innerHTML`** - fixing a defect that had been printing literal asterisks since SQL Studio shipped. `ProgressStore.clear()` also drops the crumb, so a deliberate deletion is not reported back as *lost*.

| | Path |
|---|---|
| new | `apps/web/src/learning/RichText.test.ts` |
| new | `apps/web/src/learning/RichText.tsx` |
| mod | `apps/web/src/studios/sql/LessonPanel.tsx` |
| mod | `packages/contracts/src/curriculum.ts` |
| mod | `packages/curriculum/src/check.ts` |
| mod | `packages/curriculum/src/index.ts` |
| mod | `packages/progress/src/store.ts` |

### C5 - `feat(dsa): the Data Structures Studio, with a reversible step timeline`

`dsa-ref@1`: instrumented array, linked list and BST. Counters are incremented **at the comparison site**, so a count is residue of work rather than an estimate; invariants are checked after every step, which is how a *silent wrong* becomes visible. `ADR-0015` was written before any of this code.

| | Path |
|---|---|
| new | `apps/web/src/content/dsa-answer-keys.test.ts` |
| new | `apps/web/src/content/dsa-curriculum.ts` |
| new | `apps/web/src/studios/dsa/DsaExerciseCard.css` |
| new | `apps/web/src/studios/dsa/DsaExerciseCard.tsx` |
| new | `apps/web/src/studios/dsa/DsaStudio.css` |
| new | `apps/web/src/studios/dsa/DsaStudio.tsx` |
| new | `apps/web/src/studios/dsa/OpsEditor.css` |
| new | `apps/web/src/studios/dsa/OpsEditor.tsx` |
| new | `apps/web/src/studios/dsa/StructureView.css` |
| new | `apps/web/src/studios/dsa/StructureView.tsx` |
| new | `apps/web/src/studios/dsa/WorkspacePanels.css` |
| new | `apps/web/src/studios/dsa/WorkspacePanels.tsx` |
| new | `apps/web/src/studios/dsa/engine.worker.ts` |
| new | `apps/web/src/studios/dsa/useDsaEngine.ts` |
| new | `docs/decisions/ADR-0015-dsa-execution-and-provenance.md` |
| new | `docs/validation/09-dsa-transition-readiness.md` |
| new | `docs/validation/12-dsa-studio-build.md` |
| new | `e2e/dsa.spec.ts` |
| new | `packages/engine-dsa/package.json` |
| new | `packages/engine-dsa/src/dsa-engine.integration.test.ts` |
| new | `packages/engine-dsa/src/engine.ts` |
| new | `packages/engine-dsa/src/index.ts` |
| new | `packages/engine-dsa/src/invariants.ts` |
| new | `packages/engine-dsa/src/program.ts` |
| new | `packages/engine-dsa/src/recorder.ts` |
| new | `packages/engine-dsa/src/structures/array.ts` |
| new | `packages/engine-dsa/src/structures/list.ts` |
| new | `packages/engine-dsa/src/structures/tree.ts` |
| new | `packages/engine-dsa/src/types.ts` |
| new | `packages/engine-dsa/src/verify.ts` |
| new | `packages/engine-dsa/src/worker-protocol.ts` |
| new | `packages/engine-dsa/tsconfig.json` |

### C6 - `feat(studios): programming, engineering practice, system design, low-level design`

Four studios with four genuinely different execution models - a tree-walking interpreter for Ody (**not** Python, and a test asserts the word appears nowhere), a Git object model with real three-way merges, a stated queueing model whose every figure is `modelled`, and a design checker with no score. The conformance suite asserts they share no prose, no id prefixes and no exercise vocabulary.

| | Path |
|---|---|
| new | `apps/web/src/content/eng-answer-keys.test.ts` |
| new | `apps/web/src/content/eng-curriculum.ts` |
| new | `apps/web/src/content/lld-answer-keys.test.ts` |
| new | `apps/web/src/content/lld-curriculum.ts` |
| new | `apps/web/src/content/prog-answer-keys.test.ts` |
| new | `apps/web/src/content/prog-curriculum.ts` |
| new | `apps/web/src/content/sysdesign-answer-keys.test.ts` |
| new | `apps/web/src/content/sysdesign-curriculum.ts` |
| new | `apps/web/src/studios/eng/EngStudio.css` |
| new | `apps/web/src/studios/eng/EngStudio.tsx` |
| new | `apps/web/src/studios/lld/LldStudio.css` |
| new | `apps/web/src/studios/lld/LldStudio.tsx` |
| new | `apps/web/src/studios/prog/Debugger.css` |
| new | `apps/web/src/studios/prog/Debugger.tsx` |
| new | `apps/web/src/studios/prog/ProgExerciseCard.css` |
| new | `apps/web/src/studios/prog/ProgExerciseCard.tsx` |
| new | `apps/web/src/studios/prog/ProgStudio.css` |
| new | `apps/web/src/studios/prog/ProgStudio.tsx` |
| new | `apps/web/src/studios/prog/engine.worker.ts` |
| new | `apps/web/src/studios/prog/useProgEngine.ts` |
| new | `apps/web/src/studios/sysdesign/SysStudio.css` |
| new | `apps/web/src/studios/sysdesign/SysStudio.tsx` |
| new | `e2e/prog.spec.ts` |
| new | `e2e/studios.spec.ts` |
| new | `packages/engine-git/package.json` |
| new | `packages/engine-git/src/index.ts` |
| new | `packages/engine-git/src/repo.test.ts` |
| new | `packages/engine-git/src/repo.ts` |
| new | `packages/engine-git/src/session.ts` |
| new | `packages/engine-git/tsconfig.json` |
| new | `packages/engine-lld/package.json` |
| new | `packages/engine-lld/src/design.test.ts` |
| new | `packages/engine-lld/src/design.ts` |
| new | `packages/engine-lld/src/index.ts` |
| new | `packages/engine-lld/tsconfig.json` |
| new | `packages/engine-prog/package.json` |
| new | `packages/engine-prog/src/ast.ts` |
| new | `packages/engine-prog/src/harness.ts` |
| new | `packages/engine-prog/src/index.ts` |
| new | `packages/engine-prog/src/interpreter.test.ts` |
| new | `packages/engine-prog/src/interpreter.ts` |
| new | `packages/engine-prog/src/lexer.ts` |
| new | `packages/engine-prog/src/parser.ts` |
| new | `packages/engine-prog/src/values.ts` |
| new | `packages/engine-prog/src/worker-protocol.ts` |
| new | `packages/engine-prog/tsconfig.json` |
| new | `packages/engine-sysdesign/package.json` |
| new | `packages/engine-sysdesign/src/index.ts` |
| new | `packages/engine-sysdesign/src/model.test.ts` |
| new | `packages/engine-sysdesign/src/model.ts` |
| new | `packages/engine-sysdesign/tsconfig.json` |

### C7 - `feat(app): the project lab, the progress dashboard, and code splitting`

Every studio, the project lab and the dashboard are `React.lazy` chunks, with a boundary for a chunk that fails to download. Initial JS is **74.0 KiB** gzip with six studios, against 101.5 KiB when there was one. The dashboard keeps **verified** and **self-marked** work apart rather than adding them up.

| | Path |
|---|---|
| mod | `apps/web/package.json` |
| mod | `apps/web/src/App.tsx` |
| new | `apps/web/src/app/Dashboard.css` |
| new | `apps/web/src/app/Dashboard.tsx` |
| mod | `apps/web/src/app/Shell.tsx` |
| new | `apps/web/src/app/StudioBoundary.tsx` |
| new | `apps/web/src/app/curricula.ts` |
| new | `apps/web/src/content/projects.ts` |
| new | `apps/web/src/learning/conformance.test.ts` |
| new | `apps/web/src/studios/projects/ProjectStudio.css` |
| new | `apps/web/src/studios/projects/ProjectStudio.tsx` |
| mod | `apps/web/src/studios/registry.ts` |
| mod | `apps/web/tsconfig.json` |
| new | `e2e/dashboard.spec.ts` |
| new | `e2e/projects.spec.ts` |
| mod | `package-lock.json` |
| mod | `package.json` |
| mod | `tsconfig.json` |

### C8 - `test: suite infrastructure, the worker cap, and a lint for timeouts`

`timeout: 150_000` so a 120 s engine budget is reachable, with `lint-test-timeouts.mjs` failing the build if an assertion ever asks for longer. **`workers: 4`**, from a measured free-memory floor of 1 MB at eight (`D-040`). `retries` is still unset and nothing is quarantined.

| | Path |
|---|---|
| mod | `.github/workflows/check.yml` |
| new | `docs/validation/11-j2-step6-and-test-reliability.md` |
| mod | `e2e/acceptance.spec.ts` |
| new | `e2e/actions.ts` |
| mod | `e2e/execution.spec.ts` |
| new | `e2e/globals.d.ts` |
| mod | `e2e/learning.spec.ts` |
| mod | `e2e/reliability.spec.ts` |
| mod | `e2e/studio.spec.ts` |
| new | `e2e/tsconfig.json` |
| mod | `playwright.config.ts` |
| new | `scripts/lint-test-timeouts.mjs` |

### C9 - `docs: the records, the decisions, and the external-validation packages`

Every record regenerated from the live tree rather than written from memory, including the corrections: a phase table that read *'Phase 1 - not started'* after `docs/phase1/` existed, an index that claimed every path sat in exactly one group when four did not, and a backup record that had never mentioned the snapshot store whose checksum files turned out to be unverifiable.

| | Path |
|---|---|
| mod | `README.md` |
| mod | `docs/BACKUP.md` |
| new | `docs/DEPLOYMENT.md` |
| mod | `docs/content/AUTHORING-GUIDE.md` |
| mod | `docs/content/G-E-REVIEW-SESSION.md` |
| new | `docs/content/REVIEWER-HANDOUT.md` |
| mod | `docs/content/sql-review-pack.md` |
| new | `docs/decisions/AC-MVP-24-OWNER-DECISION.md` |
| mod | `docs/decisions/CORRECTIONS-2026-12-04.md` |
| mod | `docs/decisions/DECISION-LOG.md` |
| new | `docs/decisions/G-C-DISCLOSED-EXCEPTION.md` |
| new | `docs/decisions/OWNER-DECISION-REGISTER.md` |
| new | `docs/decisions/OWNER-DECISIONS-PENDING-2026-12-05.md` |
| new | `docs/decisions/Q-G1-OWNER-DECISION.md` |
| mod | `docs/phase0.5/15-professional-first-release-standard.md` |
| mod | `docs/validation/02-sql-studio-acceptance-matrix.md` |
| mod | `docs/validation/03-ci-change-set.md` |
| mod | `docs/validation/04-mid-range-device-procedure.md` |
| mod | `docs/validation/05-consolidated-acceptance-matrix.md` |
| new | `docs/validation/08-uncommitted-change-set.md` |
| new | `docs/validation/13-full-verification-2026-12-06.md` |
| new | `docs/validation/14-master-execution-register.md` |
| new | `docs/validation/15-security-and-production-readiness.md` |
| new | `docs/validation/16-first-release-status.md` |
| new | `docs/validation/17-full-verification-2026-12-06b.md` |
| new | `docs/validation/18-external-validation-register.md` |

### EXCLUDED - `(not committed)`

Carried forward from the earlier record: the Actions Node 24 upgrade is **written out and not applied**, and its document is deliberately in no commit group. Nothing is broken - GitHub already forces Node 24. Committing the note invites someone to apply it without the owner deciding to.

| | Path |
|---|---|
| new | `docs/validation/06-actions-node24-upgrade.md` |

**Order matters once**: `C4` changes the shared contracts that `C5`, `C6` and `C7` depend on,
so it precedes them. The rest are independent.


---

## Group J — The completion sprint, grouped for commit

| | |
|---|---|
| **Generated** | 2026-12-06, by `git status --porcelain`, classified by path. Every changed path in the working tree appears in exactly one group below, and the groups are the proposed commits |
| **Counting** | `git status --porcelain` reports an untracked *directory* as one path, so the counts below are paths as Git reports them. Counted file by file with `-uall` the working tree holds **225** changed paths — 64 modified, 161 new, 0 deleted |
| **Order** | As listed. Each group builds and tests on its own except where noted: groups 1 and 2 are the packages the rest import, group 5 carries the gate that proves the others, and group 7 is documentation that references all of them |
| **Authorisation** | **Not committed. Not staged. Not pushed.** This grouping is a proposal and waits on the owner's explicit authorisation |
| **Superseded** | **The current path lists are in [`22-publication-plan.md`](22-publication-plan.md) §3**, regenerated on 2026-12-06 after the documentation audit. The tree has grown from 225 paths to **237** — the release artefacts, `SECURITY.md`, `KNOWN-LIMITATIONS.md`, records `22`–`24`, and `browserStore.test.ts`. The group **names and order are unchanged**; the counts below are the earlier snapshot and are kept as the record of what was proposed first, not as today's list |

Why these seven and not one: a single commit of 225 paths cannot be reviewed, reverted in part,
or bisected. Why not more: a commit that does not build on its own is not a commit anyone can
bisect either, and splitting an engine from the content that measures against it produces exactly
that.


### 1 · Engines and contracts — 19 path(s)

```
mod  packages/contracts/src/curriculum.ts
mod  packages/curriculum/src/check.ts
mod  packages/curriculum/src/index.ts
new  packages/engine-dsa/
new  packages/engine-git/
new  packages/engine-http/
new  packages/engine-lld/
new  packages/engine-prog/
mod  packages/engine-sql/package.json
mod  packages/engine-sql/src/dataset.ts
mod  packages/engine-sql/src/decompose.test.ts
mod  packages/engine-sql/src/decompose.ts
mod  packages/engine-sql/src/index.ts
new  packages/engine-sql/src/library.integration.test.ts
new  packages/engine-sql/src/library.ts
mod  packages/engine-sql/src/pglite-engine.integration.test.ts
mod  packages/engine-sql/src/pglite-engine.ts
mod  packages/engine-sql/src/verify.ts
new  packages/engine-sysdesign/
```

### 2 · Local storage: validation at every read boundary — 9 path(s)

```
mod  packages/persistence/src/index.ts
new  packages/persistence/src/local.test.ts
new  packages/persistence/src/local.ts
mod  packages/progress/package.json
mod  packages/progress/src/index.ts
mod  packages/progress/src/store.ts
new  packages/progress/src/validate.test.ts
new  packages/progress/src/validate.ts
mod  packages/progress/tsconfig.json
```

### 3 · Curriculum and project content — 18 path(s)

```
mod  apps/web/src/content/answer-keys.test.ts
mod  apps/web/src/content/dataset.ts
new  apps/web/src/content/dsa-answer-keys.test.ts
new  apps/web/src/content/dsa-curriculum.ts
new  apps/web/src/content/eng-answer-keys.test.ts
new  apps/web/src/content/eng-curriculum.ts
new  apps/web/src/content/lld-answer-keys.test.ts
new  apps/web/src/content/lld-curriculum.ts
new  apps/web/src/content/prog-answer-keys.test.ts
new  apps/web/src/content/prog-curriculum.ts
new  apps/web/src/content/project-answer-keys.test.ts
new  apps/web/src/content/project-api.ts
new  apps/web/src/content/project-library.ts
new  apps/web/src/content/project-types.ts
new  apps/web/src/content/projects.ts
mod  apps/web/src/content/sql-curriculum.ts
new  apps/web/src/content/sysdesign-answer-keys.test.ts
new  apps/web/src/content/sysdesign-curriculum.ts
```

### 4 · The six studios and the app shell — 36 path(s)

```
mod  apps/web/index.html
mod  apps/web/src/App.tsx
mod  apps/web/src/app/app.css
new  apps/web/src/app/AppBoundary.test.tsx
new  apps/web/src/app/AppBoundary.tsx
new  apps/web/src/app/curricula.ts
new  apps/web/src/app/Dashboard.css
new  apps/web/src/app/Dashboard.tsx
new  apps/web/src/app/diagnostics.ts
new  apps/web/src/app/learnerData.test.ts
new  apps/web/src/app/learnerData.ts
new  apps/web/src/app/programStore.ts
mod  apps/web/src/app/Shell.css
mod  apps/web/src/app/Shell.tsx
new  apps/web/src/app/StudioBoundary.tsx
mod  apps/web/src/app/StudioIndex.css
new  apps/web/src/learning/
mod  apps/web/src/main.tsx
new  apps/web/src/studios/dsa/
new  apps/web/src/studios/eng/
new  apps/web/src/studios/lld/
new  apps/web/src/studios/prog/
new  apps/web/src/studios/projects/
mod  apps/web/src/studios/registry.ts
mod  apps/web/src/studios/sql/engine/loader.ts
new  apps/web/src/studios/sql/engineHost.ts
mod  apps/web/src/studios/sql/ExecutionSpine.css
mod  apps/web/src/studios/sql/ExecutionSpine.tsx
mod  apps/web/src/studios/sql/LessonPanel.tsx
mod  apps/web/src/studios/sql/ResultsPanel.css
mod  apps/web/src/studios/sql/ResultsPanel.tsx
new  apps/web/src/studios/sql/spine-change.test.ts
mod  apps/web/src/studios/sql/SqlStudio.tsx
mod  apps/web/src/studios/sql/useEngine.ts
new  apps/web/src/studios/sysdesign/
mod  packages/ui/src/Panel.tsx
```

### 5 · Build, tooling and CI — 16 path(s)

```
mod  .github/workflows/check.yml
new  .github/workflows/pages.yml
new  .github/workflows/supply-chain.yml
mod  apps/web/package.json
mod  apps/web/tsconfig.json
mod  apps/web/vite.config.ts
mod  package-lock.json
mod  package.json
mod  playwright.config.ts
mod  scripts/check-budget.mjs
new  scripts/check-deps.mjs
new  scripts/lint-test-timeouts.mjs
new  scripts/review-notes.mjs
mod  tsconfig.json
mod  vitest.config.ts
new  vitest.setup.ts
```

### 6 · Browser tests — 20 path(s)

```
mod  e2e/acceptance.spec.ts
new  e2e/accessibility.spec.ts
new  e2e/actions.ts
new  e2e/boot.spec.ts
new  e2e/dashboard.spec.ts
new  e2e/dsa.spec.ts
mod  e2e/execution.spec.ts
new  e2e/globals.d.ts
new  e2e/integration.spec.ts
new  e2e/join-fix.spec.ts
new  e2e/join-lesson.spec.ts
mod  e2e/learning.spec.ts
new  e2e/lifecycle.spec.ts
new  e2e/prog.spec.ts
new  e2e/projects.spec.ts
mod  e2e/reliability.spec.ts
new  e2e/storage-corruption.spec.ts
mod  e2e/studio.spec.ts
new  e2e/studios.spec.ts
new  e2e/tsconfig.json
```

### 7 · Documentation, decisions and validation records — 40 path(s)

```
mod  docs/BACKUP.md
mod  docs/content/AUTHORING-GUIDE.md
mod  docs/content/G-E-REVIEW-SESSION.md
new  docs/content/review-notes.md
new  docs/content/REVIEWER-HANDOUT.md
mod  docs/content/sql-review-pack.md
new  docs/decisions/AC-MVP-24-OWNER-DECISION.md
new  docs/decisions/ADR-0015-dsa-execution-and-provenance.md
mod  docs/decisions/CORRECTIONS-2026-12-04.md
mod  docs/decisions/DECISION-LOG.md
new  docs/decisions/G-C-DISCLOSED-EXCEPTION.md
new  docs/decisions/OWNER-DECISION-REGISTER.md
new  docs/decisions/OWNER-DECISIONS-PENDING-2026-12-05.md
new  docs/decisions/Q-G1-OWNER-DECISION.md
new  docs/DEPENDENCIES.md
new  docs/DEPLOYMENT.md
mod  docs/phase0.5/15-professional-first-release-standard.md
new  docs/PRIVACY.md
mod  docs/README.md
mod  docs/validation/02-sql-studio-acceptance-matrix.md
mod  docs/validation/03-ci-change-set.md
mod  docs/validation/04-mid-range-device-procedure.md
mod  docs/validation/05-consolidated-acceptance-matrix.md
new  docs/validation/06-actions-node24-upgrade.md
new  docs/validation/07-accessibility-audit.md
new  docs/validation/08-uncommitted-change-set.md
new  docs/validation/09-dsa-transition-readiness.md
new  docs/validation/10-accessible-equivalent-limitation.md
new  docs/validation/11-j2-step6-and-test-reliability.md
new  docs/validation/12-dsa-studio-build.md
new  docs/validation/13-full-verification-2026-12-06.md
new  docs/validation/14-master-execution-register.md
new  docs/validation/15-security-and-production-readiness.md
new  docs/validation/16-first-release-status.md
new  docs/validation/17-full-verification-2026-12-06b.md
new  docs/validation/18-external-validation-register.md
new  docs/validation/19-curriculum-coverage-matrix.md
new  docs/validation/20-external-validation-execution-pack.md
new  docs/validation/21-completion-sprint-2026-12-06.md
mod  README.md
```


### What must be true before any of this is committed

1. `npm run check` green — the gate, not a subset.
2. The full Playwright suite green **twice**, against the production build.
3. `docs/content/H-6-SEALED-planted-errors.md` still untracked and still ignored. Verify with
   `git check-ignore -v docs/content/H-6-SEALED-planted-errors.md`, which must name `.gitignore:14`,
   and with `git ls-files --error-unmatch` on that path, which must **fail**.
4. No `test-results/`, `playwright-report/`, `dist/`, `dist-types/` or `node_modules/` path in the
   staged set.
5. Nothing containing a credential, a token, an environment file or a machine-specific path.
