import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct user_id
from (
  select user_id,
         first_value(other_id) over (partition by user_id, call_time::date order by call_time) as first_other,
         first_value(other_id) over (partition by user_id, call_time::date order by call_time desc) as last_other
  from (
    select caller_id as user_id, recipient_id as other_id, call_time from calls
    union all
    select recipient_id, caller_id, call_time from calls
  ) both_sides
) per_day
where first_other = last_other
order by user_id;`;

export const samePersonFirstLastCall: SqlProblemDef = {
  id: 'same-person-first-last-call',
  title: 'Users whose day starts and ends with the same caller',
  catalogueIds: ['lc1972'],
  interpreted: false,
  area: 14,
  concepts: ['UNION ALL to see each call from both ends', 'FIRST_VALUE per user and day', 'casting a timestamp to its date', 'a single call is both first and last'],
  tables: [
    {
      name: 'calls',
      meaning: 'Phone calls logged by a small courier company’s switchboard.',
      columns: [
        { name: 'caller_id', type: 'integer', primaryKey: true, meaning: 'The person who placed the call.' },
        { name: 'recipient_id', type: 'integer', primaryKey: true, meaning: 'The person who answered the call.' },
        { name: 'call_time', type: 'timestamp', primaryKey: true, meaning: 'When the call started.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'On 3 May user 1 talks first and last with user 2, and user 3 makes a single call; on 4 May user 4 talks first with 5 and last with 3, and user 5 first with 4 and last with 2.',
      rows: {
        calls: [
          [1, 2, '2024-05-03 08:00:00'],
          [3, 1, '2024-05-03 12:00:00'],
          [2, 1, '2024-05-03 21:00:00'],
          [4, 5, '2024-05-04 09:00:00'],
          [4, 3, '2024-05-04 18:00:00'],
          [5, 2, '2024-05-04 20:00:00'],
        ],
      },
    },
    {
      id: 'received-only',
      name: 'Counted from the receiving end',
      why: 'User 21 only ever receives calls, first and last from user 22, so the calls must be counted from both ends; user 24 calls two different people and does not qualify.',
      rows: {
        calls: [
          [22, 21, '2024-09-30 09:00:00'],
          [23, 21, '2024-09-30 12:00:00'],
          [22, 21, '2024-09-30 17:00:00'],
          [24, 25, '2024-10-01 10:00:00'],
          [24, 26, '2024-10-01 15:00:00'],
        ],
      },
    },
    {
      id: 'midnight-split',
      name: 'Every day ends with someone else',
      why: 'Calls straddle midnight at the end of June. Over the two days together some users start and end with the same person, but on each single day nobody does, so the answer is empty.',
      rows: {
        calls: [
          [7, 8, '2024-06-30 10:00:00'],
          [8, 10, '2024-06-30 15:00:00'],
          [9, 10, '2024-06-30 20:00:00'],
          [9, 7, '2024-06-30 23:50:00'],
          [9, 7, '2024-07-01 00:05:00'],
          [10, 8, '2024-07-01 06:00:00'],
          [10, 9, '2024-07-01 12:00:00'],
          [8, 7, '2024-07-01 22:00:00'],
        ],
      },
    },
  ],
  orderMatters: false,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id'],
      rows: [[1], [2], [3]],
    },
    'received-only': {
      columns: ['user_id'],
      rows: [[21], [22], [23], [25], [26]],
    },
    'midnight-split': {
      columns: ['user_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 2,
      what: 'Opens a derived table that holds one row per call side with that day’s first and last counterpart.',
      why: 'The outer query must filter on window results, which only exist once a lower level has computed them.',
      how: 'In the sample the derived table has 12 rows: every call once for its caller and once for its recipient.',
      alternatives: 'A CTE (WITH per_day AS …) would name this level at the top instead of nesting it.',
      tradeoff: 'Nesting keeps one statement; a CTE reads top to bottom but is no longer a single SELECT.',
      when: 'Any time a WHERE must test the value of a window function.',
    },
    {
      line: 1,
      what: 'Returns every user who had at least one day that started and ended with the same person.',
      why: 'A user can qualify on several days, but must be listed only once.',
      how: 'User 1 qualifies on 3 May through calls with user 2 at 08:00 and 21:00; DISTINCT reports 1 once even if more days qualified.',
      alternatives: 'GROUP BY user_id would collapse the duplicates in the same way.',
      tradeoff: 'DISTINCT reads as “who” rather than “how many”, which is the question.',
      when: 'Whenever per-day results must be reported per user.',
    },
    {
      line: 3,
      what: 'Keeps the user from each row of the both-ways list.',
      why: 'Every row now represents one call seen from one participant, and that participant is the user.',
      how: 'The call 3 → 1 at 12:00 appears once with user 3 and once with user 1.',
      alternatives: 'The partition columns could be selected too, for debugging, without changing the result.',
      tradeoff: 'Selecting only what the outer query needs keeps the intermediate rows narrow.',
      when: 'Middle layers of a query that feed a filter.',
    },
    {
      line: 4,
      what: 'Finds, for each user and calendar day, the other person on that day’s earliest call.',
      why: 'The first call of the day is the one with the smallest call_time in the user’s partition for that date.',
      how: 'User 1 on 3 May has calls at 08:00 (with 2), 12:00 (with 3) and 21:00 (with 2); the earliest gives 2.',
      alternatives: 'A correlated subquery with min(call_time) for the same user and date would find the same call.',
      tradeoff: 'FIRST_VALUE reads each partition once; a subquery per row repeats the search.',
      when: 'Picking a column from the first row of each group.',
    },
    {
      line: 5,
      what: 'Finds, for each user and calendar day, the other person on that day’s latest call.',
      why: 'Ordering the same partition by call_time descending makes the last call come first.',
      how: 'User 1 on 3 May: the latest call is at 21:00, with user 2, so last_other is 2 and matches first_other.',
      alternatives: 'last_value with a frame of “rows between unbounded preceding and unbounded following” gives the same value.',
      tradeoff: 'A descending FIRST_VALUE avoids the default-frame trap of LAST_VALUE.',
      when: 'Picking a column from the last row of each group.',
    },
    {
      line: 6,
      what: 'Opens a derived table that lists every call from both of its ends.',
      why: 'Calls count whether the user made them or received them, so each call is needed once per participant.',
      how: 'The sample’s 6 calls become 12 rows, one for each participant.',
      alternatives: 'Joining calls to a list of users with `user in (caller_id, recipient_id)` gives the same rows.',
      tradeoff: 'UNION ALL is the clearest way to turn two columns into one.',
      when: 'Undirected events stored with a direction.',
    },
    {
      line: 7,
      what: 'Lists each call from the caller’s side: the caller is the user and the recipient is the other person.',
      why: 'This half covers every call a user made.',
      how: 'The call 4 → 5 at 09:00 on 4 May becomes user 4, other 5.',
      alternatives: 'Using the table’s own column names here would need renaming later; naming them now keeps the outer query simple.',
      tradeoff: 'The first branch of UNION ALL fixes the column names of the whole list.',
      when: 'The first branch of a set operation.',
    },
    {
      line: 8,
      what: 'Stacks the second list under the first, keeping every row.',
      why: 'Both halves are needed in full; there is nothing to remove as a duplicate.',
      how: '6 caller-side rows plus 6 recipient-side rows give 12 rows in the sample.',
      alternatives: 'Plain UNION would also work here, because the rows differ, but it sorts to look for duplicates.',
      tradeoff: 'UNION ALL is cheaper and cannot silently drop rows.',
      when: 'Combining lists that cannot overlap or whose duplicates matter.',
    },
    {
      line: 9,
      what: 'Lists each call from the recipient’s side: the recipient is the user and the caller is the other person.',
      why: 'This half covers every call a user received.',
      how: 'The call 4 → 5 at 09:00 on 4 May becomes user 5, other 4.',
      alternatives: 'A LATERAL VALUES list could produce both sides from one scan of calls.',
      tradeoff: 'Two scans of calls are cheap and easy to read.',
      when: 'The mirror branch when stacking two columns into one.',
    },
    {
      line: 10,
      what: 'Names the both-ways list both_sides and closes it.',
      why: 'PostgreSQL requires every derived table to have a name.',
      how: 'The window functions above read their rows from both_sides.',
      alternatives: 'A CTE named both_sides at the top would say the same thing.',
      tradeoff: 'An inline derived table keeps everything in one statement.',
      when: 'Every subquery written in a FROM clause.',
    },
    {
      line: 11,
      what: 'Names the per-user, per-day table per_day and closes it.',
      why: 'A window function’s result cannot be filtered in the same SELECT, so it is computed one level down.',
      how: 'per_day has one row per call side, each carrying that day’s first and last other person.',
      alternatives: 'PostgreSQL has no QUALIFY clause, so a derived table or CTE is the usual way to filter on a window.',
      tradeoff: 'One extra level of nesting is the price of filtering on a window.',
      when: 'Filtering rows by a window function’s value.',
    },
    {
      line: 12,
      what: 'Keeps rows where the day’s first and last calls were with the same person.',
      why: 'That is the condition the question asks about.',
      how: 'User 4 on 4 May: first 5, last 3, dropped. User 3 on 3 May has a single call, so first and last are both user 1, kept.',
      alternatives: 'Grouping by user and day and comparing min and max of first_other and last_other would also work.',
      tradeoff: 'A plain row filter is enough because every row of a day carries the same two values.',
      when: 'Filtering on values computed by window functions.',
    },
    {
      line: 13,
      what: 'Lists the qualifying users by number and ends the statement.',
      why: 'Any order is accepted, but a fixed order makes the answer stable.',
      how: 'The sample answer is users 1, 2 and 3.',
      alternatives: 'Leaving ORDER BY out is allowed because the rows are compared as a set.',
      tradeoff: 'Sorting a few ids costs nothing.',
      when: 'Lists of ids with no required order.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated MIN and MAX instead of windows',
      sql: `select distinct b.user_id
from (
  select caller_id as user_id, recipient_id as other_id, call_time from calls
  union all
  select recipient_id, caller_id, call_time from calls
) b
join calls f on f.call_time = (select min(c.call_time) from calls c
                               where b.user_id in (c.caller_id, c.recipient_id)
                                 and c.call_time::date = b.call_time::date)
            and b.user_id in (f.caller_id, f.recipient_id)
join calls l on l.call_time = (select max(c.call_time) from calls c
                               where b.user_id in (c.caller_id, c.recipient_id)
                                 and c.call_time::date = b.call_time::date)
            and b.user_id in (l.caller_id, l.recipient_id)
where f.caller_id + f.recipient_id = l.caller_id + l.recipient_id
order by b.user_id;`,
      verdict: 'equivalent',
      explanation: 'Finds the day’s first and last call of each user with MIN and MAX subqueries, then compares the other person on each (the sum minus the user is the other person, so equal sums mean the same person).',
      readability: 'Much longer, and the sum trick needs an explanation; shown to prove windows are not the only way.',
      performance: 'Runs two subqueries per row; fine for a few calls, slow for many.',
      prefer: 'The window version; this only where window functions are unavailable.',
    },
    {
      name: 'Counting only calls a user made',
      sql: `select distinct user_id
from (
  select caller_id as user_id,
         first_value(recipient_id) over (partition by caller_id, call_time::date order by call_time) as first_other,
         first_value(recipient_id) over (partition by caller_id, call_time::date order by call_time desc) as last_other
  from calls
) per_day
where first_other = last_other
order by user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'received-only', 'midnight-split'],
      explanation: 'Received calls are ignored, so users who only answered calls vanish and users whose outgoing calls alone look consistent are wrongly included.',
      readability: 'Simpler, because it skips the UNION ALL.',
      performance: 'Half the rows.',
      prefer: 'The reference: the question counts calls made and received.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting the day',
      sql: `select distinct user_id
from (
  select user_id,
         first_value(other_id) over (partition by user_id order by call_time) as first_other,
         first_value(other_id) over (partition by user_id order by call_time desc) as last_other
  from (
    select caller_id as user_id, recipient_id as other_id, call_time from calls
    union all
    select recipient_id, caller_id, call_time from calls
  ) both_sides
) per_day
where first_other = last_other
order by user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'midnight-split'],
      what: 'No error, but first and last are taken over a user’s whole history, not per day.',
      where: 'The PARTITION BY lists only user_id.',
      why: 'Without the date in the partition, user 7’s first call (with 8 on 30 June) and last call (with 8 on 1 July) look like a match.',
      diagnose: 'Users 7, 8 and 9 appear in the midnight-split case, where no single day qualifies, and user 3 (one call on each of two days, with different people) vanishes from the sample.',
      fix: 'Partition by user_id and call_time::date.',
      prevent: 'When a rule says “of some day”, the day belongs in the grouping or partition.',
    },
    {
      name: 'MySQL DATE_FORMAT',
      sql: `select distinct user_id
from (
  select user_id,
         first_value(other_id) over (partition by user_id, date_format(call_time, '%Y-%m-%d') order by call_time) as first_other,
         first_value(other_id) over (partition by user_id, date_format(call_time, '%Y-%m-%d') order by call_time desc) as last_other
  from (
    select caller_id as user_id, recipient_id as other_id, call_time from calls
    union all
    select recipient_id, caller_id, call_time from calls
  ) both_sides
) per_day
where first_other = last_other;`,
      errorPattern: 'function date_format\\(timestamp without time zone, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`date_format(call_time, …)`.',
      why: 'DATE_FORMAT is a MySQL function; PostgreSQL formats with to_char and gets the date with a ::date cast.',
      diagnose: 'An error saying date_format does not exist for a timestamp.',
      fix: 'Use `call_time::date` (or `to_char(call_time, \'YYYY-MM-DD\')`).',
      prevent: 'To group by calendar day in PostgreSQL, cast to date.',
    },
  ],
  experiments: [
    {
      name: 'User 5 calls user 4 back at night',
      hypothesis: 'A late call between 4 and 5 makes both of their 4 May days start and end with each other.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into calls (caller_id, recipient_id, call_time) values (5, 4, '2024-05-04 22:00:00')"],
      why: 'User 4: first 5 at 09:00, last 5 at 22:00. User 5: first 4 at 09:00, last 4 at 22:00.',
      conclusion: 'Only the first and last calls matter; the calls in between (4 → 3, 5 → 2) are ignored.',
      changesResult: true,
    },
    {
      name: 'A call in the middle of the day',
      hypothesis: 'A call from user 1 to user 3 at 15:00 on 3 May does not change user 1’s first or last call.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into calls (caller_id, recipient_id, call_time) values (1, 3, '2024-05-03 15:00:00')"],
      why: 'User 1 still starts with 2 at 08:00 and ends with 2 at 21:00; user 3 now has two calls that day, both with user 1.',
      conclusion: 'Calls between the first and the last never change who qualifies.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A courier company’s dispatch team noticed that some drivers begin and end their working day on the phone with the same coordinator. They want the list of everyone for whom that happened on at least one day.',
    statement: 'Return user_id for every user whose first and last calls on some day were with the same person. Calls count whether the user made them or received them. A user with a single call on a day qualifies, because that call is both first and last. Any order is accepted.',
    objective: 'Turn directed calls into per-participant rows with UNION ALL, then use FIRST_VALUE per user and day to compare the first and last counterpart.',
    assumptions: ['A day is the calendar date of call_time.', 'A user never has two calls starting at the same instant, so the first and last calls are unique.', 'A single call on a day is both the first and the last.'],
    intuition: 'Look at each person’s day as a list of conversations in time order. If the name at the top and the name at the bottom are the same, that person qualifies.',
    construction: ['Stack calls as (caller, recipient) and (recipient, caller) with UNION ALL.', 'Partition by user and date; take the other person of the earliest and of the latest call.', 'Keep rows where they match.', 'Return each user once.'],
    processing: 'FROM calls twice → UNION ALL → window partitions per user and day → FIRST_VALUE asc and desc → outer WHERE first = last → SELECT DISTINCT → ORDER BY.',
    complexity: 'Two scans of calls and one sort per window: about O(n log n) for n calls.',
    mistakes: ['Counting only the calls a user made.', 'Partitioning by user without the day.', 'Using LAST_VALUE with its default frame, which stops at the current row.', 'Expecting a user with one call a day to be excluded.'],
    hints: ['How can one call appear for both of its participants?', 'What should the window be partitioned by?', 'Who is first and last when there is only one call?'],
    edgeCases: ['A single call on a day: qualifies.', 'Calls either side of midnight belong to different days.', 'A user who only receives calls.', 'No qualifying day: empty.'],
    postgresNotes: ['MySQL’s DATE(call_time) or DATE_FORMAT become call_time::date (or to_char) in PostgreSQL.', 'FIRST_VALUE and UNION ALL behave the same in PostgreSQL and MySQL 8.', 'PostgreSQL requires an alias on every derived table.'],
    practice: 'Return, for each qualifying user, the dates on which their first and last calls were with the same person.',
  },
};
