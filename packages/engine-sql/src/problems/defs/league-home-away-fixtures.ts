import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select h.team_name as home_team,
       a.team_name as away_team
from teams h
join teams a on a.team_name <> h.team_name
order by h.team_name, a.team_name;`;

export const leagueHomeAwayFixtures: SqlProblemDef = {
  id: 'league-home-away-fixtures',
  title: 'Every home and away fixture of a league',
  catalogueIds: ['lc2339'],
  interpreted: false,
  area: 12,
  concepts: ['self join of a table with itself', 'a cross join filtered by inequality', 'ordered pairs versus unordered pairs'],
  tables: [
    {
      name: 'teams',
      meaning: 'The clubs entered in a regional amateur football league this season.',
      columns: [{ name: 'team_name', type: 'text', primaryKey: true, meaning: 'The club’s registered name, unique in the league.' }],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Four clubs',
      why: 'Four clubs give 4 × 3 = 12 fixtures: every club hosts each of the other three once, and visits each of them once.',
      rows: { teams: [['Harbor Hawks'], ['Mill Town Rovers'], ['Quarry United'], ['Riverside Larks']] },
    },
    {
      id: 'two-teams',
      name: 'A two-club league',
      why: 'The smallest league with a match: the pair still meets twice, once at each ground, so two rows and not one.',
      rows: { teams: [['Copper Vale'], ['Saltmarsh Athletic']] },
    },
    {
      id: 'one-team',
      name: 'Only one club entered',
      why: 'A club never plays itself, so a league of one has no fixtures at all and the answer is empty.',
      rows: { teams: [['Lonely Pines FC']] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['home_team', 'away_team'],
      rows: [['Harbor Hawks', 'Mill Town Rovers'], ['Harbor Hawks', 'Quarry United'], ['Harbor Hawks', 'Riverside Larks'], ['Mill Town Rovers', 'Harbor Hawks'], ['Mill Town Rovers', 'Quarry United'], ['Mill Town Rovers', 'Riverside Larks'], ['Quarry United', 'Harbor Hawks'], ['Quarry United', 'Mill Town Rovers'], ['Quarry United', 'Riverside Larks'], ['Riverside Larks', 'Harbor Hawks'], ['Riverside Larks', 'Mill Town Rovers'], ['Riverside Larks', 'Quarry United']],
    },
    'two-teams': {
      columns: ['home_team', 'away_team'],
      rows: [['Copper Vale', 'Saltmarsh Athletic'], ['Saltmarsh Athletic', 'Copper Vale']],
    },
    'one-team': {
      columns: ['home_team', 'away_team'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Takes the club name from the first copy of teams and calls it home_team.',
      why: 'Each fixture needs a host, and the first copy of the table plays the role of the host club.',
      how: 'For the pair (Harbor Hawks, Quarry United) the row from copy h is Harbor Hawks, so it is the home side.',
      alternatives: 'The roles could be swapped (a as home, h as away); the set of fixtures would be identical.',
      tradeoff: 'Naming the aliases h and a makes the role of each copy readable at a glance.',
      when: 'Whenever one table supplies both sides of a pair, give each copy a role name.',
    },
    {
      line: 2,
      what: 'Takes the club name from the second copy of teams and calls it away_team.',
      why: 'The visiting side of each fixture comes from the second, independent copy of the same table.',
      how: 'With Harbor Hawks at home, copy a supplies Mill Town Rovers, Quarry United and Riverside Larks in turn.',
      alternatives: 'A scalar subquery cannot produce several away clubs per home club; a second copy in FROM can.',
      tradeoff: 'Two copies of one table cost a pairing of n × n rows before the filter removes n.',
      when: 'Generating all ordered pairs from a single list, such as fixtures or seat pairings.',
    },
    {
      line: 3,
      what: 'Reads the teams table for the first time, as the home copy named h.',
      why: 'Every club hosts matches, so every row of teams must be a possible home side.',
      how: 'The sample has four clubs, so h contributes four rows to be paired.',
      alternatives: 'A derived list of home clubs would add nothing here, since every club hosts.',
      tradeoff: 'Reading the table twice is cheap for a league-sized table of a few dozen rows.',
      when: 'The first half of any self join that builds pairs.',
    },
    {
      line: 4,
      what: 'Pairs each home club with every other club as the visitor.',
      why: 'Every pair meets twice, once per ground, which is exactly every ordered pair of different clubs.',
      how: 'Four clubs pair into 16 combinations; the four where a club meets itself fail the <> test, leaving 12.',
      alternatives: 'cross join teams a with where a.team_name <> h.team_name returns the same twelve rows.',
      tradeoff: 'Using < instead of <> would keep only one of the two meetings of each pair.',
      when: 'All ordered pairs: <>. All unordered pairs: < or >.',
    },
    {
      line: 5,
      what: 'Sorts fixtures by home club, then by away club, and ends the statement.',
      why: 'Any order is accepted, but a stable order makes the twelve rows easy to scan and check.',
      how: 'Harbor Hawks’ three home games come first, sorted by visitor name, then Mill Town Rovers’ three.',
      alternatives: 'Dropping the ORDER BY is allowed by the question, since the order is not part of the answer.',
      tradeoff: 'Sorting costs a little; it is worth it for a list people will read.',
      when: 'Presenting a fixture list or any generated pair list.',
    },
  ],
  alternatives: [
    {
      name: 'Cross join and WHERE',
      sql: `select h.team_name as home_team, a.team_name as away_team
from teams h
cross join teams a
where h.team_name <> a.team_name;`,
      verdict: 'equivalent',
      explanation: 'Builds every combination first and removes a club meeting itself afterwards; the remaining rows are the same twelve.',
      readability: 'Says plainly “every club against every club, except itself”.',
      performance: 'The planner treats both forms the same way.',
      prefer: 'Either; the cross join reads more naturally to some people.',
    },
    {
      name: 'Each pair only once',
      sql: `select h.team_name as home_team, a.team_name as away_team
from teams h
join teams a on h.team_name < a.team_name;`,
      verdict: 'differs',
      differsOn: ['sample', 'two-teams'],
      explanation: 'With < each pair appears once, so the return fixture at the other ground is missing: 6 rows instead of 12 in the sample.',
      readability: 'Looks almost identical, which is why it is a common slip.',
      performance: 'Half the rows.',
      prefer: 'The reference: the league plays every pair twice.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting that a club cannot host itself',
      sql: `select h.team_name as home_team, a.team_name as away_team
from teams h
cross join teams a;`,
      errorPattern: null,
      differsOn: ['sample', 'two-teams', 'one-team'],
      what: 'No error, but each club appears playing against itself.',
      where: 'The cross join has no condition at all.',
      why: 'A cross join pairs every row with every row, including the row with itself.',
      diagnose: 'Look for rows where home_team equals away_team; the count is n × n instead of n × (n − 1).',
      fix: 'Add where h.team_name <> a.team_name.',
      prevent: 'In any self join, ask whether a row may pair with itself.',
    },
    {
      name: 'MySQL backticks around an alias',
      sql: 'select h.team_name as `home_team`, a.team_name as `away_team`\nfrom teams h\njoin teams a on a.team_name <> h.team_name;',
      errorPattern: 'syntax error at or near',
      what: 'PostgreSQL rejects the statement before running it.',
      where: 'The backtick-quoted aliases.',
      why: 'Backticks are MySQL’s identifier quotes; PostgreSQL uses double quotes and treats a backtick as a stray character.',
      diagnose: 'A “syntax error at or near” message pointing at the backtick.',
      fix: 'Drop the quotes, or use "home_team" in double quotes.',
      prevent: 'Use plain lower-case names that need no quoting at all.',
    },
  ],
  experiments: [
    {
      name: 'A fifth club joins the league',
      hypothesis: 'One more club adds 2 × 4 = 8 fixtures, taking the list from 12 to 20 rows.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into teams (team_name) values ('Northgate Wanderers')"],
      why: 'The new club hosts the four others and visits each of them, so the count grows by eight.',
      conclusion: 'The fixture count is n × (n − 1), so it grows much faster than the number of clubs.',
      changesResult: true,
    },
    {
      name: 'Write the inequality the other way round',
      hypothesis: 'h.team_name <> a.team_name and a.team_name <> h.team_name are the same test, so nothing changes.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select h.team_name as home_team,
       a.team_name as away_team
from teams h
join teams a on h.team_name <> a.team_name
order by h.team_name, a.team_name;`,
      why: 'Inequality is symmetric; only < and > depend on which side is written first.',
      conclusion: 'The direction of <> does not matter; the direction of < does.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A regional amateur football league is drawing up its season. Every club meets every other club twice, once at its own ground and once away.',
    statement: 'The teams table lists the clubs. Return one row per match with home_team and away_team. Every pair of clubs plays twice, and each club of the pair hosts once. Any order is accepted.',
    objective: 'Build every ordered pair of different rows from one table with a self join and an inequality.',
    assumptions: ['Club names are unique.', 'A club never plays itself.', 'Exactly two meetings per pair, one at each ground.'],
    intuition: 'Write the club list twice, side by side: every combination of a left club and a different right club is a fixture, the left one at home.',
    construction: ['Read teams as the home copy h.', 'Join teams again as the away copy a.', 'Keep pairs whose names differ.', 'Return the two names under the asked column names.'],
    processing: 'FROM teams h → JOIN teams a ON names differ (n × n pairs filtered to n × (n − 1)) → SELECT the two names → ORDER BY.',
    complexity: 'n × n pairs are considered and n × (n − 1) are kept: quadratic in the number of clubs, which is tiny for a league.',
    mistakes: ['Forgetting the inequality, so clubs play themselves.', 'Using < and keeping only one of the two meetings.'],
    hints: ['How many matches does a league of n clubs play if every pair meets twice?', 'Which operator keeps both (A, B) and (B, A) but drops (A, A)?'],
    edgeCases: ['Two clubs: two fixtures.', 'One club: no fixtures, an empty answer.', 'No clubs: empty.'],
    postgresNotes: ['MySQL quotes identifiers with backticks; PostgreSQL uses double quotes.', 'Both databases accept CROSS JOIN and JOIN … ON with an inequality in the same way.'],
    practice: 'Return only the fixtures where Harbor Hawks are involved, home or away, and count them per role.',
  },
};
