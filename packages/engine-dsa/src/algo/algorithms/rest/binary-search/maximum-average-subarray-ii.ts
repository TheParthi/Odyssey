import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the largest average of any run of at least k consecutive numbers in nums',
  'nums and k',
  'A plain function fits: a list and a minimum length go in, one real number comes out.',
  'Smoothing noisy readings: the best stretch of at least k days, weeks or samples by average value.',
);

/**
 * Three decimals. Every true answer is a fraction with denominator at most 8, and none of those lies
 * within 7·10⁻⁵ of a rounding boundary, while the binary search ends within 4·10⁻⁵ below the answer,
 * so the approximate and exact answers always print the same.
 */
function threePlaces(x: number): string {
  const r = Number(x.toFixed(3));
  return (r === 0 ? 0 : r).toFixed(3);
}

export const maximumAverageSubarrayII = problem<In, number>({
  id: 'maximum-average-subarray-ii',
  title: 'Maximum Average Subarray II',
  source: restCredit(555, 'Maximum Average Subarray II', [
    tufPage('maximum-average-subarray-ii', 'Maximum Average Subarray II'),
    doocs(644, 'Maximum Average Subarray II'),
    leetcode('maximum-average-subarray-ii', 644, 'Maximum Average Subarray II'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0555'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from -20 to 20, separated by commas. 1 to 8 of them.' },
    { name: 'k', label: 'Minimum length k', hint: 'A whole number from 1 up to the count of numbers.' },
  ],
  limits: '1–8 numbers, each from -20 to 20; 1 ≤ k ≤ n. The answer is printed to 3 decimals. (The original allows up to 10⁴ numbers from -10⁴ to 10⁴; eight keeps every pass readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: -20, hi: 20 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 8);
    if (!k.ok) return k;
    if (k.input > a.input.length) return err('k', `k cannot be more than the number of values (${S(a.input.length)}).`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    let top = -Infinity;
    for (let len = k; len <= nums.length; len++) {
      for (let start = 0; start + len <= nums.length; start++) {
        const avg = nums.slice(start, start + len).reduce((x, y) => x + y, 0) / len;
        top = Math.max(top, avg);
      }
    }
    return top;
  },
  format: (o) => threePlaces(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const key of ['i', 'j']) {
      const at = v[key];
      if (typeof at === 'number' && at >= 0 && at < input.nums.length) marks[key] = at;
    }
    const i = v['i'];
    const j = v['j'];
    const range: readonly [number, number] | null = typeof i === 'number' && typeof j === 'number' && i <= j && j < input.nums.length ? [i, j] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Average every window of length k or more',
    idea: 'Fix a start i, then stretch the end j to the right while keeping a running sum. Every window of at least k numbers gets its average compared with the best. Exact, but n numbers make about n²/2 windows.',
    watch: ['i', 'j', 'sum', 'best'],
    listing: `function solve({ nums, k }) {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      if (j - i + 1 >= k && sum / (j - i + 1) > best) {
        best = sum / (j - i + 1);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best below every possible average.', 'The first long-enough window must replace it, whatever its sign.', '-Infinity is smaller than any real number.', 'Starting at 0 would be wrong when every number is negative.', 'Running maximum with a safe sentinel.'),
      N(3, 'Picks the start index i of the windows to try.', 'Every window starts somewhere, so every start must be tried.', 'i runs from 0 to the last index.', 'Stopping at nums.length - k would skip starts that cannot fit k numbers.', 'The outer loop of an all-windows search.'),
      N(4, 'Resets the running sum for this start.', 'The windows for start i are built from scratch.', 'sum will grow as the end moves right.', 'Prefix sums would give any window\'s sum without a running total.', 'Rebuilding a running total per start.'),
      N(5, 'Moves the end index j right from i.', 'Each j gives one window nums[i..j].', 'j starts at i and grows to the last index.', 'Starting j at i + k - 1 would skip the short windows directly.', 'Extending a window one element at a time.'),
      N(6, 'Adds the new end value to the window sum.', 'The window nums[i..j] now includes nums[j].', 'sum grows by nums[j].', 'Summing the slice each time would cost O(n) per window.', 'Incremental window sums.'),
      N(7, 'Checks the window is long enough and beats the best average.', 'Only windows of at least k numbers count, and only a higher average improves the answer.', 'j - i + 1 is the window length; && stops before dividing when the window is too short.', 'Comparing sum * best-length cross products would avoid division.', 'Filtering and scoring candidates in one test.'),
      N(8, 'Stores this window\'s average as the new best.', 'It is the highest average seen among valid windows.', 'The sum divided by the length gives the average.', 'Keeping the window bounds too would let the picture show the best window.', 'Updating a running maximum.'),
      N(12, 'Returns the best average found.', 'Every window of length k or more has been scored.', 'best is a real number, printed to 3 decimals.', 'Returning the window itself is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'There are about n²/2 windows and each is extended from the previous one in O(1); only a few numbers are stored.' },
  },
  optimal: {
    name: 'Binary search on the average',
    idea: 'Guess an average mid. Some window of length ≥ k averages at least mid exactly when, after subtracting mid from every number, some such window has a sum ≥ 0, which one prefix-sum pass can check. The answer lies between the smallest and largest number, so 20 halvings of that range pin it closely enough for the 3 printed decimals.',
    watch: ['it', 'lo', 'hi', 'mid', 'i', 'cur', 'prev', 'minPrev', 'ok'],
    listing: `function solve({ nums, k }) {
  let lo = Math.min(...nums);
  let hi = Math.max(...nums);
  for (let it = 0; it < 20; it++) {
    const mid = (lo + hi) / 2;
    let cur = 0, prev = 0, minPrev = 0, ok = false;
    for (let i = 0; i < k; i++) {
      cur += nums[i] - mid;
    }
    if (cur >= 0) ok = true;
    for (let i = k; i < nums.length; i++) {
      cur += nums[i] - mid;
      prev += nums[i - k] - mid;
      minPrev = Math.min(minPrev, prev);
      if (cur - minPrev >= 0) ok = true;
    }
    if (ok) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Sets lo to the smallest number, an average that is surely reachable.', 'Any window\'s average is at least its smallest member, so the answer is at least min(nums).', 'Math.min over the spread list.', 'Starting at -20 (the input floor) also works but wastes halvings.', 'Bounding a binary search on a real-valued answer.'),
      N(3, 'Sets hi to the largest number, which no average can beat.', 'An average never exceeds the largest value in its window.', 'Math.max over the spread list.', 'A looser bound like 20 would still converge, just more slowly.', 'Bounding a binary search on a real-valued answer.'),
      N(4, 'Runs a fixed 20 halvings of the range [lo, hi].', 'The range is at most 40 wide, and 40 / 2²⁰ is under 4·10⁻⁵, fine enough for the 3 printed decimals (see the format note).', 'it counts the passes; nothing else depends on it.', 'Looping while hi - lo > 1e-6 also works but its pass count depends on the input.', 'Binary search on real numbers, where exact equality never comes.'),
      N(5, 'Picks mid, the average being tested this pass.', 'Testing the middle halves the range whichever way the test goes.', 'A plain real-number midpoint; no rounding is needed.', 'Math.floor would wrongly restrict the answer to whole numbers.', 'Every pass of a real-valued binary search.'),
      N(6, 'Resets cur, prev, minPrev and ok for this guess.', 'Subtracting mid from every value turns "average ≥ mid" into "sum ≥ 0"; cur is the shifted prefix sum up to the current end, prev the one k places behind, minPrev the smallest allowed prefix (0 = the empty prefix), ok whether any window qualified.', 'One declaration statement sets all four, so a pass starts with a single step.', 'Four separate let lines read the same but cost three more steps per pass.', 'Prefix sums of a shifted array with a running minimum, as in maximum-subarray problems.'),
      N(7, 'Adds the first k shifted values into cur.', 'The first window that is long enough is nums[0..k-1].', 'i runs over the first k indices.', 'Starting the main loop at 0 with a length check also works.', 'Seeding a sliding window.'),
      N(8, 'Adds one shifted value, nums[i] - mid.', 'cur becomes the shifted sum of the first i + 1 numbers.', 'Each value is reduced by mid before adding.', 'Shifting the whole array first would need a copy per pass.', 'Prefix sums on the fly.'),
      N(10, 'Marks mid reachable if the first k numbers already average at least mid.', 'Their shifted sum is cur; being ≥ 0 means their average is ≥ mid.', 'A plain sign test on cur; when true, ok becomes true.', 'Folding this into the main loop with minPrev would hide the special first window.', 'Checking the first full window.'),
      N(11, 'Moves the window end i from k to the last index.', 'Each end may pair with any start that leaves at least k numbers.', 'i runs over the remaining indices.', 'A nested loop over starts would bring back O(n²).', 'One pass with a running minimum.'),
      N(12, 'Extends cur with the new shifted value.', 'cur is now the shifted prefix sum up to i.', 'nums[i] - mid is added.', 'Nothing simpler keeps the prefix up to date.', 'Prefix sums on the fly.'),
      N(13, 'Extends prev by the value k places behind.', 'prev is now the shifted prefix up to i - k, the latest prefix a window ending at i may drop.', 'nums[i - k] - mid is added.', 'Storing all prefixes would let prev be read instead of rebuilt.', 'Keeping a lagging prefix sum.'),
      N(14, 'Keeps the smallest allowed prefix seen so far.', 'Subtracting the smallest prefix gives the largest window sum ending at i.', 'Math.min of the old minimum and the new prev.', 'A monotonic deque is overkill when only the minimum is needed.', 'Running minimum of earlier prefix sums.'),
      N(15, 'Marks mid reachable if the best window ending at i has shifted sum ≥ 0.', 'That window then averages at least mid and has length at least k.', 'cur - minPrev is that window\'s shifted sum.', 'Checking > 0 would reject windows whose average is exactly mid.', 'The feasibility test of binary search on an average.'),
      N(17, 'Asks whether mid was reachable.', 'The answer is then at least mid; otherwise it is below mid.', 'A plain test of the flag.', 'Comparing a returned best sum to 0 would also work.', 'Choosing a half in binary search on the answer.'),
      N(18, 'Raises lo to mid.', 'mid is reachable, so the answer is in [mid, hi].', 'Real-valued search: no +1, the bound just moves to mid.', 'lo = mid + 1 would skip non-integer answers.', 'Keeping the reachable half.'),
      N(20, 'Lowers hi to mid.', 'No window reaches mid, so the answer is below it.', 'The bound moves to mid with no -1.', 'hi = mid - 1 would skip answers just under mid.', 'Discarding the unreachable half.'),
      N(23, 'Returns lo, the largest average known to be reachable.', 'After 20 halvings, lo is within 4·10⁻⁵ below the true answer, which still prints the same to 3 decimals.', 'lo is always a reachable average, so it never overshoots.', 'Returning (lo + hi) / 2 is equally accurate.', 'Ending a real-valued binary search.'),
    ],
    complexity: { time: 'O(n log(R / ε))', space: 'O(1)', reason: 'Each of the 20 passes (log₂ of range over precision) does one O(n) prefix-sum check; only a handful of numbers are kept.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers and a length k, look at every run of consecutive numbers that is at least k long. Return the largest average any such run has. The answer is a real number; give it to 3 decimal places.',
    inputFormat: 'nums: whole numbers (they may be negative), separated by commas. k: the minimum run length, from 1 to the count of numbers.',
    outputFormat: 'One real number printed with 3 decimals: the best average of a run of at least k numbers.',
    intuition: 'Checking a guess is easier than finding the answer. "Is there a run of length ≥ k with average ≥ m?" becomes "is there such a run with sum ≥ 0 once m is subtracted from every number?", which prefix sums answer in one pass. Larger guesses are harder to meet, so binary search on m.',
    bruteForce: 'Try every start and stretch the end, keeping a running sum, and score every window of length ≥ k: O(n²) time, O(1) memory.',
    optimal: 'Binary search the average between min and max; each guess is checked in O(n) with shifted prefix sums and a running minimum: O(n log(R / ε)) time, O(1) memory.',
    edgeCases: ['Negative numbers: the best average can be negative, so the running best must start below every value.', 'k = n → only the whole list counts; the answer is its average.', 'k = 1 → the best run is just the largest single number.', 'All numbers equal → every run averages that value.'],
    mistakes: ['Only checking windows of exactly k numbers; longer windows can average more.', 'Using integer midpoints, which cannot reach fractional averages.', 'Letting a window shorter than k slip in by subtracting a prefix that is too recent.', 'Stopping the search on hi - lo > 0, which may never end with real numbers.'],
    hints: ['How does "average ≥ m" change if you subtract m from every number first?', 'For a window ending at i, which earlier prefix sum should you subtract to get the biggest sum, and how far back must it be?'],
    interview: 'Say up front that the answer is real-valued, so you will binary search with a fixed number of passes or an epsilon. Explain the shift-by-mid trick and why only prefixes at least k behind may be subtracted. Mention that the O(n²) scan is fine for small n.',
  },
  examples: [
    { name: 'Longer window wins', raw: { nums: '3, -8, 6, 2, 7, -1, 4', k: '2' }, why: 'The best run of at least 2 is 6, 2, 7 with average 5; a fractional search is needed and windows longer than k matter.' },
    { name: 'All negative', raw: { nums: '-5, -2, -9', k: '2' }, why: 'Every average is negative; the best is -3.5 from -5, -2, so the start value of best must be below everything.' },
    { name: 'k equals n', raw: { nums: '4, 1, 2', k: '3' }, why: 'Only the whole list counts, average 7/3 = 2.333; the extension loop never runs.' },
    { name: 'Single number', raw: { nums: '9', k: '1' }, why: 'The smallest input: the answer is the number itself, 9.000.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 4);
    const span = rand() < 0.5 ? 6 : 20;
    const nums = Array.from({ length: n }, () => randInt(rand, -span, span));
    const k = randInt(rand, 1, n);
    return { nums: nums.join(', '), k: S(k) };
  },
});
