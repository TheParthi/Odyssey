import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct a.account_id
from log_info a
join log_info b on b.account_id = a.account_id
               and b.ip_address <> a.ip_address
               and a.login <= b.logout
               and b.login <= a.logout
order by a.account_id;`;

export const overlappingLogins: SqlProblemDef = {
  id: 'overlapping-logins',
  title: 'Accounts to suspend for simultaneous logins',
  catalogueIds: ['tuf90'],
  interpreted: true,
  area: 12,
  concepts: ['self-join with several conditions', 'interval overlap test', 'touching intervals', 'DISTINCT after a self-join'],
  tables: [
    {
      name: 'log_info',
      meaning: 'One row per session of a streaming account during one day: from which IP address, when it logged in and when it logged out.',
      columns: [
        { name: 'session_id', type: 'integer', primaryKey: true, meaning: 'The session.' },
        { name: 'account_id', type: 'integer', meaning: 'The account.' },
        { name: 'ip_address', type: 'integer', meaning: 'The network address, as a number.' },
        { name: 'login', type: 'time', meaning: 'Login time that day.' },
        { name: 'logout', type: 'time', meaning: 'Logout time; never before login.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Account 1 is online from two addresses at once; account 4 uses two addresses but one after the other; account 7 is online twice from the same address.',
      rows: {
        log_info: [
          [1, 1, 1, '09:00', '11:00'],
          [2, 1, 2, '10:30', '12:00'],
          [3, 4, 3, '08:00', '09:00'],
          [4, 4, 4, '13:00', '14:00'],
          [5, 7, 5, '09:00', '12:00'],
          [6, 7, 5, '10:00', '11:00'],
        ],
      },
    },
    {
      id: 'touching',
      name: 'One logs in as the other logs out',
      why: 'Account 2’s sessions meet at exactly 10:00; both are online at that instant, so it counts as an overlap.',
      rows: {
        log_info: [
          [1, 2, 10, '08:00', '10:00'],
          [2, 2, 11, '10:00', '11:30'],
        ],
      },
    },
    {
      id: 'clean',
      name: 'Nobody overlaps',
      why: 'Every account uses one address or uses its addresses at different times, so nobody is suspended: an empty result.',
      rows: {
        log_info: [
          [1, 3, 20, '07:00', '08:00'],
          [2, 3, 21, '09:00', '10:00'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['account_id'],
      rows: [[1]],
    },
    touching: {
      columns: ['account_id'],
      rows: [[2]],
    },
    clean: {
      columns: ['account_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each account to suspend, once.',
      why: 'An account with several overlapping pairs must appear only once.',
      how: 'Every overlapping pair is found twice — (a, b) and (b, a) — so DISTINCT is needed.',
      alternatives: '`group by a.account_id` removes the repeats as well.',
      tradeoff: 'DISTINCT says “no repeats” directly.',
      when: 'Reporting entities found through a pairwise test.',
    },
    {
      line: 2,
      what: 'Reads every session as the first of a pair, under the alias a.',
      why: 'Each session is compared with the account’s other sessions.',
      how: 'Six sessions in the sample.',
      alternatives: 'No other table: the pairs come from this one.',
      tradeoff: 'A self-join forms pairs of rows.',
      when: 'Pairwise comparisons within an entity.',
    },
    {
      line: 3,
      what: 'Pairs it with sessions of the same account.',
      why: 'Only one account’s own sessions can conflict.',
      how: 'Account 1’s two sessions pair with each other (and each with itself, which the next line removes).',
      alternatives: 'Join on account first, filter the rest in WHERE — same result for an inner join.',
      tradeoff: 'Keeping all conditions in ON reads as one definition of “a conflicting pair”.',
      when: 'Restricting a self-join to one group.',
    },
    {
      line: 4,
      what: 'Requires the other session to come from a different address.',
      why: 'Two sessions from the same address are one device or household, allowed here.',
      how: 'This also removes each session’s pairing with itself. Account 7 has two sessions from address 5, so it never passes.',
      alternatives: '`b.session_id <> a.session_id` would exclude only self-pairs and flag account 7 too.',
      tradeoff: 'The rule is about addresses, so test addresses.',
      when: 'Rules that compare an attribute between two rows.',
    },
    {
      line: 5,
      what: 'First half of the overlap test: a starts no later than b ends.',
      why: 'Two time ranges overlap when each starts before (or as) the other ends.',
      how: 'Values of type time compare in clock order. For account 1: 09:00 ≤ 12:00.',
      alternatives: 'Listing the shapes of overlap (a inside b, b inside a, …) takes four conditions and misses edge cases.',
      tradeoff: 'Two comparisons cover every way two ranges can overlap.',
      when: 'Any test whether two intervals intersect.',
    },
    {
      line: 6,
      what: 'Second half: b starts no later than a ends.',
      why: 'Together with the line above, it is exactly “the ranges share at least one instant”.',
      how: 'For account 1: 10:30 ≤ 11:00, so they overlap. For account 4: 13:00 ≤ 09:00 is FALSE, so they do not. Using ≤ (not <) counts sessions that touch at one instant.',
      alternatives: '`<` instead of `<=` would let a session start exactly when another ends.',
      tradeoff: 'Whether touching counts is a business rule; this problem says it does.',
      when: 'Closed intervals, where both ends are included.',
    },
    {
      line: 7,
      what: 'Sorts by account, for readability only, and ends the statement.',
      why: 'A stable order makes the list easy to check by eye. The checker does not compare row order on this problem: the same rows in any order pass.',
      how: 'Applied after DISTINCT has removed repeats.',
      alternatives: 'Return the conflicting addresses too, for investigation.',
      tradeoff: 'The question asks only for accounts.',
      when: 'Lists of accounts for follow-up.',
    },
  ],
  alternatives: [
    {
      name: 'Strict overlap',
      sql: `select distinct a.account_id
from log_info a
join log_info b on b.account_id = a.account_id
               and b.ip_address <> a.ip_address
               and a.login < b.logout
               and b.login < a.logout
order by a.account_id;`,
      verdict: 'differs',
      differsOn: ['touching'],
      explanation: 'Does not count sessions that only touch at one instant, so account 2 is not suspended.',
      readability: 'One character per comparison.',
      performance: 'Same.',
      prefer: 'The reference, as the problem counts touching sessions.',
    },
    {
      name: 'Each pair once',
      sql: `select distinct a.account_id
from log_info a
join log_info b on b.account_id = a.account_id
               and b.session_id > a.session_id
               and b.ip_address <> a.ip_address
               and a.login <= b.logout
               and b.login <= a.logout
order by a.account_id;`,
      verdict: 'equivalent',
      explanation: '`b.session_id > a.session_id` forms each pair once instead of twice; DISTINCT still guards accounts with several pairs.',
      readability: 'One more condition.',
      performance: 'Half the pairs.',
      prefer: 'This on large logs.',
    },
  ],
  debugging: [
    {
      name: 'Comparing a time with a number',
      sql: `select a.account_id
from log_info a
where a.login > 9;`,
      errorPattern: 'operator does not exist: time without time zone > integer',
      what: 'PostgreSQL refuses the statement.',
      where: '`a.login > 9`.',
      why: 'A time is not a number of hours.',
      diagnose: 'The message names both types.',
      fix: '`a.login > time \'09:00\'`.',
      prevent: 'Compare times with time literals.',
    },
    {
      name: 'Same address allowed through',
      sql: `select distinct a.account_id
from log_info a
join log_info b on b.account_id = a.account_id
               and b.session_id <> a.session_id
               and a.login <= b.logout
               and b.login <= a.logout
order by a.account_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; account 7 is suspended for two sessions from one address.',
      where: '`b.session_id <> a.session_id` instead of comparing addresses.',
      why: 'The rule is about different addresses at once; excluding self-pairs alone is not enough.',
      diagnose: 'Look at the addresses of the flagged account’s sessions.',
      fix: '`b.ip_address <> a.ip_address`.',
      prevent: 'Translate each word of the rule into a condition.',
    },
  ],
  experiments: [
    {
      name: 'The conflicting pairs',
      hypothesis: 'Without DISTINCT and with b shown, account 1’s conflict appears twice, once from each side.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select a.account_id, a.session_id, b.session_id as other
from log_info a
join log_info b on b.account_id = a.account_id
               and b.ip_address <> a.ip_address
               and a.login <= b.logout
               and b.login <= a.logout
order by a.session_id;`,
      why: 'Sessions 1–2 and 2–1.',
      conclusion: 'A symmetric self-join finds every pair twice.',
      changesResult: true,
    },
    {
      name: 'Account 4 logs in again early',
      hypothesis: 'A new session for account 4 from address 4 during its morning session triggers a suspension.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into log_info (session_id, account_id, ip_address, login, logout) values (7, 4, 4, '08:30', '08:45')"],
      why: 'Address 4 at 08:30–08:45 overlaps address 3 at 08:00–09:00.',
      conclusion: 'One new overlapping session is enough.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A streaming service suspends accounts that are being used from two different network addresses at the same time — a sign of a shared password.',
    statement: 'Return, once each and in any order, the account_id of every account that had two sessions from different IP addresses whose times overlap, touching at one instant included.',
    objective: 'Form pairs of an entity’s rows with a self-join, test two intervals for overlap, and de-duplicate the result.',
    assumptions: ['All sessions are on the same day.', 'logout is never before login.'],
    intuition: 'Compare every two sessions of an account; if they come from different addresses and their times overlap, the account is suspect.',
    construction: ['Self-join on the same account.', 'Require different addresses.', 'Test overlap: a.login ≤ b.logout AND b.login ≤ a.logout.', 'DISTINCT account; optionally sort for readability (any order is accepted).'],
    processing: 'Logically: FROM log_info a JOIN log_info b (same account, other address, overlapping times) → SELECT DISTINCT a.account_id → ORDER BY (for display only).',
    complexity: 'Each account’s sessions are compared pairwise: O(k²) per account with k sessions.',
    mistakes: ['Only excluding self-pairs.', 'Using < and missing touching sessions.', 'Forgetting DISTINCT.'],
    hints: ['When do two time ranges overlap?', 'Does account 7 break the rule?', 'Why does each pair appear twice?'],
    edgeCases: ['Sessions touching at one instant.', 'Two addresses one after the other.', 'Same address twice.'],
    practice: 'Return each suspended account with the number of different addresses it used.',
  },
};
