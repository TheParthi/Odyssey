import { describe, expect, it } from 'vitest';
import { decompose, normaliseSql, stageLadder } from './decompose.js';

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
