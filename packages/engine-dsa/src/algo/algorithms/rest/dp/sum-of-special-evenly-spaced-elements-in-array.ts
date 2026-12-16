import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly queries: number[][];
}

const MAX_N = 10;
const MAX_Q = 6;
const MAX_GAP = 50_000;
const MOD = 1_000_000_007;

const header = solveNote(
  'answers each query [x, y] with the sum of nums[x], nums[x + y], nums[x + 2y], … modulo 1000000007',
  'nums and queries, a list of [x, y] pairs',
  'A plain function is enough: the array is only read and a list of sums comes back.',
  'Many range-style queries over one fixed array, where some queries are cheap to walk and others need a precomputed table.',
);

function draw(v: Vars, input: In, line: number): Viz {
  const n = input.nums.length;
  const y = typeof v['y'] === 'number' ? v['y'] : -1;
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const suf = Array.isArray(v['suf']) ? (v['suf'] as unknown[]) : null;
  if (suf !== null && line >= 11 && line <= 13 && y >= 1 && Array.isArray(suf[y])) {
    const row = suf[y] as number[];
    const marks: Record<string, number> = {};
    if (i >= 0 && i < n) marks['i'] = i;
    if (i >= 0 && i + y < n) marks['i+y'] = i + y;
    return arrayViz(row, { marks, highlight: Object.values(marks), settled: i >= 0 ? row.flatMap((_, k) => (k > i ? [k] : [])) : [] });
  }
  const marks: Record<string, number> = {};
  if (typeof v['x'] === 'number' && v['x'] < n) marks['x'] = v['x'];
  if (typeof v['j'] === 'number' && v['j'] < n) marks['j'] = v['j'];
  const x = typeof v['x'] === 'number' ? v['x'] : -1;
  const gap = typeof v['gap'] === 'number' ? v['gap'] : 0;
  const picked = x >= 0 && gap > 0 ? input.nums.flatMap((_, k) => (k >= x && (k - x) % gap === 0 ? [k] : [])) : [];
  return arrayViz(input.nums, { marks, highlight: typeof v['j'] === 'number' && v['j'] < n ? [v['j']] : [], settled: picked });
}

function parseQueries(raw: string | undefined, n: number): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('queries', 'Enter at least one query: "x, y" pairs separated by semicolons.');
  const parts = text.split(/[;\n]+/).map((r) => r.trim()).filter((r) => r.length > 0);
  if (parts.length > MAX_Q) return err('queries', `${S(parts.length)} queries is over the limit of ${S(MAX_Q)}.`);
  const out: number[][] = [];
  for (const [k, r] of parts.entries()) {
    const p = intList(r, 'queries', { min: 2, max: 2, lo: 0, hi: MAX_GAP });
    if (!p.ok) return err('queries', `Query ${S(k + 1)}: ${p.errors[0]?.message ?? 'needs two numbers'} Each query is "x, y".`);
    const [x, y] = p.input;
    if ((x ?? 0) >= n) return err('queries', `Query ${S(k + 1)}: start x = ${S(x)} must be below the array length ${S(n)}.`);
    if ((y ?? 0) < 1) return err('queries', `Query ${S(k + 1)}: step y must be at least 1.`);
    out.push(p.input);
  }
  return { ok: true, input: out };
}

export const sumOfSpecialEvenlySpacedElementsInArray = problem<In, number[]>({
  id: 'sum-of-special-evenly-spaced-elements-in-array',
  title: 'Sum Of Special Evenly-Spaced Elements In Array',
  source: restCredit(678, 'Sum Of Special Evenly-Spaced Elements In Array', [
    page('TakeUForward practice page: "Sum Of Special Evenly-Spaced Elements In Array"', 'https://takeuforward.org/practice/dsa/sum-of-special-evenly-spaced-elements-in-array'),
    doocs(1714, 'Sum Of Special Evenly-Spaced Elements In Array'),
    leetcode('sum-of-special-evenly-spaced-elements-in-array', 1714, 'Sum Of Special Evenly-Spaced Elements In Array'),
  ]),
  family: 'dp',
  catalogueIds: ['t0678'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `Whole numbers from 0 to 1000000000, separated by commas. 1 to ${S(MAX_N)} of them.` },
    { name: 'queries', label: 'Queries', hint: `"x, y" pairs separated by semicolons: start index x (from 0, below the length) and step y (1 to ${S(MAX_GAP)}). 1 to ${S(MAX_Q)} queries.` },
  ],
  limits: `1–${S(MAX_N)} numbers, each 0–10^9; 1–${S(MAX_Q)} queries with 0 ≤ x < n and 1 ≤ y ≤ ${S(MAX_GAP)}. (The original allows 5·10^4 numbers and 10^5 queries; small sizes keep every step readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 0, hi: 1_000_000_000 });
    if (!a.ok) return a;
    const q = parseQueries(raw['queries'], a.input.length);
    if (!q.ok) return q;
    return { ok: true, input: { nums: a.input, queries: q.input } };
  },
  oracle({ nums, queries }) {
    return queries.map(([x = 0, y = 1]) => nums.filter((_, k) => k >= x && (k - x) % y === 0).reduce((s, t) => s + t, 0) % MOD);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: draw,
  brute: {
    name: 'Walk each query directly',
    idea: 'For a query [x, y], start at index x and jump y at a time to the end, adding what you land on. A small y makes the walk long (about n / y jumps), so many small-step queries cost O(q · n) in total.',
    watch: ['x', 'gap', 'j', 'total', 'answer'],
    listing: `function solve({ nums, queries }) {
  const MOD = 1000000007;
  const answer = [];
  for (const [x, gap] of queries) {
    let total = 0;
    for (let j = x; j < nums.length; j += gap) {
      total = (total + nums[j]) % MOD;
    }
    answer.push(total);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the modulus, 1000000007.', 'Sums of many values up to 10^9 grow large, so each is reported modulo this prime.', 'A named constant used in each addition.', 'Reducing only at the end is fine for short walks but not for 5·10^4 values in fixed-width ints.', 'Any problem with a stated modulus.'),
      N(3, 'Starts an empty list of answers.', 'One sum is produced per query, in query order.', 'An array that grows with push.', 'Preallocating with queries.length works the same.', 'Collecting per-query results.'),
      N(4, 'Takes each query in turn as its start x and step gap.', 'Every query is answered on its own.', 'Destructures the pair [x, y] into x and gap.', 'Indexing query[0] and query[1] is less readable.', 'Answering an offline list of queries.'),
      N(5, 'Starts this query\'s sum at 0.', 'Nothing has been added yet.', 'A fresh total per query.', 'Reusing one total without resetting would mix queries.', 'Resetting a per-query accumulator.'),
      N(6, 'Visits x, x + gap, x + 2·gap, … while inside the array.', 'Those are exactly the indices whose distance from x is a multiple of gap.', 'j starts at x and grows by gap.', 'Testing (j - x) % gap for every j is the same set but visits all n indices.', 'Walking an arithmetic sequence of indices.'),
      N(7, 'Adds the number at index j, reduced modulo MOD.', 'Each landed-on value belongs to the sum.', 'total + nums[j], then % MOD.', 'Summing first and reducing once is exact here but not in 32-bit ints.', 'Accumulating with a modulus.'),
      N(9, 'Records this query\'s sum.', 'The answers must come back in query order.', 'push appends to the list.', 'Writing into answer[q] needs the query index.', 'Collecting per-query results.'),
      N(11, 'Returns all the sums.', 'Every query has been answered.', 'The list has one entry per query.', 'Printing them instead would not let callers use them.', 'Returning batched query answers.'),
    ],
    complexity: { time: 'O(q · n)', space: 'O(1) extra', reason: 'A query with step 1 walks all n numbers, and there are q queries; besides the answers only a running sum is kept.' },
  },
  optimal: {
    name: 'Square-root split: tables for small steps, walks for big ones',
    idea: 'Pick a threshold about √n. For every step y below it, build a suffix table suf[y][i] = nums[i] + suf[y][i + y] from right to left, so a small-step query is one lookup. A step of √n or more lands on at most √n indices, so walking it is already cheap.',
    watch: ['y', 'i', 'suf', 'x', 'gap', 'j', 'total', 'answer'],
    listing: `function solve({ nums, queries }) {
  const MOD = 1000000007;
  const n = nums.length;
  const limit = Math.ceil(Math.sqrt(n));
  const suf = [[]];
  let y = 0;
  let i = 0;
  let j = 0;
  let total = 0;
  for (y = 1; y < limit; y++) {
    suf[y] = new Array(n).fill(0);
    for (i = n - 1; i >= 0; i--) {
      suf[y][i] = (nums[i] + (i + y < n ? suf[y][i + y] : 0)) % MOD;
    }
  }
  const answer = [];
  for (const [x, gap] of queries) {
    if (gap < limit) {
      answer.push(suf[gap][x]);
    } else {
      total = 0;
      for (j = x; j < n; j += gap) {
        total = (total + nums[j]) % MOD;
      }
      answer.push(total);
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the modulus, 1000000007.', 'Table entries and walked sums are both reported modulo this prime.', 'A named constant used in every addition.', 'Reducing only at the end would overflow fixed-width ints on big inputs.', 'Any problem with a stated modulus.'),
      N(3, 'Stores the array length, n.', 'It bounds the tables, the walks and the threshold.', 'nums.length read once.', 'Reading nums.length everywhere works the same.', 'Naming a size used in several places.'),
      N(4, 'Sets the threshold to about √n.', 'Steps below it get a table (√n tables of n cells); steps at or above it walk at most √n cells.', 'Math.ceil(Math.sqrt(n)).', 'Tuning the threshold to the number of queries can balance the two costs better.', 'Square-root decomposition by parameter size.'),
      N(5, 'Starts the list of suffix tables with an unused slot 0.', 'suf[y] will be the table for step y, and steps start at 1.', 'An array holding one empty table, so index y lines up.', 'A Map keyed by y avoids the unused slot.', 'Allocating one DP table per small parameter.'),
      N(6, 'Declares the step counter y before the loop.', 'Watched names declared up front can be shown on every step.', 'let y = 0, set by the for loop.', 'Declaring it in the for header hides it from the trace.', 'Keeping traced loop variables in scope.'),
      N(7, 'Declares the table index i.', 'Each table is filled from right to left with it.', 'let i = 0, reused for every table.', 'A fresh variable per table adds names to watch.', 'Keeping traced loop variables in scope.'),
      N(8, 'Declares the walk index j for big-step queries.', 'Big steps are answered by walking, as in the brute force.', 'let j = 0, reused for every walk.', 'A fresh variable per query adds names to watch.', 'Keeping traced loop variables in scope.'),
      N(9, 'Declares total, the running sum of a walk.', 'Only big-step queries need it.', 'let total = 0, reset before each walk.', 'Pushing the sum straight into answer would need an index.', 'Keeping traced loop variables in scope.'),
      N(10, 'Builds a table for each small step y = 1 … limit - 1.', 'Those are the steps whose walks would be long.', 'y runs below the threshold.', 'Building tables only for steps that appear in the queries saves work offline.', 'Precomputing answers for small parameters.'),
      N(11, 'Makes an empty table of n zeros for step y.', 'suf[y][i] will hold the answer to query [i, y].', 'new Array(n).fill(0).', 'A flat 2-D array indexed y·n + i saves allocations.', 'Allocating a DP row.'),
      N(12, 'Fills the table from the right end to the left.', 'suf[y][i] needs suf[y][i + y], which lies to the right and must already be done.', 'i counts down from n - 1 to 0.', 'Filling left to right would read cells not yet computed.', 'Ordering a DP so dependencies come first.'),
      N(13, 'Sets suf[y][i] = nums[i] + suf[y][i + y] (or just nums[i] near the end).', 'The sum from i in steps of y is this value plus the sum from the next landing point.', 'A ternary handles i + y falling outside the array.', 'Padding the table with y extra zeros removes the ternary.', 'A suffix-sum recurrence with stride y.'),
      N(16, 'Starts the empty list of answers.', 'One sum per query, in query order.', 'An array that grows with push.', 'Preallocating with queries.length works the same.', 'Collecting per-query results.'),
      N(17, 'Takes each query as its start x and step gap.', 'Every query is answered on its own.', 'Destructures the pair [x, y].', 'Indexing query[0] and query[1] is less readable.', 'Answering a list of queries.'),
      N(18, 'Checks whether the step is small enough to have a table.', 'Small steps would make long walks, so they use the table.', 'gap below the threshold.', 'Building tables for every step would cost O(n²) memory.', 'Choosing between two methods by size.'),
      N(19, 'Answers with one table lookup, suf[gap][x].', 'The table already holds the sum from x in steps of gap.', 'push appends the stored value.', 'Walking would give the same sum in up to n / gap steps.', 'Answering a query from precomputed DP.'),
      N(21, 'Resets the running sum for a big-step walk.', 'Each walk starts from nothing.', 'Sets total to 0.', 'Forgetting it would carry the previous query\'s sum.', 'Resetting a per-query accumulator.'),
      N(22, 'Walks x, x + gap, … while inside the array.', 'With gap ≥ √n there are at most about √n landing points.', 'j starts at x and grows by gap.', 'A table for this step would cost n cells for few uses.', 'Walking an arithmetic sequence of indices.'),
      N(23, 'Adds the number at j, reduced modulo MOD.', 'Each landed-on value belongs to the sum.', 'total + nums[j], then % MOD.', 'Reducing once at the end is exact in JavaScript but not in 32-bit ints.', 'Accumulating with a modulus.'),
      N(25, 'Records the walked sum.', 'The answers come back in query order.', 'push appends total.', 'Writing into a preallocated slot needs the query index.', 'Collecting per-query results.'),
      N(28, 'Returns all the sums.', 'Every query has been answered.', 'One entry per query.', 'Printing them instead would not let callers use them.', 'Returning batched query answers.'),
    ],
    complexity: { time: 'O((n + q) · √n)', space: 'O(n · √n)', reason: 'About √n tables of n cells are filled once; each query is then a lookup or a walk of at most √n steps.' },
  },
  teaching: {
    statement: 'You get an array nums and a list of queries. A query [x, y] asks for the sum of nums[x], nums[x + y], nums[x + 2y], and so on, for every such index still inside the array. Answer every query, each sum taken modulo 1000000007, in the order the queries were given.',
    inputFormat: 'nums: a list of whole numbers from 0 to 10^9. queries: a list of [x, y] pairs with 0 ≤ x < n and y ≥ 1.',
    outputFormat: 'A list with one number per query: its sum modulo 1000000007.',
    intuition: 'A query with a big step touches few cells, so walking it is cheap. A query with a small step touches many cells, but there are only a few small steps, so each can get a precomputed suffix table. Splitting at √n bounds both costs by √n.',
    bruteForce: 'Walk every query from x in steps of y: up to n cells per query, O(q · n) in total.',
    optimal: 'Square-root decomposition: suffix tables suf[y][i] for y < √n, built right to left; walks for y ≥ √n. O((n + q)√n) time, O(n√n) memory.',
    edgeCases: ['A step larger than the array → only nums[x] is summed.', 'x = n - 1 → the sum is the last element alone.', 'Values near 10^9 → sums pass the modulus and must be reduced.', 'A single query, the smallest case.'],
    mistakes: ['Filling the suffix table from left to right, reading cells not yet computed.', 'Forgetting the modulus, or reducing only at the end in a 32-bit language.', 'Building a table for every step y up to 5·10^4, which needs far too much memory.'],
    hints: ['How many cells does a query with step y touch? When is that small?', 'For a fixed small y, can the answers for every start x be computed in one right-to-left pass?', 'Where should the line between "small" and "big" steps be drawn?'],
    interview: 'Name the trade-off: tables for small steps, walks for big steps, split at √n. Mention that offline processing (grouping queries by y and reusing one table) cuts memory to O(n).',
  },
  examples: [
    { name: 'Small and big steps', raw: { nums: '4, 8, 1, 6, 3, 9, 2, 5, 7, 10', queries: '0, 3; 2, 1; 1, 4; 9, 2' }, why: 'With ten numbers the threshold is 4: steps 3, 1 and 2 are table lookups, while step 4 is walked; [9, 2] starts on the last cell.' },
    { name: 'Single number, huge step', raw: { nums: '42', queries: '0, 50000' }, why: 'The smallest array: no tables are built and the walk touches only nums[0].' },
    { name: 'Sums past the modulus', raw: { nums: '1000000000, 999999999, 1000000000, 5', queries: '0, 1; 0, 2; 3, 1' }, why: 'The sums exceed 1000000007, so the modulus changes the answer.' },
    { name: 'Repeated start, different steps', raw: { nums: '0, 5, 0, 5, 0, 5', queries: '1, 2; 1, 5; 0, 2' }, why: 'The same start with a table step and a walked step; zeros contribute nothing.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.7 ? 50 : 1_000_000_000;
    const nums = Array.from({ length: n }, () => randInt(rand, 0, hi));
    const q = randInt(rand, 1, MAX_Q);
    const qs = Array.from({ length: q }, () => `${S(randInt(rand, 0, n - 1))}, ${S(rand() < 0.85 ? randInt(rand, 1, n + 1) : randInt(rand, 1, MAX_GAP))}`);
    return { nums: nums.join(', '), queries: qs.join('; ') };
  },
});
