import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.product_id,
       p.quantity,
       p.quantity * pr.price as price
from purchases p
join products pr on pr.product_id = p.product_id
where p.invoice_id = (select q.invoice_id
                      from purchases q
                      join products r on r.product_id = q.product_id
                      group by q.invoice_id
                      order by sum(q.quantity * r.price) desc, q.invoice_id
                      limit 1)
order by p.product_id;`;

export const topInvoiceLines: SqlProblemDef = {
  id: 'top-invoice-lines',
  title: 'The lines of the most expensive invoice',
  catalogueIds: ['lc2362'],
  interpreted: false,
  area: 14,
  concepts: ['inner join for unit prices', 'GROUP BY invoice to total it', 'ORDER BY … LIMIT 1 in a subquery to pick the top group', 'a deterministic tie-break on the smallest id'],
  tables: [
    {
      name: 'products',
      meaning: 'The catalogue of a hardware wholesaler, with each item’s unit price.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'The catalogue number of the item.' },
        { name: 'price', type: 'integer', meaning: 'The price of one unit, in whole rupees.' },
      ],
    },
    {
      name: 'purchases',
      meaning: 'Invoice lines: how many units of an item each invoice bought.',
      columns: [
        { name: 'invoice_id', type: 'integer', primaryKey: true, meaning: 'The invoice the line belongs to.' },
        { name: 'product_id', type: 'integer', primaryKey: true, references: 'products.product_id', meaning: 'The item bought on this line.' },
        { name: 'quantity', type: 'integer', meaning: 'How many units of the item the invoice bought.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Three invoices',
      why: 'Invoice 7001 totals 160, invoice 7002 totals 285 and invoice 7003 totals 210, so the two lines of invoice 7002 are returned with their line totals 135 and 150.',
      rows: {
        products: [
          [1, 12],
          [2, 45],
          [3, 8],
          [4, 150],
        ],
        purchases: [
          [7001, 1, 10],
          [7001, 3, 5],
          [7002, 2, 3],
          [7002, 4, 1],
          [7003, 4, 1],
          [7003, 1, 5],
        ],
      },
    },
    {
      id: 'tie-on-total',
      name: 'Two invoices tie for the top',
      why: 'Invoices 8042 and 8105 both total 140, so the smaller id, 8042, wins even though it was not listed first; its two lines are returned.',
      rows: {
        products: [
          [1, 20],
          [2, 35],
          [3, 5],
        ],
        purchases: [
          [8105, 1, 7],
          [8042, 2, 2],
          [8042, 3, 14],
          [8200, 3, 10],
        ],
      },
    },
    {
      id: 'no-invoices',
      name: 'No invoices yet',
      why: 'The catalogue exists but nothing has been bought, so there is no top invoice and the answer is empty.',
      rows: {
        products: [
          [1, 99],
          [2, 14],
        ],
        purchases: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id', 'quantity', 'price'],
      rows: [[2, 3, 135], [4, 1, 150]],
    },
    'tie-on-total': {
      columns: ['product_id', 'quantity', 'price'],
      rows: [[2, 2, 70], [3, 14, 70]],
    },
    'no-invoices': {
      columns: ['product_id', 'quantity', 'price'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the item bought on each line of the chosen invoice.',
      why: 'The answer lists the invoice’s lines, and a line is identified by its product.',
      how: 'Invoice 7002 has lines for products 2 and 4, so those two ids are returned.',
      alternatives: 'pr.product_id is the same value after the join; either side can be named.',
      tradeoff: 'Taking it from purchases makes clear these are invoice lines, not catalogue entries.',
      when: 'Listing the detail rows of one chosen header row.',
    },
    {
      line: 2,
      what: 'Returns how many units the line bought.',
      why: 'The question’s output includes the quantity of each line of the invoice.',
      how: 'Product 2 was bought 3 times and product 4 once on invoice 7002.',
      alternatives: 'No alternative source exists; quantity lives only in purchases.',
      tradeoff: 'Returned unchanged; it is also the factor of the line total next to it.',
      when: 'Any invoice or order-line report.',
    },
    {
      line: 3,
      what: 'Computes the line total, quantity times unit price, and calls it price.',
      why: 'The source’s price column in the answer is the amount paid for the line, not the unit price.',
      how: 'Product 2: 3 × 45 = 135; product 4: 1 × 150 = 150, together the invoice’s 285.',
      alternatives: 'Returning pr.price would show the unit price, which is the common wrong answer.',
      tradeoff: 'Reusing the name price for a line total is the source’s choice and must be matched.',
      when: 'Whenever an output column name hides a calculation, check the example values.',
    },
    {
      line: 4,
      what: 'Reads the invoice lines, aliased p, as the rows to return.',
      why: 'Each answer row is one line of one invoice, so purchases drives the result.',
      how: 'The sample has six lines over three invoices; the WHERE will keep two of them.',
      alternatives: 'Starting from products would need the same join, just in the other direction.',
      tradeoff: 'Starting from the detail table reads in the same order as the answer.',
      when: 'Reports whose rows are detail lines.',
    },
    {
      line: 5,
      what: 'Attaches each line’s unit price from the catalogue.',
      why: 'The line total needs the unit price, which is only stored in products.',
      how: 'Line (7002, 2) finds price 45 and line (7002, 4) finds price 150.',
      alternatives: 'A scalar subquery for the price in SELECT would also work, one lookup per line.',
      tradeoff: 'An inner join is safe because every purchased product exists in the catalogue.',
      when: 'Looking up a value stored once per key.',
    },
    {
      line: 6,
      what: 'Keeps only the lines whose invoice is the one the subquery picks.',
      why: 'Only the most expensive invoice’s lines belong in the answer, not every invoice’s.',
      how: 'The subquery returns 7002, so the two lines of 7002 pass and the other four are dropped.',
      alternatives: 'A join to a ranked list of invoices, or a CTE with the totals, does the same job.',
      tradeoff: 'An uncorrelated subquery runs once and returns a single id to compare against.',
      when: 'Filtering detail rows by a header chosen with an aggregate.',
    },
    {
      line: 7,
      what: 'Reads the invoice lines a second time, as q, to total every invoice.',
      why: 'Choosing the top invoice needs all invoices, independently of the outer rows.',
      how: 'All six sample lines are read again here, grouped in the next lines.',
      alternatives: 'A window sum over the outer rows could avoid the second read.',
      tradeoff: 'Reading the table twice is simple and fine for invoice-sized data.',
      when: 'Picking a group by its aggregate before listing its members.',
    },
    {
      line: 8,
      what: 'Attaches the unit price to each line inside the subquery.',
      why: 'An invoice’s total is the sum of quantity times unit price over its lines.',
      how: 'Invoice 7001: 10 × 12 + 5 × 8 = 160.',
      alternatives: 'Storing a precomputed line total in purchases would make this join unnecessary.',
      tradeoff: 'Computing from the catalogue always uses the current price.',
      when: 'Totals that combine quantities from one table with prices from another.',
    },
    {
      line: 9,
      what: 'Makes one group per invoice.',
      why: 'Totals are compared per invoice, so the lines of each invoice must be collapsed together.',
      how: 'Three groups in the sample: 7001, 7002 and 7003.',
      alternatives: 'GROUP BY 1 by position works in PostgreSQL too but hides the meaning.',
      tradeoff: 'Grouping by the selected column keeps the subquery valid and clear.',
      when: 'Per-header totals of detail lines.',
    },
    {
      line: 10,
      what: 'Sorts invoices by total, highest first, and by id for equal totals.',
      why: 'The top invoice is the highest total, and a tie must go to the smallest invoice_id.',
      how: 'Sample totals 285, 210, 160 put 7002 first; in the tie case 8042 sorts before 8105 at 140.',
      alternatives: 'max(total) and then min(invoice_id) among the maxima, in two nested subqueries.',
      tradeoff: 'One ORDER BY with a tie-breaker settles both rules in a single line.',
      when: 'Choosing a single winner when ties are possible.',
    },
    {
      line: 11,
      what: 'Keeps only the first invoice of that order and closes the subquery.',
      why: 'Exactly one invoice is wanted, so the comparison with = is against a single value.',
      how: 'LIMIT 1 keeps 7002; on the empty case it keeps nothing and the comparison is NULL.',
      alternatives: 'fetch first 1 row only is the standard SQL spelling of the same limit.',
      tradeoff: 'Without the id tie-break, LIMIT 1 could return either tied invoice.',
      when: 'Top-one selection inside a subquery.',
    },
    {
      line: 12,
      what: 'Sorts the returned lines by product and ends the statement.',
      why: 'Any order is accepted, but a stable order is easier to read and compare.',
      how: 'Product 2’s line comes before product 4’s line.',
      alternatives: 'Ordering by the line total would show the biggest line first.',
      tradeoff: 'A tiny sort of a handful of lines.',
      when: 'Presenting the lines of any invoice or order to a reader.',
    },
  ],
  alternatives: [
    {
      name: 'Totals in a CTE',
      sql: `with totals as (
  select q.invoice_id, sum(q.quantity * r.price) as amount
  from purchases q
  join products r on r.product_id = q.product_id
  group by q.invoice_id
)
select p.product_id, p.quantity, p.quantity * pr.price as price
from purchases p
join products pr on pr.product_id = p.product_id
where p.invoice_id = (select invoice_id from totals order by amount desc, invoice_id limit 1);`,
      verdict: 'equivalent',
      explanation: 'Names the per-invoice totals first and then picks the top one, exactly as the reference does inline.',
      readability: 'Separates “total every invoice” from “list the winner’s lines”.',
      performance: 'The same work.',
      prefer: 'This when the totals are reused; the reference when the trace must draw it.',
    },
    {
      name: 'Largest id wins a tie',
      sql: `select p.product_id, p.quantity, p.quantity * pr.price as price
from purchases p
join products pr on pr.product_id = p.product_id
where p.invoice_id = (select q.invoice_id
                      from purchases q
                      join products r on r.product_id = q.product_id
                      group by q.invoice_id
                      order by sum(q.quantity * r.price) desc, q.invoice_id desc
                      limit 1);`,
      verdict: 'differs',
      differsOn: ['tie-on-total'],
      explanation: 'With the tie-break reversed, invoice 8105 wins the tie at 140 and its single line is returned instead of 8042’s two.',
      readability: 'One word different from the reference.',
      performance: 'The same.',
      prefer: 'The reference: the source breaks ties by the smallest invoice_id.',
    },
  ],
  debugging: [
    {
      name: 'Unit price instead of line total',
      sql: `select p.product_id, p.quantity, pr.price
from purchases p
join products pr on pr.product_id = p.product_id
where p.invoice_id = (select q.invoice_id
                      from purchases q
                      join products r on r.product_id = q.product_id
                      group by q.invoice_id
                      order by sum(q.quantity * r.price) desc, q.invoice_id
                      limit 1);`,
      errorPattern: null,
      differsOn: ['sample', 'tie-on-total'],
      what: 'The right invoice and lines, but price shows 45 instead of 135.',
      where: 'The third column of the outer SELECT.',
      why: 'The answer’s price is the amount paid for the line, quantity times unit price.',
      diagnose: 'Add up the price column: it should equal the invoice total, 285.',
      fix: 'Return p.quantity * pr.price as price.',
      prevent: 'Check each output column against a worked example before writing the query.',
    },
    {
      name: 'Returning the total alongside the id from the subquery',
      sql: `select p.product_id, p.quantity, p.quantity * pr.price as price
from purchases p
join products pr on pr.product_id = p.product_id
where p.invoice_id = (select q.invoice_id, sum(q.quantity * r.price)
                      from purchases q
                      join products r on r.product_id = q.product_id
                      group by q.invoice_id
                      order by 2 desc, 1
                      limit 1);`,
      errorPattern: 'subquery must return only one column',
      what: 'PostgreSQL rejects the statement.',
      where: 'The subquery compared with = returns two columns.',
      why: 'A value compared with = must come from a subquery with exactly one column.',
      diagnose: 'The “subquery must return only one column” message.',
      fix: 'Keep only q.invoice_id in the subquery’s SELECT and sort by the sum expression itself.',
      prevent: 'A subquery used as a value returns one column; the ORDER BY can use expressions not selected.',
    },
  ],
  experiments: [
    {
      name: 'A large order lands on invoice 7001',
      hypothesis: 'Adding 2 units of product 4 (300) to invoice 7001 lifts it to 460, above 7002’s 285, so its three lines become the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into purchases (invoice_id, product_id, quantity) values (7001, 4, 2)'],
      why: 'The winner is recomputed from the totals, and 7001 now has the highest one.',
      conclusion: 'The subquery chooses the invoice; the outer query only lists its lines.',
      changesResult: true,
    },
    {
      name: 'Drop the tie-break where nothing ties',
      hypothesis: 'Without “, q.invoice_id” the sample answer is the same, because no two sample invoices share a total.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select p.product_id,
       p.quantity,
       p.quantity * pr.price as price
from purchases p
join products pr on pr.product_id = p.product_id
where p.invoice_id = (select q.invoice_id
                      from purchases q
                      join products r on r.product_id = q.product_id
                      group by q.invoice_id
                      order by sum(q.quantity * r.price) desc
                      limit 1)
order by p.product_id;`,
      why: 'The totals 285, 210 and 160 are all different, so the first row is fixed without a tie-break.',
      conclusion: 'A tie-break only shows its value on tied data, which is why the tie case exists.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A hardware wholesaler wants to print the lines of its single most valuable invoice for an audit.',
    statement: 'Find the invoice whose total (sum of quantity × unit price over its lines) is highest; on a tie take the smallest invoice_id. Return that invoice’s lines as product_id, quantity and price, where price is the line’s total (quantity × unit price). Any order is accepted.',
    objective: 'Choose a group by its aggregate with ORDER BY … LIMIT 1 and a tie-break, then list that group’s detail rows.',
    assumptions: ['Every purchased product exists in products.', 'price in the answer is the line total.', 'No invoices means no answer rows.'],
    intuition: 'First decide which invoice wins by totalling each one; then go back and print just that invoice’s lines.',
    construction: ['Join purchases to products to get unit prices.', 'Group by invoice and sum quantity × price.', 'Sort totals descending, then invoice_id ascending, and keep one.', 'Return that invoice’s lines with their line totals.'],
    processing: 'Subquery: FROM purchases JOIN products → GROUP BY invoice → ORDER BY total, id → LIMIT 1. Outer: FROM purchases JOIN products → WHERE invoice = winner → SELECT → ORDER BY.',
    complexity: 'Two passes over purchases with a join each, plus a sort of the invoice totals: about O(n log n).',
    mistakes: ['Returning the unit price instead of the line total.', 'Forgetting the tie-break, so a tie returns either invoice.', 'A subquery returning two columns for an = comparison.'],
    hints: ['What is the total of invoice 7001?', 'How do you pick one row out of a sorted list?', 'What should happen when two invoices total the same?'],
    edgeCases: ['Two invoices with the same top total.', 'An invoice with a single line.', 'No purchases: empty.'],
    postgresNotes: ['Both PostgreSQL and MySQL accept ORDER BY … LIMIT inside a subquery compared with =.', 'PostgreSQL reports “subquery must return only one column” when a value subquery returns more than one column.'],
    practice: 'Return the top invoice’s id and total as well, and then the lines of the second most expensive invoice.',
  },
};
