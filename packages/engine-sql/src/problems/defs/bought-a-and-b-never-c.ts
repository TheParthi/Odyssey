import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.customer_id, c.customer_name
from customers c
join orders o on o.customer_id = c.customer_id
group by c.customer_id, c.customer_name
having sum(case when o.product_name = 'A' then 1 else 0 end) > 0
   and sum(case when o.product_name = 'B' then 1 else 0 end) > 0
   and sum(case when o.product_name = 'C' then 1 else 0 end) = 0
order by c.customer_id;`;

export const boughtAAndBNeverC: SqlProblemDef = {
  id: 'bought-a-and-b-never-c',
  title: 'Customers who bought kits A and B but never C',
  catalogueIds: ['lc1398'],
  interpreted: false,
  area: 14,
  concepts: [
    'conditional counts with SUM(CASE …) in HAVING',
    '“has” and “has never” tested on one group',
    'duplicate orders do not change a yes/no test',
    'NOT EXISTS as the anti-join version',
  ],
  tables: [
    {
      name: 'customers',
      meaning: 'Registered customers of an online plant nursery.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'Customer number.' },
        { name: 'customer_name', type: 'text', meaning: 'Name on the customer’s account; two customers may share a name.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'One row per order. The nursery sells starter kits labelled A, B, C and D.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number.' },
        { name: 'customer_id', type: 'integer', references: 'customers.customer_id', meaning: 'The customer who placed the order.' },
        { name: 'product_name', type: 'text', meaning: "The kit ordered: 'A', 'B', 'C' or 'D'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Kavya bought A and B and qualifies; Arjun bought A, B and C and is excluded; Meera bought only A; Imran bought B and D twice each and no A; Farah has no orders.',
      rows: {
        customers: [
          [11, 'Kavya'],
          [12, 'Arjun'],
          [13, 'Meera'],
          [14, 'Imran'],
          [15, 'Farah'],
        ],
        orders: [
          [501, 11, 'A'],
          [502, 11, 'B'],
          [503, 12, 'A'],
          [504, 12, 'C'],
          [505, 12, 'B'],
          [506, 13, 'A'],
          [507, 14, 'B'],
          [508, 14, 'D'],
          [509, 14, 'B'],
          [510, 14, 'D'],
        ],
      },
    },
    {
      id: 'repeats-and-namesakes',
      name: 'Repeat orders and shared names',
      why: 'Two customers are both called Ravi; one bought A three times and B once (qualifies), the other bought A, B and later C (excluded). Selvi bought B before A plus a D, and qualifies too. Repeat orders must not count as different kits, and the shared name must not merge the two people.',
      rows: {
        customers: [
          [21, 'Ravi'],
          [22, 'Ravi'],
          [23, 'Selvi'],
        ],
        orders: [
          [601, 21, 'A'],
          [602, 21, 'A'],
          [603, 21, 'B'],
          [604, 21, 'A'],
          [605, 22, 'A'],
          [606, 22, 'B'],
          [607, 22, 'C'],
          [608, 23, 'B'],
          [609, 23, 'A'],
          [610, 23, 'D'],
        ],
      },
    },
    {
      id: 'nobody-qualifies',
      name: 'Nobody qualifies',
      why: 'Every customer who has both A and B also has C, and the rest are missing A or B, so the answer is empty.',
      rows: {
        customers: [
          [31, 'Tara'],
          [32, 'Gokul'],
        ],
        orders: [
          [701, 31, 'A'],
          [702, 31, 'B'],
          [703, 31, 'C'],
          [704, 32, 'B'],
          [705, 32, 'D'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id', 'customer_name'],
      rows: [[11, 'Kavya']],
    },
    'repeats-and-namesakes': {
      columns: ['customer_id', 'customer_name'],
      rows: [[21, 'Ravi'], [23, 'Selvi']],
    },
    'nobody-qualifies': {
      columns: ['customer_id', 'customer_name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the customer’s number and name.',
      why: 'The answer lists the customers who pass the test, identified by number and name.',
      how: 'In the sample only customer 11, Kavya, is returned.',
      alternatives: 'Selecting only customer_id and looking the name up later would need a second query.',
      tradeoff: 'Both columns come from customers and are listed in GROUP BY, so they are safe to select.',
      when: 'Any per-customer report after grouping.',
    },
    {
      line: 2,
      what: 'Reads the customers, calling the table `c`.',
      why: 'The answer is a list of customers, so it starts from the customer table.',
      how: 'Five customers in the sample, including Farah who never ordered.',
      alternatives: 'Starting from orders and joining customers afterwards gives the same rows.',
      tradeoff: 'Starting from the people in the answer makes the intent clearer.',
      when: 'Reports whose rows are entities such as customers.',
    },
    {
      line: 3,
      what: 'Attaches every order to its customer.',
      why: 'The test is about what each customer ordered, so their orders must be next to them.',
      how: 'Arjun (12) gets three rows: A, C and B. Farah has no orders and drops out, which is fine because she cannot have bought A.',
      alternatives: 'A LEFT JOIN would keep Farah, but she would fail the A test anyway.',
      tradeoff: 'The inner join is enough because a customer with no orders can never qualify.',
      when: 'When rows without a match can never be part of the answer.',
    },
    {
      line: 4,
      what: 'Makes one group per customer.',
      why: 'The three tests are about a customer’s orders taken together, not about single orders.',
      how: 'Imran’s four orders, B, D, B and D, form one group.',
      alternatives: 'Grouping by c.customer_id alone is valid PostgreSQL because it is the key, but the trace cannot draw that form.',
      tradeoff: 'Grouping by the name alone would merge the two customers called Ravi.',
      when: 'Per-entity tests after a join.',
    },
    {
      line: 5,
      what: 'Keeps the group only if it contains at least one order of kit A.',
      why: 'The customer must have bought A at least once.',
      how: 'Each A order counts 1: Kavya scores 1, Imran scores 0 and is dropped here.',
      alternatives: "count(*) filter (where o.product_name = 'A') > 0, or bool_or(o.product_name = 'A').",
      tradeoff: 'SUM(CASE …) works in every database; FILTER and bool_or are PostgreSQL-flavoured but shorter.',
      when: 'Asking “did this group contain at least one X?”.',
    },
    {
      line: 6,
      what: 'And at least one order of kit B.',
      why: 'The customer must also have bought B.',
      how: 'Meera has only A, so her B count is 0 and she is dropped.',
      alternatives: 'An EXISTS subquery in WHERE per customer asks the same question.',
      tradeoff: 'Doing all three tests in one HAVING reads the orders once.',
      when: 'Combining several “has” tests on one group.',
    },
    {
      line: 7,
      what: 'And no order of kit C at all.',
      why: 'Customers who ever bought C must be left out, whatever else they bought.',
      how: 'Arjun has A and B but also one C, so his C count is 1 and he is dropped.',
      alternatives: 'NOT EXISTS (select 1 from orders x where x.customer_id = c.customer_id and x.product_name = \'C\').',
      tradeoff: 'Counting to zero inside the group avoids a second lookup into orders.',
      when: 'A “never did X” test on a group.',
    },
    {
      line: 8,
      what: 'Sorts the survivors by customer number and ends the statement.',
      why: 'The question asks for customer_id order.',
      how: 'In the repeats case customers 21 and 23 survive and come out in that order.',
      alternatives: 'Ordering by name would not be deterministic when two customers share a name.',
      tradeoff: 'The key gives a total order.',
      when: 'Lists with a stated order.',
    },
  ],
  alternatives: [
    {
      name: 'EXISTS and NOT EXISTS',
      sql: `select c.customer_id, c.customer_name
from customers c
where exists (select 1 from orders o where o.customer_id = c.customer_id and o.product_name = 'A')
  and exists (select 1 from orders o where o.customer_id = c.customer_id and o.product_name = 'B')
  and not exists (select 1 from orders o where o.customer_id = c.customer_id and o.product_name = 'C')
order by c.customer_id;`,
      verdict: 'equivalent',
      explanation: 'Asks the three questions directly for each customer, with no grouping at all.',
      readability: 'Reads almost word for word like the question.',
      performance: 'Three index lookups per customer; with an index on orders(customer_id, product_name) this is fast.',
      prefer: 'Either; this form when the conditions read better as sentences.',
    },
    {
      name: 'Counting distinct kits among A and B only',
      sql: `select c.customer_id, c.customer_name
from customers c
join orders o on o.customer_id = c.customer_id
where o.product_name in ('A', 'B')
group by c.customer_id, c.customer_name
having count(distinct o.product_name) = 2
order by c.customer_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'repeats-and-namesakes', 'nobody-qualifies'],
      explanation: 'Finds customers with both A and B but never looks at C, so customers who also bought C slip through.',
      readability: 'Short and tempting.',
      performance: 'Similar.',
      prefer: 'The reference: the WHERE removed the C orders before the test could see them.',
    },
  ],
  debugging: [
    {
      name: 'Filtering C rows away instead of excluding the customer',
      sql: `select c.customer_id, c.customer_name
from customers c
join orders o on o.customer_id = c.customer_id
where o.product_name <> 'C'
group by c.customer_id, c.customer_name
having sum(case when o.product_name = 'A' then 1 else 0 end) > 0
   and sum(case when o.product_name = 'B' then 1 else 0 end) > 0
order by c.customer_id;`,
      errorPattern: null,
      differsOn: ['sample', 'repeats-and-namesakes', 'nobody-qualifies'],
      what: 'No error; customers who bought C are still returned.',
      where: "`where o.product_name <> 'C'`.",
      why: 'WHERE throws away single C orders, not the customers who placed them, so their A and B orders remain and pass.',
      diagnose: 'Arjun appears in the sample result although he bought kit C.',
      fix: 'Test for C inside the group: a C count of 0 in HAVING, or NOT EXISTS.',
      prevent: 'A “never” condition is about the whole group; WHERE only sees one row at a time.',
    },
    {
      name: 'Double quotes around kit names',
      sql: `select c.customer_id, c.customer_name
from customers c
join orders o on o.customer_id = c.customer_id
group by c.customer_id, c.customer_name
having sum(case when o.product_name = "A" then 1 else 0 end) > 0
   and sum(case when o.product_name = "B" then 1 else 0 end) > 0
   and sum(case when o.product_name = "C" then 1 else 0 end) = 0
order by c.customer_id;`,
      errorPattern: 'column "A" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`"A"`, `"B"` and `"C"`.',
      why: 'In PostgreSQL double quotes name a column; text values need single quotes. MySQL accepts both by default.',
      diagnose: 'The error says column "A" does not exist although you meant the letter A.',
      fix: "Write 'A', 'B' and 'C' in single quotes.",
      prevent: 'Single quotes for values, double quotes only for identifiers.',
    },
  ],
  experiments: [
    {
      name: 'Meera buys kit B',
      hypothesis: 'One B order for Meera (13) adds her to the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, customer_id, product_name) values (511, 13, 'B')"],
      why: 'Meera now has A and B and still no C.',
      conclusion: 'One new row can flip a group-level test from fail to pass.',
      changesResult: true,
    },
    {
      name: 'Kavya buys kit D',
      hypothesis: 'An order of an unrelated kit D does not change anything.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, customer_id, product_name) values (512, 11, 'D')"],
      why: 'D counts 0 in all three tests, so Kavya still has A, B and no C.',
      conclusion: 'Only A, B and C matter; other kits are ignored by the CASE expressions.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'An online plant nursery sells starter kits A, B and C. Kit C replaces A and B, so marketing wants customers who own A and B but never bought C, to offer them the upgrade.',
    statement: 'Return customer_id and customer_name of customers who ordered kit A at least once and kit B at least once, and never ordered kit C. Order by customer_id.',
    objective: 'Test “has” and “has never” on each customer’s group of orders with conditional counts in HAVING.',
    assumptions: ["Kit names are exactly 'A', 'B', 'C' (and other letters for other kits).", 'Every order belongs to a registered customer.', 'Customer names are not unique.'],
    intuition: 'Group each customer’s orders and count three things: how many A, how many B, how many C. Keep the customer when the first two are above zero and the third is zero.',
    construction: [
      'Join customers to orders.',
      'Group by customer id and name.',
      'Count A, B and C orders with SUM(CASE …).',
      'Keep A > 0, B > 0 and C = 0 in HAVING.',
      'Order by customer_id.',
    ],
    processing: 'FROM customers → JOIN orders → GROUP BY customer → HAVING the three counts → SELECT id, name → ORDER BY customer_id.',
    complexity: 'One join and one grouping pass over the orders: about O(o).',
    mistakes: [
      'Removing C orders in WHERE, which keeps customers who bought C.',
      'Grouping by name, which merges customers who share a name.',
      'Double-quoting the kit letters.',
    ],
    hints: [
      'Can WHERE ever see that a customer bought C on a different order row?',
      'What does SUM(CASE WHEN product_name = \'C\' THEN 1 ELSE 0 END) give for a customer who never bought C?',
      'Does buying A three times change whether a customer “bought A”?',
    ],
    edgeCases: ['Repeat orders of the same kit.', 'Two customers with the same name.', 'A customer with no orders.', 'Nobody qualifies: empty.'],
    postgresNotes: [
      'MySQL lets you SUM a condition (SUM(product_name = \'A\')); PostgreSQL needs CASE or FILTER because booleans are not numbers.',
      'MySQL accepts "A" as a string; PostgreSQL reads it as a column name.',
    ],
    practice: 'Return customers who bought at least two different kits out of A, B and C, but not all three.',
  },
};
