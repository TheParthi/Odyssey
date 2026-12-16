import { describe, expect, it } from 'vitest';
import { AGGREGATE, parseFrom, parseSelectList, withoutSubqueries } from './logical-trace.js';

describe('parseFrom', () => {
  it('reads brackets and commas that sit inside an ON condition', () => {
    expect(parseFrom('cinema a join cinema b on abs(a.seat_id - b.seat_id) = 1')).toEqual([
      { table: 'cinema', name: 'a', join: null, on: null },
      { table: 'cinema', name: 'b', join: 'inner', on: 'abs(a.seat_id - b.seat_id) = 1' },
    ]);
    expect(parseFrom('teams t left join matches m on t.team_id in (m.host_team, m.guest_team)')).toEqual([
      { table: 'teams', name: 't', join: null, on: null },
      { table: 'matches', name: 'm', join: 'left', on: 't.team_id in (m.host_team, m.guest_team)' },
    ]);
  });

  it('still refuses a comma join, a subquery and a function in a table’s place', () => {
    for (const from of [
      'a, b',
      'a join (select * from b) x on x.id = a.id',
      'generate_series(1, 3) g',
      'a cross join generate_series(1, 3) g',
      '(a join b on b.id = a.id)',
      'a join b on b.id in (select id from c)',
    ]) {
      expect(parseFrom(from), from).toHaveProperty('refused');
    }
  });
});

describe('withoutSubqueries', () => {
  it('hides an aggregate that belongs to a subquery, so the outer SELECT is not taken for a grouped one', () => {
    expect(withoutSubqueries('(select sum(c.amount) from customer c where c.day <= d.day)')).toBe('(…)');
    expect(withoutSubqueries('round((select sum(x) from t) / 7.0, 2)')).toBe('round((…) / 7.0, 2)');
    expect(withoutSubqueries("coalesce((select max(p) from t where n = ')'), 10)")).toBe('coalesce((…), 10)');
  });

  it('keeps an aggregate of the outer query and ordinary brackets', () => {
    expect(withoutSubqueries('sum(case when s = 1 then a end)')).toBe('sum(case when s = 1 then a end)');
    expect(withoutSubqueries("count(*) filter (where s = 'x')")).toBe("count(*) filter (where s = '')");
  });
});

describe('parseSelectList', () => {
  it('keeps a quoted alias as written, so it can be re-run', () => {
    const list = parseSelectList('a.x as "2nd_item_fav_brand", b.y as total');
    expect(list?.items.map((i) => [i.alias, i.aliasSql])).toEqual([
      ['2nd_item_fav_brand', '"2nd_item_fav_brand"'],
      ['total', 'total'],
    ]);
  });
});

describe('AGGREGATE', () => {
  it('recognises the bitwise and statistical aggregates, so a SELECT of them alone is drawn as one group', () => {
    for (const e of ['bit_and(permissions)', 'bit_or(p)', 'bit_xor(p)', 'stddev(x)', 'var_pop(x)', 'json_agg(x)', 'count(*)']) {
      expect(AGGREGATE.test(e), e).toBe(true);
    }
    expect(AGGREGATE.test('permissions & 4'), 'a bitwise operator is not an aggregate').toBe(false);
  });
});
