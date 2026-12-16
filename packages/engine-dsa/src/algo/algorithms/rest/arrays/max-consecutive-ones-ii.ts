import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the longest run of 1s that can be made by turning at most one 0 into a 1',
  'nums',
  'A plain function is enough; the whole state is a few counters.',
  'Streak questions with one allowed exception: one missed day, one faulty reading.',
);

/** The longest run of 1s in a, counted the plainest way. */
function longestRun(a: ReadonlyArray<number>): number {
  let best = 0;
  let cur = 0;
  for (const x of a) {
    cur = x === 1 ? cur + 1 : 0;
    best = Math.max(best, cur);
  }
  return best;
}

export const maxConsecutiveOnesII = problem<In, number>({
  id: 'max-consecutive-ones-ii',
  title: 'Max Consecutive Ones II',
  source: restCredit(415, 'Max Consecutive Ones II', [
    page('TakeUForward practice page: "Max Consecutive Ones II"', 'https://takeuforward.org/practice/dsa/max-consecutive-ones-ii'),
    doocs(487, 'Max Consecutive Ones II'),
    leetcode('max-consecutive-ones-ii', 487, 'Max Consecutive Ones II'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0415'],
  fields: [{ name: 'nums', label: 'Bits', hint: 'Only 0s and 1s, separated by commas or spaces. 1 to 12 of them.' }],
  limits: '1–12 values, each 0 or 1. (The original allows up to 100,000 values; twelve keeps every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: 0, hi: 1 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let best = longestRun(nums);
    nums.forEach((x, i) => {
      if (x === 0) {
        const c = nums.slice();
        c[i] = 1;
        best = Math.max(best, longestRun(c));
      }
    });
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const lo = typeof v['left'] === 'number' ? v['left'] : typeof v['i'] === 'number' ? v['i'] : null;
    const hi = typeof v['right'] === 'number' ? v['right'] : typeof v['j'] === 'number' ? v['j'] : null;
    const marks: Record<string, number> = {};
    if (typeof v['left'] === 'number' && v['left'] < input.nums.length) marks['left'] = v['left'];
    if (typeof v['right'] === 'number') marks['right'] = v['right'];
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    const range: readonly [number, number] | null = lo !== null && hi !== null && lo <= hi && hi < input.nums.length ? [lo, hi] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Grow a window from every start',
    idea: 'From each starting index, walk right counting the 0s met. The run is fine while at most one 0 is inside; the moment a second 0 appears, this start can grow no further. Keep the longest length seen. Simple, but about n²/2 steps.',
    watch: ['i', 'j', 'zeros', 'best'],
    listing: `function solve({ nums }) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let zeros = 0;
    for (let j = i; j < nums.length; j++) {
      if (nums[j] === 0) {
        zeros++;
      }
      if (zeros > 1) {
        break;
      }
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best length at 0.', 'Nothing has been measured yet; any real window is at least 1 long.', 'A plain number that only ever grows.', 'Starting at 1 would also work since the list is never empty, but 0 needs no argument.', 'Keeping a running maximum.'),
      N(3, 'Picks the start of the window, i.', 'The best run could start at any index, so every start is tried.', 'i walks from 0 to the last index.', 'A smarter method never restarts from scratch; this one does, to stay obvious.', 'The outer loop of an all-windows search.'),
      N(4, 'Resets the count of 0s for this start.', 'Each start begins an empty window with no 0s inside.', 'A fresh counter declared inside the outer loop.', 'Reusing one counter across starts would carry 0s from an old window.', 'Per-start state in a nested search.'),
      N(5, 'Extends the window one cell to the right, to j.', 'Each extension is one candidate window [i, j].', 'j runs from i towards the end, stopping early on a second 0.', 'Looping j to the end without the break would still be correct but slower.', 'Growing a window from a fixed left edge.'),
      N(6, 'Checks whether the new cell holds a 0.', 'Only 0s cost anything: each one would have to be flipped.', 'A strict comparison with 0.', 'Adding 1 - nums[j] to the counter does the same without a branch.', 'Counting the bad items inside a window.'),
      N(7, 'Counts one more 0 inside the window.', 'The window now needs one more flip to become all 1s.', 'The counter grows by one.', 'Storing the 0 positions instead would also tell which cell to flip.', 'Updating a window\'s cost.'),
      N(9, 'Checks whether the window now holds two 0s.', 'Only one flip is allowed, so two 0s make this window, and every longer one from i, invalid.', 'Compares the counter with the allowance of 1.', 'For "at most k flips" the 1 here becomes k.', 'Stopping a window as soon as it breaks the rule.'),
      N(10, 'Stops growing windows from this start.', 'Any wider window from i also contains both 0s, so none of them can count.', 'break leaves only the inner loop; the next start is tried.', 'continue would wrongly keep extending a broken window.', 'Early exit from a search that can only get worse.'),
      N(12, 'Records the window length if it is the longest so far.', 'The window [i, j] has at most one 0, so flipping it makes j - i + 1 ones in a row.', 'Math.max keeps the larger of the old best and this length.', 'An if (len > best) best = len; does the same.', 'Updating a running maximum.'),
      N(15, 'Returns the longest valid window length.', 'Every start and every valid end has been measured.', 'best holds the largest length recorded.', 'Returning the window bounds would answer "where", not "how long".', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n starts may walk to the end of the list, about n²/2 cells in the worst case; only counters are stored.' },
  },
  optimal: {
    name: 'Sliding window that allows one 0',
    idea: 'Move a right edge across the list once, counting the 0s inside the window. When a second 0 enters, move the left edge forward until one 0 has left again. The window always holds at most one 0, so its width is a valid run; keep the widest.',
    watch: ['left', 'right', 'zeros', 'best'],
    listing: `function solve({ nums }) {
  let left = 0;
  let zeros = 0;
  let best = 0;
  for (let right = 0; right < nums.length; right++) {
    if (nums[right] === 0) {
      zeros++;
    }
    while (zeros > 1) {
      if (nums[left] === 0) {
        zeros--;
      }
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Puts the left edge of the window at index 0.', 'The window starts at the beginning and only ever moves right.', 'left is an index into nums.', 'Restarting left for every right would bring back the O(n²) search.', 'Opening a sliding window.'),
      N(3, 'Starts the count of 0s inside the window at 0.', 'The window is empty, so it holds no 0s yet.', 'A counter kept in step with the window edges.', 'Recounting the window each time would cost O(n) per step.', 'Tracking a window\'s cost incrementally.'),
      N(4, 'Starts the best width at 0.', 'No window has been measured yet.', 'A number that only grows.', 'Any value below 1 works, since every list has at least one cell.', 'Keeping a running maximum.'),
      N(5, 'Moves the right edge one cell further.', 'Each cell gets one chance to join the window; the right edge never goes back.', 'right walks from 0 to the last index.', 'A while loop with a manual right++ is the same thing.', 'Driving a sliding window from its right edge.'),
      N(6, 'Checks whether the cell that just joined is a 0.', 'A joining 0 uses up the one allowed flip.', 'A strict comparison with 0.', 'zeros += 1 - nums[right] avoids the branch.', 'Updating a window\'s cost as it grows.'),
      N(7, 'Counts the 0 that joined the window.', 'The window now needs one more flip.', 'The counter grows by one.', 'Remembering the last 0\'s index lets left jump straight past it instead.', 'Growing a window\'s cost.'),
      N(9, 'Keeps shrinking while the window holds two 0s.', 'A window with two 0s would need two flips, which is not allowed.', 'The loop stops as soon as zeros is back to 1.', 'Moving left once per right (never shrinking fully) gives the "window never shrinks" variant.', 'Restoring a sliding window\'s rule.'),
      N(10, 'Checks whether the cell leaving on the left is a 0.', 'Only a leaving 0 lowers the count of 0s inside.', 'Looks at nums[left] before left moves past it.', 'Checking after left++ would look at the wrong cell.', 'Shrinking a window and keeping its cost right.'),
      N(11, 'Removes that 0 from the count.', 'The 0 is no longer inside the window.', 'The counter drops by one.', 'Nothing simpler keeps the count in step with the window.', 'Updating a window\'s cost as it shrinks.'),
      N(13, 'Moves the left edge one cell to the right.', 'The leftmost cell leaves the window.', 'left grows by one.', 'Jumping left to just after the earlier 0 is a faster variant.', 'Shrinking a sliding window.'),
      N(15, 'Records the window width if it is the widest so far.', 'The window now holds at most one 0, so flipping it gives right - left + 1 ones in a row.', 'Math.max keeps the larger value.', 'An if (width > best) best = width; does the same.', 'Updating a running maximum.'),
      N(17, 'Returns the widest valid window.', 'Every right edge has been tried with the smallest valid left edge.', 'best holds the answer.', 'Returning the bounds too would show which 0 to flip.', 'The end of a sliding-window scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Both edges only move right and each moves at most n times, so the total work is at most 2n steps; three counters are stored.' },
  },
  teaching: {
    statement: 'You get a row of bits (each 0 or 1). You may change at most one 0 into a 1, or change nothing. Return the length of the longest block of neighbouring 1s you can end up with.',
    inputFormat: 'nums: a non-empty list whose entries are all 0 or 1.',
    outputFormat: 'One number: the longest possible run of consecutive 1s.',
    intuition: 'After the flip, the run of 1s is a stretch of the original list that held at most one 0. So the question becomes: what is the longest stretch containing at most one 0? A window that keeps that rule can be slid across the list once.',
    bruteForce: 'From every start, extend to the right until a second 0 appears and keep the longest length: O(n²) time, O(1) memory.',
    optimal: 'Slide a window, shrinking it from the left whenever it holds two 0s; the widest window seen is the answer: O(n) time, O(1) memory.',
    edgeCases: ['A single value → the answer is 1 (a 0 can be flipped, a 1 is already a run).', 'All 1s → nothing needs flipping; the answer is the whole length.', 'All 0s → only one can be flipped, so the answer is 1.', 'With 100,000 values the quadratic search is too slow; the window is linear.'],
    mistakes: ['Shrinking only once instead of until the window holds one 0 (with an allowance of 1 it happens to work, but not for k flips).', 'Forgetting the case where there are no 0s at all.', 'Measuring the window before shrinking it, so a window with two 0s gets counted.'],
    hints: ['After the flip, which stretch of the original list became the run of 1s? How many 0s could it have held?', 'If a stretch holds two 0s, can any longer stretch with the same start be valid?', 'Can you keep the count of 0s up to date as the window edges move, instead of recounting?'],
    interview: 'Restate it as "longest subarray with at most one 0". Give the O(n²) start-by-start scan, then the sliding window. A common follow-up: the bits arrive as an endless stream, so you cannot go back — keep only the index of the last 0 and the current window start.',
  },
  examples: [
    { name: 'Second 0 forces a shrink', raw: { nums: '1, 0, 1, 1, 0, 1' }, why: 'When the second 0 arrives the window must drop a 1 and then the first 0; the best is 4 (flip either 0).' },
    { name: 'Single value', raw: { nums: '0' }, why: 'The smallest input: flipping the lone 0 gives a run of 1.' },
    { name: 'All 1s', raw: { nums: '1, 1, 1' }, why: 'No 0 to flip; the answer is the whole list, 3.' },
    { name: 'Separated blocks', raw: { nums: '1, 1, 0, 0, 1, 1, 1, 0, 1' }, why: 'Two 0s in a row cannot both be bridged; the best bridges the last 0: 1, 1, 1, (0), 1 → 5.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const p = rand();
    const nums = Array.from({ length: n }, () => (rand() < p ? 1 : 0));
    return { nums: nums.join(', ') };
  },
});
