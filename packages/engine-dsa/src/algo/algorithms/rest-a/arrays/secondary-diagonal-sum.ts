import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly grid: number[][];
}

const TITLE = 'Secondary Diagonal Sum';
const MAX = 5;
const BIG = 100_000;

const header = solveNote(
  'returns the sum of the cells on the top-right to bottom-left diagonal of a square grid',
  'grid, a square list of rows',
  'A plain function is enough: the answer is one number read off the grid.',
  'Matrix basics: the anti-diagonal of a board, as in checking the second winning line in tic-tac-toe.',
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

/** The grid with the secondary diagonal shaded and the cell this step reads lit. */
function picture(v: Vars, input: In): Viz {
  const n = input.grid.length;
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  const r = typeof v['r'] === 'number' ? v['r'] : i;
  const c = typeof v['c'] === 'number' ? v['c'] : i === null ? null : n - 1 - i;
  const at = r !== null && c !== null && r < n && c >= 0 && c < n ? ([r, c] as const) : null;
  return gridViz(
    input.grid.map((row) => row.map((x) => S(x))),
    {
      current: at,
      tones: input.grid.map((row, a) => row.map((_, b): 'plain' | 'on' | 'done' => (at !== null && at[0] === a && at[1] === b ? 'on' : a + b === n - 1 ? 'done' : 'plain'))),
      depsLabel: 'shaded cells lie on the secondary diagonal (row + column = n - 1)',
    },
  );
}

export const secondaryDiagonalSum = problem<In, number>({
  id: 'secondary-diagonal-sum',
  title: TITLE,
  source: restCredit(1412, TITLE, [tufPage('secondary-diagonal-sum', TITLE)]),
  family: 'array',
  catalogueIds: ['t1412'],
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
    return flat.filter((_, k): boolean => Math.floor(k / n) + (k % n) === n - 1).reduce((s, x) => s + x, 0);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Check every cell',
    idea: 'Walk over all n × n cells, row by row, and add a cell only when its row number plus its column number equals n - 1, the rule that picks out the top-right to bottom-left line. Most cells are visited just to be skipped, so the work grows with the square of the side.',
    watch: ['n', 'sum', 'r', 'c'],
    listing: `function solve({ grid }) {
  const n = grid.length;
  let sum = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (r + c === n - 1) {
        sum += grid[r][c];
      }
    }
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Reads the side length n of the square grid.', 'The diagonal rule and both loops depend on n.', 'The number of rows; in a square grid it equals the number of columns.', 'grid[0].length gives the same value here.', 'Sizing loops over a square matrix.'),
      N(3, 'Starts the sum at zero.', 'No diagonal cell has been added yet.', 'A number that grows by each diagonal value, negative ones included.', 'Starting from the top-right value would need its own special case.', 'Opening a running total.'),
      N(4, 'Visits every row r.', 'This version does not use the fact that each row has exactly one secondary-diagonal cell.', 'r runs from 0 to n - 1.', 'Looping over the diagonal directly is the optimal approach.', 'The outer loop of a full matrix sweep.'),
      N(5, 'Visits every column c within row r.', 'Together with r this reaches every one of the n × n cells.', 'c runs from 0 to n - 1 for each row.', 'Only c = n - 1 - r can matter, which the optimal approach uses.', 'The inner loop of a full matrix sweep.'),
      N(6, 'Checks whether this cell lies on the secondary diagonal.', 'Moving one row down and one column left keeps row + column constant at n - 1 along that line.', 'Adds the two indices and compares with n - 1.', 'Testing r === c would pick the main diagonal instead.', 'Filtering cells by their position.'),
      N(7, 'Adds this diagonal cell to the sum.', 'It is one of the n cells the answer is made of.', 'grid[r][c] reads row r, then column c within it.', 'Collecting the cells in a list and summing at the end costs memory for no gain.', 'Accumulating selected values.'),
      N(11, 'Returns the sum of the secondary diagonal.', 'All cells have been checked, so every diagonal cell was added once.', 'For a 1 × 1 grid it is just that single value.', 'Returning the list of diagonal cells would answer a different question.', 'Ending a sweep with its total.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'All n × n cells are checked, though only n of them are added; just a few numbers are stored.' },
  },
  optimal: {
    name: 'Walk the diagonal directly',
    idea: 'The secondary diagonal has exactly one cell per row: in row i it is in column n - 1 - i, starting at the top-right corner and moving one column left per row. One loop adding grid[i][n - 1 - i] reads exactly the n cells needed.',
    watch: ['n', 'sum', 'i'],
    listing: `function solve({ grid }) {
  const n = grid.length;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += grid[i][n - 1 - i];
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Reads the side length n of the square grid.', 'The column of row i\'s diagonal cell is computed from n.', 'The number of rows, equal to the number of columns.', 'Calling grid.length inside the loop each time gives the same number.', 'Sizing a loop over a square matrix.'),
      N(3, 'Starts the sum at zero.', 'Nothing has been added yet; the total of no cells is 0.', 'A number that will collect the n diagonal values.', 'reduce over the rows would hide the running total inside a callback.', 'Opening a running total.'),
      N(4, 'Steps i through the rows, one diagonal cell per row.', 'Each row holds exactly one secondary-diagonal cell.', 'i runs from 0 to n - 1, so the loop runs n times.', 'A double loop over all cells, as in the brute force, wastes n² - n checks.', 'Visiting the anti-diagonal of a square matrix.'),
      N(5, 'Adds the cell at row i, column n - 1 - i.', 'Row 0 uses the last column, and each lower row uses one column further left.', 'The column index is computed from i so that row + column is always n - 1.', 'A second counter c that starts at n - 1 and goes down works the same way.', 'Reading a matrix along its anti-diagonal.'),
      N(7, 'Returns the sum of the n diagonal cells.', 'Every row has contributed its one secondary-diagonal cell.', 'Negative values may make the total negative.', 'Values up to 10^5 on 100 cells stay far inside safe integer range.', 'Ending a loop with its total.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Exactly n cells, one per row, are read; only n, the sum and the index are stored.' },
  },
  teaching: {
    statement: 'You are given a square grid of whole numbers with n rows and n columns. The secondary diagonal runs from the top-right corner to the bottom-left corner: counting rows and columns from 0, it is the cells whose row number plus column number equals n - 1. Return the sum of those cells.',
    inputFormat: 'grid: n rows of n whole numbers each, possibly negative.',
    outputFormat: 'One number: the sum of the secondary-diagonal cells.',
    intuition: 'Going one row down along this diagonal means going one column left, so row + column never changes; it stays at n - 1. That gives the column for each row directly: n - 1 - row.',
    bruteForce: 'Check all n × n cells and add those with row + column = n - 1: O(n²) time.',
    optimal: 'Loop i from 0 to n - 1 and add grid[i][n - 1 - i]: O(n) time, O(1) memory.',
    edgeCases: ['A 1 × 1 grid → the answer is its only value (it is on both diagonals).', 'Negative values can make the sum negative.', 'With an odd side the centre cell is on this diagonal and is added once.'],
    mistakes: ['Using column n - i instead of n - 1 - i, which runs off the end of row 0.', 'Summing the main diagonal (row = column) by habit.', 'Looping all cells when only n are needed.'],
    hints: ['Which column holds the secondary-diagonal cell in row 0? In the last row?', 'What stays the same about row + column as you move along this diagonal?'],
    interview: 'A warm-up on 2D indexing. Give the one-loop O(n) answer; if asked for both diagonals together, subtract the centre cell once when n is odd.',
  },
  examples: [
    { name: 'A 3 × 3 grid', raw: { grid: '4 -2 6; 0 5 1; 3 8 -6' }, why: 'The diagonal holds 6, 5 and 3, giving 14; the centre cell is on it.' },
    { name: 'One cell', raw: { grid: '-77' }, why: 'The smallest grid: its only cell is the whole diagonal.' },
    { name: 'Extreme negatives', raw: { grid: '1 -100000; -100000 1' }, why: 'Both secondary cells hold the lowest allowed value, so the sum is -200000; the 1s are on the other diagonal.' },
    { name: 'A 4 × 4 grid', raw: { grid: '9 0 0 1; 0 9 2 0; 0 3 9 0; 4 0 0 9' }, why: 'The 9s on the main diagonal are left out: the answer is 1 + 2 + 3 + 4 = 10.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.8 ? 20 : BIG;
    const rows = Array.from({ length: n }, () => Array.from({ length: n }, (): number => randInt(rand, -hi, hi)).join(' '));
    return { grid: rows.join('; ') };
  },
});
