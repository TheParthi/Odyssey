import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 12;
const MAX_V = 20;

const header = solveNote(
  'returns the sum of every block length k (a divisor of n) for which rotating each block on its own can sort the array',
  'nums (the array to test)',
  'A plain function; each block length is tested independently, so no shared state is needed.',
  'Checking whether fixed-size chunks of a log or a conveyor can be put in order by only cycling each chunk.',
);

export const sumOfSortableIntegers = problem<In, number>({
  id: 'sum-of-sortable-integers',
  title: 'Sum of Sortable Integers',
  source: restCredit(1286, 'Sum of Sortable Integers', [tufPage('sum-of-sortable-integers', 'Sum of Sortable Integers')]),
  family: 'array',
  catalogueIds: ['t1286', 't1331'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from 1 to ${S(MAX_V)}, separated by commas. 1 to ${S(MAX_N)} of them.` }],
  limits: `1–${S(MAX_N)} numbers, each 1–${S(MAX_V)}. (The original allows 100,000 numbers up to 100,000; twelve has six divisors and keeps every block on screen.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    const sorted = nums.slice().sort((x, y) => x - y);
    let sum = 0;
    for (let k = 1; k <= n; k++) {
      if (n % k !== 0) continue;
      let good = true;
      for (let s = 0; s < n; s += k) {
        const want = sorted.slice(s, s + k);
        const twice = nums.slice(s, s + k).concat(nums.slice(s, s + k));
        let found = false;
        for (let st = 0; st < k; st++) {
          if (want.every((w, t) => twice[st + t] === w)) found = true;
        }
        if (!found) good = false;
      }
      if (good) sum += k;
    }
    return sum;
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.nums.length;
    const block = typeof v['k'] === 'number' && typeof v['s'] === 'number' && v['s'] < n ? ([v['s'], Math.min(n - 1, v['s'] + v['k'] - 1)] as const) : null;
    if (Array.isArray(v['block'])) {
      const b = v['block'] as number[];
      return arrayViz(b, { marks: typeof v['r'] === 'number' ? { r: v['r'] } : {}, highlight: [] });
    }
    const marks: Record<string, number> = {};
    if (typeof v['s'] === 'number' && v['s'] < n) marks['s'] = v['s'];
    if (typeof v['s'] === 'number' && typeof v['j'] === 'number' && typeof v['k'] === 'number' && v['s'] + v['j'] < n) marks['j'] = v['s'] + v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: block });
  },
  brute: {
    name: 'Try every rotation of every block',
    idea: 'For each divisor k, walk the blocks left to right. For a block, build each of its k rotations and look for one that is non-decreasing and starts no lower than the previous block\'s largest value. If every block has such a rotation, k is sortable. Building every rotation costs O(k²) per block.',
    watch: ['n', 'total', 'k', 'prev', 'ok', 's', 'fits', 'r', 'block', 'up'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let total = 0;
  for (let k = 1; k <= n; k++) {
    if (n % k !== 0) continue;
    let prev = 0;
    let ok = true;
    for (let s = 0; s < n && ok; s += k) {
      let fits = false;
      for (let r = 0; r < k && !fits; r++) {
        const block = nums.slice(s + r, s + k).concat(nums.slice(s, s + r));
        const up = block.every((x, t) => t === 0 || block[t - 1] <= x);
        if (up && block[0] >= prev) fits = true;
      }
      ok = fits;
      prev = Math.max(...nums.slice(s, s + k));
    }
    if (ok) total += k;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the array length as n.', 'Only lengths k that divide n split the array into whole blocks.', 'nums.length read once.', 'Reading nums.length everywhere works but is noisier to follow.', 'Naming a size used in several places.'),
      N(3, 'Starts the running sum total at 0.', 'Each sortable k is added to it; if none is sortable the answer is 0.', 'A plain number that only grows.', 'Collecting sortable k values in a list and summing later also works.', 'Accumulating an answer over candidates.'),
      N(4, 'Tries every block length k from 1 to n.', 'Every divisor of n is a candidate and must be tested.', 'k runs over 1..n; non-divisors are skipped on the next line.', 'Listing divisors up to √n first would skip the non-divisors faster.', 'Enumerating candidate parameters.'),
      N(5, 'Skips k when it does not divide n.', 'Blocks must all have length k, so n has to split evenly.', 'n % k is the remainder; a non-zero remainder means a ragged last block.', 'Collecting divisors up front avoids these empty passes.', 'Filtering candidates by a divisibility test.'),
      N(6, 'Starts prev, the largest value of the previous block, at 0.', 'Every block\'s sorted form must start at or above what came before it.', 'All values are at least 1, so 0 never blocks the first block.', 'Using -Infinity says "nothing yet" for any input range.', 'A sentinel for "no previous block".'),
      N(7, 'Assumes k works until a block fails.', 'One bad block is enough to reject k.', 'ok starts true and can only turn false.', 'Returning early from a helper function per k is the same idea.', 'An all-must-pass check.'),
      N(8, 'Walks the blocks, starting at s = 0, k positions at a time, while all are fine.', 'Each block is rotated on its own, so each is tested on its own.', 's jumps by k; the && ok stops at the first failing block.', 'Testing every block even after a failure gives the same verdict, slower.', 'Iterating fixed-size chunks.'),
      N(9, 'Starts fits as false for this block.', 'fits turns true once some rotation of the block works.', 'A fresh flag for each block.', 'Counting working rotations is more than the question needs.', 'Searching for any valid option.'),
      N(10, 'Tries each rotation r of the block until one fits.', 'A block of k values has exactly k distinct rotation starting points.', 'r runs from 0 to k - 1; !fits stops early.', 'Cyclic-descent counting decides it without building rotations.', 'Exhaustive search over rotations.'),
      N(11, 'Builds the block rotated left by r.', 'The rotated block is what the array would look like after these moves.', 'The tail from s + r is joined in front of the head up to s + r.', 'Indexing (s + (r + t) % k) avoids building arrays at all.', 'Materialising a rotation.'),
      N(12, 'Checks whether this rotation is non-decreasing.', 'A sorted array is sorted inside every block.', 'every compares each value with the one before it.', 'A plain loop with a flag does the same check.', 'Testing an array for sortedness.'),
      N(13, 'Accepts the block when it is sorted and starts at or above prev.', 'Sorted blocks must also join up: no value may drop across a block border.', 'Both tests must hold; fits becomes true.', 'Comparing only inside the block would accept [3,4] followed by [1,2].', 'Checking a local and a boundary condition together.'),
      N(15, 'Records whether this block fitted in ok.', 'If no rotation worked, k is not sortable and the block loop stops.', 'ok takes the value of fits.', 'Writing if (!fits) ok = false says the same in more words.', 'Carrying a per-item verdict into an all-must-pass check.'),
      N(16, 'Sets prev to this block\'s largest value.', 'The next block must start at or above it after sorting.', 'Math.max over the block\'s values; rotation does not change the maximum.', 'Taking the last value of the accepted rotation gives the same number.', 'Passing a boundary value to the next chunk.'),
      N(18, 'Adds k to the total when every block fitted.', 'k is sortable, and the answer is the sum of all sortable k.', 'total grows by k only when ok stayed true.', 'Counting the sortable k values would answer a different question.', 'Accumulating qualifying candidates.'),
      N(20, 'Returns the sum of the sortable block lengths.', 'Every divisor of n has been tested.', 'total holds the sum, 0 if none worked.', 'Returning the list of sortable k is a simple variant.', 'The end of a candidate sweep.'),
    ],
    complexity: { time: 'O(n · σ(n))', space: 'O(n)', reason: 'For a divisor k there are n / k blocks, each trying up to k rotations of k values: O(n · k) per divisor, summed over the divisors (σ(n) is their sum). Each rotation copy takes O(k) memory.' },
  },
  optimal: {
    name: 'Count cyclic drops per block',
    idea: 'A block can be rotated into sorted order exactly when, reading it as a circle, its value drops at most once. So for each divisor k, scan every block once, counting drops (including from the last value back to the first) and its smallest and largest value. The block must have at most one drop and its smallest value must be at least the previous block\'s largest.',
    watch: ['n', 'total', 'k', 'ok', 'prevMax', 's', 'drops', 'lo', 'hi', 'j', 'a', 'b'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let total = 0;
  for (let k = 1; k <= n; k++) {
    if (n % k !== 0) continue;
    let ok = true;
    let prevMax = 0;
    for (let s = 0; s < n && ok; s += k) {
      let drops = 0;
      let lo = nums[s];
      let hi = nums[s];
      for (let j = 0; j < k; j++) {
        const a = nums[s + j];
        const b = nums[s + (j + 1) % k];
        if (a > b) drops++;
        lo = Math.min(lo, a);
        hi = Math.max(hi, a);
      }
      if (drops > 1 || lo < prevMax) ok = false;
      prevMax = hi;
    }
    if (ok) total += k;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the array length as n.', 'Only divisors of n give blocks of equal length.', 'nums.length read once.', 'Reading nums.length in each place works the same.', 'Naming a size used in several places.'),
      N(3, 'Starts the running sum total at 0.', 'Sortable block lengths are added to it.', 'A plain number that only grows.', 'Summing a list of sortable k at the end works too.', 'Accumulating an answer over candidates.'),
      N(4, 'Tries every block length k from 1 to n.', 'Each divisor must be tested separately.', 'k runs over 1..n.', 'Generating divisors in pairs up to √n saves the empty passes.', 'Enumerating candidate parameters.'),
      N(5, 'Skips k when it does not divide n.', 'The array must split into whole blocks of length k.', 'A non-zero remainder n % k rules k out.', 'A precomputed divisor list avoids this test.', 'Filtering candidates by divisibility.'),
      N(6, 'Assumes k works until a block fails.', 'One bad block rejects k.', 'ok starts true and can only turn false.', 'An early return from a helper per k is equivalent.', 'An all-must-pass check.'),
      N(7, 'Starts prevMax, the previous block\'s largest value, at 0.', 'Each block\'s smallest value must not be below it.', 'Values are at least 1, so 0 never blocks the first block.', '-Infinity would work for any value range.', 'A sentinel for "no previous block".'),
      N(8, 'Walks the blocks starting at s, k positions apart, while all are fine.', 'Each block is judged on its own plus its border with the previous one.', 's grows by k; && ok stops after a failure.', 'Checking all blocks anyway gives the same verdict, slower.', 'Iterating fixed-size chunks.'),
      N(9, 'Starts the drop count of this block at 0.', 'A circle of values that drops at most once is a rotated sorted list.', 'A counter reset per block.', 'Stopping at the second drop would save a little work.', 'Counting descents to test for a rotated sorted array.'),
      N(10, 'Starts lo, the block\'s smallest value, at its first value.', 'The block\'s sorted form begins with its smallest value.', 'nums[s] is a real value of the block, so it is a safe start.', 'Starting at Infinity also works.', 'Tracking a running minimum.'),
      N(11, 'Starts hi, the block\'s largest value, at its first value.', 'The next block must start at or above this block\'s largest value.', 'nums[s] is a real value of the block.', 'Starting at 0 also works for positive values.', 'Tracking a running maximum.'),
      N(12, 'Visits each position j inside the block.', 'Every neighbouring pair on the circle must be compared.', 'j runs over the k offsets 0..k - 1.', 'A second loop for min and max would read the block twice.', 'One pass that gathers several facts.'),
      N(13, 'Reads the value a at offset j.', 'It is compared with the next value on the circle.', 'nums[s + j] is the j-th value of the block.', 'Indexing inline twice would repeat the arithmetic.', 'Naming the current element.'),
      N(14, 'Reads the next value b on the circle, wrapping to the block start.', 'The drop from the last value back to the first also counts.', '(j + 1) % k becomes 0 after the last offset.', 'Handling the wrap pair after the loop is the same, with more code.', 'Walking an array as a circle.'),
      N(15, 'Counts a drop when a is larger than b.', 'More than one drop means no rotation can be sorted.', 'Strictly larger only: equal neighbours are fine in non-decreasing order.', 'Using >= would wrongly reject blocks with repeated values.', 'Counting descents.'),
      N(16, 'Updates lo with a.', 'The block\'s smallest value must not be below the previous block\'s largest.', 'Math.min keeps the smaller of the two.', 'An if with an assignment does the same.', 'Updating a running minimum.'),
      N(17, 'Updates hi with a.', 'It becomes the bar the next block must clear.', 'Math.max keeps the larger of the two.', 'An if with an assignment does the same.', 'Updating a running maximum.'),
      N(19, 'Rejects k when the block drops twice or dips below the previous block.', 'Either the block cannot be sorted alone, or sorted blocks would not join in order.', 'Either test is enough to set ok to false.', 'Checking only drops would accept [3, 4] followed by [1, 2].', 'Combining a local and a boundary condition.'),
      N(20, 'Passes this block\'s largest value on as prevMax.', 'The next block\'s smallest value is checked against it.', 'prevMax takes hi.', 'Rotation never changes a block\'s largest value, so no rotation is needed.', 'Passing a boundary value to the next chunk.'),
      N(22, 'Adds k to the total when every block passed.', 'The answer sums all sortable block lengths.', 'total grows by k only when ok stayed true.', 'Counting them instead answers a different question.', 'Accumulating qualifying candidates.'),
      N(24, 'Returns the sum of the sortable block lengths.', 'Every divisor has been checked.', 'total, or 0 if no k worked.', 'Returning the list of k values is a small variant.', 'The end of a candidate sweep.'),
    ],
    complexity: { time: 'O(n · d(n))', space: 'O(1)', reason: 'Each divisor k is checked with one pass over all n values, and n has d(n) divisors (at most 128 for n ≤ 100,000); only a few counters are kept.' },
  },
  teaching: {
    statement: 'You have an array nums of length n. A whole number k is called sortable when k divides n and the array can be put into non-decreasing order by cutting it into consecutive blocks of k values and rotating each block as many times as you like (moving its first value to the end, or its last value to the front), without moving values between blocks. Return the sum of all sortable k (k = n counts too).',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'One number: the sum of every sortable k, or 0 if there is none.',
    intuition: 'A block can be rotated into sorted order exactly when, read around as a circle, it goes down at most once: the drop is where the sorted list was cut. Sorted blocks then join up only if each block\'s smallest value is at least the previous block\'s largest value.',
    bruteForce: 'For every divisor k and every block, build each rotation and test whether it is sorted and starts above the previous block: O(n · k) per divisor.',
    optimal: 'For every divisor k, scan each block once, counting circular drops and tracking its minimum and maximum: O(n) per divisor, O(n · d(n)) in all with O(1) extra memory.',
    edgeCases: ['A single value → k = 1 works, the answer is 1.', 'An already sorted array → every divisor works; the answer is the sum of all divisors of n.', 'Repeated values: equal neighbours are not drops, so [2, 1, 2] can be rotated to [1, 2, 2].', 'A strictly decreasing array of length 3 or more → nothing works, answer 0.'],
    mistakes: ['Forgetting the wrap-around comparison from the last value of a block back to its first.', 'Counting equal neighbours as drops, which rejects valid blocks with duplicates.', 'Checking each block in isolation and forgetting that neighbouring blocks must join in order.'],
    hints: ['What does a sorted list look like after a rotation, if you read it around as a circle?', 'If every block is sorted on its own, what else must hold for the whole array to be sorted?'],
    interview: 'Clarify that k = n is allowed and that only rotations inside a block are allowed. State the "at most one circular drop" test, then the border rule between blocks, and give the O(n · d(n)) scan. Mention the divisor-count bound to justify the speed.',
  },
  examples: [
    { name: 'Blocks of three work', raw: { nums: '3, 1, 2, 5, 6, 4' }, why: 'With k = 3 the blocks rotate to [1, 2, 3] and [4, 5, 6]; k = 1, 2 and 6 fail (and 4, 5 are skipped), so the answer is 3.' },
    { name: 'Pairs swapped', raw: { nums: '2, 1, 3, 4, 6, 5, 7, 8' }, why: 'With k = 2 every pair can be put in order and the pairs join up; k = 4 has two drops in its first block. Answer 2.' },
    { name: 'One value', raw: { nums: '7' }, why: 'The smallest input: k = 1 is the only divisor and it works.' },
    { name: 'All equal', raw: { nums: '5, 5, 5' }, why: 'Already sorted, so k = 1 and k = 3 both work: 1 + 3 = 4.' },
    { name: 'Repeat at the wrap', raw: { nums: '2, 1, 2' }, why: 'Read as a circle it drops once (2 → 1); rotating gives [1, 2, 2]. k = 1 fails, k = 3 works: answer 3.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 1, 2) : randInt(rand, 3, MAX_N);
    const hi = rand() < 0.4 ? 4 : MAX_V;
    const sorted = Array.from({ length: n }, (): number => randInt(rand, 1, hi)).sort((x, y) => x - y);
    const divs = Array.from({ length: n }, (_, k): number => k + 1).filter((k) => n % k === 0);
    const k = divs[randInt(rand, 0, divs.length - 1)] ?? 1;
    const out: number[] = [];
    for (let s = 0; s < n; s += k) {
      const block = sorted.slice(s, s + k);
      const r = randInt(rand, 0, k - 1);
      out.push(...block.slice(r), ...block.slice(0, r));
    }
    if (rand() < 0.3 && n > 1) {
      const i = randInt(rand, 0, n - 1);
      const j = randInt(rand, 0, n - 1);
      [out[i], out[j]] = [out[j] ?? 1, out[i] ?? 1];
    }
    return { nums: out.join(', ') };
  },
});
