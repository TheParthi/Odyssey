import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct a.account_id
from log_info a
join log_info b
  on b.account_id = a.account_id
 and b.ip_address <> a.ip_address
 and a.login between b.login and b.logout
order by a.account_id;`;

export const overlappingIpLogins: SqlProblemDef = {
  id: 'overlapping-ip-logins',
  title: 'Accounts online from two addresses at once',
  catalogueIds: ['lc1747'],
  interpreted: false,
  area: 12,
  concepts: ['self-join of sessions on the same account', 'interval overlap: one start inside the other interval', 'BETWEEN is inclusive at both ends', 'DISTINCT removes repeated matches'],
  tables: [
    {
      name: 'log_info',
      meaning: 'Sign-in sessions of a video-streaming service. The table has no key, so the same session can be logged twice.',
      columns: [
        { name: 'account_id', type: 'integer', meaning: 'The account that signed in.' },
        { name: 'ip_address', type: 'integer', meaning: 'The network address the session came from, stored as a number.' },
        { name: 'login', type: 'timestamp', meaning: 'When the session started.' },
        { name: 'logout', type: 'timestamp', meaning: 'When the session ended; always later than login.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Account 11 overlaps from two addresses, 14 only touches at 17:00:00, 16 has one session nested in another, 12 overlaps on one address and 13 leaves a one-second gap.',
      rows: {
        log_info: [
          [11, 101, '2025-06-10 09:00:00', '2025-06-10 10:00:00'],
          [11, 102, '2025-06-10 09:30:00', '2025-06-10 09:45:00'],
          [12, 201, '2025-06-10 08:00:00', '2025-06-10 12:00:00'],
          [12, 201, '2025-06-10 11:00:00', '2025-06-10 13:00:00'],
          [13, 301, '2025-06-10 14:00:00', '2025-06-10 14:59:59'],
          [13, 302, '2025-06-10 15:00:00', '2025-06-10 16:00:00'],
          [14, 401, '2025-06-10 16:00:00', '2025-06-10 17:00:00'],
          [14, 402, '2025-06-10 17:00:00', '2025-06-10 18:00:00'],
          [15, 501, '2025-06-10 07:00:00', '2025-06-10 07:30:00'],
          [15, 502, '2025-06-11 07:00:00', '2025-06-11 07:30:00'],
          [16, 601, '2025-06-10 10:00:00', '2025-06-10 20:00:00'],
          [16, 602, '2025-06-10 12:00:00', '2025-06-10 12:05:00'],
        ],
      },
    },
    {
      id: 'duplicate-sessions',
      name: 'Logged twice',
      why: 'Account 21 has one session logged twice on the same address, which is not a ban; account 22 has a duplicated session plus an overlapping one elsewhere and must appear once.',
      rows: {
        log_info: [
          [21, 7, '2025-07-01 20:00:00', '2025-07-01 22:00:00'],
          [21, 7, '2025-07-01 20:00:00', '2025-07-01 22:00:00'],
          [22, 8, '2025-07-02 18:00:00', '2025-07-02 19:00:00'],
          [22, 8, '2025-07-02 18:00:00', '2025-07-02 19:00:00'],
          [22, 9, '2025-07-02 18:30:00', '2025-07-02 18:40:00'],
        ],
      },
    },
    {
      id: 'nobody-banned',
      name: 'Clean accounts',
      why: 'Every account either uses one address or switches addresses with a gap in between, so nobody is banned and the answer is empty.',
      rows: {
        log_info: [
          [31, 11, '2025-08-05 06:00:00', '2025-08-05 07:00:00'],
          [31, 12, '2025-08-05 07:00:01', '2025-08-05 08:00:00'],
          [32, 13, '2025-08-05 09:00:00', '2025-08-05 23:00:00'],
          [33, 14, '2025-08-05 10:00:00', '2025-08-05 11:00:00'],
          [33, 14, '2025-08-05 10:30:00', '2025-08-05 12:00:00'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['account_id'],
      rows: [[11], [14], [16]],
    },
    'duplicate-sessions': {
      columns: ['account_id'],
      rows: [[22]],
    },
    'nobody-banned': {
      columns: ['account_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each banned account once.',
      why: 'An account can match on several pairs of sessions, and in both directions, but must be listed only once.',
      how: 'Account 11 matches once (its 09:30 login falls in the 09:00–10:00 session); DISTINCT keeps the single 11 even if more pairs matched.',
      alternatives: 'group by a.account_id removes repeats the same way.',
      tradeoff: 'DISTINCT says “just the set of accounts”; GROUP BY is better when a count per account is also wanted.',
      when: 'Listing entities that have at least one qualifying pair.',
    },
    {
      line: 2,
      what: 'Reads every session, calling this copy a.',
      why: 'Each session is checked as the one whose login might fall inside another session.',
      how: 'The sample has twelve sessions across six accounts.',
      alternatives: 'An EXISTS subquery on a single copy avoids the explicit self-join.',
      tradeoff: 'The self-join shows both sessions side by side, which makes the overlap easy to inspect.',
      when: 'Comparing rows of a table with other rows of the same table.',
    },
    {
      line: 3,
      what: 'Joins a second copy of the sessions, called b.',
      why: 'An overlap is a relation between two sessions, so two copies of the table are needed.',
      how: 'Every session of an account is paired with every session of the same account, including itself.',
      alternatives: 'A LEFT JOIN is not needed: accounts with no overlapping pair should simply not appear.',
      tradeoff: 'Self-joins grow with the square of sessions per account, which is small for logins.',
      when: 'Pairing events of the same owner to test a condition between them.',
    },
    {
      line: 4,
      what: 'Pairs only sessions of the same account.',
      why: 'Two different accounts being online at once is normal and never a reason to ban.',
      how: 'Account 14’s two sessions pair with each other and with themselves, never with account 13’s.',
      alternatives: 'USING (account_id) would express the same equality.',
      tradeoff: 'Joining on the account first keeps the pair count small.',
      when: 'Any self-join that compares rows belonging to the same owner.',
    },
    {
      line: 5,
      what: 'Keeps only pairs from two different network addresses.',
      why: 'Being online twice from the same address is allowed; the rule is about two addresses.',
      how: 'Account 12’s sessions overlap from 11:00 to 12:00, but both are on address 201, so the pair is discarded.',
      alternatives: 'b.ip_address != a.ip_address is the same operator in PostgreSQL.',
      tradeoff: 'This also discards every session paired with itself, so no separate check is needed.',
      when: 'Self-joins that must compare an attribute between two different rows.',
    },
    {
      line: 6,
      what: 'Keeps the pair when session a starts while session b is running, ends included.',
      why: 'Two intervals overlap exactly when one of them starts inside the other; checking both orders covers every overlap.',
      how: 'Account 14: a.login 17:00:00 lies between 16:00:00 and 17:00:00 inclusive, so it is banned. Account 13: 15:00:00 is after 14:59:59, so it is not.',
      alternatives: 'a.login <= b.logout and b.login <= a.logout is the symmetric overlap test and gives the same accounts.',
      tradeoff: 'BETWEEN is inclusive, which matches the rule that touching sessions count as simultaneous.',
      when: 'Interval-overlap checks on bookings, shifts or sessions.',
    },
    {
      line: 7,
      what: 'Sorts the banned accounts by number and ends the statement.',
      why: 'Any order is accepted; a sorted list is easier to compare.',
      how: 'The sample result reads 11, 14, 16.',
      alternatives: 'Without ORDER BY the order is whatever DISTINCT produces.',
      tradeoff: 'With DISTINCT, ORDER BY may only use selected columns, which account_id is.',
      when: 'Presenting a short list of ids.',
    },
  ],
  alternatives: [
    {
      name: 'Symmetric overlap test with EXISTS',
      sql: `select distinct a.account_id
from log_info a
where exists (
  select 1
  from log_info b
  where b.account_id = a.account_id
    and b.ip_address <> a.ip_address
    and a.login <= b.logout
    and b.login <= a.logout
)
order by a.account_id;`,
      verdict: 'equivalent',
      explanation: 'Two intervals overlap when each starts no later than the other ends; EXISTS asks whether any such session on another address exists.',
      readability: 'States the overlap rule in its textbook form.',
      performance: 'EXISTS can stop at the first match per session.',
      prefer: 'This form when the overlap rule must be obvious to a reader; the join when the pairs are also of interest.',
    },
    {
      name: 'Strict overlap, touching not counted',
      sql: `select distinct a.account_id
from log_info a
join log_info b
  on b.account_id = a.account_id
 and b.ip_address <> a.ip_address
 and a.login < b.logout
 and b.login < a.logout
order by a.account_id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Account 14’s sessions only share the instant 17:00:00; with strict comparisons that is not an overlap, so 14 is not banned.',
      readability: 'Equally clear, but answers a different rule.',
      performance: 'The same cost.',
      prefer: 'The reference: a logout and a login at the same second count as online at the same moment.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting the address check',
      sql: `select distinct a.account_id
from log_info a
join log_info b
  on b.account_id = a.account_id
 and a.login between b.login and b.logout
order by a.account_id;`,
      errorPattern: null,
      differsOn: ['sample', 'duplicate-sessions', 'nobody-banned'],
      what: 'No error, but every account is banned.',
      where: 'The ON clause has no ip_address condition.',
      why: 'Each session is paired with itself, and its login lies between its own login and logout.',
      diagnose: 'The result contains every account in the table, even ones with a single session.',
      fix: 'Add b.ip_address <> a.ip_address.',
      prevent: 'In a self-join, always ask whether a row may be paired with itself.',
    },
    {
      name: 'No DISTINCT',
      sql: `select a.account_id
from log_info a
join log_info b
  on b.account_id = a.account_id
 and b.ip_address <> a.ip_address
 and a.login between b.login and b.logout
order by a.account_id;`,
      errorPattern: null,
      differsOn: ['duplicate-sessions'],
      what: 'No error, but an account can appear more than once.',
      where: 'The SELECT list lacks DISTINCT.',
      why: 'Account 22’s address-9 session lies inside both copies of its duplicated address-8 session, so the join yields two matching pairs and two rows.',
      diagnose: 'Repeated ids in a list that should be a set.',
      fix: 'Write select distinct a.account_id.',
      prevent: 'Joins multiply rows; deduplicate when only membership matters.',
    },
  ],
  experiments: [
    {
      name: 'Close account 13’s one-second gap',
      hypothesis: 'Moving the second login back to 14:59:59 makes the sessions touch, and account 13 is banned.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update log_info set login = '2025-06-10 14:59:59' where account_id = 13 and ip_address = 302"],
      why: 'The new login equals the other session’s logout, and BETWEEN includes its end point.',
      conclusion: 'One second decides the ban: the boundary rule matters.',
      changesResult: true,
    },
    {
      name: 'Test b’s login inside a instead',
      hypothesis: 'Swapping the roles in BETWEEN finds the same accounts, because the join already tries both orders.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select distinct a.account_id
from log_info a
join log_info b
  on b.account_id = a.account_id
 and b.ip_address <> a.ip_address
 and b.login between a.login and a.logout
order by a.account_id;`,
      why: 'Every pair (a, b) also appears as (b, a), so testing either start inside the other covers every overlap.',
      conclusion: 'A self-join over all pairs makes a one-sided interval test complete.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A streaming service lets each account watch from one place at a time. Security wants every account that was signed in from two network addresses at the same moment.',
    statement: 'Return account_id for every account that had two sessions from different ip_address values that were active at the same moment. A session is active from login to logout, both included, so a logout and a login at the same second overlap. Any order is accepted.',
    objective: 'Self-join sessions of the same account, require different addresses, and test interval overlap with an inclusive BETWEEN.',
    assumptions: ['logout is always later than login.', 'Identical rows can appear and are the same session logged twice.', 'Touching sessions count as overlapping (confirmed on the doocs page for problem 1747, where a logout and login at the same second lead to a ban).'],
    intuition: 'Two sessions overlap if one of them starts while the other is still running. Pair every session with every other session of the same account on a different address, and keep the account if any pair passes that test.',
    construction: ['Join log_info to itself on account_id.', 'Require different ip_address values.', 'Require a.login between b.login and b.logout.', 'Return DISTINCT account_id.'],
    processing: 'FROM log_info a → JOIN log_info b on account, different address, overlapping time → SELECT DISTINCT account_id → ORDER BY.',
    complexity: 'Pairs grow with the square of the sessions per account: O(sum of k²), small for real login data.',
    mistakes: ['Forgetting the address condition, so each session overlaps itself.', 'Using strict comparisons and missing sessions that touch.', 'Leaving out DISTINCT and listing an account several times.'],
    hints: ['When do two time intervals overlap?', 'Why might a session match itself?', 'Is BETWEEN inclusive or exclusive?'],
    edgeCases: ['Sessions that only touch at one second: banned.', 'Overlap on the same address: not banned.', 'One session nested inside another.', 'Duplicate rows of the same session.'],
    postgresNotes: ['BETWEEN is inclusive at both ends in PostgreSQL and MySQL alike.', 'MySQL’s DATETIME is TIMESTAMP (without time zone) in PostgreSQL.', 'PostgreSQL also offers tsrange(login, logout, \'[]\') && tsrange(...) to test overlap of ranges directly.'],
    practice: 'Return, for each banned account, the earliest moment at which two addresses were online together.',
  },
};
