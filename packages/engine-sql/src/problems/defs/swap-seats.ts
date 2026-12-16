import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.id, coalesce(n.student, s.student) as student
from seat s
left join seat n on n.id = case when s.id % 2 = 1 then s.id + 1 else s.id - 1 end
order by s.id;`;

export const swapSeats: SqlProblemDef = {
  id: 'swap-seats',
  title: 'Swap every two consecutive seats',
  catalogueIds: ['tuf55', 'lc626'],
  interpreted: true,
  area: 7,
  concepts: ['CASE in a join condition', 'modulo to tell odd from even', 'COALESCE as a fallback', 'the odd one out'],
  tables: [
    {
      name: 'seat',
      meaning: 'One row per seat in a classroom, numbered 1, 2, 3, … without gaps, with the student sitting there.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'The seat number.' },
        { name: 'student', type: 'text', meaning: 'Who sits there.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Five seats: 1↔2 and 3↔4 swap; seat 5 has no partner and keeps its student.',
      rows: {
        seat: [
          [1, 'Abbot'],
          [2, 'Doris'],
          [3, 'Emerson'],
          [4, 'Green'],
          [5, 'Jeames'],
        ],
      },
    },
    {
      id: 'even',
      name: 'An even number of seats',
      why: 'Four seats: every seat has a partner, so nobody keeps their own seat.',
      rows: {
        seat: [
          [1, 'Ana'],
          [2, 'Ben'],
          [3, 'Cai'],
          [4, 'Dee'],
        ],
      },
    },
    {
      id: 'empty-room',
      name: 'Empty classroom',
      why: 'No seats are recorded, so there is nothing to swap: an empty result.',
      rows: { seat: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'student'],
      rows: [[1, 'Doris'], [2, 'Abbot'], [3, 'Green'], [4, 'Emerson'], [5, 'Jeames']],
    },
    even: {
      columns: ['id', 'student'],
      rows: [[1, 'Ben'], [2, 'Ana'], [3, 'Dee'], [4, 'Cai']],
    },
    'empty-room': {
      columns: ['id', 'student'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each seat with the student who moves into it: the partner’s, or its own if there is no partner.',
      why: 'After the swap, seat 1 holds seat 2’s student and so on; an unpaired last seat keeps its student.',
      how: 'COALESCE returns its first non-NULL argument. For seat 5 the join found no seat 6, so n.student is NULL and s.student is used.',
      alternatives: 'Compute the new seat number for each student instead: `case when id % 2 = 1 and id <> (select max(id) …) …` — that needs a subquery.',
      tradeoff: 'Looking up the partner’s student needs only a join.',
      when: 'Falling back to a row’s own value when a lookup finds nothing.',
    },
    {
      line: 2,
      what: 'Reads every seat, under the alias s.',
      why: 'Every seat appears in the result.',
      how: 'Five seats in the sample, the last one unpaired.',
      alternatives: 'No other table is involved.',
      tradeoff: 'A self-join pairs each seat with another seat of the same table.',
      when: 'Pairing rows of one table.',
    },
    {
      line: 3,
      what: 'Finds the partner seat: the next one for an odd seat, the previous one for an even seat.',
      why: 'Seats swap in pairs (1, 2), (3, 4), …',
      how: '`s.id % 2` is the remainder after dividing by 2: 1 for odd seats, 0 for even. CASE turns that into the partner’s number, and the join looks it up. Seat 5’s partner would be 6, which does not exist; LEFT JOIN keeps seat 5 with NULLs.',
      alternatives: 'Two joins, one for odd and one for even seats, merged with UNION.',
      tradeoff: 'A CASE in the ON condition handles both in one join.',
      when: 'Joins whose target depends on the row.',
    },
    {
      line: 4,
      what: 'Sorts by seat number and ends the statement.',
      why: 'The answer lists the seats in order.',
      how: 'Applied to the result after the join.',
      alternatives: 'None: the question asks for seat order.',
      tradeoff: 'Without ORDER BY the rows may come back in any order.',
      when: 'Results whose order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'No fallback',
      sql: `select s.id, n.student
from seat s
left join seat n on n.id = case when s.id % 2 = 1 then s.id + 1 else s.id - 1 end
order by s.id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'The unpaired last seat comes out empty (NULL) instead of keeping its student.',
      readability: 'Shorter by one function.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
    {
      name: 'Arithmetic instead of CASE',
      sql: `select s.id, coalesce(n.student, s.student) as student
from seat s
left join seat n on n.id = s.id + 1 - 2 * ((s.id + 1) % 2)
order by s.id;`,
      verdict: 'equivalent',
      explanation: 'For odd s.id, (s.id + 1) % 2 is 0, so the partner is s.id + 1; for even, it is 1, so the partner is s.id - 1.',
      readability: 'Clever, and much harder to read.',
      performance: 'Same.',
      prefer: 'The reference: CASE says what it means.',
    },
  ],
  debugging: [
    {
      name: 'Inner join',
      sql: `select s.id, coalesce(n.student, s.student) as student
from seat s
join seat n on n.id = case when s.id % 2 = 1 then s.id + 1 else s.id - 1 end
order by s.id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; seat 5 disappears.',
      where: '`join` instead of `left join`.',
      why: 'The last odd seat has no partner, so an inner join drops it before COALESCE can help.',
      diagnose: 'Count the seats: four in, five expected.',
      fix: 'Use `left join`.',
      prevent: 'A fallback needs the row to survive the join.',
    },
    {
      name: 'Modulo with text',
      sql: `select s.id, s.student % 2 as parity
from seat s;`,
      errorPattern: 'operator does not exist: text % integer',
      what: 'PostgreSQL refuses the statement.',
      where: '`s.student % 2`.',
      why: 'Modulo is defined for numbers; student is text.',
      diagnose: 'The message names the types on each side of the operator.',
      fix: 'Take the remainder of the seat number: `s.id % 2`.',
      prevent: 'Check the type of each column an operator touches.',
    },
  ],
  experiments: [
    {
      name: 'Partner numbers',
      hypothesis: 'The CASE gives 2, 1, 4, 3, 6 for seats 1 to 5.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select id, id % 2 as remainder,
       case when id % 2 = 1 then id + 1 else id - 1 end as partner
from seat
order by id;`,
      why: 'Seat 5’s partner is 6, which does not exist.',
      conclusion: 'That missing partner is why the fallback is needed.',
      changesResult: true,
    },
    {
      name: 'A sixth seat',
      hypothesis: 'Adding seat 6 gives seat 5 a partner, so Jeames moves.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into seat (id, student) values (6, 'Kofi')"],
      why: 'Seats 5 and 6 now swap.',
      conclusion: 'The fallback is used only when a partner is missing.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A teacher wants every two neighbouring students to swap seats; with an odd number of seats, the last student stays put.',
    statement: 'Return every seat id with the student who sits there after swapping seats 1↔2, 3↔4 and so on. An unpaired last seat keeps its student. Sort by seat id.',
    objective: 'Use CASE and modulo inside a join condition, and COALESCE for a missing partner.',
    assumptions: ['Seat ids start at 1 and have no gaps.', 'No column is NULL.'],
    intuition: 'Each seat takes the student of its partner seat, if it has one.',
    construction: ['Compute the partner: odd → id + 1, even → id - 1.', 'LEFT JOIN the seat with that id.', 'COALESCE the partner’s student with your own.', 'Sort by id.'],
    processing: 'Logically: FROM seat s → LEFT JOIN seat n ON n.id = partner of s (or a NULL row) → SELECT s.id, COALESCE(n.student, s.student) → ORDER BY s.id.',
    complexity: 'One key lookup per seat: O(n log n) or O(n) with a hash join.',
    mistakes: ['An inner join that drops the last seat.', 'No fallback for the unpaired seat.', 'Modulo on the wrong column.'],
    hints: ['What is 5 % 2? And 4 % 2?', 'Which seat is the partner of seat 3?', 'What happens to the last seat when the count is odd?'],
    edgeCases: ['An odd number of seats.', 'An even number: everybody moves.', 'No seats: empty result.'],
    practice: 'Rotate instead: every student moves one seat to the right, and the last moves to seat 1.',
  },
};
