import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.team_id, t.team_name,
       sum(case when t.team_id = m.host_team and m.host_goals > m.guest_goals then 3
                when t.team_id = m.guest_team and m.guest_goals > m.host_goals then 3
                when m.host_goals = m.guest_goals then 1
                else 0 end) as num_points
from teams t
left join matches m on t.team_id in (m.host_team, m.guest_team)
group by t.team_id, t.team_name
order by num_points desc, t.team_id;`;

export const teamScores: SqlProblemDef = {
  id: 'team-scores',
  title: 'Team points in a football tournament',
  catalogueIds: ['tuf32'],
  interpreted: true,
  area: 10,
  concepts: ['CASE with several branches', 'joining on either of two columns (IN)', 'LEFT JOIN keeps teams with no match', 'ranking with a tie-breaker'],
  tables: [
    {
      name: 'teams',
      meaning: 'One row per team in the tournament.',
      columns: [
        { name: 'team_id', type: 'integer', primaryKey: true, meaning: 'The team.' },
        { name: 'team_name', type: 'text', meaning: 'Its name.' },
      ],
    },
    {
      name: 'matches',
      meaning: 'One row per finished match between a host team and a guest team, with the goals each scored.',
      columns: [
        { name: 'match_id', type: 'integer', primaryKey: true, meaning: 'The match.' },
        { name: 'host_team', type: 'integer', references: 'teams.team_id', meaning: 'The home side.' },
        { name: 'guest_team', type: 'integer', references: 'teams.team_id', meaning: 'The visitors.' },
        { name: 'host_goals', type: 'integer', meaning: 'Goals scored by the host.' },
        { name: 'guest_goals', type: 'integer', meaning: 'Goals scored by the guest.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'A win is 3, a draw 1 and a loss 0, for host and guest alike; Chicago played nothing and must show 0; two teams tie on points.',
      rows: {
        teams: [
          [10, 'Leetcode FC'],
          [20, 'NewYork FC'],
          [30, 'Atlanta FC'],
          [40, 'Chicago FC'],
          [50, 'Toronto FC'],
        ],
        matches: [
          [1, 10, 20, 3, 0],
          [2, 30, 10, 2, 2],
          [3, 10, 50, 5, 1],
          [4, 20, 30, 1, 0],
          [5, 50, 30, 1, 0],
        ],
      },
    },
    {
      id: 'away-wins',
      name: 'Only away wins',
      why: 'Every match is won by the guest, so the guest branch of the CASE must give the points; hosts get 0.',
      rows: {
        teams: [
          [1, 'Hosts'],
          [2, 'Visitors'],
        ],
        matches: [
          [1, 1, 2, 0, 1],
          [2, 1, 2, 2, 3],
        ],
      },
    },
    {
      id: 'no-teams',
      name: 'No teams registered',
      why: 'With no teams there is nothing to rank: an empty result.',
      rows: { teams: [], matches: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['team_id', 'team_name', 'num_points'],
      rows: [[10, 'Leetcode FC', 7], [20, 'NewYork FC', 3], [50, 'Toronto FC', 3], [30, 'Atlanta FC', 1], [40, 'Chicago FC', 0]],
    },
    'away-wins': {
      columns: ['team_id', 'team_name', 'num_points'],
      rows: [[2, 'Visitors', 6], [1, 'Hosts', 0]],
    },
    'no-teams': {
      columns: ['team_id', 'team_name', 'num_points'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each team’s id and name.',
      why: 'The table lists every team.',
      how: 'Both are grouping columns, one value per team.',
      alternatives: 'Return only the name if ids are not needed.',
      tradeoff: 'The id is the tie-breaker, so returning it makes the order checkable.',
      when: 'League tables and similar rankings.',
    },
    {
      line: 2,
      what: 'Gives 3 points to the host when the host won.',
      why: 'A win is worth 3 points to the winner.',
      how: 'CASE checks its branches top to bottom and uses the first that is TRUE. This one needs the team to be the host AND the host to have more goals.',
      alternatives: 'Two separate sums, one over matches as host and one as guest, joined together.',
      tradeoff: 'One CASE handles both roles in one pass; two sums are easier to check one at a time.',
      when: 'Scoring rules with several outcomes.',
    },
    {
      line: 3,
      what: 'Gives 3 points to the guest when the guest won.',
      why: 'An away win is worth the same as a home win.',
      how: 'Reached only when the first branch was not TRUE. Visitors in “away-wins” score here.',
      alternatives: 'Merge the two win branches with OR.',
      tradeoff: 'Separate branches read like the rules.',
      when: 'Rules that depend on a row’s role.',
    },
    {
      line: 4,
      what: 'Gives 1 point to either side for a draw.',
      why: 'A draw is worth 1 point to both teams.',
      how: 'A draw cannot match the win branches, so it reaches this one whatever the team’s role.',
      alternatives: 'Check the draw first; the order does not matter here because the branches cannot overlap.',
      tradeoff: 'Ordering branches so they cannot overlap keeps CASE easy to reason about.',
      when: 'Outcomes shared by both sides.',
    },
    {
      line: 5,
      what: 'Gives 0 for a loss, or for the padded row of a team with no match, and sums the points.',
      why: 'Losses are worth nothing, and a team that never played must show 0, not NULL.',
      how: 'For Chicago the LEFT JOIN gives one row of NULLs: every comparison is UNKNOWN, so CASE falls to ELSE 0 and the sum is 0.',
      alternatives: 'Without ELSE the padded row would be NULL, SUM would return NULL, and COALESCE would be needed.',
      tradeoff: 'ELSE 0 handles losses and missing matches in one place.',
      when: 'Sums that must be 0, not NULL, for entities with no events.',
    },
    {
      line: 6,
      what: 'Starts from the teams, all of them.',
      why: 'Every team must appear, played or not.',
      how: 'Five teams in the sample, including Chicago with no match.',
      alternatives: 'Starting from matches would lose teams that never played.',
      tradeoff: 'Start from the table that lists everything to report.',
      when: 'Tables that must include zeros.',
    },
    {
      line: 7,
      what: 'Attaches every match the team played, as host or guest.',
      why: 'A team’s points come from all its matches, in both roles.',
      how: '`t.team_id in (m.host_team, m.guest_team)` is TRUE when the team is either side. Leetcode FC matches three rows; Chicago matches none and is kept with NULLs.',
      alternatives: '`m.host_team = t.team_id or m.guest_team = t.team_id` is the same condition.',
      tradeoff: 'IN with a list is shorter than OR.',
      when: 'Joining a row that can appear in either of two columns.',
    },
    {
      line: 8,
      what: 'Makes one group per team, matches and all.',
      why: 'Points are totalled per team.',
      how: 'Each team’s matches form its group; Chicago’s group has its one padded row.',
      alternatives: 'No other grouping fits a league table.',
      tradeoff: 'Group by the key, with the name alongside.',
      when: 'Totals computed separately for each entity.',
    },
    {
      line: 9,
      what: 'Ranks by points, highest first, then by team id, and ends the statement.',
      why: 'A league table is ordered by points, and ties need a rule.',
      how: 'Teams on equal points are ordered by the smaller id first.',
      alternatives: 'Goal difference is a common real tie-breaker, but needs another computed column.',
      tradeoff: 'Any fixed tie-breaker makes the order fully determined.',
      when: 'Every ranking where ties are possible.',
    },
  ],
  alternatives: [
    {
      name: 'Inner join',
      sql: `select t.team_id, t.team_name,
       sum(case when t.team_id = m.host_team and m.host_goals > m.guest_goals then 3
                when t.team_id = m.guest_team and m.guest_goals > m.host_goals then 3
                when m.host_goals = m.guest_goals then 1
                else 0 end) as num_points
from teams t
join matches m on t.team_id in (m.host_team, m.guest_team)
group by t.team_id, t.team_name
order by num_points desc, t.team_id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Drops Chicago, which played no match. Agrees where every team played.',
      readability: 'One word different.',
      performance: 'Same.',
      prefer: 'The reference: a league table lists every team.',
    },
    {
      name: 'OR instead of IN',
      sql: `select t.team_id, t.team_name,
       sum(case when t.team_id = m.host_team and m.host_goals > m.guest_goals then 3
                when t.team_id = m.guest_team and m.guest_goals > m.host_goals then 3
                when m.host_goals = m.guest_goals then 1
                else 0 end) as num_points
from teams t
left join matches m on m.host_team = t.team_id or m.guest_team = t.team_id
group by t.team_id, t.team_name
order by num_points desc, t.team_id;`,
      verdict: 'equivalent',
      explanation: 'The same join condition written with OR.',
      readability: 'Longer, equally clear.',
      performance: 'Same.',
      prefer: 'Either.',
    },
  ],
  debugging: [
    {
      name: 'Points for the host only',
      sql: `select t.team_id, t.team_name,
       sum(case when m.host_goals > m.guest_goals then 3
                when m.host_goals = m.guest_goals then 1
                else 0 end) as num_points
from teams t
left join matches m on t.team_id in (m.host_team, m.guest_team)
group by t.team_id, t.team_name
order by num_points desc, t.team_id;`,
      errorPattern: null,
      differsOn: ['sample', 'away-wins'],
      what: 'No error; a host win gives 3 points to BOTH teams.',
      where: 'The win branch, which ignores which side the team was on.',
      why: 'Each match row is joined to both of its teams; without checking the team’s role, the loser of a home win is scored as a winner.',
      diagnose: 'The total points per match should be 3 (a win) or 2 (a draw); here some matches give 6.',
      fix: 'Check the team’s role in each win branch.',
      prevent: 'When one row is seen from two sides, every rule must say which side.',
    },
    {
      name: 'CASE without ELSE',
      sql: `select t.team_id, t.team_name,
       sum(case when t.team_id = m.host_team and m.host_goals > m.guest_goals then 3
                when t.team_id = m.guest_team and m.guest_goals > m.host_goals then 3
                when m.host_goals = m.guest_goals then 1 end) as num_points
from teams t
left join matches m on t.team_id in (m.host_team, m.guest_team)
group by t.team_id, t.team_name
order by num_points desc, t.team_id;`,
      errorPattern: null,
      differsOn: ['sample', 'away-wins'],
      what: 'No error; teams with no points at all show NULL instead of 0, and sort first.',
      where: 'The missing `else 0`.',
      why: 'Losses become NULL; SUM skips them, but a team with only losses (or no match) sums nothing and gets NULL. In descending order PostgreSQL puts NULLs first.',
      diagnose: 'A NULL at the top of a ranking.',
      fix: 'Add `else 0`.',
      prevent: 'Give every CASE that feeds a SUM an ELSE.',
    },
  ],
  experiments: [
    {
      name: 'Points per match row',
      hypothesis: 'Without grouping, each team-match row shows the points that team earned in that match.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select t.team_name, m.match_id,
       case when t.team_id = m.host_team and m.host_goals > m.guest_goals then 3
            when t.team_id = m.guest_team and m.guest_goals > m.host_goals then 3
            when m.host_goals = m.guest_goals then 1
            else 0 end as points
from teams t
left join matches m on t.team_id in (m.host_team, m.guest_team)
order by t.team_id, m.match_id;`,
      why: 'Each match appears twice, once for each team; Chicago appears once with no match.',
      conclusion: 'SUM then adds each team’s rows.',
      changesResult: true,
    },
    {
      name: 'Chicago plays and draws',
      hypothesis: 'A 1–1 draw between Chicago and Atlanta gives each one point.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into matches (match_id, host_team, guest_team, host_goals, guest_goals) values (6, 40, 30, 1, 1)'],
      why: 'Chicago moves from 0 to 1 and Atlanta gains a point.',
      conclusion: 'A draw adds 1 to both rows of the match.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A football tournament publishes a league table after every round: 3 points for a win, 1 for a draw, 0 for a loss.',
    statement: 'For every team, return its id, its name and its total points (num_points), including teams that have not played. Sort by points descending, then team id ascending.',
    objective: 'Score each row with a multi-branch CASE that depends on the row’s role, and total it per team with a LEFT JOIN so every team appears.',
    assumptions: ['A team never plays itself.', 'Goals are never NULL.'],
    intuition: 'Look at every match from each team’s side, award 3, 1 or 0, and add up per team.',
    construction: ['LEFT JOIN matches where the team is host or guest.', 'CASE: win as host 3, win as guest 3, draw 1, else 0.', 'SUM per team.', 'Order by points desc, team id.'],
    processing: 'Logically: FROM teams → LEFT JOIN matches (each match joins twice, once per team) → GROUP BY team → SELECT SUM(CASE …) → ORDER BY num_points DESC, team_id.',
    complexity: 'Each match is joined to its two teams: O(t + m) rows, then one grouping pass.',
    mistakes: ['Not checking the team’s role.', 'CASE without ELSE.', 'An inner join that drops idle teams.'],
    hints: ['From whose side is each joined row seen?', 'What should a team with no match show?', 'How are ties ordered?'],
    edgeCases: ['A team that never played: 0.', 'Away wins.', 'Ties on points.'],
    practice: 'Add each team’s goal difference and use it as the first tie-breaker.',
  },
};
