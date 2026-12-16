import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select o.order_id
from orders_details o
group by o.order_id
having max(o.quantity) > all (select avg(x.quantity) from orders_details x group by x.order_id)
order by o.order_id;`;

export const imbalancedOrderQuantities: SqlProblemDef = {
  id: 'imbalanced-order-quantities',
  title: 'Orders whose largest line beats every order’s average',
  catalogueIds: ['lc1867'],
  interpreted: false,
  area: 9,
  concepts: [
    'MAX and AVG per order with GROUP BY',
    '> ALL compares with every value a subquery returns',
    'beating every average is beating the largest average',
    'integer division versus avg in PostgreSQL',
  ],
  tables: [
    {
      name: 'orders_details',
      meaning: 'Lines of wholesale orders placed with a stationery supplier: how many units of each product an order asked for.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'The order the line belongs to.' },
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'The product ordered on this line; each product appears at most once per order.' },
        { name: 'quantity', type: 'integer', meaning: 'Number of units of the product in the order.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Averages are 7, 9, 8 and 10, so the bar is 10. Orders 1 (largest line 12) and 3 (largest line 15) clear it; order 4’s single line of 10 only equals it.',
      rows: {
        orders_details: [
          [1, 201, 12],
          [1, 202, 4],
          [1, 203, 5],
          [2, 201, 9],
          [2, 204, 9],
          [3, 202, 3],
          [3, 205, 15],
          [3, 206, 6],
          [4, 207, 10],
        ],
      },
    },
    {
      id: 'tie-and-top-order',
      name: 'A tie with the bar, and the top order beating itself',
      why: 'Order 10 has the highest average, 12, and its own largest line 14 beats it, so it is listed. Order 11’s largest line is exactly 12 and must be left out; order 12 has a low average but a 13.',
      rows: {
        orders_details: [
          [10, 301, 10],
          [10, 302, 14],
          [11, 301, 12],
          [11, 303, 1],
          [12, 304, 13],
          [12, 305, 1],
          [12, 306, 1],
        ],
      },
    },
    {
      id: 'nobody-above',
      name: 'Nobody clears the bar',
      why: 'Order 20 orders 6 of everything, so its average and largest line are both 6, which is also the bar; order 21’s line of 5 is lower. The answer is empty.',
      rows: {
        orders_details: [
          [20, 401, 6],
          [20, 402, 6],
          [21, 403, 5],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['order_id'],
      rows: [[1], [3]],
    },
    'tie-and-top-order': {
      columns: ['order_id'],
      rows: [[10], [12]],
    },
    'nobody-above': {
      columns: ['order_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of each order that turns out to be imbalanced.',
      why: 'The question asks only for the order ids, one row per qualifying order.',
      how: 'In the sample this produces orders 1 and 3 and nothing else.',
      alternatives: 'Selecting max(o.quantity) as well would show the line that cleared the bar, useful while checking.',
      tradeoff: 'Extra columns help debugging but would not match the requested output shape.',
      when: 'Questions that ask which groups pass a test, not the values behind it.',
    },
    {
      line: 2,
      what: 'Reads every order line from orders_details, calling the table o.',
      why: 'Both the largest line and the average of an order come from its lines in this one table.',
      how: 'The sample has nine lines spread over four orders, 201 to 207 being products.',
      alternatives: 'There is no separate orders table, so the lines are the only source of order ids.',
      tradeoff: 'Reading one table is simple; the subquery reads it a second time for the averages.',
      when: 'Per-order statistics computed from line items.',
    },
    {
      line: 3,
      what: 'Makes one group per order so MAX can be taken over that order’s lines.',
      why: 'Imbalance is a property of an order, so each order must become one row.',
      how: 'Order 3’s lines 3, 15 and 6 form one group whose maximum is 15.',
      alternatives: 'No other column is selected, so grouping by order_id alone is complete and drawable.',
      tradeoff: 'Grouping removes the individual lines, which is fine because only the maximum is needed.',
      when: 'Any test applied to a group’s aggregate rather than to single rows.',
    },
    {
      line: 4,
      what: 'Keeps an order only if its largest line is greater than every order’s average.',
      why: 'Being greater than all averages is the definition of imbalanced in the question, with a strict comparison.',
      how: 'The subquery returns 7, 9, 8 and 10 in the sample; 12 and 15 beat all four, while order 4’s 10 does not beat 10.',
      alternatives: 'max(o.quantity) > (select max(t.a) from (select avg(quantity) as a … group by order_id) t) compares with the largest average directly.',
      tradeoff: '> ALL avoids a derived table and keeps one SELECT, but readers must know that ALL means every row returned.',
      when: 'Comparing a group against a whole list of other groups’ values.',
    },
    {
      line: 5,
      what: 'Sorts the qualifying orders by number and ends the statement.',
      why: 'Any order is accepted; numeric order makes the result easy to read and compare.',
      how: 'Orders 1 and 3 are listed in that order for the sample.',
      alternatives: 'Ordering by max(o.quantity) desc would show the most lopsided order first instead.',
      tradeoff: 'Key order is neutral and does not suggest a ranking the question never asked for.',
      when: 'Presenting a short list of ids where the order does not matter.',
    },
  ],
  alternatives: [
    {
      name: 'Largest average from a CTE',
      sql: `with order_stats as (
  select order_id, max(quantity) as max_quantity, avg(quantity) as avg_quantity
  from orders_details
  group by order_id
)
select order_id
from order_stats
where max_quantity > (select max(avg_quantity) from order_stats)
order by order_id;`,
      verdict: 'equivalent',
      explanation: 'Being above every average is the same as being above the largest one, so the CTE computes both statistics once and compares each maximum with the top average.',
      readability: 'Names the per-order statistics, which reads close to the definition.',
      performance: 'Groups the table once instead of once per outer group.',
      prefer: 'Either; the CTE when the statistics are reused, the reference to stay within one SELECT.',
    },
    {
      name: 'Greater than or equal',
      sql: `select o.order_id
from orders_details o
group by o.order_id
having max(o.quantity) >= all (select avg(x.quantity) from orders_details x group by x.order_id)
order by o.order_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'tie-and-top-order', 'nobody-above'],
      explanation: 'An order whose largest line exactly equals the top average is let in: order 4 in the sample, order 11 in the tie case, and order 20, whose lines are all equal, in the last case.',
      readability: 'One character away from the reference.',
      performance: 'Identical.',
      prefer: 'The reference: the question asks for strictly greater.',
    },
    {
      name: 'Integer average',
      sql: `select o.order_id
from orders_details o
group by o.order_id
having max(o.quantity) > all (select sum(x.quantity) / count(*) from orders_details x group by x.order_id)
order by o.order_id;`,
      verdict: 'equivalent',
      explanation: 'sum / count on integers drops the fraction, so an average of 11.5 becomes 11. A whole-number maximum is above 11.5 exactly when it is above 11, so the answer never changes here, even though the averages are wrong.',
      readability: 'Looks like the definition but hides a truncation.',
      performance: 'The same.',
      prefer: 'avg, which returns numeric in PostgreSQL; the truncated average only happens to be harmless for this comparison.',
    },
  ],
  debugging: [
    {
      name: 'Nested aggregate',
      sql: `select o.order_id
from orders_details o
group by o.order_id
having max(o.quantity) > max(avg(o.quantity));`,
      errorPattern: 'aggregate function calls cannot be nested',
      what: 'PostgreSQL refuses the statement.',
      where: 'max(avg(o.quantity)) in HAVING.',
      why: 'Inside one GROUP BY, avg is already per order; a second aggregate over those results needs its own query level.',
      diagnose: 'An error saying aggregate function calls cannot be nested.',
      fix: 'Compute the averages in a subquery and compare with > ALL, or take max over a CTE.',
      prevent: 'Each query level aggregates once; an aggregate of aggregates needs another level.',
    },
    {
      name: 'Overall average of all lines',
      sql: `select o.order_id
from orders_details o
group by o.order_id
having max(o.quantity) > (select avg(x.quantity) from orders_details x)
order by o.order_id;`,
      errorPattern: null,
      differsOn: ['sample', 'tie-and-top-order', 'nobody-above'],
      what: 'No error, but far too many orders qualify.',
      where: 'The subquery averages every line of every order instead of one average per order.',
      why: 'The overall average (73 / 9, about 8.1, in the sample) is lower than the largest per-order average, 10.',
      diagnose: 'Order 4, whose only line is 10, appears although its average is the top average.',
      fix: 'Group the subquery by order_id and require the maximum to beat all of the results.',
      prevent: 'Read “average of every order” as one average per order, then compare with all of them.',
    },
  ],
  experiments: [
    {
      name: 'Raise the bar',
      hypothesis: 'A new order whose single line is 20 makes the bar 20, so neither order 1 nor order 3 qualifies any more.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into orders_details (order_id, product_id, quantity) values (5, 208, 20)'],
      why: 'Order 5’s average is 20 and no largest line is above 20, including order 5’s own.',
      conclusion: 'One balanced but large order can make the answer empty, because every order is compared with the highest average.',
      changesResult: true,
    },
    {
      name: 'Show the statistics',
      hypothesis: 'Listing each order’s maximum and average shows why only orders 1 and 3 pass.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select o.order_id, max(o.quantity) as max_quantity, round(avg(o.quantity), 2) as avg_quantity
from orders_details o
group by o.order_id
order by o.order_id;`,
      why: 'The averages are 7, 9, 8 and 10; only the maxima 12 and 15 are above 10.',
      conclusion: 'The filter is a comparison of each maximum with the largest value in the average column.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A stationery supplier wants to find wholesale orders dominated by one product line, because those orders are packed and shipped differently.',
    statement: 'An order’s average quantity is its total units divided by its number of products, and its maximum quantity is its largest line. An order is imbalanced when its maximum is strictly greater than the average quantity of every order, its own included. Return the order_id of every imbalanced order, in any order.',
    objective: 'Compare a per-group maximum with every value of a per-group average using > ALL.',
    assumptions: ['Each product appears at most once per order, so the number of lines is the number of products.', 'Quantities are positive whole numbers.'],
    intuition: 'Being greater than every order’s average is the same as being greater than the largest average, so find that bar and keep the orders whose biggest line clears it.',
    construction: ['Group the lines by order and take max(quantity).', 'Write a subquery that returns avg(quantity) per order.', 'Keep groups whose maximum is > ALL of those averages.', 'Return order_id.'],
    processing: 'FROM orders_details → GROUP BY order → HAVING max > ALL (subquery: GROUP BY order → AVG) → SELECT order_id → ORDER BY.',
    complexity: 'Two grouping passes over the lines, about O(n), plus comparing each order with the list of averages, O(orders²) at worst.',
    mistakes: ['Using the average of all lines instead of one average per order.', 'Using >= instead of >.', 'Nesting max(avg(...)) in one query level.'],
    hints: ['What single number must a maximum beat to beat every average?', 'What does > ALL do with a list of values?', 'What happens when an order’s lines are all equal?'],
    edgeCases: ['A maximum exactly equal to the top average is not enough.', 'The order with the top average can still qualify through its own big line.', 'An order with one line has maximum equal to average.', 'No order clears the bar: empty.'],
    postgresNotes: [
      'PostgreSQL integer / integer truncates (23 / 2 = 11), while MySQL returns 11.5000; avg(integer) in PostgreSQL returns numeric, so prefer avg or cast before dividing.',
      'MySQL and PostgreSQL both support > ALL (subquery), and both refuse nested aggregates.',
    ],
    practice: 'Also return by how many units each imbalanced order’s largest line beats the top average.',
  },
};
