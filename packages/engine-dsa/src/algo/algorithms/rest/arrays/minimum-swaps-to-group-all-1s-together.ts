import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly data: number[];
}

const header = solveNote(
  'returns the fewest swaps needed to bring every 1 in data into one unbroken block',
  'data',
  'A plain function; the answer comes from counting, not from performing swaps.',
  'Packing scattered items together: parked cars into one row, free seats into one block.',
);

export const minimumSwapsToGroupAllOnesTogether = problem<In, number>({
  id: 'minimum-swaps-to-group-all-1s-together',
  title: "Minimum Swaps to Group All 1's Together",
  source: restCredit(430, "Minimum Swaps to Group All 1's Together", [
    page('TakeUForward practice page: "Minimum Swaps to Group All 1\'s Together"', 'https://takeuforward.org/practice/dsa/minimum-swaps-to-group-all-1s-together'),
    doocs(1151, "Minimum Swaps to Group All 1's Together"),
    leetcode('minimum-swaps-to-group-all-1s-together', 1151, "Minimum Swaps to Group All 1's Together"),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0430'],
  fields: [{ name: 'data', label: 'Bits', hint: 'Only 0s and 1s, separated by commas or spaces. 1 to 12 of them.' }],
  limits: '1–12 values, each 0 or 1. (The original allows up to 100,000 values; twelve keeps every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['data'], 'data', { min: 1, max: 12, lo: 0, hi: 1 });
    if (!a.ok) return a;
    return { ok: true, input: { data: a.input } };
  },
  oracle({ data }) {
    const ones = data.filter((x) => x === 1).length;
    if (ones === 0) return 0;
    let best = Infinity;
    for (let s = 0; s + ones <= data.length; s++) {
      const zerosInBlock = data.slice(s, s + ones).filter((x) => x === 0).length;
      best = Math.min(best, zerosInBlock);
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.data.length;
    const ones = typeof v['ones'] === 'number' ? v['ones'] : 0;
    const marks: Record<string, number> = {};
    let range: readonly [number, number] | null = null;
    if (typeof v['s'] === 'number' && v['s'] < n) {
      marks['s'] = v['s'];
      if (ones > 0) range = [v['s'], Math.min(n - 1, v['s'] + ones - 1)];
    }
    if (typeof v['j'] === 'number' && v['j'] < n) marks['j'] = v['j'];
    if (typeof v['right'] === 'number' && v['right'] < n) {
      marks['right'] = v['right'];
      if (ones > 0) range = [Math.max(0, v['right'] - ones + 1), v['right']];
    }
    return arrayViz(input.data, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Count the 1s in every block-sized window',
    idea: 'Count the 1s; call it ones. The 1s must end up in some block of that width. For every possible block, count how many 1s are already inside; each missing 1 needs exactly one swap (a 0 inside goes out, a 1 outside comes in). Recounting each block costs O(ones), so the whole search is O(n · ones).',
    watch: ['ones', 's', 'j', 'inside', 'best'],
    listing: `function solve({ data }) {
  let ones = 0;
  for (const x of data) {
    ones += x;
  }
  let best = ones;
  for (let s = 0; s + ones <= data.length; s++) {
    let inside = 0;
    for (let j = s; j < s + ones; j++) {
      inside += data[j];
    }
    best = Math.min(best, ones - inside);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the count of 1s at 0.', 'The number of 1s fixes how wide the final block must be.', 'A plain counter, filled by the loop below.', 'data.filter(x => x === 1).length does the same in one line.', 'Measuring something before searching for it.'),
      N(3, 'Visits every value in data.', 'Every 1 has to be counted, wherever it is.', 'for…of reads the values without needing an index.', 'A reduce call would hide the counting step.', 'A counting pass over a list.'),
      N(4, 'Adds the value to the count of 1s.', 'Each value is 0 or 1, so adding it counts the 1s directly.', 'ones += x adds 1 for a 1 and nothing for a 0.', 'An if (x === 1) ones++; is clearer when values are not just 0 and 1.', 'Counting bits by summing them.'),
      N(6, 'Starts the best answer at ones, the most swaps ever needed.', 'Even a block with no 1s inside needs only ones swaps, so the answer cannot be larger.', 'The value is replaced by the first block measured.', 'Infinity would also work, but ones is already a true upper bound.', 'Seeding a running minimum with a safe bound.'),
      N(7, 'Picks the start s of a block that is ones cells wide.', 'The final block could sit at any start where it still fits in the list.', 's runs while s + ones does not pass the end of data.', 'Stopping at data.length - 1 would let a block run off the end.', 'Enumerating every fixed-width window.'),
      N(8, 'Resets the count of 1s inside this block.', 'Each block is counted from scratch in this version.', 'A fresh counter inside the outer loop.', 'Reusing the last block\'s count is exactly the optimal version\'s idea.', 'Per-window state in a nested search.'),
      N(9, 'Visits each cell of the block, j.', 'All cells from s to s + ones - 1 are inside the block.', 'j runs over that half-open range.', 'Slicing the block and summing it does the same with a copy.', 'Walking one window.'),
      N(10, 'Adds the cell to the count of 1s inside.', 'A 1 already inside the block does not need to move.', 'inside += data[j] counts 1s by summing bits.', 'Counting the 0s instead gives the swaps directly.', 'Counting inside a window.'),
      N(12, 'Keeps the smaller of the best so far and this block\'s swaps.', 'This block needs ones - inside swaps: one per 1 that is still outside.', 'Math.min keeps the cheaper block.', 'An if (cost < best) best = cost; does the same.', 'Updating a running minimum.'),
      N(14, 'Returns the fewest swaps found.', 'Every possible block position has been measured.', 'best holds the cheapest block\'s cost.', 'Returning the block position as well would say where to gather.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n · k)', space: 'O(1)', reason: 'There are about n - k + 1 blocks of width k (k = number of 1s) and each is recounted in O(k); only counters are kept.' },
  },
  optimal: {
    name: 'Fixed-width sliding window',
    idea: 'Slide a window exactly ones cells wide across the list. Each step one cell enters on the right and one leaves on the left, so the count of 1s inside changes by at most one and is updated in O(1). The window with the most 1s needs the fewest swaps: ones minus that maximum.',
    watch: ['ones', 'right', 'inside', 'most'],
    listing: `function solve({ data }) {
  let ones = 0;
  for (const x of data) {
    ones += x;
  }
  let inside = 0;
  let most = 0;
  for (let right = 0; right < data.length; right++) {
    inside += data[right];
    if (right >= ones) {
      inside -= data[right - ones];
    }
    most = Math.max(most, inside);
  }
  return ones - most;
}`,
    notes: [
      header,
      N(2, 'Starts the count of 1s at 0.', 'The number of 1s is the width of the window to slide.', 'A counter filled by the loop below.', 'Counting with filter would allocate a new array for nothing.', 'Measuring before searching.'),
      N(3, 'Visits every value in data.', 'All the 1s have to be counted first.', 'for…of reads the values in order.', 'An indexed loop works the same.', 'A counting pass.'),
      N(4, 'Adds the value to the count of 1s.', 'Values are 0 or 1, so their sum is the number of 1s.', 'ones += x adds each bit to the total.', 'An if on x === 1 is more general.', 'Counting bits by summing them.'),
      N(6, 'Starts the count of 1s inside the window at 0.', 'The window is empty before the first cell enters.', 'A counter kept in step with the window.', 'Building the first full window separately, then sliding, is the other usual layout.', 'Opening a sliding window.'),
      N(7, 'Starts the most 1s seen in any window at 0.', 'The answer is ones minus the best window\'s count.', 'A running maximum.', 'Tracking the fewest 0s inside instead gives the answer directly.', 'Keeping a running maximum.'),
      N(8, 'Moves the window\'s right edge one cell further.', 'Each cell enters the window exactly once.', 'right walks from 0 to the last index.', 'Starting right at ones after building the first window works too.', 'Driving a fixed-width window.'),
      N(9, 'Adds the entering cell to the count inside.', 'The new right cell is now part of the window.', 'inside += data[right].', 'Recounting the whole window would undo the point of sliding.', 'Growing a window by one cell.'),
      N(10, 'Checks whether the window has become wider than ones.', 'Once right reaches ones, the window holds ones + 1 cells and one must leave.', 'Compares the right index with the width.', 'Before that point the window is still filling up, and nothing leaves.', 'Keeping a window at a fixed width.'),
      N(11, 'Removes the cell that falls off the left end.', 'The cell at right - ones is no longer inside a window of width ones ending at right.', 'Subtracts its value: 1 if it was a 1, 0 otherwise.', 'Keeping a separate left index (left = right - ones + 1) is the same thing, spelled out.', 'Shrinking a fixed-width window.'),
      N(13, 'Keeps the largest count of 1s seen in a window.', 'More 1s already inside means fewer swaps needed.', 'Math.max keeps the larger value; windows still filling up never beat a full one.', 'Updating only when right >= ones - 1 is stricter but gives the same result.', 'Updating a running maximum.'),
      N(15, 'Returns ones minus the best window\'s count of 1s.', 'Every 1 outside the best window needs one swap with a 0 inside it.', 'A subtraction; it is 0 when there are no 1s at all.', 'Returning most alone would answer a different question.', 'Turning a window maximum into the answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass counts the 1s and one pass slides the window, each cell entering and leaving once; only three counters are stored.' },
  },
  teaching: {
    statement: 'You get a row of bits (each 0 or 1). A swap exchanges the values at any two positions, near or far. Return the fewest swaps needed so that all the 1s sit next to each other in one unbroken block.',
    inputFormat: 'data: a non-empty list whose entries are all 0 or 1.',
    outputFormat: 'One number: the minimum number of swaps.',
    intuition: 'If there are k ones, the final block is exactly k cells wide. For a chosen block, the 1s already inside stay put; every 0 inside must be swapped with a 1 outside, one swap each. So pick the k-wide window that already holds the most 1s.',
    bruteForce: 'Recount the 1s in every k-wide window: O(n · k) time, O(1) memory.',
    optimal: 'Slide the k-wide window, adding the cell that enters and removing the one that leaves: O(n) time, O(1) memory.',
    edgeCases: ['A single value → no swap is ever needed: 0.', 'No 1s at all → there is nothing to group: 0.', 'All 1s → already one block: 0.', 'With 100,000 values and many 1s, recounting each window is too slow; sliding is linear.'],
    mistakes: ['Thinking swaps are only between neighbours (that is a different, harder problem).', 'Using a window width other than the number of 1s.', 'Removing the leaving cell at the wrong index (right - ones + 1 instead of right - ones).'],
    hints: ['How wide must the final block of 1s be?', 'For a fixed block position, which cells need a swap, and how many swaps is that?', 'Can you move the block one step right without recounting it?'],
    interview: 'Clarify that a swap may exchange any two positions. Then: count the 1s, slide a window of that width, answer = ones − max ones in a window. A common follow-up is the circular version (LeetCode 2134), handled by sliding over the list twice.',
  },
  examples: [
    { name: 'Scattered 1s', raw: { data: '1, 0, 1, 0, 1' }, why: 'Three 1s; the best 3-wide window holds two of them, so one swap is enough.' },
    { name: 'Single value', raw: { data: '0' }, why: 'The smallest input, with no 1s at all: 0 swaps.' },
    { name: 'Longer list', raw: { data: '1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1' }, why: 'Six 1s spread over eleven cells; no 6-wide window holds more than three of them, so three swaps are needed.' },
    { name: 'Already grouped', raw: { data: '0, 1, 1, 1, 0' }, why: 'The 1s already form a block, so the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const p = rand();
    const data = Array.from({ length: n }, () => (rand() < p ? 1 : 0));
    return { data: data.join(', ') };
  },
});
