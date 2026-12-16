import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select f.team_name,
       case when p.time_stamp <= '45:00' then 1 else 2 end as half_number,
       sum(case when f.team_name = t.team_name then 1 else -1 end) as dominance
from passes p
join teams f on f.player_id = p.pass_from
join teams t on t.player_id = p.pass_to
group by f.team_name, case when p.time_stamp <= '45:00' then 1 else 2 end
order by f.team_name, half_number;`;

export const halfTimePassDominance: SqlProblemDef = {
  id: 'half-time-pass-dominance',
  title: 'Pass dominance per team and half',
  catalogueIds: ['lc3384'],
  interpreted: false,
  area: 11,
  concepts: ['joining the same table twice for two roles', 'CASE to bucket a time into a half', '+1 / -1 scoring with SUM(CASE)', 'grouping by a computed expression', 'zero-padded text times compare in order'],
  tables: [
    {
      name: 'teams',
      meaning: 'Players in one amateur football match and the team each plays for.',
      columns: [
        { name: 'player_id', type: 'integer', primaryKey: true, meaning: 'Shirt-registration number of the player.' },
        { name: 'team_name', type: 'text', meaning: 'Team the player plays for.' },
      ],
    },
    {
      name: 'passes',
      meaning: 'Every pass logged by the match analyst: who passed, when, and who received the ball.',
      columns: [
        { name: 'pass_from', type: 'integer', primaryKey: true, references: 'teams.player_id', meaning: 'Player who made the pass.' },
        { name: 'time_stamp', type: 'text', primaryKey: true, meaning: "Match clock when the pass was made, as zero-padded 'MM:SS' from '00:00' to '90:00'." },
        { name: 'pass_to', type: 'integer', references: 'teams.player_id', meaning: 'Player who received the ball, from either team.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Harbour FC completes three passes and loses one in the first half (+2) but breaks even after the break; Ridge United is level in the first half and completes three in the second (+3).',
      rows: {
        teams: [
          [1, 'Harbour FC'],
          [2, 'Harbour FC'],
          [3, 'Harbour FC'],
          [4, 'Ridge United'],
          [5, 'Ridge United'],
          [6, 'Ridge United'],
        ],
        passes: [
          [1, '03:12', 2],
          [2, '11:40', 3],
          [3, '19:05', 5],
          [5, '19:30', 4],
          [4, '27:48', 1],
          [1, '38:20', 3],
          [2, '52:10', 1],
          [1, '60:33', 6],
          [6, '61:02', 5],
          [5, '74:45', 4],
          [4, '88:10', 6],
        ],
      },
    },
    {
      id: 'half-boundaries',
      name: 'Passes right on the half-time line',
      why: "A pass at '45:00' still belongs to the first half and one at '45:01' to the second; Birch Rovers’ only second-half pass is intercepted, giving -1; Cedar City made no passes and gets no rows.",
      rows: {
        teams: [
          [11, 'Alder Town'],
          [12, 'Alder Town'],
          [21, 'Birch Rovers'],
          [22, 'Birch Rovers'],
          [31, 'Cedar City'],
        ],
        passes: [
          [11, '45:00', 12],
          [12, '45:01', 21],
          [11, '46:30', 12],
          [21, '44:59', 22],
          [22, '90:00', 11],
        ],
      },
    },
    {
      id: 'no-passes',
      name: 'No passes logged',
      why: 'The squads are known but the analyst logged no passes, so there is nothing to score and the answer is empty.',
      rows: {
        teams: [
          [41, 'Dune Athletic'],
          [42, 'Elm Wanderers'],
        ],
        passes: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['team_name', 'half_number', 'dominance'],
      rows: [['Harbour FC', 1, 2], ['Harbour FC', 2, 0], ['Ridge United', 1, 0], ['Ridge United', 2, 3]],
    },
    'half-boundaries': {
      columns: ['team_name', 'half_number', 'dominance'],
      rows: [['Alder Town', 1, 1], ['Alder Town', 2, 0], ['Birch Rovers', 1, 1], ['Birch Rovers', 2, -1]],
    },
    'no-passes': {
      columns: ['team_name', 'half_number', 'dominance'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the passing team’s name, taken from the passer’s side of the join.',
      why: 'Every pass is credited, or charged, to the team of the player who made it.',
      how: "Player 3's intercepted pass at 19:05 is charged to Harbour FC, because f is the passer's row.",
      alternatives: 't.team_name would credit the receiver’s team, which is the wrong side for an interception.',
      tradeoff: 'Naming the two joined copies f (from) and t (to) keeps the roles readable.',
      when: 'Any event table with two people per row, each looked up in the same table.',
    },
    {
      line: 2,
      what: 'Puts each pass into half 1 when it happened at or before 45:00, otherwise into half 2.',
      why: 'The first half runs up to and including 45:00; the second starts at 45:01.',
      how: "'38:20' <= '45:00' gives 1; '52:10' gives 2. Zero padding makes text comparison match clock order.",
      alternatives: "split_part(time_stamp, ':', 1)::int * 60 + split_part(time_stamp, ':', 2)::int <= 2700 compares seconds.",
      tradeoff: 'Text comparison is shorter but relies on every time being written as two digits, colon, two digits.',
      when: 'Bucketing times or dates into named periods.',
    },
    {
      line: 3,
      what: 'Adds 1 for every pass to a teammate and subtracts 1 for every pass to an opponent.',
      why: 'Dominance is completed passes minus intercepted passes for the team and half.',
      how: 'Harbour FC in half 1: 03:12 +1, 11:40 +1, 19:05 -1, 38:20 +1, giving 2.',
      alternatives: 'count(*) filter (where same team) - count(*) filter (where other team) gives the same number.',
      tradeoff: 'One SUM of +1 and -1 does the subtraction in a single aggregate.',
      when: 'Net scores where some events count for and others against.',
    },
    {
      line: 4,
      what: 'Reads every logged pass, calling the table p.',
      why: 'Each pass is one scoring event in the dominance total.',
      how: 'The sample has eleven passes spread over both halves.',
      alternatives: 'Starting from teams with LEFT JOINs would also list teams with no passes, which the answer does not include.',
      tradeoff: 'Starting from passes means only team-halves with passes appear.',
      when: 'Aggregating events, then labelling them with lookups.',
    },
    {
      line: 5,
      what: 'Looks up the passer’s team, as the copy of teams named f.',
      why: 'The passer’s team receives the score and names the output row.',
      how: 'pass_from 3 finds player 3 in teams: Harbour FC.',
      alternatives: 'A correlated subquery (select team_name from teams where player_id = p.pass_from) would also work.',
      tradeoff: 'A join is clearer when the looked-up value is both selected and grouped.',
      when: 'Resolving the first of two people in an event row.',
    },
    {
      line: 6,
      what: 'Looks up the receiver’s team, as a second copy of teams named t.',
      why: 'Only by knowing the receiver’s team can a pass be classed as completed or intercepted.',
      how: 'pass_to 5 finds Ridge United, which differs from Harbour FC, so the 19:05 pass scores -1.',
      alternatives: 'An EXISTS test inside the CASE could check the receiver’s team without a join.',
      tradeoff: 'Joining the same table twice under two aliases is the standard way to give it two roles.',
      when: 'Comparing two people from one row against a lookup table.',
    },
    {
      line: 7,
      what: 'Makes one group per team and half, repeating the half expression.',
      why: 'Dominance is reported separately for each team in each half.',
      how: 'Harbour FC half 1 gets four passes; Harbour FC half 2 gets two; and so on for four groups.',
      alternatives: 'group by 1, 2 refers to the output columns by position and avoids repeating the CASE.',
      tradeoff: 'Repeating the expression is longer but works in every database and is explicit.',
      when: 'Grouping by a value computed from the row rather than a stored column.',
    },
    {
      line: 8,
      what: 'Sorts by team name and then half number, ending the statement.',
      why: 'The question fixes this order, and team plus half identify each row uniquely.',
      how: 'Harbour FC 1, Harbour FC 2, Ridge United 1, Ridge United 2.',
      alternatives: 'Ordering by dominance would show the strongest halves first, but is not asked.',
      tradeoff: 'The order is fully deterministic because each team and half appears once.',
      when: 'Any report with a stated sort order.',
    },
  ],
  alternatives: [
    {
      name: 'Score in a CTE, then sum',
      sql: `with scored as (
  select f.team_name,
         case when p.time_stamp <= '45:00' then 1 else 2 end as half_number,
         case when f.team_name = t.team_name then 1 else -1 end as points
  from passes p
  join teams f on f.player_id = p.pass_from
  join teams t on t.player_id = p.pass_to
)
select team_name, half_number, sum(points) as dominance
from scored
group by team_name, half_number
order by team_name, half_number;`,
      verdict: 'equivalent',
      explanation: 'The CTE computes the half and the points once per pass, so the outer query can group by plain column names.',
      readability: 'Two clear steps and no repeated CASE.',
      performance: 'The same work.',
      prefer: 'This when the scoring rules grow; the single SELECT when they are this short.',
    },
    {
      name: 'Halves by seconds instead of text',
      sql: `select f.team_name,
       case when split_part(p.time_stamp, ':', 1)::int * 60 + split_part(p.time_stamp, ':', 2)::int <= 2700 then 1 else 2 end as half_number,
       sum(case when f.team_name = t.team_name then 1 else -1 end) as dominance
from passes p
join teams f on f.player_id = p.pass_from
join teams t on t.player_id = p.pass_to
group by 1, 2
order by 1, 2;`,
      verdict: 'equivalent',
      explanation: '45:00 is 2700 seconds, so the same passes fall into each half; turning the text into a number no longer relies on zero padding.',
      readability: 'Longer, but robust to times like 5:07 without a leading zero.',
      performance: 'A little more work per row.',
      prefer: 'This when the time format is not guaranteed; the text comparison when it is.',
    },
  ],
  debugging: [
    {
      name: 'Half-time line on the wrong side',
      sql: `select f.team_name,
       case when p.time_stamp < '45:00' then 1 else 2 end as half_number,
       sum(case when f.team_name = t.team_name then 1 else -1 end) as dominance
from passes p
join teams f on f.player_id = p.pass_from
join teams t on t.player_id = p.pass_to
group by f.team_name, case when p.time_stamp < '45:00' then 1 else 2 end
order by f.team_name, half_number;`,
      errorPattern: null,
      differsOn: ['half-boundaries'],
      what: 'No error, but a pass at exactly 45:00 lands in the second half.',
      where: "`p.time_stamp < '45:00'`.",
      why: 'The first half includes 45:00; a strict comparison moves that pass across the line.',
      diagnose: 'Totals look right except for passes made exactly at half-time.',
      fix: "Use <= '45:00'.",
      prevent: 'Check every boundary value against the rule’s “inclusive” or “exclusive” wording.',
    },
    {
      name: 'MySQL IF()',
      sql: `select f.team_name,
       if(p.time_stamp <= '45:00', 1, 2) as half_number,
       sum(if(f.team_name = t.team_name, 1, -1)) as dominance
from passes p
join teams f on f.player_id = p.pass_from
join teams t on t.player_id = p.pass_to
group by 1, 2;`,
      errorPattern: 'function if\\(boolean, integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`if(…, 1, 2)`.',
      why: 'IF() is a MySQL function; PostgreSQL uses CASE WHEN … THEN … ELSE … END.',
      diagnose: 'An error saying function if(boolean, integer, integer) does not exist.',
      fix: 'Rewrite each IF as a CASE expression.',
      prevent: 'Use CASE, which is standard SQL and works in both databases.',
    },
    {
      name: 'Crediting the receiver’s team',
      sql: `select t.team_name,
       case when p.time_stamp <= '45:00' then 1 else 2 end as half_number,
       sum(case when f.team_name = t.team_name then 1 else -1 end) as dominance
from passes p
join teams f on f.player_id = p.pass_from
join teams t on t.player_id = p.pass_to
group by t.team_name, case when p.time_stamp <= '45:00' then 1 else 2 end
order by t.team_name, half_number;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but each interception is charged to the team that won the ball.',
      where: '`t.team_name` in SELECT and GROUP BY.',
      why: 'The -1 belongs to the team that lost the ball, which is the passer’s team, not the receiver’s.',
      diagnose: 'A team’s dominance drops when it intercepts the ball, which makes no sense.',
      fix: 'Select and group by the passer’s team, f.team_name.',
      prevent: 'Before joining a table twice, write down which role each copy plays.',
    },
  ],
  experiments: [
    {
      name: 'Ridge United loses the ball late',
      hypothesis: 'One more intercepted Ridge pass in the second half lowers their half-2 dominance from 3 to 2.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into passes (pass_from, time_stamp, pass_to) values (6, '89:30', 2)"],
      changesResult: true,
      why: 'Player 6 is Ridge United and player 2 is Harbour FC, so the pass scores -1 for Ridge.',
      conclusion: 'Only the passer’s team is affected; Harbour FC’s totals do not change.',
    },
    {
      name: 'Group by position instead of repeating CASE',
      hypothesis: 'group by 1, 2 gives exactly the same rows as repeating the expression.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select f.team_name,
       case when p.time_stamp <= '45:00' then 1 else 2 end as half_number,
       sum(case when f.team_name = t.team_name then 1 else -1 end) as dominance
from passes p
join teams f on f.player_id = p.pass_from
join teams t on t.player_id = p.pass_to
group by 1, 2
order by 1, 2;`,
      changesResult: false,
      why: 'Positions 1 and 2 are the same team name and half expression.',
      conclusion: 'Positional GROUP BY is shorthand, not a different grouping.',
    },
  ],
  teaching: {
    scenario: 'An amateur football club’s analyst logs every pass in a match and wants a simple dominance score: completed passes minus passes lost to the other team, for each side in each half.',
    statement: "For each team and half, return team_name, half_number (1 for passes at '00:00' to '45:00' inclusive, 2 for '45:01' to '90:00') and dominance: +1 for each pass the team’s players made to a teammate and -1 for each pass they made that an opponent received. Order by team_name, then half_number.",
    objective: 'Join one lookup table twice for two roles, bucket rows with CASE and compute a net score with SUM(CASE).',
    assumptions: [
      'A pass is scored for the passer’s team.',
      'A team-half with no passes gets no row.',
      "Times are always zero-padded 'MM:SS'.",
    ],
    intuition: 'Label each pass with the passer’s team, the receiver’s team and its half; then +1 if the teams match and -1 if they do not, and add up per team and half.',
    construction: [
      'Start from passes.',
      'Join teams as f on pass_from and as t on pass_to.',
      "Compute the half with CASE on time_stamp <= '45:00'.",
      'Sum +1 or -1 depending on whether f and t are the same team.',
      'Group by team and half, then order.',
    ],
    processing: 'FROM passes → JOIN teams f → JOIN teams t → GROUP BY team, half → SUM(CASE) → SELECT → ORDER BY team_name, half_number.',
    complexity: 'Two key lookups per pass and one grouping pass: about O(p log p) for p passes.',
    mistakes: [
      'Putting a pass at exactly 45:00 into the second half.',
      'Charging the interception to the receiving team.',
      'Comparing unpadded times as text.',
    ],
    hints: [
      'How do you look up two different players from the same row?',
      'Which half does 45:00 belong to?',
      'How can one SUM both add and subtract?',
    ],
    edgeCases: [
      'A pass at 45:00 (half 1) and at 45:01 (half 2).',
      'A pass at 90:00.',
      'A half with only interceptions: negative dominance.',
      'A team with no passes: no rows.',
      'No passes at all: empty.',
    ],
    postgresNotes: [
      'MySQL IF(cond, a, b) becomes CASE WHEN cond THEN a ELSE b END in PostgreSQL.',
      'MySQL date and time functions (DATE_FORMAT, TIME_TO_SEC, DATEDIFF) have no direct twins; in PostgreSQL use split_part and casts, interval arithmetic, to_char or EXTRACT.',
    ],
    practice: 'Also return how many passes each team made in each half.',
  },
};
