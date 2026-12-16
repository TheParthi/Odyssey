import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.player_id, p.player_name,
       sum(case when c.wimbledon = p.player_id then 1 else 0 end
         + case when c.fr_open = p.player_id then 1 else 0 end
         + case when c.us_open = p.player_id then 1 else 0 end
         + case when c.au_open = p.player_id then 1 else 0 end) as grand_slams_count
from players p
join championships c on p.player_id in (c.wimbledon, c.fr_open, c.us_open, c.au_open)
group by p.player_id, p.player_name
order by p.player_id;`;

export const grandSlamTitleCounts: SqlProblemDef = {
  id: 'grand-slam-title-counts',
  title: 'Grand Slam titles per player',
  catalogueIds: ['lc1783', 'tuf80'],
  interpreted: false,
  area: 10,
  concepts: [
    'four winner columns read as one list (unpivot)',
    'a join on IN (column, column, …)',
    'counting matches inside one row with a sum of CASEs',
    'UNION ALL as the classic unpivot',
    'players with no title drop out of an inner join',
  ],
  tables: [
    {
      name: 'players',
      meaning: 'Tennis players a sports archive keeps records for.',
      columns: [
        { name: 'player_id', type: 'integer', primaryKey: true, meaning: 'The archive’s number for the player.' },
        { name: 'player_name', type: 'text', meaning: 'The player’s full name.' },
      ],
    },
    {
      name: 'championships',
      meaning: 'One row per season, naming the winner of each of the four Grand Slam tournaments that year.',
      columns: [
        { name: 'year', type: 'integer', primaryKey: true, meaning: 'The season the four tournaments were played in.' },
        { name: 'wimbledon', type: 'integer', references: 'players.player_id', meaning: 'Player who won Wimbledon that year.' },
        { name: 'fr_open', type: 'integer', references: 'players.player_id', meaning: 'Player who won the French Open that year.' },
        { name: 'us_open', type: 'integer', references: 'players.player_id', meaning: 'Player who won the US Open that year.' },
        { name: 'au_open', type: 'integer', references: 'players.player_id', meaning: 'Player who won the Australian Open that year.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three seasons shared by three players: Ilse Varga wins 5 titles, Tomas Okafor 4 and Ren Haldane 3, with two titles in one season for several of them. Mira Solberg never wins and must not appear.',
      rows: {
        players: [
          [11, 'Ilse Varga'],
          [12, 'Tomas Okafor'],
          [13, 'Ren Haldane'],
          [14, 'Mira Solberg'],
        ],
        championships: [
          [2015, 11, 12, 11, 13],
          [2016, 12, 12, 11, 11],
          [2017, 11, 13, 13, 12],
        ],
      },
    },
    {
      id: 'same-year-sweep',
      name: 'A calendar sweep',
      why: 'Aiko Brandt wins all four tournaments in 2019 and one more in 2020, so one season row must count as four titles, not one. Pia Castell has no title and is left out.',
      rows: {
        players: [
          [21, 'Aiko Brandt'],
          [22, 'Lev Mansour'],
          [23, 'Pia Castell'],
        ],
        championships: [
          [2019, 21, 21, 21, 21],
          [2020, 22, 21, 22, 22],
        ],
      },
    },
    {
      id: 'no-finals-recorded',
      name: 'No seasons recorded yet',
      why: 'Players are registered but no season has been entered, so nobody has won anything and the answer is empty.',
      rows: {
        players: [
          [31, 'Noor Elling'],
          [32, 'Kasimir Odell'],
        ],
        championships: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['player_id', 'player_name', 'grand_slams_count'],
      rows: [[11, 'Ilse Varga', 5], [12, 'Tomas Okafor', 4], [13, 'Ren Haldane', 3]],
    },
    'same-year-sweep': {
      columns: ['player_id', 'player_name', 'grand_slams_count'],
      rows: [[21, 'Aiko Brandt', 5], [22, 'Lev Mansour', 3]],
    },
    'no-finals-recorded': {
      columns: ['player_id', 'player_name', 'grand_slams_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the player’s number and name, the first two output columns.',
      why: 'The answer identifies each title winner by both id and name, as the question asks.',
      how: 'For the sample this produces 11 Ilse Varga, 12 Tomas Okafor and 13 Ren Haldane.',
      alternatives: 'Only player_id could be returned and the name looked up later, but the question wants both.',
      tradeoff: 'Carrying the name means it must also be listed in GROUP BY, which costs nothing here.',
      when: 'Whenever a per-person count should be readable without a second lookup.',
    },
    {
      line: 2,
      what: 'Starts the title count: 1 when the player won Wimbledon in this season row, else 0.',
      why: 'One season row can hold several titles for the same player, so each column is tested on its own.',
      how: 'In 2015 Wimbledon went to 11, so the row (11, 2015) scores 1 here; for player 12 it scores 0.',
      alternatives: 'count(*) would count season rows, not titles, and undercount a player with two titles in a year.',
      tradeoff: 'Four CASE terms are verbose but keep the whole answer in one drawable SELECT.',
      when: 'Counting how many of several columns in a row match a value.',
    },
    {
      line: 3,
      what: 'Adds 1 when the same player also won the French Open that season.',
      why: 'The French Open is a separate title and must be counted separately from Wimbledon.',
      how: 'In 2016 player 12 won the French Open and Wimbledon, so this row adds 1 + 1 so far.',
      alternatives: 'The comparisons could be written as (c.fr_open = p.player_id)::int instead of a CASE.',
      tradeoff: 'The cast is shorter, but CASE reads the same in every SQL dialect.',
      when: 'Each extra column that can hold the value being counted.',
    },
    {
      line: 4,
      what: 'Adds 1 when the player won the US Open in this season row.',
      why: 'The US Open winner is stored in its own column, so it needs its own test.',
      how: 'Player 11 won the US Open in both 2015 and 2016, adding 1 in each of those rows.',
      alternatives: 'An UNION ALL of the four columns turns each title into its own row instead.',
      tradeoff: 'UNION ALL is easier to extend but is not a single SELECT for the trace.',
      when: 'Wide tables where one entity is named in several columns.',
    },
    {
      line: 5,
      what: 'Adds the Australian Open test, closes the SUM and names the column grand_slams_count.',
      why: 'The sum over every season row of the four 0/1 tests is the player’s total number of titles.',
      how: 'Player 11 collects 2 (2015) + 2 (2016) + 1 (2017) = 5; player 13 collects 1 + 0 + 2 = 3.',
      alternatives: 'Writing four separate sums and adding them outside gives the same value.',
      tradeoff: 'One sum of a four-part expression is shorter than four sums added together.',
      when: 'Any total built from several conditions tested on the same row.',
    },
    {
      line: 6,
      what: 'Reads the players table, calling it p.',
      why: 'The output is one row per player, and the name lives only in players.',
      how: 'The sample has four players, ids 11 to 14.',
      alternatives: 'Starting from championships and joining players works the same with an inner join.',
      tradeoff: 'Starting from players makes the per-player grain of the answer obvious.',
      when: 'Reports whose rows are the members of one table.',
    },
    {
      line: 7,
      what: 'Pairs each player with every season in which they won at least one of the four titles.',
      why: 'Seasons the player did not win anything in add nothing, and players with no title must vanish.',
      how: 'Player 11 pairs with 2015, 2016 and 2017; player 14 pairs with no season and disappears.',
      alternatives: 'A chain of OR conditions (c.wimbledon = p.player_id or …) is exactly the same test.',
      tradeoff: 'IN with a column list is compact; OR spells out each comparison.',
      when: 'Joining on a value that may sit in any of several columns.',
    },
    {
      line: 8,
      what: 'Makes one group per player, keeping the name alongside the key.',
      why: 'The four-part sum must add up over all of a player’s season rows.',
      how: 'Player 12’s three rows (2015, 2016, 2017) form one group with total 1 + 2 + 1 = 4.',
      alternatives: 'group by p.player_id alone is valid PostgreSQL because player_id is the key.',
      tradeoff: 'Listing the name too keeps the query portable and lets the trace draw it.',
      when: 'Per-entity aggregates that also show descriptive columns.',
    },
    {
      line: 9,
      what: 'Sorts the answer by player number and ends the statement.',
      why: 'Any order is accepted, and a stable order makes results easy to compare.',
      how: 'Rows come out as 11, 12 and 13 for the sample.',
      alternatives: 'Ordering by grand_slams_count desc would show the most successful player first.',
      tradeoff: 'Key order is neutral and deterministic; a ranking order needs a tie-break.',
      when: 'Presenting a per-player list where order is not part of the question.',
    },
  ],
  alternatives: [
    {
      name: 'Unpivot with UNION ALL',
      sql: `select p.player_id, p.player_name, count(*) as grand_slams_count
from players p
join (select wimbledon as winner from championships
      union all select fr_open from championships
      union all select us_open from championships
      union all select au_open from championships) w on w.winner = p.player_id
group by p.player_id, p.player_name
order by p.player_id;`,
      verdict: 'equivalent',
      explanation: 'Each title becomes its own row of winners, so counting rows per player counts titles directly.',
      readability: 'Many people find this the clearest form: one row per title, then a plain count.',
      performance: 'Reads championships four times, which is irrelevant for a table with one row per year.',
      prefer: 'This in everyday work; the reference when a single drawable SELECT is wanted.',
    },
    {
      name: 'Counting season rows instead of titles',
      sql: `select p.player_id, p.player_name, count(*) as grand_slams_count
from players p
join championships c on p.player_id in (c.wimbledon, c.fr_open, c.us_open, c.au_open)
group by p.player_id, p.player_name
order by p.player_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'same-year-sweep'],
      explanation: 'The join produces one row per season the player won something in, so two titles in one year count as one.',
      readability: 'Looks simpler, which is exactly why it is tempting.',
      performance: 'The same join, a slightly cheaper aggregate.',
      prefer: 'The reference: the question counts titles, not seasons.',
    },
  ],
  debugging: [
    {
      name: 'LEFT JOIN lists players with no titles',
      sql: `select p.player_id, p.player_name,
       sum(case when c.wimbledon = p.player_id then 1 else 0 end
         + case when c.fr_open = p.player_id then 1 else 0 end
         + case when c.us_open = p.player_id then 1 else 0 end
         + case when c.au_open = p.player_id then 1 else 0 end) as grand_slams_count
from players p
left join championships c on p.player_id in (c.wimbledon, c.fr_open, c.us_open, c.au_open)
group by p.player_id, p.player_name
order by p.player_id;`,
      errorPattern: null,
      differsOn: ['sample', 'same-year-sweep', 'no-finals-recorded'],
      what: 'No error, but players who never won appear with a count of 0.',
      where: 'The `left join` on line 7.',
      why: 'A LEFT JOIN keeps every player, and the CASE terms turn the NULL row into 0 instead of dropping it.',
      diagnose: 'Look for rows with grand_slams_count = 0; the question only wants players with at least one title.',
      fix: 'Use an inner join, or add `having sum(…) > 0`.',
      prevent: 'Decide from the question whether zero-count members belong in the answer before choosing the join.',
    },
    {
      name: 'MySQL IF() inside the sum',
      sql: `select p.player_id, p.player_name,
       sum(if(c.wimbledon = p.player_id, 1, 0) + if(c.fr_open = p.player_id, 1, 0)
         + if(c.us_open = p.player_id, 1, 0) + if(c.au_open = p.player_id, 1, 0)) as grand_slams_count
from players p
join championships c on p.player_id in (c.wimbledon, c.fr_open, c.us_open, c.au_open)
group by p.player_id, p.player_name;`,
      errorPattern: 'function if\\(boolean, integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'Every `if(…, 1, 0)` call.',
      why: 'IF() is a MySQL function; PostgreSQL has no function by that name and uses CASE WHEN instead.',
      diagnose: 'The error names the missing function and its argument types.',
      fix: 'Write `case when c.wimbledon = p.player_id then 1 else 0 end` for each term.',
      prevent: 'Use CASE for conditional values: it is standard SQL and works everywhere.',
    },
  ],
  experiments: [
    {
      name: 'Mira Solberg sweeps 2018',
      hypothesis: 'A new season in which player 14 wins all four titles makes her appear with a count of 4.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into championships (year, wimbledon, fr_open, us_open, au_open) values (2018, 14, 14, 14, 14)'],
      changesResult: true,
      why: 'The join now finds one season for player 14, and the four CASE terms each add 1 in that row.',
      conclusion: 'A single season row can be worth up to four titles, which is why the reference sums tests rather than counting rows.',
    },
    {
      name: 'OR chain in place of IN',
      hypothesis: 'Spelling the join as four OR-ed equalities returns exactly the same answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select p.player_id, p.player_name,
       sum(case when c.wimbledon = p.player_id then 1 else 0 end
         + case when c.fr_open = p.player_id then 1 else 0 end
         + case when c.us_open = p.player_id then 1 else 0 end
         + case when c.au_open = p.player_id then 1 else 0 end) as grand_slams_count
from players p
join championships c on c.wimbledon = p.player_id or c.fr_open = p.player_id
                     or c.us_open = p.player_id or c.au_open = p.player_id
group by p.player_id, p.player_name
order by p.player_id;`,
      changesResult: false,
      why: 'x IN (a, b, c, d) is defined as x = a OR x = b OR x = c OR x = d, so the same pairs are joined.',
      conclusion: 'IN with a list of columns is just shorthand; choose whichever reads better.',
    },
  ],
  teaching: {
    scenario: 'A tennis archive stores each season as one row with four columns, one per Grand Slam winner, and wants a table of how many titles each champion has.',
    statement: 'Return player_id, player_name and grand_slams_count for every player who won at least one Grand Slam title, where the count is the number of tournament wins across all four columns of all seasons. Any order is accepted.',
    objective: 'Count a value that can appear in any of several columns of a row, including several times in the same row.',
    assumptions: [
      'Every winner column holds a valid player_id; no title is left blank.',
      'Players with zero titles are not listed.',
      'Each column of each season is one title, so a player who wins two tournaments in one year has two titles from that row.',
    ],
    intuition: 'Think of every season row as four separate titles. Either turn the four columns into four rows (unpivot) and count, or keep one row and add up four yes/no tests.',
    construction: [
      'Start from players.',
      'Join championships on the player appearing in any of the four winner columns.',
      'For each joined row, add 1 for every column the player appears in.',
      'Group by player and sum those per-row counts.',
    ],
    processing: 'FROM players → JOIN championships (any winner column matches) → GROUP BY player → SUM of four CASE tests → SELECT → ORDER BY.',
    complexity: 'One join of players against seasons, roughly O(players × seasons) without an index, then one grouping pass.',
    mistakes: [
      'count(*) after the join, which counts seasons instead of titles.',
      'A LEFT JOIN that lists players with zero titles.',
      'Using MySQL IF() inside the sum.',
    ],
    hints: [
      'How many titles can one season row give the same player?',
      'What would one row per title look like?',
      'Which join removes players who never won?',
    ],
    edgeCases: [
      'One player winning all four titles in a season: 4 from one row.',
      'A player with no titles: absent.',
      'No seasons recorded: empty answer.',
    ],
    postgresNotes: [
      'MySQL’s IF(cond, a, b) becomes CASE WHEN cond THEN a ELSE b END in PostgreSQL.',
      'Output column names with capitals or spaces need double quotes in PostgreSQL, which folds unquoted names to lower case; grand_slams_count is all lower case, so no quotes are needed.',
      'MySQL can add booleans as 1s and 0s; PostgreSQL needs a CASE or a ::int cast first.',
    ],
    practice: 'Extend the answer with a column naming how many different seasons each player won at least one title in.',
  },
};
