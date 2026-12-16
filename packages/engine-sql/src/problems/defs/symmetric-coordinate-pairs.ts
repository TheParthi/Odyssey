import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct c.x, c.y
from coordinates c
where c.x <= c.y
  and (select count(*) from coordinates m where m.x = c.y and m.y = c.x)
      >= case when c.x = c.y then 2 else 1 end
order by c.x, c.y;`;

export const symmetricCoordinatePairs: SqlProblemDef = {
  id: 'symmetric-coordinate-pairs',
  title: 'Symmetric coordinate pairs',
  catalogueIds: ['lc2978'],
  interpreted: false,
  area: 11,
  concepts: ['correlated subquery that counts mirror rows', 'a row must not pair with itself', 'DISTINCT over duplicate rows', 'keeping one orientation with x <= y'],
  tables: [
    {
      name: 'coordinates',
      meaning: 'Grid points a drawing robot was told to visit, logged one row per instruction; the same point can be logged more than once and the table has no key.',
      columns: [
        { name: 'x', type: 'integer', meaning: 'The point’s horizontal grid position.' },
        { name: 'y', type: 'integer', meaning: 'The point’s vertical grid position.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: '(3, 7) and (1, 8) have mirrored rows, (5, 5) appears twice so it mirrors a different row, while the lone (2, 2) and (4, 9) have no partner; the answer is (1, 8), (3, 7), (5, 5).',
      rows: {
        coordinates: [
          [3, 7], [7, 3], [5, 5], [5, 5], [4, 9], [2, 2], [8, 1], [1, 8], [1, 8],
        ],
      },
    },
    {
      id: 'duplicates-and-diagonals',
      name: 'Duplicates, a triple diagonal and a lone diagonal',
      why: '(6, 10) is logged twice but listed once, (4, 4) three times counts, (15, 15) alone does not, (20, 3) twice has no mirror, and (0, 9) / (11, 12) are listed in their x <= y orientation.',
      rows: {
        coordinates: [
          [6, 10], [6, 10], [10, 6], [4, 4], [4, 4], [4, 4], [12, 11], [11, 12], [15, 15], [20, 3], [20, 3], [9, 0], [0, 9],
        ],
      },
    },
    {
      id: 'no-mirrors',
      name: 'Nothing is mirrored',
      why: 'No point has its swapped twin and the diagonal (7, 7) appears only once, so no pair is symmetric and the answer is empty.',
      rows: {
        coordinates: [
          [2, 5], [5, 3], [7, 7], [9, 1], [9, 1],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['x', 'y'],
      rows: [[1, 8], [3, 7], [5, 5]],
    },
    'duplicates-and-diagonals': {
      columns: ['x', 'y'],
      rows: [[0, 9], [4, 4], [6, 10], [11, 12]],
    },
    'no-mirrors': {
      columns: ['x', 'y'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying point once, as x and y.',
      why: 'Points can be logged several times, and the question wants each symmetric point listed only once.',
      how: '(1, 8) is logged twice in the sample and both rows qualify; DISTINCT keeps one.',
      alternatives: 'group by c.x, c.y with no aggregate removes duplicates the same way.',
      tradeoff: 'DISTINCT says “unique rows” directly; GROUP BY is handy when a count is also wanted.',
      when: 'Removing duplicate output rows produced by duplicate input rows.',
    },
    {
      line: 2,
      what: 'Reads every logged point, calling the table c.',
      why: 'Each row is a candidate; the WHERE clause decides whether it has a mirror.',
      how: 'The sample has nine rows, two of them identical (1, 8).',
      alternatives: 'A self-join of coordinates with itself pairs rows directly, but needs a row identity the table lacks.',
      tradeoff: 'Counting mirrors in a subquery avoids inventing row ids.',
      when: 'Checking a property of each row against the rest of the table.',
    },
    {
      line: 3,
      what: 'Keeps only points with x not greater than y.',
      why: 'A symmetric pair is reported once, in the orientation with the smaller x first.',
      how: '(7, 3) and (8, 1) are dropped here; their partners (3, 7) and (1, 8) stay.',
      alternatives: 'Using least(x, y) and greatest(x, y) in the SELECT would also fold the two orientations together.',
      tradeoff: 'Filtering early is simpler and halves the rows the subquery must check.',
      when: 'Reporting unordered pairs once.',
    },
    {
      line: 4,
      what: 'Counts the rows that are this point’s mirror image: x and y swapped.',
      why: 'Symmetry means some row has x2 = y1 and y2 = x1.',
      how: 'For (3, 7) it counts rows equal to (7, 3): one. For (5, 5) it counts rows equal to (5, 5): two, including itself.',
      alternatives: 'exists (select 1 … ) would answer yes or no, but cannot tell a lone diagonal point from a duplicated one.',
      tradeoff: 'A count costs a little more than EXISTS but handles the diagonal case.',
      when: 'When how many matches exist matters, not just whether one does.',
    },
    {
      line: 5,
      what: 'Requires two mirror rows for a diagonal point and one for any other point.',
      why: 'A point with x = y is its own mirror, so it needs a second, different row; a single row may not pair with itself.',
      how: '(5, 5) counts 2 ≥ 2 and stays; the lone (2, 2) counts 1 < 2 and is dropped; (3, 7) needs only 1.',
      alternatives: 'Splitting into two OR branches, one for x < y with count ≥ 1 and one for x = y with count ≥ 2, says the same.',
      tradeoff: 'A CASE keeps one condition; two branches read more like the rule in words.',
      when: 'Self-matching rules where an item must not count as its own partner.',
    },
    {
      line: 6,
      what: 'Sorts by x and then y, and ends the statement.',
      why: 'The question asks for ascending x, then y, and DISTINCT makes each (x, y) unique, so the order is deterministic.',
      how: 'The sample answer comes out as (1, 8), (3, 7), (5, 5).',
      alternatives: 'order by 1, 2 is the positional shorthand.',
      tradeoff: 'Named columns survive changes to the select list.',
      when: 'Coordinate lists read left to right.',
    },
  ],
  alternatives: [
    {
      name: 'Numbered rows and a self-join',
      sql: `with p as (
  select row_number() over () as id, x, y
  from coordinates
)
select distinct p1.x, p1.y
from p p1
join p p2 on p1.x = p2.y and p1.y = p2.x and p1.id <> p2.id
where p1.x <= p1.y
order by p1.x, p1.y;`,
      verdict: 'equivalent',
      explanation: 'ROW_NUMBER gives each logged row an identity, so the join can match a row with a different row that mirrors it, never with itself.',
      readability: 'Shows the pairing directly; needs a CTE and a window function.',
      performance: 'A self-join on two columns; fine for small tables, heavier than a count with an index.',
      prefer: 'When the pairs themselves are needed; the counting form for a drawable single SELECT.',
    },
    {
      name: 'Self-join without a row identity',
      sql: `select distinct a.x, a.y
from coordinates a
join coordinates b on b.x = a.y and b.y = a.x
where a.x <= a.y
order by a.x, a.y;`,
      verdict: 'differs',
      differsOn: ['sample', 'duplicates-and-diagonals', 'no-mirrors'],
      explanation: 'A diagonal point like (2, 2) joins with its own row, so a lone diagonal point is wrongly reported as symmetric.',
      readability: 'Short and almost right.',
      performance: 'A plain self-join.',
      prefer: 'The reference: a point needs a partner other than itself.',
    },
  ],
  debugging: [
    {
      name: 'Both orientations reported',
      sql: `select distinct c.x, c.y
from coordinates c
where (select count(*) from coordinates m where m.x = c.y and m.y = c.x)
      >= case when c.x = c.y then 2 else 1 end
order by c.x, c.y;`,
      errorPattern: null,
      differsOn: ['sample', 'duplicates-and-diagonals'],
      what: 'No error; every symmetric pair appears twice, as (3, 7) and (7, 3).',
      where: 'The missing `c.x <= c.y` condition.',
      why: 'Both rows of a pair pass the mirror test, so both orientations survive.',
      diagnose: 'Look for rows where x > y in the output.',
      fix: 'Add `c.x <= c.y` to the WHERE clause.',
      prevent: 'When reporting unordered pairs, pick one canonical orientation.',
    },
    {
      name: 'Upper-case column names in quotes',
      sql: `select distinct c."X", c."Y"
from coordinates c
where c."X" <= c."Y"
order by 1, 2;`,
      errorPattern: 'column c\\.X does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`c."X"`.',
      why: 'PostgreSQL folds unquoted names to lower case when the table is created, so the column is x; a quoted "X" asks for a different, upper-case name.',
      diagnose: 'An error that column c.X does not exist.',
      fix: 'Write c.x without quotes.',
      prevent: 'Quote a name only if it was created quoted.',
    },
  ],
  experiments: [
    {
      name: 'A second (2, 2) is logged',
      hypothesis: 'Adding another (2, 2) gives the lone diagonal point a partner, so it joins the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into coordinates (x, y) values (2, 2)'],
      why: 'The mirror count for (2, 2) rises from 1 to 2, meeting the diagonal requirement.',
      conclusion: 'A diagonal point needs two rows, because one row cannot be its own partner.',
      changesResult: true,
    },
    {
      name: 'Drop DISTINCT',
      hypothesis: 'Without DISTINCT, (1, 8) and (5, 5) appear twice, because each is logged twice.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select c.x, c.y
from coordinates c
where c.x <= c.y
  and (select count(*) from coordinates m where m.x = c.y and m.y = c.x)
      >= case when c.x = c.y then 2 else 1 end
order by c.x, c.y;`,
      why: 'Every qualifying row is returned, and duplicate rows qualify together.',
      conclusion: 'DISTINCT is what turns qualifying rows into unique points.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A drawing robot logs every grid point it is told to visit. An artist wants the points that have a mirror image across the diagonal line y = x, to plan a symmetric pattern.',
    statement: 'Two rows (x1, y1) and (x2, y2) are symmetric when x1 = y2 and x2 = y1. Return the distinct points x, y that are symmetric with some other row and have x <= y, ordered by x and then y.',
    objective: 'Test each row against the rest of the table with a correlated count, making sure a row never counts as its own partner.',
    assumptions: ['A point on the diagonal (x = y) needs a second, separate row to be symmetric; the doocs page’s example and solution (which excludes pairing a row with itself) confirm this.', 'Duplicate rows are separate rows: two copies of (5, 5) make each other symmetric.'],
    intuition: 'For each point, count the rows that equal it with x and y swapped. Off the diagonal one such row is enough; on the diagonal the point itself is one of them, so it needs two.',
    construction: ['Read coordinates as c and keep c.x <= c.y.', 'Count rows m with m.x = c.y and m.y = c.x.', 'Require that count to be at least 2 when x = y, else at least 1.', 'Remove duplicates with DISTINCT and order by x, y.'],
    processing: 'FROM coordinates → WHERE x <= y and the mirror count passes (subquery per row) → SELECT DISTINCT → ORDER BY x, y.',
    complexity: 'The subquery runs per row: O(n²) without an index, O(n log n) with an index on (x, y).',
    mistakes: ['Letting a diagonal row pair with itself.', 'Reporting both orientations of a pair.', 'Forgetting DISTINCT when points are logged twice.'],
    hints: ['What is the mirror of (3, 7)? Of (5, 5)?', 'How many rows equal to (5, 5) must exist for it to be symmetric?', 'Which orientation of a pair should be printed?'],
    edgeCases: ['A lone diagonal point: not symmetric.', 'A diagonal point logged two or more times: symmetric.', 'A point logged twice with one mirror: listed once.', 'No mirrors: empty.'],
    postgresNotes: ['PostgreSQL folds unquoted names to lower case, so X and Y become x and y; writing "X" in quotes asks for a different column. Output column names with capitals would need double quotes.'],
    practice: 'Also return how many logged rows mirror each point.',
  },
};
