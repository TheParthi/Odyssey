import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct c1.user_id
from confirmations c1
join confirmations c2 on c2.user_id = c1.user_id
  and c2.time_stamp > c1.time_stamp
  and c2.time_stamp <= c1.time_stamp + interval '24 hours'
order by c1.user_id;`;

export const rapidConfirmationRequests: SqlProblemDef = {
  id: 'rapid-confirmation-requests',
  title: 'Users who asked for two codes within 24 hours',
  catalogueIds: ['lc1939'],
  interpreted: false,
  area: 11,
  concepts: ['self-join pairing two rows of the same user', 'timestamp plus an interval', 'an inclusive 24-hour boundary', 'DISTINCT to report each user once'],
  tables: [
    {
      name: 'signups',
      meaning: 'People who created an account on a bus-ticket booking app.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The account number given at sign-up.' },
        { name: 'time_stamp', type: 'timestamp', meaning: 'The moment the account was created.' },
      ],
    },
    {
      name: 'confirmations',
      meaning: 'Every one-time login code a user asked the app to send, and what happened to it.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, references: 'signups.user_id', meaning: 'The account that asked for the code.' },
        { name: 'time_stamp', type: 'timestamp', primaryKey: true, meaning: 'The moment the code was requested.' },
        { name: 'action', type: 'text', meaning: "'confirmed' if the user typed the code in, 'timeout' if it expired unused." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 11 asks twice three hours apart, user 13 misses with its first gap (30 hours) but qualifies with its second (16.5 hours), user 12 waits 40 hours, user 14 asks once and user 15 never asks.',
      rows: {
        signups: [
          [11, '2024-08-01 07:10:00'],
          [12, '2024-08-01 09:45:00'],
          [13, '2024-08-02 18:00:00'],
          [14, '2024-08-03 11:20:00'],
          [15, '2024-08-04 22:05:00'],
        ],
        confirmations: [
          [11, '2024-08-05 08:00:00', 'timeout'],
          [11, '2024-08-05 11:00:00', 'timeout'],
          [12, '2024-08-05 06:00:00', 'confirmed'],
          [12, '2024-08-06 22:00:00', 'confirmed'],
          [13, '2024-08-06 09:00:00', 'confirmed'],
          [13, '2024-08-07 15:00:00', 'timeout'],
          [13, '2024-08-08 07:30:00', 'confirmed'],
          [14, '2024-08-06 13:15:00', 'confirmed'],
        ],
      },
    },
    {
      id: 'exactly-24-hours',
      name: 'On the 24-hour line',
      why: 'User 21 is exactly 24:00:00 apart and counts; user 22 is one second over and does not; user 23 crosses a month end inside 9 hours; user 24 is on consecutive dates but 24h10m apart.',
      rows: {
        signups: [
          [21, '2024-01-20 10:00:00'],
          [22, '2024-01-20 10:30:00'],
          [23, '2024-01-25 16:00:00'],
          [24, '2024-02-10 08:00:00'],
        ],
        confirmations: [
          [21, '2024-01-29 14:00:00', 'timeout'],
          [21, '2024-01-30 14:00:00', 'confirmed'],
          [22, '2024-01-29 14:00:00', 'timeout'],
          [22, '2024-01-30 14:00:01', 'confirmed'],
          [23, '2024-01-31 23:30:00', 'timeout'],
          [23, '2024-02-01 08:00:00', 'confirmed'],
          [24, '2024-02-28 00:10:00', 'confirmed'],
          [24, '2024-02-29 00:20:00', 'confirmed'],
        ],
      },
    },
    {
      id: 'no-quick-repeats',
      name: 'Nobody asks twice in a day',
      why: 'Every repeat request comes more than a day after the previous one, so no user qualifies and the answer is empty.',
      rows: {
        signups: [
          [31, '2024-03-01 12:00:00'],
          [32, '2024-03-02 12:00:00'],
        ],
        confirmations: [
          [31, '2024-03-03 09:00:00', 'confirmed'],
          [31, '2024-03-05 09:00:00', 'timeout'],
          [32, '2024-03-04 20:00:00', 'confirmed'],
          [32, '2024-03-06 21:00:00', 'confirmed'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id'],
      rows: [[11], [13]],
    },
    'exactly-24-hours': {
      columns: ['user_id'],
      rows: [[21], [23]],
    },
    'no-quick-repeats': {
      columns: ['user_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of every user who has at least one qualifying pair of requests.',
      why: 'A user with several close pairs would otherwise be listed once per pair, and the answer wants each user once.',
      how: 'User 13 has exactly one qualifying pair (07 Aug 15:00 and 08 Aug 07:30), user 11 has one; DISTINCT keeps 11 and 13 once each.',
      alternatives: 'GROUP BY c1.user_id gives the same single row per user, and EXISTS on signups avoids duplicates altogether.',
      tradeoff: 'DISTINCT is shortest; EXISTS stops at the first matching pair, which matters only on very large tables.',
      when: 'Whenever a join can match a row several times but you only want to know whether it matched at all.',
    },
    {
      line: 2,
      what: 'Reads every code request, naming this copy c1 for the earlier request of a pair.',
      why: 'A pair of requests needs two rows of the same table side by side, so the table is read twice.',
      how: 'The sample has eight requests; each one gets the chance to be the earlier half of a pair.',
      alternatives: 'A window function, LAG or LEAD, can put the neighbouring request on the same row without a second copy.',
      tradeoff: 'The self-join is easy to draw and explain; LEAD reads the table once but needs a derived table to filter on.',
      when: 'Comparing two events of the same person, such as two logins, two orders or two requests.',
    },
    {
      line: 3,
      what: 'Joins a second copy, c2, holding the later request of the same user.',
      why: 'Only requests by one and the same user may be compared with each other.',
      how: 'User 12’s request at 06:00 on 5 Aug meets user 12’s own request at 22:00 on 6 Aug, never another user’s.',
      alternatives: 'Joining on signups first adds nothing, because confirmations already carries the user number.',
      tradeoff: 'Matching on user_id keeps the pairs few: n requests of one user give at most n·(n−1)/2 ordered pairs.',
      when: 'Any self-join where rows are only comparable within one owner, customer or device.',
    },
    {
      line: 4,
      what: 'Keeps only pairs where the second request is strictly later than the first.',
      why: 'Without it every request pairs with itself, zero seconds apart, and every user with one request would qualify.',
      how: 'User 14’s single request at 13:15 would match itself; the strict > removes that pair, so 14 is not reported.',
      alternatives: 'c2.time_stamp <> c1.time_stamp also removes the self-pair but keeps each pair twice, in both orders.',
      tradeoff: 'Strict ordering halves the pairs and still finds every close pair once, because either order describes it.',
      when: 'Self-joins that must not pair a row with itself and should see each unordered pair once.',
    },
    {
      line: 5,
      what: 'Keeps pairs whose second request is at most 24 hours after the first, including exactly 24 hours.',
      why: 'The rule counts two requests within a day of each other, and a gap of exactly 24 hours still counts.',
      how: 'User 11: 11:00 ≤ 08:00 + 24h, kept. User 12: 22:00 on 6 Aug is later than 06:00 on 6 Aug, so the 40-hour pair is dropped.',
      alternatives: "c2.time_stamp - c1.time_stamp <= interval '1 day' says the same thing as a difference of timestamps.",
      tradeoff: 'Adding the interval to c1 leaves c2.time_stamp bare, so an index on time_stamp could still be used.',
      when: 'Any “within N hours/days” rule between two timestamps; check whether the edge is inclusive.',
    },
    {
      line: 6,
      what: 'Lists the qualifying users by number and ends the statement.',
      why: 'Any order is accepted, but a fixed order makes the result easy to compare between runs.',
      how: 'The sample answer, users 11 and 13, comes out in that order.',
      alternatives: 'Leaving ORDER BY out is allowed here, because the checker compares the rows as a set.',
      tradeoff: 'Sorting a handful of user numbers costs nothing and makes the output stable.',
      when: 'Lists of ids where the question says the order does not matter.',
    },
  ],
  alternatives: [
    {
      name: 'LEAD over each user’s requests',
      sql: `select distinct user_id
from (
  select user_id, time_stamp,
         lead(time_stamp) over (partition by user_id order by time_stamp) as next_request
  from confirmations
) t
where next_request <= time_stamp + interval '24 hours'
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'The closest pair of requests is always two neighbours in time, so checking each request against the next one finds every qualifying user.',
      readability: 'Reads naturally as “the next request came within a day”, but needs a derived table because a window cannot be filtered in WHERE directly.',
      performance: 'One sort per user and no join; better than the self-join when a user has many requests.',
      prefer: 'LEAD on big tables; the self-join when teaching or when the trace must be drawn.',
    },
    {
      name: 'Strictly under 24 hours',
      sql: `select distinct c1.user_id
from confirmations c1
join confirmations c2 on c2.user_id = c1.user_id
  and c2.time_stamp > c1.time_stamp
  and c2.time_stamp < c1.time_stamp + interval '24 hours'
order by c1.user_id;`,
      verdict: 'differs',
      differsOn: ['exactly-24-hours'],
      explanation: 'Using < loses user 21, whose two requests are exactly 24:00:00 apart; the rule says exactly 24 hours counts.',
      readability: 'Looks identical except for one character, which is why boundary cases need their own test data.',
      performance: 'The same.',
      prefer: 'The reference, with <=, because the boundary is inclusive.',
    },
  ],
  debugging: [
    {
      name: 'Comparing calendar dates',
      sql: `select distinct c1.user_id
from confirmations c1
join confirmations c2 on c2.user_id = c1.user_id
  and c2.time_stamp > c1.time_stamp
  and c2.time_stamp::date - c1.time_stamp::date <= 1
order by c1.user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'exactly-24-hours'],
      what: 'No error, but users whose requests are on neighbouring dates qualify even when they are more than 24 hours apart.',
      where: '`c2.time_stamp::date - c1.time_stamp::date <= 1` throws the time of day away.',
      why: 'Date subtraction counts calendar days: 06:00 on 5 Aug and 22:00 on 6 Aug are one date apart but 40 hours apart.',
      diagnose: 'User 12 (40 hours) and users 22 and 24 (just over 24 hours) appear in the answer.',
      fix: "Compare full timestamps: `c2.time_stamp <= c1.time_stamp + interval '24 hours'`.",
      prevent: 'When the rule is in hours, never cast to date before comparing.',
    },
    {
      name: 'MySQL TIMESTAMPDIFF',
      sql: `select distinct c1.user_id
from confirmations c1
join confirmations c2 on c2.user_id = c1.user_id
  and c2.time_stamp > c1.time_stamp
  and timestampdiff(second, c1.time_stamp, c2.time_stamp) <= 86400;`,
      errorPattern: 'column "second" does not exist',
      what: 'PostgreSQL refuses the statement before running it.',
      where: '`timestampdiff(second, …)`.',
      why: 'TIMESTAMPDIFF is MySQL only; PostgreSQL reads the bare word second as a column name and finds no such column.',
      diagnose: 'An error that names a column you never meant to use, “second”.',
      fix: "Subtract the timestamps, or add an interval: `c2.time_stamp <= c1.time_stamp + interval '24 hours'`.",
      prevent: 'In PostgreSQL, timestamp arithmetic is done with - and + interval, not with DIFF functions.',
    },
    {
      name: 'Forgetting that a row pairs with itself',
      sql: `select distinct c1.user_id
from confirmations c1
join confirmations c2 on c2.user_id = c1.user_id
  and c2.time_stamp <= c1.time_stamp + interval '24 hours'
order by c1.user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'exactly-24-hours', 'no-quick-repeats'],
      what: 'No error, but every user who ever asked for a code is reported.',
      where: 'The join has no condition that keeps the two requests different.',
      why: 'Each request is zero seconds away from itself, which is within 24 hours.',
      diagnose: 'User 14, who asked only once, appears in the answer.',
      fix: 'Add `c2.time_stamp > c1.time_stamp` so a pair needs two different requests.',
      prevent: 'In every self-join ask: can a row match itself, and should it?',
    },
  ],
  experiments: [
    {
      name: 'User 14 asks again ten hours later',
      hypothesis: 'A second request inside a day makes user 14 qualify.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into confirmations (user_id, time_stamp, action) values (14, '2024-08-06 23:15:00', 'timeout')"],
      why: '23:15 is ten hours after 13:15 on the same day, so the pair is within 24 hours.',
      conclusion: 'Users enter the answer as soon as two of their requests are close enough; the outcome of the codes plays no part.',
      changesResult: true,
    },
    {
      name: 'Widen the window to 48 hours',
      hypothesis: 'User 12’s requests, 40 hours apart, start to count.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select distinct c1.user_id
from confirmations c1
join confirmations c2 on c2.user_id = c1.user_id
  and c2.time_stamp > c1.time_stamp
  and c2.time_stamp <= c1.time_stamp + interval '48 hours'
order by c1.user_id;`,
      why: '06:00 on 5 Aug plus 48 hours is 06:00 on 7 Aug, which is after 22:00 on 6 Aug.',
      conclusion: 'The interval is the only thing that sets the window; the rest of the query does not change.',
      changesResult: true,
    },
    {
      name: 'Only confirmed codes',
      hypothesis: 'Requiring both requests to be confirmed would drop user 11, whose codes both timed out — showing why action must be ignored.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select distinct c1.user_id
from confirmations c1
join confirmations c2 on c2.user_id = c1.user_id
  and c2.time_stamp > c1.time_stamp
  and c2.time_stamp <= c1.time_stamp + interval '24 hours'
where c1.action = 'confirmed' and c2.action = 'confirmed'
order by c1.user_id;`,
      why: 'User 11’s requests at 08:00 and 11:00 both timed out, and user 13’s close pair mixes a timeout with a confirmation.',
      conclusion: 'The question counts requests, not successes, so filtering on action gives a different, wrong answer.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bus-ticket booking app sends one-time login codes. Security wants to see which users ask for codes in quick succession, a sign of trouble logging in or of someone trying to guess codes.',
    statement: 'Return user_id for every user who requested two confirmation codes within 24 hours of each other. Two requests exactly 24 hours apart count. Whether the code was confirmed or timed out does not matter. Any order is accepted.',
    objective: 'Pair two rows of the same user with a self-join and compare their timestamps with an inclusive interval.',
    assumptions: ['The two requests do not have to be neighbours; any two requests of the user within 24 hours qualify (the closest pair is always a neighbouring one anyway).', 'A user cannot request two codes at the same instant, because (user_id, time_stamp) is the key.', 'The action column is ignored.'],
    intuition: 'Put every request next to every later request of the same user and ask whether the later one came no more than 24 hours after the earlier one. One such pair is enough.',
    construction: ['Read confirmations twice, as c1 and c2.', 'Join on the same user_id.', 'Keep pairs where c2 is strictly later than c1.', 'Keep pairs where c2 is at most c1 + 24 hours.', 'Return each matching user once with DISTINCT.'],
    processing: 'FROM confirmations c1 → JOIN c2 on same user, later, within 24h → SELECT DISTINCT user_id → ORDER BY user_id.',
    complexity: 'The self-join compares each request with the other requests of the same user: about O(Σ k²) for k requests per user, or O(n log n) with LEAD.',
    mistakes: ['Letting a request pair with itself, which reports every user.', 'Using < and losing the exact 24-hour pair.', 'Comparing calendar dates instead of timestamps.', 'Filtering on action.'],
    hints: ['How far apart in time is a request from itself?', 'Is 24:00:00 “within 24 hours” here?', "What does timestamp + interval '24 hours' give?"],
    edgeCases: ['Exactly 24 hours apart: counts.', 'One second over 24 hours: does not count.', 'Requests either side of a month end.', 'A user with a single request.', 'A signed-up user with no requests.'],
    postgresNotes: ['MySQL’s TIMESTAMPDIFF(SECOND, a, b) becomes b - a, or a comparison with a + interval, in PostgreSQL.', 'MySQL’s DATEDIFF counts dates; in PostgreSQL date subtraction does the same, and both lose the time of day.', 'The MySQL ENUM column action becomes text here; a CHECK constraint or a PostgreSQL enum type could restrict its values.'],
    practice: 'Change the query to return, for each qualifying user, the shortest gap between two of their requests.',
  },
};
