import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intList, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX_LEN = 8;

const header = solveNote(
  'returns how many non-empty contiguous stretches of nums have a sum that is a multiple of k',
  'nums and k',
  'A plain function fits: a list and a divisor go in, one count comes out.',
  'Counting runs of days, readings or payments whose total splits evenly into groups of k.',
);

export const countOfSubarraysWithSumDivisibleByK = problem<In, number>({
  id: 'count-of-subarrays-with-sum-divisible-by-k',
  title: 'Count of Subarrays with Sum Divisible by K',
  source: restCredit(307, 'Count of Subarrays with Sum Divisible by K', [
    tufPage('count-of-subarrays-with-sum-divisible-by-k', 'Count of Subarrays with Sum Divisible by K'),
    page('TakeUForward article: "Count of Subarrays with Sum Divisible by K"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/count-of-subarrays-with-sum-divisible-by-k'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0307'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `1 to ${S(MAX_LEN)} whole numbers from -20 to 20, separated by commas.` },
    { name: 'k', label: 'Divisor k', hint: 'A whole number from 2 to 10.' },
  ],
  limits: `1–${S(MAX_LEN)} numbers from -20 to 20; k from 2 to 10. (The original allows 10⁵ numbers from -10⁴ to 10⁴ and k up to 10⁴; eight keep every stretch visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: -20, hi: 20 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 2, 10);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const pre = [0];
    for (const x of nums) pre.push((pre[pre.length - 1] ?? 0) + x);
    let c = 0;
    for (let p = 0; p < pre.length; p++) {
      for (let q = p + 1; q < pre.length; q++) if (Math.abs((pre[q] ?? 0) - (pre[p] ?? 0)) % k === 0) c++;
    }
    return c;
  },
  format: (o) => S(o),
  pic(v, input) {
    const seen = v['seen'] instanceof Map ? (v['seen'] as Map<number, number>) : new Map<number, number>();
    const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
    const rem = typeof v['rem'] === 'number' ? v['rem'] : null;
    const table = [...seen].map(([r, c]) => [`remainder ${S(r)}`, `${S(c)} prefix(es)`] as const);
    return hashViz(input.nums, table, i, rem === null ? null : `remainder ${S(rem)}`, rem === null ? null : seen.has(rem));
  },
  brute: {
    name: 'Grow every subarray from every start',
    idea: 'For each start i, extend the end j one step at a time, keeping a running sum, and count the sums that are multiples of k. There are n(n + 1)/2 subarrays, so the work grows with the square of n.',
    watch: ['i', 'j', 'sum', 'count'],
    pic(v, input) {
      const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
      const j = typeof v['j'] === 'number' && v['j'] < input.nums.length ? v['j'] : null;
      const marks: Record<string, number> = {};
      if (i !== null) marks['i'] = i;
      if (j !== null) marks['j'] = j;
      return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: i !== null && j !== null ? [i, j] : null });
    },
    listing: `function solve({ nums, k }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      if (sum % k === 0) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of good subarrays at 0.', 'No subarray has been tested yet.', 'A plain number that grows by one per match.', 'Listing the subarrays would use memory the question does not need.', 'Counting how many candidates pass a test.'),
      N(3, 'Picks the start index i of the subarray.', 'Every subarray starts somewhere, so every start is tried.', 'i runs from 0 to the last index.', 'Fixing the end first and growing leftwards works the same way.', 'The outer loop of an all-subarrays search.'),
      N(4, 'Resets the running sum for this start.', 'A new start means a new subarray, so the old total no longer applies.', 'sum begins at 0 and the inner loop adds one value at a time.', 'Re-adding nums[i..j] from scratch for every j would cost O(n³).', 'Reusing work by extending a subarray one step at a time.'),
      N(5, 'Moves the end index j one step to the right.', 'Each j gives the subarray nums[i..j], a new candidate.', 'j starts at i, so the one-value subarray is included.', 'Starting j at i + 1 would skip single-value subarrays.', 'Extending a window to the right.'),
      N(6, 'Adds nums[j] to the running sum.', 'sum must equal the total of nums[i..j].', 'One addition extends the previous total.', 'Prefix sums would give any total in O(1) but need an extra array.', 'Maintaining a running total.'),
      N(7, 'Checks whether k divides the sum.', 'Only sums that are multiples of k are counted.', 'A negative multiple gives remainder -0 in JavaScript, which still equals 0.', 'Normalising with ((sum % k) + k) % k is safer in languages where it matters.', 'The divisibility test.'),
      N(8, 'Counts this subarray.', 'Its sum is a multiple of k.', 'count grows by one.', 'count += 1 is the same thing.', 'Counting a candidate that passed.'),
      N(12, 'Returns the number of good subarrays.', 'Every start and every end has been tried.', 'count holds one for each matching subarray.', 'Returning the subarrays themselves would be a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops visit all n(n + 1)/2 subarrays, each extended in O(1); only a few numbers are stored.' },
  },
  optimal: {
    name: 'Count equal prefix remainders in a map',
    idea: 'The sum of nums[a..b] is prefix(b) - prefix(a - 1), so it is a multiple of k exactly when the two prefix sums leave the same remainder. Walk once, keeping a map from remainder to how many earlier prefixes had it; each new prefix pairs with all of them.',
    watch: ['i', 'prefix', 'rem', 'seen', 'count'],
    listing: `function solve({ nums, k }) {
  const seen = new Map([[0, 1]]);
  let prefix = 0;
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    prefix += nums[i];
    const rem = ((prefix % k) + k) % k;
    count += seen.get(rem) ?? 0;
    seen.set(rem, (seen.get(rem) ?? 0) + 1);
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates the map seen, already holding remainder 0 once.', 'The empty prefix (sum 0) lets subarrays that start at index 0 be counted.', 'new Map with one [0, 1] pair: remainder 0 seen one time.', 'An array of k counters with slot 0 set to 1 works equally well.', 'Prefix-sum counting with a hash map.'),
      N(3, 'Starts the running prefix sum at 0.', 'prefix will hold nums[0] + … + nums[i].', 'A plain number updated once per index.', 'Storing every prefix in an array is unnecessary; only remainders are compared.', 'Keeping a running prefix sum.'),
      N(4, 'Starts the count of good subarrays at 0.', 'Each lookup adds a group of subarrays ending at i.', 'A plain number variable.', 'Nothing simpler holds a running total.', 'Accumulating a count from lookups.'),
      N(5, 'Moves to the next index i, the end of the subarrays counted now.', 'Every subarray has exactly one end, so each is counted once.', 'i runs from 0 to the last index.', 'for…of would hide the index the picture uses.', 'A single pass over the array.'),
      N(6, 'Adds nums[i] to the prefix sum.', 'prefix must be the total of everything up to i.', 'One addition per index.', 'Recomputing the total from scratch would cost O(n) each time.', 'Maintaining a running prefix sum.'),
      N(7, 'Works out rem, the prefix\'s remainder, always from 0 to k - 1.', 'Two prefixes with equal remainders differ by a multiple of k.', 'JavaScript % keeps the sign, so adding k and taking % k again turns -1 into k - 1.', 'Using prefix % k alone would file -1 and k - 1 under different keys.', 'Normalising remainders of negative numbers.'),
      N(8, 'Adds how many earlier prefixes share this remainder.', 'Each such earlier prefix starts a subarray ending at i whose sum is a multiple of k.', 'get returns the stored count; ?? 0 covers remainders not seen yet.', 'Scanning all earlier prefixes would bring back O(n²).', 'Counting matches with one hash lookup.'),
      N(9, 'Records this prefix\'s remainder in the map.', 'Later indices may pair with this prefix.', 'get with ?? 0, plus one, then set.', 'Adding it before the lookup would pair the prefix with itself (an empty subarray).', 'Updating a frequency map after using it.'),
      N(11, 'Returns the number of good subarrays.', 'Every end index has been counted against all earlier prefixes.', 'count summed one lookup per index.', 'Returning the map would leave the counting to the caller.', 'The end of a prefix-sum count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(min(n + 1, k))', reason: 'One pass with an O(1) map lookup and write per index; the map holds at most one entry per remainder, and at most n + 1 prefixes exist.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers (some may be negative) and a whole number k of at least 2. Count the non-empty contiguous subarrays whose sum is a multiple of k (0 counts as a multiple). Subarrays at different positions are counted separately, even if their values match.',
    inputFormat: 'nums: a non-empty list of whole numbers. k: a whole number, at least 2.',
    outputFormat: 'One number: how many subarrays qualify.',
    intuition: 'A subarray sum is the difference of two prefix sums. A difference is a multiple of k exactly when both prefixes leave the same remainder, so the task becomes counting pairs of prefixes with equal remainders, which a map does in one pass.',
    bruteForce: 'Try every start and grow the end with a running sum: O(n²) time, O(1) memory.',
    optimal: 'Prefix remainders counted in a map seeded with remainder 0: O(n) time, O(min(n + 1, k)) memory.',
    edgeCases: ['A single number: the answer is 1 if k divides it, else 0.', 'Negative numbers give negative remainders in JavaScript, Java and C++; normalise them to 0..k - 1.', 'Zeros: every subarray of zeros has sum 0, which counts.', 'Without the starting entry for remainder 0, subarrays beginning at index 0 are missed.'],
    mistakes: ['Forgetting to seed the map with remainder 0 counted once.', 'Using prefix % k directly when prefixes can be negative.', 'Recording the current prefix before looking it up, which counts empty subarrays.'],
    hints: ['How can the sum of nums[a..b] be written using two running totals?', 'When is the difference of two numbers a multiple of k, in terms of their remainders?'],
    interview: 'Start from the O(n²) running-sum scan, then derive the prefix-remainder idea. Mention the negative remainder pitfall explicitly; it is the most common bug. With k small, an array of k counters replaces the map.',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '2, 7, -3, 4, 5', k: '3' }, why: 'Six subarrays qualify, among them [-3], [4, 5] and the whole list (sum 15); -3 makes a negative prefix step.' },
    { name: 'One negative number', raw: { nums: '-4', k: '2' }, why: 'The smallest input, and negative: -4 is a multiple of 2, so the answer is 1.' },
    { name: 'Nothing divides', raw: { nums: '1, 1', k: '5' }, why: 'Sums 1, 1 and 2 are not multiples of 5: the answer is 0.' },
    { name: 'All zeros', raw: { nums: '0, 0, 0', k: '7' }, why: 'Every one of the 6 subarrays sums to 0, which counts.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const top = rand() < 0.5 ? 5 : 20;
    const nums = Array.from({ length: n }, () => randInt(rand, -top, top));
    return { nums: nums.join(', '), k: S(randInt(rand, 2, 10)) };
  },
});
