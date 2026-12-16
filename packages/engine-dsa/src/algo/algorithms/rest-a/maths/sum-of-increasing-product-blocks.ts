import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 8;

const header = solveNote(
  'returns the sum of the first n block products modulo 1,000,000,007, where block i multiplies the next i unused whole numbers',
  'n, the number of blocks',
  'A plain function with a few counters; nothing here needs a class.',
  'Sums of products of consecutive integers appear in counting problems and in modular arithmetic drills.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The integers 1..T with the current block as a window and the number being multiplied marked. */
function blocksPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const total = (input.n * (input.n + 1)) / 2;
  const values = Array.from({ length: total }, (_, k) => k + 1);
  const i = num(v['i']);
  const marks: Record<string, number> = {};
  const pos = num(v['pos']);
  const next = num(v['next']);
  const k = num(v['k']);
  if (pos !== null && pos < total) marks['pos'] = pos;
  if (next !== null && next - 1 < total) marks['next'] = next - 1;
  if (k !== null && k - 1 < total) marks['k'] = k - 1;
  const range: readonly [number, number] | null = i !== null && i >= 1 && i <= input.n ? [((i - 1) * i) / 2, (i * (i + 1)) / 2 - 1] : null;
  return arrayViz(values, {
    marks,
    highlight: Object.values(marks),
    range,
    settled: range === null ? [] : Array.from({ length: range[0] }, (_, x) => x),
  });
}

export const sumOfIncreasingProductBlocks = problem<In, number>({
  id: 'sum-of-increasing-product-blocks',
  title: 'Sum of Increasing Product Blocks',
  source: restCredit(1097, 'Sum of Increasing Product Blocks', [tufPage('sum-of-increasing-product-blocks', 'Sum of Increasing Product Blocks')]),
  family: 'math',
  catalogueIds: ['t1097'],
  fields: [{ name: 'n', label: 'Blocks n', hint: `A whole number from 1 to ${String(MAX_N)}.` }],
  limits: `n from 1 to ${String(MAX_N)}. (The original allows n up to 1000; eight blocks use the numbers 1 to 36, all drawn on screen, and already need the modulus.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const P = 1000000007n;
    let sum = 0n;
    for (let i = 1; i <= n; i++) {
      const first = (i * (i - 1)) / 2 + 1;
      let prod = 1n;
      for (let x = first; x < first + i; x++) prod *= BigInt(x);
      sum += prod;
    }
    return Number(sum % P);
  },
  format: (o) => S(o),
  pic: blocksPic,
  brute: {
    name: 'Write out every number, then cut it into blocks',
    idea: 'List the numbers 1, 2, 3, … up to the n-th triangular number n(n + 1)/2, which is exactly how many the blocks use. Then walk the list, taking 1 number for block 1, 2 for block 2, and so on, multiplying each block modulo 1,000,000,007 and adding it to the total.',
    watch: ['MOD', 'all', 'k', 'total', 'pos', 'i', 't', 'p'],
    listing: `function solve({ n }) {
  const MOD = 1000000007;
  const all = [];
  for (let k = 1; k <= n * (n + 1) / 2; k++) {
    all.push(k);
  }
  let total = 0;
  let pos = 0;
  for (let i = 1; i <= n; i++) {
    let p = 1;
    for (let t = 0; t < i; t++) {
      p = (p * all[pos]) % MOD;
      pos++;
    }
    total = (total + p) % MOD;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Products of many consecutive numbers grow far past what a number can hold exactly.', 'A constant reused in every reduction.', 'Writing the literal each time invites a typo.', 'Any "answer modulo a prime" problem.'),
      N(3, 'Creates all, the list of numbers the blocks will use.', 'This version materialises every number before using it.', 'An empty array filled by the next loop.', 'Generating numbers on the fly avoids the list entirely; that is the optimal version.', 'Building data first, processing it second.'),
      N(4, 'Counts k from 1 to n(n + 1)/2.', 'Blocks of sizes 1, 2, …, n use exactly that many numbers in total.', 'The bound is the n-th triangular number.', 'Pushing a few extra numbers would be harmless but wasteful.', 'Sizing work with a triangular number.'),
      N(5, 'Appends k to the list.', 'Blocks will read their numbers from this list in order.', 'push adds k at the end.', 'Array.from with a mapper would build it in one line.', 'Materialising a sequence.'),
      N(7, 'Starts the running total at 0.', 'Each finished block product is added to it.', 'A plain number kept below the modulus.', 'Summing exactly and reducing at the end would overflow.', 'Accumulating a modular sum.'),
      N(8, 'Starts pos at 0, the first unused number in the list.', 'Each block continues exactly where the previous one stopped.', 'An index into all that only moves forward.', 'Recomputing each block\'s start from i works too: (i - 1)i/2.', 'A cursor through a shared sequence.'),
      N(9, 'Goes through blocks i = 1 to n.', 'Block i has exactly i numbers.', 'i is both the block number and its size.', 'Looping by size and by number is the same thing here.', 'Processing groups of growing size.'),
      N(10, 'Starts this block\'s product p at 1.', '1 is the neutral value for multiplication.', 'A fresh product for every block.', 'Starting at 0 would make every product 0.', 'Initialising a product.'),
      N(11, 'Takes the block\'s numbers one at a time, i of them.', 'The block multiplies exactly i consecutive unused numbers.', 't counts from 0 to i - 1.', 'A slice of the list would show the whole block at once.', 'A fixed-size inner loop.'),
      N(12, 'Multiplies p by the next number and reduces modulo MOD.', 'Reducing after every step keeps p small enough to stay exact.', 'p is below MOD and the number is small, so the product stays under 2^53.', 'BigInt would also be exact, but slower and unnecessary here.', 'Modular multiplication step by step.'),
      N(13, 'Moves pos to the next unused number.', 'That number now belongs to this block.', 'pos grows by one.', 'Forgetting this would reuse the same number.', 'Advancing a cursor.'),
      N(15, 'Adds the block product to the total, modulo MOD.', 'The answer is the sum of all block products.', 'Both values are below MOD, so their sum stays exact before reducing.', 'Adding without the reduction could drift past exact range for large n.', 'Accumulating a modular sum.'),
      N(17, 'Returns the total modulo 1,000,000,007.', 'All n blocks have been added.', 'total is already reduced.', 'Reducing again here would change nothing.', 'The end of a modular accumulation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'The blocks use n(n + 1)/2 numbers in total; each is written to the list and multiplied once, and the list holds all of them.' },
  },
  optimal: {
    name: 'Carry the next unused number forward',
    idea: 'There is no need to store the numbers: keep one counter, next, for the smallest unused number. Block i multiplies next, next + 1, … for i steps (reducing modulo 1,000,000,007 each time), which leaves next ready for block i + 1.',
    watch: ['MOD', 'total', 'next', 'i', 't', 'p'],
    listing: `function solve({ n }) {
  const MOD = 1000000007;
  let total = 0;
  let next = 1;
  for (let i = 1; i <= n; i++) {
    let p = 1;
    for (let t = 0; t < i; t++) {
      p = (p * next) % MOD;
      next++;
    }
    total = (total + p) % MOD;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Block products overflow exact arithmetic quickly.', 'A constant used in each reduction.', 'Repeating the literal invites typos.', 'Any "answer modulo a prime" problem.'),
      N(3, 'Starts the running total at 0.', 'Block products are added into it.', 'A number kept below the modulus.', 'Summing exactly first would lose precision.', 'Accumulating a modular sum.'),
      N(4, 'Starts next at 1, the smallest unused number.', 'Block 1 begins with 1, and every block continues the count.', 'A counter that only increases.', 'The formula (i - 1)i/2 + 1 gives each block\'s start directly.', 'Generating a sequence on demand.'),
      N(5, 'Goes through blocks i = 1 to n.', 'Block i has i numbers.', 'i is the block number and its size.', 'A while loop over a size counter is equivalent.', 'Processing groups of growing size.'),
      N(6, 'Starts this block\'s product p at 1.', '1 leaves a product unchanged.', 'A fresh product per block.', 'Starting at 0 would zero every block.', 'Initialising a product.'),
      N(7, 'Repeats i times, once per number in the block.', 'The block multiplies exactly i consecutive numbers.', 't counts 0 to i - 1.', 'A factorial ratio would need a modular inverse, more work for no gain.', 'A fixed-size inner loop.'),
      N(8, 'Multiplies p by next and reduces modulo MOD.', 'Keeping p reduced keeps every product exact.', 'p is under MOD and next is small, so the product fits in 2^53.', 'BigInt is exact too, but slower.', 'Modular multiplication step by step.'),
      N(9, 'Moves next to the following number.', 'This number is now used; the next one belongs to the block or the next block.', 'next grows by one.', 'Leaving next unchanged would multiply the same number repeatedly.', 'Advancing a generator counter.'),
      N(11, 'Adds the block product to the total, modulo MOD.', 'The answer is the sum of every block.', 'Both terms are below MOD, so the sum is exact before reducing.', 'Skipping the reduction risks drifting past exact range for large n.', 'Accumulating a modular sum.'),
      N(13, 'Returns the total modulo 1,000,000,007.', 'Every block has been added.', 'total is already reduced.', 'No final reduction is needed.', 'The end of a modular accumulation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The blocks contain n(n + 1)/2 numbers, and each needs one multiplication; only a few counters are stored, so no list of numbers is kept.' },
  },
  teaching: {
    statement: 'Split the positive whole numbers into blocks in order: block 1 takes the first number, block 2 the next two, block 3 the next three, and so on, each block taking the next unused consecutive numbers. Each block is worth the product of its numbers. Return the sum of the first n block values, modulo 1,000,000,007.',
    inputFormat: 'n: the number of blocks to add up.',
    outputFormat: 'One whole number: the sum of the first n block products, modulo 1,000,000,007.',
    intuition: 'Block i starts right after block i - 1 ends, so a single counter walking 1, 2, 3, … feeds every block in turn. Multiply as you go and reduce at every step so nothing overflows.',
    bruteForce: 'Write out all n(n + 1)/2 numbers, then cut the list into blocks and multiply: O(n²) time and O(n²) memory for the list.',
    optimal: 'Keep only the next unused number and multiply each block on the fly, reducing every product and sum: O(n²) time (one multiplication per number used), O(1) memory.',
    edgeCases: ['n = 1 → the only block is [1], so the answer is 1.', 'Products pass 1,000,000,007 from block 7 on (22 × … × 28), so the reduction matters even at small n.', 'Multiplying two reduced values can still exceed exact range if either is large; here the second factor stays small.'],
    mistakes: ['Restarting each block at 1 instead of continuing from the previous block.', 'Reducing only at the end, after products have already lost precision.', 'Starting a product at 0.'],
    hints: ['Where does block i start? How many numbers do blocks 1 to i - 1 use?', 'Can one counter feed every block without any list?'],
    interview: 'Ask whether the modulus is prime and how large n gets. Point out that the work is the n(n + 1)/2 multiplications themselves, and show that p × next stays below 2^53 so plain numbers are exact; otherwise use BigInt or a mulmod.',
  },
  examples: [
    { name: 'Five blocks', raw: { n: '5' }, why: 'Blocks are [1], [2, 3], [4, 5, 6], [7, 8, 9, 10], [11, …, 15]; the last product is already 360,360.' },
    { name: 'Smallest input', raw: { n: '1' }, why: 'Only block [1], so the answer is 1.' },
    { name: 'The modulus kicks in', raw: { n: '8' }, why: 'Block 7 (22 to 28) and block 8 (29 to 36) both exceed 1,000,000,007, so every reduction is exercised.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, MAX_N)) };
  },
});
