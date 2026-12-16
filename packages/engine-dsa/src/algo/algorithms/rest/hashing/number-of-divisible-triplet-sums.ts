import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly d: number;
}

const MAX_LEN = 8;

const header = solveNote(
  'returns how many index triples i < j < k have nums[i] + nums[j] + nums[k] divisible by d',
  'nums and d',
  'A plain function fits: one list and one divisor go in, one count comes out.',
  'Counting groups whose total lands on a multiple: batches that fill whole boxes, bills that split evenly.',
);

export const numberOfDivisibleTripletSums = problem<In, number>({
  id: 'number-of-divisible-triplet-sums',
  title: 'Number of Divisible Triplet Sums',
  source: restCredit(272, 'Number of Divisible Triplet Sums', [
    tufPage('number-of-divisible-triplet-sums', 'Number of Divisible Triplet Sums'),
    doocs(2964, 'Number of Divisible Triplet Sums'),
    leetcode('number-of-divisible-triplet-sums', 2964, 'Number of Divisible Triplet Sums'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0272'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `1 to ${S(MAX_LEN)} whole numbers from 1 to 100, separated by commas.` },
    { name: 'd', label: 'Divisor d', hint: 'A whole number from 1 to 20.' },
  ],
  limits: `1–${S(MAX_LEN)} numbers from 1 to 100; d from 1 to 20. (The original allows 1000 numbers and values and d up to 10⁹; eight numbers keep every triple visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: 1, hi: 100 });
    if (!a.ok) return a;
    const d = intValue(raw['d'], 'd', 1, 20);
    if (!d.ok) return d;
    return { ok: true, input: { nums: a.input, d: d.input } };
  },
  oracle({ nums, d }) {
    const pick = (from: number, left: number, total: number): number => {
      if (left === 0) return total % d === 0 ? 1 : 0;
      let c = 0;
      for (let t = from; t < nums.length; t++) c += pick(t + 1, left - 1, total + (nums[t] ?? 0));
      return c;
    };
    return pick(0, 3, 0);
  },
  format: (o) => S(o),
  pic(v, input) {
    const cnt = v['cnt'] instanceof Map ? (v['cnt'] as Map<number, number>) : new Map<number, number>();
    const j = typeof v['j'] === 'number' && v['j'] < input.nums.length ? v['j'] : null;
    const need = typeof v['need'] === 'number' ? v['need'] : null;
    const table = [...cnt].sort((x, y) => x[0] - y[0]).map(([r, c]) => [`remainder ${S(r)}`, `${S(c)} earlier`] as const);
    return hashViz(input.nums, table, j, need === null ? null : `remainder ${S(need)}`, need === null ? null : cnt.has(need));
  },
  brute: {
    name: 'Try every triple',
    idea: 'Pick every i < j < k, add the three values and test the sum against d. Simple and clearly correct, but n numbers give about n³/6 triples.',
    watch: ['i', 'j', 'k', 'sum', 'count'],
    pic(v, input) {
      const marks: Record<string, number> = {};
      for (const name of ['i', 'j', 'k']) {
        const at = v[name];
        if (typeof at === 'number' && at < input.nums.length) marks[name] = at;
      }
      return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ nums, d }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      for (let k = j + 1; k < nums.length; k++) {
        const sum = nums[i] + nums[j] + nums[k];
        if (sum % d === 0) {
          count++;
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the triple count at 0.', 'No triple has been tested yet, so none has been counted.', 'A plain number that only ever grows by one.', 'Collecting the triples in a list would use memory for nothing.', 'Counting how many candidates pass a test.'),
      N(3, 'Picks the first index i of the triple.', 'Every index can be the smallest of a qualifying triple.', 'i runs over every index from 0 to the last.', 'Stopping i two before the end saves a few empty passes but reads worse.', 'The outer loop of an all-triples search.'),
      N(4, 'Picks the second index j, always after i.', 'Keeping j after i lists each set of indices in one order only.', 'j runs from i + 1 to the last index.', 'Starting j at 0 would count each triple several times.', 'Enumerating unordered triples.'),
      N(5, 'Picks the third index k, always after j.', 'k after j completes the triple i < j < k exactly once.', 'k runs from j + 1 to the last index.', 'Starting k at i + 1 would let k equal j and reuse an element.', 'Enumerating unordered triples.'),
      N(6, 'Adds the three chosen values into sum.', 'The total decides whether the triple counts.', 'Three array reads and two additions.', 'Keeping a running nums[i] + nums[j] outside the k loop saves one addition.', 'Scoring a candidate before judging it.'),
      N(7, 'Checks whether d divides the sum.', 'Only triples whose sum is a multiple of d are counted.', 'The remainder operator % gives 0 exactly for multiples of d.', 'Comparing sum / d with Math.floor(sum / d) works but is clumsier.', 'The divisibility test.'),
      N(8, 'Counts this triple.', 'Its sum is a multiple of d.', 'count grows by one.', 'count += 1 is the same thing.', 'Counting a candidate that passed.'),
      N(13, 'Returns the number of qualifying triples.', 'Every triple has been tested once.', 'count is 0 when nothing qualified or fewer than three numbers exist.', 'Returning the triples themselves would be a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Three nested loops visit n(n - 1)(n - 2)/6 triples; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Fix the middle and last, look up the first by remainder',
    idea: 'Walk j from left to right. For every k after j, the first number must have remainder (d - (nums[j] + nums[k]) mod d) mod d; a map already holds how many earlier indices i < j have each remainder, so one lookup counts all of them. After j\'s pairs, add nums[j]\'s remainder to the map.',
    watch: ['j', 'k', 'need', 'cnt', 'r', 'count'],
    listing: `function solve({ nums, d }) {
  const cnt = new Map();
  let count = 0;
  for (let j = 0; j < nums.length; j++) {
    for (let k = j + 1; k < nums.length; k++) {
      const need = (d - (nums[j] + nums[k]) % d) % d;
      count += cnt.get(need) ?? 0;
    }
    const r = nums[j] % d;
    cnt.set(r, (cnt.get(r) ?? 0) + 1);
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates the map cnt from a remainder to how many earlier numbers have it.', 'Only a value\'s remainder by d matters for divisibility, so equal remainders are grouped.', 'A Map keyed by remainder; a missing key means none seen.', 'An array of d counters works as well when d is small.', 'Counting by remainder with a hash map.'),
      N(3, 'Starts the triple count at 0.', 'Lookups add whole groups of triples to it.', 'A plain number variable.', 'Nothing simpler holds a running total.', 'Accumulating a count from lookups.'),
      N(4, 'Takes j as the middle index of the triple.', 'With j fixed, every earlier index i is already in the map.', 'j runs from 0 to the last index.', 'Fixing i first and looking ahead would need counts of later values instead.', 'Splitting a triple into "seen so far" and "pair from here".'),
      N(5, 'Takes k as the last index, after j.', 'Each pair (j, k) needs its own lookup for a matching i.', 'k runs from j + 1 to the last index.', 'Starting k at j would pair an element with itself.', 'Enumerating pairs to the right of a split.'),
      N(6, 'Works out need, the remainder the first number must have.', 'nums[i] + nums[j] + nums[k] is a multiple of d when the remainders add to 0 mod d.', 'd minus the pair\'s remainder, then % d again so a pair remainder of 0 needs 0, not d.', 'Using -sum % d would give a negative remainder in JavaScript.', 'Turning a divisibility target into a lookup key.'),
      N(7, 'Adds how many earlier numbers have that remainder.', 'Each of them completes this pair into a qualifying triple with i < j.', 'get returns the stored count; ?? 0 covers remainders never seen.', 'Looping over earlier indices instead would bring back the cubic cost.', 'Counting matches with one hash lookup.'),
      N(9, 'Finds r, the remainder of nums[j].', 'For the next j, this index becomes one of the earlier candidates for i.', 'The % operator; values are positive so r is between 0 and d - 1.', 'Storing the value itself would need d-aware matching later.', 'Reducing a value to the part that matters.'),
      N(10, 'Counts nums[j] under remainder r.', 'Later middles may pick this index as their first element.', 'get with ?? 0 reads the old count, set stores it plus one.', 'Adding it before the k loop would let i equal j.', 'Updating a frequency map after using it.'),
      N(12, 'Returns the number of qualifying triples.', 'Every pair (j, k) has been matched against all earlier i.', 'count summed one lookup per pair.', 'Returning the map would leave the counting to the caller.', 'The end of a counting solution.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'There are n(n - 1)/2 pairs (j, k), each costing one O(1) map lookup; the map holds at most min(n, d) remainders.' },
  },
  teaching: {
    statement: 'You get a list of positive whole numbers and a positive divisor d. Count the triples of positions i < j < k for which nums[i] + nums[j] + nums[k] is a multiple of d. Positions are what count, so equal values at different positions form different triples.',
    inputFormat: 'nums: a list of positive whole numbers. d: a positive whole number.',
    outputFormat: 'One number: how many triples qualify.',
    intuition: 'Divisibility by d depends only on remainders. If you fix the last two positions, you know the remainder the first must have, and a map of remainders seen so far tells you at once how many earlier positions fit.',
    bruteForce: 'Test all n(n - 1)(n - 2)/6 triples: O(n³) time, O(1) memory.',
    optimal: 'Walk j; for each k > j look up the needed remainder among earlier values, then add nums[j]\'s remainder to the map: O(n²) time, O(n) memory.',
    edgeCases: ['Fewer than three numbers → no triple exists, so the answer is 0.', 'd = 1 → every triple counts: n(n - 1)(n - 2)/6.', 'A pair whose sum is already a multiple of d needs remainder 0, not d.', 'In the original, values near 10⁹ make sums near 3 · 10⁹, past a 32-bit int; take remainders first in such languages.'],
    mistakes: ['Writing (d - sum % d) without the final % d, so remainder 0 looks for key d.', 'Adding nums[j] to the map before its own pairs, which lets i equal j.', 'Overflowing a 32-bit sum in Java or C++ on large values.'],
    hints: ['Does the sum being a multiple of d depend on the values, or only on their remainders?', 'If j and k are fixed, what remainder must nums[i] have? Where could you count those quickly?'],
    interview: 'State the cubic baseline, then reduce to remainders. Explain the order of updates (look up first, add j afterwards) that enforces i < j. Mention overflow in fixed-width languages.',
  },
  examples: [
    { name: 'Several triples qualify', raw: { nums: '3, 3, 4, 7, 8', d: '5' }, why: 'Triples such as 3 + 4 + 8 = 15 and 3 + 3 + 4 = 10 count; equal 3s at different positions count separately.' },
    { name: 'Too short for a triple', raw: { nums: '6', d: '3' }, why: 'The smallest input: no triple exists, so the answer is 0.' },
    { name: 'd = 1 counts everything', raw: { nums: '2, 9, 5, 1', d: '1' }, why: 'Every sum is a multiple of 1, so all 4 triples count.' },
    { name: 'Nothing divides', raw: { nums: '1, 1, 1, 1', d: '2' }, why: 'Every triple sums to 3, which is odd: the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const top = rand() < 0.5 ? 10 : 100;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, top));
    return { nums: nums.join(', '), d: S(randInt(rand, 1, rand() < 0.5 ? 6 : 20)) };
  },
});
