import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.customer_id, c.name
from customers c
join orders o on o.customer_id = c.customer_id
join product p on p.product_id = o.product_id
where o.order_date >= '2020-06-01' and o.order_date < '2020-08-01'
group by c.customer_id, c.name
having sum(case when o.order_date < '2020-07-01' then p.price * o.quantity else 0 end) >= 100
   and sum(case when o.order_date >= '2020-07-01' then p.price * o.quantity else 0 end) >= 100;`;

export const juneJuly2020BigSpenders: SqlProblemDef = {
  id: 'june-july-2020-big-spenders',
  title: 'Customers who spent at least 100 in both June and July 2020',
  catalogueIds: ['lc1511', 'tuf61'],
  interpreted: false,
  area: 12,
  concepts: [
    'three-table join to price each order line',
    'half-open date ranges for whole months',
    'conditional SUM per month inside one group',
    'HAVING with two conditions that must both hold',
  ],
  tables: [
    {
      name: 'customers',
      meaning: 'Customers of an online kitchenware shop.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'Customer number.' },
        { name: 'name', type: 'text', meaning: 'The customer’s name.' },
        { name: 'country', type: 'text', meaning: 'The country the customer ships to.' },
      ],
    },
    {
      name: 'product',
      meaning: 'The shop’s products and their unit prices.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'description', type: 'text', meaning: 'What the product is.' },
        { name: 'price', type: 'integer', meaning: 'Price of one unit, in whole currency units.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'Orders, each for one product in some quantity.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number.' },
        { name: 'customer_id', type: 'integer', references: 'customers.customer_id', meaning: 'The customer who placed the order.' },
        { name: 'product_id', type: 'integer', references: 'product.product_id', meaning: 'The product ordered.' },
        { name: 'order_date', type: 'date', meaning: 'The day the order was placed.' },
        { name: 'quantity', type: 'integer', meaning: 'How many units were ordered.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Farah spends 80 + 24 = 104 in June and 105 in July, so she qualifies. Pedro spends 160 in June but only 60 in July, and Mei spends 140 in July but nothing in June.',
      rows: {
        customers: [
          [1, 'Farah Nasser', 'Jordan'],
          [2, 'Pedro Alves', 'Portugal'],
          [3, 'Mei Lin', 'Singapore'],
        ],
        product: [
          [10, 'Ceramic mug', 12],
          [11, 'Linen apron', 35],
          [12, 'Cast-iron pan', 80],
        ],
        orders: [
          [1, 1, 12, '2020-06-05', 1],
          [2, 1, 10, '2020-06-20', 2],
          [3, 1, 11, '2020-07-03', 3],
          [4, 2, 12, '2020-06-11', 2],
          [5, 2, 10, '2020-07-15', 5],
          [6, 3, 11, '2020-07-09', 4],
        ],
      },
    },
    {
      id: 'month-edges',
      name: 'Month and year edges',
      why: 'Ana spends exactly 100 on 2020-06-30 and exactly 100 on 2020-07-01, so she qualifies. Tomás’s July spending is in 2019 and in August 2020, and Ines’s June spending is in 2019, so neither counts.',
      rows: {
        customers: [
          [4, 'Ana Kovac', 'Croatia'],
          [5, 'Tomás Ruiz', 'Spain'],
          [6, 'Ines Moreau', 'France'],
        ],
        product: [
          [20, 'Tea tin', 25],
          [21, 'Teapot', 50],
        ],
        orders: [
          [11, 4, 20, '2020-06-30', 4],
          [12, 4, 21, '2020-07-01', 2],
          [13, 5, 21, '2020-06-01', 3],
          [14, 5, 21, '2019-07-20', 4],
          [15, 5, 21, '2020-08-01', 2],
          [16, 6, 21, '2019-06-15', 4],
          [17, 6, 21, '2020-07-31', 3],
        ],
      },
    },
    {
      id: 'one-month-only',
      name: 'Nobody manages both months',
      why: 'Lars spends 250 in June and nothing in July; Noor spends 120 in July but only 90 in June. Big totals are not enough, so nobody qualifies.',
      rows: {
        customers: [
          [7, 'Lars Berg', 'Sweden'],
          [8, 'Noor Hadi', 'Egypt'],
        ],
        product: [
          [30, 'Wool blanket', 125],
          [31, 'Candle set', 30],
        ],
        orders: [
          [21, 7, 30, '2020-06-14', 2],
          [22, 8, 31, '2020-06-02', 3],
          [23, 8, 31, '2020-07-22', 4],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id', 'name'],
      rows: [[1, 'Farah Nasser']],
    },
    'month-edges': {
      columns: ['customer_id', 'name'],
      rows: [[4, 'Ana Kovac']],
    },
    'one-month-only': {
      columns: ['customer_id', 'name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number and name of each qualifying customer.',
      why: 'The answer lists customers, identified by id and shown by name.',
      how: 'In the sample only Farah Nasser (customer 1) passes both monthly tests.',
      alternatives: 'Returning the two monthly totals as well would show how close others came.',
      tradeoff: 'Only the two columns are asked for, so the totals stay inside HAVING.',
      when: 'Lists of customers who meet a spending rule.',
    },
    {
      line: 2,
      what: 'Reads the customers, calling the table c.',
      why: 'The names to return live in customers.',
      how: 'Three customers in the sample: Farah, Pedro and Mei.',
      alternatives: 'Starting from orders and joining customers last gives the same rows.',
      tradeoff: 'Starting from the entity being reported makes the query read like the question.',
      when: 'Reports whose rows are customers.',
    },
    {
      line: 3,
      what: 'Attaches each customer’s orders.',
      why: 'Spending is made of orders; a customer with no orders cannot qualify, so an inner join is right.',
      how: 'Farah gets her three orders, Pedro two and Mei one.',
      alternatives: 'A LEFT JOIN would keep customers with no orders, who would then fail HAVING anyway.',
      tradeoff: 'The inner join drops them earlier and does less work.',
      when: 'When only customers with activity can be in the answer.',
    },
    {
      line: 4,
      what: 'Attaches the product of each order, to know its unit price.',
      why: 'The amount spent on a line is price × quantity, and the price is in product.',
      how: 'Order 1 is one cast-iron pan at 80, so it is worth 80.',
      alternatives: 'A correlated subquery (select price from product …) per order would also fetch the price.',
      tradeoff: 'A join is the standard way and lets the planner choose how to match.',
      when: 'Pricing order lines from a price list.',
    },
    {
      line: 5,
      what: 'Keeps only orders from 1 June 2020 up to, but not including, 1 August 2020.',
      why: 'Only June and July 2020 matter; a half-open range covers both months exactly, whatever their lengths.',
      how: 'In the month-edges case this drops 2019-07-20, 2020-08-01 and 2019-06-15 while keeping 2020-06-30 and 2020-07-31.',
      alternatives: "order_date between '2020-06-01' and '2020-07-31' works for dates, but breaks if the column becomes a timestamp.",
      tradeoff: 'A half-open range is safe for both dates and timestamps.',
      when: 'Any filter for whole months or years.',
    },
    {
      line: 6,
      what: 'Makes one group per customer.',
      why: 'The spending rule is checked customer by customer.',
      how: 'Farah’s group holds her three orders: 80, 24 and 105.',
      alternatives: 'Grouping by customer_id alone is valid PostgreSQL because it is the key.',
      tradeoff: 'Listing name too is what the trace can draw.',
      when: 'Per-customer aggregates after a join.',
    },
    {
      line: 7,
      what: 'Requires at least 100 spent in June: orders before 1 July count, the rest count 0.',
      why: 'The first half of the rule is a June total of 100 or more.',
      how: 'Farah’s June total is 80 + 24 = 104; Mei’s is 0, so she fails here.',
      alternatives: "sum(p.price * o.quantity) filter (where o.order_date < '2020-07-01') says the same, but is NULL when there is no June order.",
      tradeoff: 'CASE … ELSE 0 gives 0 for a month with no orders, so the comparison is simply false.',
      when: 'Several conditional totals over the same group.',
    },
    {
      line: 8,
      what: 'Also requires at least 100 spent in July, and ends the statement.',
      why: 'The customer must meet the threshold in both months, so the two tests are joined with AND.',
      how: 'Farah’s July total is 3 × 35 = 105; Pedro’s is 5 × 12 = 60, so he fails.',
      alternatives: 'Two EXISTS-style correlated subqueries in WHERE could test each month separately.',
      tradeoff: 'One group with two sums reads every order once.',
      when: 'Rules of the form “at least X in each of these periods”.',
    },
  ],
  alternatives: [
    {
      name: 'Two correlated monthly totals',
      sql: `select c.customer_id, c.name
from customers c
where (select coalesce(sum(p.price * o.quantity), 0)
       from orders o
       join product p on p.product_id = o.product_id
       where o.customer_id = c.customer_id
         and o.order_date >= '2020-06-01' and o.order_date < '2020-07-01') >= 100
  and (select coalesce(sum(p.price * o.quantity), 0)
       from orders o
       join product p on p.product_id = o.product_id
       where o.customer_id = c.customer_id
         and o.order_date >= '2020-07-01' and o.order_date < '2020-08-01') >= 100;`,
      verdict: 'equivalent',
      explanation: 'Computes each month’s spending in its own subquery per customer and requires both to reach 100.',
      readability: 'Each month is spelled out separately, which makes the two rules obvious.',
      performance: 'Two lookups per customer instead of one grouping pass.',
      prefer: 'The reference for one pass; this when the months come from different tables or rules.',
    },
    {
      name: '200 over the two months together',
      sql: `select c.customer_id, c.name
from customers c
join orders o on o.customer_id = c.customer_id
join product p on p.product_id = o.product_id
where o.order_date >= '2020-06-01' and o.order_date < '2020-08-01'
group by c.customer_id, c.name
having sum(p.price * o.quantity) >= 200;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-month-only'],
      explanation: 'A combined total lets one big month make up for a weak one: Pedro (160 + 60) and Lars (250 + 0) wrongly qualify.',
      readability: 'Shorter, and tempting for that reason.',
      performance: 'The same.',
      prefer: 'The reference: each month must reach 100 on its own.',
    },
  ],
  debugging: [
    {
      name: 'Month number without the year',
      sql: `select c.customer_id, c.name
from customers c
join orders o on o.customer_id = c.customer_id
join product p on p.product_id = o.product_id
group by c.customer_id, c.name
having sum(case when extract(month from o.order_date) = 6 then p.price * o.quantity else 0 end) >= 100
   and sum(case when extract(month from o.order_date) = 7 then p.price * o.quantity else 0 end) >= 100;`,
      errorPattern: null,
      differsOn: ['month-edges'],
      what: 'No error, but June and July of other years are counted too.',
      where: '`extract(month from o.order_date) = 6` with no year test and no date range.',
      why: 'Tomás’s 2019-07-20 order and Ines’s 2019-06-15 order are July and June, just not 2020.',
      diagnose: 'Look at the order dates of each qualifying customer; some are outside 2020.',
      fix: 'Filter on a full date range, from 2020-06-01 up to 2020-08-01.',
      prevent: 'A month filter almost always needs the year as well; prefer date ranges.',
    },
    {
      name: 'Strictly more than 100',
      sql: `select c.customer_id, c.name
from customers c
join orders o on o.customer_id = c.customer_id
join product p on p.product_id = o.product_id
where o.order_date >= '2020-06-01' and o.order_date < '2020-08-01'
group by c.customer_id, c.name
having sum(case when o.order_date < '2020-07-01' then p.price * o.quantity else 0 end) > 100
   and sum(case when o.order_date >= '2020-07-01' then p.price * o.quantity else 0 end) > 100;`,
      errorPattern: null,
      differsOn: ['month-edges'],
      what: 'No error, but a customer who spends exactly 100 in a month is left out.',
      where: 'The two `> 100` comparisons.',
      why: '“At least 100” includes 100; Ana spends exactly 100 in each month.',
      diagnose: 'Test a customer whose monthly total is exactly on the threshold.',
      fix: 'Use >= 100.',
      prevent: 'Translate “at least” to >= and “more than” to >, every time.',
    },
    {
      name: 'MySQL MONTH()',
      sql: `select c.customer_id, c.name
from customers c
join orders o on o.customer_id = c.customer_id
where month(o.order_date) = 6;`,
      errorPattern: 'function month\\(date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`month(o.order_date)`.',
      why: 'MONTH() and YEAR() are MySQL functions; PostgreSQL uses extract(month from …) or date ranges.',
      diagnose: 'A “function month(date) does not exist” error.',
      fix: "Use a range: o.order_date >= '2020-06-01' and o.order_date < '2020-07-01'.",
      prevent: 'Translate MySQL date functions before running copied queries.',
    },
  ],
  experiments: [
    {
      name: 'Pedro buys more mugs in July',
      hypothesis: 'Four more mugs on 2020-07-28 lift Pedro’s July total to 108 and make him qualify.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, customer_id, product_id, order_date, quantity) values (7, 2, 10, '2020-07-28', 4)"],
      changesResult: true,
      why: 'Pedro’s July spending becomes 60 + 48 = 108, and his June spending was already 160.',
      conclusion: 'Both monthly totals are recomputed from all of a customer’s orders, so a second order in a month adds up.',
    },
    {
      name: 'Drop the WHERE range on the sample',
      hypothesis: 'Without the WHERE range the sample answer stays the same, because every sample order is in June or July 2020.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select c.customer_id, c.name
from customers c
join orders o on o.customer_id = c.customer_id
join product p on p.product_id = o.product_id
group by c.customer_id, c.name
having sum(case when o.order_date < '2020-07-01' then p.price * o.quantity else 0 end) >= 100
   and sum(case when o.order_date >= '2020-07-01' then p.price * o.quantity else 0 end) >= 100;`,
      changesResult: false,
      why: 'Nothing in the sample falls outside the two months, so the range removes nothing here.',
      conclusion: 'A query can be right on one dataset and wrong on another: on month-edges this version would count 2019 and August orders.',
    },
  ],
  teaching: {
    scenario: 'A kitchenware shop wants to reward loyal customers: those who spent at least 100 in June 2020 and again at least 100 in July 2020.',
    statement: 'Return customer_id and name of every customer whose spending (price × quantity over their orders) was at least 100 in June 2020 and also at least 100 in July 2020. Any order is accepted.',
    objective: 'Price each order with a join, restrict to a date range, and test two monthly totals together in HAVING.',
    assumptions: [
      '“At least 100” includes exactly 100.',
      'June means 2020-06-01 to 2020-06-30 and July means 2020-07-01 to 2020-07-31; other years do not count.',
    ],
    intuition: 'For each customer, put each June 2020 order in one pile and each July 2020 order in another; the customer qualifies if both piles are worth 100 or more.',
    construction: [
      'Join customers, orders and product.',
      'Keep orders from 2020-06-01 up to 2020-08-01.',
      'Group by customer.',
      'In HAVING, sum June spending and July spending separately with CASE, and require both to be at least 100.',
    ],
    processing: 'FROM customers → JOIN orders → JOIN product → WHERE date range → GROUP BY customer → HAVING two conditional sums → SELECT id and name.',
    complexity: 'Two joins and one grouping pass: about O(customers + orders + products).',
    mistakes: [
      'Testing the month without the year.',
      'Using > 100 when the rule says at least 100.',
      'Adding both months together instead of testing each.',
      'Using MySQL’s MONTH() or YEAR().',
    ],
    hints: [
      'How do you compute what one order line cost?',
      'How can one GROUP BY give you two different monthly totals?',
      'Does an order from June 2019 count?',
    ],
    edgeCases: [
      'Exactly 100 in a month qualifies.',
      'Orders on 2020-06-30, 2020-07-01 and 2020-08-01.',
      'June or July of another year.',
      'A customer active in only one month.',
    ],
    postgresNotes: [
      'MySQL date functions (DATE_FORMAT, DATEDIFF, DATE_SUB, YEAR, MONTH) become to_char, date subtraction, interval arithmetic and EXTRACT in PostgreSQL.',
      "A string such as '2020-07-01' compared with a date column is read as a date in PostgreSQL, so no cast is needed.",
    ],
    practice: 'Also return the customer’s June and July totals as two extra columns.',
  },
};
