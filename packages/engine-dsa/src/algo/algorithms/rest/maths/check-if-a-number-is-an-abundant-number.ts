import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns true when the proper divisors of n add up to more than n',
  'n',
  'A plain function with one loop: no table or sieve is needed for a single number.',
  'Divisor sums appear in perfect, abundant and deficient number checks and in number-theory warm-ups.',
);

const MAX = 500;

export const checkIfANumberIsAnAbundantNumber = problem<In, boolean>({
  id: 'check-if-a-number-is-an-abundant-number',
  title: 'Check if a Number is an Abundant Number',
  source: restCredit(726, 'Check if a Number is an Abundant Number', [
    page('TakeUForward practice page: "Check if a Number is an Abundant Number"', 'https://takeuforward.org/practice/dsa/check-if-a-number-is-an-abundant-number'),
  ]),
  family: 'math',
  catalogueIds: ['t0726'],
  fields: [{ name: 'n', label: 'n', hint: `One whole number from 1 to ${String(MAX)}, for example 18.` }],
  limits: `1 ≤ n ≤ ${String(MAX)} here so the brute force stays readable; the original allows 1 ≤ n ≤ 10⁶.`,
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', 1, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input } };
  },
  oracle({ n }) {
    let rest = n;
    let sigma = 1;
    for (let p = 2; p * p <= rest; p++) {
      let term = 1;
      let power = 1;
      while (rest % p === 0) {
        rest /= p;
        power *= p;
        term += power;
      }
      sigma *= term;
    }
    if (rest > 1) sigma *= rest + 1;
    return sigma - n > n;
  },
  format: (o) => String(o),
  pic(v, input) {
    const rows = [{ label: 'n', text: String(input.n), hot: [] as number[], done: [] as number[] }];
    if (typeof v['d'] === 'number') rows.push({ label: 'd', text: String(v['d']), hot: [], done: [] });
    if (typeof v['pair'] === 'number') rows.push({ label: 'pair', text: String(v['pair']), hot: [], done: [] });
    if (typeof v['sum'] === 'number') rows.push({ label: 'sum', text: String(v['sum']), hot: [], done: [] });
    return textViz(rows, 'n, the divisor being tried and the running sum of proper divisors');
  },
  brute: {
    name: 'Try every number below n',
    idea: 'A proper divisor of n is any d from 1 to n - 1 that divides n exactly. Test each such d with the remainder operator, add the ones that divide, and compare the total with n at the end.',
    watch: ['d', 'sum'],
    listing: `function solve({ n }) {
  let sum = 0;
  let d = 1;
  for (d = 1; d < n; d++) {
    if (n % d === 0) {
      sum += d;
    }
  }
  return sum > n;
}`,
    notes: [
      header,
      N(2, 'Starts the running total of proper divisors at zero.', 'Nothing has been found yet, and n = 1 has no proper divisor at all.', 'Each divisor found is added to it.', 'Starting at 1 would wrongly count 1 for n = 1.', 'Accumulating a sum over a filtered range.'),
      N(3, 'Declares d, the candidate divisor, before the loop.', 'Declared outside so the trace can show it in every step.', 'The loop below sets it to each value 1 … n - 1.', 'A let inside the for header would work the same way.', 'Loop counters shown in a step-by-step trace.'),
      N(4, 'Tries every candidate d from 1 up to n - 1.', 'Proper divisors exclude n itself, so d stops before n.', 'd grows by one each pass; n - 1 passes in all.', 'Stopping at n / 2 would also be correct, since no proper divisor is larger.', 'Exhaustive search over all possible answers.'),
      N(5, 'Checks whether d divides n with no remainder.', 'Only exact divisors belong in the sum.', 'n % d is 0 exactly when d is a divisor.', 'Comparing Math.floor(n / d) * d with n is a longer way to say the same.', 'Testing divisibility.'),
      N(6, 'Adds the divisor d to the running total.', 'The answer depends on the sum of all proper divisors.', 'A compound assignment sum += d.', 'Storing the divisors in a list first would use extra memory for nothing.', 'Summing the items that pass a test.'),
      N(9, 'Returns whether the total is strictly bigger than n.', 'That is the definition of an abundant number.', 'A single comparison gives true or false.', 'Using >= would also accept perfect numbers like 28, which is wrong.', 'Turning a computed total into a yes/no answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'n - 1 candidates are tested with one remainder each; only the counter and the sum are stored.' },
  },
  optimal: {
    name: 'Collect divisors in pairs up to √n',
    idea: 'Divisors come in pairs d and n / d, and the smaller one of each pair is at most √n. So loop d only while d * d ≤ n; each hit adds both d and its partner, skipping n itself and not adding a square root twice.',
    watch: ['d', 'pair', 'sum'],
    listing: `function solve({ n }) {
  let sum = 0;
  let pair = 0;
  let d = 1;
  for (d = 1; d * d <= n; d++) {
    if (n % d === 0) {
      pair = n / d;
      if (d < n) sum += d;
      if (pair !== d && pair < n) sum += pair;
    }
  }
  return sum > n;
}`,
    notes: [
      header,
      N(2, 'Starts the running total of proper divisors at zero.', 'For n = 1 it must stay 0, since 1 has no proper divisor.', 'Each divisor found is added to it.', 'Starting at 1 would need a special case for n = 1.', 'Accumulating a sum.'),
      N(3, 'Declares pair, the partner divisor n / d.', 'Every small divisor d brings a large partner along.', 'It is set whenever d divides n.', 'Computing n / d twice inline would hide the value from the trace.', 'Naming an intermediate result.'),
      N(4, 'Declares d, the small divisor being tried.', 'Declared before the loop so the trace can show it.', 'The loop sets it to 1, 2, 3, … while d * d ≤ n.', 'A let in the for header works the same.', 'Loop counters in a trace.'),
      N(5, 'Tries d only while d * d is at most n.', 'If d were above √n its partner would be below √n and already found.', 'd * d <= n avoids a square root and its rounding.', 'd <= Math.sqrt(n) also works but uses floating point.', 'Divisor search bounded by the square root.'),
      N(6, 'Checks whether d divides n exactly.', 'Only real divisors and their partners count.', 'The remainder n % d is 0 for a divisor.', 'There is no cheaper test for one number.', 'Testing divisibility.'),
      N(7, 'Computes the partner divisor n / d.', 'd * pair = n, so pair is also a divisor.', 'The division is exact because d divides n.', 'Math.floor is not needed after the check above.', 'Pairing divisors.'),
      N(8, 'Adds d unless d is n itself.', 'Only for n = 1 is d equal to n, and n is not a proper divisor.', 'A one-line if guarding the addition.', 'Starting the loop at 2 with sum = 1 would need its own n = 1 check.', 'Excluding the number from its own divisor list.'),
      N(9, 'Adds the partner unless it repeats d or equals n.', 'For a square like 16, d = 4 is its own partner; for d = 1 the partner is n.', 'Two conditions joined with &&.', 'Collecting divisors in a Set would remove repeats but cost memory.', 'Avoiding double counting in paired loops.'),
      N(12, 'Returns whether the proper divisors add up to more than n.', 'That is the definition of abundant.', 'A strict comparison gives true or false.', 'Returning sum - n would answer a different question.', 'Turning a total into a yes/no answer.'),
    ],
    complexity: { time: 'O(√n)', space: 'O(1)', reason: 'The loop stops once d * d passes n, about √n passes; only three numbers are stored.' },
  },
  teaching: {
    statement: 'A proper divisor of a positive whole number n is any divisor of n other than n itself. Call n abundant when the sum of its proper divisors is strictly greater than n. Given n, report whether it is abundant.',
    inputFormat: 'n: one whole number, 1 ≤ n ≤ 10⁶ in the original (1 to 500 in this playground).',
    outputFormat: 'true when the proper divisors of n sum to more than n, otherwise false.',
    intuition: 'The whole task is a divisor sum. Divisors pair up as d and n / d, so finding the small half of each pair is enough to find all of them.',
    bruteForce: 'Test every d from 1 to n - 1 with n % d and add the ones that divide; compare the total with n. O(n) time.',
    optimal: 'Loop d while d * d ≤ n; for each divisor add d and n / d, skipping n itself and not adding a square root twice. O(√n) time.',
    edgeCases: ['n = 1 has no proper divisors, so the sum is 0 and the answer is false.', 'A perfect square such as 16 has a divisor equal to its own partner; count it once.', 'A perfect number such as 28 has a sum exactly equal to n and is not abundant.', 'A prime has only 1 as a proper divisor and is never abundant.'],
    mistakes: ['Including n itself in the sum, which makes every n > 1 look abundant.', 'Adding √n twice for square numbers.', 'Using ≥ instead of > and calling perfect numbers abundant.'],
    hints: ['If d divides n, what other number is guaranteed to divide n too?', 'Of the two numbers in such a pair, how large can the smaller one be?'],
    interview: 'Start with the O(n) scan, then explain the divisor pairing that cuts it to O(√n). Call out the two traps out loud: n itself is excluded and a square root is counted once.',
  },
  examples: [
    { name: 'Abundant', raw: { n: '18' }, why: '1 + 2 + 3 + 6 + 9 = 21, which is more than 18, so the answer is true.' },
    { name: 'Square, not abundant', raw: { n: '16' }, why: 'The divisor 4 is its own partner and is counted once: 1 + 2 + 4 + 8 = 15 < 16.' },
    { name: 'Smallest n', raw: { n: '1' }, why: '1 has no proper divisors, so the sum is 0 and the answer is false.' },
    { name: 'Many divisors', raw: { n: '30' }, why: '1 + 2 + 3 + 5 + 6 + 10 + 15 = 42 > 30: true.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.1) return { n: String(randInt(rand, 1, 4)) };
    if (r < 0.5) return { n: String(randInt(rand, 1, 6) * randInt(rand, 2, 12)) };
    return { n: String(randInt(rand, 1, MAX)) };
  },
});
