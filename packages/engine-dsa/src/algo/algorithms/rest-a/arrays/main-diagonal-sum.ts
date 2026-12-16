import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly grid: number[][];
}

const TITLE = 'Main Diagonal Sum';
const MAX = 5;
const BIG = 100_000;

const header = solveNote(
  'returns the sum of the cells whose row index equals their column index in a square grid',
  'grid, a square list of rows',
  'A plain function is enough: the answer is one number read off the grid.',
  'Matrix basics: the trace of a matrix, or checking a board\'s top-left to bottom-right line.',
);

function parseSquare(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('grid', 'Enter the grid: rows separated by ; (or new lines), whole numbers in a row separated by spaces or commas.');
  if (lines.length > MAX) return err('grid', `The grid has ${S(lines.length)} rows; the limit is ${S(MAX)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^-?\d+$/.test(p) || Math.abs(Number(p)) > BIG);
    if (bad !== undefined) return err('grid', `Row ${S(i + 1)}: "${bad}" is not a whole number from -${S(BIG)} to ${S(BIG)}.`);
    if (parts.length !== lines.length) return err('grid', `Row ${S(i + 1)} has ${S(parts.length)} numbers, but the grid has ${S(lines.length)} rows. The grid must be square.`);
    rows.push(parts.map((p): number => (Number(p) === 0 ? 0 : Number(p))));
  }
  return { ok: true, input: rows };
}

/** The grid with the diagonal shaded and the cell this step reads lit. */
function picture(v: Vars, input: In): Viz {
  const n = input.grid.length;
  const r = typeof v['r'] === 'number' ? v['r'] : typeof v['i'] === 'number' ? v['i'] : null;
  const c = typeof v['c'] === 'number' ? v['c'] : typeof v['i'] === 'number' ? v['i'] : null;
  const at = r !== null && c !== null && r < n && c < n ? ([r, c] as const) : null;
  return gridViz(
    input.grid.map((row) => row.map((x) => S(x))),
    {
      current: at,
      tones: input.grid.map((row, i) => row.map((_, j): 'plain' | 'on' | 'done' => (at !== null && at[0] === i && at[1] === j ? 'on' : i === j ? 'done' : 'plain'))),
      depsLabel: 'shaded cells lie on the main diagonal (row = column)',
    },
  );
}

export const mainDiagonalSum = problem<In, number>({
  id: 'main-diagonal-sum',
  title: TITLE,
  source: restCredit(1410, TITLE, [tufPage('main-diagonal-sum', TITLE)]),
  family: 'array',
  catalogueIds: ['t1410'],
  fields: [{ name: 'grid', label: 'grid', hint: `A square grid: rows separated by ;, whole numbers from -${S(BIG)} to ${S(BIG)}. 1 to ${S(MAX)} rows, each as long as the number of rows.` }],
  limits: `A square grid of side 1–${S(MAX)}, values from -10^5 to 10^5. (The original allows side up to 100; five keeps every cell visible.)`,
  parse(raw): Parsed<In> {
    const g = parseSquare(raw['grid']);
    if (!g.ok) return g;
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const n = grid.length;
    const flat = grid.flat();
    return flat.filter((_, k): boolean => k % (n + 1) === 0).reduce((s, x) => s + x, 0);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Check every cell',
    idea: 'Walk over all n × n cells, row by row, and add a cell to the sum only when its row number equals its column number. Every off-diagonal cell is visited just to be skipped, so the work grows with the square of the side.',
    watch: ['n', 'sum', 'r', 'c'],
    listing: `function solve({ grid }) {
  const n = grid.length;
  let sum = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (r === c) {
        sum += grid[r][c];
      }
    }
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Reads the side length n of the square grid.', 'Both loops run over the same n rows and n columns.', 'The number of rows; in a square grid it equals the number of columns.', 'grid[0].length gives the same value here.', 'Sizing loops over a square matrix.'),
      N(3, 'Starts the sum at zero.', 'No diagonal cell has been added yet.', 'A number that grows by each diagonal value, negative ones included.', 'Starting from grid[0][0] would need its own special case.', 'Opening a running total.'),
      N(4, 'Visits every row r.', 'A diagonal cell can sit in any row, and this version does not use that it sits in exactly one per row.', 'r runs from 0 to n - 1.', 'Looping over the diagonal directly is the optimal approach.', 'The outer loop of a full matrix sweep.'),
      N(5, 'Visits every column c within row r.', 'Together with r this reaches every one of the n × n cells.', 'c runs from 0 to n - 1 for each row.', 'Only c = r can matter, which is what the optimal approach uses.', 'The inner loop of a full matrix sweep.'),
      N(6, 'Checks whether this cell lies on the main diagonal.', 'Only cells with equal row and column numbers belong to the main diagonal.', 'Compares the two indices; values of the cell do not matter here.', 'Testing r + c === n - 1 would pick the other diagonal instead.', 'Filtering cells by their position.'),
      N(7, 'Adds this diagonal cell to the sum.', 'It is one of the n cells the answer is made of.', 'grid[r][c] reads row r, then column c within it.', 'Collecting the cells in a list and summing at the end costs memory for no gain.', 'Accumulating selected values.'),
      N(11, 'Returns the sum of the main diagonal.', 'All cells have been checked, so every diagonal cell was added once.', 'For a 1 × 1 grid it is just that single value.', 'Returning the list of diagonal cells would answer a different question.', 'Ending a sweep with its total.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'All n × n cells are checked, though only n of them are added; just a few numbers are stored.' },
  },
  optimal: {
    name: 'Walk the diagonal directly',
    idea: 'The main diagonal has exactly one cell per row: in row i it is in column i. So one loop over i, adding grid[i][i], reads exactly the n cells needed and nothing else.',
    watch: ['sum', 'i'],
    listing: `function solve({ grid }) {
  let sum = 0;
  for (let i = 0; i < grid.length; i++) {
    sum += grid[i][i];
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Starts the sum at zero.', 'Nothing has been added yet; the total of no cells is 0.', 'A number that will collect the n diagonal values.', 'reduce over the rows would hide the running total inside a callback.', 'Opening a running total.'),
      N(3, 'Steps i through the rows, one diagonal cell per row.', 'Each row holds exactly one main-diagonal cell, at column i.', 'i runs from 0 to n - 1, so the loop runs n times.', 'A double loop over all cells, as in the brute force, wastes n² - n checks.', 'Visiting the diagonal of a square matrix.'),
      N(4, 'Adds the cell at row i, column i.', 'That cell is the main-diagonal cell of row i.', 'grid[i][i] uses the same index for row and column.', 'Keeping a separate column counter equal to i adds nothing.', 'Reading a matrix along its diagonal.'),
      N(6, 'Returns the sum of the n diagonal cells.', 'Every row has contributed its one diagonal cell.', 'Negative values may make the total negative.', 'Values up to 10^5 on 100 cells stay far inside safe integer range.', 'Ending a loop with its total.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Exactly n cells, one per row, are read; only the sum and the index are stored.' },
  },
  teaching: {
    statement: 'You are given a square grid of whole numbers with n rows and n columns. The main diagonal is the line of cells from the top-left corner to the bottom-right corner: the cells whose row number equals their column number. Return the sum of those cells.',
    inputFormat: 'grid: n rows of n whole numbers each, possibly negative.',
    outputFormat: 'One number: the sum of the main-diagonal cells.',
    intuition: 'In row i the main-diagonal cell is always in column i, so there is exactly one per row. Instead of searching the grid for diagonal cells, go straight to them.',
    bruteForce: 'Check all n × n cells and add those with row = column: O(n²) time.',
    optimal: 'Loop i from 0 to n - 1 and add grid[i][i]: O(n) time, O(1) memory.',
    edgeCases: ['A 1 × 1 grid → the answer is its only value.', 'Negative values can make the sum negative.', 'Values off the diagonal, however large, must not change the answer.'],
    mistakes: ['Adding the other diagonal (row + column = n - 1) instead.', 'Starting the sum at grid[0][0] and then also adding it in the loop, counting the corner twice.', 'Looping all cells when only n are needed.'],
    hints: ['In row 2, which column holds the main-diagonal cell?', 'How many main-diagonal cells does an n × n grid have?'],
    interview: 'A warm-up on 2D indexing. Give the one-loop O(n) answer and, if asked, extend it to both diagonals, taking care not to count the centre cell twice when n is odd.',
  },
  examples: [
    { name: 'A 3 × 3 grid', raw: { grid: '4 -2 7; 0 5 1; 3 8 -6' }, why: 'The diagonal holds 4, 5 and -6, giving 3; the large off-diagonal 8 must be ignored.' },
    { name: 'One cell', raw: { grid: '-42' }, why: 'The smallest grid: its only cell is the whole diagonal.' },
    { name: 'Extreme negatives', raw: { grid: '-100000 3; 9 -100000' }, why: 'Both diagonal cells hold the lowest allowed value, so the sum is -200000.' },
    { name: 'A 4 × 4 grid', raw: { grid: '1 0 0 9; 0 2 9 0; 0 9 3 0; 9 0 0 4' }, why: 'The 9s on the other diagonal are left out: the answer is 1 + 2 + 3 + 4 = 10.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.8 ? 20 : BIG;
    const rows = Array.from({ length: n }, () => Array.from({ length: n }, (): number => randInt(rand, -hi, hi)).join(' '));
    return { grid: rows.join('; ') };
  },
});
