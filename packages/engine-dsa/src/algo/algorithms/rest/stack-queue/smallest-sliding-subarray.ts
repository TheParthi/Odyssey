import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX_N = 8;

const header = solveNote(
  'returns, for every window of k neighbouring values, the length of the shortest piece that must be sorted to make the window sorted',
  'nums and the window length k',
  'A plain function is enough; each window is handled on its own.',
  'Sliding-window reports where each window needs a small sortedness measure.',
);

const nm = (v: unknown): number | null => (typeof v === 'number' ? v : null);

export const smallestSlidingSubarray = problem<In, number[]>({
  id: 'smallest-sliding-subarray',
  title: 'Smallest Sliding Subarray',
  source: restCredit(813, 'Smallest Sliding Subarray', [tufPage('smallest-sliding-subarray', 'Smallest Sliding Subarray')]),
  family: 'stack-queue',
  catalogueIds: ['t0813'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `Whole numbers from 1 to 100, separated by commas. 1 to ${S(MAX_N)} of them.` },
    { name: 'k', label: 'Window length k', hint: 'A whole number from 1 up to how many numbers there are.' },
  ],
  limits: `1–${S(MAX_N)} numbers, each 1–100; k from 1 to the number of values. (The original allows 1000 numbers up to 10⁶.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: 100 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, MAX_N);
    if (!k.ok) return k;
    if (k.input > a.input.length) return err('k', `k is ${S(k.input)} but there are only ${S(a.input.length)} numbers; k must be at most that.`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const isSorted = (xs: number[]): boolean => xs.every((x, i) => i === 0 || (xs[i - 1] ?? 0) <= x);
    const answers: number[] = [];
    for (let s = 0; s + k <= nums.length; s++) {
      const win = nums.slice(s, s + k);
      let found = 0;
      if (!isSorted(win)) {
        for (let len = 2; len <= k && found === 0; len++) {
          for (let l = 0; l + len <= k; l++) {
            const piece = win.slice(l, l + len).sort((x, y) => x - y);
            if (isSorted([...win.slice(0, l), ...piece, ...win.slice(l + len)])) {
              found = len;
              break;
            }
          }
        }
      }
      answers.push(found);
    }
    return answers;
  },
  format: (o) => o.join(', '),
  pic(v, input) {
    const s = nm(v['s']);
    const range: [number, number] | null = s !== null && s + input.k <= input.nums.length ? [s, s + input.k - 1] : null;
    const marks: Record<string, number> = {};
    const i = nm(v['i']);
    if (i !== null && range !== null && i >= range[0] && i <= range[1]) marks['i'] = i;
    const stack = Array.isArray(v['stack']) ? (v['stack'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
    const left = nm(v['left']);
    const right = nm(v['right']);
    const best: [number, number] | null = range !== null && left !== null && right !== null && left < right && left >= range[0] && right <= range[1] ? [left, right] : null;
    return arrayViz(input.nums, { marks, highlight: stack, range, best });
  },
  brute: {
    name: 'Sort a copy of every window and compare',
    idea: 'For each window, sort a copy. The first position where the window and its sorted copy differ is where the piece must start, the last such position is where it must end. If they never differ, the window is already sorted. Sorting costs O(k log k) per window.',
    watch: ['s', 'win', 'sorted', 'left', 'right', 'out'],
    pic(v, input) {
      const s = nm(v['s']);
      const range: [number, number] | null = s !== null && s + input.k <= input.nums.length ? [s, s + input.k - 1] : null;
      const marks: Record<string, number> = {};
      const left = nm(v['left']);
      const right = nm(v['right']);
      if (range !== null && left !== null && left < input.k) marks['left'] = range[0] + left;
      if (range !== null && right !== null && right >= 0) marks['right'] = range[0] + right;
      return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
    },
    listing: `function solve({ nums, k }) {
  const out = [];
  for (let s = 0; s + k <= nums.length; s++) {
    const win = nums.slice(s, s + k);
    const sorted = win.slice().sort((a, b) => a - b);
    let left = 0;
    while (left < k && win[left] === sorted[left]) {
      left++;
    }
    if (left === k) {
      out.push(0);
      continue;
    }
    let right = k - 1;
    while (win[right] === sorted[right]) {
      right--;
    }
    out.push(right - left + 1);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts out, the list of answers, one per window.', 'There are n - k + 1 windows and each gets a length.', 'Each pass of the window loop pushes one number.', 'Pre-sizing the array works too but needs an index.', 'Collecting one result per window.'),
      N(3, 'Slides the window start s from 0 to the last start that fits.', 'Every window of k neighbouring values needs an answer.', 's + k <= nums.length keeps the whole window inside the array.', 'Looping to nums.length - 1 would build short windows at the end.', 'Enumerating fixed-length windows.'),
      N(4, 'Copies the current window into win.', 'The window is compared with its own sorted version.', 'slice(s, s + k) copies k values without touching nums.', 'Indexing nums with an offset avoids the copy but makes every index harder to read.', 'Taking a window as its own array.'),
      N(5, 'Makes a sorted copy of the window, sorted.', 'Where the window already agrees with its sorted order, nothing needs to move.', 'slice copies; the comparator a - b sorts numbers by value.', 'Sorting win itself would destroy the order we compare against.', 'The "sort and compare" baseline for sortedness questions.'),
      N(6, 'Starts left at the first position of the window.', 'left will stop at the first place the two copies differ.', 'A plain counter from 0.', 'findIndex would do the same in one call but hides the scan.', 'Scanning for a first mismatch.'),
      N(7, 'Moves left forward while the window matches its sorted copy.', 'Matching values at the front are already in their final places.', 'Stops at the first difference or at the end of the window.', 'Dropping left < k would read past the end of a sorted window.', 'Finding the start of the unsorted part.'),
      N(8, 'Steps left one place to the right.', 'This position already holds the right value.', 'left grows by one.', 'Nothing simpler moves a scan pointer.', 'Advancing a scan pointer.'),
      N(10, 'Checks whether the whole window matched.', 'Then the window is already sorted.', 'left reached k only if no position differed.', 'Comparing the arrays as joined strings works but is slower and less clear.', 'Handling the "already sorted" case first.'),
      N(11, 'Records 0 for this window.', 'Nothing needs sorting.', 'push appends 0 to out.', 'Recording 1 would claim a piece of length one is needed, which changes nothing.', 'The trivial answer for a sorted window.'),
      N(12, 'Skips to the next window.', 'The rest of the loop body finds the end of an unsorted piece, which does not exist here.', 'continue jumps to the next s.', 'An else block around the rest works the same.', 'Early continue in a loop.'),
      N(14, 'Starts right at the last position of the window.', 'right will stop at the last place the two copies differ.', 'k - 1 is the last index inside the window copy.', 'Scanning forward and remembering the last mismatch also works.', 'Scanning for a last mismatch.'),
      N(15, 'Moves right backwards while the window matches its sorted copy.', 'Matching values at the back are already in their final places.', 'A mismatch exists (left found one), so the scan always stops inside the window.', 'Adding right >= 0 is safe but never needed here.', 'Finding the end of the unsorted part.'),
      N(16, 'Steps right one place to the left.', 'This position already holds the right value.', 'right shrinks by one.', 'Nothing simpler moves a scan pointer.', 'Advancing a scan pointer from the end.'),
      N(18, 'Records the length from left to right, inclusive.', 'Sorting exactly that piece makes the window match its sorted copy.', 'right - left + 1 counts both ends.', 'Forgetting the + 1 is the classic off-by-one here.', 'Turning two indices into a length.'),
      N(20, 'Returns the answers, one per window.', 'Every window has been measured.', 'out has n - k + 1 entries, in window order.', 'Returning only the largest would answer a different question.', 'The end of a sliding-window report.'),
    ],
    complexity: { time: 'O(n·k log k)', space: 'O(k)', reason: 'Each of the n - k + 1 windows is copied and sorted in O(k log k); the two copies take O(k) memory.' },
  },
  optimal: {
    name: 'Two monotonic-stack passes per window',
    idea: 'Inside a window, the piece must start at the leftmost value that has a smaller value somewhere after it, and end at the rightmost value that has a larger value before it. A left-to-right increasing stack pops exactly the values that meet a smaller one; the smallest popped index is the start. A right-to-left decreasing stack gives the end. Each window costs O(k) with no sorting.',
    watch: ['s', 'i', 'stack', 'left', 'right', 'out'],
    listing: `function solve({ nums, k }) {
  const out = [];
  for (let s = 0; s + k <= nums.length; s++) {
    let left = s + k;
    let right = s - 1;
    const stack = [];
    for (let i = s; i < s + k; i++) {
      while (stack.length > 0 && nums[stack[stack.length - 1]] > nums[i]) {
        left = Math.min(left, stack.pop());
      }
      stack.push(i);
    }
    stack.length = 0;
    for (let i = s + k - 1; i >= s; i--) {
      while (stack.length > 0 && nums[stack[stack.length - 1]] < nums[i]) {
        right = Math.max(right, stack.pop());
      }
      stack.push(i);
    }
    out.push(right > left ? right - left + 1 : 0);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts out, the list of answers, one per window.', 'There are n - k + 1 windows and each gets a length.', 'Each pass of the window loop pushes one number.', 'Pre-sizing the array works too but needs an index.', 'Collecting one result per window.'),
      N(3, 'Slides the window start s from 0 to the last start that fits.', 'Every window of k neighbouring values needs an answer.', 's + k <= nums.length keeps the whole window inside the array.', 'Looping further would build short windows at the end.', 'Enumerating fixed-length windows.'),
      N(4, 'Starts left one past the window\'s end.', 'If nothing is ever out of place, left stays outside the window.', 's + k is the first index after the window.', 'Using Infinity works too, but an index keeps the arithmetic simple.', 'A sentinel for "no start found".'),
      N(5, 'Starts right one before the window\'s start.', 'If nothing is ever out of place, right stays outside the window.', 's - 1 is just before the window.', 'Using -Infinity works too.', 'A sentinel for "no end found".'),
      N(6, 'Starts an empty stack of indices.', 'It keeps window values in non-decreasing order from bottom to top.', 'Holds indices so both the value and the position are known.', 'Holding values only would lose the positions we need.', 'Monotonic stacks of indices.'),
      N(7, 'Walks i through the window from left to right.', 'Each new value may reveal that earlier, bigger values are out of place.', 'i runs from s to s + k - 1.', 'Checking every earlier value for each i would cost O(k²).', 'A forward monotonic stack scan.'),
      N(8, 'Keeps popping while the top of the stack holds a value bigger than nums[i].', 'A bigger value before a smaller one must be inside the piece to sort.', 'Compares nums at the top index with nums[i].', 'Popping on >= would move equal values, which are already in a valid order.', 'Finding values that have a smaller value after them.'),
      N(9, 'Pops that index and pulls left down to it if it is smaller.', 'The leftmost out-of-place value is where the piece must begin.', 'stack.pop() returns the popped index; Math.min keeps the smallest.', 'Recording every popped index and taking the minimum later uses more memory.', 'Tracking the extreme index seen during pops.'),
      N(11, 'Pushes i onto the stack.', 'Later, smaller values may show that i is out of place.', 'push keeps the stack non-decreasing by value.', 'Skipping the push would forget i.', 'The last step of a monotonic stack pass.'),
      N(13, 'Empties the stack for the backward pass.', 'The second pass needs a fresh stack.', 'Setting length to 0 clears the array in place.', 'Declaring a second stack variable works too.', 'Reusing a buffer between passes.'),
      N(14, 'Walks i through the window from right to left.', 'Each value may reveal that later, smaller values are out of place.', 'i runs from s + k - 1 down to s.', 'A forward running-maximum scan finds the same end without a stack.', 'A backward monotonic stack scan.'),
      N(15, 'Keeps popping while the top of the stack holds a value smaller than nums[i].', 'A smaller value after a bigger one must be inside the piece to sort.', 'Compares nums at the top index with nums[i].', 'Popping on <= would move equal values that are already fine.', 'Finding values that have a larger value before them.'),
      N(16, 'Pops that index and pushes right up to it if it is larger.', 'The rightmost out-of-place value is where the piece must end.', 'stack.pop() returns the index; Math.max keeps the largest.', 'Storing all popped indices would use more memory.', 'Tracking the extreme index seen during pops.'),
      N(18, 'Pushes i onto the stack.', 'Earlier, bigger values may show that i is out of place.', 'push keeps the stack non-increasing by value from bottom to top.', 'Skipping the push would forget i.', 'The last step of a monotonic stack pass.'),
      N(20, 'Records the piece length, or 0 if the window was sorted.', 'right > left only when some value was out of place.', 'right - left + 1 counts both ends; the sentinels make right < left for a sorted window.', 'Forgetting the + 1 is the classic off-by-one here.', 'Turning two indices into a length with a sorted-case fallback.'),
      N(22, 'Returns the answers, one per window.', 'Every window has been measured.', 'out has n - k + 1 entries, in window order.', 'Returning only the largest would answer a different question.', 'The end of a sliding-window report.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(k)', reason: 'Each of the n - k + 1 windows runs two stack passes in which every index is pushed and popped at most once: O(k) per window. The stack holds at most k indices.' },
  },
  teaching: {
    statement: 'Given a list of numbers and a window length k, look at every run of k neighbouring numbers. For each one, find the shortest stretch inside it that, once sorted on its own, leaves the whole window in non-decreasing order. Report that length for every window, left to right; a window that is already in order gets 0.',
    inputFormat: 'nums: positive whole numbers. k: the window length, from 1 to the number of values.',
    outputFormat: 'n - k + 1 lengths separated by commas, one per window from left to right.',
    intuition: 'A value must move exactly when some smaller value comes after it or some larger value comes before it. The stretch to sort runs from the leftmost such value to the rightmost one. Monotonic stacks detect "a smaller value after me" as pops.',
    bruteForce: 'Sort a copy of each window and find the first and last positions where it differs from the window: O(n·k log k).',
    optimal: 'For each window, a forward increasing stack gives the start and a backward decreasing stack gives the end: O(n·k) time, O(k) memory.',
    edgeCases: ['A single number (n = 1, k = 1): one window, already sorted, answer 0.', 'k = 1: every window is one number, so every answer is 0.', 'Equal values next to each other are already in order and never need sorting.', 'A window in strictly falling order needs the whole window sorted: the answer is k.'],
    mistakes: ['Forgetting the + 1 when turning two indices into a length.', 'Treating equal neighbours as out of order (using >= instead of > when popping).', 'Answering 1 for a sorted window instead of 0.'],
    hints: ['Which values in a window are already in their final place?', 'A value must be inside the stretch if a smaller value comes after it. How does a stack notice that?'],
    interview: 'Clarify that each window is judged on its own and that sorted windows answer 0. The per-window problem is the classic shortest-unsorted-subarray question; mention the O(k) running max/min scan as an alternative to the stacks.',
  },
  examples: [
    { name: 'Several windows', raw: { nums: '4, 2, 6, 5, 7, 9', k: '3' }, why: 'The first three windows each need two values swapped; the last window 5, 7, 9 is already sorted.' },
    { name: 'One number', raw: { nums: '9', k: '1' }, why: 'The smallest input: one window of one value, already sorted.' },
    { name: 'Falling window', raw: { nums: '8, 6, 5, 3', k: '4' }, why: 'Every value is out of place, so the whole window must be sorted.' },
    { name: 'Repeats and a sorted tail', raw: { nums: '1, 3, 2, 2, 5', k: '4' }, why: 'The equal 2s are fine next to each other; the last value 5 already sits in place, so the stretch stops before it.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const k = randInt(rand, 1, n);
    const hi = rand() < 0.4 ? 5 : 100;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: nums.join(', '), k: S(k) };
  },
});
