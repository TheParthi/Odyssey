import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the largest beauty difference between two flowers and how many pairs reach it',
  'nums',
  'A plain function is enough; the answer depends only on the list of beauty values.',
  'Finding the widest spread in a data set and how often it occurs, e.g. price ranges or score gaps.',
);

/** Indices whose value equals the current smallest or largest, as the optimal pass sees them. */
function extremes(nums: ReadonlyArray<number>, lo: unknown, hi: unknown): number[] {
  return nums.flatMap((x, p) => (x === lo || x === hi ? [p] : []));
}

export const flowersBeauty = problem<In, number[]>({
  id: 'flowers-beauty',
  title: 'Flowers Beauty',
  source: restCredit(1176, 'Flowers Beauty', [tufPage('flowers-beauty', 'Flowers Beauty')]),
  family: 'hashing',
  catalogueIds: ['t1176'],
  fields: [{ name: 'nums', label: 'Beauty values', hint: 'Whole numbers from 1 to 30, separated by commas. 2 to 10 of them.' }],
  limits: '2–10 flowers, each beauty from 1 to 30. (The original allows 200,000 flowers with beauty up to 10^9, so the pair count can exceed 32 bits; these sizes keep every pair of the brute force visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 2, max: 10, lo: 1, hi: 30 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const s = [...nums].sort((x, y) => x - y);
    const first = s[0] ?? 0;
    const last = s[s.length - 1] ?? 0;
    if (first === last) return [0, (s.length * (s.length - 1)) / 2];
    let left = 0;
    while (s[left] === first) left++;
    let right = 0;
    while (s[s.length - 1 - right] === last) right++;
    return [last - first, left * right];
  },
  format: (o) => `[${o.map((x) => S(x)).join(', ')}]`,
  pic(v, input) {
    const k = v['k'];
    return arrayViz(input.nums, { marks: typeof k === 'number' ? { k } : {}, highlight: extremes(input.nums, v['lo'], v['hi']) });
  },
  brute: {
    name: 'Check every pair',
    idea: 'Look at every pair of flowers, compute the absolute difference of their beauty, and keep the largest difference together with how many pairs have it. Simple, but n flowers give n(n-1)/2 pairs.',
    watch: ['i', 'j', 'diff', 'best', 'count'],
    pic(v, input): Viz {
      const i = v['i'];
      const j = v['j'];
      const marks: Record<string, number> = {};
      if (typeof i === 'number' && i < input.nums.length) marks['i'] = i;
      if (typeof j === 'number' && j < input.nums.length) marks['j'] = j;
      return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ nums }) {
  let best = -1;
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      const diff = Math.abs(nums[i] - nums[j]);
      if (diff > best) {
        best = diff;
        count = 1;
      } else if (diff === best) {
        count++;
      }
    }
  }
  return [best, count];
}`,
    notes: [
      header,
      N(2, 'Starts the best difference below any real difference.', 'Every pair has a difference of at least 0, so the first pair always replaces -1.', 'best = -1 is smaller than any absolute difference.', 'Starting at 0 would need special care when all flowers are equal.', 'Seeding a running maximum with an impossible value.'),
      N(3, 'Starts the number of best pairs at zero.', 'No pair has been seen yet, so none reaches the best.', 'count = 0; it is reset to 1 whenever best improves.', 'Counting after the scan would need a second pass.', 'Counting how often a running maximum is hit.'),
      N(4, 'Picks the first flower of the pair.', 'Every flower must be paired with every later one.', 'i runs over all indices from 0 to n - 1.', 'Sorting first would avoid checking pairs, as the optimal does.', 'The outer loop of an all-pairs scan.'),
      N(5, 'Picks the second flower, always after the first.', 'Starting at i + 1 counts each unordered pair exactly once.', 'j runs from i + 1 to n - 1, so a flower is never paired with itself.', 'Starting j at 0 would count each pair twice and pair flowers with themselves.', 'The inner loop of an all-pairs scan.'),
      N(6, 'Computes the beauty difference of this pair.', 'The difference is the value being maximised.', 'Math.abs makes the order of the two flowers irrelevant.', 'Subtracting the smaller from the larger with a condition does the same.', 'Measuring the distance between two values.'),
      N(7, 'Checks whether this pair beats the best difference so far.', 'A larger difference makes all earlier best pairs irrelevant.', 'Compares diff with best using a strict greater-than.', 'Using >= here would reset the count on ties and lose pairs.', 'Updating a running maximum.'),
      N(8, 'Records the new largest difference.', 'This pair now sets the target every later pair is compared with.', 'best = diff overwrites the old maximum.', 'Keeping a list of pairs would also work but costs memory.', 'Replacing a running maximum.'),
      N(9, 'Restarts the count at one, for this pair.', 'Only this pair is known to reach the new best difference.', 'count = 1 forgets pairs counted for the old, smaller best.', 'Setting it to 0 and then adding later would miss this pair.', 'Resetting a tie counter when the maximum changes.'),
      N(10, 'Handles a pair that ties the best difference.', 'Ties add to the number of best pairs without changing the best.', 'This branch runs only when diff equals best exactly.', 'An independent if after the first one would double-count the first pair.', 'Counting ties of a running maximum.'),
      N(11, 'Adds this pair to the count of best pairs.', 'It reaches the same largest difference as the others.', 'count++ adds one.', 'Collecting the pairs in a list and taking its length gives the same.', 'Incrementing a tie counter.'),
      N(15, 'Returns the best difference and the number of pairs reaching it.', 'Both numbers are the answer, in that order.', 'An array [best, count].', 'An object with two named fields would also carry them.', 'Returning a pair of results.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(1)', reason: 'All n(n-1)/2 pairs are checked once each, keeping only two counters.' },
  },
  optimal: {
    name: 'Count values, then pair the smallest with the largest',
    idea: 'The largest difference is always the largest value minus the smallest. One pass finds both and counts how often each value appears; the number of best pairs is count(smallest) × count(largest), unless every flower is equal, when every pair counts.',
    watch: ['k', 'x', 'lo', 'hi', 'freq', 'n'],
    listing: `function solve({ nums }) {
  const freq = new Map();
  let lo = nums[0];
  let hi = nums[0];
  for (let k = 0; k < nums.length; k++) {
    const x = nums[k];
    freq.set(x, (freq.get(x) ?? 0) + 1);
    lo = Math.min(lo, x);
    hi = Math.max(hi, x);
  }
  const n = nums.length;
  if (lo === hi) {
    return [0, n * (n - 1) / 2];
  }
  return [hi - lo, freq.get(lo) * freq.get(hi)];
}`,
    notes: [
      header,
      N(2, 'Creates an empty count table for beauty values.', 'The number of best pairs depends on how often the extremes appear.', 'A Map from beauty value to how many flowers have it.', 'Counting only lo and hi with resets is possible but fiddlier.', 'Counting occurrences with a hash map.'),
      N(3, 'Starts the smallest value at the first flower.', 'The real minimum is found by comparing with every flower.', 'nums[0] is a real value, so the minimum can only go down from it.', 'Starting at Infinity works too.', 'Seeding a running minimum.'),
      N(4, 'Starts the largest value at the first flower.', 'The real maximum is found by comparing with every flower.', 'nums[0] is a real value, so the maximum can only go up.', 'Starting at -Infinity works too.', 'Seeding a running maximum.'),
      N(5, 'Visits each flower once.', 'One pass is enough to know the extremes and the counts.', 'k runs over all indices.', 'A for...of loop over the values would work equally well.', 'A single linear scan.'),
      N(6, 'Reads the beauty of flower k.', 'The next three lines all use this value.', 'x = nums[k] copies the value at index k.', 'Indexing nums[k] three times would also work but reads worse.', 'Naming the current element.'),
      N(7, 'Adds one to the count for this beauty value.', 'Repeated values are what turn one best pair into many.', 'freq.get(x) ?? 0 treats an unseen value as count 0.', 'An array indexed by value works when values are small.', 'Building a frequency table.'),
      N(8, 'Updates the smallest beauty seen.', 'The best pair always uses the smallest value.', 'Math.min keeps the lower of lo and x.', 'An if comparison does the same.', 'Tracking a running minimum.'),
      N(9, 'Updates the largest beauty seen.', 'The best pair always uses the largest value.', 'Math.max keeps the higher of hi and x.', 'An if comparison does the same.', 'Tracking a running maximum.'),
      N(11, 'Stores the number of flowers.', 'It is needed for the all-equal case.', 'n = nums.length.', 'Summing the counts in freq gives the same number.', 'Naming a size used in a formula.'),
      N(12, 'Checks whether every flower has the same beauty.', 'Then the best difference is 0 and every pair reaches it.', 'lo === hi only when all values are equal.', 'Checking freq.size === 1 says the same.', 'Handling the degenerate case separately.'),
      N(13, 'Returns difference 0 and the number of all pairs, n(n-1)/2.', 'Each pair of equal flowers has difference 0, the maximum.', 'n * (n - 1) / 2 counts unordered pairs.', 'freq.get(lo) * freq.get(hi) would wrongly count n × n here.', 'Counting pairs inside one group.'),
      N(15, 'Returns the spread and count(smallest) × count(largest).', 'Every smallest flower pairs with every largest one, and no other pair is as wide.', 'hi - lo is the best difference; the product counts the pairs.', 'Sorting and counting the two ends gives the same but costs O(n log n).', 'Counting pairs across two groups by multiplication.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass over the flowers; the count table can hold up to n different values.' },
  },
  teaching: {
    statement: 'Each flower has a beauty value. Choose two different flowers so the absolute difference of their beauty is as large as possible. Report that largest difference and the number of unordered pairs of flowers that achieve it.',
    inputFormat: 'nums: the beauty values of the flowers, 2 to 10 whole numbers from 1 to 30.',
    outputFormat: 'An array [largest difference, number of pairs with that difference].',
    intuition: 'The widest pair is always a smallest flower with a largest flower. So the question is how many smallest and largest flowers there are.',
    bruteForce: 'Try all n(n-1)/2 pairs, keep the largest difference and count the pairs that reach it. O(n^2) time.',
    optimal: 'One pass counts each value and finds the minimum and maximum. If they differ, the answer is [max - min, count(min) × count(max)]; if all are equal, it is [0, n(n-1)/2]. O(n) time.',
    edgeCases: ['All flowers equal: the difference is 0 and every pair counts, n(n-1)/2.', 'Only two flowers: exactly one pair.', 'Large inputs in the original (values to 10^9, 2 × 10^5 flowers): the pair count can pass 32 bits, so a 64-bit integer is needed.'],
    mistakes: ['Returning count(min) × count(max) when all values are equal: that counts n² ordered pairs including a flower with itself.', 'Counting ordered pairs (i, j) and (j, i) separately, doubling the answer.', 'Storing the pair count in a 32-bit int for large inputs.'],
    hints: ['Which two values must a widest pair use?', 'If the smallest value appears 2 times and the largest 3 times, how many widest pairs are there?'],
    interview: 'State the O(n^2) pair check, then the observation that the widest pair uses the extremes. Call out the all-equal case and the 64-bit count before the interviewer asks.',
  },
  examples: [
    { name: 'Repeated extremes', raw: { nums: '6, 2, 9, 2, 9, 5' }, why: 'Spread 7, with two 2s and two 9s, so 2 × 2 = 4 widest pairs.' },
    { name: 'All equal', raw: { nums: '4, 4, 4, 4' }, why: 'Every flower is equal: difference 0, and all 6 pairs count.' },
    { name: 'Two flowers', raw: { nums: '13, 1' }, why: 'The smallest case: one pair, difference 12.' },
    { name: 'Single extremes', raw: { nums: '3, 8, 1, 30, 7' }, why: 'One smallest and one largest flower give exactly one widest pair.' },
  ],
  generate(rand) {
    const len = randInt(rand, 2, rand() < 0.3 ? 4 : 10);
    const hi = rand() < 0.2 ? 1 : randInt(rand, 2, rand() < 0.5 ? 4 : 30);
    const base = randInt(rand, 1, 30 - hi + 1);
    const vals: number[] = Array.from({ length: len }, (): number => base + randInt(rand, 0, hi - 1));
    return { nums: vals.join(', ') };
  },
});
