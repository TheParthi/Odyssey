import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.team_name,
       t.wins * 3 + t.draws as points,
       (select count(*) from team_stats o where o.wins * 3 + o.draws > t.wins * 3 + t.draws) + 1 as position,
       case when (select count(*) from team_stats o where o.wins * 3 + o.draws > t.wins * 3 + t.draws) + 1 <= ceil((select count(*) from team_stats) / 3.0) then 'Tier 1'
            when (select count(*) from team_stats o where o.wins * 3 + o.draws > t.wins * 3 + t.draws) + 1 <= ceil(2 * (select count(*) from team_stats) / 3.0) then 'Tier 2'
            else 'Tier 3'
       end as tier
from team_stats t
order by points desc, t.team_name;`;

export const pointsTableTiers: SqlProblemDef = {
  id: 'points-table-tiers',
  title: 'League table split into three tiers',
  catalogueIds: ['lc3252'],
  interpreted: false,
  area: 14,
  concepts: ['position as 1 + clubs with more points (RANK)', 'tier boundaries from the club count with CEIL', 'integer division truncates in PostgreSQL', 'ties at a boundary go up because position is shared', 'CASE picks the first matching branch'],
  tables: [
    {
      name: 'team_stats',
      meaning: 'Season record of each club in a district football league.',
      columns: [
        { name: 'team_id', type: 'integer', primaryKey: true, meaning: 'Club number.' },
        { name: 'team_name', type: 'text', meaning: 'Club name.' },
        { name: 'matches_played', type: 'integer', meaning: 'Matches played so far this season.' },
        { name: 'wins', type: 'integer', meaning: 'Matches won (3 points each).' },
        { name: 'draws', type: 'integer', meaning: 'Matches drawn (1 point each).' },
        { name: 'losses', type: 'integer', meaning: 'Matches lost (no points).' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Seven clubs: Tier 1 is positions up to ceil(7/3) = 3 and Tier 2 up to ceil(14/3) = 5. Two clubs share position 4 and both land in Tier 2; positions 6 and 7 are Tier 3.',
      rows: {
        team_stats: [
          [1, 'Lakeview Albion', 12, 8, 2, 2],
          [2, 'Granite Park', 12, 7, 1, 4],
          [3, 'Orchard Town', 12, 5, 4, 3],
          [4, 'Fernhill', 12, 4, 3, 5],
          [5, 'Beacon Sports', 12, 3, 6, 3],
          [6, 'Harbour Lights', 12, 2, 4, 6],
          [7, 'Quarry End', 12, 1, 2, 9],
        ],
      },
    },
    {
      id: 'tie-across-boundary',
      name: 'A tie that straddles the Tier 1 line',
      why: 'Six clubs give boundaries 2 and 4. Three clubs on 12 points share position 2, so all of them are Tier 1 even though Tier 1 nominally holds two clubs; nobody is left at positions 3 or 4, so Tier 2 is empty.',
      rows: {
        team_stats: [
          [11, 'Redwood', 10, 5, 0, 5],
          [12, 'Saltmarsh', 10, 4, 0, 6],
          [13, 'Pinecrest', 10, 3, 3, 4],
          [14, 'Thornbury', 10, 2, 6, 2],
          [15, 'Valley Forge', 10, 2, 0, 8],
          [16, 'Westbridge', 10, 1, 0, 9],
        ],
      },
    },
    {
      id: 'single-club',
      name: 'Only one club',
      why: 'With one club the Tier 1 limit is ceil(1/3) = 1, so the only club is position 1 and Tier 1; integer division would make the limit 0.',
      rows: {
        team_stats: [[21, 'Lone Pine', 4, 1, 1, 2]],
      },
    },
    {
      id: 'no-teams',
      name: 'No clubs registered',
      why: 'Before any club is registered there is nothing to rank or tier, so the answer is empty.',
      rows: { team_stats: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['team_name', 'points', 'position', 'tier'],
      rows: [['Lakeview Albion', 26, 1, 'Tier 1'], ['Granite Park', 22, 2, 'Tier 1'], ['Orchard Town', 19, 3, 'Tier 1'], ['Beacon Sports', 15, 4, 'Tier 2'], ['Fernhill', 15, 4, 'Tier 2'], ['Harbour Lights', 10, 6, 'Tier 3'], ['Quarry End', 5, 7, 'Tier 3']],
    },
    'tie-across-boundary': {
      columns: ['team_name', 'points', 'position', 'tier'],
      rows: [['Redwood', 15, 1, 'Tier 1'], ['Pinecrest', 12, 2, 'Tier 1'], ['Saltmarsh', 12, 2, 'Tier 1'], ['Thornbury', 12, 2, 'Tier 1'], ['Valley Forge', 6, 5, 'Tier 3'], ['Westbridge', 3, 6, 'Tier 3']],
    },
    'single-club': {
      columns: ['team_name', 'points', 'position', 'tier'],
      rows: [['Lone Pine', 4, 1, 'Tier 1']],
    },
    'no-teams': {
      columns: ['team_name', 'points', 'position', 'tier'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts each row with the club’s name.',
      why: 'The question’s output begins with team_name; no id is asked for.',
      how: 'Lakeview Albion heads the sample table.',
      alternatives: 'Adding team_id would help when names repeat, but it is not part of the required output.',
      tradeoff: 'Matching the required columns exactly keeps the answer comparable.',
      when: 'Ranked lists meant for human readers.',
    },
    {
      line: 2,
      what: 'Computes points as 3 per win plus 1 per draw.',
      why: 'Positions and tiers are both decided by points.',
      how: 'Lakeview Albion: 8 × 3 + 2 = 26; Fernhill: 4 × 3 + 3 = 15.',
      alternatives: 'A generated column could store points on the table.',
      tradeoff: 'Computing it here keeps derived data out of the table, at the cost of repeating the expression.',
      when: 'Weighted scores from counts.',
    },
    {
      line: 3,
      what: 'Gives the position: one more than the number of clubs with strictly more points.',
      why: 'Clubs level on points share a position and the next position is skipped, as RANK does.',
      how: 'Fernhill and Beacon Sports both have 15 with three clubs above, so both are 4; Harbour Lights is 6.',
      alternatives: 'rank() over (order by wins * 3 + draws desc) gives the same numbers.',
      tradeoff: 'The subquery is drawable and shows what RANK means; the window is shorter.',
      when: 'Competition ranking with shared places.',
    },
    {
      line: 4,
      what: 'Tier 1 when the position is within the first third of the club count, rounded up.',
      why: 'The top third is Tier 1, and CEIL decides how a count that does not divide by 3 is split.',
      how: 'With 7 clubs, 7 / 3.0 = 2.33 and ceil gives 3, so positions 1 to 3 are Tier 1.',
      alternatives: 'Writing / 3 without .0 divides integers and truncates 7 / 3 to 2, pushing position 3 down.',
      tradeoff: 'Comparing the shared position rather than a row number is what sends a tie at the line up.',
      when: 'Splitting a ranked list into equal-sized bands.',
    },
    {
      line: 5,
      what: 'Tier 2 when the position is within two thirds of the club count, rounded up.',
      why: 'CASE tries branches in order, so this branch only sees clubs that were not Tier 1.',
      how: 'With 7 clubs, 14 / 3.0 = 4.67 and ceil gives 5, so positions 4 and 5 are Tier 2.',
      alternatives: 'ceil(2 * n / 3.0) is not the same as 2 * ceil(n / 3.0): with 7 clubs that would be 6.',
      tradeoff: 'Repeating the position subquery is verbose but keeps the statement one SELECT.',
      when: 'The middle band of a ranking.',
    },
    {
      line: 6,
      what: 'Every other club falls into Tier 3.',
      why: 'Clubs past two thirds of the table form the bottom tier.',
      how: 'Harbour Lights (6) and Quarry End (7) in the sample.',
      alternatives: 'An explicit WHEN for Tier 3 would be redundant because nothing else is left.',
      tradeoff: 'ELSE also catches anything unexpected, which here can only be the bottom clubs.',
      when: 'The final catch-all branch of a banding CASE.',
    },
    {
      line: 7,
      what: 'Closes the CASE and names its result tier.',
      why: 'The question names the column tier.',
      how: 'Each club gets one of the labels Tier 1, Tier 2 or Tier 3.',
      alternatives: 'Returning just the number 1, 2 or 3 would need different labels than asked.',
      tradeoff: 'Text labels match the required output exactly.',
      when: 'Naming a computed label column.',
    },
    {
      line: 8,
      what: 'Reads every club, calling the table t.',
      why: 'Every club is ranked and tiered.',
      how: 'Seven clubs in the sample; the subqueries read the same table as o.',
      alternatives: 'A CTE computing points once would shorten the expressions.',
      tradeoff: 'Reading the table directly keeps the statement a single SELECT.',
      when: 'Ranking all rows of a table.',
    },
    {
      line: 9,
      what: 'Sorts by points from high to low, then by name, and ends the statement.',
      why: 'The question lists clubs by points descending and breaks ties alphabetically.',
      how: 'Beacon Sports comes before Fernhill at 15 points.',
      alternatives: 'ORDER BY 2 DESC, 1 uses positions, which break when columns move.',
      tradeoff: 'Names are clearer than positions.',
      when: 'Ranked lists with an alphabetical tie-break.',
    },
  ],
  alternatives: [
    {
      name: 'RANK and COUNT over the whole table in a CTE',
      sql: `with ranked as (
  select team_name, wins * 3 + draws as points,
         rank() over (order by wins * 3 + draws desc) as position,
         count(*) over () as clubs
  from team_stats
)
select team_name, points, position,
       case when position <= ceil(clubs / 3.0) then 'Tier 1'
            when position <= ceil(2 * clubs / 3.0) then 'Tier 2'
            else 'Tier 3'
       end as tier
from ranked
order by points desc, team_name;`,
      verdict: 'equivalent',
      explanation: 'The CTE computes the position once with RANK and the club count once with COUNT(*) OVER (), so the CASE can name them.',
      readability: 'Much easier to read than repeated subqueries.',
      performance: 'One sort; no per-row subqueries.',
      prefer: 'This in practice; the reference stays a single SELECT for the trace.',
    },
    {
      name: 'Tiers from ROW_NUMBER',
      sql: `with ranked as (
  select team_name, wins * 3 + draws as points,
         rank() over (order by wins * 3 + draws desc) as position,
         row_number() over (order by wins * 3 + draws desc, team_name) as rn,
         count(*) over () as clubs
  from team_stats
)
select team_name, points, position,
       case when rn <= ceil(clubs / 3.0) then 'Tier 1'
            when rn <= ceil(2 * clubs / 3.0) then 'Tier 2'
            else 'Tier 3'
       end as tier
from ranked
order by points desc, team_name;`,
      verdict: 'differs',
      differsOn: ['tie-across-boundary'],
      explanation: 'Row numbers split clubs that are level on points, so a tie across a boundary is cut in two by name instead of going up together.',
      readability: 'Looks reasonable, which hides the tie problem.',
      performance: 'The same.',
      prefer: 'The reference: ties at a boundary go to the higher tier.',
    },
  ],
  debugging: [
    {
      name: 'Integer division for the boundary',
      sql: `select t.team_name,
       t.wins * 3 + t.draws as points,
       (select count(*) from team_stats o where o.wins * 3 + o.draws > t.wins * 3 + t.draws) + 1 as position,
       case when (select count(*) from team_stats o where o.wins * 3 + o.draws > t.wins * 3 + t.draws) + 1 <= ceil((select count(*) from team_stats) / 3) then 'Tier 1'
            when (select count(*) from team_stats o where o.wins * 3 + o.draws > t.wins * 3 + t.draws) + 1 <= ceil(2 * (select count(*) from team_stats) / 3) then 'Tier 2'
            else 'Tier 3'
       end as tier
from team_stats t
order by points desc, t.team_name;`,
      errorPattern: null,
      differsOn: ['sample', 'single-club'],
      what: 'No error; Tier 1 is too small when the club count is not a multiple of 3.',
      where: '`/ 3` instead of `/ 3.0`.',
      why: 'count(*) is an integer, so 7 / 3 is 2 before ceil ever sees it, and 1 / 3 is 0.',
      diagnose: 'Orchard Town in position 3 of 7 lands in Tier 2; the only club in a one-club league lands in Tier 2.',
      fix: 'Divide by 3.0, or cast the count to numeric.',
      prevent: 'Whenever you divide counts in PostgreSQL, make one side a decimal.',
    },
    {
      name: 'Using the position alias in CASE',
      sql: `select team_name, wins * 3 + draws as points,
       rank() over (order by wins * 3 + draws desc) as position,
       case when position <= 2 then 'Tier 1' else 'Tier 2' end as tier
from team_stats;`,
      errorPattern: 'column "position" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`position` inside the CASE.',
      why: 'A SELECT-list alias cannot be used elsewhere in the same SELECT list.',
      diagnose: 'An error saying column "position" does not exist.',
      fix: 'Compute position in a CTE and tier in the outer query, or repeat the expression.',
      prevent: 'Build derived columns in steps when one depends on another.',
    },
  ],
  experiments: [
    {
      name: 'An eighth club joins',
      hypothesis: 'With 8 clubs the Tier 2 limit becomes ceil(16/3) = 6, so Harbour Lights moves up to Tier 2.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into team_stats (team_id, team_name, matches_played, wins, draws, losses) values (8, 'Ironside Colts', 12, 0, 1, 11)"],
      why: 'The boundaries are computed from the club count, so a new bottom club shifts them.',
      conclusion: 'A tier depends on the whole table, not only on a club’s own points.',
      changesResult: true,
    },
    {
      name: 'Quarry End plays one more match and loses',
      hypothesis: 'An extra loss changes matches_played but not points, so positions and tiers stay the same.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update team_stats set matches_played = 13, losses = 10 where team_id = 7'],
      why: 'Losses are worth no points and matches_played is not used.',
      conclusion: 'Only points and the club count decide tiers.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A district football league splits its table into three tiers to plan next season’s cup draw: the top third, the middle third and the rest.',
    statement: 'Return team_name, points (3 per win, 1 per draw), position (clubs level on points share it, and the next position is skipped) and tier. With n clubs, a club is Tier 1 if its position is at most ceil(n / 3), Tier 2 if at most ceil(2n / 3), otherwise Tier 3; because tied clubs share a position, a tie at a boundary goes to the higher tier. Order by points descending, then team_name.',
    objective: 'Combine a competition rank with boundaries computed from the row count, avoiding integer division.',
    assumptions: ['The boundaries are ceil(n / 3) and ceil(2n / 3), compared with the shared position.', 'Every club appears once and has no NULL counts.'],
    intuition: 'Work out each club’s shared position, then compare it with two limits that depend only on how many clubs there are.',
    construction: ['Compute points.', 'Compute position as 1 + clubs with more points.', 'Compute the two limits from the club count with ceil and a decimal division.', 'Pick the tier with CASE, top tier first.', 'Order by points descending, then name.'],
    processing: 'FROM team_stats → per row: points, correlated position, scalar club count → CASE in order → SELECT → ORDER BY points DESC, team_name.',
    complexity: 'Each position subquery compares a club with every other club: O(n²); the window version is O(n log n).',
    mistakes: ['Dividing integers so 7 / 3 becomes 2.', 'Using ROW_NUMBER, which splits ties at a boundary.', 'Referring to the position alias in the same SELECT.'],
    hints: ['What is ceil(7 / 3.0)? And 7 / 3 in PostgreSQL?', 'If three clubs share position 2 and Tier 1 ends at 2, where do they go?', 'Which CASE branch does a club see first?'],
    edgeCases: ['A tie straddling a boundary: all tied clubs go up.', 'A tier left empty because of a tie.', 'One club: Tier 1.', 'No clubs: empty.'],
    postgresNotes: ['PostgreSQL integer / integer truncates (7 / 3 = 2); MySQL returns 2.3333. Divide by 3.0 or cast first.', 'CEIL and CEILING both exist in PostgreSQL.'],
    practice: 'Change the split to four quarters and list how many clubs land in each.',
  },
};
