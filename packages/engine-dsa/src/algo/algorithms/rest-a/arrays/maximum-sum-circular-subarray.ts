import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, nums, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the largest sum of a non-empty run of neighbouring entries, where the run may wrap from the end of the list back to its start',
  'nums',
  'A plain function is enough: one list in, one number out.',
  'Best stretch on a loop: the most profitable consecutive days of a repeating weekly schedule, or a circular track.',
);

function byComplements(xs: number[]): number {
  const n = xs.length;
  const total = xs.reduce((a, b) => a + b, 0);
  let best = -Infinity;
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const s = xs.slice(i, j + 1).reduce((a, b) => a + b, 0);
      best = Math.max(best, s);
      if (j - i + 1 < n) best = Math.max(best, total - s);
    }
  }
  return best;
}

function picture(v: Vars, input: In) {
  const n = input.nums.length;
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < n) marks['i'] = v['i'];
  if (typeof v['j'] === 'number' && v['j'] >= 0 && v['j'] < n) marks['j'] = v['j'];
  const rb = nums(v['rightBest']);
  if (rb.length === n && typeof v['prefix'] !== 'number') return arrayViz(rb, { marks, highlight: Object.values(marks) });
  return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
}

export const maximumSumCircularSubarray = problem<In, number>({
  id: 'maximum-sum-circular-subarray',
  title: 'Maximum Sum Circular Subarray',
  source: xCredit('x002', 'Maximum Sum Circular Subarray', [
    page('TakeUForward article: "Maximum Sum Circular Subarray"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/maximum-sum-circular-subarray'),
    doocs(918, 'Maximum Sum Circular Subarray'),
    leetcode('maximum-sum-circular-subarray', 918, 'Maximum Sum Circular Subarray'),
  ]),
  family: 'array',
  catalogueIds: ['x002'],
  fields: [{ name: 'nums', label: 'Numbers (in a circle)', hint: 'Whole numbers from -50 to 50, separated by commas. 1 to 10 of them. The last one is followed by the first.' }],
  limits: '1–10 numbers, each -50 to 50. (The original allows up to 30,000 numbers from -30,000 to 30,000; ten keep every run visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -50, hi: 50 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums: xs }) {
    return byComplements(xs);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every start and every length',
    idea: 'Pick each start position and grow a run one entry at a time, wrapping with the index modulo n, up to the full length n. Keep the largest running sum. n starts times n lengths gives O(n²) work.',
    watch: ['n', 'best', 'i', 'sum', 'len', 'j'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let best = nums[0];
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let len = 1; len <= n; len++) {
      const j = (i + len - 1) % n;
      sum += nums[j];
      best = Math.max(best, sum);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the circle in n.', 'It bounds both loops and the wrap-around with %.', 'Reads nums.length once.', 'Writing nums.length everywhere also works but is longer.', 'Caching a bound used several times.'),
      N(3, 'Starts best at the first entry.', 'A run must be non-empty, so some real entry is always a valid answer.', 'nums[0] is a one-entry run, a correct lower bound.', 'Starting at 0 would be wrong when every entry is negative.', 'Seeding a maximum with a real candidate.'),
      N(4, 'Picks the start position i of the run.', 'In a circle any position can start the best run.', 'i runs over every index once.', 'Doubling the list instead of using % works but takes 2n memory.', 'The outer loop of an all-runs search.'),
      N(5, 'Resets the running sum for this start.', 'Each start builds its runs from nothing.', 'sum = 0 before the first entry is added.', 'Carrying the sum across starts would mix different runs.', 'Fresh accumulator per outer pass.'),
      N(6, 'Grows the run one entry at a time, up to the whole circle.', 'A circular run can be any length from 1 to n.', 'len counts the entries in the current run.', 'Going past n would reuse an entry twice.', 'Extending a window to every length.'),
      N(7, 'Finds the index j of the newest entry, wrapping around.', 'After the last index the run continues at index 0.', '(i + len - 1) % n turns a straight count into a circular index.', 'An if (j >= n) j -= n does the same once per wrap.', 'Modular indexing on a circular buffer.'),
      N(8, 'Adds the newest entry to the run\'s sum.', 'The run from i of length len is the previous run plus nums[j].', 'One addition reuses the shorter run\'s total.', 'Re-adding the whole run each time would cost another factor of n.', 'Running sums when a window grows.'),
      N(9, 'Keeps the largest run sum seen so far.', 'Every run is a candidate answer.', 'Math.max of best and the current sum.', 'An if (sum > best) best = sum is equivalent.', 'Updating a running maximum.'),
      N(12, 'Returns the largest run sum.', 'Every start and every length has been tried.', 'best holds the maximum over all n² runs.', 'Returning the run\'s ends too would need them tracked.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'n starts, each extended to n lengths with one addition per step; only a few numbers are stored.' },
  },
  better: {
    name: 'Kadane plus best prefix + best suffix',
    idea: 'A best run either stays inside the list (plain Kadane finds it) or wraps, and a wrapping run is a prefix plus a suffix that do not overlap. Precompute rightBest[i], the best suffix sum starting at i or later; then for each prefix ending at i, pair it with rightBest[i + 1].',
    watch: ['n', 'best', 'cur', 'i', 'rightBest', 'suffix', 'prefix'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let best = nums[0];
  let cur = 0;
  for (let i = 0; i < n; i++) {
    cur = Math.max(cur + nums[i], nums[i]);
    best = Math.max(best, cur);
  }
  const rightBest = new Array(n).fill(0);
  let suffix = 0;
  for (let i = n - 1; i >= 0; i--) {
    suffix += nums[i];
    rightBest[i] = i === n - 1 ? suffix : Math.max(rightBest[i + 1], suffix);
  }
  let prefix = 0;
  for (let i = 0; i + 1 < n; i++) {
    prefix += nums[i];
    best = Math.max(best, prefix + rightBest[i + 1]);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the length in n.', 'Three loops and the table are sized by it.', 'Reads nums.length once.', 'Repeating nums.length works the same.', 'Caching a shared bound.'),
      N(3, 'Starts best at the first entry.', 'Some non-empty run must be returned, even if all entries are negative.', 'A single entry is always a valid run.', 'Starting at 0 would invent an empty run.', 'Seeding a maximum with a real candidate.'),
      N(4, 'Starts cur, the best sum of a run ending at the current index, at 0.', 'Before the first entry no run has been built.', 'Line 6 compares cur + nums[i] with nums[i], so 0 is harmless.', 'Seeding cur with nums[0] and starting the loop at 1 is equivalent.', 'Kadane\'s running state.'),
      N(5, 'Walks the list once from left to right.', 'Runs that do not wrap are all found by Kadane\'s single pass.', 'i runs from 0 to n - 1.', 'Trying every start is the O(n²) brute force.', 'The main loop of Kadane\'s algorithm.'),
      N(6, 'Either extends the best run ending at i - 1 or restarts at i.', 'A run ending at i is nums[i] alone or nums[i] after the best run ending at i - 1.', 'Math.max picks whichever is larger.', 'Restarting only when cur < 0 is the same rule written as an if.', 'The extend-or-restart decision.'),
      N(7, 'Keeps the best non-wrapping run so far.', 'The best run overall ends somewhere; this records each ending\'s best.', 'Math.max over best and cur.', 'Storing every cur in a table would cost O(n) memory for nothing.', 'Updating a running maximum.'),
      N(9, 'Makes rightBest, one slot per index.', 'rightBest[i] will hold the best suffix sum that starts at i or later.', 'new Array(n).fill(0); every slot is overwritten below.', 'Recomputing the best suffix for each prefix would cost O(n²).', 'A suffix-maximum table.'),
      N(10, 'Starts the running suffix sum at 0.', 'Suffixes are built by adding entries from the right end.', 'Nothing has been added yet.', 'A separate total minus prefix also gives suffix sums.', 'A running sum from the right.'),
      N(11, 'Walks from the last index down to 0.', 'Each suffix extends the next one by one entry on its left.', 'i goes from n - 1 down to 0.', 'Going left to right would not have the later suffixes ready.', 'Filling a table from the right.'),
      N(12, 'Adds nums[i] to the suffix sum.', 'suffix becomes the sum of nums[i..n - 1].', 'One addition per index.', 'Summing the slice each time would be O(n²).', 'Growing a suffix sum.'),
      N(13, 'Records the best suffix starting at i or later.', 'It is either this suffix or the best one starting further right.', 'The last index has only one suffix; others take the max with rightBest[i + 1].', 'Filling with -Infinity first avoids the special case but prints badly.', 'The suffix-maximum recurrence.'),
      N(15, 'Starts the running prefix sum at 0.', 'Wrapping runs are a prefix plus a suffix; the prefix grows from the left.', 'Nothing has been added yet.', 'Using a prefix table would store n numbers for no gain.', 'A running sum from the left.'),
      N(16, 'Walks prefixes ending at 0 up to n - 2.', 'The suffix must start after the prefix, so the prefix cannot take the last index.', 'The condition i + 1 < n leaves at least one index for the suffix.', 'Allowing i = n - 1 would read past the table.', 'Pairing two disjoint parts.'),
      N(17, 'Adds nums[i] to the prefix sum.', 'prefix becomes the sum of nums[0..i].', 'One addition per index.', 'Summing the slice each time would be O(n²).', 'Growing a prefix sum.'),
      N(18, 'Tries the wrapping run made of this prefix and the best suffix after it.', 'For a fixed prefix the best partner is the best suffix starting at i + 1 or later.', 'prefix + rightBest[i + 1], compared with best.', 'Pairing with every suffix is O(n²).', 'Maintaining a prefix maximum to pair two halves.'),
      N(20, 'Returns the largest sum found.', 'Non-wrapping runs came from Kadane, wrapping ones from the prefix/suffix pairs.', 'best already holds the maximum of both kinds.', 'Returning two values and comparing outside works too.', 'Combining two cases into one answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Three passes of n steps; rightBest stores n numbers.' },
  },
  optimal: {
    name: 'Total minus the smallest run',
    idea: 'A wrapping run leaves out a contiguous middle block, so its sum is the total minus that block. The best wrapping run therefore leaves out the smallest run. One pass computes both the largest run (Kadane) and the smallest run (Kadane on minimums). If every entry is negative, the smallest run is the whole list and the complement would be empty, so return the largest run instead.',
    watch: ['total', 'curMax', 'bestMax', 'curMin', 'bestMin', 'i', 'x'],
    listing: `function solve({ nums }) {
  let total = 0;
  let curMax = 0;
  let bestMax = nums[0];
  let curMin = 0;
  let bestMin = nums[0];
  for (let i = 0; i < nums.length; i++) {
    const x = nums[i];
    total += x;
    curMax = Math.max(curMax + x, x);
    bestMax = Math.max(bestMax, curMax);
    curMin = Math.min(curMin + x, x);
    bestMin = Math.min(bestMin, curMin);
  }
  if (bestMax < 0) {
    return bestMax;
  }
  return Math.max(bestMax, total - bestMin);
}`,
    notes: [
      header,
      N(2, 'Starts the total of the whole list at 0.', 'A wrapping run equals the total minus the block it leaves out.', 'Entries are added one by one in the loop.', 'nums.reduce before the loop works but costs a second pass.', 'A running total.'),
      N(3, 'Starts curMax, the best run ending at the current index, at 0.', 'No run exists before the first entry.', 'Line 10 compares curMax + x with x, so 0 does not leak in.', 'Seeding with nums[0] and starting at 1 is equivalent.', 'Kadane\'s running state for maximums.'),
      N(4, 'Starts bestMax at the first entry.', 'The answer must be a non-empty run, which nums[0] is.', 'A real candidate, not 0.', 'Starting at 0 breaks lists of only negatives.', 'Seeding a maximum with a real candidate.'),
      N(5, 'Starts curMin, the smallest run ending at the current index, at 0.', 'The same Kadane idea, mirrored for minimums.', 'Line 12 compares curMin + x with x.', 'A separate pass for minimums works but doubles the reading.', 'Kadane\'s running state for minimums.'),
      N(6, 'Starts bestMin at the first entry.', 'The smallest run is also non-empty.', 'nums[0] is one valid run.', 'Starting at 0 would allow leaving out nothing, which is a different case.', 'Seeding a minimum with a real candidate.'),
      N(7, 'Walks the list once.', 'All four running values can be updated from the same entry.', 'i runs from 0 to n - 1.', 'Doubling the list and running Kadane needs a length cap and more care.', 'One pass that feeds several aggregates.'),
      N(8, 'Reads the current entry into x.', 'Five lines below use it; a short name keeps them readable.', 'A plain read, x = nums[i].', 'Writing nums[i] each time is equivalent.', 'Naming the current element.'),
      N(9, 'Adds x to the total.', 'The total is needed for the complement on line 18.', 'One addition per entry.', 'Summing at the end costs another pass.', 'Accumulating a sum.'),
      N(10, 'Extends the best run ending here, or restarts at x.', 'The largest run ending at i is x alone or x after the largest run ending at i - 1.', 'Math.max of the two choices.', 'if (curMax < 0) curMax = 0 then add x is the same rule.', 'Kadane\'s extend-or-restart step.'),
      N(11, 'Keeps the largest non-wrapping run so far.', 'This is the answer when the best run does not wrap.', 'Math.max with the run ending here.', 'Comparing only at the end would lose earlier runs.', 'Updating a running maximum.'),
      N(12, 'Extends the smallest run ending here, or restarts at x.', 'The smallest run ending at i is x alone or x after the smallest run ending at i - 1.', 'Math.min of the two choices.', 'Negating the list and running max-Kadane is the same idea.', 'Kadane mirrored for minimums.'),
      N(13, 'Keeps the smallest run so far.', 'Leaving out the smallest block gives the largest wrapping run.', 'Math.min with the run ending here.', 'Tracking where it starts and ends is not needed for the sum.', 'Updating a running minimum.'),
      N(15, 'Checks whether even the largest run is negative.', 'Then every entry is negative, the smallest run is the whole list, and total - bestMin would describe an empty run.', 'One comparison of bestMax with 0.', 'Checking bestMin === total also catches it, but misses ties.', 'Guarding the empty-complement case.'),
      N(16, 'Returns the largest single run when all entries are negative.', 'The best non-empty run is then the largest entry, which Kadane found.', 'bestMax is returned as is.', 'Returning max(nums) gives the same number.', 'The all-negative special case.'),
      N(18, 'Returns the better of the best plain run and the best wrapping run.', 'Every run either stays inside the list or wraps; the wrapping best is total minus the smallest block.', 'Math.max of bestMax and total - bestMin.', 'Computing the wrap case with prefix/suffix tables costs O(n) memory.', 'Combining a case and its complement.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass of n steps; only five running numbers are kept.' },
  },
  teaching: {
    statement: 'Some numbers stand in a circle: after the last one comes the first again. Choose a non-empty run of neighbours around the circle, using each position at most once, so that its sum is as large as possible. Return that sum.',
    inputFormat: 'nums: a list of whole numbers (here 1 to 10, each -50 to 50); the list is read as a circle.',
    outputFormat: 'One number: the largest possible run sum.',
    intuition: 'A best run either sits inside the list as written, or it wraps round the end. If it wraps, what it leaves out is one block in the middle, so the wrapped sum is the total minus that block. The largest wrapped run leaves out the smallest block. Kadane\'s algorithm finds both the largest and the smallest block in one pass.',
    bruteForce: 'From each start, grow the run around the circle for every length 1 to n and keep the best sum: O(n²) time, O(1) memory.',
    optimal: 'One pass with Kadane for the largest run and Kadane for the smallest run, plus the total; answer max(largest, total - smallest), except when every entry is negative: O(n) time, O(1) memory.',
    edgeCases: ['A single number: the answer is that number.', 'Every number negative: the answer is the largest (least negative) single entry, not 0 and not total - smallest.', 'Every number positive: the best run is the whole circle, which the plain Kadane maximum already finds.', 'A wrapping run, such as a large first and last entry with a negative middle.'],
    mistakes: ['Returning total - smallest when every entry is negative, which gives 0 for an empty run.', 'Letting a run use a position twice by going past n entries.', 'Starting the best at 0 instead of a real entry.'],
    hints: ['If the best run wraps round the end, what does it leave out?', 'Can the smallest run be found the same way as the largest one?'],
    interview: 'State the two cases (wrapping or not) and the complement trick. Mention the all-negative trap before the interviewer does. The prefix-plus-best-suffix version is a fine O(n)-memory middle step.',
  },
  examples: [
    { name: 'Best run wraps', raw: { nums: '6, -2, -9, 3, 4' }, why: 'The run 3, 4, 6 crosses the end of the list and beats every straight run (13 against 7).' },
    { name: 'All negative', raw: { nums: '-4, -1, -7' }, why: 'Every entry is negative, so the answer is the single largest entry, -1, not a complement of the whole list.' },
    { name: 'Best run is straight', raw: { nums: '-3, 5, 4, -2, -6' }, why: 'The middle run 5, 4 is best; no wrapping run beats it.' },
    { name: 'Single number', raw: { nums: '-8' }, why: 'The smallest circle: the only run is the number itself.' },
    { name: 'Whole circle', raw: { nums: '2, 3, 1' }, why: 'Every entry is positive, so the best run takes the whole circle.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : 10);
    const lo = rand() < 0.2 ? -50 : -20;
    const hi = rand() < 0.15 ? -1 : 30;
    const xs = Array.from({ length: n }, (): number => randInt(rand, lo, hi));
    return { nums: xs.join(', ') };
  },
});
