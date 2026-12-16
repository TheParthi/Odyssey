import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.customer_id, c.customer_name
from customers c
join orders o on o.customer_id = c.customer_id
group by c.customer_id, c.customer_name
having sum(case when o.product_name = 'A' then 1 else 0 end) > 0
   and sum(case when o.product_name = 'B' then 1 else 0 end) > 0
   and sum(case when o.product_name = 'C' then 1 else 0 end) = 0
order by c.customer_id;`;

export const aAndBNotC: SqlProblemDef = {
  id: 'a-and-b-not-c',
  title: 'Customers who bought A and B but not C',
  catalogueIds: ['tuf38'],
  interpreted: true,
  area: 10,
  concepts: ['conditional aggregation', 'CASE inside SUM', 'HAVING with several conditions', 'why WHERE cannot test “bought both”'],
  tables: [
    {
      name: 'customers',
      meaning: 'One row per customer of an online shop.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'The customer.' },
        { name: 'customer_name', type: 'text', meaning: 'Their name.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'One row per order of one product.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'The order.' },
        { name: 'customer_id', type: 'integer', references: 'customers.customer_id', meaning: 'Who ordered.' },
        { name: 'product_name', type: 'text', meaning: 'The product: A, B, C or D.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Daniel bought A, B and C, so he is out; Diana bought A and B twice and never C, so she is in; Elizabeth bought only A and B once each and also qualifies.',
      rows: {
        customers: [
          [1, 'Daniel'],
          [2, 'Diana'],
          [3, 'Elizabeth'],
          [4, 'Jhon'],
        ],
        orders: [
          [10, 1, 'A'],
          [20, 1, 'B'],
          [30, 1, 'D'],
          [40, 1, 'C'],
          [50, 2, 'A'],
          [60, 3, 'A'],
          [70, 3, 'B'],
          [80, 3, 'D'],
          [90, 4, 'C'],
          [100, 2, 'B'],
          [110, 2, 'A'],
        ],
      },
    },
    {
      id: 'only-a',
      name: 'A without B',
      why: 'One customer bought A twice but never B, so they fail the “and B” test even though they never bought C.',
      rows: {
        customers: [
          [1, 'Kim'],
          [2, 'Lee'],
        ],
        orders: [
          [1, 1, 'A'],
          [2, 1, 'A'],
          [3, 2, 'A'],
          [4, 2, 'B'],
        ],
      },
    },
    {
      id: 'all-bought-c',
      name: 'Everyone bought C',
      why: 'Both customers bought A and B but also C, so nobody qualifies: an empty result.',
      rows: {
        customers: [
          [1, 'Kim'],
          [2, 'Lee'],
        ],
        orders: [
          [1, 1, 'A'],
          [2, 1, 'B'],
          [3, 1, 'C'],
          [4, 2, 'A'],
          [5, 2, 'B'],
          [6, 2, 'C'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id', 'customer_name'],
      rows: [[2, 'Diana'], [3, 'Elizabeth']],
    },
    'only-a': {
      columns: ['customer_id', 'customer_name'],
      rows: [[2, 'Lee']],
    },
    'all-bought-c': {
      columns: ['customer_id', 'customer_name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the id and name of each qualifying customer.',
      why: 'The question asks for the customers.',
      how: 'Both are grouping columns, so each has one value per customer group.',
      alternatives: 'Return only the id if names are not needed.',
      tradeoff: 'The name makes the result readable.',
      when: 'Listing entities that pass a rule over their rows.',
    },
    {
      line: 2,
      what: 'Starts from the customers.',
      why: 'The answer is about customers.',
      how: 'Customers with no orders will be dropped by the inner join below — they cannot have bought A anyway.',
      alternatives: 'Start from orders and join customers; the rows are the same.',
      tradeoff: 'Start from the table the answer lists.',
      when: 'Rules decided at the level of the customer.',
    },
    {
      line: 3,
      what: 'Attaches every order of each customer.',
      why: 'Whether a customer bought A, B or C is decided by their orders.',
      how: 'Diana gets three rows (A, B, A); Jhon gets one (C).',
      alternatives: 'A LEFT JOIN would also keep customers with no orders, who then fail the A test.',
      tradeoff: 'The inner join is enough: nobody without orders can qualify.',
      when: 'Rules that look at all of an entity’s rows together.',
    },
    {
      line: 4,
      what: 'Makes one group per customer.',
      why: '“Bought A and B” is a fact about all of a customer’s orders, never about a single order row.',
      how: 'Each group holds every order of one customer, so its rows can be counted by product.',
      alternatives: 'There is no row-level way: one row has one product, so `where product_name = \'A\' and product_name = \'B\'` matches nothing.',
      tradeoff: 'Grouping is what makes “and” across rows possible.',
      when: 'Any “has X and Y” question over rows.',
    },
    {
      line: 5,
      what: 'Requires at least one order of A.',
      why: 'The customer must have bought A.',
      how: 'CASE turns each order into 1 if it is an A and 0 otherwise; SUM counts the A orders in the group. Diana has 2, Jhon has 0.',
      alternatives: '`count(*) filter (where o.product_name = \'A\') > 0` and `bool_or(o.product_name = \'A\')` are PostgreSQL shorthands.',
      tradeoff: 'SUM(CASE …) works in every SQL database; FILTER is clearer but not universal.',
      when: 'Counting only the rows of a group that meet a condition.',
    },
    {
      line: 6,
      what: 'Also requires at least one order of B.',
      why: 'The customer must have bought B as well.',
      how: 'The same pattern for B. Both conditions must hold for the same group: Kim in “only A” fails here.',
      alternatives: 'The same FILTER or bool_or shorthands as for A.',
      tradeoff: 'Each product gets its own count, so the conditions do not interfere.',
      when: 'Several independent conditions on one group.',
    },
    {
      line: 7,
      what: 'Requires that the customer has NO order of C.',
      why: 'Customers who bought C are excluded.',
      how: 'The count of C orders must be exactly 0. Daniel has one C order, so he fails.',
      alternatives: '`not bool_or(o.product_name = \'C\')` says the same.',
      tradeoff: 'Testing `= 0` on a count is portable and easy to read aloud.',
      when: '“Never did X” conditions on a group.',
    },
    {
      line: 8,
      what: 'Sorts by customer id and ends the statement.',
      why: 'A predictable order makes the result easy to check.',
      how: 'Applied to the qualifying customers.',
      alternatives: 'Sort by customer_name for an alphabetical list.',
      tradeoff: 'Id order is stable even when names repeat.',
      when: 'Every list a person reads.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER clauses',
      sql: `select c.customer_id, c.customer_name
from customers c
join orders o on o.customer_id = c.customer_id
group by c.customer_id, c.customer_name
having count(*) filter (where o.product_name = 'A') > 0
   and count(*) filter (where o.product_name = 'B') > 0
   and count(*) filter (where o.product_name = 'C') = 0
order by c.customer_id;`,
      verdict: 'equivalent',
      explanation: 'FILTER restricts which rows each COUNT sees; it is the same conditional count written more directly.',
      readability: 'Reads closest to the question.',
      performance: 'Same.',
      prefer: 'This in PostgreSQL; SUM(CASE …) where portability matters.',
    },
    {
      name: 'A or B instead of A and B',
      sql: `select c.customer_id, c.customer_name
from customers c
join orders o on o.customer_id = c.customer_id
group by c.customer_id, c.customer_name
having sum(case when o.product_name in ('A', 'B') then 1 else 0 end) > 0
   and sum(case when o.product_name = 'C' then 1 else 0 end) = 0
order by c.customer_id;`,
      verdict: 'differs',
      differsOn: ['only-a'],
      explanation: 'Counts A and B together, so a customer who bought only A twice passes.',
      readability: 'Shorter, and quietly weaker.',
      performance: 'Same.',
      prefer: 'The reference: one count per product that must be present.',
    },
  ],
  debugging: [
    {
      name: 'Both products in WHERE',
      sql: `select c.customer_id, c.customer_name
from customers c
join orders o on o.customer_id = c.customer_id
where o.product_name = 'A' and o.product_name = 'B'
order by c.customer_id;`,
      errorPattern: null,
      differsOn: ['sample', 'only-a'],
      what: 'No error; always empty.',
      where: 'WHERE `product_name = \'A\' and product_name = \'B\'`.',
      why: 'WHERE tests one row at a time, and one order row cannot be for A and for B at once.',
      diagnose: 'An empty result from an AND of two values of the same column is the sign.',
      fix: 'Group by customer and count each product in HAVING.',
      prevent: '“Has both” across rows needs grouping.',
    },
    {
      name: 'CASE without END',
      sql: `select c.customer_id
from customers c
join orders o on o.customer_id = c.customer_id
group by c.customer_id
having sum(case when o.product_name = 'A' then 1 else 0) > 0;`,
      errorPattern: 'syntax error at or near "\\)"',
      what: 'PostgreSQL rejects the statement.',
      where: 'At the `)` closing SUM.',
      why: 'Every CASE must finish with END; PostgreSQL reached the bracket still inside the CASE.',
      diagnose: 'A syntax error just after a CASE: check for END.',
      fix: '`case when … then 1 else 0 end`.',
      prevent: 'Write CASE … END first, then fill in the branches.',
    },
  ],
  experiments: [
    {
      name: 'See the three counts',
      hypothesis: 'Moving the counts into SELECT shows why each customer passes or fails.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select c.customer_name,
       sum(case when o.product_name = 'A' then 1 else 0 end) as a,
       sum(case when o.product_name = 'B' then 1 else 0 end) as b,
       sum(case when o.product_name = 'C' then 1 else 0 end) as c
from customers c
join orders o on o.customer_id = c.customer_id
group by c.customer_id, c.customer_name
order by c.customer_id;`,
      why: 'Daniel 1/1/1, Diana 2/1/0, Elizabeth 1/1/0, Jhon 0/0/1.',
      conclusion: 'HAVING tests exactly these numbers.',
      changesResult: true,
    },
    {
      name: 'Elizabeth buys C',
      hypothesis: 'One C order removes Elizabeth from the result.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, customer_id, product_name) values (120, 3, 'C')"],
      why: 'Her C count becomes 1.',
      conclusion: 'A single row in the group can fail a “never” condition.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A shop wants to recommend product C to customers who already bought A and B but have never bought C.',
    statement: 'Return the id and name of every customer who bought product A and product B but never product C, sorted by customer id.',
    objective: 'Test conditions across all of an entity’s rows with conditional aggregation in HAVING.',
    assumptions: ['product_name is never NULL.', 'A customer may buy the same product several times.'],
    intuition: 'For each customer, count their A, B and C orders separately, then keep those with A > 0, B > 0 and C = 0.',
    construction: ['Join customers to orders.', 'Group by customer.', 'Count each product with SUM(CASE …).', 'Test the three counts in HAVING.', 'Sort.'],
    processing: 'Logically: FROM customers → JOIN orders → GROUP BY customer → HAVING (A count > 0 AND B count > 0 AND C count = 0) → SELECT → ORDER BY.',
    complexity: 'One grouping pass over the orders: about O(n log n).',
    mistakes: ['Testing both products in WHERE.', 'Counting A and B together.', 'Forgetting END.'],
    hints: ['Can one order row be for A and for B?', 'How do you count only the A orders of a group?', 'What must the C count be?'],
    edgeCases: ['Repeat purchases of A.', 'A without B.', 'Everyone bought C: empty result.'],
    practice: 'Return customers who bought every one of A, B and C, using the same counts.',
  },
};
