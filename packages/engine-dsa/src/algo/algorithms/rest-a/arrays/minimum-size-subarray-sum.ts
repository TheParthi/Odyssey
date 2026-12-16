import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly target: number;
  readonly nums: number[];
}

const MAXN = 8;
const LIM = 20;
const MAX_TARGET = 500;

const header = solveNote(
  'returns the length of the shortest run of consecutive numbers whose total is at least target, or 0 if none',
  'target and nums',
  'A plain function is enough: the array is only read and one number comes back.',
  'Shortest-window questions: the fewest consecutive days to reach a sales goal or a data quota.',
);

const at = (v: Readonly<Record<string, unknown>>, k: string, n: number): number | null => {
  const x = v[k];
  return typeof x === 'number' && x >= 0 && x < n ? x : null;
};

function marked(nums: number[], v: Readonly<Record<string, unknown>>, names: string[], from: string, to: string): Viz {
  const n = nums.length;
  const marks: Record<string, number> = {};
  for (const k of names) {
    const x = at(v, k, n);
    if (x !== null) marks[k] = x;
  }
  const a = at(v, from, n);
  const b = at(v, to, n);
  return arrayViz(nums, { marks, highlight: Object.values(marks), range: a !== null && b !== null && a <= b ? [a, b] : null });
}

export const minimumSizeSubarraySum = problem<In, number>({
  id: 'minimum-size-subarray-sum',
  title: 'Minimum Size Subarray Sum',
  source: xCredit('x023', 'Minimum Size Subarray Sum', [
    page('TakeUForward article: "Minimum Size Subarray Sum"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-size-subarray-sum'),
    doocs(209, 'Minimum Size Subarray Sum'),
    leetcode('minimum-size-subarray-sum', 209, 'Minimum Size Subarray Sum'),
  ]),
  family: 'array',
  catalogueIds: ['x023'],
  fields: [
    { name: 'target', label: 'Target', hint: `A whole number from 1 to ${S(MAX_TARGET)}: the total a run must reach.` },
    { name: 'nums', label: 'Numbers', hint: `1 to ${S(MAXN)} whole numbers from 1 to ${S(LIM)}, separated by commas.` },
  ],
  limits: `1 ≤ target ≤ ${S(MAX_TARGET)}; 1 to ${S(MAXN)} numbers, each from 1 to ${S(LIM)}. (The original allows target up to 10^9 and 10^5 numbers up to 10^4, where only the linear window is fast enough; eight keeps every window visible.)`,
  parse(raw): Parsed<In> {
    const t = intValue(raw['target'], 'target', 1, MAX_TARGET);
    if (!t.ok) return t;
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAXN, lo: 1, hi: LIM });
    if (!a.ok) return a;
    return { ok: true, input: { target: t.input, nums: a.input } };
  },
  oracle({ target, nums }) {
    const prefix: number[] = [0];
    for (const x of nums) prefix.push((prefix[prefix.length - 1] ?? 0) + x);
    let shortest = 0;
    for (let start = 0; start < nums.length; start++) {
      const need = (prefix[start] ?? 0) + target;
      let lo = start + 1;
      let hi = prefix.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if ((prefix[mid] ?? 0) >= need) hi = mid;
        else lo = mid + 1;
      }
      if (lo < prefix.length && (shortest === 0 || lo - start < shortest)) shortest = lo - start;
    }
    return shortest;
  },
  format: (o) => S(o),
  pic: (v, input) => marked(input.nums, v, ['left', 'right'], 'left', 'right'),
  brute: {
    name: 'Add up every subarray from scratch',
    idea: 'Try every start i and every end j. For each pair, add up nums[i..j] in a fresh loop; if the total reaches target, the length j - i + 1 is a candidate and the smallest one wins. Three nested loops: O(n³).',
    watch: ['n', 'best', 'i', 'j', 'sum', 'k'],
    pic: (v, input) => marked(input.nums, v, ['i', 'j', 'k'], 'i', 'j'),
    listing: `function solve({ target, nums }) {
  const n = nums.length;
  let best = Infinity;
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let sum = 0;
      for (let k = i; k <= j; k++) {
        sum += nums[k];
      }
      if (sum >= target) {
        best = Math.min(best, j - i + 1);
      }
    }
  }
  return best === Infinity ? 0 : best;
}`,
    notes: [
      header,
      N(2, 'Stores the count of numbers in n.', 'All three loops run up to n.', 'nums.length read once.', 'Reading nums.length in every loop test works the same.', 'Naming a size used by several loops.'),
      N(3, 'Starts best, the shortest good length so far, at Infinity.', 'Any real length must beat it, and Infinity left at the end means "none found".', 'Infinity is larger than every possible length.', 'Starting at n + 1 works too, as a value no real answer can reach.', 'Running minimum with no candidate yet.'),
      N(4, 'Tries every start index i.', 'The shortest run could start anywhere.', 'i runs from 0 to n - 1.', 'Fixing the end and moving the start backwards checks the same pairs.', 'Enumerating subarray starts.'),
      N(5, 'Tries every end index j from i onward.', 'Each pair (i, j) is one subarray.', 'j starts at i so the run holds at least one number.', 'Starting j at 0 would form empty or backward runs.', 'Enumerating subarray ends.'),
      N(6, 'Starts the total of nums[i..j] at 0.', 'This version re-adds every run from nothing.', 'A fresh sum per (i, j) pair.', 'Carrying the sum over from j - 1 removes the inner loop: the better approach.', 'Resetting an accumulator.'),
      N(7, 'Walks k over every index from i to j.', 'All numbers of the run must be added.', 'k runs from i up to and including j.', 'A prefix-sum array would give the total in one subtraction.', 'Summing a range element by element.'),
      N(8, 'Adds nums[k] to the run\'s total.', 'The total of i..j is built one number at a time.', 'A plain += onto sum.', 'Nothing simpler adds one number.', 'Accumulating a sum.'),
      N(10, 'Checks whether this run reaches target.', 'Only runs with total at least target count.', 'All numbers are positive, so totals only grow as runs get longer.', 'Checking sum === target would miss runs that overshoot.', 'Testing a candidate.'),
      N(11, 'Keeps the smaller of best and this run\'s length.', 'The answer is the shortest good run.', 'The length of i..j is j - i + 1.', 'Storing i and j too would let you print the run itself.', 'Updating a running minimum.'),
      N(15, 'Returns best, or 0 if no run reached target.', 'The problem asks for 0 when even the whole array is too small.', 'best still Infinity means no candidate was found.', 'Returning Infinity or -1 would not match the required 0.', 'Turning "not found" into the agreed answer.'),
    ],
    complexity: { time: 'O(n^3)', space: 'O(1)', reason: 'There are about n²/2 pairs (i, j) and each is summed from scratch in up to n steps; only a few numbers are kept.' },
  },
  better: {
    name: 'Grow each start and stop at the first hit',
    idea: 'Fix the start i and extend the end j one step at a time, adding nums[j] to a running total instead of re-adding the run. Because all numbers are positive, the first j where the total reaches target gives the shortest run for this start, so stop there. Two loops: O(n²).',
    watch: ['n', 'best', 'i', 'sum', 'j'],
    pic: (v, input) => marked(input.nums, v, ['i', 'j'], 'i', 'j'),
    listing: `function solve({ target, nums }) {
  const n = nums.length;
  let best = Infinity;
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = i; j < n; j++) {
      sum += nums[j];
      if (sum >= target) {
        best = Math.min(best, j - i + 1);
        break;
      }
    }
  }
  return best === Infinity ? 0 : best;
}`,
    notes: [
      header,
      N(2, 'Stores the count of numbers in n.', 'Both loops run up to n.', 'nums.length read once.', 'Reading nums.length in every loop test works the same.', 'Naming a size used by several loops.'),
      N(3, 'Starts best, the shortest good length so far, at Infinity.', 'Any real length must beat it, and Infinity left at the end means "none found".', 'Infinity is larger than every possible length.', 'Starting at n + 1 works too, as a value no real answer can reach.', 'Running minimum with no candidate yet.'),
      N(4, 'Tries every start index i.', 'The shortest run could start anywhere.', 'i runs from 0 to n - 1.', 'The sliding window reuses work between starts instead.', 'Enumerating subarray starts.'),
      N(5, 'Starts the running total for this start at 0.', 'Each start begins a new run.', 'sum will hold the total of nums[i..j].', 'Keeping one sum across starts is what the window does.', 'Resetting an accumulator per outer pass.'),
      N(6, 'Extends the run one index j at a time.', 'Longer runs from the same start are checked in order of length.', 'j runs from i to n - 1.', 'Jumping j by binary search on prefix sums finds the end in O(log n).', 'Growing a window from a fixed start.'),
      N(7, 'Adds nums[j] to the running total.', 'The total of i..j is the total of i..j-1 plus nums[j].', 'One addition instead of a whole inner loop.', 'Re-adding the run from i costs O(n) more (the brute force).', 'Incremental range sums.'),
      N(8, 'Checks whether the run i..j reaches target.', 'The first j that reaches it is the shortest for this start.', 'Numbers are positive, so later j only make the run longer.', 'Checking sum === target would miss runs that overshoot.', 'Testing a candidate.'),
      N(9, 'Keeps the smaller of best and this run\'s length.', 'The answer is the shortest good run over all starts.', 'The length of i..j is j - i + 1.', 'Storing i and j too would let you print the run itself.', 'Updating a running minimum.'),
      N(10, 'Stops extending this start.', 'Any longer run from i is worse, so there is no point continuing.', 'break leaves only the inner loop.', 'Continuing would give the same answer with wasted steps.', 'Cutting a search short once its best is known.'),
      N(14, 'Returns best, or 0 if no run reached target.', 'The problem asks for 0 when even the whole array is too small.', 'best still Infinity means no candidate was found.', 'Returning Infinity or -1 would not match the required 0.', 'Turning "not found" into the agreed answer.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(1)', reason: 'For each of the n starts the end moves at most n steps with one addition each; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Sliding window',
    idea: 'Move a right edge across the array, adding each number to the window total. Whenever the total reaches target, record the window length and shrink it from the left, subtracting, until it drops below target. Each index enters once and leaves at most once, so the work is O(n).',
    watch: ['best', 'sum', 'left', 'right'],
    listing: `function solve({ target, nums }) {
  let best = Infinity;
  let sum = 0;
  let left = 0;
  for (let right = 0; right < nums.length; right++) {
    sum += nums[right];
    while (sum >= target) {
      best = Math.min(best, right - left + 1);
      sum -= nums[left];
      left++;
    }
  }
  return best === Infinity ? 0 : best;
}`,
    notes: [
      header,
      N(2, 'Starts best, the shortest good length so far, at Infinity.', 'Any real length must beat it, and Infinity left at the end means "none found".', 'Infinity is larger than every possible length.', 'Starting at n + 1 works too, as a value no real answer can reach.', 'Running minimum with no candidate yet.'),
      N(3, 'Starts the window total at 0.', 'The window is empty before the first number joins.', 'sum always equals the total of nums[left..right].', 'Recomputing the window total each time would cost O(n) per step.', 'Keeping a running window sum.'),
      N(4, 'Puts the left edge of the window at index 0.', 'The window starts at the beginning of the array.', 'left only ever moves right, never back.', 'A deque is not needed: the window is just two indices.', 'The trailing pointer of a two-pointer window.'),
      N(5, 'Moves the right edge across every index.', 'Every possible run ends at some right edge.', 'right runs from 0 to the last index; each number joins once.', 'Fixing the left edge instead and growing right is the O(n²) version.', 'The leading pointer of a sliding window.'),
      N(6, 'Adds the new number at right to the window total.', 'The window now covers left..right.', 'One addition per step.', 'Summing the window again would undo the speed-up.', 'Growing a window by one element.'),
      N(7, 'Repeats while the window total reaches target.', 'A window that already reaches target might still reach it with fewer numbers.', 'The condition is re-checked after each shrink.', 'An if would shrink only once and could miss a shorter window.', 'Shrinking a window while it stays valid.'),
      N(8, 'Keeps the smaller of best and the current window length.', 'This window reaches target, so its length is a candidate.', 'The length of left..right is right - left + 1.', 'Recording after the shrink would measure a window that may be too small.', 'Updating a running minimum.'),
      N(9, 'Subtracts the leftmost number from the window total.', 'It is about to leave the window.', 'sum keeps matching nums[left..right] after left moves.', 'Forgetting this leaves sum too large and gives wrong, too-short answers.', 'Shrinking a window sum from the left.'),
      N(10, 'Moves the left edge one step right.', 'The leftmost number has left the window.', 'left never passes right + 1, since an empty window totals 0 and target is at least 1.', 'Moving left by more than one at a time would skip candidate windows.', 'Advancing the trailing pointer.'),
      N(13, 'Returns best, or 0 if no window reached target.', 'The problem asks for 0 when even the whole array is too small.', 'best still Infinity means no candidate was found.', 'Returning Infinity or -1 would not match the required 0.', 'Turning "not found" into the agreed answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'right moves n times and left moves at most n times in total, each with one addition or subtraction; only four numbers are kept.' },
  },
  teaching: {
    statement: 'You are given a target and an array nums of positive whole numbers. Find the length of the shortest contiguous subarray (a run of numbers next to each other) whose total is at least target. If no run reaches target, not even the whole array, return 0.',
    inputFormat: 'target: one whole number. nums: whole numbers separated by commas.',
    outputFormat: 'One whole number: the length of the shortest qualifying run, or 0.',
    intuition: 'All numbers are positive, so making a run longer only raises its total and making it shorter only lowers it. That means a window can grow on the right until it is big enough, then shrink on the left as long as it stays big enough, and neither edge ever needs to move back.',
    bruteForce: 'Sum every subarray from scratch: O(n³). Keeping a running sum per start and stopping at the first hit brings it to O(n²).',
    optimal: 'A sliding window with a running total: grow on the right, shrink from the left while the total reaches target, recording each length. O(n) time, O(1) space.',
    edgeCases: ['No run reaches target, even the whole array: answer 0.', 'A single number already reaches target: answer 1.', 'Only the whole array reaches target: answer n.', 'One number in the array (the smallest input).', 'In the original, target up to 10^9 and long arrays: a quadratic method is too slow, and in fixed-width languages the window total should be a 64-bit or careful int.'],
    mistakes: ['Shrinking with if instead of while, so a window that could lose several numbers loses only one.', 'Recording the length after shrinking instead of before, measuring a window that no longer reaches target.', 'Returning Infinity (or n + 1) instead of 0 when nothing qualifies.'],
    hints: ['All numbers are positive. What happens to a run\'s total when you add one more number? When you drop one?', 'If the run left..right reaches target, is there any point in extending right further before trying to drop numbers on the left?', 'How many times can each index enter and leave the window?'],
    interview: 'Point out that positivity is what makes the window valid: with negative numbers shrinking can raise the total and the window breaks (then prefix sums with a monotonic deque are used). Give the O(n) window, then mention the O(n log n) prefix-sum plus binary-search method as a follow-up the interviewer may ask for.',
  },
  examples: [
    { name: 'Shortest of several windows', raw: { target: '9', nums: '2, 1, 5, 2, 4, 3' }, why: 'No two neighbours reach 9 (the best pair is 5 + 2 = 7), but 5, 2, 4 and 2, 4, 3 do, so the answer is 3; the window grows and shrinks several times on the way.' },
    { name: 'Nothing reaches target', raw: { target: '100', nums: '3, 1, 4' }, why: 'Even the whole array totals 8, so the answer is 0.' },
    { name: 'One number is enough', raw: { target: '7', nums: '7' }, why: 'The smallest input: a single number that meets target gives 1.' },
    { name: 'Needs the whole array', raw: { target: '15', nums: '1, 2, 3, 4, 5' }, why: 'Only all five numbers together reach 15.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? randInt(rand, 1, 2) : randInt(rand, 1, MAXN);
    const nums = Array.from({ length: n }, (): number => randInt(rand, 1, LIM));
    const total = nums.reduce((a, b) => a + b, 0);
    const target = rand() < 0.15 ? randInt(rand, total + 1, Math.max(total + 1, MAX_TARGET)) : randInt(rand, 1, Math.min(MAX_TARGET, total));
    return { target: S(target), nums: nums.join(', ') };
  },
});
