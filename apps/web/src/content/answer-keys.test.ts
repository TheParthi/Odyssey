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
  verifyWriteQuery,
  type PGliteLike,
} from '@odyssey/engine-sql';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATASET } from './dataset.js';
import { CONTENT_VERSION, SQL_CURRICULUM } from './sql-curriculum.js';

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
}, 60_000);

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
      const r = await engine.execute({ sql: exercise.referenceSql, datasetId: DATASET.id });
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
        referenceSql: exercise.referenceSql,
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
  ])('%s', async (_label, sql, expected) => {
    const r = await engine.execute({ sql, datasetId: DATASET.id });
    expect(r.output.value.rows[0]?.[0]).toBe(expected);
  });
});
