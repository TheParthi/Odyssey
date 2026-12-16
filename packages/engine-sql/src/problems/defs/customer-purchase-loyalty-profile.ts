import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.customer_id,
       round(sum(t.amount), 2) as total_amount,
       count(*) as transaction_count,
       count(distinct p.category) as unique_categories,
       round(avg(t.amount), 2) as avg_transaction_amount,
       (select p2.category
        from transactions t2
        join products p2 on p2.product_id = t2.product_id
        where t2.customer_id = t.customer_id
        group by p2.category
        order by count(*) desc, max(t2.transaction_date) desc, p2.category
        limit 1) as top_category,
       round(count(*) * 10 + sum(t.amount) / 100, 2) as loyalty_score
from transactions t
join products p on p.product_id = t.product_id
group by t.customer_id
order by loyalty_score desc, t.customer_id;`;

export const customerPurchaseLoyaltyProfile: SqlProblemDef = {
  id: 'customer-purchase-loyalty-profile',
  title: 'Customer purchase profile with top category and loyalty score',
  catalogueIds: ['lc3230'],
  interpreted: false,
  area: 14,
  concepts: ['several aggregates in one GROUP BY', 'COUNT(DISTINCT) of a joined column', 'top category per customer with a correlated ORDER BY … LIMIT 1', 'tie-break by most recent purchase', 'ROUND on numeric money'],
  tables: [
    {
      name: 'products',
      meaning: 'The catalogue of a garden centre, each product filed under one category.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'category', type: 'text', meaning: 'Category the product is sold under, such as Seeds or Tools.' },
        { name: 'price', type: 'numeric(10,2)', meaning: 'Current list price in rupees; not used by this report.' },
      ],
    },
    {
      name: 'transactions',
      meaning: 'Purchases at the garden centre, one row per purchase of one product.',
      columns: [
        { name: 'transaction_id', type: 'integer', primaryKey: true, meaning: 'Purchase number.' },
        { name: 'customer_id', type: 'integer', meaning: 'Loyalty-card number of the customer.' },
        { name: 'product_id', type: 'integer', references: 'products.product_id', meaning: 'The product bought.' },
        { name: 'transaction_date', type: 'date', meaning: 'Day of the purchase.' },
        { name: 'amount', type: 'numeric(10,2)', meaning: 'Amount paid, in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Customer 7 buys two different Seeds products and one Tools item, so Seeds is top and there are 2 categories, not 3. Customer 8 buys one Pots and one Soil item, a tie on count that the later Soil purchase wins. Customer 9 makes one large purchase.',
      rows: {
        products: [
          [1, 'Seeds', 95.0],
          [2, 'Tools', 1499.0],
          [3, 'Pots', 650.0],
          [4, 'Seeds', 120.0],
          [5, 'Soil', 210.0],
        ],
        transactions: [
          [1, 7, 1, '2024-02-03', 450.0],
          [2, 7, 2, '2024-02-10', 1250.0],
          [3, 7, 4, '2024-03-01', 300.0],
          [4, 8, 3, '2024-01-15', 820.5],
          [5, 8, 5, '2024-02-20', 179.5],
          [6, 9, 2, '2024-03-05', 3999.0],
        ],
      },
    },
    {
      id: 'ties-and-rounding',
      name: 'Equal scores, a category tie and long decimals',
      why: 'Customers 20 and 21 both score 25.00 and must be ordered by customer_id. Customer 20 ties Pots and Tools on count; the later Tools purchase wins even though Pots comes first alphabetically. Customer 22’s Soil count of 2 beats a more recent Pots purchase, and 1234.56 / 100 must round to 12.35 in the score.',
      rows: {
        products: [
          [2, 'Tools', 1499.0],
          [3, 'Pots', 650.0],
          [4, 'Seeds', 120.0],
          [5, 'Soil', 210.0],
        ],
        transactions: [
          [11, 21, 2, '2024-06-01', 200.0],
          [12, 21, 4, '2024-06-09', 300.0],
          [13, 20, 3, '2024-04-01', 250.0],
          [14, 20, 2, '2024-05-01', 250.0],
          [15, 22, 5, '2024-01-10', 400.0],
          [16, 22, 5, '2024-02-10', 400.0],
          [17, 22, 3, '2024-03-10', 434.56],
        ],
      },
    },
    {
      id: 'no-purchases',
      name: 'Catalogue but no purchases',
      why: 'Products exist but nobody has bought anything, so there is no customer to profile and the answer is empty.',
      rows: {
        products: [
          [1, 'Seeds', 95.0],
          [2, 'Tools', 1499.0],
        ],
        transactions: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id', 'total_amount', 'transaction_count', 'unique_categories', 'avg_transaction_amount', 'top_category', 'loyalty_score'],
      rows: [[7, '2000.00', 3, 2, '666.67', 'Seeds', '50.00'], [9, '3999.00', 1, 1, '3999.00', 'Tools', '49.99'], [8, '1000.00', 2, 2, '500.00', 'Soil', '30.00']],
    },
    'ties-and-rounding': {
      columns: ['customer_id', 'total_amount', 'transaction_count', 'unique_categories', 'avg_transaction_amount', 'top_category', 'loyalty_score'],
      rows: [[22, '1234.56', 3, 2, '411.52', 'Soil', '42.35'], [20, '500.00', 2, 2, '250.00', 'Tools', '25.00'], [21, '500.00', 2, 2, '250.00', 'Seeds', '25.00']],
    },
    'no-purchases': {
      columns: ['customer_id', 'total_amount', 'transaction_count', 'unique_categories', 'avg_transaction_amount', 'top_category', 'loyalty_score'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts the per-customer report with the customer’s number.',
      why: 'Every output row describes one customer’s buying behaviour.',
      how: 'Customers 7, 8 and 9 each get one row in the sample.',
      alternatives: 'Selecting a customer name would need a customers table, which this problem does not have.',
      tradeoff: 'The id is enough to identify the customer and keeps the join count low.',
      when: 'Any report with one row per customer.',
    },
    {
      line: 2,
      what: 'Adds up everything the customer paid and rounds it to two decimals, as total_amount.',
      why: 'Total spend is one of the profile figures and also feeds the loyalty score.',
      how: 'Customer 7: 450.00 + 1250.00 + 300.00 = 2000.00.',
      alternatives: 'Without round the result is already two decimals because amount is numeric(10,2).',
      tradeoff: 'The round is kept because the question asks for two decimals whatever the column type.',
      when: 'Money totals in a customer summary.',
    },
    {
      line: 3,
      what: 'Counts the customer’s purchases as transaction_count.',
      why: 'Purchase frequency is part of the profile and is weighted by 10 in the loyalty score.',
      how: 'Customer 7 has three purchase rows, so 3.',
      alternatives: 'count(t.transaction_id) gives the same since the key is never NULL.',
      tradeoff: 'count(*) is the plainest way to count rows in a group.',
      when: 'Counting events per person.',
    },
    {
      line: 4,
      what: 'Counts how many different categories the customer bought from, as unique_categories.',
      why: 'Breadth of interest is part of the profile; two products in one category count once.',
      how: 'Customer 7 bought products 1 and 4, both Seeds, plus Tools, so 2 rather than 3.',
      alternatives: 'count(distinct t.product_id) counts products instead of categories and gives 3 for customer 7.',
      tradeoff: 'DISTINCT costs a sort or hash per group but is necessary to avoid double counting.',
      when: 'Measuring variety, such as distinct categories, stores or cities per person.',
    },
    {
      line: 5,
      what: 'Takes the mean purchase amount and rounds it, as avg_transaction_amount.',
      why: 'The typical basket size is part of the profile.',
      how: 'Customer 7: 2000.00 / 3 = 666.666…, which rounds to 666.67.',
      alternatives: 'sum(t.amount) / count(*) is the same calculation written out.',
      tradeoff: 'avg is shorter; both need rounding because the division repeats.',
      when: 'Average order value and similar per-person means.',
    },
    {
      line: 6,
      what: 'Opens a subquery that returns the customer’s top category.',
      why: 'The top category needs its own grouping by category, which the outer per-customer group cannot provide.',
      how: 'For customer 8 it returns Soil; for customer 7 it returns Seeds.',
      alternatives: 'A CTE of category counts ranked with ROW_NUMBER or RANK, joined back on rank 1, is the window version.',
      tradeoff: 'The subquery runs once per customer, which is simple and drawable but repeats work on big data.',
      when: 'Picking one “favourite” value per group: top category, most-used store, usual payment method.',
    },
    {
      line: 7,
      what: 'Reads purchases again inside the subquery, under the name t2.',
      why: 'The outer query’s rows are already grouped by customer, so the subquery needs its own copy of the purchases.',
      how: 'For customer 7 it will see the three purchase rows 1, 2 and 3.',
      alternatives: 'Reusing a CTE of joined rows would avoid repeating the join.',
      tradeoff: 'A second alias keeps the inner and outer rows clearly separate.',
      when: 'Correlated lookups into the same table as the outer query.',
    },
    {
      line: 8,
      what: 'Attaches each purchase’s category inside the subquery.',
      why: 'Categories live in products, not in transactions.',
      how: 'Purchase 3 (product 4) becomes Seeds, the same category as purchase 1.',
      alternatives: 'USING (product_id) is a shorter join condition.',
      tradeoff: 'An explicit ON keeps the two aliases visible.',
      when: 'Whenever a lookup attribute lives in another table.',
    },
    {
      line: 9,
      what: 'Keeps only the purchases of the customer in the current outer row.',
      why: 'This correlation is what makes the top category belong to that customer.',
      how: 'When the outer row is customer 8, only purchases 4 and 5 remain.',
      alternatives: 'Dropping this condition would return one global top category for everyone.',
      tradeoff: 'The correlation reruns the subquery per customer; an index on customer_id makes it cheap.',
      when: 'Any per-row lookup in a correlated subquery.',
    },
    {
      line: 10,
      what: 'Makes one group per category within that customer’s purchases.',
      why: 'The favourite is the category bought most often, so purchases must be counted per category.',
      how: 'Customer 7’s purchases form two groups: Seeds (2 rows) and Tools (1 row).',
      alternatives: 'Grouping by product_id would find a favourite product instead.',
      tradeoff: 'Grouping by the category text is direct; there is no category id to use instead.',
      when: 'Counting choices per option inside one person’s history.',
    },
    {
      line: 11,
      what: 'Puts the most-bought category first, breaking ties by the latest purchase, then by name.',
      why: 'The question ranks by number of purchases and resolves ties in favour of the most recent one.',
      how: 'Customer 8 has Pots and Soil once each; Soil’s 2024-02-20 is later than Pots’ 2024-01-15, so Soil comes first.',
      alternatives: 'Ordering ties by category name alone would pick Pots for customer 8, which is not the stated rule.',
      tradeoff: 'The final p2.category only matters if two categories tie on count and latest day, which keeps the answer deterministic.',
      when: 'Ranking options with a primary measure and an ordered list of tie-breakers.',
    },
    {
      line: 12,
      what: 'Keeps only the first category and names it top_category.',
      why: 'A scalar subquery must return one value, and the first row after sorting is the winner.',
      how: 'Customer 7’s sorted list is Seeds, Tools; LIMIT 1 keeps Seeds.',
      alternatives: 'FETCH FIRST 1 ROW ONLY is the standard spelling of LIMIT 1.',
      tradeoff: 'LIMIT 1 hides real ties, so the ORDER BY must break them explicitly.',
      when: 'Top-one-per-group lookups.',
    },
    {
      line: 13,
      what: 'Computes the loyalty score: ten points per purchase plus one point per 100 rupees, rounded to two decimals.',
      why: 'The question defines loyalty as transactions × 10 + total / 100.',
      how: 'Customer 7: 3 × 10 + 2000.00 / 100 = 50.00; customer 9: 10 + 39.99 = 49.99.',
      alternatives: 'Reusing the rounded total_amount would round twice; the question rounds only the final value.',
      tradeoff: 'Repeating count(*) and sum keeps the score exact because no column alias can be reused here.',
      when: 'Weighted scores built from several aggregates.',
    },
    {
      line: 14,
      what: 'Reads every purchase, calling the table t.',
      why: 'Each purchase contributes to its customer’s totals and counts.',
      how: 'Six purchases in the sample.',
      alternatives: 'Starting from products would need a LEFT JOIN and would add rows for unsold products.',
      tradeoff: 'Starting from purchases lists only customers who bought something.',
      when: 'Customer summaries built from a fact table.',
    },
    {
      line: 15,
      what: 'Attaches each purchase’s category for the unique_categories count.',
      why: 'The distinct category count needs the category of every purchase.',
      how: 'Purchases 1 and 3 both get Seeds, purchase 2 gets Tools.',
      alternatives: 'An inner join is right because every purchase refers to an existing product.',
      tradeoff: 'If a purchase pointed to a missing product an inner join would drop it; the foreign key prevents that.',
      when: 'Joining a fact table to its lookup table.',
    },
    {
      line: 16,
      what: 'Makes one group per customer.',
      why: 'Every figure in the report is per customer.',
      how: 'Customer 7’s three purchases form one group.',
      alternatives: 'Adding the category to GROUP BY would split each customer per category.',
      tradeoff: 'Grouping by customer only means the category must be handled by aggregates or the subquery.',
      when: 'Per-person summaries built from purchase rows.',
    },
    {
      line: 17,
      what: 'Sorts by loyalty score from high to low, then by customer number, and ends the statement.',
      why: 'The question asks for the most loyal customers first and breaks equal scores by customer_id.',
      how: 'Sample order: 7 (50.00), 9 (49.99), 8 (30.00).',
      alternatives: 'ORDER BY 7 DESC, 1 uses positions, which break when columns move.',
      tradeoff: 'The alias loyalty_score is readable; PostgreSQL allows a bare output alias in ORDER BY.',
      when: 'Ranked lists with a deterministic tie-break.',
    },
  ],
  alternatives: [
    {
      name: 'Category ranking in CTEs with ROW_NUMBER',
      sql: `with per_cat as (
  select t.customer_id, p.category, count(*) as cnt, max(t.transaction_date) as last_day
  from transactions t
  join products p on p.product_id = t.product_id
  group by t.customer_id, p.category
), ranked as (
  select customer_id, category,
         row_number() over (partition by customer_id order by cnt desc, last_day desc, category) as rn
  from per_cat
)
select t.customer_id,
       round(sum(t.amount), 2) as total_amount,
       count(*) as transaction_count,
       count(distinct p.category) as unique_categories,
       round(avg(t.amount), 2) as avg_transaction_amount,
       r.category as top_category,
       round(count(*) * 10 + sum(t.amount) / 100, 2) as loyalty_score
from transactions t
join products p on p.product_id = t.product_id
join ranked r on r.customer_id = t.customer_id and r.rn = 1
group by t.customer_id, r.category
order by loyalty_score desc, t.customer_id;`,
      verdict: 'equivalent',
      explanation: 'per_cat counts each customer’s purchases per category, ROW_NUMBER ranks the categories by the same rules, and rank 1 is joined back as the top category.',
      readability: 'Longer, but each step has a name.',
      performance: 'Computes all category counts in one pass instead of one subquery per customer.',
      prefer: 'This on large data; the reference is shorter and can be traced.',
    },
    {
      name: 'Breaking category ties alphabetically',
      sql: `select t.customer_id,
       round(sum(t.amount), 2) as total_amount,
       count(*) as transaction_count,
       count(distinct p.category) as unique_categories,
       round(avg(t.amount), 2) as avg_transaction_amount,
       (select p2.category
        from transactions t2
        join products p2 on p2.product_id = t2.product_id
        where t2.customer_id = t.customer_id
        group by p2.category
        order by count(*) desc, p2.category
        limit 1) as top_category,
       round(count(*) * 10 + sum(t.amount) / 100, 2) as loyalty_score
from transactions t
join products p on p.product_id = t.product_id
group by t.customer_id
order by loyalty_score desc, t.customer_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'ties-and-rounding'],
      explanation: 'Without the recency tie-break, customer 8 gets Pots and customer 20 gets Pots, although their latest purchases were Soil and Tools.',
      readability: 'Slightly shorter.',
      performance: 'The same.',
      prefer: 'The reference: the question breaks ties by the most recent purchase.',
    },
  ],
  debugging: [
    {
      name: 'Selecting the category without grouping it',
      sql: `select t.customer_id, p.category as top_category, count(*) as transaction_count
from transactions t
join products p on p.product_id = t.product_id
group by t.customer_id;`,
      errorPattern: 'column "p.category" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`p.category` in the SELECT list.',
      why: 'A customer group holds several categories; PostgreSQL will not pick one at random as old MySQL modes did.',
      diagnose: 'A “must appear in the GROUP BY clause” error naming p.category.',
      fix: 'Choose the category on purpose with a correlated subquery or a ranked CTE.',
      prevent: 'Every selected column must be grouped, aggregated or computed by a subquery.',
    },
    {
      name: 'Counting distinct products instead of categories',
      sql: `select t.customer_id,
       round(sum(t.amount), 2) as total_amount,
       count(*) as transaction_count,
       count(distinct t.product_id) as unique_categories,
       round(avg(t.amount), 2) as avg_transaction_amount,
       (select p2.category
        from transactions t2
        join products p2 on p2.product_id = t2.product_id
        where t2.customer_id = t.customer_id
        group by p2.category
        order by count(*) desc, max(t2.transaction_date) desc, p2.category
        limit 1) as top_category,
       round(count(*) * 10 + sum(t.amount) / 100, 2) as loyalty_score
from transactions t
join products p on p.product_id = t.product_id
group by t.customer_id
order by loyalty_score desc, t.customer_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; customer 7 shows 3 categories instead of 2.',
      where: '`count(distinct t.product_id)`.',
      why: 'Two different Seeds products are two products but one category.',
      diagnose: 'Compare unique_categories with the categories you can list for one customer.',
      fix: 'Count distinct p.category.',
      prevent: 'Count the thing the question names, not the nearest id.',
    },
    {
      name: 'Breaking ties by the earliest purchase',
      sql: `select t.customer_id,
       round(sum(t.amount), 2) as total_amount,
       count(*) as transaction_count,
       count(distinct p.category) as unique_categories,
       round(avg(t.amount), 2) as avg_transaction_amount,
       (select p2.category
        from transactions t2
        join products p2 on p2.product_id = t2.product_id
        where t2.customer_id = t.customer_id
        group by p2.category
        order by count(*) desc, max(t2.transaction_date), p2.category
        limit 1) as top_category,
       round(count(*) * 10 + sum(t.amount) / 100, 2) as loyalty_score
from transactions t
join products p on p.product_id = t.product_id
group by t.customer_id
order by loyalty_score desc, t.customer_id;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-rounding'],
      what: 'No error; tied customers get the category they bought least recently.',
      where: '`max(t2.transaction_date)` without DESC.',
      why: 'ORDER BY sorts ascending by default, so the oldest date wins the tie.',
      diagnose: 'Check customer 8: the latest purchase was Soil, but Pots is shown.',
      fix: 'Add DESC to the date tie-break.',
      prevent: 'Write ASC or DESC on every sort key when the direction matters.',
    },
  ],
  experiments: [
    {
      name: 'Customer 8 buys another pot',
      hypothesis: 'A second Pots purchase breaks the tie by count, so customer 8’s top category becomes Pots and the score rises.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (transaction_id, customer_id, product_id, transaction_date, amount) values (7, 8, 3, '2024-01-30', 600.00)"],
      why: 'Pots now has 2 purchases against Soil’s 1, so recency no longer decides; total becomes 1600.00 and the score 30 + 16 = 46.00.',
      conclusion: 'The recency rule only applies when counts are equal.',
      changesResult: true,
    },
    {
      name: 'Change a list price',
      hypothesis: 'Raising the Tools list price changes nothing, because the report uses the amount actually paid.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update products set price = 1799.00 where product_id = 2'],
      why: 'price is never read by the query; amount records what each customer paid.',
      conclusion: 'Use the transaction amount for spend; a catalogue price can change after the sale.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A garden centre wants a profile of each loyalty-card customer: how much they spend, how often, how varied their buying is, what they buy most, and a loyalty score to rank them.',
    statement: 'For each customer return customer_id, total_amount (sum of amounts), transaction_count, unique_categories (distinct categories bought), avg_transaction_amount, top_category (the category bought most often; ties go to the category with the most recent purchase) and loyalty_score = transaction_count × 10 + total_amount / 100. Round the money values and the score to two decimals. Order by loyalty_score descending, then customer_id.',
    objective: 'Combine several aggregates in one GROUP BY and pick a favourite category per customer with a correlated subquery and explicit tie-breakers.',
    assumptions: ['Every purchase refers to an existing product.', 'Only final values are rounded; the score uses the unrounded total.', 'If two categories tie on both count and latest purchase day, the alphabetically first is taken.', 'price is not used by any figure.'],
    intuition: 'One pass groups a customer’s purchases for totals, counts and averages; a small side query per customer counts their purchases per category and takes the first after sorting.',
    construction: ['Join transactions to products.', 'Group by customer and compute sum, count, distinct categories and average.', 'Find the top category with a correlated subquery sorted by count, then latest date.', 'Compute the loyalty score from count and sum.', 'Round and order by score descending, then customer_id.'],
    processing: 'FROM transactions JOIN products → GROUP BY customer → aggregates → correlated subquery per customer for top_category → SELECT and ROUND → ORDER BY loyalty_score DESC, customer_id.',
    complexity: 'The main grouping is O(n log n); the subquery scans each customer’s purchases again, about O(n) more in total with an index on customer_id.',
    mistakes: ['Selecting p.category directly in a per-customer group.', 'Counting distinct products instead of categories.', 'Forgetting DESC on the recency tie-break.', 'Rounding the total before using it in the score.'],
    hints: ['Which figure cannot be computed by grouping per customer alone?', 'What does customer 8 buy, and on which days?', 'Is 2 Seeds products one category or two?'],
    edgeCases: ['Two categories with the same count: the later purchase wins.', 'Count beats recency when counts differ.', 'Equal loyalty scores ordered by customer_id.', 'A customer with a single purchase.', 'No purchases: empty.'],
    postgresNotes: ['PostgreSQL’s round(x, 2) needs numeric: amounts stored as numeric round directly, floats must be cast first.', 'MySQL can let an ungrouped column through in a GROUP BY; PostgreSQL refuses, so the favourite category must be chosen explicitly.'],
    practice: 'Add each customer’s first purchase date and list only customers with at least two categories.',
  },
};
