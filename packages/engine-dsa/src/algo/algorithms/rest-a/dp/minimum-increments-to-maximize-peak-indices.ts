import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const TITLE = 'Minimum Increments to Maximize Peak Indices';

const header = solveNote(
  'returns the fewest +1 operations that give the array as many peaks as it can possibly have',
  'nums',
  'A plain function is enough: the answer is one number built from a cost per inner position.',
  'Shaping a profile so that as many spots as possible stick out above both neighbours.',
);

/** The values, or the per-position costs once they exist, with the index the step uses. */
function picture(v: Vars, input: In): Viz {
  const cost = Array.isArray(v['cost']) ? (v['cost'] as number[]) : null;
  const values = cost ?? input.nums;
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < values.length) marks['i'] = v['i'];
  return arrayViz(values, { marks, highlight: Object.values(marks) });
}

/** Cost of making index i a peak when only nums[i] may grow. */
function needAt(nums: ReadonlyArray<number>, i: number): number {
  const left = nums[i - 1] ?? 0;
  const right = nums[i + 1] ?? 0;
  const mid = nums[i] ?? 0;
  return Math.max(0, Math.max(left, right) + 1 - mid);
}

export const minimumIncrementsToMaximizePeakIndices = problem<In, number>({
  id: 'minimum-increments-to-maximize-peak-indices',
  title: TITLE,
  source: restCredit(1329, TITLE, [tufPage('minimum-increments-to-maximize-peak-indices', TITLE)]),
  family: 'dp',
  catalogueIds: ['t1329'],
  fields: [{ name: 'nums', label: 'nums', hint: 'Whole numbers from 1 to 50, separated by commas. 3 to 10 of them.' }],
  limits: '3–10 numbers, each 1–50. (The original allows up to 10^5 numbers up to 10^9, so the answer can need 64-bit integers; ten small values keep every choice visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 3, max: 10, lo: 1, hi: 50 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    type Pair = readonly [number, number];
    const better = (a: Pair, b: Pair): Pair => (a[0] !== b[0] ? (a[0] > b[0] ? a : b) : a[1] <= b[1] ? a : b);
    let taken: Pair = [-1, 0];
    let free: Pair = [0, 0];
    for (let i = 1; i < nums.length - 1; i++) {
      const next: Pair = [free[0] + 1, free[1] + needAt(nums, i)];
      free = better(taken, free);
      taken = next;
    }
    return better(taken, free)[1];
  },
  format: (o) => S(o),
  pic: (v, input) => picture(v, input),
  brute: {
    name: 'Try every set of peaks that do not touch',
    idea: 'Two peaks can never be neighbours, and a peak only needs its own value raised. So list every set of inner positions with no two adjacent, and keep the set with the most peaks, breaking ties by the smaller total cost. The number of such sets grows like the Fibonacci numbers.',
    watch: ['n', 'cost', 'i', 'bestCount', 'bestCost', 'count', 'spent'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const cost = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    cost[i] = Math.max(0, Math.max(nums[i - 1], nums[i + 1]) + 1 - nums[i]);
  }
  let bestCount = -1;
  let bestCost = 0;
  function go(i, count, spent) {
    if (i >= n - 1) {
      if (count > bestCount || (count === bestCount && spent < bestCost)) {
        bestCount = count;
        bestCost = spent;
      }
      return;
    }
    go(i + 1, count, spent);
    go(i + 2, count + 1, spent + cost[i]);
  }
  go(1, 0, 0);
  return bestCost;
}`,
    notes: [
      header,
      N(2, 'Reads the length of the array into n.', 'Only indices 1 to n - 2 can be peaks, so n sets every bound.', 'nums.length is read once and kept in a constant.', 'Reading nums.length everywhere works but makes lines longer.', 'Any scan that needs the last valid index.'),
      N(3, 'Makes a cost slot for every index, all zero.', 'The two ends can never be peaks, so their cost stays zero.', 'new Array(n).fill(0) gives n zeros.', 'A map from index to cost would work but an array is simpler here.', 'Precomputing one number per position before a search.'),
      N(4, 'Walks the inner indices 1 to n - 2.', 'Only these have a neighbour on both sides.', 'i starts at 1 and stops before n - 1.', 'Starting at 0 would read nums[-1], which does not exist.', 'Loops over positions that need both neighbours.'),
      N(5, 'Stores how many +1 steps make index i a peak.', 'A peak must beat its larger neighbour by one; values already high enough cost 0.', 'Takes the larger neighbour, adds 1, subtracts nums[i], and floors at 0.', 'Raising the neighbours never helps, so only nums[i] is ever increased.', 'Cost of lifting one spot above its surroundings.'),
      N(7, 'Starts the best peak count below any real count.', 'Even the empty set (0 peaks) must beat this starting value.', 'Uses -1 so the first finished set always replaces it.', 'Starting at 0 would need a separate flag for the first set.', 'Running maxima that must accept the first candidate.'),
      N(8, 'Starts the cost of the best set at zero.', 'It is overwritten as soon as the first set finishes.', 'A plain number that pairs with bestCount.', 'Infinity would also work, but the count already forces the first update.', 'Keeping a tie-break value beside a running best.'),
      N(9, 'Declares go, which decides index i and the ones after it.', 'Each inner index is either a peak or not, and a peak forbids its right neighbour.', 'count and spent carry the peaks chosen so far and their cost.', 'A bitmask loop over all subsets would also check adjacency, with more wasted sets.', 'Include-or-skip recursion over positions.'),
      N(10, 'Checks whether every inner index has been decided.', 'Past index n - 2 there is nothing left to choose, so one full set is ready.', 'i can reach n - 1 or n because a peak jumps two places.', 'Testing i === n - 1 alone would miss the jump that lands on n.', 'The base case of a choose-or-skip recursion.'),
      N(11, 'Asks whether this set beats the best one so far.', 'More peaks always wins; with equal peaks the cheaper set wins.', 'Compares count first, then spent only on a tie.', 'Comparing cost first would favour cheap sets with fewer peaks, which is wrong.', 'Lexicographic comparison of two goals.'),
      N(12, 'Records the new best peak count.', 'This set has more peaks, or the same number at a lower cost.', 'bestCount takes the value of count.', 'Storing the whole set is possible but only its numbers are needed.', 'Updating a running best.'),
      N(13, 'Records the cost of the new best set.', 'The answer is the cost of the best set, so it must move with the count.', 'bestCost takes the value of spent.', 'Updating only the count would leave a stale cost behind.', 'Keeping paired values in step.'),
      N(15, 'Ends this branch of the search.', 'The set is complete and has been compared with the best.', 'A bare return goes back to the caller.', 'Continuing would read cost past the inner indices.', 'Leaving a recursion at its base case.'),
      N(17, 'Explores the sets where index i is not a peak.', 'Skipping i leaves i + 1 free to be a peak.', 'Calls go with i + 1 and the same count and cost.', 'Exploring the peak branch first gives the same final answer.', 'The skip branch of choose-or-skip.'),
      N(18, 'Explores the sets where index i is a peak.', 'A peak at i rules out a peak at i + 1, so the next choice is i + 2.', 'Adds one peak and cost[i] to the running totals.', 'Checking adjacency later instead would explore many invalid sets.', 'The take branch, jumping over the blocked neighbour.'),
      N(20, 'Starts the search at the first inner index.', 'Index 0 can never be a peak, so the choices begin at 1.', 'No peaks and no cost have been chosen yet.', 'Starting at 0 would need a special case for the missing left neighbour.', 'Kicking off a recursive enumeration.'),
      N(21, 'Returns the cost of the best set.', 'That set has the most peaks possible and the lowest cost among those.', 'bestCost is returned as it stands.', 'Returning bestCount would answer how many peaks, not how many steps.', 'Reading the answer after a full search.'),
    ],
    complexity: { time: 'O(φ^n)', space: 'O(n)', reason: 'The non-adjacent sets of n positions grow like Fibonacci numbers (φ ≈ 1.618); the recursion is at most n deep.' },
  },
  optimal: {
    name: 'Odd length is forced; even length has one gap, found with prefix and suffix sums',
    idea: 'With m = n - 2 inner positions, at most ceil(m / 2) peaks fit. If n is odd that maximum forces every odd index 1, 3, …, n - 2. If n is even, a best set is odd indices up to some point, one gap of two, then even indices to the end; slide the gap and keep the cheapest split.',
    watch: ['n', 'cost', 'i', 'total', 'right', 'best', 'left'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const cost = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    cost[i] = Math.max(0, Math.max(nums[i - 1], nums[i + 1]) + 1 - nums[i]);
  }
  if (n % 2 === 1) {
    let total = 0;
    for (let i = 1; i < n - 1; i += 2) {
      total += cost[i];
    }
    return total;
  }
  let right = 0;
  for (let i = 2; i < n - 1; i += 2) {
    right += cost[i];
  }
  let best = right;
  let left = 0;
  for (let i = 1; i < n - 2; i += 2) {
    left += cost[i];
    right -= cost[i + 1];
    best = Math.min(best, left + right);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the length of the array into n.', 'Whether n is odd or even decides which peak sets are possible.', 'nums.length is read once and kept in a constant.', 'Reading nums.length everywhere works but makes lines longer.', 'Any scan that needs the last valid index.'),
      N(3, 'Makes a cost slot for every index, all zero.', 'The two ends can never be peaks, so their cost stays zero.', 'new Array(n).fill(0) gives n zeros.', 'A map from index to cost would work but an array is simpler here.', 'Precomputing one number per position before a scan.'),
      N(4, 'Walks the inner indices 1 to n - 2.', 'Only these have a neighbour on both sides.', 'i starts at 1 and stops before n - 1.', 'Starting at 0 would read nums[-1], which does not exist.', 'Loops over positions that need both neighbours.'),
      N(5, 'Stores how many +1 steps make index i a peak.', 'Peaks are never adjacent, so each peak is raised alone and its cost does not depend on the others.', 'Takes the larger neighbour, adds 1, subtracts nums[i], and floors at 0.', 'Raising the neighbours never helps, so only nums[i] is ever increased.', 'Cost of lifting one spot above its surroundings.'),
      N(7, 'Checks whether the length is odd.', 'Odd n means an odd number of inner positions, and the only way to fit the maximum is every other one starting at 1.', 'n % 2 === 1 is true for odd lengths.', 'A general search would find the same forced set, only slower.', 'Spotting the case where the best choice is unique.'),
      N(8, 'Starts the total cost of the forced peaks at zero.', 'The answer for odd n is just a sum of costs.', 'A plain running sum.', 'reduce over the odd indices is the same in one line.', 'Summing a fixed selection.'),
      N(9, 'Visits the odd indices 1, 3, …, n - 2.', 'These are exactly the peaks in the only maximum set.', 'i starts at 1 and jumps by 2.', 'Stepping by 1 with an odd test does the same with twice the steps.', 'Walking every second position.'),
      N(10, 'Adds the cost of making index i a peak.', 'Each forced peak must be paid for.', 'total grows by cost[i].', 'Skipping zero costs saves nothing worth the extra check.', 'Accumulating a fixed set of costs.'),
      N(12, 'Returns the cost of the forced peaks.', 'No other set reaches the maximum, so its cost is the answer.', 'total is returned as it stands.', 'Falling through to the even-length code would split a set that cannot split.', 'Returning early for a solved case.'),
      N(14, 'Starts the cost of the "all even indices" set at zero.', 'With n even, one valid best set uses indices 2, 4, …, n - 2.', 'right will hold the cost of the even-index peaks still in use.', 'Computing every split from scratch would cost O(n) per split.', 'Setting up a suffix sum.'),
      N(15, 'Visits the even indices 2, 4, …, n - 2.', 'Their costs make up the split with no odd peaks at all.', 'i starts at 2 and jumps by 2.', 'Building a full suffix-sum array also works with more memory.', 'Filling the starting value of a sliding split.'),
      N(16, 'Adds the cost of even index i.', 'It belongs to the right part of the starting split.', 'right grows by cost[i].', 'Adding odd costs here would mix the two parts.', 'Building a suffix total.'),
      N(18, 'Takes the all-even split as the best so far.', 'It is one valid maximum set, so the answer is at most its cost.', 'best copies right.', 'Starting at Infinity would need one more pass to fill it.', 'Seeding a running minimum with a real candidate.'),
      N(19, 'Starts the cost of the odd-index part at zero.', 'No odd peaks are used yet in the starting split.', 'left will hold the cost of odd peaks before the gap.', 'A prefix-sum array would work with more memory.', 'Setting up a prefix sum.'),
      N(20, 'Moves the gap two places to the right each pass.', 'Each pass turns one more leading peak from even to odd, which is the next split.', 'i is the odd index that joins the left part; it stops at n - 3.', 'Going past n - 3 would use index n - 2 twice in different roles.', 'Sliding a single split point across an array.'),
      N(21, 'Adds odd index i to the left part.', 'In the new split, i is a peak.', 'left grows by cost[i].', 'Recomputing left from scratch each time would be quadratic.', 'Growing a prefix sum by one item.'),
      N(22, 'Removes even index i + 1 from the right part.', 'i + 1 is next to the new peak i, so it can no longer be a peak.', 'right shrinks by cost[i + 1].', 'Removing i - 1 instead would break the alternating pattern.', 'Shrinking a suffix sum by one item.'),
      N(23, 'Keeps the cheaper of the best so far and this split.', 'Every split has the maximum number of peaks, so only the cost matters.', 'Math.min of best and left + right.', 'Storing all split costs and taking the minimum later uses more memory.', 'Running minimum over candidates.'),
      N(25, 'Returns the cheapest split.', 'All maximum peak sets for even n have this one-gap shape, and all were tried.', 'best is returned as it stands.', 'Returning left + right would give only the last split.', 'Reading the result of a sliding scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass fills the costs and at most two more passes slide the split; the cost array holds n numbers.' },
  },
  teaching: {
    statement: 'You get an array nums of at least three positive whole numbers. An inner index i (not the first, not the last) is a peak when nums[i] is strictly larger than both of its neighbours. One operation adds 1 to any single entry. First, the array must end up with as many peaks as it can possibly have; among all ways to reach that count, return the smallest number of operations.',
    inputFormat: 'nums: a list of at least three positive whole numbers.',
    outputFormat: 'One number: the fewest operations that give the array its maximum number of peaks.',
    intuition: 'Two peaks cannot sit side by side, so at most every other inner index can be a peak. Making index i a peak only ever needs nums[i] raised to one more than its larger neighbour, and that cost does not depend on the other peaks. So the question becomes: which non-touching set of the maximum size has the smallest total cost? For odd n there is only one such set; for even n the set has exactly one place where two neighbours in a row are both skipped.',
    bruteForce: 'Enumerate every set of inner indices with no two adjacent, keep the one with the most peaks and, on ties, the lowest total cost: exponential (Fibonacci-like) time, O(n) recursion depth.',
    optimal: 'Compute each inner index\'s cost. If n is odd, add the costs at 1, 3, …, n - 2. If n is even, start with all even indices 2, …, n - 2 and slide a gap left to right, swapping one even index for one odd index each step while keeping running sums: O(n) time.',
    edgeCases: ['n = 3 → only index 1 can be a peak; the answer is its cost alone.', 'An index that is already a peak costs 0, so the answer can be 0.', 'All values equal → every chosen peak costs exactly 1.', 'n even → several maximum sets exist and the cheapest must be found, not the first one.', 'Large n and values (10^5 numbers up to 10^9) → the total can exceed 32 bits, so the original needs 64-bit integers.'],
    mistakes: ['Raising a neighbour down or up instead of the peak itself (only increases are allowed, and raising a neighbour only makes things worse).', 'Using a cost of max(neighbour) - nums[i] instead of max(neighbour) + 1 - nums[i]; a peak must be strictly larger.', 'Minimising cost without first fixing the peak count, which picks the empty set and answers 0.', 'For even n, taking only the odd indices or only the even ones and missing the cheaper mixed split.'],
    hints: ['Can two neighbouring indices both be peaks?', 'Does the cost of making index i a peak depend on whether i - 2 is a peak?', 'How many ways are there to place the maximum number of peaks when the number of inner positions is odd? When it is even?'],
    interview: 'State the two facts first: peaks are never adjacent, and each peak\'s cost is independent. That reduces the task to choosing a maximum-size non-adjacent set with minimum cost, which a small DP over (peaks, cost) pairs solves. Then point out the parity shortcut: odd n forces the set, and even n allows exactly one double gap, so prefix and suffix sums give the answer in one sweep. Mention 64-bit totals.',
  },
  examples: [
    { name: 'Odd length: the peak set is forced', raw: { nums: '2, 5, 1, 1, 4' }, why: 'Indices 1 and 3 must be the peaks. Index 1 is already a peak (cost 0); index 3 must rise from 1 to 5 (cost 4). Answer 4.' },
    { name: 'Even length: slide the gap', raw: { nums: '4, 2, 6, 3, 3, 7' }, why: 'Costs are 5, 0, 4, 5 at indices 1 to 4. Peaks at 2 and 4 cost 5, at 1 and 4 cost 10, at 1 and 3 cost 9, so the answer is 5.' },
    { name: 'Smallest array, all equal', raw: { nums: '7, 7, 7' }, why: 'Only the middle can be a peak and it needs one step: answer 1.' },
    { name: 'Four equal values', raw: { nums: '3, 3, 3, 3' }, why: 'Only one of the two inner indices can be a peak, and either costs 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 3, rand() < 0.4 ? 5 : 10);
    const hi = rand() < 0.5 ? 5 : 50;
    const nums: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    return { nums: nums.join(', ') };
  },
});
