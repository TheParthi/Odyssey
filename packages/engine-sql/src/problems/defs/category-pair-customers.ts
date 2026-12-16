import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select ia.category as category1, ib.category as category2, count(distinct pa.user_id) as customer_count
from product_purchases pa
join product_info ia on ia.product_id = pa.product_id
join product_purchases pb on pb.user_id = pa.user_id
join product_info ib on ib.product_id = pb.product_id
where ia.category < ib.category
group by ia.category, ib.category
having count(distinct pa.user_id) >= 3
order by customer_count desc, category1, category2;`;

export const categoryPairCustomers: SqlProblemDef = {
  id: 'category-pair-customers',
  title: 'Category pairs bought by the same customers',
  catalogueIds: ['lc3554'],
  interpreted: false,
  area: 12,
  concepts: ['a self-join of purchases on the same customer', 'a < b keeps each unordered pair once', 'COUNT(DISTINCT) against repeat purchases in one category', 'HAVING on a distinct count', 'a three-key ORDER BY'],
  tables: [
    {
      name: 'product_info',
      meaning: 'The catalogue of a home-and-hobby web shop: every product, its category and its list price.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number in the catalogue.' },
        { name: 'category', type: 'text', meaning: 'The shop category the product is filed under, such as Books or Kitchen.' },
        { name: 'price', type: 'numeric(8,2)', meaning: 'List price of one unit, in dollars.' },
      ],
    },
    {
      name: 'product_purchases',
      meaning: 'Which customer has bought which product, with the total units bought. One row per customer and product.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The customer who bought the product.' },
        { name: 'product_id', type: 'integer', primaryKey: true, references: 'product_info.product_id', meaning: 'The product that was bought.' },
        { name: 'quantity', type: 'integer', meaning: 'How many units of it the customer has bought in total.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Eight customers across Books, Garden, Kitchen and Toys. Books with Kitchen is shared by 4 customers; three other pairs reach exactly 3 and tie, so category1 then category2 settles their order. Customer 12 bought two Books titles, which must still count once.',
      rows: {
        product_info: [
          [101, 'Books', 12.5],
          [102, 'Books', 8.0],
          [201, 'Garden', 24.0],
          [301, 'Kitchen', 15.75],
          [302, 'Kitchen', 9.9],
          [401, 'Toys', 19.99],
        ],
        product_purchases: [
          [11, 101, 1], [11, 201, 2], [11, 301, 1],
          [12, 101, 1], [12, 102, 3], [12, 301, 1], [12, 401, 2],
          [13, 102, 1], [13, 201, 1], [13, 302, 4],
          [14, 101, 2], [14, 302, 1], [14, 401, 1],
          [15, 201, 1], [15, 401, 1],
          [16, 301, 5],
          [17, 201, 1], [17, 302, 2], [17, 401, 1],
          [18, 102, 1], [18, 201, 3],
        ],
      },
    },
    {
      id: 'repeat-buyers',
      name: 'Many products in one category',
      why: 'Customers 21, 24 and 25 own two Art products, and customer 25 two Dance products. Art with Dance has only 2 distinct customers but 6 joined rows, so it must be left out; counting rows instead of people would let it in.',
      rows: {
        product_info: [
          [1, 'Art', 5.0],
          [2, 'Art', 7.25],
          [3, 'Baby', 11.0],
          [4, 'Camping', 40.0],
          [5, 'Camping', 55.0],
          [6, 'Dance', 18.0],
          [7, 'Dance', 22.5],
        ],
        product_purchases: [
          [21, 1, 1], [21, 2, 1], [21, 3, 1], [21, 4, 1], [21, 5, 1], [21, 6, 1],
          [22, 1, 2], [22, 3, 1], [22, 4, 1],
          [23, 2, 1], [23, 3, 2], [23, 5, 1],
          [24, 1, 1], [24, 2, 1], [24, 4, 1], [24, 5, 1],
          [25, 1, 3], [25, 2, 1], [25, 6, 1], [25, 7, 2],
        ],
      },
    },
    {
      id: 'too-few-shared',
      name: 'No pair reaches three customers',
      why: 'Books with Toys is shared by two customers and Garden with Toys by one, so no pair reaches the threshold and the answer is empty.',
      rows: {
        product_info: [
          [1, 'Books', 10.0],
          [2, 'Toys', 15.0],
          [3, 'Garden', 20.0],
        ],
        product_purchases: [
          [31, 1, 1], [31, 2, 1],
          [32, 1, 2], [32, 2, 1],
          [33, 2, 1], [33, 3, 1],
          [34, 3, 2],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['category1', 'category2', 'customer_count'],
      rows: [['Books', 'Kitchen', 4], ['Books', 'Garden', 3], ['Garden', 'Kitchen', 3], ['Kitchen', 'Toys', 3]],
    },
    'repeat-buyers': {
      columns: ['category1', 'category2', 'customer_count'],
      rows: [['Art', 'Camping', 4], ['Art', 'Baby', 3], ['Baby', 'Camping', 3]],
    },
    'too-few-shared': {
      columns: ['category1', 'category2', 'customer_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the two category names of each pair and how many different customers bought from both.',
      why: 'The question asks for category1, category2 and customer_count, in that order and with those names.',
      how: 'For Books and Kitchen in the sample, customers 11, 12, 13 and 14 give a customer_count of 4.',
      alternatives: 'count(*) would count joined purchase rows, not customers, and overcounts people with several products in one category.',
      tradeoff: 'COUNT(DISTINCT) costs a sort or hash per group, but it is the only count that means “customers”.',
      when: 'Whenever a join can produce several rows per person and the answer counts people.',
    },
    {
      line: 2,
      what: 'Reads every purchase, calling this copy `pa`, the first side of a pair.',
      why: 'Each customer’s purchases must be paired with that same customer’s other purchases.',
      how: 'The sample has 21 purchase rows, from customer 11 to customer 18.',
      alternatives: 'Starting from a distinct list of (user, category) rows removes repeats before pairing.',
      tradeoff: 'Pairing raw purchases is simpler to write; the distinct count cleans up afterwards.',
      when: 'Self-joins that pair two facts about the same entity.',
    },
    {
      line: 3,
      what: 'Looks up the category of the first purchase, calling the catalogue copy `ia`.',
      why: 'Pairs are made of categories, but purchases only carry product numbers.',
      how: 'Purchase (11, 101) finds product 101, which is filed under Books.',
      alternatives: 'A correlated subquery in the WHERE could fetch the category instead of a join.',
      tradeoff: 'A join keeps the category as a plain column that GROUP BY can use.',
      when: 'Translating a key into the attribute the answer is grouped by.',
    },
    {
      line: 4,
      what: 'Pairs each purchase with every purchase by the same customer, calling the second copy `pb`.',
      why: 'Two categories count for a customer only if that one customer bought from both.',
      how: 'Customer 11 bought three products, so their purchases pair up 3 × 3 = 9 ways before filtering.',
      alternatives: 'An EXISTS test per category pair could check each customer instead of joining.',
      tradeoff: 'The self-join produces many rows per customer, which WHERE and the distinct count then trim.',
      when: 'Market-basket questions: things bought together by the same buyer.',
    },
    {
      line: 5,
      what: 'Looks up the category of the second purchase, calling this catalogue copy `ib`.',
      why: 'Each side of the pair needs its own category to be compared and grouped.',
      how: 'Customer 11’s pairing with product 301 gives ib.category = Kitchen.',
      alternatives: 'Joining the catalogue once on an IN list would mix up which side is which.',
      tradeoff: 'Two catalogue aliases are verbose but keep the two sides independent.',
      when: 'Any self-join where both sides need the same lookup.',
    },
    {
      line: 6,
      what: 'Keeps only pairs whose first category sorts before the second.',
      why: 'It removes same-category pairs and lists each pair once with the alphabetically smaller name first.',
      how: 'Books–Kitchen survives, Kitchen–Books is dropped, and Books–Books from customer 12’s two titles is dropped.',
      alternatives: '<> would keep both orders, so every pair would appear twice, once mirrored.',
      tradeoff: 'Strict < does three jobs at once: no self-pairs, no mirrors, and the required name order.',
      when: 'Generating unordered pairs from a self-join.',
    },
    {
      line: 7,
      what: 'Makes one group per category pair.',
      why: 'The count is reported per pair of categories, not per customer or product.',
      how: 'All joined rows with Books and Kitchen fall into one group, whichever products produced them.',
      alternatives: 'GROUP BY 1, 2 names the same two output columns by position.',
      tradeoff: 'Naming the expressions is clearer than positions and survives column reordering.',
      when: 'Aggregating over pairs produced by a self-join.',
    },
    {
      line: 8,
      what: 'Keeps pairs bought by at least three different customers.',
      why: 'The question only recommends pairs with real support: three customers or more.',
      how: 'Books–Garden has customers 11, 13 and 18 and stays; Books–Toys has only 12 and 14 and goes.',
      alternatives: 'HAVING customer_count >= 3 reads better but PostgreSQL does not allow output aliases in HAVING.',
      tradeoff: 'Repeating the aggregate is wordier; the planner computes it once anyway.',
      when: 'Filtering groups on an aggregate, after GROUP BY.',
    },
    {
      line: 9,
      what: 'Sorts by customer count, highest first, then by both category names, and ends the statement.',
      why: 'The question fixes this order, and the two names break every tie because each pair is unique.',
      how: 'Books–Kitchen (4) comes first, then the three pairs with 3 in name order: Books–Garden, Garden–Kitchen, Kitchen–Toys.',
      alternatives: 'ORDER BY 3 DESC, 1, 2 would sort by position instead of output names.',
      tradeoff: 'Output names are allowed in ORDER BY and say what is being sorted.',
      when: 'Ranked lists that must be fully deterministic.',
    },
  ],
  alternatives: [
    {
      name: 'Distinct customer categories first, in a CTE',
      sql: `with uc as (
  select distinct pp.user_id, pi.category
  from product_purchases pp
  join product_info pi on pi.product_id = pp.product_id
)
select a.category as category1, b.category as category2, count(*) as customer_count
from uc a
join uc b on b.user_id = a.user_id and a.category < b.category
group by a.category, b.category
having count(*) >= 3
order by customer_count desc, category1, category2;`,
      verdict: 'equivalent',
      explanation: 'Each customer appears once per category before pairing, so a plain count(*) already counts customers.',
      readability: 'States the idea in two steps: what each customer bought, then which categories they share.',
      performance: 'Joins fewer rows when customers buy many products per category.',
      prefer: 'This for large carts; the single SELECT when the logical trace should be drawn.',
    },
    {
      name: 'Counting rows instead of customers',
      sql: `select ia.category as category1, ib.category as category2, count(*) as customer_count
from product_purchases pa
join product_info ia on ia.product_id = pa.product_id
join product_purchases pb on pb.user_id = pa.user_id
join product_info ib on ib.product_id = pb.product_id
where ia.category < ib.category
group by ia.category, ib.category
having count(*) >= 3
order by customer_count desc, category1, category2;`,
      verdict: 'differs',
      differsOn: ['sample', 'repeat-buyers'],
      explanation: 'A customer with two products in one category produces two joined rows per pair, so they are counted twice.',
      readability: 'Looks almost the same as the reference.',
      performance: 'Slightly cheaper, and wrong.',
      prefer: 'The reference: the question counts customers.',
    },
  ],
  debugging: [
    {
      name: 'Not equal instead of less than',
      sql: `select ia.category as category1, ib.category as category2, count(distinct pa.user_id) as customer_count
from product_purchases pa
join product_info ia on ia.product_id = pa.product_id
join product_purchases pb on pb.user_id = pa.user_id
join product_info ib on ib.product_id = pb.product_id
where ia.category <> ib.category
group by ia.category, ib.category
having count(distinct pa.user_id) >= 3
order by customer_count desc, category1, category2;`,
      errorPattern: null,
      differsOn: ['sample', 'repeat-buyers'],
      what: 'No error, but every qualifying pair appears twice, once as Kitchen–Books and once as Books–Kitchen.',
      where: 'The WHERE condition `ia.category <> ib.category`.',
      why: '<> only removes same-category pairs; both orders of a different pair still pass.',
      diagnose: 'Look for mirrored rows with the same count, and for a category1 that sorts after its category2.',
      fix: 'Use `<` so only the alphabetically smaller name can be category1.',
      prevent: 'When a self-join should yield unordered pairs, always compare the two sides with < .',
    },
    {
      name: 'Output alias in HAVING',
      sql: `select ia.category as category1, ib.category as category2, count(distinct pa.user_id) as customer_count
from product_purchases pa
join product_info ia on ia.product_id = pa.product_id
join product_purchases pb on pb.user_id = pa.user_id
join product_info ib on ib.product_id = pb.product_id
where ia.category < ib.category
group by ia.category, ib.category
having customer_count >= 3
order by customer_count desc, category1, category2;`,
      errorPattern: 'column "customer_count" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`having customer_count >= 3`.',
      why: 'HAVING is evaluated before SELECT names its columns. MySQL allows the alias there; PostgreSQL does not.',
      diagnose: 'A “column "customer_count" does not exist” error pointing at the HAVING clause.',
      fix: 'Repeat the aggregate: `having count(distinct pa.user_id) >= 3`.',
      prevent: 'Use output aliases only in ORDER BY; write the expression everywhere else.',
    },
  ],
  experiments: [
    {
      name: 'Customer 16 adds a Books title',
      hypothesis: 'Customer 16 only bought Kitchen; one Books purchase should lift Books–Kitchen from 4 to 5.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into product_purchases (user_id, product_id, quantity) values (16, 102, 1)'],
      changesResult: true,
      why: 'Customer 16 now bought from both Books and Kitchen, so they join that pair’s set of customers.',
      conclusion: 'A pair’s count grows by one only when a new customer covers both categories.',
    },
    {
      name: 'Count the second side’s customer instead',
      hypothesis: 'Counting distinct pb.user_id gives the same counts as pa.user_id.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select ia.category as category1, ib.category as category2, count(distinct pb.user_id) as customer_count
from product_purchases pa
join product_info ia on ia.product_id = pa.product_id
join product_purchases pb on pb.user_id = pa.user_id
join product_info ib on ib.product_id = pb.product_id
where ia.category < ib.category
group by ia.category, ib.category
having count(distinct pb.user_id) >= 3
order by customer_count desc, category1, category2;`,
      changesResult: false,
      why: 'The join condition pb.user_id = pa.user_id makes the two columns equal on every joined row.',
      conclusion: 'After an equality join, either side’s key names the same customer.',
    },
  ],
  teaching: {
    scenario: 'A home-and-hobby web shop wants to show “customers who shop in this category also shop in…” banners, and only trusts pairs of categories that at least three customers have bought from.',
    statement: 'For every pair of different categories, with the alphabetically smaller one as category1, count the distinct customers who bought at least one product from each. Keep pairs with 3 or more customers. Return category1, category2 and customer_count ordered by customer_count descending, then category1, then category2.',
    objective: 'Pair a customer’s purchases with a self-join, keep each unordered pair once with <, and count distinct customers per pair.',
    assumptions: ['Every purchased product exists in product_info.', 'Quantity does not matter: one unit is enough to count as buying from a category.', 'Category names compare alphabetically with the database’s collation.'],
    intuition: 'For each customer, list every pair of categories they bought from; then, for each pair, count how many different customers produced it.',
    construction: ['Join purchases to the catalogue to get each purchase’s category.', 'Self-join purchases on the same user_id and look up the second category.', 'Keep rows where category1 < category2.', 'Group by the pair and count distinct users.', 'Keep counts of at least 3 and sort.'],
    processing: 'FROM pa → JOIN ia → JOIN pb on the same user → JOIN ib → WHERE ia.category < ib.category → GROUP BY the pair → HAVING the distinct count → SELECT → ORDER BY.',
    complexity: 'The self-join is quadratic in each customer’s number of purchases; the grouping is linear in the joined rows.',
    mistakes: ['Using <> so every pair appears in both orders.', 'Counting rows instead of distinct customers.', 'Using the output alias in HAVING.'],
    hints: ['How do you put two purchases of the same customer side by side?', 'Which comparison keeps Books–Kitchen but drops Kitchen–Books and Books–Books?', 'What does a customer with two Books titles do to count(*)?'],
    edgeCases: ['A customer with several products in one category.', 'Ties on customer_count, broken by the names.', 'A customer who shops in only one category.', 'No pair reaching 3: empty.'],
    postgresNotes: ['MySQL accepts output aliases in HAVING; PostgreSQL needs the aggregate repeated.', 'String comparison with < follows the column collation in both databases, so mixed case can sort differently.'],
    practice: 'Change the query so it also reports the total quantity the pair’s customers bought from category1.',
  },
};
