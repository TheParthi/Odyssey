import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 10;
const MAX_V = 40;

const header = solveNote(
  'returns the largest greatest common divisor of any two entries of nums at different positions',
  'nums',
  'A plain function is enough; the answer is one number.',
  'Finding the largest shared step size, batch size or tile size that two items have in common.',
);

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const commonDivisors = problem<In, number>({
  id: 'common-divisors',
  title: 'Common Divisors',
  source: restCredit(1126, 'Common Divisors', [
    tufPage('common-divisors', 'Common Divisors'),
    page('CSES Problem Set: "Common Divisors" (the same largest-pair-gcd question)', 'https://cses.fi/problemset/task/1081'),
  ]),
  family: 'math',
  catalogueIds: ['t1126'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `2 to ${String(MAX_N)} whole numbers from 1 to ${String(MAX_V)}, separated by commas.` }],
  limits: `2–${String(MAX_N)} numbers, each from 1 to ${String(MAX_V)}. (The original allows 200,000 numbers up to 1,000,000; small values keep every multiple visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 2, max: MAX_N, lo: 1, hi: MAX_V });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let best = 1;
    nums.forEach((x, i) => {
      nums.slice(i + 1).forEach((y) => {
        for (let d = Math.min(x, y); d > best; d--) {
          if (x % d === 0 && y % d === 0) {
            best = d;
            break;
          }
        }
      });
    });
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const g = at(v['g']);
    const i = at(v['i']);
    const j = at(v['j']);
    if (g !== null && g >= 1 && i === null) {
      const hits = input.nums.flatMap((x, k) => (x % g === 0 ? [k] : []));
      return arrayViz(input.nums, { marks: {}, highlight: hits, settled: hits });
    }
    const marks: Record<string, number> = {};
    if (i !== null && i < input.nums.length) marks['i'] = i;
    if (j !== null && j < input.nums.length) marks['j'] = j;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Euclid on every pair',
    idea: 'Take every pair of positions, compute their gcd with Euclid\'s remainder steps, and keep the largest. About n²/2 pairs, each costing a few remainder steps: fine for small inputs, far too slow for 200,000 numbers.',
    watch: ['i', 'j', 'a', 'b', 'best'],
    listing: `function solve({ nums }) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      let a = nums[i];
      let b = nums[j];
      while (b !== 0) {
        [a, b] = [b, a % b];
      }
      if (a > best) {
        best = a;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best gcd found at zero.', 'Every real gcd is at least 1, so the first pair always replaces it.', 'A plain number holding a running maximum.', 'Starting at 1 also works because 1 divides everything.', 'A running maximum over all pairs.'),
      N(3, 'Chooses the first position i of the pair.', 'Any entry may belong to the best pair.', 'i runs over every index.', 'Sorting first would not reduce the number of pairs here.', 'The outer loop of an all-pairs search.'),
      N(4, 'Chooses the second position j, after i.', 'Starting after i visits each pair once and never pairs an entry with itself.', 'j runs from i + 1 to the last index.', 'Starting at 0 would test every pair twice.', 'Enumerating unordered pairs.'),
      N(5, 'Copies the first value into a.', 'Euclid\'s steps change a and b, and nums must stay intact.', 'a starts as nums[i].', 'A helper function would make the copies implicit.', 'Preparing working copies for an in-place algorithm.'),
      N(6, 'Copies the second value into b.', 'b is the remainder side of Euclid\'s algorithm.', 'b starts as nums[j].', 'The order of a and b does not matter; the first step swaps them if needed.', 'Preparing working copies for an in-place algorithm.'),
      N(7, 'Repeats while b is not zero.', 'Euclid stops when the remainder reaches zero; a then holds the gcd.', 'Each pass makes the pair smaller.', 'Trying every divisor from the smaller value down is slower.', 'The loop of Euclid\'s algorithm.'),
      N(8, 'Replaces (a, b) with (b, a mod b).', 'Common divisors of a and b are exactly those of b and a mod b, so the gcd is kept.', 'Array destructuring swaps both in one statement.', 'A temporary variable needs three lines for the same swap.', 'The step of Euclid\'s algorithm.'),
      N(10, 'Checks whether this pair\'s gcd beats the best.', 'Only a larger gcd changes the answer.', 'A single comparison of a with best.', 'Math.max would combine the test and the update.', 'Updating a running maximum.'),
      N(11, 'Records the new best gcd.', 'It is the largest gcd of any pair so far.', 'A plain assignment.', 'Recording i and j as well would name the winning pair.', 'Keeping the best of an exhaustive search.'),
      N(15, 'Returns the largest gcd of any pair.', 'Every pair has been examined.', 'best is at least 1 because nums has two or more entries.', 'Returning the pair instead would answer a different question.', 'The end of an all-pairs search.'),
    ],
    complexity: { time: 'O(n² log M)', space: 'O(1)', reason: 'n(n - 1)/2 pairs, each taking O(log M) remainder steps for values up to M; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Count multiples of each candidate, largest first',
    idea: 'A number g is the gcd of some pair, or smaller than one, exactly when at least two entries are multiples of g. So tally how often each value occurs, then try g from the largest value downward and add up the tallies at g, 2g, 3g, …; the first g with two or more hits is the answer.',
    watch: ['x', 'g', 'm', 'hits', 'cnt'],
    listing: `function solve({ nums }) {
  const top = Math.max(...nums);
  const cnt = new Array(top + 1).fill(0);
  for (const x of nums) {
    cnt[x]++;
  }
  let g = top + 1;
  let hits = 0;
  while (hits < 2) {
    g--;
    hits = 0;
    for (let m = g; m <= top; m += g) {
      hits += cnt[m];
    }
  }
  return g;
}`,
    notes: [
      header,
      N(2, 'Finds the largest value, top.', 'No gcd can exceed the largest entry, and multiples beyond it never occur.', 'Math.max over the spread list.', 'A loop with a running maximum does the same.', 'Bounding a value range before counting.'),
      N(3, 'Creates cnt, a tally slot for every value 0 to top.', 'Looking up "how many entries equal m" must be instant.', 'new Array(top + 1).fill(0) gives one zero per value.', 'A Map would save memory for sparse large values; an array is faster here.', 'Counting sort style frequency tables.'),
      N(4, 'Visits each entry x.', 'Every entry must be tallied once.', 'for...of walks the values directly.', 'An index loop works the same; the index is not needed.', 'Building a frequency table.'),
      N(5, 'Adds one to the tally of value x.', 'Repeated values count separately, so two equal entries make their own value a valid gcd.', 'cnt[x] grows by one.', 'A Set would lose repeats and miss pairs like 16 and 16.', 'Recording a frequency.'),
      N(7, 'Starts g one above top.', 'The loop lowers g before testing, so the first candidate tried is top itself.', 'top + 1 is a value no gcd can reach.', 'A for loop counting down with a break would also work.', 'Setting up a descending search.'),
      N(8, 'Starts the hit count at zero.', 'The loop runs until some candidate has at least two multiples.', 'hits holds the number of entries divisible by g.', 'A boolean flag could replace the count, but the count is clearer.', 'Initialising a stop condition.'),
      N(9, 'Keeps searching while fewer than two entries share the divisor g.', 'Two multiples of g form a pair whose gcd is at least g; trying g from the top makes the first success the largest.', 'g = 1 always has every entry as a multiple, so the loop ends.', 'Testing pairs directly is the slower method.', 'A descending search that stops at the first success.'),
      N(10, 'Moves to the next smaller candidate g.', 'Every larger candidate has already failed.', 'g shrinks by one.', 'Trying only divisors of entries saves steps but needs factoring.', 'Stepping a descending search.'),
      N(11, 'Resets the hit count for this g.', 'Hits from the previous candidate do not apply to the new one.', 'hits goes back to zero.', 'Declaring hits inside the loop would hide it from the loop test.', 'Restarting a per-candidate count.'),
      N(12, 'Walks over the multiples m = g, 2g, 3g, … up to top.', 'An entry is divisible by g exactly when it equals one of these multiples.', 'm starts at g and grows by g.', 'Testing every entry with % g costs n per candidate instead of top / g.', 'The harmonic sweep over multiples.'),
      N(13, 'Adds the number of entries equal to m.', 'Each one is divisible by g.', 'cnt[m] is read from the tally.', 'Stopping early at two hits would save a few steps.', 'Summing frequencies over a set of values.'),
      N(16, 'Returns g, the largest divisor shared by two entries.', 'At least two entries are multiples of g, and no larger candidate had two.', 'The gcd of those two entries is at least g, and cannot be larger, so it is g.', 'Returning hits would answer how many entries share g instead.', 'The end of a descending search.'),
    ],
    complexity: { time: 'O(M log M)', space: 'O(M)', reason: 'Candidate g costs M / g steps, and summing M / g over all g gives the harmonic bound M log M; the tally uses M + 1 slots.' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers. Pick two entries at different positions and compute their greatest common divisor (the largest number dividing both). Return the largest value this can reach over all pairs.',
    inputFormat: 'nums: a list of positive whole numbers (two or more).',
    outputFormat: 'One whole number: the largest gcd of any pair.',
    intuition: 'Instead of asking "what is the gcd of this pair?", ask "does some pair share the divisor g?". That holds exactly when two entries are multiples of g. Checking g from the top, the first yes is the answer, and counting multiples is cheap when values are bounded.',
    bruteForce: 'Run Euclid\'s algorithm on all n(n - 1)/2 pairs and keep the largest: O(n² log M) time, O(1) memory.',
    optimal: 'Tally the values, then for g from max down to 1 add the tallies at g, 2g, 3g, …; stop at the first g with two or more. O(M log M) time and O(M) memory, where M is the largest value.',
    edgeCases: ['Two equal entries → their gcd is the value itself, which may be the answer.', 'All values pairwise coprime → the answer is 1.', 'Exactly two entries → the answer is their gcd.', 'With 200,000 entries the all-pairs method is far too slow.'],
    mistakes: ['Using a Set of values, which loses duplicates (two 16s have gcd 16).', 'Counting a single entry as two multiples of its own value.', 'Testing every entry with % g for every g, which is O(n · M) instead of O(M log M).'],
    hints: ['When is there a pair whose gcd is at least g?', 'How many numbers between 1 and M are multiples of g?', 'Why does the sum of M / g over all g stay small?'],
    interview: 'Reframe the pair question as a counting question over candidate divisors, mention that the value bound (10⁶) makes the harmonic sweep cheap, and compare with O(n²) Euclid. Duplicates are the usual trap.',
  },
  examples: [
    { name: 'A hidden shared factor', raw: { nums: '12, 25, 18, 7' }, why: '12 and 18 share 6, larger than any other pair\'s gcd.' },
    { name: 'Nothing shared', raw: { nums: '5, 9, 7, 8' }, why: 'Edge case: every pair is coprime, so the search falls all the way to 1.' },
    { name: 'Duplicates', raw: { nums: '16, 3, 16' }, why: 'Edge case: two equal entries give their own value as the gcd.' },
    { name: 'Several pairs tie', raw: { nums: '9, 27, 4, 36, 10' }, why: 'Three pairs reach 9; the larger values 27 and 36 still only share 9.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const hi = rand() < 0.4 ? 12 : MAX_V;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: nums.join(', ') };
  },
});
