import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'lists, in increasing order, every number up to n that is a sum of two positive cubes in at least two different ways',
  'n',
  'A plain function; the search space is small enough to walk directly.',
  'Taxicab-style searches: values reachable by two different combinations of the same kind of part.',
);

const numOr = (v: unknown): string => (typeof v === 'number' ? String(v) : '–');

export const sumOfTwoCubes = problem<In, number[]>({
  id: 'sum-of-two-cubes',
  title: 'Sum of Two Cubes',
  source: restCredit(1320, 'Sum of Two Cubes', [page('TakeUForward practice page: "Sum of Two Cubes"', 'https://takeuforward.org/practice/dsa/sum-of-two-cubes')]),
  family: 'math',
  catalogueIds: ['t1320'],
  fields: [{ name: 'n', label: 'Upper limit n', hint: 'A whole number from 1 to 5000.' }],
  limits: 'n from 1 to 5000. (The original allows n up to 1,000,000,000; 5000 keeps every pair on screen and still holds two answers.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 5000);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const out: number[] = [];
    for (let x = 1; x <= n; x++) {
      let lo = 1;
      let hi = Math.floor(Math.cbrt(x)) + 1;
      let found = 0;
      while (lo <= hi) {
        const t = lo ** 3 + hi ** 3;
        if (t === x) {
          found++;
          lo++;
          hi--;
        } else if (t < x) lo++;
        else hi--;
      }
      if (found >= 2) out.push(x);
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v) {
    const res = Array.isArray(v['res']) ? (v['res'] as number[]) : [];
    if (v['ways'] instanceof Map) {
      return hashViz(res, v['ways'] as Map<number, number>, null, typeof v['x'] === 'number' ? String(v['x']) : null);
    }
    const rows: Array<readonly [string, string]> = [
      ['a', numOr(v['a'])],
      ['b', numOr(v['b'])],
      ['x = a³ + b³', numOr(v['x'])],
      ['c', numOr(v['c'])],
      ['d', numOr(v['d'])],
    ];
    return hashViz(res, rows, null, typeof v['d'] === 'number' ? 'd' : null);
  },
  brute: {
    name: 'For each pair, hunt for a second pair',
    idea: 'Walk every pair a ≤ b with a³ + b³ ≤ n. For its sum x, try every larger first part c and check whether x - c³ is a perfect cube d with d ≥ c. If so, x has two ways; record it once.',
    watch: ['a', 'b', 'x', 'c', 'd', 'res'],
    listing: `function solve({ n }) {
  const res = [];
  for (let a = 1; 2 * a * a * a <= n; a++) {
    for (let b = a; a * a * a + b * b * b <= n; b++) {
      const x = a * a * a + b * b * b;
      for (let c = a + 1; 2 * c * c * c <= x; c++) {
        const d = Math.round(Math.cbrt(x - c * c * c));
        if (d >= c && c * c * c + d * d * d === x && !res.includes(x)) {
          res.push(x);
        }
      }
    }
  }
  res.sort((p, q) => p - q);
  return res;
}`,
    notes: [
      header,
      N(2, 'Starts the empty list of special numbers, res.', 'Every number with two representations goes in here.', 'An array that grows as answers are found.', 'A Set would make the duplicate test cheaper.', 'Collecting answers from a search.'),
      N(3, 'Tries each smaller part a while a³ + a³ still fits under n.', 'With a ≤ b the smallest sum using a is 2a³; past n nothing with this a fits.', 'The bound 2a³ ≤ n stops a near the cube root of n / 2.', 'Looping a up to n would waste time on sums that are already too big.', 'Enumerating ordered pairs with a ≤ b.'),
      N(4, 'Tries each larger part b from a upward while the sum fits.', 'Starting at a keeps a ≤ b, so a pair is never listed in both orders.', 'The loop stops as soon as a³ + b³ passes n.', 'Starting b at 1 would visit every pair twice.', 'The inner loop of an a ≤ b pair walk.'),
      N(5, 'Computes the sum x = a³ + b³.', 'x is the number whose representations are being counted.', 'Plain multiplication; values stay far below 2^53.', 'Math.pow or ** would do the same.', 'Scoring the current pair.'),
      N(6, 'Tries a second first part c that is bigger than a.', 'A second pair must differ from (a, b); taking c > a also finds each x from its smallest pair only.', 'c stops when 2c³ passes x, since then c ≤ d is impossible.', 'Letting c start at 1 would find (a, b) itself again.', 'Searching for a second witness.'),
      N(7, 'Guesses the partner d as the rounded cube root of x - c³.', 'If x - c³ is a perfect cube, its cube root is a whole number.', 'Math.cbrt then Math.round undoes small floating-point errors.', 'An inner loop over d would cost another factor of the cube root.', 'Testing for a perfect power.'),
      N(8, 'Checks that d really works, keeps c ≤ d, and that x is new.', 'Rounding can produce a d that does not fit, and a number with three ways would be found twice.', 'The cube check confirms exactly; includes skips repeats.', 'Checking d ≥ c avoids counting (d, c) as a separate pair.', 'Verifying a guessed candidate before accepting it.'),
      N(9, 'Records x as special.', 'It has (a, b) and (c, d), two different pairs.', 'push adds it to the end of res.', 'Breaking out of the c loop here would be a small speed-up.', 'Saving a confirmed answer.'),
      N(14, 'Sorts the answers into increasing order.', 'The answer must be ascending, but x values are found in order of a, not of size.', 'The comparator p - q sorts numbers by value, not as text.', 'The default sort compares text, so it would put 10000 before 9000.', 'Putting the output in the required order.'),
      N(15, 'Returns the sorted list (empty if nothing qualified).', 'All pairs have been tried.', 'res may be empty when n is below 1729.', 'Returning a count instead answers a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(k)', reason: 'About n^(2/3) pairs are walked and each tries up to n^(1/3) values of c, so about n steps; k answers are stored.' },
  },
  optimal: {
    name: 'Count every pair sum in a map',
    idea: 'Walk every pair a ≤ b with a³ + b³ ≤ n once and count how many pairs give each sum. Any sum counted at least twice is special. Collect those and sort.',
    watch: ['a', 'b', 'x', 'ways', 'k', 'res'],
    listing: `function solve({ n }) {
  const ways = new Map();
  for (let a = 1; 2 * a * a * a <= n; a++) {
    for (let b = a; a * a * a + b * b * b <= n; b++) {
      const x = a * a * a + b * b * b;
      ways.set(x, (ways.get(x) ?? 0) + 1);
    }
  }
  const res = [];
  for (const [x, k] of ways) {
    if (k >= 2) {
      res.push(x);
    }
  }
  res.sort((p, q) => p - q);
  return res;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from sum to number of pairs, ways.', 'Counting representations directly removes the search for a second pair.', 'Keys are sums a³ + b³; values are how many pairs give them.', 'An array indexed by sum would need n slots, mostly empty.', 'Grouping items by a computed key.'),
      N(3, 'Tries each smaller part a while 2a³ fits under n.', 'With a ≤ b, 2a³ is the smallest sum this a can make.', 'a stops near the cube root of n / 2.', 'A bound of a³ < n would also work but tries useless values.', 'Enumerating pairs with a ≤ b.'),
      N(4, 'Tries each larger part b from a upward while the sum fits.', 'b ≥ a keeps each unordered pair once, as the rules require.', 'The loop ends when a³ + b³ exceeds n.', 'Computing b\'s limit with Math.cbrt is the same bound, written differently.', 'The inner loop of an a ≤ b pair walk.'),
      N(5, 'Computes the pair\'s sum x.', 'x is the key whose count goes up.', 'Plain multiplication; all values fit easily.', 'Precomputing the cubes in an array saves a few multiplications.', 'Scoring the current pair.'),
      N(6, 'Adds one to the count for x.', 'After the loops, ways says how many pairs make each sum.', 'get returns undefined for a new sum, so ?? 0 starts it at zero.', 'A plain object keyed by number works too.', 'The standard map-increment line.'),
      N(9, 'Starts the empty answer list, res.', 'Sums with two or more pairs are collected here.', 'An array that grows as the map is read.', 'Filtering the map entries in one chain hides the steps.', 'Collecting results after counting.'),
      N(10, 'Walks every sum x with its count k.', 'Each sum must be checked once.', 'Iterating a Map yields [key, value] pairs.', 'Checking k inside the pair loop would record a sum twice when it reaches 3.', 'Reading a frequency table.'),
      N(11, 'Keeps x only if at least two pairs make it.', 'Special means two or more different pairs.', 'k counts distinct pairs, since each pair was visited once.', 'k === 2 would wrongly drop a sum with three ways.', 'Filtering by frequency.'),
      N(12, 'Records x as special.', 'It passed the two-pair test.', 'push adds it to the end of res.', 'Collecting into a Set is unnecessary: map keys are already unique.', 'Saving a confirmed answer.'),
      N(15, 'Sorts the answers into increasing order.', 'Map order follows first discovery, which is by a, not by size.', 'The comparator p - q sorts numerically.', 'Without the comparator, sort compares text and can misorder numbers.', 'Putting the output in the required order.'),
      N(16, 'Returns the sorted list.', 'Every pair has been counted and every sum checked.', 'The list is empty when n is below 1729, the smallest answer.', 'Returning the map would expose the counts, which were not asked for.', 'The end of a count-then-filter pass.'),
    ],
    complexity: { time: 'O(n^(2/3))', space: 'O(n^(2/3))', reason: 'About n^(2/3) / 2 pairs a ≤ b have a sum at most n; each is counted once in the map, then the k answers are sorted.' },
  },
  teaching: {
    statement: 'A positive whole number x is special when it can be written as a³ + b³ with positive whole numbers a ≤ b in at least two different ways (two different pairs (a, b)). Given n, return every special number from 1 to n, in increasing order. If there are none, return an empty list.',
    inputFormat: 'n: a positive whole number, the upper limit.',
    outputFormat: 'A list of whole numbers in increasing order, possibly empty.',
    intuition: 'There are far fewer pairs (a, b) than numbers up to n: a and b are at most the cube root of n. So instead of testing each number, walk the pairs, and let each pair vote for its sum.',
    bruteForce: 'For every pair (a, b), search the larger first parts c for a perfect-cube partner d. About n steps in total.',
    optimal: 'Count each pair\'s sum in a map, keep sums with count ≥ 2, sort: O(n^(2/3)) time and memory.',
    edgeCases: ['n below 1729 has no special number, so the answer is an empty list.', 'n = 1: the only sum 1³ + 1³ = 2 is already too big, so the list is empty.', 'n exactly 1729 includes it: the bound is inclusive.', 'Large n (up to 10^9 in the original): testing every number is far too slow; walking pairs is about 10^6 steps.'],
    mistakes: ['Counting (a, b) and (b, a) as two different ways, which makes 9 = 1³ + 2³ = 2³ + 1³ look special.', 'Forgetting to sort: sums are discovered in order of a, not of size.', 'Trusting a rounded cube root without checking it, which can accept a number that is not a perfect cube.'],
    hints: ['How large can b be if b³ ≤ n?', 'Instead of asking "how many ways for this number?", ask "which number does this pair make?"', 'How do you make sure a pair is not counted in both orders?'],
    interview: 'Clarify that pairs are unordered (a ≤ b) and a, b are positive. Point out the cube-root bound on a and b, then the counting map; mention that 1729 is the smallest answer, which makes a good sanity check.',
  },
  examples: [
    { name: 'Smallest n', raw: { n: '1' }, why: 'Even 1³ + 1³ = 2 is above 1, so no pair is walked and the list is empty.' },
    { name: 'Just below the first answer', raw: { n: '1728' }, why: 'Many sums appear, but each from only one pair, so the list is empty.' },
    { name: 'Exactly the first answer', raw: { n: '1729' }, why: '1729 = 1³ + 12³ = 9³ + 10³ and the bound is inclusive: the answer is [1729].' },
    { name: 'Two answers', raw: { n: '4500' }, why: '4104 = 2³ + 16³ = 9³ + 15³ joins 1729: the answer is [1729, 4104].' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.85 ? randInt(rand, 1, 400) : r < 0.96 ? randInt(rand, 1000, 2000) : randInt(rand, 2000, 5000);
    return { n: S(n) };
  },
});
