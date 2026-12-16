import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select a.player_id,
       a.event_date,
       (select sum(b.games_played)
        from activity b
        where b.player_id = a.player_id
          and b.event_date <= a.event_date) as games_played_so_far
from activity a
order by a.player_id, a.event_date;`;

export const runningGamesTotal: SqlProblemDef = {
  id: 'running-games-total',
  title: 'Running total of games per player',
  catalogueIds: ['lc534', 'tuf52'],
  interpreted: false,
  area: 14,
  concepts: ['running total per group', 'correlated subquery that sums everything up to this row', 'windowed SUM with PARTITION BY and ORDER BY', 'inclusive "up to and including"'],
  tables: [
    {
      name: 'activity',
      meaning: 'A chess-puzzle app’s daily log: one row per player per day they opened the app, with how many puzzles (games) they finished that day.',
      columns: [
        { name: 'player_id', type: 'integer', primaryKey: true, meaning: 'The player who opened the app.' },
        { name: 'device_id', type: 'integer', meaning: 'The phone or tablet they used that day.' },
        { name: 'event_date', type: 'date', primaryKey: true, meaning: 'The day of the visit.' },
        { name: 'games_played', type: 'integer', meaning: 'How many games the player finished that day; can be 0 for a visit with no game finished.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Player 11 plays on three days (4, 2, 7), player 12 on two days (3, 0) and player 15 once (5), so each total grows day by day.',
      rows: {
        activity: [
          [11, 301, '2025-02-03', 4],
          [11, 301, '2025-02-05', 2],
          [11, 305, '2025-02-11', 7],
          [12, 302, '2025-02-04', 3],
          [12, 302, '2025-03-01', 0],
          [15, 309, '2025-02-10', 5],
        ],
      },
    },
    {
      id: 'year-edge-and-zeros',
      name: 'Year boundary, zero-game days and shared dates',
      why: 'Player 21 plays across New Year with a zero-game day in the middle, and player 22 plays on the same dates; each player’s total must only count their own rows.',
      rows: {
        activity: [
          [21, 410, '2024-12-30', 6],
          [21, 410, '2024-12-31', 0],
          [21, 411, '2025-01-01', 9],
          [22, 412, '2024-12-31', 1],
          [22, 412, '2025-01-01', 1],
        ],
      },
    },
    {
      id: 'no-activity',
      name: 'No activity yet',
      why: 'An app with no logged visits has no player-day rows at all, so the answer is empty.',
      rows: { activity: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['player_id', 'event_date', 'games_played_so_far'],
      rows: [[11, '2025-02-03', 4], [11, '2025-02-05', 6], [11, '2025-02-11', 13], [12, '2025-02-04', 3], [12, '2025-03-01', 3], [15, '2025-02-10', 5]],
    },
    'year-edge-and-zeros': {
      columns: ['player_id', 'event_date', 'games_played_so_far'],
      rows: [[21, '2024-12-30', 6], [21, '2024-12-31', 6], [21, '2025-01-01', 15], [22, '2024-12-31', 1], [22, '2025-01-01', 2]],
    },
    'no-activity': {
      columns: ['player_id', 'event_date', 'games_played_so_far'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the player of the current row of the log.',
      why: 'The answer has one row per player per day, so it starts with the player.',
      how: 'Each of the six sample rows keeps its own player, for example player 11 three times.',
      alternatives: 'A GROUP BY version would also return player_id, but from a self-join.',
      tradeoff: 'Reading straight from the outer row keeps one output row per log row.',
      when: 'Any running total that must keep every original row visible.',
    },
    {
      line: 2,
      what: 'Returns the day of the current row as the second column.',
      why: 'The running total is reported for every date the player appears on.',
      how: 'Player 11 gets 2025-02-03, 2025-02-05 and 2025-02-11 in the sample.',
      alternatives: 'No other column identifies the day; event_date is part of the key.',
      tradeoff: 'Keeping the key columns makes every output row identifiable.',
      when: 'Whenever a per-row result must be matched back to its source row.',
    },
    {
      line: 3,
      what: 'Starts a correlated subquery that adds up games played.',
      why: 'The total for a day is the sum of that player’s games on that day and every day before.',
      how: 'For player 11 on 2025-02-05 it adds 4 and 2, giving 6.',
      alternatives: 'sum(games_played) over (partition by player_id order by event_date) computes the same.',
      tradeoff: 'The subquery runs once per row (quadratic per player), the window once in total.',
      when: 'When window functions are not available or the logic must be drawn step by step.',
    },
    {
      line: 4,
      what: 'Reads the same activity table again under the name b.',
      why: 'The rows to add up come from the same log as the row being reported.',
      how: 'b ranges over all six sample rows while a holds one of them fixed.',
      alternatives: 'A self-join in FROM with GROUP BY reads the table twice in the same way.',
      tradeoff: 'Two names for one table make it clear which row is which.',
      when: 'Any comparison of a row with other rows of the same table.',
    },
    {
      line: 5,
      what: 'Keeps only rows of the same player as the outer row.',
      why: 'One player’s games must never count towards another player’s total.',
      how: 'For a = player 12, only player 12’s rows (3 and 0) are candidates.',
      alternatives: 'PARTITION BY player_id is the window spelling of this condition.',
      tradeoff: 'Forgetting it gives a running total across all players, a silent bug.',
      when: 'Every per-group running total needs this group match.',
    },
    {
      line: 6,
      what: 'Keeps rows up to and including the outer row’s date and names the result.',
      why: '“Up to and including” means <=, so the current day’s games count too.',
      how: 'Player 11 on 2025-02-11 adds 4 + 2 + 7 = 13 because all three dates are <= it.',
      alternatives: 'Using < would leave out the current day and give NULL on the first day.',
      tradeoff: '<= is correct only because (player_id, event_date) is unique.',
      when: 'Cumulative totals that include the current row.',
    },
    {
      line: 7,
      what: 'Reads every row of the activity log, calling it a.',
      why: 'Every player-day row must appear in the answer exactly once.',
      how: 'Six sample rows give six output rows.',
      alternatives: 'Starting from a distinct list of players would lose the dates.',
      tradeoff: 'No filtering is needed: every row is reported.',
      when: 'Per-row reports that add a computed column.',
    },
    {
      line: 8,
      what: 'Sorts by player and then by date and ends the statement.',
      why: 'Any order is accepted, but this order lets you watch each total grow.',
      how: 'Player 11’s rows come first: 4, 6, 13, then player 12’s 3, 3.',
      alternatives: 'Ordering by date first mixes players together.',
      tradeoff: 'Sorting costs a little but makes the result easy to read.',
      when: 'Presenting running totals for checking by eye.',
    },
  ],
  alternatives: [
    {
      name: 'Windowed SUM',
      sql: `select player_id,
       event_date,
       sum(games_played) over (partition by player_id order by event_date) as games_played_so_far
from activity
order by player_id, event_date;`,
      verdict: 'equivalent',
      explanation: 'The window restarts for each player and, ordered by date, sums every row from the first date up to the current one (the default frame).',
      readability: 'The shortest and most idiomatic form of a running total.',
      performance: 'One sort and one pass, much cheaper than one subquery per row.',
      prefer: 'This in real work; the subquery to understand exactly which rows are added.',
    },
    {
      name: 'Self-join and GROUP BY',
      sql: `select a.player_id, a.event_date, sum(b.games_played) as games_played_so_far
from activity a
join activity b on b.player_id = a.player_id and b.event_date <= a.event_date
group by a.player_id, a.event_date
order by a.player_id, a.event_date;`,
      verdict: 'equivalent',
      explanation: 'Each row is paired with its own earlier-or-same rows, and the pairs are summed per outer row.',
      readability: 'Shows the pairs explicitly, which helps when debugging.',
      performance: 'Builds a quadratic number of pairs per player before grouping.',
      prefer: 'The window; this form only when windows are not allowed.',
    },
    {
      name: 'Window without ORDER BY',
      sql: `select player_id,
       event_date,
       sum(games_played) over (partition by player_id) as games_played_so_far
from activity
order by player_id, event_date;`,
      verdict: 'differs',
      differsOn: ['sample', 'year-edge-and-zeros'],
      explanation: 'Without ORDER BY the frame is the whole partition, so every row shows the player’s grand total instead of the total so far.',
      readability: 'Looks almost identical, which is why it is a classic slip.',
      performance: 'The same as the windowed SUM.',
      prefer: 'The reference: a running total needs an order.',
    },
  ],
  debugging: [
    {
      name: 'Strictly before today',
      sql: `select a.player_id,
       a.event_date,
       (select sum(b.games_played)
        from activity b
        where b.player_id = a.player_id
          and b.event_date < a.event_date) as games_played_so_far
from activity a;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edge-and-zeros'],
      what: 'No error, but each total is missing the current day and the first day of every player shows NULL.',
      where: 'The comparison `b.event_date < a.event_date`.',
      why: 'The question says up to and including the date, so the current row must be counted.',
      diagnose: 'Player 15’s only row shows NULL instead of 5.',
      fix: 'Use `<=` so the current date is included.',
      prevent: 'Read “including” in a statement as an inclusive comparison.',
    },
    {
      name: 'Grouping by player only',
      sql: `select player_id, event_date, sum(games_played) as games_played_so_far
from activity
group by player_id;`,
      errorPattern: 'must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`event_date` in the SELECT list while grouping by player_id alone.',
      why: 'A group of several days has no single event_date; PostgreSQL will not pick one (old MySQL silently did).',
      diagnose: 'The error names activity.event_date as needing to be grouped or aggregated.',
      fix: 'Keep one row per day: use a window or a correlated subquery instead of GROUP BY.',
      prevent: 'A running total keeps every row, so it is never a plain GROUP BY.',
    },
    {
      name: 'One running total for everyone',
      sql: `select player_id,
       event_date,
       sum(games_played) over (order by event_date) as games_played_so_far
from activity;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edge-and-zeros'],
      what: 'No error, but players’ games are mixed into one total ordered by date.',
      where: 'The window has ORDER BY but no PARTITION BY.',
      why: 'Without a partition the window treats the whole table as one group.',
      diagnose: 'Player 12’s first total (on 2025-02-04) is 7 instead of 3, because player 11’s 4 games from the day before are added.',
      fix: 'Add `partition by player_id`.',
      prevent: 'Ask “running total of what group?” before writing the window.',
    },
  ],
  experiments: [
    {
      name: 'A forgotten day is added for player 11',
      hypothesis: 'Adding one game on 2025-02-04 raises player 11’s later totals by 1 and adds a row.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activity (player_id, device_id, event_date, games_played) values (11, 301, '2025-02-04', 1)"],
      changesResult: true,
      why: 'The new day sits between 2025-02-03 and 2025-02-05, so the totals become 4, 5, 7, 14.',
      conclusion: 'A running total depends on every earlier row, so a back-dated row shifts all later totals.',
    },
    {
      name: 'Sort by date instead of by player',
      hypothesis: 'The same rows and the same totals come back, only in date order instead of player order.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select a.player_id,
       a.event_date,
       (select sum(b.games_played)
        from activity b
        where b.player_id = a.player_id
          and b.event_date <= a.event_date) as games_played_so_far
from activity a
order by a.event_date;`,
      changesResult: true,
      why: 'The rows are shown in a different order, which counts as a different result here, but every total is identical: each is computed by its own subquery, independent of the output order.',
      conclusion: 'The outer ORDER BY decides the order rows are shown, never the values of the running total.',
    },
  ],
  teaching: {
    scenario: 'A chess-puzzle app wants to show each player a progress line: how many games they had finished in total by each day they played.',
    statement: 'Return player_id, event_date and games_played_so_far for every row of activity: the sum of the player’s games_played on that date and all earlier dates. Any order is accepted.',
    objective: 'Compute a per-player running total, first with a correlated subquery and then with a windowed SUM.',
    assumptions: ['(player_id, event_date) is unique, so “up to and including” the date never double counts a day.', 'games_played is never NULL and can be 0.'],
    intuition: 'For each row, look back over the same player’s rows with a date no later than this one and add up their games.',
    construction: ['Read every activity row as a.', 'For each, sum games_played over rows b of the same player.', 'Keep only rows b with event_date <= a.event_date.', 'Return player, date and the sum.'],
    processing: 'FROM activity a → for each row, run the subquery (FROM activity b → WHERE same player and earlier-or-same date → SUM) → SELECT → ORDER BY.',
    complexity: 'The subquery form is O(n²) per player in the worst case; the window form is one sort, O(n log n).',
    mistakes: ['Using < and losing the current day.', 'Forgetting to restrict to the same player.', 'Trying to solve it with GROUP BY, which collapses the days.'],
    hints: ['Which rows should be added for player 11 on 2025-02-05?', 'Does “including” mean < or <=?', 'How do you keep players separate in a window?'],
    edgeCases: ['A player with one row: the total equals that day’s games.', 'A day with 0 games repeats the previous total.', 'A year boundary is just date order.', 'An empty table: empty answer.'],
    postgresNotes: ['MySQL before 8.0 had no window functions and running totals used user variables (@total := @total + x); PostgreSQL has no such variables and uses a window or a subquery.', 'PostgreSQL refuses a non-grouped column in a GROUP BY query, where old MySQL returned an arbitrary value.'],
    practice: 'Also return each player’s running count of days played next to the running total of games.',
  },
};
