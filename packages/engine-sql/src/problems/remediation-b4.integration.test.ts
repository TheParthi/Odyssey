// Regression tests for audit defects D-021 and D-022 (Batch 4 remediation, 20 Dec 2026).
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SQL_PROBLEMS } from './registry.js';

const byId = (id: string) => {
  const p = SQL_PROBLEMS.find((x) => x.id === id);
  if (p === undefined) throw new Error(`no problem ${id}`);
  return p;
};

let db: PGlite;
beforeAll(async () => {
  db = await PGlite.create();
}, 120_000);
afterAll(async () => {
  await db.close();
});

describe('D-022: department-rank-percentage prints every percentage with two decimals', () => {
  const p = byId('department-rank-percentage');
  const rowsOf = async (sql: string) => {
    await db.exec('drop table if exists students; create table students(student_id int primary key, department_id int, mark int)');
    const sample = p.cases.find((c) => c.id === 'sample');
    if (sample === undefined) throw new Error('no sample');
    for (const r of sample.rows.students ?? []) await db.query('insert into students values ($1, $2, $3)', [...r]);
    const res = await db.query<{ percentage: string }>(sql);
    return res.rows.map((r) => String(r.percentage));
  };

  it('the reference gives 0.00, not 0, for the student alone in a department', async () => {
    const got = await rowsOf(p.reference);
    expect(got.at(-1)).toBe('0.00');
    for (const v of got) expect(v).toMatch(/^\d+\.\d{2}$/);
    expect(p.expected.sample?.rows.at(-1)).toEqual([301, 30, '0.00']);
  });

  it('negative control: the old coalesce(round(…, 2), 0) form gives the scale-less 0 the judge compares as different text', async () => {
    const old = p.reference.replace('2), 0.00) as percentage', '2), 0) as percentage');
    expect(old).not.toBe(p.reference);
    const got = await rowsOf(old);
    expect(got.at(-1)).toBe('0');
  });
});

describe('D-021: free-seat-streaks states the complexity the plan actually has', () => {
  const p = byId('free-seat-streaks');
  const alt = p.alternatives.find((a) => a.name === 'Neighbours as an IN list');

  it('the text says O(n²) for abs() and O(n log n) only for the index-friendly form', () => {
    expect(p.teaching.complexity).toContain('O(n²)');
    expect(p.teaching.complexity).toContain('in (a.seat_id − 1, a.seat_id + 1)');
    expect(alt?.verdict).toBe('equivalent');
  });

  it('EXPLAIN: abs() is a nested loop with a join filter; the IN form probes the primary-key index', async () => {
    await db.exec('drop table if exists cinema; create table cinema(seat_id int primary key, free boolean)');
    await db.exec('insert into cinema select g, (g % 3 <> 0) from generate_series(1, 20000) g; analyze cinema;');
    const plan = async (sql: string) => (await db.query<{ 'QUERY PLAN': string }>(`explain ${sql}`)).rows.map((r) => r['QUERY PLAN']).join('\n');
    const ref = await plan(p.reference);
    expect(ref).toContain('Nested Loop');
    expect(ref).toMatch(/Join Filter: \(abs\(/);
    if (alt === undefined) throw new Error('missing alternative');
    const fast = await plan(alt.sql);
    expect(fast).toMatch(/Index Cond: \(seat_id = ANY/);
    expect(fast).not.toContain('Join Filter');
    // Same rows on 20,000 seats.
    const a = await db.query(p.reference, [], { rowMode: 'array' });
    const b = await db.query(alt.sql, [], { rowMode: 'array' });
    expect(b.rows).toEqual(a.rows);
    expect(a.rows.length).toBe(13334);
  }, 120_000);

  it('scaling: doubling the seats roughly quadruples abs() time but not the IN form', async () => {
    if (alt === undefined) throw new Error('missing alternative');
    const time = async (sql: string, n: number) => {
      await db.exec(`delete from cinema; insert into cinema select g, (g % 3 <> 0) from generate_series(1, ${String(n)}) g; analyze cinema;`);
      const t0 = performance.now();
      await db.query(sql);
      return performance.now() - t0;
    };
    const s1 = await time(p.reference, 3000);
    const s2 = await time(p.reference, 6000);
    const f1 = await time(alt.sql, 3000);
    const f2 = await time(alt.sql, 6000);
    expect(s2 / s1).toBeGreaterThan(2.5);
    expect(f2).toBeLessThan(s2 / 5);
    expect(f1).toBeLessThan(s1);
  }, 120_000);
});
