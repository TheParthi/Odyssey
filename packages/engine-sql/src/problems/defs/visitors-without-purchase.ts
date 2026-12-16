import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select v.customer_id, count(*) as visits_without_purchase
from visits v
left join purchases p on p.visit_id = v.visit_id
where p.purchase_id is null
group by v.customer_id
order by visits_without_purchase desc, v.customer_id;`;

export const visitorsWithoutPurchase: SqlProblemDef = {
  id: 'visitors-without-purchase',
  title: 'Visits that ended without a purchase',
  catalogueIds: ['lc1581'],
  interpreted: true,
  area: 11,
  concepts: ['LEFT JOIN', 'anti-join with IS NULL', 'GROUP BY after a join', 'one visit, several purchases'],
  tables: [
    {
      name: 'visits',
      meaning: 'One row per time a customer walked into a bookshop.',
      columns: [
        { name: 'visit_id', type: 'integer', primaryKey: true, meaning: 'Which visit.' },
        { name: 'customer_id', type: 'integer', meaning: 'Who visited.' },
      ],
    },
    {
      name: 'purchases',
      meaning: 'One row per bill paid. A single visit can produce several bills.',
      columns: [
        { name: 'purchase_id', type: 'integer', primaryKey: true, meaning: 'Which bill.' },
        { name: 'visit_id', type: 'integer', references: 'visits.visit_id', meaning: 'The visit the bill was paid during.' },
        { name: 'amount', type: 'integer', meaning: 'The bill in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Visit 1 paid two bills (it appears twice after the join), visit 4 paid one, and four visits bought nothing — two of them by customer 101.',
      rows: {
        visits: [
          [1, 101],
          [2, 102],
          [3, 101],
          [4, 103],
          [5, 101],
          [6, 104],
        ],
        purchases: [
          [1, 1, 450],
          [2, 1, 120],
          [3, 4, 999],
        ],
      },
    },
    {
      id: 'all-bought',
      name: 'Every visit bought something',
      why: 'Every visit has at least one bill, so no visit survives the IS NULL test and the answer is empty.',
      rows: {
        visits: [
          [1, 101],
          [2, 102],
        ],
        purchases: [
          [1, 1, 300],
          [2, 2, 80],
          [3, 2, 40],
        ],
      },
    },
    {
      id: 'never-bought',
      name: 'Nothing sold all day',
      why: 'The purchases table is empty, so every visit is a visit without a purchase.',
      rows: {
        visits: [
          [1, 7],
          [2, 7],
          [3, 8],
        ],
        purchases: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id', 'visits_without_purchase'],
      rows: [
        [101, 2],
        [102, 1],
        [104, 1],
      ],
    },
    'all-bought': { columns: ['customer_id', 'visits_without_purchase'], rows: [] },
    'never-bought': {
      columns: ['customer_id', 'visits_without_purchase'],
      rows: [
        [7, 2],
        [8, 1],
      ],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each customer and how many of their visits ended without a purchase.',
      why: 'The shop wants to know who browses without buying, and how often.',
      how: 'After WHERE only purchase-less visits remain, one row each, so `count(*)` per customer counts those visits.',
      alternatives: '`count(v.visit_id)` gives the same number here, because visit_id is never NULL.',
      tradeoff: '`count(*)` counts rows; `count(column)` skips NULLs. After this WHERE both count the same rows.',
      when: 'Counting the rows that survived a filter, group by group.',
    },
    {
      line: 2,
      what: 'Reads every visit, calling the table `v`.',
      why: 'The question is about visits, including the ones with no bill — so visits is the preserved, left side.',
      how: 'Six visits in the sample; the LEFT JOIN below keeps every one of them.',
      alternatives: 'Starting from purchases could only ever find visits that DID buy something.',
      tradeoff: 'Start from the table whose rows you are counting; the other table is only there to test against.',
      when: 'Finding rows of one table that have no partner in another.',
    },
    {
      line: 3,
      what: 'Attaches each visit’s bills; a visit without a bill gets one row of NULLs.',
      why: 'The LEFT JOIN is what lets a visit with no bill stay in the result at all.',
      how: 'Visit 1 has two bills, so it becomes two rows; visit 4 becomes one row; visits 2, 3, 5 and 6 match nothing and become one row each with purchase columns NULL.',
      alternatives: '`where not exists (select 1 from purchases p where p.visit_id = v.visit_id)` asks the same question without joining.',
      tradeoff: 'The LEFT JOIN form is drawn step by step in the trace; NOT EXISTS reads more like the question but needs a subquery, which is later in the curriculum.',
      when: 'The “anti-join” pattern: rows in A with no match in B.',
    },
    {
      line: 4,
      what: 'Keeps only the rows where no bill was found.',
      why: 'Those are exactly the visits that ended without a purchase.',
      how: '`purchase_id` is a primary key, so it is never NULL in a real bill. It can only be NULL in a row the LEFT JOIN padded — that is what makes it a reliable “no match” marker.',
      alternatives: 'Testing `p.visit_id is null` works too; testing `p.amount is null` would be wrong if amounts could ever be NULL.',
      tradeoff: 'Test a column that cannot be NULL in real data, usually the key or the join column.',
      when: 'The second half of every LEFT JOIN anti-join.',
    },
    {
      line: 5,
      what: 'Makes one group per customer.',
      why: 'The count is asked for per customer, not per visit.',
      how: 'The four surviving rows become three groups: 101 with two rows, 102 and 104 with one each.',
      alternatives: 'Grouping by visit_id would make one group per visit — always a count of 1.',
      tradeoff: 'The grouping key decides the grain of the answer: one row per customer here.',
      when: 'Summaries per entity after a filter.',
    },
    {
      line: 6,
      what: 'Sorts the customers by their count of purchase-less visits, largest first, then by customer id; ends the statement.',
      why: 'TakeUForward’s version of this problem lists the most frequent browsers first, so the reference does too. The checker here does not compare row order — LeetCode’s version accepts any order — so the same rows in any order pass.',
      how: 'ORDER BY runs after SELECT, so it can use the alias `visits_without_purchase`; `desc` puts 101 (two visits) first, and `v.customer_id` settles 102 and 104, who both have one.',
      alternatives: '`order by v.customer_id` for a lookup list, or no ORDER BY at all; both are accepted.',
      tradeoff: 'By count turns the list into a ranking a person can act on; by id is neutral; leaving it out saves a sort when nobody reads the order.',
      when: 'Per-entity reports where the biggest values matter most to the reader.',
    },
  ],
  alternatives: [
    {
      name: 'NOT IN a list of visits that bought',
      sql: `select customer_id, count(*) as visits_without_purchase
from visits
where visit_id not in (select visit_id from purchases)
group by customer_id
order by customer_id;`,
      verdict: 'equivalent',
      explanation: 'Keeps visits whose id is not among the purchased visits. Safe here because purchases.visit_id is never NULL — one NULL in that list would make NOT IN return no rows at all.',
      readability: 'Reads like the question.',
      performance: 'PostgreSQL plans NOT IN differently from an anti-join; on large tables NOT EXISTS or the LEFT JOIN form is usually the safer choice.',
      prefer: 'The reference, or NOT EXISTS. NOT IN is shown because of its NULL trap.',
    },
    {
      name: 'INNER JOIN with the same IS NULL test',
      sql: `select v.customer_id, count(*) as visits_without_purchase
from visits v
join purchases p on p.visit_id = v.visit_id
where p.purchase_id is null
group by v.customer_id
order by v.customer_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'never-bought'],
      explanation: 'An inner join keeps only visits that matched a bill, and a matched bill always has a purchase_id, so the IS NULL test removes everything. The result is always empty.',
      readability: 'Looks almost identical to the reference.',
      performance: 'Irrelevant: it answers nothing.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Comparing with = NULL',
      sql: `select v.customer_id, count(*) as visits_without_purchase
from visits v
left join purchases p on p.visit_id = v.visit_id
where p.purchase_id = null
group by v.customer_id
order by v.customer_id;`,
      errorPattern: null,
      differsOn: ['sample', 'never-bought'],
      what: 'No error, but the result is always empty.',
      where: 'WHERE `p.purchase_id = null`.',
      why: 'Any comparison with NULL is UNKNOWN, never TRUE, so WHERE keeps no row.',
      diagnose: 'An empty result on data where you can see matching rows: look for `= null` or `<> null`.',
      fix: 'Use `is null`.',
      prevent: 'NULL is tested only with IS NULL and IS NOT NULL.',
    },
    {
      name: 'The test moved into ON',
      sql: `select v.customer_id, count(*) as visits_without_purchase
from visits v
left join purchases p on p.visit_id = v.visit_id and p.purchase_id is null
group by v.customer_id
order by v.customer_id;`,
      errorPattern: null,
      differsOn: ['sample', 'all-bought'],
      what: 'No error; every visit is counted, bought or not.',
      where: 'The `and p.purchase_id is null` inside ON.',
      why: 'In ON it only decides which bills count as a match — and no real bill has a NULL id — so every visit is unmatched and kept once. Nothing removes the visits that did buy.',
      diagnose: 'Run the join without GROUP BY and look at which visits are still there.',
      fix: 'Keep the join condition in ON and move the IS NULL test to WHERE.',
      prevent: 'For an anti-join, the match goes in ON and the “no match” test goes in WHERE.',
    },
  ],
  experiments: [
    {
      name: 'See the join before filtering',
      hypothesis: 'Before WHERE, visit 1 appears twice and the purchase-less visits appear with NULLs.',
      caseId: 'sample',
      before: `select v.visit_id, v.customer_id, p.purchase_id
from visits v
left join purchases p on p.visit_id = v.visit_id
order by v.visit_id, p.purchase_id;`,
      after: `select v.visit_id, v.customer_id, p.purchase_id
from visits v
join purchases p on p.visit_id = v.visit_id
order by v.visit_id, p.purchase_id;`,
      why: 'The LEFT JOIN gives 7 rows (visit 1 twice, four visits with NULL); the inner join gives only the 3 rows with a bill.',
      conclusion: 'The NULL rows exist only because of the LEFT JOIN — and they are exactly what the IS NULL test looks for.',
      changesResult: true,
    },
    {
      name: 'Customer 104 buys something',
      hypothesis: 'Adding a bill to visit 6 removes customer 104 from the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into purchases (purchase_id, visit_id, amount) values (4, 6, 80)'],
      why: 'Visit 6 now matches a bill, so its joined row has a purchase_id and WHERE drops it; 104 has no other visits.',
      conclusion: 'The answer follows the data: one new row in the other table changes who is reported.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bookshop logs every visit and every bill. The owner wants to know which customers keep coming in without buying, and how often.',
    statement: 'For each customer, return how many of their visits produced no purchase at all. Leave out customers whose every visit bought something. Any row order is accepted.',
    objective: 'Find rows with no partner in another table using LEFT JOIN … WHERE key IS NULL, then group the survivors.',
    assumptions: ['purchase_id is never NULL in a real bill.', 'A visit can produce several bills.'],
    intuition: 'Pair every visit with its bills; the visits that found no bill are the ones you want. Then count them per customer.',
    construction: ['LEFT JOIN visits to purchases on visit_id.', 'Run it: find the rows with NULL purchase columns.', 'Keep them with `where p.purchase_id is null`.', 'Group by customer and count.', 'Optionally sort by the count, largest first, as TakeUForward shows it (any order is accepted).'],
    processing: 'Logically: FROM visits → LEFT JOIN purchases (unmatched visits padded with NULL) → WHERE keeps the padded rows → GROUP BY customer_id → SELECT counts → ORDER BY the count desc, then customer id (for display only).',
    complexity: 'A hash join of the two tables, about O(v + p), then grouping the survivors.',
    mistakes: ['`= null` instead of `is null`.', 'Putting the IS NULL test in ON.', 'Using an INNER JOIN.', 'Testing a column that can be NULL in real data.'],
    hints: ['What does a LEFT JOIN give a visit that has no bill?', 'Which column is certainly NULL only in that case?', 'After filtering, what do you group by?'],
    edgeCases: ['A visit with several bills is not a visit without purchase.', 'No purchases at all: every visit counts.', 'Every visit bought: empty result.'],
    practice: 'For each customer, return the number of visits and the number of visits that DID buy something, in one query.',
  },
};
