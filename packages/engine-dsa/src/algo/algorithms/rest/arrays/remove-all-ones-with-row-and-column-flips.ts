import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { N, S, doocs, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const MAX_SIDE = 4;

const header = solveNote(
  'returns true when flipping whole rows and whole columns can turn every cell of the grid into 0',
  'grid, a list of rows of 0s and 1s',
  'A plain function fits: the grid is only read and a yes or no comes back.',
  'Puzzles where a move toggles a whole line: lights-out style boards, parity checks on matrices.',
);

/** The grid (with the column flips of the current mask applied, when there is one) and the cell being compared. */
function flipPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const g = input.grid;
  const m = g.length;
  const n = g[0]?.length ?? 0;
  const mask = typeof v['mask'] === 'number' && v['mask'] < 1 << n ? v['mask'] : 0;
  const r = typeof v['r'] === 'number' && v['r'] < m ? v['r'] : null;
  const c = typeof v['c'] === 'number' && v['c'] < n ? v['c'] : null;
  const val = (i: number, j: number): number => (g[i]?.[j] ?? 0) ^ ((mask >> j) & 1);
  const cells = g.map((row, i) => row.map((_, j) => S(val(i, j))));
  const tones = g.map((row, i) => row.map((_, j) => (i === r ? ('on' as const) : val(i, j) === 1 ? ('plain' as const) : ('off' as const))));
  return gridViz(cells, { tones, current: r !== null && c !== null ? [r, c] : null, depsLabel: 'row being checked' });
}

export const removeAllOnesWithRowAndColumnFlips = problem<In, boolean>({
  id: 'remove-all-ones-with-row-and-column-flips',
  title: 'Remove All Ones With Row and Column Flips',
  source: restCredit(666, 'Remove All Ones With Row and Column Flips', [
    tufPage('remove-all-ones-with-row-and-column-flips', 'Remove All Ones With Row and Column Flips'),
    doocs(2128, 'Remove All Ones With Row and Column Flips'),
    leetcode('remove-all-ones-with-row-and-column-flips', 2128, 'Remove All Ones With Row and Column Flips'),
  ]),
  family: 'array',
  catalogueIds: ['t0666'],
  fields: [{ name: 'grid', label: 'Grid', hint: 'One row per line, made of 0s and 1s, e.g. "010" then "101". 1 to 4 rows and 1 to 4 columns, all rows the same width.', multiline: true }],
  limits: '1–4 rows and 1–4 columns of 0s and 1s. (The original allows 300 × 300; four columns keep the brute force\'s 16 column-flip choices readable.)',
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['grid'], 'grid', MAX_SIDE, MAX_SIDE);
    if (!g.ok) return g;
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const shapes = new Set(grid.map((row) => row.map((x) => x ^ (row[0] ?? 0)).join('')));
    return shapes.size <= 1;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: flipPic,
  brute: {
    name: 'Try every set of column flips',
    idea: 'Flipping a line twice undoes it, so each column is either flipped once or not at all: 2^n choices. For each choice, every row must end up all 0s or all 1s, because a row of all 1s can then be flipped away. Try every choice of columns.',
    watch: ['m', 'n', 'mask', 'good', 'r', 'first', 'c'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  for (let mask = 0; mask < (1 << n); mask++) {
    let good = true;
    for (let r = 0; r < m && good; r++) {
      const first = grid[r][0] ^ (mask & 1);
      for (let c = 1; c < n; c++) {
        if ((grid[r][c] ^ ((mask >> c) & 1)) !== first) {
          good = false;
        }
      }
    }
    if (good) {
      return true;
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'The row loop needs to know where the grid ends.', 'grid.length is the count of row arrays.', 'Reading grid.length in the loop test works but says less.', 'Naming the sizes of a matrix before looping over it.'),
      N(3, 'Reads the number of columns, n.', 'The number of column-flip choices is 2 to the power n.', 'Every row has the same width, so row 0 gives it.', 'Checking every row\'s width belongs to input parsing.', 'Naming the sizes of a matrix before looping over it.'),
      N(4, 'Tries every set of flipped columns, written as a bitmask.', 'Each column is flipped once or never, so n bits describe one choice.', 'mask counts from 0 to 2^n - 1; bit c set means column c is flipped.', 'A recursive search over columns lists the same choices with more code.', 'Enumerating every subset of a small set.'),
      N(5, 'Assumes this choice works until a row proves otherwise.', 'The rows are checked next, and any bad row ends the hope.', 'A flag that only ever turns from true to false.', 'A helper function returning early would avoid the flag.', 'Checking that every item passes a test.'),
      N(6, 'Visits the rows while the choice still looks good.', 'Once one row fails, the other rows need not be checked.', 'r runs from 0 to m - 1, stopping early when good is false.', 'A break after setting good = false would stop the loop as well.', 'An all-items check that stops at the first failure.'),
      N(7, 'Works out this row\'s first cell after the column flips, first.', 'The whole row must match this cell to be all 0s or all 1s.', 'XOR with bit 0 of the mask flips the cell when column 0 is flipped.', 'Building a flipped copy of the row first takes extra memory.', 'Applying a toggle with XOR.'),
      N(8, 'Walks the rest of the row, c.', 'Every other cell must equal the first one after flipping.', 'c runs from 1 to n - 1; column 0 was read already.', 'Comparing neighbours instead of the first cell works the same.', 'Checking that a sequence is constant.'),
      N(9, 'Checks whether this cell, after its column flip, differs from the first.', 'A row with both 0s and 1s cannot be cleared by flipping the row.', '(mask >> c) & 1 is the flip bit of column c; XOR applies it.', 'Building the flipped value in a variable first takes another line.', 'Reading one bit of a mask.'),
      N(10, 'Marks this choice of column flips as failed.', 'This row would keep a mix of 0s and 1s whatever the row flip.', 'good becomes false and the row loop ends at its next test.', 'Returning from a helper would skip the remaining cells too.', 'Recording a failure in an all-items check.'),
      N(14, 'Checks whether every row became uniform.', 'Then flipping the rows of 1s clears the grid.', 'good is still true only if no row failed.', 'Counting failed rows and testing for zero is equal but longer.', 'Deciding after an all-items check.'),
      N(15, 'Answers true: this set of column flips works.', 'Each row is now all 0s or all 1s, and the 1-rows can be flipped.', 'Returns as soon as one working choice is found.', 'Collecting all working choices would answer a different question.', 'Stopping a search at the first success.'),
      N(18, 'Answers false: no set of column flips works.', 'Every one of the 2^n choices left some row mixed.', 'Reached only after the mask loop ends without returning.', 'A flag set inside the loop would do the same less directly.', 'The end of a failed exhaustive search.'),
    ],
    complexity: { time: 'O(2^n·m·n)', space: 'O(1)', reason: 'There are 2^n sets of column flips and each is checked against all m·n cells; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Every row must equal the top row or its opposite',
    idea: 'The column flips that clear the top row are forced: flip exactly the columns where the top row has a 1. After that, another row is clearable only if it is all equal, which means it matched the top row everywhere or differed from it everywhere. So compare each row with the top row.',
    watch: ['top', 'r', 'same', 'c'],
    listing: `function solve({ grid }) {
  const top = grid[0];
  for (let r = 1; r < grid.length; r++) {
    const same = grid[r][0] === top[0];
    for (let c = 1; c < top.length; c++) {
      if ((grid[r][c] === top[c]) !== same) {
        return false;
      }
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Names the top row, top.', 'Every other row is compared with it.', 'A reference to grid[0], not a copy.', 'Any fixed row would do; the top one is simplest to pick.', 'Choosing a reference item to compare the rest against.'),
      N(3, 'Visits every row below the top, r.', 'Each must be equal to the top row or its exact opposite.', 'r runs from 1 to the last row; row 0 is the reference.', 'Storing each row\'s normalized string in a Set works too, with more memory.', 'Checking all items against a reference.'),
      N(4, 'Records whether this row starts like the top row, same.', 'Column 0 decides whether the row must match the top row or be its opposite.', 'true means "match everywhere", false means "differ everywhere".', 'XOR of the two first cells holds the same information as a number.', 'Fixing a relationship from the first element.'),
      N(5, 'Walks along the rest of the row, c.', 'Every column must keep the relationship found in column 0.', 'c runs from 1 to the width minus one.', 'Starting at 0 also works but repeats a comparison already made.', 'A pass along a row.'),
      N(6, 'Checks whether this column breaks the relationship.', 'If the row matches the top row in one column but not another, it cannot be cleared.', 'Compares "these two cells are equal" with same.', 'XOR-ing each cell with its row\'s first cell and comparing rows is an equal test.', 'Detecting the first mismatch in a pattern.'),
      N(7, 'Answers false at the first broken column.', 'After the forced column flips, this row keeps both 0s and 1s.', 'Returns at once; the rest of the grid cannot change that.', 'Setting a flag and finishing the scan would only waste time.', 'Stopping early when a rule is broken.'),
      N(11, 'Answers true: every row matched the top row or its opposite.', 'Flip the columns with a 1 on top, then flip the rows that became all 1s.', 'Reached only when no row broke the rule.', 'Returning the list of flips would answer how, not whether.', 'The end of a successful all-items check.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(1)', reason: 'Each cell is compared once with the top row\'s cell in its column; only a row reference and a flag are kept.' },
  },
  teaching: {
    statement: 'You have a grid of 0s and 1s. In one move you may flip a whole row or a whole column, turning every 0 in it into 1 and every 1 into 0. You may make as many moves as you like. Decide whether the grid can be made all 0s.',
    inputFormat: 'grid: rows of 0s and 1s, all of the same width.',
    outputFormat: 'true if the grid can be cleared, otherwise false.',
    intuition: 'The order of flips does not matter and flipping a line twice cancels, so each row and column is flipped once or not at all. Clearing the top row forces the column flips. Every other row then has to be all 0s or all 1s, which means it was equal to the top row or its exact opposite.',
    bruteForce: 'Try all 2^n sets of column flips and check that every row becomes uniform: O(2^n·m·n) time.',
    optimal: 'Compare every row with the top row: equal everywhere or different everywhere. O(m·n) time, O(1) memory.',
    edgeCases: ['A single row → always true: flip the columns that hold 1.', 'A single column → always true: flip the rows that hold 1.', 'A grid of all 0s or all 1s → true.', 'At 300 × 300 the 2^n brute force is hopeless.'],
    mistakes: ['Thinking the order of moves matters and searching over sequences of flips.', 'Only checking that rows are equal to the top row, forgetting that the exact opposite also works.', 'Checking counts of 1s per row instead of the pattern of where they are.'],
    hints: ['Does flipping a row and then a column give a different grid from flipping the column first?', 'Once the top row is cleared, which column flips have you been forced to make, and what must the other rows look like?'],
    interview: 'State the two facts first: flips commute and cancel in pairs. Then the top row fixes the column flips, and every row must be the top row or its complement. Mention the hashing version (normalize each row by XOR with its first cell) as an equal alternative.',
  },
  examples: [
    { name: 'Rows alternate between a pattern and its opposite', raw: { grid: '010\n101\n010' }, why: 'Every row equals the top row or its opposite, so flipping column 1 and then row 1 clears the grid: true.' },
    { name: 'A row that half matches', raw: { grid: '110\n011\n001' }, why: 'Row 1 differs from the top row in column 0 but matches it in column 1, so no flips can clear it: false.' },
    { name: 'Single cell', raw: { grid: '1' }, why: 'The smallest grid: one flip clears it, so the answer is true.' },
    { name: 'Single column', raw: { grid: '1\n0\n1' }, why: 'Every one-cell row is trivially uniform, so the answer is true.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX_SIDE);
    const n = randInt(rand, 1, MAX_SIDE);
    const top = Array.from({ length: n }, () => (rand() < 0.5 ? 1 : 0));
    const rows = Array.from({ length: m }, () => {
      if (rand() < 0.6) {
        const flip = rand() < 0.5 ? 1 : 0;
        return top.map((x) => S(x ^ flip)).join('');
      }
      return Array.from({ length: n }, () => (rand() < 0.5 ? '1' : '0')).join('');
    });
    return { grid: rows.join('\n') };
  },
});
