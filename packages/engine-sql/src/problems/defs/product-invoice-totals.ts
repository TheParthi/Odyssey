import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.name,
       coalesce(sum(i.rest), 0) as rest,
       coalesce(sum(i.paid), 0) as paid,
       coalesce(sum(i.canceled), 0) as canceled,
       coalesce(sum(i.refunded), 0) as refunded
from product p
left join invoice i on i.product_id = p.product_id
group by p.product_id, p.name
order by p.name;`;

export const productInvoiceTotals: SqlProblemDef = {
  id: 'product-invoice-totals',
  title: 'Invoice totals for every product, zeros included',
  catalogueIds: ['lc1677'],
  interpreted: false,
  area: 11,
  concepts: ['LEFT JOIN keeps products with no invoices', 'SUM over a group', 'COALESCE turns a missing sum into 0', 'GROUP BY key and name', 'ORDER BY a text column'],
  tables: [
    {
      name: 'product',
      meaning: 'The catalogue of a small kitchen-appliance wholesaler. Every product name is unique and written in lower case.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number, unique per product.' },
        { name: 'name', type: 'text', meaning: 'The product’s unique, lower-case name.' },
      ],
    },
    {
      name: 'invoice',
      meaning: 'One invoice per line sold to a shop, split into the amount still owed, paid, canceled and refunded.',
      columns: [
        { name: 'invoice_id', type: 'integer', primaryKey: true, meaning: 'Invoice number, unique per invoice.' },
        { name: 'product_id', type: 'integer', references: 'product.product_id', meaning: 'The product this invoice bills.' },
        { name: 'rest', type: 'integer', meaning: 'Amount on this invoice that the shop still has to pay.' },
        { name: 'paid', type: 'integer', meaning: 'Amount on this invoice the shop has already paid.' },
        { name: 'canceled', type: 'integer', meaning: 'Amount on this invoice that was canceled before payment.' },
        { name: 'refunded', type: 'integer', meaning: 'Amount on this invoice that was paid and then refunded.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'The kettle has two invoices whose amounts add up, the toaster has one, the blender has three and the mixer has none, so it must still appear with four zeros.',
      rows: {
        product: [
          [10, 'toaster'],
          [11, 'kettle'],
          [12, 'blender'],
          [13, 'mixer'],
        ],
        invoice: [
          [501, 11, 40, 120, 0, 0],
          [502, 11, 0, 75, 15, 10],
          [503, 10, 90, 0, 30, 0],
          [504, 12, 5, 60, 0, 20],
          [505, 12, 0, 45, 0, 0],
          [506, 12, 25, 0, 35, 5],
        ],
      },
    },
    {
      id: 'unbilled-and-zero',
      name: 'Unbilled products next to an all-zero invoice',
      why: 'Two products have no invoices at all and one has an invoice whose every amount is 0. All three rows look the same in the answer, and none of them may be dropped.',
      rows: {
        product: [
          [20, 'grill'],
          [21, 'airfryer'],
          [22, 'juicer'],
        ],
        invoice: [[601, 22, 0, 0, 0, 0]],
      },
    },
    {
      id: 'no-products',
      name: 'Empty catalogue',
      why: 'With no products in the catalogue there is nothing to report, so the answer is empty even though the query has a LEFT JOIN.',
      rows: { product: [], invoice: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['name', 'rest', 'paid', 'canceled', 'refunded'],
      rows: [['blender', 30, 105, 35, 25], ['kettle', 40, 195, 15, 10], ['mixer', 0, 0, 0, 0], ['toaster', 90, 0, 30, 0]],
    },
    'unbilled-and-zero': {
      columns: ['name', 'rest', 'paid', 'canceled', 'refunded'],
      rows: [['airfryer', 0, 0, 0, 0], ['grill', 0, 0, 0, 0], ['juicer', 0, 0, 0, 0]],
    },
    'no-products': {
      columns: ['name', 'rest', 'paid', 'canceled', 'refunded'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the product’s name as the first column of every output row.',
      why: 'The question identifies each product by its name, which is unique, and orders by it too.',
      how: 'p.name comes from product, so the mixer in the sample is named even though no invoice mentions it.',
      alternatives: 'Returning p.product_id as well would be harmless, but the expected output has only the name.',
      tradeoff: 'Taking the name from the product side is what keeps unbilled products visible after the LEFT JOIN.',
      when: 'Any per-item report that must list every catalogue entry, billed or not.',
    },
    {
      line: 2,
      what: 'Adds up the amount still owed across the product’s invoices, or 0 when there are none.',
      why: 'SUM over a group whose only row came from an unmatched LEFT JOIN gives NULL, and the answer wants 0.',
      how: 'The kettle’s rest is 40 + 0 = 40; the mixer’s single NULL row sums to NULL, which COALESCE turns into 0.',
      alternatives: 'sum(coalesce(i.rest, 0)) replaces each NULL before adding and gives the same totals here.',
      tradeoff: 'COALESCE outside SUM runs once per group; inside it runs once per row but reads as plainly.',
      when: 'Whenever a sum must read 0 rather than NULL for a group that has nothing to add.',
    },
    {
      line: 3,
      what: 'Adds up the amount already paid across the product’s invoices, defaulting to 0.',
      why: 'Paid is reported per product just like rest, and needs the same NULL-to-0 treatment.',
      how: 'The blender’s paid is 60 + 45 + 0 = 105; the kettle’s is 120 + 75 = 195.',
      alternatives: 'A correlated subquery (select sum(paid) from invoice where product_id = p.product_id) gives the same number.',
      tradeoff: 'Four aggregates over one join scan the invoices once; four subqueries would scan them four times.',
      when: 'Reports that total several money columns per entity in one pass.',
    },
    {
      line: 4,
      what: 'Adds up the canceled amount across the product’s invoices, defaulting to 0.',
      why: 'Canceled amounts are a separate column of the answer and follow the same rule as the others.',
      how: 'The toaster’s one invoice has canceled 30, so its total is 30; the blender’s is 0 + 0 + 35 = 35.',
      alternatives: 'sum(i.canceled) filter (where i.canceled > 0) would also work but adds nothing here.',
      tradeoff: 'Repeating the same pattern per column keeps every total readable at a glance.',
      when: 'Any breakdown of one total into several labelled parts.',
    },
    {
      line: 5,
      what: 'Adds up the refunded amount across the product’s invoices, defaulting to 0.',
      why: 'Refunds are the last of the four totals the question asks for.',
      how: 'The kettle’s refunds are 0 + 10 = 10; the blender’s are 20 + 0 + 5 = 25; the mixer’s are 0.',
      alternatives: 'MySQL code writes IFNULL(SUM(refunded), 0); PostgreSQL spells the same idea COALESCE.',
      tradeoff: 'COALESCE is standard SQL and works in both databases, so it is the portable choice.',
      when: 'Porting MySQL reports that use IFNULL to PostgreSQL.',
    },
    {
      line: 6,
      what: 'Reads every product in the catalogue, calling the table p.',
      why: 'Every product must appear in the answer, so the query starts from the table that lists them all.',
      how: 'The sample has four products: toaster, kettle, blender and mixer.',
      alternatives: 'Starting from invoice would only ever see products that have been billed.',
      tradeoff: 'Starting from the complete list costs nothing extra and fixes who is in the answer.',
      when: 'Reports whose rows are defined by a master table rather than by activity.',
    },
    {
      line: 7,
      what: 'Attaches each product’s invoices, keeping products that have none with one NULL row.',
      why: 'An inner join would silently drop the mixer, which has no invoice.',
      how: 'The blender gets three joined rows, the kettle two, the toaster one and the mixer one row of NULLs.',
      alternatives: 'USING (product_id) is shorter and gives the same rows; an inner join loses unbilled products.',
      tradeoff: 'The NULL row must be handled by COALESCE, which is the price of keeping every product.',
      when: 'Counting or summing child rows per parent when some parents have no children.',
    },
    {
      line: 8,
      what: 'Makes one group per product, listing the key and the name it selects.',
      why: 'The totals are per product, and the name is selected so it must be grouped as well.',
      how: 'The blender’s three invoice rows form one group, so its sums cover exactly its own invoices.',
      alternatives: 'group by p.product_id alone is valid PostgreSQL because the key determines the name.',
      tradeoff: 'Naming both columns works everywhere and lets Odyssey’s trace draw the grouping step.',
      when: 'Per-entity aggregates where a descriptive column is shown next to the key.',
    },
    {
      line: 9,
      what: 'Sorts the products alphabetically by name and ends the statement.',
      why: 'The question asks for the result in ascending order of product name.',
      how: 'The sample lists blender, kettle, mixer, toaster in that order.',
      alternatives: 'order by 1 sorts by the first output column, which is the same name.',
      tradeoff: 'Names are unique, so this order is fully deterministic without a tie-breaker.',
      when: 'Reports that a person scans to find an item by name.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated subqueries per total',
      sql: `select p.name,
       coalesce((select sum(i.rest) from invoice i where i.product_id = p.product_id), 0) as rest,
       coalesce((select sum(i.paid) from invoice i where i.product_id = p.product_id), 0) as paid,
       coalesce((select sum(i.canceled) from invoice i where i.product_id = p.product_id), 0) as canceled,
       coalesce((select sum(i.refunded) from invoice i where i.product_id = p.product_id), 0) as refunded
from product p
order by p.name;`,
      verdict: 'equivalent',
      explanation: 'Each total is computed by its own subquery per product, so no join and no GROUP BY are needed; a product with no invoices gets NULL, turned into 0.',
      readability: 'Each column is self-contained, but the same WHERE clause is repeated four times.',
      performance: 'Reads the invoices once per column per product unless the planner rewrites it; the join reads them once.',
      prefer: 'The join for several totals; a subquery when only one total is needed.',
    },
    {
      name: 'Inner join',
      sql: `select p.name,
       sum(i.rest) as rest,
       sum(i.paid) as paid,
       sum(i.canceled) as canceled,
       sum(i.refunded) as refunded
from product p
join invoice i on i.product_id = p.product_id
group by p.product_id, p.name
order by p.name;`,
      verdict: 'differs',
      differsOn: ['sample', 'unbilled-and-zero'],
      explanation: 'Products without invoices have no partner row and disappear, so the mixer, grill and airfryer are missing.',
      readability: 'Looks almost identical, which is why the mistake is easy to make.',
      performance: 'Marginally cheaper, because unmatched products are discarded early.',
      prefer: 'The reference: the question asks for every product.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting the zero default',
      sql: `select p.name,
       sum(i.rest) as rest,
       sum(i.paid) as paid,
       sum(i.canceled) as canceled,
       sum(i.refunded) as refunded
from product p
left join invoice i on i.product_id = p.product_id
group by p.product_id, p.name
order by p.name;`,
      errorPattern: null,
      differsOn: ['sample', 'unbilled-and-zero'],
      what: 'No error; unbilled products appear, but with NULL in all four totals instead of 0.',
      where: 'The bare sum(...) calls on lines 2 to 5.',
      why: 'SUM ignores NULLs, and a group whose only value is NULL has nothing to add, so the result is NULL.',
      diagnose: 'Look at the mixer’s row: it is present but blank in every total column.',
      fix: 'Wrap each sum in coalesce(..., 0).',
      prevent: 'After every LEFT JOIN, ask what each aggregate returns for the unmatched rows.',
    },
    {
      name: 'MySQL IFNULL',
      sql: `select p.name,
       ifnull(sum(i.rest), 0) as rest,
       ifnull(sum(i.paid), 0) as paid,
       ifnull(sum(i.canceled), 0) as canceled,
       ifnull(sum(i.refunded), 0) as refunded
from product p
left join invoice i on i.product_id = p.product_id
group by p.product_id, p.name
order by p.name;`,
      errorPattern: 'function ifnull\\(bigint, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement before reading any row.',
      where: 'The ifnull(...) call on line 2.',
      why: 'IFNULL is a MySQL function; PostgreSQL has no function of that name and uses the standard COALESCE.',
      diagnose: 'The error names ifnull and the argument types it could not find a match for.',
      fix: 'Replace every ifnull with coalesce; the arguments stay the same.',
      prevent: 'Prefer COALESCE in every database: it is standard SQL and takes any number of arguments.',
    },
  ],
  experiments: [
    {
      name: 'The mixer gets its first invoice',
      hypothesis: 'Adding one invoice for the mixer replaces its four zeros with that invoice’s amounts.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into invoice (invoice_id, product_id, rest, paid, canceled, refunded) values (507, 13, 15, 85, 0, 0)'],
      why: 'The LEFT JOIN now finds a real row for the mixer, so its sums are 15, 85, 0 and 0.',
      conclusion: 'The zero row was only a placeholder for “no invoices”; real data takes its place.',
      changesResult: true,
    },
    {
      name: 'COALESCE inside the SUM instead of outside',
      hypothesis: 'Replacing each NULL before adding gives the same totals as replacing a NULL total afterwards.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select p.name,
       sum(coalesce(i.rest, 0)) as rest,
       sum(coalesce(i.paid, 0)) as paid,
       sum(coalesce(i.canceled, 0)) as canceled,
       sum(coalesce(i.refunded, 0)) as refunded
from product p
left join invoice i on i.product_id = p.product_id
group by p.product_id, p.name
order by p.name;`,
      why: 'Every group has at least one row, so summing zeros for the mixer gives 0, exactly what COALESCE of a NULL sum gives.',
      conclusion: 'Both placements are correct after a LEFT JOIN; the difference only shows on an aggregate over no rows at all.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A kitchen-appliance wholesaler bills shops per product. Finance wants a one-page summary showing, for every product in the catalogue, how much is still owed, paid, canceled and refunded.',
    statement: 'Return name, rest, paid, canceled and refunded for every product: the totals of those four columns over the product’s invoices. A product with no invoices shows 0 in all four. Order the rows by name ascending.',
    objective: 'Keep every product with a LEFT JOIN, sum four columns per product, and turn the NULL sums of unbilled products into 0.',
    assumptions: ['Product names are unique and lower case.', 'Every invoice’s product_id exists in product.', 'Amounts are whole numbers and never NULL.', 'A product with no invoices is listed with zeros (confirmed on the doocs page for problem 1677).'],
    intuition: 'Attach every invoice to its product, keep the products nobody bought, and add the four amount columns per product. Unbilled products have nothing to add, so their totals read 0.',
    construction: ['Start from product so that every product is present.', 'LEFT JOIN invoice on product_id.', 'GROUP BY the product key and its name.', 'SUM each amount column and wrap it in COALESCE(..., 0).', 'ORDER BY name.'],
    processing: 'FROM product → LEFT JOIN invoice → GROUP BY product → SUM per column → COALESCE → SELECT → ORDER BY name.',
    complexity: 'One join and one grouping pass over the invoices: roughly O(p + i), plus sorting p product rows by name.',
    mistakes: ['Using an inner join and losing products that were never billed.', 'Leaving the sums bare so unbilled products show NULL.', 'Writing MySQL’s IFNULL, which PostgreSQL does not have.'],
    hints: ['Which products have no rows in invoice?', 'What does SUM return when the only value in its group is NULL?', 'Which function replaces a NULL with a default in standard SQL?'],
    edgeCases: ['A product with no invoices: four zeros.', 'An invoice whose amounts are all 0: also four zeros.', 'No products at all: an empty answer.'],
    postgresNotes: ['MySQL’s IFNULL(x, 0) becomes COALESCE(x, 0) in PostgreSQL.', 'In PostgreSQL SUM of an integer column returns bigint, so very large totals do not overflow.', 'MySQL lets you GROUP BY product_id and select name; PostgreSQL also allows it when product_id is the primary key, but listing name is portable.'],
    practice: 'Add a fifth column, balance, equal to paid minus refunded, and keep the zero rule for unbilled products.',
  },
};
