import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns F(0) + F(1) + … + F(n), the sum of the Fibonacci numbers from index 0 to index n',
  'n',
  'A plain function is enough: a few running numbers carry the whole computation.',
  'Warm-up questions on sequences, and checking a closed-form identity against a loop.',
);

const MAX = 30;

/** F(0..m) as a list, built directly from the definition (for the picture). */
function fibs(m: number): number[] {
  const f = [0, 1];
  for (let k = 2; k <= m; k++) f.push((f[k - 1] ?? 0) + (f[k - 2] ?? 0));
  return f.slice(0, m + 1);
}

export const sumOfFibonacciNumbers = problem<In, number>({
  id: 'sum-of-fibonacci-numbers',
  title: 'Sum of Fibonacci Numbers',
  source: restCredit(1015, 'Sum of Fibonacci Numbers', [tufPage('sum-of-fibonacci-numbers', 'Sum of Fibonacci Numbers')]),
  family: 'math',
  catalogueIds: ['t1015'],
  fields: [{ name: 'n', label: 'Last index n', hint: `A whole number from 0 to ${String(MAX)}. The sum runs from F(0) to F(n).` }],
  limits: `n from 0 to ${String(MAX)}. (The original allows up to 50, whose sum 32,951,280,098 still fits a JavaScript number exactly; ${String(MAX)} keeps the slow version's trace short.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 0, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const f = [0, 1];
    for (let k = 2; k <= n + 2; k++) f.push((f[k - 1] ?? 0) + (f[k - 2] ?? 0));
    return (f[n + 2] ?? 0) - 1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const f = fibs(input.n);
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const settled = Array.from({ length: i === null ? 0 : Math.min(i, input.n + 1) }, (_, k) => k);
    const marks: Record<string, number> = {};
    if (i !== null && i <= input.n) marks['i'] = i;
    if (typeof v['j'] === 'number' && v['j'] <= input.n) marks['j'] = v['j'];
    return arrayViz(f, { marks, highlight: i !== null && i <= input.n ? [i] : [], settled });
  },
  brute: {
    name: 'Rebuild each Fibonacci number from scratch',
    idea: 'For every index i from 0 to n, start again from 0 and 1 and step forward i times to reach F(i), then add it to the total. Simple, but the work for index i is i steps, so the total work is about n²/2.',
    watch: ['i', 'j', 'a', 'b', 'next', 'total'],
    listing: `function solve({ n }) {
  let total = 0;
  for (let i = 0; i <= n; i++) {
    let a = 0;
    let b = 1;
    for (let j = 0; j < i; j++) {
      const next = a + b;
      a = b;
      b = next;
    }
    total += a;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts total at 0.', 'Nothing has been added yet; for n = 0 the answer stays 0 because F(0) is 0.', 'A plain number accumulator.', 'Starting at 1 and skipping F(0) would mix two conventions.', 'Summing a sequence term by term.'),
      N(3, 'Visits each index i from 0 to n, inclusive.', 'The sum includes F(n) itself, so the loop uses <= n.', 'i counts upward by one.', 'Using < n would drop the last term, a common off-by-one.', 'Looping over the terms of a sum.'),
      N(4, 'Resets a to F(0) = 0 for this index.', 'This version forgets the earlier work and starts the sequence again.', 'a always holds the current Fibonacci number.', 'Keeping a and b from the previous i is exactly the optimal idea.', 'Recomputing a value from its definition.'),
      N(5, 'Resets b to F(1) = 1.', 'b is always the number after a, so the pair can step forward.', 'A plain assignment.', 'Storing only one number would make the next step impossible.', 'Seeding a two-term recurrence.'),
      N(6, 'Steps the pair forward i times, counting with j.', 'After i steps, a has moved from F(0) to F(i).', 'j runs from 0 to i - 1; for i = 0 nothing happens.', 'Recursion F(i - 1) + F(i - 2) without memory would be far slower still.', 'Advancing a recurrence a fixed number of times.'),
      N(7, 'Computes next = a + b, the number after b.', 'Each Fibonacci number is the sum of the two before it.', 'One addition of the current pair.', 'Updating a and b without a temporary would overwrite a value still needed.', 'The step of a two-term recurrence.'),
      N(8, 'Moves a forward to b.', 'The pair slides one position along the sequence.', 'A plain assignment.', 'Destructuring [a, b] = [b, a + b] does both moves in one line.', 'Sliding a window over a sequence.'),
      N(9, 'Moves b forward to next.', 'b must stay one position ahead of a.', 'A plain assignment from the temporary.', 'Assigning before line 8 would lose the old b.', 'Sliding a window over a sequence.'),
      N(11, 'Adds F(i), now held in a, to total.', 'Every term from F(0) to F(n) must be in the sum.', '+= adds in place.', 'Storing every F(i) in a list and summing at the end costs extra memory.', 'Accumulating a sum.'),
      N(13, 'Returns the total.', 'All n + 1 terms have been added.', 'For n = 50 the value is still an exact whole number in JavaScript.', 'Returning F(n) would answer a different question.', 'The end of an accumulation loop.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Index i costs i inner steps, 0 + 1 + … + n ≈ n²/2 in total; only a handful of numbers are kept.' },
  },
  optimal: {
    name: 'One walk along the sequence, adding as you go',
    idea: 'Walk the Fibonacci sequence once with the pair (a, b). At each index, add a to the total before stepping the pair forward. Each number is produced exactly once.',
    watch: ['i', 'a', 'b', 'next', 'total'],
    listing: `function solve({ n }) {
  let a = 0;
  let b = 1;
  let total = 0;
  for (let i = 0; i <= n; i++) {
    total += a;
    const next = a + b;
    a = b;
    b = next;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts a at F(0) = 0.', 'a holds the Fibonacci number of the current index.', 'A plain assignment.', 'Starting at F(1) would leave out the 0 term (harmless here, but a different convention).', 'Seeding a two-term recurrence.'),
      N(3, 'Starts b at F(1) = 1.', 'b is one position ahead of a, so the pair can advance.', 'A plain assignment.', 'An array of all values works too but uses O(n) memory.', 'Seeding a two-term recurrence.'),
      N(4, 'Starts total at 0.', 'Nothing has been added yet.', 'A plain number accumulator.', 'Using the identity sum = F(n + 2) - 1 avoids the total altogether.', 'Summing while generating.'),
      N(5, 'Visits each index i from 0 to n once.', 'The sum includes F(n), so the loop runs n + 1 times.', 'i counts upward; a always equals F(i) at the top of a pass.', 'Matrix powers reach F(n + 2) in O(log n) steps, which only pays for huge n.', 'A single walk along a recurrence.'),
      N(6, 'Adds F(i), held in a, to total.', 'Each term is added the moment it is known, so nothing is recomputed.', '+= adds in place.', 'Adding after stepping would add F(i + 1) instead.', 'Accumulating during generation.'),
      N(7, 'Computes next = a + b.', 'The number after b is the sum of the pair.', 'One addition of the two values in the pair.', 'Without the temporary, one of the two values would be lost.', 'The step of a two-term recurrence.'),
      N(8, 'Moves a forward to b.', 'a must become F(i + 1) for the next pass.', 'A plain assignment.', 'Destructuring [a, b] = [b, a + b] is a compact alternative.', 'Sliding a window over a sequence.'),
      N(9, 'Moves b forward to next.', 'b stays one position ahead of a.', 'A plain assignment from the temporary.', 'The final pass computes one number beyond what is needed; that is harmless.', 'Sliding a window over a sequence.'),
      N(11, 'Returns the total.', 'All n + 1 terms were added, one per pass.', 'For n = 0 the loop ran once and added 0.', 'An int would overflow near n = 46 in some languages; use a 64-bit type there.', 'The end of an accumulation loop.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass of n + 1 iterations with constant work each; only four numbers are kept.' },
  },
  teaching: {
    statement: 'The Fibonacci sequence starts F(0) = 0 and F(1) = 1, and every later term is the sum of the two before it. Given n, return F(0) + F(1) + … + F(n).',
    inputFormat: 'n: one whole number, at least 0.',
    outputFormat: 'One whole number: the sum of the first n + 1 Fibonacci numbers.',
    intuition: 'The sum can be built while the sequence itself is being generated: each new term is added as soon as it appears. (There is also a neat identity: the sum up to F(n) equals F(n + 2) - 1.)',
    bruteForce: 'For each index, recompute that Fibonacci number from 0 and 1, then add it: about n²/2 steps.',
    optimal: 'Generate the sequence once with two running variables and add each term on the way: O(n) time, O(1) memory. The identity F(n + 2) - 1 with fast matrix powers gives O(log n).',
    edgeCases: ['n = 0 → only F(0) = 0 is summed, so the answer is 0.', 'n = 1 → 0 + 1 = 1.', 'At the original limit n = 50 the sum is about 3.3 × 10^10, past a 32-bit int.'],
    mistakes: ['Stopping at n - 1 because of a < n loop.', 'Starting the sequence at 1, 1 and so shifting every index by one.', 'Storing the result in a 32-bit integer.'],
    hints: ['Do you need to remember every Fibonacci number, or only the last two?', 'Can you add each number to the total at the moment you produce it?'],
    interview: 'Pin down the indexing (does the sequence start at 0?) and whether F(n) is included. Give the O(n) walk, mention the F(n + 2) - 1 identity, and point out the 64-bit result.',
  },
  examples: [
    { name: 'A few terms', raw: { n: '5' }, why: '0 + 1 + 1 + 2 + 3 + 5 = 12, small enough to check by hand.' },
    { name: 'n = 0', raw: { n: '0' }, why: 'Only F(0) = 0 is summed; the inner loop of the brute force never runs.' },
    { name: 'n = 1', raw: { n: '1' }, why: 'The two seed values: 0 + 1 = 1.' },
    { name: 'Ten terms and more', raw: { n: '10' }, why: 'The sum is 143, which is F(12) - 1, showing the identity.' },
  ],
  generate(rand) {
    return { n: S(rand() < 0.3 ? randInt(rand, 0, 3) : randInt(rand, 0, MAX)) };
  },
});
