import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct a.seat_id
from cinema a
join cinema b on abs(a.seat_id - b.seat_id) = 1
where a.free and b.free
order by a.seat_id;`;

export const freeSeatStreaks: SqlProblemDef = {
  id: 'free-seat-streaks',
  title: 'Free seats next to another free seat',
  catalogueIds: ['lc603'],
  interpreted: true,
  area: 11,
  concepts: ['self-join on a neighbour', 'ABS for “either side”', 'a boolean column as a condition', 'DISTINCT after a join'],
  tables: [
    {
      name: 'cinema',
      meaning: 'One row per seat in a single row of a cinema, numbered without gaps.',
      columns: [
        { name: 'seat_id', type: 'integer', primaryKey: true, meaning: 'The seat number.' },
        { name: 'free', type: 'boolean', meaning: 'TRUE if the seat is not booked.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Seats 3, 4 and 5 are free together; seat 1 is free but alone; seat 4 has a free neighbour on both sides and must appear once.',
      rows: {
        cinema: [
          [1, true],
          [2, false],
          [3, true],
          [4, true],
          [5, true],
        ],
      },
    },
    {
      id: 'pairs',
      name: 'Two separate pairs',
      why: 'Seats 1–2 and 5–6 are free pairs separated by booked seats; all four free seats qualify.',
      rows: {
        cinema: [
          [1, true],
          [2, true],
          [3, false],
          [4, false],
          [5, true],
          [6, true],
        ],
      },
    },
    {
      id: 'checkerboard',
      name: 'Every other seat booked',
      why: 'Free seats never touch, so no seat has a free neighbour: an empty result.',
      rows: {
        cinema: [
          [1, true],
          [2, false],
          [3, true],
          [4, false],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['seat_id'],
      rows: [[3], [4], [5]],
    },
    pairs: {
      columns: ['seat_id'],
      rows: [[1], [2], [5], [6]],
    },
    checkerboard: {
      columns: ['seat_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying seat once.',
      why: 'A seat with two free neighbours would otherwise appear twice.',
      how: 'Seat 4 pairs with 3 and with 5; DISTINCT keeps one 4.',
      alternatives: '`group by a.seat_id` removes duplicates too.',
      tradeoff: 'DISTINCT reads as “no repeats”.',
      when: 'Lists built from a join that can match a row more than once.',
    },
    {
      line: 2,
      what: 'Reads every seat as a candidate, under the alias a.',
      why: 'Any free seat might qualify.',
      how: 'Five candidates in the sample.',
      alternatives: 'Filter `a.free` here with WHERE — it is done below, together with b.free.',
      tradeoff: 'One WHERE for both conditions keeps them together.',
      when: 'Self-joins over neighbouring rows.',
    },
    {
      line: 3,
      what: 'Pairs each seat with the seat directly to its left and to its right.',
      why: 'A neighbour is a seat whose number differs by exactly 1.',
      how: 'ABS makes the difference positive, so both seat_id - 1 and seat_id + 1 match. Seat 1 has one neighbour (2); seat 4 has two (3 and 5).',
      alternatives: '`b.seat_id = a.seat_id + 1 or b.seat_id = a.seat_id - 1`, or `b.seat_id in (a.seat_id - 1, a.seat_id + 1)`.',
      tradeoff: 'ABS is short; the IN form lets an index on seat_id be used directly.',
      when: 'Matching neighbours on either side.',
    },
    {
      line: 4,
      what: 'Keeps pairs where both seats are free.',
      why: 'A seat qualifies when it and a neighbour are both free.',
      how: 'A boolean column can be a condition on its own: `a.free` is TRUE for free seats. Seat 1’s only neighbour (2) is booked, so seat 1 is dropped.',
      alternatives: '`a.free = true and b.free = true` says the same thing longhand.',
      tradeoff: 'The bare column is shorter and reads naturally.',
      when: 'Filtering on boolean flags.',
    },
    {
      line: 5,
      what: 'Sorts by seat number and ends the statement.',
      why: 'Seats are read in their physical order.',
      how: 'Applied after DISTINCT has removed repeats.',
      alternatives: 'No other order fits seats along a row.',
      tradeoff: 'The order makes runs of seats visible.',
      when: 'Results that follow a physical order.',
    },
  ],
  alternatives: [
    {
      name: 'Neighbours as an IN list',
      sql: `select distinct a.seat_id
from cinema a
join cinema b on b.seat_id in (a.seat_id - 1, a.seat_id + 1)
where a.free and b.free
order by a.seat_id;`,
      verdict: 'equivalent',
      explanation: 'Seat b is next to seat a exactly when its number is a − 1 or a + 1, which is what abs(a − b) = 1 says.',
      readability: 'Names the two neighbours instead of hiding them in abs().',
      performance: 'Each seat looks up its two neighbours in the primary-key index, so the work grows as O(n log n) instead of comparing every pair.',
      prefer: 'This on large tables; the reference when the either-side idea is the lesson.',
    },
    {
      name: 'Without DISTINCT',
      sql: `select a.seat_id
from cinema a
join cinema b on abs(a.seat_id - b.seat_id) = 1
where a.free and b.free
order by a.seat_id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Seat 4 has two free neighbours and appears twice.',
      readability: 'One word shorter.',
      performance: 'Skips the de-duplication.',
      prefer: 'The reference.',
    },
    {
      name: 'IN instead of ABS',
      sql: `select distinct a.seat_id
from cinema a
join cinema b on b.seat_id in (a.seat_id - 1, a.seat_id + 1)
where a.free and b.free
order by a.seat_id;`,
      verdict: 'equivalent',
      explanation: 'Lists the two neighbours explicitly.',
      readability: 'Equally clear.',
      performance: 'Can use an index on b.seat_id.',
      prefer: 'Either at this size.',
    },
  ],
  debugging: [
    {
      name: 'Only the right-hand neighbour',
      sql: `select distinct a.seat_id
from cinema a
join cinema b on b.seat_id = a.seat_id + 1
where a.free and b.free
order by a.seat_id;`,
      errorPattern: null,
      differsOn: ['sample', 'pairs'],
      what: 'No error; the last seat of every free run is missing.',
      where: 'ON — only `+ 1`.',
      why: 'Seat 5’s free neighbour is on its left, which this condition never looks at.',
      diagnose: 'Check the end of a run of free seats.',
      fix: 'Match both sides with ABS or IN.',
      prevent: '“Next to” means either side.',
    },
    {
      name: 'Comparing a boolean with text',
      sql: `select a.seat_id
from cinema a
where a.free = 'yes please';`,
      errorPattern: 'invalid input syntax for type boolean',
      what: 'PostgreSQL refuses the statement.',
      where: '`\'yes please\'`.',
      why: 'PostgreSQL tries to read the text as a boolean and cannot.',
      diagnose: 'The message names the type and the text.',
      fix: 'Use the column itself: `where a.free`.',
      prevent: 'Use TRUE/FALSE or the bare column for booleans.',
    },
  ],
  experiments: [
    {
      name: 'Each pair',
      hypothesis: 'Without DISTINCT and with b shown, seat 4 appears with both neighbours.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select a.seat_id, b.seat_id as neighbour
from cinema a
join cinema b on abs(a.seat_id - b.seat_id) = 1
where a.free and b.free
order by a.seat_id, b.seat_id;`,
      why: 'Pairs (3,4), (4,3), (4,5), (5,4).',
      conclusion: 'DISTINCT on a.seat_id collapses these to 3, 4, 5.',
      changesResult: true,
    },
    {
      name: 'Seat 2 is released',
      hypothesis: 'Freeing seat 2 joins seats 1 to 5 into one run.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update cinema set free = true where seat_id = 2'],
      why: 'Seats 1 and 2 now qualify too.',
      conclusion: 'The result follows the bookings.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A cinema app helps groups find seats together: it shows every free seat that has a free seat right beside it.',
    statement: 'Return the seat_id of every free seat that is next to at least one other free seat, sorted by seat_id.',
    objective: 'Pair rows with their neighbours using a self-join on a difference, and remove repeats with DISTINCT.',
    assumptions: ['Seats are numbered consecutively in one row.', 'free is never NULL.'],
    intuition: 'For each free seat, look left and right; if either is free, keep the seat.',
    construction: ['Self-join where the seat numbers differ by 1.', 'Keep pairs where both are free.', 'DISTINCT a.seat_id.', 'Sort.'],
    processing: 'Logically: FROM cinema a JOIN cinema b (neighbours) → WHERE both free → SELECT DISTINCT a.seat_id → ORDER BY.',
    complexity: 'abs(a.seat_id − b.seat_id) = 1 cannot use the index or a hash join, so PostgreSQL compares every pair of free seats: O(n²). Written as b.seat_id in (a.seat_id − 1, a.seat_id + 1), each seat looks up its two neighbours in the primary-key index: O(n log n).',
    mistakes: ['Looking at one side only.', 'Forgetting DISTINCT.', 'Comparing a boolean with text.'],
    hints: ['Which seats are next to seat 4?', 'How do you match both sides with one condition?', 'Why could a seat appear twice?'],
    edgeCases: ['A seat free on both sides.', 'Separate pairs.', 'No two free seats together: empty result.'],
    practice: 'Return the first seat of every run of three or more consecutive free seats.',
  },
};
