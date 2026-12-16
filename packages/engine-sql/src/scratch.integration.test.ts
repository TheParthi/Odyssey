/**
 * REAL ENGINE INTEGRATION TESTS for the writable dataset.
 *
 * Same discipline as the other integration files: a real PGlite, real PostgreSQL, no stub. The
 * claims under test are the ones the "Changing data" lessons rest on, and each would be easy
 * to get wrong and invisible when wrong:
 *
 * - a write is possible in `scratch-v1` and impossible everywhere else;
 * - nothing typed against `scratch-v1` can reach the lesson tables, by name or by schema;
 * - PostgreSQL's own count of changed rows reaches the result;
 * - a changing statement is executed ONCE — no EXPLAIN ANALYZE runs it a second time;
 * - the envelope stops naming the seed once the data no longer matches it;
 * - a reset really returns the workspace to its eight starting rows, including dropping a
 *   table the learner made;
 * - and `verifyWriteQuery` marks a write exercise on the state it leaves behind.
 */
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { curated } from '@odyssey/provenance';
import {
  BUDGET_ROWS,
  EMPLOYEE_ROWS,
  PGliteSqlEngine,
  SCRATCH_DATASET_ID,
  SCRATCH_SEED_VERSION,
  SCRATCH_SIGNUP_ROWS,
  SqlFault,
  verifyWriteQuery,
  type PGliteLike,
} from './index.js';

const MAIN = (sql: string) => ({ sql, datasetId: 'staffing-v2' });
const SCRATCH = (sql: string) => ({ sql, datasetId: SCRATCH_DATASET_ID });

const ALL = 'select id, name, cohort, joined_on, mentor from signups order by id';

let engine: PGliteSqlEngine;

beforeAll(async () => {
  const db = (await PGlite.create()) as unknown as PGliteLike;
  engine = new PGliteSqlEngine(db, {
    datasetId: 'staffing-v2',
    datasetHash: 'sha256-test',
    contentVersion: 'test',
  });
  await engine.prepare(MAIN('select 1'));
  await engine.prepare(SCRATCH('select 1'));
}, 120_000);

afterAll(async () => {
  if (!engine.disposed) await engine.dispose();
});

beforeEach(async () => {
  await engine.resetScratch();
});

describe('the writable dataset seeds what it documents', () => {
  it('counts eight sign-ups, beside the primary dataset', () => {
    expect(engine.integrity).toContainEqual({
      table: 'scratch.signups',
      documented: SCRATCH_SIGNUP_ROWS,
      counted: SCRATCH_SIGNUP_ROWS,
      agrees: true,
    });
    expect(engine.integrity).toContainEqual(expect.objectContaining({ table: 'employees', agrees: true }));
  });

  it('holds three rows with no mentor, which the UPDATE lesson depends on', async () => {
    const r = await engine.execute(SCRATCH('select count(*)::int as n from signups where mentor is null'));
    expect(r.output.value.rows[0]?.[0]).toBe(3);
  });
});

describe('writes are possible here and nowhere else', () => {
  it('runs an INSERT against scratch-v1 and reports what PostgreSQL changed', async () => {
    const r = await engine.execute(
      SCRATCH("insert into signups (id, name, cohort, joined_on) values (9, 'Ida Iyer', '2026-C', date '2026-06-02')"),
    );
    expect(r.metrics.affectedRows).toBe(1);
    expect(r.output.value.rows).toHaveLength(0);
    expect(r.timeline.steps.at(-1)?.state.value.description).toMatch(/^1 row changed\. 0 rows returned/);
  });

  it('still refuses the same INSERT against the lesson dataset', async () => {
    await expect(
      engine.execute(MAIN("insert into employees (id, name, salary, hired_on) values (99999, 'x', 1, date '2026-01-01')")),
    ).rejects.toThrow(/runs read statements only/);
  });

  it('cannot see the lesson tables by name: public is not on the path', async () => {
    await expect(engine.execute(SCRATCH('update employees set salary = 0'))).rejects.toThrow(
      /relation "employees" does not exist/,
    );
    await expect(engine.execute(SCRATCH('select count(*) from employees'))).rejects.toThrow(
      /relation "employees" does not exist/,
    );
  });

  it('refuses a schema-qualified name before it reaches PostgreSQL', async () => {
    await expect(engine.execute(SCRATCH('delete from public.employees'))).rejects.toBeInstanceOf(SqlFault);
    await expect(engine.execute(SCRATCH('delete from public.employees'))).rejects.toThrow(/names another schema/);
  });

  it('refuses transaction control and dropping the workspace schema', async () => {
    await expect(engine.execute(SCRATCH('begin'))).rejects.toThrow(/transaction or the session/);
    await expect(engine.execute(SCRATCH('drop schema scratch cascade'))).rejects.toThrow(/workspace schema itself/);
  });

  it('leaves the lesson dataset exactly as every answer key measured it', async () => {
    await engine.execute(SCRATCH('delete from signups'));
    const e = await engine.execute(MAIN('select count(*) as n from employees'));
    const b = await engine.execute(MAIN('select count(*) as n from budgets'));
    expect(e.output.value.rows[0]?.[0]).toBe(EMPLOYEE_ROWS);
    expect(b.output.value.rows[0]?.[0]).toBe(BUDGET_ROWS);
  });

  it('resets the search path afterwards, so the lesson tables resolve again', async () => {
    await engine.execute(SCRATCH('select 1'));
    const r = await engine.execute(MAIN('select count(*) as n from employees'));
    expect(r.output.value.rows[0]?.[0]).toBe(EMPLOYEE_ROWS);
  });
});

describe('a changing statement runs once and says what it cannot show', () => {
  it('inserts once, not twice — no EXPLAIN ANALYZE re-runs it', async () => {
    await engine.execute(
      SCRATCH("insert into signups (id, name, cohort, joined_on) values (9, 'Ida Iyer', '2026-C', date '2026-06-02')"),
    );
    const r = await engine.execute(SCRATCH('select count(*)::int as n from signups'));
    expect(r.output.value.rows[0]?.[0]).toBe(SCRATCH_SIGNUP_ROWS + 1);
  });

  it('has no plan and states why, instead of a stage ladder', async () => {
    const r = await engine.execute(SCRATCH("update signups set mentor = 'Hari Rao' where id = 3"));
    expect(r.planNodes).toEqual([]);
    expect(r.enginePlan).toBeUndefined();
    expect(r.refusals).toEqual([]);
    expect(r.timelineLimitation).toMatch(/would have run it a second time/);
    expect(r.metrics.affectedRows).toBe(1);
    expect(r.metrics.planFromSeparateRun).toBe(false);
  });

  it('returns rows from RETURNING, and counts the change separately', async () => {
    const r = await engine.execute(SCRATCH("delete from signups where cohort = '2026-C' returning id"));
    expect(r.output.value.rows).toEqual([[7], [8]]);
    expect(r.metrics.affectedRows).toBe(2);
  });

  it('reports null — not zero — for a statement that only reads', async () => {
    const r = await engine.execute(SCRATCH(ALL));
    expect(r.metrics.affectedRows).toBeNull();
  });

  it('a missing WHERE changes every row, and PostgreSQL says so without complaint', async () => {
    const r = await engine.execute(SCRATCH("update signups set mentor = 'Hari Rao'"));
    expect(r.metrics.affectedRows).toBe(SCRATCH_SIGNUP_ROWS);
  });

  it('`= null` matches nothing, and the change count is zero rather than an error', async () => {
    const r = await engine.execute(SCRATCH("update signups set mentor = 'Meera Iyer' where mentor = null"));
    expect(r.metrics.affectedRows).toBe(0);
  });
});

describe('the envelope does not name a seed the data no longer matches', () => {
  it('names the seed before any change, and marks it after one', async () => {
    const before = await engine.execute(SCRATCH(ALL));
    expect(before.envelope.datasetHash).toBe(`${SCRATCH_DATASET_ID}+${SCRATCH_SEED_VERSION}`);
    await engine.execute(SCRATCH("update signups set mentor = 'Hari Rao' where id = 3"));
    const after = await engine.execute(SCRATCH(ALL));
    expect(after.envelope.datasetHash).toBe(`${SCRATCH_DATASET_ID}+${SCRATCH_SEED_VERSION}+modified-since-seed`);
    await engine.resetScratch();
    const reset = await engine.execute(SCRATCH(ALL));
    expect(reset.envelope.datasetHash).toBe(`${SCRATCH_DATASET_ID}+${SCRATCH_SEED_VERSION}`);
  });
});

describe('constraints are PostgreSQL’s, reported in its own words', () => {
  it('refuses a reused primary key', async () => {
    await expect(
      engine.execute(
        SCRATCH("insert into signups (id, name, cohort, joined_on) values (3, 'Kavya Kaur', '2026-C', date '2026-06-02')"),
      ),
    ).rejects.toThrow('duplicate key value violates unique constraint "signups_pkey"');
  });

  it('refuses a missing NOT NULL column', async () => {
    await expect(
      engine.execute(SCRATCH("insert into signups (id, name, joined_on) values (11, 'Liam Lindqvist', date '2026-06-02')")),
    ).rejects.toThrow('null value in column "cohort" of relation "signups" violates not-null constraint');
  });

  it('gives an omitted nullable column NULL, not an empty string', async () => {
    await engine.execute(
      SCRATCH("insert into signups (id, name, cohort, joined_on) values (9, 'Ida Iyer', '2026-C', date '2026-06-02')"),
    );
    const r = await engine.execute(SCRATCH('select mentor is null as missing from signups where id = 9'));
    expect(r.output.value.rows[0]?.[0]).toBe(true);
  });
});

describe('a reset is a real reset', () => {
  it('drops a table the learner created, and restores the eight rows', async () => {
    await engine.execute(SCRATCH('create table notes (body text)'));
    await engine.execute(SCRATCH('delete from signups'));
    await engine.resetScratch();
    const r = await engine.execute(SCRATCH('select count(*)::int as n from signups'));
    expect(r.output.value.rows[0]?.[0]).toBe(SCRATCH_SIGNUP_ROWS);
    await expect(engine.execute(SCRATCH('select * from notes'))).rejects.toThrow(/relation "notes" does not exist/);
  });
});

describe('verifyWriteQuery marks a write exercise by the state it leaves', () => {
  const target = { expectedColumns: ['id', 'name', 'cohort', 'joined_on', 'mentor'], expectedRowCount: curated(8, 'test') };
  const reference = "update signups set mentor = 'Meera Iyer' where cohort = '2026-B' and mentor is null";
  const opts = { referenceSql: reference, datasetId: SCRATCH_DATASET_ID, probeSql: ALL };

  it('passes the reference statement itself, and a different route to the same state', async () => {
    expect((await verifyWriteQuery(engine, target, reference, opts)).status).toBe('pass');
    expect((await verifyWriteQuery(engine, target, "update signups set mentor = 'Meera Iyer' where id = 5", opts)).status).toBe(
      'pass',
    );
  });

  it('fails an over-broad UPDATE that overwrote mentors who already had one', async () => {
    const v = await verifyWriteQuery(engine, target, "update signups set mentor = 'Meera Iyer' where cohort = '2026-B'", opts);
    expect(v).toMatchObject({ status: 'fail', reason: 'The table has the right number of rows, but not the right values.' });
  });

  it('fails `= null`, which runs and changes nothing', async () => {
    const v = await verifyWriteQuery(
      engine,
      target,
      "update signups set mentor = 'Meera Iyer' where cohort = '2026-B' and mentor = null",
      opts,
    );
    expect(v.status).toBe('fail');
  });

  it('fails a DELETE that removed too much, by the row count', async () => {
    const v = await verifyWriteQuery(engine, target, "delete from signups where cohort = '2026-B'", opts);
    expect(v).toMatchObject({ status: 'fail', reason: 'After your statement the table holds 5 rows; it should hold 8.' });
  });

  it('refuses to check two statements at once', async () => {
    const v = await verifyWriteQuery(engine, target, `${reference}; delete from signups`, opts);
    expect(v).toMatchObject({ status: 'fail', reason: 'This check runs one statement, and there is more than one here.' });
  });

  it('leaves the learner’s own result in the workspace afterwards', async () => {
    await verifyWriteQuery(engine, target, "update signups set mentor = 'Meera Iyer' where id = 5", opts);
    const r = await engine.execute(SCRATCH('select mentor from signups where id = 5'));
    expect(r.output.value.rows[0]?.[0]).toBe('Meera Iyer');
  });

  it('reports a fault, not a fail, when the learner’s statement is refused', async () => {
    const v = await verifyWriteQuery(engine, target, 'delete from public.employees', opts);
    expect(v.status).toBe('fault');
  });
});
