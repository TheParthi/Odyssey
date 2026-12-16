import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.product_id,
       p.price * (100 - coalesce(d.discount, 0)) / 100 as final_price,
       p.category
from products p
left join discounts d on d.category = p.category
order by p.product_id;`;

export const categoryDiscountFinalPrice: SqlProblemDef = {
  id: 'category-discount-final-price',
  title: 'Final price after the category discount',
  catalogueIds: ['lc3293'],
  interpreted: false,
  area: 11,
  concepts: ['LEFT JOIN keeps products without a discount', 'COALESCE turns a missing discount into 0', 'percentage arithmetic on numeric'],
  tables: [
    {
      name: 'products',
      meaning: 'Items sold by a home-goods web shop.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'category', type: 'text', meaning: 'The shop section the product belongs to, such as Kitchen or Garden.' },
        { name: 'price', type: 'numeric(10,2)', meaning: 'List price before any discount.' },
      ],
    },
    {
      name: 'discounts',
      meaning: 'This week’s promotion: a percentage off for some categories.',
      columns: [
        { name: 'category', type: 'text', primaryKey: true, meaning: 'The category the promotion applies to.' },
        { name: 'discount', type: 'integer', meaning: 'Percentage taken off the list price, from 0 to 100.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Kitchen items lose 15 % and Garden items 30 %, while the Books product has no promotion and must keep its full price of 18.50.',
      rows: {
        products: [
          [101, 'Kitchen', '40.00'],
          [102, 'Garden', '120.00'],
          [103, 'Books', '18.50'],
          [104, 'Kitchen', '25.00'],
          [105, 'Garden', '9.90'],
        ],
        discounts: [
          ['Kitchen', 15],
          ['Garden', 30],
        ],
      },
    },
    {
      id: 'zero-full-and-unused',
      name: '0 %, 100 % and a promotion nobody uses',
      why: 'A 0 % promotion leaves the price alone, a 100 % one makes the item free, a 25 % one checks plain percentages, a Furniture promotion has no products, and the Rugs product has no promotion at all.',
      rows: {
        products: [
          [201, 'Stationery', '6.40'],
          [202, 'Samples', '3.75'],
          [203, 'Lighting', '12.40'],
          [204, 'Rugs', '89.00'],
        ],
        discounts: [
          ['Stationery', 0],
          ['Samples', 100],
          ['Lighting', 25],
          ['Furniture', 50],
        ],
      },
    },
    {
      id: 'no-products',
      name: 'Promotions but no products',
      why: 'The catalogue is empty, so even though promotions exist there is no product to price and the answer is empty.',
      rows: {
        products: [],
        discounts: [
          ['Kitchen', 20],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id', 'final_price', 'category'],
      rows: [[101, '34.0000000000000000', 'Kitchen'], [102, '84.0000000000000000', 'Garden'], [103, '18.5000000000000000', 'Books'], [104, '21.2500000000000000', 'Kitchen'], [105, '6.9300000000000000', 'Garden']],
    },
    'zero-full-and-unused': {
      columns: ['product_id', 'final_price', 'category'],
      rows: [[201, '6.4000000000000000', 'Stationery'], [202, '0.00000000000000000000', 'Samples'], [203, '9.3000000000000000', 'Lighting'], [204, '89.0000000000000000', 'Rugs']],
    },
    'no-products': {
      columns: ['product_id', 'final_price', 'category'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each product’s number first.',
      why: 'The answer has one row per product, in the column order product_id, final_price, category.',
      how: 'Products 101 to 105 each give one row in the sample.',
      alternatives: 'Selecting d.category instead of p.category later would be NULL for products with no promotion.',
      tradeoff: 'Every output column is taken from products, the side that is never NULL.',
      when: 'Reports that list every item of a catalogue.',
    },
    {
      line: 2,
      what: 'Takes the discount percentage off the list price, treating a missing promotion as 0 %.',
      why: 'A product whose category has no promotion keeps its original price.',
      how: 'Product 101: 40.00 × (100 − 15) / 100 = 34.00. Product 103 has no promotion: 18.50 × 100 / 100 = 18.50.',
      alternatives: 'p.price - p.price * coalesce(d.discount, 0) / 100 is the same arithmetic written as a deduction.',
      tradeoff: 'Multiplying before dividing keeps numeric exact and avoids integer division of the percentage.',
      when: 'Applying optional percentage adjustments.',
    },
    {
      line: 3,
      what: 'Returns the product’s category as the last column.',
      why: 'The question asks for the category alongside the final price.',
      how: 'Product 102 shows Garden, and product 103 still shows Books.',
      alternatives: 'd.category would be NULL for product 103, whose category has no promotion row.',
      tradeoff: 'p.category is always present, so it is the safe choice after a LEFT JOIN.',
      when: 'Choosing which side of an outer join supplies a column.',
    },
    {
      line: 4,
      what: 'Reads every product, calling the table p.',
      why: 'Every product must appear, discounted or not.',
      how: 'Five products in the sample, one of them in a category without a promotion.',
      alternatives: 'Starting from discounts would need a RIGHT JOIN to reach the same rows.',
      tradeoff: 'Start from the table that defines who is in the answer.',
      when: 'Price lists covering the whole catalogue.',
    },
    {
      line: 5,
      what: 'Attaches the promotion of each product’s category, keeping products without one.',
      why: 'An inner join would drop products like 103 that have no promotion.',
      how: 'Products 101 and 104 match Kitchen (15); product 103 gets a NULL discount.',
      alternatives: 'A correlated subquery (select d.discount from discounts d where d.category = p.category) gives the same value.',
      tradeoff: 'category is the key of discounts, so the join never duplicates a product.',
      when: 'Optional lookups into a table keyed by the join column.',
    },
    {
      line: 6,
      what: 'Orders by product number and ends the statement.',
      why: 'The question asks for ascending product_id.',
      how: 'Rows come out as 101, 102, 103, 104, 105.',
      alternatives: 'Ordering by final_price would build a cheapest-first list.',
      tradeoff: 'product_id is unique, so this order is fully deterministic.',
      when: 'Catalogue listings in key order.',
    },
  ],
  alternatives: [
    {
      name: 'CASE for the missing promotion',
      sql: `select p.product_id,
       case when d.discount is null then p.price
            else p.price * (100 - d.discount) / 100 end as final_price,
       p.category
from products p
left join discounts d on d.category = p.category
order by p.product_id;`,
      verdict: 'equivalent',
      explanation: 'States the two situations separately: no promotion means the list price, otherwise the discounted price.',
      readability: 'Longer, but some readers find the explicit branch clearer than a COALESCE to 0.',
      performance: 'The same single join.',
      prefer: 'The COALESCE form for brevity; CASE if the rule for missing promotions might change.',
    },
    {
      name: 'Inner join',
      sql: `select p.product_id,
       p.price * (100 - d.discount) / 100 as final_price,
       p.category
from products p
join discounts d on d.category = p.category
order by p.product_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'zero-full-and-unused'],
      explanation: 'Products in a category with no promotion disappear instead of keeping their full price.',
      readability: 'Shorter, with no COALESCE.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference: every product must be priced.',
    },
  ],
  debugging: [
    {
      name: 'MySQL IFNULL',
      sql: `select p.product_id,
       p.price * (100 - ifnull(d.discount, 0)) / 100 as final_price,
       p.category
from products p
left join discounts d on d.category = p.category
order by p.product_id;`,
      errorPattern: 'function ifnull\\(integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ifnull(d.discount, 0)`.',
      why: 'IFNULL is a MySQL function; PostgreSQL only has the standard COALESCE.',
      diagnose: 'An error saying function ifnull(integer, integer) does not exist.',
      fix: 'Replace ifnull with coalesce; the arguments stay the same.',
      prevent: 'Use COALESCE everywhere: it is standard and also works in MySQL.',
    },
    {
      name: 'Dividing the percentage first',
      sql: `select p.product_id,
       p.price * (1 - coalesce(d.discount, 0) / 100) as final_price,
       p.category
from products p
left join discounts d on d.category = p.category
order by p.product_id;`,
      errorPattern: null,
      differsOn: ['sample', 'zero-full-and-unused'],
      what: 'No error, but almost no discount is applied.',
      where: '`coalesce(d.discount, 0) / 100`.',
      why: 'discount is an integer, so 15 / 100 is integer division and gives 0; only a 100 % promotion survives as 1.',
      diagnose: 'Final prices equal list prices for every product except fully free ones.',
      fix: 'Multiply by (100 - discount) first and divide by 100 last, or write 100.0.',
      prevent: 'Never divide two integers when you expect a fraction in PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'Books join the promotion',
      hypothesis: 'A 10 % Books promotion lowers product 103 from 18.50 to 16.65.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into discounts (category, discount) values ('Books', 10)"],
      why: '18.50 × 90 / 100 = 16.65; the LEFT JOIN now finds a row for Books.',
      conclusion: 'Adding a promotion row changes only the products in that category.',
      changesResult: true,
    },
    {
      name: 'Round to cents',
      hypothesis: 'Rounding to two decimals does not change any value here, because every result is already a whole number of cents.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select p.product_id,
       round(p.price * (100 - coalesce(d.discount, 0)) / 100, 2) as final_price,
       p.category
from products p
left join discounts d on d.category = p.category
order by p.product_id;`,
      why: 'Without round PostgreSQL prints extra zero decimals (such as 34.0000000000000000), but the numbers are the same.',
      conclusion: 'The problem states no rounding, so the reference leaves the value as computed; round only changes how it is displayed on this data.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A home-goods web shop runs weekly promotions by category. The pricing page must show every product with the price a customer will actually pay this week.',
    statement: 'Return product_id, final_price and category for every product, where final_price is the list price reduced by its category’s discount percentage. A product whose category has no promotion keeps its list price. Order by product_id.',
    objective: 'Use a LEFT JOIN with COALESCE so that a missing lookup behaves like a 0 % discount.',
    assumptions: [
      'There is no rounding rule, so the final price is left exactly as computed; the data is chosen so every result is a whole number of cents.',
      'A category appears at most once in discounts.',
      'discount is a whole percentage between 0 and 100.',
    ],
    intuition: 'Look up each product’s promotion; if there is none, pretend it is 0 %. Then the price paid is the list price times (100 − discount) over 100.',
    construction: ['Start from products.', 'LEFT JOIN discounts on category.', 'Replace a missing discount with 0 using COALESCE.', 'Compute price × (100 − discount) / 100 and order by product_id.'],
    processing: 'FROM products → LEFT JOIN discounts → SELECT with COALESCE and arithmetic → ORDER BY product_id.',
    complexity: 'One join on a key: about O(p + d) with a hash join, plus a sort on product_id.',
    mistakes: ['An inner join that drops products with no promotion.', 'Dividing the integer discount by 100 first, which gives 0.', 'Using MySQL’s IFNULL.'],
    hints: ['What does the join give for a product whose category has no promotion?', 'What is 15 / 100 with integers in PostgreSQL?', 'How do you turn NULL into 0?'],
    edgeCases: ['A 0 % promotion: price unchanged.', 'A 100 % promotion: price 0.', 'A promotion for a category with no products: ignored.', 'No products: empty answer.'],
    postgresNotes: [
      'MySQL’s IFNULL becomes COALESCE in PostgreSQL.',
      'PostgreSQL ROUND(x, 2) needs a numeric argument; here price is already numeric, so it would work directly if rounding were wanted.',
      'Dividing numeric values keeps extra decimal places, so PostgreSQL may display 34.0000000000000000 where MySQL shows 34.000000.',
    ],
    practice: 'Also return the amount saved on each product, and show 0 when there is no promotion.',
  },
};
