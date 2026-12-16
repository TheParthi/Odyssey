import type { SqlProblemDef } from '../model.js';

const SCORED = `with scored as (
  select f.team_name, p.time_stamp,
         case when f.team_name = t.team_name then 1 else 0 end as kept
  from passes p
  join teams f on f.player_id = p.pass_from
  join teams t on t.player_id = p.pass_to
),`;

const REFERENCE = `${SCORED}
runs as (
  select team_name, kept,
         sum(1 - kept) over (partition by team_name order by time_stamp) as run_id
  from scored
),
lengths as (
  select team_name, run_id, count(*) as streak_length
  from runs
  where kept = 1
  group by team_name, run_id
)
select team_name, max(streak_length) as longest_streak
from lengths
group by team_name
order by team_name;`;

export const longestTeammatePassRun: SqlProblemDef = {
  id: 'longest-teammate-pass-run',
  title: 'Longest run of passes kept within the team',
  catalogueIds: ['lc3390'],
  interpreted: false,
  area: 13,
  concepts: ['gaps and islands with a running count of breaks', 'SUM() OVER (PARTITION BY … ORDER BY …)', 'joining one table twice for two roles', 'count per island, then MAX per team'],
  tables: [
    {
      name: 'teams',
      meaning: 'Players in one five-a-side tournament match and the team each plays for.',
      columns: [
        { name: 'player_id', type: 'integer', primaryKey: true, meaning: 'Registration number of the player.' },
        { name: 'team_name', type: 'text', meaning: 'Team the player plays for.' },
      ],
    },
    {
      name: 'passes',
      meaning: 'Every pass the match tracker recorded: who passed, when, and who received the ball.',
      columns: [
        { name: 'pass_from', type: 'integer', primaryKey: true, references: 'teams.player_id', meaning: 'Player who made the pass.' },
        { name: 'time_stamp', type: 'text', primaryKey: true, meaning: "Match clock when the pass was made, zero-padded 'MM:SS' from '00:00' to '90:00'." },
        { name: 'pass_to', type: 'integer', references: 'teams.player_id', meaning: 'Player who received the ball, from either team.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Kestrel FC strings together three passes, loses the ball, then manages two and one; Osprey Town manages two, loses the ball, then four in a row. An Osprey interception at 04:00 must not break Kestrel’s run.',
      rows: {
        teams: [
          [1, 'Kestrel FC'],
          [2, 'Kestrel FC'],
          [3, 'Kestrel FC'],
          [4, 'Osprey Town'],
          [5, 'Osprey Town'],
          [6, 'Osprey Town'],
        ],
        passes: [
          [1, '02:10', 2],
          [5, '04:00', 1],
          [2, '05:45', 3],
          [3, '09:30', 1],
          [4, '12:30', 5],
          [1, '14:05', 5],
          [5, '14:40', 6],
          [2, '20:00', 1],
          [1, '31:15', 3],
          [6, '33:00', 2],
          [3, '47:40', 4],
          [4, '50:20', 6],
          [2, '55:05', 3],
          [6, '61:10', 5],
          [5, '70:45', 4],
          [4, '82:00', 6],
        ],
      },
    },
    {
      id: 'minute-rollover',
      name: 'Minute rollover and a team that never keeps the ball',
      why: "'09:58' and '09:59' come before '10:00' in text order too, so Falcon City’s two-pass run ends at its 10:00 interception. Heron Athletic only ever passes to opponents and has no streak, so it is not listed.",
      rows: {
        teams: [
          [11, 'Falcon City'],
          [12, 'Falcon City'],
          [21, 'Heron Athletic'],
          [22, 'Heron Athletic'],
        ],
        passes: [
          [11, '09:58', 12],
          [12, '09:59', 11],
          [11, '10:00', 21],
          [12, '10:02', 11],
          [21, '30:00', 11],
          [22, '60:00', 12],
        ],
      },
    },
    {
      id: 'every-pass-lost',
      name: 'Every pass goes to an opponent',
      why: 'Neither team completes a single pass to a teammate, so no team has a streak and the answer is empty.',
      rows: {
        teams: [
          [31, 'Ibis Rangers'],
          [41, 'Jay United'],
        ],
        passes: [
          [31, '15:00', 41],
          [41, '15:20', 31],
          [31, '58:45', 41],
        ],
      },
    },
  ],
  orderMatters: true,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['team_name', 'longest_streak'],
      rows: [['Kestrel FC', 3], ['Osprey Town', 4]],
    },
    'minute-rollover': {
      columns: ['team_name', 'longest_streak'],
      rows: [['Falcon City', 2]],
    },
    'every-pass-lost': {
      columns: ['team_name', 'longest_streak'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Opens a CTE named scored that labels every pass for later steps.',
      why: 'The window step needs each pass with its team, its time and whether it stayed in the team.',
      how: 'All sixteen sample passes go into scored, one row each.',
      alternatives: 'A derived table in FROM could hold the same rows, but nesting three levels gets hard to read.',
      tradeoff: 'CTEs read top to bottom like a recipe; the trace cannot draw them.',
      when: 'Multi-step calculations where each step builds on the last.',
    },
    {
      line: 2,
      what: 'Keeps the passer’s team and the time of each pass.',
      why: 'Streaks belong to the passing team and are ordered by the match clock.',
      how: "The 14:05 pass from player 1 becomes ('Kestrel FC', '14:05').",
      alternatives: 'Keeping pass_from as well would help debugging but is not needed for the answer.',
      tradeoff: 'Carrying only needed columns keeps the later steps small.',
      when: 'Preparing rows for a window function.',
    },
    {
      line: 3,
      what: 'Marks a pass 1 when the receiver is a teammate and 0 when an opponent got the ball.',
      why: 'Kept passes extend a streak; lost passes end it.',
      how: 'Player 1 to player 5 at 14:05 is Kestrel to Osprey, so kept = 0.',
      alternatives: 'A boolean column (f.team_name = t.team_name) works too, with CASE later to turn it into numbers.',
      tradeoff: 'A 1/0 integer can be summed and subtracted directly.',
      when: 'Turning a condition into a number for running totals.',
    },
    {
      line: 4,
      what: 'Reads every recorded pass under the alias p.',
      why: 'Each pass is one step that either extends or breaks a streak.',
      how: 'The sample has sixteen passes, eight by Kestrel FC players and eight by Osprey Town players.',
      alternatives: 'Starting from teams would add teams with no passes, which never have a streak anyway.',
      tradeoff: 'Starting from the events keeps the join small.',
      when: 'Event streams that need labels from a lookup table.',
    },
    {
      line: 5,
      what: 'Looks up the passer’s team using a copy of teams named f.',
      why: 'The streak belongs to the team of the player who passed.',
      how: 'pass_from 5 at 04:00 resolves to Osprey Town, so that lost pass counts against Osprey only.',
      alternatives: 'A correlated scalar subquery on teams could fetch the same name.',
      tradeoff: 'A join is clearer when the value is used several times.',
      when: 'Resolving the first of two people in one row.',
    },
    {
      line: 6,
      what: 'Looks up the receiver’s team using a second copy of teams named t.',
      why: 'Comparing the two team names decides whether the ball was kept.',
      how: 'pass_to 1 at 04:00 resolves to Kestrel FC, which differs from Osprey Town.',
      alternatives: 'EXISTS on teams inside the CASE would test the same thing without a join.',
      tradeoff: 'Two aliases of one table is the standard way to give it two roles.',
      when: 'Comparing two people from one row against a lookup table.',
    },
    {
      line: 8,
      what: 'Opens a second CTE named runs that numbers the streaks of each team.',
      why: 'Passes of one streak need a shared label before they can be counted together.',
      how: 'Kestrel’s passes at 02:10, 05:45 and 09:30 will all receive the same label.',
      alternatives: 'The difference of two ROW_NUMBERs gives a different but equally valid label.',
      tradeoff: 'A running count of breaks is the easiest island label to explain.',
      when: 'Gaps-and-islands problems.',
    },
    {
      line: 9,
      what: 'Carries the team and the kept flag into the numbering step.',
      why: 'The flag is needed both for the running count and for the later filter.',
      how: 'Each row keeps its team name and its 1 or 0.',
      alternatives: 'Carrying time_stamp too would make the step easier to inspect.',
      tradeoff: 'Fewer columns, smaller intermediate result.',
      when: 'Passing values between CTE steps.',
    },
    {
      line: 10,
      what: 'Counts, for each pass, how many passes the same team had lost up to that moment.',
      why: 'That count only rises at a lost pass, so every kept pass between two losses shares one value.',
      how: 'Kestrel: 02:10, 05:45, 09:30 get 0; the 14:05 loss makes it 1; 20:00 and 31:15 get 1; 47:40 makes 2; 55:05 gets 2.',
      alternatives: 'Without PARTITION BY the other team’s losses would split this team’s streaks too.',
      tradeoff: 'One window sum per team, ordered by time; ties in time within a team would be ambiguous.',
      when: 'Labelling consecutive runs separated by break events.',
    },
    {
      line: 11,
      what: 'Reads the labelled passes produced by the first CTE.',
      why: 'The window step works on the already-joined, already-flagged rows.',
      how: 'All sixteen scored rows feed the running sum.',
      alternatives: 'Putting the window directly in the first CTE works but mixes two ideas.',
      tradeoff: 'Separate steps are easier to check one at a time.',
      when: 'Chaining CTE steps where each reads the one before.',
    },
    {
      line: 13,
      what: 'Opens a third CTE named lengths for the size of each streak.',
      why: 'The longest streak is the maximum over streak sizes, so the sizes come first.',
      how: 'Kestrel will get three streaks with sizes 3, 2 and 1.',
      alternatives: 'A derived table in the final FROM would do the same.',
      tradeoff: 'Naming the step documents what it holds.',
      when: 'An aggregate of an aggregate.',
    },
    {
      line: 14,
      what: 'Returns each team’s streak label with the number of kept passes in it.',
      why: 'Counting rows per label measures the length of that streak.',
      how: 'Kestrel run 0 has 3 passes; Osprey run 1 has 4 passes (50:20 to 82:00).',
      alternatives: 'sum(kept) without the WHERE would give the same count per label.',
      tradeoff: 'Filtering first makes count(*) mean exactly “kept passes”.',
      when: 'Measuring the size of each island in a sequence.',
    },
    {
      line: 15,
      what: 'Reads the numbered rows from the runs CTE.',
      why: 'The labels computed there are what this step groups on.',
      how: 'Sixteen rows, each with a team, a flag and a label.',
      alternatives: 'None needed: this is simply the previous step.',
      tradeoff: 'Reading a CTE adds no cost beyond computing it once.',
      when: 'Chaining CTE steps that build on earlier labels.',
    },
    {
      line: 16,
      what: 'Drops the lost passes, keeping only passes that stayed in the team.',
      why: 'A lost pass breaks a streak but is not part of one.',
      how: 'Kestrel’s 14:05 and 47:40 rows are removed before counting.',
      alternatives: 'Counting with sum(kept) would leave the lost rows in but add 0 for them.',
      tradeoff: 'Filtering also removes labels that only hold a lost pass.',
      when: 'Counting only the members of each island.',
    },
    {
      line: 17,
      what: 'Makes one group per team and streak label.',
      why: 'Each group is one unbroken streak of one team.',
      how: 'Kestrel’s labels 0, 1 and 2 form three groups.',
      alternatives: 'Grouping by run_id alone would mix teams that happen to share a label.',
      tradeoff: 'Both columns are needed because labels restart for every team.',
      when: 'Grouping islands within partitions.',
    },
    {
      line: 19,
      what: 'Returns each team with the length of its longest streak.',
      why: 'The question asks for the single best streak of every team.',
      how: 'Kestrel: max(3, 2, 1) = 3; Osprey: max(2, 4) = 4.',
      alternatives: 'DISTINCT ON (team_name) ordered by streak_length desc picks the same value.',
      tradeoff: 'MAX with GROUP BY is the plainest way to keep the biggest value.',
      when: 'Taking the best island per group.',
    },
    {
      line: 20,
      what: 'Reads the streak lengths from the third CTE.',
      why: 'The maximum is taken over the per-streak counts computed there.',
      how: 'Five streak rows in the sample, three for Kestrel and two for Osprey.',
      alternatives: 'None needed: this is the last step of the chain.',
      tradeoff: 'A team with no streak has no rows here and drops out of the answer.',
      when: 'Final aggregation over prepared rows.',
    },
    {
      line: 21,
      what: 'Makes one group per team for the final maximum.',
      why: 'The answer has one row per team that has at least one streak.',
      how: 'Two groups in the sample: Kestrel FC and Osprey Town.',
      alternatives: 'Grouping by team_name and run_id again would not reduce the rows.',
      tradeoff: 'The team name is the only key the answer needs.',
      when: 'Per-team summaries with one row per team.',
    },
    {
      line: 22,
      what: 'Sorts the teams by name and ends the statement.',
      why: 'The question asks for the answer in team_name order.',
      how: 'Kestrel FC comes before Osprey Town.',
      alternatives: 'Ordering by longest_streak desc would rank the teams instead.',
      tradeoff: 'Team names are unique here, so the order is deterministic.',
      when: 'Any report with a stated order.',
    },
  ],
  alternatives: [
    {
      name: 'Difference of two ROW_NUMBERs',
      sql: `${SCORED}
numbered as (
  select team_name, kept,
         row_number() over (partition by team_name order by time_stamp)
       - row_number() over (partition by team_name, kept order by time_stamp) as grp
  from scored
),
lengths as (
  select team_name, grp, count(*) as streak_length
  from numbered
  where kept = 1
  group by team_name, grp
)
select team_name, max(streak_length) as longest_streak
from lengths
group by team_name
order by team_name;`,
      verdict: 'equivalent',
      explanation: 'Within one unbroken run of kept passes both row numbers rise by one each step, so their difference stays the same and labels the run.',
      readability: 'A classic trick, but harder to explain than a running count of breaks.',
      performance: 'Two window sorts instead of one.',
      prefer: 'The running count; this is worth knowing because it needs no break flag arithmetic.',
    },
    {
      name: 'Counting all kept passes without breaks',
      sql: `select f.team_name, count(*) as longest_streak
from passes p
join teams f on f.player_id = p.pass_from
join teams t on t.player_id = p.pass_to
where f.team_name = t.team_name
group by f.team_name
order by f.team_name;`,
      verdict: 'differs',
      differsOn: ['sample', 'minute-rollover'],
      explanation: 'This totals every kept pass in the match, ignoring that a lost pass ends a streak.',
      readability: 'Simple and window-free, but answers “how many passes were kept”.',
      performance: 'Cheaper: no window.',
      prefer: 'The reference: a streak must be consecutive.',
    },
  ],
  debugging: [
    {
      name: 'Running count without PARTITION BY',
      sql: `${SCORED}
runs as (
  select team_name, kept,
         sum(1 - kept) over (order by time_stamp) as run_id
  from scored
),
lengths as (
  select team_name, run_id, count(*) as streak_length
  from runs
  where kept = 1
  group by team_name, run_id
)
select team_name, max(streak_length) as longest_streak
from lengths
group by team_name
order by team_name;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but Kestrel’s longest streak drops from 3 to 2.',
      where: '`over (order by time_stamp)` with no `partition by team_name`.',
      why: 'The running count now rises at the other team’s losses too, so Osprey’s lost pass at 04:00 splits Kestrel’s first run.',
      diagnose: 'Streaks get shorter whenever the opponent loses the ball in the middle of them.',
      fix: 'Partition the running count by team_name.',
      prevent: 'Ask “per what?” for every window, and write that in PARTITION BY.',
    },
    {
      name: 'MySQL IF() for the kept flag',
      sql: `select f.team_name, p.time_stamp,
       if(f.team_name = t.team_name, 1, 0) as kept
from passes p
join teams f on f.player_id = p.pass_from
join teams t on t.player_id = p.pass_to;`,
      errorPattern: 'function if\\(boolean, integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`if(f.team_name = t.team_name, 1, 0)`.',
      why: 'IF() is a MySQL function; PostgreSQL uses CASE WHEN … THEN … ELSE … END.',
      diagnose: 'An error saying function if(boolean, integer, integer) does not exist.',
      fix: 'Write case when f.team_name = t.team_name then 1 else 0 end.',
      prevent: 'Use CASE, which both databases accept.',
    },
  ],
  experiments: [
    {
      name: 'Kestrel adds a pass before losing the ball',
      hypothesis: 'A kept Kestrel pass at 10:30 extends its first streak from 3 to 4.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into passes (pass_from, time_stamp, pass_to) values (1, '10:30', 2)"],
      changesResult: true,
      why: 'The new pass falls between 09:30 and the 14:05 loss, so it shares the first streak’s label.',
      conclusion: 'A streak is defined by position in time, not by who passes to whom.',
    },
    {
      name: 'Shortest instead of longest',
      hypothesis: 'Swapping MAX for MIN shows each team’s shortest streak, which differs from the longest.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE.replace('max(streak_length)', 'min(streak_length)'),
      changesResult: true,
      why: 'Kestrel’s streaks are 3, 2 and 1, and Osprey’s are 2 and 4, so the minimums are 1 and 2.',
      conclusion: 'The lengths CTE holds every streak; the last step only chooses which one to report.',
    },
  ],
  teaching: {
    scenario: 'A five-a-side tournament tracks every pass and wants to praise the team that kept the ball longest without losing it.',
    statement: 'A streak is a run of consecutive passes by one team’s players that all reach a teammate; a pass received by an opponent ends it. Passes are taken in time_stamp order within each team. Return team_name and longest_streak for every team with at least one kept pass, ordered by team_name.',
    objective: 'Label consecutive runs with a running count of breaks, count each run, and take the maximum per team.',
    assumptions: [
      'Only the passing team’s own passes matter for its streak; an opponent’s pass in between does not break it.',
      'Teams with no kept pass are not listed.',
      "Times are zero-padded 'MM:SS', and one team never makes two passes at the same time.",
    ],
    intuition: 'Walk through a team’s passes in time order and keep a counter of losses so far. Every kept pass between two losses sees the same counter value, so that value names its streak.',
    construction: [
      'Join passes to teams twice to get the passer’s and receiver’s teams.',
      'Flag each pass 1 if kept, 0 if lost.',
      'Running-sum the lost passes per team in time order to label streaks.',
      'Count kept passes per team and label.',
      'Take the maximum count per team and order by team_name.',
    ],
    processing: 'scored: FROM passes JOIN teams f JOIN teams t → runs: SUM() OVER (PARTITION BY team ORDER BY time) → lengths: WHERE kept = 1, GROUP BY team, run → final: GROUP BY team, MAX → ORDER BY team_name.',
    complexity: 'One join, one sort per team for the window, and two grouping passes: about O(p log p) for p passes.',
    mistakes: [
      'Forgetting PARTITION BY, so the other team’s losses split streaks.',
      'Counting all kept passes instead of consecutive ones.',
      'Counting the losing pass as part of a streak.',
    ],
    hints: [
      'What value stays the same for every pass in one streak?',
      'How many losses has a team had before each of its passes?',
      'Once every streak has a size, how do you pick the biggest per team?',
    ],
    edgeCases: [
      'Minute rollover: 09:59 before 10:00.',
      'A team that never keeps the ball: not listed.',
      'A streak of one pass.',
      'Every pass lost: empty.',
    ],
    postgresNotes: [
      'MySQL IF(cond, 1, 0) becomes CASE WHEN cond THEN 1 ELSE 0 END in PostgreSQL.',
      'Window functions and CTEs work the same way in PostgreSQL and MySQL 8.',
    ],
    practice: 'Also return the time_stamp at which each team’s longest streak began.',
  },
};
