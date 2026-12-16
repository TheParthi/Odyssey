import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, gridViz, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly queries: number[];
}

const MAX = 7;

const header = solveNote(
  'returns how many queries can be answered at most, by removing an end element at least as large as each query after optionally keeping only a subsequence of nums',
  'nums and queries',
  'A plain function; the brute force adds one nested helper for the recursion.',
  'Serving requests from either end of a queue of resources, each request needing a resource of at least some size.',
);

export const maximumNumberOfRemovalQueriesThatCanBeProcessedI = problem<In, number>({
  id: 'maximum-number-of-removal-queries-that-can-be-processed-i',
  title: 'Maximum Number of Removal Queries That Can Be Processed I',
  source: restCredit(844, 'Maximum Number of Removal Queries That Can Be Processed I', [
    page('TakeUForward practice page: "Maximum Number of Removal Queries That Can Be Processed I"', 'https://takeuforward.org/practice/dsa/maximum-number-of-removal-queries-that-can-be-processed-i'),
    doocs(3018, 'Maximum Number of Removal Queries That Can Be Processed I'),
    leetcode('maximum-number-of-removal-queries-that-can-be-processed-i', 3018, 'Maximum Number of Removal Queries That Can Be Processed I'),
  ]),
  family: 'dp',
  catalogueIds: ['t0844'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `1 to ${String(MAX)} whole numbers from 1 to 100, separated by commas.` },
    { name: 'queries', label: 'Queries', hint: `1 to ${String(MAX)} whole numbers from 1 to 100, answered in this order.` },
  ],
  limits: `1–${String(MAX)} numbers and 1–${String(MAX)} queries, each from 1 to 100. (The original allows 1,000 of each with values up to 10^9; seven keeps the brute force's choice tree on screen.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: 1, hi: 100 });
    if (!a.ok) return a;
    const q = intList(raw['queries'], 'queries', { min: 1, max: MAX, lo: 1, hi: 100 });
    if (!q.ok) return q;
    return { ok: true, input: { nums: a.input, queries: q.input } };
  },
  oracle({ nums, queries }) {
    let answer = 0;
    for (let mask = 1; mask < 1 << nums.length; mask++) {
      const kept = nums.filter((_, i) => (mask >> i) & 1);
      const play = (lo: number, hi: number, done: number): number => {
        if (done === queries.length || lo > hi) return done;
        const q = queries[done] ?? 0;
        let most = done;
        if ((kept[lo] ?? 0) >= q) most = Math.max(most, play(lo + 1, hi, done + 1));
        if ((kept[hi] ?? 0) >= q) most = Math.max(most, play(lo, hi - 1, done + 1));
        return most;
      };
      answer = Math.max(answer, play(0, kept.length - 1, 0));
    }
    return answer;
  },
  format: (o) => S(o),
  pic(v, input) {
    const f = v['f'];
    if (Array.isArray(f)) {
      const n = input.nums.length;
      const ci = typeof v['i'] === 'number' ? v['i'] : -1;
      const cj = typeof v['j'] === 'number' ? v['j'] : -1;
      const cells = Array.from({ length: n + 1 }, (_, i) =>
        Array.from({ length: n + 1 }, (_, j) => {
          const row: unknown = f[i];
          const x: unknown = Array.isArray(row) ? row[j] : undefined;
          if (i + j > n || typeof x !== 'number') return '';
          return i < ci || (i === ci && j <= cj) ? S(x) : '';
        }),
      );
      const tones = cells.map((r, i) => r.map((_, j) => (i + j > n ? ('off' as const) : ('plain' as const))));
      const current: [number, number] | null = ci >= 0 && cj >= 0 && ci + cj <= n ? [ci, cj] : null;
      const deps: [number, number][] = [];
      if (current !== null && current[0] > 0) deps.push([current[0] - 1, current[1]]);
      if (current !== null && current[1] > 0) deps.push([current[0], current[1] - 1]);
      return gridViz(cells, {
        rowLabels: cells.map((_, i) => `${S(i)} gone from the front`),
        colLabels: cells.map((_, j) => `${S(j)} from the back`),
        tones,
        current,
        deps,
        depsLabel: 'states one removal earlier',
      });
    }
    const marks: Record<string, number> = {};
    const lo = v['lo'];
    const hi = v['hi'];
    if (typeof lo === 'number' && lo < input.nums.length) marks['lo'] = lo;
    if (typeof hi === 'number' && hi >= 0) marks['hi'] = hi;
    const range: [number, number] | null = typeof lo === 'number' && typeof hi === 'number' && lo <= hi ? [lo, hi] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Try removing from either end at every step',
    idea: 'Keeping a subsequence is the same as being allowed to throw away an end element that is too small. So at every step either the first or the last element leaves; it answers the current query if it is large enough, otherwise it is simply discarded. Try both ends every time and keep the best count.',
    watch: ['lo', 'hi', 'k', 'left', 'right'],
    listing: `function solve({ nums, queries }) {
  const m = queries.length;
  function go(lo, hi, k) {
    if (k === m || lo > hi) {
      return k;
    }
    const left = go(lo + 1, hi, nums[lo] >= queries[k] ? k + 1 : k);
    const right = go(lo, hi - 1, nums[hi] >= queries[k] ? k + 1 : k);
    return Math.max(left, right);
  }
  return go(0, nums.length - 1, 0);
}`,
    notes: [
      header,
      N(2, 'Stores m, the number of queries.', 'Once m queries are answered there is nothing more to gain.', 'Reads queries.length once.', 'Reading queries.length inline each time is the same.', 'Naming a size used as a stopping point.'),
      N(3, 'Enters go: nums[lo..hi] is still present and k queries are answered.', 'These three values decide everything that can still happen.', 'Each call removes one end element in two different ways.', 'Copying the remaining array into each call works but costs more.', 'Recursion over a shrinking window.'),
      N(4, 'Checks whether all queries are answered or nothing is left.', 'In either case the count k cannot grow any more.', 'k reaching m, or the window becoming empty (lo past hi).', 'Stopping only on an empty window would try to read queries[m].', 'Base cases of a window recursion.'),
      N(5, 'Returns k, the queries answered on this path.', 'No further removal can add to it.', 'The caller compares it with its other choice.', 'Returning the removals made would also show the path.', 'Ending one branch of the search.'),
      N(7, 'Removes the first element and recurses.', 'If it is at least the current query it answers it; if not, it is one we leave out of the kept subsequence.', 'k grows by one only when nums[lo] >= queries[k].', 'Also trying to discard a large-enough element is never better: answering it now loses nothing later.', 'One branch of a two-way choice.'),
      N(8, 'Removes the last element and recurses.', 'The same choice from the other end.', 'k grows by one only when nums[hi] >= queries[k].', 'Trying the right end first gives the same best count.', 'The other branch of a two-way choice.'),
      N(9, 'Returns the better of the two choices.', 'The best count from this state is the larger branch.', 'Math.max of the two results.', 'Collecting all leaf counts and taking the max at the end is the same.', 'Combining branches of a maximisation.'),
      N(11, 'Starts with the whole array and no query answered.', 'Before any removal everything is present.', 'Calls go(0, n - 1, 0) and returns its result.', 'Starting with a copy of nums and shift/pop would hide the indices.', 'The entry call of a recursion.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Every call branches twice and the window shrinks by one each time, so up to 2^n paths are tried; the recursion is n calls deep.' },
  },
  optimal: {
    name: 'Table over how many were removed from each end',
    idea: 'f[i][j] is the most queries answered once i elements have left from the front and j from the back. The last removal was either nums[i - 1] from the front or nums[n - j] from the back; extend each smaller state, answering a query when the element is large enough. A bigger count is never worse later, so keeping the maximum per cell is safe.',
    watch: ['i', 'j', 'k', 'f', 'best'],
    listing: `function solve({ nums, queries }) {
  const n = nums.length;
  const m = queries.length;
  const f = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));
  let best = 0;
  let i = 0;
  let j = 0;
  let k = 0;
  for (i = 0; i <= n; i++) {
    for (j = 0; i + j <= n; j++) {
      if (i > 0) {
        k = f[i - 1][j];
        f[i][j] = Math.max(f[i][j], k < m && nums[i - 1] >= queries[k] ? k + 1 : k);
      }
      if (j > 0) {
        k = f[i][j - 1];
        f[i][j] = Math.max(f[i][j], k < m && nums[n - j] >= queries[k] ? k + 1 : k);
      }
      best = Math.max(best, f[i][j]);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores n, the number of elements.', 'At most n elements can leave in total, which bounds both table indices.', 'Reads nums.length once.', 'Reading the length inline each time is the same.', 'Sizing a DP table.'),
      N(3, 'Stores m, the number of queries.', 'A state that has answered all m queries cannot answer more.', 'Reads queries.length once.', 'Reading the length inline each time is the same.', 'Naming a cap on a counter.'),
      N(4, 'Builds the table f, all zeros, (n + 1) by (n + 1).', 'f[0][0] = 0: nothing removed, nothing answered.', 'Array.from gives each row its own array.', 'Indexing by the window ends (lo, hi) is the same table, mirrored.', 'Allocating a DP table over two counts.'),
      N(5, 'Starts best at 0, the answer if no query can be answered.', 'The answer is the largest value in any cell.', 'Updated after every cell.', 'Reading only the cells with i + j = n gives the same maximum, since counts never drop.', 'A running maximum over a table.'),
      N(6, 'Declares i, the number removed from the front.', 'Declaring it before the loop keeps it visible in every step.', 'Reused by the outer loop.', 'A let in the loop header would hide it between passes.', 'Listings with watched loop counters.'),
      N(7, 'Declares j, the number removed from the back.', 'Together i and j describe which window is left.', 'Reused by the inner loop.', 'Declaring it in the loop header also works but shows less.', 'Listings with watched loop counters.'),
      N(8, 'Declares k, the count read from a smaller state.', 'It is the index of the next query to answer from that state.', 'Set before each transition.', 'Inlining f[i - 1][j] twice in one line would be harder to read.', 'Naming an intermediate value in a transition.'),
      N(9, 'Walks i from 0 to n.', 'Row i reads row i - 1, which is already done.', 'Top to bottom order fills dependencies first.', 'Any order that fills (i - 1, j) and (i, j - 1) first works.', 'Filling a table in dependency order.'),
      N(10, 'Walks j while the total removed stays at most n.', 'You cannot remove more elements than exist, so cells with i + j > n are meaningless.', 'The loop condition stops at i + j = n.', 'Filling the whole square and ignoring the rest wastes work.', 'Triangular DP tables.'),
      N(11, 'Checks whether the last removal could have been from the front.', 'That needs at least one front removal, i > 0.', 'A simple index test.', 'A sentinel row would remove the check but blur the meaning.', 'Guarding a transition at the table edge.'),
      N(12, 'Reads k, the count of the state before removing nums[i - 1].', 'That state is one front removal earlier.', 'k = f[i - 1][j].', 'Using the value inline avoids the variable but hides it from the trace.', 'Reading a predecessor state.'),
      N(13, 'Extends that state by removing nums[i - 1] from the front.', 'It answers query k if it is big enough and queries remain; otherwise it is dropped.', 'Keeps the larger of the current cell and this candidate.', 'Storing every possible count per cell is unnecessary: a larger count dominates.', 'A max-transition in an interval DP.'),
      N(15, 'Checks whether the last removal could have been from the back.', 'That needs at least one back removal, j > 0.', 'A simple index test.', 'Same reason as the front check.', 'Guarding a transition at the table edge.'),
      N(16, 'Reads k, the count of the state before removing from the back.', 'That state is one back removal earlier.', 'k = f[i][j - 1].', 'Inline use would hide it from the trace.', 'Reading a predecessor state.'),
      N(17, 'Extends that state by removing nums[n - j] from the back.', 'The j-th element from the back is at index n - j.', 'Answers query k when it is big enough and queries remain; keeps the maximum.', 'Indexing from the back with n - 1 - (j - 1) is the same index.', 'A max-transition in an interval DP.'),
      N(19, 'Updates best with this cell.', 'The answer is the most queries answered in any state.', 'Math.max with the finished cell.', 'Scanning the table at the end does the same.', 'Tracking the best state while filling.'),
      N(22, 'Returns best, the answer.', 'Every reachable state has been filled.', 'The largest count seen.', 'Returning f at a specific cell would miss better ones.', 'Reading off the answer of a DP.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'About n²/2 cells, each filled from two neighbours in constant time; the table itself takes O(n²) memory.' },
  },
  teaching: {
    statement: 'You have a row of numbers and a list of queries answered in order. Before starting you may, once, throw away any elements you like (keeping the rest in order). Then for each query q: if both the first and the last element are smaller than q, you stop; otherwise remove an end element that is at least q, and the query counts as answered. Return the most queries you can answer.',
    inputFormat: 'nums: the row of positive whole numbers. queries: positive whole numbers, answered in the given order.',
    outputFormat: 'One whole number: the largest number of queries that can be answered.',
    intuition: 'Throwing elements away up front is the same as being allowed to discard a too-small end element at any time. So the state is just how many elements left the front, how many left the back, and how many queries are answered. Answering whenever possible never hurts, so each state only needs its best count.',
    bruteForce: 'Recursively remove the front or the back at every step, answering when the element is large enough: up to 2^n paths.',
    optimal: 'A table f[i][j] over front and back removals, each cell extending its two neighbours: O(n²) time and memory.',
    edgeCases: ['A single number and a single query: the answer is 1 if the number is at least the query, else 0.', 'The first query larger than every number: nothing can be answered, 0.', 'More numbers than queries: stop as soon as every query is answered.', 'An equal value answers the query (at least, not strictly more).'],
    mistakes: ['Forgetting the up-front subsequence, so a small end element blocks everything.', 'Reading queries[k] after all queries are answered (k equal to m).', 'Keeping only one predecessor per cell instead of the larger of the front and back transitions.'],
    hints: ['What does "keep a subsequence" let you do with a small element sitting at one end?', 'If a state has answered more queries than another with the same remaining window, can the other ever end up better?'],
    interview: 'Restate the subsequence rule as "you may discard an end element". Then give the 2^n recursion, point out that states repeat (front removals, back removals), and build the O(n²) table, explaining why one count per state is enough.',
  },
  examples: [
    { name: 'Both ends used', raw: { nums: '6, 2, 9, 4, 7', queries: '3, 5, 8, 1' }, why: 'Small elements must be discarded and large ones taken from both sides to answer every query.' },
    { name: 'One number, one query', raw: { nums: '5', queries: '5' }, why: 'The smallest input; an equal value is enough to answer.' },
    { name: 'First query too large', raw: { nums: '1, 2', queries: '3, 1' }, why: 'No element reaches the first query, so processing stops at once: 0.' },
    { name: 'Discard to reach the big one', raw: { nums: '1, 8, 3, 7', queries: '6, 7, 2' }, why: 'The 1 and the 3 block the ends; dropping them lets 8 and 7 answer the first two queries.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 2 : MAX);
    const m = randInt(rand, 1, MAX);
    const hi = rand() < 0.5 ? 10 : 100;
    const list = (k: number): string => Array.from({ length: k }, () => S(randInt(rand, 1, hi))).join(', ');
    return { nums: list(n), queries: list(m) };
  },
});
