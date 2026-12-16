import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly matrix: number[][];
}

const MAX = 5;
const LIMIT = 100000;

const header = solveNote(
  'returns a list holding the sum of each column, leftmost column first',
  'matrix',
  'A plain function is enough: the grid is only read and one list comes back.',
  'Column totals of any table: the total per subject across students, per branch across days.',
);

function parseMatrix(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('matrix', 'Enter the grid: one row per line (or rows separated by ;), whole numbers separated by spaces or commas.');
  if (lines.length > MAX) return err('matrix', `The grid has ${S(lines.length)} rows; the limit is ${S(MAX)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^-?\d+$/.test(p) || Math.abs(Number(p)) > LIMIT);
    if (bad !== undefined) return err('matrix', `Row ${S(i + 1)}: "${bad}" is not a whole number from -${S(LIMIT)} to ${S(LIMIT)}.`);
    if (parts.length > MAX) return err('matrix', `Row ${S(i + 1)} has ${S(parts.length)} numbers; the limit is ${S(MAX)}.`);
    if (i > 0 && parts.length !== rows[0]?.length) return err('matrix', `Row ${S(i + 1)} has ${S(parts.length)} numbers; row 1 has ${S(rows[0]?.length ?? 0)}. Every row must be the same width.`);
    rows.push(parts.map((p): number => (Number(p) === 0 ? 0 : Number(p))));
  }
  return { ok: true, input: rows };
}

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const list = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

/** The grid with a sum row underneath; the cell being read is lit, columns not counted for this target are muted. */
function columnSumViz(matrix: number[][], sums: number[], r: number | null, c: number | null, target: number | null): Viz {
  const cols = matrix[0]?.length ?? 0;
  const ok = r !== null && c !== null && r < matrix.length && c < cols;
  const sumRow = Array.from({ length: cols }, (_, j): string => (j < sums.length ? S(sums[j]) : ''));
  return gridViz(
    [...matrix.map((row) => row.map((x) => S(x))), sumRow],
    {
      rowLabels: [...matrix.map((_, i) => S(i)), 'sum'],
      tones: [
        ...matrix.map((row, i) => row.map((_, j) => (ok && i === r && j === c ? ('on' as const) : target !== null && j !== target ? ('muted' as const) : ('plain' as const)))),
        sumRow.map((x) => (x === '' ? ('plain' as const) : ('done' as const))),
      ],
      current: ok ? [r, c] : null,
      depsLabel: 'cells read',
    },
  );
}

export const sumOfEveryColumnIn2dMatrix = problem<In, number[]>({
  id: 'sum-of-every-column-in-2d-matrix',
  title: 'Sum of Every Column in 2D Matrix',
  source: restCredit(1407, 'Sum of Every Column in 2D Matrix', [
    page('TakeUForward practice page: "Sum of Every Column in 2D Matrix"', 'https://takeuforward.org/practice/dsa/sum-of-every-column-in-2d-matrix'),
  ]),
  family: 'array',
  catalogueIds: ['t1407'],
  fields: [{ name: 'matrix', label: 'Grid', hint: '1 to 5 rows, one per line (or separated by ;). Each row has the same 1 to 5 whole numbers from -100000 to 100000.' }],
  limits: '1–5 rows and 1–5 columns, each value -100000 to 100000. (The original allows 100 × 100; five by five keeps every cell visible.)',
  parse(raw): Parsed<In> {
    const m = parseMatrix(raw['matrix']);
    if (!m.ok) return m;
    return { ok: true, input: { matrix: m.input } };
  },
  oracle({ matrix }) {
    const columns = (matrix[0] ?? []).map((_, j) => matrix.map((row): number => row[j] ?? 0));
    return columns.map((col) => col.reduce((s, x) => s + x, 0));
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    return columnSumViz(input.matrix, list(v['sums']), at(v['r']), at(v['c']), at(v['target']));
  },
  brute: {
    name: 'For each column, sweep the whole grid',
    idea: 'To total column t, walk every cell of the grid and add only the ones that sit in column t. Repeating this for each of the M columns reads all N·M cells M times: O(N·M²) work, where most of the reads are thrown away.',
    watch: ['sums', 'total', 'target', 'r', 'c'],
    listing: `function solve({ matrix }) {
  const sums = [];
  let total = 0;
  for (let target = 0; target < matrix[0].length; target++) {
    total = 0;
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (c === target) {
          total += matrix[r][c];
        }
      }
    }
    sums.push(total);
  }
  return sums;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list sums for the column totals.', 'The answer is one total per column, left to right.', 'It grows by one entry each time a column is finished.', 'new Array(M).fill(0) would size it up front instead.', 'Collecting one result per group.'),
      N(3, 'Declares total, the running sum for the current column.', 'Each column\'s total is built up before it is stored.', 'Declared once here so it can be watched; reset for every column.', 'Declaring it inside the loop is the same for the program.', 'A running sum reused per group.'),
      N(4, 'Picks the column target whose total is being computed.', 'Every column needs its own total.', 'target runs from 0 to M - 1, the width of the first row.', 'Using matrix.length here would count rows, not columns.', 'The outer loop of a filter-and-sum search.'),
      N(5, 'Resets total to 0 for the new target column.', 'The previous column\'s total must not carry over.', 'A plain assignment back to zero.', 'Forgetting the reset makes each total include all earlier columns.', 'Resetting per-group state.'),
      N(6, 'Sweeps every row r of the grid.', 'Each row holds one cell of the target column, among others.', 'r runs from 0 to the last row index, for every target.', 'Reading only matrix[r][target] would skip the inner sweep.', 'A full scan inside a loop, the source of the extra factor M.'),
      N(7, 'Sweeps every column c of row r.', 'Each cell is visited so it can be tested for membership.', 'c runs from 0 to the row\'s last index.', 'Jumping straight to column target is the faster column-by-column walk.', 'The inner loop of a row-major walk.'),
      N(8, 'Checks whether this cell lies in the target column.', 'Only cells of column target belong to its total.', 'A plain comparison of the column index with target.', 'Comparing r with target instead would sum a row by mistake.', 'Filtering while scanning.'),
      N(9, 'Adds the cell to the running total.', 'It belongs to the column being summed.', 'Negative values lower the total, as they should.', 'Nothing simpler accumulates a sum.', 'Accumulating a sum.'),
      N(13, 'Stores the finished total for column target.', 'All cells of the target column have been added.', 'push appends, so totals end up in column order.', 'sums[target] = total does the same with an index.', 'Recording one result per group.'),
      N(15, 'Returns the list of column totals.', 'Every column has been summed.', 'sums has exactly M entries, leftmost column first.', 'Returning row totals here is the most common mix-up.', 'The end of a per-group computation.'),
    ],
    complexity: { time: 'O(N·M²)', space: 'O(M)', reason: 'Each of the M targets sweeps all N·M cells; the output list holds M totals.' },
  },
  optimal: {
    name: 'One row-major pass into M running totals',
    idea: 'Open M totals at 0, one per column, then walk the grid once in reading order and add each cell to the total of its column. Every cell is read exactly once: O(N·M) time, memory only for the M totals, and the grid is read in the order it is stored.',
    watch: ['sums', 'r', 'c'],
    listing: `function solve({ matrix }) {
  const sums = new Array(matrix[0].length).fill(0);
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      sums[c] += matrix[r][c];
    }
  }
  return sums;
}`,
    notes: [
      header,
      N(2, 'Opens one total per column, all at 0.', 'Every column\'s total grows as the walk passes through it.', 'matrix[0].length is M; fill(0) sets every slot to zero.', 'Building the totals one column at a time needs a column-major walk.', 'Sizing an accumulator array up front.'),
      N(3, 'Visits each row r, top to bottom.', 'Each row adds one value to every column total.', 'r runs from 0 to the last row index.', 'Walking columns first also works, but jumps between rows on every step.', 'The outer loop of a row-major walk.'),
      N(4, 'Visits each column c of row r.', 'Every cell of the row belongs to one column total.', 'c runs from 0 to the row\'s last index.', 'Using matrix.length here would break on grids that are not square.', 'The inner loop of a row-major walk.'),
      N(5, 'Adds the cell to its column\'s total, sums[c].', 'The cell belongs to column c and to no other total.', 'Indexing by c, not r, is what makes these column totals.', 'sums[r] here would mix up rows and columns and can run off the end.', 'Accumulating into a per-group slot.'),
      N(8, 'Returns the list of column totals.', 'Every cell has been added to exactly one total.', 'sums has M entries; the largest possible total, 100 × 100000, is far inside number range.', 'Returning a single grand total would answer a different question.', 'The end of a full grid walk.'),
    ],
    complexity: { time: 'O(N·M)', space: 'O(M)', reason: 'Every one of the N·M cells is read once; the output list holds M totals.' },
  },
  teaching: {
    statement: 'You are given a rectangular grid of whole numbers with N rows and M columns; some may be negative. Return a list of M numbers where the j-th number is the sum of the values in column j.',
    inputFormat: 'matrix: N rows of M whole numbers each, one row per line.',
    outputFormat: 'A list of M numbers, the column totals from left to right.',
    intuition: 'The answer has one slot per column. Reading the grid row by row, each cell simply drops its value into the slot of its own column; after the last row every slot holds its column\'s total.',
    bruteForce: 'For each column, scan the whole grid and add only the cells in that column: O(N·M²) time, O(M) memory for the answer.',
    optimal: 'Open M totals at 0 and make one row-major pass, adding matrix[r][c] into total c: O(N·M) time, O(M) memory for the answer. Walking column by column (for each c, for each r) is also O(N·M); the row-major pass reads cells in the order they are stored.',
    edgeCases: ['A 1 × 1 grid → one total, equal to the only cell.', 'Negative values can make a column total negative or exactly 0.', 'A single row → the totals are that row\'s values themselves.', 'A single column → a list with one total, the sum of the whole column.'],
    mistakes: ['Sizing the totals with matrix.length (rows) instead of matrix[0].length (columns).', 'Adding into sums[r] instead of sums[c], which computes row totals or runs past the end.', 'Using matrix.length as the inner loop bound, which breaks when the grid is not square.'],
    hints: ['How many numbers should the answer have: one per row or one per column?', 'When you read the cell in row r and column c, which total should it join?'],
    interview: 'A warm-up on 2D indexing: say clearly that the answer has M entries, test a non-square grid (2 × 3 catches most index mix-ups), and mention that the row-major walk is cache-friendly.',
  },
  examples: [
    { name: 'Two by three', raw: { matrix: '1 2 3\n4 5 6' }, why: 'A non-square grid: three totals 5, 7, 9, one per column, not two.' },
    { name: 'Three by two with negatives', raw: { matrix: '8 -4\n-8 1\n2 -6' }, why: 'Totals 2 and -9: a negative total and cells that partly cancel.' },
    { name: 'One cell', raw: { matrix: '-13' }, why: 'The smallest grid: one column, one total equal to the cell.' },
    { name: 'One column', raw: { matrix: '7; 0; -2' }, why: 'A single total: the whole column adds up to 5.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, rand() < 0.6 ? 3 : MAX);
    const cols = randInt(rand, 1, rand() < 0.6 ? 3 : MAX);
    const hi = rand() < 0.7 ? 20 : LIMIT;
    const lines = Array.from({ length: rows }, () => Array.from({ length: cols }, (): number => randInt(rand, -hi, hi)).join(' '));
    return { matrix: lines.join('\n') };
  },
});
