import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly matrix: number[][];
}

const MAX = 5;

const header = solveNote(
  'returns the total of every number in the grid',
  'matrix',
  'A plain function is enough: the grid is only read and one number comes back.',
  'Totals over a table: a store\'s sales by day and branch, pixels in an image.',
);

function parseMatrix(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('matrix', 'Enter the grid: one row per line (or rows separated by ;), whole numbers separated by spaces or commas.');
  if (lines.length > MAX) return err('matrix', `The grid has ${S(lines.length)} rows; the limit is ${S(MAX)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^-?\d+$/.test(p) || Math.abs(Number(p)) > 100);
    if (bad !== undefined) return err('matrix', `Row ${S(i + 1)}: "${bad}" is not a whole number from -100 to 100.`);
    if (parts.length > MAX) return err('matrix', `Row ${S(i + 1)} has ${S(parts.length)} numbers; the limit is ${S(MAX)}.`);
    if (i > 0 && parts.length !== rows[0]?.length) return err('matrix', `Row ${S(i + 1)} has ${S(parts.length)} numbers; row 1 has ${S(rows[0]?.length ?? 0)}. Every row must be the same width.`);
    rows.push(parts.map((p) => (Number(p) === 0 ? 0 : Number(p))));
  }
  return { ok: true, input: rows };
}

/** The grid, with the cell being added lit and the cells already added marked done. */
function matrixViz(matrix: number[][], r: number | null, c: number | null, all: boolean): Viz {
  const cols = matrix[0]?.length ?? 0;
  const at = r === null || c === null ? -1 : r * cols + c;
  return gridViz(
    matrix.map((row) => row.map((x) => S(x))),
    {
      tones: matrix.map((row, i) => row.map((_, j) => (i * cols + j === at ? ('on' as const) : all || i * cols + j < at ? ('done' as const) : ('plain' as const)))),
      current: r === null || c === null ? null : [r, c],
      depsLabel: 'cells already added',
    },
  );
}

const pos = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const twoDMatrixSum = problem<In, number>({
  id: '2d-matrix-sum',
  title: '2D Matrix Sum',
  source: restCredit(1225, '2D Matrix Sum', [tufPage('array-processing-2', '2D Matrix Sum')]),
  family: 'array',
  catalogueIds: ['t1225'],
  fields: [{ name: 'matrix', label: 'Grid', hint: '1 to 5 rows, one per line (or separated by ;). Each row has the same 1 to 5 whole numbers from -100 to 100.' }],
  limits: '1–5 rows and 1–5 columns, each value -100 to 100. (The original allows 50 × 50; five by five keeps every cell visible.)',
  parse(raw): Parsed<In> {
    const m = parseMatrix(raw['matrix']);
    if (!m.ok) return m;
    return { ok: true, input: { matrix: m.input } };
  },
  oracle({ matrix }) {
    return matrix.flat().reduce((s, x) => s + x, 0);
  },
  format: (o) => S(o),
  pic(v, input, line) {
    const r = pos(v['r']);
    const c = pos(v['c']);
    return matrixViz(input.matrix, r !== null && c !== null && c < (input.matrix[r]?.length ?? 0) ? r : null, r !== null && c !== null && c < (input.matrix[r]?.length ?? 0) ? c : null, line === 8);
  },
  brute: {
    name: 'Flatten into one list, then add the list',
    idea: 'Copy every cell, row by row, into a new one-dimensional list, then add that list up with an ordinary loop. Correct, and it reuses the "sum of an array" routine, but it stores a second copy of all N·M numbers for no reason. Time is the same O(N·M) as the optimal version; only memory differs.',
    watch: ['flat', 'r', 'c', 'total', 'k'],
    pic(v, input) {
      const flat = Array.isArray(v['flat']) ? (v['flat'] as number[]) : [];
      if (typeof v['total'] === 'number') {
        const k = pos(v['k']);
        return arrayViz(flat, { marks: k !== null && k < flat.length ? { k } : {}, highlight: k !== null && k < flat.length ? [k] : [], range: k !== null && k > 0 ? [0, Math.min(k, flat.length) - 1] : null });
      }
      const r = pos(v['r']);
      const c = pos(v['c']);
      const ok = r !== null && c !== null && c < (input.matrix[r]?.length ?? 0);
      return matrixViz(input.matrix, ok ? r : null, ok ? c : null, false);
    },
    listing: `function solve({ matrix }) {
  const flat = [];
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      flat.push(matrix[r][c]);
    }
  }
  let total = 0;
  for (let k = 0; k < flat.length; k++) {
    total += flat[k];
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list flat for the copied cells.', 'The plan is to turn the grid into one list and reuse a plain array sum.', 'It will grow to N·M entries, one per cell.', 'matrix.flat() builds the same list in one call.', 'Reducing a 2D problem to a 1D one by flattening.'),
      N(3, 'Visits each row r of the grid.', 'Every row holds cells that must be copied.', 'r runs from 0 to the last row index.', 'Going column by column would copy the same cells in another order.', 'The outer loop of a row-major walk.'),
      N(4, 'Visits each column c of row r.', 'Every cell of the row must be copied.', 'c runs from 0 to the row\'s last index.', 'Using one fixed width also works here, since all rows match.', 'The inner loop of a row-major walk.'),
      N(5, 'Copies the cell at (r, c) onto the end of flat.', 'flat collects every value in reading order.', 'push appends, so flat ends in row-major order.', 'Adding to a total right here would skip the copy entirely.', 'Building a flattened copy of a grid.'),
      N(8, 'Starts the running total at 0.', 'An empty sum is 0, and each value is added to it.', 'A plain number that grows in the next loop.', 'reduce on flat would do the same in one line.', 'Accumulating a sum.'),
      N(9, 'Visits each copied value at position k.', 'Every value of the grid is now in flat and must be added.', 'k runs from 0 to flat.length - 1.', 'A for...of loop over flat reads the values without indices.', 'A plain pass over a list.'),
      N(10, 'Adds flat[k] to the total.', 'The total of the list equals the total of the grid.', 'Negative values lower the total, as they should.', 'Nothing simpler keeps a running sum.', 'Accumulating a sum.'),
      N(12, 'Returns the total of all cells.', 'Every copied value has been added.', 'total is a whole number that may be negative.', 'Returning flat would leave the summing to the caller.', 'The end of a flatten-then-sum.'),
    ],
    complexity: { time: 'O(N·M)', space: 'O(N·M)', reason: 'Every cell is copied once and added once; the flat copy holds all N·M values.' },
  },
  optimal: {
    name: 'Add each cell straight into one total',
    idea: 'Walk the grid row by row and add each cell to a running total as you meet it. No copy is made. Time stays O(N·M), since every cell must be read; the only gain over flattening is that memory drops to O(1).',
    watch: ['total', 'r', 'c'],
    listing: `function solve({ matrix }) {
  let total = 0;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      total += matrix[r][c];
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the running total at 0.', 'An empty sum is 0, and every cell will be added to it.', 'One number is all the memory this version needs.', 'Starting from matrix[0][0] would need the loops to skip that cell.', 'Accumulating a sum.'),
      N(3, 'Visits each row r of the grid.', 'Every row holds cells that count towards the total.', 'r runs from 0 to the last row index.', 'Walking columns first gives the same total, just in another order.', 'The outer loop of a row-major walk.'),
      N(4, 'Visits each column c of row r.', 'Every cell of the row counts towards the total.', 'c runs from 0 to the row\'s last index.', 'Summing each row into its own variable first is an equal alternative.', 'The inner loop of a row-major walk.'),
      N(5, 'Adds the cell at (r, c) to the total.', 'The answer is the sum of all cells, so each one is added once.', 'Negative values lower the total, as they should.', 'Copying the cell somewhere first would only cost memory.', 'Accumulating a sum over a grid.'),
      N(8, 'Returns the total of all cells.', 'Both loops are done, so every cell has been added.', 'The largest possible size is 2,500 cells of ±100, far inside number range.', 'A reduce over rows of reduces gives the same number.', 'The end of a full grid walk.'),
    ],
    complexity: { time: 'O(N·M)', space: 'O(1)', reason: 'Every one of the N·M cells is read once; only the total and two counters are stored.' },
  },
  teaching: {
    statement: 'You are given a rectangular grid of whole numbers with N rows and M columns; some numbers may be negative. Return the sum of all the numbers in the grid.',
    inputFormat: 'matrix: N rows of M whole numbers each, one row per line.',
    outputFormat: 'One number: the total of every cell.',
    intuition: 'A grid is just N rows of numbers. Two nested loops reach every cell exactly once, so adding each cell to a single running total gives the answer without storing anything else.',
    bruteForce: 'Flatten the grid into a new list, then sum the list: O(N·M) time and O(N·M) extra memory.',
    optimal: 'Nested loops adding straight into one total: O(N·M) time, O(1) memory. Every cell has to be read, so the time cannot drop below O(N·M).',
    edgeCases: ['A 1 × 1 grid → the answer is that one cell.', 'Negative cells lower the total, which may end below zero.', 'A single row or a single column behaves like an ordinary array sum.', 'Positive and negative cells can cancel out to exactly 0.'],
    mistakes: ['Using matrix.length for the inner loop as well, which breaks on grids that are not square.', 'Resetting the total inside the row loop, which returns only the last row\'s sum.', 'Swapping r and c when indexing, matrix[c][r], which fails on non-square grids.'],
    hints: ['How would you add up one row?', 'Now do that for every row, but keep a single total.'],
    interview: 'A warm-up: write the nested loops, mention O(N·M) time is required because each cell must be read, and check non-square grids and negative values.',
  },
  examples: [
    { name: 'Two by three', raw: { matrix: '1 2 3\n4 5 6' }, why: 'A plain non-square grid: 1 + 2 + … + 6 = 21.' },
    { name: 'Negatives cancel', raw: { matrix: '5 -5\n-3 3\n7 -7' }, why: 'Every positive has a matching negative, so the total is 0.' },
    { name: 'One cell', raw: { matrix: '-42' }, why: 'The smallest grid; its only value is the answer.' },
    { name: 'One column', raw: { matrix: '10; -20; 30' }, why: 'Each row has one cell, so the inner loop runs once per row: 20.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, MAX);
    const cols = randInt(rand, 1, MAX);
    const hi = rand() < 0.5 ? 9 : 100;
    const lines = Array.from({ length: rows }, () => Array.from({ length: cols }, () => randInt(rand, -hi, hi)).join(' '));
    return { matrix: lines.join('\n') };
  },
});
