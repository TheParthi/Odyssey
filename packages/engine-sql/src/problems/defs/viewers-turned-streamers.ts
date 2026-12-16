import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.user_id, count(*) as sessions_count
from sessions s
where s.session_type = 'Streamer'
  and (select f.session_type from sessions f
       where f.user_id = s.user_id
       order by f.session_start limit 1) = 'Viewer'
group by s.user_id
order by sessions_count desc, s.user_id desc;`;

export const viewersTurnedStreamers: SqlProblemDef = {
  id: 'viewers-turned-streamers',
  title: 'Viewers who became streamers',
  catalogueIds: ['lc2995'],
  interpreted: false,
  area: 14,
  concepts: ['the first row per user with a correlated ORDER BY … LIMIT 1', 'filter rows on a per-user condition', 'COUNT per user after the filter', 'two-key descending sort'],
  tables: [
    {
      name: 'sessions',
      meaning: 'Sessions on a live-streaming site. In each session a user either watched (Viewer) or broadcast (Streamer).',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'User who had the session.' },
        { name: 'session_start', type: 'timestamp', meaning: 'When the session began.' },
        { name: 'session_end', type: 'timestamp', meaning: 'When the session ended.' },
        { name: 'session_id', type: 'integer', primaryKey: true, meaning: 'Session number.' },
        { name: 'session_type', type: 'text', meaning: "'Viewer' or 'Streamer'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Users 7, 9 and 12 started as viewers and later streamed; 7 and 12 both streamed 3 times, so 12 comes first. User 8 started by streaming and user 10 never streamed.',
      rows: {
        sessions: [
          [7, '2024-02-01 19:00:00', '2024-02-01 20:10:00', 501, 'Viewer'],
          [7, '2024-02-03 18:00:00', '2024-02-03 19:30:00', 502, 'Streamer'],
          [7, '2024-02-05 21:00:00', '2024-02-05 22:00:00', 503, 'Streamer'],
          [7, '2024-02-06 20:00:00', '2024-02-06 20:45:00', 504, 'Viewer'],
          [7, '2024-02-09 17:00:00', '2024-02-09 18:20:00', 505, 'Streamer'],
          [8, '2024-02-01 10:00:00', '2024-02-01 11:00:00', 506, 'Streamer'],
          [8, '2024-02-02 10:00:00', '2024-02-02 10:40:00', 507, 'Viewer'],
          [8, '2024-02-04 10:00:00', '2024-02-04 12:00:00', 508, 'Streamer'],
          [9, '2024-02-02 22:00:00', '2024-02-02 23:00:00', 509, 'Viewer'],
          [9, '2024-02-10 15:00:00', '2024-02-10 16:00:00', 510, 'Streamer'],
          [10, '2024-02-03 08:00:00', '2024-02-03 08:30:00', 511, 'Viewer'],
          [10, '2024-02-07 08:00:00', '2024-02-07 09:00:00', 512, 'Viewer'],
          [12, '2024-02-01 12:00:00', '2024-02-01 12:50:00', 513, 'Viewer'],
          [12, '2024-02-02 12:00:00', '2024-02-02 13:00:00', 514, 'Streamer'],
          [12, '2024-02-04 12:00:00', '2024-02-04 13:00:00', 515, 'Streamer'],
          [12, '2024-02-08 12:00:00', '2024-02-08 13:00:00', 516, 'Streamer'],
        ],
      },
    },
    {
      id: 'ids-out-of-time-order',
      name: 'Session numbers do not follow time',
      why: 'For users 20 and 21 the lower session number is the later session, so “first” must come from session_start. User 22 streamed half an hour before watching on the same day. Users 20 and 23 tie on 1 and are ordered 23 then 20.',
      rows: {
        sessions: [
          [20, '2024-03-05 18:00:00', '2024-03-05 19:00:00', 601, 'Streamer'],
          [20, '2024-03-01 18:00:00', '2024-03-01 18:30:00', 602, 'Viewer'],
          [21, '2024-03-04 09:00:00', '2024-03-04 10:00:00', 603, 'Viewer'],
          [21, '2024-03-02 09:00:00', '2024-03-02 11:00:00', 604, 'Streamer'],
          [22, '2024-03-06 08:00:00', '2024-03-06 08:40:00', 605, 'Viewer'],
          [22, '2024-03-06 07:30:00', '2024-03-06 07:55:00', 606, 'Streamer'],
          [23, '2024-03-02 20:00:00', '2024-03-02 21:00:00', 607, 'Viewer'],
          [23, '2024-03-03 20:00:00', '2024-03-03 22:00:00', 608, 'Streamer'],
        ],
      },
    },
    {
      id: 'no-converts',
      name: 'Nobody switched from watching to streaming',
      why: 'User 30 streamed first and watched later, and user 31 only ever watched, so no user qualifies and the answer is empty.',
      rows: {
        sessions: [
          [30, '2024-04-01 10:00:00', '2024-04-01 11:00:00', 701, 'Streamer'],
          [30, '2024-04-02 10:00:00', '2024-04-02 10:30:00', 702, 'Viewer'],
          [30, '2024-04-03 10:00:00', '2024-04-03 11:30:00', 703, 'Streamer'],
          [31, '2024-04-01 21:00:00', '2024-04-01 22:00:00', 704, 'Viewer'],
          [31, '2024-04-04 21:00:00', '2024-04-04 21:20:00', 705, 'Viewer'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'sessions_count'],
      rows: [[12, 3], [7, 3], [9, 1]],
    },
    'ids-out-of-time-order': {
      columns: ['user_id', 'sessions_count'],
      rows: [[23, 1], [20, 1]],
    },
    'no-converts': {
      columns: ['user_id', 'sessions_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying user and how many streaming sessions they had.',
      why: 'The answer is one row per user with their count of Streamer sessions.',
      how: 'User 7 has sessions 502, 503 and 505 left after the filter, so count(*) is 3.',
      alternatives: "count(*) filter (where s.session_type = 'Streamer') would count without filtering rows in WHERE.",
      tradeoff: 'Filtering in WHERE first means users with no streams drop out on their own, as the question wants.',
      when: 'Counting one kind of row per person.',
    },
    {
      line: 2,
      what: 'Reads every session, calling the table s.',
      why: 'The rows being counted are sessions, so they are the outer table.',
      how: 'The sample has 16 sessions for five users.',
      alternatives: 'Starting from a list of users would need a join back to sessions to count.',
      tradeoff: 'One table read with a correlated check avoids a join.',
      when: 'Per-user counts that depend on a per-user condition.',
    },
    {
      line: 3,
      what: 'Keeps only streaming sessions.',
      why: 'Only Streamer sessions are counted, and users without any must not appear.',
      how: 'Sessions 501, 504, 507, 509, 511, 512 and 513 are viewing sessions and are dropped.',
      alternatives: "The filter could move into the count as a FILTER clause, with HAVING count > 0 to drop users without streams.",
      tradeoff: 'WHERE is the simplest way to both count and exclude in one step.',
      when: 'Counting one category of row.',
    },
    {
      line: 4,
      what: 'Starts a subquery that looks up the type of the user’s first session.',
      why: 'A user qualifies only if their very first session was spent watching.',
      how: 'For each streaming row of user 7 it fetches user 7’s earliest session type, Viewer.',
      alternatives: 'A window function, rank() over (partition by user_id order by session_start), finds the first session in one pass.',
      tradeoff: 'The correlated subquery runs per row but stays a single SELECT that can be drawn.',
      when: 'Testing something about the first or last row of a group.',
    },
    {
      line: 5,
      what: 'Limits the lookup to sessions of the same user as the outer row.',
      why: 'The first session must be that user’s own, not anybody’s.',
      how: 'For a row of user 12 only sessions 513 to 516 are considered.',
      alternatives: 'Without this line the subquery would return the site’s first session for everyone.',
      tradeoff: 'The correlation is what makes the check per user.',
      when: 'Every correlated subquery that works per group.',
    },
    {
      line: 6,
      what: 'Takes the earliest session by start time and requires it to be a Viewer session.',
      why: 'First means earliest session_start, not lowest session number.',
      how: 'User 8’s earliest session, 506 on 1 February, is Streamer, so all of user 8’s rows fail.',
      alternatives: 'Comparing session_start with (select min(session_start) …) inside EXISTS gives the same check.',
      tradeoff: 'ORDER BY … LIMIT 1 reads naturally; MIN is portable to engines without LIMIT in subqueries.',
      when: 'Picking the first or latest value of a column per group.',
    },
    {
      line: 7,
      what: 'Makes one group per user who survived the filters.',
      why: 'The count is reported per user.',
      how: 'User 7’s three streaming rows form one group, user 9’s one row another.',
      alternatives: 'Grouping by user and session_type would give the same groups, since only Streamer rows remain.',
      tradeoff: 'Grouping by user alone matches the output.',
      when: 'Per-user aggregates after a row filter.',
    },
    {
      line: 8,
      what: 'Sorts by count, highest first, then by user number, highest first, and ends the statement.',
      why: 'The question orders by sessions_count descending and breaks ties by user_id descending.',
      how: 'Users 12 and 7 both have 3, so 12 comes before 7; user 9 with 1 is last.',
      alternatives: 'order by 2 desc, 1 desc uses column positions but is harder to read.',
      tradeoff: 'Both keys are needed for a fully fixed order.',
      when: 'Leaderboards with a tie-break.',
    },
  ],
  alternatives: [
    {
      name: 'First session found with a window function',
      sql: `with firsts as (
  select user_id, session_type,
         rank() over (partition by user_id order by session_start) as rk
  from sessions
)
select s.user_id, count(*) as sessions_count
from firsts f
join sessions s on s.user_id = f.user_id
where f.rk = 1 and f.session_type = 'Viewer' and s.session_type = 'Streamer'
group by s.user_id
order by sessions_count desc, s.user_id desc;`,
      verdict: 'equivalent',
      explanation: 'rank() marks each user’s earliest session with 1; joining those Viewer rows to the same user’s Streamer sessions and counting gives the same totals.',
      readability: 'Separates “find the first session” from “count the streams”.',
      performance: 'One sort per user instead of one lookup per streaming row.',
      prefer: 'This on large tables; the reference when a drawable single SELECT is wanted.',
    },
    {
      name: 'Anyone who ever watched',
      sql: `select s.user_id, count(*) as sessions_count
from sessions s
where s.session_type = 'Streamer'
  and exists (select 1 from sessions v
              where v.user_id = s.user_id and v.session_type = 'Viewer')
group by s.user_id
order by sessions_count desc, s.user_id desc;`,
      verdict: 'differs',
      differsOn: ['sample', 'ids-out-of-time-order', 'no-converts'],
      explanation: 'It checks for any Viewer session, so users like 8 and 30 who streamed first and watched later are wrongly included.',
      readability: 'Simpler, but ignores the word “first”.',
      performance: 'Similar.',
      prefer: 'The reference: only the first session decides.',
    },
  ],
  debugging: [
    {
      name: 'Latest session instead of first',
      sql: `select s.user_id, count(*) as sessions_count
from sessions s
where s.session_type = 'Streamer'
  and (select f.session_type from sessions f
       where f.user_id = s.user_id
       order by f.session_start desc limit 1) = 'Viewer'
group by s.user_id
order by sessions_count desc, s.user_id desc;`,
      errorPattern: null,
      differsOn: ['sample', 'ids-out-of-time-order'],
      what: 'No error, but users are chosen by their most recent session.',
      where: '`order by f.session_start desc` in the subquery.',
      why: 'DESC puts the latest session first, so LIMIT 1 returns the last session, not the first.',
      diagnose: 'User 7, whose last session was streaming, disappears.',
      fix: 'Sort ascending (the default) to get the earliest session.',
      prevent: 'Say out loud which end of the order LIMIT 1 keeps.',
    },
    {
      name: 'IF() from MySQL',
      sql: `select s.user_id, sum(if(s.session_type = 'Streamer', 1, 0)) as sessions_count
from sessions s
where (select f.session_type from sessions f
       where f.user_id = s.user_id
       order by f.session_start limit 1) = 'Viewer'
group by s.user_id
order by sessions_count desc, s.user_id desc;`,
      errorPattern: 'function if\\(boolean, integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`if(s.session_type = \'Streamer\', 1, 0)`.',
      why: 'IF() is a MySQL function; PostgreSQL writes conditions as CASE WHEN … THEN … ELSE … END.',
      diagnose: 'The error names if with a boolean and two integers.',
      fix: "Use case when s.session_type = 'Streamer' then 1 else 0 end, or a FILTER clause.",
      prevent: 'Write CASE by habit; it works in every SQL dialect.',
    },
  ],
  experiments: [
    {
      name: 'User 9 streams again',
      hypothesis: 'A second streaming session raises user 9’s count to 2.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into sessions (user_id, session_start, session_end, session_id, session_type) values (9, '2024-02-12 15:00:00', '2024-02-12 16:30:00', 517, 'Streamer')"],
      changesResult: true,
      why: 'User 9 still started as a viewer, so the new streaming row is counted.',
      conclusion: 'Only the first session decides membership; every later stream adds to the count.',
    },
    {
      name: "Not 'Streamer' instead of 'Viewer'",
      hypothesis: "Because there are only two session types, testing <> 'Streamer' on the first session changes nothing.",
      caseId: 'ids-out-of-time-order',
      before: REFERENCE,
      after: REFERENCE.replace("limit 1) = 'Viewer'", "limit 1) <> 'Streamer'"),
      changesResult: false,
      why: 'Every first session is either Viewer or Streamer, so the two tests pick the same users.',
      conclusion: 'Positive tests are clearer and stay correct if a third session type is ever added.',
    },
  ],
  teaching: {
    scenario: 'A live-streaming site wants to know which users began as audience members and later started broadcasting, and how much they broadcast.',
    statement: "For every user whose first session (earliest session_start) was a 'Viewer' session, return user_id and sessions_count, the number of their 'Streamer' sessions. Users with no streaming sessions are not listed. Order by sessions_count descending, then user_id descending.",
    objective: 'Find the first row of each user with a correlated subquery and use it to filter the rows being counted.',
    assumptions: ['No user has two sessions starting at the same moment, so the first session is unique.', "session_type is always 'Viewer' or 'Streamer'.", 'Users whose first session was a viewer but who never streamed are left out.'],
    intuition: 'Look at each streaming session and ask: was this user’s very first session a viewing one? Count the sessions that pass.',
    construction: ['Read sessions and keep Streamer rows.', 'For each, look up the user’s earliest session type with ORDER BY session_start LIMIT 1.', 'Keep rows whose first type is Viewer.', 'Count per user and sort by count then user, both descending.'],
    processing: 'FROM sessions → WHERE Streamer and first-session subquery = Viewer → GROUP BY user_id → COUNT → SELECT → ORDER BY count desc, user desc.',
    complexity: 'One subquery per streaming row, each scanning that user’s sessions: about O(n · k) for k sessions per user, or O(n log n) with an index.',
    mistakes: ['Using session_id order instead of session_start.', 'Checking for any Viewer session instead of the first one.', 'Sorting the subquery descending and reading the last session.'],
    hints: ['Which column decides what “first” means?', 'What should happen to user 8, who streamed before watching?', 'Which way does ORDER BY sort by default?'],
    edgeCases: ['Session numbers that do not follow time.', 'A user who streamed and watched on the same day.', 'Equal counts broken by user_id descending.', 'No user qualifies: empty.'],
    postgresNotes: ['MySQL ENUM columns become text (optionally with a CHECK constraint) or a PostgreSQL enum type.', 'MySQL’s IF() becomes CASE WHEN … END.', 'PostgreSQL allows ORDER BY … LIMIT inside a scalar subquery, just as MySQL does.'],
    practice: 'Return also the date each qualifying user first streamed.',
  },
};
