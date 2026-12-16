import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select a.product_id as product1_id, b.product_id as product2_id,
       i1.category as product1_category, i2.category as product2_category,
       count(*) as customer_count
from product_purchases a
join product_purchases b on b.user_id = a.user_id and b.product_id > a.product_id
join product_info i1 on i1.product_id = a.product_id
join product_info i2 on i2.product_id = b.product_id
group by a.product_id, b.product_id, i1.category, i2.category
having count(*) >= 3
order by customer_count desc, product1_id, product2_id;`;

export const coPurchaseProductPairs: SqlProblemDef = {
  id: 'co-purchase-product-pairs',
  title: 'Product pairs bought together by at least three customers',
  catalogueIds: ['lc3521'],
  interpreted: false,
  area: 11,
  concepts: ['self-join to form pairs inside one customer', 'b > a so each pair appears once', 'joining a lookup table twice', 'HAVING on a count'],
  tables: [
    {
      name: 'product_info',
      meaning: 'Products sold by a home-goods web shop, with their category and price.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'category', type: 'text', meaning: 'Shop category the product is listed under.' },
        { name: 'price', type: 'numeric(8,2)', meaning: 'Current price in euros.' },
      ],
    },
    {
      name: 'product_purchases',
      meaning: 'Which customer has bought which product, with the total quantity; one row per customer and product.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Customer number.' },
        { name: 'product_id', type: 'integer', primaryKey: true, references: 'product_info.product_id', meaning: 'Product the customer bought.' },
        { name: 'quantity', type: 'integer', meaning: 'How many units of the product the customer has bought in total.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Products 11 and 12 share four customers and come first; 11–13 and 12–13 share three each and are ordered by id. Pairs with one or two shared customers are left out.',
      rows: {
        product_info: [
          [11, 'Kitchen', 24.9],
          [12, 'Kitchen', 9.5],
          [13, 'Garden', 32],
          [14, 'Office', 4.75],
          [15, 'Garden', 18.2],
        ],
        product_purchases: [
          [1, 11, 1],
          [1, 12, 2],
          [1, 13, 1],
          [1, 14, 5],
          [2, 11, 1],
          [2, 12, 1],
          [2, 13, 3],
          [3, 11, 2],
          [3, 12, 1],
          [3, 15, 1],
          [4, 12, 4],
          [4, 13, 1],
          [4, 14, 2],
          [5, 11, 1],
          [5, 13, 1],
          [6, 11, 1],
          [6, 12, 1],
        ],
      },
    },
    {
      id: 'threshold',
      name: 'Exactly three, exactly two',
      why: 'Three pairs have exactly three shared customers and all tie, so the ids decide the order; 22–24 has only two shared customers and is excluded at the boundary.',
      rows: {
        product_info: [
          [21, 'Books', 12],
          [22, 'Books', 15.5],
          [23, 'Toys', 7.25],
          [24, 'Toys', 30],
        ],
        product_purchases: [
          [10, 21, 1],
          [10, 24, 1],
          [11, 21, 2],
          [11, 24, 1],
          [12, 21, 1],
          [12, 23, 1],
          [12, 24, 1],
          [13, 22, 1],
          [13, 23, 2],
          [13, 24, 1],
          [14, 22, 1],
          [14, 23, 1],
          [14, 24, 3],
          [15, 22, 1],
          [15, 23, 1],
        ],
      },
    },
    {
      id: 'few-shared',
      name: 'No pair reaches three',
      why: 'Customers mostly buy different things; the best pair is shared by two people, so nothing passes the HAVING and the answer is empty.',
      rows: {
        product_info: [
          [31, 'Bath', 6.4],
          [32, 'Bath', 11],
          [33, 'Lighting', 42.5],
        ],
        product_purchases: [
          [20, 31, 1],
          [20, 32, 1],
          [21, 31, 2],
          [21, 32, 1],
          [22, 33, 1],
          [23, 31, 1],
          [23, 33, 1],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product1_id', 'product2_id', 'product1_category', 'product2_category', 'customer_count'],
      rows: [[11, 12, 'Kitchen', 'Kitchen', 4], [11, 13, 'Kitchen', 'Garden', 3], [12, 13, 'Kitchen', 'Garden', 3]],
    },
    threshold: {
      columns: ['product1_id', 'product2_id', 'product1_category', 'product2_category', 'customer_count'],
      rows: [[21, 24, 'Books', 'Toys', 3], [22, 23, 'Books', 'Toys', 3], [23, 24, 'Toys', 'Toys', 3]],
    },
    'few-shared': {
      columns: ['product1_id', 'product2_id', 'product1_category', 'product2_category', 'customer_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the smaller and the larger product number of each pair.',
      why: 'A pair is reported once, with the smaller id first, so a is the smaller side and b the larger.',
      how: 'The top sample pair comes out as product1_id 11 and product2_id 12.',
      alternatives: 'least(...) and greatest(...) over an unordered join could also normalise the pair.',
      tradeoff: 'Ordering inside the join condition is simpler than normalising afterwards.',
      when: 'Reporting unordered pairs from a self-join.',
    },
    {
      line: 2,
      what: 'Returns the category of each product in the pair.',
      why: 'The recommendation team wants to see whether the pair crosses categories.',
      how: 'Pair 11–13 shows Kitchen and Garden.',
      alternatives: 'A correlated subquery per category would work but repeats a lookup per row.',
      tradeoff: 'Joining product_info twice reads clearly once the aliases i1 and i2 are understood.',
      when: 'Decorating both sides of a pair with lookup data.',
    },
    {
      line: 3,
      what: 'Counts the customers who bought both products.',
      why: 'After the self-join each row is one customer who owns both products of the pair.',
      how: 'Pair 11–12 is bought by customers 1, 2, 3 and 6, so the count is 4.',
      alternatives: 'count(distinct a.user_id) gives the same number because (user, product) is unique.',
      tradeoff: 'count(*) is enough here; DISTINCT protects against duplicate purchase rows.',
      when: 'Counting co-occurrences of two items per customer.',
    },
    {
      line: 4,
      what: 'Reads purchases as the first product of each pair, alias a.',
      why: 'The pair is built from two purchase rows of the same customer, so the table is read twice.',
      how: 'Customer 1’s row for product 11 is one candidate first half.',
      alternatives: 'Aggregating each customer’s products into an array and pairing elements is possible but awkward.',
      tradeoff: 'A self-join is the plain SQL way to pair rows within a group.',
      when: 'Market-basket and co-occurrence questions.',
    },
    {
      line: 5,
      what: 'Pairs each purchase with a purchase of a larger product id by the same customer.',
      why: 'Same customer means bought together; the > keeps each pair once and never pairs a product with itself.',
      how: 'Customer 1 bought 11, 12, 13 and 14, producing six pairs such as 11–12 and 13–14.',
      alternatives: '<> would produce both 11–12 and 12–11, doubling every pair.',
      tradeoff: 'The inequality halves the work and the output.',
      when: 'Generating unordered pairs from one table.',
    },
    {
      line: 6,
      what: 'Looks up the first product’s row in product_info.',
      why: 'The category lives in product_info, not in purchases.',
      how: 'Product 11 resolves to category Kitchen.',
      alternatives: 'Joining after grouping would be cheaper on huge data but needs a derived table.',
      tradeoff: 'Joining before grouping keeps a single flat SELECT.',
      when: 'Attaching descriptive columns from a lookup table.',
    },
    {
      line: 7,
      what: 'Looks up the second product’s row in product_info under a second alias.',
      why: 'Each side of the pair needs its own category, so the lookup table is joined twice.',
      how: 'Product 13 resolves to category Garden.',
      alternatives: 'One join with OR would mix up which category belongs to which side.',
      tradeoff: 'Two aliases of one table keep the two roles apart.',
      when: 'A table that plays two roles in one query.',
    },
    {
      line: 8,
      what: 'Makes one group per product pair.',
      why: 'The count is per pair; the categories are carried along because they are selected.',
      how: 'The four customer rows for 11–12 become one group.',
      alternatives: 'Grouping by the two ids alone is rejected, because the categories come from i1 and i2, whose keys are not in the GROUP BY.',
      tradeoff: 'Listing every selected column is explicit and portable.',
      when: 'Aggregating per pair of items from a self-join.',
    },
    {
      line: 9,
      what: 'Keeps pairs bought together by three or more customers.',
      why: 'The question sets three shared customers as the minimum, inclusive.',
      how: 'Pair 12–14 has two shared customers (1 and 4) and is dropped; 11–13 has three and stays.',
      alternatives: 'having customer_count >= 3 looks natural but PostgreSQL does not allow output aliases in HAVING.',
      tradeoff: 'Repeating count(*) is a small price for portable SQL.',
      when: 'Filtering groups by an aggregate.',
    },
    {
      line: 10,
      what: 'Orders by shared customers descending, then by the two product ids.',
      why: 'The question fixes this order, and the two ids make it unique.',
      how: 'Pair 11–12 (4) is first; 11–13 and 12–13 tie at 3 and are ordered by product1_id.',
      alternatives: 'Ordering by count(*) desc instead of the alias gives the same result.',
      tradeoff: 'ORDER BY may use output aliases, which keeps this line short.',
      when: 'Ranked lists with deterministic tie-breaks.',
    },
  ],
  alternatives: [
    {
      name: 'Counting distinct customers',
      sql: `select a.product_id as product1_id, b.product_id as product2_id,
       i1.category as product1_category, i2.category as product2_category,
       count(distinct a.user_id) as customer_count
from product_purchases a
join product_purchases b on b.user_id = a.user_id and b.product_id > a.product_id
join product_info i1 on i1.product_id = a.product_id
join product_info i2 on i2.product_id = b.product_id
group by a.product_id, b.product_id, i1.category, i2.category
having count(distinct a.user_id) >= 3
order by customer_count desc, product1_id, product2_id;`,
      verdict: 'equivalent',
      explanation: 'Because a customer has at most one row per product, each joined row is a different customer and DISTINCT changes nothing.',
      readability: 'States “customers” explicitly.',
      performance: 'DISTINCT adds a sort or hash per group.',
      prefer: 'This if purchases could ever hold repeated rows for one customer and product.',
    },
    {
      name: 'Unequal ids instead of smaller first',
      sql: `select a.product_id as product1_id, b.product_id as product2_id,
       i1.category as product1_category, i2.category as product2_category,
       count(*) as customer_count
from product_purchases a
join product_purchases b on b.user_id = a.user_id and b.product_id <> a.product_id
join product_info i1 on i1.product_id = a.product_id
join product_info i2 on i2.product_id = b.product_id
group by a.product_id, b.product_id, i1.category, i2.category
having count(*) >= 3
order by customer_count desc, product1_id, product2_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'threshold'],
      explanation: 'Every pair appears twice, once in each direction, such as 11–12 and 12–11.',
      readability: 'Looks harmless, which is why it is a common slip.',
      performance: 'Twice as many joined rows.',
      prefer: 'The reference: the smaller id must come first and each pair once.',
    },
  ],
  debugging: [
    {
      name: 'Output alias in HAVING',
      sql: `select a.product_id as product1_id, b.product_id as product2_id,
       count(*) as customer_count
from product_purchases a
join product_purchases b on b.user_id = a.user_id and b.product_id > a.product_id
group by a.product_id, b.product_id
having customer_count >= 3;`,
      errorPattern: 'column "customer_count" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'having customer_count >= 3.',
      why: 'HAVING is evaluated before SELECT names its outputs, so the alias does not exist yet. MySQL allows it; PostgreSQL does not.',
      diagnose: 'A "column \\"customer_count\\" does not exist" error pointing at HAVING.',
      fix: 'Repeat the aggregate: having count(*) >= 3.',
      prevent: 'Use output aliases only in ORDER BY; write the expression out in WHERE and HAVING.',
    },
    {
      name: 'More than three instead of at least three',
      sql: `select a.product_id as product1_id, b.product_id as product2_id,
       i1.category as product1_category, i2.category as product2_category,
       count(*) as customer_count
from product_purchases a
join product_purchases b on b.user_id = a.user_id and b.product_id > a.product_id
join product_info i1 on i1.product_id = a.product_id
join product_info i2 on i2.product_id = b.product_id
group by a.product_id, b.product_id, i1.category, i2.category
having count(*) > 3
order by customer_count desc, product1_id, product2_id;`,
      errorPattern: null,
      differsOn: ['sample', 'threshold'],
      what: 'No error, but every pair with exactly three shared customers disappears.',
      where: 'having count(*) > 3.',
      why: 'At least three includes three; > excludes it.',
      diagnose: 'Look for a pair you can count by hand with exactly three customers; it is missing.',
      fix: 'Use >= 3.',
      prevent: 'Translate “at least” as >= and “more than” as >, and test the boundary value.',
    },
  ],
  experiments: [
    {
      name: 'Customer 4 also buys product 11',
      hypothesis: 'One new purchase lifts 11–12 to 5 and 11–13 to 4, which reorders nothing at the top but changes two counts.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into product_purchases (user_id, product_id, quantity) values (4, 11, 1)'],
      changesResult: true,
      why: 'Customer 4 already owned 12, 13 and 14, so product 11 pairs with each of them; 11–14 reaches only 2 and stays out.',
      conclusion: 'A single purchase adds one to every pair it forms with the customer’s other products.',
    },
    {
      name: 'Quantity plays no part',
      hypothesis: 'Raising every quantity changes nothing, because the count is of customers, not units.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update product_purchases set quantity = quantity * 10'],
      changesResult: false,
      why: 'The query never reads quantity; only who bought what matters.',
      conclusion: 'Read the question for what is counted: customers, not items sold.',
    },
  ],
  teaching: {
    scenario: 'A home-goods web shop wants “customers also bought” suggestions. Analysts look for pairs of products that many of the same customers have bought.',
    statement: 'For every pair of different products, with the smaller product_id as product1_id, count the customers who bought both. Return product1_id, product2_id, product1_category, product2_category and customer_count for pairs with at least 3 such customers. Order by customer_count descending, then product1_id and product2_id ascending.',
    objective: 'Build unordered pairs with a self-join and an inequality, count per pair, filter with HAVING and decorate with a lookup joined twice.',
    assumptions: ['A customer has at most one purchase row per product.', 'Every purchased product exists in product_info.', 'Quantity does not affect the count.'],
    intuition: 'Inside each customer, list every two products they own with the smaller id first; then count how many customers produced each pair.',
    construction: ['Self-join purchases on the same user with b.product_id > a.product_id.', 'Join product_info once for each side to fetch categories.', 'Group by the pair and categories and count.', 'Keep counts of at least 3.', 'Order by count descending, then by the ids.'],
    processing: 'FROM purchases a JOIN purchases b (same user, larger id) JOIN info i1 JOIN info i2 → GROUP BY pair → HAVING count >= 3 → SELECT → ORDER BY count desc, ids.',
    complexity: 'For a customer with k products the self-join makes k(k-1)/2 rows, so the work is the sum of that over customers, then one grouping pass.',
    mistakes: ['Using <> and getting each pair twice.', 'Using > 3 for “at least three”.', 'Referring to the count alias in HAVING.'],
    hints: ['How do you turn two rows of the same customer into one pair row?', 'What condition stops 11–12 and 12–11 both appearing?', 'Can HAVING see a column alias in PostgreSQL?'],
    edgeCases: ['Exactly three shared customers: included.', 'Two shared customers: excluded.', 'Ties in the count: ordered by the ids.', 'No pair reaches three: empty result.'],
    postgresNotes: ['MySQL lets HAVING use a SELECT alias; PostgreSQL does not, so the aggregate must be repeated.', 'PostgreSQL ORDER BY may use output aliases, but not inside an expression such as customer_count * 2.'],
    practice: 'Also return the average price of the two products in each pair, rounded to 2 decimals.',
  },
};
