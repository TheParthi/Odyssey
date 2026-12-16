import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX = 10;

const header = solveNote(
  'returns the largest value of (smallest element × length) over all subarrays that contain index k',
  'nums and k',
  'A plain function; every approach is a scan over one array.',
  'Finding the widest stretch around a fixed point that keeps a high floor: a skyline rectangle, a stable signal window.',
);

export const maximumValueOfASubarray = problem<In, number>({
  id: 'maximum-value-of-a-subarray',
  title: 'Maximum Value of a Subarray',
  source: restCredit(902, 'Maximum Value Of A Subarray', [
    page('TakeUForward practice page: "Maximum Value Of A Subarray"', 'https://takeuforward.org/practice/dsa/maximum-value-of-a-subarray'),
    page('LeetCode 1793: "Maximum Score of a Good Subarray" (believed to be the same task)', 'https://leetcode.com/problems/maximum-score-of-a-good-subarray/'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0902'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `1 to ${String(MAX)} whole numbers from 1 to 10000, separated by commas.` },
    { name: 'k', label: 'Index k', hint: 'A position in the list, counted from 0. Every subarray tried must include it.' },
  ],
  limits: `1–${String(MAX)} numbers, each 1–10000; 0 ≤ k < number of values. (The original allows 100,000 numbers; ten keeps every subarray of the brute force readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: 1, hi: 10000 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 0, MAX - 1);
    if (!k.ok) return k;
    if (k.input >= a.input.length) return err('k', `k must be a position in the list: 0 to ${String(a.input.length - 1)}.`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    let answer = 0;
    for (const floor of nums) {
      if ((nums[k] ?? 0) < floor) continue;
      let a = k;
      let b = k;
      while (a > 0 && (nums[a - 1] ?? 0) >= floor) a--;
      while (b < nums.length - 1 && (nums[b + 1] ?? 0) >= floor) b++;
      answer = Math.max(answer, floor * (b - a + 1));
    }
    return answer;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = { k: input.k };
    for (const name of ['i', 'j', 't', 'lo', 'hi']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < input.nums.length) marks[name] = x;
    }
    const a = typeof v['lo'] === 'number' ? v['lo'] : v['i'];
    const b = typeof v['hi'] === 'number' ? v['hi'] : v['j'];
    const range: [number, number] | null = typeof a === 'number' && typeof b === 'number' && a <= b && b < input.nums.length ? [a, b] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Every subarray through k, minimum found by walking it',
    idea: 'Choose a left end i at or before k and a right end j at or after k. Walk the subarray to find its smallest element, multiply by its length, and keep the largest product. Simple, but each of the up to n²/4 subarrays costs a walk of up to n steps.',
    watch: ['i', 'j', 't', 'low', 'best'],
    listing: `function solve({ nums, k }) {
  let best = 0;
  let i = 0;
  let j = 0;
  let t = 0;
  let low = 0;
  for (i = 0; i <= k; i++) {
    for (j = k; j < nums.length; j++) {
      low = nums[i];
      for (t = i + 1; t <= j; t++) {
        if (nums[t] < low) {
          low = nums[t];
        }
      }
      best = Math.max(best, low * (j - i + 1));
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0.', 'Every real score is positive, so the first subarray replaces it.', 'A running maximum.', 'Starting with nums[k] (the one-element subarray) also works.', 'Keeping the best candidate seen so far.'),
      N(3, 'Declares i, the left end.', 'Declaring loop variables first keeps them visible in every step.', 'Reused by the outer loop.', 'A let in the loop header hides it between passes.', 'Listings that watch several counters.'),
      N(4, 'Declares j, the right end.', 'Together i and j name one subarray nums[i..j].', 'Reused by the middle loop.', 'Storing a length instead of an end works the same.', 'Enumerating subarrays by their ends.'),
      N(5, 'Declares t, the index that walks inside the subarray.', 'The brute force finds each minimum from scratch.', 'Reused by the inner loop.', 'Math.min(...nums.slice(i, j + 1)) would hide the walk.', 'Re-scanning a window.'),
      N(6, 'Declares low, the smallest element of the current subarray.', 'The score is low times the length.', 'Reset at the start of every subarray.', 'Keeping one running minimum per left end is the better approach.', 'Tracking a minimum over a window.'),
      N(7, 'Picks the left end i, from 0 up to k.', 'The subarray must contain k, so it cannot start after k.', 'i runs over 0..k.', 'Running i over every index and skipping bad ones wastes passes.', 'Enumerating windows that cover a fixed index.'),
      N(8, 'Picks the right end j, from k to the end.', 'The subarray must contain k, so it cannot end before k.', 'j runs over k..n - 1.', 'Starting j at i would include subarrays that miss k.', 'Enumerating windows that cover a fixed index.'),
      N(9, 'Starts low with the first element of the subarray.', 'The walk below lowers it where needed.', 'Copies nums[i] into low.', 'Starting at a huge number and walking from i also works.', 'Seeding a minimum.'),
      N(10, 'Walks the rest of the subarray, t from i + 1 to j.', 'Every element may be the smallest one.', 'Visits each index once.', 'Stopping early is impossible: any element may be smaller.', 'A full scan for a minimum.'),
      N(11, 'Checks whether nums[t] is smaller than low.', 'Only a smaller element changes the minimum.', 'A single comparison.', 'low = Math.min(low, nums[t]) does the same in one line.', 'Updating a running minimum.'),
      N(12, 'Takes nums[t] as the new minimum.', 'It is the smallest element seen in this subarray so far.', 'A plain assignment.', 'Storing its index would let us draw it.', 'Updating a running minimum.'),
      N(15, 'Scores the subarray and keeps the best score.', 'The value is the smallest element times the number of elements.', 'Length is j - i + 1; Math.max keeps the larger.', 'Storing the best ends too would allow showing the subarray.', 'Scoring a candidate against the best so far.'),
      N(18, 'Returns the best score found.', 'Every subarray through k has been scored.', 'best holds the largest product.', 'Returning the subarray instead is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Up to (k + 1)(n - k) subarrays, each walked in full for its minimum (up to n steps); only a few numbers are stored.' },
  },
  better: {
    name: 'Fix the left end, extend right with a running minimum',
    idea: 'Move the left end i from k down to 0, keeping the minimum of nums[i..k] as you go. For each i, extend the right end from k outward, lowering a running minimum one element at a time, so each subarray is scored in O(1).',
    watch: ['i', 'j', 'leftMin', 'low', 'best'],
    listing: `function solve({ nums, k }) {
  let best = 0;
  let leftMin = nums[k];
  let i = 0;
  let j = 0;
  let low = 0;
  for (i = k; i >= 0; i--) {
    leftMin = Math.min(leftMin, nums[i]);
    low = leftMin;
    for (j = k; j < nums.length; j++) {
      low = Math.min(low, nums[j]);
      best = Math.max(best, low * (j - i + 1));
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0.', 'Every real score is positive, so the first one replaces it.', 'A running maximum.', 'Starting with nums[k] works too.', 'Keeping the best candidate.'),
      N(3, 'Starts leftMin at nums[k].', 'leftMin will be the minimum of nums[i..k] as i moves left.', 'nums[k] is in every subarray, so it is the natural start.', 'Recomputing the left part for every i would cost O(n) each time.', 'A running minimum over a growing prefix.'),
      N(4, 'Declares i, the left end.', 'Declaring it first keeps it visible in every step.', 'Reused by the outer loop.', 'A let in the loop header hides it between passes.', 'Listings with watched loop counters.'),
      N(5, 'Declares j, the right end.', 'i and j name the subarray being scored.', 'Reused by the inner loop.', 'A let in the loop header hides it between passes.', 'Listings with watched loop counters.'),
      N(6, 'Declares low, the minimum of nums[i..j].', 'It is the score multiplier.', 'Restarted from leftMin for each i.', 'Walking the whole subarray again is the brute force.', 'Running minimum over a window.'),
      N(7, 'Moves the left end from k down to 0.', 'Going outward from k lets the left minimum be updated in one step.', 'i decreases by one each pass.', 'Going from 0 up to k would need the left minimum recomputed.', 'Growing a window in one direction.'),
      N(8, 'Lowers leftMin with the new left element.', 'leftMin is now the minimum of nums[i..k].', 'Math.min of the old value and nums[i].', 'An if test does the same.', 'Updating a running minimum.'),
      N(9, 'Starts low at leftMin for this left end.', 'The subarray nums[i..k] has minimum leftMin before any extension to the right.', 'Copies the value.', 'Starting at nums[i] would forget elements between i and k.', 'Seeding a running minimum.'),
      N(10, 'Moves the right end from k to the end.', 'Each step adds one element on the right.', 'j increases by one each pass.', 'Starting j at i would include subarrays that miss k.', 'Growing a window in the other direction.'),
      N(11, 'Lowers low with the new right element.', 'low is now the minimum of nums[i..j].', 'One Math.min per step, no re-walk.', 'Re-walking is the O(n³) brute force.', 'Updating a running minimum.'),
      N(12, 'Scores nums[i..j] and keeps the best.', 'Value = minimum × length.', 'Length is j - i + 1.', 'Storing the ends too would allow showing the winner.', 'Scoring a candidate.'),
      N(15, 'Returns the best score.', 'Every subarray through k has been scored once.', 'best holds the largest product.', 'Nothing else is needed.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the (k + 1)(n - k) subarrays is scored in O(1) thanks to two running minimums; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Grow outward from k, always toward the larger neighbour',
    idea: 'Start with the single element nums[k] and grow the window one element at a time. Always add the larger of the two neighbours, so the minimum falls as slowly as possible; score every window. For each possible minimum, this visits the widest window that keeps it, so the best score is seen.',
    watch: ['lo', 'hi', 'low', 'best'],
    listing: `function solve({ nums, k }) {
  const n = nums.length;
  let lo = k;
  let hi = k;
  let low = nums[k];
  let best = nums[k];
  while (lo > 0 || hi < n - 1) {
    if (lo === 0) {
      hi++;
    } else if (hi === n - 1) {
      lo--;
    } else if (nums[lo - 1] >= nums[hi + 1]) {
      lo--;
    } else {
      hi++;
    }
    low = Math.min(low, nums[lo], nums[hi]);
    best = Math.max(best, low * (hi - lo + 1));
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores n, the number of elements.', 'The window cannot grow past index n - 1.', 'Reads nums.length once.', 'Reading the length inline each time is the same.', 'Naming a bound for a pointer.'),
      N(3, 'Puts the left end lo on k.', 'Every window must contain k, so it starts there.', 'lo only ever moves left.', 'Starting at 0 and shrinking cannot keep the minimum under control.', 'Expanding a window around a centre.'),
      N(4, 'Puts the right end hi on k.', 'The first window is the single element nums[k].', 'hi only ever moves right.', 'Same reasoning as for lo.', 'Expanding a window around a centre.'),
      N(5, 'Starts low, the window minimum, at nums[k].', 'A one-element window has that element as its minimum.', 'Lowered as elements join.', 'Recomputing the minimum per window costs O(n) each time.', 'A running minimum over a growing window.'),
      N(6, 'Starts best at nums[k], the score of the one-element window.', 'nums[k] × 1 is a valid answer to beat.', 'A running maximum.', 'Starting at 0 also works since every score is positive.', 'Seeding a running maximum with a real candidate.'),
      N(7, 'Keeps growing while the window can still extend on some side.', 'Once it covers the whole array there is nothing left to add.', 'True while lo has room on the left or hi on the right.', 'A for loop over n - 1 steps does the same count.', 'A loop that adds exactly one element per pass.'),
      N(8, 'Checks whether the left side is used up.', 'Then the only way to grow is to the right.', 'lo is already at index 0.', 'Padding the array with zeros at both ends removes these edge checks.', 'Handling a window at the array edge.'),
      N(9, 'Grows the window to the right.', 'The left side has no element left to add.', 'hi increases by one.', 'There is no other choice here.', 'Forced expansion at an edge.'),
      N(10, 'Checks whether the right side is used up.', 'Then the only way to grow is to the left.', 'hi is already at the last index.', 'Padding with zeros would remove this check too.', 'Handling a window at the array edge.'),
      N(11, 'Grows the window to the left.', 'The right side has no element left to add.', 'lo decreases by one.', 'There is no other choice here.', 'Forced expansion at an edge.'),
      N(12, 'Checks whether the left neighbour is at least the right one.', 'Adding the larger neighbour keeps the minimum as high as possible.', 'Compares nums[lo - 1] with nums[hi + 1]; ties go left.', 'Ties could go right instead; both give the same best score.', 'The greedy choice of a two-pointer expansion.'),
      N(13, 'Grows the window to the left.', 'The left neighbour is the larger (or equal) one.', 'lo decreases by one.', 'Taking the smaller neighbour could drop the minimum too early.', 'Greedy expansion.'),
      N(15, 'Grows the window to the right.', 'The right neighbour is the larger one.', 'hi increases by one.', 'Taking the smaller neighbour could drop the minimum too early.', 'Greedy expansion.'),
      N(17, 'Updates the window minimum with the element that joined.', 'Only the new element can lower it; checking both ends covers either side.', 'Math.min of low, nums[lo] and nums[hi].', 'Tracking which side moved and reading only that one is the same.', 'Updating a running minimum.'),
      N(18, 'Scores the window and keeps the best.', 'Value = minimum × length, length = hi - lo + 1.', 'Math.max with the best so far.', 'Storing lo and hi of the best window would show it.', 'Scoring each window as it grows.'),
      N(20, 'Returns the best score.', 'The window has grown to the whole array, scoring every stage.', 'best holds the largest product.', 'Nothing else is needed for the answer.', 'The end of a two-pointer expansion.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each pass adds one element, so the loop runs exactly n - 1 times; only a few numbers are stored.' },
  },
  teaching: {
    statement: 'You get a list of positive numbers and a position k. The value of a subarray is its smallest element multiplied by its length. Among all subarrays that include position k, return the largest value.',
    inputFormat: 'nums: positive whole numbers. k: a position in the list, counted from 0.',
    outputFormat: 'One whole number: the largest (minimum × length) over subarrays containing position k.',
    intuition: 'Grow a window outward from k. When you must choose a side, take the larger neighbour, because the smaller one would pull the minimum down sooner. Every time the minimum is about to drop, the window is already as wide as that minimum allows, so the best answer is scored along the way.',
    bruteForce: 'Try every left end ≤ k and right end ≥ k, walking each subarray for its minimum: O(n³), or O(n²) with running minimums.',
    optimal: 'Two pointers expanding from k toward the larger neighbour, scoring each window: O(n) time, O(1) memory.',
    edgeCases: ['A single element: the answer is that element.', 'k at either end: the window can only grow one way.', 'Equal neighbours: either side may be taken first.', 'A very small element right next to k: it may still be worth including if the window gets long.'],
    mistakes: ['Allowing subarrays that do not contain k.', 'Moving toward the smaller neighbour, which drops the minimum too early.', 'Forgetting to score the single-element window nums[k].'],
    hints: ['If the window must grow by one, which neighbour hurts the minimum less?', 'For a fixed minimum value, which window containing k is best?'],
    interview: 'State the O(n²) running-minimum baseline, then the greedy outward expansion and why it never skips the best window for any minimum. A monotonic-stack "largest rectangle" solution restricted to windows covering k is a valid alternative.',
  },
  examples: [
    { name: 'Wide window beats tall one', raw: { nums: '3, 7, 4, 9, 2, 6', k: '3' }, why: 'The tall 9 alone scores 9; widening to 7, 4, 9 and then 3 keeps a decent minimum and scores more.' },
    { name: 'Single element', raw: { nums: '5', k: '0' }, why: 'The smallest input: the only subarray is [5], value 5.' },
    { name: 'k at the left end', raw: { nums: '2, 8, 8, 1', k: '0' }, why: 'The window can only grow to the right, so the left side is used up from the start.' },
    { name: 'k at the right end, ties', raw: { nums: '1, 6, 6, 6', k: '3' }, why: 'The window grows only to the left; equal values keep the minimum steady.' },
    { name: 'Right side used up first', raw: { nums: '4, 5, 3, 9, 8', k: '3' }, why: 'The right end reaches the last index early, then the window must grow left.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : MAX);
    const hi = rand() < 0.5 ? 9 : 10000;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: nums.join(', '), k: S(randInt(rand, 0, n - 1)) };
  },
});
