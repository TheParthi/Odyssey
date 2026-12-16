import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.name, count(o.id) as order_count
from customers c
left join orders o on o.customer_id = c.id
group by c.id, c.name
order by order_count desc, c.name;`;

export const orderCount: SqlProblemDef = {
  id: 'order-count',
  title: 'Number of orders per customer',
  catalogueIds: [],
  extra: {
    kind: 'extra-practice',
    row: 'tuf61',
    note: "Odyssey extra practice, not a checklist row. Odyssey wrote it from the title of TakeUForward row 61 before that page was opened; the page turned out to pose a different task, so row 61 now opens a workspace that follows the page. This one is kept as further practice on the same topic; it is not TakeUForward's problem.",
  },
  interpreted: true,
  area: 9,
  concepts: ['COUNT(column) vs COUNT(*)', 'LEFT JOIN before counting', 'zero as an answer', 'aggregate not allowed in WHERE'],
  tables: [
    {
      name: 'customers',
      meaning: 'One row per customer of a home bakery that takes orders online.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Customer number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'One row per order placed.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Order number.' },
        { name: 'customer_id', type: 'integer', references: 'customers.id', meaning: 'Who placed it.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Asha has 3 orders, Chandni 2, Badri 1, and Deepa none — she must appear with 0, at the bottom.',
      rows: {
        customers: [
          [1, 'Asha'],
          [2, 'Badri'],
          [3, 'Chandni'],
          [4, 'Deepa'],
        ],
        orders: [
          [1, 1],
          [2, 1],
          [3, 2],
          [4, 1],
          [5, 3],
          [6, 3],
        ],
      },
    },
    {
      id: 'no-orders',
      name: 'Opening day',
      why: 'Nobody has ordered yet, so every customer shows 0. COUNT(*) would wrongly show 1.',
      rows: {
        customers: [
          [1, 'Asha'],
          [2, 'Badri'],
        ],
        orders: [],
      },
    },
    {
      id: 'no-customers',
      name: 'No customers',
      why: 'With no customers there is nobody to count for, so the answer is empty.',
      rows: { customers: [], orders: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['name', 'order_count'],
      rows: [
        ['Asha', 3],
        ['Chandni', 2],
        ['Badri', 1],
        ['Deepa', 0],
      ],
    },
    'no-orders': {
      columns: ['name', 'order_count'],
      rows: [
        ['Asha', 0],
        ['Badri', 0],
      ],
    },
    'no-customers': { columns: ['name', 'order_count'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each customer’s name and how many orders they have placed.',
      why: 'The bakery wants to see its regulars and the customers who never ordered.',
      how: '`count(o.id)` counts the non-NULL order ids in the group. Deepa’s group holds one padded row with `o.id` NULL, so her count is 0.',
      alternatives: '`count(*)` counts rows and would give Deepa 1.',
      tradeoff: 'COUNT(column) from the optional side is what makes “none” read as 0.',
      when: 'Counting related rows per parent row, zeros included.',
    },
    {
      line: 2,
      what: 'Reads every customer, calling the table `c`.',
      why: 'Every customer belongs in the answer, so customers is the preserved, left side.',
      how: 'Four customers in the sample.',
      alternatives: 'Counting straight from orders (`group by customer_id`) would never list Deepa.',
      tradeoff: 'Start from the parent table when parents without children must appear.',
      when: 'Per-customer, per-product or per-teacher counts.',
    },
    {
      line: 3,
      what: 'Attaches each customer’s orders; a customer without orders gets one row of NULLs.',
      why: 'The orders are what is being counted, and the LEFT JOIN keeps customers with none.',
      how: 'Asha becomes 3 rows, Chandni 2, Badri 1 and Deepa 1 padded row: 7 rows in total.',
      alternatives: 'An INNER JOIN would give 6 rows and lose Deepa.',
      tradeoff: 'LEFT JOIN keeps everyone but brings a padded row that COUNT(*) would count.',
      when: 'Whenever zero is a possible answer.',
    },
    {
      line: 4,
      what: 'Makes one group per customer.',
      why: 'The count is per customer; grouping by the id keeps two customers with the same name apart.',
      how: 'The 7 joined rows become 4 groups. `c.name` is listed so it can be shown.',
      alternatives: '`group by c.name` alone would merge customers who share a name.',
      tradeoff: 'Group by the key, show the label.',
      when: 'Any per-entity summary where names can repeat.',
    },
    {
      line: 5,
      what: 'Most orders first, ties by name, and ends the statement.',
      why: 'The bakery reads its best customers first; the name makes ties come out in a fixed order.',
      how: '`order_count` is the output alias; ORDER BY may name it on its own.',
      alternatives: '`order by c.name` for an alphabetical list.',
      tradeoff: 'A ranking puts regulars first; alphabetical suits looking someone up.',
      when: 'Leaderboards and “top customers” lists.',
    },
  ],
  alternatives: [
    {
      name: 'COUNT the foreign key instead',
      sql: `select c.name, count(o.customer_id) as order_count
from customers c
left join orders o on o.customer_id = c.id
group by c.id, c.name
order by order_count desc, c.name;`,
      verdict: 'equivalent',
      explanation: 'Any column of orders that is never NULL in a real order works: it is NULL only in the padded row.',
      readability: 'Same.',
      performance: 'Same.',
      prefer: 'Either; counting the key (`o.id`) is the clearest.',
    },
    {
      name: 'COUNT(*)',
      sql: `select c.name, count(*) as order_count
from customers c
left join orders o on o.customer_id = c.id
group by c.id, c.name
order by order_count desc, c.name;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-orders'],
      explanation: 'Counts the padded row, so every customer without orders shows 1 instead of 0.',
      readability: 'Looks harmless.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Inner join',
      sql: `select c.name, count(o.id) as order_count
from customers c
join orders o on o.customer_id = c.id
group by c.id, c.name
order by order_count desc, c.name;`,
      errorPattern: null,
      differsOn: ['sample', 'no-orders'],
      what: 'No error; customers with no orders are missing.',
      where: '`join orders` without LEFT.',
      why: 'An inner join drops customers with no matching order before grouping.',
      diagnose: 'Compare the number of result rows with the number of customers.',
      fix: 'Use `left join orders`.',
      prevent: 'If zero is a possible answer, the counted table is LEFT JOINed.',
    },
    {
      name: 'Count in WHERE',
      sql: `select c.name, count(o.id) as order_count
from customers c
left join orders o on o.customer_id = c.id
where count(o.id) > 0
group by c.id, c.name;`,
      errorPattern: 'aggregate functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: 'WHERE `count(o.id) > 0`.',
      why: 'WHERE runs on single rows before groups exist, so there is nothing yet to count.',
      diagnose: 'An aggregate named in a WHERE error: the condition is about groups.',
      fix: 'Use `having count(o.id) > 0`.',
      prevent: 'Row conditions go in WHERE, group conditions in HAVING.',
    },
  ],
  experiments: [
    {
      name: 'COUNT(*) beside COUNT(o.id)',
      hypothesis: 'The two counts differ only for customers with no orders.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select c.name, count(*) as all_rows, count(o.id) as order_count
from customers c
left join orders o on o.customer_id = c.id
group by c.id, c.name
order by order_count desc, c.name;`,
      why: 'Deepa shows all_rows 1 and order_count 0; everyone else shows the same number twice.',
      conclusion: 'COUNT(*) counts the row the LEFT JOIN made up; COUNT(column) does not.',
      changesResult: true,
    },
    {
      name: 'Deepa places an order',
      hypothesis: 'One order lifts Deepa from 0 to 1 and puts her level with Badri.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into orders (id, customer_id) values (7, 4)'],
      why: 'Her group now holds a real order. She ties with Badri on 1 and comes after him by name.',
      conclusion: 'The tie-breaker decides the order of equal counts.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A home bakery wants to see how many orders each customer has placed, including customers who signed up and never ordered.',
    statement: 'Return every customer’s name and number of orders (0 if none), most orders first, ties broken by name.',
    objective: 'Count related rows after a LEFT JOIN so that “none” is 0, and know why COUNT(*) gets it wrong.',
    assumptions: ['Every order belongs to a customer.', 'Two customers may share a name.'],
    intuition: 'Attach orders to every customer, then count the real orders in each customer’s pile.',
    construction: ['LEFT JOIN customers to orders.', 'Group by customer id and name.', 'Count `o.id`, not `*`.', 'Order by the count, then name.'],
    processing: 'Logically: FROM customers → LEFT JOIN orders → GROUP BY c.id, c.name → SELECT counts → ORDER BY order_count DESC, name.',
    complexity: 'One join and one grouping pass: about O(c + o), plus sorting the customers.',
    mistakes: ['COUNT(*), which turns 0 into 1.', 'An inner join that loses customers with no orders.', 'Putting the count in WHERE.'],
    hints: ['What row does the LEFT JOIN give Deepa?', 'Which COUNT ignores NULL?', 'Where do conditions on a count go?'],
    edgeCases: ['No orders: 0.', 'Ties: ordered by name.', 'No customers: empty.'],
    practice: 'List only customers with at least two orders, with their count, using HAVING.',
  },
};
