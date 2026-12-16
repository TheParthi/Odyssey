import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 30;

const header = solveNote(
  'returns the fewest Copy All and Paste presses that leave exactly n letters A on the screen',
  'n, the number of A letters wanted',
  'A plain function is enough: the answer depends on n alone, with no object to keep between calls.',
  'Counting the cheapest way to grow something by copying the whole of what you already have.',
);

/** A small two-column table of named numbers. */
function tableViz(rows: ReadonlyArray<readonly [string, unknown]>, hot: string | null): Viz {
  return hashViz([], rows.filter(([, x]) => x !== undefined).map(([k, x]) => [k, S(x)] as const), null, hot);
}

export const minimumOperationsToBuildNAs = problem<In, number>({
  id: 'minimum-operations-to-build-n-as',
  title: "Minimum Operations to Build n A's",
  source: restCredit(1373, "Minimum Operations to Build n A's", [
    page('TakeUForward practice page: "Minimum Operations to Build n A\'s"', 'https://takeuforward.org/practice/dsa/minimum-operations-to-build-n-as'),
  ]),
  family: 'math',
  catalogueIds: ['t1373'],
  fields: [{ name: 'n', label: 'Target count n', hint: `A whole number from 1 to ${S(MAX_N)}: how many letters A must end up on the screen.` }],
  limits: `n from 1 to ${S(MAX_N)}. (The original allows n up to 1000; ${S(MAX_N)} keeps the divisor table short enough to read every step.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const seen = new Set<string>(['1,0']);
    let layer: Array<readonly [number, number]> = [[1, 0]];
    let presses = 0;
    for (;;) {
      if (layer.some(([screen]) => screen === n)) return presses;
      const next: Array<readonly [number, number]> = [];
      for (const [screen, clip] of layer) {
        const moves: Array<readonly [number, number]> = [];
        if (clip !== screen) moves.push([screen, screen]);
        if (clip > 0 && screen + clip <= n) moves.push([screen + clip, clip]);
        for (const m of moves) {
          const key = `${S(m[0])},${S(m[1])}`;
          if (!seen.has(key)) {
            seen.add(key);
            next.push(m);
          }
        }
      }
      layer = next;
      presses++;
    }
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['best'])) {
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] <= input.n) marks['i'] = v['i'];
      if (typeof v['j'] === 'number' && typeof v['i'] === 'number' && v['j'] < v['i']) marks['j'] = v['j'];
      return arrayViz(v['best'] as number[], { marks, highlight: Object.values(marks) });
    }
    return tableViz([['n', input.n], ['left', v['left']], ['d', v['d']], ['ops', v['ops']]], typeof v['d'] === 'number' ? 'd' : null);
  },
  brute: {
    name: 'Table over every count, trying every divisor',
    idea: 'Let best[i] be the fewest presses that make i letters. The last Copy All happened when the screen held some divisor j of i; after it, i / j - 1 pastes finish the job. So best[i] is the smallest best[j] + i / j over the divisors j, or i itself when copying the single first letter is the only choice.',
    watch: ['best', 'i', 'j'],
    listing: `function solve({ n }) {
  const best = new Array(n + 1).fill(0);
  for (let i = 2; i <= n; i++) {
    best[i] = i;
    for (let j = 2; j < i; j++) {
      if (i % j === 0) {
        best[i] = Math.min(best[i], best[j] + i / j);
      }
    }
  }
  return best[n];
}`,
    notes: [
      header,
      N(2, 'Creates best, one slot per letter count from 0 to n.', 'Each count reuses the answers of its smaller divisors, so they must be stored.', 'An array of n + 1 zeros; best[1] = 0 because one A is already on screen.', 'A memoised recursion fills the same table from the top instead.', 'Bottom-up tables where each entry reads smaller entries.'),
      N(3, 'Moves i through every count from 2 up to n.', 'Every count up to n may be the screen size at the last Copy All, so all of them are needed.', 'i starts at 2 because counts 0 and 1 already hold their answer, 0 presses.', 'Visiting only the divisors of n is enough for n itself, but not for those divisors.', 'Filling a table in increasing order of size.'),
      N(4, 'Sets best[i] to i, the plan of copying the first letter once.', 'Copy All on one A, then i - 1 pastes, always works and costs i presses.', 'This is the upper bound that divisors can only improve.', 'Starting at Infinity would also work, since j = 1 gives the same i.', 'Seeding a minimum with a known valid answer.'),
      N(5, 'Moves j through the candidate screen sizes below i.', 'The screen size at the last Copy All must be a proper divisor of i.', 'j runs from 2 to i - 1; j = 1 was covered by the seed i.', 'Stopping at the square root and pairing j with i / j halves the work.', 'Trying every candidate split point of a table entry.'),
      N(6, 'Checks whether j divides i exactly.', 'Pastes only add whole copies of j letters, so the total must be a multiple of j.', 'The remainder i % j is zero for a divisor.', 'Precomputing divisor lists trades memory for fewer checks.', 'Filtering split points that a rule allows.'),
      N(7, 'Keeps the cheaper of best[i] and building j letters then copying and pasting.', 'Reaching j costs best[j]; one copy plus i / j - 1 pastes costs i / j more.', 'Math.min keeps the smaller of the two counts.', 'An if with a comparison would do the same in two lines.', 'Relaxing a table entry with a better candidate.'),
      N(11, 'Returns best[n], the fewest presses for n letters.', 'Every count up to n has been filled, n included.', 'For n = 1 the table holds 0, the answer with nothing to press.', 'Returning the whole table would also answer every smaller n.', 'Reading the final cell of a bottom-up table.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For each count i the inner loop tries all i - 2 smaller sizes, about n²/2 checks in total; the table holds n + 1 numbers.' },
  },
  optimal: {
    name: 'Add up the prime factors',
    idea: 'Multiplying the screen by k costs k presses (one copy, k - 1 pastes). Splitting a factor k = a·b into two rounds costs a + b, never more than a·b, so the cheapest plan multiplies by prime factors only. The answer is the sum of the prime factors of n, counted with repeats.',
    watch: ['left', 'ops', 'd'],
    listing: `function solve({ n }) {
  let left = n;
  let ops = 0;
  let d = 2;
  while (left > 1) {
    while (left % d === 0) {
      ops += d;
      left = left / d;
    }
    d++;
  }
  return ops;
}`,
    notes: [
      header,
      N(2, 'Copies n into left, the part not yet split into factors.', 'Dividing out factors one at a time needs a number that can shrink.', 'left starts at n and ends at 1.', 'Changing n itself would also work but hides the original value.', 'Trial division keeps a shrinking remainder.'),
      N(3, 'Starts ops, the presses counted so far, at 0.', 'Each prime factor found adds its own value to the press count.', 'A plain counter that only grows.', 'Storing the factors in a list and summing at the end is the same work.', 'A running total built while factoring.'),
      N(4, 'Starts the trial divisor d at 2.', '2 is the smallest prime, and smaller divisors must be tried first.', 'd grows by one after each prime is fully divided out.', 'Trying only 2 and odd numbers would halve the trials.', 'The start of trial division.'),
      N(5, 'Keeps going while some factor is left.', 'When left reaches 1, every prime factor of n has been counted.', 'For n = 1 the loop never runs and the answer stays 0.', 'Stopping at d * d > left and adding left as a last prime saves trials for big primes.', 'The outer loop of factoring by trial division.'),
      N(6, 'Checks whether d still divides what is left.', 'A prime can appear several times, as 2 does three times in 8.', 'The remainder left % d is zero when d is a factor.', 'An if would catch only one copy of each factor.', 'Dividing out every copy of a repeated factor.'),
      N(7, 'Adds d to the press count.', 'Multiplying the screen by d costs one copy and d - 1 pastes, d presses in all.', 'ops grows by the factor itself, not by one.', 'Adding 1 per factor would count rounds, not presses.', 'Turning each factor into its cost.'),
      N(8, 'Divides d out of left.', 'That copy of the factor is now paid for and must not be counted again.', 'The division is exact because the check just passed.', 'Math.floor is not needed for an exact division.', 'Shrinking the remainder in trial division.'),
      N(10, 'Moves on to the next trial divisor.', 'd no longer divides left, so a larger factor must be next.', 'A composite d never divides here, because its primes were already removed.', 'Jumping to the next prime needs a prime list, which is not worth it here.', 'Advancing the trial divisor.'),
      N(12, 'Returns ops, the sum of the prime factors of n.', 'Every factor of n has been divided out and paid for.', 'A prime n costs n presses; n = 1 costs 0.', 'Returning the factor list would let the caller print the plan.', 'The end of a factor-and-sum loop.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'd climbs at most to the largest prime factor of n, which can be n itself; only three numbers are kept. Stopping at √left would make it O(√n).' },
  },
  teaching: {
    statement: 'A text box starts with a single letter A and an empty clipboard. Two buttons exist: Copy All puts everything on the screen into the clipboard (no partial copies), and Paste appends the clipboard to the screen. Each press counts as one operation. Given n, find the fewest presses that leave exactly n letters A on the screen.',
    inputFormat: 'n: a whole number from 1 upward.',
    outputFormat: 'One number: the fewest presses.',
    intuition: 'Between two Copy All presses the screen is multiplied by a whole number k, at a cost of k presses. So the screen size goes through a chain of multiplications that reach n, and the cost is the sum of the multipliers. A multiplier a·b costs more than a then b (a·b ≥ a + b when both are at least 2), so only prime multipliers are worth using.',
    bruteForce: 'A table best[i] over every count, trying every divisor j as the last copied size: O(n²) time, O(n) memory.',
    optimal: 'Sum the prime factors of n with trial division: O(n) in the worst case (a prime n), O(√n) if the loop stops at the square root.',
    edgeCases: ['n = 1: the screen already holds one A, so the answer is 0.', 'A prime n: no shortcut exists, so the answer is n (one copy, n - 1 pastes).', 'A power of two such as 16 costs 2 + 2 + 2 + 2 = 8.'],
    mistakes: ['Answering 1 for n = 1: no press is needed.', 'Counting a repeated prime factor only once (12 = 2·2·3 costs 7, not 5).', 'Thinking Copy All is free; it is a press like any other.'],
    hints: ['After a Copy All with j letters on screen, which totals can the following pastes reach?', 'Is multiplying by 6 in one round ever cheaper than by 2 and then by 3?'],
    interview: 'Start with the divisor table, since it is easy to justify, then argue a·b ≥ a + b for a, b ≥ 2 to reach the prime-factor sum. Mention the √n stopping rule as a follow-up.',
  },
  examples: [
    { name: 'Twelve letters', raw: { n: '12' }, why: '12 = 2·2·3, so the answer is 2 + 2 + 3 = 7; the table finds the same through divisors 2, 3, 4 and 6.' },
    { name: 'A prime count', raw: { n: '13' }, why: 'No divisor helps, so one copy and twelve pastes: 13 presses.' },
    { name: 'One letter', raw: { n: '1' }, why: 'The smallest case: the screen is already right, so 0 presses.' },
    { name: 'Thirty letters', raw: { n: '30' }, why: 'Three different primes: 2 + 3 + 5 = 10.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 1, 6) : randInt(rand, 1, MAX_N);
    return { n: S(n) };
  },
});
