import { err, intList, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { arrayViz, gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Odyssey Sheet, Arrays FAQs (Medium), positions 109, 110 and 113: rotate a square matrix a
 * quarter turn clockwise, set matrix zeroes, and 4 Sum. Positions 111, 112 and 114 (Two Sum,
 * 3 Sum, sort 0s/1s/2s) were built earlier and are upgraded in their own files.
 */

const S = String;
type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
type Cell = readonly [number, number];
type Matrix = number[][];

const get = (m: ReadonlyArray<ReadonlyArray<number>>, i: number, j: number): number => m[i]?.[j] ?? 0;
function put(m: Matrix, i: number, j: number, v: number): void {
  const row = m[i];
  if (row !== undefined) row[j] = v;
}
const rowText = (r: ReadonlyArray<number>): string => `[${r.join(', ')}]`;
const fmtMatrix = (m: Matrix): string => m.map(rowText).join(' ');

/** Rows on separate lines, numbers in a row separated by spaces or commas. */
function intGrid(
  raw: string | undefined,
  field: string,
  o: { maxR: number; maxC: number; lo: number; hi: number; square: boolean },
): Parsed<Matrix> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err(field, 'Enter at least one row: whole numbers separated by spaces or commas, one row per line.');
  if (lines.length > o.maxR) return err(field, `${S(lines.length)} rows is over the limit of ${S(o.maxR)}.`);
  const rows: Matrix = [];
  for (const [i, line] of lines.entries()) {
    const r = intList(line, field, { min: 1, max: o.maxC, lo: o.lo, hi: o.hi });
    if (!r.ok) return err(field, `Row ${S(i + 1)}: ${r.errors[0]?.message ?? 'not a list of whole numbers.'}`);
    rows.push(r.input);
  }
  const width = rows[0]?.length ?? 0;
  const bad = rows.findIndex((r) => r.length !== width);
  if (bad >= 0) return err(field, `Row ${S(bad + 1)} has ${S(rows[bad]?.length ?? 0)} numbers; row 1 has ${S(width)}. Every row must be the same width.`);
  if (o.square && width !== rows.length) return err(field, `The matrix must be square: it has ${S(rows.length)} rows but ${S(width)} columns.`);
  return { ok: true, input: rows };
}

function genGrid(rand: () => number, r: number, c: number, lo: number, hi: number, zeroChance: number): string {
  return Array.from({ length: r }, () => Array.from({ length: c }, () => (rand() < zeroChance ? 0 : randInt(rand, lo, hi))).join(' ')).join('\n');
}

/** One matrix, with a tone per cell. */
function matPic(
  m: ReadonlyArray<ReadonlyArray<number>>,
  o: { cur?: Cell | null; on?: Cell[]; deps?: Cell[]; depsLabel?: string; tone?: (i: number, j: number) => Tone } = {},
): Viz {
  const isOn = (i: number, j: number) => (o.on ?? []).some(([a, b]) => a === i && b === j);
  const tones = m.map((row, i) => row.map((_, j): Tone => (isOn(i, j) ? 'on' : (o.tone?.(i, j) ?? 'plain'))));
  return gridViz(m.map((r) => r.map(S)), { tones, current: o.cur ?? null, deps: o.deps ?? [], depsLabel: o.depsLabel ?? 'read to compute it' });
}

/** Two matrices of the same shape side by side, with an empty column between them. */
function pairPic(
  left: ReadonlyArray<ReadonlyArray<number>>,
  right: ReadonlyArray<ReadonlyArray<number>>,
  o: { lh?: Cell | null; rh?: Cell | null; tone?: (i: number, j: number) => Tone; labels: readonly [string, string]; depsLabel: string },
): Viz {
  const w = (left[0] ?? []).length;
  const cells = left.map((row, i) => [...row.map(S), '', ...(right[i] ?? []).map(S)]);
  const tones = left.map((row, i) => [
    ...row.map((_, j): Tone => (o.lh !== undefined && o.lh !== null && o.lh[0] === i && o.lh[1] === j ? 'on' : 'plain')),
    'muted' as const,
    ...(right[i] ?? []).map((_, j): Tone => (o.rh !== undefined && o.rh !== null && o.rh[0] === i && o.rh[1] === j ? 'on' : (o.tone?.(i, j) ?? 'plain'))),
  ]);
  const colLabels = [...Array.from({ length: w }, (_, j) => `${o.labels[0]} ${S(j)}`), '', ...Array.from({ length: w }, (_, j) => `${o.labels[1]} ${S(j)}`)];
  return gridViz(cells, {
    colLabels,
    tones,
    current: o.rh !== undefined && o.rh !== null ? [o.rh[0], w + 1 + o.rh[1]] : null,
    deps: o.lh !== undefined && o.lh !== null ? [o.lh] : [],
    depsLabel: o.depsLabel,
  });
}

// ───────────────────────────── 109 · Rotate matrix by 90 degrees ─────────────────────────────

interface MatIn {
  readonly matrix: Matrix;
}

const rotBrute: Approach<MatIn, Matrix> = {
  key: 'brute',
  name: 'Copy each cell into a new matrix',
  idea: 'Make a second n × n matrix and write every input cell (i, j) straight to its turned position (j, n − 1 − i). Easy to get right, but it needs n² extra cells of memory.',
  listing: `function solve({ matrix }) {
  const n = matrix.length;
  const out = matrix.map((row) => row.map(() => 0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[j][n - 1 - i] = matrix[i][j];
    }
  }
  return out;
}`,
  syntaxLines: [7, 8, 10],
  notes: [
    N(1, 'Declares solve, which returns the matrix turned a quarter turn clockwise.', 'The playground and the tests call solve with the parsed square matrix.', 'The input object is destructured so the matrix can be used by name.', 'A plain function keeps the idea visible; a class would add nothing here.', 'Any transform of a square grid of numbers.'),
    N(2, 'Reads the side length n of the square matrix.', 'Every target position is written in terms of n.', 'matrix.length counts the rows; the matrix is square, so it is also the column count.', 'matrix[0].length gives the same number for a square input.', 'Any algorithm over a square grid.'),
    N(3, 'Creates a new n × n matrix filled with zeros.', 'The turned values go into it, so no input value is overwritten before it is moved.', 'map over each row builds a fresh row of the same length, all zeros.', 'Writing straight into the input would destroy cells that have not been moved yet.', 'Transforms where the source must stay readable.'),
    N(4, 'Walks every row i of the input matrix.', 'Every cell has to be moved exactly once.', 'i runs from 0 up to n − 1, one row at a time.', 'Any row order works here, because nothing in the input is overwritten.', 'Visiting every cell of a matrix row by row.'),
    N(5, 'Walks every column j of the current row.', 'With the outer loop this reaches all n² cells of the matrix.', 'j runs from 0 up to n − 1 inside each row.', 'Nothing simpler visits every cell exactly once.', 'Row-major traversal of a two-dimensional array.'),
    N(6, 'Writes input cell (i, j) into output cell (j, n − 1 − i).', 'In a clockwise turn, row i becomes column n − 1 − i and column j becomes row j.', 'The top row (i = 0) lands in the last column; the left column (j = 0) lands in the top row.', 'Checking one corner (top-left goes to top-right) is the quickest way to trust the formula.', 'Rotating or reflecting grid coordinates.'),
    N(9, 'Returns the new matrix holding the clockwise turn.', 'Every input cell has been written to its turned position.', 'A plain return of the second matrix; the input is untouched.', 'The in-place approach returns the input itself instead, with no second matrix.', 'The end of a copy-based transform.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'Each of the n² cells is read once and written once, into a second n × n matrix.' },
  run({ matrix }, t) {
    const n = matrix.length;
    t.emit('size', 2, `n = ${S(n)}: the matrix is ${S(n)} × ${S(n)}.`, matPic(matrix), [['n', n]]);
    const out = matrix.map((row) => row.map(() => 0));
    const written = matrix.map((row) => row.map(() => false));
    const tone = (i: number, j: number): Tone => (written[i]?.[j] === true ? 'done' : 'off');
    const pic = (lh: Cell | null, rh: Cell | null) => pairPic(matrix, out, { lh, rh, tone, labels: ['in', 'out'], depsLabel: 'the input cell being copied' });
    t.emit('out', 3, `A new ${S(n)} × ${S(n)} matrix of zeros will receive the turned values.`, pic(null, null), [['out', out]]);
    for (let i = 0; i < n; i++) {
      t.emit('row', 4, `Row ${S(i)} of the input will become column ${S(n - 1 - i)} of the output.`, pic(null, null), [['i', i]]);
      for (let j = 0; j < n; j++) {
        t.emit('cell', 5, `Column ${S(j)}: input cell (${S(i)}, ${S(j)}) holds ${S(get(matrix, i, j))}.`, pic([i, j], null), [['i', i], ['j', j]]);
        put(out, j, n - 1 - i, get(matrix, i, j));
        const w = written[j];
        if (w !== undefined) w[n - 1 - i] = true;
        t.emit('write', 6, `${S(get(matrix, i, j))} goes to output cell (${S(j)}, ${S(n - 1 - i)}).`, pic([i, j], [j, n - 1 - i]), [['i', i], ['j', j], ['out', out]]);
      }
    }
    t.emit('return', 9, `The turned matrix is ${fmtMatrix(out)}.`, matPic(out, { tone: () => 'done' }), [['answer', out]]);
    return out;
  },
};

export const rotateMatrix: AlgorithmDef<MatIn, Matrix> = {
  id: 'rotate-matrix',
  title: 'Rotate a square matrix 90° clockwise',
  source: credit(70, 'Rotate matrix by 90 degrees', 109, 'rotate-matrix-by-90-degrees'),
  family: 'array',
  catalogueIds: ['t0070'],
  fields: [{ name: 'matrix', label: 'Matrix', hint: 'One row per line, numbers separated by spaces or commas. Square, up to 5 × 5, values -99 to 99.', multiline: true }],
  limits: 'A square matrix from 1 × 1 to 5 × 5, each value from -99 to 99. (The original allows up to 100 × 100 and values to ±10 000; five rows keep every move visible.)',
  parse(raw) {
    const m = intGrid(raw['matrix'], 'matrix', { maxR: 5, maxC: 5, lo: -99, hi: 99, square: true });
    return m.ok ? { ok: true, input: { matrix: m.input } } : m;
  },
  optimalName: 'Transpose, then reverse each row',
  approaches: [rotBrute],
  listing: `function solve({ matrix }) {
  const n = matrix.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      [matrix[i][j], matrix[j][i]] = [matrix[j][i], matrix[i][j]];
    }
  }
  for (let i = 0; i < n; i++) {
    matrix[i].reverse();
  }
  return matrix;
}`,
  syntaxLines: [6, 7, 10, 12],
  notes: [
    N(1, 'Declares solve, which turns the square matrix a quarter turn clockwise in place.', 'The playground and the tests call solve with the parsed matrix.', 'The matrix is changed in place and then returned so the result can be compared.', 'Building a new matrix is simpler but costs n² extra cells (the brute approach).', 'Image rotation and other in-place grid transforms.'),
    N(2, 'Reads the side length n of the square matrix.', 'Both loops and the mirror positions are written in terms of n.', 'matrix.length counts the rows; for a square matrix that is also the column count.', 'matrix[0].length gives the same number for a square input.', 'Any algorithm over a square grid.'),
    N(3, 'Walks each row i for the transpose step.', 'Transposing swaps every cell above the diagonal with its mirror below it.', 'i runs over every row from 0 to n − 1.', 'Stopping at n − 2 also works: the last row has nothing right of the diagonal.', 'Visiting the upper triangle of a square matrix.'),
    N(4, 'Visits only the cells right of the diagonal in row i.', 'Each mirror pair must be swapped exactly once; a second swap would undo the first.', 'j starts at i + 1, so cell (i, j) is always above the diagonal.', 'Starting j at 0 swaps every pair twice and leaves the matrix unchanged.', 'Pairwise work on symmetric positions.'),
    N(5, 'Swaps cell (i, j) with its mirror cell (j, i).', 'After every swap, row i holds what column i held before: the transpose.', 'Destructuring assignment exchanges both cells without a temporary variable.', 'A temporary variable does the same job in three lines.', 'Transposing a square matrix in place.'),
    N(8, 'Walks every row again for the second step.', 'A transpose is only a mirror; reversing each row turns that mirror into a clockwise turn.', 'i runs over all n rows of the transposed matrix.', 'Reversing the order of the rows instead would give an anticlockwise turn.', 'Building a rotation out of two simple transforms.'),
    N(9, 'Reverses row i in place.', 'The turned matrix must read the old first column from bottom to top along its top row.', 'Array reverse swaps the row\'s elements from both ends towards the middle.', 'A two-pointer swap loop does the same by hand and shows each swap.', 'Mirroring a row from left to right.'),
    N(11, 'Returns the same matrix, now turned clockwise.', 'Every row has been transposed and reversed, which together make a quarter turn.', 'The object returned is the input object, changed in place.', 'Returning nothing, as an in-place task may ask, is also fine; returning it lets the tests compare.', 'The end of an in-place transform.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The transpose touches each of about n² / 2 pairs once and the reversals touch every cell once; only loop counters are stored.' },
  run({ matrix }, t) {
    const m = matrix.map((r) => r.slice());
    const n = m.length;
    t.emit('size', 2, `n = ${S(n)}: the matrix is ${S(n)} × ${S(n)}.`, matPic(m), [['n', n]]);
    for (let i = 0; i < n; i++) {
      const done = (r: number, c: number): Tone => (r < i || c < i ? 'done' : 'plain');
      t.emit('row', 3, `Transpose row ${S(i)}: swap the cells right of the diagonal with their mirrors.`, matPic(m, { cur: [i, i], tone: done }), [['i', i]]);
      for (let j = i + 1; j < n; j++) {
        t.emit('pair', 4, `Pair cell (${S(i)}, ${S(j)}) = ${S(get(m, i, j))} with its mirror (${S(j)}, ${S(i)}) = ${S(get(m, j, i))}.`, matPic(m, { cur: [i, j], on: [[i, j], [j, i]], tone: done }), [['i', i], ['j', j]]);
        const x = get(m, i, j);
        put(m, i, j, get(m, j, i));
        put(m, j, i, x);
        t.emit('swap', 5, `Swapped: (${S(i)}, ${S(j)}) now holds ${S(get(m, i, j))} and (${S(j)}, ${S(i)}) holds ${S(get(m, j, i))}.`, matPic(m, { cur: [i, j], on: [[i, j], [j, i]], tone: done }), [['i', i], ['j', j], ['matrix', m]]);
      }
    }
    for (let i = 0; i < n; i++) {
      const finished = (r: number): Tone => (r < i ? 'done' : 'plain');
      t.emit('next', 8, `Row ${S(i)} of the transpose reads ${rowText(m[i] ?? [])}; reversing it finishes that row.`, matPic(m, { tone: (r) => (r === i ? 'on' : finished(r)) }), [['i', i]]);
      (m[i] ?? []).reverse();
      t.emit('reverse', 9, `Row ${S(i)} reversed: ${rowText(m[i] ?? [])}.`, matPic(m, { tone: (r) => (r <= i ? 'done' : 'plain') }), [['i', i], ['matrix', m]]);
    }
    t.emit('return', 11, `The matrix turned clockwise is ${fmtMatrix(m)}.`, matPic(m, { tone: () => 'done' }), [['answer', m]]);
    return m;
  },
  oracle({ matrix }) {
    // Read each output cell from where it came from: out[r][c] = in[n − 1 − c][r].
    const n = matrix.length;
    return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => get(matrix, n - 1 - c, r)));
  },
  format: fmtMatrix,
  teaching: {
    statement: 'Given a square matrix of whole numbers, turn it a quarter turn clockwise, changing the matrix itself rather than building a second one, and give back the turned matrix.',
    inputFormat: 'A square matrix, one row per line: from 1 × 1 up to 5 × 5, each value from -99 to 99.',
    outputFormat: 'The turned matrix, rows written left to right from top to bottom, e.g. [7, 4, 1] [8, 5, 2] [9, 6, 3].',
    intuition: 'After a clockwise turn the top row of the result is the old left column read from the bottom up. Mirroring across the diagonal (a transpose) turns columns into rows; reversing each row then fixes the reading direction.',
    bruteForce: 'Write every cell (i, j) into a new matrix at (j, n − 1 − i): O(n²) time and O(n²) extra memory.',
    optimal: 'Transpose in place by swapping each pair above the diagonal with its mirror, then reverse every row: O(n²) time, O(1) extra memory.',
    edgeCases: ['A 1 × 1 matrix is unchanged by the turn.', 'Negative values move exactly like positive ones.', 'The centre cell of an odd-sized matrix stays where it is.'],
    mistakes: ['Swapping across the whole matrix instead of only above the diagonal, so every pair is swapped twice and nothing changes.', 'Reversing the order of the rows instead of each row, which gives an anticlockwise turn.', 'Writing turned values straight into the input without a plan, overwriting cells that have not been moved yet.'],
    hints: ['Where does the top-left cell end up after a clockwise quarter turn? And the top-right one?', 'What simple operation turns every column into a row?', 'After that operation, is each row in the right order, or backwards?'],
    interview: 'Start with the coordinate rule (i, j) → (j, n − 1 − i) and the copy version, then show the in-place version as transpose plus row reversal, and mention that reversing the rows first and then transposing also works.',
  },
  examples: [
    { name: '3 × 3', raw: { matrix: '1 2 3\n4 5 6\n7 8 9' }, why: 'The standard picture: the left column 1, 4, 7 becomes the top row 7, 4, 1.' },
    { name: '4 × 4 with negatives', raw: { matrix: '5 -1 9 11\n2 4 -8 10\n13 3 6 7\n15 14 12 -16' }, why: 'An even size has no centre cell; negative values move like any other.' },
    { name: '1 × 1', raw: { matrix: '42' }, why: 'The smallest case: there is nothing to swap and the single row reverses to itself.' },
    { name: '2 × 2', raw: { matrix: '1 2\n3 4' }, why: 'One transpose swap, then two row reversals: [3, 1] [4, 2].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const hi = rand() < 0.4 ? 9 : 99;
    return { matrix: genGrid(rand, n, n, -hi, hi, 0) };
  },
};

// ───────────────────────────── 110 · Set Matrix Zeroes ─────────────────────────────

const zeroBrute: Approach<MatIn, Matrix> = {
  key: 'brute',
  name: 'Wipe rows and columns in a copy',
  idea: 'Copy the matrix, then for every zero found in the original, write zeros across its whole row and column in the copy. The original keeps telling which zeros were there at the start, but each zero costs a full row and column and the copy costs m × n memory.',
  listing: `function solve({ matrix }) {
  const m = matrix.length;
  const n = matrix[0].length;
  const copy = matrix.map((row) => row.slice());
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (matrix[i][j] === 0) {
        for (let c = 0; c < n; c++) copy[i][c] = 0;
        for (let r = 0; r < m; r++) copy[r][j] = 0;
      }
    }
  }
  return copy;
}`,
  syntaxLines: [10, 11, 12, 14],
  notes: [
    N(1, 'Declares solve, which returns the matrix with every row and column of a zero wiped.', 'The playground and the tests call solve with the parsed matrix.', 'The input object is destructured so the matrix can be used by name.', 'A plain function keeps the idea visible; a class would add nothing here.', 'Any transform of a grid of numbers.'),
    N(2, 'Reads the number of rows, m.', 'The outer scan and every column wipe run over m rows.', 'matrix.length counts the rows of the matrix.', 'Naming it m keeps the loop bounds short and readable.', 'Any algorithm over a rectangular grid.'),
    N(3, 'Reads the number of columns, n.', 'The inner scan and every row wipe run over n columns.', 'Every row has the same width, so row 0 gives it.', 'Naming it n keeps the loop bounds short and readable.', 'Any algorithm over a rectangular grid.'),
    N(4, 'Makes a copy of the matrix, row by row.', 'Zeros are written into the copy, so the original still shows only the zeros that were there at the start.', 'row.slice() copies each row; map collects the copies into a new matrix.', 'Wiping the original directly would make new zeros look like old ones and wipe too much.', 'Separating what is read from what is written.'),
    N(5, 'Walks every row i of the original.', 'A zero can be anywhere, so every row must be scanned.', 'i runs from 0 to m − 1.', 'Nothing simpler finds every zero in the matrix.', 'Row-major traversal of a matrix.'),
    N(6, 'Walks every column j of row i.', 'With the outer loop this looks at every cell once.', 'j runs from 0 to n − 1 inside each row.', 'Nothing simpler finds every zero in the matrix.', 'Row-major traversal of a matrix.'),
    N(7, 'Checks whether the original cell (i, j) is zero.', 'Only original zeros decide which rows and columns get wiped.', 'A strict equality test against 0 on the untouched original.', 'Reading the copy here would see zeros this loop wrote itself and wipe too much.', 'Deciding from a snapshot while writing elsewhere.'),
    N(8, 'Writes zero across the whole row i of the copy.', 'A zero at (i, j) means every cell in its row must become zero.', 'A one-line loop over every column c of row i.', 'Remembering the row and wiping later avoids repeating this for every zero in it (the better approach).', 'Spreading a mark along a row.'),
    N(9, 'Writes zero down the whole column j of the copy.', 'A zero at (i, j) also means every cell in its column must become zero.', 'A one-line loop over every row r of column j.', 'Remembering the column and wiping later avoids repeating this work.', 'Spreading a mark along a column.'),
    N(13, 'Returns the wiped copy.', 'Every original zero has wiped its row and its column.', 'A plain return of the second matrix; the input is untouched.', 'The in-place approaches return the input itself instead.', 'The end of a copy-based transform.'),
  ],
  complexity: { time: 'O(m·n·(m + n))', space: 'O(m·n)', reason: 'Each of the m·n cells may be a zero that wipes a row of n and a column of m; the copy holds m·n cells.' },
  run({ matrix }, t) {
    const m = matrix.length;
    const n = (matrix[0] ?? []).length;
    t.emit('rows', 2, `m = ${S(m)}: the matrix has ${S(m)} row(s).`, matPic(matrix), [['m', m]]);
    t.emit('cols', 3, `n = ${S(n)}: each row has ${S(n)} column(s).`, matPic(matrix), [['m', m], ['n', n]]);
    const copy = matrix.map((row) => row.slice());
    const wiped = matrix.map((row) => row.map(() => false));
    const base = (i: number, j: number): Tone => (wiped[i]?.[j] === true ? 'off' : 'plain');
    const pic = (lh: Cell | null, tone: (i: number, j: number) => Tone = base) => pairPic(matrix, copy, { lh, tone, labels: ['orig', 'copy'], depsLabel: 'the original cell being read' });
    t.emit('copy', 4, 'Copy the matrix: zeros are written into the copy, while the original keeps showing the starting zeros.', pic(null), [['copy', copy]]);
    for (let i = 0; i < m; i++) {
      t.emit('row', 5, `Scan row ${S(i)} of the original.`, pic(null), [['i', i]]);
      for (let j = 0; j < n; j++) {
        const v = get(matrix, i, j);
        t.emit('cell', 6, `Original cell (${S(i)}, ${S(j)}) holds ${S(v)}.`, pic([i, j]), [['i', i], ['j', j]]);
        t.emit('zero?', 7, v === 0 ? `It is 0: row ${S(i)} and column ${S(j)} must be wiped.` : `${S(v)} is not 0: nothing to wipe for this cell.`, pic([i, j]), [['i', i], ['j', j]]);
        if (v === 0) {
          for (let c = 0; c < n; c++) {
            put(copy, i, c, 0);
            const w = wiped[i];
            if (w !== undefined) w[c] = true;
          }
          t.emit('wipe-row', 8, `Row ${S(i)} of the copy is now all zeros.`, pic([i, j], (r, c) => (r === i ? 'on' : base(r, c))), [['copy', copy]]);
          for (let r = 0; r < m; r++) {
            put(copy, r, j, 0);
            const w = wiped[r];
            if (w !== undefined) w[j] = true;
          }
          t.emit('wipe-col', 9, `Column ${S(j)} of the copy is now all zeros.`, pic([i, j], (r, c) => (c === j ? 'on' : base(r, c))), [['copy', copy]]);
        }
      }
    }
    t.emit('return', 13, `The result is ${fmtMatrix(copy)}.`, matPic(copy, { tone: base }), [['answer', copy]]);
    return copy;
  },
};

/** The matrix with a flag column on the right ("row?") and a flag row underneath ("col?"). */
function flagPic(a: Matrix, row: boolean[], col: boolean[], cur: Cell | null, tone: (i: number, j: number) => Tone = () => 'plain'): Viz {
  const yes = (b: boolean | undefined) => (b === true ? 'yes' : 'no');
  const cells = [...a.map((r, i) => [...r.map(S), yes(row[i])]), [...col.map(yes), '']];
  const tones = [
    ...a.map((r, i) => [...r.map((_, j) => tone(i, j)), (row[i] === true ? 'on' : 'muted') as Tone]),
    [...col.map((c): Tone => (c ? 'on' : 'muted')), 'muted' as const],
  ];
  return gridViz(cells, {
    rowLabels: [...a.map((_, i) => S(i)), 'col?'],
    colLabels: [...col.map((_, j) => S(j)), 'row?'],
    tones,
    current: cur,
  });
}

const zeroBetter: Approach<MatIn, Matrix> = {
  key: 'better',
  name: 'Remember zero rows and columns',
  idea: 'One pass notes which rows and which columns contain a zero, in two small lists; a second pass zeros every cell whose row or column was noted. Each cell is touched twice, but the two lists cost m + n extra memory.',
  listing: `function solve({ matrix }) {
  const m = matrix.length;
  const n = matrix[0].length;
  const row = new Array(m).fill(false);
  const col = new Array(n).fill(false);
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (matrix[i][j] === 0) {
        row[i] = true;
        col[j] = true;
      }
    }
  }
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (row[i] || col[j]) {
        matrix[i][j] = 0;
      }
    }
  }
  return matrix;
}`,
  syntaxLines: [11, 12, 13, 18, 19, 20, 22],
  notes: [
    N(1, 'Declares solve, which zeros every row and column that holds a zero, in place.', 'The playground and the tests call solve with the parsed matrix.', 'The matrix is changed in place and returned so the result can be compared.', 'Working in place saves the copy the brute approach makes.', 'Any in-place transform of a grid.'),
    N(2, 'Reads the number of rows, m.', 'The row flags and both passes run over m rows.', 'matrix.length counts the rows of the matrix.', 'Naming it m keeps the loop bounds short and readable.', 'Any algorithm over a rectangular grid.'),
    N(3, 'Reads the number of columns, n.', 'The column flags and both passes run over n columns.', 'Every row has the same width, so row 0 gives it.', 'Naming it n keeps the loop bounds short and readable.', 'Any algorithm over a rectangular grid.'),
    N(4, 'Creates one flag per row, all false.', 'row[i] will say whether row i holds a zero anywhere.', 'new Array(m).fill(false) makes m false values.', 'A Set of row numbers works too; a boolean list is simpler to read.', 'Remembering facts per row for a later pass.'),
    N(5, 'Creates one flag per column, all false.', 'col[j] will say whether column j holds a zero anywhere.', 'new Array(n).fill(false) makes n false values.', 'A Set of column numbers works too; a boolean list is simpler to read.', 'Remembering facts per column for a later pass.'),
    N(6, 'Starts the first pass over every row i.', 'The first pass only reads the matrix and fills in the flags.', 'i runs from 0 to m − 1.', 'Reading and writing in one pass would let new zeros spread further than they should.', 'Two-pass algorithms: gather, then act.'),
    N(7, 'Walks every column j of row i.', 'With the outer loop this reads every cell once.', 'j runs from 0 to n − 1 inside each row.', 'Nothing simpler finds every zero in the matrix.', 'Row-major traversal of a matrix.'),
    N(8, 'Checks whether cell (i, j) is zero.', 'A zero marks both its row and its column for wiping.', 'A strict equality test against 0; nothing has been written yet.', 'Nothing simpler decides which rows and columns to wipe.', 'Detecting the cells that trigger an action.'),
    N(9, 'Marks row i as holding a zero.', 'Every cell of this row must end as zero.', 'Sets the flag to true; setting it again later changes nothing.', 'Wiping the row right now (the brute approach) repeats work for every zero in it.', 'Deferring work by recording it.'),
    N(10, 'Marks column j as holding a zero.', 'Every cell of this column must end as zero.', 'Sets the flag to true; repeated marks are harmless.', 'Wiping the column right now repeats work for every zero in it.', 'Deferring work by recording it.'),
    N(14, 'Starts the second pass over every row i.', 'Now that all flags are known, each cell can be decided once.', 'i runs from 0 to m − 1 again.', 'Wiping whole flagged rows and columns works too, but may write some cells twice.', 'The act half of a gather-then-act algorithm.'),
    N(15, 'Walks every column j of row i.', 'Every cell needs its own decision.', 'j runs from 0 to n − 1 inside each row.', 'Nothing simpler visits every cell once.', 'Row-major traversal of a matrix.'),
    N(16, 'Checks whether the cell\'s row or its column was flagged.', 'Either one is enough to make the cell zero.', 'Two flag lookups joined by ||, which stops at the first true.', 'Nothing simpler: the rule is exactly row or column.', 'Combining two per-axis facts into a per-cell decision.'),
    N(17, 'Writes zero into cell (i, j).', 'Its row or column held a zero at the start.', 'A plain assignment in the matrix itself.', 'Writing only when needed keeps the other values as they were.', 'Applying a decision cell by cell.'),
    N(21, 'Returns the same matrix with the wiped rows and columns.', 'Every cell has been decided from the flags.', 'The object returned is the input object, changed in place.', 'The optimal approach gets the same result without the two flag lists.', 'The end of an in-place transform.'),
  ],
  complexity: { time: 'O(m·n)', space: 'O(m + n)', reason: 'Two passes over the m·n cells, each doing constant work; the flags hold m + n booleans.' },
  run({ matrix }, t) {
    const a = matrix.map((r) => r.slice());
    const m = a.length;
    const n = (a[0] ?? []).length;
    const row: boolean[] = new Array<boolean>(m).fill(false);
    const col: boolean[] = new Array<boolean>(n).fill(false);
    t.emit('rows', 2, `m = ${S(m)}: the matrix has ${S(m)} row(s).`, matPic(a), [['m', m]]);
    t.emit('cols', 3, `n = ${S(n)}: each row has ${S(n)} column(s).`, matPic(a), [['m', m], ['n', n]]);
    t.emit('row-flags', 4, `One "row?" flag per row, all no for now.`, flagPic(a, row, col, null), [['row', row]]);
    t.emit('col-flags', 5, `One "col?" flag per column, all no for now.`, flagPic(a, row, col, null), [['col', col]]);
    for (let i = 0; i < m; i++) {
      t.emit('scan-row', 6, `First pass, row ${S(i)}: only reading, no writing yet.`, flagPic(a, row, col, null), [['i', i]]);
      for (let j = 0; j < n; j++) {
        const z = get(a, i, j) === 0;
        t.emit('cell', 7, `Cell (${S(i)}, ${S(j)}) holds ${S(get(a, i, j))}.`, flagPic(a, row, col, [i, j]), [['i', i], ['j', j]]);
        t.emit('zero?', 8, z ? `It is 0: flag row ${S(i)} and column ${S(j)}.` : 'Not zero: no flag to set here.', flagPic(a, row, col, [i, j]), [['i', i], ['j', j]]);
        if (z) {
          row[i] = true;
          t.emit('flag-row', 9, `row[${S(i)}] = yes: row ${S(i)} will be wiped.`, flagPic(a, row, col, [i, j]), [['row', row]]);
          col[j] = true;
          t.emit('flag-col', 10, `col[${S(j)}] = yes: column ${S(j)} will be wiped.`, flagPic(a, row, col, [i, j]), [['col', col]]);
        }
      }
    }
    const decided = (i: number, j: number, ci: number, cj: number): boolean => i < ci || (i === ci && j < cj);
    for (let i = 0; i < m; i++) {
      t.emit('apply-row', 14, `Second pass, row ${S(i)}${row[i] === true ? ', which is flagged' : ''}.`, flagPic(a, row, col, null, (r, c) => (decided(r, c, i, 0) ? 'done' : 'plain')), [['i', i]]);
      for (let j = 0; j < n; j++) {
        const tone = (r: number, c: number): Tone => (decided(r, c, i, j) ? 'done' : 'plain');
        t.emit('cell', 15, `Decide cell (${S(i)}, ${S(j)}).`, flagPic(a, row, col, [i, j], tone), [['i', i], ['j', j]]);
        const hit = row[i] === true || col[j] === true;
        t.emit('flagged?', 16, hit ? `Row ${S(i)} is ${row[i] === true ? 'yes' : 'no'}, column ${S(j)} is ${col[j] === true ? 'yes' : 'no'}: at least one is flagged.` : `Neither row ${S(i)} nor column ${S(j)} is flagged: keep ${S(get(a, i, j))}.`, flagPic(a, row, col, [i, j], tone), [['i', i], ['j', j]]);
        if (hit) {
          put(a, i, j, 0);
          t.emit('write', 17, `Cell (${S(i)}, ${S(j)}) becomes 0.`, flagPic(a, row, col, [i, j], tone), [['matrix', a]]);
        }
      }
    }
    t.emit('return', 21, `The result is ${fmtMatrix(a)}.`, flagPic(a, row, col, null, () => 'done'), [['answer', a]]);
    return a;
  },
};

export const setMatrixZeroes: AlgorithmDef<MatIn, Matrix> = {
  id: 'set-matrix-zeroes',
  title: 'Set Matrix Zeroes',
  source: credit(34, 'Set Matrix Zeroes', 110, 'set-matrix-zeroes'),
  family: 'array',
  catalogueIds: ['t0034'],
  fields: [{ name: 'matrix', label: 'Matrix', hint: 'One row per line, numbers separated by spaces or commas. Up to 5 rows of 5, values -99 to 99.', multiline: true }],
  limits: '1–5 rows and 1–5 columns, each value from -99 to 99. (The original allows up to 200 × 200 and any 32-bit value; five keeps every cell visible.)',
  parse(raw) {
    const m = intGrid(raw['matrix'], 'matrix', { maxR: 5, maxC: 5, lo: -99, hi: 99, square: false });
    return m.ok ? { ok: true, input: { matrix: m.input } } : m;
  },
  optimalName: 'Use the first row and column as the flags',
  approaches: [zeroBrute, zeroBetter],
  listing: `function solve({ matrix }) {
  const m = matrix.length;
  const n = matrix[0].length;
  let col0 = false;
  for (let i = 0; i < m; i++) {
    if (matrix[i][0] === 0) {
      col0 = true;
    }
    for (let j = 1; j < n; j++) {
      if (matrix[i][j] === 0) {
        matrix[i][0] = 0;
        matrix[0][j] = 0;
      }
    }
  }
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 1; j--) {
      if (matrix[i][0] === 0 || matrix[0][j] === 0) {
        matrix[i][j] = 0;
      }
    }
    if (col0) {
      matrix[i][0] = 0;
    }
  }
  return matrix;
}`,
  syntaxLines: [8, 13, 14, 15, 20, 21, 24, 25, 27],
  notes: [
    N(1, 'Declares solve, which zeros every row and column that holds a zero, in place.', 'The playground and the tests call solve with the parsed matrix.', 'The matrix is changed in place and returned so the result can be compared.', 'The flags live inside the matrix itself, so no extra lists are needed.', 'In-place grid transforms under a memory limit.'),
    N(2, 'Reads the number of rows, m.', 'Both passes run over m rows.', 'matrix.length counts the rows of the matrix.', 'Naming it m keeps the loop bounds short and readable.', 'Any algorithm over a rectangular grid.'),
    N(3, 'Reads the number of columns, n.', 'Both passes run over n columns.', 'Every row has the same width, so row 0 gives it.', 'Naming it n keeps the loop bounds short and readable.', 'Any algorithm over a rectangular grid.'),
    N(4, 'Starts a separate flag for column 0, false.', 'Cell (0, 0) already serves as row 0\'s flag, so column 0 needs its own.', 'One boolean outside the matrix: the only extra memory used.', 'Using cell (0, 0) for both row 0 and column 0 would mix up two different facts.', 'Resolving a shared slot between two flags.'),
    N(5, 'Starts the first pass over every row i.', 'The first pass only records which rows and columns hold a zero.', 'i runs from 0 to m − 1.', 'Recording first and wiping later keeps new zeros from spreading.', 'Two-pass algorithms: gather, then act.'),
    N(6, 'Checks whether the first cell of row i is zero.', 'A zero in column 0 means column 0 must be wiped at the end.', 'Reads matrix[i][0] before anything is written to it in this row.', 'Folding this into the inner loop would make j = 0 a special case there.', 'Handling the flag column separately.'),
    N(7, 'Records that column 0 must be wiped.', 'Column 0 has no flag cell of its own in row 0.', 'Sets the col0 boolean to true.', 'Nothing simpler: one boolean is the smallest record.', 'Remembering a single yes/no fact.'),
    N(9, 'Walks the columns from 1 to the end.', 'Column 0 was handled above through col0.', 'j starts at 1 and runs to n − 1.', 'Starting at 0 would let column 0 write its own flag into row 0, wrongly.', 'Skipping a column that plays a special role.'),
    N(10, 'Checks whether cell (i, j) is zero.', 'A zero marks both its row and its column for wiping.', 'A strict equality test against 0.', 'Nothing simpler decides which rows and columns to wipe.', 'Detecting the cells that trigger an action.'),
    N(11, 'Writes the row flag: the first cell of row i becomes 0.', 'That cell will be wiped anyway, so it can safely hold the note.', 'A plain assignment into column 0 of this row.', 'A separate row list does the same with m extra booleans (the better approach).', 'Storing marks inside the data they describe.'),
    N(12, 'Writes the column flag: the top cell of column j becomes 0.', 'That cell will be wiped anyway, so it can safely hold the note.', 'A plain assignment into row 0 of this column.', 'A separate column list does the same with n extra booleans.', 'Storing marks inside the data they describe.'),
    N(16, 'Starts the second pass from the bottom row up.', 'Row 0 holds the column flags, so it must be the last row changed.', 'i counts down from m − 1 to 0.', 'Going top-down would wipe row 0\'s flags before the lower rows read them.', 'Ordering writes so flags are read before they change.'),
    N(17, 'Walks the columns from the right, stopping before column 0.', 'Column 0 holds the row flags, so it is handled after the rest of the row.', 'j counts down from n − 1 to 1.', 'Including j = 0 here would overwrite the row flag mid-row.', 'Leaving the flag cells for last.'),
    N(18, 'Checks the row flag and the column flag for cell (i, j).', 'Either flag means the cell\'s row or column held a zero.', 'Reads matrix[i][0] and matrix[0][j], joined by ||.', 'Nothing simpler: the rule is exactly row or column.', 'Combining two per-axis facts into a per-cell decision.'),
    N(19, 'Writes zero into cell (i, j).', 'Its row or its column held a zero at the start.', 'A plain assignment in the matrix itself.', 'Writing only when needed keeps the other values as they were.', 'Applying a decision cell by cell.'),
    N(22, 'Checks whether column 0 must be wiped.', 'Column 0\'s own flag is the col0 boolean.', 'Reads col0 once for each row.', 'Wiping column 0 in a separate loop at the end works just as well.', 'Applying the separate flag.'),
    N(23, 'Writes zero into the first cell of row i.', 'Column 0 held a zero, so every cell in it becomes zero.', 'Done after the rest of the row, which already read this flag.', 'Doing it before the inner loop would wipe the row flag too early.', 'Applying the separate flag last.'),
    N(26, 'Returns the same matrix with the wiped rows and columns.', 'Every cell has been decided from the flags inside the matrix.', 'The object returned is the input object, changed in place.', 'Nothing else needs computing.', 'The end of an in-place transform.'),
  ],
  complexity: { time: 'O(m·n)', space: 'O(1)', reason: 'Two passes over the m·n cells with constant work each; the flags live in row 0, column 0 and one boolean.' },
  run({ matrix }, t) {
    const a = matrix.map((r) => r.slice());
    const m = a.length;
    const n = (a[0] ?? []).length;
    const marker = (i: number, j: number): Tone => (i === 0 || j === 0 ? 'muted' : 'plain');
    t.emit('rows', 2, `m = ${S(m)}: the matrix has ${S(m)} row(s).`, matPic(a), [['m', m]]);
    t.emit('cols', 3, `n = ${S(n)}: each row has ${S(n)} column(s). Row 0 and column 0 will double as flags.`, matPic(a, { tone: marker }), [['m', m], ['n', n]]);
    let col0 = false;
    t.emit('col0', 4, 'col0 = false: the separate flag for column 0.', matPic(a, { tone: marker }), [['col0', col0]]);
    for (let i = 0; i < m; i++) {
      t.emit('scan-row', 5, `First pass, row ${S(i)}.`, matPic(a, { tone: marker }), [['i', i], ['col0', col0]]);
      const first = get(a, i, 0) === 0;
      t.emit('first?', 6, first ? `Cell (${S(i)}, 0) is 0: column 0 must be wiped.` : `Cell (${S(i)}, 0) is ${S(get(a, i, 0))}, not 0.`, matPic(a, { cur: [i, 0], tone: marker }), [['i', i], ['col0', col0]]);
      if (first) {
        col0 = true;
        t.emit('col0=true', 7, 'col0 = true: wipe column 0 at the end.', matPic(a, { cur: [i, 0], tone: marker }), [['col0', col0]]);
      }
      for (let j = 1; j < n; j++) {
        t.emit('cell', 9, `Cell (${S(i)}, ${S(j)}) holds ${S(get(a, i, j))}.`, matPic(a, { cur: [i, j], tone: marker }), [['i', i], ['j', j]]);
        const z = get(a, i, j) === 0;
        t.emit('zero?', 10, z ? `It is 0: flag row ${S(i)} and column ${S(j)}.` : 'Not zero: no flag to set here.', matPic(a, { cur: [i, j], tone: marker }), [['i', i], ['j', j]]);
        if (z) {
          put(a, i, 0, 0);
          t.emit('flag-row', 11, `Cell (${S(i)}, 0) = 0: the flag for row ${S(i)}.`, matPic(a, { cur: [i, 0], deps: [[i, j]], depsLabel: 'the zero that set the flag', tone: marker }), [['matrix', a]]);
          put(a, 0, j, 0);
          t.emit('flag-col', 12, `Cell (0, ${S(j)}) = 0: the flag for column ${S(j)}.`, matPic(a, { cur: [0, j], deps: [[i, j]], depsLabel: 'the zero that set the flag', tone: marker }), [['matrix', a]]);
        }
      }
    }
    const fin = new Set<string>();
    const tone = (i: number, j: number): Tone => (fin.has(`${S(i)},${S(j)}`) ? 'done' : marker(i, j));
    for (let i = m - 1; i >= 0; i--) {
      t.emit('apply-row', 16, `Second pass, row ${S(i)} (bottom-up, so row 0's flags are read before they change).`, matPic(a, { tone }), [['i', i]]);
      for (let j = n - 1; j >= 1; j--) {
        t.emit('cell', 17, `Decide cell (${S(i)}, ${S(j)}).`, matPic(a, { cur: [i, j], tone }), [['i', i], ['j', j]]);
        const hit = get(a, i, 0) === 0 || get(a, 0, j) === 0;
        t.emit('flagged?', 18, hit ? `A flag is 0 (row flag ${S(get(a, i, 0))}, column flag ${S(get(a, 0, j))}): wipe it.` : `Row flag ${S(get(a, i, 0))} and column flag ${S(get(a, 0, j))} are both non-zero: keep ${S(get(a, i, j))}.`, matPic(a, { cur: [i, j], deps: [[i, 0], [0, j]], depsLabel: 'the flags read', tone }), [['i', i], ['j', j]]);
        if (hit) {
          put(a, i, j, 0);
          t.emit('write', 19, `Cell (${S(i)}, ${S(j)}) becomes 0.`, matPic(a, { cur: [i, j], tone }), [['matrix', a]]);
        }
        fin.add(`${S(i)},${S(j)}`);
      }
      t.emit('col0?', 22, col0 ? `col0 is true: cell (${S(i)}, 0) must become 0.` : `col0 is false: cell (${S(i)}, 0) keeps ${S(get(a, i, 0))}.`, matPic(a, { cur: [i, 0], tone }), [['col0', col0]]);
      if (col0) {
        put(a, i, 0, 0);
        t.emit('wipe-first', 23, `Cell (${S(i)}, 0) becomes 0.`, matPic(a, { cur: [i, 0], tone }), [['matrix', a]]);
      }
      fin.add(`${S(i)},0`);
    }
    t.emit('return', 26, `The result is ${fmtMatrix(a)}.`, matPic(a, { tone: () => 'done' }), [['answer', a]]);
    return a;
  },
  oracle({ matrix }) {
    // Collect the zero rows and columns as sets, then build a fresh matrix.
    const rows = new Set<number>();
    const cols = new Set<number>();
    matrix.forEach((r, i) => {
      r.forEach((v, j) => {
        if (v === 0) {
          rows.add(i);
          cols.add(j);
        }
      });
    });
    return matrix.map((r, i) => r.map((v, j) => (rows.has(i) || cols.has(j) ? 0 : v)));
  },
  format: fmtMatrix,
  teaching: {
    statement: 'Given a rectangular matrix of whole numbers, every cell that starts as zero turns its whole row and its whole column into zeros. Change the matrix in place and give back the result. Only the zeros present at the start count; zeros written along the way do not spread further.',
    inputFormat: 'A matrix, one row per line: 1 to 5 rows and 1 to 5 columns, each value from -99 to 99.',
    outputFormat: 'The changed matrix, rows written top to bottom, e.g. [1, 0, 1] [0, 0, 0] [1, 0, 1].',
    intuition: 'Each cell ends as zero exactly when its row or its column held a zero at the start. So first record which rows and columns are hit, then decide every cell from those records. The records can even live in the first row and first column of the matrix.',
    bruteForce: 'Copy the matrix and, for every original zero, wipe its row and column in the copy: O(m·n·(m + n)) time and O(m·n) memory.',
    optimal: 'Record row hits in column 0 and column hits in row 0 (plus one boolean for column 0), then fill bottom-up so the flags are read before they are overwritten: O(m·n) time, O(1) extra memory.',
    edgeCases: ['No zero at all: the matrix comes back unchanged.', 'A zero in the first row or first column, where the flags live.', 'A single cell: it stays as it is, zero or not.', 'Negative values are kept unless their row or column is wiped.'],
    mistakes: ['Wiping rows and columns while still scanning, so new zeros spread across the whole matrix.', 'Using cell (0, 0) as the flag for both row 0 and column 0.', 'Filling top-down in the optimal approach, which overwrites row 0\'s column flags before the rows below read them.', 'Marking with a special value such as -1, which breaks when the matrix can hold that value.'],
    hints: ['When does a cell end as zero? Say it in terms of its row and its column.', 'What do you need to remember after one pass so a second pass can decide every cell?', 'Which cells will be zero anyway once their row is wiped, and could they hold the notes?'],
    interview: 'Go brute (copy) → better (row and column lists, O(m + n) memory) → optimal (flags in row 0 and column 0 plus one boolean). Explain why the second pass runs bottom-up and leaves column 0 for last.',
  },
  examples: [
    { name: 'Zero in the middle', raw: { matrix: '1 1 1\n1 0 1\n1 1 1' }, why: 'One zero wipes the middle row and the middle column.' },
    { name: 'Zeros on the flag row', raw: { matrix: '0 1 2 0\n3 4 5 2\n1 3 1 5' }, why: 'Zeros already sit in row 0 and column 0, where the optimal approach keeps its flags.' },
    { name: 'Negatives and a zero', raw: { matrix: '-3 0\n7 -2' }, why: 'Negative values stay unless their row or column is wiped.' },
    { name: 'No zeros', raw: { matrix: '1 2\n3 4' }, why: 'Nothing is flagged, so the matrix comes back unchanged.' },
    { name: 'Single cell', raw: { matrix: '5' }, why: 'The smallest case: one row, one column, nothing to wipe.' },
  ],
  generate(rand) {
    const r = randInt(rand, 1, 5);
    const c = randInt(rand, 1, 5);
    const hi = rand() < 0.5 ? 9 : 99;
    return { matrix: genGrid(rand, r, c, -hi, hi, rand() < 0.2 ? 0 : 0.2) };
  },
};

// ───────────────────────────── 113 · 4 Sum ─────────────────────────────

interface SumIn {
  readonly nums: number[];
  readonly target: number;
}
type Quads = number[][];

const cmpTuple = (x: ReadonlyArray<number>, y: ReadonlyArray<number>): number => {
  for (let k = 0; k < Math.min(x.length, y.length); k++) {
    const d = (x[k] ?? 0) - (y[k] ?? 0);
    if (d !== 0) return d;
  }
  return x.length - y.length;
};
/** Any order is accepted, so the printed form lists the tuples sorted. */
const fmtQuads = (o: Quads): string => (o.length === 0 ? 'none' : o.map((q) => [...q]).sort(cmpTuple).map(rowText).join(' '));
const quadsText = (o: Quads): string => (o.length === 0 ? 'none' : o.map(rowText).join(' '));

const fourBrute: Approach<SumIn, Quads> = {
  key: 'brute',
  name: 'Try every four positions',
  idea: 'Four nested loops try every set of four different positions; a matching sum is sorted and recorded once, using a set of text keys to drop repeats. Easy to trust, but O(n⁴).',
  listing: `function solve({ nums, target }) {
  const seen = new Set();
  const out = [];
  const n = nums.length;
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      for (let c = b + 1; c < n; c++) {
        for (let d = c + 1; d < n; d++) {
          if (nums[a] + nums[b] + nums[c] + nums[d] === target) {
            const quad = [nums[a], nums[b], nums[c], nums[d]].sort((x, y) => x - y);
            const key = quad.join(',');
            if (!seen.has(key)) {
              seen.add(key);
              out.push(quad);
            }
          }
        }
      }
    }
  }
  return out;
}`,
  syntaxLines: [15, 16, 17, 18, 19, 20, 22],
  notes: [
    N(1, 'Declares solve, which lists every distinct group of four values summing to target.', 'The playground and the tests call solve with the list and the target.', 'The input object is destructured so both inputs can be used by name.', 'Returning values, not positions, matches what the task asks for.', 'k-sum problems in general.'),
    N(2, 'Starts an empty set of quadruplets already recorded.', 'The same four values can come from different positions; each must be listed once.', 'A Set of text keys such as "-2,0,0,2" answers "seen before?" in one step.', 'Sorting the input and skipping repeats avoids the set (the optimal approach).', 'Removing duplicate results.'),
    N(3, 'Starts the result list empty.', 'There can be several quadruplets, or none.', 'An array that grows by one quadruplet at a time.', 'Nothing simpler collects a variable number of results.', 'Collecting results as they are found.'),
    N(4, 'Reads how many numbers there are.', 'Every loop bound is written in terms of n.', 'nums.length, named n to keep the loop headers short.', 'Writing nums.length four times works the same.', 'Any loop-heavy routine.'),
    N(5, 'Chooses the first position a.', 'Every group of four positions has a smallest one; a runs over all of them.', 'a runs from 0 to n − 1.', 'Nothing simpler tries every first position.', 'Enumerating combinations with nested loops.'),
    N(6, 'Chooses the second position b, after a.', 'Starting after a means each group of positions is tried once, in increasing order.', 'b runs from a + 1 to n − 1.', 'Starting at 0 would try the same group many times over.', 'Enumerating combinations with nested loops.'),
    N(7, 'Chooses the third position c, after b.', 'Positions stay strictly increasing, so no position is used twice.', 'c runs from b + 1 to n − 1.', 'A hash lookup could replace this loop (the better approach).', 'Enumerating combinations with nested loops.'),
    N(8, 'Chooses the fourth position d, after c.', 'This completes one group of four different positions.', 'd runs from c + 1 to n − 1.', 'Two pointers on sorted data replace the last two loops (the optimal approach).', 'Enumerating combinations with nested loops.'),
    N(9, 'Checks whether the four values add up to target.', 'Only matching groups are recorded.', 'Three additions and one comparison.', 'With values up to ±10⁴ the sum fits easily; in Java or C++ use a long for large inputs.', 'Testing a candidate against the goal.'),
    N(10, 'Sorts the four matching values into ascending order.', 'Groups with the same values in a different order must look identical.', 'A numeric comparator; the default sort would compare as text.', 'Sorting the whole input once makes every group come out sorted already.', 'Putting results into a canonical form.'),
    N(11, 'Turns the sorted quadruplet into a text key.', 'Two arrays with the same values are different objects; their keys are equal text.', 'join(\',\') writes the four values with commas between.', 'JSON.stringify works too but is longer.', 'Hashing a small tuple.'),
    N(12, 'Checks whether this quadruplet was recorded before.', 'Only a new combination of values may be added to the answer.', 'One set lookup on the key.', 'Nothing simpler drops repeats once they have been generated.', 'Removing duplicates as results arrive.'),
    N(13, 'Remembers the key as recorded.', 'A later group with the same values will be skipped.', 'Adds the key to the set.', 'Nothing simpler keeps the memory of what was recorded.', 'Removing duplicates as results arrive.'),
    N(14, 'Adds the quadruplet to the answer.', 'It sums to target and has not been listed before.', 'Pushes the sorted four-value array.', 'Nothing simpler adds a new result.', 'Collecting results as they are found.'),
    N(21, 'Returns every distinct quadruplet found.', 'All groups of four positions have been tried.', 'A plain return of the result list.', 'The order of the list does not matter for this task.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n⁴)', space: 'O(k)', reason: 'Four nested loops try about n⁴ / 24 groups; the set and the answer hold the k distinct quadruplets.' },
  run({ nums, target }, t) {
    const seen = new Set<string>();
    const out: Quads = [];
    const n = nums.length;
    const pic = (marks: Record<string, number>, hl: number[] = []) => arrayViz(nums, { marks, highlight: hl });
    t.emit('seen', 2, 'seen starts empty: it will hold each recorded quadruplet as text.', pic({}), [['seen', []]]);
    t.emit('out', 3, 'out starts empty and collects the distinct quadruplets.', pic({}), [['out', quadsText(out)]]);
    t.emit('n', 4, `n = ${S(n)} number(s) to choose from.`, pic({}), [['n', n]]);
    for (let a = 0; a < n; a++) {
      t.emit('a', 5, `First position a = ${S(a)} (value ${S(nums[a])}).`, pic({ a }, [a]), [['a', a]]);
      for (let b = a + 1; b < n; b++) {
        t.emit('b', 6, `Second position b = ${S(b)} (value ${S(nums[b])}).`, pic({ a, b }, [a, b]), [['a', a], ['b', b]]);
        for (let c = b + 1; c < n; c++) {
          t.emit('c', 7, `Third position c = ${S(c)} (value ${S(nums[c])}).`, pic({ a, b, c }, [a, b, c]), [['a', a], ['b', b], ['c', c]]);
          for (let d = c + 1; d < n; d++) {
            const va = nums[a] ?? 0;
            const vb = nums[b] ?? 0;
            const vc = nums[c] ?? 0;
            const vd = nums[d] ?? 0;
            t.emit('d', 8, `Fourth position d = ${S(d)} (value ${S(vd)}).`, pic({ a, b, c, d }, [a, b, c, d]), [['a', a], ['b', b], ['c', c], ['d', d]]);
            const sum = va + vb + vc + vd;
            t.emit('sum', 9, sum === target ? `${S(va)} + ${S(vb)} + ${S(vc)} + ${S(vd)} = ${S(sum)}: the target.` : `${S(va)} + ${S(vb)} + ${S(vc)} + ${S(vd)} = ${S(sum)}, not ${S(target)}.`, pic({ a, b, c, d }, [a, b, c, d]), [['sum', sum]]);
            if (sum === target) {
              const quad = [va, vb, vc, vd].sort((x, y) => x - y);
              t.emit('sort', 10, `Sorted, the four values read ${rowText(quad)}.`, pic({ a, b, c, d }, [a, b, c, d]), [['quad', quad]]);
              const key = quad.join(',');
              t.emit('key', 11, `Its key is "${key}".`, pic({ a, b, c, d }, [a, b, c, d]), [['key', key]]);
              const fresh = !seen.has(key);
              t.emit('seen?', 12, fresh ? 'Not recorded before: it is new.' : `"${key}" was already recorded from other positions: skip it.`, pic({ a, b, c, d }, [a, b, c, d]), [['key', key]]);
              if (fresh) {
                seen.add(key);
                t.emit('remember', 13, `Remember "${key}" as recorded.`, pic({ a, b, c, d }, [a, b, c, d]), [['seen', [...seen]]]);
                out.push(quad);
                t.emit('push', 14, `Add ${rowText(quad)} to the answer.`, pic({ a, b, c, d }, [a, b, c, d]), [['out', quadsText(out)]]);
              }
            }
          }
        }
      }
    }
    t.emit('return', 21, `Distinct quadruplets summing to ${S(target)}: ${quadsText(out)}.`, pic({}), [['answer', quadsText(out)]]);
    return out;
  },
};

const fourBetter: Approach<SumIn, Quads> = {
  key: 'better',
  name: 'Three loops and a set for the fourth',
  idea: 'Fix the first two positions, then walk a third position d; the value still needed is target minus the three chosen values, and a set of the values seen between b and d answers whether it exists. One loop fewer than brute force, O(n³), but the set and the duplicate check cost memory.',
  listing: `function solve({ nums, target }) {
  const seen = new Set();
  const out = [];
  const n = nums.length;
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      const between = new Set();
      for (let d = b + 1; d < n; d++) {
        const need = target - nums[a] - nums[b] - nums[d];
        if (between.has(need)) {
          const quad = [nums[a], nums[b], need, nums[d]].sort((x, y) => x - y);
          const key = quad.join(',');
          if (!seen.has(key)) {
            seen.add(key);
            out.push(quad);
          }
        }
        between.add(nums[d]);
      }
    }
  }
  return out;
}`,
  syntaxLines: [16, 17, 19, 20, 21, 23],
  notes: [
    N(1, 'Declares solve, which lists every distinct group of four values summing to target.', 'The playground and the tests call solve with the list and the target.', 'The input object is destructured so both inputs can be used by name.', 'Returning values, not positions, matches what the task asks for.', 'k-sum problems in general.'),
    N(2, 'Starts an empty set of quadruplets already recorded.', 'The same four values can be found from different positions; each must be listed once.', 'A Set of text keys answers "recorded before?" in one step.', 'Sorting the input and skipping repeats avoids this set (the optimal approach).', 'Removing duplicate results.'),
    N(3, 'Starts the result list empty.', 'There can be several quadruplets, or none.', 'An array that grows by one quadruplet at a time.', 'Nothing simpler collects a variable number of results.', 'Collecting results as they are found.'),
    N(4, 'Reads how many numbers there are.', 'Every loop bound is written in terms of n.', 'nums.length, named n to keep the loop headers short.', 'Writing nums.length each time works the same.', 'Any loop-heavy routine.'),
    N(5, 'Chooses the first position a.', 'Every group of four positions has a smallest one; a runs over all of them.', 'a runs from 0 to n − 1.', 'Nothing simpler tries every first position.', 'Reducing 4-sum to a smaller search.'),
    N(6, 'Chooses the second position b, after a.', 'With a and b fixed, two more values are needed from positions after b.', 'b runs from a + 1 to n − 1.', 'Starting at 0 would try the same pair of positions twice.', 'Reducing 4-sum to a two-value search.'),
    N(7, 'Starts an empty set of the values seen after b.', 'It holds candidates for the third value: positions strictly between b and d.', 'A fresh Set for every pair (a, b).', 'Reusing one set across pairs would let values from before b sneak in.', 'Two-sum with a hash set.'),
    N(8, 'Walks the last position d from b + 1 to the end.', 'Each d asks whether some value between b and d completes the group.', 'd runs from b + 1 to n − 1.', 'Two pointers on sorted data make this loop and the set unnecessary.', 'Scanning while remembering what came before.'),
    N(9, 'Works out the one value that would complete the group.', 'Asking for the exact value needed replaces a whole loop.', 'need = target − nums[a] − nums[b] − nums[d].', 'Trying every third position instead is the brute approach, one loop deeper.', 'Complement lookups in sum problems.'),
    N(10, 'Checks whether that value appeared between b and d.', 'If it did, a group of four different positions sums to target.', 'One set lookup; only positions after b and before d have been added.', 'Nothing simpler answers "did this value appear in that window?" in one step.', 'Membership tests with a hash set.'),
    N(11, 'Sorts the four values into ascending order.', 'Groups with the same values in a different order must look identical.', 'A numeric comparator; the default sort would compare as text.', 'Sorting the whole input first makes every group come out sorted.', 'Putting results into a canonical form.'),
    N(12, 'Turns the sorted quadruplet into a text key.', 'Two arrays with equal values are different objects; their keys are equal text.', 'join(\',\') writes the four values with commas between.', 'JSON.stringify works too but is longer.', 'Hashing a small tuple.'),
    N(13, 'Checks whether this quadruplet was recorded before.', 'Only a new combination of values may be added to the answer.', 'One set lookup on the key.', 'Nothing simpler drops repeats once they have been generated.', 'Removing duplicates as results arrive.'),
    N(14, 'Remembers the key as recorded.', 'A later group with the same values will be skipped.', 'Adds the key to the seen set.', 'Nothing simpler keeps the memory of what was recorded.', 'Removing duplicates as results arrive.'),
    N(15, 'Adds the quadruplet to the answer.', 'It sums to target and has not been listed before.', 'Pushes the sorted four-value array.', 'Nothing simpler adds a new result.', 'Collecting results as they are found.'),
    N(18, 'Adds nums[d] to the values seen after b.', 'For later positions of d, this value lies between b and d.', 'Added after the lookup, so a value is never paired with its own position.', 'Adding before the lookup could reuse position d twice.', 'Look up first, then remember.'),
    N(22, 'Returns every distinct quadruplet found.', 'Every pair (a, b) and every d has been tried.', 'A plain return of the result list.', 'The order of the list does not matter for this task.', 'The end of a hashed search.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n + k)', reason: 'Three nested loops with constant-time set work inside; the between set holds up to n values and the answer k quadruplets.' },
  run({ nums, target }, t) {
    const seen = new Set<string>();
    const out: Quads = [];
    const n = nums.length;
    let between = new Map<number, number>();
    const pic = (marks: Record<string, number>, hl: number[], hot: string | null, found: boolean | null): Viz => ({
      kind: 'hash',
      values: nums,
      marks,
      highlight: hl,
      table: [...between].map(([k, v]) => ({ key: S(k), value: `first at ${S(v)}` })),
      hot,
      found,
    });
    t.emit('seen', 2, 'seen starts empty: it will hold each recorded quadruplet as text.', pic({}, [], null, null), [['seen', []]]);
    t.emit('out', 3, 'out starts empty and collects the distinct quadruplets.', pic({}, [], null, null), [['out', quadsText(out)]]);
    t.emit('n', 4, `n = ${S(n)} number(s) to choose from.`, pic({}, [], null, null), [['n', n]]);
    for (let a = 0; a < n; a++) {
      t.emit('a', 5, `First position a = ${S(a)} (value ${S(nums[a])}).`, pic({ a }, [a], null, null), [['a', a]]);
      for (let b = a + 1; b < n; b++) {
        t.emit('b', 6, `Second position b = ${S(b)} (value ${S(nums[b])}).`, pic({ a, b }, [a, b], null, null), [['a', a], ['b', b]]);
        between = new Map<number, number>();
        t.emit('between', 7, `An empty set for the values found after position ${S(b)}.`, pic({ a, b }, [a, b], null, null), [['between', []]]);
        for (let d = b + 1; d < n; d++) {
          t.emit('d', 8, `Last position d = ${S(d)} (value ${S(nums[d])}).`, pic({ a, b, d }, [a, b, d], null, null), [['a', a], ['b', b], ['d', d]]);
          const va = nums[a] ?? 0;
          const vb = nums[b] ?? 0;
          const vd = nums[d] ?? 0;
          const need = target - va - vb - vd;
          t.emit('need', 9, `need = ${S(target)} − ${S(va)} − ${S(vb)} − ${S(vd)} = ${S(need)}.`, pic({ a, b, d }, [a, b, d], S(need), null), [['need', need]]);
          const has = between.has(need);
          t.emit('lookup', 10, has ? `${S(need)} appeared between b and d: a group of four is found.` : `${S(need)} has not appeared between b and d.`, pic({ a, b, d }, [a, b, d], S(need), has), [['need', need]]);
          if (has) {
            const quad = [va, vb, need, vd].sort((x, y) => x - y);
            t.emit('sort', 11, `Sorted, the four values read ${rowText(quad)}.`, pic({ a, b, d }, [a, b, d], S(need), true), [['quad', quad]]);
            const key = quad.join(',');
            t.emit('key', 12, `Its key is "${key}".`, pic({ a, b, d }, [a, b, d], S(need), true), [['key', key]]);
            const fresh = !seen.has(key);
            t.emit('seen?', 13, fresh ? 'Not recorded before: it is new.' : `"${key}" was already recorded: skip it.`, pic({ a, b, d }, [a, b, d], S(need), true), [['key', key]]);
            if (fresh) {
              seen.add(key);
              t.emit('remember', 14, `Remember "${key}" as recorded.`, pic({ a, b, d }, [a, b, d], S(need), true), [['seen', [...seen]]]);
              out.push(quad);
              t.emit('push', 15, `Add ${rowText(quad)} to the answer.`, pic({ a, b, d }, [a, b, d], S(need), true), [['out', quadsText(out)]]);
            }
          }
          if (!between.has(vd)) between.set(vd, d);
          t.emit('add', 18, `Add ${S(vd)} to the set: it lies between b and any later d.`, pic({ a, b, d }, [d], S(vd), null), [['between', [...between.keys()]]]);
        }
      }
    }
    t.emit('return', 22, `Distinct quadruplets summing to ${S(target)}: ${quadsText(out)}.`, pic({}, [], null, null), [['answer', quadsText(out)]]);
    return out;
  },
};

export const fourSum: AlgorithmDef<SumIn, Quads> = {
  id: 'four-sum',
  title: '4 Sum — all quadruplets that add to a target',
  source: credit(169, '4 Sum', 113, '4-sum'),
  family: 'two-pointer',
  catalogueIds: ['t0169'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from -20 to 20, commas between. 1 to 8 of them.' },
    { name: 'target', label: 'Target', hint: 'The sum four of them should make, from -80 to 80.' },
  ],
  limits: '1–8 numbers, each from -20 to 20; target from -80 to 80. (The original allows 200 numbers up to ±10 000; eight keeps the four-loop brute force short enough to step through.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: -20, hi: 20 });
    if (!nums.ok) return nums;
    const target = intValue(raw['target'], 'target', -80, 80);
    if (!target.ok) return target;
    return { ok: true, input: { nums: nums.input, target: target.input } };
  },
  optimalName: 'Sort, fix two, squeeze with two pointers',
  approaches: [fourBrute, fourBetter],
  listing: `function solve({ nums, target }) {
  const a = [...nums].sort((x, y) => x - y);
  const out = [];
  const n = a.length;
  for (let i = 0; i < n - 3; i++) {
    if (i > 0 && a[i] === a[i - 1]) continue;
    for (let j = i + 1; j < n - 2; j++) {
      if (j > i + 1 && a[j] === a[j - 1]) continue;
      let lo = j + 1;
      let hi = n - 1;
      while (lo < hi) {
        const sum = a[i] + a[j] + a[lo] + a[hi];
        if (sum < target) {
          lo++;
        } else if (sum > target) {
          hi--;
        } else {
          out.push([a[i], a[j], a[lo], a[hi]]);
          lo++;
          hi--;
          while (lo < hi && a[lo] === a[lo - 1]) lo++;
        }
      }
    }
  }
  return out;
}`,
  syntaxLines: [17, 22, 23, 24, 25, 27],
  notes: [
    N(1, 'Declares solve, which lists every distinct group of four values summing to target.', 'The playground and the tests call solve with the list and the target.', 'The input is copied before sorting, so the caller\'s list is left as it was.', 'Returning values, not positions, matches what the task asks for.', 'k-sum problems in general.'),
    N(2, 'Sorts a copy of the numbers into ascending order.', 'Sorted order lets two pointers steer the sum and puts equal values side by side.', 'A numeric comparator; the default sort compares as text and misplaces negatives.', 'Sorting costs O(n log n), far less than the O(n³) search that follows.', 'Preparing data for a two-pointer search.'),
    N(3, 'Starts the result list empty.', 'There can be several quadruplets, or none.', 'Quadruplets are added in ascending order, each already sorted inside.', 'A set of keys would also drop repeats, but skipping equal values never creates them.', 'Collecting results as they are found.'),
    N(4, 'Reads how many numbers there are.', 'Every loop bound is written in terms of n.', 'a.length, named n to keep the loop headers short.', 'Writing a.length each time works the same.', 'Any loop-heavy routine.'),
    N(5, 'Fixes the smallest value of the group, at position i.', 'With two values fixed, the rest becomes a two-pointer pair search.', 'Stops three before the end so three positions remain after i.', 'For fewer than four numbers the loop never runs and the answer is empty.', 'Reducing k-sum to (k − 1)-sum.'),
    N(6, 'Skips a first value equal to the one before it.', 'It would find exactly the same quadruplets again.', 'Compares a[i] with a[i − 1] in the sorted array; continue moves to the next i.', 'Skipping here, instead of filtering later, keeps the output distinct without a set.', 'Deduplicating in sorted data.'),
    N(7, 'Fixes the second value, at position j after i.', 'The last two values then come from the part after j.', 'Stops two before the end so two positions remain after j.', 'A hash set could find the fourth value instead (the better approach).', 'Reducing 3-sum to a pair search.'),
    N(8, 'Skips a second value equal to the one before it, for this i.', 'It would repeat quadruplets already found with the same first two values.', 'j > i + 1 makes sure the first j for this i is never skipped.', 'Comparing with a[j − 1] when j = i + 1 would wrongly skip a value equal to a[i].', 'Deduplicating at every fixed level.'),
    N(9, 'Places the left pointer just after j.', 'It points at the smallest value still available.', 'lo = j + 1, the first position after the two fixed ones.', 'Starting at j + 1 avoids reusing position j.', 'Setting up a converging two-pointer scan.'),
    N(10, 'Places the right pointer at the last position.', 'It points at the largest value available.', 'hi = n − 1, the last index of the sorted array.', 'Opposite ends let one comparison decide which pointer moves.', 'Setting up a converging two-pointer scan.'),
    N(11, 'Continues while the two pointers have not met.', 'Each pair of positions between them is considered at most once.', 'Every pass moves at least one pointer inward.', 'This costs O(n) for each fixed (i, j), O(n³) in all.', 'Converging two-pointer loops.'),
    N(12, 'Adds up the four chosen values.', 'The sum compared with target decides which pointer moves.', 'Four reads and three additions.', 'Values here are small; in Java or C++ use a long for large inputs to avoid overflow.', 'Comparing a candidate with the goal.'),
    N(13, 'Checks whether the sum is below target.', 'Only a larger third value can raise it.', 'Compares the sum with target.', 'Moving hi would only make the sum smaller still.', 'Steering a sorted two-pointer search.'),
    N(14, 'Moves the left pointer one step right.', 'A larger third value raises the sum.', 'lo grows by one position.', 'Every pair with this lo and a smaller hi is too small too, so lo is finished.', 'Discarding a candidate that cannot work.'),
    N(15, 'Otherwise checks whether the sum is above target.', 'Only a smaller fourth value can lower it.', 'Compares the sum with target again.', 'else if, because the too-small case is already handled.', 'Steering a sorted two-pointer search.'),
    N(16, 'Moves the right pointer one step left.', 'A smaller fourth value lowers the sum.', 'hi shrinks by one position.', 'Every pair with this hi and a larger lo is too large too, so hi is finished.', 'Discarding a candidate that cannot work.'),
    N(18, 'Records a quadruplet that sums to target.', 'All four values are chosen and the sum matches exactly.', 'Pushes a new four-value array, already in ascending order.', 'Values come straight from the sorted array, so no sort is needed here.', 'Reporting a match.'),
    N(19, 'Moves the left pointer right after a match.', 'This exact pair of positions is used up.', 'lo grows by one position.', 'Moving only one pointer would re-check sums that cannot match.', 'Continuing a search after a match.'),
    N(20, 'Moves the right pointer left after a match.', 'With a new lo, the old hi could only match an equal lo value — a repeat.', 'hi shrinks by one position.', 'Moving both pointers is safe and saves a step.', 'Continuing a search after a match.'),
    N(21, 'Skips left values equal to the one just used.', 'They would produce the same quadruplet again.', 'Advances lo while it equals the value before it and the pointers have not met.', 'Skipping repeated hi values instead would work just as well.', 'Deduplicating inside a two-pointer scan.'),
    N(26, 'Returns every distinct quadruplet.', 'Every fixed pair (i, j) and every pointer pair has been tried.', 'The quadruplets come out in ascending order.', 'O(n³) time instead of the O(n⁴) brute force.', 'The end of a k-sum search.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n) for the sorted copy', reason: 'Sorting is O(n log n); for each of about n² / 2 fixed pairs the two pointers sweep at most n positions.' },
  run({ nums, target }, t) {
    const a = [...nums].sort((x, y) => x - y);
    const out: Quads = [];
    const n = a.length;
    const pic = (m: Record<string, number>, hl: number[] = []) =>
      arrayViz(a, { marks: m, highlight: hl, range: m['lo'] !== undefined && m['hi'] !== undefined && (m['lo'] ?? 0) <= (m['hi'] ?? 0) ? [m['lo'] ?? 0, m['hi'] ?? 0] : null });
    const v = (k: number) => a[k] ?? 0;
    t.emit('sort', 2, `Sort a copy: [${a.join(', ')}]. Sorted order lets two pointers steer the sum and puts repeats side by side.`, pic({}), [['a', a]]);
    t.emit('out', 3, 'out will collect each distinct quadruplet once.', pic({}), [['found', quadsText(out)]]);
    t.emit('n', 4, `n = ${S(n)} number(s).${n < 4 ? ' Fewer than four, so no quadruplet can exist.' : ''}`, pic({}), [['n', n]]);
    for (let i = 0; i < n - 3; i++) {
      t.emit('fix-i', 5, `Fix a[${S(i)}] = ${S(v(i))} as the smallest of the four.`, pic({ i }, [i]), [['i', i], ['found', quadsText(out)]]);
      const dupI = i > 0 && v(i) === v(i - 1);
      t.emit('dup-i?', 6, dupI ? `${S(v(i))} equals the previous first value; every group it could start was already found. Skip.` : i === 0 ? 'The first value tried cannot be a repeat.' : `${S(v(i))} differs from ${S(v(i - 1))}: a new first value.`, pic({ i }, [i]), [['i', i]]);
      if (dupI) continue;
      for (let j = i + 1; j < n - 2; j++) {
        t.emit('fix-j', 7, `Fix a[${S(j)}] = ${S(v(j))} as the second value.`, pic({ i, j }, [i, j]), [['i', i], ['j', j]]);
        const dupJ = j > i + 1 && v(j) === v(j - 1);
        t.emit('dup-j?', 8, dupJ ? `${S(v(j))} equals the previous second value for this first value. Skip.` : j === i + 1 ? 'The first second value for this i cannot be a repeat.' : `${S(v(j))} differs from ${S(v(j - 1))}: a new second value.`, pic({ i, j }, [i, j]), [['i', i], ['j', j]]);
        if (dupJ) continue;
        let lo = j + 1;
        t.emit('lo', 9, `lo = ${S(lo)}: the smallest value after j.`, pic({ i, j, lo }), [['lo', lo]]);
        let hi = n - 1;
        t.emit('hi', 10, `hi = ${S(hi)}: the largest value.`, pic({ i, j, lo, hi }), [['lo', lo], ['hi', hi]]);
        for (;;) {
          const go = lo < hi;
          t.emit('window', 11, go ? `lo (${S(lo)}) < hi (${S(hi)}): pairs remain to try.` : `The pointers met: no more pairs for ${S(v(i))}, ${S(v(j))}.`, pic({ i, j, lo, hi }), [['i', i], ['j', j], ['lo', lo], ['hi', hi]]);
          if (!go) break;
          const sum = v(i) + v(j) + v(lo) + v(hi);
          t.emit('sum', 12, `sum = ${S(v(i))} + ${S(v(j))} + ${S(v(lo))} + ${S(v(hi))} = ${S(sum)}.`, pic({ i, j, lo, hi }, [i, j, lo, hi]), [['sum', sum]]);
          t.emit('low?', 13, sum < target ? `Below ${S(target)}: only raising lo can increase it.` : `Not below ${S(target)}.`, pic({ i, j, lo, hi }, [i, j, lo, hi]), [['sum', sum], ['target', target]]);
          if (sum < target) {
            lo++;
            t.emit('lo++', 14, `lo moves right to ${S(lo)}.`, pic({ i, j, lo, hi }), [['lo', lo], ['hi', hi]]);
            continue;
          }
          t.emit('high?', 15, sum > target ? `Above ${S(target)}: only lowering hi can decrease it.` : `Exactly ${S(target)}: a quadruplet.`, pic({ i, j, lo, hi }, [i, j, lo, hi]), [['sum', sum], ['target', target]]);
          if (sum > target) {
            hi--;
            t.emit('hi--', 16, `hi moves left to ${S(hi)}.`, pic({ i, j, lo, hi }), [['lo', lo], ['hi', hi]]);
            continue;
          }
          out.push([v(i), v(j), v(lo), v(hi)]);
          t.emit('found', 18, `Record [${S(v(i))}, ${S(v(j))}, ${S(v(lo))}, ${S(v(hi))}].`, pic({ i, j, lo, hi }, [i, j, lo, hi]), [['found', quadsText(out)]]);
          lo++;
          t.emit('lo++', 19, `Move lo right to ${S(lo)}: this pair is used up.`, pic({ i, j, lo, hi }), [['lo', lo], ['hi', hi]]);
          hi--;
          t.emit('hi--', 20, `Move hi left to ${S(hi)} as well: with lo changed, the old hi could only match a repeat.`, pic({ i, j, lo, hi }), [['lo', lo], ['hi', hi]]);
          while (lo < hi && v(lo) === v(lo - 1)) lo++;
          t.emit('skip', 21, `Skip repeats of ${S(v(lo - 1))} on the left so the same quadruplet is not recorded twice: lo = ${S(lo)}.`, pic({ i, j, lo, hi }), [['lo', lo], ['hi', hi]]);
        }
      }
    }
    t.emit('done', 26, `Distinct quadruplets summing to ${S(target)}: ${quadsText(out)}.`, pic({}), [['found', quadsText(out)]]);
    return out;
  },
  oracle({ nums, target }) {
    // Every subset of exactly four positions, by bitmask; sorted value keys drop repeats.
    const n = nums.length;
    const found = new Map<string, number[]>();
    for (let mask = 0; mask < 1 << n; mask++) {
      const pick: number[] = [];
      for (let b = 0; b < n; b++) if ((mask & (1 << b)) !== 0) pick.push(nums[b] ?? 0);
      if (pick.length !== 4 || pick.reduce((s, x) => s + x, 0) !== target) continue;
      pick.sort((x, y) => x - y);
      found.set(pick.join(','), pick);
    }
    return [...found.values()];
  },
  format: fmtQuads,
  teaching: {
    statement: 'Given a list of whole numbers and a target, list every distinct group of four values, taken from four different positions, whose sum is the target. Each group is written in ascending order and no group appears twice. Any order of the groups is accepted; Odyssey prints them sorted.',
    inputFormat: 'A list of 1 to 8 whole numbers, each from -20 to 20, and a target from -80 to 80.',
    outputFormat: 'The distinct quadruplets, each in ascending order, e.g. [-2, -1, 1, 2] [-2, 0, 0, 2]; "none" when there are none.',
    intuition: 'It is 3 Sum with one more fixed value. Sort; fix the first two values; then squeeze two pointers from both ends of the rest, skipping equal values at every level so no group is found twice.',
    bruteForce: 'Try every four positions with four nested loops and drop repeats with a set of sorted keys: O(n⁴). A set lookup for the last value brings it to O(n³) with extra memory.',
    optimal: 'Sort, fix two values with two loops, and find the last two with converging pointers, skipping repeated values: O(n³) time and no set.',
    edgeCases: ['Fewer than four numbers → none.', 'All values equal, e.g. 2, 2, 2, 2, 2 with target 8 → [2, 2, 2, 2] once.', 'Negative values and a negative target work unchanged.', 'No group reaches the target → none.'],
    mistakes: ['Skipping a repeated second value by comparing with a[j − 1] even when j = i + 1, which wrongly skips a value equal to the first one.', 'Forgetting to skip repeats at one of the levels, so a quadruplet is listed twice.', 'Sorting with the default comparator in JavaScript, which compares numbers as text.'],
    hints: ['How does 3 Sum find its triplets? What changes if one more value is fixed?', 'In a sorted list, how do you move a pair sum up or down?', 'At which places can a repeated value make the same group appear twice?'],
    interview: 'Present it as k-sum: fix values with loops until two remain, then two pointers. Name each duplicate-skip point and why j > i + 1 is needed. Mention the overflow risk of a four-value sum in fixed-width languages.',
  },
  examples: [
    { name: 'Zeros and pairs', raw: { nums: '3, -1, 0, -3, 1, 0', target: '0' }, why: 'Three quadruplets; the two zeros must not create a fourth.' },
    { name: 'All the same', raw: { nums: '3, 3, 3, 3, 3', target: '12' }, why: 'Five positions give five groups of four, but only one distinct quadruplet; repeats are skipped at every level.' },
    { name: 'Too few numbers', raw: { nums: '1, 2, 3', target: '6' }, why: 'The smallest kind of input: with fewer than four numbers the answer is none.' },
    { name: 'Negatives, no match', raw: { nums: '-5, -3, 1, 4, 9', target: '-20' }, why: 'Even the four smallest values sum to −3, so nothing reaches −20.' },
    { name: 'Negative target', raw: { nums: '-4, -1, -1, 0, 1, 2, -2', target: '-3' }, why: 'Several groups reach a negative target; repeated −1s must be handled.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 1, 3) : randInt(rand, 4, 8);
    const hi = rand() < 0.5 ? 4 : 20;
    const nums = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    let target = randInt(rand, -hi * 2, hi * 2);
    if (n >= 4 && rand() < 0.6) {
      const pool = [...nums];
      target = 0;
      for (let k = 0; k < 4; k++) target += pool.splice(randInt(rand, 0, pool.length - 1), 1)[0] ?? 0;
    }
    return { nums: nums.join(', '), target: String(target) };
  },
};
