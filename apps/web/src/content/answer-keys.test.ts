/**
 * THE ANSWER KEYS ARE RE-MEASURED HERE, against the real engine, on every test run.
 *
 * A curriculum answer key is a claim about what a database will do. Writing it into content
 * once and trusting it afterwards is how a learner ends up marked wrong by a stale number —
 * and `S22`/`A1` already caught two research fixtures disagreeing for no recorded reason.
 *
 * So this file starts real PGlite, seeds the real dataset, runs every `referenceSql` in the
 * curriculum, and asserts that each exercise's documented `expectedRowCount` matches what the
 * engine actually returns. Change the seed and these fail. That is the point.
 */
import { PGlite } from '@electric-sql/pglite';
import { lessonOrder } from '@odyssey/contracts';
import type { WriteQueryExercise } from '@odyssey/contracts';
import {
  PGliteSqlEngine,
  SCRATCH_DATASET_ID,
  verifyWriteQuery,
  type PGliteLike,
} from '@odyssey/engine-sql';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATASET, SCRATCH_DATASET } from './dataset.js';
import { CONTENT_VERSION, SQL_CURRICULUM, WORKSPACE_LESSON_IDS } from './sql-curriculum.js';

let engine: PGliteSqlEngine;

const WRITE_QUERY: ReadonlyArray<WriteQueryExercise> = lessonOrder(SQL_CURRICULUM)
  .flatMap(({ lesson }) => lesson.exercises)
  .filter((e): e is WriteQueryExercise => e.kind === 'write-query');

beforeAll(async () => {
  const db = (await PGlite.create()) as unknown as PGliteLike;
  engine = new PGliteSqlEngine(db, {
    datasetId: DATASET.id,
    datasetHash: DATASET.contentHash,
    contentVersion: CONTENT_VERSION,
  });
  await engine.prepare({ sql: 'select 1', datasetId: DATASET.id });
  await engine.prepare({ sql: 'select 1', datasetId: SCRATCH_DATASET_ID });
}, 60_000);

/**
 * Where an exercise runs, and how it is marked. A write exercise carries a probe and runs in
 * the writable workspace; everything else reads the lesson dataset. Routed here exactly the
 * way `SqlStudio` routes it, so a key is measured under the conditions a learner is marked in.
 */
const marking = (exercise: WriteQueryExercise) =>
  exercise.probeSql === undefined
    ? { referenceSql: exercise.referenceSql, datasetId: DATASET.id }
    : { referenceSql: exercise.referenceSql, datasetId: SCRATCH_DATASET_ID, probeSql: exercise.probeSql };

afterAll(async () => {
  if (!engine.disposed) await engine.dispose();
});

describe('the curated dataset manifest', () => {
  it('states the row counts the engine actually seeds', () => {
    for (const { table, documented, counted, agrees } of engine.integrity) {
      expect(agrees, `${table}: manifest ${String(documented)} vs engine ${String(counted)}`).toBe(true);
    }
  });

  it('matches the row counts in the schema panel the learner reads', () => {
    for (const table of DATASET.tables) {
      const measured = engine.integrity.find((i) => i.table === table.name);
      expect(measured?.counted).toBe(table.rowCount.value);
    }
  });
});

describe('every query-writing exercise', () => {
  it('has at least one to verify', () => {
    expect(WRITE_QUERY.length).toBeGreaterThanOrEqual(3);
  });

  it.each(WRITE_QUERY.map((e) => [e.id, e] as const))(
    '%s — the reference query runs and matches the documented row count',
    async (_id, exercise) => {
      let r;
      if (exercise.probeSql === undefined) {
        r = await engine.execute({ sql: exercise.referenceSql, datasetId: DATASET.id });
      } else {
        // A write exercise documents the state it leaves, so that is what is measured.
        await engine.resetScratch();
        await engine.execute({ sql: exercise.referenceSql, datasetId: SCRATCH_DATASET_ID });
        r = await engine.execute({ sql: exercise.probeSql, datasetId: SCRATCH_DATASET_ID });
      }
      expect(r.output.value.rows.length).toBe(exercise.expectedRowCount.value);
      for (const column of exercise.expectedColumns) {
        expect(r.output.value.columns).toContain(column);
      }
    },
  );

  it.each(WRITE_QUERY.map((e) => [e.id, e] as const))(
    '%s — its own reference query is accepted as a correct answer',
    async (_id, exercise) => {
      const verdict = await verifyWriteQuery(engine, exercise, exercise.referenceSql, {
        ...marking(exercise),
        ...(exercise.ordered === undefined ? {} : { ordered: exercise.ordered }),
      });
      expect(verdict.status).toBe('pass');
      if (verdict.status === 'pass') expect(verdict.countDisagreement).toBeNull();
    },
  );

  it('rejects a query that returns the wrong rows', async () => {
    const exercise = WRITE_QUERY[0]!;
    const verdict = await verifyWriteQuery(engine, exercise, 'select name, salary from employees', {
      referenceSql: exercise.referenceSql,
    });
    expect(verdict.status).toBe('fail');
  });

  it('passes a different query that reaches the same rows', async () => {
    const exercise = WRITE_QUERY.find((e) => e.id === 'sql-02-x2')!;
    const verdict = await verifyWriteQuery(
      engine,
      exercise,
      'select name, salary from employees where not (salary <= 90000)',
      { referenceSql: exercise.referenceSql },
    );
    expect(verdict.status).toBe('pass');
  });

  it('reports a SQL fault as a fault rather than as a wrong answer', async () => {
    const exercise = WRITE_QUERY[0]!;
    const verdict = await verifyWriteQuery(engine, exercise, 'select nope from employees', {
      referenceSql: exercise.referenceSql,
    });
    expect(verdict.status).toBe('fault');
    if (verdict.status === 'fault') expect(verdict.message).toMatch(/does not exist/i);
  });
});

describe('sql-06-join: the three sums the lesson tells a learner to check', () => {
  // The join lesson does something the other lessons do not: it prints arithmetic and invites
  // the reader to verify it. If any one of these stops reconciling, the lesson is teaching a
  // false identity, which is worse than a stale number.
  it.each([
    [
      'joined rows + employees with no department = all employees',
      'select (select count(*) from departments d join employees e on e.dept_id = d.id) + (select count(*) from employees where dept_id is null) = (select count(*) from employees) as ok',
    ],
    [
      'departments represented + departments with nobody = all departments',
      'select (select count(*) from (select distinct d.id from departments d join employees e on e.dept_id = d.id) q) + (select count(*) from departments d where not exists (select 1 from employees e where e.dept_id = d.id)) = (select count(*) from departments) as ok',
    ],
    [
      'inner-join rows + empty departments = left-join rows',
      'select (select count(*) from departments d join employees e on e.dept_id = d.id) + (select count(*) from departments d where not exists (select 1 from employees e where e.dept_id = d.id)) = (select count(*) from departments d left join employees e on e.dept_id = d.id) as ok',
    ],
  ])('%s', async (_label, sql) => {
    const r = await engine.execute({ sql, datasetId: DATASET.id });
    expect(r.output.value.rows[0]?.[0]).toBe(true);
  });

  it('shows the FROM stage rather than refusing it, because a real node corroborates it', async () => {
    // Every earlier lesson's FROM stage is REFUSED under the S4 rule: no plan node reports the
    // pre-filter cardinality, so Odyssey leaves a gap. The join is the first query in the
    // curriculum where a node does report it - Hash Join, Actual Rows 22578 - so the derived
    // stage reconciles and is drawn. The lesson text claims exactly this, so it is asserted.
    const r = await engine.execute({
      sql: 'select d.name as department, e.name as employee from departments d join employees e on e.dept_id = d.id',
      datasetId: DATASET.id,
    });
    expect(r.refusals).toEqual([]);
    const join = r.planNodes.find((n) => n.nodeType === 'Hash Join');
    expect(join?.actualRows).toBe(22_578);
    const from = r.timeline.steps.find((st) => st.label === 'FROM');
    expect(from?.state.provenance ?? from?.rowsOut?.provenance).toBe('derived');
  });
});

describe('numbers quoted in prose', () => {
  // A lesson that states a figure in its text is making a claim. These are the figures the
  // v0.1 lessons quote, each checked against the engine rather than against a memory of it.
  it.each([
    ['employees above 50,000', 'select count(*)::int as n from employees where salary > 50000', 18_382],
    ['rows removed by that filter', 'select count(*)::int as n from employees where salary <= 50000', 4_303],
    ['groups from group by dept_id', 'select count(*)::int as n from (select dept_id from employees group by dept_id) q', 2_860],
    ['employees with no department', 'select count(*)::int as n from employees where dept_id is null', 107],
    ['departments with nobody in them', 'select count(*)::int as n from departments d where not exists (select 1 from employees e where e.dept_id = d.id)', 1_678],
    ['the ceiling on group by dept_id', 'select (select count(*) from departments) + 1 as n', 4_538],
    ['the top salary', 'select max(salary)::int as n from employees', 144_000],
    // sql-06-join. Every one of these is printed in the lesson text, and three of them are
    // printed as arithmetic a learner can check, so a drifting seed must break the build
    // rather than quietly make the lesson wrong.
    [
      'rows the inner join returns',
      'select count(*)::int as n from departments d join employees e on e.dept_id = d.id',
      22_578,
    ],
    [
      'rows the left join returns',
      'select count(*)::int as n from departments d left join employees e on e.dept_id = d.id',
      24_256,
    ],
    [
      'departments actually represented in the join',
      'select count(*)::int as n from (select distinct d.id from departments d join employees e on e.dept_id = d.id) q',
      2_859,
    ],
    [
      'the largest single department',
      'select max(c)::int as n from (select count(*) as c from employees where dept_id is not null group by dept_id) q',
      129,
    ],
    [
      'departments count, which the lesson reconciles against',
      'select count(*)::int as n from departments',
      4_537,
    ],
    // sql-07-join-fix. The lesson hands the learner a broken query and asks them to diagnose
    // it from the numbers, so every number it shows them has to be the engine's.
    [
      'budgets rows',
      'select count(*)::int as n from budgets',
      13_611,
    ],
    [
      'rows the broken join returns',
      'select count(*)::int as n from departments d join budgets b on b.dept_id = d.id',
      13_611,
    ],
    [
      'rows the repaired join returns',
      "select count(*)::int as n from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1'",
      4_537,
    ],
    [
      'distinct name + amount, the masking attempt that fails',
      'select count(*)::int as n from (select distinct d.name, b.amount from departments d join budgets b on b.dept_id = d.id) q',
      13_611,
    ],
    [
      'distinct name alone, which masks the count and keeps the wrong total',
      'select count(*)::int as n from (select distinct d.name from departments d join budgets b on b.dept_id = d.id) q',
      4_537,
    ],
    [
      'the Q1 amount the lesson quotes for one department',
      "select amount::int as n from budgets where dept_id = 1 and period = '2026-Q1'",
      127_919,
    ],
    [
      'the Q2 amount beside it, which is why DISTINCT cannot help',
      "select amount::int as n from budgets where dept_id = 1 and period = '2026-Q2'",
      133_035,
    ],
  ])('%s', async (_label, sql, expected) => {
    const r = await engine.execute({ sql, datasetId: DATASET.id });
    expect(r.output.value.rows[0]?.[0]).toBe(expected);
  });
});

describe('sql-07-join-fix: the broken join, the repair, and the arithmetic between them', () => {
  // This lesson is the one that carries J2 step 6, and its whole method is that the learner
  // can check the numbers instead of believing them. Sums are asserted as SQL identities
  // rather than compared in JavaScript, because a bigint total crossing the boundary is the
  // kind of detail that turns a real failure into a passing test.
  it.each([
    [
      'the broken total is the three quarters added together',
      "select (select sum(b.amount) from departments d join budgets b on b.dept_id = d.id) = (select sum(amount) from budgets) as ok",
    ],
    [
      'Q1 + Q2 + Q3 equals the broken total exactly',
      "select (select sum(amount) from budgets where period = '2026-Q1') + (select sum(amount) from budgets where period = '2026-Q2') + (select sum(amount) from budgets where period = '2026-Q3') = (select sum(b.amount) from departments d join budgets b on b.dept_id = d.id) as ok",
    ],
    [
      'the broken row count is exactly three times the repaired one',
      "select (select count(*) from departments d join budgets b on b.dept_id = d.id) = 3 * (select count(*) from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1') as ok",
    ],
    [
      'every department has all three quarters, so the grain really is 3:1',
      'select not exists (select 1 from departments d join budgets b on b.dept_id = d.id group by d.id having count(*) <> 3) as ok',
    ],
    [
      'no department is missing a budget row, so a LEFT JOIN would change nothing',
      'select not exists (select 1 from departments d where not exists (select 1 from budgets b where b.dept_id = d.id)) as ok',
    ],
    [
      'no department has a repeated amount, which is what defeats DISTINCT',
      'select not exists (select 1 from budgets group by dept_id having count(distinct amount) <> 3) as ok',
    ],
  ])('%s', async (_label, sql) => {
    const r = await engine.execute({ sql, datasetId: DATASET.id });
    expect(r.output.value.rows[0]?.[0]).toBe(true);
  });

  it('quotes the two totals the lesson prints, to the rupee', async () => {
    const r = await engine.execute({
      sql:
        "select (select sum(b.amount) from departments d join budgets b on b.dept_id = d.id) = 7912981164 " +
        "and (select sum(b.amount) from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1') = 2536213307 " +
        "and (select sum(amount) from budgets where period = '2026-Q2') = 2637659662 " +
        "and (select sum(amount) from budgets where period = '2026-Q3') = 2739108195 as ok",
      datasetId: DATASET.id,
    });
    expect(r.output.value.rows[0]?.[0]).toBe(true);
  });

  it('shows the stage ladder for BOTH the broken and the repaired join, and refuses neither', async () => {
    // The lesson tells the learner to open the Plan tab and read Actual Rows on both sides of
    // the diagnosis. If either side were refused under S4, that instruction would be a lie.
    const broken = await engine.execute({
      sql: 'select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id',
      datasetId: DATASET.id,
    });
    expect(broken.refusals).toEqual([]);
    expect(broken.planNodes.find((n) => n.nodeType === 'Hash Join')?.actualRows).toBe(13_611);

    const repaired = await engine.execute({
      sql:
        "select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1'",
      datasetId: DATASET.id,
    });
    expect(repaired.refusals).toEqual([]);
    expect(repaired.planNodes.find((n) => n.nodeType === 'Hash Join')?.actualRows).toBe(4_537);
  });

  it('accepts the WHERE route as well as the ON route, which the explanation promises', async () => {
    const exercise = WRITE_QUERY.find((e) => e.id === 'sql-07-x3')!;
    const verdict = await verifyWriteQuery(
      engine,
      exercise,
      "select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id where b.period = '2026-Q1'",
      { referenceSql: exercise.referenceSql },
    );
    expect(verdict.status).toBe('pass');
  });

  it('marks the unrepaired query wrong, which is the exercise working', async () => {
    const exercise = WRITE_QUERY.find((e) => e.id === 'sql-07-x3')!;
    const verdict = await verifyWriteQuery(
      engine,
      exercise,
      'select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id',
      { referenceSql: exercise.referenceSql },
    );
    expect(verdict.status).toBe('fail');
  });

  it('marks the inflated total wrong even though its SHAPE is right', async () => {
    // sql-07-x4 returns one row and one column whichever predicate you use. A row-count check
    // would pass the broken query, so this asserts that the value is what decides it.
    const exercise = WRITE_QUERY.find((e) => e.id === 'sql-07-x4')!;
    const verdict = await verifyWriteQuery(
      engine,
      exercise,
      'select sum(b.amount) as total from departments d join budgets b on b.dept_id = d.id',
      { referenceSql: exercise.referenceSql },
    );
    expect(verdict.status).toBe('fail');
  });
});

/**
 * `sql-08-insert` and `sql-09-update-delete` — every claim the two lessons make about what a
 * statement does, executed. The engine-level guarantees (writes confined to the workspace, one
 * execution, the changed-row count) are `scratch.integration.test.ts`; these are the lesson's
 * own sentences.
 */
describe('the Changing data lessons: what each statement is said to do', () => {
  const exercise = (id: string): WriteQueryExercise => WRITE_QUERY.find((e) => e.id === id)!;
  const run = (sql: string) => engine.execute({ sql, datasetId: SCRATCH_DATASET_ID });
  const verify = (id: string, sql: string) => verifyWriteQuery(engine, exercise(id), sql, marking(exercise(id)));

  it('routes exactly the three workspace lessons to the workspace, and their write exercises carry a probe', () => {
    expect([...WORKSPACE_LESSON_IDS]).toEqual(['sql-00c-create', 'sql-08-insert', 'sql-09-update-delete']);
    const probed = WRITE_QUERY.filter((e) => e.probeSql !== undefined).map((e) => e.id);
    expect(probed).toEqual(['sql-00c-x3', 'sql-08-x3', 'sql-09-x2', 'sql-09-x4']);
  });

  it('documents the workspace row count the engine seeds', () => {
    const measured = engine.integrity.find((i) => i.table === `scratch.${SCRATCH_DATASET.tables[0]!.name}`);
    expect(measured?.counted).toBe(SCRATCH_DATASET.tables[0]!.rowCount.value);
  });

  it('sql-08: a multi-row insert with one bad row changes nothing — "not the rows before the problem"', async () => {
    await engine.resetScratch();
    await expect(
      run(
        "insert into signups (id, name, cohort, joined_on) values (9, 'Ida Iyer', '2026-C', date '2026-06-02'), (3, 'Kavya Kaur', '2026-C', date '2026-06-02')",
      ),
    ).rejects.toThrow(/duplicate key value/);
    const r = await run('select count(*)::int from signups');
    expect(r.output.value.rows[0]?.[0]).toBe(8);
  });

  it("sql-08-x3: columns in another order pass; the text 'null' does not", async () => {
    expect(
      (
        await verify(
          'sql-08-x3',
          "insert into signups (mentor, joined_on, cohort, name, id) values ('Hari Rao', date '2026-06-02', '2026-C', 'Ida Iyer', 9), (null, date '2026-06-02', '2026-C', 'Jonas Jensen', 10)",
        )
      ).status,
    ).toBe('pass');
    expect(
      (
        await verify(
          'sql-08-x3',
          "insert into signups (id, name, cohort, joined_on, mentor) values (9, 'Ida Iyer', '2026-C', date '2026-06-02', 'Hari Rao'), (10, 'Jonas Jensen', '2026-C', date '2026-06-02', 'null')",
        )
      ).status,
    ).toBe('fail');
  });

  it('sql-09-x1: no WHERE changes all eight', async () => {
    await engine.resetScratch();
    const r = await run("update signups set mentor = 'Hari Rao'");
    expect(r.metrics.affectedRows).toBe(exercise('sql-09-x2').expectedRowCount.value);
  });

  it('sql-09-x2: the reference changes exactly one row — Esha Edwards, id 5', async () => {
    await engine.resetScratch();
    const r = await run(
      "update signups set mentor = 'Meera Iyer' where cohort = '2026-B' and mentor is null returning id, name",
    );
    expect(r.output.value.rows).toEqual([[5, 'Esha Edwards']]);
  });

  it("sql-09-x2: cohort alone changes three and fails; `= null` changes none and fails; `id = 5` passes", async () => {
    await engine.resetScratch();
    const broad = await run("update signups set mentor = 'Meera Iyer' where cohort = '2026-B'");
    expect(broad.metrics.affectedRows).toBe(3);
    expect((await verify('sql-09-x2', "update signups set mentor = 'Meera Iyer' where cohort = '2026-B'")).status).toBe('fail');
    expect(
      (await verify('sql-09-x2', "update signups set mentor = 'Meera Iyer' where cohort = '2026-B' and mentor = null")).status,
    ).toBe('fail');
    expect((await verify('sql-09-x2', "update signups set mentor = 'Meera Iyer' where id = 5")).status).toBe('pass');
  });

  it('sql-09-x3: `where mentor = null` changes zero rows', async () => {
    await engine.resetScratch();
    const r = await run("update signups set mentor = 'Meera Iyer' where mentor = null");
    expect(r.metrics.affectedRows).toBe(0);
  });

  it('sql-09-x4: removes Gita Gupta and Hari Haddad; the bare starter empties the table and says so', async () => {
    await engine.resetScratch();
    const r = await run("delete from signups where cohort = '2026-C' returning name");
    expect(r.output.value.rows).toEqual([['Gita Gupta'], ['Hari Haddad']]);
    const bare = await verify('sql-09-x4', 'delete from signups');
    expect(bare).toMatchObject({ status: 'fail', reason: 'After your statement the table holds 0 rows; it should hold 6.' });
  });

  it('sql-08 prose: the lesson tables do not exist from the workspace', async () => {
    await expect(run('select count(*) from employees')).rejects.toThrow('relation "employees" does not exist');
  });
});
