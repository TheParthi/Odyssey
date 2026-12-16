import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.team_id, t.team_name,
       coalesce(sum(case when m.host_goals = m.guest_goals then 1
                         when m.host_team = t.team_id and m.host_goals > m.guest_goals then 3
                         when m.guest_team = t.team_id and m.guest_goals > m.host_goals then 3
                         else 0 end), 0) as num_points
from teams t
left join matches m on m.host_team = t.team_id or m.guest_team = t.team_id
group by t.team_id, t.team_name
order by num_points desc, t.team_id;`;

export const footballTournamentPoints: SqlProblemDef = {
  id: 'football-tournament-points',
  title: 'League points for every football team',
  catalogueIds: ['lc1212'],
  interpreted: false,
  area: 11,
  concepts: ['LEFT JOIN on either of two columns', 'CASE scores a match from one team’s side', 'COALESCE turns no matches into 0', 'ORDER BY with a tie-breaker'],
  tables: [
    {
      name: 'teams',
      meaning: 'Clubs entered in a county amateur football league.',
      columns: [
        { name: 'team_id', type: 'integer', primaryKey: true, meaning: 'Club number given by the league office.' },
        { name: 'team_name', type: 'text', meaning: 'The club’s registered name.' },
      ],
    },
    {
      name: 'matches',
      meaning: 'Every league match played so far, with the final score.',
      columns: [
        { name: 'match_id', type: 'integer', primaryKey: true, meaning: 'Match number on the fixture list.' },
        { name: 'host_team', type: 'integer', references: 'teams.team_id', meaning: 'The club playing at home.' },
        { name: 'guest_team', type: 'integer', references: 'teams.team_id', meaning: 'The visiting club.' },
        { name: 'host_goals', type: 'integer', meaning: 'Goals scored by the home club.' },
        { name: 'guest_goals', type: 'integer', meaning: 'Goals scored by the visiting club.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Kestrel Athletic wins once and draws twice for 5 points; Harbour Rovers and Old Quarry FC both reach 4 and are split by team_id; Mill Lane United loses everything and Riverside Wanderers never played, both 0.',
      rows: {
        teams: [
          [10, 'Harbour Rovers'],
          [20, 'Mill Lane United'],
          [30, 'Kestrel Athletic'],
          [40, 'Old Quarry FC'],
          [50, 'Riverside Wanderers'],
        ],
        matches: [
          [1, 10, 20, 2, 1],
          [2, 30, 10, 0, 0],
          [3, 20, 40, 1, 3],
          [4, 40, 30, 2, 2],
          [5, 30, 20, 4, 1],
        ],
      },
    },
    {
      id: 'level-on-points',
      name: 'Everyone level on points',
      why: 'Three teams each win one match (one at home, the others away), so all have 3 points and the order falls to team_id; team 9 has no matches at all and must still appear with 0.',
      rows: {
        teams: [
          [7, 'Copper Bay'],
          [3, 'Fernhill Town'],
          [5, 'Ashgrove Rangers'],
          [9, 'Saltmarsh Albion'],
        ],
        matches: [
          [11, 7, 3, 1, 0],
          [12, 3, 5, 2, 0],
          [13, 5, 7, 3, 1],
        ],
      },
    },
    {
      id: 'no-teams',
      name: 'League not set up yet',
      why: 'With no clubs registered there is no one to give points to, so the table is empty.',
      rows: { teams: [], matches: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['team_id', 'team_name', 'num_points'],
      rows: [[30, 'Kestrel Athletic', 5], [10, 'Harbour Rovers', 4], [40, 'Old Quarry FC', 4], [20, 'Mill Lane United', 0], [50, 'Riverside Wanderers', 0]],
    },
    'level-on-points': {
      columns: ['team_id', 'team_name', 'num_points'],
      rows: [[3, 'Fernhill Town', 3], [5, 'Ashgrove Rangers', 3], [7, 'Copper Bay', 3], [9, 'Saltmarsh Albion', 0]],
    },
    'no-teams': {
      columns: ['team_id', 'team_name', 'num_points'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each club’s number and name, the first two output columns.',
      why: 'The answer is one row per registered club, identified by number and name.',
      how: 'Both come from teams, so Riverside Wanderers (50), who never played, still appears.',
      alternatives: 'Taking the number from matches would give NULL for clubs with no matches at all.',
      tradeoff: 'Always take identifying columns from the table that lists every club.',
      when: 'Any league table or leaderboard that must list every entrant.',
    },
    {
      line: 2,
      what: 'Starts the points total; a drawn match is worth 1 point to either side.',
      why: 'A draw gives 1 point no matter whether this club was at home or away.',
      how: 'Match 2 ended 0-0 between Kestrel (30) and Harbour Rovers (10), so both rows score 1.',
      alternatives: 'Two separate SUMs, one for home rows and one for away rows, could be added together.',
      tradeoff: 'Testing the draw first keeps the two win branches simpler to read.',
      when: 'Scoring rules where one outcome is the same for both sides of a pairing.',
    },
    {
      line: 3,
      what: 'Gives 3 points when this club was at home and scored more than the visitors.',
      why: 'A win is worth 3, but only to the side that actually won the match.',
      how: 'Match 1 ended 2-1 with Harbour Rovers (10) at home, so their row for match 1 scores 3.',
      alternatives: 'A GREATEST/LEAST trick on the goals is shorter but much harder to read and check.',
      tradeoff: 'Spelling out the side explicitly costs a line but avoids crediting the loser.',
      when: 'Any time the joined row could belong to either side of a pairing.',
    },
    {
      line: 4,
      what: 'Gives 3 points when this club was the visitor and outscored the home side.',
      why: 'Away wins count just like home wins, so the guest side needs its own branch.',
      how: 'Match 3 ended 1-3 with Old Quarry FC (40) away, so their row for match 3 scores 3.',
      alternatives: 'Swapping columns in a UNION ALL of home rows and away rows gives one row per club per match.',
      tradeoff: 'The CASE keeps it one SELECT that the trace can draw; the UNION is more uniform.',
      when: 'Symmetric scoring where each record has a host column and a guest column.',
    },
    {
      line: 5,
      what: 'Scores a loss or a missing match as 0, then turns an all-NULL total into 0.',
      why: 'A club with no matches gets one NULL row from the LEFT JOIN, and SUM of nothing is NULL.',
      how: 'Mill Lane United (20) lost three times, 0 + 0 + 0; Riverside Wanderers sums a single 0 from the NULL row.',
      alternatives: 'Dropping ELSE 0 still works because COALESCE catches the NULL total for clubs with no matches.',
      tradeoff: 'Keeping both makes the 0 explicit at the row level and at the total level.',
      when: 'Totals after a LEFT JOIN where some groups have nothing to add up.',
    },
    {
      line: 6,
      what: 'Reads every registered club, calling the table t.',
      why: 'The club list decides who appears in the answer, matches or not.',
      how: 'Five clubs in the sample, including one with no fixtures played.',
      alternatives: 'Starting from matches would lose any club that has not played a single match yet.',
      tradeoff: 'Start from the table that defines the population of the report.',
      when: 'Reports that must include every member, even inactive ones.',
    },
    {
      line: 7,
      what: 'Attaches every match the club played, at home or away, keeping clubs with none.',
      why: 'A club’s matches are found in either host_team or guest_team, so the join tests both.',
      how: 'Kestrel (30) matches rows 2, 4 and 5; Riverside (50) matches nothing and keeps one NULL row.',
      alternatives: 'Joining matches twice (once as host, once as guest) needs care to avoid multiplying rows.',
      tradeoff: 'An OR join is simple but cannot use one index as neatly as two separate joins.',
      when: 'Pairings stored with two role columns, such as host/guest or sender/receiver.',
    },
    {
      line: 8,
      what: 'Makes one group per club, so the points add up per club.',
      why: 'Points are reported per club; the name is listed because it is selected too.',
      how: 'Harbour Rovers’ two rows (match 1 for 3 and match 2 for 1) form one group totalling 4.',
      alternatives: 'group by t.team_id alone is valid PostgreSQL because team_id is the primary key.',
      tradeoff: 'Listing the name as well works in every database and in Odyssey’s trace.',
      when: 'Per-entity aggregates where the entity’s descriptive columns are also shown.',
    },
    {
      line: 9,
      what: 'Sorts by points, highest first, and breaks ties by the smaller team_id.',
      why: 'The question asks for this exact order, and ties must be fully decided.',
      how: 'Harbour Rovers (10) and Old Quarry FC (40) both have 4, so 10 comes before 40.',
      alternatives: 'Ordering by points alone leaves tied clubs in whatever order the database produces.',
      tradeoff: 'The tie-breaker costs nothing and makes the output reproducible.',
      when: 'Any ranking where two entries can share the same score.',
    },
  ],
  alternatives: [
    {
      name: 'Home rows and away rows stacked with UNION ALL',
      sql: `select t.team_id, t.team_name, coalesce(sum(r.points), 0) as num_points
from teams t
left join (
  select host_team as team_id,
         case when host_goals > guest_goals then 3 when host_goals = guest_goals then 1 else 0 end as points
  from matches
  union all
  select guest_team,
         case when guest_goals > host_goals then 3 when guest_goals = host_goals then 1 else 0 end
  from matches
) r on r.team_id = t.team_id
group by t.team_id, t.team_name
order by num_points desc, t.team_id;`,
      verdict: 'equivalent',
      explanation: 'Each match becomes two rows, one from each club’s point of view, so the scoring never has to ask which side the club was on.',
      readability: 'Very uniform, but longer, and the derived table cannot be drawn by the trace.',
      performance: 'Reads matches twice; the join is a plain equality that indexes well.',
      prefer: 'This when the per-match points are reused elsewhere; the CASE version for a single query.',
    },
    {
      name: 'Inner join',
      sql: `select t.team_id, t.team_name,
       sum(case when m.host_goals = m.guest_goals then 1
                when m.host_team = t.team_id and m.host_goals > m.guest_goals then 3
                when m.guest_team = t.team_id and m.guest_goals > m.host_goals then 3
                else 0 end) as num_points
from teams t
join matches m on m.host_team = t.team_id or m.guest_team = t.team_id
group by t.team_id, t.team_name
order by num_points desc, t.team_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'level-on-points'],
      explanation: 'A club that has not played has no matching match row, so it disappears instead of showing 0 points.',
      readability: 'Looks almost identical, which is why the mistake is easy to make.',
      performance: 'Slightly cheaper, since no NULL rows are produced.',
      prefer: 'The reference: the question asks for every team.',
    },
  ],
  debugging: [
    {
      name: 'Points for any decisive result',
      sql: `select t.team_id, t.team_name,
       coalesce(sum(case when m.host_goals = m.guest_goals then 1
                         when m.host_goals <> m.guest_goals then 3
                         else 0 end), 0) as num_points
from teams t
left join matches m on m.host_team = t.team_id or m.guest_team = t.team_id
group by t.team_id, t.team_name
order by num_points desc, t.team_id;`,
      errorPattern: null,
      differsOn: ['sample', 'level-on-points'],
      what: 'No error, but losing clubs collect 3 points as if they had won.',
      where: 'The second WHEN checks only that someone won, not that this club did.',
      why: 'Each joined row belongs to one club, and the CASE never compares that club with the winning side.',
      diagnose: 'Mill Lane United, who lost every match, appear with 9 points.',
      fix: 'Tie each win branch to the side: host_team = t.team_id with host_goals > guest_goals, and the same for the guest.',
      prevent: 'When a row can belong to either side of a pairing, always say which side you are scoring.',
    },
    {
      name: 'MySQL IF() for the points',
      sql: `select t.team_id, t.team_name,
       sum(if(m.host_goals = m.guest_goals, 1, 0)) as num_points
from teams t
left join matches m on m.host_team = t.team_id or m.guest_team = t.team_id
group by t.team_id, t.team_name;`,
      errorPattern: 'function if\\(boolean, integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement before running it.',
      where: '`if(m.host_goals = m.guest_goals, 1, 0)`.',
      why: 'IF() is a MySQL function; PostgreSQL has no function by that name and uses CASE instead.',
      diagnose: 'The error names a function if(boolean, integer, integer) that does not exist.',
      fix: 'Write `case when m.host_goals = m.guest_goals then 1 else 0 end`.',
      prevent: 'Use CASE for conditions in every database; it is standard SQL.',
    },
    {
      name: 'SUM without COALESCE',
      sql: `select t.team_id, t.team_name,
       sum(case when m.host_goals = m.guest_goals then 1
                when m.host_team = t.team_id and m.host_goals > m.guest_goals then 3
                when m.guest_team = t.team_id and m.guest_goals > m.host_goals then 3
                end) as num_points
from teams t
left join matches m on m.host_team = t.team_id or m.guest_team = t.team_id
group by t.team_id, t.team_name
order by num_points desc, t.team_id;`,
      errorPattern: null,
      differsOn: ['sample', 'level-on-points'],
      what: 'Clubs without points show NULL, and they jump to the TOP of the table.',
      where: 'The missing ELSE 0 and the missing COALESCE around SUM.',
      why: 'SUM of only NULLs is NULL, and PostgreSQL sorts NULL first in a descending order.',
      diagnose: 'A club with an empty points cell sits above the leader.',
      fix: 'Wrap the SUM in coalesce(…, 0), or give the CASE an ELSE 0.',
      prevent: 'Totals after a LEFT JOIN need a default; check how NULL sorts in your ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'Mill Lane United turn match 1 around',
      hypothesis: 'If the visitors win match 1 3-2, Harbour Rovers lose 3 points and Mill Lane United gain 3.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update matches set guest_goals = 3 where match_id = 1'],
      why: 'Match 1 now goes to the guest branch for club 20 and to ELSE 0 for club 10.',
      conclusion: 'Each match is scored separately from each club’s side, so one result moves two clubs.',
      changesResult: true,
    },
    {
      name: 'Remove ELSE 0',
      hypothesis: 'Without ELSE 0 losses become NULL, but COALESCE still gives the right totals.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select t.team_id, t.team_name,
       coalesce(sum(case when m.host_goals = m.guest_goals then 1
                         when m.host_team = t.team_id and m.host_goals > m.guest_goals then 3
                         when m.guest_team = t.team_id and m.guest_goals > m.host_goals then 3
                         end), 0) as num_points
from teams t
left join matches m on m.host_team = t.team_id or m.guest_team = t.team_id
group by t.team_id, t.team_name
order by num_points desc, t.team_id;`,
      why: 'SUM skips NULLs, so a loss adds nothing either way, and a club with only NULLs is rescued by COALESCE.',
      conclusion: 'Either ELSE 0 or COALESCE is enough for the totals; together they make the intent obvious.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A county amateur football league keeps its fixtures in a database and wants the league table printed for the club notice boards each week.',
    statement: 'Return team_id, team_name and num_points for every club. A win is worth 3 points, a draw 1 and a loss 0, whether the club was at home or away. Clubs that have not played show 0. Sort by num_points from highest to lowest, then by team_id from lowest to highest.',
    objective: 'Score a pairing from one side with CASE, keep every club with a LEFT JOIN on either column, and break ties deterministically.',
    assumptions: ['A club never plays itself.', 'Goal counts are never NULL.', 'Every match refers to registered clubs.'],
    intuition: 'Look at the league from one club at a time: find all its matches on either side, award each match 3, 1 or 0 from that club’s point of view, and add them up.',
    construction: ['Start from teams so every club is listed.', 'LEFT JOIN matches where the club is the host or the guest.', 'Score each joined row with CASE: draw 1, the club’s own win 3, otherwise 0.', 'SUM per club and COALESCE to 0.', 'Order by points descending, then team_id.'],
    processing: 'FROM teams → LEFT JOIN matches (host or guest) → GROUP BY club → SUM(CASE …) → COALESCE → SELECT → ORDER BY num_points DESC, team_id.',
    complexity: 'Each match joins to two clubs, so the join has about 2·m + t rows; one grouping pass and a sort of t clubs.',
    mistakes: ['Giving 3 points to any decisive match, so losers score too.', 'An inner join that drops clubs with no matches.', 'Forgetting COALESCE, so NULL totals sort to the top in DESC order.', 'Ordering by points only, leaving ties in random order.'],
    hints: ['From one club’s side, how do you know whether a 2-1 was a win or a loss?', 'Which clubs get only a NULL row from the LEFT JOIN?', 'Where does NULL go in ORDER BY … DESC in PostgreSQL?'],
    edgeCases: ['A club with no matches: 0.', 'Several clubs on the same points: lower team_id first.', 'A 0-0 draw: 1 point each.', 'No clubs: empty table.'],
    postgresNotes: ['MySQL’s IF(cond, a, b) does not exist in PostgreSQL; write CASE WHEN cond THEN a ELSE b END.', 'MySQL’s IFNULL becomes COALESCE.', 'PostgreSQL puts NULLs first in DESC order (MySQL puts them last), so a missing COALESCE shows up at the top.'],
    practice: 'Extend the table with goals_for, goals_against and a goal difference column, and use goal difference as the second sort key.',
  },
};
