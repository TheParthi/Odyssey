import type { Curriculum, Lesson, Unit } from '@odyssey/contracts';
import { curated } from '@odyssey/provenance';

/**
 * The SQL curriculum. Everything here is `curated` — a human wrote it — and none of it has
 * been reviewed yet, which Q-G9 makes a release gate and which the interface states on the
 * page rather than hiding in a tracker.
 *
 * An important constraint shaped these exercises: **no engine has run.** So every exercise
 * Odyssey marks by itself asks about something knowable from curated evidence — the dataset
 * manifest, or the definition of the operator. Anything whose answer depends on what a real
 * engine actually did is a `write-query` exercise, and Odyssey says it cannot mark it yet
 * instead of checking the learner's text against an answer key.
 */
const AUTHOR = curated(null, 'docs/content/sql', null) as Extract<
  ReturnType<typeof curated<null>>,
  { provenance: 'curated' }
>;

const MANIFEST = 'staffing-v2 manifest';

/**
 * Where a number in this file came from.
 *
 * `MEASURED` means it was obtained by running the query against PGlite 0.6.1 over
 * `staffing-v2.seed.5` on 5 December 2026, and it is re-verified on every test run by
 * `apps/web/src/content/answer-keys.test.ts` — which executes the real engine. If the seed
 * changes and a key drifts, that test fails rather than the learner being marked against a
 * stale number.
 */
const MEASURED = 'measured against pglite@0.6.1 over staffing-v2.seed.5';

const selecting: Lesson = {
  id: 'sql-01-select',
  title: 'Choosing columns',
  objective: 'Ask a database for specific columns, and know what comes back.',
  provenance: AUTHOR,
  starter: 'select name, salary\nfrom employees',
  blocks: [
    { kind: 'prose', body: 'A query names the table you want rows from and the columns you want out of them. SELECT lists the columns; FROM names the table.' },
    { kind: 'example', body: 'select name, salary\nfrom employees' },
    { kind: 'prose', body: 'That asks for two columns from every row in employees. The order you list the columns is the order they come back in — the database does not rearrange them for you.' },
    { kind: 'caution', body: 'SELECT * asks for every column. It is convenient while exploring and a liability in anything you keep: the result changes shape whenever someone adds a column to the table, and your code is expected to cope.' },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'sql-01-x1',
      prompt: 'How many rows does `select name, salary from employees` return?',
      options: [
        { id: 'a', label: 'One row — the first employee' },
        { id: 'b', label: 'Every row in employees' },
        { id: 'c', label: 'Two rows — one per column named' },
      ],
      correctId: 'b',
      wrongFeedback: {
        a: 'No. Without a WHERE clause nothing is excluded, so the row count is the table’s row count.',
        c: 'The column list controls the width of the result, not its height. Two columns, every row.',
      },
      hints: ['The SELECT list and the number of rows are two different things.'],
      explanation:
        'SELECT chooses columns; it never chooses rows. Narrowing rows is what WHERE is for, and that is the next lesson.',
    },
    {
      kind: 'predict',
      id: 'sql-01-x2',
      prompt: 'According to the dataset manifest, how many rows are in `employees`?',
      unit: 'rows',
      expected: curated(22685, MANIFEST),
      tolerance: 0,
      hints: ['The schema panel on the right states it.', 'Look at the number beside the table name.'],
      explanation:
        'That figure is `curated` — it is what the manifest claims, not what an engine counted on your machine. When a real engine runs, its own count appears beside this one, and a disagreement between the two becomes visible instead of being averaged away.',
    },
  ],
};

const filtering: Lesson = {
  id: 'sql-02-where',
  title: 'Filtering rows',
  objective: 'Keep only the rows you want, and understand why the step you imagined may not exist.',
  provenance: AUTHOR,
  starter: 'select name, salary\nfrom employees\nwhere salary > 50000',
  blocks: [
    { kind: 'prose', body: 'A WHERE clause describes which rows you want. You write it as a condition, and the database keeps the rows the condition is true for.' },
    { kind: 'prose', body: 'It is tempting to picture this as two steps: first the database collects all 22,685 employees, then it throws away the ones earning too little. That picture is useful, and it is also not what happens.' },
    { kind: 'caution', body: 'PostgreSQL usually applies the condition while it is reading the table, so the 22,685-row stage never exists as a separate step. Odyssey will refuse to draw that stage, and tell you why.' },
    { kind: 'prose', body: 'That refusal is the point of this unit. A tool that drew the stage anyway would be teaching you a model of the database that the database does not share.' },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'sql-02-x1',
      prompt: 'Odyssey refuses to draw the "22,685 rows read" stage. Why?',
      options: [
        { id: 'a', label: 'The query was too slow to measure' },
        { id: 'b', label: 'No plan node reported producing 22,685 rows, so that stage never existed' },
        { id: 'c', label: 'Odyssey only draws the final result' },
      ],
      correctId: 'b',
      wrongFeedback: {
        a: 'Speed has nothing to do with it. The refusal is about evidence, not duration.',
        c: 'Odyssey draws every stage it has evidence for. This one it has no evidence for.',
      },
      hints: ['The rule is about matching a row count to a node in the engine’s own plan.'],
      explanation:
        'The rule is simple and strict: a stage may be shown only if some node in the engine’s plan reports that exact number of actual rows. Filter pushdown means no such node exists here, so the stage is marked as a gap.',
    },
    {
      kind: 'write-query',
      id: 'sql-02-x2',
      prompt: 'Write a query returning the name and salary of everyone earning more than 90,000.',
      goal: 'name and salary for employees with salary above 90000',
      starter: 'select name, salary\nfrom employees\nwhere ',
      expectedColumns: ['name', 'salary'],
      expectedRowCount: curated(10562, MEASURED),
      referenceSql: 'select name, salary from employees where salary > 90000',
      hints: ['Change only the number in the condition.', 'The comparison operator you want is `>`.'],
      explanation:
        'There is more than one correct query here, which is why Odyssey does not mark this by matching text. It runs your query and its own reference query against the same database and compares the rows that come back, so a different route to the right answer still passes.',
    },
  ],
};

const ordering: Lesson = {
  id: 'sql-03-order-limit',
  title: 'Ordering and limiting',
  objective: 'Control the order rows come back in, and cap how many you get.',
  provenance: AUTHOR,
  starter: 'select name, salary\nfrom employees\norder by salary desc\nlimit 10',
  blocks: [
    { kind: 'prose', body: 'Without ORDER BY, a database may return rows in any order it likes, and that order can change between runs. If order matters to you, you have to ask for it.' },
    { kind: 'example', body: 'select name, salary\nfrom employees\norder by salary desc\nlimit 10' },
    { kind: 'prose', body: 'LIMIT caps the number of rows. Written together, these two give you "the top ten by salary" — and the LIMIT is applied after the ordering, not before, which is what makes the answer mean anything.' },
    { kind: 'caution', body: 'LIMIT without ORDER BY gives you ten arbitrary rows, not ten interesting ones. It is a common way to produce a result that looks right and is not reproducible.' },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'sql-03-x1',
      prompt: 'At most how many rows can `limit 10` return?',
      unit: 'rows',
      expected: curated(10, 'the definition of the LIMIT clause'),
      tolerance: 0,
      hints: ['This one is true by definition, not by measurement.'],
      explanation:
        'At most ten — fewer if the query matched fewer. This is one of the rare numbers Odyssey can assert without running anything, because it follows from the operator’s definition rather than from data.',
    },
    {
      kind: 'choice',
      id: 'sql-03-x2',
      prompt: 'Which runs first: ORDER BY, or LIMIT?',
      options: [
        { id: 'a', label: 'LIMIT first, then ORDER BY sorts those ten' },
        { id: 'b', label: 'ORDER BY first, then LIMIT takes from the top' },
      ],
      correctId: 'b',
      wrongFeedback: {
        a: 'That would sort an arbitrary ten rows. You would get a sorted list of the wrong people.',
      },
      hints: ['Ask what "top ten by salary" would mean if the cap came first.'],
      explanation:
        'Ordering is applied to the whole result, and the limit is taken from the top of it. An engine may still *implement* this without sorting everything — a top-N sort keeps only the ten it needs — but the meaning is as described.',
    },
    {
      kind: 'write-query',
      id: 'sql-03-x3',
      prompt:
        'Write a query returning the five highest-paid employees: their name and salary, highest first.',
      goal: 'the five highest salaries, name and salary, descending',
      starter: 'select name, salary\nfrom employees\norder by ',
      expectedColumns: ['name', 'salary'],
      expectedRowCount: curated(5, MEASURED),
      referenceSql: 'select name, salary from employees order by salary desc limit 5',
      ordered: true,
      hints: [
        'Two clauses are missing: one to sort, one to cap.',
        'Descending is `desc`. The cap goes last.',
      ],
      explanation:
        'Order matters in the answer here, so Odyssey compares your rows in sequence rather than as a set. Five employees share the top salary of 144,000 in this dataset, which means more than one ordering is defensible — the reference query takes whichever five the engine returns, and your query is compared against the same engine on the same data.',
    },
  ],
};

const grouping: Lesson = {
  id: 'sql-04-group',
  title: 'Grouping rows',
  objective: 'Collapse many rows into one per group, and know how many groups to expect.',
  provenance: AUTHOR,
  starter: 'select dept_id, count(*) as headcount\nfrom employees\ngroup by dept_id',
  blocks: [
    { kind: 'prose', body: 'GROUP BY turns many rows into one row per distinct value. An aggregate such as count(*) or avg(salary) then describes each group rather than each row.' },
    { kind: 'example', body: 'select dept_id, count(*) as headcount\nfrom employees\ngroup by dept_id' },
    { kind: 'prose', body: 'The number of rows that come back is the number of distinct groups — not the number of employees. That is the single most useful thing to hold on to about grouping.' },
    { kind: 'caution', body: 'A grouped query can only select the grouping columns and aggregates. Asking for `name` alongside a group of 300 employees has no answer, and the database will say so rather than pick one.' },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'sql-04-x1',
      prompt:
        'There are 4,537 departments. At most how many rows can `group by dept_id` return?',
      unit: 'rows',
      expected: curated(4538, `${MANIFEST}, plus one group for NULL — ${MEASURED}`),
      tolerance: 0,
      hints: [
        'One row per distinct value of `dept_id`.',
        'Some employees have no department. NULL is a distinct value here, and it gets a group of its own.',
      ],
      explanation:
        'Four thousand five hundred and thirty-eight. One group per department, plus one more for the 107 employees whose `dept_id` is NULL — GROUP BY puts all the NULLs together in a single group rather than discarding them. Run it and you will get far fewer than the ceiling: 2,860, because 1,678 departments have nobody in them. A department with no employees produces no group at all, which is not the same as a group whose count is zero.',
    },
    {
      kind: 'explain',
      id: 'sql-04-x2',
      prompt: 'Why can a department exist and still produce no row in that grouped result?',
      modelAnswer:
        'The grouping is over the rows of employees, not over the departments table. A department with no employees has no rows to group, so no group is formed and nothing appears. Getting a zero for it requires joining from departments instead.',
      keyPoints: [
        'grouping is over employee rows, not department rows',
        'no rows means no group, which is not the same as a group of zero',
        'a join from departments is how you would show the empty ones',
      ],
      hints: ['Ask which table the rows being grouped came from.'],
      explanation:
        'This distinction — absent versus zero — is the same one Odyssey makes everywhere else. A missing stage is not a stage with no rows.',
    },
    {
      kind: 'write-query',
      id: 'sql-04-x3',
      prompt:
        'Write a query returning each department id alongside how many employees it has, for departments with more than 100 employees.',
      goal: 'dept_id and a count, restricted to groups larger than 100',
      starter: 'select dept_id, count(*) as headcount\nfrom employees\ngroup by dept_id\n',
      expectedColumns: ['dept_id', 'headcount'],
      expectedRowCount: curated(60, MEASURED),
      referenceSql:
        'select dept_id, count(*) as headcount from employees group by dept_id having count(*) > 100',
      hints: [
        'WHERE filters rows before grouping. You need the clause that filters groups after it.',
        'That clause is HAVING, and it can use `count(*)` where WHERE cannot.',
      ],
      explanation:
        'Sixty departments clear a hundred employees, and the NULL group — 107 employees with no department — is one of the rows that comes back. Putting `count(*) > 100` in a WHERE clause instead fails, and the error PostgreSQL gives you for it is worth reading: aggregates do not exist yet at the point WHERE runs.',
    },
  ],
};

const plans: Lesson = {
  id: 'sql-05-plan',
  title: 'Reading an execution plan',
  objective: 'Read what the engine says it did, and tell that apart from what you assumed.',
  provenance: AUTHOR,
  starter: 'select name, salary\nfrom employees\nwhere salary > 50000',
  blocks: [
    { kind: 'prose', body: 'A query is a description of what you want. A plan is the engine’s account of how it got it. You do not have to ask for one here: Odyssey requests a real `EXPLAIN (ANALYZE)` alongside every run, and the Plan tab below the results is PostgreSQL’s own answer, not a drawing of it.' },
    { kind: 'example', body: 'Seq Scan on employees\n  Filter: (salary > 50000)\n  Rows Removed by Filter: 4303\n  Actual Rows: 18382' },
    { kind: 'prose', body: 'Read that carefully. There is one node, not two. The scan and the filter are the same step, and the only actual row count the engine reports is the number that survived — 18,382.' },
    { kind: 'caution', body: 'The excerpt above is curated — it was written into this lesson rather than captured on your machine. It is the shape of what you will see, and the numbers match what this dataset really produces. The plan in the Plan tab, by contrast, is tagged `real`, because your engine just said it.' },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'sql-05-x1',
      prompt: 'In that plan, which number is the engine’s own measurement of rows produced?',
      options: [
        { id: 'a', label: '4,303 — rows removed by the filter' },
        { id: 'b', label: '18,382 — actual rows' },
        { id: 'c', label: '22,685 — rows in the table' },
      ],
      correctId: 'b',
      wrongFeedback: {
        a: 'That is a count of what the node discarded, not what it produced. Useful, but a different quantity.',
        c: 'That figure is not in the plan at all. It comes from the manifest, and it is the number Odyssey refuses to draw as a stage.',
      },
      hints: ['"Actual" is the word the engine uses for what it measured.'],
      explanation:
        'Actual Rows is the node’s output. Everything Odyssey labels `real` traces back to a number like this one; everything it labels `derived` has to reconcile with one.',
    },
    {
      kind: 'explain',
      id: 'sql-05-x2',
      prompt: 'You could add 18,382 and 4,303 to get 22,685. Why will Odyssey still refuse to draw a 22,685-row stage?',
      modelAnswer:
        'Because arithmetic that happens to reconcile is not evidence that a step occurred. No node reported producing 22,685 rows, so no such step existed in the execution. Odyssey could compute the number, but computing it does not make the stage real, and drawing it would teach a model of the database that the database does not share.',
      keyPoints: [
        'the sum is computable but no node produced it',
        'evidence of a step is a node reporting that output',
        'a plausible number is not the same as a measured one',
      ],
      hints: ['The rule is about what a node reported, not about what the numbers add up to.'],
      explanation:
        'This is the whole product in one exercise. The difference between "we can work it out" and "the engine did it" is the difference between `derived` and `real`, and a stage with neither is a gap.',
    },
  ],
};

/**
 * `Q-G1` option A, approved by the owner on 2026-12-05.
 *
 * This lesson exists because the revised criterion cites `J2` of
 * `docs/phase0/02-personas-and-journeys.md` §2, whose seventh step is *the learner can explain
 * why a join multiplies rows*. No lesson in the curriculum could carry that step, so the
 * criterion named a real gap rather than a wording problem.
 *
 * Every figure below was measured against PGlite 0.6.1 over `staffing-v2.seed.5` and is
 * re-measured by `answer-keys.test.ts` on every test run. Three of them reconcile exactly, and
 * the lesson says so because a learner can check the arithmetic:
 *
 *     22,578 joined + 107 employees with no department = 22,685 employees
 *      2,859 departments represented + 1,678 with nobody = 4,537 departments
 *     22,578 inner-join rows + 1,678 empty departments = 24,256 left-join rows
 *
 * It is also the first lesson whose stage ladder is **shown rather than refused**. The real
 * plan contains `Hash Join · Actual Rows 22578`, so the derived FROM stage reconciles with a
 * node the engine reported, and `S4`'s rule is satisfied instead of fired. Verified live, not
 * assumed: `refusals: []`, `FROM 22,578 derived (reconciledWith "Hash Join: 22578")`,
 * `RESULT 22,578 real`.
 */
const joining: Lesson = {
  id: 'sql-06-join',
  title: 'Joining two tables',
  objective: 'Combine two tables on a key, and notice when the join multiplies rows.',
  provenance: AUTHOR,
  starter: 'select d.name as department, e.name as employee\nfrom departments d\njoin employees e on e.dept_id = d.id',
  blocks: [
    {
      kind: 'prose',
      body: 'So far every query has read one table. `employees` holds a `dept_id`; `departments` holds the `id` it points at. A JOIN is how you read both at once: you name the second table and the condition that connects a row in one to a row in the other.',
    },
    {
      kind: 'example',
      body: 'select d.name as department, e.name as employee\nfrom departments d\njoin employees e on e.dept_id = d.id',
    },
    {
      kind: 'prose',
      body: '`d` and `e` are aliases, and they are not decoration — both tables have a column called `name`, so without them you could not say which one you meant. The ON condition is the rule for pairing rows: an employee row joins the one department row whose `id` equals its `dept_id`.',
    },
    {
      kind: 'prose',
      body: 'Run it. It returns **22,578 rows** — not 4,537, which is how many departments there are. That is the whole lesson. A join does not return one row per department; it returns one row per **pair** that satisfies the condition, and a department with 129 employees contributes 129 rows.',
    },
    {
      kind: 'caution',
      body: 'This is the trap, and it is worth more than any syntax you will learn today. Ask "how many departments have staff?" and reach for `select distinct d.name` over that join: you get **2,859**, a correct answer to that question. Now ask "how many employees are there?" using the same join and you get 22,578 — but there are **22,685** employees. The 107 with no department have no matching row, so the join silently drops them. The query ran. No error appeared. The answer is still wrong.',
    },
    {
      kind: 'prose',
      body: 'A LEFT JOIN keeps every row from the left-hand table whether or not it finds a partner, filling the missing side with NULL. `departments d left join employees e` returns **24,256 rows** — the 22,578 pairs plus one row for each of the **1,678** departments that nobody works in. The numbers reconcile, and you can check them: 2,859 represented plus 1,678 empty is 4,537 departments; 22,578 joined plus 107 unassigned is 22,685 employees.',
    },
    {
      kind: 'prose',
      body: 'Open the Plan tab after running the join. You will see a `Hash Join` node, and its `Actual Rows` is 22,578 — the engine reporting its own output. This is the first lesson where the execution ladder is **drawn** rather than refused: the derived FROM stage has a real node to reconcile with, so Odyssey shows it instead of leaving a gap.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'sql-06-x1',
      prompt:
        'Lock a prediction before you run anything: how many rows does `departments d join employees e on e.dept_id = d.id` return?',
      unit: 'rows',
      expected: curated(22_578, MEASURED),
      tolerance: 0,
      hints: [
        'It is not the number of departments, and it is not quite the number of employees.',
        'Every pair that satisfies the condition is one row. Which employees have no pair?',
      ],
      explanation:
        'One row per matching pair. Every employee with a department contributes exactly one row, so the count is the number of employees that have one: 22,685 minus the 107 with `dept_id is null` is 22,578.',
    },
    {
      kind: 'choice',
      id: 'sql-06-x2',
      prompt: 'Why does that join return more rows than `departments` has?',
      options: [
        { id: 'a', label: 'The join duplicates department rows — one per employee in that department' },
        { id: 'b', label: 'The join is misconfigured; a correct join returns one row per department' },
        { id: 'c', label: 'PostgreSQL adds rows for employees whose department is missing' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'Nothing is misconfigured. One row per department is what a grouped query gives you, not what a join gives you — a join returns pairs, and the department side of a pair repeats as often as it has partners.',
        c: 'The opposite happens: an inner join **drops** the 107 employees with no department. Keeping unmatched rows is what a LEFT JOIN does, and it keeps them on the left-hand side.',
      },
      hints: ['Count the pairs, not the departments.'],
      explanation:
        'The join produces pairs. A department with 129 employees — and the largest one here has exactly 129 — appears in 129 rows, with its name repeated in every one. Nothing is wrong; the result is simply a different shape from the table you started with.',
    },
    {
      kind: 'write-query',
      id: 'sql-06-x3',
      prompt:
        'Write the join from the lesson: each department name as `department` and each employee name as `employee`.',
      goal: 'one row per department-employee pair, with both names',
      starter: 'select d.name as department, e.name as employee\nfrom departments d\n',
      expectedColumns: ['department', 'employee'],
      expectedRowCount: curated(22_578, MEASURED),
      referenceSql:
        'select d.name as department, e.name as employee from departments d join employees e on e.dept_id = d.id',
      hints: [
        'One clause is missing, and it has two parts: the table to join, and the ON condition.',
        'The condition connects `e.dept_id` to `d.id`.',
      ],
      explanation:
        'Your query and the reference query are both executed against the same engine and the same data, and the result sets are compared — so a join written the other way round, `employees e join departments d`, passes too. It should: the pairs are the same pairs.',
    },
    {
      kind: 'write-query',
      id: 'sql-06-x4',
      prompt:
        'Now find what the inner join hides. List the `name` of every department that nobody works in.',
      goal: 'the name of each department with no employees',
      starter: 'select d.name\nfrom departments d\nleft join employees e on e.dept_id = d.id\n',
      expectedColumns: ['name'],
      expectedRowCount: curated(1_678, MEASURED),
      referenceSql:
        'select d.name from departments d left join employees e on e.dept_id = d.id where e.id is null',
      hints: [
        'The LEFT JOIN has already kept them. What do their employee columns contain?',
        'A department with no partner has NULL on the employee side. Filter for that.',
      ],
      explanation:
        'This is the LEFT JOIN idiom worth memorising: keep everything on the left, then filter for the rows where the right-hand side came back NULL. `where e.id is null` cannot be written as `= null` — NULL is not equal to anything, including itself. 1,678 empty departments, and 2,859 with staff, is 4,537.',
    },
    {
      kind: 'explain',
      id: 'sql-06-x5',
      prompt:
        'A colleague counts employees with `select count(distinct e.id) from departments d join employees e on e.dept_id = d.id` and gets 22,578. The real total is 22,685. Their query ran without error. Explain what went wrong and why nothing warned them.',
      modelAnswer:
        'The inner join only produces rows for pairs that satisfy the ON condition, so the 107 employees whose `dept_id` is NULL never appear in the result at all. `count(distinct e.id)` then faithfully counts what is in front of it — 22,578 distinct employees — and that figure is correct for the joined result and wrong for the question asked. Nothing warned them because nothing was invalid: the SQL was well-formed, the data was intact, and the engine did exactly what it was told. The mistake was in the shape of the query, not in its execution, and a database cannot tell that the question in your head was broader than the one you wrote. A LEFT JOIN from employees, or counting `employees` directly, answers the question actually asked.',
      keyPoints: [
        'an inner join drops rows with no match — here, 107 employees with a NULL dept_id',
        'DISTINCT removed the fan-out, which made the wrong number look clean and plausible',
        'the query was valid, so no error was possible — correctness of form is not correctness of meaning',
        'the fix is a LEFT JOIN, or not joining at all for a question about one table',
      ],
      hints: [
        'Count the employees who can never satisfy the ON condition.',
        'Ask what an error message could possibly have said here.',
      ],
      explanation:
        'This is the failure this whole studio exists to make visible. A query that errors teaches you something immediately. A query that runs and quietly answers a narrower question than you asked teaches you nothing until someone checks the number — which is why Odyssey shows you what the engine actually did, rather than letting a plausible result stand in for a verified one.',
    },
  ],
};

/**
 * `sql-07-join-fix` — the lesson `J2` step 6 asks for, and the reason `budgets` exists.
 *
 * `J2` of `docs/phase0/02-personas-and-journeys.md` §2 runs: a join returns far too many
 * rows (1), the panel notes it (2), the pipeline draws the fan-out (3), she sees the cause is
 * her model of the data rather than her syntax (4), `DISTINCT` masks instead of fixing it (5),
 * **she fixes the join condition and the fan-out disappears** (6), and she can explain why a
 * join multiplies rows (7).
 *
 * Step 6 could not be demonstrated over `departments` and `employees`, and saying so was the
 * honest reading at the time: a department really does have many employees, so the fan-out
 * there is a property of the world and no corrected predicate removes it. `sql-06-join`
 * therefore reaches step 5 and stops.
 *
 * `budgets` was added to the dataset to close exactly that step and nothing more. Every
 * department has three budget rows, one per quarter, so:
 *
 *     on b.dept_id = d.id                            → 13,611 rows, total 7,912,981,164
 *     on b.dept_id = d.id and b.period = '2026-Q1'   →  4,537 rows, total 2,536,213,307
 *
 * The first predicate is one a learner plausibly writes, it executes without error, and it
 * returns a total about 3.12 times too large. The second is the same join with the forgotten
 * half of its condition restored, and the fan-out is gone — exactly three rows per
 * department become one. The totals reconcile against the quarters, which is the check the
 * lesson asks the learner to make rather than take on trust:
 *
 *     2,536,213,307 (Q1) + 2,637,659,662 (Q2) + 2,739,108,195 (Q3) = 7,912,981,164
 *
 * Both queries are real: the wrong one and the corrected one are executed by the learner
 * against PGlite, and every figure here is re-measured by `answer-keys.test.ts` on every run.
 * The plan corroborates both — `Hash Join · Actual Rows 13611` before the fix and
 * `4537` after — so the stage ladder is shown, not refused, on both sides of the diagnosis.
 */
const fixingAJoin: Lesson = {
  id: 'sql-07-join-fix',
  title: 'Fixing a join that lies',
  objective: 'Diagnose a join that runs, returns too many rows, and quietly inflates a total — then repair its condition.',
  provenance: AUTHOR,
  starter:
    "select d.name as department, b.amount\nfrom departments d\njoin budgets b on b.dept_id = d.id",
  blocks: [
    {
      kind: 'prose',
      body: 'There is a third table. `budgets` holds a planned amount per department per quarter: `dept_id`, `period` and `amount`. Open the Schema tab and look at it before you run anything. Every one of the 4,537 departments has three rows there — `2026-Q1`, `2026-Q2` and `2026-Q3` — so the table has **13,611** rows.',
    },
    {
      kind: 'prose',
      body: 'Here is the job. Someone asks you for each department’s **Q1** budget, and for the company total for Q1. The query in your editor is the one most people write first.',
    },
    {
      kind: 'example',
      body: "select d.name as department, b.amount\nfrom departments d\njoin budgets b on b.dept_id = d.id",
    },
    {
      kind: 'prose',
      body: 'Run it. It works. No error, no warning, 13,611 rows. Add `sum(b.amount)` and you get **7,912,981,164**. If you hand that number over as the Q1 budget, nothing in the database will contradict you — and it is wrong by a factor of three.',
    },
    {
      kind: 'prose',
      body: 'Now diagnose it instead of guessing. 13,611 is exactly 3 × 4,537, and you already know why: each department has three budget rows and the condition matches all three. Open the Plan tab and the engine says the same thing in its own words — `Hash Join`, `Actual Rows` **13,611**, fed by a scan of 4,537 departments. The pipeline is not hiding anything. The condition really does pair one department with three budgets, because that is all you asked it to do.',
    },
    {
      kind: 'caution',
      body: 'The tempting repair is `distinct`, and it is worth watching it fail. `select distinct d.name, b.amount` still returns **13,611** rows, because the three amounts differ — a department budgeted 127,919 in Q1 is budgeted 133,035 in Q2. Drop to `select distinct d.name` and you do get 4,537, which looks like success and is not: you have thrown away the amount you were asked for, and the total is as wrong as it was. `DISTINCT` removes duplicate rows. It cannot remove rows that were never duplicates.',
    },
    {
      kind: 'prose',
      body: 'The bug is in the ON condition, and it is an omission rather than a mistake. `b.dept_id = d.id` says which department a budget belongs to. It never says **which quarter** you wanted. Add the missing half — `join budgets b on b.dept_id = d.id and b.period = \'2026-Q1\'` — and the result is **4,537 rows**, one per department, totalling **2,536,213,307**. The fan-out is gone, not masked: three rows per department became one.',
    },
    {
      kind: 'prose',
      body: 'Check the arithmetic yourself, because a number you have checked is worth more than a number you were given. Q1 is 2,536,213,307, Q2 is 2,637,659,662 and Q3 is 2,739,108,195. They add up to 7,912,981,164 — the inflated total exactly. The broken query was not returning nonsense; it was faithfully returning **all three quarters at once**, and the ratio is 3.12 rather than a clean 3 only because budgets grow 4% a quarter.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'sql-07-x1',
      prompt:
        'Before you run the query in the editor: how many rows will `departments d join budgets b on b.dept_id = d.id` return?',
      unit: 'rows',
      expected: curated(13_611, MEASURED),
      tolerance: 0,
      hints: [
        'There are 4,537 departments, and each has one budget row per quarter.',
        'How many quarters are in the table?',
      ],
      explanation:
        'Three quarters per department, every department present: 4,537 × 3 = 13,611. That is also the row count of `budgets` itself, which is the clue that the join filtered nothing at all.',
    },
    {
      kind: 'choice',
      id: 'sql-07-x2',
      prompt:
        'The query ran, returned 13,611 rows, and reported a Q1 total of 7,912,981,164. What is actually wrong with it?',
      options: [
        { id: 'a', label: 'The ON condition is incomplete — it pairs a department with every quarter, not just Q1' },
        { id: 'b', label: 'The join type is wrong; this needs a LEFT JOIN' },
        { id: 'c', label: '`budgets` contains duplicate rows that should be removed with DISTINCT' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'A LEFT JOIN changes which **unmatched** rows survive, and nothing here is unmatched — every department has budget rows. It would return the same 13,611 rows, with the same inflated total.',
        c: 'There are no duplicates. The three rows for a department are three different quarters with three different amounts, and that is correct data. `DISTINCT` has nothing to remove, which is why it leaves the count at 13,611.',
      },
      hints: ['The query asked for a department’s budget. It never said which period.'],
      explanation:
        'The condition is true for three rows per department, so three rows come back per department. The engine did exactly as instructed; the instruction was missing a clause. This is the common shape of a join bug — not a wrong operator, but a predicate that under-specifies the pairing.',
    },
    {
      kind: 'write-query',
      id: 'sql-07-x3',
      prompt:
        'Fix it. Return one row per department — `department` and `amount` — for `2026-Q1` only.',
      goal: 'one row per department, holding its Q1 budget amount',
      starter:
        "select d.name as department, b.amount\nfrom departments d\njoin budgets b on b.dept_id = d.id\n",
      expectedColumns: ['department', 'amount'],
      expectedRowCount: curated(4_537, MEASURED),
      referenceSql:
        "select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1'",
      hints: [
        'Nothing needs removing. One condition needs adding.',
        "The period values are text: `'2026-Q1'`, `'2026-Q2'`, `'2026-Q3'`.",
      ],
      explanation:
        'Restricting the period in the ON condition and restricting it in a `where` clause both pass here, and both are correct for an inner join — your query and the reference are executed against the same engine and their rows compared, so either route is accepted. The two stop being equivalent the moment the join becomes a LEFT JOIN, where a condition in `on` filters the pairing and the same condition in `where` filters the result, discarding the unmatched rows the LEFT JOIN was there to keep.',
    },
    {
      kind: 'write-query',
      id: 'sql-07-x4',
      prompt:
        'Now produce the number you were originally asked for: the company’s total Q1 budget, as a single column named `total`.',
      goal: 'one row, one column, the correct Q1 total',
      starter:
        "select sum(b.amount) as total\nfrom departments d\njoin budgets b on b.dept_id = d.id\n",
      expectedColumns: ['total'],
      expectedRowCount: curated(1, MEASURED),
      referenceSql:
        "select sum(b.amount) as total from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1'",
      hints: [
        'One row comes back either way. Only the value differs — and the value is the whole point.',
        'The same missing condition as the previous exercise.',
      ],
      explanation:
        'This is checked by value, not by shape: both queries return a single row, so the only thing distinguishing a correct answer from the inflated one is 2,536,213,307 against 7,912,981,164. A row-count check would have passed the broken query. That is worth remembering the next time a total looks plausible — a wrong aggregate is the same shape as a right one.',
    },
    {
      kind: 'explain',
      id: 'sql-07-x5',
      prompt:
        'In your own words: why does a join multiply rows, and why did nothing warn you that this total was three times too large?',
      modelAnswer:
        'A join does not combine two tables into one row per left-hand row. It produces one row for every **pair** that satisfies the ON condition, so if a department matches three budget rows, that department appears three times — its name repeated, with a different amount beside it each time. The result is not one row per department; it is one row per matching pair, and the number of rows is decided by the condition, not by the size of either table. Nothing warned me because nothing was invalid. The SQL was well-formed, both tables existed, every column name was real, and the data was intact. `sum()` then faithfully added up what was in front of it — all three quarters — and returned a correct total of the wrong rows. A database can check that a query is legal; it cannot know that the question in my head was narrower than the one I wrote. The only things that catch this are checking the row count against what I expected, reading the engine’s own `Actual Rows`, or reconciling the number against something I already know.',
      keyPoints: [
        'a join returns one row per matching pair, not one row per row of either table',
        'the row count is set by the ON condition — an under-specified condition multiplies rows',
        'the query was valid, so no error was possible: legal form is not correct meaning',
        'the aggregate was faithful to its input; the input was the wrong set of rows',
        'what catches it: an expected row count, the plan’s Actual Rows, or arithmetic that reconciles',
      ],
      hints: [
        'Count the pairs the condition makes true, not the departments.',
        'Ask what an error message could have said here. Then ask what did catch it.',
      ],
      explanation:
        'That sentence — said out loud, in your own words, without looking — is the output of this lesson. Everything else in it is scaffolding for it. A query that errors tells you immediately that you were wrong; a query that runs and answers a question you did not ask will let you be wrong for as long as nobody checks. Checking is the skill.',
    },
  ],
};

/**
 * The writable workspace, and the one place a lesson may change data.
 *
 * Writing data is in `M04`'s module scope, and until 2026-12-06 the lessons had none of it: the
 * engine refused every INSERT, UPDATE and DELETE, correctly, because the lesson dataset has to stay exactly as the
 * answer keys measured it. These two lessons run against a second dataset that exists to be
 * changed — `scratch-v1`, one table of eight rows — and the lesson tables are not on its search
 * path at all. `packages/engine-sql/src/scratch.ts` is the engine side.
 *
 * Whether this belongs in v0.1 at all is contested: `02-module-architecture.md`'s v0.1 row lists
 * *DDL/DML (minimal)*, and `10-mvp-and-roadmap.md` §5.1 — the authority, which records `Q-11`
 * itself — does not. Recorded in `docs/validation/25-sql-changing-data-2026-12-06.md` §1.
 *
 * They come last rather than between reading and joining, which is where document 02 lists the
 * step. That is deliberate and recorded rather than silent: the seven lessons before them were
 * written as a sequence, `sql-06-join` builds on `sql-05-plan`'s habit, and renumbering them
 * to insert two lessons would change what "lesson 6 of 9" means for every learner with
 * progress saved. Nothing in these two depends on a join.
 *
 * Every number below was measured against PGlite 0.6.1 over `scratch-v1.seed.1`, and every one
 * is re-measured on every test run — the engine facts by `scratch.integration.test.ts`, the
 * answer keys by `answer-keys.test.ts`.
 */
const WORKSPACE = 'measured against pglite@0.6.1 over scratch-v1.seed.1';

const inserting: Lesson = {
  id: 'sql-08-insert',
  title: 'Adding rows',
  objective: 'Put rows into a table, and read what the database refused and why.',
  provenance: AUTHOR,
  starter: 'select id, name, cohort, joined_on, mentor\nfrom signups\norder by id',
  blocks: [
    {
      kind: 'prose',
      body: 'Every query so far has read data. This lesson and the next one change it — and they cannot do that to `employees`, because every answer key in the first seven lessons was measured against those exact rows. So these two lessons run somewhere else: a workspace holding one table, `signups`, with **eight rows**. Open the Schema tab. Then run the query in the editor and look at all eight; there are few enough to read.',
    },
    {
      kind: 'prose',
      body: 'Try `select count(*) from employees` here. It fails — `relation "employees" does not exist` — and that is not a bug. The lesson tables are not visible from this workspace at all, so nothing you write in these two lessons can reach them.',
    },
    {
      kind: 'prose',
      body: 'INSERT adds rows. You name the table, the columns you are supplying, and one parenthesised list of values per row, in the same order as the columns.',
    },
    {
      kind: 'example',
      body: "insert into signups (id, name, cohort, joined_on)\nvalues (9, 'Ida Iyer', '2026-C', date '2026-06-02')",
    },
    {
      kind: 'prose',
      body: 'Run it. The result says **1 row changed** and **0 rows returned** — two different facts, reported separately, because an INSERT changes the table and hands nothing back unless you ask. Add `returning *` to the end and it hands back the row it made. Odyssey shows no stage ladder and no plan for a statement like this, and says why: asking PostgreSQL to EXPLAIN ANALYZE an INSERT would insert the row a second time.',
    },
    {
      kind: 'caution',
      body: 'The table is also a set of rules. `id` is the primary key, so reusing one is refused. `name`, `cohort` and `joined_on` are NOT NULL, so leaving one out is refused. When that happens the statement changes **nothing** — not the rows before the problem, not the rows after it. The error you get is PostgreSQL’s own, word for word, and it names the rule you broke.',
    },
    {
      kind: 'prose',
      body: 'Checking an exercise in this lesson resets the workspace to its eight starting rows first, runs the answer key, resets again and runs your statement — because a check has to start from a known state, and yours has been changing. Whatever your statement did is left in place afterwards, so you can query the table and see it.',
    },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'sql-08-x1',
      prompt:
        "The example insert names four columns and leaves `mentor` out. What does the new row hold in `mentor`?",
      options: [
        { id: 'a', label: 'NULL — a nullable column you do not supply gets no value' },
        { id: 'b', label: "An empty string, ''" },
        { id: 'c', label: 'Nothing: the insert is refused because a column is missing' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'An empty string is a value — a piece of text with no characters in it. The column was given no value at all, which is NULL. `where mentor = \'\'` would not find this row.',
        c: 'Only a NOT NULL column has to be supplied. `mentor` is nullable, so leaving it out is allowed. Leave out `cohort` instead and you get the refusal.',
      },
      hints: ['Look at which columns the Schema tab marks `not null`.'],
      explanation:
        'A column with no default that you do not mention is NULL. That is the same NULL as Chitra’s, Esha’s and Gita’s — the three people who already have no mentor — and it is found with `is null`, never with `=`.',
    },
    {
      kind: 'predict',
      id: 'sql-08-x2',
      prompt: 'The workspace starts with 8 rows. After that one insert succeeds, how many are there?',
      unit: 'rows',
      expected: curated(9, `the scratch-v1 manifest, and one INSERT of one row — ${WORKSPACE}`),
      tolerance: 0,
      hints: ['One VALUES list is one row.'],
      explanation:
        'Nine. The engine’s own count of changed rows says 1, and `select count(*) from signups` says 9 — two separate measurements that agree, which is the check worth making after any write.',
    },
    {
      kind: 'write-query',
      id: 'sql-08-x3',
      prompt:
        'Two people joined cohort `2026-C` on 2 June 2026: Ida Iyer, id 9, mentored by Hari Rao; and Jonas Jensen, id 10, with no mentor yet. Add both, in one statement.',
      goal: 'both new sign-ups in the table, with the right mentor for each',
      starter: 'insert into signups (id, name, cohort, joined_on, mentor)\nvalues\n',
      expectedColumns: ['id', 'name', 'cohort', 'joined_on', 'mentor'],
      expectedRowCount: curated(10, WORKSPACE),
      referenceSql:
        "insert into signups (id, name, cohort, joined_on, mentor) values (9, 'Ida Iyer', '2026-C', date '2026-06-02', 'Hari Rao'), (10, 'Jonas Jensen', '2026-C', date '2026-06-02', null)",
      probeSql: 'select id, name, cohort, joined_on, mentor from signups order by id',
      hints: [
        'One VALUES keyword, then two parenthesised lists separated by a comma.',
        "Jonas has no mentor. Either write `null` in that position, or leave `mentor` out of a separate insert — but this exercise wants one statement, so write `null`.",
      ],
      explanation:
        'This is marked on the table afterwards, not on your statement’s text: the workspace is reset, the answer key runs and the table is read; reset again, yours runs and the table is read; the two readings are compared. So listing the columns in a different order — with the values to match — passes, and should. Writing `\'null\'` in quotes does not: that is the four-letter word `null`, stored as text, and the check sees the difference.',
    },
    {
      kind: 'choice',
      id: 'sql-08-x4',
      prompt:
        "Someone runs `insert into signups (id, name, cohort, joined_on) values (3, 'Kavya Kaur', '2026-C', date '2026-06-02')`. Chitra Chen already has id 3. What happens?",
      options: [
        { id: 'a', label: 'It is refused, and the table is unchanged' },
        { id: 'b', label: 'Kavya replaces Chitra as id 3' },
        { id: 'c', label: 'A second row with id 3 is added' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'INSERT never replaces. Overwriting a row is what UPDATE does, and it has to be asked for — that is the next lesson.',
        c: 'That is exactly what a primary key exists to prevent. Two rows with id 3 would make "the row with id 3" mean nothing.',
      },
      hints: ['What is `id` in the Schema tab?'],
      explanation:
        'PostgreSQL refuses with `duplicate key value violates unique constraint "signups_pkey"` — the rule’s own name, `signups_pkey`, is in the message. Run it and read it. A refused statement changes nothing at all, which is what makes a refusal safe to get.',
    },
    {
      kind: 'explain',
      id: 'sql-08-x5',
      prompt:
        'A colleague says NOT NULL and primary keys just get in the way — "the application checks all that anyway." Why is a refusal from the database worth having?',
      modelAnswer:
        'Because the database is the one place every write passes through. The application’s checks only cover the code paths someone remembered to write them in, and a second application, a script, an import or a hurried fix at a console goes around them. A NOT NULL column or a primary key is enforced on every insert, by every client, every time, and it fails loudly at the moment of the mistake rather than months later when a report counts the same person twice. A refused statement also changes nothing, so the refusal costs one error message instead of a data repair.',
      keyPoints: [
        'every write passes through the database; not every write passes through one application',
        'the rule is enforced always, not only where someone remembered to check',
        'it fails at the moment of the mistake, not later in a report',
        'a refused statement changes nothing, so the refusal is cheap',
      ],
      hints: ['Ask how many different things could write to this table over its lifetime.'],
      explanation:
        'This is the same instinct as the join lessons, from the other side. A query that runs and quietly answers the wrong question is the expensive failure; a statement that is refused and tells you why is the cheap one. Constraints turn the first kind into the second.',
    },
  ],
};

const changing: Lesson = {
  id: 'sql-09-update-delete',
  title: 'Changing and removing rows',
  objective: 'Change and remove exactly the rows you mean to, and know what a missing WHERE does.',
  provenance: AUTHOR,
  starter: 'select id, name, cohort, mentor\nfrom signups\norder by id',
  blocks: [
    {
      kind: 'prose',
      body: 'UPDATE changes values in rows that already exist. You name the table, then SET the columns to their new values, then — and this is the part that matters — WHERE, to say which rows.',
    },
    {
      kind: 'example',
      body: "update signups\nset mentor = 'Hari Rao'\nwhere id = 3",
    },
    {
      kind: 'prose',
      body: 'Run it, and the result says 1 row changed. That count is PostgreSQL’s own, and it is the first thing to read after any UPDATE or DELETE: if you meant to change one row and it says 8, you have just found out the cheap way.',
    },
    {
      kind: 'caution',
      body: "Leave the WHERE off and the statement applies to every row. `update signups set mentor = 'Hari Rao'` is valid SQL, PostgreSQL runs it without a warning, and it reports 8 rows changed. It did exactly what it was told. Try it here — the workspace resets when you check an exercise — and then never do it anywhere else.",
    },
    {
      kind: 'prose',
      body: 'DELETE removes rows, and has the same shape and the same trap: `delete from signups where cohort = \'2026-C\'` removes two rows; `delete from signups` removes all eight. Add `returning id, name` to either UPDATE or DELETE and PostgreSQL hands back the rows it touched, which is the way to see exactly what a statement did instead of inferring it.',
    },
    {
      kind: 'caution',
      body: "`where mentor = null` matches nothing — NULL is not equal to anything, including another NULL — so an UPDATE using it reports 0 rows changed and leaves the table as it was. No error appears, because nothing was invalid. The test you mean is `where mentor is null`.",
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'sql-09-x1',
      prompt: "How many rows does `update signups set mentor = 'Hari Rao'` change?",
      unit: 'rows',
      expected: curated(8, `the scratch-v1 manifest; an UPDATE with no WHERE — ${WORKSPACE}`),
      tolerance: 0,
      hints: ['There is no WHERE clause. What is excluded?'],
      explanation:
        'All eight — including the five who already had a mentor, three of whom had Meera Iyer and now do not. The engine reports `8 rows changed` and nothing else. Nothing in the statement said "only the ones without a mentor", so nothing restricted it.',
    },
    {
      kind: 'write-query',
      id: 'sql-09-x2',
      prompt:
        'Assign Meera Iyer as mentor to everyone in cohort `2026-B` who has no mentor yet — and to nobody else.',
      goal: 'only the 2026-B sign-ups with no mentor now have Meera Iyer',
      starter: "update signups\nset mentor = 'Meera Iyer'\n",
      expectedColumns: ['id', 'name', 'cohort', 'joined_on', 'mentor'],
      expectedRowCount: curated(8, WORKSPACE),
      referenceSql:
        "update signups set mentor = 'Meera Iyer' where cohort = '2026-B' and mentor is null",
      probeSql: 'select id, name, cohort, joined_on, mentor from signups order by id',
      hints: [
        'Two conditions, both of which must hold: the cohort, and the missing mentor.',
        'A missing mentor is NULL. Which operator finds NULL?',
      ],
      explanation:
        'One row changes — Esha Edwards, id 5. `where cohort = \'2026-B\'` alone changes three and fails the check: it overwrites Hari Rao on Daniel and Farid, who already had a mentor. `and mentor = null` changes none and fails too, silently. `where id = 5` passes, because it leaves the table in the same state — and that is a fair pass for this table, though not a statement you would want to rerun next month when cohort 2026-B has grown.',
    },
    {
      kind: 'choice',
      id: 'sql-09-x3',
      prompt:
        "`update signups set mentor = 'Meera Iyer' where mentor = null` runs without an error. How many rows does it change?",
      options: [
        { id: 'a', label: 'None — `= null` is never true' },
        { id: 'b', label: 'Three — the rows with no mentor' },
        { id: 'c', label: 'All eight' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'That is what `is null` would do. `= null` compares with an unknown value, and the comparison is itself unknown — not true — so no row qualifies.',
        c: 'Every row would change only with no WHERE at all. This one has a WHERE; it just never holds.',
      },
      hints: ['Lesson 6 met this in a LEFT JOIN.'],
      explanation:
        'Zero rows changed, no error, and a learner who did not read the change count would believe the three mentors had been assigned. This is the write-side version of the join that ran and lied: the statement was valid, so nothing could complain.',
    },
    {
      kind: 'write-query',
      id: 'sql-09-x4',
      prompt: 'Cohort `2026-C` has been cancelled. Remove its sign-ups, and nobody else.',
      goal: 'every 2026-C row gone; every other row untouched',
      starter: 'delete from signups\n',
      expectedColumns: ['id', 'name', 'cohort', 'joined_on', 'mentor'],
      expectedRowCount: curated(6, WORKSPACE),
      referenceSql: "delete from signups where cohort = '2026-C'",
      probeSql: 'select id, name, cohort, joined_on, mentor from signups order by id',
      hints: ['The starter is already the most dangerous statement in this lesson. It needs one clause.'],
      explanation:
        'Two rows go — Gita Gupta and Hari Haddad — and six remain. Running the starter as it stands empties the table, and the check tells you so by the count: "the table holds 0 rows; it should hold 6". Add `returning *` and PostgreSQL lists exactly the two it removed, which is the habit worth keeping for any DELETE you are not completely sure of.',
    },
    {
      kind: 'explain',
      id: 'sql-09-x5',
      prompt:
        'Why is an UPDATE or DELETE with a missing or wrong WHERE so dangerous — and why did PostgreSQL not stop you?',
      modelAnswer:
        'Because the statement is valid. "Change every row" and "remove every row" are things people genuinely need to do, so the database has no basis for refusing them: it cannot know that the question in my head was narrower than the one I wrote. A wrong WHERE is worse than a missing one, because it changes a plausible number of rows — one instead of three, or none when `= null` was written — and the result looks like success. The protection is mine to apply: read the changed-row count the engine reports, use RETURNING to see exactly which rows were touched, try the WHERE as a SELECT first to see what it matches, and on a real system do it inside a transaction I can roll back.',
      keyPoints: [
        'the statement is valid, so the database cannot refuse it',
        'a wrong WHERE changes a plausible number of rows and looks like success',
        'read the changed-row count; use RETURNING to see the rows touched',
        'run the WHERE as a SELECT first',
      ],
      hints: ['Ask what an error message could have said here, and what did catch it.'],
      explanation:
        'Every studio lesson so far has ended at the same idea: a database checks that a statement is legal, not that it is what you meant. When the statement reads, the cost of that gap is a wrong number. When it writes, the cost is the data.',
    },
  ],
};

// ------------------------------------------------------------------ foundations (areas 1–3)

const relational: Lesson = {
  id: 'sql-00a-relational',
  title: 'What a database holds',
  objective: 'Say what a relational database stores, why it splits facts into tables, and what a query gives back.',
  provenance: AUTHOR,
  starter: 'select id, name, site\nfrom departments',
  blocks: [
    { kind: 'prose', body: 'A relational database keeps facts in **tables**. Each table is about one kind of thing — here, `departments`, `employees` and `budgets` — and each **row** is one of those things. A department’s name is stored once, in its own row, and every employee row points at it by number instead of repeating it.' },
    { kind: 'prose', body: 'That split is the whole idea. If the department’s name were copied into every employee row, renaming a department would mean finding and changing thousands of copies — and missing one would leave the data disagreeing with itself. Stored once, it changes once.' },
    { kind: 'prose', body: 'The tables live inside a **schema**, which is a named group of tables, and a **database** holds schemas. In this studio you work in one database; the lessons read one schema and the problem bank gives each problem its own.' },
    { kind: 'example', body: 'select id, name, site\nfrom departments' },
    { kind: 'prose', body: 'A **query** asks for data and gets back a **result set**: a new, temporary table that exists only as the answer. Running the query above changes nothing in `departments`; run it twice and the table is exactly as it was.' },
    { kind: 'caution', body: 'A table is not a spreadsheet. Its rows have no built-in order: the database may hand them back in any order it finds convenient, and that order can change between runs. If the order matters to you, you must ask for it — with ORDER BY, later in this course.' },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'sql-00a-x1',
      prompt: 'You run `select id, name from departments` twice and the rows come back in a different order the second time. What does that mean?',
      options: [
        { id: 'a', label: 'Nothing is wrong: a table has no row order unless the query asks for one' },
        { id: 'b', label: 'The table was changed between the two runs' },
        { id: 'c', label: 'The database is faulty' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'A SELECT never changes the table, and nothing else changed it. Order is simply not part of a table.',
        c: 'This is allowed behaviour. Without ORDER BY the database promises the rows, not their order.',
      },
      hints: ['Does a table store its rows in a meaningful sequence?'],
      explanation: 'Rows in a relational table form a set. Any order you see without ORDER BY is an accident of how the data was read, and you must never rely on it.',
    },
    {
      kind: 'predict',
      id: 'sql-00a-x2',
      prompt: 'According to the dataset manifest in the Schema tab, how many tables does the lesson database hold?',
      unit: 'tables',
      expected: curated(3, MANIFEST),
      tolerance: 0,
      hints: ['Count the table names in the Schema tab.'],
      explanation: 'Three: departments, employees and budgets. Each is about one kind of thing, and they point at each other through id columns.',
    },
    {
      kind: 'choice',
      id: 'sql-00a-x3',
      prompt: 'Where is the name of an employee’s department stored?',
      options: [
        { id: 'a', label: 'Once, in departments; the employee row holds only the department’s id' },
        { id: 'b', label: 'In every employee row, next to the employee’s name' },
        { id: 'c', label: 'In budgets' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'Look at the employees columns: there is `dept_id`, a number, and no department name.',
        c: 'budgets also points at a department by its id; it does not hold the name either.',
      },
      hints: ['Read the columns of employees in the Schema tab.'],
      explanation: 'employees.dept_id refers to departments.id. To show an employee with their department’s name you combine the two tables — a JOIN, later in this course.',
    },
    {
      kind: 'write-query',
      id: 'sql-00a-x4',
      prompt: 'Read the whole departments table: its id, name and site, for every department.',
      goal: 'id, name and site of every department',
      starter: 'select \nfrom departments',
      expectedColumns: ['id', 'name', 'site'],
      expectedRowCount: curated(4537, MEASURED),
      referenceSql: 'select id, name, site from departments',
      hints: ['List the three columns after SELECT, separated by commas.'],
      explanation: 'Every department comes back, once each. Notice that some sites are empty: those are NULL, the database’s mark for “no value”, which the next lesson looks at.',
    },
  ],
};

const typesAndKeys: Lesson = {
  id: 'sql-00b-types',
  title: 'Columns, types and keys',
  objective: 'Read a table definition — column types, the primary key, foreign keys and NULL rules — and predict how a type changes a result.',
  provenance: AUTHOR,
  starter: 'select id, salary, salary / 1000 as thousands\nfrom employees',
  blocks: [
    { kind: 'prose', body: 'Every column has a **data type**, and the database enforces it. `salary` is an `integer`: it holds whole numbers and nothing else. `hired_on` is a `date`. `name` is `text`. A value of the wrong type is refused, not quietly stored.' },
    { kind: 'prose', body: 'The **primary key** — `id` in each table here — identifies a row: no two rows share one, and it is never NULL. A **foreign key** such as `employees.dept_id` must hold the id of a row that exists in `departments`. Columns marked **NOT NULL** must always have a value; the others may be NULL, which means “unknown” or “none”, not zero and not an empty string.' },
    { kind: 'example', body: 'select id, salary, salary / 1000 as thousands\nfrom employees' },
    { kind: 'prose', body: 'Types also decide what an expression does. Dividing one integer by another gives an integer, so the fraction is thrown away: `7 / 2` is `3`. Make one side exact — `7 / 2.0`, or `salary / 1000.0` — and you get `3.5`.' },
    { kind: 'caution', body: 'Text comparison is exact. `\'Lisbon\'` and `\'lisbon\'` are different values, and so are `\'Lisbon\'` and `\'Lisbon \'` with a trailing space. When a filter on text finds nothing, check the exact spelling first.' },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'sql-00b-x1',
      prompt: 'Both sides are integers. What does `select 7 / 2` return in PostgreSQL?',
      options: [
        { id: 'a', label: '3' },
        { id: 'b', label: '3.5' },
        { id: 'c', label: '4' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'That needs an exact number on one side, such as `7 / 2.0`. Two integers divide to an integer.',
        c: 'Integer division truncates towards zero; it does not round.',
      },
      hints: ['What type is the result of dividing two integers?'],
      explanation: 'Integer by integer is integer, and the fraction is dropped. It is the most common way a correct-looking average or percentage comes out wrong.',
    },
    {
      kind: 'choice',
      id: 'sql-00b-x2',
      prompt: 'Which column of employees may be NULL?',
      options: [
        { id: 'a', label: 'dept_id' },
        { id: 'b', label: 'name' },
        { id: 'c', label: 'id' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'name is declared NOT NULL: every employee must have one.',
        c: 'id is the primary key, and a primary key is never NULL.',
      },
      hints: ['Look for the columns the Schema tab does not mark NOT NULL.'],
      explanation: 'dept_id has no NOT NULL rule, so an employee can be without a department. A filter such as `dept_id = 5` never matches those rows, and `dept_id <> 5` does not match them either — NULL is neither equal nor unequal.',
    },
    {
      kind: 'write-query',
      id: 'sql-00b-x3',
      prompt: 'Return every employee’s id and their salary in thousands as an exact number, so 52,300 becomes 52.3 (name the column thousands).',
      goal: 'id and the exact salary in thousands for every employee',
      starter: 'select id, \nfrom employees',
      expectedColumns: ['id', 'thousands'],
      expectedRowCount: curated(22685, MEASURED),
      referenceSql: 'select id, salary / 1000.0 as thousands from employees',
      hints: ['`salary / 1000` keeps only whole thousands.', 'Make one side of the division an exact number.'],
      explanation: 'Odyssey compares your numbers with the reference’s, so `salary / 1000` (whole thousands) fails while `salary / 1000.0` and `salary::numeric / 1000` both pass.',
    },
  ],
};

const creating: Lesson = {
  id: 'sql-00c-create',
  title: 'Creating a table',
  objective: 'Write CREATE TABLE with types, a primary key and NOT NULL, and say what each rule refuses.',
  provenance: AUTHOR,
  starter: 'create table mentors (\n  name        text    primary key,\n  max_mentees integer not null\n)',
  blocks: [
    { kind: 'prose', body: 'This lesson runs in the **writable workspace**, the one that holds `signups` — the lesson tables are read-only. Here you can create your own table. Run the statement in the editor, then `select * from mentors` to see it: no rows yet, but its two columns exist.' },
    { kind: 'example', body: 'create table mentors (\n  name        text    primary key,\n  max_mentees integer not null\n)' },
    { kind: 'prose', body: 'Each line names a column and its type, then any **constraints** — rules the database checks on every change. `primary key` means unique and never NULL. `not null` means a value is required. A `references other_table(column)` constraint would make the column a foreign key.' },
    { kind: 'prose', body: 'Constraints are why a database can be trusted: a bad row is refused at the door, with an error that names the rule, instead of being found months later. And a refused statement changes **nothing** — if one row of a three-row INSERT breaks a rule, none of the three goes in.' },
    { kind: 'caution', body: 'Choose types for what the column holds. Store numbers as numbers and dates as dates: text like `\'10\'` sorts before `\'9\'`, and text dates cannot be subtracted. Checking an exercise rebuilds the workspace, so a table you created is gone afterwards — run the CREATE again to keep experimenting.' },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'sql-00c-x1',
      prompt: 'mentors already has a row for Hari Rao. What happens to `insert into mentors (name, max_mentees) values (\'Hari Rao\', 4)`?',
      options: [
        { id: 'a', label: 'It is refused: the primary key would be duplicated' },
        { id: 'b', label: 'A second Hari Rao row is added' },
        { id: 'c', label: 'The existing row is updated to 4' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'A primary key is unique; that is the point of it.',
        c: 'INSERT never changes an existing row. Updating is a different statement.',
      },
      hints: ['What does `primary key` promise about name?'],
      explanation: 'PostgreSQL answers “duplicate key value violates unique constraint” and the table is unchanged. Try it: create the table, insert Hari Rao twice, and read the error.',
    },
    {
      kind: 'predict',
      id: 'sql-00c-x2',
      prompt: 'signups starts with 8 rows. One INSERT adds three rows, but the third leaves out cohort, which is NOT NULL. How many rows does signups have afterwards?',
      unit: 'rows',
      expected: curated(8, `the scratch-v1 manifest, and a refused statement changes nothing — ${WORKSPACE}`),
      tolerance: 0,
      hints: ['Does a statement that fails half-way keep the rows before the failure?'],
      explanation: 'Still 8. A statement either succeeds completely or changes nothing, so the two good rows are not kept either.',
    },
    {
      kind: 'write-query',
      id: 'sql-00c-x3',
      prompt: 'Create a table mentors with two columns: name (text, the primary key) and max_mentees (integer, required).',
      goal: 'a mentors table whose name and max_mentees columns exist',
      starter: 'create table mentors (\n  \n)',
      expectedColumns: ['name', 'max_mentees'],
      expectedRowCount: curated(0, WORKSPACE),
      referenceSql: 'create table mentors (name text primary key, max_mentees integer not null)',
      probeSql: 'select name, max_mentees from mentors',
      hints: ['Each column is `name type constraints`, separated by commas.', 'The primary key goes after the type of name.'],
      explanation: 'Odyssey checks the table by reading from it: the columns must exist with those names. It cannot yet check the constraints for you — try inserting a duplicate name and a row without max_mentees, and read the two refusals.',
    },
  ],
};

const foundations: Unit = {
  id: 'sql-u0',
  title: 'Foundations',
  summary: 'What a relational database holds, how a table is defined, and how to create one.',
  lessons: [relational, typesAndKeys, creating],
};

const readingData: Unit = {
  id: 'sql-u1',
  title: 'Reading data',
  summary: 'Get rows out of a table, and narrow them down.',
  lessons: [selecting, filtering, ordering],
};

const groupingAndEvidence: Unit = {
  id: 'sql-u2',
  title: 'Grouping and evidence',
  summary: 'Summarise rows, then check the engine’s account of what it did.',
  lessons: [grouping, plans],
};

/**
 * Joins come after the plan lesson deliberately. The point of `sql-06-join` is not the
 * syntax — it is that a join can run, return a clean number, and answer a narrower question
 * than the one you asked. Seeing that requires the habit `sql-05-plan` builds: check what the
 * engine reported before trusting what the result looks like.
 */
const joiningTables: Unit = {
  id: 'sql-u3',
  title: 'Joining tables',
  summary: 'Read two tables at once, see what a join quietly drops, and repair one that lies.',
  lessons: [joining, fixingAJoin],
};

const changingData: Unit = {
  id: 'sql-u4',
  title: 'Changing data',
  summary: 'Add, change and remove rows in a workspace built to be changed — and read what the database refused.',
  lessons: [inserting, changing],
};

/**
 * The lessons that run against the writable workspace rather than the lesson dataset. The
 * studio reads this to decide which dataset the editor, the schema pane and every check use;
 * nothing else in the curriculum knows that a second dataset exists.
 */
export const WORKSPACE_LESSON_IDS: ReadonlySet<string> = new Set([creating.id, inserting.id, changing.id]);

/**
 * Bumped whenever a lesson's text, exercises or answer keys change. It travels in the
 * reproducibility envelope (ADR-0012) so a recorded run can be matched to the content a
 * learner actually saw.
 */
export const CONTENT_VERSION = 'sql-v0.6.0';

export const SQL_CURRICULUM: Curriculum = {
  studioId: 'sql',
  title: 'SQL',
  units: [foundations, readingData, groupingAndEvidence, joiningTables, changingData],
};

/** Where a learner starts. Named rather than indexed, so the type is never `| undefined`. */
export const SQL_FIRST: { readonly unit: Unit; readonly lesson: Lesson } = {
  unit: readingData,
  lesson: selecting,
};
