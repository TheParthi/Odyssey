import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select (o.minute + 5) / 6 as interval_no,
       sum(o.order_count) as total_orders
from orders o
group by (o.minute + 5) / 6
order by interval_no;`;

export const sixMinuteIntervalOrders: SqlProblemDef = {
  id: 'six-minute-interval-orders',
  title: 'Orders per six-minute interval',
  catalogueIds: ['lc2893'],
  interpreted: false,
  area: 10,
  concepts: ['GROUP BY an expression', 'integer division as bucketing', 'SUM per bucket', 'off-by-one at bucket boundaries'],
  tables: [
    {
      name: 'orders',
      meaning: 'Orders a food-truck’s ordering app received during a lunch rush, counted minute by minute from the opening minute 1.',
      columns: [
        { name: 'minute', type: 'integer', primaryKey: true, meaning: 'Minute of the rush, starting at 1; the table always holds a whole number of six-minute blocks.' },
        { name: 'order_count', type: 'integer', meaning: 'How many orders arrived during that minute.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Twelve minutes make two intervals: minutes 1–6 total 23 orders and minutes 7–12 total 40.',
      rows: {
        orders: [
          [1, 2], [2, 5], [3, 0], [4, 7], [5, 3], [6, 6],
          [7, 9], [8, 4], [9, 8], [10, 1], [11, 11], [12, 7],
        ],
      },
    },
    {
      id: 'boundary-minutes',
      name: 'Busy boundaries and a quiet interval',
      why: 'Minutes 6, 12 and 18 carry most orders, so any off-by-one in the bucketing moves them; interval 2 has zero orders and must still appear with 0.',
      rows: {
        orders: [
          [1, 1], [2, 0], [3, 0], [4, 0], [5, 0], [6, 50],
          [7, 0], [8, 0], [9, 0], [10, 0], [11, 0], [12, 0],
          [13, 3], [14, 0], [15, 0], [16, 0], [17, 0], [18, 40],
        ],
      },
    },
    {
      id: 'no-minutes',
      name: 'App not open yet',
      why: 'With no minutes recorded there are no intervals at all, so the answer is empty rather than an interval with 0.',
      rows: { orders: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['interval_no', 'total_orders'],
      rows: [[1, 23], [2, 40]],
    },
    'boundary-minutes': {
      columns: ['interval_no', 'total_orders'],
      rows: [[1, 51], [2, 0], [3, 43]],
    },
    'no-minutes': {
      columns: ['interval_no', 'total_orders'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Turns each minute into its interval number, 1 for minutes 1–6, 2 for 7–12 and so on.',
      why: 'Adding 5 before an integer division by 6 rounds up, which is exactly how minutes map to six-minute blocks.',
      how: 'Minute 6: (6 + 5) / 6 = 11 / 6 = 1; minute 7: 12 / 6 = 2; minute 12: 17 / 6 = 2 in the sample.',
      alternatives: 'ceil(o.minute / 6.0)::int or (o.minute - 1) / 6 + 1 give the same interval numbers.',
      tradeoff: 'The +5 trick stays in integers; ceil with 6.0 reads more naturally but needs a cast back to integer.',
      when: 'Any time numbered items must be cut into fixed-size, 1-based buckets.',
    },
    {
      line: 2,
      what: 'Adds up the orders of the six minutes in each interval and names it total_orders.',
      why: 'The question asks for the total orders per interval, not the number of minutes.',
      how: 'Interval 1 of the sample: 2 + 5 + 0 + 7 + 3 + 6 = 23; interval 2: 9 + 4 + 8 + 1 + 11 + 7 = 40.',
      alternatives: 'count(*) would count minutes (always 6) instead of orders, which answers a different question.',
      tradeoff: 'SUM of an integer column returns bigint in PostgreSQL, which is safe from overflow.',
      when: 'Totals of a quantity column within groups.',
    },
    {
      line: 3,
      what: 'Reads every minute of the rush from the orders table, calling it o.',
      why: 'Every minute belongs to exactly one interval, so every row is needed.',
      how: 'The sample has twelve minute rows, which become two groups of six.',
      alternatives: 'A generate_series of interval numbers left-joined to orders would also list intervals with no rows at all.',
      tradeoff: 'Reading the table alone is enough because every minute has a row, even a minute with 0 orders.',
      when: 'Bucketing data that already has one row per slot.',
    },
    {
      line: 4,
      what: 'Makes one group per interval number.',
      why: 'The total is per interval, and the interval is computed, so the group key is the same expression as line 1.',
      how: 'Minutes 1–6 all give 1 and minutes 7–12 all give 2, so the sample forms two groups.',
      alternatives: 'group by 1 or group by interval_no refer to the select-list output and give the same groups in PostgreSQL.',
      tradeoff: 'Repeating the expression is portable and explicit; the position or alias is shorter but less clear.',
      when: 'Grouping by a derived value rather than a stored column.',
    },
    {
      line: 5,
      what: 'Lists intervals from first to last and ends the statement.',
      why: 'The question asks for ascending interval numbers, and each interval number appears once.',
      how: 'Interval 1 (23 orders) comes before interval 2 (40 orders).',
      alternatives: 'order by 1 sorts by the first column’s position and gives the same order.',
      tradeoff: 'Ordering by the alias is clearest; the position form breaks if columns move.',
      when: 'Time-ordered summaries where the bucket number is the natural reading order.',
    },
  ],
  alternatives: [
    {
      name: 'Ceiling of a decimal division',
      sql: `select ceil(o.minute / 6.0)::int as interval_no,
       sum(o.order_count) as total_orders
from orders o
group by ceil(o.minute / 6.0)::int
order by interval_no;`,
      verdict: 'equivalent',
      explanation: 'Dividing by 6.0 keeps the fraction, and CEIL rounds 6/6 to 1 and 7/6 up to 2, matching the interval rule.',
      readability: 'Says “round up” in words, which many readers find clearer than +5.',
      performance: 'A numeric division per row; negligible here.',
      prefer: 'Either; the integer form avoids casting back.',
    },
    {
      name: 'Counting minutes instead of orders',
      sql: `select (o.minute + 5) / 6 as interval_no,
       count(*) as total_orders
from orders o
group by (o.minute + 5) / 6
order by interval_no;`,
      verdict: 'differs',
      differsOn: ['sample', 'boundary-minutes'],
      explanation: 'COUNT(*) counts rows, and every interval has six minute rows, so each total is 6.',
      readability: 'Looks plausible because “orders” sounds like rows.',
      performance: 'The same.',
      prefer: 'The reference: order_count already holds how many orders each minute had.',
    },
  ],
  debugging: [
    {
      name: 'Plain division plus one',
      sql: `select o.minute / 6 + 1 as interval_no,
       sum(o.order_count) as total_orders
from orders o
group by o.minute / 6 + 1
order by interval_no;`,
      errorPattern: null,
      differsOn: ['sample', 'boundary-minutes'],
      what: 'No error; the last minute of each block slides into the next interval and an extra interval appears.',
      where: '`o.minute / 6 + 1` maps minute 6 to 2 and minute 12 to 3.',
      why: 'Minutes start at 1, not 0, so dividing the minute itself is off by one at every boundary.',
      diagnose: 'Check minute 6 by hand: it should be interval 1.',
      fix: 'Use (o.minute + 5) / 6, or (o.minute - 1) / 6 + 1.',
      prevent: 'Test bucketing formulas on the first and last item of a bucket.',
    },
    {
      name: 'MySQL DIV operator',
      sql: `select (o.minute + 5) div 6 as interval_no,
       sum(o.order_count) as total_orders
from orders o
group by 1
order by 1;`,
      errorPattern: 'syntax error at or near "6"',
      what: 'PostgreSQL refuses the statement.',
      where: '`(o.minute + 5) div 6`.',
      why: 'DIV is a MySQL operator; PostgreSQL has a div(a, b) function but no infix DIV, and its / already truncates for integers.',
      diagnose: 'A syntax error at or near "6": PostgreSQL read div as a column alias for (o.minute + 5) and then found a stray 6.',
      fix: 'Write (o.minute + 5) / 6, since both sides are integers.',
      prevent: 'Remember that PostgreSQL integer / integer is already integer division.',
    },
  ],
  experiments: [
    {
      name: 'A rush in the sixth minute',
      hypothesis: 'Raising minute 6 from 6 to 30 orders changes only interval 1, from 23 to 47.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update orders set order_count = 30 where minute = 6'],
      why: 'Minute 6 belongs to interval 1 because (6 + 5) / 6 = 1.',
      conclusion: 'The last minute of a block stays in that block; the formula puts boundaries in the right place.',
      changesResult: true,
    },
    {
      name: 'Group by position',
      hypothesis: 'Writing group by 1 instead of repeating the expression gives the same groups.',
      caseId: 'boundary-minutes',
      before: REFERENCE,
      after: `select (o.minute + 5) / 6 as interval_no,
       sum(o.order_count) as total_orders
from orders o
group by 1
order by interval_no;`,
      why: 'In PostgreSQL GROUP BY 1 means the first output column, which is the same interval expression.',
      conclusion: 'Positional grouping is a shorthand, not a different query; the expression form is more explicit.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A food truck’s ordering app logs how many orders arrive each minute of the lunch rush; the owner wants totals per six-minute block to plan how many cooks to put on the grill.',
    statement: 'Minutes 1–6 form interval 1, minutes 7–12 interval 2, and so on. Return interval_no and total_orders, the sum of order_count over the minutes of each interval, ordered by interval_no.',
    objective: 'Bucket a 1-based number into fixed-size groups with integer division, then sum within each bucket.',
    assumptions: ['Minutes start at 1 and run without gaps, and the row count is a multiple of 6.', 'A minute with no orders has a row with order_count 0.'],
    intuition: 'If minutes started at 0, minute / 6 would be the block; shifting by +5 and dividing by 6 is the 1-based “round up” version, so 1–6 land on 1 and 7–12 on 2.',
    construction: ['Compute (minute + 5) / 6 as interval_no.', 'Sum order_count as total_orders.', 'Group by the same interval expression.', 'Order by interval_no.'],
    processing: 'FROM orders → compute the interval per row → GROUP BY interval → SUM per group → SELECT → ORDER BY interval_no.',
    complexity: 'One scan and one grouping pass: O(n) with hashing, or O(n log n) with a sort.',
    mistakes: ['minute / 6 + 1, which is off by one at every boundary.', 'COUNT(*) instead of SUM(order_count).', 'MySQL’s DIV operator.'],
    hints: ['Which interval should minute 6 be in? Minute 7?', 'What is 11 / 6 with integers in PostgreSQL?', 'Is order_count a number to add or a row to count?'],
    edgeCases: ['The last minute of a block (6, 12, 18).', 'An interval whose minutes all have 0 orders still shows 0.', 'No rows: empty answer.'],
    postgresNotes: ['PostgreSQL integer / integer truncates (11 / 6 = 1); MySQL returns a decimal and uses DIV for integer division. Multiply by 1.0 or cast when you need the fraction.', 'MySQL’s FLOOR((minute + 5) / 6) needs no FLOOR in PostgreSQL because the division already truncates.'],
    practice: 'Change the block size to 10 minutes and also return the busiest minute in each interval.',
  },
};
