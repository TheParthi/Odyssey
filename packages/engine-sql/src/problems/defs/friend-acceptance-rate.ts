import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select round(coalesce(
         (select count(distinct (requester_id, accepter_id)) from request_accepted)::numeric
         / nullif((select count(distinct (sender_id, send_to_id)) from friend_request), 0),
       0), 2) as accept_rate;`;

export const friendAcceptanceRate: SqlProblemDef = {
  id: 'friend-acceptance-rate',
  title: 'Overall friend-request acceptance rate',
  catalogueIds: ['lc597'],
  interpreted: false,
  area: 9,
  concepts: ['scalar subqueries in the SELECT list', 'COUNT(DISTINCT) over a pair of columns', 'NULLIF to avoid dividing by zero', 'COALESCE and ROUND on numeric'],
  tables: [
    {
      name: 'friend_request',
      meaning: 'Friend requests sent on a neighbourhood community app. The same request can be logged more than once if the sender taps twice.',
      columns: [
        { name: 'sender_id', type: 'integer', meaning: 'The user who sent the request.' },
        { name: 'send_to_id', type: 'integer', meaning: 'The user the request was sent to.' },
        { name: 'request_date', type: 'date', meaning: 'The day the request was sent.' },
      ],
    },
    {
      name: 'request_accepted',
      meaning: 'Accepted friendships. An acceptance can be logged more than once, and can come from a request the log above never captured.',
      columns: [
        { name: 'requester_id', type: 'integer', meaning: 'The user who had asked to be friends.' },
        { name: 'accepter_id', type: 'integer', meaning: 'The user who accepted.' },
        { name: 'accept_date', type: 'date', meaning: 'The day the request was accepted.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Six distinct requests (one logged twice) and four distinct acceptances (one logged twice): 4 / 6 = 0.67 once duplicates are counted only once.',
      rows: {
        friend_request: [
          [21, 34, '2025-02-03'],
          [21, 47, '2025-02-03'],
          [34, 47, '2025-02-04'],
          [52, 21, '2025-02-06'],
          [52, 21, '2025-02-06'],
          [47, 60, '2025-02-08'],
          [60, 34, '2025-02-09'],
        ],
        request_accepted: [
          [21, 34, '2025-02-04'],
          [34, 47, '2025-02-05'],
          [52, 21, '2025-02-07'],
          [52, 21, '2025-02-08'],
          [47, 60, '2025-02-10'],
        ],
      },
    },
    {
      id: 'unlogged-acceptance',
      name: 'An acceptance with no logged request',
      why: 'Seven distinct requests and two distinct acceptances, one of which has no matching request; it still counts, giving 2 / 7 = 0.2857, rounded to 0.29.',
      rows: {
        friend_request: [
          [5, 6, '2025-06-29'],
          [5, 7, '2025-06-30'],
          [6, 8, '2025-06-30'],
          [7, 9, '2025-07-01'],
          [8, 9, '2025-07-01'],
          [9, 5, '2025-07-02'],
          [6, 7, '2025-07-03'],
        ],
        request_accepted: [
          [5, 6, '2025-07-01'],
          [5, 6, '2025-07-02'],
          [3, 4, '2025-07-02'],
        ],
      },
    },
    {
      id: 'acceptances-only',
      name: 'Acceptances but no requests',
      why: 'The request log is empty while two acceptances exist; with no requests the rule says the rate is 0.00, not a division by zero.',
      rows: {
        friend_request: [],
        request_accepted: [
          [11, 12, '2025-09-01'],
          [13, 14, '2025-09-02'],
        ],
      },
    },
    {
      id: 'nothing-logged',
      name: 'Nothing logged at all',
      why: 'Both tables are empty on launch day; the answer is still exactly one row, 0.00.',
      rows: { friend_request: [], request_accepted: [] },
    },
  ],
  fixedRows: 1,
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['accept_rate'],
      rows: [['0.67']],
    },
    'unlogged-acceptance': {
      columns: ['accept_rate'],
      rows: [['0.29']],
    },
    'acceptances-only': {
      columns: ['accept_rate'],
      rows: [['0.00']],
    },
    'nothing-logged': {
      columns: ['accept_rate'],
      rows: [['0.00']],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Opens a single-row SELECT that rounds the final rate and falls back to 0 when it is NULL.',
      why: 'The answer is one number with two decimals, and 0.00 when there were no requests.',
      how: 'In the sample the inner division gives 0.6666…, which ROUND turns into 0.67.',
      alternatives: 'A CASE WHEN on the request count could return 0 directly instead of COALESCE.',
      tradeoff: 'COALESCE plus NULLIF is short; CASE spells the zero rule out more explicitly.',
      when: 'Any ratio whose denominator can be zero.',
    },
    {
      line: 2,
      what: 'Counts distinct (requester, accepter) pairs and makes the count numeric.',
      why: 'Repeated acceptances count once, and the cast stops integer division from dropping the fraction.',
      how: 'The sample has five acceptance rows but (52, 21) is logged twice, so 4 distinct pairs.',
      alternatives: 'select count(*) from (select distinct requester_id, accepter_id …) gives the same count.',
      tradeoff: 'A row value inside COUNT(DISTINCT) is compact; the derived table is more portable.',
      when: 'Counting unique combinations of two or more columns.',
    },
    {
      line: 3,
      what: 'Divides by the number of distinct (sender, receiver) pairs, or by NULL if there are none.',
      why: 'Duplicated requests count once, and NULLIF turns a zero count into NULL so nothing divides by zero.',
      how: 'Seven request rows with (52, 21) twice give 6 distinct pairs; 4 / 6 = 0.666…',
      alternatives: 'A CASE that tests the count before dividing avoids NULLIF.',
      tradeoff: 'NULLIF keeps the expression on one line; the price is a NULL that must be caught.',
      when: 'Whenever a denominator comes from a count that might be 0.',
    },
    {
      line: 4,
      what: 'Supplies 0 as the fallback, rounds to two decimals and names the column accept_rate.',
      why: 'The question asks for 0.00 when there are no requests and for two decimal places.',
      how: 'In the acceptances-only case the division is NULL, COALESCE gives 0 and ROUND shows 0.00.',
      alternatives: 'Rounding inside the COALESCE gives the same result: round(x, 2) of NULL stays NULL.',
      tradeoff: 'Rounding last guarantees the 0 fallback is also shown with two decimals.',
      when: 'Presenting a final rate to people.',
    },
  ],
  alternatives: [
    {
      name: 'Distinct pairs counted from derived tables',
      sql: `select round(coalesce(
         (select count(*) from (select distinct requester_id, accepter_id from request_accepted) a)::numeric
         / nullif((select count(*) from (select distinct sender_id, send_to_id from friend_request) r), 0),
       0), 2) as accept_rate;`,
      verdict: 'equivalent',
      explanation: 'SELECT DISTINCT removes duplicate pairs first, and count(*) counts what is left; the arithmetic is unchanged.',
      readability: 'Longer, but every step is ordinary SQL found in every database.',
      performance: 'The same de-duplication work.',
      prefer: 'This when porting; the reference for brevity in PostgreSQL.',
    },
    {
      name: 'Counting rows instead of distinct pairs',
      sql: `select round(coalesce(
         (select count(*) from request_accepted)::numeric
         / nullif((select count(*) from friend_request), 0),
       0), 2) as accept_rate;`,
      verdict: 'differs',
      differsOn: ['sample', 'unlogged-acceptance'],
      explanation: 'Duplicate log rows are counted as extra requests and acceptances, so the sample shows 5 / 7 = 0.71 and the second case 3 / 7 = 0.43.',
      readability: 'Simpler and wrong whenever logs repeat.',
      performance: 'Skips de-duplication.',
      prefer: 'The reference: the rule says duplicates count once.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `select round(coalesce(
         (select count(distinct (requester_id, accepter_id)) from request_accepted)
         / nullif((select count(distinct (sender_id, send_to_id)) from friend_request), 0),
       0)::numeric, 2) as accept_rate;`,
      errorPattern: null,
      differsOn: ['sample', 'unlogged-acceptance'],
      what: 'No error; the rate comes out as 0.00.',
      where: 'Dividing one bigint count by another.',
      why: 'PostgreSQL drops the fraction when both sides are integers: 4 / 6 is 0.',
      diagnose: 'A rate that is always 0.00 or 1.00.',
      fix: 'Cast the numerator to numeric before dividing.',
      prevent: 'Whenever you divide counts, make one side numeric.',
    },
    {
      name: 'MySQL multi-column COUNT(DISTINCT)',
      sql: `select round(ifnull(
         (select count(distinct requester_id, accepter_id) from request_accepted)
         / (select count(distinct sender_id, send_to_id) from friend_request),
       0), 2) as accept_rate;`,
      errorPattern: 'function count\\(integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'count(distinct requester_id, accepter_id).',
      why: 'MySQL lets COUNT(DISTINCT) take several columns; PostgreSQL’s COUNT takes one argument, so the pair must be a row value (a, b). IFNULL would fail next.',
      diagnose: 'An error naming count(integer, integer).',
      fix: 'Write count(distinct (requester_id, accepter_id)) and use COALESCE for IFNULL.',
      prevent: 'Wrap several columns in parentheses to count distinct combinations in PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'Remove the duplicated request',
      hypothesis: 'Deleting one of the two (52, 21) request rows does not change the rate, because it was counted once anyway.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["delete from friend_request where ctid = (select min(ctid) from friend_request where sender_id = 52 and send_to_id = 21)"],
      why: 'Six distinct pairs remain six distinct pairs.',
      conclusion: 'COUNT(DISTINCT) makes the rate immune to duplicated log rows.',
      changesResult: false,
    },
    {
      name: 'Log an acceptance with no request',
      hypothesis: 'An acceptance of (60, 21), never requested in the log, still counts, raising the rate to 5 / 6 = 0.83.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into request_accepted (requester_id, accepter_id, accept_date) values (60, 21, '2025-02-11')"],
      why: 'The numerator counts every distinct accepted pair; it is not joined to the requests.',
      conclusion: 'The two counts are independent, as the rule requires, so the rate can even exceed 1.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A neighbourhood community app wants a single health number for its friend feature: how many requests end up accepted, overall.',
    statement: 'Return accept_rate: the number of distinct accepted (requester, accepter) pairs divided by the number of distinct requested (sender, receiver) pairs, rounded to 2 decimals. Count acceptances even if their request is not logged. With no requests the rate is 0.00.',
    objective: 'Combine two independent scalar subqueries into one ratio, de-duplicating pairs and guarding against division by zero.',
    assumptions: ['Duplicates are rows with the same pair; the dates do not make a pair different.', 'An acceptance pair is counted whether or not a matching request is logged.', 'Rounding is to two decimal places, half away from zero.'],
    intuition: 'Count unique acceptances, count unique requests, divide, and handle the “no requests” case separately.',
    construction: ['Count distinct (requester_id, accepter_id).', 'Count distinct (sender_id, send_to_id).', 'Cast and divide, with NULLIF on the denominator.', 'COALESCE to 0 and ROUND to 2.'],
    processing: 'Each scalar subquery runs its own FROM and aggregate; the outer SELECT has no FROM and evaluates the arithmetic once.',
    complexity: 'Each table is scanned once and de-duplicated, O(r log r + a log a).',
    mistakes: ['Integer division of two counts.', 'Counting rows instead of distinct pairs.', 'Joining acceptances to requests, which drops unlogged acceptances.', 'Dividing by zero when there are no requests.'],
    hints: ['How does PostgreSQL count distinct combinations of two columns?', 'What should happen when the request count is 0?'],
    edgeCases: ['Duplicated requests and acceptances.', 'An acceptance with no request.', 'No requests: 0.00.', 'Both tables empty: 0.00.'],
    postgresNotes: ['MySQL IFNULL / IF become COALESCE / CASE in PostgreSQL.', 'PostgreSQL integer / integer truncates (4 / 6 = 0); MySQL returns a decimal. Cast to numeric before dividing.', 'PostgreSQL ROUND(x, n) needs a numeric argument.', 'MySQL COUNT(DISTINCT a, b) becomes COUNT(DISTINCT (a, b)) in PostgreSQL.'],
    practice: 'Report the acceptance rate per request month instead of overall.',
  },
};
