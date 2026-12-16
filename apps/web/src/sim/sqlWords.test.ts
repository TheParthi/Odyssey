import { describe, expect, it } from 'vitest';
import { ask, sortedBy, workedOut } from './sqlWords.js';

describe('a condition in plain words', () => {
  it.each([
    ['salary > 3000 AND dept IS NOT NULL', 'salary is more than 3000 and dept is filled in'],
    ["name NOT LIKE 'M%'", "name does not look like 'M%'"],
    ['day BETWEEN 1 AND 5', 'day is from 1 to 5'],
    ["category NOT IN ('Toys', 'Garden')", "category is not one of 'Toys', 'Garden'"],
    ['population >= 25000000', 'population is at least 25,000,000'],
    ['id % 2 = 1', 'id is odd'],
    ['mod(id, 2) = 0', 'id is even'],
    ['count(distinct student) >= 5', 'the number of different student is at least 5'],
    ['not exists (select 1 from orders o where o.id = c.id)', 'no matching row is found by the inner question'],
    ['pay = (select max(pay) from staff)', 'pay is the inner answer'],
    ["note = 'a > b (x)'", "note is 'a > b (x)'"],
    ['extract(year from sold_on) = 2020', 'the year of sold_on is 2020'],
  ])('%s', (sql, said) => expect(ask(sql)).toBe(said));
});

describe('how a column is made', () => {
  it.each([
    ['sum(price * units)', 'the total price times units'],
    ["sum(case when kind = 'A' then 1 else 0 end)", "the number of rows where kind is 'A'"],
    ["case when x > 1 then 'big' else 'small' end", "'big' when x is more than 1, and otherwise 'small'"],
    ['coalesce(bonus, 0)', 'bonus (or 0 if that is empty)'],
    ['round(avg(stars), 2)', 'the average stars, rounded to 2 decimal places'],
    ["count(*) filter (where status = 'done')", "the number of rows, counting only rows where status is 'done'"],
    ['(select count(*) from t where t.id = s.id)', 'the answer to a small question asked again for this row'],
  ])('%s', (sql, said) => expect(workedOut(sql)).toBe(said));

  it('says nothing rather than half of it', () => {
    expect(workedOut("regexp_replace(name, 'a', 'b')")).toBeNull();
    expect(workedOut('rank() over (order by pay)')).toBeNull();
  });
});

it('says an order', () => expect(sortedBy('salary desc, name')).toBe('salary (biggest first), then name'));
