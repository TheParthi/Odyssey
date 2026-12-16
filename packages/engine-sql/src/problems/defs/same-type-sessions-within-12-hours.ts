import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s1.user_id
from sessions s1
join sessions s2
  on s2.user_id = s1.user_id
 and s2.session_type = s1.session_type
 and s2.session_id <> s1.session_id
where s2.session_start >= s1.session_end
  and s2.session_start <= s1.session_end + interval '12 hours'
group by s1.user_id
order by s1.user_id;`;

export const sameTypeSessionsWithin12Hours: SqlProblemDef = {
  id: 'same-type-sessions-within-12-hours',
  title: 'Users with two same-type sessions at most 12 hours apart',
  catalogueIds: ['lc3060'],
  interpreted: false,
  area: 14,
  concepts: ['self-join pairing a session with a later one', 'timestamp plus interval arithmetic', 'gap measured from one end to the next start', 'GROUP BY to list each user once', 'LAG as the window version'],
  tables: [
    {
      name: 'sessions',
      meaning: 'Sessions on a live-music streaming site. A user either watches (Viewer) or broadcasts (Streamer); one user’s sessions never overlap.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'The user who had the session.' },
        { name: 'session_start', type: 'timestamp', meaning: 'When the session began.' },
        { name: 'session_end', type: 'timestamp', meaning: 'When the session ended, always after it began.' },
        { name: 'session_id', type: 'integer', primaryKey: true, meaning: 'Session number.' },
        { name: 'session_type', type: 'text', meaning: "'Viewer' or 'Streamer' (an ENUM in the MySQL original)." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 1 watches again 9.5 hours after a viewing ends and user 3 streams again 10.5 hours later, so both are listed. User 2’s close sessions are of different types and user 4’s are 23 hours apart.',
      rows: {
        sessions: [
          [1, '2024-05-03 08:00:00', '2024-05-03 10:00:00', 101, 'Viewer'],
          [1, '2024-05-03 19:30:00', '2024-05-03 21:00:00', 102, 'Viewer'],
          [2, '2024-05-04 06:00:00', '2024-05-04 09:00:00', 103, 'Streamer'],
          [2, '2024-05-04 12:00:00', '2024-05-04 13:00:00', 104, 'Viewer'],
          [2, '2024-05-06 10:00:00', '2024-05-06 12:00:00', 105, 'Streamer'],
          [3, '2024-05-02 20:00:00', '2024-05-02 23:30:00', 106, 'Streamer'],
          [3, '2024-05-03 10:00:00', '2024-05-03 11:00:00', 107, 'Streamer'],
          [3, '2024-05-10 18:00:00', '2024-05-10 19:00:00', 108, 'Viewer'],
          [4, '2024-05-01 09:00:00', '2024-05-01 10:00:00', 109, 'Viewer'],
          [4, '2024-05-02 09:00:00', '2024-05-02 10:00:00', 110, 'Viewer'],
        ],
      },
    },
    {
      id: 'twelve-hour-edges',
      name: 'Just inside, just outside, long sessions',
      why: 'User 7’s gap is 11 h 59 min (listed) and user 8’s is 12 h 01 min (not). User 9’s first stream lasts 20 hours, so the end-to-start gap is 2 hours even though the starts are 22 hours apart. User 10’s rows are stored newest first. User 11 only has a different type in between.',
      rows: {
        sessions: [
          [7, '2024-06-01 08:00:00', '2024-06-01 09:00:00', 201, 'Viewer'],
          [7, '2024-06-01 20:59:00', '2024-06-01 22:00:00', 202, 'Viewer'],
          [8, '2024-06-01 08:00:00', '2024-06-01 09:00:00', 203, 'Viewer'],
          [8, '2024-06-01 21:01:00', '2024-06-01 22:00:00', 204, 'Viewer'],
          [9, '2024-06-02 00:00:00', '2024-06-02 20:00:00', 205, 'Streamer'],
          [9, '2024-06-02 22:00:00', '2024-06-02 23:00:00', 206, 'Streamer'],
          [10, '2024-06-05 18:00:00', '2024-06-05 19:00:00', 207, 'Streamer'],
          [10, '2024-06-05 07:00:00', '2024-06-05 08:00:00', 208, 'Streamer'],
          [11, '2024-06-01 00:00:00', '2024-06-01 01:00:00', 209, 'Viewer'],
          [11, '2024-06-01 05:00:00', '2024-06-01 06:00:00', 210, 'Streamer'],
          [11, '2024-06-03 00:00:00', '2024-06-03 01:00:00', 211, 'Viewer'],
        ],
      },
    },
    {
      id: 'no-close-pairs',
      name: 'No close same-type pair',
      why: 'User 12 alternates Viewer and Streamer within hours, and user 13’s same-type sessions are days apart, so nobody qualifies and the correct answer is empty.',
      rows: {
        sessions: [
          [12, '2024-07-01 10:00:00', '2024-07-01 11:00:00', 301, 'Viewer'],
          [12, '2024-07-01 13:00:00', '2024-07-01 14:00:00', 302, 'Streamer'],
          [12, '2024-07-02 13:00:00', '2024-07-02 14:00:00', 303, 'Viewer'],
          [13, '2024-07-01 10:00:00', '2024-07-01 12:00:00', 304, 'Streamer'],
          [13, '2024-07-04 10:00:00', '2024-07-04 12:00:00', 305, 'Streamer'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id'],
      rows: [[1], [3]],
    },
    'twelve-hour-edges': {
      columns: ['user_id'],
      rows: [[7], [9], [10]],
    },
    'no-close-pairs': {
      columns: ['user_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the user who owns the earlier session of a close pair.',
      why: 'The answer is a list of users, and both sessions of a pair belong to the same user.',
      how: 'In the sample the pairs (101, 102) and (106, 107) give users 1 and 3.',
      alternatives: 's2.user_id would give the same value, because the join forces both sessions to one user.',
      tradeoff: 'Taking it from s1 matches the GROUP BY and ORDER BY, keeping the query consistent.',
      when: 'Reporting the owner of a pair found by a self-join.',
    },
    {
      line: 2,
      what: 'Reads every session as s1, the earlier session of a possible pair.',
      why: 'Each session might be followed closely by another one of the same type.',
      how: 'The sample has ten sessions, each tried as the first half of a pair.',
      alternatives: 'A window function can look at the previous session directly instead of pairing rows.',
      tradeoff: 'The self-join is drawable step by step; LAG is shorter but outside this curriculum.',
      when: 'Comparing each row with other rows of the same table.',
    },
    {
      line: 3,
      what: 'Reads the sessions again as s2, the later session of a possible pair.',
      why: 'A gap needs two sessions, so the table is paired with itself.',
      how: 'Session 101 is paired with every other Viewer session of user 1, which is only 102.',
      alternatives: 'An EXISTS subquery in WHERE could look for the later session without a join.',
      tradeoff: 'The join makes both sessions visible in one row, which helps when checking by hand.',
      when: 'Any “two events close together” question.',
    },
    {
      line: 4,
      what: 'Pairs a session only with sessions of the same user.',
      why: 'The two sessions must belong to one person to count as their behaviour.',
      how: 'User 2’s sessions 103, 104 and 105 are never paired with user 3’s sessions.',
      alternatives: 'The condition could sit in WHERE instead; for an inner join the result is the same.',
      tradeoff: 'Keeping the matching rules in ON leaves WHERE for the time test only.',
      when: 'Self-joins that must stay within one entity.',
    },
    {
      line: 5,
      what: 'Requires both sessions to be of the same type.',
      why: 'Only two Viewer sessions or two Streamer sessions count, never one of each.',
      how: 'User 2 streams until 09:00 and watches from 12:00, but the types differ, so no pair forms.',
      alternatives: 'Leaving this out would list user 2, which is the most common mistake here.',
      tradeoff: 'One extra equality keeps the join small and the answer correct.',
      when: 'Pairing events that must share a category.',
    },
    {
      line: 6,
      what: 'Stops a session being paired with itself.',
      why: 'A session cannot be its own following session.',
      how: 'Session 101 is not compared with 101; the time test would reject it anyway, since it ends after it starts.',
      alternatives: 's2.session_id > s1.session_id would also drop self-pairs but would wrongly assume ids follow time.',
      tradeoff: 'The inequality is cheap and states the intent even where the time test already covers it.',
      when: 'Every self-join that pairs distinct rows.',
    },
    {
      line: 7,
      what: 'Requires the later session to start no earlier than the first one ends.',
      why: 'The gap is measured from the end of one session to the start of the next, so s2 must come after s1.',
      how: 'Session 102 starts at 19:30, after 101 ended at 10:00, so the pair can count.',
      alternatives: 'Comparing session_start values would measure start to start, which is a different rule.',
      tradeoff: 'Because one user’s sessions never overlap, this also fixes which session is earlier.',
      when: 'Ordering two events in time before measuring the gap between them.',
    },
    {
      line: 8,
      what: 'Requires the later session to start at most 12 hours after the first one ended.',
      why: 'That is the closeness rule; exactly 12 hours counts as close.',
      how: '101 ends 10:00 and 102 starts 19:30, 9.5 hours later; user 8’s 12 h 01 min gap fails.',
      alternatives: 's2.session_start - s1.session_end <= interval \'12 hours\' compares the gap itself.',
      tradeoff: 'Adding the interval to one column keeps the comparison simple and index-friendly.',
      when: 'Any “within N hours or days” rule on timestamps.',
    },
    {
      line: 9,
      what: 'Collapses all the close pairs of one user into a single row.',
      why: 'A user with several close pairs must still appear only once.',
      how: 'User 1 has one pair and user 3 has one pair, giving two groups.',
      alternatives: 'select distinct s1.user_id does the same de-duplication without grouping.',
      tradeoff: 'GROUP BY leaves room to add a count of close pairs later.',
      when: 'Turning many matching pairs into a list of owners.',
    },
    {
      line: 10,
      what: 'Sorts the users by id and ends the statement.',
      why: 'The question asks for the user ids in ascending order.',
      how: 'User 1 is listed before user 3.',
      alternatives: 'ORDER BY 1 sorts by the first column and gives the same order here.',
      tradeoff: 'Naming the column is clearer and survives changes to the select list.',
      when: 'Whenever a list of ids is returned in a required order.',
    },
  ],
  alternatives: [
    {
      name: 'LAG over each user’s sessions of one type',
      sql: `with ordered as (
  select user_id, session_start,
         lag(session_end) over (partition by user_id, session_type order by session_end) as prev_end
  from sessions
)
select distinct user_id
from ordered
where session_start <= prev_end + interval '12 hours'
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'LAG fetches the end of the previous session of the same user and type, so only consecutive sessions are compared; with non-overlapping sessions that finds the same users.',
      readability: 'Short and reads as “compare with the previous session”, once windows are familiar.',
      performance: 'One sort per user and type instead of a join, which scales better on long histories.',
      prefer: 'This on large data; the self-join while learning, because each pair can be inspected.',
    },
    {
      name: 'Measuring from start to start',
      sql: `select s1.user_id
from sessions s1
join sessions s2
  on s2.user_id = s1.user_id
 and s2.session_type = s1.session_type
 and s2.session_id <> s1.session_id
where s2.session_start > s1.session_start
  and s2.session_start <= s1.session_start + interval '12 hours'
group by s1.user_id
order by s1.user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'twelve-hour-edges'],
      explanation: 'Start-to-start ignores how long the first session lasted: user 3’s 3.5-hour stream pushes the starts 14 hours apart, and user 9’s 20-hour stream hides a 2-hour gap.',
      readability: 'Looks just as reasonable, which is why the gap definition must be pinned down.',
      performance: 'Identical cost; only the rule differs.',
      prefer: 'The reference: the gap is from the end of one session to the start of the next.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting the session type',
      sql: `select s1.user_id
from sessions s1
join sessions s2
  on s2.user_id = s1.user_id
 and s2.session_id <> s1.session_id
where s2.session_start >= s1.session_end
  and s2.session_start <= s1.session_end + interval '12 hours'
group by s1.user_id
order by s1.user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'twelve-hour-edges', 'no-close-pairs'],
      what: 'No error, but users 2, 11 and 12 appear although their close sessions are of different types.',
      where: 'The ON clause no longer requires s2.session_type = s1.session_type.',
      why: 'Any two sessions of one user now pair up, so a Streamer session followed by a Viewer session counts.',
      diagnose: 'Show both session types next to each pair; mixed pairs reveal the missing condition.',
      fix: 'Add s2.session_type = s1.session_type to the join condition.',
      prevent: 'Read the question for every attribute the two rows must share, and list them all in ON.',
    },
    {
      name: 'MySQL DATE_ADD with INTERVAL 12 HOUR',
      sql: `select s1.user_id
from sessions s1
join sessions s2
  on s2.user_id = s1.user_id
 and s2.session_type = s1.session_type
 and s2.session_id <> s1.session_id
where s2.session_start >= s1.session_end
  and s2.session_start <= date_add(s1.session_end, interval 12 hour)
group by s1.user_id
order by s1.user_id;`,
      errorPattern: 'syntax error at or near "12"',
      what: 'PostgreSQL refuses to parse the statement.',
      where: 'interval 12 hour inside date_add(…).',
      why: 'PostgreSQL interval literals are quoted strings such as interval \'12 hours\'; the bare MySQL form is not valid syntax.',
      diagnose: 'The syntax error points at the number 12 right after the word interval.',
      fix: "Write s1.session_end + interval '12 hours'.",
      prevent: 'In PostgreSQL, add intervals with + and always quote the interval text.',
    },
  ],
  experiments: [
    {
      name: 'Tighten the window to 10 hours',
      hypothesis: 'User 3’s 10.5-hour gap no longer counts, while user 1’s 9.5-hour gap still does.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select s1.user_id
from sessions s1
join sessions s2
  on s2.user_id = s1.user_id
 and s2.session_type = s1.session_type
 and s2.session_id <> s1.session_id
where s2.session_start >= s1.session_end
  and s2.session_start <= s1.session_end + interval '10 hours'
group by s1.user_id
order by s1.user_id;`,
      why: 'Only the threshold changed; user 3’s pair now falls outside it.',
      conclusion: 'The interval is the single knob that defines “close”.',
      changesResult: true,
    },
    {
      name: 'Drop the self-pair guard',
      hypothesis: 'Removing s2.session_id <> s1.session_id changes nothing, because a session never starts after it ends.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select s1.user_id
from sessions s1
join sessions s2
  on s2.user_id = s1.user_id
 and s2.session_type = s1.session_type
where s2.session_start >= s1.session_end
  and s2.session_start <= s1.session_end + interval '12 hours'
group by s1.user_id
order by s1.user_id;`,
      why: 'A self-pair would need session_start >= session_end for the same row, which no session satisfies.',
      conclusion: 'The guard is documentation here, but it matters when the time test allows equality between a row and itself.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A live-music streaming site wants to find habitual users: people who come back for the same kind of session, watching or broadcasting, within half a day.',
    statement: 'Return the user_id of every user who has two sessions of the same type where the later one starts at most 12 hours after the earlier one ends. List each user once, ordered by user_id.',
    objective: 'Pair rows of one table with a self-join and compare timestamps using interval arithmetic.',
    assumptions: ['The gap is measured from the end of the earlier session to the start of the later one.', 'A gap of exactly 12 hours counts as within 12 hours; no case here sits exactly on 12 hours.', 'One user’s sessions never overlap.'],
    intuition: 'For each session, look for another session of the same user and type that begins soon after it finishes. Anyone with such a pair is listed.',
    construction: ['Join sessions to itself on user and type, excluding the same session.', 'Keep pairs where the second starts after the first ends.', 'Keep pairs where that gap is at most 12 hours.', 'Group by user and sort.'],
    processing: 'FROM sessions s1 JOIN sessions s2 ON same user, same type, different session → WHERE the gap is between 0 and 12 hours → GROUP BY user → SELECT → ORDER BY.',
    complexity: 'The self-join compares each session with the same user’s other sessions of that type: about O(n · k) for k sessions per user and type.',
    mistakes: ['Forgetting that both sessions must be of the same type.', 'Measuring start to start instead of end to start.', 'Writing MySQL DATE_ADD(…, INTERVAL 12 HOUR).'],
    hints: ['Which columns must two sessions share to form a pair?', 'Where does the gap begin: at a start or at an end?', 'How do you add 12 hours to a timestamp in PostgreSQL?'],
    edgeCases: ['A gap just under 12 hours and one just over.', 'A very long first session that ends shortly before the next.', 'Rows stored out of time order.', 'Close sessions of different types only: empty result.'],
    postgresNotes: ['MySQL DATE_ADD(t, INTERVAL 12 HOUR) becomes t + interval \'12 hours\' in PostgreSQL.', 'MySQL ENUM(\'Viewer\', \'Streamer\') becomes text, optionally with a CHECK constraint or a PostgreSQL enum type.', 'Subtracting two timestamps in PostgreSQL gives an interval, not a number of hours as TIMESTAMPDIFF does in MySQL.'],
    practice: 'Also return, for each listed user, the shortest same-type gap they had, as an interval.',
  },
};
