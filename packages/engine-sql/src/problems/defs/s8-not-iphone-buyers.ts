import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.buyer_id
from sales s
join product p on p.product_id = s.product_id
group by s.buyer_id
having sum(case when p.product_name = 'S8' then 1 else 0 end) > 0
   and sum(case when p.product_name = 'iPhone' then 1 else 0 end) = 0
order by s.buyer_id;`;

export const s8NotIphoneBuyers: SqlProblemDef = {
  id: 's8-not-iphone-buyers',
  title: 'Bought the S8 but never the iPhone',
  catalogueIds: ['lc1083'],
  interpreted: false,
  area: 10,
  concepts: ['GROUP BY the buyer', 'HAVING with conditional counts', 'CASE inside SUM', 'one row per buyer despite repeated sales'],
  tables: [
    {
      name: 'product',
      meaning: 'Phones and accessories sold by a refurbished-electronics reseller.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'The product’s stock number.' },
        { name: 'product_name', type: 'text', meaning: "The product’s name, such as 'S8' or 'iPhone'." },
        { name: 'unit_price', type: 'integer', meaning: 'The list price of one unit, in whole dollars.' },
      ],
    },
    {
      name: 'sales',
      meaning: 'Completed sales. There is no key: identical rows are possible and each is a real sale.',
      columns: [
        { name: 'seller_id', type: 'integer', meaning: 'The sales agent who closed the sale.' },
        { name: 'product_id', type: 'integer', references: 'product.product_id', meaning: 'The product sold.' },
        { name: 'buyer_id', type: 'integer', meaning: 'The customer who bought it.' },
        { name: 'sale_date', type: 'date', meaning: 'The day of the sale.' },
        { name: 'quantity', type: 'integer', meaning: 'How many units were sold in this sale.' },
        { name: 'price', type: 'integer', meaning: 'The total charged for this sale, in whole dollars.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Buyer 51 bought only an S8 and buyer 55 an S8 plus earbuds, so both count; buyer 52 also bought an iPhone, 53 only an iPhone and 54 only earbuds, so none of them do.',
      rows: {
        product: [
          [1, 'S8', 320],
          [2, 'iPhone', 540],
          [3, 'Galaxy Buds', 90],
        ],
        sales: [
          [4, 1, 51, '2024-05-02', 1, 320],
          [4, 1, 52, '2024-05-03', 1, 320],
          [5, 2, 52, '2024-05-09', 1, 540],
          [5, 2, 53, '2024-05-10', 1, 540],
          [6, 3, 54, '2024-05-11', 2, 180],
          [6, 1, 55, '2024-05-12', 1, 320],
          [4, 3, 55, '2024-05-12', 1, 90],
        ],
      },
    },
    {
      id: 'repeated-sales',
      name: 'The same S8 sale twice',
      why: 'Buyer 61 has two identical S8 rows and must still appear only once; buyer 62 bought an S8 and later an iPhone and is excluded; buyer 63 bought two S8s in one sale.',
      rows: {
        product: [
          [1, 'S8', 320],
          [2, 'iPhone', 540],
        ],
        sales: [
          [7, 1, 61, '2024-06-01', 1, 320],
          [7, 1, 61, '2024-06-01', 1, 320],
          [7, 1, 62, '2024-06-02', 1, 320],
          [8, 2, 62, '2024-06-20', 1, 540],
          [8, 1, 63, '2024-06-21', 2, 640],
        ],
      },
    },
    {
      id: 'no-qualifying-buyer',
      name: 'Everyone who bought an S8 also bought an iPhone',
      why: 'Buyer 71 bought both phones and buyer 72 only an iPhone, so nobody bought the S8 without the iPhone and the answer is empty.',
      rows: {
        product: [
          [1, 'S8', 320],
          [2, 'iPhone', 540],
        ],
        sales: [
          [9, 1, 71, '2024-07-01', 1, 320],
          [9, 2, 71, '2024-07-04', 1, 540],
          [9, 2, 72, '2024-07-05', 1, 540],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['buyer_id'],
      rows: [[51], [55]],
    },
    'repeated-sales': {
      columns: ['buyer_id'],
      rows: [[61], [63]],
    },
    'no-qualifying-buyer': {
      columns: ['buyer_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the id of each buyer who passes both tests, once per buyer.',
      why: 'The question asks which customers qualify, and grouping makes each buyer appear only once.',
      how: 'In the sample buyers 51 and 55 pass, so they are the two values returned.',
      alternatives: 'select distinct buyer_id with NOT IN or NOT EXISTS gives the same list without grouping.',
      tradeoff: 'Grouping handles both conditions in one pass over the sales.',
      when: 'Selecting entities by what their rows contain and lack.',
    },
    {
      line: 2,
      what: 'Reads every sale, calling the table s.',
      why: 'A buyer’s purchase history is the set of their sales rows.',
      how: 'Seven sales in the sample, covering buyers 51 to 55.',
      alternatives: 'Starting from product and joining sales gives the same joined rows.',
      tradeoff: 'Starting from sales matches the grouping key, the buyer.',
      when: 'When the answer is about the people in a fact table.',
    },
    {
      line: 3,
      what: 'Attaches the product name to every sale.',
      why: 'The rule is about product names (S8 and iPhone), which live only in product.',
      how: 'Product 1 becomes S8, product 2 iPhone and product 3 Galaxy Buds on each sale row.',
      alternatives: 'Hard-coding product ids 1 and 2 would skip the join but break if ids differ.',
      tradeoff: 'Joining by name is robust to how products are numbered.',
      when: 'Whenever a filter is stated in terms of a lookup table’s label.',
    },
    {
      line: 4,
      what: 'Makes one group per buyer containing all their purchases.',
      why: 'Both conditions are about a buyer’s whole history, not about one sale.',
      how: 'Buyer 52’s group holds an S8 row and an iPhone row; buyer 55’s holds S8 and Galaxy Buds.',
      alternatives: 'Without grouping, a per-row WHERE cannot see that a buyer also bought something else.',
      tradeoff: 'Grouping lets one query test “has” and “has not” together.',
      when: 'Any rule that combines several rows of the same entity.',
    },
    {
      line: 5,
      what: 'Requires at least one S8 purchase in the buyer’s group.',
      why: 'Only buyers who bought the S8 can qualify.',
      how: 'Buyer 51 counts 1 S8 row and passes; buyer 53 counts 0 and is dropped; buyer 61’s two copies count 2, still more than 0.',
      alternatives: "bool_or(p.product_name = 'S8') is a PostgreSQL way to ask the same question.",
      tradeoff: 'SUM over CASE is portable to MySQL and every other database.',
      when: 'Testing that a group contains a given kind of row.',
    },
    {
      line: 6,
      what: 'Also requires that none of the buyer’s purchases is an iPhone.',
      why: 'Buyers who ever bought an iPhone are excluded, whatever else they bought.',
      how: 'Buyer 52’s group counts 1 iPhone row, so the test fails and buyer 52 is dropped.',
      alternatives: "not bool_or(p.product_name = 'iPhone') says the same in PostgreSQL.",
      tradeoff: 'A zero count is an easy-to-read “never” test.',
      when: 'Testing that a group lacks a given kind of row.',
    },
    {
      line: 7,
      what: 'Lists the qualifying buyers by id and ends the statement.',
      why: 'Any order is accepted; id order is predictable and easy to check.',
      how: 'Buyer 51 is listed before buyer 55.',
      alternatives: 'Dropping the ORDER BY returns the same buyers in an unspecified order.',
      tradeoff: 'A tiny sort for a stable listing.',
      when: 'Showing a short list of ids to a person.',
    },
  ],
  alternatives: [
    {
      name: 'NOT IN a list of iPhone buyers',
      sql: `select distinct s.buyer_id
from sales s
join product p on p.product_id = s.product_id
where p.product_name = 'S8'
  and s.buyer_id not in (select s2.buyer_id
                         from sales s2
                         join product p2 on p2.product_id = s2.product_id
                         where p2.product_name = 'iPhone')
order by s.buyer_id;`,
      verdict: 'equivalent',
      explanation: 'Take S8 buyers, remove anyone in the list of iPhone buyers, and remove duplicates with DISTINCT.',
      readability: 'Reads closely to the English rule.',
      performance: 'Two joins and an anti-join; buyer_id is never NULL so NOT IN is safe here.',
      prefer: 'This when the rule is easier to read as “in this list, not in that list”.',
    },
    {
      name: 'Every S8 buyer',
      sql: `select distinct s.buyer_id
from sales s
join product p on p.product_id = s.product_id
where p.product_name = 'S8'
order by s.buyer_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'repeated-sales', 'no-qualifying-buyer'],
      explanation: 'Without the iPhone check, buyers 52, 62 and 71, who bought both phones, are wrongly included.',
      readability: 'Simpler, but half the rule is missing.',
      performance: 'Cheaper.',
      prefer: 'The reference: the iPhone exclusion is the point of the question.',
    },
  ],
  debugging: [
    {
      name: 'Both conditions on one row',
      sql: `select distinct s.buyer_id
from sales s
join product p on p.product_id = s.product_id
where p.product_name = 'S8' and p.product_name <> 'iPhone'
order by s.buyer_id;`,
      errorPattern: null,
      differsOn: ['sample', 'repeated-sales', 'no-qualifying-buyer'],
      what: 'No error, but buyers who bought both phones are still listed.',
      where: "`and p.product_name <> 'iPhone'` in WHERE.",
      why: 'WHERE looks at one sale at a time; an S8 row is never an iPhone row, so the second test is always true.',
      diagnose: 'Buyer 52 appears even though they also bought an iPhone.',
      fix: 'Group by buyer and test the whole group in HAVING, or exclude iPhone buyers with NOT IN / NOT EXISTS.',
      prevent: 'A rule about what someone never did is about all their rows, not one row.',
    },
    {
      name: 'Product name in double quotes',
      sql: `select s.buyer_id
from sales s
join product p on p.product_id = s.product_id
group by s.buyer_id
having sum(case when p.product_name = "S8" then 1 else 0 end) > 0;`,
      errorPattern: 'column "S8" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`p.product_name = "S8"`.',
      why: 'In PostgreSQL double quotes name a column; MySQL also accepts them for strings, PostgreSQL does not.',
      diagnose: 'An error saying column "S8" does not exist.',
      fix: "Write 'S8' in single quotes.",
      prevent: 'Single quotes for values, double quotes only for names.',
    },
    {
      name: 'Forgetting that sales repeat',
      sql: `select s.buyer_id
from sales s
join product p on p.product_id = s.product_id
where p.product_name = 'S8'
  and s.buyer_id not in (select s2.buyer_id
                         from sales s2
                         join product p2 on p2.product_id = s2.product_id
                         where p2.product_name = 'iPhone')
order by s.buyer_id;`,
      errorPattern: null,
      differsOn: ['repeated-sales'],
      what: 'No error, but buyer 61 is listed twice.',
      where: 'The SELECT has no DISTINCT and no GROUP BY.',
      why: 'Buyer 61 has two identical S8 sales, and each one passes the filter.',
      diagnose: 'The same buyer id appears more than once in the result.',
      fix: 'Add DISTINCT, or group by buyer as the reference does.',
      prevent: 'When a table has no key, assume duplicates and make the answer one row per entity.',
    },
  ],
  experiments: [
    {
      name: 'Buyer 51 buys an iPhone too',
      hypothesis: 'An iPhone purchase disqualifies buyer 51, leaving only buyer 55.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into sales (seller_id, product_id, buyer_id, sale_date, quantity, price) values (5, 2, 51, '2024-05-20', 1, 540)"],
      changesResult: true,
      why: 'Buyer 51’s group now counts one iPhone row, so the “= 0” test fails.',
      conclusion: 'One later purchase can remove a buyer from the list, whenever it happened.',
    },
    {
      name: 'Buyer 55 buys a second S8',
      hypothesis: 'Another S8 for buyer 55 does not add a second row for them.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into sales (seller_id, product_id, buyer_id, sale_date, quantity, price) values (6, 1, 55, '2024-05-25', 1, 320)"],
      changesResult: false,
      why: 'The S8 count for buyer 55 rises from 1 to 2, still above 0, and the group is still one row.',
      conclusion: 'Grouping by buyer makes the answer one row per buyer however many matching sales they have.',
    },
  ],
  teaching: {
    scenario: 'A refurbished-electronics reseller wants to email an iPhone trade-in offer to customers who bought the S8 and have never bought an iPhone from them.',
    statement: "Return buyer_id for every buyer who has at least one sale of the product named 'S8' and no sale of the product named 'iPhone'. Each buyer appears once. Any order is accepted.",
    objective: 'Test “has” and “has never” across all of an entity’s rows with conditional sums in HAVING.',
    assumptions: ["Product names match exactly: 'S8' and 'iPhone', with that capitalisation.", 'Identical sales rows are real repeated sales, but the answer lists each buyer once.'],
    intuition: 'Put each buyer’s purchases together, count their S8s and their iPhones, and keep buyers with at least one S8 and zero iPhones.',
    construction: ['Join sales to product to see names.', 'Group by buyer_id.', "Keep groups with a positive S8 count and a zero iPhone count."],
    processing: 'FROM sales JOIN product → GROUP BY buyer_id → HAVING sum(S8) > 0 AND sum(iPhone) = 0 → SELECT → ORDER BY.',
    complexity: 'One join and one grouping pass over the sales: about O(n).',
    mistakes: ['Putting both conditions in WHERE, which looks at one row at a time.', 'Forgetting DISTINCT in a NOT IN solution, so repeated sales repeat the buyer.', 'Writing "S8" in double quotes.'],
    hints: ['Can a single sale be both an S8 and not an iPhone? What does that tell you about WHERE?', 'How would you count a buyer’s iPhones in a group?'],
    edgeCases: ['A buyer with the same S8 sale twice: listed once.', 'A buyer who bought both phones: excluded.', 'Nobody qualifies: empty.'],
    postgresNotes: ['PostgreSQL reads "S8" as a column name; string values need single quotes.', "MySQL can sum a condition directly (SUM(product_name = 'S8')); PostgreSQL needs CASE or a ::int cast, or bool_or."],
    practice: 'Return buyers who bought both the S8 and the iPhone, and then those who bought the S8 strictly before their first iPhone.',
  },
};
