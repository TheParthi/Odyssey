import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.product_name, p.product_id, o.order_id, o.order_date
from orders o
join products p on p.product_id = o.product_id
where o.order_date = (select max(x.order_date) from orders x where x.product_id = o.product_id)
order by p.product_name, p.product_id, o.order_id;`;

export const productLatestOrders: SqlProblemDef = {
  id: 'product-latest-orders',
  title: 'The most recent order(s) of each product',
  catalogueIds: ['lc1549'],
  interpreted: false,
  area: 14,
  concepts: ['latest row per group with a correlated MAX', 'ties on the latest date are all kept', 'RANK as the window version', 'a three-column ORDER BY for a deterministic list'],
  tables: [
    {
      name: 'customers',
      meaning: 'Shoppers of an online spice store.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'Customer number.' },
        { name: 'name', type: 'text', meaning: 'Customer’s name.' },
      ],
    },
    {
      name: 'products',
      meaning: 'Items the store sells. Two different products can share a name, for example the same spice from two suppliers.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'product_name', type: 'text', meaning: 'Name shown in the shop.' },
        { name: 'price', type: 'integer', meaning: 'Price in whole rupees.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'One row per order of one product. A customer never orders the same product twice on the same day.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number. Numbers are not guaranteed to follow the date order.' },
        { name: 'order_date', type: 'date', meaning: 'Day the order was placed.' },
        { name: 'customer_id', type: 'integer', references: 'customers.customer_id', meaning: 'Customer who ordered.' },
        { name: 'product_id', type: 'integer', references: 'products.product_id', meaning: 'Product ordered.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Basmati Rice was last ordered on 2024-02-14 by two customers, so both orders are listed. Cardamom’s latest is order 102 and Turmeric has a single order. Ghee was never ordered and does not appear.',
      rows: {
        customers: [
          [1, 'Lavanya'],
          [2, 'Murali'],
          [3, 'Shabnam'],
        ],
        products: [
          [1, 'Cardamom', 420],
          [2, 'Basmati Rice', 180],
          [3, 'Turmeric', 90],
          [4, 'Ghee', 650],
        ],
        orders: [
          [101, '2024-02-03', 1, 1],
          [102, '2024-02-10', 2, 1],
          [103, '2024-01-28', 3, 2],
          [104, '2024-02-14', 1, 2],
          [105, '2024-02-14', 3, 2],
          [106, '2024-01-05', 2, 3],
        ],
      },
    },
    {
      id: 'same-name-late-ids',
      name: 'Two products with one name, ids out of date order',
      why: 'Jaggery is sold as products 5 and 7, so product_id must break the tie in the ordering. For product 7 the newest order is 201 even though 209 has a larger id, which catches “largest id means latest”.',
      rows: {
        customers: [
          [11, 'Vikram'],
          [12, 'Zoya'],
        ],
        products: [
          [5, 'Jaggery', 120],
          [7, 'Jaggery', 140],
          [8, 'Black Pepper', 310],
        ],
        orders: [
          [201, '2024-03-30', 11, 7],
          [209, '2024-03-02', 12, 7],
          [204, '2024-03-15', 12, 5],
          [205, '2024-03-29', 11, 8],
          [206, '2024-03-29', 12, 8],
        ],
      },
    },
    {
      id: 'no-orders',
      name: 'A shop with no orders',
      why: 'Products exist but nothing has been ordered yet, so no product has a latest order and the answer is empty.',
      rows: {
        customers: [[21, 'Deepa']],
        products: [
          [31, 'Cinnamon', 260],
          [32, 'Mustard Seeds', 70],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_name', 'product_id', 'order_id', 'order_date'],
      rows: [['Basmati Rice', 2, 104, '2024-02-14'], ['Basmati Rice', 2, 105, '2024-02-14'], ['Cardamom', 1, 102, '2024-02-10'], ['Turmeric', 3, 106, '2024-01-05']],
    },
    'same-name-late-ids': {
      columns: ['product_name', 'product_id', 'order_id', 'order_date'],
      rows: [['Black Pepper', 8, 205, '2024-03-29'], ['Black Pepper', 8, 206, '2024-03-29'], ['Jaggery', 5, 204, '2024-03-15'], ['Jaggery', 7, 201, '2024-03-30']],
    },
    'no-orders': {
      columns: ['product_name', 'product_id', 'order_id', 'order_date'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the product’s name and id with the order number and date of each latest order.',
      why: 'These are the four output columns the question asks for, in its order.',
      how: 'For Basmati Rice the rows are (Basmati Rice, 2, 104, 2024-02-14) and (Basmati Rice, 2, 105, 2024-02-14).',
      alternatives: 'Adding o.customer_id would show who placed each latest order, but it is not asked for.',
      tradeoff: 'Taking the name from products and the rest from orders keeps each value at its source.',
      when: 'Reports that pair a catalogue item with one of its events.',
    },
    {
      line: 2,
      what: 'Reads every order, calling the table o.',
      why: 'The answer rows are orders, filtered to the latest ones per product.',
      how: 'Six orders in the sample, across three products.',
      alternatives: 'Starting from products with a LEFT JOIN would add Ghee with NULLs, which the question does not want.',
      tradeoff: 'Starting from orders naturally leaves out products that were never ordered.',
      when: 'Latest-event-per-item questions.',
    },
    {
      line: 3,
      what: 'Attaches each order’s product, to get its name.',
      why: 'The output is sorted and labelled by product_name, which lives only in products.',
      how: 'Order 104 has product_id 2, which joins to Basmati Rice.',
      alternatives: 'A correlated subquery in SELECT could fetch the name, but the join is clearer.',
      tradeoff: 'An inner join is safe because every order’s product exists.',
      when: 'Adding descriptive columns from a lookup table.',
    },
    {
      line: 4,
      what: 'Keeps an order only if its date is the latest date for that product.',
      why: 'Comparing with MAX keeps every order on the latest date, so ties on that day all survive.',
      how: 'Basmati Rice’s latest date is 2024-02-14, so orders 104 and 105 stay and 103 (2024-01-28) goes.',
      alternatives: 'rank() over (partition by product_id order by order_date desc) = 1 keeps the same rows.',
      tradeoff: 'The correlated MAX is drawable step by step; the window version is one pass on big tables.',
      when: 'Selecting the most recent rows of each group, ties included.',
    },
    {
      line: 5,
      what: 'Sorts by product name, then product id, then order id.',
      why: 'The question asks for this order; product_id separates two products with the same name, and order_id separates tied orders.',
      how: 'Basmati Rice (104, 105) comes before Cardamom (102) and Turmeric (106).',
      alternatives: 'Ordering by order_date desc would show the freshest activity first, but it is not what was asked.',
      tradeoff: 'Three keys make the order fully deterministic, which a checked answer needs.',
      when: 'Any output whose first sort key can repeat.',
    },
  ],
  alternatives: [
    {
      name: 'RANK over each product’s orders',
      sql: `select r.product_name, r.product_id, r.order_id, r.order_date
from (
  select p.product_name, p.product_id, o.order_id, o.order_date,
         rank() over (partition by o.product_id order by o.order_date desc) as rk
  from orders o
  join products p on p.product_id = o.product_id
) r
where r.rk = 1
order by r.product_name, r.product_id, r.order_id;`,
      verdict: 'equivalent',
      explanation: 'RANK gives every order on the latest date rank 1, so ties are kept exactly as the question asks.',
      readability: 'The usual interview answer; the tie behaviour is decided by choosing RANK.',
      performance: 'One sort per product instead of a MAX lookup per order.',
      prefer: 'This on large tables; the reference when you want each step visible.',
    },
    {
      name: 'ROW_NUMBER keeps only one order',
      sql: `select r.product_name, r.product_id, r.order_id, r.order_date
from (
  select p.product_name, p.product_id, o.order_id, o.order_date,
         row_number() over (partition by o.product_id order by o.order_date desc, o.order_id) as rn
  from orders o
  join products p on p.product_id = o.product_id
) r
where r.rn = 1
order by r.product_name, r.product_id, r.order_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'same-name-late-ids'],
      explanation: 'ROW_NUMBER numbers tied orders 1 and 2, so only one order on the latest date survives.',
      readability: 'Looks the same as the RANK version.',
      performance: 'The same as RANK.',
      prefer: 'Only when exactly one order per product is wanted; this question keeps ties.',
    },
  ],
  debugging: [
    {
      name: 'Largest order id as the latest',
      sql: `select p.product_name, p.product_id, o.order_id, o.order_date
from orders o
join products p on p.product_id = o.product_id
where o.order_id = (select max(x.order_id) from orders x where x.product_id = o.product_id)
order by p.product_name, p.product_id, o.order_id;`,
      errorPattern: null,
      differsOn: ['sample', 'same-name-late-ids'],
      what: 'No error, but ties are lost and an older order can be reported as the latest.',
      where: 'The subquery takes max(order_id) instead of max(order_date).',
      why: 'Order numbers are not dates: product 7’s order 209 is older than order 201, and two orders on one day give only one maximum id.',
      diagnose: 'Compare each reported order_date with the product’s newest date in the table.',
      fix: 'Compare order_date with the product’s maximum order_date.',
      prevent: 'Use the column that means “time” for “most recent”, never an id.',
    },
    {
      name: 'Grouping by product and selecting the order',
      sql: `select p.product_name, p.product_id, o.order_id, max(o.order_date) as order_date
from orders o
join products p on p.product_id = o.product_id
group by p.product_name, p.product_id
order by p.product_name, p.product_id;`,
      errorPattern: 'column "o\\.order_id" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: 'o.order_id is selected but neither grouped nor aggregated.',
      why: 'MAX finds the latest date but cannot say which order it came from; MySQL might pick an arbitrary order id, PostgreSQL refuses.',
      diagnose: 'The error names o.order_id.',
      fix: 'Find the latest date per product, then keep the orders on that date.',
      prevent: 'An aggregate gives a value, not the row it came from.',
    },
  ],
  experiments: [
    {
      name: 'A new Cardamom order arrives',
      hypothesis: 'An order on 2024-02-20 becomes Cardamom’s latest and replaces order 102.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, order_date, customer_id, product_id) values (107, '2024-02-20', 3, 1)"],
      changesResult: true,
      why: 'Cardamom’s MAX(order_date) moves to 2024-02-20, so only order 107 passes the WHERE.',
      conclusion: 'The latest date is recomputed per product every time the data changes.',
    },
    {
      name: 'An older Turmeric order is added',
      hypothesis: 'An order dated before Turmeric’s existing one should not change the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, order_date, customer_id, product_id) values (108, '2023-12-18', 1, 3)"],
      changesResult: false,
      why: 'The maximum date for Turmeric is still 2024-01-05, so the new order fails the WHERE.',
      conclusion: 'Only orders on the newest date matter, whatever their order number.',
    },
  ],
  teaching: {
    scenario: 'An online spice store wants to see, for each product, when it was last ordered and by which order, to spot products that have gone quiet.',
    statement: 'For each product that has been ordered, return product_name, product_id, order_id and order_date of its most recent order. If several orders share the most recent date, return all of them. Order by product_name, then product_id, then order_id, all ascending.',
    objective: 'Keep the latest rows of each group, ties included, and sort with enough keys to make the order deterministic.',
    assumptions: ['“Most recent” is decided by order_date, not by order_id.', 'Products never ordered are not listed.'],
    intuition: 'For each order, ask whether any order of the same product is newer. If not, it is one of that product’s latest orders, together with any other order on the same day.',
    construction: ['Start from orders.', 'Join products for the name.', 'Keep orders whose date equals their product’s MAX(order_date).', 'Sort by name, product id and order id.'],
    processing: 'FROM orders → JOIN products → WHERE order_date = (product’s MAX) → SELECT → ORDER BY product_name, product_id, order_id.',
    complexity: 'With an index on orders(product_id, order_date) each MAX is a quick lookup: roughly O(n log n) for n orders.',
    mistakes: ['Taking the largest order_id as the latest order.', 'Using ROW_NUMBER, which drops tied orders.', 'Sorting only by product_name when two products share a name.'],
    hints: ['If two orders of a product share the newest date, how many rows should that product have?', 'Is a bigger order number always a later date?'],
    edgeCases: ['Several orders on the latest date: all kept.', 'Two products with the same name.', 'A product with one order.', 'A product never ordered: absent.', 'No orders: empty.'],
    postgresNotes: ['PostgreSQL rejects a selected column that is neither grouped nor aggregated, which blocks the MySQL shortcut of grouping by product and selecting order_id.'],
    practice: 'Return each product’s most recent order date even if it was never ordered, showing NULL for those products.',
  },
};
