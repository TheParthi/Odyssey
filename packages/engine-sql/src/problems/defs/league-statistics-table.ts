import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.team_name,
       count(*) as matches_played,
       sum(case when (m.home_team_id = t.team_id and m.home_team_goals > m.away_team_goals)
                  or (m.away_team_id = t.team_id and m.away_team_goals > m.home_team_goals) then 3
                when m.home_team_goals = m.away_team_goals then 1
                else 0 end) as points,
       sum(case when m.home_team_id = t.team_id then m.home_team_goals else m.away_team_goals end) as goal_for,
       sum(case when m.home_team_id = t.team_id then m.away_team_goals else m.home_team_goals end) as goal_against,
       sum(case when m.home_team_id = t.team_id then m.home_team_goals - m.away_team_goals
                else m.away_team_goals - m.home_team_goals end) as goal_diff
from teams t
join matches m on t.team_id in (m.home_team_id, m.away_team_id)
group by t.team_id, t.team_name
order by points desc, goal_diff desc, t.team_name;`;

export const leagueStatisticsTable: SqlProblemDef = {
  id: 'league-statistics-table',
  title: 'League table from match results',
  catalogueIds: ['lc1841'],
  interpreted: false,
  area: 10,
  concepts: [
    'one match counted for two teams (home and away)',
    'CASE picks the team’s own side of each match',
    '3 points for a win, 1 for a draw, 0 for a loss',
    'ORDER BY three keys with mixed directions',
    'UNION ALL to turn each match into two team rows',
  ],
  tables: [
    {
      name: 'teams',
      meaning: 'Clubs in an amateur football league.',
      columns: [
        { name: 'team_id', type: 'integer', primaryKey: true, meaning: 'The club’s number.' },
        { name: 'team_name', type: 'text', meaning: 'The club’s name, unique within the league.' },
      ],
    },
    {
      name: 'matches',
      meaning: 'Finished league matches. Each pair of clubs meets at most once with the same club at home.',
      columns: [
        { name: 'home_team_id', type: 'integer', primaryKey: true, references: 'teams.team_id', meaning: 'The club playing at home.' },
        { name: 'away_team_id', type: 'integer', primaryKey: true, references: 'teams.team_id', meaning: 'The visiting club.' },
        { name: 'home_team_goals', type: 'integer', meaning: 'Goals scored by the home club.' },
        { name: 'away_team_goals', type: 'integer', meaning: 'Goals scored by the visiting club.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Harbor City leads with 7 points. Millbrook and Kestrel Town both have 4 points; Millbrook’s goal difference of +2 beats Kestrel’s -1, so Millbrook is second although its name sorts later.',
      rows: {
        teams: [
          [1, 'Harbor City'],
          [2, 'Kestrel Town'],
          [3, 'Millbrook'],
          [4, 'Northgate'],
        ],
        matches: [
          [1, 2, 3, 1],
          [2, 3, 2, 2],
          [3, 1, 0, 1],
          [4, 1, 2, 2],
          [2, 4, 1, 0],
          [3, 4, 4, 1],
        ],
      },
    },
    {
      id: 'full-ties-and-idle',
      name: 'A complete tie and an idle club',
      why: 'Copperfield and Ashford draw twice and end level on points and goal difference, so the name decides and Ashford comes first despite the larger id. Dunmore has played no match and is not listed.',
      rows: {
        teams: [
          [11, 'Riverside'],
          [12, 'Copperfield'],
          [13, 'Ashford'],
          [14, 'Dunmore'],
          [15, 'Elmstead'],
        ],
        matches: [
          [12, 13, 1, 1],
          [13, 12, 0, 0],
          [11, 15, 3, 0],
        ],
      },
    },
    {
      id: 'no-matches-yet',
      name: 'Before the season starts',
      why: 'The clubs are registered but no match has been played, so no club has any statistics and the answer is empty.',
      rows: {
        teams: [
          [21, 'Fairhaven'],
          [22, 'Glenrock'],
        ],
        matches: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['team_name', 'matches_played', 'points', 'goal_for', 'goal_against', 'goal_diff'],
      rows: [['Harbor City', 3, 7, 6, 3, 3], ['Millbrook', 3, 4, 6, 4, 2], ['Kestrel Town', 3, 4, 4, 5, -1], ['Northgate', 3, 1, 3, 7, -4]],
    },
    'full-ties-and-idle': {
      columns: ['team_name', 'matches_played', 'points', 'goal_for', 'goal_against', 'goal_diff'],
      rows: [['Riverside', 1, 3, 3, 0, 3], ['Ashford', 2, 2, 1, 1, 0], ['Copperfield', 2, 2, 1, 1, 0], ['Elmstead', 1, 0, 0, 3, -3]],
    },
    'no-matches-yet': {
      columns: ['team_name', 'matches_played', 'points', 'goal_for', 'goal_against', 'goal_diff'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the club’s name as the first column of the league table.',
      why: 'The table is read by name, and the name is also the last sort key.',
      how: 'For the sample the first row is Harbor City.',
      alternatives: 'team_id could be shown too, but the question asks for the name only.',
      tradeoff: 'Showing the name means it must be listed in GROUP BY next to the key.',
      when: 'Reports meant for people rather than other queries.',
    },
    {
      line: 2,
      what: 'Counts the matches the club played, home or away.',
      why: 'After the join each of the club’s matches is exactly one row of its group.',
      how: 'Harbor City appears in matches (1,2), (3,1) and (4,1), so matches_played is 3.',
      alternatives: 'count(m.home_team_id) gives the same, since every joined row has a match.',
      tradeoff: 'count(*) is clearest when the join is an inner join.',
      when: 'Counting rows per group after a join.',
    },
    {
      line: 3,
      what: 'Starts the points total: the win test for a club playing at home.',
      why: 'A home club wins when its goals exceed the visitors’ goals.',
      how: 'In match (1,2) Harbor City scored 3 to 1 at home, so this test is true for Harbor City.',
      alternatives: 'Comparing a precomputed goals-for and goals-against per row simplifies this, as in the UNION ALL version.',
      tradeoff: 'Testing both sides inline is longer but needs no derived table.',
      when: 'Scoring a result from the point of view of one participant.',
    },
    {
      line: 4,
      what: 'Adds the win test for a club playing away and awards 3 points for either win.',
      why: 'An away club wins when its goals exceed the home club’s goals.',
      how: 'In match (3,1) Harbor City won 1 to 0 away, so it also scores 3 here.',
      alternatives: 'sign() of the goal difference could drive a lookup of 3, 1 or 0.',
      tradeoff: 'Explicit tests are easier to check against the rules.',
      when: 'A rule that depends on which side of the row the entity sits.',
    },
    {
      line: 5,
      what: 'Awards 1 point when the match was a draw.',
      why: 'A draw is equal goals and gives each club 1 point, whichever side it played on.',
      how: 'Match (2,3) ended 2–2, so Kestrel Town and Millbrook each get 1 point from it.',
      alternatives: 'The draw test could come first, since a draw can never also be a win.',
      tradeoff: 'Order within the CASE only matters when tests can overlap; these cannot.',
      when: 'The middle outcome of a three-way result.',
    },
    {
      line: 6,
      what: 'Gives 0 points for a loss, closes the sum and names it points.',
      why: 'Every remaining case is a loss, which is worth nothing.',
      how: 'Harbor City collects 3 + 3 + 1 = 7; Northgate collects 1 + 0 + 0 = 1.',
      alternatives: 'Leaving out ELSE would give NULL for losses, which SUM ignores, but a club with only losses would get NULL.',
      tradeoff: 'ELSE 0 makes an all-loss club show 0 instead of NULL.',
      when: 'Every CASE inside SUM that should count “nothing” as 0.',
    },
    {
      line: 7,
      what: 'Totals the goals the club scored, taking its own side of each match.',
      why: 'At home a club’s goals are home_team_goals; away they are away_team_goals.',
      how: 'Millbrook scored 2 (away at Kestrel), 0 (home to Harbor) and 4 (home to Northgate): 6.',
      alternatives: 'Unpivoting each match into two rows with gf and ga columns avoids repeating this CASE.',
      tradeoff: 'The CASE keeps one SELECT at the cost of repeating the side test.',
      when: 'Two-sided rows where a value depends on which side the entity is.',
    },
    {
      line: 8,
      what: 'Totals the goals scored against the club, from the opposite side.',
      why: 'The other side’s goals are the ones the club conceded.',
      how: 'Millbrook conceded 2, 1 and 1: goal_against = 4.',
      alternatives: 'sum(all goals) - goal_for is the same but harder to read.',
      tradeoff: 'Mirroring line 7 makes the pair obviously symmetric.',
      when: 'The counterpart of a per-side total.',
    },
    {
      line: 9,
      what: 'Starts the goal difference: the club’s margin in a home match.',
      why: 'Goal difference is goals for minus goals against.',
      how: 'Harbor City’s home win 3–1 contributes +2.',
      alternatives: 'Ordering by goal_for - goal_against would avoid a third sum.',
      tradeoff: 'A named column is needed anyway because it is part of the output.',
      when: 'A derived statistic that is also a sort key.',
    },
    {
      line: 10,
      what: 'Uses the reversed margin for away matches and names the column goal_diff.',
      why: 'Away, the club’s goals are the away goals, so the subtraction flips.',
      how: 'Harbor City’s away win 1–0 adds +1 and its 2–2 draw adds 0: goal_diff = 3.',
      alternatives: 'sum(goal_for) - sum(goal_against) per group gives the same value.',
      tradeoff: 'Summing per-match margins and differencing the totals always agree.',
      when: 'Any net figure over a set of two-sided events.',
    },
    {
      line: 11,
      what: 'Reads the clubs, calling the table t.',
      why: 'The table has one row per club, and the name comes from here.',
      how: 'The sample has four clubs, ids 1 to 4.',
      alternatives: 'Starting from matches and joining teams afterwards gives the same inner join.',
      tradeoff: 'Starting from teams makes the one-row-per-club grain visible.',
      when: 'Per-entity statistics built from an event table.',
    },
    {
      line: 12,
      what: 'Pairs every club with every match it played in, home or away.',
      why: 'Each match must count once for its home club and once for its away club.',
      how: 'Match (1,2) joins to Harbor City and to Kestrel Town: six matches become twelve rows.',
      alternatives: 'A UNION ALL of the home view and the away view of matches does the same split.',
      tradeoff: 'The inner join drops clubs with no matches, which matches the source solution.',
      when: 'Two-sided events where each side needs its own row.',
    },
    {
      line: 13,
      what: 'Makes one group per club, keeping its name next to the key.',
      why: 'All statistics are per club.',
      how: 'Harbor City’s three joined rows form one group.',
      alternatives: 'group by t.team_id alone is valid PostgreSQL because team_id is the key.',
      tradeoff: 'Listing the name too is portable and lets the trace draw the query.',
      when: 'Per-entity aggregates that also show a descriptive column.',
    },
    {
      line: 14,
      what: 'Ranks the clubs by points, then goal difference, then name, and ends the statement.',
      why: 'The question fixes this order; each later key only breaks ties of the earlier ones.',
      how: 'Millbrook and Kestrel Town both have 4 points; Millbrook’s +2 beats Kestrel’s -1.',
      alternatives: 'Repeating the sum expressions instead of the output names is equivalent but longer.',
      tradeoff: 'Output-column names are allowed alone in ORDER BY, not inside expressions.',
      when: 'League tables and leaderboards with tie-breakers.',
    },
  ],
  alternatives: [
    {
      name: 'Unpivot each match with UNION ALL',
      sql: `select t.team_name, count(*) as matches_played,
       sum(case when s.gf > s.ga then 3 when s.gf = s.ga then 1 else 0 end) as points,
       sum(s.gf) as goal_for, sum(s.ga) as goal_against, sum(s.gf - s.ga) as goal_diff
from (select home_team_id as team_id, home_team_goals as gf, away_team_goals as ga from matches
      union all
      select away_team_id, away_team_goals, home_team_goals from matches) s
join teams t on t.team_id = s.team_id
group by t.team_id, t.team_name
order by points desc, goal_diff desc, t.team_name;`,
      verdict: 'equivalent',
      explanation: 'Each match becomes two rows, one per club, with that club’s goals for and against; the statistics are then plain sums.',
      readability: 'Simpler arithmetic once the rows are unpivoted.',
      performance: 'Reads matches twice; trivial for a league.',
      prefer: 'This in everyday work; the reference when a single drawable SELECT is wanted.',
    },
    {
      name: 'Forgetting goal difference in the order',
      sql: `select t.team_name,
       count(*) as matches_played,
       sum(case when (m.home_team_id = t.team_id and m.home_team_goals > m.away_team_goals)
                  or (m.away_team_id = t.team_id and m.away_team_goals > m.home_team_goals) then 3
                when m.home_team_goals = m.away_team_goals then 1
                else 0 end) as points,
       sum(case when m.home_team_id = t.team_id then m.home_team_goals else m.away_team_goals end) as goal_for,
       sum(case when m.home_team_id = t.team_id then m.away_team_goals else m.home_team_goals end) as goal_against,
       sum(case when m.home_team_id = t.team_id then m.home_team_goals - m.away_team_goals
                else m.away_team_goals - m.home_team_goals end) as goal_diff
from teams t
join matches m on t.team_id in (m.home_team_id, m.away_team_id)
group by t.team_id, t.team_name
order by points desc, t.team_name;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Clubs level on points are sorted by name, so Kestrel Town comes before Millbrook despite its worse goal difference.',
      readability: 'The same columns; only the order changes.',
      performance: 'Identical.',
      prefer: 'The reference: goal difference is the second key.',
    },
  ],
  debugging: [
    {
      name: 'LEFT JOIN lists clubs with no matches',
      sql: `select t.team_name,
       count(*) as matches_played,
       sum(case when (m.home_team_id = t.team_id and m.home_team_goals > m.away_team_goals)
                  or (m.away_team_id = t.team_id and m.away_team_goals > m.home_team_goals) then 3
                when m.home_team_goals = m.away_team_goals then 1
                else 0 end) as points,
       sum(case when m.home_team_id = t.team_id then m.home_team_goals else m.away_team_goals end) as goal_for,
       sum(case when m.home_team_id = t.team_id then m.away_team_goals else m.home_team_goals end) as goal_against,
       sum(case when m.home_team_id = t.team_id then m.home_team_goals - m.away_team_goals
                else m.away_team_goals - m.home_team_goals end) as goal_diff
from teams t
left join matches m on t.team_id in (m.home_team_id, m.away_team_id)
group by t.team_id, t.team_name
order by points desc, goal_diff desc, t.team_name;`,
      errorPattern: null,
      differsOn: ['full-ties-and-idle', 'no-matches-yet'],
      what: 'No error, but an idle club appears with 1 match played and NULL goals.',
      where: 'The `left join` together with count(*).',
      why: 'The LEFT JOIN keeps a NULL-padded row for the idle club, and count(*) counts that row as a match.',
      diagnose: 'Look for a club whose matches_played is 1 but whose goal columns are NULL.',
      fix: 'Use an inner join, as the source does; to list idle clubs on purpose, use count(m.home_team_id) and COALESCE.',
      prevent: 'After a LEFT JOIN, count a column from the optional side, never *.',
    },
    {
      name: 'Points from the scoreline, not the club',
      sql: `select t.team_name,
       count(*) as matches_played,
       sum(case when m.home_team_goals <> m.away_team_goals then 3
                when m.home_team_goals = m.away_team_goals then 1
                else 0 end) as points,
       sum(case when m.home_team_id = t.team_id then m.home_team_goals else m.away_team_goals end) as goal_for,
       sum(case when m.home_team_id = t.team_id then m.away_team_goals else m.home_team_goals end) as goal_against,
       sum(case when m.home_team_id = t.team_id then m.home_team_goals - m.away_team_goals
                else m.away_team_goals - m.home_team_goals end) as goal_diff
from teams t
join matches m on t.team_id in (m.home_team_id, m.away_team_id)
group by t.team_id, t.team_name
order by points desc, goal_diff desc, t.team_name;`,
      errorPattern: null,
      differsOn: ['sample', 'full-ties-and-idle'],
      what: 'No error, but losers get 3 points too.',
      where: 'The points CASE never checks which side the club played on.',
      why: 'A decisive scoreline is a win for one club and a loss for the other; the test must look at the club’s own goals.',
      diagnose: 'Total points should be 3 per decisive match plus 2 per draw; here they are higher.',
      fix: 'Compare the club’s own goals with its opponent’s, using home_team_id = t.team_id to pick the side.',
      prevent: 'In two-sided rows, write every rule from the point of view of the row’s own entity.',
    },
    {
      name: 'MySQL IF() for points',
      sql: `select t.team_name,
       sum(if(m.home_team_goals = m.away_team_goals, 1, 0)) as draws
from teams t
join matches m on t.team_id in (m.home_team_id, m.away_team_id)
group by t.team_id, t.team_name;`,
      errorPattern: 'function if\\(boolean, integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The `if(…, 1, 0)` call.',
      why: 'IF() is a MySQL function; PostgreSQL uses CASE WHEN.',
      diagnose: 'The error names the missing function and its argument types.',
      fix: 'Write `case when m.home_team_goals = m.away_team_goals then 1 else 0 end`.',
      prevent: 'Use CASE for conditional values in any database.',
    },
  ],
  experiments: [
    {
      name: 'Kestrel Town wins the return match',
      hypothesis: 'A 2–0 home win for Kestrel Town over Harbor City lifts Kestrel to 7 points and changes the table.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into matches (home_team_id, away_team_id, home_team_goals, away_team_goals) values (2, 1, 2, 0)'],
      changesResult: true,
      why: 'Kestrel gains 3 points and +2 goal difference; Harbor City plays a fourth match and loses 2 of its goal difference.',
      conclusion: 'One new match touches two clubs’ rows, which is why each match must be counted from both sides.',
    },
    {
      name: 'count(*) or count of the match column',
      hypothesis: 'Counting m.home_team_id instead of * gives the same matches_played with an inner join.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select t.team_name,
       count(m.home_team_id) as matches_played,
       sum(case when (m.home_team_id = t.team_id and m.home_team_goals > m.away_team_goals)
                  or (m.away_team_id = t.team_id and m.away_team_goals > m.home_team_goals) then 3
                when m.home_team_goals = m.away_team_goals then 1
                else 0 end) as points,
       sum(case when m.home_team_id = t.team_id then m.home_team_goals else m.away_team_goals end) as goal_for,
       sum(case when m.home_team_id = t.team_id then m.away_team_goals else m.home_team_goals end) as goal_against,
       sum(case when m.home_team_id = t.team_id then m.home_team_goals - m.away_team_goals
                else m.away_team_goals - m.home_team_goals end) as goal_diff
from teams t
join matches m on t.team_id in (m.home_team_id, m.away_team_id)
group by t.team_id, t.team_name
order by points desc, goal_diff desc, t.team_name;`,
      changesResult: false,
      why: 'An inner join produces no NULL-padded rows, so every row has a non-null home_team_id.',
      conclusion: 'count(*) and count(column) differ only when the column can be NULL, as after a LEFT JOIN.',
    },
  ],
  teaching: {
    scenario: 'An amateur football league stores each finished match once, with home and away goals, and needs the league table for its website.',
    statement: 'For every club that has played, return team_name, matches_played, points (3 for a win, 1 for a draw, 0 for a loss), goal_for, goal_against and goal_diff (goal_for - goal_against). Order by points descending, then goal_diff descending, then team_name ascending.',
    objective: 'Count each two-sided match once for each club, choosing the club’s own side with CASE, and sort with tie-breakers.',
    assumptions: [
      'Team names are unique, so the three sort keys give a complete order.',
      'Clubs that have played no match are not listed.',
      'Every match row is a finished match with both scores known.',
    ],
    intuition: 'Look at each match twice: once from the home club’s seat and once from the away club’s. From each seat, the goals for, against and the result are easy.',
    construction: [
      'Join teams to matches where the club is either the home or the away side.',
      'For each row, pick the club’s goals and the opponent’s goals with CASE.',
      'Turn the result into 3, 1 or 0 points.',
      'Group by club, sum everything, and order by points, goal_diff and name.',
    ],
    processing: 'FROM teams → JOIN matches (club on either side) → GROUP BY club → COUNT and SUM of CASE expressions → SELECT → ORDER BY points DESC, goal_diff DESC, team_name.',
    complexity: 'Each match joins to two clubs: O(matches) rows to group, plus a sort of the clubs.',
    mistakes: [
      'Counting a match only for the home club.',
      'Awarding points from the scoreline without checking which side won.',
      'A LEFT JOIN with count(*) that shows idle clubs as having played once.',
      'Leaving goal difference out of the sort.',
    ],
    hints: [
      'How many rows of the league table does one match affect?',
      'At an away match, which column holds the club’s own goals?',
      'Which sort key decides between two clubs with the same points?',
    ],
    edgeCases: [
      'Clubs level on points: goal difference decides.',
      'Clubs level on points and goal difference: name decides.',
      'A 0–0 draw: 1 point each, goal difference unchanged.',
      'No matches yet: empty answer.',
    ],
    postgresNotes: [
      'MySQL’s IF() becomes CASE WHEN in PostgreSQL.',
      'PostgreSQL lets ORDER BY use an output column name on its own (points desc), but not inside an expression.',
    ],
    practice: 'Add a column with the number of wins and sort clubs level on everything else by wins.',
  },
};
