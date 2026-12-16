import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.seller_name
from seller s
left join orders o on o.seller_id = s.seller_id
  and o.sale_date >= '2020-01-01' and o.sale_date < '2021-01-01'
where o.order_id is null
order by s.seller_name;`;

export const sellersIdle2020: SqlProblemDef = {
  id: 'sellers-idle-2020',
  title: 'Sellers who made no sale in 2020',
  catalogueIds: ['lc1607'],
  interpreted: false,
  area: 11,
  concepts: ['anti-join with LEFT JOIN … IS NULL', 'a filter that belongs in ON, not WHERE', 'a year as a half-open date range'],
  tables: [
    {
      name: 'customer',
      meaning: 'Shoppers on a handicrafts marketplace.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'Customer number.' },
        { name: 'customer_name', type: 'text', meaning: 'Customer’s name.' },
      ],
    },
    {
      name: 'seller',
      meaning: 'Artisans who list goods on the marketplace.',
      columns: [
        { name: 'seller_id', type: 'integer', primaryKey: true, meaning: 'Seller number.' },
        { name: 'seller_name', type: 'text', meaning: 'Seller’s shop name.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'One row per completed sale on the marketplace.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number.' },
        { name: 'sale_date', type: 'date', meaning: 'Day the sale was made.' },
        { name: 'order_cost', type: 'integer', meaning: 'Amount paid, in whole rupees.' },
        { name: 'customer_id', type: 'integer', references: 'customer.customer_id', meaning: 'Customer who bought.' },
        { name: 'seller_id', type: 'integer', references: 'seller.seller_id', meaning: 'Seller who sold.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Bastar Brass and Kutch Weaves sold in 2020. Channapatna Toys only sold in 2019 and Madhubani Prints only in 2021; both are listed, alphabetically.',
      rows: {
        customer: [
          [1, 'Ishaan'],
          [2, 'Pooja'],
          [3, 'Wasim'],
        ],
        seller: [
          [11, 'Kutch Weaves'],
          [12, 'Channapatna Toys'],
          [13, 'Bastar Brass'],
          [14, 'Madhubani Prints'],
        ],
        orders: [
          [501, '2020-03-14', 1850, 1, 11],
          [502, '2019-11-02', 640, 2, 12],
          [503, '2020-08-21', 3200, 3, 13],
          [504, '2020-09-05', 900, 1, 11],
          [505, '2021-02-10', 1200, 2, 14],
        ],
      },
    },
    {
      id: 'year-edges',
      name: 'Sales on the edges of 2020',
      why: 'Sales on 2020-01-01 and 2020-12-31 count as 2020, so Aranmula Mirrors and Pattachitra Art are active. Sales on 2019-12-31 and 2021-01-01 do not, so Bidri Craft and Toda Embroidery are listed, along with Zari Threadworks, which never sold anything.',
      rows: {
        customer: [
          [21, 'Rekha'],
          [22, 'Sunil'],
        ],
        seller: [
          [31, 'Aranmula Mirrors'],
          [32, 'Bidri Craft'],
          [33, 'Pattachitra Art'],
          [34, 'Toda Embroidery'],
          [35, 'Zari Threadworks'],
        ],
        orders: [
          [701, '2020-01-01', 4500, 21, 31],
          [702, '2019-12-31', 2100, 22, 32],
          [703, '2020-12-31', 780, 21, 33],
          [704, '2021-01-01', 1500, 22, 34],
        ],
      },
    },
    {
      id: 'everyone-sold',
      name: 'Every seller sold in 2020',
      why: 'Both sellers made at least one 2020 sale, so nobody is idle and the answer is empty.',
      rows: {
        customer: [[41, 'Anjali']],
        seller: [
          [51, 'Kondapalli Dolls'],
          [52, 'Warli Walls'],
        ],
        orders: [
          [801, '2020-06-12', 560, 41, 51],
          [802, '2020-06-30', 2250, 41, 52],
          [803, '2019-05-01', 300, 41, 52],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['seller_name'],
      rows: [['Channapatna Toys'], ['Madhubani Prints']],
    },
    'year-edges': {
      columns: ['seller_name'],
      rows: [['Bidri Craft'], ['Toda Embroidery'], ['Zari Threadworks']],
    },
    'everyone-sold': {
      columns: ['seller_name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the shop name of each seller that will be listed.',
      why: 'The question asks only for seller_name, nothing about orders or amounts.',
      how: 'In the sample the names that survive are Channapatna Toys and Madhubani Prints.',
      alternatives: 'Returning s.seller_id as well would help when two shops share a name, but the output must be one column.',
      tradeoff: 'One column matches the expected output exactly; the id would be more precise but is not asked for.',
      when: 'Any “who did nothing” list where only the name is shown to a person.',
    },
    {
      line: 2,
      what: 'Reads every seller on the marketplace and calls the table s.',
      why: 'An idle seller has no 2020 orders, so the list must come from seller, not from orders.',
      how: 'Four sellers in the sample, including Madhubani Prints, whose only sale is in 2021.',
      alternatives: 'Starting from orders could never produce a seller with no qualifying orders.',
      tradeoff: 'The table that defines the population drives the query; orders is only a lookup.',
      when: 'Every anti-join: start from the side whose unmatched rows you want.',
    },
    {
      line: 3,
      what: 'Attaches each seller’s orders, keeping sellers with no matching orders.',
      why: 'The LEFT JOIN keeps a seller with NULL order columns when nothing matches, which is what we test later.',
      how: 'Kutch Weaves gets orders 501 and 504; Channapatna Toys gets nothing once the date filter on the next line applies.',
      alternatives: 'NOT EXISTS with the same conditions asks the question without producing NULL rows.',
      tradeoff: 'The LEFT JOIN shows the unmatched rows explicitly, which is easier to trace and debug.',
      when: 'Finding rows with no partner that meets a condition.',
    },
    {
      line: 4,
      what: 'Only orders made during 2020 count as a match.',
      why: 'The condition must sit in ON: in WHERE it would discard the NULL rows of idle sellers and empty the answer.',
      how: 'Order 502 (2019-11-02) fails the range, so Channapatna Toys keeps one row of NULLs; 2020-12-31 passes, 2021-01-01 fails.',
      alternatives: 'extract(year from o.sale_date) = 2020 says the same but cannot use an index on sale_date.',
      tradeoff: 'A half-open range [2020-01-01, 2021-01-01) is exact for dates and timestamps alike.',
      when: 'Restricting the right-hand table of a LEFT JOIN without losing the left-hand rows.',
    },
    {
      line: 5,
      what: 'Keeps only sellers for whom no 2020 order was found.',
      why: 'order_id is a non-null key, so it is NULL only on the padding row the LEFT JOIN made for a seller with no match.',
      how: 'Channapatna Toys and Madhubani Prints have o.order_id NULL; Kutch Weaves and Bastar Brass have real order ids.',
      alternatives: 'Testing o.sale_date is null works too because sale_date is never NULL in a real row.',
      tradeoff: 'Testing the primary key is the safest signal because it can never be NULL in stored data.',
      when: 'The last step of every LEFT JOIN anti-join.',
    },
    {
      line: 6,
      what: 'Sorts the idle sellers by name, A to Z.',
      why: 'The question asks for the names in ascending order.',
      how: 'Channapatna Toys comes before Madhubani Prints.',
      alternatives: 'order by s.seller_name, s.seller_id would also break ties between two shops with the same name.',
      tradeoff: 'Two equal names produce two identical output rows, so the order is still fully determined.',
      when: 'Whenever a list will be read by people.',
    },
  ],
  alternatives: [
    {
      name: 'NOT EXISTS',
      sql: `select s.seller_name
from seller s
where not exists (
  select 1 from orders o
  where o.seller_id = s.seller_id
    and o.sale_date >= '2020-01-01' and o.sale_date < '2021-01-01'
)
order by s.seller_name;`,
      verdict: 'equivalent',
      explanation: 'For each seller, the subquery looks for any 2020 sale; the seller is kept when there is none.',
      readability: 'Matches the English question closely and has no ON-versus-WHERE trap.',
      performance: 'PostgreSQL turns it into the same anti-join.',
      prefer: 'NOT EXISTS for hand-written code; the LEFT JOIN when you want to see the padded rows.',
    },
    {
      name: 'Year test with EXTRACT',
      sql: `select s.seller_name
from seller s
left join orders o on o.seller_id = s.seller_id
  and extract(year from o.sale_date) = 2020
where o.order_id is null
order by s.seller_name;`,
      verdict: 'equivalent',
      explanation: 'EXTRACT pulls the year out of each date, which is the PostgreSQL spelling of MySQL’s YEAR().',
      readability: 'Says “in 2020” very directly.',
      performance: 'Wrapping the column in a function stops PostgreSQL from using a plain index on sale_date.',
      prefer: 'The range on large tables; EXTRACT is fine on small ones.',
    },
  ],
  debugging: [
    {
      name: 'Date filter in WHERE',
      sql: `select s.seller_name
from seller s
left join orders o on o.seller_id = s.seller_id
where o.sale_date >= '2020-01-01' and o.sale_date < '2021-01-01'
  and o.order_id is null
order by s.seller_name;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edges'],
      what: 'No error, but the answer is always empty.',
      where: 'The 2020 range was moved from ON into WHERE.',
      why: 'A row that has a sale_date in 2020 has an order_id, and a row with NULL order_id has a NULL sale_date, so no row passes both tests.',
      diagnose: 'Run the query without the WHERE and look at the idle sellers’ rows: their sale_date is NULL.',
      fix: 'Put conditions on the right-hand table into the ON clause.',
      prevent: 'In a LEFT JOIN, WHERE conditions on the right table silently turn it into an inner join.',
    },
    {
      name: 'MySQL YEAR()',
      sql: `select s.seller_name
from seller s
left join orders o on o.seller_id = s.seller_id and year(o.sale_date) = 2020
where o.order_id is null
order by s.seller_name;`,
      errorPattern: 'function year\\(date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`year(o.sale_date)`.',
      why: 'YEAR() is a MySQL function; PostgreSQL has no function by that name.',
      diagnose: 'The error names year(date) as a function that does not exist.',
      fix: 'Use extract(year from o.sale_date), or better, a date range.',
      prevent: 'Translate MySQL date functions: YEAR, MONTH and DATE_FORMAT become EXTRACT and to_char.',
    },
    {
      name: 'NOT IN every seller who ever sold',
      sql: `select s.seller_name
from seller s
where s.seller_id not in (select o.seller_id from orders o)
order by s.seller_name;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edges'],
      what: 'No error, but sellers whose only sales were outside 2020 disappear.',
      where: 'The subquery has no date condition.',
      why: 'It removes anyone with any order at all, so Channapatna Toys (only 2019) is wrongly treated as active.',
      diagnose: 'Check a seller with only old sales: they should be listed and are not.',
      fix: 'Restrict the subquery to 2020 sales.',
      prevent: 'Re-read the question for a time window before writing the “has no …” test.',
    },
  ],
  experiments: [
    {
      name: 'Channapatna Toys makes a sale in December 2020',
      hypothesis: 'One sale on 2020-12-20 makes the seller active, so it leaves the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, sale_date, order_cost, customer_id, seller_id) values (506, '2020-12-20', 450, 3, 12)"],
      changesResult: true,
      why: 'The seller now has a matching row in the LEFT JOIN, so order_id is not NULL.',
      conclusion: 'A single qualifying row is enough to remove a seller from an anti-join.',
    },
    {
      name: 'Madhubani Prints sells again in 2021',
      hypothesis: 'A second sale outside 2020 should not change anything.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, sale_date, order_cost, customer_id, seller_id) values (507, '2021-03-01', 990, 1, 14)"],
      changesResult: false,
      why: 'The ON condition rejects the 2021 sale, so the seller still has only the padding row.',
      conclusion: 'Rows outside the time window are invisible to the anti-join because the window is in ON.',
    },
  ],
  teaching: {
    scenario: 'A handicrafts marketplace wants to email the artisans who sold nothing during 2020 and offer them help with their listings.',
    statement: 'Return the seller_name of every seller who made no sale in the year 2020, sorted by seller_name in ascending order.',
    objective: 'Write an anti-join whose “match” has an extra condition, and learn why that condition belongs in ON.',
    assumptions: ['“In 2020” means sale_date from 2020-01-01 to 2020-12-31 inclusive.', 'A seller with no orders at all counts as having no sale in 2020.'],
    intuition: 'For each seller, look for a 2020 sale. Sellers for whom that search comes back empty are the answer, and the LEFT JOIN marks them with NULLs.',
    construction: ['Start from seller.', 'LEFT JOIN orders on the seller id and the 2020 date range.', 'Keep rows where order_id is NULL.', 'Sort by seller_name.'],
    processing: 'FROM seller → LEFT JOIN orders ON (same seller AND 2020) → WHERE order_id IS NULL → SELECT seller_name → ORDER BY seller_name.',
    complexity: 'One anti-join: about O(s + o) for s sellers and o orders, plus sorting the result.',
    mistakes: ['Putting the date filter in WHERE, which empties the answer.', 'Forgetting the year so any past sale counts.', 'Using MySQL’s YEAR() in PostgreSQL.'],
    hints: ['What does a seller with no matching order look like after a LEFT JOIN?', 'What happens to a NULL sale_date when WHERE tests it against a range?'],
    edgeCases: ['Sales on 1 January and 31 December 2020 count.', 'Sales on 31 December 2019 and 1 January 2021 do not.', 'A seller with no orders at all is listed.', 'Everyone sold: empty.'],
    postgresNotes: ['MySQL’s YEAR(d) becomes EXTRACT(YEAR FROM d) in PostgreSQL; a half-open date range is better still.', 'Date literals like \'2020-01-01\' are compared as dates automatically when the column is a date.'],
    practice: 'Change the query to list sellers with no sale in the first half of 2020 only, and decide where that new condition goes.',
  },
};
