import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select o.customer_id, o.product_id, p.product_name
from orders o
join products p on p.product_id = o.product_id
group by o.customer_id, o.product_id, p.product_name
having count(*) >= all (select count(*) from orders x where x.customer_id = o.customer_id group by x.product_id)
order by o.customer_id, o.product_id;`;

export const favouriteProductPerCustomer: SqlProblemDef = {
  id: 'favourite-product-per-customer',
  title: 'Each customer’s most often ordered product',
  catalogueIds: ['lc1596'],
  interpreted: false,
  area: 14,
  concepts: ['counting per (customer, product)', 'the largest count per customer with >= ALL', 'ties kept', 'RANK over grouped counts as the window version', 'inner join to fetch the product name'],
  tables: [
    {
      name: 'customers',
      meaning: 'Customers registered with a bakery’s delivery service.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'Customer number.' },
        { name: 'name', type: 'text', meaning: 'The customer’s first name.' },
      ],
    },
    {
      name: 'products',
      meaning: 'Items the bakery sells.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'product_name', type: 'text', meaning: 'Name shown on the menu.' },
        { name: 'price', type: 'integer', meaning: 'Price in rupees.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'One row per item ordered. A customer never orders the same product twice on one day.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number.' },
        { name: 'order_date', type: 'date', meaning: 'The day the order was placed.' },
        { name: 'customer_id', type: 'integer', references: 'customers.customer_id', meaning: 'The customer who ordered.' },
        { name: 'product_id', type: 'integer', references: 'products.product_id', meaning: 'The product that was ordered.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Farah ordered the sourdough three times and a croissant once, so sourdough; Dev ordered croissants and rye crackers twice each, so both are listed; Ishaan has one order; Lina never ordered and is absent.',
      rows: {
        customers: [
          [1, 'Farah'],
          [2, 'Dev'],
          [3, 'Ishaan'],
          [4, 'Lina'],
        ],
        products: [
          [10, 'Sourdough loaf', 180],
          [20, 'Almond croissant', 90],
          [30, 'Rye crackers', 140],
          [40, 'Honey jar', 260],
        ],
        orders: [
          [501, '2024-05-02', 1, 10],
          [502, '2024-05-02', 2, 20],
          [503, '2024-05-04', 1, 20],
          [504, '2024-05-06', 2, 30],
          [505, '2024-05-09', 1, 10],
          [506, '2024-05-11', 3, 40],
          [507, '2024-05-12', 2, 20],
          [508, '2024-05-15', 2, 30],
          [509, '2024-05-16', 1, 10],
          [510, '2024-05-18', 2, 40],
        ],
      },
    },
    {
      id: 'all-way-tie',
      name: 'Everything ordered once',
      why: 'Customer 5 ordered three different products once each, so all three tie and all are returned; customer 6 ordered the honey jar twice and sourdough once, so only the honey jar.',
      rows: {
        customers: [
          [5, 'Ravi'],
          [6, 'Sana'],
        ],
        products: [
          [10, 'Sourdough loaf', 180],
          [20, 'Almond croissant', 90],
          [30, 'Rye crackers', 140],
          [40, 'Honey jar', 260],
        ],
        orders: [
          [601, '2024-06-01', 5, 10],
          [602, '2024-06-01', 5, 20],
          [603, '2024-06-03', 6, 40],
          [604, '2024-06-03', 5, 30],
          [605, '2024-06-08', 6, 10],
          [606, '2024-06-10', 6, 40],
        ],
      },
    },
    {
      id: 'menu-but-no-orders',
      name: 'Menu and customers, no orders',
      why: 'Customers and products exist but nobody has ordered, so no customer has a favourite and the answer is empty.',
      rows: {
        customers: [
          [1, 'Farah'],
          [2, 'Dev'],
        ],
        products: [
          [10, 'Sourdough loaf', 180],
          [20, 'Almond croissant', 90],
        ],
        orders: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id', 'product_id', 'product_name'],
      rows: [[1, 10, 'Sourdough loaf'], [2, 20, 'Almond croissant'], [2, 30, 'Rye crackers'], [3, 40, 'Honey jar']],
    },
    'all-way-tie': {
      columns: ['customer_id', 'product_id', 'product_name'],
      rows: [[5, 10, 'Sourdough loaf'], [5, 20, 'Almond croissant'], [5, 30, 'Rye crackers'], [6, 40, 'Honey jar']],
    },
    'menu-but-no-orders': {
      columns: ['customer_id', 'product_id', 'product_name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the customer, the product number and the product’s name.',
      why: 'These are the three columns the question asks for.',
      how: 'Farah’s favourite shows as (1, 10, Sourdough loaf).',
      alternatives: 'Adding the order count would help checking but changes the answer’s shape.',
      tradeoff: 'Return exactly the requested columns so the answer compares cleanly.',
      when: 'Whenever the output columns are fixed by the question.',
    },
    {
      line: 2,
      what: 'Reads every ordered item, calling the table `o`.',
      why: 'Order rows are what is counted; customers with no orders should not appear.',
      how: 'Ten order rows in the sample, none for Lina.',
      alternatives: 'Starting from customers with a LEFT JOIN would bring Lina in with nothing to count.',
      tradeoff: 'Starting from orders drops customers without orders for free.',
      when: 'Counting events per entity when only active entities matter.',
    },
    {
      line: 3,
      what: 'Attaches each order’s product, so its name can be shown.',
      why: 'product_name lives in products, not in orders.',
      how: 'Order 501 (product 10) gets the name Sourdough loaf.',
      alternatives: 'A scalar subquery in SELECT could look the name up instead of joining.',
      tradeoff: 'Every order has a product, so the inner join loses no rows.',
      when: 'Fetching a descriptive column from a lookup table.',
    },
    {
      line: 4,
      what: 'Makes one group per customer and product.',
      why: 'The question compares how many times each customer ordered each product.',
      how: 'Farah and product 10 form one group of three rows; Farah and product 20 a group of one.',
      alternatives: 'p.product_name could be left out if grouping by p.product_id, which PostgreSQL treats as the key.',
      tradeoff: 'Listing the name keeps the query valid however the join is written.',
      when: 'Counting pairs of two entities.',
    },
    {
      line: 5,
      what: 'Keeps a product when its count is at least every other product’s count for the same customer.',
      why: '“Most frequent” means no product of that customer was ordered more often; >= keeps every tied product.',
      how: 'Dev’s counts are 2 (croissant), 2 (crackers) and 1 (honey); both 2s pass and the 1 fails.',
      alternatives: 'rank() over (partition by customer_id order by count(*) desc) = 1 does this with a window.',
      tradeoff: 'The correlated ALL is drawable but recounts per group; the window ranks all groups in one pass.',
      when: 'Picking the maximum group per parent while keeping ties.',
    },
    {
      line: 6,
      what: 'Lists by customer, then product, and ends the statement.',
      why: 'Any order is accepted; this order makes ties easy to read.',
      how: 'Dev’s two favourites appear together as products 20 and 30.',
      alternatives: 'Ordering by product name would read more naturally to staff.',
      tradeoff: 'Key order is deterministic and neutral.',
      when: 'Presenting a per-customer list for checking.',
    },
  ],
  alternatives: [
    {
      name: 'RANK over grouped counts',
      sql: `select customer_id, product_id, product_name
from (
  select o.customer_id, o.product_id, p.product_name,
         rank() over (partition by o.customer_id order by count(*) desc) as rnk
  from orders o
  join products p on p.product_id = o.product_id
  group by o.customer_id, o.product_id, p.product_name
) ranked
where rnk = 1
order by customer_id, product_id;`,
      verdict: 'equivalent',
      explanation: 'The window runs after grouping, ranking each customer’s product counts; tied counts share rank 1.',
      readability: 'The usual modern pattern, once you know windows can use aggregates.',
      performance: 'One grouping and one sort.',
      prefer: 'This on large data; the >= ALL form when the steps should be traced.',
    },
    {
      name: 'DISTINCT ON keeps one product',
      sql: `select distinct on (o.customer_id) o.customer_id, o.product_id, p.product_name
from orders o
join products p on p.product_id = o.product_id
group by o.customer_id, o.product_id, p.product_name
order by o.customer_id, count(*) desc, o.product_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'all-way-tie'],
      explanation: 'DISTINCT ON returns exactly one row per customer, so a tie is broken by the smallest product_id and the other favourites are lost.',
      readability: 'Compact, and PostgreSQL-only.',
      performance: 'One sort.',
      prefer: 'The reference: ties must all be kept.',
    },
  ],
  debugging: [
    {
      name: 'Strictly greater than all',
      sql: `select o.customer_id, o.product_id, p.product_name
from orders o
join products p on p.product_id = o.product_id
group by o.customer_id, o.product_id, p.product_name
having count(*) > all (select count(*) from orders x where x.customer_id = o.customer_id group by x.product_id)
order by o.customer_id, o.product_id;`,
      errorPattern: null,
      differsOn: ['sample', 'all-way-tie'],
      what: 'No error; the result is always empty.',
      where: '`> all` in HAVING.',
      why: 'The subquery’s list includes the group’s own count, and no number is greater than itself.',
      diagnose: 'An empty answer even when customers clearly have favourites.',
      fix: 'Use >= ALL, so a group may equal the largest count.',
      prevent: 'Remember that a correlated ALL list usually contains the current row’s own value.',
    },
    {
      name: 'Product name not grouped',
      sql: `select o.customer_id, o.product_id, p.product_name
from orders o
join products p on p.product_id = o.product_id
group by o.customer_id, o.product_id
having count(*) >= all (select count(*) from orders x where x.customer_id = o.customer_id group by x.product_id);`,
      errorPattern: 'column "p.product_name" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`p.product_name` in SELECT while the groups are by o.product_id.',
      why: 'PostgreSQL only infers a dependency from a table’s own primary key; grouping by orders’ product_id does not prove products.product_name is single-valued. Old MySQL modes accepted it.',
      diagnose: 'A “must appear in the GROUP BY clause or be used in an aggregate function” error.',
      fix: 'Add p.product_name to GROUP BY, or group by p.product_id instead.',
      prevent: 'Group by every non-aggregated column, or by the primary key of its table.',
    },
  ],
  experiments: [
    {
      name: 'Dev orders crackers once more',
      hypothesis: 'A third rye-cracker order breaks Dev’s tie, leaving only product 30.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, order_date, customer_id, product_id) values (511, '2024-05-20', 2, 30)"],
      why: 'Dev’s counts become 3 for crackers and 2 for croissants, so only crackers pass >= ALL.',
      conclusion: 'Ties appear and disappear with the data; the query keeps whatever ties exist.',
      changesResult: true,
    },
    {
      name: 'Joining customers too',
      hypothesis: 'Also joining customers changes nothing, because every order belongs to a registered customer.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select o.customer_id, o.product_id, p.product_name
from orders o
join customers c on c.customer_id = o.customer_id
join products p on p.product_id = o.product_id
group by o.customer_id, o.product_id, p.product_name
having count(*) >= all (select count(*) from orders x where x.customer_id = o.customer_id group by x.product_id)
order by o.customer_id, o.product_id;`,
      why: 'The foreign key guarantees one matching customer per order, so the join neither adds nor removes rows.',
      conclusion: 'An inner join to a parent that always exists is harmless; it would matter only if orders could be orphaned.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A bakery’s delivery service wants to greet each returning customer with their usual order, so it needs every customer’s most often ordered product.',
    statement: 'For every customer who has ordered at least once, return customer_id, product_id and product_name of the product they ordered most often. If several products tie for the most orders, return all of them. Any order is accepted.',
    objective: 'Count per pair, then keep the pairs whose count is the largest within their customer, ties included.',
    assumptions: ['Each order row is one product; a customer never orders the same product twice on one day.', 'Every order refers to an existing customer and product.'],
    intuition: 'Tally how often each customer ordered each product; a product is a favourite if no other product of that customer has a higher tally.',
    construction: ['Join orders to products for the names.', 'Group by customer and product and count.', 'Keep groups whose count is >= every count of the same customer.', 'Return the customer, product and name.'],
    processing: 'FROM orders JOIN products → GROUP BY customer, product → HAVING count >= ALL (correlated counts per product) → SELECT → ORDER BY.',
    complexity: 'Grouping is O(n log n); the correlated ALL recounts one customer’s orders per group, so it grows with orders per customer squared.',
    mistakes: ['Using > ALL, which excludes every group.', 'Keeping only one row per customer and losing ties.', 'Selecting product_name without grouping by it.'],
    hints: ['What are Dev’s counts per product?', 'Is a number greater than itself?', 'How many rows should a customer with a tie get?'],
    edgeCases: ['A customer with one order: that product.', 'All products tied: all returned.', 'Customers with no orders: absent.', 'No orders at all: empty.'],
    postgresNotes: ['MySQL with ONLY_FULL_GROUP_BY off accepts columns that are not grouped; PostgreSQL accepts them only when they depend on a grouped primary key of the same table.', 'DISTINCT ON is PostgreSQL-only and keeps one row per key, so it cannot keep ties.'],
    practice: 'Also return how many times each favourite product was ordered by that customer.',
  },
};
