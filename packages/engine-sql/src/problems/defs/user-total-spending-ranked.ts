import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.user_id, sum(s.quantity * p.price) as spending
from sales s
join product p on p.product_id = s.product_id
group by s.user_id
order by spending desc, s.user_id;`;

export const userTotalSpendingRanked: SqlProblemDef = {
  id: 'user-total-spending-ranked',
  title: 'Total spending per customer, biggest spenders first',
  catalogueIds: ['lc2329'],
  interpreted: false,
  area: 11,
  concepts: ['joining sales to prices', 'SUM of quantity × price per customer', 'ordering by an aggregate alias', 'a tie-break that makes the order complete'],
  tables: [
    {
      name: 'product',
      meaning: 'The catalogue of a camera and photo-gear shop with each product’s unit price.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'price', type: 'integer', meaning: 'Price of one unit, in whole euros.' },
      ],
    },
    {
      name: 'sales',
      meaning: 'Purchases at the shop; one row per sale line.',
      columns: [
        { name: 'sale_id', type: 'integer', primaryKey: true, meaning: 'Sale number, unique for every sale.' },
        { name: 'product_id', type: 'integer', references: 'product.product_id', meaning: 'The product that was sold.' },
        { name: 'user_id', type: 'integer', meaning: 'The customer who bought it.' },
        { name: 'quantity', type: 'integer', meaning: 'How many units were bought in this sale.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Four customers with different totals: customer 3 spends 380, customer 5 365, customer 7 330 and customer 12, who bought the most units, only 270.',
      rows: {
        product: [
          [1, 120],
          [2, 45],
          [3, 300],
          [4, 80],
        ],
        sales: [
          [1, 1, 7, 2],
          [2, 2, 7, 2],
          [3, 3, 3, 1],
          [4, 4, 3, 1],
          [5, 2, 12, 6],
          [6, 4, 5, 4],
          [7, 2, 5, 1],
        ],
      },
    },
    {
      id: 'spending-ties',
      name: 'Equal totals',
      why: 'Customers 4, 11 and 20 each spend exactly 240 in different ways, so only the user_id tie-break decides their order.',
      rows: {
        product: [
          [1, 120],
          [2, 45],
          [3, 300],
          [4, 80],
        ],
        sales: [
          [30, 1, 20, 2],
          [31, 4, 4, 3],
          [32, 2, 9, 5],
          [33, 3, 15, 1],
          [34, 1, 11, 1],
          [35, 1, 11, 1],
        ],
      },
    },
    {
      id: 'no-sales',
      name: 'No sales yet',
      why: 'The catalogue is filled but nothing has been sold, so there is no customer with spending and the answer is empty.',
      rows: {
        product: [
          [1, 120],
          [2, 45],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'spending'],
      rows: [[3, 380], [5, 365], [7, 330], [12, 270]],
    },
    'spending-ties': {
      columns: ['user_id', 'spending'],
      rows: [[15, 300], [4, 240], [11, 240], [20, 240], [9, 225]],
    },
    'no-sales': {
      columns: ['user_id', 'spending'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each customer and the money they spent in total.',
      why: 'Spending is the sum over all of a customer’s sales of quantity times unit price.',
      how: 'Customer 7 bought 2 × 120 and 2 × 45, so spending is 240 + 90 = 330.',
      alternatives: 'sum(s.quantity) * p.price would need price in GROUP BY and would be wrong for several products.',
      tradeoff: 'Multiplying inside SUM prices each sale correctly before adding.',
      when: 'Revenue or spending from quantities and unit prices.',
    },
    {
      line: 2,
      what: 'Reads every sale, calling the table s.',
      why: 'Each sale contributes to one customer’s total.',
      how: 'The sample has seven sales by customers 3, 5, 7 and 12.',
      alternatives: 'Starting from product would also work with an inner join.',
      tradeoff: 'Starting from the sales table reads as "what did each customer buy".',
      when: 'Totals built from transactions.',
    },
    {
      line: 3,
      what: 'Attaches the product row to each sale to get its price.',
      why: 'Only the product table knows the unit price.',
      how: 'Sale 5 is product 2, so it picks up 45 and contributes 6 × 45 = 270 to customer 12.',
      alternatives: 'A LEFT JOIN would keep sales of unknown products with a NULL price.',
      tradeoff: 'An inner join is right because every sold product is in the catalogue.',
      when: 'Looking up a price or rate for each transaction.',
    },
    {
      line: 4,
      what: 'Makes one group per customer.',
      why: 'The answer has one row per customer.',
      how: 'Customer 3’s sales 3 and 4 form one group with spending 300 + 80 = 380.',
      alternatives: 'Grouping by customer and product would give per-product totals instead.',
      tradeoff: 'Only user_id is selected besides the aggregate, so it is the only grouping column needed.',
      when: 'Per-customer aggregates after a join.',
    },
    {
      line: 5,
      what: 'Sorts the biggest spenders first, breaking ties by the smaller user_id, and ends the statement.',
      why: 'The order is part of the answer, and equal totals need a rule to be deterministic.',
      how: 'In the tie case customers 4, 11 and 20 all spend 240 and are listed in that id order.',
      alternatives: 'order by 2 desc, 1 refers to the columns by position and gives the same order.',
      tradeoff: 'The alias is readable; PostgreSQL allows it in ORDER BY, though not in WHERE or GROUP BY.',
      when: 'Leaderboards and rankings with possible ties.',
    },
  ],
  alternatives: [
    {
      name: 'Ordering by column position',
      sql: `select s.user_id, sum(s.quantity * p.price) as spending
from sales s
join product p on p.product_id = s.product_id
group by s.user_id
order by 2 desc, 1;`,
      verdict: 'equivalent',
      explanation: 'Position 2 is spending and position 1 is user_id, so the order is the same.',
      readability: 'Shorter, but breaks silently if the SELECT list is reordered.',
      performance: 'Identical.',
      prefer: 'The alias, which says what is being sorted.',
    },
    {
      name: 'Counting sales instead of units',
      sql: `select s.user_id, sum(p.price) as spending
from sales s
join product p on p.product_id = s.product_id
group by s.user_id
order by spending desc, s.user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'spending-ties'],
      explanation: 'Summing the price once per sale ignores how many units each sale had, so multi-unit sales are under-counted.',
      readability: 'Looks tidy, which hides the missing quantity.',
      performance: 'The same.',
      prefer: 'The reference: quantity × price is the money spent.',
    },
  ],
  debugging: [
    {
      name: 'Multiplying outside the SUM',
      sql: `select s.user_id, sum(s.quantity) * p.price as spending
from sales s
join product p on p.product_id = s.product_id
group by s.user_id
order by spending desc, s.user_id;`,
      errorPattern: 'column "p.price" must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: '`* p.price`, outside the aggregate.',
      why: 'A customer’s group can contain several products with different prices, so one price per group does not exist.',
      diagnose: 'The error names p.price and the GROUP BY clause.',
      fix: 'Multiply inside the aggregate: sum(s.quantity * p.price).',
      prevent: 'Compute per-row values inside the aggregate, never on the grouped result.',
    },
    {
      name: 'Tie-break in the wrong direction',
      sql: `select s.user_id, sum(s.quantity * p.price) as spending
from sales s
join product p on p.product_id = s.product_id
group by s.user_id
order by spending desc, s.user_id desc;`,
      errorPattern: null,
      differsOn: ['spending-ties'],
      what: 'No error, and the result looks right until two customers spend the same.',
      where: '`s.user_id desc`.',
      why: 'DESC applies only to the column it follows; the tie-break must be ascending, so it needs no keyword.',
      diagnose: 'Among equal totals the larger user_id comes first: 20, 11, 4 instead of 4, 11, 20.',
      fix: 'Write `order by spending desc, s.user_id`.',
      prevent: 'Remember that each ORDER BY key has its own direction, ASC by default.',
    },
  ],
  experiments: [
    {
      name: 'Customer 12 buys a premium lens',
      hypothesis: 'One unit of product 3 (300 euros) lifts customer 12 from 270 to 570 and moves them to the top.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into sales (sale_id, product_id, user_id, quantity) values (8, 3, 12, 1)'],
      changesResult: true,
      why: 'Customer 12’s total grows by 300 and is now larger than customer 3’s 380.',
      conclusion: 'Spending is summed over all of a customer’s sales, and the order follows the totals.',
    },
    {
      name: 'Repeat the expression instead of the alias',
      hypothesis: 'Ordering by sum(s.quantity * p.price) desc gives the same order as ordering by the alias spending.',
      caseId: 'spending-ties',
      before: REFERENCE,
      after: `select s.user_id, sum(s.quantity * p.price) as spending
from sales s
join product p on p.product_id = s.product_id
group by s.user_id
order by sum(s.quantity * p.price) desc, s.user_id;`,
      changesResult: false,
      why: 'The alias is only a name for the same aggregate, so both sorts use identical values.',
      conclusion: 'ORDER BY may use an output alias or the full expression; the result is the same.',
    },
  ],
  teaching: {
    scenario: 'A photo-gear shop wants a leaderboard of its customers by how much money they have spent, to invite the top ones to a loyalty programme.',
    statement: 'Return user_id and spending for every customer who bought something, where spending is the sum of quantity × price over their sales. Order by spending descending, and by user_id ascending when spending is equal.',
    objective: 'Join to a price table, aggregate money per customer, and order by an aggregate with a deterministic tie-break.',
    assumptions: ['Every sold product appears in the product table.', 'The catalogue price applies to every sale of that product.'],
    intuition: 'Price each sale (units times unit price), add up each customer’s sales, then sort the totals from largest to smallest.',
    construction: ['Join sales to product.', 'Group by user_id.', 'Sum quantity × price.', 'Order by the total descending, then user_id ascending.'],
    processing: 'FROM sales JOIN product → GROUP BY user_id → SUM(quantity × price) → SELECT with alias → ORDER BY spending desc, user_id.',
    complexity: 'One join and one grouping pass, O(n), plus sorting the customers: O(u log u).',
    mistakes: ['Multiplying outside SUM, which PostgreSQL rejects.', 'Ignoring quantity and summing prices only.', 'Writing DESC on the tie-break too.'],
    hints: ['How much did one sale cost?', 'Which keyword applies to which ORDER BY column?', 'What happens to two customers with the same total?'],
    edgeCases: ['Equal totals: smaller user_id first.', 'Many cheap units against one expensive unit.', 'A customer with several sales of the same product.', 'No sales: empty.'],
    postgresNotes: ['PostgreSQL rejects a non-grouped column outside an aggregate, where older MySQL modes silently pick a value.', 'An output alias can be used in ORDER BY in both systems, but not in WHERE.'],
    practice: 'Return only the three biggest spenders, with ties at third place all kept.',
  },
};
