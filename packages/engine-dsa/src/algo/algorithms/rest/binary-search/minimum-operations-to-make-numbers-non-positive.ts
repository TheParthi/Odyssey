import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly x: number;
  readonly y: number;
}

const header = solveNote(
  'returns the fewest operations after which every number is 0 or below, where one operation takes x from a chosen number and y from every other number',
  'nums, x and y',
  'A plain function fits: a list and two step sizes go in, one count comes out.',
  'Area damage with a focused bonus: a spell that hits one target hard and everything else lightly, and you want the fewest casts.',
);

/** Simulation: each operation hits the currently largest number. Independent of the listings. */
function simulate(nums: ReadonlyArray<number>, x: number, y: number): number {
  const v = [...nums];
  let ops = 0;
  while (v.some((a) => a > 0)) {
    let top = 0;
    for (let i = 1; i < v.length; i++) if ((v[i] ?? 0) > (v[top] ?? 0)) top = i;
    for (let i = 0; i < v.length; i++) v[i] = (v[i] ?? 0) - (i === top ? x : y);
    ops++;
  }
  return ops;
}

export const minimumOperationsToMakeNumbersNonPositive = problem<In, number>({
  id: 'minimum-operations-to-make-numbers-non-positive',
  title: 'Minimum Operations to Make Numbers Non-positive',
  source: restCredit(577, 'Minimum Operations to Make Numbers Non-positive', [
    tufPage('minimum-operations-to-make-elements-non-positive', 'Minimum Operations to Make Elements Non-positive'),
    doocs(2702, 'Minimum Operations to Make Numbers Non-positive'),
    leetcode('minimum-operations-to-make-numbers-non-positive', 2702, 'Minimum Operations to Make Numbers Non-positive'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0577'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 50, separated by commas. 1 to 6 of them.' },
    { name: 'x', label: 'Big step x', hint: 'A whole number from 2 to 20: what the chosen number loses in one operation.' },
    { name: 'y', label: 'Small step y', hint: 'A whole number from 1 up to x - 1: what every other number loses in one operation.' },
  ],
  limits: '1–6 numbers, each 1–50; 1 ≤ y < x ≤ 20. (The original allows up to 10⁵ numbers and values up to 10⁹; small values keep every count readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: 1, hi: 50 });
    if (!a.ok) return a;
    const x = intValue(raw['x'], 'x', 2, 20);
    if (!x.ok) return x;
    const y = intValue(raw['y'], 'y', 1, 19);
    if (!y.ok) return y;
    if (y.input >= x.input) return err('y', `y must be smaller than x (${S(x.input)}): the chosen number has to lose more than the others.`);
    return { ok: true, input: { nums: a.input, x: x.input, y: y.input } };
  },
  oracle({ nums, x, y }) {
    return simulate(nums, x, y);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    const i = v['i'];
    if (typeof i === 'number' && i >= 0 && i < input.nums.length) marks['i'] = i;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try 1, 2, 3, … operations',
    idea: 'With t operations every number loses at least t·y. A number still above t·y needs extra hits, each worth x - y more, so it needs ceil((a - t·y) / (x - y)) of the t operations aimed at it. Try t = 1, 2, 3, … and stop at the first t whose total demand fits in t. The number of tries grows with the values.',
    watch: ['t', 'i', 'need'],
    listing: `function solve({ nums, x, y }) {
  let t = 0;
  while (true) {
    t++;
    let need = 0;
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] > t * y) {
        need += Math.ceil((nums[i] - t * y) / (x - y));
      }
    }
    if (need <= t) {
      return t;
    }
  }
}`,
    notes: [
      header,
      N(2, 'Starts the operation count t at 0.', 'The loop raises t first, so the first count tested is 1.', 'Every number starts at 1 or more, so 0 operations never suffice.', 'Starting at 1 and incrementing at the bottom of the loop works the same.', 'Linear search over candidate answers.'),
      N(3, 'Repeats until some t is enough.', 't = ceil(max / y) always works, so the loop is sure to stop.', 'The exit is the return inside the loop.', 'A for loop up to ceil(max / y) states the bound explicitly.', 'Searching upwards for the first answer that works.'),
      N(4, 'Moves on to the next count of operations.', 'Smaller counts have already been shown to fall short.', 'The ++ operator raises t by exactly one.', 'Jumping by more would need a way back, which is what binary search does.', 'Stepping a candidate answer.'),
      N(5, 'Starts the total of hits needed for this t at 0.', 'Each t has its own demand, recomputed from scratch.', 'need adds up the targeted hits every number requires.', 'Reusing the old total would mix two different values of t.', 'Resetting state per candidate.'),
      N(6, 'Visits every number.', 'Each number may need some of the t operations aimed at it.', 'i runs over every index.', 'Sorting first would allow stopping at the first small number, a minor saving.', 'A feasibility pass over the input.'),
      N(7, 'Asks whether this number survives t rounds of the small step alone.', 'If t·y already brings it to 0 or below, it needs no targeted hits.', 'Compares the number with t·y.', 'Using >= would add a zero term and do no harm, but wastes a step.', 'Skipping items that are already handled.'),
      N(8, 'Adds the targeted hits this number needs.', 'Each targeted hit removes x - y more than a background hit, so the leftover a - t·y needs ceil(leftover / (x - y)) of them.', 'Math.ceil rounds up because a partial hit still costs a whole operation.', 'Integer form: Math.floor((left + d - 1) / d) gives the same.', 'Turning a leftover amount into a count of fixed-size steps.'),
      N(11, 'Asks whether all targeted hits fit into t operations.', 'Each operation targets exactly one number, so at most t targeted hits are available.', 'Compares the total demand with t.', 'Checking need === t would miss counts that leave spare operations.', 'The feasibility test for a candidate answer.'),
      N(12, 'Returns t, the first count that is enough.', 'Every smaller t was tried and fell short.', 'The loop and the function stop here.', 'Continuing upward would only find larger counts that also work.', 'Early exit from an upward search.'),
    ],
    complexity: { time: 'O(n · M / y)', space: 'O(1)', reason: 'The answer is at most ceil(M / y), M being the largest number, and each tried t costs an O(n) pass; only counters are stored.' },
  },
  optimal: {
    name: 'Binary search on the number of operations',
    idea: 'If t operations are enough, t + 1 are too (one more background hit never hurts). So the counts that work form a range [answer, ∞), and the same O(n) demand check can be binary searched between 1 and ceil(max / y).',
    watch: ['lo', 'hi', 'mid', 'i', 'need'],
    listing: `function solve({ nums, x, y }) {
  let lo = 1;
  let hi = Math.ceil(Math.max(...nums) / y);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    let need = 0;
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] > mid * y) {
        need += Math.ceil((nums[i] - mid * y) / (x - y));
      }
    }
    if (need <= mid) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Sets lo to 1, the fewest operations that could possibly work.', 'Every number is at least 1, so at least one operation is needed.', 'lo is the left end of the range of counts still in doubt.', 'Starting at 0 is also correct, just one value wider.', 'Opening a binary search on the answer.'),
      N(3, 'Sets hi to ceil(max / y), a count that surely works.', 'After that many operations even the largest number has lost at least its own value through the small step alone.', 'Math.ceil rounds up so the bound is a whole count.', 'ceil(max / y) is tight enough; something like max itself also works but adds probes.', 'Bounding a binary search on the answer.'),
      N(4, 'Keeps probing while lo and hi differ.', 'When they meet, that single count is the first one that works.', 'Each pass either keeps mid (hi = mid) or drops it (lo = mid + 1), so the range shrinks.', 'lo <= hi with a separate answer variable is an equally valid style.', 'First-true binary search.'),
      N(5, 'Picks mid, the count to test this round.', 'Testing the middle halves the doubt whatever the outcome.', 'Math.floor keeps mid a whole count and below hi.', 'Rounding up here with hi = mid would loop forever.', 'Every binary search step.'),
      N(6, 'Starts the targeted-hit demand for mid at 0.', 'Each probe recomputes the demand for its own count.', 'need will add up every number\'s required targeted hits.', 'Reusing a previous probe\'s total would be wrong: the leftovers depend on mid.', 'Resetting state per probe.'),
      N(7, 'Visits every number.', 'Each one may need part of the mid operations aimed at it.', 'i runs over every index.', 'Stopping once need passes mid would save a little work.', 'A feasibility pass over the input.'),
      N(8, 'Asks whether this number outlasts mid background hits.', 'Only numbers above mid·y need targeted hits.', 'Compares nums[i] with mid·y.', 'Taking Math.max(0, …) inside the sum avoids the branch.', 'Skipping items already handled.'),
      N(9, 'Adds ceil(leftover / (x - y)) targeted hits.', 'A targeted hit takes x instead of y, so each one removes x - y extra.', 'Math.ceil rounds a partial hit up to a whole operation.', 'The all-integer form (left + d - 1) / d floored avoids floating point.', 'Converting an amount into a count of fixed-size steps.'),
      N(12, 'Asks whether mid operations cover all targeted hits.', 'Each operation targets one number, so there are exactly mid targeted hits to hand out.', 'Compares the demand with mid.', 'need < mid would wrongly reject a perfect fit.', 'The feasibility test of a binary search on the answer.'),
      N(13, 'Pulls hi down to mid.', 'mid works, so the answer is mid or fewer.', 'hi keeps mid inside the range because it might be the answer.', 'hi = mid - 1 would lose mid when it is the answer.', 'Narrowing towards the first count that works.'),
      N(15, 'Pushes lo past mid.', 'mid falls short, and so does every smaller count.', 'lo becomes mid + 1.', 'lo = mid would stall when lo and hi are neighbours.', 'Discarding counts that do not work.'),
      N(18, 'Returns lo, the fewest operations that work.', 'lo and hi met at the first count that passes the check.', 'lo equals hi here.', 'Returning hi is the same value.', 'The end of a first-true binary search.'),
    ],
    complexity: { time: 'O(n log(M / y))', space: 'O(1)', reason: 'The range 1..ceil(M / y) is halved each pass, about log₂(M / y) passes, each an O(n) demand check; only counters are stored.' },
  },
  teaching: {
    statement: 'You have a list of positive whole numbers and two step sizes x > y. In one operation you choose one number: it decreases by x and every other number decreases by y. Find the fewest operations after which every number is 0 or negative.',
    inputFormat: 'nums: positive whole numbers separated by commas. x: the big step. y: the small step, smaller than x.',
    outputFormat: 'One whole number: the minimum count of operations that brings every number to 0 or below.',
    intuition: 'Think of each operation as a background hit of y on everybody plus a bonus of x - y on one chosen number. After t operations everyone has lost t·y; whatever is left must be covered by bonuses, and only t bonuses exist. That check is easy, and more operations never hurt, so binary search on t.',
    bruteForce: 'Try t = 1, 2, 3, … and stop at the first t where the bonuses needed, sum of ceil((a - t·y) / (x - y)) over numbers above t·y, fit into t: O(n · M / y) time.',
    optimal: 'Binary search t between 1 and ceil(max / y) using the same O(n) check: O(n log(M / y)) time, O(1) memory.',
    edgeCases: ['A single number → the answer is ceil(a / x), since every operation can target it.', 'All numbers already small enough for the background step alone → the answer is ceil(max / y) or less.', 'x - y = 1 → each bonus is worth only 1, so bonuses run out fast.', 'Large y close to x → nearly every number is handled by the background step.'],
    mistakes: ['Dividing the leftover by x instead of x - y; the y part is already counted in the background.', 'Rounding the needed hits down instead of up.', 'Counting a number that is already at or below t·y as needing a hit.', 'Simulating one operation at a time, which is far too slow for values up to 10⁹.'],
    hints: ['Split one operation into "y off everyone" plus "an extra x - y off one number".', 'If 7 operations are enough, are 8 enough? What does that let you search?'],
    interview: 'State the monotonicity (more operations never hurt), then the counting check, then the bounds lo = 1 and hi = ceil(max / y). Mention using integer ceiling and 64-bit arithmetic, since t·y can reach 10¹⁸ at full limits.',
  },
  examples: [
    { name: 'Mixed sizes', raw: { nums: '11, 4, 19, 7', x: '5', y: '2' }, why: 'Only the two larger numbers need targeted hits; 5 operations are the fewest, and several probes fail first.' },
    { name: 'One number', raw: { nums: '13', x: '4', y: '1' }, why: 'Every operation can target the only number: ceil(13 / 4) = 4.' },
    { name: 'Bonus of 1', raw: { nums: '9, 9, 9', x: '3', y: '2' }, why: 'Each targeted hit is worth only 1 more than the background, so the answer, 4, is near ceil(9 / 2) = 5.' },
    { name: 'Background is enough at once', raw: { nums: '3, 1', x: '6', y: '3' }, why: 'ceil(3 / 3) = 1, so the binary search range is a single count and the loop never runs: one operation.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const top = rand() < 0.5 ? 12 : 30;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, top));
    const x = randInt(rand, 2, 10);
    const y = randInt(rand, 1, x - 1);
    return { nums: nums.join(', '), x: S(x), y: S(y) };
  },
});
