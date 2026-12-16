import { textViz } from '../../basics/kit.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly a: number;
  readonly r: number;
  readonly n: number;
}

const header = solveNote(
  'returns a + a·r + a·r² + … for n terms',
  'a, r and n',
  'A plain function: three numbers in, one number out, nothing needs a class.',
  'Compound growth, repeated doubling or halving, total cost of levels in a tree or a recursion.',
);

const A = 1000;
const R = 9;
const MAX_N = 12;

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const rows = [{ label: 'a r n', text: `${S(input.a)} ${S(input.r)} ${S(input.n)}` }];
  for (const name of ['k', 'j', 'term', 'e', 'base', 'power', 'sum']) if (typeof v[name] === 'number') rows.push({ label: name, text: S(v[name]) });
  return textViz(rows, 'the inputs, the term or power being built and the sum');
}

export const sumOfGpSeries = problem<In, number>({
  id: 'sum-of-gp-series',
  title: 'Sum of GP Series',
  source: restCredit(859, 'Sum of GP Series', [
    page('TakeUForward practice page: "Sum of GP Series"', 'https://takeuforward.org/practice/dsa/sum-of-gp-series'),
  ]),
  family: 'math',
  catalogueIds: ['t0859'],
  fields: [
    { name: 'a', label: 'First term a', hint: 'A whole number from -1000 to 1000, for example 5.' },
    { name: 'r', label: 'Common ratio r', hint: 'A whole number from -9 to 9; each term is the previous one times r.' },
    { name: 'n', label: 'Number of terms n', hint: 'A whole number from 1 to 12.' },
  ],
  limits: 'Whole numbers only here: −1000 ≤ a ≤ 1000, −9 ≤ r ≤ 9, 1 ≤ n ≤ 12, so every sum is an exact whole number. (The original allows decimal a and r, |a| ≤ 10⁶, |r| ≤ 10³, n ≤ 10⁶, and wants the result to 6 decimal places.)',
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', -A, A);
    if (!a.ok) return a;
    const r = intValue(raw['r'], 'r', -R, R);
    if (!r.ok) return r;
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    return { ok: true, input: { a: a.input, r: r.input, n: n.input } };
  },
  oracle({ a, r, n }) {
    let total = 0n;
    let t = BigInt(a);
    for (let k = 0; k < n; k++) {
      total += t;
      t *= BigInt(r);
    }
    return Number(total);
  },
  format: (o) => o.toFixed(6),
  pic,
  brute: {
    name: 'Rebuild each power from scratch',
    idea: 'For term number k, start from a and multiply by r k times to get a·r^k, then add it to the sum. Each term is built on its own, so the work grows like 0 + 1 + … + (n − 1).',
    watch: ['k', 'j', 'term', 'sum'],
    listing: `function solve({ a, r, n }) {
  let sum = 0;
  for (let k = 0; k < n; k++) {
    let term = a;
    for (let j = 0; j < k; j++) {
      term *= r;
    }
    sum += term;
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Starts the sum at 0.', 'No term has been added yet.', 'A let, because every term is added to it.', 'Starting at a and skipping k = 0 also works.', 'Any running total.'),
      N(3, 'Visits term numbers 0 to n − 1.', 'Term k is a·r^k, and there are n of them.', 'k counts from 0 so it equals the power of r.', 'Counting 1 to n would need k − 1 as the power.', 'Repeating a fixed number of times.'),
      N(4, 'Starts this term at a.', 'Every term is a times some power of r.', 'A fresh variable per term; nothing is reused from the last one.', 'Reusing the previous term is the better approach.', 'Computing each item independently.'),
      N(5, 'Repeats k times to raise r to the k-th power.', 'a·r^k needs exactly k multiplications by r.', 'For k = 0 the loop does nothing and the term stays a.', 'Math.pow(r, k) hides the same loop in a library call.', 'Computing a power by repeated multiplication.'),
      N(6, 'Multiplies the term by r once more.', 'After j + 1 passes the term is a·r^(j + 1).', 'A negative r flips the sign each time.', 'Dividing instead would compute a falling series wrongly.', 'Building a product step by step.'),
      N(8, 'Adds the finished term to the sum.', 'a·r^k is one of the n terms.', 'The += operator adds in place; negative terms lower the sum.', 'Storing terms first and summing later wastes memory.', 'Accumulating a value over a loop.'),
      N(10, 'Returns the sum of the n terms.', 'All terms 0 to n − 1 have been added.', 'Shown with 6 decimal places, as the original output asks.', 'Returning term would give only the last term.', 'Returning an accumulated result.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Term k costs k multiplications, so 0 + 1 + … + (n − 1) = n(n − 1)/2 in all; only a few numbers are stored.' },
  },
  better: {
    name: 'Carry the term forward',
    idea: 'Each term is just the previous term times r. Keep one running term: add it to the sum, then multiply it by r for the next pass. One multiplication per term instead of k.',
    watch: ['k', 'term', 'sum'],
    listing: `function solve({ a, r, n }) {
  let sum = 0;
  let term = a;
  for (let k = 0; k < n; k++) {
    sum += term;
    term *= r;
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Starts the sum at 0.', 'No term has been added yet.', 'A let, because every pass adds to it.', 'Starting at a and looping n − 1 times also works.', 'Any running total.'),
      N(3, 'Sets the running term to the first term a.', 'The series starts at a·r⁰ = a.', 'A let, because it is multiplied by r every pass.', 'Recomputing a·r^k each pass is the brute force.', 'Carrying state from one item to the next.'),
      N(4, 'Repeats once for each of the n terms.', 'Exactly n terms are added.', 'k counts passes; the term itself is kept separately.', 'A while loop on a counter is the same.', 'Doing something a fixed number of times.'),
      N(5, 'Adds the current term to the sum.', 'This term is one of the n terms.', 'The += operator adds in place.', 'Collecting terms in an array would cost memory for nothing.', 'Accumulating a value over a loop.'),
      N(6, 'Turns the term into the next one.', 'Term k + 1 is term k times r.', 'One multiplication; with r = 0 every later term is 0.', 'Rebuilding the power from 1 repeats work.', 'Stepping through a geometric sequence.'),
      N(8, 'Returns the sum.', 'The loop added all n terms.', 'Shown with 6 decimal places, as the original output asks.', 'Returning term would give a·r^n, one past the series.', 'Returning an accumulated result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One addition and one multiplication per term, n passes; three numbers are stored.' },
  },
  optimal: {
    name: 'Closed formula with fast power',
    idea: 'The sum equals a·(rⁿ − 1)/(r − 1) when r ≠ 1, and a·n when r = 1. rⁿ is found by repeated squaring: halve the exponent each step and multiply in the base when the exponent is odd, so only about log₂ n steps are needed.',
    watch: ['e', 'base', 'power', 'sum'],
    listing: `function solve({ a, r, n }) {
  if (r === 1) return a * n;
  let power = 1;
  let base = r;
  let e = n;
  while (e > 0) {
    if (e % 2 === 1) power *= base;
    base *= base;
    e = Math.floor(e / 2);
  }
  const sum = a * (power - 1) / (r - 1);
  return sum;
}`,
    notes: [
      header,
      N(2, 'Handles r = 1, where every term equals a.', 'The formula would divide by r − 1 = 0.', 'Returns a · n at once when r is 1.', 'Looping n times would also work but is O(n).', 'Guarding a formula against division by zero.'),
      N(3, 'Starts the power at 1.', 'r⁰ = 1, and factors of r are multiplied in as found.', 'A let, because base values are multiplied into it.', 'Math.pow(r, n) does this inside a library call.', 'Accumulating a product.'),
      N(4, 'Starts base at r.', 'base holds r, r², r⁴, r⁸, … as the loop squares it.', 'A let, because it is squared every pass.', 'Recomputing r^(2^i) from scratch would waste the squaring.', 'Repeated squaring.'),
      N(5, 'Copies n into the exponent still to cover.', 'Its binary digits say which squares to multiply in.', 'A let copy, so n itself is not changed.', 'Reading the bits with n >> i is the same idea.', 'Walking the binary digits of a number.'),
      N(6, 'Repeats while some exponent is left.', 'Each pass handles one binary digit of n.', 'Stops when e reaches 0.', 'A for loop over bit positions is the same.', 'Processing a number bit by bit.'),
      N(7, 'Multiplies the current square in when the lowest bit of e is 1.', 'That bit says r^(2^i) is part of rⁿ.', 'e % 2 reads the lowest binary digit.', 'e & 1 gives the same bit.', 'Binary exponentiation.'),
      N(8, 'Squares the base for the next bit.', 'The next binary digit is worth twice as much in the exponent.', 'base becomes base · base.', 'Multiplying by r once would only add 1 to the exponent.', 'Doubling an exponent by squaring.'),
      N(9, 'Drops the lowest binary digit of e.', 'That digit has been handled.', 'Math.floor(e / 2) shifts right by one.', 'e >>= 1 does the same for small values.', 'Shifting through the bits of a number.'),
      N(11, 'Applies the formula a·(rⁿ − 1)/(r − 1).', 'Multiplying the sum by r shifts every term up; the difference leaves only a·rⁿ − a.', 'With whole a and r the division is exact.', 'Adding terms one by one is the O(n) better approach.', 'Closed-form sums of geometric series.'),
      N(12, 'Returns the sum.', 'The formula gave the whole total.', 'Shown with 6 decimal places, as the original output asks.', 'Returning power would give rⁿ only.', 'Returning a computed result.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Repeated squaring takes about log₂ n passes, then one formula; a few numbers are stored.' },
  },
  teaching: {
    statement: 'A geometric series starts at a and each next term is the previous term times r. Given a, r and n, return the sum of the first n terms.',
    inputFormat: 'a: first term (−1000 to 1000); r: ratio (−9 to 9); n: number of terms (1 to 12). All whole numbers in this version.',
    outputFormat: 'The sum, printed with exactly 6 decimal places (for example 155.000000), matching the original\'s floating-point output.',
    intuition: 'Multiply the whole sum by r: every term moves up one place. Subtracting the original sum cancels everything except the first and the one past the last term.',
    bruteForce: 'For each term, multiply a by r k times, then add it: O(n²).',
    optimal: 'Better: carry the term forward, O(n). Optimal: a·(rⁿ − 1)/(r − 1) with rⁿ by repeated squaring, O(log n), and a·n when r = 1.',
    edgeCases: ['r = 1: every term is a, the sum is a·n, and the formula would divide by zero.', 'Negative r: terms alternate in sign.', 'Negative a: every term flips sign.', 'r = 0: only the first term is non-zero.'],
    mistakes: ['Forgetting the r = 1 case and dividing by zero.', 'Using rⁿ⁻¹ in the formula, which drops a term.', 'With decimal ratios, comparing floats exactly instead of rounding to the required 6 places.'],
    hints: ['What happens if you write S and r·S one above the other and subtract?', 'Which value of r makes that subtraction useless?'],
    interview: 'Give the running-term loop first, then the formula with its r = 1 special case. Mention fast power for large n and that with decimal ratios the answer must be rounded to the stated precision.',
  },
  examples: [
    { name: 'Doubling', raw: { a: '5', r: '2', n: '5' }, why: '5 + 10 + 20 + 40 + 80 = 155 = 5 · (2⁵ − 1); n = 5 is 101 in binary, so two squares are multiplied in.' },
    { name: 'Ratio one', raw: { a: '-7', r: '1', n: '9' }, why: 'r = 1 and a negative: nine copies of −7 make −63; the formula would divide by zero.' },
    { name: 'Alternating', raw: { a: '4', r: '-3', n: '6' }, why: 'Negative r: 4 − 12 + 36 − 108 + 324 − 972 = −728.' },
    { name: 'Single term', raw: { a: '250', r: '-9', n: '1' }, why: 'With n = 1 only a counts: 250.' },
  ],
  generate(rand) {
    const t = rand();
    return {
      a: S(randInt(rand, t < 0.3 ? -10 : -A, t < 0.3 ? 10 : A)),
      r: S(rand() < 0.15 ? 1 : randInt(rand, -R, R)),
      n: S(rand() < 0.3 ? randInt(rand, 1, 3) : randInt(rand, 1, MAX_N)),
    };
  },
});
