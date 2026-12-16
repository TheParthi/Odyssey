import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select count(*) as accounts_count
from subscriptions s
where s.start_date <= '2021-12-31'
  and s.end_date >= '2021-01-01'
  and not exists (
        select 1
        from streams st
        where st.account_id = s.account_id
          and st.stream_date between '2021-01-01' and '2021-12-31'
      );`;

export const unstreamed2021Subscribers: SqlProblemDef = {
  id: 'unstreamed-2021-subscribers',
  title: 'Subscribers who never streamed in 2021',
  catalogueIds: ['lc2020'],
  interpreted: false,
  area: 11,
  concepts: ['anti-join with NOT EXISTS', 'date ranges that overlap a year', 'inclusive year boundaries', 'COUNT without GROUP BY returns one row'],
  tables: [
    {
      name: 'subscriptions',
      meaning: 'Paid subscriptions to a podcast app, one per account.',
      columns: [
        { name: 'account_id', type: 'integer', primaryKey: true, meaning: 'Account number of the subscriber.' },
        { name: 'start_date', type: 'date', meaning: 'First day the subscription was active.' },
        { name: 'end_date', type: 'date', meaning: 'Last day the subscription was active; always after start_date.' },
      ],
    },
    {
      name: 'streams',
      meaning: 'Listening sessions started in the app.',
      columns: [
        { name: 'session_id', type: 'integer', primaryKey: true, meaning: 'Listening session number.' },
        { name: 'account_id', type: 'integer', references: 'subscriptions.account_id', meaning: 'The account that started the session.' },
        { name: 'stream_date', type: 'date', meaning: 'Day the session took place.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Account 201 overlaps 2021 but last listened in 2020, and 204 starts in mid-2021 and never listened: both count. 202 and 205 listened in 2021, and 203 ended before 2021.',
      rows: {
        subscriptions: [
          [201, '2020-09-14', '2021-03-02'],
          [202, '2021-02-01', '2021-11-30'],
          [203, '2019-05-01', '2020-12-31'],
          [204, '2021-07-10', '2022-07-09'],
          [205, '2020-01-01', '2022-01-01'],
        ],
        streams: [
          [9001, 201, '2020-11-20'],
          [9002, 202, '2021-06-15'],
          [9003, 203, '2020-12-30'],
          [9004, 205, '2021-12-31'],
          [9005, 205, '2020-04-18'],
        ],
      },
    },
    {
      id: 'year-edges',
      name: 'Subscriptions and streams on the year’s first and last days',
      why: '301 starts on 2021-12-31 and 302 ends on 2021-01-01, so both touch 2021 and count; 303 starts in 2022; 304 streamed in 2020 AND on 2021-01-01, so it streamed in 2021 and does not count.',
      rows: {
        subscriptions: [
          [301, '2021-12-31', '2022-03-01'],
          [302, '2018-01-01', '2021-01-01'],
          [303, '2022-01-01', '2022-06-01'],
          [304, '2020-03-01', '2021-09-01'],
        ],
        streams: [
          [9101, 301, '2022-01-05'],
          [9102, 302, '2020-12-31'],
          [9103, 304, '2020-12-31'],
          [9104, 304, '2021-01-01'],
        ],
      },
    },
    {
      id: 'no-subscriptions',
      name: 'No subscriptions at all',
      why: 'With no subscriptions and no streams the count still comes back as one row, holding 0.',
      rows: { subscriptions: [], streams: [] },
    },
  ],
  fixedRows: 1,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['accounts_count'],
      rows: [[2]],
    },
    'year-edges': {
      columns: ['accounts_count'],
      rows: [[2]],
    },
    'no-subscriptions': {
      columns: ['accounts_count'],
      rows: [[0]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Counts the subscriptions that survive the filters and names the count accounts_count.',
      why: 'The question asks for a single number: how many accounts qualify.',
      how: 'In the sample two subscriptions survive, 201 and 204, so the one row holds 2.',
      alternatives: 'count(distinct s.account_id) is the same here because account_id is the key of subscriptions.',
      tradeoff: 'count(*) is enough when each row is already one account.',
      when: 'Any “how many X satisfy …” question with a single-number answer.',
    },
    {
      line: 2,
      what: 'Reads every subscription, calling the table s.',
      why: 'The accounts being counted are subscribers, and each has one subscription row.',
      how: 'Five subscriptions in the sample, numbered 201 to 205.',
      alternatives: 'Starting from streams would miss subscribers who never streamed, such as 204.',
      tradeoff: 'Start from the table that defines who is being counted.',
      when: 'Counting members of a population that may have no activity rows.',
    },
    {
      line: 3,
      what: 'Keeps subscriptions that started on or before the last day of 2021.',
      why: 'A subscription that starts in 2022 or later was not held in 2021.',
      how: '303 in the edge case starts on 2022-01-01 and is dropped; 301 starts on 2021-12-31 and stays.',
      alternatives: "extract(year from s.start_date) <= 2021 says the same thing with a function call.",
      tradeoff: 'Comparing the raw date with a literal can use an index; wrapping the column in a function cannot.',
      when: 'The first half of any “does this period overlap that period” test.',
    },
    {
      line: 4,
      what: 'Keeps subscriptions that were still active on or after the first day of 2021.',
      why: 'A subscription that ended in 2020 or earlier was not held in 2021.',
      how: '203 ends on 2020-12-31 and is dropped; 302 ends on 2021-01-01 and stays, by one day.',
      alternatives: "extract(year from s.end_date) >= 2021 is the same test written with a function.",
      tradeoff: 'Together with line 3 this is the classic overlap test: start <= period end and end >= period start.',
      when: 'Finding periods that touch a given year, month or week.',
    },
    {
      line: 5,
      what: 'Keeps the subscription only if the subquery below finds no matching stream.',
      why: 'The question counts accounts that had no listening session in 2021, which is an anti-join.',
      how: 'For 202 the subquery finds the 2021-06-15 session, so 202 is dropped; for 204 it finds nothing, so 204 stays.',
      alternatives: 'A LEFT JOIN on the 2021 streams with WHERE st.session_id IS NULL is the join form of the same test.',
      tradeoff: 'NOT EXISTS cannot multiply rows and is not confused by NULLs, unlike NOT IN.',
      when: 'Any “has no matching row” rule.',
    },
    {
      line: 6,
      what: 'Selects a constant, because only the existence of a row matters.',
      why: 'EXISTS ignores what the subquery returns and only asks whether it returns anything.',
      how: 'For 205 the subquery returns a single 1, from the 2021-12-31 session, and that is enough to reject it.',
      alternatives: 'select * or select st.session_id behave exactly the same inside EXISTS.',
      tradeoff: 'select 1 signals to the reader that the columns are irrelevant.',
      when: 'Inside every EXISTS or NOT EXISTS subquery.',
    },
    {
      line: 7,
      what: 'Looks in the streams table, calling it st.',
      why: 'Listening sessions are recorded in streams.',
      how: 'The sample has five sessions across accounts 201, 202, 203 and 205.',
      alternatives: 'No other table records listening, so streams is the only source.',
      tradeoff: 'A per-subscription lookup is cheap with an index on streams.account_id.',
      when: 'The inner table of an anti-join.',
    },
    {
      line: 8,
      what: 'Ties each looked-up session to the subscription being tested.',
      why: 'This correlation makes the subquery ask about this account only.',
      how: 'When s is 201, only session 9001 matches on account_id.',
      alternatives: 'Without this line the subquery would ask whether anyone at all streamed in 2021.',
      tradeoff: 'Correlation is what turns EXISTS into a per-row test.',
      when: 'Every correlated EXISTS or NOT EXISTS.',
    },
    {
      line: 9,
      what: 'Only counts sessions dated within 2021, both ends included.',
      why: 'A session in 2020 or 2022 does not stop an account from counting as a 2021 non-streamer.',
      how: '201’s only session is 2020-11-20, so it is ignored and 201 counts; 304’s session on 2021-01-01 is inside, so 304 does not count.',
      alternatives: "stream_date >= '2021-01-01' and stream_date < '2022-01-01' is the half-open form that also works for timestamps.",
      tradeoff: 'BETWEEN reads naturally for whole dates; the half-open form is safer when times of day appear.',
      when: 'Restricting rows to one calendar year.',
    },
  ],
  alternatives: [
    {
      name: 'LEFT JOIN anti-join',
      sql: `select count(*) as accounts_count
from subscriptions s
left join streams st
  on st.account_id = s.account_id
 and st.stream_date between '2021-01-01' and '2021-12-31'
where s.start_date <= '2021-12-31'
  and s.end_date >= '2021-01-01'
  and st.session_id is null;`,
      verdict: 'equivalent',
      explanation: 'Join only the 2021 sessions; a subscription with none keeps one row whose st columns are NULL, and only those rows are counted.',
      readability: 'Common and drawable, but the date test must sit in ON, not WHERE.',
      performance: 'Similar to NOT EXISTS; the planner often turns both into the same anti-join.',
      prefer: 'NOT EXISTS for clarity; this form when you also want to see the joined rows.',
    },
    {
      name: 'Filter each joined row separately',
      sql: `select count(distinct s.account_id) as accounts_count
from subscriptions s
left join streams st on st.account_id = s.account_id
where s.start_date <= '2021-12-31'
  and s.end_date >= '2021-01-01'
  and (st.stream_date is null or extract(year from st.stream_date) <> 2021);`,
      verdict: 'differs',
      differsOn: ['sample', 'year-edges'],
      explanation: 'Keeps an account if ANY of its sessions is outside 2021, so account 205 in the sample and 304 in the edge case, which listened both in 2020 and in 2021, are wrongly counted.',
      readability: 'Looks reasonable, which is why it is a common answer.',
      performance: 'Joins every session, then has to de-duplicate accounts.',
      prefer: 'The reference: “no session in 2021” is a question about all of an account’s sessions, not each one.',
    },
  ],
  debugging: [
    {
      name: 'MySQL YEAR()',
      sql: `select count(*) as accounts_count
from subscriptions s
where year(s.start_date) <= 2021
  and year(s.end_date) >= 2021;`,
      errorPattern: 'function year\\(date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`year(s.start_date)`.',
      why: 'YEAR() is a MySQL function; PostgreSQL extracts parts of a date with EXTRACT or date_part.',
      diagnose: 'A “function year(date) does not exist” error.',
      fix: 'Use extract(year from s.start_date), or better, compare the date with a literal.',
      prevent: 'Learn the PostgreSQL date toolkit: EXTRACT, date_trunc, intervals and plain comparisons.',
    },
    {
      name: '“In 2021” read as “started in 2021”',
      sql: `select count(*) as accounts_count
from subscriptions s
where extract(year from s.start_date) = 2021
  and not exists (
        select 1
        from streams st
        where st.account_id = s.account_id
          and st.stream_date between '2021-01-01' and '2021-12-31'
      );`,
      errorPattern: null,
      differsOn: ['sample', 'year-edges'],
      what: 'No error, but subscriptions that began in 2020 and ran into 2021, such as 201 and 302, are left out.',
      where: '`extract(year from s.start_date) = 2021`.',
      why: 'A subscription was held in 2021 if its period touches 2021, wherever it started.',
      diagnose: 'Look for an account whose subscription spans New Year 2021 and check whether it is counted.',
      fix: 'Use the overlap test: start_date <= the last day of 2021 and end_date >= the first day.',
      prevent: 'Draw the periods on a timeline before writing date filters.',
    },
  ],
  experiments: [
    {
      name: 'Account 204 listens once in 2021',
      hypothesis: 'A single 2021 session takes 204 out of the count, so the answer drops from 2 to 1.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into streams (session_id, account_id, stream_date) values (9006, 204, '2021-08-01')"],
      changesResult: true,
      why: 'NOT EXISTS now finds a matching 2021 session for 204.',
      conclusion: 'One session anywhere in 2021 is enough to disqualify an account.',
    },
    {
      name: 'Make the year boundaries exclusive',
      hypothesis: 'Using < and > instead of <= and >= loses subscriptions that only touch 2021 on its first or last day.',
      caseId: 'year-edges',
      before: REFERENCE,
      after: `select count(*) as accounts_count
from subscriptions s
where s.start_date < '2021-12-31'
  and s.end_date > '2021-01-01'
  and not exists (
        select 1
        from streams st
        where st.account_id = s.account_id
          and st.stream_date between '2021-01-01' and '2021-12-31'
      );`,
      changesResult: true,
      why: '301 starts on 2021-12-31 and 302 ends on 2021-01-01; strict comparisons drop both and the count falls from 2 to 0.',
      conclusion: 'Inclusive ends matter: a subscription active on a single day of 2021 was still held in 2021.',
    },
  ],
  teaching: {
    scenario: 'A podcast app wants to know how many paying subscribers in 2021 never pressed play that year, to plan a re-engagement campaign.',
    statement: 'Count the accounts whose subscription was active at some point in 2021 (it starts on or before 2021-12-31 and ends on or after 2021-01-01) and that have no stream session dated in 2021. Return one column, accounts_count.',
    objective: 'Combine a date-overlap filter with a NOT EXISTS anti-join and count the survivors.',
    assumptions: ['“Bought a subscription in 2021” means the subscription period overlaps 2021, including one that started in 2020.', '“No stream session” means no session dated in 2021; sessions in other years do not matter. An account that streamed in 2021 is not counted, even if it also streamed in another year.', 'Both ends of the subscription and of the year are inclusive.'],
    intuition: 'Keep the subscriptions that touch 2021, throw out those with any 2021 session, and count what is left.',
    construction: ['Start from subscriptions.', 'Keep start_date <= 2021-12-31 and end_date >= 2021-01-01.', 'Add NOT EXISTS for a session of the same account dated in 2021.', 'Count the rows.'],
    processing: 'FROM subscriptions → WHERE overlap AND NOT EXISTS (correlated lookup in streams) → COUNT(*) → SELECT.',
    complexity: 'One scan of subscriptions with one indexed lookup into streams per subscription: about O(s log t).',
    mistakes: ['Reading “in 2021” as “started in 2021”.', 'Filtering each joined session separately, which counts accounts that did stream in 2021.', 'Using MySQL’s YEAR() function.'],
    hints: ['Draw each subscription on a timeline next to the year 2021.', 'Does a 2020 session stop an account from counting?', 'Which is safer for “has no match”: NOT EXISTS or a row-by-row filter?'],
    edgeCases: ['A subscription starting on 2021-12-31 or ending on 2021-01-01.', 'A stream on 2021-01-01 or 2021-12-31.', 'An account with sessions both in and outside 2021.', 'No subscriptions: 0.'],
    postgresNotes: ['MySQL’s YEAR(d) becomes extract(year from d) in PostgreSQL, but comparing the date with literals is simpler and can use an index.', "Date literals such as '2021-12-31' are compared with date columns directly in both databases."],
    practice: 'Also count, separately, the 2021 subscribers who streamed on at least five different days that year.',
  },
};
