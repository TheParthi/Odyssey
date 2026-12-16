import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select player_id, max(wins) as longest_streak
from (
  select player_id, count(*) filter (where result = 'Win') as wins
  from (
    select player_id, result,
           row_number() over (partition by player_id order by match_day)
           - row_number() over (partition by player_id, result order by match_day) as island
    from matches
  ) r
  group by player_id, result, island
) s
group by player_id
order by player_id;`;

export const longestWinStreakPerPlayer: SqlProblemDef = {
  id: 'longest-win-streak-per-player',
  title: 'Longest winning streak of each player',
  catalogueIds: ['lc2173'],
  interpreted: false,
  area: 14,
  concepts: [
    'gaps and islands with the difference of two ROW_NUMBERs',
    'PARTITION BY player',
    'COUNT with FILTER',
    'players with no wins still appear with 0',
  ],
  tables: [
    {
      name: 'matches',
      meaning: 'Results of a club chess ladder: one row per player per day they played.',
      columns: [
        { name: 'player_id', type: 'integer', primaryKey: true, meaning: 'Ladder number of the player.' },
        { name: 'match_day', type: 'date', primaryKey: true, meaning: 'Day of the game; a player plays at most once a day.' },
        { name: 'result', type: 'text', meaning: "The player’s result that day: 'Win', 'Draw' or 'Lose'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample ladder',
      why: 'Player 1’s best run of 3 wins sits between a loss and a draw, player 2 never wins (0), player 3’s wins are split by a draw, and player 4 played once.',
      rows: {
        matches: [
          [1, '2025-06-01', 'Win'],
          [1, '2025-06-03', 'Win'],
          [1, '2025-06-04', 'Lose'],
          [1, '2025-06-06', 'Win'],
          [1, '2025-06-07', 'Win'],
          [1, '2025-06-09', 'Win'],
          [1, '2025-06-10', 'Draw'],
          [1, '2025-06-12', 'Win'],
          [2, '2025-06-02', 'Lose'],
          [2, '2025-06-05', 'Draw'],
          [2, '2025-06-08', 'Lose'],
          [3, '2025-06-01', 'Win'],
          [3, '2025-06-02', 'Draw'],
          [3, '2025-06-05', 'Win'],
          [3, '2025-06-09', 'Win'],
          [4, '2025-06-11', 'Win'],
        ],
      },
    },
    {
      id: 'ties-and-month-edge',
      name: 'Equal streaks, a month boundary and no wins',
      why: 'Player 7 has two runs of 2, player 8 wins every game across the end of January (4), and player 9 only draws (0); rows are stored out of date order.',
      rows: {
        matches: [
          [7, '2025-03-05', 'Win'],
          [7, '2025-03-01', 'Win'],
          [7, '2025-03-02', 'Win'],
          [7, '2025-03-03', 'Lose'],
          [7, '2025-03-04', 'Win'],
          [8, '2025-02-02', 'Win'],
          [8, '2025-01-29', 'Win'],
          [8, '2025-01-31', 'Win'],
          [8, '2025-02-01', 'Win'],
          [9, '2025-01-10', 'Draw'],
          [9, '2025-01-12', 'Draw'],
        ],
      },
    },
    {
      id: 'no-games',
      name: 'No games played',
      why: 'With no matches there is no player to report, so the answer is empty.',
      rows: { matches: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  traceRefused: 'Window functions are outside the first-release curriculum',
  expected: {
    sample: {
      columns: ['player_id', 'longest_streak'],
      rows: [[1, 3], [2, 0], [3, 2], [4, 1]],
    },
    'ties-and-month-edge': {
      columns: ['player_id', 'longest_streak'],
      rows: [[7, 2], [8, 4], [9, 0]],
    },
    'no-games': {
      columns: ['player_id', 'longest_streak'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each player and the longest of their winning runs.',
      why: 'The answer is one number per player: the best run of consecutive wins.',
      how: 'Player 1’s winning runs are 2, 3 and 1, so max gives 3.',
      alternatives: 'A correlated count per winning game, then MAX, avoids window functions (see alternatives).',
      tradeoff: 'Taking MAX over runs that include 0-win runs gives players without wins a 0 automatically.',
      when: 'Reporting the best streak, peak or record per entity.',
    },
    {
      line: 2,
      what: 'Opens the derived table of runs that the outer query reads.',
      why: 'The maximum is taken over per-run counts, which must exist as rows first.',
      how: 'For the sample the derived table holds one row per run, for example three win runs for player 1.',
      alternatives: 'A CTE named s would hold the same rows and read top to bottom.',
      tradeoff: 'Nesting keeps one statement; Odyssey’s trace cannot draw either form.',
      when: 'Aggregating the result of another aggregation.',
    },
    {
      line: 3,
      what: 'Counts the wins in each run of identical results.',
      why: 'A run of draws or losses must count 0, so only Win rows are counted.',
      how: 'Player 1’s run on 06-06, 06-07 and 06-09 has 3 wins; player 2’s runs all count 0.',
      alternatives: "sum(case when result = 'Win' then 1 else 0 end) gives the same numbers.",
      tradeoff: 'FILTER is PostgreSQL syntax and reads plainly; CASE works everywhere.',
      when: 'Counting only the rows that meet a condition inside a group.',
    },
    {
      line: 4,
      what: 'Opens the innermost derived table that labels every game with its run.',
      why: 'Run labels come from window functions, which must be computed before grouping.',
      how: 'All 16 sample games pass through this level and each gets a label.',
      alternatives: 'A CTE named r would compute the same labels first.',
      tradeoff: 'Window results can only be grouped one level further out.',
      when: 'Any gaps-and-islands query, which needs a labelling step first.',
    },
    {
      line: 5,
      what: 'Keeps the player and the result for each game, to be numbered next.',
      why: 'Runs are defined per player and per result value.',
      how: 'Player 3’s four games are Win, Draw, Win, Win in date order.',
      alternatives: 'Selecting match_day too would help when inspecting the runs.',
      tradeoff: 'Only the columns the grouping needs are kept.',
      when: 'Preparing rows for a gaps-and-islands step.',
    },
    {
      line: 6,
      what: 'Numbers each player’s games 1, 2, 3, … in date order.',
      why: 'This position is compared with a second numbering to find runs.',
      how: 'Player 3’s games on 06-01, 06-02, 06-05 and 06-09 get 1, 2, 3, 4.',
      alternatives: 'LAG(result) with a running SUM of “result changed” flags is another way to number runs.',
      tradeoff: 'Two ROW_NUMBERs need no running sum but take a moment to understand.',
      when: 'Any streak or consecutive-run question.',
    },
    {
      line: 7,
      what: 'Subtracts the position among games with the same result, giving a run label.',
      why: 'Inside one unbroken run both numbers rise together, so the difference stays the same.',
      how: 'Player 3: Win rows have overall 1, 3, 4 and per-result 1, 2, 3, so labels 0, 1, 1: the last two wins form one run.',
      alternatives: 'Subtracting a day number would only work if games were on consecutive calendar days.',
      tradeoff: 'Labels are only unique together with player and result, hence the grouping on all three.',
      when: 'Splitting ordered rows into runs of equal values.',
    },
    {
      line: 8,
      what: 'Reads every game from the matches table.',
      why: 'All results matter: a draw or loss is what ends a run of wins.',
      how: 'The sample has 16 games for 4 players.',
      alternatives: 'Filtering to wins here would lose the draws and losses that break runs.',
      tradeoff: 'Reading everything costs nothing extra and keeps the logic right.',
      when: 'Streak questions, where the breaking rows are as important as the counted ones.',
    },
    {
      line: 9,
      what: 'Names the numbered games `r` so the next level can group them.',
      why: 'A window result cannot be grouped in the same SELECT that computes it.',
      how: 'r holds 16 rows, each with player, result and run label.',
      alternatives: 'A CTE named r would do the same and is shown in the alternatives.',
      tradeoff: 'Nesting keeps one statement; CTEs read top to bottom.',
      when: 'Grouping by a value that a window function produced.',
    },
    {
      line: 10,
      what: 'Makes one group per run: same player, same result, same label.',
      why: 'Each group is one unbroken run of a single result.',
      how: 'Player 1 gets win runs of 2, 3 and 1 and one Lose run and one Draw run.',
      alternatives: 'Grouping by player and label only also works for counting wins, as an experiment shows.',
      tradeoff: 'Including result makes each group a genuine run and is easier to reason about.',
      when: 'Collapsing islands into one row each.',
    },
    {
      line: 11,
      what: 'Names the per-run counts `s` for the outer query.',
      why: 'The best run per player is an aggregate over these run rows.',
      how: 'For player 2, s holds three runs, each with 0 wins.',
      alternatives: 'A second CTE could hold the same rows.',
      tradeoff: 'Two nesting levels are needed because aggregates cannot be nested directly.',
      when: 'Taking an aggregate of aggregates.',
    },
    {
      line: 12,
      what: 'Makes one group per player across their runs.',
      why: 'The answer has one row per player who played at least once.',
      how: 'Player 2’s three zero runs become one row with 0.',
      alternatives: 'Joining to a players table would add people who never played, which this schema does not have.',
      tradeoff: 'Every player with a game appears, including those without wins.',
      when: 'Per-entity summaries of run statistics.',
    },
    {
      line: 13,
      what: 'Lists the players by their ladder number.',
      why: 'Any order is accepted; player order is easy to check.',
      how: 'Players 1, 2, 3, 4 in the sample.',
      alternatives: 'Ordering by longest_streak descending would make a leaderboard.',
      tradeoff: 'player_id is unique, so the order is deterministic.',
      when: 'Presenting a per-player list.',
    },
  ],
  alternatives: [
    {
      name: 'Same idea with CTEs',
      sql: `with r as (
  select player_id, result,
         row_number() over (partition by player_id order by match_day)
         - row_number() over (partition by player_id, result order by match_day) as island
  from matches
),
s as (
  select player_id, count(*) filter (where result = 'Win') as wins
  from r
  group by player_id, result, island
)
select player_id, max(wins) as longest_streak
from s
group by player_id
order by player_id;`,
      verdict: 'equivalent',
      explanation: 'The two nested levels become named steps.',
      readability: 'Reads top to bottom.',
      performance: 'Identical plan.',
      prefer: 'Either; CTEs when the steps grow.',
    },
    {
      name: 'Without window functions: count back to the last non-win',
      sql: `select m.player_id,
       coalesce(max(case when m.result = 'Win' then
         (select count(*) from matches w
          where w.player_id = m.player_id and w.match_day <= m.match_day
            and w.match_day > coalesce((select max(x.match_day) from matches x
                                        where x.player_id = m.player_id and x.result <> 'Win' and x.match_day < m.match_day), date '0001-01-01'))
       end), 0) as longest_streak
from matches m
group by m.player_id
order by m.player_id;`,
      verdict: 'equivalent',
      explanation: 'For every win, the streak ending there is the number of games since the last draw or loss; the best of those is the answer, and 0 if there were no wins.',
      readability: 'Spells out the definition, but with nested subqueries.',
      performance: 'Quadratic per player; fine for a club ladder.',
      prefer: 'This to explain the definition; the window form for real data.',
    },
    {
      name: 'Consecutive calendar days instead of consecutive games',
      sql: `select player_id, max(cnt) as longest_streak
from (
  select player_id, count(*) as cnt
  from (
    select player_id, match_day - (row_number() over (partition by player_id order by match_day))::int as grp
    from matches
    where result = 'Win'
  ) w
  group by player_id, grp
) g
group by player_id
order by player_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'ties-and-month-edge'],
      explanation: 'This treats a day without a game as a break and drops players with no wins, but a streak is about consecutive games, not consecutive days.',
      readability: 'A familiar pattern from login-streak problems.',
      performance: 'Similar.',
      prefer: 'The reference: only a draw or a loss breaks a streak.',
    },
  ],
  debugging: [
    {
      name: 'Summing a condition, MySQL style',
      sql: `select player_id, sum(result = 'Win') as wins from matches group by player_id;`,
      errorPattern: 'function sum\\(boolean\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "`sum(result = 'Win')`.",
      why: 'MySQL treats true/false as 1/0; PostgreSQL booleans are not numbers.',
      diagnose: 'A “function sum(boolean) does not exist” error.',
      fix: "Use count(*) filter (where result = 'Win') or sum(case when … then 1 else 0 end).",
      prevent: 'Turn conditions into numbers explicitly before aggregating.',
    },
    {
      name: 'Total wins instead of the longest run',
      sql: `select player_id, count(*) filter (where result = 'Win') as longest_streak
from matches
group by player_id
order by player_id;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-month-edge'],
      what: 'No error, but player 1 shows 6 instead of 3.',
      where: 'There is no step that splits games into runs.',
      why: 'All wins are counted together, ignoring the losses and draws that break them apart.',
      diagnose: 'A player with a loss between wins gets a number larger than any real run.',
      fix: 'Label runs with the two ROW_NUMBERs, count wins per run, then take the maximum.',
      prevent: 'Ask what breaks a streak, and make sure the query looks at those rows.',
    },
  ],
  experiments: [
    {
      name: 'Player 1’s loss becomes a win',
      hypothesis: 'Turning the 06-04 loss into a win joins two runs into one of 6.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update matches set result = 'Win' where player_id = 1 and match_day = '2025-06-04'"],
      why: 'Games from 06-01 to 06-09 are now all wins: 2 + 1 + 3 = 6 in a row.',
      conclusion: 'One changed result can merge islands, and the labels follow automatically.',
      changesResult: true,
    },
    {
      name: 'Group runs without the result column',
      hypothesis: 'Grouping by player and label only, as some published answers do, still gives the right longest streaks.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select player_id, max(wins) as longest_streak
from (
  select player_id, count(*) filter (where result = 'Win') as wins
  from (
    select player_id, result,
           row_number() over (partition by player_id order by match_day)
           - row_number() over (partition by player_id, result order by match_day) as island
    from matches
  ) r
  group by player_id, island
) s
group by player_id
order by player_id;`,
      why: 'Two different win runs never share a label (the number of non-wins before them differs), so a mixed group never merges wins from two runs.',
      conclusion: 'It works for counting wins, but grouping by result as well makes each group a real run.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A chess club runs a ladder and records each player’s result per day. The organisers want each player’s best run of consecutive wins for the season awards.',
    statement: 'A winning streak is a run of consecutive games won with no draw or loss in between. Return player_id and longest_streak, the length of each player’s longest winning streak; a player who never won has 0. Any order is accepted.',
    objective: 'Label runs of equal results with the difference of two ROW_NUMBERs, count the wins in each run and keep the best per player.',
    assumptions: ["result is always 'Win', 'Draw' or 'Lose'.", 'A player plays at most one game per day.', 'Consecutive means consecutive games of that player; days without a game do not break a streak.', 'Every player in the table appears, with 0 if they never won.'],
    intuition: 'Number a player’s games in date order, and separately number their games of each result. Within an unbroken run of the same result both numbers rise together, so their difference labels the run.',
    construction: [
      'Number games per player by date.',
      'Number games per player and result by date.',
      'Subtract to get a run label.',
      'Count wins per (player, result, label).',
      'Take the maximum per player.',
    ],
    processing: 'Innermost: FROM matches → two window ROW_NUMBERs → island label. Middle: GROUP BY player, result, island → COUNT FILTER wins. Outer: GROUP BY player → MAX → ORDER BY.',
    complexity: 'Two window sorts and two groupings: O(n log n) for n games.',
    mistakes: ['Counting all wins instead of the longest run.', 'Treating missing calendar days as breaks.', 'Filtering to wins first, which drops players with no wins and hides the breaks.', 'Summing a boolean as in MySQL.'],
    hints: ['What stays constant inside a run when you subtract two row numbers?', 'Which rows end a winning streak?', 'How do you get a 0 for a player with only draws and losses?'],
    edgeCases: ['A player with no wins: 0.', 'Two runs of equal length.', 'A streak that crosses a month end.', 'A single game.', 'Rows stored out of date order.', 'No games: empty answer.'],
    postgresNotes: ['MySQL ENUM columns become text with a CHECK constraint (or a PostgreSQL enum type); here result is plain text.', "MySQL’s SUM(result = 'Win') becomes COUNT(*) FILTER (WHERE …) or SUM(CASE …) in PostgreSQL.", 'Subtracting an integer from a date gives a date in PostgreSQL; MySQL needs DATE_SUB.'],
    practice: 'Change the rule so a draw does not break a streak (but still does not count as a win), and return the new longest streaks.',
  },
};
