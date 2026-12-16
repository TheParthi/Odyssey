/**
 * REAL ENGINE INTEGRATION TESTS.
 *
 * Every assertion below is checked against a real PGlite 0.6.1 instance — real PostgreSQL
 * 19.0 compiled to WebAssembly, seeding the real 22,685-row dataset and running real SQL.
 * There is no mock, no stub and no fixture standing in for the engine anywhere in this file.
 * Brief §7 forbids mocked engine responses in tests that claim to verify real SQL execution,
 * so this file imports PGlite directly.
 */
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BUDGET_ROWS,
  DEPARTMENT_ROWS,
  EMPLOYEE_ROWS,
  EngineDisposed,
  PGLITE_PARSERS,
  PGliteSqlEngine,
  relationFrom,
  SEED_VERSION,
  SqlFault,
  type PGliteLike,
} from './index.js';

const PROGRAM = (sql: string) => ({ sql, datasetId: 'staffing-v2' });

let engine: PGliteSqlEngine;

beforeAll(async () => {
  const db = (await PGlite.create()) as unknown as PGliteLike;
  engine = new PGliteSqlEngine(db, {
    datasetId: 'staffing-v2',
    datasetHash: 'sha256-test',
    contentVersion: 'test',
  });
  await engine.prepare(PROGRAM('select 1'));
}, 60_000);

afterAll(async () => {
  if (!engine.disposed) await engine.dispose();
});

describe('initialisation and dataset integrity', () => {
  it('reports the real server version', () => {
    expect(engine.serverVersion).toMatch(/^PostgreSQL /);
  });

  it('seeds exactly the row counts the curated manifest documents', () => {
    expect(engine.integrity).toEqual([
      { table: 'employees', documented: EMPLOYEE_ROWS, counted: EMPLOYEE_ROWS, agrees: true },
      { table: 'departments', documented: DEPARTMENT_ROWS, counted: DEPARTMENT_ROWS, agrees: true },
      { table: 'budgets', documented: BUDGET_ROWS, counted: BUDGET_ROWS, agrees: true },
    ]);
  });

  it('does not re-seed on a second prepare', async () => {
    await engine.prepare(PROGRAM('select 1'));
    const r = await engine.execute(PROGRAM('select count(*) as n from employees'));
    expect(r.output.value.rows[0]?.[0]).toBe(EMPLOYEE_ROWS);
  });

  it('does not double-seed when two prepares race in one tick', async () => {
    await Promise.all([engine.prepare(PROGRAM('select 1')), engine.prepare(PROGRAM('select 1'))]);
    const r = await engine.execute(PROGRAM('select count(*) as n from departments'));
    expect(r.output.value.rows[0]?.[0]).toBe(DEPARTMENT_ROWS);
  });

  it('refuses to swap the dataset inside a live engine', async () => {
    await expect(engine.prepare(PROGRAM0('other-dataset'))).rejects.toThrow(/does not swap datasets/);
  });
});

function PROGRAM0(datasetId: string) {
  return { sql: 'select 1', datasetId };
}

/** Run a statement that is expected to fail, and hand back the fault itself. */
async function faultOf(sql: string): Promise<SqlFault> {
  try {
    await engine.execute(PROGRAM(sql));
  } catch (err) {
    return err as SqlFault;
  }
  throw new Error(`Expected ${sql} to fail, and it did not.`);
}

describe('real SELECT execution', () => {
  it('returns real rows with real column names', async () => {
    const r = await engine.execute(
      PROGRAM('select id, name, salary from employees where id = 1'),
    );
    expect(r.output.provenance).toBe('real');
    expect(r.output.value.columns).toEqual(['id', 'name', 'salary']);
    expect(r.output.value.rows).toHaveLength(1);
    const [id, name, salary] = r.output.value.rows[0]!;
    expect(id).toBe(1);
    expect(typeof name).toBe('string');
    expect(typeof salary).toBe('number');
  });

  it('renders a date column as an ISO date string, not an object', async () => {
    const r = await engine.execute(PROGRAM('select hired_on from employees where id = 1'));
    expect(r.output.value.rows[0]?.[0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('keeps NULL as null rather than an empty string', async () => {
    const r = await engine.execute(
      PROGRAM('select id, dept_id from employees where dept_id is null order by id limit 1'),
    );
    expect(r.output.value.rows[0]?.[1]).toBeNull();
  });

  it('keeps two output columns that share a name, instead of collapsing them into one', async () => {
    // Regression: object-mode rows keyed by column name lost the first `name` of a join.
    const r = await engine.execute(
      PROGRAM('select e.name, e.id as eid, d.name from employees e join departments d on d.id = e.dept_id order by e.id limit 1'),
    );
    expect(r.output.value.columns).toEqual(['name', 'eid', 'name']);
    const row = r.output.value.rows[0]!;
    expect(row).toHaveLength(3);
    const direct = await engine.execute(
      PROGRAM(`select e.name as a, d.name as b from employees e join departments d on d.id = e.dept_id where e.id = ${String(row[1])}`),
    );
    expect([row[0], row[2]]).toEqual(direct.output.value.rows[0]);
    expect(row[0]).not.toEqual(row[2]);
  });

  it('is deterministic: the same query twice gives identical rows', async () => {
    const sql = 'select id, name, salary from employees order by salary desc, id limit 5';
    const a = await engine.execute(PROGRAM(sql));
    const b = await engine.execute(PROGRAM(sql));
    expect(a.output.value.rows).toEqual(b.output.value.rows);
  });

  it('runs WHERE, ORDER BY and GROUP BY for real', async () => {
    const where = await engine.execute(
      PROGRAM('select count(*) as n from employees where salary > 80000'),
    );
    const n = where.output.value.rows[0]?.[0] as number;
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(EMPLOYEE_ROWS);

    const order = await engine.execute(
      PROGRAM('select salary from employees order by salary desc limit 3'),
    );
    const salaries = order.output.value.rows.map((r) => r[0] as number);
    expect(salaries).toEqual([...salaries].sort((x, y) => y - x));

    const group = await engine.execute(
      PROGRAM('select dept_id, count(*) as n from employees group by dept_id order by dept_id limit 4'),
    );
    expect(group.output.value.columns).toEqual(['dept_id', 'n']);
    expect(group.output.value.rows).toHaveLength(4);
  });

  it('measures its own duration', async () => {
    const r = await engine.execute(PROGRAM('select count(*) as n from employees'));
    expect(r.metrics.queryMs).toBeGreaterThan(0);
  });
});

describe('real execution plans', () => {
  it('captures PostgreSQL’s own ANALYZE plan and tags it real', async () => {
    const r = await engine.execute(
      PROGRAM('select * from employees where salary > 120000'),
    );
    expect(r.enginePlan?.provenance).toBe('real');
    expect(r.planNodes.length).toBeGreaterThan(0);
    expect(r.metrics.planExecutionMs).toBeGreaterThan(0);
    // The plan is honest about being a second run: PostgreSQL cannot return rows and an
    // ANALYZE plan from one execution.
    expect(r.metrics.planFromSeparateRun).toBe(true);
  });

  it('reports a filter and the rows it removed, from the engine not from us', async () => {
    const r = await engine.execute(PROGRAM('select * from employees where salary > 120000'));
    const scan = r.planNodes.find((n) => n.filter !== null);
    expect(scan).toBeDefined();
    expect(scan?.rowsRemovedByFilter).toBeGreaterThan(0);
    expect(scan!.actualRows + scan!.rowsRemovedByFilter!).toBe(EMPLOYEE_ROWS);
  });

  it('records a plan digest in the reproducibility envelope', async () => {
    const r = await engine.execute(PROGRAM('select count(*) as n from employees'));
    expect(r.envelope.planDigest).toMatch(/:\d+/);
    expect(r.envelope.engineTag).toBe('pglite@0.6.1');
    expect(r.envelope.serverVersion).toMatch(/^PostgreSQL /);
    expect(r.envelope.datasetHash).toContain(SEED_VERSION);
  });
});

describe('stage reconciliation (S4’s refusal rule, against a real plan)', () => {
  it('shows a WHERE stage when a real plan node reports its exact row count', async () => {
    const r = await engine.execute(
      PROGRAM('select id from employees where salary > 120000'),
    );
    const where = r.timeline.steps.find((s) => s.label === 'WHERE');
    expect(where).toBeDefined();
    expect(where?.rowsOut?.provenance).toBe('derived');
    const rows = where!.rowsOut!.value;
    expect(r.planNodes.some((n) => n.actualRows === rows)).toBe(true);
  });

  it('always ends with a RESULT step the engine itself witnessed', async () => {
    const r = await engine.execute(PROGRAM('select id from employees limit 7'));
    const last = r.timeline.steps.at(-1)!;
    expect(last.label).toBe('RESULT');
    expect(last.rowsOut?.provenance).toBe('real');
    expect(last.rowsOut?.value).toBe(7);
  });

  it('refuses a stage no plan node corroborates, instead of inventing one', async () => {
    // FROM over the whole table: the planner pushes the filter into the scan, so no node
    // ever reports all 22,685 rows. The honest answer is that the stage did not exist.
    const r = await engine.execute(
      PROGRAM('select id from employees where salary > 120000'),
    );
    const refusedFrom = r.refusals.find((x) => x.label === 'FROM');
    expect(refusedFrom).toBeDefined();
    expect(refusedFrom?.reason).toMatch(/never existed as a separate step/);
    expect(r.timeline.steps.some((s) => s.label === 'FROM')).toBe(false);
    expect(r.envelope.refusalCount).toBeGreaterThan(0);
  });

  it('states a limitation rather than a stage when it cannot split the statement', async () => {
    const r = await engine.execute(PROGRAM('with q as (select 1 as a) select a from q'));
    expect(r.timelineLimitation).toMatch(/could not split this statement/);
    expect(r.timeline.steps.map((s) => s.label)).toEqual(['RESULT']);
  });
});

describe('errors, recovery and isolation', () => {
  it('reports a syntax error with PostgreSQL’s own message and offset', async () => {
    await expect(engine.execute(PROGRAM('select form employees'))).rejects.toBeInstanceOf(SqlFault);
    const err = await faultOf('selct 1');
    expect(err.message).toMatch(/syntax error/i);
    expect(err.offset).toBeGreaterThanOrEqual(0);
  });

  it('reports an unknown column honestly', async () => {
    const err = await faultOf('select nope from employees');
    expect(err.message).toMatch(/column "nope" does not exist/i);
  });

  it('still works after a failed query', async () => {
    await engine.execute(PROGRAM('select bad from employees')).catch(() => undefined);
    const r = await engine.execute(PROGRAM('select count(*) as n from employees'));
    expect(r.output.value.rows[0]?.[0]).toBe(EMPLOYEE_ROWS);
  });

  it('refuses to run a write statement', async () => {
    const err = await faultOf('update employees set salary = 0');
    expect(err.message).toMatch(/read statements only/);
    expect(err.remedy).toMatch(/SELECT/);
    const check = await engine.execute(PROGRAM('select min(salary) as m from employees'));
    expect(check.output.value.rows[0]?.[0]).toBeGreaterThan(0);
  });

  it('refuses an empty statement', async () => {
    await expect(engine.execute(PROGRAM('   '))).rejects.toThrow(/no SQL to run/);
  });

  it('keeps concurrent queries from being attributed to the wrong result', async () => {
    const [a, b, c] = await Promise.all([
      engine.execute(PROGRAM('select 1 as a')),
      engine.execute(PROGRAM("select 'two' as b")),
      engine.execute(PROGRAM('select 3 as c')),
    ]);
    expect(a.output.value.columns).toEqual(['a']);
    expect(a.output.value.rows[0]?.[0]).toBe(1);
    expect(b.output.value.columns).toEqual(['b']);
    expect(b.output.value.rows[0]?.[0]).toBe('two');
    expect(c.output.value.rows[0]?.[0]).toBe(3);
  });

  it('runs many sequential queries without drift', async () => {
    for (let i = 1; i <= 8; i++) {
      const r = await engine.execute(PROGRAM(`select count(*) as n from employees where id <= ${String(i * 100)}`));
      expect(r.output.value.rows[0]?.[0]).toBe(i * 100);
    }
  });
});

describe('disposal', () => {
  it('refuses to serve a disposed engine rather than returning stale rows', async () => {
    const db = (await PGlite.create()) as unknown as PGliteLike;
    const e = new PGliteSqlEngine(db, {
      datasetId: 'staffing-v2',
      datasetHash: 'sha256-test',
      contentVersion: 'test',
    });
    await e.prepare(PROGRAM('select 1'));
    expect(e.disposed).toBe(false);
    await e.dispose();
    expect(e.disposed).toBe(true);
    await expect(e.execute(PROGRAM('select 1'))).rejects.toBeInstanceOf(EngineDisposed);
  }, 60_000);
});

describe('date and time values', () => {
  it('with PGLITE_PARSERS, dates and timestamps come back as PostgreSQL wrote them, whatever the machine’s time zone', async () => {
    const db = (await PGlite.create({ parsers: PGLITE_PARSERS })) as unknown as PGliteLike;
    const r = relationFrom(
      await db.query("select date '2020-01-02' as d, timestamp '2020-12-30 00:00:00' as midnight, timestamp '2020-12-30 15:16:17' as afternoon", [], {
        rowMode: 'array',
      }),
    );
    expect(r.rows).toEqual([['2020-01-02', '2020-12-30 00:00:00', '2020-12-30 15:16:17']]);
  }, 120_000);
});
