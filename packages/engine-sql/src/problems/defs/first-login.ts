import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select player_id, min(event_date) as first_login
from activity
group by player_id
order by player_id;`;

export const firstLogin: SqlProblemDef = {
  id: 'first-login',
  title: 'First login of each player',
  catalogueIds: ['lc511'],
  interpreted: true,
  area: 9,
  concepts: ['MIN on dates', 'GROUP BY', 'one row per player', 'MIN versus ORDER BY … LIMIT'],
  tables: [
    {
      name: 'activity',
      meaning: 'One row per day a player logged in to an online game and played. A player appears once per day played.',
      columns: [
        { name: 'player_id', type: 'integer', meaning: 'The player.' },
        { name: 'device_id', type: 'integer', meaning: 'The device they played on that day.' },
        { name: 'event_date', type: 'date', meaning: 'The day they logged in.' },
        { name: 'games_played', type: 'integer', meaning: 'How many games they played that day.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three players; their rows are not stored in date order, so the first row of a player is not always their first login.',
      rows: {
        activity: [
          [1, 2, '2026-03-02', 5],
          [1, 2, '2026-03-01', 6],
          [2, 3, '2026-06-25', 1],
          [3, 1, '2026-03-02', 0],
          [3, 4, '2025-07-03', 5],
        ],
      },
    },
    {
      id: 'single-day',
      name: 'One day each',
      why: 'Every player logged in exactly once, so the minimum of one date is that date.',
      rows: {
        activity: [
          [7, 1, '2026-01-10', 2],
          [8, 1, '2026-01-11', 3],
        ],
      },
    },
    {
      id: 'no-activity',
      name: 'No activity yet',
      why: 'An empty log: GROUP BY forms no groups, so there is no row at all — not a row of NULLs.',
      rows: { activity: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['player_id', 'first_login'],
      rows: [[1, '2026-03-01'], [2, '2026-06-25'], [3, '2025-07-03']],
    },
    'single-day': {
      columns: ['player_id', 'first_login'],
      rows: [[7, '2026-01-10'], [8, '2026-01-11']],
    },
    'no-activity': {
      columns: ['player_id', 'first_login'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each player and the earliest date they logged in.',
      why: 'The first login of a player is the smallest of their login dates.',
      how: 'MIN works on dates as it does on numbers: an earlier date is smaller. With GROUP BY it is taken per player, over that player’s rows only.',
      alternatives: '`order by event_date limit 1` finds the first login of ONE player or of everyone together, not of each player.',
      tradeoff: 'MIN with GROUP BY gives every player in one pass; ORDER BY … LIMIT answers only a single question at a time.',
      when: 'Earliest or latest of something per group: first order, last visit, newest version.',
    },
    {
      line: 2,
      what: 'Reads every login row from the activity table.',
      why: 'All of a player’s rows are needed to know which date is the earliest.',
      how: 'The rows arrive in whatever order they were stored; MIN does not depend on that order, which is why the query is correct even though the table is not sorted.',
      alternatives: 'A WHERE could restrict to a date range first, for a first login within a period.',
      tradeoff: 'Without WHERE the answer is the first login ever; with it, the first in the range.',
      when: 'Reading a log in which each entity has many rows.',
    },
    {
      line: 3,
      what: 'Makes one group per player.',
      why: 'The question asks for one answer for each player.',
      how: 'The sample’s five rows become three groups: player 1 with two rows, player 2 with one and player 3 with two. MIN is then taken inside each group.',
      alternatives: 'Group by player_id and device_id to get the first login per player on each device.',
      tradeoff: 'More grouping columns give finer groups and more rows; group by exactly what the question names.',
      when: 'Any summary with one row per entity.',
    },
    {
      line: 4,
      what: 'Sorts the result by player id and ends the statement.',
      why: 'GROUP BY does not promise any order; a stated order makes the result predictable.',
      how: 'Applied after grouping, to the three result rows.',
      alternatives: '`order by first_login` lists players by when they joined.',
      tradeoff: 'By id is easy to look up; by date tells the story of sign-ups.',
      when: 'Every result a person will read or compare.',
    },
  ],
  alternatives: [
    {
      name: 'Anti-join: the login with no earlier login',
      sql: `select a.player_id, a.event_date as first_login
from activity a
left join activity e on e.player_id = a.player_id and e.event_date < a.event_date
where e.player_id is null
order by a.player_id;`,
      verdict: 'equivalent',
      explanation: 'Keeps each login for which the same player has no earlier login. Because a player has at most one row per day, that is exactly one row per player.',
      readability: 'Longer, but it shows the whole first row, so device_id could be returned as well.',
      performance: 'A self-join; on large logs it needs an index on (player_id, event_date).',
      prefer: 'This shape when the question also wants other columns of the first row (the first device, say).',
    },
    {
      name: 'MAX instead of MIN',
      sql: `select player_id, max(event_date) as first_login
from activity
group by player_id
order by player_id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Returns the LAST login, and labels it as the first. Players with a single login agree, because their first and last dates are the same.',
      readability: 'Identical shape; the label hides the mistake.',
      performance: 'Same.',
      prefer: 'The reference — and test on a player with several logins.',
    },
  ],
  debugging: [
    {
      name: 'Date not grouped or aggregated',
      sql: `select player_id, event_date
from activity
group by player_id;`,
      errorPattern: 'must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: 'SELECT — at `event_date`.',
      why: 'A player has several dates; PostgreSQL will not pick one for you, because it cannot know which you mean.',
      diagnose: 'The message names the column. Ask which of the group’s values you want: the smallest, the largest, all of them?',
      fix: 'Write `min(event_date)`.',
      prevent: 'Every selected column must be grouped or aggregated.',
    },
    {
      name: 'The first row instead of the first date',
      sql: `select player_id, event_date as first_login
from activity
order by player_id
limit 3;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; it returns rows, not one per player, and not the earliest dates.',
      where: 'The missing GROUP BY, and LIMIT standing in for it.',
      why: 'LIMIT cuts the sorted list after three rows; it knows nothing about players. Player 1 appears twice and player 3 is cut off.',
      diagnose: 'Count the players in the result. A player missing, or repeated, means the query never formed groups.',
      fix: 'Group by player_id and take min(event_date).',
      prevent: '“For each X” means GROUP BY X, never LIMIT.',
    },
  ],
  experiments: [
    {
      name: 'Add the latest login beside the first',
      hypothesis: 'MIN and MAX of a player’s dates are equal exactly when the player logged in once.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select player_id, min(event_date) as first_login, max(event_date) as last_login
from activity
group by player_id
order by player_id;`,
      why: 'Player 2 logged in once, so both columns show the same date; players 1 and 3 show two different dates.',
      conclusion: 'One grouping can return several aggregates of the same group.',
      changesResult: true,
    },
    {
      name: 'An earlier login appears',
      hypothesis: 'Adding an earlier login for player 2 moves that player’s first login and nobody else’s.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activity (player_id, device_id, event_date, games_played) values (2, 3, '2026-01-01', 4)"],
      why: 'Player 2’s smallest date is now 2026-01-01.',
      conclusion: 'MIN depends on the values in the group, never on the order rows were added.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A game studio wants to know when each player first logged in, to measure how long players have been around.',
    statement: 'For every player in the activity log, return the player id and the date of their first login, sorted by player id.',
    objective: 'Use MIN on dates with GROUP BY to find the earliest event of each entity.',
    assumptions: ['A player has at most one row per day.', 'No column is NULL.'],
    intuition: 'Put each player’s logins together and keep the earliest date.',
    construction: ['Group the rows by player_id.', 'Take min(event_date) in each group.', 'Name it first_login.', 'Sort by player_id.'],
    processing: 'Logically: FROM activity → GROUP BY player_id → SELECT player_id, MIN(event_date) per group → ORDER BY player_id.',
    complexity: 'One grouping pass over the log: about O(n log n) with sorting, O(n) with hashing.',
    mistakes: ['Selecting event_date without an aggregate.', 'Using ORDER BY … LIMIT for a per-player question.', 'MAX instead of MIN.'],
    hints: ['Which of a player’s dates is the first?', 'Which aggregate returns the smallest value of a group?', 'What must every selected column be, once you group?'],
    edgeCases: ['Rows not stored in date order.', 'A player with one login.', 'No rows at all: no groups, so no result rows.'],
    practice: 'Return, for each player, the device they used on their first login — try the anti-join alternative.',
  },
};
