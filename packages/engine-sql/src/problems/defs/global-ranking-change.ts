import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.team_id, t.name,
       (select count(*) from team_points o
        where o.points > t.points or (o.points = t.points and o.name < t.name))
     - (select count(*) from team_points o join points_change oc on oc.team_id = o.team_id
        where o.points + oc.points_change > t.points + c.points_change
           or (o.points + oc.points_change = t.points + c.points_change and o.name < t.name)) as rank_diff
from team_points t
join points_change c on c.team_id = t.team_id
order by t.team_id;`;

const WINDOW_RANK = `select t.team_id, t.name,
       rank() over (order by t.points desc, t.name)
     - rank() over (order by t.points + c.points_change desc, t.name) as rank_diff
from team_points t
join points_change c on c.team_id = t.team_id
order by t.team_id;`;

export const globalRankingChange: SqlProblemDef = {
  id: 'global-ranking-change',
  title: 'How far each team moved in the global ranking',
  catalogueIds: ['lc2175'],
  interpreted: false,
  area: 14,
  concepts: [
    'rank as 1 + the number of rows ahead (correlated COUNT)',
    'tie-break by name inside the comparison',
    'old rank minus new rank',
    'RANK() window form as an alternative',
  ],
  tables: [
    {
      name: 'team_points',
      meaning: 'National netball teams in an international ranking, with their points before the latest round of matches.',
      columns: [
        { name: 'team_id', type: 'integer', primaryKey: true, meaning: 'Team number in the federation’s register.' },
        { name: 'name', type: 'text', meaning: 'The country the team represents; no two teams share a country.' },
        { name: 'points', type: 'integer', meaning: 'Ranking points before the latest round.' },
      ],
    },
    {
      name: 'points_change',
      meaning: 'The points each team gained or lost in the latest round; every team has exactly one row.',
      columns: [
        { name: 'team_id', type: 'integer', primaryKey: true, references: 'team_points.team_id', meaning: 'The team whose points changed.' },
        { name: 'points_change', type: 'integer', meaning: 'Points gained (positive), lost (negative) or 0 for no change.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample round',
      why: 'Kenya drops from first to fourth (−3), Peru climbs from third to first (+2), and Fiji and Oman end level on 95 so the name decides Fiji is ahead.',
      rows: {
        team_points: [
          [1, 'Kenya', 120],
          [2, 'Peru', 95],
          [3, 'Fiji', 95],
          [4, 'Oman', 80],
          [5, 'Chile', 60],
        ],
        points_change: [
          [1, -30],
          [2, 10],
          [3, 0],
          [4, 15],
          [5, 5],
        ],
      },
    },
    {
      id: 'name-breaks-ties',
      name: 'Ties before and after',
      why: 'Italy and Spain are level before the round and Brazil and Italy are level after it, so only the name tie-break gives distinct ranks; a rank without names gets these wrong.',
      rows: {
        team_points: [
          [11, 'Spain', 50],
          [12, 'Italy', 50],
          [13, 'Brazil', 40],
          [14, 'Norway', 60],
        ],
        points_change: [
          [11, 10],
          [12, 0],
          [13, 10],
          [14, 0],
        ],
      },
    },
    {
      id: 'no-teams',
      name: 'Empty ranking',
      why: 'With no teams registered there is nothing to rank, so the answer is empty.',
      rows: { team_points: [], points_change: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['team_id', 'name', 'rank_diff'],
      rows: [[1, 'Kenya', -3], [2, 'Peru', 2], [3, 'Fiji', 0], [4, 'Oman', 1], [5, 'Chile', 0]],
    },
    'name-breaks-ties': {
      columns: ['team_id', 'name', 'rank_diff'],
      rows: [[11, 'Spain', 1], [12, 'Italy', -2], [13, 'Brazil', 1], [14, 'Norway', 0]],
    },
    'no-teams': {
      columns: ['team_id', 'name', 'rank_diff'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each team’s number and country before its rank change.',
      why: 'The answer lists every team with how far it moved.',
      how: 'Kenya (team 1) and Peru (team 2) are the first two rows of the sample.',
      alternatives: 'Selecting c.team_id would be the same value, since the join is on team_id.',
      tradeoff: 'Taking the columns from team_points keeps the source of truth clear.',
      when: 'Per-entity reports that add one computed column.',
    },
    {
      line: 2,
      what: 'Starts counting the teams ranked ahead of this team before the round.',
      why: 'A team’s old rank is 1 plus the number of teams ahead of it; the 1 cancels in the subtraction.',
      how: 'For Peru (95 points) the teams ahead are Kenya (120) and Fiji (95, earlier name): 2, so rank 3.',
      alternatives: 'RANK() OVER (ORDER BY points DESC, name) computes the rank directly.',
      tradeoff: 'The correlated count needs no window function, at the cost of one subquery per team.',
      when: 'Ranking without window functions.',
    },
    {
      line: 3,
      what: 'A team is ahead if it has more points, or equal points and an earlier name.',
      why: 'The ranking orders by points descending and breaks ties by name, so no two teams share a rank.',
      how: 'Fiji is ahead of Peru at 95 points because ‘Fiji’ sorts before ‘Peru’.',
      alternatives: 'A row comparison (o.points, t.name) > (t.points, o.name) packs both tests into one.',
      tradeoff: 'Writing both tests out is longer but much easier to check.',
      when: 'Any ranking with a tie-breaker column.',
    },
    {
      line: 4,
      what: 'Subtracts the number of teams ahead after the round, joining each other team to its change.',
      why: 'Old rank minus new rank is positive when the team climbed and negative when it fell.',
      how: 'After the round nobody is ahead of Peru (105), so Peru’s difference is 2 − 0 = 2.',
      alternatives: 'A second RANK() over the updated points gives the new rank directly.',
      tradeoff: 'Each subquery reads every team once; fine for a ranking table of a few hundred rows.',
      when: 'Comparing a ranking before and after a change.',
    },
    {
      line: 5,
      what: 'Another team is ahead after the round if its new total is higher.',
      why: 'The new ranking uses points plus points_change for every team, this one included.',
      how: 'Kenya’s new total is 120 − 30 = 90, below Peru (105), Fiji (95) and Oman (95): three teams ahead.',
      alternatives: 'Precomputing the new totals in a CTE would avoid repeating the sum.',
      tradeoff: 'Repeating the sum keeps the query a single SELECT the trace can draw.',
      when: 'Ranking on a derived value.',
    },
    {
      line: 6,
      what: 'Or its new total is equal and its name comes first, and the result is named rank_diff.',
      why: 'The same name tie-break applies to the new ranking.',
      how: 'Fiji and Oman both have 95 after the round; Fiji is ahead because of its name, so Oman moves from 4th to 3rd: +1.',
      alternatives: 'Breaking ties by team_id would give a different, wrong ranking.',
      tradeoff: 'The tie-break must be exactly the one the question gives.',
      when: 'Ranking with ties after an update.',
    },
    {
      line: 7,
      what: 'Reads every team from the ranking.',
      why: 'Every team must appear in the answer.',
      how: 'The sample has five teams, from Kenya (team 1) to Chile (team 5).',
      alternatives: 'Starting from points_change gives the same teams, since every team has a change row.',
      tradeoff: 'Starting from the main table is the natural reading.',
      when: 'Per-team reports where every team must appear.',
    },
    {
      line: 8,
      what: 'Attaches each team’s change in points.',
      why: 'The team’s own new total is needed in the second count.',
      how: 'Kenya is paired with −30 and Peru with +10.',
      alternatives: 'A LEFT JOIN with coalesce(c.points_change, 0) would protect against a missing change row.',
      tradeoff: 'The question guarantees every team has a row, so an inner join is enough.',
      when: 'One-to-one joins on a shared key.',
    },
    {
      line: 9,
      what: 'Lists teams by their register number.',
      why: 'Any order is accepted; team order is easy to check.',
      how: 'Teams 1 to 5 in the sample.',
      alternatives: 'Ordering by rank_diff descending would put the biggest climbers first.',
      tradeoff: 'team_id is unique, so the order is deterministic.',
      when: 'Presenting a per-team list.',
    },
  ],
  alternatives: [
    {
      name: 'Two RANK() windows',
      sql: WINDOW_RANK,
      verdict: 'equivalent',
      explanation: 'Each RANK() numbers the teams by one ranking; since names are unique, no two teams tie and the ranks are 1 to n.',
      readability: 'Shorter and closer to how the question is phrased.',
      performance: 'Two sorts instead of a subquery per team; better on large tables.',
      prefer: 'This when window functions are available; the reference for a drawable trace.',
    },
    {
      name: 'Ranking by points only',
      sql: `select t.team_id, t.name,
       rank() over (order by t.points desc)
     - rank() over (order by t.points + c.points_change desc) as rank_diff
from team_points t
join points_change c on c.team_id = t.team_id
order by t.team_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'name-breaks-ties'],
      explanation: 'Without the name tie-break, teams on equal points share a rank, so their differences change.',
      readability: 'Looks complete but drops one rule.',
      performance: 'The same.',
      prefer: 'The reference: ties are broken by name.',
    },
  ],
  debugging: [
    {
      name: 'New rank minus old rank',
      sql: `select t.team_id, t.name,
       rank() over (order by t.points + c.points_change desc, t.name)
     - rank() over (order by t.points desc, t.name) as rank_diff
from team_points t
join points_change c on c.team_id = t.team_id;`,
      errorPattern: null,
      differsOn: ['sample', 'name-breaks-ties'],
      what: 'No error, but every sign is flipped: Kenya shows +3 although it fell.',
      where: 'The order of the two ranks in the subtraction.',
      why: 'A smaller rank number is better, so climbing makes the new rank smaller; old minus new is the positive one.',
      diagnose: 'Teams that gained points show negative numbers.',
      fix: 'Subtract the new rank from the old rank.',
      prevent: 'Check one obvious team by hand: the biggest gainer must get a positive number.',
    },
    {
      name: 'Alias in single quotes',
      sql: `select t.team_id, t.name, 0 as 'rank_diff' from team_points t;`,
      errorPattern: 'syntax error at or near "\'rank_diff\'"',
      what: 'PostgreSQL refuses the statement.',
      where: "`as 'rank_diff'`.",
      why: 'MySQL accepts a string literal as a column alias; in PostgreSQL single quotes always make a string value, never a name.',
      diagnose: 'A syntax error pointing at the quoted alias.',
      fix: 'Write `as rank_diff`, or `as "rank_diff"` if quoting is really needed.',
      prevent: 'Single quotes for values, double quotes (or none) for names.',
    },
  ],
  experiments: [
    {
      name: 'Chile has a great round',
      hypothesis: 'If Chile gains 45 instead of 5, it jumps from 5th to 1st and every other team slips one place.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update points_change set points_change = 45 where team_id = 5'],
      why: 'Chile’s new total is 105, level with Peru; ‘Chile’ sorts first, so Chile is 1st and Peru 2nd.',
      conclusion: 'One team’s change moves the ranks of every team it passes.',
      changesResult: true,
    },
    {
      name: 'ROW_NUMBER instead of RANK',
      hypothesis: 'With the name in the ORDER BY, no ties remain, so ROW_NUMBER gives the same ranks as RANK.',
      caseId: 'name-breaks-ties',
      before: WINDOW_RANK,
      after: `select t.team_id, t.name,
       row_number() over (order by t.points desc, t.name)
     - row_number() over (order by t.points + c.points_change desc, t.name) as rank_diff
from team_points t
join points_change c on c.team_id = t.team_id
order by t.team_id;`,
      why: 'RANK and ROW_NUMBER differ only on ties, and unique names mean there are none.',
      conclusion: 'A complete tie-break makes every ranking function agree.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'An international netball federation publishes a ranking table and, after each round, a list of points gained or lost. Fans want to see how many places each team moved.',
    statement: 'Teams are ranked by points (highest first), with ties broken by name in alphabetical order. Apply every team’s points_change and rank again. Return team_id, name and rank_diff = old rank − new rank for every team, in any order.',
    objective: 'Compute a rank as 1 + the number of teams ahead, with a tie-break, before and after an update, and subtract.',
    assumptions: ['Every team has exactly one row in points_change.', 'Country names are unique, so there are never two teams on the same rank.', 'A positive rank_diff means the team climbed.'],
    intuition: 'A team’s rank is one more than the number of teams ahead of it. Count the teams ahead before the round and after it; the difference is how far the team moved.',
    construction: [
      'Join each team to its points change.',
      'Count teams ahead before: more points, or equal points and earlier name.',
      'Count teams ahead after, using points + points_change on both sides.',
      'Subtract the second count from the first.',
    ],
    processing: 'FROM team_points JOIN points_change → for each team, two correlated COUNTs over all teams → subtract → SELECT → ORDER BY team_id.',
    complexity: 'Each of n teams counts over all n teams twice: O(n²), fine for a ranking of national teams; the RANK() form is O(n log n).',
    mistakes: ['Subtracting in the wrong direction.', 'Forgetting the name tie-break, so tied teams share a rank.', 'Using the old points for other teams in the new ranking.', 'Quoting the alias with single quotes as in MySQL.'],
    hints: ['What is the rank of a team with no team ahead of it?', 'When is team A ahead of team B if they have the same points?', 'Does a smaller rank number mean better or worse?'],
    edgeCases: ['Teams tied on points before or after: the name decides.', 'A team with points_change 0 can still move when others pass it.', 'A team losing points.', 'No teams: empty answer.'],
    postgresNotes: ['MySQL allows a quoted string as an alias (AS \'rank_diff\'); PostgreSQL needs a plain or double-quoted name.', 'The MySQL solution casts ranks to SIGNED to avoid unsigned underflow; PostgreSQL’s bigint is signed, so no cast is needed.'],
    practice: 'Return only the teams that climbed, with how many places, biggest climbers first.',
  },
};
