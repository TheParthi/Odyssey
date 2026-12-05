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
 * `staffing-v2.seed.4` on 5 December 2026, and it is re-verified on every test run by
 * `apps/web/src/content/answer-keys.test.ts` — which executes the real engine. If the seed
 * changes and a key drifts, that test fails rather than the learner being marked against a
 * stale number.
 */
const MEASURED = 'measured against pglite@0.6.1 over staffing-v2.seed.4';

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
 * Bumped whenever a lesson's text, exercises or answer keys change. It travels in the
 * reproducibility envelope (ADR-0012) so a recorded run can be matched to the content a
 * learner actually saw.
 */
export const CONTENT_VERSION = 'sql-v0.2.0';

export const SQL_CURRICULUM: Curriculum = {
  studioId: 'sql',
  title: 'SQL',
  units: [readingData, groupingAndEvidence],
};

/** Where a learner starts. Named rather than indexed, so the type is never `| undefined`. */
export const SQL_FIRST: { readonly unit: Unit; readonly lesson: Lesson } = {
  unit: readingData,
  lesson: selecting,
};
