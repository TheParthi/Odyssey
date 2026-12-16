import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the largest product that any three different entries of nums can make',
  'nums',
  'A plain function fits: the numbers are only read and one product comes back.',
  'Picking three factors for the biggest combined effect when some factors can be negative.',
);

export const maximumProductOfThreeNumbers = problem<In, number>({
  id: 'maximum-product-of-three-numbers',
  title: 'Maximum Product of Three Numbers',
  source: restCredit(285, 'Maximum Product of Three Numbers', [
    tufPage('maximum-product-of-three-numbers', 'Maximum Product of Three Numbers'),
    doocs(628, 'Maximum Product of Three Numbers'),
    leetcode('maximum-product-of-three-numbers', 628, 'Maximum Product of Three Numbers'),
  ]),
  family: 'array',
  catalogueIds: ['t0285'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -1000 to 1000, separated by commas. 3 to 10 of them.' }],
  limits: '3–10 numbers, each -1000 to 1000. (The original allows up to 10,000 numbers; ten keep every triple countable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 3, max: 10, lo: -1000, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const products = nums.flatMap((x, i) => nums.slice(i + 1).flatMap((y, j) => nums.slice(i + j + 2).map((z) => x * y * z)));
    return products.reduce((m, p) => (p > m ? p : m));
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const key of ['i', 'j', 'k']) {
      const x = v[key];
      if (typeof x === 'number' && x < input.nums.length) marks[key] = x;
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every triple',
    idea: 'Multiply every choice of three different positions and keep the largest product. Nothing can be missed, but n numbers give about n³/6 triples.',
    watch: ['i', 'j', 'k', 'best'],
    listing: `function solve({ nums }) {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      for (let k = j + 1; k < nums.length; k++) {
        best = Math.max(best, nums[i] * nums[j] * nums[k]);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best product at minus infinity.', 'Products can be negative, so 0 would be a wrong starting answer.', 'Any real product is larger, so the first triple replaces it.', 'Starting with the product of the first three entries also works.', 'A running maximum with a sentinel.'),
      N(3, 'Picks the first position of the triple, i.', 'Every entry could be part of the best triple.', 'i runs over every index.', 'Limiting i to n - 3 would skip passes where no triple is left.', 'The outer loop of an all-triples search.'),
      N(4, 'Picks the second position, j, after i.', 'Starting after i keeps positions different and visits each set once.', 'j runs from i + 1 to the last index.', 'Starting at 0 would repeat triples in other orders.', 'Enumerating combinations without repeats.'),
      N(5, 'Picks the third position, k, after j.', 'Three increasing positions name each triple exactly once.', 'k runs from j + 1 to the last index.', 'Starting at 0 would reuse positions i and j.', 'Enumerating combinations without repeats.'),
      N(6, 'Keeps the larger of the best product and this triple\'s product.', 'This triple is a candidate answer.', 'Math.max compares the two products.', 'An if (p > best) update does the same.', 'Updating a running maximum.'),
      N(10, 'Returns the largest product found.', 'Every triple has been multiplied.', 'best holds the answer; three entries always exist.', 'Returning the triple would answer "which" instead of "how much".', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Three nested loops visit n(n - 1)(n - 2)/6 triples; only the best product is stored.' },
  },
  better: {
    name: 'Sort, then compare two candidates',
    idea: 'After sorting, the best product is either the three largest values, or the two smallest (most negative) times the largest. Two negatives make a positive, so a pair of big negatives can beat the second and third largest.',
    watch: ['a', 'n', 'top', 'mixed'],
    pic(v, input) {
      if (!Array.isArray(v['a'])) return arrayViz(input.nums);
      const a = v['a'] as number[];
      const n = a.length;
      const highlight = typeof v['mixed'] === 'number' ? [0, 1, n - 1] : typeof v['top'] === 'number' ? [n - 3, n - 2, n - 1] : [];
      return arrayViz(a, { highlight, settled: Array.from({ length: n }, (_, k) => k) });
    },
    listing: `function solve({ nums }) {
  const a = nums.slice().sort((x, y) => x - y);
  const n = a.length;
  const top = a[n - 1] * a[n - 2] * a[n - 3];
  const mixed = a[0] * a[1] * a[n - 1];
  return Math.max(top, mixed);
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy of the numbers, a.', 'Sorted, the largest and the most negative values sit at the two ends.', 'slice copies; sort with x - y orders by value, not as text.', 'Sorting nums in place would change the caller\'s array.', 'Sorting to expose the extremes.'),
      N(3, 'Names the length n.', 'The largest values sit at indices n - 1, n - 2 and n - 3.', 'A plain read of a.length.', 'Using a.at(-1) avoids n but is less familiar.', 'Naming a value used several times.'),
      N(4, 'Multiplies the three largest values, top.', 'When the big values are positive, this is usually the winner.', 'The last three entries of the sorted copy.', 'Trying other mixes of large values cannot beat these three.', 'The all-largest candidate.'),
      N(5, 'Multiplies the two smallest values by the largest, mixed.', 'Two big negatives multiply to a big positive, which can beat top.', 'a[0] and a[1] are the most negative; a[n - 1] is the largest.', 'One negative with two positives is never better than top.', 'The two-negatives candidate.'),
      N(6, 'Returns the larger of the two candidates.', 'Every best triple is one of these two shapes.', 'Math.max picks the bigger product.', 'Comparing more shapes adds nothing; the others are never larger.', 'Choosing between case-analysis candidates.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copy costs O(n log n); the two products are constant work. The copy takes O(n) memory (O(log n) when sorting in place).' },
  },
  optimal: {
    name: 'One pass keeping the three largest and two smallest',
    idea: 'The two candidates only need five values: the three largest and the two smallest. Track them in one pass, shifting each list down when a new value enters, then compare the two products.',
    watch: ['i', 'x', 'max1', 'max2', 'max3', 'min1', 'min2'],
    listing: `function solve({ nums }) {
  let max1 = -Infinity;
  let max2 = -Infinity;
  let max3 = -Infinity;
  let min1 = Infinity;
  let min2 = Infinity;
  for (let i = 0; i < nums.length; i++) {
    const x = nums[i];
    if (x > max1) {
      max3 = max2;
      max2 = max1;
      max1 = x;
    } else if (x > max2) {
      max3 = max2;
      max2 = x;
    } else if (x > max3) {
      max3 = x;
    }
    if (x < min1) {
      min2 = min1;
      min1 = x;
    } else if (x < min2) {
      min2 = x;
    }
  }
  return Math.max(max1 * max2 * max3, min1 * min2 * max1);
}`,
    notes: [
      header,
      N(2, 'Starts the largest value seen, max1, at minus infinity.', 'Any real number will replace it.', 'max1 ≥ max2 ≥ max3 is kept true all the way.', 'Seeding from the first entries needs extra special cases.', 'Tracking the top k values with sentinels.'),
      N(3, 'Starts the second largest, max2, at minus infinity.', 'It fills in as soon as a second value arrives.', 'Kept no larger than max1.', 'A sorted array of three slots would do the same with more shuffling.', 'Tracking the top k values with sentinels.'),
      N(4, 'Starts the third largest, max3, at minus infinity.', 'The answer needs the three largest values.', 'Kept no larger than max2.', 'A small heap generalises to k values, but three variables are simpler.', 'Tracking the top k values with sentinels.'),
      N(5, 'Starts the smallest value seen, min1, at plus infinity.', 'Any real number will replace it.', 'min1 ≤ min2 is kept true all the way.', 'Seeding from the first entry would need a special case.', 'Tracking the bottom k values with sentinels.'),
      N(6, 'Starts the second smallest, min2, at plus infinity.', 'The two-negatives candidate needs the two smallest values.', 'Kept no smaller than min1.', 'Tracking a third smallest is never needed.', 'Tracking the bottom k values with sentinels.'),
      N(7, 'Visits each position i once.', 'Each number may enter the top three, the bottom two, or both.', 'i runs from 0 to the last index.', 'Sorting first would cost O(n log n).', 'A single pass with running extremes.'),
      N(8, 'Reads the current number into x.', 'It is compared against both tracked lists.', 'A plain index lookup.', 'Repeating nums[i] in every test reads worse.', 'Naming the current item.'),
      N(9, 'Checks whether x beats the largest value so far.', 'Then x becomes max1 and the others move down one place.', 'A strict > keeps equal values in the lower slots, which is still correct.', 'Using >= also works; equal values are interchangeable.', 'Inserting into a short sorted list.'),
      N(10, 'Moves the old second largest down to third.', 'Everything shifts down to make room at the top.', 'max3 takes max2 first, before max2 is overwritten.', 'Changing the order of these three lines would lose a value.', 'Shifting a short sorted list.'),
      N(11, 'Moves the old largest down to second.', 'max1 is about to be replaced by x.', 'max2 takes max1 before max1 changes.', 'Doing this after the next line would copy x twice.', 'Shifting a short sorted list.'),
      N(12, 'Puts x in first place.', 'It is the largest value seen so far.', 'A plain assignment, after the shifts.', 'Nothing simpler places the new top value.', 'Inserting into a short sorted list.'),
      N(13, 'Checks whether x fits between max1 and max2 instead.', 'Then x becomes max2 and the old max2 drops to third.', 'Reached only when x is not above max1.', 'Separate ifs without else would also need the max1 test repeated.', 'Inserting into a short sorted list.'),
      N(14, 'Moves the old second largest down to third.', 'x is taking second place.', 'max3 takes max2 before it is overwritten.', 'Swapping the two lines would lose the old max2.', 'Shifting a short sorted list.'),
      N(15, 'Puts x in second place.', 'It is below max1 but above the old max2.', 'A plain assignment after the shift.', 'Nothing simpler places it.', 'Inserting into a short sorted list.'),
      N(16, 'Checks whether x fits into third place.', 'It may still beat the current third largest.', 'Reached only when x is not above max2.', 'Skipping this branch would lose values that only reach third.', 'Inserting into a short sorted list.'),
      N(17, 'Puts x in third place.', 'The old third largest is no longer among the top three.', 'A plain assignment; nothing needs shifting below it.', 'Nothing simpler places it.', 'Inserting into a short sorted list.'),
      N(19, 'Checks whether x is smaller than the smallest so far.', 'Then x becomes min1 and the old min1 becomes min2.', 'This test is separate from the max tests: one number can be in both lists.', 'Joining it to the max chain with else would miss small values early on.', 'Inserting into a short sorted list.'),
      N(20, 'Moves the old smallest up to second smallest.', 'min1 is about to be replaced by x.', 'min2 takes min1 before min1 changes.', 'Swapping the two lines would copy x into both.', 'Shifting a short sorted list.'),
      N(21, 'Puts x in first place among the smallest.', 'It is the smallest value seen so far.', 'A plain assignment after the shift.', 'Nothing simpler places it.', 'Inserting into a short sorted list.'),
      N(22, 'Checks whether x fits as the second smallest instead.', 'It is not below min1 but may be below min2.', 'Reached only when x is not below min1.', 'Leaving out this branch would keep a stale second smallest.', 'Inserting into a short sorted list.'),
      N(23, 'Puts x in second place among the smallest.', 'It is now the second most negative value seen.', 'A plain assignment.', 'Nothing simpler places it.', 'Inserting into a short sorted list.'),
      N(26, 'Returns the larger of the two candidate products.', 'The best triple is the three largest, or the two smallest with the largest.', 'Math.max over max1·max2·max3 and min1·min2·max1.', 'Checking other shapes cannot help; they are never larger.', 'Case analysis on tracked extremes.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass with a constant number of comparisons per number; only five tracked values are stored.' },
  },
  teaching: {
    statement: 'Given an array of at least three whole numbers, choose three entries at different positions so that their product is as large as possible, and return that product. Numbers may be negative or zero.',
    inputFormat: 'nums: a list of whole numbers (3 or more), each possibly negative.',
    outputFormat: 'One number: the largest product of three entries.',
    intuition: 'With only positives, the three largest win. A negative times a negative is positive, so the two most negative numbers times the largest can win instead. Those are the only two shapes that can be best.',
    bruteForce: 'Multiply every triple: O(n³) time, O(1) memory.',
    optimal: 'Track the three largest and the two smallest in one pass, then take the larger of max1·max2·max3 and min1·min2·max1: O(n) time, O(1) memory. Sorting first gives the same two candidates in O(n log n).',
    edgeCases: ['All negative → the three closest to zero (the three largest) give the answer, which is negative.', 'Two large negatives and positives → the two-negatives candidate wins.', 'Zeros can make the best product 0.', 'Exactly three numbers → the only triple is the answer.'],
    mistakes: ['Returning only the product of the three largest, forgetting two negatives.', 'Starting the best product at 0, which is wrong when every product is negative.', 'Updating max1 before shifting max2 and max3 down, losing values.'],
    hints: ['Which signs can three numbers have for a large positive product?', 'After sorting, at which ends of the array do the useful numbers sit?', 'How many values do you actually need to remember while scanning?'],
    interview: 'Name the two candidate shapes and argue why no other shape can win. Give the sort version first, then the one-pass version; test an all-negative input and one with two big negatives.',
  },
  examples: [
    { name: 'All positive', raw: { nums: '7, 5, 1' }, why: 'Only one triple: 7 × 5 × 1 = 35. Each value lands in a lower slot than the one before.' },
    { name: 'Two negatives win', raw: { nums: '-8, -6, 2, 4, 3' }, why: '(-8) × (-6) × 4 = 192 beats 4 × 3 × 2 = 24.' },
    { name: 'All negative', raw: { nums: '-5, -4, -3, -2' }, why: 'Every product is negative; the best is -4 × -3 × -2 = -24, so starting at 0 would be wrong.' },
    { name: 'Zeros', raw: { nums: '0, -3, 0, 2' }, why: 'Any triple with a zero gives 0, and every other triple is negative: the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 3, 10);
    const hi = rand() < 0.6 ? 10 : 1000;
    const nums = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { nums: nums.join(', ') };
  },
});
