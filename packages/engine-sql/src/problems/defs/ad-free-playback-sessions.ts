import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.session_id
from playback p
left join ads a on a.customer_id = p.customer_id
               and a.timestamp between p.start_time and p.end_time
where a.ad_id is null
order by p.session_id;`;

export const adFreePlaybackSessions: SqlProblemDef = {
  id: 'ad-free-playback-sessions',
  title: 'Playback sessions without an ad',
  catalogueIds: ['lc1809'],
  interpreted: false,
  area: 11,
  concepts: [
    'anti-join: LEFT JOIN … WHERE right side IS NULL',
    'a join condition that tests an interval (BETWEEN)',
    'both match conditions belong in ON, not WHERE',
    'NOT EXISTS as the direct form of “no such row”',
  ],
  tables: [
    {
      name: 'playback',
      meaning: 'Viewing sessions on a streaming service, measured in seconds since the start of the day. One customer’s sessions never overlap.',
      columns: [
        { name: 'session_id', type: 'integer', primaryKey: true, meaning: 'The session’s number.' },
        { name: 'customer_id', type: 'integer', meaning: 'The customer who was watching.' },
        { name: 'start_time', type: 'integer', meaning: 'Second the session started; the session includes this second.' },
        { name: 'end_time', type: 'integer', meaning: 'Second the session ended; the session includes this second too.' },
      ],
    },
    {
      name: 'ads',
      meaning: 'Adverts the service showed, each to one customer at one moment.',
      columns: [
        { name: 'ad_id', type: 'integer', primaryKey: true, meaning: 'The advert impression’s number.' },
        { name: 'customer_id', type: 'integer', meaning: 'The customer the advert was shown to.' },
        { name: 'timestamp', type: 'integer', meaning: 'Second the advert was shown, on the same clock as the sessions.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Session 1 had an advert at second 18 and is excluded. Customer 502’s advert at 50 falls between their sessions, and the adverts at 60 and 95 fall outside the other sessions, so sessions 2, 3, 4 and 5 are ad-free.',
      rows: {
        playback: [
          [1, 501, 10, 25],
          [2, 501, 40, 55],
          [3, 502, 5, 30],
          [4, 503, 60, 90],
          [5, 502, 70, 72],
        ],
        ads: [
          [101, 501, 18],
          [102, 502, 50],
          [103, 503, 95],
          [104, 501, 60],
        ],
      },
    },
    {
      id: 'inclusive-ends',
      name: 'Adverts on the boundaries',
      why: 'Adverts exactly at the last second of session 11 and the first second of session 12 count as shown during them. Session 13’s range contains another customer’s advert, which does not count; the advert at 21 is one second after session 14.',
      rows: {
        playback: [
          [11, 601, 100, 120],
          [12, 601, 130, 150],
          [13, 602, 100, 200],
          [14, 603, 10, 20],
        ],
        ads: [
          [201, 601, 120],
          [202, 601, 130],
          [203, 604, 150],
          [204, 603, 21],
        ],
      },
    },
    {
      id: 'every-session-interrupted',
      name: 'Every session interrupted',
      why: 'Each session has an advert inside it, one of them on its very first second, so no session is ad-free and the answer is empty.',
      rows: {
        playback: [
          [21, 701, 1, 9],
          [22, 702, 3, 4],
        ],
        ads: [
          [301, 701, 5],
          [302, 702, 3],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['session_id'],
      rows: [[2], [3], [4], [5]],
    },
    'inclusive-ends': {
      columns: ['session_id'],
      rows: [[13], [14]],
    },
    'every-session-interrupted': {
      columns: ['session_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of each session that survives the filter.',
      why: 'The question asks only for session ids, one per ad-free session.',
      how: 'For the sample this produces sessions 2, 3, 4 and 5.',
      alternatives: 'DISTINCT is not needed: a session with no advert keeps exactly one NULL-padded row.',
      tradeoff: 'Adding DISTINCT would be harmless but hides how the anti-join works.',
      when: 'Listing the members of a table that have no matching row elsewhere.',
    },
    {
      line: 2,
      what: 'Reads every playback session, calling the table p.',
      why: 'The answer is a subset of sessions, so sessions are the driving table.',
      how: 'The sample has five sessions belonging to customers 501, 502 and 503.',
      alternatives: 'Starting from ads could only ever find sessions that do have adverts.',
      tradeoff: 'Start from the table whose rows can appear in the answer.',
      when: 'Any “which X has no Y” question.',
    },
    {
      line: 3,
      what: 'Attaches adverts shown to the same customer, keeping sessions that get none.',
      why: 'Only that customer’s own adverts can interrupt their session; a LEFT JOIN keeps unmatched sessions.',
      how: 'Session 1 (customer 501) is matched to advert 101; session 3 (customer 502) finds no advert in range.',
      alternatives: 'NOT EXISTS (select 1 from ads a where …) states the same test without a join.',
      tradeoff: 'The anti-join is drawable as one SELECT; NOT EXISTS reads more like the question.',
      when: 'Matching rows that belong to the same owner.',
    },
    {
      line: 4,
      what: 'Requires the advert’s second to fall inside the session, including both end seconds.',
      why: 'Sessions are inclusive intervals, and BETWEEN includes both bounds.',
      how: 'Advert 101 at 18 lies in 10–25 and matches session 1; advert 104 at 60 is after 40–55 and matches nothing.',
      alternatives: 'a.timestamp >= p.start_time and a.timestamp <= p.end_time is the same test written out.',
      tradeoff: 'BETWEEN is compact, but its inclusiveness must be what the question wants.',
      when: 'Testing whether a point in time falls within a closed range.',
    },
    {
      line: 5,
      what: 'Keeps only sessions for which the join found no advert at all.',
      why: 'A session that matched no advert has NULL in every ads column after the LEFT JOIN.',
      how: 'Session 1 has a.ad_id = 101 and is dropped; sessions 2–5 have a.ad_id NULL and stay.',
      alternatives: 'Testing any non-null ads column, such as a.customer_id, works the same way.',
      tradeoff: 'Testing the primary key is safest because it can never be NULL in a real match.',
      when: 'The filter step of every LEFT JOIN anti-join.',
    },
    {
      line: 6,
      what: 'Sorts the surviving sessions by number and ends the statement.',
      why: 'Any order is accepted; numeric order makes the answer easy to check.',
      how: 'The sample answer comes out as 2, 3, 4, 5.',
      alternatives: 'Ordering by customer_id then start_time would group each customer’s sessions.',
      tradeoff: 'Key order is the simplest deterministic choice.',
      when: 'Returning a list of ids where the order is not part of the question.',
    },
  ],
  alternatives: [
    {
      name: 'NOT EXISTS',
      sql: `select p.session_id
from playback p
where not exists (
  select 1 from ads a
  where a.customer_id = p.customer_id
    and a.timestamp between p.start_time and p.end_time
)
order by p.session_id;`,
      verdict: 'equivalent',
      explanation: 'For each session, look for an advert of the same customer inside its interval and keep the session only when there is none.',
      readability: 'Reads almost word for word like the question.',
      performance: 'PostgreSQL plans NOT EXISTS as an anti-join, so it costs the same.',
      prefer: 'This in everyday code; the LEFT JOIN form when you also want to see the joined rows.',
    },
    {
      name: 'Forgetting to match the customer',
      sql: `select p.session_id
from playback p
left join ads a on a.timestamp between p.start_time and p.end_time
where a.ad_id is null
order by p.session_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'inclusive-ends'],
      explanation: 'Any customer’s advert that happens to fall inside the interval now removes the session, even though this viewer never saw it.',
      readability: 'Shorter, and wrong.',
      performance: 'Joins more rows, since every advert is compared with every session.',
      prefer: 'The reference: an advert only interrupts the customer it was shown to.',
    },
  ],
  debugging: [
    {
      name: 'Strict inequalities drop the boundary seconds',
      sql: `select p.session_id
from playback p
left join ads a on a.customer_id = p.customer_id
               and a.timestamp > p.start_time and a.timestamp < p.end_time
where a.ad_id is null
order by p.session_id;`,
      errorPattern: null,
      differsOn: ['inclusive-ends', 'every-session-interrupted'],
      what: 'No error, but sessions with an advert on their first or last second are reported as ad-free.',
      where: 'The `>` and `<` comparisons in the join condition.',
      why: 'The session interval includes both ends; strict comparisons exclude them.',
      diagnose: 'Check an advert whose timestamp equals start_time or end_time and see whether its session is excluded.',
      fix: 'Use BETWEEN, or >= and <=.',
      prevent: 'Read whether an interval is open or closed before writing its comparison.',
    },
    {
      name: 'Interval test moved to WHERE',
      sql: `select p.session_id
from playback p
left join ads a on a.customer_id = p.customer_id
where a.ad_id is null
  and a.timestamp between p.start_time and p.end_time
order by p.session_id;`,
      errorPattern: null,
      differsOn: ['sample', 'inclusive-ends'],
      what: 'No error, but the answer is always empty.',
      where: 'The BETWEEN test sits in WHERE instead of ON.',
      why: 'After the filter a.ad_id is NULL, a.timestamp is NULL too, so BETWEEN is never true and every row is removed.',
      diagnose: 'An anti-join that returns nothing even for sessions with no adverts at all.',
      fix: 'Put every condition that defines a match in the ON clause; only the IS NULL test belongs in WHERE.',
      prevent: 'In a LEFT JOIN, conditions on the right table go in ON unless you mean to discard unmatched rows.',
    },
    {
      name: 'Unqualified customer_id',
      sql: `select session_id
from playback p
left join ads a on a.customer_id = p.customer_id
where customer_id is not null and a.ad_id is null;`,
      errorPattern: 'column reference "customer_id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: '`customer_id` in WHERE, with no table alias.',
      why: 'Both playback and ads have a customer_id column, so PostgreSQL cannot tell which one is meant.',
      diagnose: 'The error names the ambiguous column.',
      fix: 'Qualify it as p.customer_id or a.customer_id.',
      prevent: 'Qualify every column with its alias once two tables are joined.',
    },
  ],
  experiments: [
    {
      name: 'An advert on session 3’s last second',
      hypothesis: 'Showing customer 502 an advert at second 30, the last second of session 3, removes session 3 from the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into ads (ad_id, customer_id, timestamp) values (105, 502, 30)'],
      changesResult: true,
      why: 'BETWEEN includes the end second, so the new advert matches session 3 and its row no longer has a NULL ad_id.',
      conclusion: 'The boundary second belongs to the session; a closed interval needs inclusive comparisons.',
    },
    {
      name: 'BETWEEN written out',
      hypothesis: 'Replacing BETWEEN with >= and <= changes nothing.',
      caseId: 'inclusive-ends',
      before: REFERENCE,
      after: `select p.session_id
from playback p
left join ads a on a.customer_id = p.customer_id
               and a.timestamp >= p.start_time and a.timestamp <= p.end_time
where a.ad_id is null
order by p.session_id;`,
      changesResult: false,
      why: 'x BETWEEN a AND b is defined as x >= a AND x <= b, including both boundaries.',
      conclusion: 'BETWEEN is shorthand for a closed interval, even on the boundary case.',
    },
  ],
  teaching: {
    scenario: 'A streaming service promises some subscribers uninterrupted viewing and wants to find which viewing sessions really had no advert shown during them.',
    statement: 'Return the session_id of every playback session during which its own customer was shown no advert. A session covers start_time to end_time, both included. Any order is accepted.',
    objective: 'Write an anti-join whose match needs two conditions, an equality and an interval test, both in the ON clause.',
    assumptions: [
      'One customer’s sessions never overlap.',
      'Times are whole seconds on one shared clock.',
      'An advert shown to another customer never interrupts this session.',
    ],
    intuition: 'For each session, look for an advert of the same customer whose time lies inside the session. Sessions where that search finds nothing are the answer.',
    construction: [
      'Start from playback.',
      'LEFT JOIN ads on the same customer and a timestamp between the session’s start and end.',
      'Keep rows where the ads side is NULL.',
      'Return session_id.',
    ],
    processing: 'FROM playback → LEFT JOIN ads (same customer, time inside the interval) → WHERE ad_id IS NULL → SELECT session_id → ORDER BY.',
    complexity: 'One anti-join: with an index on ads(customer_id, timestamp) roughly O(sessions × log ads); without one, sessions × ads comparisons.',
    mistakes: [
      'Matching adverts of any customer.',
      'Using strict < and > on an inclusive interval.',
      'Putting the interval test in WHERE, which empties the answer.',
    ],
    hints: [
      'Which adverts can interrupt session 3?',
      'What does a session with no matching advert look like after a LEFT JOIN?',
      'Is the end second part of the session?',
    ],
    edgeCases: [
      'Advert exactly on start_time or end_time: the session is interrupted.',
      'Another customer’s advert in the same range: ignored.',
      'A customer with no adverts at all: all their sessions qualify.',
      'Every session interrupted: empty answer.',
    ],
    postgresNotes: [
      'timestamp is a type name in PostgreSQL but not a reserved word, so it can be used as a column name without quotes.',
      'BETWEEN is inclusive in both PostgreSQL and MySQL.',
    ],
    practice: 'Also return, for every interrupted session, how many adverts were shown during it.',
  },
};
