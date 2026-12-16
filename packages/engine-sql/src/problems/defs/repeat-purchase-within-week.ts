import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct a.user_id
from purchases a
join purchases b
  on b.user_id = a.user_id
 and b.purchase_id <> a.purchase_id
where b.purchase_date - a.purchase_date between 0 and 7
order by a.user_id;`;

export const repeatPurchaseWithinWeek: SqlProblemDef = {
  id: 'repeat-purchase-within-week',
  title: 'Shoppers who bought twice within a week',
  catalogueIds: ['lc2228'],
  interpreted: false,
  area: 11,
  concepts: ['self join to compare a row with its siblings', 'date subtraction gives whole days', 'excluding a row from pairing with itself', 'DISTINCT after a join'],
  tables: [
    {
      name: 'purchases',
      meaning: 'Purchases in a plant nursery’s web shop. Each row is one purchase, recorded by calendar day only.',
      columns: [
        { name: 'purchase_id', type: 'integer', primaryKey: true, meaning: 'Purchase number. Numbers are not guaranteed to follow the dates.' },
        { name: 'user_id', type: 'integer', meaning: 'The shopper who made the purchase.' },
        { name: 'purchase_date', type: 'date', meaning: 'The day the purchase was made.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Shopper 101 bought 3 days apart and shopper 103 twice on the same day, so both qualify; shopper 102’s purchases are 8 and 21 days apart and shopper 104 bought once.',
      rows: {
        purchases: [
          [1, 101, '2025-04-02'],
          [2, 101, '2025-04-05'],
          [3, 102, '2025-04-01'],
          [4, 102, '2025-04-09'],
          [5, 103, '2025-04-12'],
          [6, 103, '2025-04-12'],
          [7, 104, '2025-04-20'],
          [8, 102, '2025-04-30'],
        ],
      },
    },
    {
      id: 'gap-edges',
      name: 'Exactly seven days, across month and year ends',
      why: 'Shopper 201 bought on 26 Feb and 4 Mar 2024, exactly 7 days apart in a leap year, with the later purchase holding the smaller id. Shopper 204’s 25 Feb to 5 Mar 2025 and shopper 202’s 28 Dec to 5 Jan are 8 days. Shopper 203’s close pair is the second and third purchase.',
      rows: {
        purchases: [
          [11, 201, '2024-03-04'],
          [12, 201, '2024-02-26'],
          [13, 202, '2023-12-28'],
          [14, 202, '2024-01-05'],
          [15, 203, '2025-01-01'],
          [16, 203, '2025-01-10'],
          [17, 203, '2025-01-15'],
          [18, 204, '2025-02-25'],
          [19, 204, '2025-03-05'],
        ],
      },
    },
    {
      id: 'all-far-apart',
      name: 'Every repeat is more than a week later',
      why: 'Each shopper’s purchases are at least 8 days apart, or there is only one, so the correct answer is empty.',
      rows: {
        purchases: [
          [21, 301, '2025-06-01'],
          [22, 301, '2025-06-09'],
          [23, 302, '2025-06-15'],
          [24, 303, '2025-05-20'],
          [25, 303, '2025-07-02'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id'],
      rows: [[101], [103]],
    },
    'gap-edges': {
      columns: ['user_id'],
      rows: [[201], [203]],
    },
    'all-far-apart': {
      columns: ['user_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying shopper’s id once.',
      why: 'A shopper with several close pairs, or one pair seen from both sides, would otherwise appear several times.',
      how: 'Shopper 103’s same-day purchases 5 and 6 pair up both ways, giving two rows for 103 that DISTINCT folds into one.',
      alternatives: 'group by a.user_id gives the same one row per shopper.',
      tradeoff: 'DISTINCT is the plainest way to say “each shopper once” when nothing is aggregated.',
      when: 'After any join that can produce several matching rows per person.',
    },
    {
      line: 2,
      what: 'Reads every purchase as the first purchase of a possible pair, called a.',
      why: 'Each purchase must be compared with the shopper’s other purchases.',
      how: 'The sample has eight purchases by four shoppers.',
      alternatives: 'A window function (LAG) could look at the previous purchase instead of pairing every two.',
      tradeoff: 'A self join is easy to picture; LAG reads each row once but uses a window function.',
      when: 'Whenever rows of one table must be compared with other rows of the same table.',
    },
    {
      line: 3,
      what: 'Reads the same table a second time, called b, to supply the other purchase of the pair.',
      why: 'Two aliases let one query talk about two different purchases at once.',
      how: 'Every purchase in a meets the purchases in b that pass the conditions on the next lines.',
      alternatives: 'A correlated EXISTS subquery could test for a partner without producing pair rows.',
      tradeoff: 'The join shows the pairs, which helps debugging; EXISTS stops at the first partner.',
      when: 'Pair-finding questions: duplicates, near-repeats, overlaps.',
    },
    {
      line: 4,
      what: 'Pairs purchases only with purchases by the same shopper.',
      why: 'The rule is about one shopper buying twice, not two shoppers buying close together.',
      how: 'Shopper 101’s purchases 1 and 2 pair with each other and with nobody else’s.',
      alternatives: 'Joining on user_id alone would also pair each purchase with itself, which the next line prevents.',
      tradeoff: 'Pairing by the person first keeps the join small: each shopper only meets their own purchases.',
      when: 'Any per-person comparison between rows.',
    },
    {
      line: 5,
      what: 'Stops a purchase from pairing with itself.',
      why: 'A purchase is always 0 days from itself, which would make every shopper look like a repeat buyer.',
      how: 'Shopper 104’s single purchase 7 has no other purchase to pair with, so 104 vanishes from the pairs.',
      alternatives: 'b.purchase_id > a.purchase_id halves the pairs but assumes ids follow the dates, which shopper 201 breaks.',
      tradeoff: 'Using <> keeps both directions of each pair; the date condition then keeps the right one.',
      when: 'Every self join that looks for two different rows.',
    },
    {
      line: 6,
      what: 'Keeps pairs where the second purchase is on the same day as the first or at most 7 days later.',
      why: '“At most 7 days apart” includes 7 and includes 0, and requiring b to be the later one avoids negative gaps.',
      how: 'Subtracting two dates gives whole days: 2025-04-05 − 2025-04-02 = 3 keeps shopper 101, while 2025-04-09 − 2025-04-01 = 8 drops shopper 102.',
      alternatives: 'abs(b.purchase_date - a.purchase_date) <= 7 accepts the pair in both directions.',
      tradeoff: 'Between 0 and 7 keeps one direction per different-day pair, so fewer rows reach DISTINCT.',
      when: 'Any “within N days” rule on date columns.',
    },
    {
      line: 7,
      what: 'Sorts the shoppers by id and ends the statement.',
      why: 'The question asks for ascending user_id.',
      how: 'The sample answer comes out as 101 then 103.',
      alternatives: 'Ordering by a.purchase_date is refused after DISTINCT because it is not selected.',
      tradeoff: 'Sorting by the selected id is deterministic since each id appears once.',
      when: 'Whenever the order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'Previous purchase with LAG',
      sql: `select distinct t.user_id
from (
  select user_id,
         purchase_date - lag(purchase_date) over (partition by user_id order by purchase_date) as gap
  from purchases
) t
where t.gap <= 7
order by t.user_id;`,
      verdict: 'equivalent',
      explanation: 'The closest two purchases of a shopper are always neighbours when sorted by date, so checking each gap to the previous purchase is enough.',
      readability: 'Short once window functions are familiar.',
      performance: 'One sort per shopper instead of pairing every two purchases.',
      prefer: 'LAG for large tables; the self join while learning joins.',
    },
    {
      name: 'Ids assumed to follow dates',
      sql: `select distinct a.user_id
from purchases a
join purchases b
  on b.user_id = a.user_id
 and b.purchase_id > a.purchase_id
where b.purchase_date - a.purchase_date between 0 and 7
order by a.user_id;`,
      verdict: 'differs',
      differsOn: ['gap-edges'],
      explanation: 'Shopper 201’s later purchase has the smaller id, so the only pair kept has a gap of −7 and the shopper is lost.',
      readability: 'Looks tidier because each pair is seen once.',
      performance: 'Half the pairs, but the wrong answer.',
      prefer: 'The reference: ids are not promised to follow dates.',
    },
  ],
  debugging: [
    {
      name: 'MySQL DATEDIFF',
      sql: `select distinct a.user_id
from purchases a
join purchases b on b.user_id = a.user_id and b.purchase_id <> a.purchase_id
where datediff(b.purchase_date, a.purchase_date) between 0 and 7
order by a.user_id;`,
      errorPattern: 'function datediff\\(date, date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`datediff(b.purchase_date, a.purchase_date)`.',
      why: 'DATEDIFF is a MySQL function; PostgreSQL subtracts one date from another directly and gets whole days.',
      diagnose: 'An error saying function datediff(date, date) does not exist.',
      fix: 'Write b.purchase_date - a.purchase_date.',
      prevent: 'Learn PostgreSQL’s date arithmetic: date − date is an integer, date + integer is a date.',
    },
    {
      name: 'Letting a purchase pair with itself',
      sql: `select distinct a.user_id
from purchases a
join purchases b on b.user_id = a.user_id
where b.purchase_date - a.purchase_date between 0 and 7
order by a.user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'gap-edges', 'all-far-apart'],
      what: 'No error; every shopper with any purchase is listed.',
      where: 'The join condition is missing `b.purchase_id <> a.purchase_id`.',
      why: 'Each purchase matches itself with a gap of 0, which is between 0 and 7.',
      diagnose: 'Shoppers with a single purchase, like 104, appear in the answer.',
      fix: 'Add b.purchase_id <> a.purchase_id to the join condition.',
      prevent: 'In every self join, ask whether a row may match itself.',
    },
    {
      name: 'Strictly less than seven',
      sql: `select distinct a.user_id
from purchases a
join purchases b on b.user_id = a.user_id and b.purchase_id <> a.purchase_id
where b.purchase_date - a.purchase_date between 0 and 6
order by a.user_id;`,
      errorPattern: null,
      differsOn: ['gap-edges'],
      what: 'No error; shopper 201, exactly 7 days apart, is missing.',
      where: 'The upper bound 6.',
      why: '“At most 7 days” includes a gap of exactly 7.',
      diagnose: 'Test a pair exactly 7 days apart.',
      fix: 'Use between 0 and 7.',
      prevent: 'Turn “at most” into <= and test the boundary value itself.',
    },
  ],
  experiments: [
    {
      name: 'Allow eight days',
      hypothesis: 'Shopper 102’s purchases on 1 and 9 April are 8 days apart, so widening the rule to 8 adds shopper 102.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select distinct a.user_id
from purchases a
join purchases b
  on b.user_id = a.user_id
 and b.purchase_id <> a.purchase_id
where b.purchase_date - a.purchase_date between 0 and 8
order by a.user_id;`,
      why: 'The pair (3, 4) now passes the date condition.',
      conclusion: 'The bound in the date condition is exactly the rule’s number of days.',
      changesResult: true,
    },
    {
      name: 'Shopper 104 buys again 8 days later',
      hypothesis: 'A second purchase on 28 April is 8 days after 20 April, so shopper 104 still does not qualify.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into purchases (purchase_id, user_id, purchase_date) values (9, 104, '2025-04-28')"],
      why: '2025-04-28 − 2025-04-20 = 8, one day too many.',
      conclusion: 'Having two purchases is not enough; they must be close enough.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A plant nursery’s web shop wants to reward shoppers who come back quickly. Marketing asks for everyone who made two purchases no more than a week apart.',
    statement: 'Return the user_id of every shopper who made any two different purchases at most 7 days apart (same-day purchases count), ordered by user_id.',
    objective: 'Pair rows of one table with each other in a self join and filter the pairs with date arithmetic.',
    assumptions: ['Two purchases on the same day are 0 days apart and qualify.', 'purchase_id does not have to follow the order of the dates.', 'The gap is measured in whole calendar days.'],
    intuition: 'Line up each purchase against the same shopper’s other purchases; if any partner is on the same day or up to 7 days later, that shopper is in.',
    construction: ['Join purchases to itself on user_id.', 'Exclude a purchase pairing with itself.', 'Keep pairs whose later date is 0 to 7 days after the earlier one.', 'Select distinct user_id and sort.'],
    processing: 'FROM purchases a JOIN purchases b (same shopper, different purchase) → WHERE gap between 0 and 7 → SELECT user_id → DISTINCT → ORDER BY.',
    complexity: 'The join pairs every two purchases of a shopper: O(sum of k²) for k purchases per shopper; a LAG version needs only a sort, O(n log n).',
    mistakes: ['Letting a purchase pair with itself.', 'Assuming higher ids mean later dates.', 'Using < 7 instead of <= 7.', 'Calling MySQL’s DATEDIFF.'],
    hints: ['What is the gap between a purchase and itself?', 'Which two of a shopper’s purchases are closest once sorted by date?', 'What does subtracting two dates return in PostgreSQL?'],
    edgeCases: ['Two purchases on the same day: qualifies.', 'Exactly 7 days apart: qualifies.', 'Gaps that cross a month end, a leap day or a new year.', 'A shopper with one purchase: never qualifies.'],
    postgresNotes: ['MySQL’s DATEDIFF(a, b) becomes a − b on two dates in PostgreSQL, which returns an integer number of days.', 'A date plus an integer is a date in PostgreSQL, so a.purchase_date + 7 is the last qualifying day.'],
    practice: 'Return, for each qualifying shopper, the smallest gap in days between two of their purchases.',
  },
};
