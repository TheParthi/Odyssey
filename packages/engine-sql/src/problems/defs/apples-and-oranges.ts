import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select sale_date,
       sum(case when fruit = 'apples' then sold_num else -sold_num end) as diff
from sales
group by sale_date
order by sale_date;`;

export const applesAndOranges: SqlProblemDef = {
  id: 'apples-and-oranges',
  title: 'Apples sold minus oranges sold, per day',
  catalogueIds: ['lc1445'],
  interpreted: true,
  area: 10,
  concepts: ['CASE inside SUM', 'a signed sum', 'pivoting two rows into one number', 'GROUP BY date'],
  tables: [
    {
      name: 'sales',
      meaning: 'One row per fruit per day at a market stall: how many apples or oranges were sold that day.',
      columns: [
        { name: 'sale_date', type: 'date', meaning: 'The day.' },
        { name: 'fruit', type: 'text', meaning: 'Either apples or oranges.' },
        { name: 'sold_num', type: 'integer', meaning: 'How many were sold.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Each day has an apples row and an oranges row; the answer is apples minus oranges, which can be negative or zero.',
      rows: {
        sales: [
          ['2026-05-01', 'apples', 10],
          ['2026-05-01', 'oranges', 8],
          ['2026-05-02', 'apples', 15],
          ['2026-05-02', 'oranges', 15],
          ['2026-05-03', 'apples', 20],
          ['2026-05-03', 'oranges', 0],
          ['2026-05-04', 'apples', 15],
          ['2026-05-04', 'oranges', 16],
        ],
      },
    },
    {
      id: 'rows-reordered',
      name: 'Oranges listed first',
      why: 'The rows arrive oranges-first; the sign must come from the fruit, not from the order of the rows.',
      rows: {
        sales: [
          ['2026-06-01', 'oranges', 3],
          ['2026-06-01', 'apples', 7],
        ],
      },
    },
    {
      id: 'closed',
      name: 'The stall never opened',
      why: 'No sales rows at all, so there is no day to report: an empty result.',
      rows: { sales: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['sale_date', 'diff'],
      rows: [['2026-05-01', 2], ['2026-05-02', 0], ['2026-05-03', 20], ['2026-05-04', -1]],
    },
    'rows-reordered': {
      columns: ['sale_date', 'diff'],
      rows: [['2026-06-01', 4]],
    },
    closed: {
      columns: ['sale_date', 'diff'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the day each result row describes.',
      why: 'The answer has one row per day.',
      how: 'sale_date is the grouping column.',
      alternatives: 'Format it with to_char for display; the date type sorts correctly as it is.',
      tradeoff: 'Keep the date type until display, so it sorts as a date.',
      when: 'Daily reports kept in the date type.',
    },
    {
      line: 2,
      what: 'Adds apples and subtracts oranges in one sum.',
      why: 'The difference for a day is apples minus oranges, which is the same as adding apples and adding negative oranges.',
      how: 'CASE gives +sold_num for an apples row and -sold_num for any other row; SUM adds the day’s two values. 2026-05-04: 15 + (-16) = -1.',
      alternatives: '`sum(case when fruit = \'apples\' then sold_num else 0 end) - sum(case when fruit = \'oranges\' then sold_num else 0 end)` computes the two totals separately.',
      tradeoff: 'One signed sum is shorter; two separate sums are easier to extend to more fruits.',
      when: 'Differences between categories stored on separate rows.',
    },
    {
      line: 3,
      what: 'Reads every sales row, both fruits.',
      why: 'Both fruits of each day are needed.',
      how: 'Eight sample rows reach grouping.',
      alternatives: 'A self-join of apples rows to oranges rows on the date gives the pair side by side.',
      tradeoff: 'The self-join needs both rows to exist; the sum does not.',
      when: 'Category data stored one row per category.',
    },
    {
      line: 4,
      what: 'Makes one group per day of trading.',
      why: 'Each day’s apples and oranges must be combined.',
      how: 'Four groups of two rows each in the sample.',
      alternatives: 'Group by sale_date and fruit for per-fruit totals instead.',
      tradeoff: 'Group by what the result row stands for.',
      when: 'Totals computed separately for each day.',
    },
    {
      line: 5,
      what: 'Sorts by day and ends the statement.',
      why: 'A chronological report reads like a diary.',
      how: 'Values of the date type sort in time order.',
      alternatives: 'Sort by diff to find the days with the biggest gap.',
      tradeoff: 'Time order for reading; diff order for ranking.',
      when: 'Time series read from oldest to newest.',
    },
  ],
  alternatives: [
    {
      name: 'Self-join of the two fruits',
      sql: `select a.sale_date, a.sold_num - o.sold_num as diff
from sales a
join sales o on o.sale_date = a.sale_date and o.fruit = 'oranges'
where a.fruit = 'apples'
order by a.sale_date;`,
      verdict: 'equivalent',
      explanation: 'Puts each day’s apples row next to its oranges row and subtracts. Agrees here because every day has both rows.',
      readability: 'Very direct when each day has exactly one row per fruit.',
      performance: 'A self-join; the reference needs a single pass.',
      prefer: 'The reference: it still works if a fruit row is missing (it would count as 0).',
    },
    {
      name: 'Oranges minus apples',
      sql: `select sale_date,
       sum(case when fruit = 'oranges' then sold_num else -sold_num end) as diff
from sales
group by sale_date
order by sale_date;`,
      verdict: 'differs',
      differsOn: ['sample', 'rows-reordered'],
      explanation: 'The sign is reversed on every day except where the two counts are equal (2026-05-02 gives 0 either way).',
      readability: 'Identical shape.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Fruit not grouped',
      sql: `select sale_date, fruit, sum(sold_num) as diff
from sales
group by sale_date;`,
      errorPattern: 'must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: 'SELECT `fruit`.',
      why: 'A day has two fruits; with only the day as the group, fruit has no single value.',
      diagnose: 'The message names fruit.',
      fix: 'Drop fruit from SELECT and let CASE use it inside the sum.',
      prevent: 'A column used only to decide a sign belongs inside the aggregate.',
    },
    {
      name: 'Plain SUM, no sign',
      sql: `select sale_date, sum(sold_num) as diff
from sales
group by sale_date
order by sale_date;`,
      errorPattern: null,
      differsOn: ['sample', 'rows-reordered'],
      what: 'No error; every day shows apples PLUS oranges.',
      where: '`sum(sold_num)` without CASE.',
      why: 'Nothing tells SUM which rows to subtract.',
      diagnose: 'Check a day by hand: 10 apples and 8 oranges should give 2, not 18.',
      fix: 'Negate the oranges inside the sum with CASE.',
      prevent: 'Ask what each row contributes, with which sign.',
    },
  ],
  experiments: [
    {
      name: 'Both totals side by side',
      hypothesis: 'Two conditional sums show the day’s apples and oranges as separate columns.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select sale_date,
       sum(case when fruit = 'apples' then sold_num else 0 end) as apples,
       sum(case when fruit = 'oranges' then sold_num else 0 end) as oranges
from sales
group by sale_date
order by sale_date;`,
      why: 'The two values per day turn into two columns of one row: a pivot.',
      conclusion: 'Conditional sums turn rows into columns.',
      changesResult: true,
    },
    {
      name: 'More oranges on 1 May',
      hypothesis: 'Changing the oranges sold on 2026-05-01 from 8 to 12 makes that day negative.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update sales set sold_num = 12 where sale_date = '2026-05-01' and fruit = 'oranges'"],
      why: '10 - 12 = -2.',
      conclusion: 'Only the changed day moves.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A market stall records apples and oranges sold each day, one row per fruit, and wants the daily difference.',
    statement: 'For every day, return the date and the number of apples sold minus the number of oranges sold (named diff), sorted by date.',
    objective: 'Combine two rows of a group into one number with a signed conditional sum.',
    assumptions: ['fruit is only apples or oranges.', 'Each day has one row per fruit.'],
    intuition: 'Count apples as plus and oranges as minus, then add up each day.',
    construction: ['Write CASE: +sold_num for apples, -sold_num otherwise.', 'SUM it per day.', 'Group by sale_date.', 'Sort.'],
    processing: 'Logically: FROM sales → GROUP BY sale_date → SELECT sale_date, SUM(signed sold_num) → ORDER BY sale_date.',
    complexity: 'One grouping pass over the rows: about O(n log n).',
    mistakes: ['Selecting fruit without grouping it.', 'Summing without a sign.', 'Reversing the subtraction.'],
    hints: ['What is 10 apples minus 8 oranges as a sum?', 'How can a row’s sign depend on its fruit?', 'What identifies a row of the answer?'],
    edgeCases: ['A difference of 0.', 'A negative difference.', 'No sales: empty result.'],
    practice: 'Return the days on which more oranges than apples were sold.',
  },
};
