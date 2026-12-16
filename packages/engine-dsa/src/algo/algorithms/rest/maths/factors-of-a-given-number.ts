import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, nums, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns every positive whole number that divides n exactly, smallest first',
  'n',
  'A plain function is enough: one number in, one list out.',
  'Splitting items into equal groups, checking for primes, or listing the tile sizes that fit a length.',
);

export const factorsOfAGivenNumber = problem<In, number[]>({
  id: 'factors-of-a-given-number',
  title: 'Factors of a Given Number',
  source: restCredit(803, 'Factors of a Given Number', [
    page('TakeUForward practice page: "Factors of a Given Number"', 'https://takeuforward.org/practice/dsa/factors-of-a-given-number'),
  ]),
  family: 'math',
  catalogueIds: ['t0803'],
  fields: [{ name: 'n', label: 'Number n', hint: 'A whole number from 1 to 1000.' }],
  limits: 'n from 1 to 1000. (The original allows up to 10^9; 1000 keeps the one-by-one brute force under the step budget.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 1000);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const primes: Array<[number, number]> = [];
    let x = n;
    for (let p = 2; p * p <= x; p++) {
      let e = 0;
      while (x % p === 0) {
        x /= p;
        e++;
      }
      if (e > 0) primes.push([p, e]);
    }
    if (x > 1) primes.push([x, 1]);
    let divs = [1];
    for (const [p, e] of primes) divs = divs.flatMap((d) => Array.from({ length: e + 1 }, (_, k) => d * p ** k));
    return divs.sort((a, b) => a - b);
  },
  format: (o) => o.join(', '),
  pic(v) {
    const found = Array.isArray(v['out']) ? nums(v['out']) : [...nums(v['small']), ...nums(v['large']).slice().reverse()];
    const d = typeof v['d'] === 'number' ? v['d'] : null;
    const at = d === null ? -1 : found.indexOf(d);
    return arrayViz(found, { marks: at >= 0 ? { d: at } : {}, highlight: at >= 0 ? [at] : [] });
  },
  brute: {
    name: 'Test every number from 1 to n',
    idea: 'A factor of n is never bigger than n, so try each candidate d = 1, 2, …, n and keep it when n % d is 0. The list comes out already in increasing order, but n tests are needed.',
    watch: ['d', 'out'],
    listing: `function solve({ n }) {
  const out = [];
  for (let d = 1; d <= n; d++) {
    if (n % d === 0) {
      out.push(d);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Makes an empty list for the factors.', 'Factors are added as they are found.', 'Candidates are tried in increasing order, so the list ends up sorted.', 'Counting them instead would answer a different question.', 'Collecting the items that pass a test.'),
      N(3, 'Tries every candidate d from 1 up to n.', 'No factor of n can be larger than n itself.', 'd grows by one each pass, so there are n passes.', 'Stopping at n / 2 and adding n at the end halves the work but is still O(n).', 'Exhaustive search over a range of numbers.'),
      N(4, 'Checks whether d divides n exactly.', 'A factor leaves no remainder.', 'n % d is the remainder of n divided by d.', 'Checking Number.isInteger(n / d) works but brings floating point into it.', 'The divisibility test.'),
      N(5, 'Adds d to the list of factors.', 'It passed the divisibility test.', 'push appends to the end, keeping increasing order.', 'Printing it straight away would not return a list.', 'Keeping a search result.'),
      N(8, 'Returns all the factors found.', 'Every candidate up to n has been tested.', 'The list always holds at least 1 and n.', 'Returning out.length would give the number of factors instead.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One divisibility test per number from 1 to n; apart from the answer list, only d is stored.' },
  },
  optimal: {
    name: 'Pair factors up to the square root',
    idea: 'Factors come in pairs d and n / d, and the smaller of each pair is at most √n. So test d only up to √n; each hit gives d (in increasing order) and its partner n / d (in decreasing order). Reverse the partners and append them.',
    watch: ['d', 'small', 'large'],
    listing: `function solve({ n }) {
  const small = [];
  const large = [];
  for (let d = 1; d * d <= n; d++) {
    if (n % d === 0) {
      small.push(d);
      if (d !== n / d) {
        large.push(n / d);
      }
    }
  }
  large.reverse();
  return small.concat(large);
}`,
    notes: [
      header,
      N(2, 'Makes a list for the factors up to √n.', 'These are the smaller halves of each pair, found in increasing order.', 'Filled as d climbs from 1.', 'One list with sorting at the end works too but costs an extra sort.', 'Splitting results into two halves that are each already ordered.'),
      N(3, 'Makes a list for the partner factors above √n.', 'Each partner n / d is found in decreasing order as d grows.', 'Reversed once at the end.', 'Inserting at the front each time would cost a shift every insert.', 'Collecting the mirror half of paired results.'),
      N(4, 'Tries d while d·d is at most n.', 'If d is larger than √n, its partner n / d is smaller and was already found.', 'Comparing d * d with n avoids square roots and rounding.', 'd <= Math.sqrt(n) also works but uses floating point.', 'Searching up to the square root for paired values.'),
      N(5, 'Checks whether d divides n exactly.', 'Only exact divisors form factor pairs.', 'n % d is the remainder.', 'Checking Number.isInteger(n / d) works but uses floating point.', 'The divisibility test.'),
      N(6, 'Records d as a small factor.', 'd is at most √n, so it belongs in the lower half.', 'push keeps increasing order.', 'Recording only the pair counts would lose the values.', 'Keeping the first half of a factor pair.'),
      N(7, 'Checks that the partner n / d is a different number.', 'When d·d = n the pair is one number, which must not be listed twice.', 'Compares d with n / d, which is a whole number here.', 'Comparing d * d !== n is the same test.', 'Avoiding the double count at a perfect square.'),
      N(8, 'Records the partner n / d as a large factor.', 'It is the other half of the pair and lies above √n.', 'push adds it; the values arrive largest first.', 'Pushing into small and sorting later would also work at O(k log k).', 'Keeping the second half of a factor pair.'),
      N(12, 'Reverses the large factors into increasing order.', 'They were found from largest to smallest.', 'reverse turns the array around in place.', 'Walking large from its end while appending avoids changing it.', 'Fixing the order of a mirror-image list.'),
      N(13, 'Joins the two halves and returns them.', 'Everything in small is at most √n and everything in large is above it, so the joined list is sorted.', 'concat makes a new array: small, then large.', 'Pushing large onto small one by one gives the same list.', 'Merging two ordered halves that do not overlap.'),
    ],
    complexity: { time: 'O(√n)', space: 'O(d(n))', reason: 'The loop runs about √n times; the two lists hold only the factors themselves, d(n) of them (at most about 2√n), never anything proportional to n.' },
  },
  teaching: {
    statement: 'Given a positive whole number n, return all the positive whole numbers that divide n with no remainder, in increasing order. 1 and n itself are included.',
    inputFormat: 'n: one whole number from 1 to 1000 (the original goes up to 1,000,000,000).',
    outputFormat: 'A list of whole numbers in increasing order, such as 1, 2, 7, 14 for fourteen.',
    intuition: 'Factors come in pairs that multiply to n: if d divides n, so does n / d. In every pair one number is at most √n, so finding the small ones finds all of them.',
    bruteForce: 'Try every d from 1 to n and keep those with n % d = 0: O(n) time, which is far too slow for n near 10^9.',
    optimal: 'Try d only up to √n; each hit gives d and n / d. Keep the small ones in order and the large ones reversed, then join: O(√n) time, and only the factors are stored.',
    edgeCases: ['n = 1 → just 1: its only pair is 1 · 1.', 'A prime such as 997 → only 1 and itself.', 'A perfect square such as 144 → 12 appears once, not twice.', 'n up to 10^9 in the original: the O(n) loop is far too slow there, √n is about 31,623.'],
    mistakes: ['Listing the square root twice for a perfect square.', 'Appending each partner straight after d, which breaks increasing order.', 'Looping d up to n / 2 and thinking it is fast; it is still O(n).'],
    hints: ['If 3 divides 60, what other number do you get for free?', 'In a pair d · e = n with d ≤ e, how large can d be?'],
    interview: 'State the brute force first, then the pairing argument for √n. Mention the perfect-square double count and how you keep the output sorted without a sort. For many queries, a smallest-prime-factor sieve is the next step up.',
  },
  examples: [
    { name: 'Many factors', raw: { n: '90' }, why: '90 has twelve factors, paired 1·90, 2·45, 3·30, 5·18, 6·15, 9·10.' },
    { name: 'n = 1', raw: { n: '1' }, why: 'The smallest case: one factor, and its pair is itself.' },
    { name: 'Perfect square', raw: { n: '49' }, why: '7 · 7 = 49, so 7 must appear only once: 1, 7, 49.' },
    { name: 'A prime', raw: { n: '13' }, why: 'Only 1 and 13; the square-root loop finds no other divisor.' },
    { name: 'Largest allowed n', raw: { n: '1000' }, why: 'The brute force makes a thousand tests, the square-root method thirty-one.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.4 ? randInt(rand, 1, 30) : r < 0.85 ? randInt(rand, 1, 300) : randInt(rand, 1, 1000);
    return { n: S(n) };
  },
});
