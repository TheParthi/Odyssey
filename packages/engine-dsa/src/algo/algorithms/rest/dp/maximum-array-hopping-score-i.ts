import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 8;

const header = solveNote(
  'returns the largest score for hopping from the first index to the last, where a hop from i to j scores (j - i) · nums[j]',
  'nums, the value at each index',
  'A plain function is enough: the array is only read and one number comes back.',
  'Planning jumps or stops along a line where each stretch is paid at the rate of where it ends.',
);

export const maximumArrayHoppingScoreI = problem<In, number>({
  id: 'maximum-array-hopping-score-i',
  title: 'Maximum Array Hopping Score I',
  source: restCredit(553, 'Maximum Array Hopping Score I', [
    tufPage('maximum-array-hopping-score-i', 'Maximum Array Hopping Score I'),
    doocs(3205, 'Maximum Array Hopping Score I'),
    leetcode('maximum-array-hopping-score-i', 3205, 'Maximum Array Hopping Score I'),
  ]),
  family: 'dp',
  catalogueIds: ['t0553'],
  fields: [{ name: 'nums', label: 'Values', hint: `Whole numbers from 1 to 100, separated by commas. 2 to ${S(MAX_N)} of them.` }],
  limits: `2–${S(MAX_N)} values, each from 1 to 100. (The original allows 1000 values up to 10^5; eight keep the plain recursion's 2^(n-1) routes inside the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 2, max: MAX_N, lo: 1, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    const reach = new Array<number>(n).fill(-1);
    reach[0] = 0;
    for (let j = 1; j < n; j++) {
      for (let i = 0; i < j; i++) {
        const cand = (reach[i] ?? 0) + (j - i) * (nums[j] ?? 0);
        if (cand > (reach[j] ?? -1)) reach[j] = cand;
      }
    }
    return reach[n - 1] ?? 0;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] >= 0 && v['j'] < input.nums.length) marks['j'] = v['j'];
    const memo = Array.isArray(v['memo']) ? (v['memo'] as unknown[]) : null;
    const settled = memo === null ? [] : memo.flatMap((x, k) => (typeof x === 'number' ? [k] : []));
    const j = marks['j'];
    const range: [number, number] | null = j !== undefined && marks['i'] === undefined ? [j, input.nums.length - 1] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range, settled });
  },
  brute: {
    name: 'Try every next landing index',
    idea: 'From index i, hop to any later j, score (j - i) · nums[j], and carry on from j the same way; keep the best total. Every route from the first to the last index is a subset of the middle indices, so there are 2^(n-2) routes.',
    watch: ['i', 'j', 'best'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  function hop(i) {
    if (i === n - 1) {
      return 0;
    }
    let best = 0;
    for (let j = i + 1; j < n; j++) {
      best = Math.max(best, (j - i) * nums[j] + hop(j));
    }
    return best;
  }
  return hop(0);
}`,
    notes: [
      header,
      N(2, 'Stores the number of values in n.', 'The hopping ends at index n - 1.', 'Reads nums.length once.', 'Reading nums.length each time also works.', 'Naming a size used in several places.'),
      N(3, 'Declares hop(i): the best score still to be earned from index i to the end.', 'Once you stand on i, how you got there no longer matters.', 'One parameter, the current index.', 'Passing the score so far would block caching later.', 'A "choose the next jump" recursion.'),
      N(4, 'Checks whether the last index has been reached.', 'The hopping stops at the last index.', 'i equal to n - 1 ends the route.', 'Checking j === n - 1 in the loop instead would duplicate work.', 'The base case of a jump recursion.'),
      N(5, 'Returns 0: nothing more to earn.', 'The callers add their own hop scores.', 'A plain zero keeps the sums right.', 'Returning nums[i] would count the last value twice.', 'The neutral value at the end of a path.'),
      N(7, 'Starts best at 0.', 'Every hop scores at least 1, so any real route beats it.', 'All values are positive, so 0 is a safe floor.', '-Infinity works too and would also handle negative values.', 'A running maximum with a safe start.'),
      N(8, 'Tries every later index j as the next landing spot.', 'Any of them might start the best route.', 'j runs from i + 1 to the last index.', 'Only trying j = i + 1 would force tiny hops and miss bigger scores.', 'Branching over every next jump.'),
      N(9, 'Scores the hop i → j plus the best from j, keeping the larger total.', 'The hop covers j - i steps, each paid at nums[j].', '(j - i) · nums[j] + hop(j), folded into best.', 'Collecting every total in a list first uses more memory.', 'The core step of a maximum-score recursion.'),
      N(11, 'Returns the best score from index i.', 'Every next landing spot has been tried.', 'best holds the maximum.', 'Returning the route too would let it be printed.', 'Ending a recursive step with its best value.'),
      N(13, 'Starts hopping at index 0.', 'The route always begins at the first index.', 'hop(0) returns the best total.', 'Starting from the end needs the recursion reversed.', 'Kicking off the recursion.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each middle index is either landed on or skipped, so there are 2^(n-2) routes and the recursion explores all of them; the call stack is n deep.' },
  },
  better: {
    name: 'Same recursion, remembering each index',
    idea: 'hop(i) depends only on i, so there are just n different calls. Store each one the first time; every later route that lands on i reuses it. That leaves n states with up to n choices each: O(n²).',
    watch: ['i', 'j', 'best', 'memo'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const memo = new Array(n).fill(null);
  function hop(i) {
    if (i === n - 1) {
      return 0;
    }
    if (memo[i] !== null) {
      return memo[i];
    }
    let best = 0;
    for (let j = i + 1; j < n; j++) {
      best = Math.max(best, (j - i) * nums[j] + hop(j));
    }
    memo[i] = best;
    return best;
  }
  return hop(0);
}`,
    notes: [
      header,
      N(2, 'Stores the number of values in n.', 'The hopping ends at index n - 1.', 'Reads nums.length once.', 'Reading nums.length each time also works.', 'Naming a size used in several places.'),
      N(3, 'Makes one memo slot per index, all empty.', 'Each index has one best score to the end, worth storing once.', 'null means "not solved yet".', 'A Map from index to score works the same.', 'Top-down dynamic programming over positions.'),
      N(4, 'Declares hop(i): the best score from index i to the end.', 'Same question as before; only the caching is new.', 'One parameter, the current index.', 'Adding the score so far as a parameter would ruin the caching.', 'A recursion whose calls repeat with the same argument.'),
      N(5, 'Checks whether the last index has been reached.', 'The hopping stops there.', 'i equal to n - 1 ends the route.', 'Storing memo[n - 1] = 0 up front would also work.', 'The base case of a jump recursion.'),
      N(6, 'Returns 0: nothing more to earn.', 'The callers add their own hop scores.', 'A plain zero keeps the sums right.', 'Returning nums[i] would double count.', 'The neutral value at the end of a path.'),
      N(8, 'Checks whether index i was already solved.', 'Many routes land on the same index, e.g. 0 → 1 → 3 and 0 → 2 → 3.', 'Any non-null slot is a finished score.', 'Using -1 as the marker works too, since scores are positive.', 'The cache lookup of memoised recursion.'),
      N(9, 'Returns the stored score without searching again.', 'Everything after index i was explored already.', 'Reads memo[i] straight back.', 'Recomputing gives the same number, only slower.', 'A cache hit in memoised recursion.'),
      N(11, 'Starts best at 0.', 'Every hop scores at least 1, so any real route beats it.', 'Values are positive, so 0 is a safe floor.', '-Infinity also works.', 'A running maximum with a safe start.'),
      N(12, 'Tries every later index j as the next landing spot.', 'Any of them might start the best route.', 'j runs from i + 1 to the last index.', 'Only trying the largest later value is the greedy shortcut of the next approach.', 'Branching over every next jump.'),
      N(13, 'Scores the hop i → j plus the best from j, keeping the larger.', 'The hop covers j - i steps at nums[j] each; hop(j) may now be a cache hit.', '(j - i) · nums[j] + hop(j), folded into best.', 'Collecting every total first uses more memory.', 'The core step of a maximum-score recursion.'),
      N(15, 'Saves the score for index i.', 'Every later route landing on i returns at once.', 'Writes best into memo[i].', 'Saving before the loop ends would store a half-finished maximum.', 'Filling the cache after a state is solved.'),
      N(16, 'Returns the best score from index i.', 'The caller adds its own hop score.', 'best holds the maximum.', 'Returning memo[i] is the same value.', 'Ending a memoised call.'),
      N(18, 'Starts hopping at index 0.', 'The route always begins at the first index.', 'hop(0) returns the best total.', 'A bottom-up table filled from the end gives the same numbers.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n indices is solved once and tries up to n next landing spots; the memo and the call stack are O(n).' },
  },
  optimal: {
    name: 'Pay every step at the best value still ahead',
    idea: 'Split each hop into unit steps: a hop to j pays nums[j] for every step it covers. The step into position t can be paid by any landing spot at t or later, so the best it can earn is the largest value from t to the end. Hopping straight to each suffix maximum achieves exactly that, so the answer is the sum of suffix maxima for t = 1 … n - 1.',
    watch: ['j', 'top', 'score'],
    listing: `function solve({ nums }) {
  let score = 0;
  let top = 0;
  for (let j = nums.length - 1; j >= 1; j--) {
    top = Math.max(top, nums[j]);
    score += top;
  }
  return score;
}`,
    notes: [
      header,
      N(2, 'Starts the total score at 0.', 'The score is built up one unit step at a time.', 'A plain counter that only grows.', 'An array of per-step payments would show more but is not needed.', 'Accumulating a sum.'),
      N(3, 'Starts the best value seen from the right at 0.', 'top will be the largest value from position j to the end.', 'Every value is at least 1, so 0 is replaced at once.', '-Infinity works too.', 'A running maximum over a suffix.'),
      N(4, 'Walks the positions from the last one back to position 1.', 'The step into position j is best paid by the largest value at j or later, which a right-to-left scan knows.', 'j counts down from n - 1 to 1; position 0 is where you start, so no step goes into it.', 'Building a suffix-max array first and summing it is the same in two passes.', 'Scanning from the right to keep suffix information.'),
      N(5, 'Updates top with nums[j].', 'top now covers positions j to the end.', 'Math.max of the old top and the new value.', 'Recomputing the maximum of the whole suffix each time costs O(n) per step.', 'Extending a suffix maximum by one cell.'),
      N(6, 'Pays the step into position j at the best rate still ahead.', 'A hop landing at the suffix maximum covers this step at that value, and nothing pays more.', 'Adds top to score.', 'Simulating the actual hops (to the next suffix maximum) gives the same total.', 'Summing a per-position best.'),
      N(8, 'Returns the total score.', 'Every one of the n - 1 steps has been paid at its best possible rate.', 'score holds the sum of suffix maxima.', 'Returning the route would need the hop points recorded.', 'Ending a single-pass greedy.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass from the right with a running maximum and a running sum; only two numbers are kept.' },
  },
  teaching: {
    statement: 'You stand on index 0 of an array of positive numbers and must reach the last index. Each move hops forward from some index i to any later index j and earns (j - i) × nums[j]. Find the largest total you can earn.',
    inputFormat: 'nums: a list of positive whole numbers with at least two entries.',
    outputFormat: 'One whole number: the largest total score of any sequence of hops from index 0 to the last index.',
    intuition: 'Think of a hop as single steps, each paid at the value where the hop lands. A step into position t can be paid at most by the largest value from t onward, and hopping to the farthest maximum ahead pays every step at that rate.',
    bruteForce: 'Recursively try every next landing index from each position: 2^(n-2) routes. Remembering the best score from each index cuts it to O(n²).',
    optimal: 'Scan from the right keeping the running maximum and add it for every position 1 … n - 1. O(n) time, O(1) memory.',
    edgeCases: ['Two values: the only move is one hop of length 1, scoring nums[1].', 'Values increasing to the right: jump straight to the end.', 'Values decreasing to the right: step one index at a time, each landing on the next biggest.', 'Large inputs (10^3 values up to 10^5) give totals up to about 10^8, which still fits a 32-bit int.'],
    mistakes: ['Always jumping straight to the last index, which ignores a bigger value in the middle.', 'Paying the hop at nums[i] (where you start) instead of nums[j] (where you land).', 'Including position 0 in the sum of suffix maxima.'],
    hints: ['A hop of length 3 to value v earns v + v + v. Can you split it into single steps?', 'For one single step into position t, what is the most it could ever earn?'],
    interview: 'Start with the O(n²) DP (best score from each index), then show the unit-step argument that gives the O(n) suffix-maximum scan. A monotonic stack of suffix maxima is the same idea written as hops.',
  },
  examples: [
    { name: 'Peak in the middle', raw: { nums: '2, 1, 9, 3, 4' }, why: 'Hopping to the 9 first, then to 4, beats jumping straight to the end: 2 × 9 + 2 × 4 = 26.' },
    { name: 'Two values', raw: { nums: '7, 5' }, why: 'The smallest input: one hop of length 1, scoring 5.' },
    { name: 'Rising values', raw: { nums: '1, 2, 3, 4, 10' }, why: 'The last value is the largest, so one long hop to it scores 4 × 10 = 40.' },
    { name: 'Falling values', raw: { nums: '1, 8, 6, 5, 3, 2' }, why: 'Each next value is the biggest still ahead, so the best route lands on every index.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const hi = rand() < 0.5 ? 10 : 100;
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
