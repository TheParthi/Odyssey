import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select product_id, sum(quantity) as total_quantity
from sales
group by product_id
order by product_id;`;

export const productTotalQuantity: SqlProblemDef = {
  id: 'product-total-quantity',
  title: 'Total units sold per product',
  catalogueIds: ['lc1069'],
  interpreted: false,
  area: 10,
  concepts: ['GROUP BY one column', 'SUM per group', 'reading only the table that holds the facts', 'unsold products are not reported'],
  tables: [
    {
      name: 'product',
      meaning: 'The catalogue of an outdoor-gear shop: one row per product it lists.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'The product’s catalogue number.' },
        { name: 'product_name', type: 'text', meaning: 'The name printed on the shelf label.' },
      ],
    },
    {
      name: 'sales',
      meaning: 'Bulk orders the shop filled, one row per order line; the same sale number can be reused in a different year.',
      columns: [
        { name: 'sale_id', type: 'integer', primaryKey: true, meaning: 'The order number, unique within one year.' },
        { name: 'product_id', type: 'integer', references: 'product.product_id', meaning: 'The product that was ordered.' },
        { name: 'year', type: 'integer', primaryKey: true, meaning: 'The year the order was filled.' },
        { name: 'quantity', type: 'integer', meaning: 'How many units of the product the order contained.' },
        { name: 'price', type: 'integer', meaning: 'The unit price charged on that order, in whole dollars.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Trail Runner sells in three different years (4 + 3 + 1 = 8), Rain Shell twice (2 + 7 = 9), Camp Stove once (5); Head Torch never sells and must not appear.',
      rows: {
        product: [
          [101, 'Trail Runner'],
          [102, 'Rain Shell'],
          [103, 'Camp Stove'],
          [104, 'Head Torch'],
        ],
        sales: [
          [11, 101, 2021, 4, 120],
          [12, 102, 2021, 2, 85],
          [11, 101, 2022, 3, 118],
          [13, 103, 2022, 5, 60],
          [14, 101, 2023, 1, 125],
          [15, 102, 2023, 7, 80],
        ],
      },
    },
    {
      id: 'reused-sale-numbers',
      name: 'Reused sale numbers, one product only',
      why: 'Sale 1 exists in 2020, 2021 and 2022 for the same product; all three lines must be added, giving one row with 30 units, while the second product is never sold.',
      rows: {
        product: [
          [201, 'Dry Bag'],
          [202, 'Tent Pegs'],
        ],
        sales: [
          [1, 201, 2020, 10, 15],
          [1, 201, 2021, 12, 16],
          [1, 201, 2022, 8, 16],
        ],
      },
    },
    {
      id: 'no-sales',
      name: 'Catalogue but no sales',
      why: 'Products are listed but nothing has been sold, so there is no product with a total to report: the answer is empty.',
      rows: {
        product: [
          [301, 'Water Filter'],
          [302, 'Sleeping Mat'],
        ],
        sales: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id', 'total_quantity'],
      rows: [[101, 8], [102, 9], [103, 5]],
    },
    'reused-sale-numbers': {
      columns: ['product_id', 'total_quantity'],
      rows: [[201, 30]],
    },
    'no-sales': {
      columns: ['product_id', 'total_quantity'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each sold product’s number and the total units across all of its sales.',
      why: 'The question asks for the total quantity per product id, so one number per product is needed.',
      how: 'Trail Runner (101) has lines of 4, 3 and 1 units, so its total_quantity is 8; Rain Shell (102) gets 2 + 7 = 9.',
      alternatives: 'count(*) would count order lines instead of units, giving 3 for product 101 rather than 8.',
      tradeoff: 'SUM is the right aggregate because each line already carries a quantity, not a single unit.',
      when: 'Totalling an amount column per category, such as units, hours or dollars.',
    },
    {
      line: 2,
      what: 'Reads the sales table and nothing else.',
      why: 'Every fact the answer needs (product id and quantity) is in sales, so no join is required.',
      how: 'All six sample order lines are read; the product table with its unsold Head Torch is never touched.',
      alternatives: 'Joining product would let the query show names, or keep unsold products with a LEFT JOIN.',
      tradeoff: 'Skipping the join is simpler and faster, and it naturally leaves out products with no sales.',
      when: 'When the grouping key and the measured value live in the same table.',
    },
    {
      line: 3,
      what: 'Makes one group per product id found in sales.',
      why: 'The total must be computed separately for each product.',
      how: 'Products 101, 102 and 103 each form a group; 104 has no sales rows, so it has no group.',
      alternatives: 'GROUP BY 1, the position of the column in the SELECT list, means the same thing in PostgreSQL too.',
      tradeoff: 'Naming the column is clearer and survives reordering the SELECT list.',
      when: 'Any per-category total or count.',
    },
    {
      line: 4,
      what: 'Lists the products by number and ends the statement.',
      why: 'Any order is accepted, so product order is a neutral and easy-to-check choice.',
      how: 'The three groups come out as 101, 102, 103.',
      alternatives: 'Ordering by total_quantity desc would show the best-sellers first.',
      tradeoff: 'The sort is cheap here and makes the output easier to compare by eye.',
      when: 'Presenting a short per-product list to a person.',
    },
  ],
  alternatives: [
    {
      name: 'Join the catalogue first',
      sql: `select p.product_id, sum(s.quantity) as total_quantity
from product p
join sales s on s.product_id = p.product_id
group by p.product_id
order by p.product_id;`,
      verdict: 'equivalent',
      explanation: 'The inner join keeps only products with at least one sale, so the groups are the same as grouping sales directly.',
      readability: 'Slightly longer; useful if the product name is wanted next.',
      performance: 'An extra join that this question does not need.',
      prefer: 'The reference, unless product columns are also being reported.',
    },
    {
      name: 'Keep unsold products with a LEFT JOIN',
      sql: `select p.product_id, coalesce(sum(s.quantity), 0) as total_quantity
from product p
left join sales s on s.product_id = p.product_id
group by p.product_id
order by p.product_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'reused-sale-numbers', 'no-sales'],
      explanation: 'Head Torch, Tent Pegs and the whole no-sales catalogue appear with 0 units, but the question reports only products that were sold.',
      readability: 'Clear, but answers a different question.',
      performance: 'Reads the whole catalogue as well as the sales.',
      prefer: 'The reference here; this form when a stock report must list every product.',
    },
  ],
  debugging: [
    {
      name: 'Counting lines instead of units',
      sql: `select product_id, count(quantity) as total_quantity
from sales
group by product_id
order by product_id;`,
      errorPattern: null,
      differsOn: ['sample', 'reused-sale-numbers'],
      what: 'No error, but each total is the number of order lines: 3 for Trail Runner instead of 8.',
      where: '`count(quantity)`.',
      why: 'COUNT counts non-NULL values; it ignores what the values are.',
      diagnose: 'Totals are small whole numbers that match how many rows each product has.',
      fix: 'Use `sum(quantity)`.',
      prevent: 'Ask whether the question wants how many rows or how much of something.',
    },
    {
      name: 'Showing the name without grouping by it',
      sql: `select s.product_id, p.product_name, sum(s.quantity) as total_quantity
from sales s
join product p on p.product_id = s.product_id
group by s.product_id;`,
      errorPattern: 'must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`p.product_name` in the SELECT list.',
      why: 'The grouping key is s.product_id, and PostgreSQL cannot prove product_name has one value per group because it comes from another table’s key.',
      diagnose: 'An error saying column p.product_name must appear in the GROUP BY clause or be used in an aggregate function.',
      fix: 'Group by p.product_id, p.product_name (or s.product_id, p.product_name).',
      prevent: 'List every non-aggregated SELECT column in GROUP BY.',
    },
  ],
  experiments: [
    {
      name: 'Head Torch finally sells',
      hypothesis: 'One sale of product 104 adds a fourth row to the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into sales (sale_id, product_id, year, quantity, price) values (16, 104, 2023, 2, 30)'],
      changesResult: true,
      why: 'Product 104 now has a sales row, so it forms a group with a total of 2.',
      conclusion: 'A product enters the report only once it appears in sales.',
    },
    {
      name: 'Change a price',
      hypothesis: 'Raising the price of a sale does not move any quantity total.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update sales set price = 999 where sale_id = 13 and year = 2022'],
      changesResult: false,
      why: 'The query sums quantity only; price is never read.',
      conclusion: 'Columns the query does not use cannot change its answer.',
    },
  ],
  teaching: {
    scenario: 'An outdoor-gear shop fills bulk orders year after year and wants to know how many units of each product it has shipped in total.',
    statement: 'Return product_id and total_quantity: for every product that appears in sales, the sum of quantity over all of its sales in every year. Products that were never sold are not listed. Any order is accepted.',
    objective: 'Group one table by a key and SUM a measure, without joining a table the answer does not need.',
    assumptions: ['quantity is never NULL.', 'Every product_id in sales exists in product.', 'Only products that appear in sales are reported.'],
    intuition: 'Put every order line in a pile for its product, then add up the units in each pile.',
    construction: ['Read sales.', 'Group by product_id.', 'Sum quantity in each group.', 'Name the sum total_quantity.'],
    processing: 'FROM sales → GROUP BY product_id → SUM(quantity) → SELECT → ORDER BY product_id.',
    complexity: 'One pass over sales with a hash or sort on product_id: about O(n).',
    mistakes: ['COUNT instead of SUM.', 'Joining product and then selecting the name without grouping by it.', 'Adding unsold products with 0.'],
    hints: ['Which table has both the product and the quantity?', 'Do you want the number of lines or the number of units?'],
    edgeCases: ['A sale number reused across years: still separate lines.', 'A product in the catalogue with no sales: not listed.', 'No sales at all: empty.'],
    postgresNotes: ['GROUP BY 1 (by position) works in both MySQL and PostgreSQL.', 'SUM of integers returns bigint in PostgreSQL; the value is the same.'],
    practice: 'Also return the total revenue per product, quantity times price summed over every sale, as a second column.',
  },
};
