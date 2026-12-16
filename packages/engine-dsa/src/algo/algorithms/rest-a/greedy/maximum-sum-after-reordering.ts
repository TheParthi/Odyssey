import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly queries: number[][];
}

const header = solveNote(
  'returns the largest possible total of all range-sum queries after the numbers are rearranged freely',
  'nums and queries',
  'A plain function is enough; the work is counting and one sorted pairing.',
  'Assigning values to slots when each slot has a weight (how often it is used).',
);

function parseQueries(raw: string | undefined, n: number): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('queries', 'Enter at least one query, like 1-2.');
  const parts = text.split(',').map((p) => p.trim());
  if (parts.length > 6) return err('queries', `${S(parts.length)} queries is over the limit of 6.`);
  const out: number[][] = [];
  for (const p of parts) {
    const m = /^(\d+)\s*-\s*(\d+)$/.exec(p);
    if (m === null) return err('queries', `"${p}" is not a query; write each one as l-r, for example 2-4.`);
    const l = Number(m[1]);
    const r = Number(m[2]);
    if (l < 1 || r > n || l > r) return err('queries', `${p} must satisfy 1 ≤ l ≤ r ≤ ${S(n)} (the number of values).`);
    out.push([l, r]);
  }
  return { ok: true, input: out };
}

export const maximumSumAfterReordering = problem<In, number>({
  id: 'maximum-sum-after-reordering',
  title: 'Maximum Sum after Reordering',
  source: restCredit(1102, 'Maximum Sum after Reordering', [
    page('TakeUForward practice page: "Maximum Sum after Reordering"', 'https://takeuforward.org/practice/dsa/maximum-sum-after-reordering'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1102'],
  fields: [
    { name: 'nums', label: 'Values', hint: 'Whole numbers from 1 to 50, separated by commas. 1 to 6 of them.' },
    { name: 'queries', label: 'Queries', hint: 'Ranges l-r (1-based, inclusive), separated by commas, e.g. 1-2, 2-4. 1 to 6 of them.' },
  ],
  limits: '1–6 values, each 1–50; 1–6 queries with 1 ≤ l ≤ r ≤ n. (The original allows 200,000 values and 200,000 queries, so totals need 64-bit integers.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: 1, hi: 50 });
    if (!a.ok) return a;
    const q = parseQueries(raw['queries'], a.input.length);
    if (!q.ok) return q;
    return { ok: true, input: { nums: a.input, queries: q.input } };
  },
  oracle({ nums, queries }) {
    let most = 0;
    const order: number[] = [];
    const used = nums.map(() => false);
    const walk = (): void => {
      if (order.length === nums.length) {
        let total = 0;
        for (const [l, r] of queries) {
          for (let p = (l ?? 1) - 1; p < (r ?? 0); p++) total += nums[order[p] ?? 0] ?? 0;
        }
        most = Math.max(most, total);
        return;
      }
      for (let k = 0; k < nums.length; k++) {
        if (used[k]) continue;
        used[k] = true;
        order.push(k);
        walk();
        order.pop();
        used[k] = false;
      }
    };
    walk();
    return most;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['values']) && Array.isArray(v['hits']) && typeof v['i'] === 'number') {
      const values = v['values'] as number[];
      return arrayViz(values, { marks: { i: v['i'] }, highlight: [v['i']], settled: Array.from({ length: Math.min(v['i'], values.length) }, (_, k) => k) });
    }
    if (Array.isArray(v['hits'])) return arrayViz(v['hits'] as number[], { marks: typeof v['p'] === 'number' ? { p: v['p'] } : {}, highlight: typeof v['p'] === 'number' ? [v['p']] : [] });
    if (Array.isArray(v['count'])) {
      const count = v['count'] as number[];
      const range: [number, number] | null = typeof v['l'] === 'number' && typeof v['r'] === 'number' ? [v['l'] - 1, v['r'] - 1] : null;
      return arrayViz(count, { marks: typeof v['p'] === 'number' && v['p'] < count.length ? { p: v['p'] } : {}, range });
    }
    if (Array.isArray(v['diff'])) {
      const diff = v['diff'] as number[];
      const highlight = typeof v['l'] === 'number' && typeof v['r'] === 'number' ? [v['l'] - 1, v['r']] : [];
      return arrayViz(diff, { highlight });
    }
    return arrayViz(input.nums);
  },
  brute: {
    name: 'Count each position by walking every query',
    idea: 'Walk through every query and add one to each position it covers. A position used c times adds c times its value to the total, so sort the values and the counts and pair the largest with the largest. The walking costs up to n steps per query.',
    watch: ['count', 'l', 'r', 'p', 'values', 'hits', 'i', 'total'],
    listing: `function solve({ nums, queries }) {
  const count = new Array(nums.length).fill(0);
  for (const [l, r] of queries) {
    for (let p = l - 1; p < r; p++) {
      count[p] += 1;
    }
  }
  const values = nums.slice().sort((x, y) => x - y);
  const hits = count.slice().sort((x, y) => x - y);
  let total = 0;
  for (let i = 0; i < values.length; i++) {
    total += values[i] * hits[i];
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Creates one counter per position, all zero.', 'Each position\'s weight is how many queries cover it.', 'new Array(n).fill(0) gives n zeros.', 'A Map would also work but an array indexes positions directly.', 'Tallying how often each slot is used.'),
      N(3, 'Takes the queries one at a time.', 'Every query adds weight to the positions it covers.', 'Destructures each pair into l and r.', 'Indexing queries[q][0] works too but reads worse.', 'Processing a list of ranges.'),
      N(4, 'Walks over every position inside the query.', 'Each covered position gets one more use.', 'Positions are 1-based in the query, so the loop runs from l - 1 to r - 1.', 'Starting at l would skip the first position of the range.', 'Applying a range update the slow way.'),
      N(5, 'Adds one use to position p.', 'This query will add whatever value sits at p.', 'Increments the counter.', 'A difference array makes this O(1) per query instead of O(length).', 'Counting coverage.'),
      N(8, 'Sorts a copy of the values from small to large.', 'The largest value should sit where the most queries look.', 'slice copies; sort with x - y orders numbers.', 'Sorting descending for both lists pairs them the same way.', 'Preparing a sorted pairing.'),
      N(9, 'Sorts a copy of the counts from small to large.', 'Pairing in the same order matches big values with big weights.', 'slice copies the counts; sort orders them.', 'Keeping positions would show where each value goes but is not needed.', 'Rearrangement-inequality pairing.'),
      N(10, 'Starts the total at zero.', 'The answer is a sum over positions of value times weight.', 'A running sum that grows pair by pair.', 'reduce over the pairs would do the same in one line.', 'Accumulating a weighted sum.'),
      N(11, 'Walks the two sorted lists together.', 'The i-th smallest value goes to the i-th least-used position.', 'i runs over every index.', 'Pairing in opposite orders would give the smallest total instead.', 'Zipping two sorted lists.'),
      N(12, 'Adds value times uses for this pair.', 'A value used c times contributes c times itself to all queries together.', 'values[i] * hits[i] added to total.', 'Recomputing every query sum after placing values gives the same number more slowly.', 'Summing contributions by weight.'),
      N(14, 'Returns the largest possible total.', 'Matching sorted values with sorted weights is the best arrangement.', 'total holds the answer.', 'Returning the arrangement would need the original position of each count.', 'Reporting a greedy pairing.'),
    ],
    complexity: { time: 'O(n·q + n log n)', space: 'O(n)', reason: 'Walking each query costs up to n steps, so q queries cost O(n·q); the two sorts add O(n log n). The counters and copies take O(n).' },
  },
  optimal: {
    name: 'Difference array for the counts, then sorted pairing',
    idea: 'Mark each query with +1 at its start and -1 just after its end; a running sum over those marks gives every position\'s count in one pass. Then pair sorted values with sorted counts as before. Each query now costs O(1).',
    watch: ['n', 'diff', 'l', 'r', 'hits', 'running', 'p', 'values', 'i', 'total'],
    listing: `function solve({ nums, queries }) {
  const n = nums.length;
  const diff = new Array(n + 1).fill(0);
  for (const [l, r] of queries) {
    diff[l - 1] += 1;
    diff[r] -= 1;
  }
  const hits = [];
  let running = 0;
  for (let p = 0; p < n; p++) {
    running += diff[p];
    hits.push(running);
  }
  hits.sort((x, y) => x - y);
  const values = nums.slice().sort((x, y) => x - y);
  let total = 0;
  for (let i = 0; i < n; i++) {
    total += values[i] * hits[i];
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the number of positions as n.', 'Several arrays and loops below are sized by it.', 'Reads nums.length once.', 'Repeating nums.length works but is noisier.', 'Naming a shared size.'),
      N(3, 'Creates a difference array with one spare slot.', 'A query ending at the last position writes its -1 just past the end.', 'new Array(n + 1).fill(0) gives n + 1 zeros.', 'Skipping the write when r equals n avoids the spare slot but adds a branch.', 'Setting up range updates in O(1) each.'),
      N(4, 'Takes the queries one at a time.', 'Each query marks where its coverage starts and stops.', 'Destructures each pair into l and r.', 'Indexing the pair by [0] and [1] works too.', 'Processing a list of ranges.'),
      N(5, 'Adds +1 where the query starts.', 'From position l - 1 on, the running sum counts this query.', 'l is 1-based, so its 0-based index is l - 1.', 'Adding at l would shift the whole range by one.', 'Opening a range in a difference array.'),
      N(6, 'Adds -1 just after the query ends.', 'From position r on (0-based), this query no longer counts.', 'The 0-based index after r - 1 is r.', 'Subtracting at r - 1 would drop the last position of the range.', 'Closing a range in a difference array.'),
      N(8, 'Creates the list of per-position counts.', 'The running sum of the marks gives each position\'s count.', 'An empty array filled in the next loop.', 'Overwriting diff in place also works but mixes two meanings.', 'Turning marks into values.'),
      N(9, 'Starts the running sum of the marks.', 'At position p it equals the number of queries covering p.', 'A single number updated each step.', 'A full prefix array is not needed; only the current value is.', 'Prefix sums over a difference array.'),
      N(10, 'Walks over every position.', 'Each position needs its own count.', 'p runs from 0 to n - 1; the spare slot is never read.', 'Running to n would add a meaningless extra count.', 'One pass of a prefix sum.'),
      N(11, 'Adds this position\'s mark to the running sum.', 'Starts and ends seen so far decide how many queries are open here.', 'running += diff[p].', 'Recounting queries for every position is the slow method.', 'Accumulating a difference array.'),
      N(12, 'Records the count for position p.', 'These counts are the weights the values will be matched to.', 'push appends the current running sum.', 'Writing hits[p] = running does the same.', 'Storing prefix-sum results.'),
      N(14, 'Sorts the counts from small to large.', 'Positions do not matter any more, only their weights in order.', 'sort with x - y orders numbers in place.', 'Counting sort fits too, since counts are at most q.', 'Preparing a sorted pairing.'),
      N(15, 'Sorts a copy of the values from small to large.', 'The biggest value should take the biggest weight.', 'slice copies; sort orders the copy.', 'Sorting nums itself would change the caller\'s data.', 'Rearrangement-inequality pairing.'),
      N(16, 'Starts the total at zero.', 'The answer is the sum of value times weight.', 'A running sum that grows pair by pair.', 'reduce would fold it into one line.', 'Accumulating a weighted sum.'),
      N(17, 'Walks both sorted lists together.', 'Matching in the same order puts large values on busy positions.', 'i runs from 0 to n - 1.', 'Opposite orders would give the smallest total.', 'Zipping two sorted lists.'),
      N(18, 'Adds this value times its weight.', 'Each value is counted once for every query that covers its position.', 'values[i] * hits[i].', 'Placing values and re-running the queries gives the same total more slowly.', 'Summing contributions by weight.'),
      N(20, 'Returns the largest possible total.', 'Sorted-with-sorted pairing is optimal by the rearrangement inequality.', 'total holds the answer.', 'Returning the placement would need each count\'s original position.', 'Reporting a greedy pairing.'),
    ],
    complexity: { time: 'O(n log n + q)', space: 'O(n)', reason: 'Each query costs O(1) on the difference array, the prefix pass is O(n), and the two sorts cost O(n log n); the arrays take O(n) memory.' },
  },
  teaching: {
    statement: 'You have n numbers and q queries. Each query names a range of positions l to r (1-based, both ends included) and asks for the sum of the numbers there. Before any query is answered you may rearrange the numbers in any order you like. Choose the order that makes the total of all the query answers as large as possible, and return that total.',
    inputFormat: 'nums: n positive whole numbers. queries: q ranges, each l-r with 1 ≤ l ≤ r ≤ n.',
    outputFormat: 'One number: the largest possible total of all query sums.',
    intuition: 'A position covered by c queries adds c times whatever number sits there. So only the counts matter: put the largest number on the most-covered position, the next largest on the next, and so on.',
    bruteForce: 'Count each position by walking every query, then pair sorted numbers with sorted counts: O(n·q + n log n). (Trying all n! orders is the truly naive check.)',
    optimal: 'Use a difference array (+1 at l, -1 after r) and one prefix pass to get all counts in O(n + q), then pair sorted with sorted: O((n + q) + n log n).',
    edgeCases: ['A single number → every query covers it, so the answer is that number times q.', 'One query → only the covered positions matter; the largest numbers go there.', 'Many queries over the whole range → every position has the same count, so the order does not matter.', 'Large n and q → the per-query walk is too slow; use the difference array.'],
    mistakes: ['Mixing 1-based query positions with 0-based array indices (off by one at l or r).', 'Pairing sorted numbers with unsorted counts.', 'Keeping the total in a 32-bit integer when n, q and values are large.'],
    hints: ['How many times does the number at position p get added across all queries?', 'Can you count every position\'s coverage without walking through each range?'],
    interview: 'Reduce the problem to weights per position, justify sorted-with-sorted pairing (swapping any out-of-order pair never lowers the total), then speed the counting up with a difference array.',
  },
  examples: [
    { name: 'Overlapping ranges', raw: { nums: '4, 9, 1, 6', queries: '1-3, 2-4, 2-2' }, why: 'Position 2 is covered three times and gets the 9; the middle positions twice; the ends once.' },
    { name: 'Single number', raw: { nums: '7', queries: '1-1, 1-1' }, why: 'The smallest input: the one number is counted once per query, 14.' },
    { name: 'Uncovered positions', raw: { nums: '2, 8, 5, 3, 10', queries: '1-2' }, why: 'Only two positions count, so the two largest numbers (10 and 8) go there.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const nums = Array.from({ length: n }, () => randInt(rand, 1, rand() < 0.5 ? 9 : 50));
    const q = randInt(rand, 1, 6);
    const qs: string[] = [];
    for (let k = 0; k < q; k++) {
      const a = randInt(rand, 1, n);
      const b = randInt(rand, 1, n);
      qs.push(`${S(Math.min(a, b))}-${S(Math.max(a, b))}`);
    }
    return { nums: nums.join(', '), queries: qs.join(', ') };
  },
});
