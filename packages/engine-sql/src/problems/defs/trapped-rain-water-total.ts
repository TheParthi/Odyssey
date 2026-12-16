import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select sum(least(
         (select max(l.height) from heights l where l.id <= h.id),
         (select max(r.height) from heights r where r.id >= h.id)
       ) - h.height) as total_trapped_water
from heights h;`;

export const trappedRainWaterTotal: SqlProblemDef = {
  id: 'trapped-rain-water-total',
  title: 'Total rainwater trapped between bars',
  catalogueIds: ['lc3061'],
  interpreted: false,
  area: 14,
  concepts: ['correlated subqueries as running maxima', 'LEAST of two values', 'SUM over every row without GROUP BY', 'an aggregate over an empty table returns NULL', 'MAX() OVER as the window version'],
  tables: [
    {
      name: 'heights',
      meaning: 'A cross-section of a stepped rooftop garden: one row per 1-metre-wide wall segment, read from left to right.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Position of the segment, counting from 1 on the left with no gaps.' },
        { name: 'height', type: 'integer', meaning: 'Height of the segment, in units; 0 is ground level.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Heights 2 0 3 1 0 4 1 2: water fills the dips between the 2, the 3, the 4 and the final 2, holding 2 + 2 + 3 + 1 = 8 units.',
      rows: {
        heights: [
          [1, 2],
          [2, 0],
          [3, 3],
          [4, 1],
          [5, 0],
          [6, 4],
          [7, 1],
          [8, 2],
        ],
      },
    },
    {
      id: 'equal-walls-flat-floor',
      name: 'Equal walls and a flat floor',
      why: 'Heights 3 1 1 3 0 2: two equal walls of 3 hold 2 units over each of the two 1s, and the 0 between the 3 and the 2 holds 2, for 6 in total.',
      rows: {
        heights: [
          [1, 3],
          [2, 1],
          [3, 1],
          [4, 3],
          [5, 0],
          [6, 2],
        ],
      },
    },
    {
      id: 'mountain',
      name: 'A single peak',
      why: 'Heights rise to a peak and fall away (1 3 5 4 2), so every drop of water runs off and the total is 0, not NULL.',
      rows: {
        heights: [
          [1, 1],
          [2, 3],
          [3, 5],
          [4, 4],
          [5, 2],
        ],
      },
    },
    {
      id: 'no-bars',
      name: 'No segments',
      why: 'With an empty table SUM has nothing to add, so the single result row holds NULL rather than 0.',
      rows: { heights: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['total_trapped_water'],
      rows: [[8]],
    },
    'equal-walls-flat-floor': {
      columns: ['total_trapped_water'],
      rows: [[6]],
    },
    mountain: {
      columns: ['total_trapped_water'],
      rows: [[0]],
    },
    'no-bars': {
      columns: ['total_trapped_water'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Adds up, over every segment, the water standing on top of it; the expression continues below.',
      why: 'The total trapped water is the sum of the water held above each 1-unit-wide segment.',
      how: 'In the sample the per-segment amounts are 0, 2, 0, 2, 3, 0, 1, 0, which sum to 8.',
      alternatives: 'A window version computes the two maxima with MAX() OVER in a CTE and sums outside it.',
      tradeoff: 'Correlated subqueries keep one drawable SELECT but rescan the table for every segment.',
      when: 'Totals of a per-row quantity that depends on other rows.',
    },
    {
      line: 2,
      what: 'Finds the tallest segment from the left edge up to and including this one.',
      why: 'Water above a segment can rise no higher than the best wall on its left.',
      how: 'For segment 5 (height 0) the heights at ids 1 to 5 are 2, 0, 3, 1, 0, so the left maximum is 3.',
      alternatives: 'max(height) over (order by id) gives the same running maximum in a single pass.',
      tradeoff: 'Including the segment itself means the result is never below its own height, so no negative water.',
      when: 'Running maxima or minima when window functions are not available.',
    },
    {
      line: 3,
      what: 'Finds the tallest segment from this one to the right edge, inclusive.',
      why: 'Water also needs a wall on the right, and the lower of the two walls sets the level.',
      how: 'For segment 5 the heights at ids 5 to 8 are 0, 4, 1, 2, so the right maximum is 4.',
      alternatives: 'max(height) over (order by id desc) computes the right-hand running maximum.',
      tradeoff: 'Each subquery reads up to the whole table, which is fine for a few dozen rows.',
      when: 'Looking in both directions from every row of an ordered sequence.',
    },
    {
      line: 4,
      what: 'Takes the lower wall, subtracts the segment’s own height, and names the total.',
      why: 'The water level is the lower of the two walls; what sits above the segment is that level minus its height.',
      how: 'Segment 5: least(3, 4) − 0 = 3 units; segment 6: least(4, 4) − 4 = 0.',
      alternatives: 'A CASE comparing the two maxima would do what least() does, at greater length.',
      tradeoff: 'least() is concise and, being in both MySQL and PostgreSQL, easy to port.',
      when: 'Choosing the smaller of two computed values.',
    },
    {
      line: 5,
      what: 'Reads every segment as h; with no GROUP BY the whole table forms one group.',
      why: 'One total is wanted, so every segment contributes to a single sum.',
      how: 'Eight segments in the sample give one row holding 8.',
      alternatives: 'Adding GROUP BY would split the total into pieces, which is not what is asked.',
      tradeoff: 'An aggregate without GROUP BY always returns exactly one row, even for an empty table.',
      when: 'Grand totals over a whole table.',
    },
  ],
  alternatives: [
    {
      name: 'Running maxima with window functions',
      sql: `with walls as (
  select height,
         max(height) over (order by id) as left_max,
         max(height) over (order by id desc) as right_max
  from heights
)
select sum(least(left_max, right_max) - height) as total_trapped_water
from walls;`,
      verdict: 'equivalent',
      explanation: 'MAX() OVER (ORDER BY id) is a running maximum from the left, and the DESC version from the right; the sum is the same.',
      readability: 'Names the two walls explicitly, which many find clearer.',
      performance: 'Two sorts instead of a subquery per row: O(n log n) rather than O(n²).',
      prefer: 'This on real data; the reference while learning, since each maximum can be checked by hand.',
    },
    {
      name: 'Report 0 instead of NULL for no segments',
      sql: `select coalesce(sum(least(
         (select max(l.height) from heights l where l.id <= h.id),
         (select max(r.height) from heights r where r.id >= h.id)
       ) - h.height), 0) as total_trapped_water
from heights h;`,
      verdict: 'differs',
      differsOn: ['no-bars'],
      explanation: 'coalesce turns the empty table’s NULL into 0; on every non-empty table the two agree.',
      readability: 'One wrapper that states “no segments means no water”.',
      performance: 'Identical.',
      prefer: 'Either is defensible; the reference keeps SUM’s plain behaviour, NULL for nothing to add.',
    },
  ],
  debugging: [
    {
      name: 'Higher wall instead of lower wall',
      sql: `select sum(greatest(
         (select max(l.height) from heights l where l.id <= h.id),
         (select max(r.height) from heights r where r.id >= h.id)
       ) - h.height) as total_trapped_water
from heights h;`,
      errorPattern: null,
      differsOn: ['sample', 'equal-walls-flat-floor', 'mountain'],
      what: 'No error, but the totals are far too large, and even the mountain seems to hold water.',
      where: 'greatest(…) picks the taller wall.',
      why: 'Water spills over the lower wall, so the level is the smaller maximum, not the larger.',
      diagnose: 'Try the mountain case: water on a single peak is impossible, so any positive total is wrong.',
      fix: 'Use least(left maximum, right maximum).',
      prevent: 'Picture one segment: the shorter of its two walls is where water overflows.',
    },
    {
      name: 'Two-argument MIN',
      sql: `select sum(min(
         (select max(l.height) from heights l where l.id <= h.id),
         (select max(r.height) from heights r where r.id >= h.id)
       ) - h.height) as total_trapped_water
from heights h;`,
      errorPattern: 'function min\\(integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'min(…, …) with two arguments.',
      why: 'MIN is an aggregate over rows and takes one argument; the smaller of two values is least().',
      diagnose: 'The error says function min(integer, integer) does not exist.',
      fix: 'Replace min(a, b) with least(a, b).',
      prevent: 'Remember: aggregates (MIN, MAX) work down a column; LEAST and GREATEST work across values.',
    },
  ],
  experiments: [
    {
      name: 'Raise the right-hand wall',
      hypothesis: 'Raising the last segment from 2 to 4 lets water rise higher over segment 7.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update heights set height = 4 where id = 8'],
      why: 'Segment 7 now has walls of 4 on both sides, so it holds 3 units instead of 1, giving 10.',
      conclusion: 'Only segments whose lower wall changed gain water; the rest are unaffected.',
      changesResult: true,
    },
    {
      name: 'Add a ground-level segment at the far right',
      hypothesis: 'A new segment of height 0 at the right edge has no wall beyond it, so it holds nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into heights (id, height) values (9, 0)'],
      why: 'Its right maximum is its own height 0, so least(4, 0) − 0 = 0, and the other segments still see the same walls.',
      conclusion: 'Water needs a wall on both sides; an edge segment can never hold any.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A rooftop garden has a stepped concrete edge. After rain, the builder wants to know how much water pools between the steps, treating each step as 1 metre wide.',
    statement: 'Given segment heights from left to right, return one value, total_trapped_water: the total units of water held between the segments after rain.',
    objective: 'Use correlated subqueries as running maxima and add up a per-row quantity into one total.',
    assumptions: ['ids are consecutive from 1, so id order is the left-to-right order.', 'Each segment is exactly 1 unit wide.', 'An empty table returns one row with NULL, which is what SUM gives.'],
    intuition: 'Above any segment, water rises to the lower of the tallest wall on its left and the tallest wall on its right; anything above that spills away.',
    construction: ['For each segment, find the maximum height at or to its left.', 'Find the maximum height at or to its right.', 'Take the smaller of the two and subtract the segment’s height.', 'Sum over all segments.'],
    processing: 'FROM heights h → for each row run two correlated MAX subqueries → LEAST minus height → SUM over all rows (no GROUP BY, one result row) → SELECT.',
    complexity: 'Each of the n segments rescans the table twice: O(n²). The window version is O(n log n).',
    mistakes: ['Using the higher wall instead of the lower one.', 'Excluding the segment itself from the maxima, which can make water negative or invent water at the edges.', 'Writing min(a, b) instead of least(a, b).'],
    hints: ['What limits the water level above one segment?', 'Why can an edge segment never hold water?', 'Which function returns the smaller of two values?'],
    edgeCases: ['Equal walls on both sides.', 'A single peak: total 0.', 'An empty table: NULL.'],
    postgresNotes: ['LEAST and GREATEST exist in both MySQL and PostgreSQL, but PostgreSQL ignores NULL arguments where MySQL returns NULL.', 'Window functions such as MAX() OVER are available in both databases (MySQL from version 8).'],
    practice: 'Return the water held above each segment as a list (id and water), ordered by id.',
  },
};
