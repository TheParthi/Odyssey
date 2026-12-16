import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select count(distinct p.user_id) as user_cnt
from purchases p
cross join discount_window w
where p.time_stamp between w.start_date and w.end_date
  and p.amount >= w.min_amount;`;

export const discountEligibleUserCount: SqlProblemDef = {
  id: 'discount-eligible-user-count',
  title: 'How many shoppers earned the discount',
  catalogueIds: ['lc2205'],
  interpreted: false,
  area: 9,
  concepts: ['a parameter row kept in a table', 'COUNT(DISTINCT …)', 'BETWEEN on timestamps against dates', 'a date read as midnight of that day'],
  tables: [
    {
      name: 'purchases',
      meaning: 'Every purchase made in an online bookshop, with the moment it was paid and its value. A shopper cannot pay twice in the same second.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The shopper who paid.' },
        { name: 'time_stamp', type: 'timestamp', primaryKey: true, meaning: 'The exact moment the payment went through.' },
        { name: 'amount', type: 'integer', meaning: 'The value of the purchase in whole rupees.' },
      ],
    },
    {
      name: 'discount_window',
      meaning: 'One row holding the campaign’s start date, end date and minimum purchase.',
      columns: [
        { name: 'start_date', type: 'date', primaryKey: true, meaning: 'First day of the campaign; it starts at 00:00:00 of this day.' },
        { name: 'end_date', type: 'date', meaning: 'Last date of the campaign, read as the instant 00:00:00 of this day, which is still inside.' },
        { name: 'min_amount', type: 'integer', meaning: 'Smallest purchase value, in rupees, that earns the discount.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample: 1 to 15 June, at least 500',
      why: 'User 7 qualifies twice and counts once, user 9 spent exactly 500, user 4 bought before the window and too little inside it, user 12 bought after it and user 15 spent too little. The answer is 2.',
      rows: {
        purchases: [
          [4, '2025-05-28 19:20:00', 900],
          [4, '2025-06-03 12:10:00', 350],
          [7, '2025-06-05 08:45:00', 1200],
          [7, '2025-06-11 17:30:00', 640],
          [9, '2025-06-14 21:05:00', 500],
          [12, '2025-06-16 10:00:00', 2000],
          [15, '2025-06-09 13:00:00', 75],
        ],
        discount_window: [['2025-06-01', '2025-06-15', 500]],
      },
    },
    {
      id: 'boundary-instants',
      name: 'Purchases on the edges of a year-end window',
      why: 'The window runs from 25 Dec 2025 00:00 to 1 Jan 2026 00:00. Purchases at both exact instants count; one a second too early and one at 09:30 on 1 January do not, and 999 is below 1000.',
      rows: {
        purchases: [
          [21, '2025-12-25 00:00:00', 1000],
          [22, '2025-12-24 23:59:59', 5000],
          [23, '2026-01-01 00:00:00', 1500],
          [24, '2026-01-01 09:30:00', 3000],
          [25, '2025-12-31 23:59:00', 999],
        ],
        discount_window: [['2025-12-25', '2026-01-01', 1000]],
      },
    },
    {
      id: 'nobody-qualifies',
      name: 'Nobody qualifies',
      why: 'Every big purchase falls outside the window and every purchase inside it is small, so the single answer row holds 0.',
      rows: {
        purchases: [
          [31, '2025-03-01 10:00:00', 4000],
          [31, '2025-03-10 11:00:00', 150],
          [32, '2025-03-12 18:45:00', 299],
          [33, '2025-03-20 09:15:00', 2500],
        ],
        discount_window: [['2025-03-05', '2025-03-15', 300]],
      },
    },
    {
      id: 'empty-tables',
      name: 'No purchases and no window',
      why: 'With every table empty there is nothing to count, yet COUNT without GROUP BY still returns one row holding 0.',
      rows: { purchases: [], discount_window: [] },
    },
  ],
  fixedRows: 1,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_cnt'],
      rows: [[2]],
    },
    'boundary-instants': {
      columns: ['user_cnt'],
      rows: [[2]],
    },
    'nobody-qualifies': {
      columns: ['user_cnt'],
      rows: [[0]],
    },
    'empty-tables': {
      columns: ['user_cnt'],
      rows: [[0]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Counts the different shoppers among the purchases that survive the filter and names the result user_cnt.',
      why: 'A shopper with several qualifying purchases is still one eligible shopper, so duplicates must collapse before counting.',
      how: 'In the sample the surviving rows belong to users 7, 7 and 9; the distinct users are 7 and 9, so the count is 2.',
      alternatives: 'count(distinct case when … then p.user_id end) would move the whole filter inside the count instead of into WHERE.',
      tradeoff: 'Filtering in WHERE first is easier to read and lets the database discard rows early.',
      when: 'Whenever the question asks how many people, not how many rows, meet a condition.',
    },
    {
      line: 2,
      what: 'Reads every purchase, calling the table p for short.',
      why: 'The purchases are the only facts that can make a shopper eligible.',
      how: 'The sample has seven purchases by five different shoppers, from 28 May to 16 June.',
      alternatives: 'Writing the table name in full everywhere works too, but the alias keeps the condition lines short.',
      tradeoff: 'A one-letter alias is compact; a longer one is clearer when many tables are joined.',
      when: 'Start from the table whose rows are being tested against the rule.',
    },
    {
      line: 3,
      what: 'Attaches the single parameter row to every purchase so each row can see the dates and the minimum.',
      why: 'The source passes startDate, endDate and minAmount to a function; Odyssey keeps them in a one-row table instead.',
      how: 'The sample window row (2025-06-01, 2025-06-15, 500) is glued to each of the seven purchases, giving seven rows.',
      alternatives: 'A PostgreSQL SQL function with $1, $2 and $3, or scalar subqueries such as (select min_amount from discount_window).',
      tradeoff: 'A parameter table can be edited in the lab; a function is reusable code but cannot be drawn by the trace.',
      when: 'Whenever a query needs values that change from one run to the next.',
    },
    {
      line: 4,
      what: 'Keeps purchases made from the first instant of the start date up to and including midnight of the end date.',
      why: 'The rule reads both dates as 00:00:00 of their day and the interval is inclusive at both ends.',
      how: 'Comparing a timestamp with a date turns the date into midnight, so 2025-06-16 10:00 is past 2025-06-15 00:00 and user 12 drops out.',
      alternatives: 'p.time_stamp >= w.start_date and p.time_stamp <= w.end_date says the same thing with two comparisons.',
      tradeoff: 'BETWEEN is short but hides that both ends are inclusive; two comparisons make the ends explicit.',
      when: 'Range filters on time where the question defines exactly which instants are inside.',
    },
    {
      line: 5,
      what: 'Keeps only purchases worth at least the campaign minimum.',
      why: 'A purchase inside the window earns the discount only if it reaches min_amount, and reaching it exactly is enough.',
      how: 'User 9’s 500 passes because 500 >= 500, while user 4’s 350 and user 15’s 75 are removed.',
      alternatives: 'p.amount > w.min_amount - 1 is the same for whole numbers but harder to read.',
      tradeoff: 'Use >= so the boundary in the code matches the words “at least” in the rule.',
      when: 'Any threshold described with “at least” or “no less than”.',
    },
  ],
  alternatives: [
    {
      name: 'Two explicit comparisons',
      sql: `select count(distinct p.user_id) as user_cnt
from purchases p
cross join discount_window w
where p.time_stamp >= w.start_date
  and p.time_stamp <= w.end_date
  and p.amount >= w.min_amount;`,
      verdict: 'equivalent',
      explanation: 'BETWEEN a AND b is exactly x >= a AND x <= b, so the result is the same on every case.',
      readability: 'Makes both inclusive ends visible on their own lines.',
      performance: 'Identical: PostgreSQL rewrites BETWEEN into these two comparisons.',
      prefer: 'This when the reader might wonder whether BETWEEN includes its ends.',
    },
    {
      name: 'Comparing calendar days instead of instants',
      sql: `select count(distinct p.user_id) as user_cnt
from purchases p
cross join discount_window w
where p.time_stamp::date between w.start_date and w.end_date
  and p.amount >= w.min_amount;`,
      verdict: 'differs',
      differsOn: ['boundary-instants'],
      explanation: 'Casting to a date keeps the whole of the end day, so user 24’s 09:30 purchase on 1 January sneaks in, although the rule ends at 00:00 that day.',
      readability: 'Reads naturally but answers a different question.',
      performance: 'The cast on every row also stops an index on time_stamp from being used.',
      prefer: 'The reference: the rule defines the end as midnight, not as the whole day.',
    },
  ],
  debugging: [
    {
      name: 'Counting purchases instead of shoppers',
      sql: `select count(*) as user_cnt
from purchases p
cross join discount_window w
where p.time_stamp between w.start_date and w.end_date
  and p.amount >= w.min_amount;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; the sample answers 3 instead of 2.',
      where: '`count(*)` counts every qualifying purchase.',
      why: 'User 7 has two qualifying purchases, so they are counted twice.',
      diagnose: 'Look for a shopper with several qualifying rows and compare the count with the list of distinct ids.',
      fix: 'Count distinct user_id values.',
      prevent: 'Ask whether the question counts people or events before choosing COUNT(*).',
    },
    {
      name: 'Dates written in double quotes, MySQL style',
      sql: `select count(distinct user_id) as user_cnt
from purchases
where time_stamp between "2025-06-01" and "2025-06-15"
  and amount >= 500;`,
      errorPattern: 'column "2025-06-01" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The double-quoted dates "2025-06-01" and "2025-06-15".',
      why: 'In PostgreSQL double quotes name a column or table; only single quotes make a text or date literal.',
      diagnose: 'An error saying a column named after your date does not exist.',
      fix: "Use single quotes, or better, read the dates from discount_window.",
      prevent: 'Use single quotes for every value and double quotes only for awkward names.',
    },
  ],
  experiments: [
    {
      name: 'Lower the minimum to 300',
      hypothesis: 'User 4’s 350 purchase inside the window now qualifies, so the count rises from 2 to 3.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update discount_window set min_amount = 300 where start_date = '2025-06-01'"],
      why: 'Only the parameter row changed; the query reads the new minimum and user 4 joins users 7 and 9.',
      conclusion: 'Keeping parameters in a table lets the same query answer every campaign.',
      changesResult: true,
    },
    {
      name: 'Move the end date to 16 June',
      hypothesis: 'User 12 bought at 10:00 on 16 June, but the window now ends at 00:00 on 16 June, so nothing changes.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update discount_window set end_date = '2025-06-16' where start_date = '2025-06-01'"],
      why: 'A date compared with a timestamp is midnight, so the extra day adds only the instant 00:00:00 of 16 June.',
      conclusion: 'With dates read as midnight, a purchase later on the end day is outside the window.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'An online bookshop runs short campaigns: anyone who makes a big enough purchase during the campaign gets a discount voucher. Marketing wants to know how many vouchers to print.',
    statement: 'Given the campaign’s start date, end date and minimum amount (held in the one-row table discount_window), return user_cnt: the number of different shoppers with at least one purchase in the inclusive interval [start_date, end_date] worth at least min_amount. Both dates mean 00:00:00 of that day.',
    objective: 'Filter rows against parameters kept in a table and count distinct people, treating dates as instants.',
    assumptions: [
      'discount_window holds exactly one row when there are purchases to judge.',
      'Both dates mean the instant 00:00:00 of that day, so a purchase later on the end date is outside the window.',
      'Both ends of the interval are inclusive, and an amount equal to the minimum qualifies.',
    ],
    intuition: 'Throw away every purchase that is outside the window or too small; whoever still has a purchase left is eligible, and you count those people once each.',
    construction: ['Start from purchases.', 'Cross join the one-row parameter table.', 'Keep rows inside [start_date, end_date] with amount >= min_amount.', 'Count distinct user_id.'],
    processing: 'FROM purchases → CROSS JOIN discount_window → WHERE (time window and minimum) → COUNT(DISTINCT user_id) over the remaining rows → SELECT.',
    complexity: 'One pass over the purchases, plus the work to remove duplicate user ids: about O(n log n) for n purchases.',
    mistakes: ['Counting purchases with COUNT(*) instead of distinct shoppers.', 'Casting time_stamp to a date, which keeps the whole end day.', 'Writing dates in double quotes as MySQL allows.'],
    hints: ['What instant does a date stand for when you compare it with a timestamp?', 'Can one shopper have two qualifying purchases?', 'Where can the three parameters live so the query can join them?'],
    edgeCases: ['A purchase at exactly 00:00:00 of the start or end date: inside.', 'A purchase later on the end date: outside.', 'An amount equal to the minimum: inside.', 'No qualifying purchase: one row holding 0.'],
    postgresNotes: [
      'The source asks for a MySQL function (CREATE FUNCTION … RETURNS INT … RETURN (…)). PostgreSQL writes functions as LANGUAGE sql or plpgsql with $1, $2, $3 for the parameters, so Odyssey keeps the parameters in the table discount_window instead.',
      'MySQL accepts dates in double quotes; PostgreSQL reads double quotes as a column name.',
      'Comparing a timestamp with a date in PostgreSQL turns the date into midnight of that day, exactly as the rule asks.',
    ],
    practice: 'Also return the total amount the eligible shoppers spent inside the window, counting only their qualifying purchases.',
  },
};
