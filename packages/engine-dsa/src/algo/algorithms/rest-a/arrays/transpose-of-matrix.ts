import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gfg, gridViz, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly mat: number[][];
}

const TITLE = 'Transpose of Matrix';
const MAX = 4;
const LIM = 99;

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const header = solveNote(
  'returns the transpose of mat: a new grid whose row j is column j of mat',
  'mat, a grid of n rows and m columns',
  'A plain function is enough: the answer is one new grid built from the old one.',
  'Turning rows of records into columns, matrix maths, and rotating images (transpose, then reverse).',
);

function parseGrid(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('mat', 'Enter the matrix: rows separated by ; (or new lines), whole numbers in a row separated by spaces or commas.');
  if (lines.length > MAX) return err('mat', `The matrix has ${S(lines.length)} rows; the limit here is ${S(MAX)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^-?\d+$/.test(p) || Math.abs(Number(p)) > LIM);
    if (bad !== undefined) return err('mat', `Row ${S(i + 1)}: "${bad}" is not a whole number from -${S(LIM)} to ${S(LIM)}.`);
    if (parts.length > MAX) return err('mat', `Row ${S(i + 1)} has ${S(parts.length)} numbers; the limit here is ${S(MAX)}.`);
    if (i > 0 && parts.length !== rows[0]?.length) return err('mat', `Row ${S(i + 1)} has ${S(parts.length)} numbers but row 1 has ${S(rows[0]?.length ?? 0)}. Every row must be the same width.`);
    rows.push(parts.map((p): number => (Number(p) === 0 ? 0 : Number(p))));
  }
  return { ok: true, input: rows };
}

/**
 * The source matrix on the left, a gap column, and the result (m rows × n columns) on the right.
 * `filled(r, c)` says whether result cell (r, c) has been written; `src` / `dst` are the cells the step touches.
 */
function picture(input: In, value: (r: number, c: number) => number | null, src: readonly [number, number] | null, dst: readonly [number, number] | null): Viz {
  const n = input.mat.length;
  const m = input.mat[0]?.length ?? 0;
  const height = Math.max(n, m);
  const cells: string[][] = [];
  const tones: Tone[][] = [];
  for (let r = 0; r < height; r++) {
    const row: string[] = [];
    const tone: Tone[] = [];
    for (let c = 0; c < m; c++) {
      const inside = r < n;
      row.push(inside ? S(input.mat[r]?.[c] ?? '') : '');
      tone.push(!inside ? 'off' : src !== null && src[0] === r && src[1] === c ? 'on' : 'plain');
    }
    row.push('→');
    tone.push('off');
    for (let c = 0; c < n; c++) {
      const inside = r < m;
      const x = inside ? value(r, c) : null;
      row.push(x === null ? '' : S(x));
      tone.push(!inside ? 'off' : dst !== null && dst[0] === r && dst[1] === c ? 'on' : x === null ? 'muted' : 'done');
    }
    cells.push(row);
    tones.push(tone);
  }
  const colLabels = [...Array.from({ length: m }, (_, c) => `mat ${S(c)}`), '', ...Array.from({ length: n }, (_, c) => `res ${S(c)}`)];
  return gridViz(cells, {
    rowLabels: Array.from({ length: height }, (_, r) => S(r)),
    colLabels,
    tones,
    current: dst === null ? null : [dst[0], m + 1 + dst[1]],
    deps: src === null ? [] : [src],
    depsLabel: 'the cell of mat being read; the lit cell on the right is the result cell being written',
  });
}

const numOr = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const transposeOfMatrix = problem<In, number[][]>({
  id: 'transpose-of-matrix',
  title: TITLE,
  source: restCredit(1416, TITLE, [tufPage('transpose-of-matrix', TITLE), gfg('transpose-of-matrix-1587115621', 'Transpose of Matrix')]),
  family: 'array',
  catalogueIds: ['t1416'],
  fields: [{ name: 'mat', label: 'mat', hint: `Rows separated by ; — whole numbers from -${S(LIM)} to ${S(LIM)}. Up to ${S(MAX)} rows and ${S(MAX)} columns; the matrix need not be square.` }],
  limits: `1 to ${S(MAX)} rows and 1 to ${S(MAX)} columns, values from -${S(LIM)} to ${S(LIM)}. (The original allows up to 100 rows and 100 columns with values from -100,000 to 100,000; the small limits keep every step readable.)`,
  parse(raw): Parsed<In> {
    const g = parseGrid(raw['mat']);
    if (!g.ok) return g;
    return { ok: true, input: { mat: g.input } };
  },
  oracle({ mat }) {
    return (mat[0] ?? []).map((_, c) => mat.map((row) => row[c] ?? 0));
  },
  format: (o) => o.map((row) => row.join(' ')).join('; '),
  pic: (_v, input) => picture(input, () => null, null, null),
  brute: {
    name: 'Search the whole matrix for each result cell',
    idea: 'Build the result one cell at a time. For result cell (r, c), scan every cell (i, j) of mat and copy the one whose row is c and whose column is r. It spells out the rule "result[r][c] = mat[c][r]" by searching for it, which costs a full scan per cell.',
    watch: ['n', 'm', 'res', 'r', 'row', 'c', 'i', 'j'],
    pic: (v: Vars, input: In, line: number) => {
      const res = Array.isArray(v['res']) ? (v['res'] as number[][]) : [];
      const row = Array.isArray(v['row']) ? (v['row'] as number[]) : [];
      const r = numOr(v['r']);
      const value = (rr: number, cc: number): number | null => (rr < res.length ? (res[rr]?.[cc] ?? null) : rr === r && line !== 16 ? (row[cc] ?? null) : null);
      const i = numOr(v['i']);
      const j = numOr(v['j']);
      const c = numOr(v['c']);
      const src = i !== null && j !== null ? ([i, j] as const) : null;
      const dst = r !== null && c !== null ? ([r, c] as const) : null;
      return picture(input, value, src, dst);
    },
    listing: `function solve({ mat }) {
  const n = mat.length;
  const m = mat[0].length;
  const res = [];
  for (let r = 0; r < m; r++) {
    const row = [];
    for (let c = 0; c < n; c++) {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
          if (i === c && j === r) {
            row.push(mat[i][j]);
          }
        }
      }
    }
    res.push(row);
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Counts the rows of mat as n.', 'The result has one column for every row of mat.', 'mat.length is the number of inner arrays, one per row.', 'Reading mat.length inside every loop works too but hides the shape.', 'Naming a grid\'s dimensions before looping over it.'),
      N(3, 'Counts the columns of mat as m.', 'The result has one row for every column of mat.', 'Every row has the same width, so the first row\'s length is the column count.', 'Checking every row\'s length is only needed when rows may differ.', 'Reading the width of a rectangular grid.'),
      N(4, 'Starts the result as an empty list of rows.', 'Rows are added one by one as each is finished.', 'Each finished row is pushed onto the end.', 'Pre-sizing the result (the optimal approach) avoids growing it.', 'Building a grid row by row.'),
      N(5, 'Walks the result rows r, one for each column of mat.', 'The result is m rows tall because each of its rows is one column of mat.', 'r runs from 0 to m − 1.', 'Looping r up to n instead is the classic bug for non-square input.', 'Outer loop of a grid built row by row.'),
      N(6, 'Starts an empty list for result row r.', 'Its cells are collected one at a time and then added to the result.', 'A fresh array each pass so rows never share storage.', 'Reusing one array for every row would make all rows the same object.', 'Collecting one row of output.'),
      N(7, 'Walks the result columns c, one for each row of mat.', 'Result row r has n cells: one from each row of mat.', 'c runs from 0 to n − 1.', 'Using m here would give the wrong width whenever n and m differ.', 'Inner loop over the cells of one output row.'),
      N(8, 'Scans every row i of mat looking for the source cell.', 'The brute force does not use the rule directly; it searches for the cell that fits it.', 'i runs over all n rows each time.', 'Reading mat[c][r] directly skips the whole search (the optimal approach).', 'Linear search used to make a rule visible.'),
      N(9, 'Scans every column j of row i.', 'Together with i this visits every cell of mat once per result cell.', 'j runs over all m columns.', 'Stopping early after the match would save time but not change the order of growth much.', 'A full scan of a grid inside another loop.'),
      N(10, 'Checks whether cell (i, j) of mat is the one result cell (r, c) needs.', 'The transpose rule is result[r][c] = mat[c][r], so the source row is c and the source column is r.', 'Both coordinates must match; exactly one cell passes per result cell.', 'Swapping the roles (i === r && j === c) would copy mat unchanged.', 'Matching coordinates under a swap.'),
      N(11, 'Copies the matching value into result row r.', 'That value is the result cell (r, c).', 'push adds it at position c because the c loop runs in order.', 'Assigning row[c] directly would make the position explicit.', 'Filling an output row left to right.'),
      N(16, 'Adds the finished row r to the result.', 'Row r now holds column r of mat, read from top to bottom.', 'push appends it after the rows already done.', 'Pushing before the row is filled works too because arrays are shared by reference, but reads worse.', 'Committing a finished row.'),
      N(18, 'Returns the result, m rows of n numbers each.', 'Every result cell has been filled exactly once.', 'The new grid is returned; mat is left as it was.', 'Transposing in place only works for square matrices.', 'The end of building a new grid.'),
    ],
    complexity: { time: 'O((N·M)^2)', space: 'O(N·M)', reason: 'Each of the N·M result cells scans all N·M cells of mat; the result itself takes N·M slots.' },
  },
  optimal: {
    name: 'One pass, writing each cell to its mirrored place',
    idea: 'Make an empty result of m rows and n columns, then read mat once in normal order. Each value at (i, j) goes straight to (j, i) of the result. Every cell is read once and written once, which is the least any method can do because every value must appear in the answer.',
    watch: ['n', 'm', 'res', 'i', 'j'],
    pic: (v: Vars, input: In, line: number) => {
      const n = input.mat.length;
      const m = input.mat[0]?.length ?? 0;
      const res = Array.isArray(v['res']) ? (v['res'] as number[][]) : [];
      const i = numOr(v['i']);
      const j = numOr(v['j']);
      const done = line === 10 ? n * m : i === null ? 0 : j === null ? i * m : i * m + j + (line === 7 ? 1 : 0);
      const value = (r: number, c: number): number | null => (c * m + r < done ? (res[r]?.[c] ?? null) : null);
      const src = i !== null && j !== null && line !== 10 ? ([i, j] as const) : null;
      return picture(input, value, src, src === null ? null : [src[1], src[0]]);
    },
    listing: `function solve({ mat }) {
  const n = mat.length;
  const m = mat[0].length;
  const res = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      res[j][i] = mat[i][j];
    }
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Counts the rows of mat as n.', 'n becomes the width of every result row.', 'mat.length is the number of rows.', 'Using one size for both sides only works for square matrices.', 'Naming grid dimensions up front.'),
      N(3, 'Counts the columns of mat as m.', 'm becomes the number of result rows.', 'All rows share one width, so row 0 is enough to measure it.', 'mat[0].length is safe here because there is always at least one row.', 'Reading a rectangular grid\'s width.'),
      N(4, 'Makes the result grid: m rows, each with n zero cells.', 'Every cell will be overwritten, so it only needs the right shape first.', 'Array.from calls the small function once per row, giving each row its own array.', 'new Array(m).fill(new Array(n)) would make every row the same shared array, a classic bug.', 'Allocating a 2D array of a known shape.'),
      N(5, 'Walks the rows i of mat.', 'Reading mat in its natural order touches each value once.', 'i runs from 0 to n − 1.', 'Walking the result in order instead (reading mat column-wise) is equally fast.', 'Outer loop of a full grid pass.'),
      N(6, 'Walks the columns j of row i.', 'Every cell (i, j) of mat must be placed in the result.', 'j runs from 0 to m − 1.', 'Looping j only above the diagonal is for in-place transposes of square grids.', 'Inner loop of a full grid pass.'),
      N(7, 'Writes the value at (i, j) of mat into (j, i) of the result.', 'That swap of row and column is exactly what a transpose means.', 'Row j of the result fills up from left to right as i grows.', 'res[i][j] = mat[j][i] is the same rule written from the other side; it reads mat column-wise.', 'Mirroring a grid across its main diagonal.'),
      N(10, 'Returns the finished result grid.', 'All n·m cells have been written once.', 'The new grid is returned; mat is unchanged.', 'An in-place swap would save the extra grid but needs n = m.', 'The end of a full grid pass.'),
    ],
    complexity: { time: 'O(N·M)', space: 'O(N·M)', reason: 'Each of the N·M values is read once and written once, and the result grid holds N·M values.' },
  },
  teaching: {
    statement: 'You are given a grid of whole numbers, mat, with n rows and m columns (n and m may differ). Return its transpose: a new grid with m rows and n columns in which the value at row j, column i equals the value at row i, column j of mat. In other words, the first column of mat becomes the first row of the answer, and so on.',
    inputFormat: `mat: rows separated by ; (or new lines), the numbers in a row separated by spaces or commas. 1 to ${S(MAX)} rows, 1 to ${S(MAX)} columns, every row the same width, values from -${S(LIM)} to ${S(LIM)}.`,
    outputFormat: 'The transposed grid written the same way: rows separated by "; ", numbers in a row separated by single spaces.',
    intuition: 'Picture folding the grid along the line from its top-left corner downwards to the right. Every value moves to the place where its row number and column number are swapped, so reading a column of mat top to bottom gives a row of the answer.',
    bruteForce: 'For each result cell (r, c), search all of mat for the cell at row c, column r and copy it: O((N·M)²) time.',
    optimal: 'Allocate an m × n result and walk mat once, writing mat[i][j] to res[j][i]: O(N·M) time and O(N·M) space for the answer.',
    edgeCases: ['A single row becomes a single column, and a single column becomes a single row.', 'A 1 × 1 grid is its own transpose.', 'Values can be negative; they move like any other value.', 'For a square grid the main diagonal stays where it is.'],
    mistakes: ['Making the result n × m instead of m × n, which breaks every non-square input.', 'Filling a 2D array with one shared row array, so writing one row changes them all.', 'Swapping in place on a rectangular grid, where the mirrored cell does not exist.'],
    hints: ['Where does the value at row 0, column 2 end up?', 'If mat is 2 × 3, what shape is the answer?', 'Can you write each value to its new home while reading mat once?'],
    interview: 'State the shape change first (n × m becomes m × n), then the rule res[j][i] = mat[i][j]. Mention that an in-place transpose is possible only for square matrices (swap above the diagonal) and that transpose plus row reversal rotates an image by 90 degrees.',
  },
  examples: [
    { name: 'Wide grid', raw: { mat: '1 2 3; 4 5 6' }, why: 'A 2 × 3 grid becomes 3 × 2: each column turns into a row.' },
    { name: 'Square with negatives', raw: { mat: '5 -1 7; 0 3 -8; 2 9 -4' }, why: 'The diagonal 5, 3, -4 stays put; negative values move like any other.' },
    { name: 'Single row', raw: { mat: '6 -2 4 8' }, why: 'One row becomes one column of four rows.' },
    { name: 'Single cell', raw: { mat: '-7' }, why: 'The smallest grid is its own transpose.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.4 ? 2 : MAX);
    const m = randInt(rand, 1, rand() < 0.4 ? 2 : MAX);
    const rows: string[] = [];
    for (let i = 0; i < n; i++) {
      const row: number[] = [];
      for (let j = 0; j < m; j++) row.push(randInt(rand, -20, 20));
      rows.push(row.join(' '));
    }
    return { mat: rows.join('; ') };
  },
});
