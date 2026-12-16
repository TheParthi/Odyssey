import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct a.id, a.name
from accounts a
join logins l on l.id = a.id
where (select count(distinct l2.login_date) from logins l2
       where l2.id = l.id and l2.login_date between l.login_date and l.login_date + 4) = 5
order by a.id;`;

export const fiveDayLoginStreak: SqlProblemDef = {
  id: 'five-day-login-streak',
  title: 'Users with a five-day login streak',
  catalogueIds: ['lc1454'],
  interpreted: false,
  area: 13,
  concepts: [
    'a streak as “five distinct days inside a five-day window”',
    'COUNT(DISTINCT …) ignores repeat logins on one day',
    'date + integer moves across month and year ends',
    'the islands version with ROW_NUMBER',
  ],
  tables: [
    {
      name: 'accounts',
      meaning: 'Accounts on a language-learning app.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Account number.' },
        { name: 'name', type: 'text', meaning: 'Display name of the learner.' },
      ],
    },
    {
      name: 'logins',
      meaning: 'One row per login. A learner may log in several times on the same day, and identical rows may repeat.',
      columns: [
        { name: 'id', type: 'integer', references: 'accounts.id', meaning: 'The account that logged in.' },
        { name: 'login_date', type: 'date', meaning: 'Day of the login.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Nila logs in 29 January to 2 February, five days across a month end; Varun has four days, a gap, then three; Joel has a six-day run and must appear once, not twice.',
      rows: {
        accounts: [
          [1, 'Nila'],
          [2, 'Varun'],
          [3, 'Joel'],
        ],
        logins: [
          [1, '2025-01-29'],
          [1, '2025-01-30'],
          [1, '2025-01-31'],
          [1, '2025-02-01'],
          [1, '2025-02-02'],
          [2, '2025-03-03'],
          [2, '2025-03-04'],
          [2, '2025-03-05'],
          [2, '2025-03-06'],
          [2, '2025-03-08'],
          [2, '2025-03-09'],
          [2, '2025-03-10'],
          [3, '2025-04-10'],
          [3, '2025-04-11'],
          [3, '2025-04-12'],
          [3, '2025-04-13'],
          [3, '2025-04-14'],
          [3, '2025-04-15'],
        ],
      },
    },
    {
      id: 'repeats-and-leaps',
      name: 'Repeat logins, a year end and a leap day',
      why: 'Asha logs in twice a day on four days (eight rows, but only four days); Bilal crosses New Year with a repeat; Chitra runs 27 Feb to 2 Mar 2024 through 29 February; Dev has four days, skips one, then logs in again.',
      rows: {
        accounts: [
          [4, 'Asha'],
          [5, 'Bilal'],
          [6, 'Chitra'],
          [7, 'Dev'],
        ],
        logins: [
          [4, '2025-05-01'],
          [4, '2025-05-01'],
          [4, '2025-05-02'],
          [4, '2025-05-02'],
          [4, '2025-05-03'],
          [4, '2025-05-03'],
          [4, '2025-05-04'],
          [4, '2025-05-04'],
          [5, '2024-12-29'],
          [5, '2024-12-30'],
          [5, '2024-12-31'],
          [5, '2024-12-31'],
          [5, '2025-01-01'],
          [5, '2025-01-02'],
          [6, '2024-02-27'],
          [6, '2024-02-28'],
          [6, '2024-02-29'],
          [6, '2024-03-01'],
          [6, '2024-03-02'],
          [7, '2025-06-01'],
          [7, '2025-06-02'],
          [7, '2025-06-03'],
          [7, '2025-06-04'],
          [7, '2025-06-06'],
        ],
      },
    },
    {
      id: 'no-streaks',
      name: 'Nobody reaches five',
      why: 'One learner has four days in a row and another logs in every other day, so nobody has a five-day streak and the answer is empty.',
      rows: {
        accounts: [
          [8, 'Ezhil'],
          [9, 'Fatima'],
        ],
        logins: [
          [8, '2025-07-01'],
          [8, '2025-07-02'],
          [8, '2025-07-03'],
          [8, '2025-07-04'],
          [9, '2025-07-01'],
          [9, '2025-07-03'],
          [9, '2025-07-05'],
          [9, '2025-07-07'],
          [9, '2025-07-09'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'name'],
      rows: [[1, 'Nila'], [3, 'Joel']],
    },
    'repeats-and-leaps': {
      columns: ['id', 'name'],
      rows: [[5, 'Bilal'], [6, 'Chitra']],
    },
    'no-streaks': {
      columns: ['id', 'name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying account’s id and name once.',
      why: 'A learner with a long run has several days that each start a five-day window; DISTINCT collapses them to one row.',
      how: 'Joel’s six-day run has two starting days (10 and 11 April) that pass, but he is listed once.',
      alternatives: 'GROUP BY a.id, a.name instead of DISTINCT gives the same single row per learner.',
      tradeoff: 'DISTINCT is the shortest way to say “each person once”.',
      when: 'When several matching rows can point to the same entity.',
    },
    {
      line: 2,
      what: 'Reads the accounts, calling the table `a`.',
      why: 'The answer needs the learner’s name, which only accounts has.',
      how: 'Three accounts in the sample.',
      alternatives: 'Starting from logins and looking up the name in a subquery.',
      tradeoff: 'A join is the plain way to bring in the name.',
      when: 'Reports that show names for ids.',
    },
    {
      line: 3,
      what: 'Attaches every login to its account; each login day is a candidate start of a streak.',
      why: 'Testing each login day as a possible first day of five finds every streak.',
      how: 'Nila’s five logins give five candidate start days; only 29 January has four more days after it.',
      alternatives: 'Joining a list of distinct login days instead would test each day once rather than once per repeat.',
      tradeoff: 'Repeat logins make repeat candidates, which DISTINCT on line 1 cleans up.',
      when: 'Checking a condition that starts at each row.',
    },
    {
      line: 4,
      what: 'Counts the different days this learner logged in, over the next window…',
      why: 'A streak is five different days in a row, so repeat logins on one day must count once.',
      how: 'Asha has eight rows but only four distinct days, so no window ever reaches five.',
      alternatives: 'count(*) would count her two logins a day separately and wrongly reach five.',
      tradeoff: 'COUNT(DISTINCT …) is slightly more work but matches the meaning of “days”.',
      when: 'Counting days, not events.',
    },
    {
      line: 5,
      what: '…which runs from the candidate day to four days later, and asks for all five.',
      why: 'Five distinct days inside a five-day window can only be five days in a row.',
      how: 'For Nila on 2025-01-29, the window runs to 2025-02-02 and holds 5 distinct days, so it passes; date + 4 crosses the month end correctly.',
      alternatives: 'The islands method subtracts a ROW_NUMBER from each date and counts each island’s length.',
      tradeoff: 'The window test is drawable and easy to change to N days; the islands method finds run lengths too.',
      when: 'Fixed-length streak questions.',
    },
    {
      line: 6,
      what: 'Sorts by account id and ends the statement.',
      why: 'The question asks for id order.',
      how: 'Nila (1) then Joel (3) in the sample.',
      alternatives: 'Ordering by name is not deterministic when names repeat.',
      tradeoff: 'The key gives a total order.',
      when: 'Lists with a stated order.',
    },
  ],
  alternatives: [
    {
      name: 'Islands with ROW_NUMBER',
      sql: `select distinct a.id, a.name
from accounts a
join (select id, login_date - (row_number() over (partition by id order by login_date))::int as island
      from (select distinct id, login_date from logins) d) g on g.id = a.id
group by a.id, a.name, g.island
having count(*) >= 5
order by a.id;`,
      verdict: 'equivalent',
      explanation: 'Removes repeat days, then subtracts a running number from each date: days in an unbroken run share the same result, an “island”. Islands of five or more days are streaks. DISTINCT keeps one row when a learner has two long islands.',
      readability: 'A well-known pattern but harder to read the first time.',
      performance: 'One sort per user; good on large tables.',
      prefer: 'This when you also need each streak’s start, end or length.',
    },
    {
      name: 'A six-day window that tolerates one gap',
      sql: `select distinct a.id, a.name
from accounts a
join logins l on l.id = a.id
where (select count(distinct l2.login_date) from logins l2
       where l2.id = l.id and l2.login_date between l.login_date and l.login_date + 5) >= 5
order by a.id;`,
      verdict: 'differs',
      differsOn: ['sample', 'repeats-and-leaps'],
      explanation: 'Five days inside a six-day window can have one missing day, so Varun in the sample and Dev (four days, a skip, one more) are wrongly counted as streaks.',
      readability: 'Looks almost the same.',
      performance: 'The same.',
      prefer: 'The reference: the window must be exactly as long as the streak.',
    },
  ],
  debugging: [
    {
      name: 'Counting logins instead of days',
      sql: `select distinct a.id, a.name
from accounts a
join logins l on l.id = a.id
where (select count(*) from logins l2
       where l2.id = l.id and l2.login_date between l.login_date and l.login_date + 4) >= 5
order by a.id;`,
      errorPattern: null,
      differsOn: ['repeats-and-leaps'],
      what: 'No error; a learner who logs in twice a day for four days is wrongly counted as active.',
      where: '`count(*)` in the subquery.',
      why: 'Repeat logins on one day are separate rows, so eight logins over four days look like more than five.',
      diagnose: 'Asha appears although she logged in on only four different days.',
      fix: 'Count distinct login dates and compare with exactly 5.',
      prevent: 'When the question says days, count distinct dates.',
    },
    {
      name: 'DATE_ADD from MySQL',
      sql: `select distinct a.id, a.name
from accounts a
join logins l on l.id = a.id
where (select count(distinct l2.login_date) from logins l2
       where l2.id = l.id and l2.login_date between l.login_date and date_add(l.login_date, 4)) = 5
order by a.id;`,
      errorPattern: 'function date_add\\(date, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`date_add(l.login_date, 4)`.',
      why: 'DATE_ADD is a MySQL function. In PostgreSQL a date plus an integer is already that many days later.',
      diagnose: 'The error names date_add(date, integer).',
      fix: 'Write l.login_date + 4.',
      prevent: 'Use plain date arithmetic in PostgreSQL: date + n, date - n, date - date.',
    },
  ],
  experiments: [
    {
      name: 'Varun fills his gap',
      hypothesis: 'A login on 7 March joins Varun’s two runs into one of eight days.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into logins (id, login_date) values (2, '2025-03-07')"],
      why: 'Now 3 to 7 March holds five distinct days, so the window from 3 March passes.',
      conclusion: 'One missing day was the only thing between Varun and a streak.',
      changesResult: true,
    },
    {
      name: 'Nila logs in twice more on the same days',
      hypothesis: 'Extra logins on days she already has do not change the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into logins (id, login_date) values (1, '2025-01-30')", "insert into logins (id, login_date) values (1, '2025-02-01')"],
      why: 'COUNT(DISTINCT login_date) still sees the same five days, and DISTINCT on the outside still lists her once.',
      conclusion: 'Repeat logins are harmless once days are counted distinctly.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A language-learning app rewards learners who practise on five or more days in a row. Product wants the list of learners who have earned the badge at least once.',
    statement: 'Return id and name of every account that logged in on five or more consecutive days. Several logins on one day count as one day. Order by id.',
    objective: 'Detect a run of consecutive days while ignoring repeat logins, and list each qualifying user once.',
    assumptions: ['Account ids are unique; names may repeat.', 'A run of six or more days also counts, since it contains five in a row.'],
    intuition: 'If a learner has five different login days between some day d and d + 4, those five days must be d, d+1, d+2, d+3 and d+4: a streak.',
    construction: [
      'Join accounts to logins so each login day is a candidate start.',
      'For each candidate, count distinct login dates from that day to four days later.',
      'Keep candidates where the count is exactly 5.',
      'List each account once with DISTINCT and order by id.',
    ],
    processing: 'FROM accounts → JOIN logins → WHERE (correlated COUNT(DISTINCT) over the window) = 5 → SELECT DISTINCT id, name → ORDER BY id.',
    complexity: 'For each login the subquery scans that user’s logins: O(n·k) for k logins per user; the islands version is O(n log n).',
    mistakes: [
      'count(*) instead of count(distinct login_date).',
      'A window of six days, which allows a gap.',
      'Forgetting DISTINCT, so long streaks list a user several times.',
      'Using DATE_ADD or DATEDIFF from MySQL.',
    ],
    hints: [
      'How many different days can fit between d and d + 4?',
      'Does logging in twice on Monday make Monday count twice?',
      'Does 31 January + 1 give 1 February in PostgreSQL?',
    ],
    edgeCases: ['Streaks across a month end, a year end and 29 February.', 'Repeat logins on the same day.', 'A run of six days: listed once.', 'Nobody qualifies: empty.'],
    postgresNotes: [
      'MySQL’s DATE_ADD(d, INTERVAL 4 DAY) becomes d + 4 in PostgreSQL.',
      'MySQL’s DATEDIFF(a, b) becomes a - b, which returns an integer number of days.',
    ],
    practice: 'Return each streak’s first and last day as well, using the islands method.',
  },
};
