import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.user_id,
       t.spend as third_transaction_spend,
       t.transaction_date as third_transaction_date
from transactions t
where (select count(*) from transactions p
       where p.user_id = t.user_id and p.transaction_date < t.transaction_date) = 2
  and t.spend > (select max(p.spend) from transactions p
                 where p.user_id = t.user_id and p.transaction_date < t.transaction_date)
order by t.user_id;`;

export const thirdTransactionBeatsFirstTwo: SqlProblemDef = {
  id: 'third-transaction-beats-first-two',
  title: 'Third purchase bigger than the first two',
  catalogueIds: ['lc2986'],
  interpreted: false,
  area: 14,
  concepts: ['position in a sequence by counting earlier rows', 'correlated subqueries in WHERE', 'strict comparison against the earlier maximum', 'ROW_NUMBER and LAG as the window alternative'],
  tables: [
    {
      name: 'transactions',
      meaning: 'Purchases made with a café chain’s loyalty card, one row per purchase.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The loyalty card holder who made the purchase.' },
        { name: 'spend', type: 'numeric(10,2)', meaning: 'How much the purchase cost, in euros.' },
        { name: 'transaction_date', type: 'timestamp', primaryKey: true, meaning: 'Date and time of the purchase; a holder never makes two purchases at the same instant.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 3’s third purchase (21.00) beats 12.50 and 8.75; user 5’s third (33.10) loses to the first (40.00); user 8 climbs steadily; user 11 has only two purchases.',
      rows: {
        transactions: [
          [3, 12.5, '2025-01-04 09:15:00'],
          [3, 8.75, '2025-01-09 18:40:00'],
          [3, 21.0, '2025-01-15 12:05:00'],
          [3, 30.0, '2025-01-20 08:30:00'],
          [5, 40.0, '2025-01-02 13:00:00'],
          [5, 15.2, '2025-01-06 13:10:00'],
          [5, 33.1, '2025-01-11 07:55:00'],
          [8, 6.4, '2025-01-03 10:20:00'],
          [8, 9.9, '2025-01-05 16:45:00'],
          [8, 14.25, '2025-01-08 11:00:00'],
          [11, 18.0, '2025-01-07 09:00:00'],
          [11, 25.0, '2025-01-14 17:30:00'],
        ],
      },
    },
    {
      id: 'ties-and-boundaries',
      name: 'Ties, same-day purchases and a year edge',
      why: 'User 2’s third purchase only equals the earlier ones; user 4’s third ties the second after two purchases on one day; user 6 crosses New Year; user 9’s big fourth purchase must not count.',
      rows: {
        transactions: [
          [2, 10.0, '2025-03-01 09:00:00'],
          [2, 10.0, '2025-03-02 09:00:00'],
          [2, 10.0, '2025-03-03 09:00:00'],
          [4, 5.0, '2025-03-01 08:00:00'],
          [4, 7.0, '2025-03-01 19:30:00'],
          [4, 7.0, '2025-03-02 08:00:00'],
          [6, 4.0, '2024-12-31 23:50:00'],
          [6, 6.0, '2025-01-01 00:10:00'],
          [6, 6.5, '2025-01-01 00:20:00'],
          [9, 20.0, '2025-02-10 12:00:00'],
          [9, 25.0, '2025-02-11 12:00:00'],
          [9, 22.0, '2025-02-12 12:00:00'],
          [9, 90.0, '2025-02-13 12:00:00'],
        ],
      },
    },
    {
      id: 'nobody-climbs',
      name: 'No third purchase beats both earlier ones',
      why: 'User 1 has two purchases only, user 7’s third purchase beats one earlier purchase but not the other, so the correct answer is empty.',
      rows: {
        transactions: [
          [1, 11.0, '2025-05-01 10:00:00'],
          [1, 19.0, '2025-05-02 10:00:00'],
          [7, 30.0, '2025-05-01 08:00:00'],
          [7, 12.0, '2025-05-03 08:00:00'],
          [7, 18.0, '2025-05-05 08:00:00'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'third_transaction_spend', 'third_transaction_date'],
      rows: [[3, '21.00', '2025-01-15 12:05:00'], [8, '14.25', '2025-01-08 11:00:00']],
    },
    'ties-and-boundaries': {
      columns: ['user_id', 'third_transaction_spend', 'third_transaction_date'],
      rows: [[6, '6.50', '2025-01-01 00:20:00']],
    },
    'nobody-climbs': {
      columns: ['user_id', 'third_transaction_spend', 'third_transaction_date'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the card holder of each qualifying purchase, taken from the outer copy of the table.',
      why: 'The answer has one row per user whose third purchase is larger than both earlier ones, identified by user_id.',
      how: 'In the sample the purchases that survive the filters belong to users 3 and 8, so those two ids are returned.',
      alternatives: 'With a window version the id would come from the numbered rows of a CTE instead of the outer table alias t.',
      tradeoff: 'Reading straight from t keeps the query a single SELECT that the trace can draw, at the cost of two subqueries.',
      when: 'Any time each output row is one specific source row that passed a per-row test.',
    },
    {
      line: 2,
      what: 'Returns the amount of the third purchase under the required output name third_transaction_spend.',
      why: 'The question asks to see how much the qualifying third purchase cost, renamed to the expected column name.',
      how: 'For user 3 this is 21.00 and for user 8 it is 14.25, the amounts on their third rows by date.',
      alternatives: 'Leaving the column as spend would return the same values but under a name the checker does not expect.',
      tradeoff: 'Aliasing costs nothing and makes the result self-describing for whoever reads the report.',
      when: 'Whenever the output contract names columns differently from the source table.',
    },
    {
      line: 3,
      what: 'Returns when that third purchase happened, as third_transaction_date.',
      why: 'The report shows the date and time of the qualifying purchase next to its amount.',
      how: 'For user 3 it is 2025-01-15 12:05:00, the third of their four purchases in time order.',
      alternatives: 'Casting to date would drop the time of day, which the source column keeps.',
      tradeoff: 'Keeping the full timestamp loses nothing and matches the stored value exactly.',
      when: 'Reporting the moment of an event chosen by its position in a sequence.',
    },
    {
      line: 4,
      what: 'Reads every purchase, calling this outer copy of the table t.',
      why: 'Each purchase is a candidate; the WHERE clause decides whether it is some user’s qualifying third purchase.',
      how: 'All twelve sample purchases are candidates, including user 11’s two purchases and user 3’s fourth.',
      alternatives: 'A window version would number the purchases first in a CTE and then read from it.',
      tradeoff: 'Correlated subqueries look at other rows per candidate, which is simple to follow but repeats work per row.',
      when: 'Small to medium tables, or when the window functions are not yet in your toolbox.',
    },
    {
      line: 5,
      what: 'Starts counting how many purchases the same user made before this one.',
      why: 'A purchase is the third one exactly when two earlier purchases by the same user exist.',
      how: 'For user 3’s purchase of 2025-01-15 the inner copy p finds the two purchases of 4 and 9 January.',
      alternatives: 'row_number() over (partition by user_id order by transaction_date) = 3 gives the same position directly.',
      tradeoff: 'Counting earlier rows works because dates are unique per user; with ties ROW_NUMBER would need a tie-breaker too.',
      when: 'Finding the n-th event per entity without window functions.',
    },
    {
      line: 6,
      what: 'Restricts the count to the same user and strictly earlier times, and keeps the purchase when the count is 2.',
      why: 'Earlier purchases of other users must not count, and the purchase itself is not earlier than itself.',
      how: 'User 3’s fourth purchase has 3 earlier ones, so it fails; user 11 has no purchase with 2 before it.',
      alternatives: 'Using <= in the date test would count the purchase itself and the right test would then be = 3.',
      tradeoff: 'Strict < makes the count read naturally as the number of purchases before this one.',
      when: 'Any position test built from a count of predecessors.',
    },
    {
      line: 7,
      what: 'Also requires the purchase to be larger than the largest earlier purchase of the same user.',
      why: 'Being larger than both earlier purchases is the same as being larger than the bigger of the two.',
      how: 'User 3: max(12.50, 8.75) = 12.50 and 21.00 > 12.50; user 5: max(40.00, 15.20) = 40.00 and 33.10 fails.',
      alternatives: 'LAG(spend, 1) and LAG(spend, 2) compare the two earlier amounts separately in the window version.',
      tradeoff: 'MAX folds the two comparisons into one; the strict > excludes a third purchase that only equals an earlier one.',
      when: 'Testing whether a value is a new record compared with everything before it.',
    },
    {
      line: 8,
      what: 'Limits that maximum to the same user’s purchases strictly before the candidate.',
      why: 'Only the earlier purchases of the same card holder are the ones to beat.',
      how: 'For user 8’s purchase of 2025-01-08 the earlier ones are 6.40 and 9.90, so the bar is 9.90 and 14.25 clears it.',
      alternatives: 'Comparing with min(p.spend) would only require beating one earlier purchase, which is a different question.',
      tradeoff: 'Repeating the same correlation as line 6 is verbose but keeps each subquery independent and easy to check.',
      when: 'Per-row comparisons against an entity’s own history.',
    },
    {
      line: 9,
      what: 'Sorts the qualifying purchases by user and ends the statement.',
      why: 'The question asks for the result ordered by user_id ascending.',
      how: 'User 3 comes before user 8; each user has at most one third purchase, so the order is fully determined.',
      alternatives: 'Ordering by third_transaction_date would answer “who reached the milestone first” instead.',
      tradeoff: 'user_id is unique in the output, so no tie-breaker is needed.',
      when: 'Presenting per-user results in the order the question fixes.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER and LAG in a CTE',
      sql: `with numbered as (
  select user_id, spend, transaction_date,
         row_number() over w as rn,
         lag(spend, 1) over w as prev1,
         lag(spend, 2) over w as prev2
  from transactions
  window w as (partition by user_id order by transaction_date)
)
select user_id,
       spend as third_transaction_spend,
       transaction_date as third_transaction_date
from numbered
where rn = 3 and spend > prev1 and spend > prev2
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'Numbers each user’s purchases by time and brings the two previous amounts onto the same row, then keeps third rows that beat both.',
      readability: 'Reads very close to the English statement once window functions are familiar.',
      performance: 'One sort per user and a single pass, which scales better than per-row subqueries.',
      prefer: 'This in production on large tables; the reference while learning or where the trace must draw the query.',
    },
    {
      name: 'Beating only one earlier purchase',
      sql: `select t.user_id,
       t.spend as third_transaction_spend,
       t.transaction_date as third_transaction_date
from transactions t
where (select count(*) from transactions p
       where p.user_id = t.user_id and p.transaction_date < t.transaction_date) = 2
  and t.spend > (select min(p.spend) from transactions p
                 where p.user_id = t.user_id and p.transaction_date < t.transaction_date)
order by t.user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'ties-and-boundaries', 'nobody-climbs'],
      explanation: 'MIN only asks the purchase to beat the smaller earlier one, so users 5, 4, 9 and 7 slip in.',
      readability: 'Identical shape, which is exactly why the MAX/MIN slip is easy to make.',
      performance: 'The same as the reference.',
      prefer: 'The reference: the third purchase must beat both earlier purchases.',
    },
  ],
  debugging: [
    {
      name: 'Greater than or equal',
      sql: `select t.user_id,
       t.spend as third_transaction_spend,
       t.transaction_date as third_transaction_date
from transactions t
where (select count(*) from transactions p
       where p.user_id = t.user_id and p.transaction_date < t.transaction_date) = 2
  and t.spend >= (select max(p.spend) from transactions p
                  where p.user_id = t.user_id and p.transaction_date < t.transaction_date)
order by t.user_id;`,
      errorPattern: null,
      differsOn: ['ties-and-boundaries'],
      what: 'No error, but users whose third purchase only equals an earlier one are reported.',
      where: 'The comparison t.spend >= (select max(...)).',
      why: 'Equal is not greater: user 2 spent 10.00 three times and user 4’s third purchase ties the second at 7.00.',
      diagnose: 'Look at a reported user’s three purchases; if the amounts tie, the comparison is too loose.',
      fix: 'Use the strict > comparison.',
      prevent: 'Build a case with equal amounts whenever a rule says “greater than”.',
    },
    {
      name: 'Filtering on a window alias in WHERE',
      sql: `select user_id, spend, transaction_date,
       row_number() over (partition by user_id order by transaction_date) as rn
from transactions
where rn = 3;`,
      errorPattern: 'column "rn" does not exist',
      what: 'PostgreSQL refuses the statement because rn is unknown in WHERE.',
      where: 'where rn = 3, which refers to an alias defined in the SELECT list.',
      why: 'WHERE runs before SELECT, and window functions are computed after WHERE, so the alias does not exist yet.',
      diagnose: 'The error names column "rn" even though it is visibly defined a few lines above.',
      fix: 'Compute rn in a CTE or subquery and filter on it in the outer query.',
      prevent: 'Remember the processing order: FROM, WHERE, GROUP BY, HAVING, window functions, SELECT, ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'User 11 makes a third, bigger purchase',
      hypothesis: 'A third purchase of 31.00 beats 18.00 and 25.00, so user 11 joins the result.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (user_id, spend, transaction_date) values (11, 31.00, '2025-01-28 10:00:00')"],
      changesResult: true,
      why: 'User 11 now has exactly two purchases before the new one, and 31.00 is greater than the larger of them.',
      conclusion: 'The position test and the amount test are both per user, so one new row can add exactly one result row.',
    },
    {
      name: 'Any later record purchase instead of the third only',
      hypothesis: 'Relaxing = 2 to >= 2 also reports user 3’s fourth purchase of 30.00, which beats everything before it.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select t.user_id,
       t.spend as third_transaction_spend,
       t.transaction_date as third_transaction_date
from transactions t
where (select count(*) from transactions p
       where p.user_id = t.user_id and p.transaction_date < t.transaction_date) >= 2
  and t.spend > (select max(p.spend) from transactions p
                 where p.user_id = t.user_id and p.transaction_date < t.transaction_date)
order by t.user_id, t.transaction_date;`,
      changesResult: true,
      why: 'User 3’s fourth purchase has three earlier purchases and is larger than all of them, so it now passes too.',
      conclusion: 'The count of earlier rows pins the purchase’s position; changing it changes which purchases are candidates.',
    },
  ],
  teaching: {
    scenario: 'A café chain wants to celebrate loyalty-card holders whose third visit was their biggest so far, as a sign they are warming to the brand.',
    statement: 'For each user with at least three purchases, look at the third purchase in time order. Report it when its spend is strictly greater than the spend of each of the two earlier purchases. Return user_id, third_transaction_spend and third_transaction_date, ordered by user_id.',
    objective: 'Find the n-th row per entity and compare it with that entity’s earlier rows, using correlated subqueries (or ROW_NUMBER and LAG).',
    assumptions: ['A user never has two purchases at the same timestamp (it is part of the key).', '“Greater” is strict: an amount equal to an earlier one does not qualify.', 'Only the third purchase matters; later purchases neither help nor hurt.'],
    intuition: 'A purchase is the third one if exactly two purchases by the same user came before it; it beats both if it beats the larger of those two.',
    construction: ['Read each purchase as a candidate t.', 'Keep it when exactly two earlier purchases by the same user exist.', 'Keep it when its spend is greater than the maximum earlier spend.', 'Rename the columns and order by user_id.'],
    processing: 'FROM transactions t → WHERE (count of earlier purchases = 2 AND spend > max of earlier spends), both evaluated per row → SELECT with aliases → ORDER BY user_id.',
    complexity: 'Each candidate scans its user’s earlier purchases twice: about O(n × k) for n purchases and k purchases per user; the window form is O(n log n).',
    mistakes: ['Using >= so a tie counts as beating.', 'Comparing with MIN, which only needs to beat one earlier purchase.', 'Filtering on a window alias in WHERE.'],
    hints: ['How many purchases come before a user’s third purchase?', 'Beating both earlier amounts is the same as beating which single amount?', 'What should happen when the third purchase equals the first?'],
    edgeCases: ['A user with only two purchases.', 'A third purchase equal to an earlier one.', 'Two purchases on the same day at different times.', 'A big fourth purchase after a small third one.', 'Purchases crossing a year boundary.'],
    postgresNotes: ['PostgreSQL supports the named WINDOW clause used in the alternative, so one window definition can feed ROW_NUMBER and both LAG calls.', 'Window aliases cannot be used in WHERE in either database; wrap the numbered rows in a CTE first.'],
    practice: 'Change the question to the fourth purchase beating all three earlier ones, and check which numbers in the query need to change.',
  },
};
