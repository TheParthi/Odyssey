import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly grid: number[][];
}

const TITLE = 'Minimum Bitwise OR';
const MAX_R = 4;
const MAX_C = 4;
const MAX_CELLS = 12;
const MAX_V = 255;

const header = solveNote(
  'returns the smallest OR that can be made by taking exactly one number from every row of the grid',
  'grid',
  'A plain function is enough: the answer is one number built from local values.',
  'Picking one option per group so that the combined set of feature flags stays as small as possible.',
);

const widthOf = (grid: number[][]): number => Math.max(1, Math.ceil(Math.log2(Math.max(...grid.flat()) + 1)));

/** Brute force: the grid with the cell being tried. Bit greedy: the answer, the trial mask and the value tested. */
function picture(v: Vars, input: In): Viz {
  if (typeof v['trial'] === 'number' || typeof v['bits'] === 'number') {
    const rows: Array<{ label: string; value: number }> = [];
    if (typeof v['ans'] === 'number') rows.push({ label: 'ans', value: v['ans'] });
    if (typeof v['trial'] === 'number') rows.push({ label: 'trial', value: v['trial'] });
    if (typeof v['x'] === 'number') rows.push({ label: 'x', value: v['x'] });
    return { kind: 'bits', width: widthOf(input.grid), rows, hot: rows.length === 0 ? null : rows.length - 1 };
  }
  const r = v['r'];
  const j = v['j'];
  const cur: readonly [number, number] | null = typeof r === 'number' && typeof j === 'number' && r < input.grid.length && j < (input.grid[r]?.length ?? 0) ? [r, j] : null;
  const tones = input.grid.map((row, a) => row.map((_, b): 'plain' | 'on' => (cur !== null && cur[0] === a && cur[1] === b ? 'on' : 'plain')));
  return gridViz(input.grid.map((row) => row.map((x) => S(x))), { tones, current: cur });
}

export const minimumBitwiseOr = problem<In, number>({
  id: 'minimum-bitwise-or',
  title: TITLE,
  source: restCredit(1316, TITLE, [tufPage('minimum-bitwise-or', TITLE)]),
  family: 'bits',
  catalogueIds: ['t1316'],
  fields: [{ name: 'grid', label: 'grid', hint: `One row per line, numbers 1 to ${S(MAX_V)} separated by commas. Up to ${S(MAX_R)} rows of up to ${S(MAX_C)} numbers, at most ${S(MAX_CELLS)} cells, every row the same length.` }],
  limits: `1–${S(MAX_R)} rows, 1–${S(MAX_C)} columns, at most ${S(MAX_CELLS)} cells, each value 1–${S(MAX_V)}. (The original allows up to 10^5 cells with values up to 10^5; a small grid keeps every choice visible.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['grid'] ?? '').split(/[\n;]/).map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('grid', 'Enter at least one row of numbers.');
    if (lines.length > MAX_R) return err('grid', `${S(lines.length)} rows is over the limit of ${S(MAX_R)}.`);
    const grid: number[][] = [];
    for (const [i, line] of lines.entries()) {
      const row = intList(line, 'grid', { min: 1, max: MAX_C, lo: 1, hi: MAX_V });
      if (!row.ok) return err('grid', `Row ${S(i + 1)}: ${row.errors[0]?.message ?? 'not a list of numbers.'}`);
      if (grid.length > 0 && row.input.length !== grid[0]?.length) return err('grid', `Row ${S(i + 1)} has ${S(row.input.length)} numbers; row 1 has ${S(grid[0]?.length ?? 0)}. Every row must be the same length.`);
      grid.push(row.input);
    }
    if (grid.length * (grid[0]?.length ?? 0) > MAX_CELLS) return err('grid', `${S(grid.length * (grid[0]?.length ?? 0))} cells is over the limit of ${S(MAX_CELLS)}.`);
    return { ok: true, input: { grid } };
  },
  oracle({ grid }) {
    for (let v = 0; ; v++) {
      if (grid.every((row) => row.some((x) => (x & ~v) === 0))) return v;
    }
  },
  format: (o) => S(o),
  pic: (v, input) => picture(v, input),
  brute: {
    name: 'Try every choice of one number per row',
    idea: 'Walk the rows in order, branching on each number of the current row and carrying the OR so far; at the end of every full choice keep the smallest OR. With n numbers in each of m rows that is n^m choices.',
    watch: ['best', 'r', 'acc', 'j'],
    listing: `function solve({ grid }) {
  let best = Infinity;
  function pick(r, acc) {
    if (r === grid.length) {
      best = Math.min(best, acc);
      return;
    }
    for (let j = 0; j < grid[r].length; j++) {
      pick(r + 1, acc | grid[r][j]);
    }
  }
  pick(0, 0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best OR at Infinity.', 'Any real choice gives a finite OR, so the first full choice replaces it.', 'Infinity is larger than every number.', 'Starting at the OR of the row minimums would also be safe but needs its own loop.', 'Running minimum with a sentinel value.'),
      N(3, 'Chooses a number for row r; acc is the OR of the numbers chosen above it.', 'Each call settles one row, so the depth of the recursion equals the number of rows.', 'r is the row index, acc the OR of rows 0 to r - 1.', 'Building nested loops by hand only works for a fixed number of rows.', 'Recursive enumeration of one choice per group.'),
      N(4, 'Checks whether every row has a chosen number.', 'Then acc is the OR of one complete choice.', 'r equal to grid.length means rows 0 to m - 1 are all settled.', 'Checking r === grid.length - 1 would stop one row too early.', 'The base case of a choice-per-level search.'),
      N(5, 'Keeps the smaller of best and this choice\'s OR.', 'The answer is the smallest OR over all complete choices.', 'Math.min compares the two numbers.', 'An if (acc < best) best = acc does the same.', 'Updating a running minimum.'),
      N(6, 'Goes back to try another number in the previous row.', 'This complete choice has been scored.', 'A bare return ends the call; the caller\'s loop continues.', 'Returning acc and taking the minimum in the caller would also work.', 'Backtracking from a leaf.'),
      N(8, 'Tries each number j of row r.', 'Any number in the row may be the one that leads to the smallest OR.', 'j walks every column of the current row.', 'Picking only the smallest number of each row is wrong: small values can bring new bits.', 'The choice loop of an exhaustive search.'),
      N(9, 'Moves to the next row with grid[r][j] added to the OR.', 'OR only ever adds bits, so acc carries everything chosen so far.', 'acc | grid[r][j] sets the bits of the chosen number.', 'Keeping a list of chosen numbers and ORing at the leaf repeats work.', 'Passing an accumulated value down a recursion.'),
      N(12, 'Starts with row 0 and an empty OR.', 'Nothing is chosen yet, and 0 has no bits set.', 'acc = 0 is the identity for OR.', 'Starting acc at 1 would add a bit that may not belong.', 'Launching a recursive search.'),
      N(13, 'Returns the smallest OR found.', 'Every complete choice has been scored.', 'best holds the minimum over all of them.', 'Returning the chosen numbers would need them tracked at the leaves.', 'Answering after an exhaustive search.'),
    ],
    complexity: { time: 'O(n^m)', space: 'O(m)', reason: 'Every one of the n^m choices (n numbers per row, m rows) is reached; the recursion is m calls deep.' },
  },
  optimal: {
    name: 'Clear bits from the top while every row can still cope',
    idea: 'Start with every bit allowed. From the highest bit down, try forbidding it: if every row still has a number that uses only the allowed bits, keep it forbidden. A high bit is worth more than all lower bits together, so this greedy order is safe.',
    watch: ['maxVal', 'bits', 'ans', 'b', 'trial', 'allRows', 'row', 'rowOk', 'x'],
    listing: `function solve({ grid }) {
  const maxVal = Math.max(...grid.flat());
  let bits = 0;
  while (2 ** bits <= maxVal) {
    bits++;
  }
  let ans = 2 ** bits - 1;
  for (let b = bits - 1; b >= 0; b--) {
    const trial = ans & ~(1 << b);
    let allRows = true;
    for (const row of grid) {
      let rowOk = false;
      for (const x of row) {
        if ((x | trial) === trial) {
          rowOk = true;
        }
      }
      if (!rowOk) {
        allRows = false;
      }
    }
    if (allRows) {
      ans = trial;
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Finds the largest number in the grid.', 'No answer can use a bit above the highest bit of this value.', 'grid.flat() lists every cell; Math.max picks the largest.', 'Using a fixed 17-bit width (enough for 10^5) works too but tries more bits.', 'Bounding how many bits a bit-by-bit search needs.'),
      N(3, 'Starts the bit count at zero.', 'The loop below grows it until it covers maxVal.', 'bits will end as the number of binary digits of maxVal.', 'Math.clz32 could find it in one call, but less readably.', 'Measuring the width of a number in bits.'),
      N(4, 'Keeps going while 2^bits is not above maxVal.', 'Once 2^bits > maxVal, bits binary digits are enough.', 'Compares a power of two with the largest value.', 'Using < instead of <= would miss the top bit of exact powers of two.', 'Finding the bit length of a number.'),
      N(5, 'Adds one more bit to the width.', 'maxVal still needs at least one more binary digit.', 'bits++ grows the width by one.', 'Shifting maxVal right until zero counts the same thing.', 'Counting binary digits.'),
      N(7, 'Starts the answer with every bit allowed.', 'With all bits allowed, any choice fits, so this is a safe upper bound.', '2^bits - 1 is a run of bits ones, for example 15 for four bits.', 'Starting from the OR of the row minimums is also an upper bound but harder to shrink cleanly.', 'Greedy bit search that clears bits from a full mask.'),
      N(8, 'Visits each bit from the highest to the lowest.', 'Clearing a high bit saves more than clearing every lower bit together.', 'b runs from bits - 1 down to 0.', 'Going from low to high could keep a small bit off at the price of a big one.', 'Greedy decisions on bits, most significant first.'),
      N(9, 'Builds the allowed bits with bit b also turned off.', 'This is the candidate answer if every row can avoid bit b.', 'ans & ~(1 << b) clears bit b and keeps the rest.', 'Subtracting 2^b works only when the bit is set, which needs an extra check.', 'Trying to clear one bit of a mask.'),
      N(10, 'Assumes every row can manage until shown otherwise.', 'The candidate is accepted only if no row fails.', 'A flag that a failing row turns false.', 'grid.every with a callback does the same in one line but hides the steps.', 'Checking that a condition holds for every group.'),
      N(11, 'Visits each row of the grid.', 'Every row must supply one number that fits the candidate.', 'for...of gives the row arrays in order.', 'An index loop works too but the index is never needed.', 'Iterating over groups.'),
      N(12, 'Assumes this row has no fitting number yet.', 'A row passes only if at least one of its numbers fits.', 'A flag that a fitting number turns true.', 'row.some with a callback is the one-line version.', 'Checking that some item in a group passes.'),
      N(13, 'Visits each number in the row.', 'Any one of them may use only allowed bits.', 'for...of walks the numbers of the row.', 'Breaking out after the first fit would save a little work.', 'Scanning a group for a match.'),
      N(14, 'Checks whether x uses only bits that are still allowed.', 'Choosing such an x adds no forbidden bit to the OR.', 'x | trial equals trial exactly when x has no bit outside trial.', 'Testing (x & ~trial) === 0 is the same check written another way.', 'Testing that one bit set is a subset of another.'),
      N(15, 'Marks the row as able to fit the candidate.', 'One fitting number is enough for this row.', 'Sets the row flag to true.', 'Counting fitting numbers would answer a question nobody asked.', 'Recording that a group has a match.'),
      N(18, 'Checks whether the row found no fitting number.', 'A single row without a fit makes the candidate impossible.', 'Tests the row flag after scanning the row.', 'Returning early from a helper would stop sooner.', 'Folding per-group results into an overall answer.'),
      N(19, 'Marks the candidate as impossible.', 'This row would be forced to bring a forbidden bit into the OR.', 'Sets the overall flag to false.', 'Breaking out of the row loop here would skip the remaining rows.', 'Recording a failure in an all-groups check.'),
      N(22, 'Checks whether every row could fit the candidate.', 'Only then can bit b stay off in the final answer.', 'Reads the overall flag.', 'Comparing a count of passing rows with grid.length works too.', 'Accepting or rejecting a greedy step.'),
      N(23, 'Keeps bit b turned off.', 'A choice exists whose OR avoids bit b and all earlier cleared bits.', 'ans becomes the candidate mask.', 'Recording only b and rebuilding the mask later adds work.', 'Committing a greedy decision.'),
      N(26, 'Returns the smallest reachable OR.', 'Every bit was cleared whenever that stayed possible, highest bits first.', 'ans is the allowed-bit mask, which is exactly the minimum OR.', 'Returning the OR of an actual choice would need the chosen numbers tracked.', 'Answering a bit-by-bit greedy search.'),
    ],
    complexity: { time: 'O(m·n·log V)', space: 'O(1)', reason: 'For each of the log V bits every one of the m·n cells is tested once; only a few numbers are stored (grid.flat() makes one temporary copy).' },
  },
  teaching: {
    statement: 'You get a grid of positive whole numbers. Take exactly one number from every row and combine the numbers with bitwise OR. Return the smallest OR you can get.',
    inputFormat: 'grid: rows of positive whole numbers, all rows the same length.',
    outputFormat: 'One number: the smallest possible OR of one number per row.',
    intuition: 'In binary, a high bit is worth more than all the lower bits put together. So first make sure the highest bit is avoided if at all possible, then the next one, and so on. A bit can be avoided only if every row still has some number using only the bits that are still allowed.',
    bruteForce: 'Try every way of picking one number per row and take the smallest OR: n^m choices for m rows of n numbers.',
    optimal: 'Start with all bits allowed and, from the highest bit down, forbid a bit whenever every row still has a number inside the allowed bits: O(m·n·log V).',
    edgeCases: ['A single row → the answer is the smallest number in that row.', 'A single cell → that number is the answer.', 'Picking the smallest number of each row can be wrong: their bits may not overlap, while larger numbers that share bits give a smaller OR.', 'Equal numbers in every row → the answer is that number.'],
    mistakes: ['Taking the minimum of each row and ORing them.', 'Deciding bits from the lowest up, which can keep a small bit off at the cost of a big one.', 'Testing x & trial instead of checking that x has no bit outside trial.'],
    hints: ['Is it better to avoid bit 3 or to avoid bits 0, 1 and 2 together?', 'If bit b must stay off, which numbers in a row are still usable?'],
    interview: 'Show why the row minimums fail with a small example, then explain the high-to-low bit greedy and its subset test (x | mask) === mask. Mention the cost: one pass over the grid per bit.',
  },
  examples: [
    { name: 'Row minimums are not best', raw: { grid: '2, 5\n4, 5\n1, 5' }, why: 'The minimums 2, 4, 1 give 7, but taking 5 from every row gives 5, the answer.' },
    { name: 'Two by two', raw: { grid: '10, 6\n3, 12' }, why: '6 | 3 = 7 beats 10 | 3 = 11 and both choices with 12 (14).' },
    { name: 'Single row', raw: { grid: '12, 7, 9' }, why: 'One row means one number, so the smallest number, 7, is the answer.' },
    { name: 'Single cell', raw: { grid: '6' }, why: 'The smallest grid: the only choice is 6.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX_R);
    const n = randInt(rand, 1, Math.min(MAX_C, Math.floor(MAX_CELLS / m)));
    const hi = rand() < 0.5 ? 15 : MAX_V;
    const rows: string[] = [];
    for (let i = 0; i < m; i++) rows.push(Array.from({ length: n }, (): number => randInt(rand, 1, hi)).join(', '));
    return { grid: rows.join('\n') };
  },
});
