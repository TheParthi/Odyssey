import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.seller_id
from sales s
group by s.seller_id
having sum(s.price) = (select sum(s2.price) from sales s2
                       group by s2.seller_id
                       order by sum(s2.price) desc
                       limit 1)
order by s.seller_id;`;

export const topRevenueSellers: SqlProblemDef = {
  id: 'top-revenue-sellers',
  title: 'Sellers with the highest total sales',
  catalogueIds: ['lc1082'],
  interpreted: false,
  area: 10,
  concepts: ['SUM per group', 'HAVING compared with a subquery', 'keeping ties', 'repeated rows all count'],
  tables: [
    {
      name: 'product',
      meaning: 'Kitchen appliances listed on an online marketplace.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'The listing number of the appliance.' },
        { name: 'product_name', type: 'text', meaning: 'The appliance’s name.' },
        { name: 'unit_price', type: 'integer', meaning: 'The list price of one unit, in whole dollars.' },
      ],
    },
    {
      name: 'sales',
      meaning: 'Completed marketplace sales. There is no key: two identical rows are two real sales.',
      columns: [
        { name: 'seller_id', type: 'integer', meaning: 'The shop that made the sale.' },
        { name: 'product_id', type: 'integer', references: 'product.product_id', meaning: 'The appliance sold.' },
        { name: 'buyer_id', type: 'integer', meaning: 'The customer who bought it.' },
        { name: 'sale_date', type: 'date', meaning: 'The day of the sale.' },
        { name: 'quantity', type: 'integer', meaning: 'How many units were sold in this sale.' },
        { name: 'price', type: 'integer', meaning: 'The total amount charged for this sale, in whole dollars.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Seller 7 takes 450 + 120 = 570, seller 8 takes 360 + 60 = 420 and seller 9 takes 450 from one big sale, so seller 7 alone has the top total.',
      rows: {
        product: [
          [1, 'Espresso Machine', 450],
          [2, 'Milk Frother', 60],
          [3, 'Burr Grinder', 180],
        ],
        sales: [
          [7, 1, 31, '2024-02-03', 1, 450],
          [7, 2, 32, '2024-02-05', 2, 120],
          [8, 3, 33, '2024-02-07', 2, 360],
          [8, 2, 34, '2024-02-10', 1, 60],
          [9, 1, 35, '2024-02-11', 1, 450],
        ],
      },
    },
    {
      id: 'duplicates-and-ties',
      name: 'A repeated sale creates a tie',
      why: 'Seller 21 has the same 180 sale recorded twice (360), tying seller 22’s 300 + 60; both are returned, and dropping the repeat would wrongly leave seller 22 alone.',
      rows: {
        product: [
          [1, 'Kettle', 300],
          [2, 'Mug Set', 60],
          [3, 'Kitchen Scale', 180],
        ],
        sales: [
          [21, 3, 40, '2024-03-01', 1, 180],
          [21, 3, 40, '2024-03-01', 1, 180],
          [22, 1, 42, '2024-03-02', 1, 300],
          [22, 2, 43, '2024-03-04', 1, 60],
          [23, 2, 44, '2024-03-05', 4, 240],
        ],
      },
    },
    {
      id: 'no-sales',
      name: 'Nothing sold yet',
      why: 'Products are listed but there are no sales, so no seller has a total and the answer is empty.',
      rows: {
        product: [[1, 'Kettle', 300]],
        sales: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['seller_id'],
      rows: [[7]],
    },
    'duplicates-and-ties': {
      columns: ['seller_id'],
      rows: [[21], [22]],
    },
    'no-sales': {
      columns: ['seller_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the id of every seller whose total sales reach the top total.',
      why: 'The question asks only who the best sellers are, not how much they took.',
      how: 'In the sample only seller 7, with 570, survives the HAVING test.',
      alternatives: 'Adding sum(s.price) as total would show the winning amount as well.',
      tradeoff: 'One column matches the requested output exactly.',
      when: 'Naming the winners of a per-group total.',
    },
    {
      line: 2,
      what: 'Reads every sale, calling the table s.',
      why: 'Each seller’s total is built from their sales rows, which all live in this table.',
      how: 'Five sales in the sample: two for seller 7, two for seller 8 and one for seller 9.',
      alternatives: 'Joining product is unnecessary because price on the sale is already the total charged.',
      tradeoff: 'No join keeps the query simple and cannot accidentally multiply rows.',
      when: 'When the amounts to total are on the fact table itself.',
    },
    {
      line: 3,
      what: 'Makes one group per seller.',
      why: 'Totals are compared seller by seller.',
      how: 'Groups 7, 8 and 9 have totals 570, 420 and 450.',
      alternatives: 'Grouping by seller and product would total each product separately, which is not asked.',
      tradeoff: 'The grouping key must be exactly the thing being ranked: the seller.',
      when: 'Any per-entity total such as revenue per seller or per store.',
    },
    {
      line: 4,
      what: 'Keeps a seller only when their total equals the highest total of any seller.',
      why: 'Comparing with the top total keeps every seller who ties for it.',
      how: 'The subquery returns 570; seller 7’s 570 matches, 420 and 450 do not.',
      alternatives: 'having sum(price) >= all (select sum(price) from sales group by seller_id) is the same test.',
      tradeoff: 'The equality reads naturally; >= ALL avoids ORDER BY and LIMIT inside the subquery.',
      when: 'Keeping every group tied at the top.',
    },
    {
      line: 5,
      what: 'Inside the subquery, groups the sales by seller again.',
      why: 'The highest total has to be found among the per-seller totals.',
      how: 'It rebuilds the totals 570, 420 and 450 from the same five sample rows.',
      alternatives: 'select max(total) from (select sum(price) as total ... ) t is the derived-table version.',
      tradeoff: 'A second scan of sales is cheap and keeps everything inside one SELECT.',
      when: 'Finding the top value of a per-group aggregate.',
    },
    {
      line: 6,
      what: 'Sorts the per-seller totals from largest to smallest.',
      why: 'After sorting, the first value is the highest total.',
      how: '570, 450, 420 in that order.',
      alternatives: 'max(sum(price)) cannot be written in one level, which is why sorting is used.',
      tradeoff: 'Sorting a few totals is cheap and avoids nesting aggregates.',
      when: 'Picking the extreme of aggregated values.',
    },
    {
      line: 7,
      what: 'Keeps only the first total, so the subquery yields one number.',
      why: 'HAVING compares with a single value.',
      how: 'Only 570 is kept; the 450 and 420 rows are discarded by the limit.',
      alternatives: 'fetch first 1 row only is the standard SQL spelling.',
      tradeoff: 'Limiting the totals, not the sellers, keeps the ties intact.',
      when: 'Turning a sorted list into its top value.',
    },
    {
      line: 8,
      what: 'Lists the winning sellers by id and ends the statement.',
      why: 'Any order is accepted; id order lists tied sellers predictably.',
      how: 'In the tie case, 21 comes before 22.',
      alternatives: 'Without ORDER BY the same rows come back in an unspecified order.',
      tradeoff: 'A tiny sort for a stable, readable list.',
      when: 'Showing a short list of ids.',
    },
  ],
  alternatives: [
    {
      name: 'Greater than or equal to all totals',
      sql: `select seller_id
from sales
group by seller_id
having sum(price) >= all (select sum(price) from sales group by seller_id)
order by seller_id;`,
      verdict: 'equivalent',
      explanation: 'A seller whose total is at least every seller’s total holds the top total; ties pass together.',
      readability: 'Short; ALL is less familiar to some readers.',
      performance: 'The same two scans.',
      prefer: 'Either; this one avoids ORDER BY and LIMIT in the subquery.',
    },
    {
      name: 'Biggest single sale instead of total',
      sql: `select seller_id
from sales
group by seller_id
having max(price) = (select max(price) from sales)
order by seller_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'duplicates-and-ties'],
      explanation: 'This finds who made the largest single sale: sellers 7 and 9 both sold a 450 machine, but only 7 has the top total.',
      readability: 'Simpler, but answers a different question.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference: the question is about the total over all sales.',
    },
  ],
  debugging: [
    {
      name: 'Summing distinct prices',
      sql: `select seller_id
from sales
group by seller_id
having sum(distinct price) = (select sum(distinct price) from sales s2
                              group by s2.seller_id
                              order by sum(distinct price) desc
                              limit 1)
order by seller_id;`,
      errorPattern: null,
      differsOn: ['duplicates-and-ties'],
      what: 'No error, but seller 21’s repeated 180 sale is counted once and they drop out of the tie.',
      where: '`sum(distinct price)`.',
      why: 'DISTINCT inside SUM removes equal values before adding, but two equal sales are still two sales.',
      diagnose: 'A seller with repeated identical sales has a total lower than the sum of their rows.',
      fix: 'Use plain `sum(price)`.',
      prevent: 'Only de-duplicate when the data says rows are copies, not when the question says they may repeat.',
    },
    {
      name: 'Aggregate in WHERE',
      sql: `select seller_id
from sales
where sum(price) = (select max(price) from sales)
group by seller_id;`,
      errorPattern: 'aggregate functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: '`where sum(price) = …`.',
      why: 'WHERE filters single rows before any grouping, so there is no group total yet to test.',
      diagnose: 'An error saying aggregate functions are not allowed in WHERE.',
      fix: 'Move the condition on the total into HAVING, after GROUP BY.',
      prevent: 'Conditions on rows go in WHERE; conditions on group totals go in HAVING.',
    },
  ],
  experiments: [
    {
      name: 'Seller 9 makes another sale',
      hypothesis: 'A 180 sale lifts seller 9 to 630, above seller 7’s 570, so the winner changes.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into sales (seller_id, product_id, buyer_id, sale_date, quantity, price) values (9, 3, 36, '2024-02-14', 1, 180)"],
      changesResult: true,
      why: 'The top total is now 630 and only seller 9 reaches it.',
      conclusion: 'The answer follows the totals; one extra sale can move the crown.',
    },
    {
      name: 'Change a quantity only',
      hypothesis: 'Editing the quantity of a sale without its price leaves the answer the same.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update sales set quantity = 5 where seller_id = 8 and buyer_id = 34"],
      changesResult: false,
      why: 'Only price is summed; quantity is never read.',
      conclusion: 'The total sales price is the price column, not quantity times unit price.',
    },
  ],
  teaching: {
    scenario: 'A kitchen-appliance marketplace gives a monthly badge to the shop that took the most money, and wants every shop that ties for first place to get it.',
    statement: 'Return seller_id for every seller whose sum of price over all their sales equals the highest such sum. Identical sales rows are separate sales and all count. Return every tied seller, in any order.',
    objective: 'Compare each group’s SUM with the top SUM from a subquery, keeping ties and counting repeated rows.',
    assumptions: ['price is the total charged for the sale, not a unit price.', 'Identical rows are genuine repeated sales.', 'price is never NULL.'],
    intuition: 'Add up each shop’s takings, find the biggest takings, and give the badge to every shop that reached it.',
    construction: ['Group sales by seller_id.', 'Find the largest per-seller sum in a subquery.', 'Keep sellers whose sum equals it with HAVING.'],
    processing: 'FROM sales → GROUP BY seller_id → HAVING sum(price) = (subquery: per-seller sums, sorted desc, LIMIT 1) → SELECT → ORDER BY.',
    complexity: 'Two grouping passes over sales: about O(n).',
    mistakes: ['LIMIT 1 on the sellers, dropping ties.', 'sum(distinct price), which loses repeated sales.', 'Putting the aggregate test in WHERE.'],
    hints: ['What is the top total? Compute it on its own first.', 'Which clause can test a group’s total?'],
    edgeCases: ['Several sellers tied for first.', 'The same sale recorded twice.', 'A seller with one large sale versus one with many small ones.', 'No sales: empty.'],
    postgresNotes: ['Both MySQL and PostgreSQL reject aggregates in WHERE and nested aggregates such as max(sum(price)).', 'SUM of integers returns bigint in PostgreSQL, numeric for bigint inputs; comparisons still work.'],
    practice: 'Return the seller(s) with the most units sold instead, and compare the answer with the top-revenue sellers.',
  },
};
