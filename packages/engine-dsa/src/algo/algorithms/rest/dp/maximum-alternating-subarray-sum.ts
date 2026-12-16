import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 10;
const MAX_V = 20;

const header = solveNote(
  'returns the largest alternating sum (first element added, next subtracted, next added, …) over all non-empty subarrays',
  'nums',
  'A plain function is enough: one list in, one number out.',
  'Kadane-style problems where each element\'s sign depends on its position inside the chosen window.',
);

function draw(v: Vars, input: In): Viz {
  const marks: Record<string, number> = {};
  const n = input.nums.length;
  for (const name of ['i', 'j', 'k']) {
    const x = v[name];
    if (typeof x === 'number' && x >= 0 && x < n) marks[name] = x;
  }
  const i = marks['i'];
  const j = marks['j'];
  const range: [number, number] | null = i !== undefined && j !== undefined && j >= i ? [i, j] : null;
  return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
}

export const maximumAlternatingSubarraySum = problem<In, number>({
  id: 'maximum-alternating-subarray-sum',
  title: 'Maximum Alternating Subarray Sum',
  source: restCredit(689, 'Maximum Alternating Subarray Sum', [
    page('TakeUForward practice page: "Maximum Alternating Subarray Sum"', 'https://takeuforward.org/practice/dsa/maximum-alternating-subarray-sum'),
    doocs(2036, 'Maximum Alternating Subarray Sum'),
    leetcode('maximum-alternating-subarray-sum', 2036, 'Maximum Alternating Subarray Sum'),
  ]),
  family: 'dp',
  catalogueIds: ['t0689'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from -${S(MAX_V)} to ${S(MAX_V)}, separated by commas. 1 to ${S(MAX_N)} of them.` }],
  limits: `1–${S(MAX_N)} numbers, each from -${S(MAX_V)} to ${S(MAX_V)}. (The original allows 100,000 numbers from -100,000 to 100,000, so its answer needs a 64-bit integer; these keep every subarray visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: -MAX_V, hi: MAX_V });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const pre = [0];
    nums.forEach((x, t) => pre.push((pre[t] ?? 0) + (t % 2 === 0 ? x : -x)));
    let best = -Infinity;
    for (let a = 0; a < nums.length; a++) {
      for (let b = a + 1; b <= nums.length; b++) {
        const raw = (pre[b] ?? 0) - (pre[a] ?? 0);
        best = Math.max(best, a % 2 === 0 ? raw : -raw);
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Recompute every subarray from scratch',
    idea: 'Pick every start i and end j, then walk from i to j adding and subtracting in turn. Keep the largest result. Simple to trust, but each of the n²/2 subarrays is summed again from its start: O(n³).',
    watch: ['i', 'j', 'k', 'sum', 'sign', 'best'],
    listing: `function solve({ nums }) {
  let best = nums[0];
  let i, j, k, sum, sign;
  for (i = 0; i < nums.length; i++) {
    for (j = i; j < nums.length; j++) {
      sum = 0;
      sign = 1;
      for (k = i; k <= j; k++) {
        sum += sign * nums[k];
        sign = -sign;
      }
      if (sum > best) {
        best = sum;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at the first number.', 'The one-element subarray [nums[0]] is a real candidate, so best is never empty.', 'Its alternating sum is just nums[0].', 'Starting at 0 would be wrong when every number is negative.', 'Seeding a maximum with a real candidate.'),
      N(3, 'Declares the loop variables once.', 'Several names are watched; declaring them up front keeps tracing cheap.', 'let with no starting values; the loops set them.', 'Declaring them in each for header is more usual.', 'Loop variables declared before their loops.'),
      N(4, 'Picks the start i of the subarray.', 'The first element of the window always gets a plus sign.', 'i runs over every index.', 'Fixing the end first and walking left works as well.', 'The outer loop of an all-subarrays search.'),
      N(5, 'Picks the end j, from i onwards.', 'Every window i..j is a candidate, including single elements.', 'j runs from i to the last index.', 'Starting j at i + 1 would skip single-element windows.', 'Enumerating subarrays.'),
      N(6, 'Starts this window\'s sum at 0.', 'Each window is summed from scratch here.', 'A zero accumulator.', 'Carrying the sum from the previous j avoids this (the better approach).', 'Recomputing a value per candidate.'),
      N(7, 'Sets the sign of the window\'s first element to plus.', 'The pattern always starts with +, whatever the index i.', 'Sets sign to plus one.', 'Using (k - i) % 2 to pick the sign works without a variable.', 'Tracking an alternating pattern.'),
      N(8, 'Walks through the window from i to j.', 'Every element of the window contributes once.', 'k runs from i to j.', 'A prefix-sum formula gets each window in O(1), but needs care with signs.', 'The innermost loop of an O(n³) search.'),
      N(9, 'Adds or subtracts nums[k] according to its sign.', 'Positions 0, 2, 4, … of the window add; 1, 3, 5, … subtract.', 'sum += sign * nums[k].', 'An if on the sign is the same but longer.', 'Applying a sign pattern.'),
      N(10, 'Flips the sign for the next element.', 'The signs alternate.', 'sign becomes -sign.', 'Testing k - i for evenness avoids the variable.', 'Toggling a two-state flag.'),
      N(12, 'Checks whether this window beats the best so far.', 'Only a larger sum improves the answer.', 'Compares sum with best.', 'Math.max(best, sum) does the same in one line.', 'Keeping a running maximum.'),
      N(13, 'Records the new best.', 'This window has the largest alternating sum seen so far.', 'Copies sum into best.', 'Saving i and j too would let you print the window.', 'Updating a running maximum.'),
      N(17, 'Returns the largest alternating sum.', 'Every window has been tried.', 'best, the largest sum found.', 'Returning the window instead is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'There are about n²/2 windows and each is summed element by element again; only a few numbers are stored.' },
  },
  better: {
    name: 'Fix the start, extend the end, keep a running sum',
    idea: 'For a fixed start i, the sum of window i..j is the sum of window i..j-1 plus or minus nums[j]. So extend j one step at a time, updating the sum and flipping the sign, and compare after every step: O(n²).',
    watch: ['i', 'j', 'sum', 'sign', 'best'],
    listing: `function solve({ nums }) {
  let best = nums[0];
  let i, j, sum, sign;
  for (i = 0; i < nums.length; i++) {
    sum = 0;
    sign = 1;
    for (j = i; j < nums.length; j++) {
      sum += sign * nums[j];
      sign = -sign;
      best = Math.max(best, sum);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at the first number.', 'The single element nums[0] is a real window, so best is a real answer from the start.', 'Its alternating sum is nums[0].', 'Starting at 0 fails when all numbers are negative.', 'Seeding a maximum with a real candidate.'),
      N(3, 'Declares the loop variables once.', 'Declaring them up front keeps tracing cheap.', 'let with no starting values; the loops set them.', 'Declaring them in the for headers is more usual.', 'Loop variables declared before their loops.'),
      N(4, 'Picks the start i of the window.', 'With the start fixed, all its windows share one running sum.', 'i runs over every index.', 'Fixing the end and walking left works too.', 'The outer loop of an O(n²) scan.'),
      N(5, 'Starts the running sum for windows beginning at i.', 'No element has been added yet.', 'A zero accumulator for this start.', 'Recomputing per window is the O(n³) version.', 'Resetting a running total per start.'),
      N(6, 'The window\'s first element gets a plus sign.', 'The pattern always starts with +.', 'Sets sign to plus one.', '(j - i) % 2 can pick the sign instead.', 'Tracking an alternating pattern.'),
      N(7, 'Extends the window one element to the right.', 'Each j gives the window i..j.', 'j runs from i to the last index.', 'Walking j downwards would need a different sign rule.', 'Growing a window incrementally.'),
      N(8, 'Adds or subtracts nums[j] to get the sum of i..j.', 'The previous window\'s sum is reused, so this is one operation.', 'sum += sign * nums[j].', 'An if on the sign is longer.', 'Incremental update of a window value.'),
      N(9, 'Flips the sign for the next element.', 'The signs alternate.', 'sign becomes -sign.', 'Testing j - i for evenness avoids the variable.', 'Toggling a two-state flag.'),
      N(10, 'Keeps the larger of best and this window\'s sum.', 'Every window i..j is a candidate.', 'Math.max(best, sum).', 'An if (sum > best) does the same.', 'Updating a running maximum.'),
      N(13, 'Returns the largest alternating sum.', 'Every window has been considered once.', 'best, the largest sum found.', 'Returning i and j would answer "which window".', 'The end of a quadratic scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n starts extends its window up to n times with constant work; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Two-state Kadane: ending with a plus or with a minus',
    idea: 'For windows ending at i, track plus = the best sum where nums[i] is added, and minus = the best sum where nums[i] is subtracted. A plus-ending window either starts fresh at i or extends a minus-ending one; a minus-ending one must extend a plus-ending one. One pass, O(1) memory.',
    watch: ['i', 'nextPlus', 'nextMinus', 'plus', 'minus', 'ans'],
    listing: `function solve({ nums }) {
  const NEG = -1e15;
  let plus = nums[0];
  let minus = NEG;
  let ans = nums[0];
  let i, nextPlus, nextMinus;
  for (i = 1; i < nums.length; i++) {
    nextPlus = Math.max(minus + nums[i], nums[i]);
    nextMinus = plus - nums[i];
    plus = nextPlus;
    minus = nextMinus;
    ans = Math.max(ans, plus, minus);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Stores a "no such window" value far below any real sum.', 'At index 0 no window can end with a subtracted element.', '-10^15 is much smaller than any real alternating sum, yet adding a number to it stays exact.', '-Infinity also works but prints badly in a table of numbers.', 'A sentinel for an impossible state.'),
      N(3, 'plus: the best window ending at index 0 with nums[0] added.', 'That window is just [nums[0]].', 'Copies nums[0] into plus.', 'Starting the loop at 0 with plus = NEG would need special handling.', 'Seeding the first state of a two-state DP.'),
      N(4, 'minus: no window ending at index 0 can subtract nums[0].', 'A subtracted element always has a previous element in its window.', 'minus = NEG, the sentinel.', 'Using null would need a check before every addition.', 'Seeding an impossible state.'),
      N(5, 'Starts the answer at nums[0].', 'The single first element is a real window.', 'Copies nums[0] into ans.', 'Starting at 0 fails when every number is negative.', 'Seeding a maximum with a real candidate.'),
      N(6, 'Declares the loop variables once.', 'Several names are watched; declaring them up front keeps tracing cheap.', 'let with no starting values; the loop sets them.', 'Declaring nextPlus and nextMinus as const inside the loop is more usual.', 'Loop variables declared before their loop.'),
      N(7, 'Moves the window\'s end from index 1 to the last.', 'Each step builds the two states for i from those for i - 1.', 'i runs from 1 to n - 1.', 'Walking from the right with mirrored states also works.', 'One pass of a Kadane-style DP.'),
      N(8, 'Best window ending at i with nums[i] added.', 'Either the window starts at i, or nums[i] follows a subtracted element.', 'The larger of minus + nums[i] and nums[i] alone.', 'Forgetting the fresh start nums[i] would force windows to start at 0.', 'The "extend or restart" choice of Kadane.'),
      N(9, 'Best window ending at i with nums[i] subtracted.', 'It must extend a window whose last element was added.', 'plus - nums[i]; a restart is not allowed because a window cannot start with a minus.', 'Taking a max with -nums[i] would allow a window starting with a minus.', 'The forced transition of a two-state DP.'),
      N(10, 'Rolls plus forward to index i.', 'Both new values were computed from the old ones first.', 'plus = nextPlus.', 'Updating plus before computing nextMinus would use the wrong value.', 'Rolling two states forward.'),
      N(11, 'Rolls minus forward to index i.', 'The old minus is no longer needed.', 'minus = nextMinus.', 'A destructuring swap does both at once.', 'Rolling two states forward.'),
      N(12, 'Keeps the best answer so far.', 'The best window may end with either sign.', 'Math.max over ans, plus and minus.', 'Checking only plus would miss windows of even length.', 'Collecting the answer from every state.'),
      N(14, 'Returns the largest alternating sum.', 'Every end position and both sign states were considered.', 'ans holds the maximum.', 'Returning max(plus, minus) only covers windows ending at the last index.', 'Reading off a running maximum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the numbers with a constant number of operations each; only five numbers are kept.' },
  },
  teaching: {
    statement: 'The alternating sum of a non-empty contiguous subarray nums[i..j] adds its first element, subtracts its second, adds its third, and so on. Find the largest alternating sum over all such subarrays of nums.',
    inputFormat: 'nums: a list of whole numbers, which may be negative.',
    outputFormat: 'One whole number: the largest alternating sum of any non-empty subarray (a 64-bit integer in the original limits).',
    intuition: 'It is Kadane\'s maximum subarray with a twist: the sign of an element depends on its position within the window. Keep one best value for "the window\'s last element was added" and one for "it was subtracted".',
    bruteForce: 'Try every start and end and sum the window from scratch: O(n³); with a running sum per start, O(n²).',
    optimal: 'Two running states, plus and minus, updated per element: plus = max(minus + x, x), minus = old plus - x, and the answer is the largest state seen. O(n) time, O(1) memory.',
    edgeCases: ['A single number: the answer is that number, even if negative.', 'All negative numbers: the best may be a two-element window like [-5, -9] = 4, not a single element.', 'Numbers can be negative, so starting the answer at 0 is wrong.', 'Up to 100,000 numbers in the original: the quadratic scan is too slow there.'],
    mistakes: ['Letting a window start with a subtracted element.', 'Using the index parity in nums instead of the position inside the window.', 'Updating plus before using its old value for minus.'],
    hints: ['If a window ends with an added element, what could the element before it have been?', 'Can a window ending with a subtracted element start right there?'],
    interview: 'Show the O(n²) running-sum idea, then the two-state Kadane. Point out the 64-bit answer in the real limits and why a window may not start with a minus.',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '4, -3, 6, 2, -5, 1' }, why: 'The best window is 4, -3, 6: 4 - (-3) + 6 = 13. Extending it with 2 would subtract, so it stops there.' },
    { name: 'A single negative number', raw: { nums: '-7' }, why: 'Edge case: the only window is [-7], so the answer is -7, not 0.' },
    { name: 'All negative', raw: { nums: '-6, -2, -9' }, why: 'Subtracting a negative helps: -2 - (-9) = 7 beats every single element.' },
    { name: 'Rising values', raw: { nums: '1, 2, 3, 4' }, why: 'Each subtracted element is bigger than the one before it, so longer windows only lose: the best is the single 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const lo = rand() < 0.3 ? -MAX_V : -5;
    return { nums: Array.from({ length: n }, () => randInt(rand, lo, MAX_V)).join(', ') };
  },
});
