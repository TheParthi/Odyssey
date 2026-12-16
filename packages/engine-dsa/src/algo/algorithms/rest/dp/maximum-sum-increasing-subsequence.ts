import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, gfg, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arr: number[];
}

const MAX_N = 8;
const MAX_V = 1000;

const header = solveNote(
  'returns the largest total of a strictly increasing subsequence of arr',
  'arr (positive whole numbers)',
  'A plain function; arr is only read.',
  'Picking an ordered run of rising values with the most total weight: rising prices, stacking boxes by size.',
);

const num = (v: unknown): number => (typeof v === 'number' ? v : -1);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const marks: Record<string, number> = {};
  const i = num(v['i']);
  const prev = num(v['prev']);
  if (i >= 0 && i < input.arr.length) marks['i'] = i;
  if (prev >= 0) marks['prev'] = prev;
  return arrayViz(input.arr, { marks, highlight: Object.values(marks) });
}

function betterPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const best = Array.isArray(v['best']) ? (v['best'] as number[]) : input.arr;
  const marks: Record<string, number> = {};
  const i = num(v['i']);
  const j = num(v['j']);
  if (i >= 0 && i < best.length) marks['i'] = i;
  if (j >= 0 && j < i) marks['j'] = j;
  return arrayViz(best, { marks, highlight: Object.values(marks), settled: Array.from({ length: Math.max(0, i) }, (_, t) => t) });
}

function treePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const tree = Array.isArray(v['tree']) ? (v['tree'] as number[]) : new Array<number>(new Set(input.arr).size + 1).fill(0);
  const k = num(v['k']);
  const marks: Record<string, number> = {};
  if (k >= 1 && k < tree.length) marks['k'] = k;
  return arrayViz(tree, { marks, highlight: Object.values(marks) });
}

export const maximumSumIncreasingSubsequence = problem<In, number>({
  id: 'maximum-sum-increasing-subsequence',
  title: 'Maximum Sum Increasing Subsequence',
  source: restCredit(188, 'Maximum Sum Increasing Subsequence', [
    tufPage('maximum-sum-increasing-subsequence', 'Maximum Sum Increasing Subsequence'),
    gfg('printing-maximum-sum-increasing-subsequence4903', 'Printing Maximum Sum Increasing Subsequence'),
  ]),
  family: 'dp',
  catalogueIds: ['t0188'],
  fields: [
    { name: 'arr', label: 'Numbers', hint: `1 to ${S(MAX_N)} whole numbers from 1 to ${S(MAX_V)}, separated by commas.` },
  ],
  limits: `1–${S(MAX_N)} numbers, each from 1 to ${S(MAX_V)}. (The original allows 1000 numbers up to 10^5; eight keeps the brute-force recursion under the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    let best = 0;
    for (let mask = 1; mask < 1 << arr.length; mask++) {
      const picked = arr.filter((_, i) => (mask >> i) & 1);
      if (picked.every((x, i) => i === 0 || (picked[i - 1] ?? 0) < x)) best = Math.max(best, picked.reduce((s, x) => s + x, 0));
    }
    return best;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Take or skip every number (recursion)',
    idea: 'Walk the numbers left to right. At each one, either skip it or, if it is bigger than the last number taken, take it. Try both choices and keep the larger total. Every subsequence is explored, so the work can double with each number.',
    watch: ['n', 'i', 'prev', 'best'],
    listing: `function solve({ arr }) {
  const n = arr.length;
  function go(i, prev) {
    if (i === n) {
      return 0;
    }
    let best = go(i + 1, prev);
    if (prev === -1 || arr[prev] < arr[i]) {
      best = Math.max(best, arr[i] + go(i + 1, i));
    }
    return best;
  }
  return go(0, -1);
}`,
    notes: [
      header,
      N(2, 'Reads how many numbers there are.', 'The recursion stops when its index reaches n.', 'arr.length counts the numbers.', 'Reading arr.length in every call works the same.', 'Caching a length before a recursion.'),
      N(3, 'Defines go(i, prev): the best total from position i on, when the last number taken sits at index prev.', 'Those two facts are all a future choice depends on.', 'prev = -1 means nothing has been taken yet.', 'Passing the last value instead of its index works the same.', 'Take-or-skip recursions over a sequence.'),
      N(4, 'Checks whether every number has been decided.', 'Past the end there is nothing left to add.', 'Compares i with n.', 'Checking i > n would run one call too many.', 'The base case of a sequence recursion.'),
      N(5, 'Returns 0: no more numbers can be added.', 'The total of an empty rest is zero.', 'Ends this call with 0.', 'Returning -Infinity would forbid empty endings, which are fine here.', 'Base case value of a maximum-sum recursion.'),
      N(7, 'Tries skipping arr[i] and keeps that total as best so far.', 'Skipping is always allowed.', 'Calls go(i + 1, prev) with the last taken number unchanged.', 'Trying "take" first gives the same answer in another call order.', 'The "skip" branch of take-or-skip.'),
      N(8, 'Checks whether arr[i] may be taken.', 'The subsequence must strictly increase, so arr[i] must be above the last number taken.', 'prev === -1 lets the first number be anything; otherwise compare values.', 'Using <= would allow equal neighbours, which the problem forbids.', 'Guarding a choice by a constraint.'),
      N(9, 'Tries taking arr[i] and keeps the larger of the two totals.', 'Taking adds arr[i] and makes it the new last number.', 'arr[i] + go(i + 1, i), compared with best by Math.max.', 'Memoising go by (i, prev) turns this into the O(n²) table of the better approach.', 'The "take" branch of take-or-skip.'),
      N(11, 'Returns the best total from position i on.', 'The caller adds its own choice on top.', 'Returns the value of best.', 'Returning the subsequence itself would answer a bigger question.', 'Returning a subproblem\'s answer.'),
      N(13, 'Starts at the first number with nothing taken.', 'That call explores every increasing subsequence.', 'Calls go(0, -1) once.', 'Starting from each index separately adds a loop for nothing.', 'Kicking off a recursion.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each number can be skipped or taken, so up to 2^n subsequences are explored; the call stack is at most n deep.' },
  },
  better: {
    name: 'Best total ending at each number (O(n²) table)',
    idea: 'Let best[i] be the largest total of an increasing subsequence that ends with arr[i]. It is arr[i] alone, or arr[i] added to best[j] for some earlier j with a smaller value. Fill best left to right, checking every earlier j; the answer is the largest entry.',
    watch: ['n', 'best', 'i', 'j', 'answer'],
    pic: betterPic,
    listing: `function solve({ arr }) {
  const n = arr.length;
  const best = arr.slice();
  let i = 0;
  let j = 0;
  let answer = 0;
  for (i = 0; i < n; i++) {
    for (j = 0; j < i; j++) {
      if (arr[j] < arr[i] && best[j] + arr[i] > best[i]) {
        best[i] = best[j] + arr[i];
      }
    }
    answer = Math.max(answer, best[i]);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Reads how many numbers there are.', 'Both loops run up to n.', 'arr.length counts the numbers.', 'Reading arr.length in each loop works the same.', 'Caching a length before nested loops.'),
      N(3, 'Starts best[i] at arr[i] for every i.', 'A subsequence of just arr[i] is always possible, so that is the floor.', 'slice copies arr.', 'Starting at 0 and adding arr[i] later needs an extra line.', 'Initialising a DP table with its smallest case.'),
      N(4, 'Declares i, the number whose best total is being found.', 'Declared once so the picture can show it.', 'The outer loop assigns it.', 'A let in the loop header would hide it between loops.', 'Keeping a loop variable visible for tracing.'),
      N(5, 'Declares j, an earlier number that arr[i] might follow.', 'Every earlier smaller number is a possible predecessor.', 'The inner loop assigns it.', 'Same reason as i.', 'Keeping a loop variable visible for tracing.'),
      N(6, 'Starts the overall answer at 0.', 'Any real total is at least 1, so the first entry replaces it.', 'A running maximum.', 'Math.max(...best) at the end does the same in one line.', 'Keeping the best of all table entries.'),
      N(7, 'Fills best[i] for each position from left to right.', 'best[i] only needs entries to its left, which are already final.', 'i runs from 0 to n − 1.', 'Filling right to left would need "best starting at i" instead.', 'Left-to-right DP over a sequence.'),
      N(8, 'Looks at every earlier position j.', 'arr[i] could follow any of them.', 'j runs from 0 to i − 1.', 'A Fenwick tree finds the best smaller predecessor in O(log n), which is the optimal version.', 'The inner scan of an O(n²) DP.'),
      N(9, 'Checks that arr[j] is smaller and that following it beats best[i].', 'The subsequence must strictly increase, and only an improvement is worth keeping.', 'Compares values, then compares the new total with the current best[i].', 'Using <= on values would allow equal neighbours, which is not increasing.', 'A guarded max-update in a DP.'),
      N(10, 'Records the better total for ending at arr[i].', 'arr[i] placed after the best subsequence ending at arr[j] gives this total.', 'best[j] + arr[i].', 'Storing j as a parent would let the subsequence be printed.', 'A DP transition.'),
      N(13, 'Keeps the largest best[i] seen so far.', 'The best subsequence can end anywhere.', 'Math.max with the finished best[i].', 'Taking the maximum after both loops is the same.', 'Updating a running maximum.'),
      N(15, 'Returns the largest total.', 'It is the best over every possible last number.', 'Reads the running maximum answer.', 'Returning best[n - 1] would force the last number to be included.', 'Reading the answer out of a DP table.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n positions checks every earlier position once; the table holds one total per position.' },
  },
  optimal: {
    name: 'Fenwick tree of best totals by value rank (O(n log n))',
    idea: 'Process the numbers left to right. For arr[i] we need the best total ending at any earlier, smaller value. Rank the distinct values and keep a Fenwick (binary indexed) tree that answers "largest total among ranks 1..r" in O(log n). Query below arr[i]\'s rank, add arr[i], and store the result at its rank.',
    watch: ['vals', 'rank', 'tree', 'answer', 'x', 'k', 'top', 'here'],
    pic: treePic,
    listing: `function solve({ arr }) {
  const vals = [...new Set(arr)].sort((a, b) => a - b);
  const rank = new Map(vals.map((v, r) => [v, r + 1]));
  const tree = new Array(vals.length + 1).fill(0);
  let answer = 0;
  let x = 0;
  let k = 0;
  let top = 0;
  let here = 0;
  for (x of arr) {
    k = rank.get(x) - 1;
    top = 0;
    while (k > 0) {
      top = Math.max(top, tree[k]);
      k -= k & -k;
    }
    here = top + x;
    answer = Math.max(answer, here);
    k = rank.get(x);
    while (k <= vals.length) {
      tree[k] = Math.max(tree[k], here);
      k += k & -k;
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Lists the distinct values in increasing order.', 'The tree is indexed by a value\'s position in this list, not by the value itself.', 'A Set drops repeats; sort with a - b orders numbers by size.', 'Indexing by raw value would need a tree as large as the biggest value.', 'Coordinate compression before a Fenwick tree.'),
      N(3, 'Maps each value to its rank, 1 for the smallest.', 'Fenwick trees are 1-indexed, and a rank lookup must be fast.', 'A Map from value to position + 1.', 'Binary searching vals each time costs O(log n) per lookup.', 'Coordinate compression lookups.'),
      N(4, 'Makes the Fenwick tree, all zeros.', 'Slot k holds the best total among a block of ranks ending at k.', 'One slot per rank plus the unused slot 0.', 'A segment tree also answers prefix maxima, with more code.', 'A prefix-maximum Fenwick tree.'),
      N(5, 'Starts the overall answer at 0.', 'Any real total is at least 1.', 'A running maximum.', 'Querying the whole tree at the end gives the same value.', 'Keeping the best result seen.'),
      N(6, 'Declares x, the number being processed.', 'Declared once so the picture can show it.', 'The for…of loop assigns it.', 'A const in the loop header would hide it between passes.', 'Keeping a loop variable visible for tracing.'),
      N(7, 'Declares k, the tree index being visited.', 'Both the query and the update walk through tree indices.', 'Assigned before each walk.', 'Two separate names for the two walks would add lines.', 'The moving index of a Fenwick walk.'),
      N(8, 'Declares top, the best total among smaller values.', 'The query fills it in.', 'Reset to 0 before each query.', 'Returning it from a helper function would hide the steps.', 'Holding a query result.'),
      N(9, 'Declares here, the best total ending at x.', 'It is both a candidate answer and the value stored in the tree.', 'Set after the query.', 'Writing top + x twice would repeat the addition.', 'Holding a DP value.'),
      N(10, 'Takes each number x from left to right.', 'Only earlier numbers may come before x in the subsequence, and they are already in the tree.', 'for…of over arr.', 'Processing by value order instead would mix up positions.', 'Online DP with a data structure.'),
      N(11, 'Starts the query just below x\'s rank.', 'Only strictly smaller values may come before x.', 'rank of x minus 1.', 'Querying up to x\'s own rank would allow equal values.', 'Prefix query bounds for a strict comparison.'),
      N(12, 'Resets top to 0.', 'If no smaller value has been seen, x starts a new subsequence.', 'Sets top back to 0.', 'Starting at -Infinity would need a special case for "no predecessor".', 'Resetting a query accumulator.'),
      N(13, 'Walks down the tree while the index is positive.', 'Each visited slot covers a block of ranks; together they cover 1..k.', 'Stops when k reaches 0.', 'Scanning every rank below would cost O(n).', 'The query loop of a Fenwick tree.'),
      N(14, 'Keeps the larger of top and this slot\'s best total.', 'The answer is the maximum over all covered blocks.', 'Math.max with tree[k].', 'Adding instead would answer a prefix-sum question.', 'Combining blocks in a prefix-max query.'),
      N(15, 'Jumps to the slot covering the next lower block.', 'Removing the lowest set bit of k moves to the block before this one.', 'k & -k isolates the lowest set bit; subtracting it clears it.', 'k-- would visit every rank one by one.', 'Fenwick tree index arithmetic.'),
      N(17, 'Works out the best total ending at x.', 'x placed after the best smaller-ending subsequence.', 'Adds x to the query result top.', 'Storing a parent pointer too would allow printing the subsequence.', 'A DP transition.'),
      N(18, 'Keeps the largest total seen so far.', 'The best subsequence can end at any number.', 'Math.max with here.', 'Querying the whole tree at the end gives the same.', 'Updating a running maximum.'),
      N(19, 'Starts the update at x\'s rank.', 'Later, larger numbers must be able to find this total.', 'Reads the rank from the map.', 'Reusing the query index would start at the wrong slot.', 'Fenwick update start.'),
      N(20, 'Walks up the tree while the index is inside it.', 'Every slot whose block contains x\'s rank must learn the new total.', 'Stops past the last rank.', 'Updating only slot k would hide it from most queries.', 'The update loop of a Fenwick tree.'),
      N(21, 'Raises this slot to here if here is larger.', 'Slots keep the best total in their block.', 'Math.max with tree[k].', 'Overwriting could lower a better total stored earlier.', 'Point update in a prefix-max Fenwick tree.'),
      N(22, 'Jumps to the next slot whose block covers this rank.', 'Adding the lowest set bit moves to the parent block.', 'k & -k isolates the lowest set bit.', 'k++ would touch every rank above.', 'Fenwick tree index arithmetic.'),
      N(25, 'Returns the largest total.', 'Every number was considered as the end of a subsequence.', 'Reads the running maximum answer.', 'Returning the last here would force the last number to be included.', 'Reading out an online DP.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the distinct values costs O(n log n); each number then does one query and one update, each O(log n). The tree, map and value list take O(n).' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers. Choose some of them, keeping their original order, so that each chosen number is strictly bigger than the one chosen before it. Return the largest possible total of the chosen numbers.',
    inputFormat: 'arr: positive whole numbers separated by commas.',
    outputFormat: 'One whole number: the largest total of a strictly increasing subsequence.',
    intuition: 'This is the longest increasing subsequence problem with weights: instead of counting how many numbers a subsequence has, add up their values. The best total that ends with a given number only depends on the best totals ending at earlier, smaller numbers.',
    bruteForce: 'Recursively take or skip each number, taking only when it is bigger than the last one taken, and keep the largest total: O(2^n).',
    optimal: 'best[i] = arr[i] + the largest best[j] over earlier smaller arr[j]. Scanning j gives O(n²); a Fenwick tree over value ranks that returns prefix maxima gives O(n log n).',
    edgeCases: [
      'A single number → the answer is that number.',
      'A strictly decreasing list → no two numbers can be chained, so the answer is the largest number.',
      'Equal numbers cannot both be chosen next to each other: the subsequence must strictly increase.',
      'The longest increasing subsequence is not always the heaviest one.',
    ],
    mistakes: [
      'Returning best[n − 1] instead of the largest entry, which forces the last number into the answer.',
      'Allowing equal neighbours (<= instead of <).',
      'Picking the longest increasing subsequence and summing it.',
    ],
    hints: [
      'What is the best total of an increasing subsequence that must end with arr[i]?',
      'Which earlier entries can come just before arr[i]?',
      'For the O(n log n) version: can you look up "the best total among smaller values" with a tree indexed by value?',
    ],
    interview: 'Present it as weighted LIS: best[i] = arr[i] + max best[j] over j < i with arr[j] < arr[i], O(n²). If asked for faster, compress values and use a Fenwick tree for prefix maxima, O(n log n). Clarify strict increase and whether the subsequence itself must be printed (keep parent indices).',
  },
  examples: [
    { name: 'Fewer but bigger wins', raw: { arr: '10, 1, 2, 3, 11' }, why: 'The longest run 1, 2, 3, 11 totals 17, but 10, 11 totals 21: weight matters more than length.' },
    { name: 'A single number', raw: { arr: '7' }, why: 'The smallest input: the answer is the number itself.' },
    { name: 'Strictly falling', raw: { arr: '9, 6, 4, 2' }, why: 'No two numbers can be chained, so the answer is the largest single number, 9.' },
    { name: 'Repeats do not chain', raw: { arr: '3, 3, 5, 3, 6' }, why: 'The two 3s cannot both be taken; 3, 5, 6 gives 14.' },
    { name: 'Mixed', raw: { arr: '4, 1, 7, 3, 9, 2, 8' }, why: 'Several rising runs compete; 4, 7, 9 totals 20, the best.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 10 : MAX_V;
    return { arr: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
