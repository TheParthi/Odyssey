import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select q.person_name
from queue q
where (select sum(x.weight) from queue x where x.turn <= q.turn) <= 1000
order by q.turn desc
limit 1;`;

export const lastToBoard: SqlProblemDef = {
  id: 'last-to-board',
  title: 'The last person who fits on the bus',
  catalogueIds: ['lc1204'],
  interpreted: false,
  area: 14,
  concepts: ['running total with a correlated subquery', 'SUM … OVER (ORDER BY …) as the window version', 'a running total only grows', 'top-1 by turn'],
  tables: [
    {
      name: 'queue',
      meaning: 'People waiting for a mountain shuttle bus with a 1000 kg limit. They board in turn order.',
      columns: [
        { name: 'person_id', type: 'integer', primaryKey: true, meaning: 'Ticket number; says nothing about the order of boarding.' },
        { name: 'person_name', type: 'text', meaning: 'Name on the ticket.' },
        { name: 'weight', type: 'integer', meaning: 'Weight with luggage, in kg.' },
        { name: 'turn', type: 'integer', meaning: 'Boarding position: 1 boards first. Every turn from 1 to n appears once.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'In turn order the running totals are 250, 600, 820, 1090, … — Meera (turn 3) is the last to fit; Tenzin, who is light, comes after the limit is already broken.',
      rows: {
        queue: [
          [5, 'Arjun', 250, 1],
          [3, 'Tenzin', 90, 5],
          [1, 'Pema', 350, 2],
          [2, 'Meera', 220, 3],
          [4, 'Karma', 270, 4],
        ],
      },
    },
    {
      id: 'exactly-full',
      name: 'Exactly 1000 kg',
      why: 'The first three reach exactly 1000 kg; “at most 1000” means the third person still boards.',
      rows: {
        queue: [
          [1, 'Dorje', 400, 1],
          [2, 'Lhamo', 350, 2],
          [3, 'Sonam', 250, 3],
          [4, 'Yangchen', 10, 4],
        ],
      },
    },
    {
      id: 'empty',
      name: 'Nobody waiting',
      why: 'With an empty queue nobody boards, so there is no last person and the answer is empty.',
      rows: { queue: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['person_name'],
      rows: [['Meera']],
    },
    'exactly-full': {
      columns: ['person_name'],
      rows: [['Sonam']],
    },
    empty: {
      columns: ['person_name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the name of the chosen person.',
      why: 'The question asks only for the name.',
      how: 'One row at most, because of LIMIT 1 below.',
      alternatives: 'Returning turn and running total as well would help to check the answer.',
      tradeoff: 'Only the name was asked for.',
      when: 'Top-1 answers that show a label.',
    },
    {
      line: 2,
      what: 'Reads every person in the queue, calling the table `q`.',
      why: 'Each person is tested: would the bus still be within the limit after they board?',
      how: 'Five people in the sample.',
      alternatives: 'A window over the queue computes all running totals at once.',
      tradeoff: 'The subquery shows the meaning of a running total directly.',
      when: 'Per-row tests that depend on earlier rows.',
    },
    {
      line: 3,
      what: 'Keeps a person if the total weight of everyone up to and including their turn is at most 1000.',
      why: 'That total is the load on the bus right after this person boards.',
      how: 'For Meera (turn 3): 250 + 350 + 220 = 820. For Karma (turn 4): 1090, so Karma and everyone after are out.',
      alternatives: '`sum(weight) over (order by turn)` in a subquery.',
      tradeoff: 'Correlated subquery: O(n²) but easy to trace; window: O(n log n).',
      when: 'Running totals, cumulative budgets, capacity limits.',
    },
    {
      line: 4,
      what: 'Puts the latest boarding turn first.',
      why: 'Among everyone who fits, the last to board has the highest turn.',
      how: 'Turns are unique, so there are no ties.',
      alternatives: 'Selecting the max turn and joining back is the two-step version.',
      tradeoff: 'ORDER BY … LIMIT 1 keeps it in one query.',
      when: 'Picking the last or first row of a filtered set.',
    },
    {
      line: 5,
      what: 'Keeps that one row and ends the statement.',
      why: 'The question asks for one person.',
      how: 'With an empty queue nothing passes and nothing is returned.',
      alternatives: '`fetch first 1 row only`, the standard spelling.',
      tradeoff: 'LIMIT is shorter and works in PostgreSQL and MySQL.',
      when: 'Top-1 answers after a sort.',
    },
  ],
  alternatives: [
    {
      name: 'Running total with a window function',
      sql: `select person_name
from (
  select person_name, turn, sum(weight) over (order by turn) as load
  from queue
) boarding
where load <= 1000
order by turn desc
limit 1;`,
      verdict: 'equivalent',
      explanation: 'The window computes every running total in one sorted pass; the outer query keeps those within the limit and takes the last.',
      readability: 'Clear once windows are known.',
      performance: 'One sort instead of a subquery per person.',
      prefer: 'This on long queues. Odyssey’s trace cannot draw windows, so the reference uses a subquery.',
    },
    {
      name: 'Ordering by person_id',
      sql: `select q.person_name
from queue q
where (select sum(x.weight) from queue x where x.person_id <= q.person_id) <= 1000
order by q.person_id desc
limit 1;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Ticket numbers are not boarding order; summing by person_id adds up the wrong people.',
      readability: 'Looks the same.',
      performance: 'Same.',
      prefer: 'The reference: boarding order is turn.',
    },
  ],
  debugging: [
    {
      name: 'Testing each person’s own weight',
      sql: `select q.person_name
from queue q
where q.weight <= 1000
order by q.turn desc
limit 1;`,
      errorPattern: null,
      differsOn: ['sample', 'exactly-full'],
      what: 'No error; the last person in the queue is returned, whatever the load.',
      where: '`q.weight <= 1000` tests one person’s weight, not the bus load.',
      why: 'The limit is on the running total, not on each person.',
      diagnose: 'Work out the bus load at the returned person’s turn.',
      fix: 'Compare the sum of weights up to their turn with 1000.',
      prevent: 'Ask whether a limit applies to one row or to an accumulation.',
    },
    {
      name: 'Running total with < instead of <=',
      sql: `select q.person_name
from queue q
where (select sum(x.weight) from queue x where x.turn < q.turn) <= 1000
order by q.turn desc
limit 1;`,
      errorPattern: null,
      differsOn: ['sample', 'exactly-full'],
      what: 'No error; one person too many boards.',
      where: '`x.turn < q.turn` leaves this person’s own weight out.',
      why: 'The total measures the load before they board, so someone who would break the limit still passes — and the first person gets a NULL total and is dropped.',
      diagnose: 'Add the returned person’s weight to the total: it goes over 1000.',
      fix: 'Use `x.turn <= q.turn`.',
      prevent: 'A running total includes the current row unless the question says otherwise.',
    },
  ],
  experiments: [
    {
      name: 'Karma travels lighter',
      hypothesis: 'If Karma’s luggage drops to 180 kg, the load at turn 4 is exactly 1000 and Karma is the last to fit.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update queue set weight = 180 where person_id = 4'],
      why: '250 + 350 + 220 + 180 = 1000, which is still within the limit; Tenzin (turn 5) would make 1090.',
      conclusion: 'The boundary value 1000 is allowed.',
      changesResult: true,
    },
    {
      name: 'Show the running load',
      hypothesis: 'Printing the load after each turn shows where the limit is crossed.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select q.turn, q.person_name,
       (select sum(x.weight) from queue x where x.turn <= q.turn) as load
from queue q
order by q.turn;`,
      why: 'The loads are 250, 600, 820, 1090, 1180: the last value within 1000 is at turn 3, Meera.',
      conclusion: 'A running total only grows when weights are positive, so the first crossing ends the boarding.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A mountain shuttle bus carries at most 1000 kg. Passengers board in their turn order, and the driver needs to know who boards last.',
    statement: 'People board in turn order. Return the person_name of the last person who can board without the total weight on the bus going over 1000.',
    objective: 'Compute a running total and find the last row within a limit.',
    assumptions: ['Turns run from 1 with no gaps.', 'The first person always fits in the datasets shown.'],
    intuition: 'Add up weights in boarding order; the last person whose running total is still at most 1000 is the answer.',
    construction: ['For each person, sum the weights of turns up to theirs.', 'Keep those with a total of at most 1000.', 'Take the highest turn.'],
    processing: 'FROM queue q → WHERE runs the running-sum subquery per row and keeps totals ≤ 1000 → ORDER BY turn DESC → LIMIT 1 → SELECT name.',
    complexity: 'The subquery sums up to n rows for each of n people: O(n²). The window version is O(n log n).',
    mistakes: ['Ordering by person_id instead of turn.', 'Testing one person’s weight instead of the running total.', 'Leaving the current person out of the total.'],
    hints: ['What is the load after the third person boards?', 'Which column says the boarding order?', 'Is exactly 1000 allowed?'],
    edgeCases: ['A load of exactly 1000 is allowed.', 'A light person after the limit cannot board.', 'Empty queue: empty answer.'],
    postgresNotes: ['Running totals with SUM(…) OVER (ORDER BY …) work in PostgreSQL and MySQL 8.'],
    practice: 'Return how many people board and the final load on the bus.',
  },
};
