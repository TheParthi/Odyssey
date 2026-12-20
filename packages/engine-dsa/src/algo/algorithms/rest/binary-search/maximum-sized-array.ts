import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly s: number;
}

const MAX_S = 10000;
/** Exact cube totals for n = 1..8: handy edge values for the generator. */
const EXACT = [0, 3, 45, 216, 840, 2205, 4851, 9408];

const header = solveNote(
  'returns the largest side n whose cube of values i * (j OR k) adds up to at most s',
  's',
  'A plain function keeps the idea visible; the table of totals is a simple array.',
  'Finding the biggest size that stays under a budget when the cost grows with the size.',
);

function cubeTotal(n: number): number {
  let t = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) t += i * (j | k);
  return t;
}

export const maximumSizedArray = problem<In, number>({
  id: 'maximum-sized-array',
  title: 'Maximum Sized Array',
  source: restCredit(853, 'Maximum Sized Array', [
    page('TakeUForward practice page: "Maximum Sized Array"', 'https://takeuforward.org/practice/dsa/maximum-sized-array'),
    doocs(3344, 'Maximum Sized Array'),
    leetcode('maximum-sized-array', 3344, 'Maximum Sized Array'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0853'],
  fields: [{ name: 's', label: 'Budget s', hint: 'A whole number from 0 to 10000: the most the cube may add up to.' }],
  limits: 's from 0 to 10,000, so n is at most 8. (The original allows s up to 10^15, where n reaches 1,196 and totals need 64-bit integers.)',
  parse(raw): Parsed<In> {
    const s = intValue(raw['s'], 's', 0, MAX_S);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    let n = 1;
    while (cubeTotal(n + 1) <= s) n++;
    return n;
  },
  format: (o) => S(o),
  pic(v, _input, line) {
    if (Array.isArray(v['orSum'])) {
      const sums = (v['orSum'] as unknown[]).filter((x): x is number => typeof x === 'number');
      const marks: Record<string, number> = {};
      if (line >= 18) {
        if (typeof v['lo'] === 'number' && v['lo'] < sums.length) marks['lo'] = v['lo'];
        if (typeof v['hi'] === 'number' && v['hi'] < sums.length) marks['hi'] = v['hi'];
        if (typeof v['mid'] === 'number' && line > 18 && v['mid'] < sums.length) marks['mid'] = v['mid'];
      } else if (typeof v['m'] === 'number' && v['m'] - 1 < sums.length) {
        marks['m - 1'] = v['m'] - 1;
      }
      return arrayViz(sums, { marks, highlight: Object.values(marks) });
    }
    const n = typeof v['n'] === 'number' ? v['n'] : 1;
    const marks: Record<string, number> = {};
    if (typeof v['j'] === 'number' && v['j'] < n) marks['j'] = v['j'];
    if (typeof v['k'] === 'number' && v['k'] < n) marks['k'] = v['k'];
    return arrayViz(Array.from({ length: n }, (_, i) => i), { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Grow n and total each cube from scratch',
    idea: 'Try n = 2, 3, … and add up the cube for each. The i factor only contributes 0 + 1 + … + (n - 1) = n(n - 1)/2, so the total is that times the sum of (j OR k) over all j, k below n; the brute still recounts that OR sum from scratch for every n.',
    watch: ['n', 'j', 'k', 'orTotal', 'total', 'best'],
    listing: `function solve({ s }) {
  let best = 1;
  let orTotal = 0;
  let total = 0;
  let j = 0;
  let k = 0;
  for (let n = 2; n <= 10; n++) {
    orTotal = 0;
    for (j = 0; j < n; j++) {
      for (k = 0; k < n; k++) {
        orTotal += j | k;
      }
    }
    total = n * (n - 1) / 2 * orTotal;
    if (total > s) {
      break;
    }
    best = n;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 1.', 'A 1 × 1 × 1 cube holds only A[0][0][0] = 0, which fits any budget, even s = 0.', 'best is the largest side known to fit.', 'Starting at 0 would wrongly report no cube for s = 0.', 'A safe starting answer for a growing search.'),
      N(3, 'Declares orTotal, the sum of (j OR k) for the current side.', 'Declared once so the step panel can show it on every step.', 'Reset to 0 for each side n.', 'A let inside the loop would hide it between passes.', 'Sharing an accumulator across passes.'),
      N(4, 'Declares total, the whole cube\'s sum for the current side.', 'Declared once so the step panel can show it on every step.', 'Set after the OR sum is complete.', 'Computing it inside the if would hide the value.', 'Keeping a derived value visible.'),
      N(5, 'Declares the middle index j.', 'Declared once so every step can show it.', 'Reused by every pass over the square.', 'A let in the for header would also work.', 'Sharing a loop counter across passes.'),
      N(6, 'Declares the last index k.', 'Declared once so every step can show it.', 'Reused by every pass over the square.', 'A let in the for header would also work.', 'Sharing a loop counter across passes.'),
      N(7, 'Tries side length n, from 2 upward.', 'Totals only grow with n, so the first n that overflows ends the search.', 'n climbs by one; the budget limit stops it by n = 9 at the latest.', 'Binary search over n needs a quick total for any n, which the optimal version builds.', 'A linear scan over candidate sizes.'),
      N(8, 'Resets the OR sum for this n.', 'Each side length has its own sum of (j OR k).', 'orTotal goes back to 0.', 'Reusing the previous n\'s sum and adding only the new row and column is the optimal idea.', 'Starting a fresh sum per candidate.'),
      N(9, 'Picks the middle index j.', 'Every (j, k) pair appears in the cube once per i.', 'j runs from 0 to n - 1.', 'Looping over i as well would triple the work for the same answer.', 'The outer loop over a square of pairs.'),
      N(10, 'Picks the last index k.', 'Together with j it names one cell of every i-slice.', 'k runs from 0 to n - 1.', 'Using symmetry (j OR k = k OR j) could halve the pairs.', 'The inner loop over a square of pairs.'),
      N(11, 'Adds j OR k to the OR sum.', 'This is the cell\'s value before multiplying by i.', 'The | operator sets each bit present in j or in k.', 'Using + instead of | would compute a different cube.', 'Accumulating a bitwise quantity.'),
      N(14, 'Computes the whole cube\'s total.', 'Every i-slice has the same OR sum, scaled by i, and 0 + 1 + … + (n - 1) = n(n - 1)/2.', 'Multiplies the triangle number by orTotal.', 'Summing i * (j | k) over a third loop gives the same total, n times slower.', 'Factoring a sum over independent indices.'),
      N(15, 'Checks whether this cube goes over the budget.', 'Totals grow with n, so the first overflow means no larger n fits either.', 'Compares total with s.', 'Using >= would reject a cube that fits exactly.', 'Stopping a monotone scan.'),
      N(16, 'Stops trying larger sides.', 'Every larger cube is even bigger.', 'break leaves the loop with best unchanged.', 'Continuing would waste time and could not change the answer.', 'Leaving a scan at the first failure.'),
      N(18, 'Records n as the largest side that fits so far.', 'Its total is within the budget.', 'A plain assignment.', 'Returning n - 1 at the break would also work.', 'Keeping the last success of a scan.'),
      N(20, 'Returns best, the largest side that fits.', 'The scan stopped at the first side that did not fit.', 'Leaves solve with best.', 'Nothing else needs computing.', 'The end of a linear search on the answer.'),
    ],
    complexity: { time: 'O(L³)', space: 'O(1)', reason: 'For each side n up to L (the answer + 1) the OR sum is recounted over n² pairs, about L³/3 steps in all; only counters are stored.' },
  },
  optimal: {
    name: 'Build all OR sums once, then binary search n',
    idea: 'Going from side m - 1 to side m adds one new row and column whose index is m - 1, so each OR sum is the previous one plus O(m) work. With that table, the total for any n is n(n - 1)/2 · orSum[n], and a binary search finds the largest n within s.',
    watch: ['m', 'x', 'add', 'orSum', 'lo', 'hi', 'mid', 'total'],
    listing: `function solve({ s }) {
  const top = 10;
  const orSum = [0];
  let m = 1;
  let x = 0;
  let add = 0;
  let lo = 1;
  let hi = top;
  let mid = 0;
  let total = 0;
  for (m = 1; m <= top; m++) {
    add = m - 1;
    for (x = 0; x < m - 1; x++) {
      add += 2 * ((m - 1) | x);
    }
    orSum.push(orSum[m - 1] + add);
  }
  while (lo < hi) {
    mid = Math.floor((lo + hi + 1) / 2);
    total = mid * (mid - 1) / 2 * orSum[mid];
    if (total <= s) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Sets top, the largest side the table covers.', 'With s at most 10,000 the answer is at most 8, so 10 is a safe ceiling.', 'A constant; for s up to 10^15 the same code would use 1,197 (the answer is at most 1,196).', 'Growing the table until it passes s avoids choosing a ceiling, at the cost of a less clean search.', 'Fixing the search range of a search on answers.'),
      N(3, 'Starts the table with orSum[0] = 0.', 'An empty square has no cells.', 'orSum[m] will hold the sum of (j OR k) over all j, k below m.', 'Filling a 2D table of OR values would use O(top²) memory for nothing.', 'A prefix-style table built row by row.'),
      N(4, 'Declares m, the side whose table entry is being built.', 'Declared once so the step panel can show it on every step.', 'The table loop sets it from 1 to top.', 'A let in the for header would also work.', 'Sharing a loop counter with the panel.'),
      N(5, 'Declares x, the older index paired with the new one.', 'Declared once so every step can show it.', 'Reused by every pass of the inner loop.', 'A let in the for header would also work.', 'Sharing a loop counter with the panel.'),
      N(6, 'Declares add, what the new row and column bring.', 'Declared once so every step can show it.', 'Reset for each side m.', 'A let inside the loop would hide it between passes.', 'An accumulator reused per pass.'),
      N(7, 'Sets lo to 1, a side that always fits.', 'A 1 × 1 × 1 cube totals 0.', 'lo is the largest side known to fit.', 'Starting at 0 would add a value that is never the answer.', 'The safe end of a search for the last success.'),
      N(8, 'Sets hi to top, the largest n tried.', 'The answer is at most top.', 'hi is the largest side still possible.', 'An exclusive hi works with different update rules.', 'The other end of the search range.'),
      N(9, 'Declares mid, the probed side.', 'Declared once so every step can show it.', 'Set on each pass of the search.', 'A const inside the loop would hide it between passes.', 'The probe of a binary search.'),
      N(10, 'Declares total, the cube sum for side mid.', 'Declared once so every step can show it.', 'Set on each pass of the search.', 'Computing it inside the if would hide the value.', 'Keeping a derived value visible.'),
      N(11, 'Builds the entry for side m.', 'Each new side adds one row and one column, index m - 1.', 'm runs from 1 to top.', 'Recomputing each orSum from scratch is the brute force.', 'Extending a table incrementally.'),
      N(12, 'Starts add with the corner cell (m - 1) OR (m - 1).', 'A number OR itself is itself, so the new corner adds m - 1.', 'add will collect everything the new row and column bring.', 'Folding the corner into the loop would need x to reach m - 1 and be counted once.', 'Handling the diagonal of a symmetric update.'),
      N(13, 'Walks the older indices x below m - 1.', 'Each pairs with the new index in both the new row and the new column.', 'x runs from 0 to m - 2.', 'Looping over the full row and column separately doubles the loop for the same sum.', 'Updating a symmetric square.'),
      N(14, 'Adds (m - 1) OR x twice.', 'The cell appears once in the new row and once in the new column.', 'The | operator, doubled.', 'Adding it once would undercount by half.', 'Using symmetry to halve a loop.'),
      N(16, 'Stores orSum[m].', 'It is the previous square\'s sum plus the new row and column.', 'push appends at index m.', 'Keeping only the latest sum would block the binary search, which needs any n.', 'Building a lookup table.'),
      N(18, 'Searches while more than one side is possible.', 'When lo meets hi, that side is the answer.', 'Each pass halves the range.', 'A linear scan from 1 costs O(L) total checks.', 'A "last value that works" binary search.'),
      N(19, 'Probes the middle side, mid, rounding up.', 'Rounding up guarantees progress when lo + 1 = hi and mid fits.', 'Floor of (lo + hi + 1) / 2.', 'Rounding down would loop forever on lo = mid.', 'The probe of an upper-bound search.'),
      N(20, 'Computes the cube total for side mid.', 'The i factor adds up to mid(mid - 1)/2 and multiplies the OR sum.', 'One multiplication using the table.', 'Summing the cube directly costs O(mid³).', 'Answering a query from a precomputed table.'),
      N(21, 'Checks whether side mid fits the budget.', 'The result decides which half to keep.', 'Compares total with s, equality allowed.', 'Using < s would reject an exact fit.', 'The test in a search over a yes/no condition.'),
      N(22, 'Moves lo up to mid.', 'mid fits, so the answer is mid or larger.', 'lo = mid keeps mid in play.', 'lo = mid + 1 could skip the answer.', 'Shrinking from the left in a last-success search.'),
      N(24, 'Moves hi below mid.', 'mid is too big, and so is every larger side.', 'hi drops to mid - 1, discarding mid and above.', 'hi = mid would loop forever.', 'Shrinking from the right.'),
      N(27, 'Returns lo, the largest side that fits.', 'The range has narrowed to one side.', 'lo equals hi here.', 'Returning hi gives the same value.', 'The end of a last-success binary search.'),
    ],
    complexity: { time: 'O(L² + log L)', space: 'O(L)', reason: 'The table costs O(m) per side, O(L²) in all for L = the largest side considered; the search adds about log L probes. The table holds L + 1 numbers.' },
  },
  teaching: {
    statement: 'For a side length n, picture an n × n × n block of numbers where the cell at (i, j, k), each index from 0 to n - 1, holds i multiplied by (j OR k), with OR the bitwise or. Given a budget s, return the largest n whose block adds up to at most s. A side of 1 always fits, since its only cell is 0.',
    inputFormat: 's: one whole number, 0 or more (the budget).',
    outputFormat: 'One whole number: the largest side length n whose block total is at most s.',
    intuition: 'The i in each cell does not depend on j or k, so the block total splits into (0 + 1 + … + (n - 1)) times the sum of (j OR k) over the square. Totals grow with n, so the answer is the last n that fits; a table of OR sums built one row at a time makes any n quick to check, and a binary search finds the last one.',
    bruteForce: 'Try n = 2, 3, … and recount the OR sum over all n² pairs each time until the total passes s: O(L³) for answer L.',
    optimal: 'Build orSum[m] for every m by adding the new row and column (O(m) each), then binary search the largest n with n(n - 1)/2 · orSum[n] ≤ s: O(L² + log L) time, O(L) memory.',
    edgeCases: ['s = 0 → the answer is 1, because the 1-sided block totals 0.', 'A budget equal to a block total exactly (3, 45, 216, …) → that side fits.', 'Large budgets in the original (up to 10^15) push totals past 32 bits, so other languages need 64-bit integers.'],
    mistakes: ['Answering 0 for small budgets instead of 1.', 'Forgetting to double the off-diagonal cells when adding a new row and column.', 'Rounding mid down in a "last success" search, which can loop forever.'],
    hints: ['Can the i factor be pulled out of the sum?', 'How much does the sum of (j OR k) change when the square grows by one row and one column?', 'Does a bigger n ever have a smaller total?'],
    interview: 'Show the factorisation into a triangle number times an OR sum first; then the incremental table and the binary search. Mention 64-bit totals and that the table can be precomputed once for many queries.',
  },
  examples: [
    { name: 'Small budget', raw: { s: '2' }, why: 'Side 2 already totals 3, so only side 1 fits; the search keeps moving hi down.' },
    { name: 'Exact fit', raw: { s: '45' }, why: 'Side 3 totals exactly 45, which is allowed; side 4 needs 216.' },
    { name: 'Between two totals', raw: { s: '500' }, why: 'Side 4 (216) fits and side 5 (840) does not; the search moves both ends.' },
    { name: 'Largest budget here', raw: { s: '10000' }, why: 'Side 8 totals 9,408 and side 9 totals 19,008, so the answer is 8.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.3) return { s: S(EXACT[randInt(rand, 0, EXACT.length - 1)] ?? 0) };
    if (r < 0.6) return { s: S(randInt(rand, 0, 60)) };
    return { s: S(randInt(rand, 0, MAX_S)) };
  },
});
