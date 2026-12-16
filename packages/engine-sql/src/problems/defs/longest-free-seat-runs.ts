import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with runs as (
  select seat_id, seat_id - row_number() over (order by seat_id) as grp
  from cinema
  where free
), lengths as (
  select min(seat_id) as first_seat_id, max(seat_id) as last_seat_id, count(*) as consecutive_seats_len
  from runs
  group by grp
)
select first_seat_id, last_seat_id, consecutive_seats_len
from lengths
where consecutive_seats_len = (select max(consecutive_seats_len) from lengths)
order by first_seat_id;`;

export const longestFreeSeatRuns: SqlProblemDef = {
  id: 'longest-free-seat-runs',
  title: 'The longest runs of free seats in a row',
  catalogueIds: ['lc3140'],
  interpreted: false,
  area: 14,
  concepts: ['gaps and islands: seat_id minus ROW_NUMBER labels each run', 'MIN, MAX and COUNT per run', 'keeping every run tied for the longest', 'a boolean column used directly as a condition'],
  tables: [
    {
      name: 'cinema',
      meaning: 'The seats of one long row in a small single-screen cinema, numbered without gaps, and whether each is still free for tonight’s show.',
      columns: [
        { name: 'seat_id', type: 'integer', primaryKey: true, meaning: 'Seat number, counting up by one along the row.' },
        { name: 'free', type: 'boolean', meaning: 'True when the seat has not been sold yet.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three runs of free seats, of lengths 2, 4 and 2; only seats 4 to 7 form the longest run.',
      rows: {
        cinema: [
          [1, true],
          [2, true],
          [3, false],
          [4, true],
          [5, true],
          [6, true],
          [7, true],
          [8, false],
          [9, false],
          [10, true],
          [11, true],
          [12, false],
        ],
      },
    },
    {
      id: 'two-longest-runs',
      name: 'Two runs tie for the longest',
      why: 'Seats 2 to 4 and seats 8 to 10 are both three long, and the second run ends at the last seat of the row; both must be returned.',
      rows: {
        cinema: [
          [1, false],
          [2, true],
          [3, true],
          [4, true],
          [5, false],
          [6, true],
          [7, false],
          [8, true],
          [9, true],
          [10, true],
        ],
      },
    },
    {
      id: 'single-seat-runs',
      name: 'Only lone free seats',
      why: 'Free seats never stand next to each other, so every run has length 1 and every free seat is its own longest run.',
      rows: {
        cinema: [
          [1, true],
          [2, false],
          [3, true],
          [4, false],
          [5, true],
        ],
      },
    },
    {
      id: 'sold-out',
      name: 'Sold out',
      why: 'No seat is free, so there are no runs at all and the answer is empty.',
      rows: {
        cinema: [
          [1, false],
          [2, false],
          [3, false],
        ],
      },
    },
  ],
  orderMatters: true,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['first_seat_id', 'last_seat_id', 'consecutive_seats_len'],
      rows: [[4, 7, 4]],
    },
    'two-longest-runs': {
      columns: ['first_seat_id', 'last_seat_id', 'consecutive_seats_len'],
      rows: [[2, 4, 3], [8, 10, 3]],
    },
    'single-seat-runs': {
      columns: ['first_seat_id', 'last_seat_id', 'consecutive_seats_len'],
      rows: [[1, 1, 1], [3, 3, 1], [5, 5, 1]],
    },
    'sold-out': {
      columns: ['first_seat_id', 'last_seat_id', 'consecutive_seats_len'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named step, runs, that labels every free seat with the run it belongs to.',
      why: 'The runs must be found before their lengths can be compared.',
      how: 'In the sample the eight free seats will be split into three labelled runs.',
      alternatives: 'A derived table in FROM does the same without a name.',
      tradeoff: 'Naming the steps makes a three-stage query readable from top to bottom.',
      when: 'Gaps-and-islands problems that need several passes.',
    },
    {
      line: 2,
      what: 'Subtracts each free seat’s position among the free seats from its seat number.',
      why: 'Inside a run both numbers rise by one together, so the difference stays the same; a gap makes it jump.',
      how: 'Seats 1 and 2 are free seats 1 and 2: difference 0. Seats 4–7 are free seats 3–6: difference 1. Seats 10–11 give 3.',
      alternatives: 'Comparing each seat with seat_id - 1 through LAG, then counting run starts with a running SUM.',
      tradeoff: 'The subtraction needs one window; the LAG form needs two but also works when ids have gaps.',
      when: 'Finding consecutive runs in a numbered sequence.',
    },
    {
      line: 3,
      what: 'Reads the seats from the cinema table.',
      why: 'All seat states are in this one table.',
      how: 'The sample row has twelve seats.',
      alternatives: 'There is no other source; a booking table would be joined in a larger system.',
      tradeoff: 'One table scan is all the input needed.',
      when: 'Single-table sequence analysis.',
    },
    {
      line: 4,
      what: 'Keeps only the free seats.',
      why: 'Runs are made of free seats; the WHERE runs before ROW_NUMBER, so only free seats are numbered.',
      how: 'Seats 3, 8, 9 and 12 are sold and dropped, leaving eight.',
      alternatives: 'where free = true says the same; MySQL’s free = 1 fails on a PostgreSQL boolean.',
      tradeoff: 'A boolean column is already a condition, so the shortest form is the clearest.',
      when: 'Filtering on a true/false column.',
    },
    {
      line: 5,
      what: 'Closes the first step and starts a second, lengths, with one row per run.',
      why: 'Each run is summarised by where it starts, where it ends and how long it is.',
      how: 'The three sample labels 0, 1 and 3 become three rows.',
      alternatives: 'Doing the grouping in the final SELECT would need the max filter in a HAVING with a subquery.',
      tradeoff: 'A separate step lets the final filter compare against the maximum easily.',
      when: 'Summarising groups before comparing them.',
    },
    {
      line: 6,
      what: 'Takes the first seat, the last seat and the number of seats of each run.',
      why: 'These are exactly the three columns the answer asks for.',
      how: 'Label 1 holds seats 4, 5, 6 and 7: first 4, last 7, length 4.',
      alternatives: 'max(seat_id) - min(seat_id) + 1 also gives the length, because seats in a run are consecutive.',
      tradeoff: 'COUNT reads as "how many seats", which is the meaning.',
      when: 'Describing a run by its ends and size.',
    },
    {
      line: 7,
      what: 'Reads the labelled free seats from the first step.',
      why: 'The run labels exist only in runs.',
      how: 'Eight labelled free seats in the sample.',
      alternatives: 'Repeating the window expression here would need it inside a subquery anyway.',
      tradeoff: 'Reading from the named step avoids repetition.',
      when: 'Chaining CTE steps, each reading the one before.',
    },
    {
      line: 8,
      what: 'Makes one group per run label.',
      why: 'All seats with the same label form one run.',
      how: 'Labels 0, 1 and 3 give groups of 2, 4 and 2 seats.',
      alternatives: 'Grouping by the window expression directly is not allowed; it must be computed first.',
      tradeoff: 'The label has no meaning of its own; only equality between labels matters.',
      when: 'Collapsing islands into one row each.',
    },
    {
      line: 10,
      what: 'Returns the three columns of each chosen run.',
      why: 'The answer is first_seat_id, last_seat_id and consecutive_seats_len.',
      how: 'The sample answer is 4, 7, 4.',
      alternatives: 'select * from lengths would return the same three columns here.',
      tradeoff: 'Naming the columns protects the answer if lengths later gains a column.',
      when: 'The final projection of a multi-step query.',
    },
    {
      line: 11,
      what: 'Reads the run summaries from the second step.',
      why: 'The choice between runs is made on their lengths.',
      how: 'Three summary rows in the sample.',
      alternatives: 'A window max() over () in lengths would avoid reading it twice.',
      tradeoff: 'Reading the small summary twice costs almost nothing.',
      when: 'Comparing groups with each other.',
    },
    {
      line: 12,
      what: 'Keeps every run whose length equals the longest length.',
      why: 'All runs tied for the longest must be returned, not just one.',
      how: 'The longest sample length is 4, so only 4–7 stays; in the tied case both runs of 3 stay.',
      alternatives: 'rank() over (order by count(*) desc) = 1, as the source solution does.',
      tradeoff: 'Comparing with MAX keeps ties without a second window function.',
      when: '"All rows with the best value" questions.',
    },
    {
      line: 13,
      what: 'Sorts the runs by their first seat and ends the statement.',
      why: 'The answer must be ordered by first_seat_id ascending.',
      how: 'In the tied case the run starting at seat 2 comes before the one starting at seat 8.',
      alternatives: 'order by 1 sorts by the first column and is the same here.',
      tradeoff: 'The column name is clearer than its position.',
      when: 'Whenever the order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'RANK over the run lengths',
      sql: `with runs as (
  select seat_id, seat_id - rank() over (order by seat_id) as grp
  from cinema
  where free
), lengths as (
  select min(seat_id) as first_seat_id, max(seat_id) as last_seat_id, count(*) as consecutive_seats_len,
         rank() over (order by count(*) desc) as rk
  from runs
  group by grp
)
select first_seat_id, last_seat_id, consecutive_seats_len
from lengths
where rk = 1
order by first_seat_id;`,
      verdict: 'equivalent',
      explanation: 'Ranks the runs by length after grouping; every run of the greatest length has rank 1.',
      readability: 'Puts both windows in view; the source solution has this shape.',
      performance: 'The same.',
      prefer: 'Either; MAX is easier to explain to a beginner.',
    },
    {
      name: 'Only one longest run',
      sql: `with runs as (
  select seat_id, seat_id - row_number() over (order by seat_id) as grp
  from cinema
  where free
)
select min(seat_id) as first_seat_id, max(seat_id) as last_seat_id, count(*) as consecutive_seats_len
from runs
group by grp
order by consecutive_seats_len desc, first_seat_id
limit 1;`,
      verdict: 'differs',
      differsOn: ['two-longest-runs', 'single-seat-runs'],
      explanation: 'LIMIT 1 keeps a single run even when several share the longest length.',
      readability: 'Shorter.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference: every tied run must be listed.',
    },
  ],
  debugging: [
    {
      name: 'Comparing a boolean with 1, MySQL style',
      sql: `select seat_id
from cinema
where free = 1;`,
      errorPattern: 'operator does not exist: boolean = integer',
      what: 'PostgreSQL refuses the statement.',
      where: '`free = 1`.',
      why: 'MySQL stores booleans as 0 and 1; PostgreSQL has a real boolean type that does not compare with integers.',
      diagnose: 'An "operator does not exist: boolean = integer" error.',
      fix: 'Write where free (or free = true).',
      prevent: 'Treat boolean columns as conditions, not as numbers.',
    },
    {
      name: 'Numbering all seats instead of the free ones',
      sql: `with numbered as (
  select seat_id, free, seat_id - row_number() over (order by seat_id) as grp
  from cinema
), lengths as (
  select min(seat_id) as first_seat_id, max(seat_id) as last_seat_id, count(*) as consecutive_seats_len
  from numbered
  where free
  group by grp
)
select first_seat_id, last_seat_id, consecutive_seats_len
from lengths
where consecutive_seats_len = (select max(consecutive_seats_len) from lengths)
order by first_seat_id;`,
      errorPattern: null,
      differsOn: ['sample', 'two-longest-runs', 'single-seat-runs'],
      what: 'No error, but all free seats come back as one run, from 1 to 11 with length 8 in the sample.',
      where: 'ROW_NUMBER is computed before the free filter.',
      why: 'Numbering every seat makes seat_id minus its number 0 for all seats, so the sold seats no longer break the runs.',
      diagnose: 'Show grp next to each seat: it never changes.',
      fix: 'Filter to free seats before numbering them.',
      prevent: 'Ask which rows a window function sees: the WHERE runs first.',
    },
  ],
  experiments: [
    {
      name: 'Seat 8 is returned',
      hypothesis: 'Freeing seat 8 extends the longest run to seats 4–8.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update cinema set free = true where seat_id = 8'],
      changesResult: true,
      why: 'Seat 8 now continues the run 4–7, giving a run of 5; seat 9 is still sold.',
      conclusion: 'Joining a free seat to a run increases its length and can change the answer.',
    },
    {
      name: 'Seat 10 is sold',
      hypothesis: 'Selling seat 10 does not change the longest run.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update cinema set free = false where seat_id = 10'],
      changesResult: false,
      why: 'Only the short run 10–11 shrinks to one seat; 4–7 is still the longest.',
      conclusion: 'Changes to shorter runs never affect the answer unless they make a run longer.',
    },
  ],
  teaching: {
    scenario: 'A small cinema wants to tell a large group where the longest blocks of free seats in its single row are, so they can sit together.',
    statement: 'Find the longest run(s) of consecutive free seats. For each, return first_seat_id, last_seat_id and consecutive_seats_len. If several runs share the longest length, return all of them, ordered by first_seat_id.',
    objective: 'Solve a gaps-and-islands problem: label runs with seat_id minus ROW_NUMBER, summarise each run, and keep all runs of the greatest length.',
    assumptions: ['seat_id counts up by one with no gaps, as an auto-increment key does.', 'All runs tied for the longest are returned.', 'free is never NULL.'],
    intuition: 'Number the free seats 1, 2, 3, …; in a run of neighbours the seat number and this count grow together, so their difference is the same for the whole run and changes at every gap.',
    construction: ['Keep the free seats.', 'Label each with seat_id minus ROW_NUMBER.', 'Group by the label to get first, last and length.', 'Keep the runs whose length equals the maximum.', 'Sort by first seat.'],
    processing: 'FROM cinema → WHERE free → ROW_NUMBER → label → GROUP BY label → MIN, MAX, COUNT → WHERE length = MAX → ORDER BY first seat.',
    complexity: 'One sort of the seats for ROW_NUMBER and one grouping: O(n log n).',
    mistakes: ['Numbering all seats before removing sold ones.', 'Using LIMIT 1 and losing tied runs.', 'Comparing the boolean with 1 as in MySQL.'],
    hints: ['What happens to seat_id minus its position among free seats inside a run?', 'Does the WHERE run before or after the window function?', 'How do you keep every row that ties for the maximum?'],
    edgeCases: ['Two runs of the same longest length: both.', 'A run ending at the last seat.', 'Only lone free seats: every one is a run of 1.', 'Sold out: empty.'],
    postgresNotes: ['The source’s free column is 0/1; PostgreSQL has a real boolean, so write where free instead of free = 1.', 'Window functions and CTEs work the same in MySQL 8 and PostgreSQL.'],
    practice: 'Return every run of at least three free seats instead of only the longest ones.',
  },
};
