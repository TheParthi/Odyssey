import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select a.player_id, a.device_id
from activity a
where a.event_date = (select min(f.event_date) from activity f where f.player_id = a.player_id)
order by a.player_id;`;

export const firstLoginDevice: SqlProblemDef = {
  id: 'first-login-device',
  title: 'Device of each player’s first login',
  catalogueIds: ['lc512', 'tuf65'],
  interpreted: false,
  area: 14,
  concepts: ['the first row per group with a correlated MIN', 'reading another column from that first row', 'ROW_NUMBER as the window version', 'why MIN(device_id) is not the first device'],
  tables: [
    {
      name: 'activity',
      meaning: 'Daily log of a puzzle game: one row per player per day they logged in, with the device they used that day.',
      columns: [
        { name: 'player_id', type: 'integer', primaryKey: true, meaning: 'The player who logged in.' },
        { name: 'device_id', type: 'integer', meaning: 'The phone or tablet the player logged in from that day.' },
        { name: 'event_date', type: 'date', primaryKey: true, meaning: 'The day of the login.' },
        { name: 'games_played', type: 'integer', meaning: 'How many puzzles the player started that day (may be 0).' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Player 5 started on device 31 and later moved to device 12, so the answer is 31, not the smaller 12. Player 8 has one login on device 44; player 9 used device 7 throughout.',
      rows: {
        activity: [
          [5, 31, '2023-06-03', 4],
          [5, 12, '2023-06-10', 2],
          [5, 12, '2023-07-01', 6],
          [8, 44, '2023-06-15', 1],
          [9, 7, '2023-05-28', 3],
          [9, 7, '2023-05-29', 0],
        ],
      },
    },
    {
      id: 'year-edge-device-switch',
      name: 'Logins across New Year, rows out of order',
      why: 'Player 3’s rows are stored newest first and the first login is on 2022-12-31 on device 90; player 4 logs in on 2023-01-01 with device 2. The earliest date must win, not the first stored row or the smallest device.',
      rows: {
        activity: [
          [3, 15, '2023-01-02', 5],
          [3, 90, '2022-12-31', 0],
          [3, 15, '2023-01-01', 2],
          [4, 2, '2023-01-01', 1],
          [4, 60, '2023-01-03', 8],
        ],
      },
    },
    {
      id: 'no-logins',
      name: 'No logins recorded',
      why: 'An empty activity log has no players in it, so there is no first device to report and the answer is empty.',
      rows: { activity: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['player_id', 'device_id'],
      rows: [[5, 31], [8, 44], [9, 7]],
    },
    'year-edge-device-switch': {
      columns: ['player_id', 'device_id'],
      rows: [[3, 90], [4, 2]],
    },
    'no-logins': {
      columns: ['player_id', 'device_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the player and the device of the row that survives the filter.',
      why: 'Only one row per player survives, and its device is the device of the first login.',
      how: 'For player 5 the surviving row is (5, 31, 2023-06-03), so the output is 5 and 31.',
      alternatives: 'min(device_id) grouped by player would give 12 for player 5, which is wrong.',
      tradeoff: 'Reading the column from the chosen row keeps device and date from the same login.',
      when: 'Whenever a value must come from the first or last row of a group.',
    },
    {
      line: 2,
      what: 'Reads every login row, calling the table `a`.',
      why: 'Each login is a candidate; the WHERE clause keeps the first one per player.',
      how: 'The six sample rows are each tested against their player’s earliest date.',
      alternatives: 'Starting from a grouped list of first dates needs a join back to activity.',
      tradeoff: 'A filter on the raw rows avoids a derived table, at the cost of a subquery per row.',
      when: 'Picking whole rows that satisfy a per-group condition.',
    },
    {
      line: 3,
      what: 'Keeps a login only when its date is that player’s earliest login date.',
      why: 'The first login is the row with the smallest event_date for the player.',
      how: 'Player 5’s earliest date is 2023-06-03, so only the device-31 row is kept; the 2023-06-10 and 2023-07-01 rows fail.',
      alternatives: 'row_number() over (partition by player_id order by event_date) = 1 does the same with a window.',
      tradeoff: 'The correlated MIN is drawable step by step; the window reads the table once.',
      when: 'First-or-last-row-per-group questions where (group, date) is unique.',
    },
    {
      line: 4,
      what: 'Lists players by number and ends the statement.',
      why: 'Any order is accepted; player order makes the output easy to check.',
      how: 'Sorts players 5, 8 and 9 into ascending order.',
      alternatives: 'Ordering by device_id would group players who started on the same device.',
      tradeoff: 'Key order is neutral and deterministic for comparing results.',
      when: 'Presenting a per-player list for a person to read.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER per player',
      sql: `select player_id, device_id
from (
  select player_id, device_id,
         row_number() over (partition by player_id order by event_date) as rn
  from activity
) ranked
where rn = 1
order by player_id;`,
      verdict: 'equivalent',
      explanation: 'Numbers each player’s logins from earliest to latest and keeps number 1.',
      readability: 'The usual modern pattern for “first row per group”.',
      performance: 'One sort of the table by player and date.',
      prefer: 'This on large tables; the correlated MIN when the steps should be traced.',
    },
    {
      name: 'Pairs of player and first date',
      sql: `select player_id, device_id
from activity
where (player_id, event_date) in (select player_id, min(event_date) from activity group by player_id)
order by player_id;`,
      verdict: 'equivalent',
      explanation: 'Builds the list of (player, first date) pairs once and keeps the rows that match a pair.',
      readability: 'Reads as “rows whose player and date are a first login”.',
      performance: 'The grouped list is computed once instead of once per row.',
      prefer: 'A good choice when correlated subqueries are slow.',
    },
    {
      name: 'Smallest device per player',
      sql: `select player_id, min(device_id) as device_id
from activity
group by player_id
order by player_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'year-edge-device-switch'],
      explanation: 'MIN looks at device numbers, not dates, so it returns the lowest-numbered device the player ever used.',
      readability: 'Short and tempting.',
      performance: 'Cheaper, but answers a different question.',
      prefer: 'The reference: the device must come from the earliest row.',
    },
  ],
  debugging: [
    {
      name: 'Selecting the device next to MIN(date)',
      sql: `select player_id, device_id, min(event_date)
from activity
group by player_id;`,
      errorPattern: 'column "activity.device_id" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`device_id` in the select list of a query grouped by player_id.',
      why: 'A player’s group holds several devices; MIN(event_date) does not tell PostgreSQL to take the device from that row. Old MySQL modes returned an arbitrary one.',
      diagnose: 'A “must appear in the GROUP BY clause or be used in an aggregate function” error.',
      fix: 'Find the first date per player, then read the device from the row with that date.',
      prevent: 'Remember that an aggregate returns a value, not the row it came from.',
    },
    {
      name: 'Latest instead of earliest',
      sql: `select a.player_id, a.device_id
from activity a
where a.event_date = (select max(f.event_date) from activity f where f.player_id = a.player_id)
order by a.player_id;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edge-device-switch'],
      what: 'No error; players who switched devices show their current device.',
      where: '`max(f.event_date)` in the subquery.',
      why: 'MAX picks the most recent login, so player 5 shows device 12 instead of 31.',
      diagnose: 'Players who changed device report the newer one; players who never switched look right.',
      fix: 'Use MIN for the first login.',
      prevent: 'Test with a player who changed device, since only they reveal the mistake.',
    },
  ],
  experiments: [
    {
      name: 'Player 9 had an even earlier login on a tablet',
      hypothesis: 'Adding an older login on device 50 changes player 9’s first device from 7 to 50.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activity (player_id, device_id, event_date, games_played) values (9, 50, '2023-05-20', 1)"],
      why: 'The earliest date for player 9 is now 2023-05-20, and that row’s device is 50.',
      conclusion: 'The answer follows the earliest row, whatever device it happens to have.',
      changesResult: true,
    },
    {
      name: 'NOT EXISTS an earlier login',
      hypothesis: 'Keeping rows with no earlier login for the same player gives the same answer as matching the MIN.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select a.player_id, a.device_id
from activity a
where not exists (select 1 from activity f where f.player_id = a.player_id and f.event_date < a.event_date)
order by a.player_id;`,
      why: 'A row is the earliest exactly when no row of the same player is earlier.',
      conclusion: '“Equal to the minimum” and “nothing smaller exists” are two spellings of the same test.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A puzzle-game studio wants to know which device each player first logged in from, to see which phones bring in new players.',
    statement: 'Return player_id and device_id for every player in the activity log, where device_id is the device used on that player’s earliest login date. Any order is accepted.',
    objective: 'Pick the first row per group with a correlated MIN and read another column from that row.',
    assumptions: ['(player_id, event_date) is unique, so each player has exactly one earliest row.', 'Every player in the answer has at least one login.'],
    intuition: 'For each login, ask “is this the earliest day this player ever logged in?” and keep it only if so; its device is the answer.',
    construction: ['Read every login row.', 'Find the player’s earliest date with a correlated MIN.', 'Keep the row on that date and return its player and device.'],
    processing: 'FROM activity → WHERE event_date = correlated MIN for the same player → SELECT player and device → ORDER BY player_id.',
    complexity: 'O(n²) without an index on (player_id, event_date); with one, each lookup is a quick index probe.',
    mistakes: ['Using MIN(device_id), which ignores dates.', 'Grouping by player and selecting device_id, which PostgreSQL rejects.', 'Using MAX and getting the latest device.'],
    hints: ['Which row holds player 5’s first login?', 'Does the smallest device number tell you anything about dates?', 'How can you compare a row’s date with the smallest date of the same player?'],
    edgeCases: ['A player with one login: that device.', 'A player who switched to a smaller-numbered device later.', 'Rows stored out of date order.', 'An empty log: empty.'],
    postgresNotes: ['MySQL without ONLY_FULL_GROUP_BY lets you select device_id next to MIN(event_date) and returns an arbitrary device; PostgreSQL rejects it.', 'PostgreSQL also offers DISTINCT ON (player_id) … ORDER BY player_id, event_date, which MySQL does not have.'],
    practice: 'Return the device of each player’s most recent login and how many games they played that day.',
  },
};
