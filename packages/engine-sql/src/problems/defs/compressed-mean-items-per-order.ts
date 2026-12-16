import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select round(sum(item_count * order_occurrences)::numeric
             / sum(order_occurrences), 2) as average_items_per_order
from orders;`;

export const compressedMeanItemsPerOrder: SqlProblemDef = {
  id: 'compressed-mean-items-per-order',
  title: 'Average items per order from a compressed order log',
  catalogueIds: ['lc2985'],
  interpreted: false,
  area: 9,
  concepts: ['a weighted average from SUM over SUM', 'aggregate with no GROUP BY returns one row', 'integer division traps', 'ROUND needs numeric'],
  tables: [
    {
      name: 'orders',
      meaning: 'A print shop’s compressed order log: instead of one row per order, each row says how many orders had a given number of items.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Number of this summary row in the compressed log.' },
        { name: 'item_count', type: 'integer', meaning: 'How many items each order in this row contained.' },
        { name: 'order_occurrences', type: 'integer', meaning: 'How many separate orders contained exactly item_count items.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Most orders hold one or two items while a few hold many; 534 items over 290 orders gives 1.84, far below the plain average of the item_count column (3.80).',
      rows: {
        orders: [
          [11, 1, 140],
          [12, 2, 95],
          [13, 3, 40],
          [14, 5, 12],
          [15, 8, 3],
        ],
      },
    },
    {
      id: 'exact-half-cent',
      name: 'A mean that ends exactly on a half',
      why: 'Nine items over eight orders is exactly 1.125, so the rounding rule decides between 1.12 and 1.13, and integer division would collapse it to 1.',
      rows: {
        orders: [
          [31, 1, 7],
          [32, 2, 1],
        ],
      },
    },
    {
      id: 'single-row',
      name: 'Only one kind of order',
      why: 'With a single summary row the weighted and the plain average agree, so this case shows the weighting only matters when rows have different weights.',
      rows: {
        orders: [[41, 4, 26]],
      },
    },
    {
      id: 'no-orders',
      name: 'Empty log',
      why: 'With no rows there is nothing to average, so the single answer row holds NULL rather than disappearing or failing on a division by zero.',
      rows: { orders: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['average_items_per_order'],
      rows: [['1.84']],
    },
    'exact-half-cent': {
      columns: ['average_items_per_order'],
      rows: [['1.13']],
    },
    'single-row': {
      columns: ['average_items_per_order'],
      rows: [['4.00']],
    },
    'no-orders': {
      columns: ['average_items_per_order'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Adds up the total number of items across every order the log stands for, as an exact decimal.',
      why: 'Each row stands for order_occurrences orders of item_count items, so its items are the product of the two columns.',
      how: 'In the sample: 1×140 + 2×95 + 3×40 + 5×12 + 8×3 = 140 + 190 + 120 + 60 + 24 = 534 items, cast to numeric.',
      alternatives: 'Multiplying by 1.0 instead of casting (sum(...) * 1.0) also turns the integer total into a numeric value.',
      tradeoff: 'The explicit ::numeric cast states the intent clearly; the 1.0 trick is shorter but easier to miss when reading.',
      when: 'Whenever a total must later be divided by another integer total and the fraction matters to the answer.',
    },
    {
      line: 2,
      what: 'Divides the item total by the number of orders, rounds to two decimals and names the column.',
      why: 'The mean per order is total items over total orders; the orders are the sum of order_occurrences, not the row count.',
      how: 'In the sample 534 / 290 = 1.8413…, which ROUND turns into 1.84; the exact-half case gives 9 / 8 = 1.125, which rounds to 1.13.',
      alternatives: 'avg(item_count) would ignore the weights and give 3.80 on the sample, which is the average of the row labels, not of the orders.',
      tradeoff: 'SUM over SUM is the correct weighted mean; a plain AVG is simpler but only right when every row has the same weight.',
      when: 'Any weighted average where each row summarises several real events with a count column.',
    },
    {
      line: 3,
      what: 'Reads every row of the compressed log, with no grouping, so the whole table becomes one group.',
      why: 'The question asks for one overall value, so no GROUP BY is needed and exactly one row comes back.',
      how: 'All five sample rows feed the two sums; on an empty table both sums are NULL and the answer row holds NULL.',
      alternatives: 'Adding a WHERE clause (for example item_count > 0) would restrict which orders count toward the mean.',
      tradeoff: 'An aggregate without GROUP BY always returns one row, which is right here but surprises people expecting an empty result.',
      when: 'Single summary figures over a whole table, such as a total, a mean or a spread.',
    },
  ],
  alternatives: [
    {
      name: 'Multiply by 1.0 instead of casting',
      sql: `select round(sum(item_count * order_occurrences) * 1.0
             / sum(order_occurrences), 2) as average_items_per_order
from orders;`,
      verdict: 'equivalent',
      explanation: 'Multiplying the integer total by the numeric literal 1.0 makes the division numeric, exactly like the cast.',
      readability: 'A common idiom, but the reason for the 1.0 is invisible unless you already know the integer division trap.',
      performance: 'The same single pass over the table.',
      prefer: 'The explicit cast, because it documents why the conversion is there.',
    },
    {
      name: 'Plain average of item_count',
      sql: `select round(avg(item_count), 2) as average_items_per_order
from orders;`,
      verdict: 'differs',
      differsOn: ['sample', 'exact-half-cent'],
      explanation: 'AVG treats every summary row as one order, so a row standing for 140 orders counts the same as a row standing for 3.',
      readability: 'Shorter and tempting, but it answers a different question: the mean of the distinct order sizes.',
      performance: 'The same single pass.',
      prefer: 'The reference: the log is compressed, so each row must be weighted by its occurrences.',
    },
  ],
  debugging: [
    {
      name: 'Integer division of the two sums',
      sql: `select round(sum(item_count * order_occurrences) / sum(order_occurrences), 2) as average_items_per_order
from orders;`,
      errorPattern: null,
      differsOn: ['sample', 'exact-half-cent'],
      what: 'No error, but the answer is a whole number with .00, such as 1.00 instead of 1.84 on the sample.',
      where: 'The division of sum(...) by sum(order_occurrences), where both sides are integers (bigint).',
      why: 'PostgreSQL divides two integers as integers and throws the fraction away before ROUND ever sees it.',
      diagnose: 'Every result ends in .00 even when the true mean is clearly fractional.',
      fix: 'Cast the numerator to numeric (or multiply by 1.0) before dividing.',
      prevent: 'Whenever you divide counts or sums of integers, make one side numeric first.',
    },
    {
      name: 'Rounding a double precision value',
      sql: `select round(sum(item_count * order_occurrences)::float / sum(order_occurrences), 2) as average_items_per_order
from orders;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement with an error about round.',
      where: 'round(... ::float ..., 2): the value being rounded is double precision.',
      why: 'PostgreSQL only offers round(value, places) for numeric; MySQL accepts it for floats too.',
      diagnose: 'The error names round(double precision, integer) as a function that does not exist.',
      fix: 'Cast to numeric instead of float, or cast the float result to numeric before rounding.',
      prevent: 'Use numeric for money and decimal answers, and only round numeric values.',
    },
  ],
  experiments: [
    {
      name: 'Every order happens twice as often',
      hypothesis: 'Doubling every order_occurrences value doubles both the items and the orders, so the mean stays 1.84.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update orders set order_occurrences = order_occurrences * 2'],
      changesResult: false,
      why: 'The numerator becomes 1068 and the denominator 580; their ratio is still 1.8413….',
      conclusion: 'A weighted mean depends on the relative weights, not on their absolute size.',
    },
    {
      name: 'One very large order arrives',
      hypothesis: 'A single order with 20 items raises the total to 554 items over 291 orders, nudging the mean up to about 1.90.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into orders (order_id, item_count, order_occurrences) values (16, 20, 1)'],
      changesResult: true,
      why: 'The new row adds 20 items and 1 order: 554 / 291 = 1.9037…, which rounds to 1.90.',
      conclusion: 'Rare large orders move the mean in proportion to their weight, so one order barely moves it compared with a heavy row.',
    },
  ],
  teaching: {
    scenario: 'A print shop stores its order history compactly: one row per order size, with a count of how many orders had that size. The manager wants the true average number of items in an order.',
    statement: 'Return one value, average_items_per_order: the total number of items across all orders divided by the total number of orders, where each row stands for order_occurrences orders of item_count items. Round to two decimals.',
    objective: 'Compute a weighted average as SUM(value × weight) / SUM(weight), avoiding integer division and rounding a numeric value.',
    assumptions: ['item_count and order_occurrences are non-negative whole numbers.', 'ROUND rounds a numeric half away from zero, so 1.125 becomes 1.13.', 'An empty log yields NULL, because there are no orders to average.'],
    intuition: 'Expand the log in your head: a row (2 items, 95 orders) is 95 orders of 2 items, which is 190 items. Add all items, add all orders, and divide.',
    construction: ['Multiply item_count by order_occurrences on each row to get that row’s items.', 'Sum the items and cast to numeric.', 'Divide by the sum of order_occurrences.', 'Round to two decimals and name the column average_items_per_order.'],
    processing: 'FROM orders → (no WHERE, no GROUP BY: one group of all rows) → SUM of products and SUM of weights → division → ROUND → SELECT one row.',
    complexity: 'A single pass over the table, O(n) in the number of summary rows, with constant extra memory.',
    mistakes: ['Using avg(item_count), which ignores the weights.', 'Dividing two integer sums, which truncates the fraction.', 'Rounding a double precision value, which PostgreSQL rejects.'],
    hints: ['How many items do the 95 two-item orders contain in total?', 'Is the number of orders the number of rows, or something else?', 'What does 534 / 290 return when both are integers?'],
    edgeCases: ['A mean ending exactly on a half cent (1.125).', 'A single summary row, where the weights do not matter.', 'An empty log, which returns one row holding NULL.'],
    postgresNotes: ['PostgreSQL ROUND(x, n) only accepts numeric: cast a double precision value (or an average of floats) to numeric first.', 'PostgreSQL integer / integer truncates (5 / 2 = 2) where MySQL returns a decimal, so cast or multiply by 1.0 before dividing.'],
    practice: 'Also return the total number of orders and the total number of items next to the average, as two more columns in the same row.',
  },
};
