import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select customer_id
from orders
group by customer_id
order by count(*) desc
limit 1;`;

export const highestOrderCustomer: SqlProblemDef = {
  id: 'highest-order-customer',
  title: 'The customer with the most orders',
  catalogueIds: ['lc586'],
  interpreted: true,
  area: 8,
  concepts: ['GROUP BY', 'COUNT(*)', 'ORDER BY an aggregate', 'LIMIT', 'MAX over a grouped subquery'],
  tables: [
    {
      name: 'orders',
      meaning: 'One row per order placed at a stationery shop’s website.',
      columns: [
        { name: 'order_no', type: 'integer', primaryKey: true, meaning: 'The order’s number.' },
        { name: 'customer_id', type: 'integer', meaning: 'Who placed it.' },
        { name: 'placed_on', type: 'date', meaning: 'The day it was placed.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Customer 3 placed three orders, more than anyone else; customers 1 and 2 placed fewer.',
      rows: {
        orders: [
          [101, 1, '2026-04-01'],
          [102, 2, '2026-04-01'],
          [103, 3, '2026-04-02'],
          [104, 3, '2026-04-03'],
          [105, 2, '2026-04-05'],
          [106, 3, '2026-04-06'],
        ],
      },
    },
    {
      id: 'bulk-day',
      name: 'Three orders on one day',
      why: 'Customer 9 placed three orders, all on the same day; customer 2 placed two, on two different days. The leader is 9 — counting orders, not days — and 9 is neither the first nor the last row.',
      rows: {
        orders: [
          [301, 5, '2026-06-01'],
          [302, 9, '2026-06-02'],
          [303, 2, '2026-06-02'],
          [304, 9, '2026-06-02'],
          [305, 5, '2026-06-01'],
          [306, 9, '2026-06-02'],
          [307, 2, '2026-06-04'],
        ],
      },
    },
    {
      id: 'no-orders',
      name: 'No orders yet',
      why: 'An empty table has no groups, so there is no top customer: the answer is empty, not a row with a NULL or a 0.',
      rows: { orders: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: { columns: ['customer_id'], rows: [[3]] },
    'bulk-day': { columns: ['customer_id'], rows: [[9]] },
    'no-orders': { columns: ['customer_id'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns one column: the id of the customer, and nothing else.',
      why: 'The question asks only who placed the most orders, so the answer is a single customer number.',
      how: 'After grouping there is one row per customer, so `customer_id` is a single value per row and may be selected. The count is still computed — ORDER BY uses it — but it does not have to be shown.',
      alternatives: '`select customer_id, count(*) as orders_placed` would also show the evidence, but the expected output has one column and a second column fails the check.',
      tradeoff: 'Showing the count makes a result easier to trust by eye; returning exactly the asked-for column is what a caller relying on the shape needs.',
      when: 'Any question that asks for “which one”, not “how many”.',
    },
    {
      line: 2,
      what: 'Reads every order the shop has received.',
      why: 'Each order row is one piece of evidence for its customer.',
      how: 'All six sample rows go on to GROUP BY; there is no WHERE to remove any.',
      alternatives: 'Join a customers table to show names; not needed for the id.',
      tradeoff: 'No join keeps the counts exactly equal to the order rows.',
      when: 'Counting events per actor.',
    },
    {
      line: 3,
      what: 'Makes one group per customer.',
      why: 'The count must be per customer, not over the whole table.',
      how: 'Rows with the same customer_id land in one group; the sample gives three groups of sizes 1, 2 and 3.',
      alternatives: 'Without GROUP BY, `count(*)` would count all orders as one group and `customer_id` could not be selected.',
      tradeoff: 'Grouping is the only way to get one count per customer in a single query.',
      when: 'Per-entity totals: orders per customer, visits per page, sales per day.',
    },
    {
      line: 4,
      what: 'Sorts the customer groups by how many orders each has, most first.',
      why: 'The top customer must be first for LIMIT to pick them. The data guarantees exactly one customer has the most orders, so no tie-breaker is needed.',
      how: 'ORDER BY runs after grouping, so it may sort by an aggregate even though the aggregate is not in the SELECT list. `desc` is essential: the default, ascending, would put the customer with the fewest orders first.',
      alternatives: 'Select the count with an alias and sort by the alias; or skip sorting entirely and compare each count with the largest one in HAVING (see the alternatives).',
      tradeoff: 'Sorting by the aggregate is short and clear; without the one-leader guarantee, LIMIT 1 would silently pick one of the tied customers.',
      when: 'Every ranking that will be cut by LIMIT.',
    },
    {
      line: 5,
      what: 'Keeps only the first row and ends the statement.',
      why: 'The question asks for the single top customer.',
      how: 'LIMIT is the last logical step: it cuts the sorted result. On an empty table there are no rows to keep, so the answer is empty.',
      alternatives: '`fetch first 1 rows only` is the SQL-standard spelling of the same cut; `fetch first 1 rows with ties` would also return customers tied for first.',
      tradeoff: 'LIMIT 1 always returns at most one row, which is exactly right when the leader is unique and hides ties when it is not.',
      when: 'Top-N queries where N rows exactly are wanted.',
    },
  ],
  alternatives: [
    {
      name: 'Compare with the largest count (MAX over a subquery)',
      sql: `select customer_id
from orders
group by customer_id
having count(*) = (
  select max(n)
  from (select count(*) as n from orders group by customer_id) as per_customer
);`,
      verdict: 'equivalent',
      explanation: 'The subquery finds the largest per-customer count; HAVING keeps the customers whose count equals it. With one leader that is exactly one customer, and on an empty table there are no groups at all — same rows on every case.',
      readability: 'Longer and counts twice, but it states “the most” as a comparison instead of relying on a sort and a cut.',
      performance: 'Groups the table twice; on a large table the sort-and-limit reference is cheaper.',
      prefer: 'The reference for this question. The MAX version is the one that would return every tied customer if ties were possible.',
    },
    {
      name: 'Counting days instead of orders',
      sql: `select customer_id
from orders
group by customer_id
order by count(distinct placed_on) desc
limit 1;`,
      verdict: 'differs',
      differsOn: ['bulk-day'],
      explanation: 'On “bulk day” customer 9’s three orders fall on one day, so 9 counts 1 day while customer 2 counts 2 — and 2 is returned. On the sample every order is on its own day for customer 3, so it agrees, which is how the wrong count slips through.',
      readability: 'Looks like a harmless refinement, but it answers “who ordered on the most days”.',
      performance: 'COUNT(DISTINCT …) must sort or hash each group’s dates; slower than COUNT(*).',
      prefer: 'The reference: the question counts orders. Count distinct days only when that is the question.',
    },
  ],
  debugging: [
    {
      name: 'Selecting a column that is not grouped',
      sql: `select customer_id, order_no
from orders
group by customer_id
order by count(*) desc
limit 1;`,
      errorPattern: 'column "orders.order_no" must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses to return `order_no`.',
      where: 'The SELECT list — the `order_no` column.',
      why: 'Customer 3’s group holds three orders, so it has three order numbers. One output row cannot hold three values, and PostgreSQL will not pick one for you.',
      diagnose: 'Read the column the message names and ask how many values it has per group.',
      fix: 'Remove it — the question asks only for the customer — or aggregate it: `count(order_no)`, `max(order_no)`.',
      prevent: 'Everything in SELECT after GROUP BY must be a grouping key or an aggregate.',
    },
    {
      name: 'Forgetting DESC',
      sql: `select customer_id
from orders
group by customer_id
order by count(*)
limit 1;`,
      errorPattern: null,
      differsOn: ['sample', 'bulk-day'],
      what: 'No error, and one row — the wrong customer.',
      where: 'The ORDER BY clause: no `desc`.',
      why: 'ORDER BY sorts ascending by default, so the customer with the FEWEST orders comes first and LIMIT 1 keeps them: customer 1 in the sample.',
      diagnose: 'Drop the LIMIT and add `count(*)` to the SELECT list: you will see the counts rising, not falling.',
      fix: 'Write `order by count(*) desc`.',
      prevent: 'For any “most / highest / largest” question, say `desc` out loud before writing LIMIT.',
    },
    {
      name: 'LIMIT written before ORDER BY',
      sql: `select customer_id
from orders
group by customer_id
limit 1
order by count(*) desc;`,
      errorPattern: 'syntax error at or near "order"',
      what: 'PostgreSQL rejects the statement before running it.',
      where: 'At `order`, after the LIMIT.',
      why: 'The clauses of a SELECT have a fixed written order, and ORDER BY comes before LIMIT. (Their written order is also their logical order here: sort, then cut.)',
      diagnose: 'A syntax error at a keyword usually means that clause is in the wrong place.',
      fix: 'Move ORDER BY above LIMIT.',
      prevent: 'Learn the written order once: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT.',
    },
  ],
  experiments: [
    {
      name: 'More orders change the winner',
      hypothesis: 'Two more orders from customer 2 put them on top.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into orders (order_no, customer_id, placed_on) values (107, 2, \'2026-04-07\'), (108, 2, \'2026-04-08\')'],
      why: 'Customer 2 now has 4 orders against customer 3’s 3.',
      conclusion: 'The answer is computed from the data each time — nothing about “customer 3” is in the query.',
      changesResult: true,
    },
    {
      name: 'Count orders or count days?',
      hypothesis: 'On “bulk day”, ranking by distinct order days instead of orders picks a different customer.',
      caseId: 'bulk-day',
      before: REFERENCE,
      after: `select customer_id
from orders
group by customer_id
order by count(distinct placed_on) desc
limit 1;`,
      why: 'Customer 9 has three orders but only one order day; customer 2 has two orders on two days. The two counts rank them in opposite order.',
      conclusion: 'What you count is the question. COUNT(*) counts rows — here, orders.',
      changesResult: true,
    },
    {
      name: 'LIMIT 1 or WITH TIES?',
      hypothesis: 'With a single leader, `fetch first 1 rows with ties` returns the same one customer as LIMIT 1.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select customer_id
from orders
group by customer_id
order by count(*) desc
fetch first 1 rows with ties;`,
      why: 'WITH TIES only adds rows whose sort key equals the last kept row’s. Customer 3’s count of 3 is unique, so nothing is added.',
      conclusion: 'Same row. The difference between the two only shows when there is a tie, which this problem’s data rules out.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A stationery shop wants to thank the customer who has placed the most orders.',
    statement: 'Return the id of the customer who placed the most orders, as a single column. The data guarantees that exactly one customer has the most orders. If there are no orders, return nothing.',
    objective: 'Count per group, sort by an aggregate that is not selected, and cut the ranking with LIMIT.',
    assumptions: ['Every order has a customer.', 'Exactly one customer has the largest number of orders (when there are any orders).', 'Each row is one order, so counting rows counts orders.'],
    intuition: 'Count each customer’s orders, line them up from most to fewest, and take the first in line.',
    construction: ['Group orders by customer.', 'Sort the groups by `count(*)`, descending.', 'Take one row with LIMIT 1.', 'Select only `customer_id`.'],
    processing: 'Logically: FROM orders → GROUP BY customer_id → count(*) per group → SELECT customer_id → ORDER BY the count desc → LIMIT 1.',
    complexity: 'Grouping is one pass (hash or sort), then a sort of the groups; PostgreSQL can use a top-1 heap so only the best group is kept. The plan shows which it chose.',
    mistakes: ['Forgetting `desc`, which returns the customer with the fewest orders.', 'LIMIT without ORDER BY: an arbitrary customer.', 'Selecting a non-grouped column such as `order_no`.', 'Returning the count as a second column when only the id is asked for.'],
    hints: ['What do you need per customer?', 'How do you get the largest count to the top?', 'Does the count have to be in the SELECT list to be sorted by?'],
    edgeCases: ['An empty table: no rows.', 'A single customer: that customer.', 'Several orders on one day still count as several orders.'],
    practice: 'Return the customer who placed the most orders in April 2026 only, and then the three customers with the most orders overall.',
  },
};
