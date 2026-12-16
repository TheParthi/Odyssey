import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with points as (
  select m.first_player as player_id, m.first_score as score
  from matches m
  union all
  select m.second_player, m.second_score
  from matches m
),
totals as (
  select p.group_id, p.player_id,
         row_number() over (partition by p.group_id
                            order by sum(pt.score) desc, p.player_id) as rk
  from points pt
  join players p on p.player_id = pt.player_id
  group by p.group_id, p.player_id
)
select group_id, player_id
from totals
where rk = 1;`;

export const groupTournamentWinners: SqlProblemDef = {
  id: 'group-tournament-winners',
  title: 'Winner of each tournament group',
  catalogueIds: ['lc1194'],
  interpreted: false,
  area: 14,
  concepts: ['UNION ALL to unpivot two player columns', 'SUM per player', 'ROW_NUMBER per group with a tie-break', 'top row per group'],
  tables: [
    {
      name: 'players',
      meaning: 'Players entered in a table-tennis club’s autumn tournament, each placed in one group.',
      columns: [
        { name: 'player_id', type: 'integer', primaryKey: true, meaning: 'Player number.' },
        { name: 'group_id', type: 'integer', meaning: 'The group the player plays in.' },
      ],
    },
    {
      name: 'matches',
      meaning: 'Group-stage matches. Both players of a match are in the same group.',
      columns: [
        { name: 'match_id', type: 'integer', primaryKey: true, meaning: 'Match number.' },
        { name: 'first_player', type: 'integer', references: 'players.player_id', meaning: 'The player listed first.' },
        { name: 'second_player', type: 'integer', references: 'players.player_id', meaning: 'The player listed second.' },
        { name: 'first_score', type: 'integer', meaning: 'Points won by the first player in this match.' },
        { name: 'second_score', type: 'integer', meaning: 'Points won by the second player in this match.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Group 1 is won by 104 with 6 points; group 2 has 102 and 105 tied on 5, so the lower id 102 wins; group 3 is won by 106, who scored mostly as the second player. Player 109 never played.',
      rows: {
        players: [
          [101, 1], [104, 1], [107, 1],
          [102, 2], [105, 2],
          [103, 3], [106, 3], [109, 3],
        ],
        matches: [
          [1, 101, 104, 3, 1],
          [2, 107, 101, 2, 2],
          [3, 104, 107, 5, 0],
          [4, 102, 105, 1, 3],
          [5, 105, 102, 1, 2],
          [6, 102, 105, 2, 1],
          [7, 103, 106, 2, 2],
          [8, 106, 103, 3, 1],
        ],
      },
    },
    {
      id: 'ties',
      name: 'Three-way tie and a goalless group',
      why: 'In group 5 all three players finish on 4 points, so 207 wins. In group 6 the only match is 0-0, so 241 wins on the lower id. Group 7’s only player has no matches and gets no row.',
      rows: {
        players: [
          [207, 5], [212, 5], [230, 5],
          [241, 6], [245, 6],
          [250, 7],
        ],
        matches: [
          [11, 207, 230, 1, 3],
          [12, 230, 212, 1, 4],
          [13, 212, 207, 0, 3],
          [14, 241, 245, 0, 0],
        ],
      },
    },
    {
      id: 'draw-not-made',
      name: 'Groups drawn, no matches played',
      why: 'Players are placed in groups but no match has been played yet, so no group has a winner and the answer is empty.',
      rows: {
        players: [
          [301, 1], [302, 1], [303, 2],
        ],
      },
    },
  ],
  orderMatters: false,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['group_id', 'player_id'],
      rows: [[1, 104], [2, 102], [3, 106]],
    },
    ties: {
      columns: ['group_id', 'player_id'],
      rows: [[5, 207], [6, 241]],
    },
    'draw-not-made': {
      columns: ['group_id', 'player_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named step, points, with one row per player per match.',
      why: 'Each match stores two players side by side; summing per player is easy only once each player has their own row.',
      how: 'The eight sample matches become sixteen point rows.',
      alternatives: 'Joining players to matches on player_id in (first_player, second_player) avoids the unpivot.',
      tradeoff: 'The unpivot is explicit and simple; the IN join needs a CASE to pick the right score.',
      when: 'Tables that store a pair of participants in two columns.',
    },
    {
      line: 2,
      what: 'Takes the first player of each match with the points they won.',
      why: 'This is the first half of the unpivot and names the columns of points.',
      how: 'Match 1 (101 beat 104 by 3-1) gives the row (101, 3).',
      alternatives: 'A CROSS JOIN LATERAL (VALUES …) could emit both players from one read of matches.',
      tradeoff: 'Two simple SELECTs are easy to read; the lateral form reads the table once.',
      when: 'Unpivoting a small, fixed number of column pairs.',
    },
    {
      line: 3,
      what: 'Reads all matches for the first-player half.',
      why: 'Every match contributes points to its first player.',
      how: 'All eight sample matches are read here.',
      alternatives: 'There is no other source of match results in this schema.',
      tradeoff: 'Reading matches twice is cheap compared with the readability gained.',
      when: 'The first branch of an unpivot.',
    },
    {
      line: 4,
      what: 'Appends the second half without removing duplicates.',
      why: 'Two different matches can give the same (player, points) pair, and both must count.',
      how: 'Player 102 scores 2 in match 5 and again in match 6; both rows must stay.',
      alternatives: 'UNION would remove such repeats and undercount players.',
      tradeoff: 'UNION ALL is both correct and cheaper because it skips de-duplication.',
      when: 'Stacking rows that must all be counted.',
    },
    {
      line: 5,
      what: 'Takes the second player of each match with the points they won.',
      why: 'This is the second half of the unpivot; it inherits column names from the first half.',
      how: 'Match 8 gives (103, 1) here.',
      alternatives: 'Adding aliases here as well would make the intent clearer, though they are ignored.',
      tradeoff: 'Names come only from the first SELECT of a UNION.',
      when: 'The second branch of an unpivot.',
    },
    {
      line: 6,
      what: 'Reads all matches again for the second-player half.',
      why: 'Every match also contributes points to its second player.',
      how: 'The same eight matches, now seen from the other side.',
      alternatives: 'One read with a lateral VALUES list would replace both reads.',
      tradeoff: 'Two reads of a small table cost almost nothing.',
      when: 'The second branch of an unpivot.',
    },
    {
      line: 8,
      what: 'Starts a second step, totals, that sums and ranks players within groups.',
      why: 'The ranking needs the totals, and the final filter needs the ranks.',
      how: 'It produces one row per player who played, seven in the sample.',
      alternatives: 'DISTINCT ON (group_id) with ORDER BY on the total picks the top row without a window.',
      tradeoff: 'ROW_NUMBER is standard SQL; DISTINCT ON is shorter but PostgreSQL-only.',
      when: 'Top-n per group problems of every kind.',
    },
    {
      line: 9,
      what: 'Returns the group and the player for every player who played.',
      why: 'The final answer needs both columns, and the ranking is partitioned by group.',
      how: 'Player 104 comes out with group 1.',
      alternatives: 'Adding sum(pt.score) as total here would show the points behind each rank.',
      tradeoff: 'Leaving the total out keeps the step minimal; adding it helps debugging.',
      when: 'Intermediate steps that feed a final filter.',
    },
    {
      line: 10,
      what: 'Numbers the players within each group.',
      why: 'Exactly one player per group must get number 1, even when totals tie.',
      how: 'In group 2, players 102 and 105 both have 5 points but get numbers 1 and 2.',
      alternatives: 'rank() gives the same here because the ordering includes the unique player_id.',
      tradeoff: 'ROW_NUMBER guarantees one winner even if the tie-break were forgotten.',
      when: 'Choosing one row per group.',
    },
    {
      line: 11,
      what: 'Orders players by total points, highest first, then by lower player id.',
      why: 'The winner has the most points, and a tie goes to the lowest player_id.',
      how: 'Group 1: 104 (6), 101 (5), 107 (2). Group 2: 102 (5) before 105 (5).',
      alternatives: 'Ordering by sum(pt.score) desc alone would leave ties in arbitrary order.',
      tradeoff: 'The extra key makes the result deterministic and matches the rule.',
      when: 'Every ranking that must break ties by a stated rule.',
    },
    {
      line: 12,
      what: 'Reads the unpivoted point rows.',
      why: 'Totals are sums of these per-match points.',
      how: 'Sixteen rows in the sample, two per match.',
      alternatives: 'Reading matches directly would need the IN join described above.',
      tradeoff: 'Reading the named step keeps this part about players only.',
      when: 'The aggregation step after an unpivot.',
    },
    {
      line: 13,
      what: 'Attaches each player’s group.',
      why: 'Winners are chosen per group, and the group lives in players.',
      how: 'The point rows for 104 pick up group 1.',
      alternatives: 'A correlated subquery could fetch the group per row instead.',
      tradeoff: 'An inner join drops players without matches, which never win anyway in this reading.',
      when: 'Adding a grouping attribute from a parent table.',
    },
    {
      line: 14,
      what: 'Makes one group per player, keeping the player’s group number.',
      why: 'sum(pt.score) must add each player’s points across all their matches.',
      how: 'Player 102’s rows 1, 2 and 2 sum to 5.',
      alternatives: 'Grouping by p.player_id alone is valid in PostgreSQL, because it is the key of players.',
      tradeoff: 'Listing both columns states the grain plainly and works in every database.',
      when: 'Per-entity totals that also carry a parent attribute.',
    },
    {
      line: 16,
      what: 'Returns the group and its winning player.',
      why: 'These are the two output columns asked for.',
      how: 'The sample answer is (1, 104), (2, 102), (3, 106).',
      alternatives: 'Selecting rk as well would confirm every row is ranked first.',
      tradeoff: 'Only the requested columns are returned.',
      when: 'The final projection of a top-per-group query.',
    },
    {
      line: 17,
      what: 'Reads the ranked totals from the second step.',
      why: 'The filter on rank can only run after the ranks exist.',
      how: 'Seven ranked rows in the sample.',
      alternatives: 'A derived table in FROM would work the same as the named step.',
      tradeoff: 'Window results cannot be filtered in the same SELECT, hence the extra step.',
      when: 'Filtering on a window function’s result.',
    },
    {
      line: 18,
      what: 'Keeps the top-ranked player of each group.',
      why: 'Rank 1 is the winner after the tie-break.',
      how: 'Group 3 keeps 106 (5 points) and drops 103 (3 points).',
      alternatives: 'rk <= 2 would give the top two per group.',
      tradeoff: 'Filtering in an outer query is the standard window pattern.',
      when: 'Top-n per group with n = 1.',
    },
  ],
  alternatives: [
    {
      name: 'DISTINCT ON with an IN join',
      sql: `select distinct on (p.group_id) p.group_id, p.player_id
from players p
join matches m on p.player_id in (m.first_player, m.second_player)
group by p.group_id, p.player_id
order by p.group_id,
         sum(case when m.first_player = p.player_id then m.first_score else m.second_score end) desc,
         p.player_id;`,
      verdict: 'equivalent',
      explanation: 'Each player is joined to their own matches, the CASE picks their side’s score, and DISTINCT ON keeps the first row per group in the order given.',
      readability: 'Short, but DISTINCT ON and its ORDER BY rule must be known.',
      performance: 'One read of matches and one sort.',
      prefer: 'This in PostgreSQL-only code; the window form for portability.',
    },
    {
      name: 'RANK without a tie-break',
      sql: `with points as (
  select m.first_player as player_id, m.first_score as score
  from matches m
  union all
  select m.second_player, m.second_score
  from matches m
),
totals as (
  select p.group_id, p.player_id,
         rank() over (partition by p.group_id order by sum(pt.score) desc) as rk
  from points pt
  join players p on p.player_id = pt.player_id
  group by p.group_id, p.player_id
)
select group_id, player_id
from totals
where rk = 1;`,
      verdict: 'differs',
      differsOn: ['sample', 'ties'],
      explanation: 'Tied players all get rank 1, so group 2 in the sample has two winners and group 5 in the ties case has three.',
      readability: 'One key shorter.',
      performance: 'The same.',
      prefer: 'The reference: exactly one winner per group, lowest id on ties.',
    },
  ],
  debugging: [
    {
      name: 'UNION instead of UNION ALL',
      sql: `with points as (
  select m.first_player as player_id, m.first_score as score
  from matches m
  union
  select m.second_player, m.second_score
  from matches m
),
totals as (
  select p.group_id, p.player_id,
         row_number() over (partition by p.group_id
                            order by sum(pt.score) desc, p.player_id) as rk
  from points pt
  join players p on p.player_id = pt.player_id
  group by p.group_id, p.player_id
)
select group_id, player_id
from totals
where rk = 1;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but group 2 is won by 105 instead of 102.',
      where: '`union` in the points step.',
      why: 'Player 102 scored 2 in two different matches; UNION keeps only one (102, 2) row, so 102 totals 3 instead of 5.',
      diagnose: 'Compare each player’s total with a hand sum of their matches.',
      fix: 'Use UNION ALL, or carry match_id so the rows stay distinct.',
      prevent: 'Use UNION only when removing duplicates is the point.',
    },
    {
      name: 'Grouping by the unpivoted player only',
      sql: `with points as (
  select m.first_player as player_id, m.first_score as score
  from matches m
  union all
  select m.second_player, m.second_score
  from matches m
)
select p.group_id, pt.player_id, sum(pt.score) as total
from points pt
join players p on p.player_id = pt.player_id
group by pt.player_id;`,
      errorPattern: 'column "p.group_id" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`p.group_id` in the SELECT with `group by pt.player_id`.',
      why: 'PostgreSQL only lets you skip a column from GROUP BY when it depends on a grouped primary key of its own table; pt.player_id is not a key of players. MySQL often lets this through.',
      diagnose: 'A “must appear in the GROUP BY clause” error naming p.group_id.',
      fix: 'Group by p.group_id, p.player_id.',
      prevent: 'List every non-aggregated SELECT column in GROUP BY.',
    },
  ],
  experiments: [
    {
      name: 'Player 107 wins big',
      hypothesis: 'A 10-point match for 107 against 101 makes 107 the winner of group 1.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into matches (match_id, first_player, second_player, first_score, second_score) values (9, 107, 101, 10, 1)'],
      changesResult: true,
      why: '107 now has 2 + 0 + 10 = 12 points, more than 104’s 6.',
      conclusion: 'Only group 1’s winner changes; the other groups are untouched.',
    },
    {
      name: 'RANK instead of ROW_NUMBER, keeping the tie-break',
      hypothesis: 'With player_id in the ordering there are no ties left, so RANK and ROW_NUMBER agree.',
      caseId: 'sample',
      before: REFERENCE,
      after: `with points as (
  select m.first_player as player_id, m.first_score as score
  from matches m
  union all
  select m.second_player, m.second_score
  from matches m
),
totals as (
  select p.group_id, p.player_id,
         rank() over (partition by p.group_id
                      order by sum(pt.score) desc, p.player_id) as rk
  from points pt
  join players p on p.player_id = pt.player_id
  group by p.group_id, p.player_id
)
select group_id, player_id
from totals
where rk = 1;`,
      changesResult: false,
      why: 'No two players share a group and a player_id, so every rank is distinct.',
      conclusion: 'The choice of ranking function matters only when the ordering can tie.',
    },
  ],
  teaching: {
    scenario: 'A table-tennis club runs its autumn tournament in groups. After the group stage it needs the player who collected the most points in each group to go through to the knockouts.',
    statement: 'Each player’s total is the points they won across all their matches, whether listed first or second. Return group_id and player_id of each group’s winner: the player with the most total points, and on a tie the lowest player_id. One row per group, any order.',
    objective: 'Unpivot two player columns with UNION ALL, total per player, and pick one top row per group with a deterministic tie-break.',
    assumptions: ['Both players of a match belong to the same group.', 'A player who has not played any match has no total and is not considered; a group with no matches has no winner.', 'Points are the scores stored in the match, not wins.'],
    intuition: 'Turn every match into two “player earned points” rows, add them up per player, then in each group sort by points and id and take the first.',
    construction: ['Unpivot matches into (player, points) rows with UNION ALL.', 'Join players to get each player’s group.', 'Sum points per player.', 'Number players per group by points desc, id asc, and keep number 1.'],
    processing: 'points: FROM matches twice → UNION ALL. totals: FROM points JOIN players → GROUP BY group, player → window ROW_NUMBER. Outer: FROM totals → WHERE rk = 1 → SELECT.',
    complexity: 'Linear in matches for the unpivot and sum, plus a sort per group for the ranking: about O(m log m).',
    mistakes: ['UNION instead of UNION ALL, which drops repeated scores.', 'No tie-break, so tied players all win.', 'Counting only the first_player side.'],
    hints: ['How do you get one row per player per match?', 'If two players tie, which one wins?', 'Can you filter on a window function in the same SELECT?'],
    edgeCases: ['Ties at the top: lowest id.', 'All matches 0-0.', 'A player with matches only as second player.', 'A group with no matches: no row.', 'No matches at all: empty.'],
    postgresNotes: ['PostgreSQL requires every non-aggregated SELECT column in GROUP BY unless it depends on a grouped primary key; MySQL without ONLY_FULL_GROUP_BY accepts more.', 'DISTINCT ON is a PostgreSQL extension with no MySQL equivalent; the window form runs in both (MySQL 8+).'],
    practice: 'Change the query to return the top two players of every group, still breaking ties by the lower player_id.',
  },
};
