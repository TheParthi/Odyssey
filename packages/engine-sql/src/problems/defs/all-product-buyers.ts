import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select customer_id
from customer
group by customer_id
having count(distinct product_key) = (select count(*) from product)
order by customer_id;`;

export const allProductBuyers: SqlProblemDef = {
  id: 'all-product-buyers',
  title: 'Customers who bought every product',
  catalogueIds: ['lc1045'],
  interpreted: false,
  area: 10,
  concepts: ['COUNT(DISTINCT …) in HAVING', 'comparing with a scalar subquery', 'relational division', 'duplicate purchases'],
  tables: [
    {
      name: 'product',
      meaning: 'The catalogue of a small tea shop: one row per product it sells.',
      columns: [{ name: 'product_key', type: 'integer', primaryKey: true, meaning: 'The product.' }],
    },
    {
      name: 'customer',
      meaning: 'One row per purchase. The same customer can buy the same product many times, so rows repeat.',
      columns: [
        { name: 'customer_id', type: 'integer', meaning: 'Who bought.' },
        { name: 'product_key', type: 'integer', references: 'product.product_key', meaning: 'What they bought.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'The shop sells three teas. Customer 21 bought all three; customer 22 bought two of them, one twice; customer 23 bought the same tea three times.',
      rows: {
        product: [[1], [2], [3]],
        customer: [
          [21, 1],
          [22, 2],
          [23, 3],
          [21, 3],
          [22, 1],
          [21, 2],
          [22, 2],
          [23, 3],
          [23, 3],
        ],
      },
    },
    {
      id: 'repeat-buyer',
      name: 'Many purchases, not every product',
      why: 'Customer 31 made three purchases — as many as there are products — but bought product 1 twice and never bought product 2. Counting rows instead of distinct products would wrongly include them.',
      rows: {
        product: [[1], [2], [3]],
        customer: [
          [31, 1],
          [31, 1],
          [31, 3],
          [32, 1],
          [32, 2],
          [32, 3],
        ],
      },
    },
    {
      id: 'nobody-complete',
      name: 'Nobody bought everything',
      why: 'Each customer is missing at least one of the four products, so no customer qualifies and the answer is empty.',
      rows: {
        product: [[1], [2], [3], [4]],
        customer: [
          [41, 1],
          [41, 2],
          [41, 3],
          [42, 2],
          [42, 4],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id'],
      rows: [[21]],
    },
    'repeat-buyer': {
      columns: ['customer_id'],
      rows: [[32]],
    },
    'nobody-complete': {
      columns: ['customer_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the id of each customer who passes the test below.',
      why: 'The question only asks who the customers are, not what they bought.',
      how: 'customer_id is the grouping column, so it may be selected on its own.',
      alternatives: 'Adding `count(distinct product_key)` to the output would show how many products each one bought.',
      tradeoff: 'Showing only the id answers exactly what was asked.',
      when: 'Any “which X satisfy a condition over all their rows” question.',
    },
    {
      line: 2,
      what: 'Reads the purchase rows, duplicates and all.',
      why: 'The purchases are the evidence of what each customer has bought.',
      how: 'Nine purchase rows in the sample, for three customers.',
      alternatives: 'Starting from product and checking each customer would need a double NOT EXISTS (see the alternatives).',
      tradeoff: 'Starting from purchases leads straight to a counting answer.',
      when: 'When the facts to test are stored per event.',
    },
    {
      line: 3,
      what: 'Makes one group per customer.',
      why: 'The test — did this customer buy everything? — is about each customer as a whole.',
      how: 'Customer 21’s three rows form one group, 22’s three rows another, 23’s three rows a third.',
      alternatives: 'There is no row-level way to ask about all of a customer’s purchases at once.',
      tradeoff: 'Grouping lets one condition look at all of a customer’s rows together.',
      when: 'Per-entity conditions over many rows.',
    },
    {
      line: 4,
      what: 'Keeps a customer only if the number of different products they bought equals the number of products sold.',
      why: 'Buying every product means the customer’s set of products is as large as the catalogue.',
      how: '`count(distinct product_key)` ignores repeat purchases; the subquery counts the catalogue once (3 in the sample).',
      alternatives: 'A double NOT EXISTS (“there is no product this customer has not bought”) expresses the same test without counting.',
      tradeoff: 'Counting is short and clear; it relies on every purchase being of a product in the catalogue, which the foreign key guarantees.',
      when: 'Relational division: “customers who bought all”, “students who took all required courses”.',
    },
    {
      line: 5,
      what: 'Lists the qualifying customers by id and ends the statement.',
      why: 'Any order is accepted; a fixed order makes the result easy to check.',
      how: 'Sorts the surviving groups by customer_id.',
      alternatives: 'Leaving ORDER BY out is allowed for this question.',
      tradeoff: 'A tiny sort for a predictable answer.',
      when: 'Presenting a list of ids to a person.',
    },
  ],
  alternatives: [
    {
      name: 'Double NOT EXISTS',
      sql: `select distinct c.customer_id
from customer c
where not exists (
  select 1 from product p
  where not exists (
    select 1 from customer c2
    where c2.customer_id = c.customer_id and c2.product_key = p.product_key
  )
)
order by c.customer_id;`,
      verdict: 'equivalent',
      explanation: 'Keeps a customer when no product exists that they have not bought — the logical definition of “bought all”.',
      readability: 'Harder to read: two negations nested inside each other.',
      performance: 'Can be fast with indexes, but runs many small lookups.',
      prefer: 'The counting reference for clarity; this one when the catalogue could contain products a customer bought that are not in it.',
    },
    {
      name: 'COUNT without DISTINCT',
      sql: `select customer_id
from customer
group by customer_id
having count(product_key) = (select count(*) from product)
order by customer_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'repeat-buyer'],
      explanation: 'Counts purchases, not different products: customers 22 and 23 in the sample and 31 in the second dataset reach three purchases without covering the catalogue.',
      readability: 'Looks almost the same as the reference.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Counting the catalogue inside the group',
      sql: `select c.customer_id
from customer c
join product p on p.product_key = c.product_key
group by c.customer_id
having count(distinct c.product_key) = count(p.product_key)
order by c.customer_id;`,
      errorPattern: null,
      differsOn: ['nobody-complete'],
      what: 'No error; a customer with no repeat purchases passes even when they missed products — customer 41 in the last dataset.',
      where: '`count(p.product_key)` counts the joined rows of this customer, not the whole catalogue.',
      why: 'After the join, each group only contains products this customer bought, so the catalogue size is lost.',
      diagnose: 'Print both counts per customer: the second one changes from customer to customer.',
      fix: 'Compare with `(select count(*) from product)`, which is computed once over the whole catalogue.',
      prevent: 'A total that must be the same for every group comes from a separate subquery, not from inside the group.',
    },
    {
      name: 'The condition in WHERE',
      sql: `select customer_id
from customer
where count(distinct product_key) = (select count(*) from product)
group by customer_id;`,
      errorPattern: 'aggregate functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: 'WHERE `count(distinct product_key) = …`.',
      why: 'WHERE looks at one purchase at a time, before any customer group exists.',
      diagnose: 'An aggregate named in a WHERE error means the condition is about groups.',
      fix: 'Move the condition into HAVING after GROUP BY.',
      prevent: 'Row conditions go in WHERE, group conditions in HAVING.',
    },
  ],
  experiments: [
    {
      name: 'The shop adds a fourth tea',
      hypothesis: 'A new product that nobody has bought yet removes every customer from the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into product (product_key) values (4)'],
      why: 'The target rises to 4, and no customer has bought product 4, so customer 21 now falls short.',
      conclusion: 'The answer depends on the catalogue as much as on the purchases.',
      changesResult: true,
    },
    {
      name: 'Show both counts',
      hypothesis: 'Printing purchases and distinct products side by side shows why DISTINCT matters.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select customer_id, count(*) as purchases, count(distinct product_key) as different_products
from customer
group by customer_id
order by customer_id;`,
      why: 'Customer 23 made 3 purchases but bought only 1 different product; customer 21 made 3 purchases of 3 different products.',
      conclusion: 'Only the distinct count measures how much of the catalogue a customer covers.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A tea shop wants to thank the customers who have tried every tea it sells. Its purchase log repeats whenever a customer buys the same tea again.',
    statement: 'Return the customer_id of every customer who has bought every product in the product table at least once. Any order is accepted.',
    objective: 'Solve “bought all” (relational division) by comparing COUNT(DISTINCT …) per group with the size of the catalogue.',
    assumptions: ['Every purchase is of a product in the catalogue (product_key is a foreign key).', 'The catalogue is not empty in the datasets shown.'],
    intuition: 'A customer bought everything exactly when the number of different products they bought equals the number of products there are.',
    construction: ['Group purchases by customer.', 'Count the distinct products in each group.', 'Count the catalogue once with a subquery.', 'Keep the groups where the two numbers are equal.'],
    processing: 'FROM customer → GROUP BY customer_id → HAVING compares each group’s distinct count with the subquery’s total → SELECT customer_id → ORDER BY.',
    complexity: 'One grouping pass over the purchases, O(n) with hashing, plus one count over the catalogue.',
    mistakes: ['COUNT(product_key) without DISTINCT, which counts repeat purchases.', 'Counting the catalogue inside each group after a join.', 'Putting the aggregate condition in WHERE.'],
    hints: ['How many different teas must a complete customer have bought?', 'What does a repeat purchase do to COUNT(*)?', 'Where can a number that is the same for every customer come from?'],
    edgeCases: ['Repeat purchases of one product count once.', 'A new, unbought product empties the answer.', 'Nobody bought everything: empty answer.'],
    postgresNotes: ['The query is the same in MySQL and PostgreSQL; a scalar subquery in HAVING works in both.'],
    practice: 'List customers who bought every product except at most one, with how many different products they bought.',
  },
};
