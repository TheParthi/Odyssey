import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the n-th term of the series that starts at 1 and where term i is i + (term i - 1) + 1',
  'n',
  'A plain function is enough: one number in, one number out.',
  'Turning a step-by-step growth rule into a direct formula, as when estimating cost after n rounds.',
);

/** Term i of the series, straight from the closed form. */
const term = (i: number): number => (i * (i + 1)) / 2 + i - 1;

export const differentSeries = problem<In, number>({
  id: 'different-series',
  title: 'Different Series',
  source: restCredit(768, 'Different Series', [page('TakeUForward practice page: "Different Series"', 'https://takeuforward.org/practice/dsa/different-series')]),
  family: 'math',
  catalogueIds: ['t0768'],
  fields: [{ name: 'n', label: 'Position n', hint: 'A whole number from 1 to 1000: which term of the series to return.' }],
  limits: 'n from 1 to 1000 — the original limits.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 1000);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    return Array.from({ length: n - 1 }, (_, k) => k + 3).reduce((sum, step) => sum + step, 1);
  },
  format: (o) => S(o),
  pic(v, input, line) {
    const upto = typeof v['i'] === 'number' ? Math.max(1, Math.min(line === 3 ? v['i'] - 1 : v['i'], input.n)) : input.n;
    const from = Math.max(1, upto - 7);
    const shown = Array.from({ length: upto - from + 1 }, (_, k) => term(from + k));
    return arrayViz(shown, { marks: { last: shown.length - 1 }, highlight: [shown.length - 1] });
  },
  brute: {
    name: 'Build the series term by term',
    idea: 'Follow the rule literally: start from term 1 = 1 and, for every position i from 2 to n, compute the next term as i + previous term + 1. The work grows with n.',
    watch: ['i', 'term'],
    listing: `function solve({ n }) {
  let term = 1;
  for (let i = 2; i <= n; i++) {
    term = i + term + 1;
  }
  return term;
}`,
    notes: [
      header,
      N(2, 'Starts term at 1, the first term of the series.', 'The rule only says how to get a term from the one before, so it needs a starting value.', 'term holds the most recent term; for n = 1 it is already the answer.', 'An array of all terms would work but keeps n values when one is enough.', 'Seeding a recurrence with its base case.'),
      N(3, 'Moves through positions 2, 3, …, n.', 'Each position adds one new term built from the previous one.', 'i starts at 2 because term 1 is already set; the loop runs n - 1 times.', 'Recursion term(i) = i + term(i - 1) + 1 does the same with n stack frames.', 'Unrolling a first-order recurrence with a loop.'),
      N(4, 'Builds term i from the previous term.', 'This is the series rule: position plus previous term plus one.', 'The right side uses the old term before it is overwritten.', 'Storing each term in a list would let you print the whole series.', 'Applying a recurrence step in place.'),
      N(6, 'Returns the n-th term.', 'After the loop, term holds the term at position n.', 'For n = 1 the loop never ran, so it returns 1.', 'Returning i would give the position, not the term.', 'The end of an iterative recurrence.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'The loop applies the rule n - 1 times and keeps only the latest term.' },
  },
  optimal: {
    name: 'Closed formula',
    idea: 'Each step from term i - 1 to term i adds i + 1, so term n = 1 + (3 + 4 + … + (n + 1)). That sum is a triangular number minus a little: term n = n(n + 1)/2 + (n - 1). Two multiplications instead of a loop.',
    watch: ['triangle', 'extra'],
    listing: `function solve({ n }) {
  const triangle = n * (n + 1) / 2;
  const extra = n - 1;
  return triangle + extra;
}`,
    notes: [
      header,
      N(2, 'Computes the triangular number 1 + 2 + … + n.', 'Unrolling the rule gives term n = 1 + Σ(i + 1) for i = 2..n, and the Σ i part is n(n + 1)/2 - 1.', 'n * (n + 1) is always even, so dividing by 2 gives a whole number.', 'Looping to add 1..n gives the same value in O(n).', 'Gauss\'s formula for the sum of the first n whole numbers.'),
      N(3, 'Counts the extra +1 that each of the n - 1 steps adds.', 'Each step adds one beyond its position; the starting 1 and the missing 1 from the triangle cancel, so n - 1 is all that is left.', 'A subtraction; it is 0 when n = 1.', 'Writing the whole formula on one line is shorter but hides where each part comes from.', 'Splitting a closed form into named, checkable parts.'),
      N(4, 'Returns the n-th term.', 'triangle + extra equals 1 + Σ(i + 1) for i = 2..n, which is the term the rule builds.', 'For n = 1 it gives 1 + 0 = 1, the first term.', 'Returning only the triangle would be off by n - 1.', 'Evaluating a closed form in constant time.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A fixed handful of arithmetic operations, whatever n is; no loop and no list.' },
  },
  teaching: {
    statement: 'A series starts with 1. For every later position i (2, 3, 4, …), the term at position i equals i plus the term before it plus 1. Given n, return the term at position n.',
    inputFormat: 'n: one whole number from 1 to 1000, the position wanted.',
    outputFormat: 'One whole number: the value of the series at position n.',
    intuition: 'Going from one term to the next adds the position plus one, so the n-th term is 1 plus the sum 3 + 4 + … + (n + 1). That is a run of consecutive numbers, and consecutive runs have a closed formula.',
    bruteForce: 'Start at 1 and apply the rule for i = 2..n, keeping only the latest term: O(n) time, O(1) space.',
    optimal: 'Use term n = n(n + 1)/2 + n - 1, read off from the sum of the steps: O(1) time and space.',
    edgeCases: ['n = 1 → 1: the loop never runs and the formula gives 1 + 0.', 'n = 2 → 2 + 1 + 1 = 4.', 'n = 1000 → 501,499, still far below 32-bit limits.'],
    mistakes: ['Starting the loop at i = 1, which applies the rule once too often.', 'Forgetting the extra +1 in the rule and returning the plain triangular-number series.', 'Dropping the n - 1 part of the formula, which is right only for n = 1.'],
    hints: ['Write down how much is added when you go from term i - 1 to term i.', 'Add those increases up from i = 2 to n: which famous sum is hiding inside?'],
    interview: 'Show the loop first, then unroll it on paper: the increases are 3, 4, …, n + 1. Summing them gives the closed form; check it on n = 1 and n = 2 before claiming it.',
  },
  examples: [
    { name: 'Fifth term', raw: { n: '5' }, why: 'Terms 1, 4, 8, 13, 19: the loop runs four times and the formula gives 15 + 4 = 19.' },
    { name: 'First term', raw: { n: '1' }, why: 'The smallest n: the loop never runs, and the formula gives 1 + 0.' },
    { name: 'Tenth term', raw: { n: '10' }, why: '55 + 9 = 64; long enough to see the terms grow faster and faster.' },
    { name: 'Largest n', raw: { n: '1000' }, why: 'The upper limit: the loop takes 999 passes, the formula still two multiplications.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.4 ? randInt(rand, 1, 12) : r < 0.85 ? randInt(rand, 1, 200) : randInt(rand, 1, 1000);
    return { n: S(n) };
  },
});
