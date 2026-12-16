import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.user_id, s.product_id
from sales s
join product p on p.product_id = s.product_id
group by s.user_id, s.product_id
having sum(s.quantity * p.price) >= all (
  select sum(s2.quantity * p2.price)
  from sales s2
  join product p2 on p2.product_id = s2.product_id
  where s2.user_id = s.user_id
  group by s2.product_id
)
order by s.user_id, s.product_id;`;

export const topSpendProductPerUser: SqlProblemDef = {
  id: 'top-spend-product-per-user',
  title: 'The product each customer spent the most on',
  catalogueIds: ['lc2324'],
  interpreted: false,
  area: 14,
  concepts: ['spending as SUM(quantity × price) after a join', 'the largest group total per customer with >= ALL', 'ties kept', 'RANK window function'],
  tables: [
    {
      name: 'product',
      meaning: 'The shop’s catalogue with each product’s unit price.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'price', type: 'integer', meaning: 'Price of one unit, in whole euros.' },
      ],
    },
    {
      name: 'sales',
      meaning: 'Purchases at a camera and photo-gear shop; one row per sale line.',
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
      why: 'Customer 101 spends most on product 1 over two sales; customer 102’s single biggest sale is product 3 but two sales of product 2 add up to more; customer 103 ties between two products.',
      rows: {
        product: [
          [1, 120],
          [2, 45],
          [3, 300],
          [4, 80],
        ],
        sales: [
          [1, 1, 101, 2],
          [2, 2, 101, 3],
          [3, 1, 101, 1],
          [4, 3, 102, 1],
          [5, 2, 102, 4],
          [6, 4, 102, 2],
          [7, 2, 102, 3],
          [8, 4, 103, 3],
          [9, 1, 103, 2],
        ],
      },
    },
    {
      id: 'units-versus-money',
      name: 'Most units is not most money, and a three-way tie',
      why: 'Customer 201 buys ten cheap units of product 2 but spends more on two units of product 3; customer 202 ties across three products; customer 203 bought one product only.',
      rows: {
        product: [
          [1, 120],
          [2, 45],
          [3, 300],
          [4, 80],
          [5, 60],
        ],
        sales: [
          [20, 2, 201, 10],
          [21, 3, 201, 1],
          [22, 3, 201, 1],
          [23, 1, 202, 2],
          [24, 4, 202, 3],
          [25, 5, 202, 4],
          [26, 4, 203, 1],
        ],
      },
    },
    {
      id: 'no-sales',
      name: 'No sales yet',
      why: 'The catalogue is filled but nobody has bought anything, so there is no customer to report and the answer is empty.',
      rows: {
        product: [
          [1, 120],
          [2, 45],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'product_id'],
      rows: [[101, 1], [102, 2], [103, 1], [103, 4]],
    },
    'units-versus-money': {
      columns: ['user_id', 'product_id'],
      rows: [[201, 3], [202, 1], [202, 4], [202, 5], [203, 4]],
    },
    'no-sales': {
      columns: ['user_id', 'product_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the customer and a product they spent the most on.',
      why: 'The answer is one row per customer and winning product, so ties give several rows.',
      how: 'Customer 103 comes back twice, with products 1 and 4, because both cost 240 euros in total.',
      alternatives: 'Adding the spending column would help checking, but the answer has only these two columns.',
      tradeoff: 'Keeping the total in HAVING only leaves the output exactly as asked.',
      when: 'Reporting the winners of a per-group contest.',
    },
    {
      line: 2,
      what: 'Reads every sale, calling the table s.',
      why: 'Spending starts from the units bought in each sale.',
      how: 'The sample has nine sales by customers 101, 102 and 103.',
      alternatives: 'Starting from product and joining sales gives the same rows here.',
      tradeoff: 'Starting from the facts (sales) reads naturally: what did each customer buy.',
      when: 'Totals built from a transaction table.',
    },
    {
      line: 3,
      what: 'Attaches each sale’s product row to get the unit price.',
      why: 'Spending is quantity times price, and the price lives in product.',
      how: 'Sale 1 is product 1, so it picks up the price 120.',
      alternatives: 'A correlated subquery for the price works but repeats the lookup per sale.',
      tradeoff: 'An inner join is right because every sold product is in the catalogue.',
      when: 'Combining amounts with prices kept in a lookup table.',
    },
    {
      line: 4,
      what: 'Makes one group per customer and product.',
      why: 'The contest is between products within each customer, so each pair needs its own total.',
      how: 'Customer 101’s sales 1 and 3 (both product 1) form one group, sale 2 another.',
      alternatives: 'Grouping by user only would mix all products into one total.',
      tradeoff: 'Both columns are selected, so both must be grouped.',
      when: 'Per-pair totals before choosing a winner.',
    },
    {
      line: 5,
      what: 'Keeps a pair only if its spending is at least as large as every other product’s spending for the same customer.',
      why: 'This is what "the most" means, and >= keeps all products that share the top total.',
      how: 'Customer 101’s product 1 totals 2 × 120 + 1 × 120 = 360, which is >= both 360 and 135, so it stays.',
      alternatives: '= (select max(…)) needs the maximum of grouped sums, which in turn needs a derived table.',
      tradeoff: '>= ALL avoids nested aggregates in one SELECT, at the cost of comparing with every product total.',
      when: 'Finding the top group per parent without window functions.',
    },
    {
      line: 6,
      what: 'Computes the spending on one product, the list the outer total is compared with.',
      why: 'The comparison must use exactly the same spending formula as the outer total.',
      how: 'For customer 102 the list is 300, 315 and 160 (products 3, 2 and 4).',
      alternatives: 'A window rank over the same sum avoids repeating the formula.',
      tradeoff: 'Repeating the formula is verbose but keeps the subquery self-contained.',
      when: 'Comparing a group total against its siblings.',
    },
    {
      line: 7,
      what: 'Reads the sales again, as s2, for the comparison list.',
      why: 'The subquery needs its own copy of the sales to total each product separately.',
      how: 'For customer 103 the subquery looks at sales 8 and 9.',
      alternatives: 'A CTE with the per-pair totals would let both sides read the same result.',
      tradeoff: 'Reading the table twice is fine for small data and keeps a single SELECT.',
      when: 'Correlated subqueries that rebuild a grouped total.',
    },
    {
      line: 8,
      what: 'Looks up the price for each of those sales.',
      why: 'The comparison totals must also be money, not units.',
      how: 'Sale 8 is product 4, so it multiplies 3 by 80 to give 240.',
      alternatives: 'Comparing units here while the outer side uses money would compare different things.',
      tradeoff: 'The same join on both sides keeps the comparison fair.',
      when: 'Whenever a subquery must mirror the outer calculation.',
    },
    {
      line: 9,
      what: 'Limits the comparison to the outer group’s customer.',
      why: 'A product only competes with other products bought by the same customer.',
      how: 'When the outer group is (102, 2) only customer 102’s sales are totalled.',
      alternatives: 'Removing this line would compare against every customer’s products.',
      tradeoff: 'The correlation is what makes the contest per customer.',
      when: 'Per-group comparisons in a correlated subquery.',
    },
    {
      line: 10,
      what: 'Totals the comparison list per product.',
      why: 'Each competing product needs one spending figure.',
      how: 'Customer 102’s product 2 sales (5 and 7) combine into 4 × 45 + 3 × 45 = 315.',
      alternatives: 'Without this GROUP BY the subquery would return one grand total per customer.',
      tradeoff: 'A grouped subquery returns a list, which is what ALL needs.',
      when: 'Building a list of group totals to compare with.',
    },
    {
      line: 12,
      what: 'Lists the winners by customer and product, and ends the statement.',
      why: 'Any order is accepted; this order makes ties easy to read.',
      how: 'Customer 103’s two winners appear together, product 1 then product 4.',
      alternatives: 'Ordering by spending is not possible without selecting or repeating the sum.',
      tradeoff: 'Ordering by the two keys is fully deterministic.',
      when: 'Presenting per-customer winners.',
    },
  ],
  alternatives: [
    {
      name: 'RANK window function',
      sql: `select user_id, product_id
from (
  select s.user_id, s.product_id,
         rank() over (partition by s.user_id order by sum(s.quantity * p.price) desc) as rk
  from sales s
  join product p on p.product_id = s.product_id
  group by s.user_id, s.product_id
) ranked
where rk = 1
order by user_id, product_id;`,
      verdict: 'equivalent',
      explanation: 'RANK gives equal totals the same rank, so every product tied at the top gets rank 1 and is kept.',
      readability: 'The ranking is explicit; the window runs over the grouped totals.',
      performance: 'One grouping and one sort instead of a subquery per group.',
      prefer: 'This in practice; the reference shows the idea without windows.',
    },
    {
      name: 'ROW_NUMBER instead of RANK',
      sql: `select user_id, product_id
from (
  select s.user_id, s.product_id,
         row_number() over (partition by s.user_id order by sum(s.quantity * p.price) desc, s.product_id) as rn
  from sales s
  join product p on p.product_id = s.product_id
  group by s.user_id, s.product_id
) ranked
where rn = 1
order by user_id, product_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'units-versus-money'],
      explanation: 'ROW_NUMBER gives tied totals different numbers, so only one of the tied products survives.',
      readability: 'Looks almost identical, which is why the mistake is common.',
      performance: 'The same as RANK.',
      prefer: 'The reference or RANK: ties must all be kept.',
    },
  ],
  debugging: [
    {
      name: 'Nesting MAX around SUM',
      sql: `select s.user_id, s.product_id
from sales s
join product p on p.product_id = s.product_id
group by s.user_id, s.product_id
having sum(s.quantity * p.price) = max(sum(s.quantity * p.price));`,
      errorPattern: 'aggregate function calls cannot be nested',
      what: 'PostgreSQL refuses the statement.',
      where: '`max(sum(…))` in HAVING.',
      why: 'Inside one GROUP BY level each group has one sum; a max over those sums needs another level, which this query does not have.',
      diagnose: 'The error says aggregate function calls cannot be nested.',
      fix: 'Compare with >= ALL over a grouped subquery, or rank in a window.',
      prevent: 'An aggregate of aggregates always needs a second query level.',
    },
    {
      name: 'Ranking by units instead of money',
      sql: `select s.user_id, s.product_id
from sales s
group by s.user_id, s.product_id
having sum(s.quantity) >= all (
  select sum(s2.quantity)
  from sales s2
  where s2.user_id = s.user_id
  group by s2.product_id
)
order by s.user_id, s.product_id;`,
      errorPattern: null,
      differsOn: ['sample', 'units-versus-money'],
      what: 'No error, but cheap products bought in bulk win.',
      where: '`sum(s.quantity)`, which ignores the price.',
      why: 'The question ranks by money spent; ten units at 45 euros (450) lose to two units at 300 (600).',
      diagnose: 'Customer 201’s answer is product 2 although product 3 cost more.',
      fix: 'Join product and sum quantity × price on both sides.',
      prevent: 'Write down the unit of the quantity being ranked before writing the query.',
    },
  ],
  experiments: [
    {
      name: 'Customer 103 buys one more of product 4',
      hypothesis: 'An extra unit of product 4 (80 euros) breaks customer 103’s tie, leaving product 4 as the only winner.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into sales (sale_id, product_id, user_id, quantity) values (10, 4, 103, 1)'],
      changesResult: true,
      why: 'Product 4 rises to 320 euros while product 1 stays at 240, so only product 4 passes >= ALL.',
      conclusion: 'Ties are kept only while the totals are exactly equal.',
    },
    {
      name: 'Rank with DENSE_RANK',
      hypothesis: 'DENSE_RANK and RANK agree on who is first, so keeping rank 1 gives the same rows.',
      caseId: 'units-versus-money',
      before: REFERENCE,
      after: `select user_id, product_id
from (
  select s.user_id, s.product_id,
         dense_rank() over (partition by s.user_id order by sum(s.quantity * p.price) desc) as rk
  from sales s
  join product p on p.product_id = s.product_id
  group by s.user_id, s.product_id
) ranked
where rk = 1
order by user_id, product_id;`,
      changesResult: false,
      why: 'The two functions differ only after a tie (rank skips numbers, dense_rank does not); the top rank is 1 in both.',
      conclusion: 'For "the top, ties kept", RANK and DENSE_RANK are interchangeable; ROW_NUMBER is not.',
    },
  ],
  teaching: {
    scenario: 'A photo-gear shop wants to know, for each customer, which product they have spent the most money on, to tailor its newsletter offers.',
    statement: 'For each customer return user_id and product_id of the product(s) with the largest total spending, where spending is the sum of quantity × price over that customer’s sales of that product. Keep all tied products. Any order.',
    objective: 'Total money per (customer, product) and keep the top total per customer, ties included.',
    assumptions: ['Every sold product appears in the product table.', 'Prices do not change over time; the catalogue price applies to every sale.'],
    intuition: 'Work out what each customer spent on each product. A product wins if no other product of that customer has a larger total.',
    construction: ['Join sales to product for the price.', 'Group by customer and product and sum quantity × price.', 'Keep a group if its total is >= every total of the same customer.', 'Sort for readability.'],
    processing: 'FROM sales JOIN product → GROUP BY user, product → HAVING compares each total with the correlated list of the customer’s totals → SELECT → ORDER BY.',
    complexity: 'Grouping is O(n); the correlated subquery recomputes a customer’s totals per group, roughly O(n × k) for k products per customer.',
    mistakes: ['Ranking by quantity instead of money.', 'Using ROW_NUMBER and losing ties.', 'Nesting max(sum(…)) in one query level.', 'Comparing against all customers instead of the same one.'],
    hints: ['How do you get money spent from a sale row?', 'What must a winning total be compared with?', 'Which ranking function keeps ties?'],
    edgeCases: ['Two or more products tied at the top.', 'A customer who bought one product only.', 'Many cheap units against a few expensive ones.', 'No sales: empty.'],
    postgresNotes: ['PostgreSQL, like MySQL 8, supports RANK and DENSE_RANK; both refuse nested aggregates.', 'Products of two integers stay integers in PostgreSQL, which is exact for whole-euro prices.'],
    practice: 'Return the product each customer spent the least on, ties kept.',
  },
};
