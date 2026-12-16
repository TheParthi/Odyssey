import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select round(count(*)::numeric / nullif((select count(distinct player_id) from activity), 0), 2) as fraction
from activity a
where a.event_date = (select min(f.event_date) from activity f where f.player_id = a.player_id) + 1;`;

export const nextDayReturn: SqlProblemDef = {
  id: 'next-day-return',
  title: 'Share of players who came back the next day',
  catalogueIds: ['lc550'],
  interpreted: false,
  area: 14,
  concepts: ['first event per player', 'date + 1 is the next day', 'a ratio of two counts', 'numeric division and ROUND', 'NULLIF to avoid dividing by zero'],
  tables: [
    {
      name: 'activity',
      meaning: 'One row per player per day they played a mobile puzzle game.',
      columns: [
        { name: 'player_id', type: 'integer', primaryKey: true, meaning: 'The player.' },
        { name: 'device_id', type: 'integer', meaning: 'The phone they played on that day.' },
        { name: 'event_date', type: 'date', primaryKey: true, meaning: 'The day they played; at most one row per player per day.' },
        { name: 'games_played', type: 'integer', meaning: 'Games finished that day.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three players. Player 1 played on 3 and 4 March (came back), player 2 on 3 and 6 March (not the next day), player 3 only once: 1 of 3 players, 0.33.',
      rows: {
        activity: [
          [1, 21, '2026-03-03', 4],
          [1, 21, '2026-03-04', 2],
          [2, 22, '2026-03-03', 1],
          [2, 22, '2026-03-06', 5],
          [3, 23, '2026-03-05', 3],
        ],
      },
    },
    {
      id: 'month-edge',
      name: 'First day at the end of a month',
      why: 'Player 7 started on 31 January and returned on 1 February — the next day across a month boundary — and player 8 returned on a later day only: 1 of 2, 0.50.',
      rows: {
        activity: [
          [7, 31, '2026-01-31', 2],
          [7, 31, '2026-02-01', 6],
          [8, 32, '2026-01-30', 1],
          [8, 32, '2026-02-01', 1],
          [8, 32, '2026-02-02', 4],
        ],
      },
    },
    {
      id: 'no-players',
      name: 'No activity at all',
      why: 'With no players there is no fraction to compute; dividing by zero players would fail, so the answer is one row holding NULL.',
      rows: { activity: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['fraction'],
      rows: [['0.33']],
    },
    'month-edge': {
      columns: ['fraction'],
      rows: [['0.50']],
    },
    'no-players': {
      columns: ['fraction'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Divides the number of returning players by the number of all players and rounds to two decimals.',
      why: 'The question asks for a fraction of all players, as a decimal with two places.',
      how: '`::numeric` makes the division exact (1 / 3 would be 0 in integers); NULLIF turns a zero player count into NULL so there is no division-by-zero error.',
      alternatives: 'Multiplying by 1.0 instead of casting also avoids integer division.',
      tradeoff: 'The cast is explicit; 1.0 is shorter but easier to overlook.',
      when: 'Any ratio of two counts in PostgreSQL.',
    },
    {
      line: 2,
      what: 'Reads every activity row, calling the table `a`.',
      why: 'Each row is tested: is it the day right after this player’s first day?',
      how: 'Five rows in the sample, for three players.',
      alternatives: 'Starting from a per-player summary of first days (see the alternatives) works too.',
      tradeoff: 'Testing rows directly keeps the query to one level of nesting.',
      when: 'Finding rows that stand in a relation to a per-group value.',
    },
    {
      line: 3,
      what: 'Keeps a row only if its date is exactly one day after the player’s first date.',
      why: 'Those rows are the players who came back the next day; each player has at most one such row.',
      how: 'The subquery finds the player’s earliest date; adding 1 to a date gives the next calendar day, across month ends too.',
      alternatives: '`… = min(...) + interval \'1 day\'` works but turns the date into a timestamp.',
      tradeoff: 'date + integer stays a date and is the simplest form in PostgreSQL.',
      when: 'Day-after or retention questions.',
    },
  ],
  alternatives: [
    {
      name: 'First days in a derived table',
      sql: `select round(count(a.player_id)::numeric / nullif(count(*), 0), 2) as fraction
from (
  select player_id, min(event_date) as first_day
  from activity
  group by player_id
) f
left join activity a on a.player_id = f.player_id and a.event_date = f.first_day + 1;`,
      verdict: 'equivalent',
      explanation: 'One row per player with their first day; the LEFT JOIN finds a next-day row when there is one. count(a.player_id) counts returners, count(*) counts players.',
      readability: 'Clear structure: one row per player, then a yes/no per player.',
      performance: 'One grouping pass and one join instead of a subquery per row.',
      prefer: 'This one on large tables.',
    },
    {
      name: 'Integer division',
      sql: `select round(count(*) / nullif((select count(distinct player_id) from activity), 0), 2) as fraction
from activity a
where a.event_date = (select min(f.event_date) from activity f where f.player_id = a.player_id) + 1;`,
      verdict: 'differs',
      differsOn: ['sample', 'month-edge'],
      explanation: 'Both counts are whole numbers, so PostgreSQL divides as integers: 1 / 3 and 1 / 2 both become 0.',
      readability: 'Looks right; in MySQL it is right.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Any two consecutive days',
      sql: `select round(count(distinct a.player_id)::numeric / nullif((select count(distinct player_id) from activity), 0), 2) as fraction
from activity a
join activity b on b.player_id = a.player_id and b.event_date = a.event_date + 1;`,
      errorPattern: null,
      differsOn: ['month-edge'],
      what: 'No error; a player who played two days in a row later on also counts.',
      where: 'The join looks for any pair of consecutive days, not the day after the first one.',
      why: 'Player 8 played 1 and 2 February — consecutive, but not right after their first day (30 January).',
      diagnose: 'Find a counted player and check their first day.',
      fix: 'Anchor the test on each player’s minimum date.',
      prevent: 'Retention is measured from the first event; say which event the “next day” is after.',
    },
    {
      name: 'MySQL DATE_ADD',
      sql: `select count(*)
from activity a
where a.event_date = date_add((select min(f.event_date) from activity f where f.player_id = a.player_id), interval 1 day);`,
      errorPattern: 'syntax error at or near "1"',
      what: 'PostgreSQL refuses the statement.',
      where: '`date_add(…, interval 1 day)`.',
      why: 'DATE_ADD with INTERVAL 1 DAY is MySQL syntax; PostgreSQL writes date + 1 or date + interval \'1 day\'.',
      diagnose: 'A syntax error near the number inside an INTERVAL usually means MySQL interval syntax.',
      fix: 'Write `(select min(…)) + 1`.',
      prevent: 'In PostgreSQL, add whole days to a date with +.',
    },
  ],
  experiments: [
    {
      name: 'Player 3 comes back',
      hypothesis: 'A next-day row for player 3 raises the fraction from 0.33 to 0.67.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activity (player_id, device_id, event_date, games_played) values (3, 23, '2026-03-06', 1)"],
      why: 'Player 3’s first day is 5 March, so 6 March is the next day: 2 of 3 players.',
      conclusion: 'Only the day right after the first day counts.',
      changesResult: true,
    },
    {
      name: 'Show each player’s first day and whether they returned',
      hypothesis: 'A per-player view makes the 1-in-3 visible.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select f.player_id, f.first_day, (a.player_id is not null) as came_back
from (select player_id, min(event_date) as first_day from activity group by player_id) f
left join activity a on a.player_id = f.player_id and a.event_date = f.first_day + 1
order by f.player_id;`,
      why: 'Player 1 came back; players 2 and 3 did not.',
      conclusion: 'Checking the per-player rows first makes the final ratio easy to trust.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A puzzle game measures day-one retention: of all players, what share played again the day after their first day?',
    statement: 'Return one row with fraction: the number of players who played on the day right after their first day, divided by the number of players, rounded to two decimals. With no players, return NULL.',
    objective: 'Combine a per-player first date with date arithmetic and compute a rounded ratio without integer division.',
    assumptions: ['A player has at most one row per day.', 'Dates have no time part.'],
    intuition: 'Find each player’s first day; a player counts if they also have a row on the next day. Divide by how many players there are.',
    construction: ['For each row, find the player’s first date with a subquery.', 'Keep rows dated the day after it.', 'Count them.', 'Divide by the number of distinct players as numeric.', 'Round to two places.'],
    processing: 'FROM activity a → WHERE runs the first-day subquery per row and keeps day-after rows → SELECT divides their count by the player count → one row.',
    complexity: 'The correlated subquery reads the player’s rows for every row: O(n²) worst case; the derived-table version is O(n).',
    mistakes: ['Integer division in PostgreSQL (1 / 3 = 0).', 'Counting any two consecutive days instead of the day after the first.', 'MySQL DATE_ADD … INTERVAL 1 DAY syntax.'],
    hints: ['What is each player’s first day?', 'What is that date plus 1?', 'What is 1 / 3 in PostgreSQL?'],
    edgeCases: ['A first day at the end of a month: the next day is the 1st.', 'A return two days later does not count.', 'No players: NULL.'],
    postgresNotes: [
      'Integer / integer truncates in PostgreSQL; cast one side to numeric.',
      'MySQL’s DATE_ADD(d, INTERVAL 1 DAY) or DATEDIFF become d + 1 and d2 − d1 in PostgreSQL.',
      'ROUND(x, 2) needs a numeric x in PostgreSQL.',
    ],
    practice: 'Compute day-seven retention: the share of players who played exactly seven days after their first day.',
  },
};
