import { describe, expect, it } from 'vitest';
import { decompose, joinPrefixes, normaliseSql, stageLadder } from './decompose.js';

describe('normaliseSql', () => {
  it('strips line comments, block comments and trailing semicolons', () => {
    expect(normaliseSql('select 1 -- hello\n;')).toBe('select 1');
    expect(normaliseSql('select /* a b */ 1;;  ')).toBe('select   1');
  });
});

describe('decompose', () => {
  it('splits a full statement at top level', () => {
    const c = decompose(
      'select dept_id, count(*) from employees where salary > 50000 group by dept_id having count(*) > 2 order by dept_id limit 10',
    );
    expect(c).not.toBeNull();
    expect(c?.from).toBe('employees');
    expect(c?.where).toBe('salary > 50000');
    expect(c?.groupBy).toBe('dept_id');
    expect(c?.having).toBe('count(*) > 2');
    expect(c?.orderBy).toBe('dept_id');
    expect(c?.limit).toBe('10');
  });

  it('ignores keywords inside a subquery', () => {
    const c = decompose('select * from (select id from employees where id < 5) as q where id > 1');
    expect(c?.from).toBe('(select id from employees where id < 5) as q');
    expect(c?.where).toBe('id > 1');
  });

  it('ignores keywords inside a string literal', () => {
    const c = decompose("select * from departments where name = 'from where'");
    expect(c?.from).toBe('departments');
    expect(c?.where).toBe("name = 'from where'");
  });

  it('does not treat a column named "wherever" as a WHERE clause', () => {
    const c = decompose('select wherever from employees');
    expect(c?.select).toBe('wherever');
    expect(c?.where).toBeNull();
  });

  // Refusing to guess is the point: a wrong split would produce a stage count that could
  // coincidentally reconcile and be shown as evidence of something that never happened.
  it.each([
    ['a set operation', 'select 1 union select 2'],
    ['a CTE', 'with q as (select 1) select * from q'],
    ['no FROM at all', 'select 1 + 1'],
    ['not a select', 'update employees set salary = 1'],
  ])('returns null for %s', (_label, sql) => {
    expect(decompose(sql)).toBeNull();
  });
});

describe('stageLadder', () => {
  it('measures FROM, WHERE and GROUP BY and nothing else', () => {
    const c = decompose('select dept_id from employees where salary > 1 group by dept_id order by dept_id limit 3');
    expect(stageLadder(c!).map((s) => s.label)).toEqual(['FROM', 'WHERE', 'GROUP BY']);
  });

  it('omits stages the statement does not have', () => {
    const c = decompose('select * from employees');
    expect(stageLadder(c!).map((s) => s.label)).toEqual(['FROM']);
  });

  it('carries HAVING into the GROUP BY measurement', () => {
    const c = decompose('select dept_id from employees group by dept_id having count(*) > 9');
    expect(stageLadder(c!)[1]?.countSql).toContain('having count(*) > 9');
  });
});

describe('join prefixes — the stages a fan-out is drawn between', () => {
  const from = (sql: string) => decompose(sql)!.from;

  it('splits a two-table join into the relation and the join', () => {
    const p = joinPrefixes(from('select * from departments d join budgets b on b.dept_id = d.id'));
    expect(p?.map((x) => x.label)).toEqual(['FROM', 'JOIN budgets']);
    expect(p?.[0]?.sql).toBe('departments d');
    expect(p?.[1]?.sql).toBe('departments d join budgets b on b.dept_id = d.id');
  });

  it('keeps each prefix countable, which is the only property the ladder needs', () => {
    const p = joinPrefixes(
      from(
        'select * from a join b on b.x = a.x join c on c.y = b.y where a.z = 1',
      ),
    );
    expect(p?.map((x) => x.sql)).toEqual([
      'a',
      'a join b on b.x = a.x',
      'a join b on b.x = a.x join c on c.y = b.y',
    ]);
  });

  it('carries the join type into the prefix rather than cutting it off', () => {
    const p = joinPrefixes(from('select * from a left join b on b.x = a.x'));
    expect(p?.[0]?.sql).toBe('a');
    expect(p?.[1]?.sql).toBe('a left join b on b.x = a.x');
  });

  it('refuses what it cannot split safely', () => {
    // No `on`: a cross or natural join's grain is exactly what a learner gets wrong, and a
    // guessed prefix here would be shown as evidence.
    expect(joinPrefixes('a cross join b')).toBeNull();
    expect(joinPrefixes('a natural join b')).toBeNull();
    expect(joinPrefixes('a join b using (x)')).toBeNull();
    expect(joinPrefixes('a, b')).toBeNull();
    expect(joinPrefixes('(select 1) t join b on b.x = t.x')).toBeNull();
    expect(joinPrefixes('departments d')).toBeNull();
  });

  it('gives the ladder one stage per join, ahead of WHERE and GROUP BY', () => {
    const c = decompose(
      'select d.name, count(*) from departments d join budgets b on b.dept_id = d.id ' +
        "where b.period = '2026-Q1' group by d.name",
    );
    expect(stageLadder(c!).map((s) => s.label)).toEqual([
      'FROM',
      'JOIN budgets',
      'WHERE',
      'GROUP BY',
    ]);
  });
});
