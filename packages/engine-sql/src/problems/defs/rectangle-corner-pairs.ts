import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select a.id as p1, b.id as p2,
       abs(a.x_value - b.x_value) * abs(a.y_value - b.y_value) as area
from points a
join points b on a.id < b.id
where a.x_value <> b.x_value
  and a.y_value <> b.y_value
order by area desc, a.id, b.id;`;

export const rectangleCornerPairs: SqlProblemDef = {
  id: 'rectangle-corner-pairs',
  title: 'Point pairs that span a rectangle, by area',
  catalogueIds: ['lc1459'],
  interpreted: false,
  area: 12,
  concepts: [
    'a self-join that pairs each two rows once with a.id < b.id',
    'ABS for a width and height that do not depend on order',
    'excluding zero-area pairs in WHERE',
    'a three-key ORDER BY for ties',
  ],
  tables: [
    {
      name: 'points',
      meaning: 'Survey pegs on a grid laid over a building plot, in metres from the south-west corner.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Peg number.' },
        { name: 'x_value', type: 'integer', meaning: 'Metres east of the plot corner.' },
        { name: 'y_value', type: 'integer', meaning: 'Metres north of the plot corner.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Four pegs: pegs 1 and 4 share an x value and cannot make a rectangle; the other five pairs all can, and three of them tie on area 12, so p1 and then p2 decide their order.',
      rows: {
        points: [
          [1, 2, 3],
          [2, 6, 6],
          [3, 8, 1],
          [4, 2, 9],
        ],
      },
    },
    {
      id: 'ties-and-shared-lines',
      name: 'Ties, shared lines and a repeated position',
      why: 'Pegs 11 to 14 are the corners of one 3 × 3 square, so both diagonals tie on area 9 and are ordered by p1. Peg 15 sits on the same spot as peg 11, which must not count as a rectangle with it, though it does span the square with peg 14, making a three-way tie.',
      rows: {
        points: [
          [11, 0, 0],
          [12, 3, 0],
          [13, 0, 3],
          [14, 3, 3],
          [15, 0, 0],
        ],
      },
    },
    {
      id: 'all-on-a-line',
      name: 'All pegs on one line',
      why: 'Every peg has the same y value, so every pair has zero height and the answer is empty.',
      rows: {
        points: [
          [21, 1, 5],
          [22, 4, 5],
          [23, 9, 5],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['p1', 'p2', 'area'],
      rows: [[3, 4, 48], [1, 2, 12], [1, 3, 12], [2, 4, 12], [2, 3, 10]],
    },
    'ties-and-shared-lines': {
      columns: ['p1', 'p2', 'area'],
      rows: [[11, 14, 9], [12, 13, 9], [14, 15, 9]],
    },
    'all-on-a-line': {
      columns: ['p1', 'p2', 'area'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the two peg numbers of a pair as p1 and p2.',
      why: 'Each rectangle is named by the two opposite corners that define it.',
      how: 'The pair of pegs 1 and 2 comes out as p1 = 1, p2 = 2, never the other way round.',
      alternatives: 'least(a.id, b.id) and greatest(a.id, b.id) would order the ids if the join did not already do it.',
      tradeoff: 'Since the join keeps a.id < b.id, a.id is always the smaller one.',
      when: 'Reporting unordered pairs.',
    },
    {
      line: 2,
      what: 'Computes the area as width times height.',
      why: 'Two opposite corners fix a rectangle whose sides are the differences in x and in y.',
      how: 'Pegs 1 (2, 3) and 2 (6, 6): |2 − 6| × |3 − 6| = 4 × 3 = 12.',
      alternatives: 'Without ABS the sign depends on which corner is left or lower; squaring and rooting would be clumsy.',
      tradeoff: 'ABS gives a positive length whatever the order of the two points.',
      when: 'Distances and lengths from coordinates.',
    },
    {
      line: 3,
      what: 'Reads the pegs once as the first corner, `a`.',
      why: 'A pair needs two pegs, so the table is read twice under two names.',
      how: 'Four pegs in the sample, read here as the first corner of each pair.',
      alternatives: 'A CROSS JOIN with the condition moved to WHERE is the same thing.',
      tradeoff: 'Aliases a and b keep the two copies apart.',
      when: 'Comparing rows of one table with each other.',
    },
    {
      line: 4,
      what: 'Pairs each peg with every peg that has a bigger number.',
      why: 'Each pair must appear once, with the smaller id first, and a peg must not pair with itself.',
      how: 'Four pegs give 4 × 3 / 2 = 6 pairs: (1,2), (1,3), (1,4), (2,3), (2,4), (3,4).',
      alternatives: 'a.id <> b.id would list every pair twice, once in each order.',
      tradeoff: '< halves the work and the output at once.',
      when: 'Self-joins over unordered pairs.',
    },
    {
      line: 5,
      what: 'Drops pairs that lie on the same vertical line.',
      why: 'If both pegs have the same x the width is 0 and there is no rectangle.',
      how: 'Pegs 1 (2, 3) and 4 (2, 9) share x = 2, so their pair is removed.',
      alternatives: 'Filtering on the computed area being greater than 0 does both checks in one.',
      tradeoff: 'Two plain comparisons say exactly what is excluded and can use the raw columns.',
      when: 'Excluding degenerate shapes.',
    },
    {
      line: 6,
      what: 'And drops pairs on the same horizontal line.',
      why: 'If both pegs have the same y the height is 0 and there is no rectangle.',
      how: 'In the line case every peg has y = 5, so every pair is removed and nothing is left.',
      alternatives: 'Moving both checks into the ON clause gives the same pairs.',
      tradeoff: 'Keeping them in WHERE separates “how to pair” from “which pairs count”.',
      when: 'The second half of a zero-area test.',
    },
    {
      line: 7,
      what: 'Sorts by area, largest first, then by p1 and p2, and ends the statement.',
      why: 'The question asks for area descending and breaks ties by p1 then p2.',
      how: 'In the sample three pairs have area 12: (1, 2), (1, 3) and (2, 4); p1 and then p2 put them in that order.',
      alternatives: 'order by area desc, p1, p2 using the output names also works in PostgreSQL.',
      tradeoff: 'Naming the table columns avoids any doubt between an output name and a table alias.',
      when: 'Ranked lists that need a fully stable order.',
    },
  ],
  alternatives: [
    {
      name: 'Conditions in the ON clause',
      sql: `select a.id as p1, b.id as p2,
       abs(a.x_value - b.x_value) * abs(a.y_value - b.y_value) as area
from points a
join points b on a.id < b.id and a.x_value <> b.x_value and a.y_value <> b.y_value
order by area desc, a.id, b.id;`,
      verdict: 'equivalent',
      explanation: 'For an inner join, a condition in ON and the same condition in WHERE keep the same rows.',
      readability: 'All pair rules in one place.',
      performance: 'The same plan.',
      prefer: 'Either; WHERE separates pairing from filtering.',
    },
    {
      name: 'Pairs in both orders',
      sql: `select a.id as p1, b.id as p2,
       abs(a.x_value - b.x_value) * abs(a.y_value - b.y_value) as area
from points a
join points b on a.id <> b.id
where a.x_value <> b.x_value
  and a.y_value <> b.y_value
order by area desc, a.id, b.id;`,
      verdict: 'differs',
      differsOn: ['sample', 'ties-and-shared-lines'],
      explanation: 'Every rectangle appears twice, once as (1, 2) and once as (2, 1).',
      readability: 'Looks reasonable.',
      performance: 'Twice the pairs.',
      prefer: 'The reference: each rectangle once with p1 < p2.',
    },
  ],
  debugging: [
    {
      name: 'Filtering on the alias in WHERE',
      sql: `select a.id as p1, b.id as p2,
       abs(a.x_value - b.x_value) * abs(a.y_value - b.y_value) as area
from points a
join points b on a.id < b.id
where area > 0
order by area desc, a.id, b.id;`,
      errorPattern: 'column "area" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`where area > 0`.',
      why: 'WHERE runs before SELECT, so the alias area has not been made yet.',
      diagnose: 'The error says column "area" does not exist although it is in the SELECT list.',
      fix: 'Test the columns directly, or repeat the expression in WHERE.',
      prevent: 'Only ORDER BY can use SELECT aliases; WHERE, GROUP BY expressions and HAVING cannot rely on them.',
    },
    {
      name: 'Area without ABS',
      sql: `select a.id as p1, b.id as p2,
       (a.x_value - b.x_value) * (a.y_value - b.y_value) as area
from points a
join points b on a.id < b.id
where a.x_value <> b.x_value
  and a.y_value <> b.y_value
order by area desc, a.id, b.id;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-shared-lines'],
      what: 'No error; some areas come out negative and the ranking is wrong.',
      where: 'The area expression.',
      why: 'When one point is further right but lower than the other, one difference is negative and the product is negative.',
      diagnose: 'Look for negative areas in the result.',
      fix: 'Wrap each difference in ABS.',
      prevent: 'Lengths from coordinates must be absolute values.',
    },
  ],
  experiments: [
    {
      name: 'Move peg 4 off peg 1’s line',
      hypothesis: 'Moving peg 4 to x = 5 makes the pair (1, 4) a rectangle.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update points set x_value = 5 where id = 4'],
      why: 'Pegs 1 and 4 no longer share x, so their pair passes WHERE, and the other areas with peg 4 change too.',
      conclusion: 'A shared x or y is the only thing that rules a pair out.',
      changesResult: true,
    },
    {
      name: 'Smallest first',
      hypothesis: 'Sorting by area ascending reverses the ranking.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select a.id as p1, b.id as p2,
       abs(a.x_value - b.x_value) * abs(a.y_value - b.y_value) as area
from points a
join points b on a.id < b.id
where a.x_value <> b.x_value
  and a.y_value <> b.y_value
order by area, a.id, b.id;`,
      why: 'The same rows come back, but the order is part of this answer.',
      conclusion: 'When order matters, the direction of each sort key is part of the result.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A surveyor has pegged points on a building plot and wants every pair of pegs that could be opposite corners of a rectangular foundation, largest first.',
    statement: 'For every pair of points that differ in both x and y, return p1 (the smaller id), p2 (the larger id) and area, the area of the axis-aligned rectangle they span. Order by area descending, then p1, then p2.',
    objective: 'Pair rows of one table exactly once with a self-join and compute a value from both rows.',
    assumptions: ['Each pair appears once with p1 < p2.', 'Rectangles are aligned with the axes; two points on the same spot have zero area.'],
    intuition: 'Any two points that differ in both x and y are the diagonal of exactly one axis-aligned rectangle; its width and height are the differences in x and y.',
    construction: [
      'Join points to itself with a.id < b.id.',
      'Remove pairs that share x or share y.',
      'Compute |Δx| × |Δy| as area.',
      'Order by area descending, then the two ids.',
    ],
    processing: 'FROM points a JOIN points b ON a.id < b.id → WHERE x and y differ → SELECT ids and area → ORDER BY area DESC, p1, p2.',
    complexity: 'n(n − 1)/2 pairs: O(n²), which is unavoidable when every pair is a candidate.',
    mistakes: ['Joining on <>, which lists each pair twice.', 'Forgetting ABS.', 'Using the area alias in WHERE.', 'Not excluding pairs on a shared line.'],
    hints: ['How many times does the pair (1, 2) appear if you join on a.id <> b.id?', 'What is the area of two points with the same x?'],
    edgeCases: ['Two points on the same position.', 'Ties on area, broken by p1 then p2.', 'All points on a line: empty.'],
    postgresNotes: ['Both MySQL and PostgreSQL reject a SELECT alias in WHERE; both accept it in ORDER BY.'],
    practice: 'Return only the largest rectangle, and all pairs tied for it.',
  },
};
