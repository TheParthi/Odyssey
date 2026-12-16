import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.season_id, s.team_id, s.team_name,
       s.wins * 3 + s.draws as points,
       s.goals_for - s.goals_against as goal_difference,
       1 + (select count(*)
            from season_stats o
            where o.season_id = s.season_id
              and (o.wins * 3 + o.draws > s.wins * 3 + s.draws
                   or (o.wins * 3 + o.draws = s.wins * 3 + s.draws
                       and o.goals_for - o.goals_against > s.goals_for - s.goals_against)
                   or (o.wins * 3 + o.draws = s.wins * 3 + s.draws
                       and o.goals_for - o.goals_against = s.goals_for - s.goals_against
                       and o.team_name < s.team_name))) as position
from season_stats s
order by s.season_id, position, s.team_name;`;

export const seasonTablePositions: SqlProblemDef = {
  id: 'season-table-positions',
  title: 'League table positions per season',
  catalogueIds: ['lc3322'],
  interpreted: false,
  area: 14,
  concepts: ['computed columns (points, goal difference)', 'position as 1 + teams ahead', 'correlated subquery with a three-level tie-break', 'ranking within a partition'],
  tables: [
    {
      name: 'season_stats',
      meaning: 'End-of-season records for the clubs of an amateur football league, one row per club per season.',
      columns: [
        { name: 'season_id', type: 'integer', primaryKey: true, meaning: 'The season, written as the year it ended.' },
        { name: 'team_id', type: 'integer', primaryKey: true, meaning: 'Club number.' },
        { name: 'team_name', type: 'text', meaning: 'Club name.' },
        { name: 'matches_played', type: 'integer', meaning: 'League matches played that season.' },
        { name: 'wins', type: 'integer', meaning: 'Matches won.' },
        { name: 'draws', type: 'integer', meaning: 'Matches drawn.' },
        { name: 'losses', type: 'integer', meaning: 'Matches lost.' },
        { name: 'goals_for', type: 'integer', meaning: 'Goals the club scored.' },
        { name: 'goals_against', type: 'integer', meaning: 'Goals the club conceded.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Season 2023 is ordered by points alone; in 2024 Harbour City and Northgate United both have 69 points and Northgate’s better goal difference (+19 against +16) puts it first.',
      rows: {
        season_stats: [
          [2023, 1, 'Harbour City', 38, 24, 8, 6, 70, 35],
          [2023, 2, 'Northgate United', 38, 25, 4, 9, 68, 40],
          [2023, 3, 'Riverside Rovers', 38, 22, 10, 6, 61, 38],
          [2023, 4, 'Kingsbridge Athletic', 38, 10, 8, 20, 40, 66],
          [2024, 1, 'Harbour City', 38, 20, 9, 9, 60, 44],
          [2024, 2, 'Northgate United', 38, 21, 6, 11, 66, 47],
          [2024, 3, 'Riverside Rovers', 38, 15, 9, 14, 50, 52],
        ],
      },
    },
    {
      id: 'name-tiebreak-and-lone-team',
      name: 'Same points and goal difference, and a one-club season',
      why: 'Ashford Town and Bramley Rangers reach 33 points in different ways and both have +5, so the name decides; Coleford also has 33 but only +2; season 2026 has a single club, which is first.',
      rows: {
        season_stats: [
          [2025, 11, 'Bramley Rangers', 20, 9, 6, 5, 28, 23],
          [2025, 12, 'Coleford', 20, 11, 0, 9, 31, 29],
          [2025, 13, 'Dunmore', 20, 3, 6, 11, 15, 27],
          [2025, 14, 'Ashford Town', 20, 10, 3, 7, 30, 25],
          [2026, 15, 'Eastfield', 1, 1, 0, 0, 2, 1],
        ],
      },
    },
    {
      id: 'no-seasons',
      name: 'No seasons recorded',
      why: 'Before the league’s first season is entered there is no club to place, so the answer is empty.',
      rows: { season_stats: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['season_id', 'team_id', 'team_name', 'points', 'goal_difference', 'position'],
      rows: [[2023, 1, 'Harbour City', 80, 35, 1], [2023, 2, 'Northgate United', 79, 28, 2], [2023, 3, 'Riverside Rovers', 76, 23, 3], [2023, 4, 'Kingsbridge Athletic', 38, -26, 4], [2024, 2, 'Northgate United', 69, 19, 1], [2024, 1, 'Harbour City', 69, 16, 2], [2024, 3, 'Riverside Rovers', 54, -2, 3]],
    },
    'name-tiebreak-and-lone-team': {
      columns: ['season_id', 'team_id', 'team_name', 'points', 'goal_difference', 'position'],
      rows: [[2025, 14, 'Ashford Town', 33, 5, 1], [2025, 11, 'Bramley Rangers', 33, 5, 2], [2025, 12, 'Coleford', 33, 2, 3], [2025, 13, 'Dunmore', 15, -12, 4], [2026, 15, 'Eastfield', 3, 1, 1]],
    },
    'no-seasons': {
      columns: ['season_id', 'team_id', 'team_name', 'points', 'goal_difference', 'position'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the season, the club’s number and its name.',
      why: 'The answer identifies each club in each season’s table.',
      how: 'Harbour City appears twice, once for 2023 and once for 2024.',
      alternatives: 'select s.* would also show the raw wins, draws and goals, which are not asked for.',
      tradeoff: 'Only the requested identifying columns are shown.',
      when: 'League tables and other per-season rankings.',
    },
    {
      line: 2,
      what: 'Computes points: three per win and one per draw.',
      why: 'Points are the first ranking criterion and an output column.',
      how: 'Harbour City 2023: 24 × 3 + 8 = 80.',
      alternatives: 'wins * 3 + draws * 1 + losses * 0 says the same at greater length.',
      tradeoff: 'The expression is repeated below because PostgreSQL cannot use the alias inside the subquery.',
      when: 'Derived scores from count columns.',
    },
    {
      line: 3,
      what: 'Computes goal difference: goals scored minus goals conceded.',
      why: 'Goal difference is the second ranking criterion and an output column.',
      how: 'Northgate United 2024: 66 − 47 = +19.',
      alternatives: 'abs() must not be used; a negative difference is meaningful.',
      tradeoff: 'Kept as a plain subtraction so negative values sort correctly.',
      when: 'Signed differences used for ranking.',
    },
    {
      line: 4,
      what: 'Starts the position as 1 plus the number of clubs ahead of this one.',
      why: 'A club’s position is one more than the count of clubs that rank above it.',
      how: 'Harbour City 2024 has one club ahead (Northgate), so its position is 2.',
      alternatives: 'rank() over (partition by season_id order by …) computes the same with a window function.',
      tradeoff: 'The correlated count re-reads the season for every club but needs no window.',
      when: 'Ranks on small groups without window functions.',
    },
    {
      line: 5,
      what: 'Reads the other clubs’ records as o inside the subquery.',
      why: 'Each club is compared with every other club of the same season.',
      how: 'For Riverside Rovers 2024, o ranges over the three 2024 clubs.',
      alternatives: 'A self-join grouped by s could count the same rivals.',
      tradeoff: 'The subquery keeps one output row per club without a GROUP BY.',
      when: 'Counting rows that beat the current row.',
    },
    {
      line: 6,
      what: 'Limits the rivals to the same season.',
      why: 'Positions restart every season.',
      how: '2023 clubs are never counted when placing a 2024 club.',
      alternatives: 'Dropping this line would rank all seasons together.',
      tradeoff: 'This is the correlated condition that plays the role of PARTITION BY.',
      when: 'Per-group ranks that restart in every group.',
    },
    {
      line: 7,
      what: 'Counts a rival that has more points.',
      why: 'More points always ranks higher.',
      how: 'Kingsbridge Athletic 2023 (38 points) has three rivals with more, so it is 4th.',
      alternatives: 'Comparing wins only would ignore draws, which also give points.',
      tradeoff: 'Points must be recomputed for both sides inside the subquery.',
      when: 'The first criterion of a lexicographic comparison.',
    },
    {
      line: 8,
      what: 'Or a rival with the same points…',
      why: 'Goal difference only matters when points are level.',
      how: 'Harbour City and Northgate United both have 69 in 2024.',
      alternatives: 'A row comparison (points, goal difference) > (…) would be shorter but mixes directions badly once a criterion is ascending.',
      tradeoff: 'Writing each level out keeps the direction of every criterion explicit.',
      when: 'Tie-breaks between equal scores.',
    },
    {
      line: 9,
      what: '…and a better goal difference.',
      why: 'Higher goal difference ranks higher among clubs on equal points.',
      how: 'Northgate’s +19 beats Harbour City’s +16, so Northgate counts as ahead of Harbour City.',
      alternatives: 'Using >= here would count clubs with equal goal difference as ahead too.',
      tradeoff: 'Strict > leaves exact ties to the next criterion.',
      when: 'Second level of a tie-break.',
    },
    {
      line: 10,
      what: 'Or a rival level on points…',
      why: 'The name decides only when points and goal difference are both equal.',
      how: 'Ashford Town and Bramley Rangers both have 33 points in 2025.',
      alternatives: 'The three ORs could be merged into nested conditions, at some cost in clarity.',
      tradeoff: 'Repeating the equality makes each branch readable on its own.',
      when: 'Third level of a tie-break.',
    },
    {
      line: 11,
      what: '…and level on goal difference…',
      why: 'Both earlier criteria must be tied before the name is consulted.',
      how: 'Ashford Town and Bramley Rangers both have +5.',
      alternatives: 'Leaving this condition out would let the name override a better goal difference.',
      tradeoff: 'Every level of the comparison must check all earlier levels are equal.',
      when: 'Lexicographic ordering by hand.',
    },
    {
      line: 12,
      what: '…whose name comes first alphabetically; then names the result position.',
      why: 'The final tie-break is team_name ascending, which makes every position unique.',
      how: 'Ashford comes before Bramley, so Bramley has one more club ahead and is 2nd.',
      alternatives: 'Ordering by team_id would be stable too, but the rule names the club’s name.',
      tradeoff: 'Text comparison depends on collation; plain capitalised names sort the same everywhere.',
      when: 'Final tie-breaks that make every position unique.',
    },
    {
      line: 13,
      what: 'Reads every club-season record once, as s.',
      why: 'Every club in every season gets a row in the table.',
      how: 'Seven records in the sample.',
      alternatives: 'There is nothing to join; all columns live in one table.',
      tradeoff: 'One pass over the table, plus the correlated count per row.',
      when: 'Ranking rows of a single table.',
    },
    {
      line: 14,
      what: 'Orders by season, then position, then name, and ends the statement.',
      why: 'The question asks for season_id, position and team_name ascending.',
      how: '2023 rows 1–4 come first, then 2024’s Northgate United, Harbour City and Riverside Rovers.',
      alternatives: 'order by 1, 6, 3 refers to columns by position, as the source does.',
      tradeoff: 'The bare name position refers to the select-list alias, which PostgreSQL allows in ORDER BY.',
      when: 'Final ordering of a ranked table.',
    },
  ],
  alternatives: [
    {
      name: 'RANK window',
      sql: `select season_id, team_id, team_name,
       wins * 3 + draws as points,
       goals_for - goals_against as goal_difference,
       rank() over (partition by season_id
                    order by wins * 3 + draws desc, goals_for - goals_against desc, team_name) as position
from season_stats
order by season_id, position, team_name;`,
      verdict: 'equivalent',
      explanation: 'RANK numbers clubs within each season in the stated order; since team_name is the last key, two clubs only share a position if their names are identical.',
      readability: 'Much shorter and states the ranking rule directly.',
      performance: 'One sort per season instead of a count per club.',
      prefer: 'This in practice; the correlated form shows what a rank really counts.',
    },
    {
      name: 'Sharing positions on points and goal difference',
      sql: `select season_id, team_id, team_name,
       wins * 3 + draws as points,
       goals_for - goals_against as goal_difference,
       rank() over (partition by season_id
                    order by wins * 3 + draws desc, goals_for - goals_against desc) as position
from season_stats
order by season_id, position, team_name;`,
      verdict: 'differs',
      differsOn: ['name-tiebreak-and-lone-team'],
      explanation: 'Without the name in the ranking Ashford Town and Bramley Rangers both get position 1, and Coleford jumps to 3 — the familiar “joint first” table.',
      readability: 'Simpler, and how some leagues actually publish tables.',
      performance: 'The same.',
      prefer: 'The reference: this problem breaks the final tie by name.',
    },
  ],
  debugging: [
    {
      name: 'Using select aliases inside the window',
      sql: `select season_id, team_id, team_name,
       wins * 3 + draws as points,
       goals_for - goals_against as goal_difference,
       rank() over (partition by season_id order by points desc, goal_difference desc, team_name) as position
from season_stats
order by season_id, position, team_name;`,
      errorPattern: 'column "points" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`order by points desc` inside OVER (…).',
      why: 'Select-list aliases are only visible to the outer ORDER BY, not to expressions in the same select list, including window definitions.',
      diagnose: 'An error saying column points does not exist although it is defined two lines above.',
      fix: 'Repeat the expressions inside the window, or compute them in a CTE first.',
      prevent: 'Remember that aliases are named last; only ORDER BY of the same query can see them.',
    },
    {
      name: 'Forgetting goal difference',
      sql: `select s.season_id, s.team_id, s.team_name,
       s.wins * 3 + s.draws as points,
       s.goals_for - s.goals_against as goal_difference,
       1 + (select count(*)
            from season_stats o
            where o.season_id = s.season_id
              and (o.wins * 3 + o.draws > s.wins * 3 + s.draws
                   or (o.wins * 3 + o.draws = s.wins * 3 + s.draws
                       and o.team_name < s.team_name))) as position
from season_stats s
order by s.season_id, position, s.team_name;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but some clubs level on points are in the wrong order.',
      where: 'The subquery skips the goal-difference level.',
      why: 'Clubs on equal points go straight to the alphabetical tie-break, so Harbour City 2024 (+16) is placed above Northgate United (+19).',
      diagnose: 'A club with a worse goal difference sits above one with the same points.',
      fix: 'Add the goal-difference branch between points and name.',
      prevent: 'List every tie-break level from the rule and check each appears in the comparison.',
    },
  ],
  experiments: [
    {
      name: 'Riverside Rovers turn seven defeats into wins',
      hypothesis: 'With 22 wins in 2024 Riverside Rovers reach 75 points and go top.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update season_stats set wins = 22, losses = 7 where season_id = 2024 and team_id = 3'],
      why: '22 × 3 + 9 = 75 beats both clubs on 69, which drop to 2nd and 3rd in their existing order.',
      conclusion: 'A change in one club’s points can move every other position of that season.',
      changesResult: true,
    },
    {
      name: 'The window form gives the same table',
      hypothesis: 'RANK over the same three keys returns exactly the reference’s positions.',
      caseId: 'name-tiebreak-and-lone-team',
      before: REFERENCE,
      after: `select season_id, team_id, team_name,
       wins * 3 + draws as points,
       goals_for - goals_against as goal_difference,
       rank() over (partition by season_id
                    order by wins * 3 + draws desc, goals_for - goals_against desc, team_name) as position
from season_stats
order by season_id, position, team_name;`,
      why: 'Both count, for each club, how many clubs of the same season come before it in the stated order.',
      conclusion: 'RANK is a shorthand for “1 + the number of rows strictly ahead”.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'An amateur football league publishes a final table for every season from each club’s wins, draws, losses and goals.',
    statement: 'For each season, compute every club’s points (3 per win, 1 per draw) and goal difference (goals for minus goals against), and its position: ranked by points descending, then goal difference descending, then team_name ascending. Return season_id, team_id, team_name, points, goal_difference and position, ordered by season_id, position and team_name.',
    objective: 'Turn a multi-key ranking rule into “1 + the number of rows ahead”, and recognise it as RANK over a partition.',
    assumptions: [
      'Club names within a season are distinct, so the name tie-break always separates clubs.',
      'matches_played and losses are informational and do not affect the ranking.',
    ],
    intuition: 'A club’s position is one more than the number of clubs in the same season that beat it: more points, or equal points and better goal difference, or both equal and an earlier name.',
    construction: ['Compute points and goal difference for each row.', 'For each club, count clubs of the same season that rank ahead under the three-level rule.', 'Add 1 to get the position.', 'Order by season, position and name.'],
    processing: 'FROM season_stats → for each row the correlated subquery counts rivals ahead → SELECT computes points, goal difference, position → ORDER BY season_id, position, team_name.',
    complexity: 'The correlated count compares each club with every club of its season: O(k²) per season of k clubs; the RANK window needs one sort, O(k log k).',
    mistakes: ['Skipping goal difference and going straight to the name.', 'Ranking all seasons together.', 'Referring to the points alias inside a window or WHERE.', 'Sorting goal difference ascending.'],
    hints: ['How many clubs are ahead of the champion?', 'When does goal difference matter?', 'What is the position of the only club in a season?'],
    edgeCases: ['Equal points, different goal difference.', 'Equal points and goal difference: name decides.', 'Same points from different win/draw mixes.', 'A season with one club: position 1.', 'No data: empty answer.'],
    postgresNotes: ['PostgreSQL text comparison follows the database collation; plain capitalised names sort alphabetically as expected.', 'Select-list aliases can be used in ORDER BY but not inside other select expressions or window definitions, in PostgreSQL as in MySQL.'],
    practice: 'Add a column showing how many points each club is behind the season’s leader.',
  },
};
