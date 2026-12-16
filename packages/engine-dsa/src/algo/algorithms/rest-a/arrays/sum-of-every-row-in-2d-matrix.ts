import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly matrix: number[][];
}

const MAX = 5;
const LIMIT = 100000;

const header = solveNote(
  'returns a list holding the sum of each row, top row first',
  'matrix',
  'A plain function is enough: the grid is only read and one list comes back.',
  'Row totals of any table: each student\'s marks, each day\'s sales across branches.',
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

/** The grid with a sum column on the right; the cell being read is lit, rows not counted for this target are muted. */
function rowSumViz(matrix: number[][], sums: number[], r: number | null, c: number | null, target: number | null): Viz {
  const cols = matrix[0]?.length ?? 0;
  const ok = r !== null && c !== null && r < matrix.length && c < cols;
  return gridViz(
    matrix.map((row, i) => [...row.map((x) => S(x)), i < sums.length ? S(sums[i]) : '']),
    {
      colLabels: [...Array.from({ length: cols }, (_, j) => S(j)), 'sum'],
      tones: matrix.map((row, i) => [
        ...row.map((_, j) => (ok && i === r && j === c ? ('on' as const) : target !== null && i !== target ? ('muted' as const) : ('plain' as const))),
        i < sums.length ? ('done' as const) : ('plain' as const),
      ]),
      current: ok ? [r, c] : null,
      depsLabel: 'cells read',
    },
  );
}

export const sumOfEveryRowIn2dMatrix = problem<In, number[]>({
  id: 'sum-of-every-row-in-2d-matrix',
  title: 'Sum of Every Row in 2D Matrix',
  source: restCredit(1406, 'Sum of Every Row in 2D Matrix', [
    page('TakeUForward practice page: "Sum of Every Row in 2D Matrix"', 'https://takeuforward.org/practice/dsa/sum-of-every-row-in-2d-matrix'),
  ]),
  family: 'array',
  catalogueIds: ['t1406'],
  fields: [{ name: 'matrix', label: 'Grid', hint: '1 to 5 rows, one per line (or separated by ;). Each row has the same 1 to 5 whole numbers from -100000 to 100000.' }],
  limits: '1–5 rows and 1–5 columns, each value -100000 to 100000. (The original allows 100 × 100; five by five keeps every cell visible.)',
  parse(raw): Parsed<In> {
    const m = parseMatrix(raw['matrix']);
    if (!m.ok) return m;
    return { ok: true, input: { matrix: m.input } };
  },
  oracle({ matrix }) {
    return matrix.map((row) => row.reduce((s, x) => s + x, 0));
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    return rowSumViz(input.matrix, list(v['sums']), at(v['r']), at(v['c']), at(v['target']));
  },
  brute: {
    name: 'For each row, sweep the whole grid',
    idea: 'To total row t, walk every cell of the grid and add only the ones that sit in row t. Repeating this for each of the N rows reads all N·M cells N times: O(N²·M) work, where most of the reads are thrown away.',
    watch: ['sums', 'total', 'target', 'r', 'c'],
    listing: `function solve({ matrix }) {
  const sums = [];
  let total = 0;
  for (let target = 0; target < matrix.length; target++) {
    total = 0;
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (r === target) {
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
      N(2, 'Starts an empty list sums for the row totals.', 'The answer is one total per row, in row order.', 'It grows by one entry each time a row is finished.', 'new Array(N).fill(0) would size it up front instead.', 'Collecting one result per group.'),
      N(3, 'Declares total, the running sum for the current row.', 'Each row\'s total is built up before it is stored.', 'Declared once here so it can be watched; reset for every row.', 'Declaring it inside the loop is the same for the program.', 'A running sum reused per group.'),
      N(4, 'Picks the row target whose total is being computed.', 'Every row needs its own total.', 'target runs from 0 to the last row index.', 'Looping over rows directly and summing just that row is the fast way.', 'The outer loop of a filter-and-sum search.'),
      N(5, 'Resets total to 0 for the new target row.', 'The previous row\'s total must not carry over.', 'A plain assignment back to zero.', 'Forgetting the reset makes each total include all earlier rows.', 'Resetting per-group state.'),
      N(6, 'Sweeps every row r of the grid.', 'This method does not jump to the target row; it checks them all.', 'r runs from 0 to the last row index, for every target.', 'Reading only matrix[target] skips this whole sweep.', 'A full scan inside a loop, the source of the extra factor N.'),
      N(7, 'Sweeps every column c of row r.', 'Each cell is visited so it can be tested for membership.', 'c runs from 0 to the row\'s last index.', 'Using matrix.length here would break on grids that are not square.', 'The inner loop of a row-major walk.'),
      N(8, 'Checks whether this cell lies in the target row.', 'Only cells of row target belong to its total.', 'A plain comparison of the row index with target.', 'Filtering after the fact would need the cells stored first.', 'Filtering while scanning.'),
      N(9, 'Adds the cell to the running total.', 'It belongs to the row being summed.', 'Negative values lower the total, as they should.', 'Nothing simpler accumulates a sum.', 'Accumulating a sum.'),
      N(13, 'Stores the finished total for row target.', 'All cells of the target row have been added.', 'push appends, so totals end up in row order.', 'sums[target] = total does the same with an index.', 'Recording one result per group.'),
      N(15, 'Returns the list of row totals.', 'Every row has been summed.', 'sums has exactly N entries, top row first.', 'Printing them one per line is the console form of the same answer.', 'The end of a per-group computation.'),
    ],
    complexity: { time: 'O(N²·M)', space: 'O(N)', reason: 'Each of the N targets sweeps all N·M cells; the output list holds N totals.' },
  },
  optimal: {
    name: 'One pass, adding each cell to its own row\'s total',
    idea: 'Walk the grid once, row by row. Open a new total of 0 when a row starts and add each of that row\'s cells to it. Every cell is read exactly once: O(N·M) time, and memory only for the N totals.',
    watch: ['sums', 'r', 'c'],
    listing: `function solve({ matrix }) {
  const sums = [];
  for (let r = 0; r < matrix.length; r++) {
    sums.push(0);
    for (let c = 0; c < matrix[r].length; c++) {
      sums[r] += matrix[r][c];
    }
  }
  return sums;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list sums for the row totals.', 'The answer is one total per row, in row order.', 'It grows by one entry as each row starts.', 'Sizing it up front with new Array(N).fill(0) is equally good.', 'Collecting one result per group.'),
      N(3, 'Visits each row r, top to bottom.', 'Each row\'s total is built while that row is being read.', 'r runs from 0 to the last row index.', 'A for...of over the rows works too, with a separate index.', 'The outer loop of a row-major walk.'),
      N(4, 'Opens row r\'s total at 0.', 'An empty sum is 0, and this row\'s cells will be added to it.', 'push puts the new total at index r.', 'A local total pushed after the inner loop does the same.', 'Starting a fresh accumulator per group.'),
      N(5, 'Visits each column c of row r.', 'Every cell of the row counts towards its total.', 'c runs from 0 to the row\'s last index.', 'Using matrix.length here would break on grids that are not square.', 'The inner loop of a row-major walk.'),
      N(6, 'Adds the cell to its row\'s total, sums[r].', 'The cell belongs to row r and to no other total.', 'Negative values lower the total, as they should.', 'row.reduce over each row does the same work in one call.', 'Accumulating into a per-group slot.'),
      N(9, 'Returns the list of row totals.', 'Every cell has been added to exactly one total.', 'sums has N entries; the largest possible total, 100 × 100000, is far inside number range.', 'Returning a single grand total would answer a different question.', 'The end of a full grid walk.'),
    ],
    complexity: { time: 'O(N·M)', space: 'O(N)', reason: 'Every one of the N·M cells is read once; the output list holds N totals.' },
  },
  teaching: {
    statement: 'You are given a rectangular grid of whole numbers with N rows and M columns; some may be negative. Return a list of N numbers where the i-th number is the sum of the values in row i.',
    inputFormat: 'matrix: N rows of M whole numbers each, one row per line.',
    outputFormat: 'A list of N numbers, the row totals from top to bottom.',
    intuition: 'A row is just an ordinary list, and summing a list is one loop. Do that once per row and keep each result: every cell is read exactly once, by the row that owns it.',
    bruteForce: 'For each row, scan the whole grid and add only the cells in that row: O(N²·M) time, O(N) memory for the answer.',
    optimal: 'One row-major pass that opens a total for each row and adds the row\'s cells into it: O(N·M) time, O(N) memory for the answer. Every cell must be read, so the time cannot be lower.',
    edgeCases: ['A 1 × 1 grid → one total, equal to the only cell.', 'Negative values can make a row total negative or exactly 0.', 'A single column → each total is just that row\'s one value.', 'A single row → a list with one total, the sum of the whole row.'],
    mistakes: ['Not resetting the total between rows, so each total includes all earlier rows.', 'Swapping the loops or the indices, which produces column totals instead.', 'Using matrix.length as the inner loop bound, which breaks when the grid is not square.'],
    hints: ['How would you add up a single row?', 'Where should a fresh total start, and when is it finished?'],
    interview: 'A warm-up on nested loops: be clear that the answer is one total per row (not a grand total), and test a non-square grid and negative values.',
  },
  examples: [
    { name: 'Three by two with negatives', raw: { matrix: '3 -3\n10 5\n-7 -8' }, why: 'Totals 0, 15 and -15: one row cancels out, one is negative.' },
    { name: 'One cell', raw: { matrix: '42' }, why: 'The smallest grid: one row, one total equal to the cell.' },
    { name: 'One row', raw: { matrix: '1 2 3 4 5' }, why: 'A single total: the whole row adds up to 15.' },
    { name: 'One column', raw: { matrix: '9; -1; 6' }, why: 'Each row has one value, so the totals are the values themselves.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, rand() < 0.6 ? 3 : MAX);
    const cols = randInt(rand, 1, rand() < 0.6 ? 3 : MAX);
    const hi = rand() < 0.7 ? 20 : LIMIT;
    const lines = Array.from({ length: rows }, () => Array.from({ length: cols }, (): number => randInt(rand, -hi, hi)).join(' '));
    return { matrix: lines.join('\n') };
  },
});
