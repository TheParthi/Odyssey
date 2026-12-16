import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_LEN = 10;
const MAX_VAL = 100;

const header = solveNote(
  'returns how many contiguous, non-empty subarrays of nums have an even product',
  'nums',
  'A plain function is enough: one list in, one count out.',
  'Counting ranges that contain at least one item with a given property.',
);

function draw(v: Vars, input: In): Viz {
  const marks: Record<string, number> = {};
  for (const name of ['i', 'j', 't', 'lastEven']) {
    const x = v[name];
    if (typeof x === 'number' && x >= 0 && x < input.nums.length) marks[name] = x;
  }
  const i = v['i'];
  const j = v['j'];
  const range = typeof i === 'number' && typeof j === 'number' && i <= j && j < input.nums.length ? ([i, j] as [number, number]) : null;
  return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
}

export const numberOfSubarraysHavingEvenProduct = problem<In, number>({
  id: 'number-of-subarrays-having-even-product',
  title: 'Number of Subarrays Having Even Product',
  source: restCredit(887, 'Number of Subarrays Having Even Product', [
    tufPage('number-of-subarrays-having-even-product', 'Number of Subarrays Having Even Product'),
    doocs(2495, 'Number of Subarrays Having Even Product'),
    leetcode('number-of-subarrays-having-even-product', 2495, 'Number of Subarrays Having Even Product'),
  ]),
  family: 'dp',
  catalogueIds: ['t0887'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from 1 to ${S(MAX_VAL)}, separated by commas. 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} numbers, each 1–${S(MAX_VAL)}. (The original allows 100,000 numbers up to 100,000, so the answer needs a 64-bit integer; ten keeps every subarray visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: 1, hi: MAX_VAL });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    let allOdd = 0;
    let run = 0;
    for (const x of [...nums, 2]) {
      if (x % 2 === 1) run++;
      else {
        allOdd += (run * (run + 1)) / 2;
        run = 0;
      }
    }
    return (n * (n + 1)) / 2 - allOdd;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Check every subarray\'s product',
    idea: 'List every subarray by its start i and end j, multiply its numbers and count it when the product is even. Only the parity of the product matters, so each multiplication keeps just the remainder mod 2, which stays exact however long the subarray is.',
    watch: ['count', 'i', 'j', 'product', 't'],
    listing: `function solve({ nums }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i; j < nums.length; j++) {
      let product = 1;
      for (let t = i; t <= j; t++) {
        product = product * nums[t] % 2;
      }
      if (product === 0) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of even-product subarrays at 0.', 'Each qualifying subarray adds one.', 'A plain zero accumulator.', 'Collecting the subarrays in a list and counting later uses more memory.', 'Counting items that pass a test.'),
      N(3, 'Picks the start i of the subarray.', 'Every index can start a subarray.', 'i runs from 0 to the last index.', 'Looping over lengths first visits the same subarrays in another order.', 'The outer loop of an all-subarrays search.'),
      N(4, 'Picks the end j, at or after i.', 'Together, i and j name one subarray.', 'j runs from i to the last index, so a subarray may be one number long.', 'Starting j at i + 1 would skip single-number subarrays.', 'Enumerating contiguous ranges.'),
      N(5, 'Starts the product at 1.', '1 is the neutral starting point for multiplying.', 'A plain number, reset for every subarray.', 'Carrying the product over from the previous j is the better approach.', 'Seeding a running product.'),
      N(6, 'Walks through the numbers of the subarray.', 'Each one is a factor of the product.', 't runs from i to j inclusive.', 'Checking "is any number even" directly gives the same answer.', 'The innermost loop of a cubic search.'),
      N(7, 'Multiplies in nums[t], keeping only odd or even.', 'Real products of many numbers grow past exact range, but their parity is all that is needed.', 'product * nums[t] % 2 leaves 0 for even and 1 for odd.', 'Multiplying the full values would lose precision on long subarrays.', 'Working modulo 2 to track parity.'),
      N(9, 'Checks whether the product is even.', 'Only even products count.', 'product is 0 exactly when some factor was even.', 'Testing product % 2 === 0 on a full product is the same, when exact.', 'Testing a candidate.'),
      N(10, 'Counts this subarray.', 'Its product is even.', 'count grows by one.', 'Recording i and j would let the subarrays be printed.', 'Counting a match.'),
      N(14, 'Returns the number of even-product subarrays.', 'Every subarray has been checked.', 'count holds the total.', 'Returning the list of subarrays would answer a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'There are about n²/2 subarrays and each is multiplied out in up to n steps; only a few numbers are stored.' },
  },
  better: {
    name: 'Extend each start with a running "has an even" flag',
    idea: 'Fix the start i and grow the end j one step at a time. A product is even exactly when the subarray holds an even number, and once an even number is inside, every longer subarray from i keeps it. So one flag replaces the inner multiplication.',
    watch: ['count', 'i', 'hasEven', 'j'],
    listing: `function solve({ nums }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    let hasEven = false;
    for (let j = i; j < nums.length; j++) {
      if (nums[j] % 2 === 0) {
        hasEven = true;
      }
      if (hasEven) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of even-product subarrays at 0.', 'Each qualifying subarray adds one.', 'A plain zero accumulator.', 'A list of subarrays would use more memory for the same count.', 'Counting items that pass a test.'),
      N(3, 'Picks the start i.', 'All subarrays starting at i are handled together.', 'i runs from 0 to the last index.', 'Fixing the end instead and growing leftwards works the same way.', 'The outer loop of a quadratic search.'),
      N(4, 'Starts the flag as "no even number yet".', 'The subarray from i is about to start growing from one number.', 'hasEven = false, reset for each start.', 'Keeping a parity product of 1 is the same idea with arithmetic.', 'Seeding a running property of a growing range.'),
      N(5, 'Grows the subarray one number at a time to end j.', 'Each j is one more subarray starting at i.', 'j runs from i to the last index.', 'Recomputing each subarray from scratch is the brute force.', 'Extending a range incrementally.'),
      N(6, 'Checks whether the new number is even.', 'An even factor makes the product even.', 'nums[j] % 2 === 0.', 'A bit test (nums[j] & 1) === 0 is the same.', 'Updating a running property.'),
      N(7, 'Remembers that the subarray now holds an even number.', 'It stays true for every longer subarray from i.', 'Sets hasEven to true; it is never reset inside this start.', 'Breaking out and adding the remaining count at once is the next speed-up.', 'A flag that only turns on.'),
      N(9, 'Checks whether the subarray i..j has an even product.', 'That is exactly when it contains an even number.', 'Reads the hasEven flag as it stands.', 'Testing the parity product would be the same.', 'Testing a candidate cheaply.'),
      N(10, 'Counts the subarray i..j.', 'Its product is even.', 'count grows by one.', 'Adding (n - j) once and breaking would skip the rest of the loop.', 'Counting a match.'),
      N(14, 'Returns the number of even-product subarrays.', 'Every start and end has been checked.', 'count holds the total.', 'Subtracting the all-odd count from the total is another route.', 'The end of a quadratic count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n starts grows its end across the rest of the array with constant work per step; one flag and a counter are kept.' },
  },
  optimal: {
    name: 'Count by the nearest even number to the left',
    idea: 'For each end i, a subarray ending at i has an even product exactly when it reaches back to the last even number at or before i. If that number sits at lastEven, the starts 0..lastEven all work: lastEven + 1 subarrays. Sum that over every i in one pass.',
    watch: ['count', 'lastEven', 'i'],
    listing: `function solve({ nums }) {
  let count = 0;
  let lastEven = -1;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] % 2 === 0) {
      lastEven = i;
    }
    count += lastEven + 1;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of even-product subarrays at 0.', 'Each end i adds the subarrays ending there.', 'A plain zero accumulator.', 'Counting the all-odd subarrays and subtracting from the total also works.', 'Summing contributions per end position.'),
      N(3, 'Sets lastEven to -1: no even number seen yet.', 'With no even number, lastEven + 1 adds 0 subarrays.', '-1 is just before index 0, so the formula needs no special case.', 'A separate flag plus an index is the same with more code.', 'A sentinel for "not found yet".'),
      N(4, 'Visits every end position i once.', 'Each subarray is counted at its last index.', 'i runs from 0 to the last index.', 'Counting by start instead needs the next even number to the right.', 'A single pass that counts by the right end.'),
      N(5, 'Checks whether nums[i] is even.', 'An even number becomes the nearest even for this and later ends.', 'nums[i] % 2 === 0.', 'A bit test (nums[i] & 1) === 0 is the same.', 'Updating a last-seen position.'),
      N(6, 'Records i as the latest even position.', 'Later ends only need to reach back this far.', 'Assigns i to lastEven.', 'Keeping every even position in a list is not needed; only the latest matters.', 'Tracking the most recent occurrence.'),
      N(8, 'Adds the subarrays ending at i that contain an even number.', 'Starts from 0 up to lastEven all include it; later starts hold only odd numbers.', 'count += lastEven + 1, which adds 0 while no even number has appeared.', 'Adding i + 1 and subtracting the odd-run length is the same sum.', 'Counting by contribution of each end position.'),
      N(10, 'Returns the total.', 'Every end position has added its share.', 'count can reach about n²/2, which needs a 64-bit integer in the original.', 'Using a 32-bit int in other languages would overflow at full size.', 'Ending a single-pass count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n numbers with constant work each; only the count and one index are kept.' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers. Count how many contiguous, non-empty subarrays have a product that is even. Subarrays at different positions count separately even if they hold the same numbers.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'One whole number: how many subarrays have an even product (it can exceed 32 bits in the original).',
    intuition: 'A product is even as soon as one factor is even. So a subarray qualifies exactly when it contains an even number. For a fixed right end, the qualifying left ends are everything up to the most recent even number.',
    bruteForce: 'Multiply out every subarray (tracking only parity) and count the even ones: O(n³), or O(n²) by extending each start.',
    optimal: 'Scan once, remembering the latest even index; each end i adds lastEven + 1 subarrays. O(n) time, O(1) memory.',
    edgeCases: ['A single odd number → 0.', 'A single even number → 1.', 'All odd → 0; all even → n(n + 1)/2.', 'At full size the answer reaches about 5 · 10^9, beyond a 32-bit integer.'],
    mistakes: ['Multiplying real values, which overflows; only parity matters.', 'Adding i - lastEven instead of lastEven + 1 (that counts the all-odd subarrays).', 'Storing the answer in a 32-bit integer in languages that have one.'],
    hints: ['When is a product of whole numbers even?', 'Fix the right end of the subarray. Which left ends make it contain an even number?'],
    interview: 'State the "contains an even" reduction first. Then either count all-odd runs and subtract from n(n + 1)/2, or use the last-even index per end. Point out the 64-bit result.',
  },
  examples: [
    { name: 'Mixed odds and evens', raw: { nums: '3, 4, 5, 7, 8, 1' }, why: 'Two even numbers split the odd runs; each end adds a different number of subarrays (16 in all).' },
    { name: 'A single odd number', raw: { nums: '9' }, why: 'The smallest case: one subarray, odd product, so 0.' },
    { name: 'All even', raw: { nums: '2, 6, 10' }, why: 'Every one of the 6 subarrays contains an even number.' },
    { name: 'All odd', raw: { nums: '1, 3, 5, 7' }, why: 'No subarray contains an even number, so 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const oddBias = rand();
    const nums = Array.from({ length: n }, () => {
      const x = randInt(rand, 1, MAX_VAL / 2) * 2;
      return rand() < oddBias ? x - 1 : x;
    });
    return { nums: nums.join(', ') };
  },
});
