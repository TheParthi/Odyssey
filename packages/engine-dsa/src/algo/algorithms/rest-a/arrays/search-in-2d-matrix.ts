import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly matrix: number[][];
  readonly x: number;
}

const MAX = 5;
const LIMIT = 100000;

const header = solveNote(
  'returns true when the value x appears anywhere in the grid, and false otherwise',
  'matrix and x',
  'A plain function is enough: the grid is only read and one yes/no answer comes back.',
  'Looking a value up in any table that has no order: a seating plan, a game board, a sheet of readings.',
);

function parseMatrix(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('matrix', 'Enter the grid: one row per line (or rows separated by ;), whole numbers separated by spaces or commas.');
  if (lines.length > MAX) return err('matrix', `The grid has ${S(lines.length)} rows; the limit here is ${S(MAX)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^-?\d+$/.test(p) || Math.abs(Number(p)) > LIMIT);
    if (bad !== undefined) return err('matrix', `Row ${S(i + 1)}: "${bad}" is not a whole number from -${S(LIMIT)} to ${S(LIMIT)}.`);
    if (parts.length > MAX) return err('matrix', `Row ${S(i + 1)} has ${S(parts.length)} numbers; the limit here is ${S(MAX)}.`);
    if (i > 0 && parts.length !== rows[0]?.length) return err('matrix', `Row ${S(i + 1)} has ${S(parts.length)} numbers; row 1 has ${S(rows[0]?.length ?? 0)}. Every row must be the same width.`);
    rows.push(parts.map((p): number => (Number(p) === 0 ? 0 : Number(p))));
  }
  return { ok: true, input: rows };
}

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

/** The grid with the cell being read lit, cells already read marked done, and a match shown on. */
function picture(v: Vars, input: In, line: number): Viz {
  const r = at(v['r']);
  const c = at(v['c']);
  const cols = input.matrix[0]?.length ?? 0;
  const ok = r !== null && c !== null && r < input.matrix.length && c < cols;
  const pos = ok ? r * cols + c : r !== null && r < input.matrix.length ? r * cols : r === null && line > 2 ? input.matrix.length * cols : -1;
  return gridViz(
    input.matrix.map((row) => row.map((value) => S(value))),
    {
      tones: input.matrix.map((row, i) => row.map((value, j) => (i * cols + j === pos && ok ? (value === input.x ? ('on' as const) : ('muted' as const)) : i * cols + j < pos ? ('done' as const) : ('plain' as const)))),
      current: ok ? [r, c] : null,
      depsLabel: `cells already compared with x = ${S(input.x)}`,
    },
  );
}

export const searchIn2dMatrix = problem<In, boolean>({
  id: 'search-in-2d-matrix',
  title: 'Search in 2D Matrix',
  source: restCredit(1419, 'Search in 2D Matrix', [tufPage('search-in-2d-matrix', 'Search in 2D Matrix')]),
  family: 'array',
  catalogueIds: ['t1419'],
  fields: [
    { name: 'matrix', label: 'Grid', hint: '1 to 5 rows, one per line (or separated by ;). Each row has the same 1 to 5 whole numbers from -100000 to 100000, in any order.' },
    { name: 'x', label: 'x', hint: 'The value to look for: a whole number from -100000 to 100000.' },
  ],
  limits: '1–5 rows and 1–5 columns, values and x from -100000 to 100000. (The original allows 100 × 100; five by five keeps every cell visible.) The grid has no particular order.',
  parse(raw): Parsed<In> {
    const m = parseMatrix(raw['matrix']);
    if (!m.ok) return m;
    const x = intValue(raw['x'], 'x', -LIMIT, LIMIT);
    if (!x.ok) return x;
    return { ok: true, input: { matrix: m.input, x: x.input } };
  },
  oracle({ matrix, x }) {
    return matrix.some((row) => row.indexOf(x) !== -1);
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: picture,
  brute: {
    name: 'Copy every value into a set, then ask the set',
    idea: 'Walk the whole grid and put every value into a Set, then ask the set whether x is in it. It always reads every cell, even when x sits in the first one, and it keeps a second copy of up to N·M values.',
    watch: ['seen', 'r', 'c'],
    listing: `function solve({ matrix, x }) {
  const seen = new Set();
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      seen.add(matrix[r][c]);
    }
  }
  return seen.has(x);
}`,
    notes: [
      header,
      N(2, 'Creates seen, an empty set of the values met so far.', 'A set answers "is this value here?" in one step once it is filled.', 'new Set() starts empty; repeated values are stored once.', 'An array with includes would work but each lookup scans it again.', 'Building a lookup table before answering questions.'),
      N(3, 'Visits each row index r from the top.', 'Every row may hold x, so none can be skipped.', 'r runs from 0 to matrix.length - 1.', 'for...of over the rows gives the rows without their index.', 'The outer loop of a row-by-row walk.'),
      N(4, 'Visits each column index c of row r from the left.', 'Every cell in the row has to be copied into the set.', 'c runs from 0 to the row length - 1; all rows have the same width.', 'matrix[r].forEach would hide the index from the trace.', 'The inner loop of a row-by-row walk.'),
      N(5, 'Adds the value in cell (r, c) to seen.', 'The set must hold every value before it is asked about x.', 'Set.add ignores a value that is already there.', 'Comparing with x here instead is the optimal version, which can stop early.', 'Filling a set from a collection.'),
      N(8, 'Returns whether x is among the values seen.', 'The set now holds every value of the grid.', 'Set.has answers in constant time on average.', 'Returning seen.size would answer a different question.', 'Answering a membership question from a set.'),
    ],
    complexity: { time: 'O(N·M)', space: 'O(N·M)', reason: 'Every one of the N·M cells is read and stored once, whatever x is; the set may hold all N·M values.' },
  },
  optimal: {
    name: 'Compare each cell with x and stop at the first match',
    idea: 'With no order in the grid, any cell could hold x, so the cells must be read; but the search can stop the moment one equals x. Nothing is stored except the two loop indexes.',
    watch: ['r', 'c'],
    listing: `function solve({ matrix, x }) {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] === x) {
        return true;
      }
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Visits each row index r from the top.', 'With no order in the grid, x could be in any row.', 'r runs from 0 to matrix.length - 1.', 'Binary search needs sorted rows, which this grid does not promise.', 'The outer loop of a row-by-row search.'),
      N(3, 'Visits each column index c of row r from the left.', 'Every cell of the row is a candidate.', 'c runs from 0 to the row length - 1.', 'matrix[r].includes(x) checks a row in one call but hides the cells from the trace.', 'The inner loop of a row-by-row search.'),
      N(4, 'Checks whether the cell (r, c) holds x.', 'This is the only test that can prove x is present.', 'Strict equality between two whole numbers.', 'Loose == would also work for numbers but invites type surprises elsewhere.', 'The comparison step of a linear search.'),
      N(5, 'Returns true at the first match.', 'One match is enough; the remaining cells cannot change the answer.', 'Leaves both loops at once.', 'Setting a flag and breaking twice is longer and easier to get wrong.', 'Early exit from a search.'),
      N(9, 'Returns false after every cell was compared.', 'Reaching this line means no cell equalled x.', 'Only runs when both loops finished without a match.', 'Returning inside the loop on a mismatch would stop after one cell, a common bug.', 'The "not found" result of a linear search.'),
    ],
    complexity: { time: 'O(N·M)', space: 'O(1)', reason: 'In the worst case (x absent or in the last cell) all N·M cells are compared; only two indexes are kept.' },
  },
  teaching: {
    statement: 'You are given a grid of whole numbers with N rows and M columns, in no particular order, and a value x. Report true if x appears in at least one cell of the grid, and false if it appears nowhere.',
    inputFormat: 'matrix: the grid, one row per line, values separated by spaces. x: the value to look for.',
    outputFormat: 'true if x is in the grid, otherwise false.',
    intuition: 'Because the grid has no order, no cell can be ruled out without looking at it. Read the cells one by one and stop as soon as one equals x.',
    bruteForce: 'Copy all values into a set and then ask the set about x: O(N·M) time and O(N·M) extra memory, and it never stops early.',
    optimal: 'A row-by-row linear search that returns true at the first match: O(N·M) time in the worst case and O(1) extra memory.',
    edgeCases: ['x is negative, or the grid holds negative values: equality works the same way.', 'A 1 × 1 grid: the single cell is either x or not.', 'x sits in the very last cell, or is absent: every cell must be read.', 'x appears more than once: the answer is still just true.'],
    mistakes: ['Returning false as soon as one cell differs from x, inside the loop.', 'Assuming the rows are sorted and using binary search on a grid that has no order.', 'Mixing up rows and columns when the grid is not square.'],
    hints: ['Can you rule out any cell without looking at it, if the grid has no order?', 'When can you stop early, and when must you look at every cell?'],
    interview: 'Ask first whether the grid is sorted. If not, a linear scan with an early exit is optimal at O(N·M). If rows are sorted and each row starts above the previous one, it becomes a binary search over N·M cells; if rows and columns are sorted separately, a staircase walk from a corner takes O(N + M).',
  },
  examples: [
    { name: 'Found in the middle', raw: { matrix: '4 9 2\n7 5 1', x: '5' }, why: 'x is in row 2, column 2: the scan stops there without reading the last cell.' },
    { name: 'Not present', raw: { matrix: '8 3\n6 11\n-2 0', x: '12' }, why: 'Every cell is compared before the answer false is certain.' },
    { name: 'Negative values', raw: { matrix: '9 -40\n2 6', x: '-40' }, why: 'A negative x is found the same way; the grid is not sorted.' },
    { name: 'One cell', raw: { matrix: '3', x: '-3' }, why: 'The smallest grid: 3 is not -3, so the answer is false.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, MAX);
    const cols = randInt(rand, 1, MAX);
    const span = rand() < 0.5 ? 9 : LIMIT;
    const grid = Array.from({ length: rows }, (): number[] => Array.from({ length: cols }, (): number => randInt(rand, -span, span)));
    const pick = rand();
    const x = pick < 0.5 ? (grid[randInt(rand, 0, rows - 1)]?.[randInt(rand, 0, cols - 1)] ?? 0) : randInt(rand, -span, span);
    return { matrix: grid.map((row) => row.join(' ')).join('\n'), x: S(x) };
  },
});
