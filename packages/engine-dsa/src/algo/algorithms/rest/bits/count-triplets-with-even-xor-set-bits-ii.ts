import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly a: number[];
  readonly b: number[];
  readonly c: number[];
}

const HI = 1_000_000_000;

const header = solveNote(
  'counts the triplets (one number from each of a, b and c) whose XOR has an even number of 1 bits',
  'the three lists a, b and c',
  'A plain function: counting needs only loops and a few counters.',
  'Parity checks: whether combining three bit patterns flips an even number of switches.',
);

function width(input: In): number {
  const top = Math.max(1, ...input.a, ...input.b, ...input.c);
  return Math.max(4, Math.floor(Math.log2(top)) + 1);
}

function xorPic(v: Vars, input: In): Viz {
  const rows: Array<{ label: string; value: number }> = [];
  for (const k of ['x', 'y', 'z', 't', 'v'] as const) {
    if (typeof v[k] === 'number') rows.push({ label: k === 't' ? 't = x ^ y ^ z' : k === 'v' ? 'v (1s left to count)' : k, value: v[k] });
  }
  if (rows.length === 0) rows.push({ label: 'nothing chosen yet', value: 0 });
  return { kind: 'bits', width: width(input), rows, hot: rows.length - 1 };
}

function ones(x: number): number {
  let k = 0;
  for (let y = x; y > 0; y = Math.floor(y / 2)) k += y % 2;
  return k;
}

export const countTripletsWithEvenXorSetBitsII = problem<In, number>({
  id: 'count-triplets-with-even-xor-set-bits-ii',
  title: 'Count Triplets with Even XOR Set Bits II',
  source: restCredit(548, 'Count Triplets with Even XOR Set Bits II', [
    page('TakeUForward practice page: "Count Triplets with Even XOR Set Bits II"', 'https://takeuforward.org/practice/dsa/count-triplets-with-even-xor-set-bits-ii'),
    doocs(3215, 'Count Triplets with Even XOR Set Bits II'),
    leetcode('count-triplets-with-even-xor-set-bits-ii', 3215, 'Count Triplets with Even XOR Set Bits II'),
  ]),
  family: 'bits',
  catalogueIds: ['t0548'],
  fields: [
    { name: 'a', label: 'List a', hint: 'Whole numbers from 0 to 1000000000, separated by commas. 1 to 6 of them.' },
    { name: 'b', label: 'List b', hint: 'Whole numbers from 0 to 1000000000, separated by commas. 1 to 6 of them.' },
    { name: 'c', label: 'List c', hint: 'Whole numbers from 0 to 1000000000, separated by commas. 1 to 6 of them.' },
  ],
  limits: '1–6 numbers per list, each 0–10^9. (The original allows 10^5 numbers per list; six keep all 216 triplets of the brute force visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['a'], 'a', { min: 1, max: 6, lo: 0, hi: HI });
    if (!a.ok) return a;
    const b = intList(raw['b'], 'b', { min: 1, max: 6, lo: 0, hi: HI });
    if (!b.ok) return b;
    const c = intList(raw['c'], 'c', { min: 1, max: 6, lo: 0, hi: HI });
    if (!c.ok) return c;
    return { ok: true, input: { a: a.input, b: b.input, c: c.input } };
  },
  oracle({ a, b, c }) {
    let total = 0;
    for (const x of a) for (const y of b) for (const z of c) if ((ones(x) + ones(y) + ones(z)) % 2 === 0) total++;
    return total;
  },
  format: (o) => S(o),
  pic: xorPic,
  brute: {
    name: 'Try every triplet',
    idea: 'Pick one number from each list in every possible way, XOR the three, count the 1 bits of the result and count the triplet when that number is even. Direct, but it makes |a| · |b| · |c| triplets: 10^15 with the original limits.',
    watch: ['x', 'y', 'z', 't', 'ones', 'count'],
    listing: `function solve({ a, b, c }) {
  let count = 0;
  let t = 0;
  let ones = 0;
  for (const x of a) {
    for (const y of b) {
      for (const z of c) {
        t = x ^ y ^ z;
        ones = t.toString(2).replaceAll('0', '').length;
        if (ones % 2 === 0) {
          count++;
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts count at 0, the number of triplets found.', 'No triplet has been checked yet.', 'A plain counter, increased once per matching triplet.', 'Collecting the triplets themselves would use far more memory.', 'Counting matches during a scan.'),
      N(3, 'Declares t, the XOR of the current triplet.', 'Declared up front so every step can show it.', 'Set once per triplet.', 'Declaring it inside the loop is the same.', 'Loop variables declared up front.'),
      N(4, 'Declares ones, the number of 1 bits in t.', 'The rule is about this count being even.', 'Set once per triplet.', 'Testing the parity directly without the count works too.', 'Loop variables declared up front.'),
      N(5, 'Takes each number x from list a.', 'Every triplet starts with some x.', 'The outer of three nested loops.', 'The optimal approach never pairs numbers at all.', 'Enumerating triplets across three lists.'),
      N(6, 'Takes each number y from list b.', 'Each x is paired with every y.', 'The middle loop.', 'Precomputing x ^ y for all pairs saves nothing for the count.', 'Enumerating triplets across three lists.'),
      N(7, 'Takes each number z from list c.', 'Each pair is completed with every z.', 'The inner loop: |a|·|b|·|c| passes in total.', 'Nothing smaller visits every triplet.', 'Enumerating triplets across three lists.'),
      N(8, 'XORs the three numbers into t.', 'The rule is about the bits of x ^ y ^ z.', '^ works on 32-bit integers, which is safe because inputs are below 2^30.', 'XORing bit by bit with arithmetic gives the same value.', 'Combining bit patterns with XOR.'),
      N(9, 'Counts the 1 bits of t.', 'Their number decides whether the triplet counts.', 'Write t in binary, delete the 0s, measure what is left.', 'A loop with t &= t − 1 counts the same 1s one by one.', 'Population count (popcount).'),
      N(10, 'Checks whether the number of 1 bits is even.', 'Only triplets with an even count are wanted.', 'ones % 2 === 0 means an even count.', 'Checking (ones & 1) === 0 is the same test.', 'Parity tests on bit counts.'),
      N(11, 'Counts this triplet.', 'Its XOR has an even number of 1 bits.', 'count grows by one.', 'Storing the triplet would answer a different question.', 'Counting matches.'),
      N(16, 'Returns how many triplets matched.', 'Every triplet has been checked.', 'count is returned as it stands.', 'Returning the list of triplets is not asked for.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(|a|·|b|·|c| · log M)', space: 'O(log M)', reason: 'Every triplet is formed once, and counting the bits of its XOR takes O(log M) for values below M; only one binary string is held at a time.' },
  },
  optimal: {
    name: 'Count each list\'s even and odd numbers, combine by parity',
    idea: 'The number of 1s in x ^ y ^ z has the same parity as ones(x) + ones(y) + ones(z), because XOR cancels 1s in pairs. So only whether each number has an even or odd number of 1s matters. Count even and odd numbers in each list, then multiply: a triplet is good when its three parities add up to an even number.',
    watch: ['i', 'x', 'v', 'p', 'cnt', 'even', 'odd'],
    listing: `function solve({ a, b, c }) {
  const cnt = [[0, 0], [0, 0], [0, 0]];
  const lists = [a, b, c];
  let v = 0;
  let p = 0;
  let even = 0;
  let odd = 0;
  for (let i = 0; i < 3; i++) {
    for (const x of lists[i]) {
      v = x;
      p = 0;
      while (v > 0) {
        v &= v - 1;
        p ^= 1;
      }
      cnt[i][p]++;
    }
  }
  even = cnt[0][0] * cnt[1][0] + cnt[0][1] * cnt[1][1];
  odd = cnt[0][0] * cnt[1][1] + cnt[0][1] * cnt[1][0];
  return even * cnt[2][0] + odd * cnt[2][1];
}`,
    notes: [
      header,
      N(2, 'Creates cnt: for each list, how many numbers have an even (index 0) or odd (index 1) count of 1 bits.', 'Only this parity of each number matters for the answer.', 'Three pairs of counters, all starting at 0.', 'Six separate variables would hold the same counts less tidily.', 'Bucketing items by a property.'),
      N(3, 'Puts the three lists in one array, lists.', 'The same counting code then runs for a, b and c.', 'lists[i] is a, b or c.', 'Writing the counting loop three times would repeat code.', 'Treating several inputs uniformly.'),
      N(4, 'Declares v, the bits of the current number still to count.', 'Declared up front so every step can show it.', 'It is cut down to 0 one 1-bit at a time.', 'Changing x itself would lose the value for the step text.', 'Loop variables declared up front.'),
      N(5, 'Declares p, the parity of the 1s counted so far (0 even, 1 odd).', 'Only even or odd is needed, not the full count.', 'Flipped once per 1 bit.', 'Counting all 1s and taking % 2 at the end is the same.', 'Tracking parity with a toggle.'),
      N(6, 'Declares even, the number of (a, b) pairs whose parities add up to even.', 'Pairs are combined first, then matched with c.', 'Set after the counts are known.', 'Summing over all eight parity choices in one loop works too.', 'Loop variables declared up front.'),
      N(7, 'Declares odd, the number of (a, b) pairs whose parities add up to odd.', 'An odd pair needs an odd number from c to make the total even.', 'Set after the counts are known.', 'It equals |a|·|b| − even, which is another way to get it.', 'Loop variables declared up front.'),
      N(8, 'Takes each list by its index i (0 = a, 1 = b, 2 = c).', 'Each list gets its own pair of counters.', 'i runs 0, 1, 2 for a, b, c.', 'A helper function called three times does the same.', 'Repeating one job for several inputs.'),
      N(9, 'Takes each number x of the list.', 'Each number lands in the even or the odd bucket.', 'A plain for … of loop.', 'Order does not matter: only counts are kept.', 'Scanning every input once.'),
      N(10, 'Copies x into v.', 'v is cut down while x stays visible.', 'A plain assignment.', 'Working on x itself would make the steps harder to follow.', 'Working on a copy.'),
      N(11, 'Starts the parity at 0 (even).', 'No 1 bit has been seen yet for this number.', 'p is reset for each number.', 'Forgetting the reset would carry parity across numbers.', 'Resetting a toggle.'),
      N(12, 'Keeps going while v still has a 1 bit.', 'Each pass removes exactly one 1 bit.', 'v > 0 stops when every 1 is gone.', 'Looping over all 30 bit positions wastes passes on zeros.', 'Counting 1 bits by clearing them.'),
      N(13, 'Clears the lowest 1 bit of v.', 'v − 1 flips the lowest 1 and the 0s below it; & keeps only the higher bits.', 'v &= v − 1; safe here because values stay below 2^31.', 'Shifting right one bit at a time also counts, but visits zeros too.', 'Kernighan\'s trick for counting set bits.'),
      N(14, 'Flips the parity.', 'One more 1 bit has been found.', 'p ^= 1 turns 0 into 1 and 1 into 0.', 'p = 1 − p is the same toggle.', 'Toggling a parity bit.'),
      N(16, 'Adds the number to its list\'s even or odd bucket.', 'Only the parity of its 1s matters from now on.', 'cnt[i][p] grows by one.', 'Storing every parity in a list would only be counted later anyway.', 'Counting into buckets.'),
      N(19, 'Counts the (a, b) pairs whose parities sum to even.', 'Even + even and odd + odd both give even.', 'Multiply the matching bucket sizes and add.', 'Looping over all pairs would bring back the brute force.', 'Counting pairs by category with products.'),
      N(20, 'Counts the (a, b) pairs whose parities sum to odd.', 'Even + odd and odd + even give odd.', 'Multiply the mixed bucket sizes and add.', 'Subtracting even from |a|·|b| gives the same number.', 'Counting pairs by category with products.'),
      N(21, 'Returns the good triplets: even pairs with even c, odd pairs with odd c.', 'The three parities must add up to even.', 'Two products added; plain numbers stay exact up to 2^53 (10^15 fits).', 'In a language with 32-bit int the products need a 64-bit type.', 'Combining category counts.'),
    ],
    complexity: { time: 'O(n log M)', space: 'O(1)', reason: 'Each of the n numbers across the lists has its 1 bits cleared one by one (at most log M of them); only six counters and a few variables are kept.' },
  },
  teaching: {
    statement: 'You are given three lists of non-negative whole numbers, a, b and c. A triplet takes one number from each list (by position, so equal values in different places count separately). Count the triplets (x, y, z) for which x XOR y XOR z has an even number of 1 bits in binary.',
    inputFormat: 'a, b and c: lists of whole numbers from 0 to 10^9.',
    outputFormat: 'One whole number: how many triplets have an even number of 1 bits in their XOR.',
    intuition: 'XOR keeps a bit when an odd number of the three have it, so it removes 1s in pairs. Removing pairs never changes whether a count is even or odd: the parity of ones(x ^ y ^ z) equals the parity of ones(x) + ones(y) + ones(z). Each number reduces to one bit of information.',
    bruteForce: 'Try every triplet, XOR, count the 1s, test evenness: O(|a|·|b|·|c|) triplets.',
    optimal: 'Count even and odd numbers (by 1-bit parity) in each list; combine with products: even pairs of a and b times even numbers of c, plus odd pairs times odd numbers of c. O(n log M) time, O(1) memory.',
    edgeCases: ['One number per list → the answer is 0 or 1.', 'All zeros → every triplet XORs to 0, which has zero 1 bits (even), so all count.', 'Lists of different lengths are fine: the count is a product of sizes.', 'With 10^5 numbers per list the answer reaches 10^15, beyond 32-bit integers.'],
    mistakes: ['Thinking 0 has an odd or undefined number of 1s: zero 1s is even.', 'Testing whether the XOR value is even (its last bit) instead of its number of 1 bits.', 'Storing the product of counts in a 32-bit integer.', 'Counting unordered triplets or removing duplicates: positions matter.'],
    hints: ['What happens to the number of 1 bits when two equal bits are XORed together?', 'Does it matter what a number is, or only whether its count of 1s is even?'],
    interview: 'State the parity identity and prove it in a sentence (XOR removes 1s in pairs). Mention the O(n³) baseline, then the six-counter solution, and the 64-bit result.',
  },
  examples: [
    { name: 'One number each', raw: { a: '1', b: '2', c: '3' }, why: 'The smallest case: 1 ^ 2 ^ 3 = 0, which has no 1 bits (even), so the answer is 1.' },
    { name: 'Mixed parities', raw: { a: '5, 1', b: '0, 7', c: '2' }, why: 'Numbers with even and odd counts of 1s in every list, so both the even-pair and odd-pair products are used.' },
    { name: 'All zeros', raw: { a: '0, 0', b: '0', c: '0, 0, 0' }, why: 'Every XOR is 0 with zero 1 bits, so all 2 · 1 · 3 = 6 triplets count.' },
    { name: 'Large values', raw: { a: '1000000000, 3', b: '12, 999999999', c: '4, 5, 6' }, why: 'Values near the original limit (about 30 bits) still XOR safely, and each number\'s 1s are cleared one by one.' },
  ],
  generate(rand) {
    const list = (): string => {
      const hi = rand() < 0.5 ? 16 : HI;
      return Array.from({ length: randInt(rand, 1, 6) }, () => randInt(rand, 0, hi)).join(', ');
    };
    return { a: list(), b: list(), c: list() };
  },
});
