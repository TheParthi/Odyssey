import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.store_id, s.store_name, s.location,
       e.product_name as most_exp_product, c.product_name as cheapest_product,
       round(c.quantity::numeric / e.quantity, 2) as imbalance_ratio
from stores s
join inventory e on e.store_id = s.store_id
join inventory c on c.store_id = s.store_id
where e.price = (select max(x.price) from inventory x where x.store_id = s.store_id)
  and c.price = (select min(y.price) from inventory y where y.store_id = s.store_id)
  and (select count(distinct z.product_name) from inventory z where z.store_id = s.store_id) >= 3
  and e.quantity < c.quantity
order by imbalance_ratio desc, s.store_name, s.store_id;`;

export const storeInventoryImbalance: SqlProblemDef = {
  id: 'store-inventory-imbalance',
  title: 'Stores short on their most expensive product',
  catalogueIds: ['lc3626'],
  interpreted: false,
  area: 14,
  concepts: ['most and least expensive row per group with MAX/MIN subqueries', 'joining one table twice for two roles', 'counting distinct products per store', 'integer vs numeric division', 'ROUND to two decimals'],
  tables: [
    {
      name: 'stores',
      meaning: 'Grocery stores in a regional chain.',
      columns: [
        { name: 'store_id', type: 'integer', primaryKey: true, meaning: 'Store number.' },
        { name: 'store_name', type: 'text', meaning: 'Name of the store.' },
        { name: 'location', type: 'text', meaning: 'Town the store is in.' },
      ],
    },
    {
      name: 'inventory',
      meaning: 'Stock lines: how many units of a product a store holds and the unit price.',
      columns: [
        { name: 'inventory_id', type: 'integer', primaryKey: true, meaning: 'Stock line number.' },
        { name: 'store_id', type: 'integer', references: 'stores.store_id', meaning: 'The store holding the stock.' },
        { name: 'product_name', type: 'text', meaning: 'Name of the product.' },
        { name: 'quantity', type: 'integer', meaning: 'Units in stock, always at least 1.' },
        { name: 'price', type: 'numeric(8,2)', meaning: 'Unit price in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Harbour Mart holds 8 saffron tins against 50 bags of salt (6.25) and Ridge Pantry 12 jars of honey against 30 bags of flour (2.50); Lakeside Grocer has more of its dearest product and Metro Basket sells only two products.',
      rows: {
        stores: [
          [1, 'Harbour Mart', 'Kochi'],
          [2, 'Ridge Pantry', 'Shimla'],
          [3, 'Lakeside Grocer', 'Bhopal'],
          [4, 'Metro Basket', 'Pune'],
        ],
        inventory: [
          [101, 1, 'Saffron', 8, 450],
          [102, 1, 'Basmati rice', 40, 95],
          [103, 1, 'Salt', 50, 20],
          [104, 2, 'Honey', 12, 600],
          [105, 2, 'Tea', 30, 250],
          [106, 2, 'Apples', 25, 120],
          [107, 2, 'Wheat flour', 30, 45],
          [108, 3, 'Ghee', 60, 700],
          [109, 3, 'Lentils', 20, 110],
          [110, 3, 'Sugar', 35, 42],
          [111, 4, 'Olive oil', 5, 800],
          [112, 4, 'Bread', 50, 40],
        ],
      },
    },
    {
      id: 'ties-and-traps',
      name: 'Equal ratios, equal stock and a repeated product',
      why: 'Alpine and Bay both round to 2.33 (7/3 and 14/6) and are ordered by name; Corner Shop has equal stock, which is not less; Dune Depot has three stock lines but only two different products.',
      rows: {
        stores: [
          [11, 'Bay Provisions', 'Goa'],
          [12, 'Alpine Stores', 'Manali'],
          [13, 'Corner Shop', 'Mysuru'],
          [14, 'Dune Depot', 'Jaisalmer'],
        ],
        inventory: [
          [201, 11, 'Cashews', 6, 900],
          [202, 11, 'Coconut', 20, 35],
          [203, 11, 'Rice', 14, 30],
          [204, 12, 'Walnuts', 3, 1100],
          [205, 12, 'Apples', 9, 150],
          [206, 12, 'Potatoes', 7, 25],
          [207, 13, 'Cheese', 15, 520],
          [208, 13, 'Milk', 40, 60],
          [209, 13, 'Eggs', 15, 7],
          [210, 14, 'Coffee', 4, 300],
          [211, 14, 'Coffee', 6, 280],
          [212, 14, 'Rice', 30, 50],
        ],
      },
    },
    {
      id: 'well-stocked',
      name: 'No imbalance anywhere',
      why: 'Both stores hold more of their dearest product than of their cheapest, so no store is reported and the answer is empty.',
      rows: {
        stores: [
          [21, 'Fern Grocers', 'Ooty'],
          [22, 'Gate Supplies', 'Nashik'],
        ],
        inventory: [
          [301, 21, 'Cardamom', 40, 380],
          [302, 21, 'Oats', 25, 140],
          [303, 21, 'Onions', 30, 30],
          [304, 22, 'Grapes', 18, 160],
          [305, 22, 'Paneer', 12, 90],
          [306, 22, 'Bananas', 10, 40],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['store_id', 'store_name', 'location', 'most_exp_product', 'cheapest_product', 'imbalance_ratio'],
      rows: [[1, 'Harbour Mart', 'Kochi', 'Saffron', 'Salt', '6.25'], [2, 'Ridge Pantry', 'Shimla', 'Honey', 'Wheat flour', '2.50']],
    },
    'ties-and-traps': {
      columns: ['store_id', 'store_name', 'location', 'most_exp_product', 'cheapest_product', 'imbalance_ratio'],
      rows: [[12, 'Alpine Stores', 'Manali', 'Walnuts', 'Potatoes', '2.33'], [11, 'Bay Provisions', 'Goa', 'Cashews', 'Rice', '2.33']],
    },
    'well-stocked': {
      columns: ['store_id', 'store_name', 'location', 'most_exp_product', 'cheapest_product', 'imbalance_ratio'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the store’s number, name and location.',
      why: 'The answer identifies each imbalanced store with these columns.',
      how: 'Harbour Mart in Kochi and Ridge Pantry in Shimla come out of the sample.',
      alternatives: 'Only the id could be returned and the name joined later, at the cost of another join.',
      tradeoff: 'Taking them from stores directly is simplest.',
      when: 'Reports that label each result row with descriptive columns.',
    },
    {
      line: 2,
      what: 'Names the dearest product and the cheapest product of the store.',
      why: 'The two products being compared are part of the answer.',
      how: 'For Harbour Mart, e is the Saffron row and c is the Salt row.',
      alternatives: 'A window version picks them with ROW_NUMBER over price descending and ascending.',
      tradeoff: 'Two aliases of the same table make the two roles explicit.',
      when: 'Comparing two specific rows of one group.',
    },
    {
      line: 3,
      what: 'Divides the cheapest product’s stock by the dearest product’s stock, to two decimals.',
      why: 'The ratio shows how lopsided the stock is; the cast stops integer division.',
      how: 'Harbour Mart: 50 / 8 = 6.25; Ridge Pantry: 30 / 12 = 2.50.',
      alternatives: 'c.quantity * 1.0 / e.quantity also produces a numeric result.',
      tradeoff: 'An explicit ::numeric cast states the intent most clearly.',
      when: 'Any ratio of two integer columns.',
    },
    {
      line: 4,
      what: 'Reads the stores, calling the table `s`.',
      why: 'Each answer row is one store.',
      how: 'Four stores in the sample.',
      alternatives: 'Starting from inventory and joining stores last works the same way.',
      tradeoff: 'Starting from stores reads as “for each store”.',
      when: 'Per-entity reports built from child rows.',
    },
    {
      line: 5,
      what: 'Attaches every stock line of the store as a candidate for the dearest product.',
      why: 'The dearest product is one of the store’s own lines; the WHERE picks which.',
      how: 'Harbour Mart gets three candidate rows for e: Saffron, Basmati rice and Salt.',
      alternatives: 'A correlated subquery in SELECT could fetch the name, but quantity is needed too.',
      tradeoff: 'A join makes all its columns available at once.',
      when: 'Picking one row of a group by a condition.',
    },
    {
      line: 6,
      what: 'Attaches every stock line again as a candidate for the cheapest product.',
      why: 'The cheapest product is a second, independent role from the same table.',
      how: 'Harbour Mart now has 3 × 3 = 9 pairs before filtering.',
      alternatives: 'Two CTEs, one for the dearest and one for the cheapest row, avoid the pairing.',
      tradeoff: 'Pairing is small per store and keeps one SELECT.',
      when: 'Comparing two rows of the same table.',
    },
    {
      line: 7,
      what: 'Keeps only the pairs whose e row has the store’s highest price.',
      why: 'e must be the most expensive product.',
      how: 'The subquery returns 450 for Harbour Mart, so only Saffron survives as e.',
      alternatives: 'NOT EXISTS (a dearer line in the same store) is the same test.',
      tradeoff: 'Comparing with max() reads directly as “the highest price”.',
      when: 'Finding the top row of each group without a window.',
    },
    {
      line: 8,
      what: 'Keeps only the pairs whose c row has the store’s lowest price.',
      why: 'c must be the cheapest product.',
      how: 'The subquery returns 20 for Harbour Mart, so only Salt survives as c.',
      alternatives: 'ROW_NUMBER over price ascending, keeping row 1, does the same.',
      tradeoff: 'If two products shared the lowest price both would be kept; the data assumes they do not.',
      when: 'Finding the bottom row of each group without a window.',
    },
    {
      line: 9,
      what: 'Keeps only stores that sell at least three different products.',
      why: 'The comparison is only meaningful for stores with a real range of products.',
      how: 'Metro Basket sells 2 products and is dropped; Dune Depot has 3 lines but only 2 products.',
      alternatives: 'Joining a grouped list of stores with HAVING count(distinct …) >= 3 is the same filter.',
      tradeoff: 'The correlated count is easy to read but runs once per candidate pair.',
      when: 'Group-size conditions in a query that is not grouped.',
    },
    {
      line: 10,
      what: 'Keeps stores where the dearest product has less stock than the cheapest.',
      why: 'That is the imbalance being reported.',
      how: 'Harbour Mart: 8 < 50 passes; Lakeside Grocer: 60 < 35 fails.',
      alternatives: 'Filtering on the ratio > 1 gives the same rows.',
      tradeoff: 'Comparing quantities avoids division in the filter.',
      when: 'Comparing two picked rows of a group.',
    },
    {
      line: 11,
      what: 'Puts the largest ratios first, then store names alphabetically, then the store number.',
      why: 'The question asks for that order; the number fixes the order of equal names.',
      how: 'Harbour Mart (6.25) comes before Ridge Pantry (2.50).',
      alternatives: 'Ordering by the unrounded ratio could split stores that print the same value.',
      tradeoff: 'Ordering by the rounded alias matches what the reader sees.',
      when: 'Ranked lists with an alphabetical tie-break.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER in CTEs',
      sql: `with ranked as (
  select store_id, product_name, quantity,
         row_number() over (partition by store_id order by price desc) as by_high,
         row_number() over (partition by store_id order by price) as by_low
  from inventory
),
ranged as (
  select store_id from inventory group by store_id having count(distinct product_name) >= 3
)
select s.store_id, s.store_name, s.location,
       e.product_name as most_exp_product, c.product_name as cheapest_product,
       round(c.quantity::numeric / e.quantity, 2) as imbalance_ratio
from ranged r
join stores s on s.store_id = r.store_id
join ranked e on e.store_id = r.store_id and e.by_high = 1
join ranked c on c.store_id = r.store_id and c.by_low = 1
where e.quantity < c.quantity
order by imbalance_ratio desc, s.store_name, s.store_id;`,
      verdict: 'equivalent',
      explanation: 'Each product is numbered from the dearest and from the cheapest; row 1 of each numbering is the product we want.',
      readability: 'Longer, but each role has its own name.',
      performance: 'One sort per numbering instead of a subquery per candidate pair.',
      prefer: 'This on large inventories; the reference when the logical trace should draw it.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: REFERENCE.replace('round(c.quantity::numeric / e.quantity, 2)', 'round(c.quantity / e.quantity, 2)'),
      errorPattern: null,
      differsOn: ['sample', 'ties-and-traps'],
      what: 'No error, but Harbour Mart shows 6.00 and Ridge Pantry 2.00.',
      where: '`c.quantity / e.quantity`.',
      why: 'Both columns are integers, and PostgreSQL drops the fraction of an integer division before ROUND ever sees it.',
      diagnose: 'Every ratio ends in .00.',
      fix: 'Cast one side to numeric before dividing.',
      prevent: 'Whenever you divide integer columns, decide first whether you want the fraction.',
    },
    {
      name: 'Rounding a double precision value',
      sql: REFERENCE.replace('round(c.quantity::numeric / e.quantity, 2)', 'round(c.quantity / e.quantity::float, 2)'),
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`round(… ::float, 2)`.',
      why: 'PostgreSQL only has round(numeric, int); there is no two-argument round for double precision.',
      diagnose: 'The error names round with a double precision argument.',
      fix: 'Divide as numeric, or cast the result: round((…)::numeric, 2).',
      prevent: 'Use numeric for any value you will round to decimals.',
    },
    {
      name: 'Counting stock lines instead of products',
      sql: REFERENCE.replace('count(distinct z.product_name)', 'count(*)'),
      errorPattern: null,
      differsOn: ['ties-and-traps'],
      what: 'No error, but Dune Depot appears with 7.50.',
      where: 'The product-count subquery.',
      why: 'Dune Depot has two Coffee lines and one Rice line: three rows, but only two different products.',
      diagnose: 'Check the reported stores’ distinct product names.',
      fix: 'Count distinct product names.',
      prevent: 'Ask whether “different products” means rows or distinct values.',
    },
  ],
  experiments: [
    {
      name: 'Harbour Mart restocks saffron',
      hypothesis: 'Raising saffron stock to 60 tins, above the 50 bags of salt, removes Harbour Mart from the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update inventory set quantity = 60 where inventory_id = 101'],
      changesResult: true,
      why: 'The dearest product now has more stock than the cheapest, so 60 < 50 fails.',
      conclusion: 'Only the two extreme products matter; the middle product never enters the comparison.',
    },
    {
      name: 'Multiply by 1.0 instead of casting',
      hypothesis: 'Writing c.quantity * 1.0 / e.quantity gives the same numeric ratios as the cast.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE.replace('round(c.quantity::numeric / e.quantity, 2)', 'round(c.quantity * 1.0 / e.quantity, 2)'),
      changesResult: false,
      why: '1.0 is a numeric literal, so the multiplication turns the integer into numeric before the division.',
      conclusion: 'Any way of making one side numeric works; what matters is that it happens before dividing.',
    },
  ],
  teaching: {
    scenario: 'A grocery chain suspects some stores order too little of their premium goods. The buying team wants stores where the most expensive product is scarcer than the cheapest.',
    statement: 'For each store that sells at least 3 different products, compare the quantity of its most expensive product with the quantity of its cheapest. Keep stores where the most expensive product has the smaller quantity. Return store_id, store_name, location, most_exp_product, cheapest_product and imbalance_ratio (cheapest quantity divided by most expensive quantity, rounded to 2 decimals), ordered by imbalance_ratio descending, then store_name ascending.',
    objective: 'Pick the top and bottom row of each group by price, compare them, and divide two integers without losing the fraction.',
    assumptions: ['Within a store, the highest price and the lowest price each belong to a single stock line.', 'Quantities are at least 1, so the division is always defined.', 'Stores with the same ratio and name are ordered by store_id.'],
    intuition: 'Use the inventory table twice: once as “the dearest line” and once as “the cheapest line”, pinned down by max and min price; then compare their stock.',
    construction: ['Join stores to inventory twice, as e and c.', 'Keep e at the store’s max price and c at its min price.', 'Keep stores with at least 3 distinct products where e.quantity < c.quantity.', 'Compute round(c.quantity::numeric / e.quantity, 2) and order.'],
    processing: 'FROM stores → JOIN inventory e → JOIN inventory c → WHERE (max price, min price, product count, stock comparison) → SELECT with the ratio → ORDER BY.',
    complexity: 'The double join makes k² pairs for a store with k lines and each subquery rescans the store, about O(k³) per store; small for real store ranges, and the window form is O(n log n).',
    mistakes: ['Integer division of the two quantities.', 'ROUND on a double precision value.', 'Counting stock lines instead of distinct products.', 'Using <= so equal stock counts as an imbalance.'],
    hints: ['How can one table play two roles in a query?', 'What is 50 / 8 in PostgreSQL integers?', 'Is a store with two Coffee lines selling two products?'],
    edgeCases: ['Equal stock: not an imbalance.', 'Fewer than 3 distinct products: excluded even with 3 lines.', 'Equal rounded ratios: ordered by name.', 'No imbalanced store: empty.'],
    postgresNotes: ['PostgreSQL integer / integer truncates (50 / 8 = 6); MySQL’s / returns 6.2500. Cast one side to numeric.', 'PostgreSQL has round(numeric, int) but no round(double precision, int); cast to numeric first.'],
    practice: 'Also return how many units of the middle-priced products the store holds in total.',
  },
};
