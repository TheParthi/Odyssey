import { err, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { arrayViz, gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Binary search on a 2D grid (Odyssey Sheet, Binary Search on 2D arrays, positions 159–160):
 * a peak cell found by halving the columns, and the median of a matrix whose rows are sorted,
 * found by halving the range of values instead of the cells.
 */

const S = String;
type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
type Cell = readonly [number, number];

/** A rectangular grid of whole numbers, one row per line. */
function intGrid(raw: string | undefined, field: string, opts: { maxR: number; maxC: number; lo: number; hi: number }): Parsed<number[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err(field, 'Enter at least one row of whole numbers, one row per line.');
  if (lines.length > opts.maxR) return err(field, `${S(lines.length)} rows is over the limit of ${S(opts.maxR)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    for (const p of parts) {
      if (!/^-?\d+$/.test(p)) return err(field, `Row ${S(i + 1)}: "${p}" is not a whole number.`);
    }
    const nums = parts.map(Number);
    if (nums.length > opts.maxC) return err(field, `Row ${S(i + 1)} has ${S(nums.length)} numbers; the limit is ${S(opts.maxC)}.`);
    const bad = nums.find((x) => x < opts.lo || x > opts.hi);
    if (bad !== undefined) return err(field, `Row ${S(i + 1)}: ${S(bad)} is outside ${S(opts.lo)} to ${S(opts.hi)}.`);
    const width = rows[0]?.length ?? nums.length;
    if (nums.length !== width) return err(field, `Row ${S(i + 1)} has ${S(nums.length)} numbers; row 1 has ${S(width)}. Every row must be the same width.`);
    rows.push(nums);
  }
  return { ok: true, input: rows };
}

const writeGrid = (g: ReadonlyArray<ReadonlyArray<number>>) => g.map((r) => r.join(' ')).join('\n');

// ───────────────────────────── Find a peak in a grid ─────────────────────────────

export interface Mat {
  readonly mat: number[][];
}

/** Value at (r, c), or -1 outside the grid: the border the problem imagines around it. */
function cellAt(mat: ReadonlyArray<ReadonlyArray<number>>, r: number, c: number): number {
  return mat[r]?.[c] ?? -1;
}

/** Every cell strictly above its four neighbours (outside counts as -1), in row-major order. */
function peaksOf(mat: ReadonlyArray<ReadonlyArray<number>>): Cell[] {
  const out: Cell[] = [];
  mat.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v > cellAt(mat, r - 1, c) && v > cellAt(mat, r + 1, c) && v > cellAt(mat, r, c - 1) && v > cellAt(mat, r, c + 1)) out.push([r, c]);
    }),
  );
  return out;
}

function peakGrid(mat: ReadonlyArray<ReadonlyArray<number>>, opts: { lo?: number; hi?: number; cur?: Cell | null; deps?: ReadonlyArray<Cell>; found?: Cell | null; seen?: number }): Viz {
  const lo = opts.lo ?? 0;
  const hi = opts.hi ?? (mat[0]?.length ?? 1) - 1;
  const m = mat[0]?.length ?? 0;
  const tones: Tone[][] = mat.map((row, r) =>
    row.map((_, c): Tone => {
      if (opts.found && opts.found[0] === r && opts.found[1] === c) return 'done';
      if (opts.cur && opts.cur[0] === r && opts.cur[1] === c) return 'on';
      if (c < lo || c > hi) return 'muted';
      if (opts.seen !== undefined && r * m + c < opts.seen) return 'off';
      return 'plain';
    }),
  );
  return gridViz(
    mat.map((row) => row.map(S)),
    { tones, current: opts.cur ?? null, deps: (opts.deps ?? []).map(([a, b]) => [a, b] as const), depsLabel: 'neighbours it is compared with' },
  );
}

const fmtCell = (o: ReadonlyArray<number>) => `[${o.join(', ')}]`;

const peakBrute: Approach<Mat, number[]> = {
  key: 'brute',
  name: 'Test every cell against its neighbours',
  idea: 'Visit the cells row by row and test each one against the four cells around it, treating anything outside the grid as -1. The first cell that beats all four is the peak. It may look at every one of the n·m cells.',
  listing: `function solve({ mat }) {
  const n = mat.length, m = mat[0].length;
  const at = (r, c) => (r < 0 || r >= n || c < 0 || c >= m ? -1 : mat[r][c]);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < m; c++) {
      const v = mat[r][c];
      if (v > at(r - 1, c) && v > at(r + 1, c) && v > at(r, c - 1) && v > at(r, c + 1)) {
        return [r, c];
      }
    }
  }
}`,
  syntaxLines: [9, 10, 11, 12],
  notes: [
    N(1, 'Declares solve, which returns the row and column of the peak cell.', 'The playground and the tests call solve with the parsed grid called mat.', 'The grid is destructured from the input object and only ever read.', 'Returning [row, column] as a pair is the shape the problem asks for.', 'Any search over a grid that reports a position.'),
    N(2, 'Reads the number of rows n and the number of columns m.', 'Both are needed for the loops and for the bounds test on neighbours.', 'mat[0] exists because the grid always has at least one row.', 'Reading the lengths inside every loop works but repeats the lookups.', 'Every grid algorithm that walks rows and columns.'),
    N(3, 'Defines at(r, c): the value of a cell, or -1 when the cell is off the grid.', 'The problem imagines a border of -1 around the grid, so edge cells have outside neighbours.', 'A bounds test first, and only inside the grid is mat[r][c] read.', 'Padding the grid with an extra ring of -1 works too but copies the whole grid.', 'Grid problems that compare a cell with neighbours that may not exist.'),
    N(4, 'Walks the rows from top to bottom.', 'Every cell is a candidate, so every row has to be visited.', 'r counts from 0 up to n - 1.', 'The order does not matter for correctness; row-major is the natural reading order.', 'Visiting every cell of a grid one by one.'),
    N(5, 'Walks the columns of the current row from left to right.', 'Together with the row loop this reaches each cell exactly once.', 'c counts from 0 up to m - 1 inside each row.', 'A single loop over r·m + c is the same work, written less clearly.', 'The inner loop of a full grid scan.'),
    N(6, 'Reads the value of the current cell into v.', 'It is compared four times, so naming it keeps the test readable.', 'mat[r][c] reads row r, column c.', 'Repeating mat[r][c] four times works but is harder to read.', 'Caching a value that a condition uses several times.'),
    N(7, 'Tests whether v is strictly above the cells above, below, left and right.', 'That is exactly what makes a cell a peak.', 'Four comparisons joined by &&; the first failing one stops the test early.', 'Looping over a list of four direction offsets is the same test, a little longer.', 'Local-maximum tests in images, terrain and game boards.'),
    N(8, 'Returns the position of the first peak found.', 'A peak always exists (the largest cell is one), so the scan always gets here.', 'An array of the row and the column, both counted from 0.', 'Collecting every peak and choosing later would waste work.', 'Search loops that stop at the first match.'),
  ],
  complexity: { time: 'O(n·m)', space: 'O(1)', reason: 'In the worst case each of the n·m cells is visited once and compared with four neighbours; nothing but loop counters is stored.' },
  run({ mat }, t) {
    const n = mat.length;
    const m = mat[0]?.length ?? 0;
    t.emit('size', 2, `The grid has ${S(n)} row(s) and ${S(m)} column(s).`, peakGrid(mat, {}), [['n', n], ['m', m]]);
    t.emit('helper', 3, 'at(r, c) gives a cell, or -1 for any position outside the grid.', peakGrid(mat, {}), [['n', n], ['m', m]]);
    for (let r = 0; r < n; r++) {
      t.emit('row', 4, `Row ${S(r)}: test its cells one by one.`, peakGrid(mat, { seen: r * m }), [['r', r]]);
      for (let c = 0; c < m; c++) {
        t.emit('col', 5, `Column ${S(c)} of row ${S(r)}.`, peakGrid(mat, { cur: [r, c], seen: r * m + c }), [['r', r], ['c', c]]);
        const v = cellAt(mat, r, c);
        const nb: Cell[] = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
        const inside = nb.filter(([a, b]) => a >= 0 && a < n && b >= 0 && b < m);
        t.emit('read', 6, `v = ${S(v)}, the value at row ${S(r)}, column ${S(c)}.`, peakGrid(mat, { cur: [r, c], seen: r * m + c }), [['r', r], ['c', c], ['v', v]]);
        const vals = nb.map(([a, b]) => cellAt(mat, a, b));
        const peak = vals.every((x) => v > x);
        t.emit(
          'test',
          7,
          `Neighbours above, below, left, right: ${vals.join(', ')}. ${peak ? `${S(v)} beats all four: it is a peak.` : `${S(v)} does not beat ${S(Math.max(...vals))}, so it is not a peak.`}`,
          peakGrid(mat, { cur: [r, c], deps: inside, seen: r * m + c }),
          [['r', r], ['c', c], ['v', v]],
        );
        if (peak) {
          t.emit('return', 8, `Return [${S(r)}, ${S(c)}]: the peak is ${S(v)}.`, peakGrid(mat, { found: [r, c] }), [['answer', [r, c]]]);
          return [r, c];
        }
      }
    }
    return [-1, -1];
  },
};

export const findPeak2d: AlgorithmDef<Mat, number[]> = {
  id: 'find-peak-2d',
  title: 'Find a peak cell in a grid',
  source: credit(382, 'Find Peak Element - II', 159, 'find-peak-element-ii'),
  family: 'search-sort',
  catalogueIds: ['t0382'],
  fields: [{ name: 'mat', label: 'Grid', hint: 'One row per line, numbers 1–99 separated by spaces. No two side-by-side cells equal, and exactly one peak.', multiline: true }],
  limits: '1–5 rows and 1–5 columns, values 1 to 99, no two adjacent cells equal, exactly one peak (the original allows up to 500 × 500, values to 100 000, and several peaks).',
  parse(raw) {
    const g = intGrid(raw['mat'], 'mat', { maxR: 5, maxC: 5, lo: 1, hi: 99 });
    if (!g.ok) return g;
    const mat = g.input;
    for (let r = 0; r < mat.length; r++) {
      for (let c = 0; c < (mat[0]?.length ?? 0); c++) {
        const v = cellAt(mat, r, c);
        if (c + 1 < (mat[0]?.length ?? 0) && v === cellAt(mat, r, c + 1)) return err('mat', `Row ${S(r + 1)} has ${S(v)} twice side by side (columns ${S(c + 1)} and ${S(c + 2)}). No two adjacent cells may be equal.`);
        if (r + 1 < mat.length && v === cellAt(mat, r + 1, c)) return err('mat', `Column ${S(c + 1)} has ${S(v)} twice, one above the other (rows ${S(r + 1)} and ${S(r + 2)}). No two adjacent cells may be equal.`);
      }
    }
    const peaks = peaksOf(mat);
    if (peaks.length > 1) {
      return err('mat', `This grid has ${S(peaks.length)} peaks (${peaks.map(fmtCell).join(', ')}). Odyssey's version asks for grids with exactly one, so every method must give the same cell; the original accepts any peak.`);
    }
    return { ok: true, input: { mat } };
  },
  optimalName: 'Halve the columns, climb from each column maximum',
  approaches: [peakBrute],
  listing: `function solve({ mat }) {
  const n = mat.length, m = mat[0].length;
  let lo = 0, hi = m - 1;
  for (;;) {
    const mid = Math.floor((lo + hi) / 2);
    let row = 0;
    for (let r = 1; r < n; r++) {
      if (mat[r][mid] > mat[row][mid]) row = r;
    }
    const left = mid > 0 ? mat[row][mid - 1] : -1;
    const right = mid < m - 1 ? mat[row][mid + 1] : -1;
    if (mat[row][mid] > left && mat[row][mid] > right) {
      return [row, mid];
    }
    if (left > mat[row][mid]) {
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
}`,
  syntaxLines: [9, 14, 17, 19, 20, 21],
  notes: [
    N(1, 'Declares solve, which returns the row and column of a peak cell.', 'The playground and the tests call solve with the parsed grid called mat.', 'The grid is destructured from the input object and only ever read.', 'Returning [row, column] as a pair is the shape the problem asks for.', 'Any search over a grid that reports a position.'),
    N(2, 'Reads the number of rows n and the number of columns m.', 'The column count bounds the search; the row count bounds the scan of one column.', 'mat[0] exists because the grid always has at least one row.', 'Reading the lengths inside the loop works but repeats the lookups.', 'Every grid algorithm that walks rows and columns.'),
    N(3, 'Opens a search window over all the columns, from lo = 0 to hi = m - 1.', 'A peak is guaranteed to lie somewhere in this window, and the window shrinks every round.', 'Two column indices, both inclusive.', 'Halving the rows instead works the same way with the roles of rows and columns swapped.', 'Binary search over positions rather than over values.'),
    N(4, 'Repeats until a peak is returned from inside the loop.', 'The window always holds a peak, so the loop is certain to return before the window empties.', 'for (;;) is a loop with no condition; the return on line 13 is its only exit.', 'while (lo <= hi) reads more familiar but would need a return after it that never runs.', 'Searches whose success is guaranteed by an invariant.'),
    N(5, 'Picks the middle column mid of the window.', 'Testing the middle lets one comparison throw away half of the columns.', 'Math.floor of the average of lo and hi; both are small, so nothing overflows.', 'Picking a random column also works on average, but gives no guaranteed bound.', 'The midpoint step of every binary search.'),
    N(6, 'Starts the search for the largest cell of column mid at row 0.', 'The column maximum is already higher than the cells above and below it.', 'row holds the index of the largest value seen so far in this column.', 'Sorting the column would also find it but costs more and changes nothing.', 'Running maximum over a list.'),
    N(7, 'Walks down the rest of column mid, row by row.', 'Every row must be seen to be sure which cell is largest.', 'r starts at 1 because row 0 is already the current best.', 'Math.max over a mapped column gives the value but not its row.', 'Finding the position of a maximum.'),
    N(8, 'Moves row to r when the cell in row r is larger than the best so far.', 'After the loop row points at the top-most largest cell of the column.', 'A strict > keeps the first of equal values, so the choice is deterministic.', 'Using >= would keep the last equal one; either is a correct column maximum.', 'Arg-max scans in statistics and scheduling code.'),
    N(10, 'Reads the cell to the left of the column maximum, or -1 at the left edge.', 'It is one of the two neighbours the column maximum has not yet been compared with.', 'The conditional checks mid > 0 before reading mid - 1.', 'Padding the grid with -1 would remove the check but copies every cell.', 'Reading a neighbour that may lie outside the grid.'),
    N(11, 'Reads the cell to the right of the column maximum, or -1 at the right edge.', 'The other untested neighbour; above and below are already smaller.', 'The conditional checks mid < m - 1 before reading mid + 1.', 'Padding the grid with -1 would remove the check but copies every cell.', 'Reading a neighbour that may lie outside the grid.'),
    N(12, 'Asks whether the column maximum beats both its left and its right neighbour.', 'It already beats the cells above and below, so beating these two makes it a peak.', 'Two strict comparisons joined by &&.', 'Testing all four neighbours again would repeat work the column scan already did.', 'Checking a local maximum along the one remaining axis.'),
    N(13, 'Returns the position of the peak just found.', 'The cell is strictly above all four neighbours, which is what was asked for.', 'An array of the row and the column, both counted from 0.', 'Returning the value as well would answer a different question.', 'Leaving a search the moment the goal is met.'),
    N(15, 'Asks whether the left neighbour is larger than the column maximum.', 'Climbing toward a larger neighbour always leads to a peak on that side.', 'One comparison picks the half of the window to keep.', 'When both sides are larger either half works; checking left first is just a fixed rule.', 'Choosing a direction in a hill-climbing search.'),
    N(16, 'Keeps only the columns to the left of mid.', 'The largest cell of the columns left of mid is bigger than every cell of column mid, so a peak lies there.', 'hi moves to mid - 1, halving the window.', 'Walking left one column at a time also works but costs O(m) rounds.', 'The shrink step of a binary search.'),
    N(18, 'Keeps only the columns to the right of mid.', 'Here the right neighbour is the larger one, so the same argument puts a peak on the right.', 'lo moves to mid + 1, halving the window.', 'Walking right one column at a time also works but costs O(m) rounds.', 'The shrink step of a binary search.'),
  ],
  complexity: { time: 'O(n·log m)', space: 'O(1)', reason: 'The column window halves each round, so there are about log m rounds, and each round scans one column of n cells; only indices are stored.' },
  run({ mat }, t) {
    const n = mat.length;
    const m = mat[0]?.length ?? 0;
    t.emit('size', 2, `The grid has ${S(n)} row(s) and ${S(m)} column(s).`, peakGrid(mat, {}), [['n', n], ['m', m]]);
    let lo = 0;
    let hi = m - 1;
    t.emit('window', 3, `Search columns ${S(lo)} to ${S(hi)}.`, peakGrid(mat, { lo, hi }), [['lo', lo], ['hi', hi]]);
    for (;;) {
      t.emit('round', 4, `A new round on columns ${S(lo)} to ${S(hi)}.`, peakGrid(mat, { lo, hi }), [['lo', lo], ['hi', hi]]);
      const mid = Math.floor((lo + hi) / 2);
      t.emit('mid', 5, `mid = ${S(mid)}, the middle column of the window.`, peakGrid(mat, { lo, hi, deps: mat.map((_, r) => [r, mid] as const) }), [['lo', lo], ['hi', hi], ['mid', mid]]);
      let row = 0;
      t.emit('row', 6, `Start with row 0: ${S(cellAt(mat, 0, mid))} is the largest in column ${S(mid)} so far.`, peakGrid(mat, { lo, hi, cur: [0, mid] }), [['mid', mid], ['row', row]]);
      for (let r = 1; r < n; r++) {
        t.emit('scan', 7, `Look at row ${S(r)} of column ${S(mid)}.`, peakGrid(mat, { lo, hi, cur: [row, mid], deps: [[r, mid]] }), [['mid', mid], ['row', row], ['r', r]]);
        const bigger = cellAt(mat, r, mid) > cellAt(mat, row, mid);
        const was = row;
        if (bigger) row = r;
        t.emit(
          'max',
          8,
          bigger ? `${S(cellAt(mat, r, mid))} is above ${S(cellAt(mat, was, mid))}: row becomes ${S(r)}.` : `${S(cellAt(mat, r, mid))} is not above ${S(cellAt(mat, was, mid))}: row stays ${S(row)}.`,
          peakGrid(mat, { lo, hi, cur: [row, mid] }),
          [['mid', mid], ['row', row], ['r', r]],
        );
      }
      const v = cellAt(mat, row, mid);
      const left = mid > 0 ? cellAt(mat, row, mid - 1) : -1;
      t.emit('left', 10, mid > 0 ? `left = ${S(left)}, the cell beside ${S(v)} on its left.` : 'Column mid is the left edge, so left = -1.', peakGrid(mat, { lo, hi, cur: [row, mid], deps: mid > 0 ? [[row, mid - 1]] : [] }), [['row', row], ['mid', mid], ['left', left]]);
      const right = mid < m - 1 ? cellAt(mat, row, mid + 1) : -1;
      t.emit('right', 11, mid < m - 1 ? `right = ${S(right)}, the cell beside ${S(v)} on its right.` : 'Column mid is the right edge, so right = -1.', peakGrid(mat, { lo, hi, cur: [row, mid], deps: mid < m - 1 ? [[row, mid + 1]] : [] }), [['row', row], ['mid', mid], ['right', right]]);
      const peak = v > left && v > right;
      t.emit('peak?', 12, peak ? `${S(v)} beats ${S(left)} and ${S(right)}: it is a peak.` : `${S(v)} does not beat both ${S(left)} and ${S(right)}: keep searching.`, peakGrid(mat, { lo, hi, cur: [row, mid] }), [['row', row], ['mid', mid], ['left', left], ['right', right]]);
      if (peak) {
        t.emit('return', 13, `Return [${S(row)}, ${S(mid)}]: the peak is ${S(v)}.`, peakGrid(mat, { found: [row, mid] }), [['answer', [row, mid]]]);
        return [row, mid];
      }
      const goLeft = left > v;
      t.emit('which', 15, goLeft ? `left ${S(left)} is above ${S(v)}: a peak lies to the left.` : `left ${S(left)} is not above ${S(v)}, so right ${S(right)} is: a peak lies to the right.`, peakGrid(mat, { lo, hi, cur: [row, mid] }), [['left', left], ['right', right]]);
      if (goLeft) {
        hi = mid - 1;
        t.emit('hi', 16, `hi = ${S(hi)}: keep columns ${S(lo)} to ${S(hi)}.`, peakGrid(mat, { lo, hi }), [['lo', lo], ['hi', hi]]);
      } else {
        lo = mid + 1;
        t.emit('lo', 18, `lo = ${S(lo)}: keep columns ${S(lo)} to ${S(hi)}.`, peakGrid(mat, { lo, hi }), [['lo', lo], ['hi', hi]]);
      }
    }
  },
  oracle: ({ mat }) => {
    // The only peak is the largest cell: any other cell has a path of rising neighbours to a peak.
    let best: [number, number] = [0, 0];
    mat.forEach((row, r) =>
      row.forEach((v, c) => {
        if (v > cellAt(mat, best[0], best[1])) best = [r, c];
      }),
    );
    return best;
  },
  format: fmtCell,
  teaching: {
    statement: 'A grid of positive whole numbers has no two side-by-side or stacked cells equal. Imagine a border of -1 all around it. A peak is a cell strictly larger than the cells directly above, below, left and right of it. Return the [row, column] of a peak, counting from 0. In Odyssey\'s version every grid has exactly one peak, so the answer is a single cell.',
    inputFormat: 'The grid, one row per line, numbers separated by spaces: 1–5 rows, 1–5 columns, values 1 to 99.',
    outputFormat: 'The peak as [row, column], both counted from 0.',
    intuition: 'The largest cell of a column already beats the cells above and below it. If its left or right neighbour is bigger, walking toward that bigger side can only climb, and the climb must end at a peak, so half of the columns can be dropped.',
    bruteForce: 'Test every cell against its four neighbours and return the first that beats them all: O(n·m).',
    optimal: 'Binary search on the columns: find the largest cell of the middle column, return it if it beats its left and right neighbours, otherwise keep the half on the side of the larger neighbour: O(n·log m).',
    edgeCases: ['A grid of a single cell: it beats the -1 border on every side, so it is the peak.', 'A single row: the column search becomes the 1D peak search on that row.', 'The peak on the very edge: the missing neighbour counts as -1, never as an error.'],
    mistakes: ['Comparing a middle-column cell that is not the column maximum: it may lose to the cell above or below and the search goes wrong.', 'Reading mat[row][mid - 1] at the left edge without a bounds check.', 'Assuming the global maximum must be found: any peak is a correct answer in the original problem.'],
    hints: ['Which cell of a column is guaranteed to beat its neighbours above and below?', 'If a cell has a larger neighbour on its left, why must some peak lie on the left side?', 'How many columns are left after each comparison?'],
    interview: 'State the invariant (a peak lies inside the column window), argue why moving toward the larger neighbour keeps it, then give O(n·log m); mention that searching over rows instead gives O(m·log n) and you would pick the shorter side.',
  },
  examples: [
    { name: 'Moves right once', raw: { mat: '1 4 2\n3 6 9\n2 5 7' }, why: 'The middle column maximum 6 loses to 9 on its right, so the search keeps the right side and finds 9 at the edge.' },
    { name: 'Moves left once', raw: { mat: '8 5 3 1\n9 6 4 2\n7 4 2 1' }, why: 'The column maximum 6 loses to 9 on its left, so the left half is kept and the peak sits on the left edge.' },
    { name: 'Single cell', raw: { mat: '7' }, why: 'The smallest grid: the one cell beats the -1 border on all four sides.' },
    { name: 'Single column', raw: { mat: '2\n6\n3' }, why: 'With one column the search is just a scan for the column maximum.' },
  ],
  generate: (rand) => {
    const shape = rand();
    const n = shape < 0.1 ? 1 : randInt(rand, 1, 5);
    const m = shape > 0.9 ? 1 : randInt(rand, 1, 5);
    const pr = randInt(rand, 0, n - 1);
    const pc = randInt(rand, 0, m - 1);
    // Values fall by at least one per step away from the peak, so it is the only peak and no
    // two neighbours (whose distances differ by one) can be equal.
    const g = Array.from({ length: n }, (_, r) => Array.from({ length: m }, (_, c) => 99 - 10 * (Math.abs(r - pr) + Math.abs(c - pc)) - randInt(rand, 0, 9)));
    return { mat: writeGrid(g) };
  },
};

// ───────────────────────────── Median of a row-sorted matrix ─────────────────────────────

export interface Matrix {
  readonly matrix: number[][];
}

function medGrid(matrix: ReadonlyArray<ReadonlyArray<number>>, opts: { mid?: number; cur?: Cell | null; row?: number; upto?: number }): Viz {
  const tones: Tone[][] = matrix.map((row, r) =>
    row.map((v, c): Tone => {
      if (opts.cur && opts.cur[0] === r && opts.cur[1] === c) return 'on';
      if (opts.row !== undefined && r === opts.row && opts.upto !== undefined && c < opts.upto) return 'done';
      if (opts.mid !== undefined && opts.row !== undefined && r < opts.row && v <= opts.mid) return 'done';
      return 'plain';
    }),
  );
  return gridViz(
    matrix.map((row) => row.map(S)),
    { tones, current: opts.cur ?? null, depsLabel: 'counted as at most mid' },
  );
}

const medBrute: Approach<Matrix, number> = {
  key: 'brute',
  name: 'Copy every value, sort, take the middle',
  idea: 'Pour all n·m values into one list, sort it, and read the middle entry. Simple and certainly right, but it ignores that the rows are already sorted and needs a second copy of every value.',
  listing: `function solve({ matrix }) {
  const all = [];
  for (const row of matrix) {
    for (const v of row) {
      all.push(v);
    }
  }
  all.sort((x, y) => x - y);
  return all[Math.floor(all.length / 2)];
}`,
  syntaxLines: [6, 7, 10],
  notes: [
    N(1, 'Declares solve, which returns the median of every value in the matrix.', 'The playground and the tests call solve with the parsed matrix.', 'The matrix is destructured from the input object and only read.', 'Returning one number is exactly what the problem asks for.', 'Any summary statistic computed over a grid.'),
    N(2, 'Starts an empty list that will hold every value of the matrix.', 'Sorting needs all the values side by side in one list.', 'An array literal that grows with push.', 'Using matrix.flat() builds the same list in one call.', 'Flattening a grid before a whole-data operation.'),
    N(3, 'Walks the rows of the matrix from top to bottom.', 'Every row contributes values to the median.', 'for...of hands over each row array in order.', 'An index loop over matrix.length is the same walk.', 'Visiting every row of a table.'),
    N(4, 'Walks the values of the current row from left to right.', 'Every value has to be copied into the list.', 'for...of hands over each number in the row.', 'An index loop over row.length is the same walk.', 'The inner loop of a full grid scan.'),
    N(5, 'Appends the current value to the list.', 'After both loops the list holds all n·m values.', 'push adds at the end of the list.', 'Writing into a pre-sized array by index is equivalent.', 'Collecting data from nested structures.'),
    N(8, 'Sorts the list from smallest to largest.', 'In sorted order the median is simply the middle entry.', 'The compare function x - y sorts numbers by value, not as text.', 'A selection algorithm could find the middle without a full sort, but is far more code.', 'Ordering data before reading ranks or percentiles.'),
    N(9, 'Returns the entry in the middle of the sorted list.', 'With an odd count, exactly half of the other values lie on each side of it.', 'Math.floor(length / 2) is the middle index: 4 for 9 values.', 'Averaging two middle values is only needed when the count is even, which never happens here.', 'Reading a median from sorted data.'),
  ],
  complexity: { time: 'O(n·m·log(n·m))', space: 'O(n·m)', reason: 'Copying is n·m steps, sorting n·m values costs n·m·log(n·m), and the copied list holds every value once.' },
  run({ matrix }, t) {
    const all: number[] = [];
    t.emit('all', 2, 'all starts empty; every value will be copied into it.', arrayViz(all), [['all', []]]);
    matrix.forEach((row, r) => {
      t.emit('row', 3, `Row ${S(r)} holds ${row.join(', ')}.`, medGrid(matrix, { row: r, upto: 0 }), [['row', row]]);
      row.forEach((v, c) => {
        t.emit('value', 4, `Take ${S(v)} from row ${S(r)}, column ${S(c)}.`, medGrid(matrix, { cur: [r, c] }), [['v', v]]);
        all.push(v);
        t.emit('push', 5, `Append ${S(v)}: the list now holds ${S(all.length)} value(s).`, arrayViz(all, { highlight: [all.length - 1] }), [['all', [...all]]]);
      });
    });
    all.sort((x, y) => x - y);
    t.emit('sort', 8, `Sorted: ${all.join(', ')}.`, arrayViz(all, { settled: all.map((_, k) => k) }), [['all', [...all]]]);
    const k = Math.floor(all.length / 2);
    const out = all[k] ?? 0;
    t.emit('return', 9, `The middle index is ${S(k)}, so the median is ${S(out)}.`, arrayViz(all, { highlight: [k], marks: { mid: k } }), [['answer', out]]);
    return out;
  },
};

export const matrixMedian: AlgorithmDef<Matrix, number> = {
  id: 'matrix-median',
  title: 'Median of a matrix with sorted rows',
  source: credit(202, 'Matrix Median', 160, 'matrix-median'),
  family: 'search-sort',
  catalogueIds: ['t0202'],
  fields: [{ name: 'matrix', label: 'Matrix', hint: 'One row per line, numbers 1–99, each row sorted from small to large. Rows × columns must be odd.', multiline: true }],
  limits: '1–5 rows and 1–5 columns with an odd number of cells, values 1 to 99, each row non-decreasing (the original allows up to 10^6 cells and values to 10^9).',
  parse(raw) {
    const g = intGrid(raw['matrix'], 'matrix', { maxR: 5, maxC: 5, lo: 1, hi: 99 });
    if (!g.ok) return g;
    const matrix = g.input;
    for (const [r, row] of matrix.entries()) {
      const k = row.findIndex((v, c) => c > 0 && v < (row[c - 1] ?? v));
      if (k > 0) return err('matrix', `Row ${S(r + 1)} is not sorted: ${S(row[k - 1])} is followed by ${S(row[k])}. Every row must go from small to large.`);
    }
    const cells = matrix.length * (matrix[0]?.length ?? 0);
    if (cells % 2 === 0) return err('matrix', `The matrix has ${S(cells)} cells, an even number. The median is only defined here for an odd count, so use an odd number of rows and of columns.`);
    return { ok: true, input: { matrix } };
  },
  optimalName: 'Binary search on the answer value',
  approaches: [medBrute],
  listing: `function solve({ matrix }) {
  const n = matrix.length, m = matrix[0].length;
  const half = Math.floor((n * m) / 2);
  let lo = matrix[0][0], hi = matrix[0][m - 1];
  for (let r = 1; r < n; r++) {
    lo = Math.min(lo, matrix[r][0]);
    hi = Math.max(hi, matrix[r][m - 1]);
  }
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    let count = 0;
    for (let r = 0; r < n; r++) {
      let a = 0, b = m;
      while (a < b) {
        const k = Math.floor((a + b) / 2);
        if (matrix[r][k] <= mid) {
          a = k + 1;
        } else {
          b = k;
        }
      }
      count += a;
    }
    if (count <= half) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return lo;
}`,
  syntaxLines: [8, 18, 20, 21, 23, 26, 28, 29, 31],
  notes: [
    N(1, 'Declares solve, which returns the median of every value in the matrix.', 'The playground and the tests call solve with the parsed matrix.', 'The matrix is destructured from the input object and only read.', 'Returning one number is exactly what the problem asks for.', 'Any summary statistic computed over a grid.'),
    N(2, 'Reads the number of rows n and the number of columns m.', 'They give the cell count and bound the loops below.', 'matrix[0] exists because there is always at least one row.', 'Reading the lengths inside each loop works but repeats the lookups.', 'Every grid algorithm that walks rows and columns.'),
    N(3, 'Works out half, the number of values that must lie strictly below the median.', 'With an odd count n·m, the median has exactly half of the other values on each side.', 'Math.floor((n·m) / 2): 4 for a 3 × 3 matrix.', 'Writing (n·m - 1) / 2 gives the same number for an odd count.', 'Rank questions: median, k-th smallest, percentile.'),
    N(4, 'Starts the value window at the first row\'s smallest and largest values.', 'The median must lie between the smallest and the largest value in the matrix.', 'Each row is sorted, so its smallest value is first and its largest is last.', 'Using the fixed bounds 1 and 99 also works, with a round or two more.', 'Setting the range of a binary search on the answer.'),
    N(5, 'Walks the remaining rows to widen the window.', 'The true smallest and largest values may sit in any row.', 'r starts at 1 because row 0 already set lo and hi.', 'Scanning every cell would find them too, at O(n·m) instead of O(n).', 'Finding global bounds from sorted pieces.'),
    N(6, 'Lowers lo if this row starts with a smaller value.', 'lo must be the smallest value anywhere in the matrix.', 'Math.min with the row\'s first value, which is that row\'s smallest.', 'An if statement with an assignment is the same thing written longer.', 'Keeping a running minimum.'),
    N(7, 'Raises hi if this row ends with a larger value.', 'hi must be the largest value anywhere in the matrix.', 'Math.max with the row\'s last value, which is that row\'s largest.', 'An if statement with an assignment is the same thing written longer.', 'Keeping a running maximum.'),
    N(9, 'Repeats while the value window still holds candidates.', 'Each round halves the window until lo is the smallest value with more than half the cells at or below it.', 'The loop stops when lo passes hi; lo is then the answer.', 'Searching the n·m positions directly is impossible because the matrix as a whole is not sorted.', 'Binary search on the answer, when the answer can be checked by counting.'),
    N(10, 'Picks the middle value mid of the window as a guess.', 'Counting the cells at or below mid tells which half the median is in.', 'Math.floor of the average; values are small, so nothing overflows.', 'Trying every value from lo to hi works but takes O(range) rounds instead of O(log range).', 'The midpoint step of every binary search.'),
    N(11, 'Resets count, the number of cells whose value is at most mid.', 'This count is what decides which half of the window to keep.', 'A plain counter that each row adds to.', 'Keeping counts from earlier rounds does not help because mid changes.', 'Counting how many items fall below a threshold.'),
    N(12, 'Walks the rows, counting in each one separately.', 'Each row is sorted, so its count can be found by a binary search of its own.', 'r goes from 0 up to n - 1.', 'Counting every cell one by one costs m per row instead of log m.', 'Combining per-part answers from sorted pieces.'),
    N(13, 'Opens a search window a to b over the row\'s positions, from 0 to m.', 'It will find the first position whose value is above mid (the upper bound).', 'b = m is one past the end, so "no value is above mid" is a possible answer.', 'Calling a library upper-bound function does the same in languages that have one.', 'Upper-bound searches in sorted arrays.'),
    N(14, 'Repeats while the position window is not empty.', 'When a meets b it points at the first value above mid.', 'A half-open window: a is inside it, b is not.', 'A closed window with a <= b works too but needs different updates.', 'The loop of a lower- or upper-bound search.'),
    N(15, 'Picks the middle position k of the row window.', 'Checking k decides which half of the row to keep.', 'Math.floor of the average of a and b.', 'A linear scan of the row is simpler but slower.', 'The midpoint step of a binary search.'),
    N(16, 'Asks whether the value at position k is at most mid.', 'If it is, every position up to k counts, so the boundary lies further right.', 'A single comparison of the row value with the guess.', 'Using < instead would count values below mid only, which answers a different question.', 'Splitting a sorted row at a threshold.'),
    N(17, 'Moves a past position k.', 'Positions 0 to k all hold values at most mid.', 'a becomes k + 1.', 'Stepping a by one would be a linear scan.', 'The shrink step of an upper-bound search.'),
    N(19, 'Moves b down to k.', 'The value at k is above mid, so the boundary is at k or to its left.', 'b becomes k; it stays outside the window.', 'b = k - 1 would skip the possible answer k.', 'The shrink step of an upper-bound search.'),
    N(22, 'Adds this row\'s count, a, to the total count.', 'a is the number of values in the row that are at most mid.', 'The upper bound is also a count because positions start at 0.', 'Keeping a list of per-row counts adds memory and nothing else.', 'Summing counts across sorted pieces.'),
    N(24, 'Asks whether at most half of the cells are at or below mid.', 'Then mid is too small to be the median: the median has more than half the cells at or below it.', 'Compares the count with half.', 'Comparing with half + 1 using < is the same test written differently.', 'Deciding a binary search by a count.'),
    N(25, 'Moves lo above mid.', 'mid and every smaller value have too few cells at or below them.', 'lo becomes mid + 1.', 'Moving lo by one would make the search linear in the value range.', 'Shrinking a value window from below.'),
    N(27, 'Moves hi below mid.', 'mid has enough cells at or below it, so the median is mid or smaller; lo keeps track of it.', 'hi becomes mid - 1.', 'Remembering mid as the best answer so far works too and returns it instead of lo.', 'Shrinking a value window from above.'),
    N(30, 'Returns lo, the smallest value with more than half the cells at or below it.', 'That value is the median, and it always occurs in the matrix.', 'The loop ends with lo just above hi, at that boundary.', 'Returning hi + 1 is the same number.', 'Reading the answer at the end of a binary search on values.'),
  ],
  complexity: { time: 'O(n·log m·log R)', space: 'O(1)', reason: 'The value range R (largest minus smallest) halves each round, and each round runs a binary search of log m steps in each of the n rows; only counters are stored.' },
  run({ matrix }, t) {
    const n = matrix.length;
    const m = matrix[0]?.length ?? 0;
    const at = (r: number, c: number) => matrix[r]?.[c] ?? 0;
    t.emit('size', 2, `The matrix has ${S(n)} row(s) and ${S(m)} column(s).`, medGrid(matrix, {}), [['n', n], ['m', m]]);
    const half = Math.floor((n * m) / 2);
    t.emit('half', 3, `${S(n * m)} cells, so the median has ${S(half)} value(s) on each side of it.`, medGrid(matrix, {}), [['half', half]]);
    let lo = at(0, 0);
    let hi = at(0, m - 1);
    t.emit('bounds', 4, `Row 0 gives lo = ${S(lo)} and hi = ${S(hi)}.`, medGrid(matrix, {}), [['lo', lo], ['hi', hi]]);
    for (let r = 1; r < n; r++) {
      t.emit('row', 5, `Check row ${S(r)} for a smaller first or larger last value.`, medGrid(matrix, {}), [['r', r], ['lo', lo], ['hi', hi]]);
      lo = Math.min(lo, at(r, 0));
      t.emit('min', 6, `Row ${S(r)} starts with ${S(at(r, 0))}: lo = ${S(lo)}.`, medGrid(matrix, { cur: [r, 0] }), [['lo', lo]]);
      hi = Math.max(hi, at(r, m - 1));
      t.emit('max', 7, `Row ${S(r)} ends with ${S(at(r, m - 1))}: hi = ${S(hi)}.`, medGrid(matrix, { cur: [r, m - 1] }), [['hi', hi]]);
    }
    for (;;) {
      const go = lo <= hi;
      t.emit('loop', 9, go ? `Values ${S(lo)} to ${S(hi)} are still possible.` : `lo ${S(lo)} has passed hi ${S(hi)}: the search is over.`, medGrid(matrix, {}), [['lo', lo], ['hi', hi]]);
      if (!go) break;
      const mid = Math.floor((lo + hi) / 2);
      t.emit('mid', 10, `Guess mid = ${S(mid)}.`, medGrid(matrix, {}), [['lo', lo], ['hi', hi], ['mid', mid]]);
      let count = 0;
      t.emit('count', 11, `Count the cells with a value of at most ${S(mid)}.`, medGrid(matrix, { mid, row: 0 }), [['mid', mid], ['count', 0]]);
      for (let r = 0; r < n; r++) {
        t.emit('row', 12, `Row ${S(r)} holds ${matrix[r]?.join(', ') ?? ''}.`, medGrid(matrix, { mid, row: r }), [['mid', mid], ['r', r], ['count', count]]);
        let a = 0;
        let b = m;
        t.emit('window', 13, `Search row ${S(r)} for the first value above ${S(mid)}: a = 0, b = ${S(m)}.`, medGrid(matrix, { mid, row: r }), [['a', a], ['b', b]]);
        for (;;) {
          const more = a < b;
          t.emit('inner', 14, more ? `Positions ${S(a)} to ${S(b - 1)} are still open.` : `a = b = ${S(a)}: row ${S(r)} has ${S(a)} value(s) at most ${S(mid)}.`, medGrid(matrix, { mid, row: r, upto: a }), [['a', a], ['b', b]]);
          if (!more) break;
          const k = Math.floor((a + b) / 2);
          t.emit('k', 15, `k = ${S(k)}, the middle open position.`, medGrid(matrix, { mid, row: r, upto: a, cur: [r, k] }), [['a', a], ['b', b], ['k', k]]);
          const small = at(r, k) <= mid;
          t.emit('test', 16, small ? `${S(at(r, k))} is at most ${S(mid)}: count it and look right.` : `${S(at(r, k))} is above ${S(mid)}: look left.`, medGrid(matrix, { mid, row: r, upto: a, cur: [r, k] }), [['k', k], ['value', at(r, k)]]);
          if (small) {
            a = k + 1;
            t.emit('a', 17, `a = ${S(a)}: positions before a are counted.`, medGrid(matrix, { mid, row: r, upto: a }), [['a', a], ['b', b]]);
          } else {
            b = k;
            t.emit('b', 19, `b = ${S(b)}: the first value above ${S(mid)} is at ${S(b)} or before it.`, medGrid(matrix, { mid, row: r, upto: a }), [['a', a], ['b', b]]);
          }
        }
        count += a;
        t.emit('add', 22, `Add ${S(a)} from row ${S(r)}: count = ${S(count)}.`, medGrid(matrix, { mid, row: r + 1 }), [['count', count]]);
      }
      const small = count <= half;
      t.emit('decide', 24, small ? `Only ${S(count)} cell(s) are at most ${S(mid)}, not more than ${S(half)}: the median is larger.` : `${S(count)} cells are at most ${S(mid)}, more than ${S(half)}: the median is ${S(mid)} or smaller.`, medGrid(matrix, { mid, row: n }), [['count', count], ['half', half]]);
      if (small) {
        lo = mid + 1;
        t.emit('lo', 25, `lo = ${S(lo)}: values up to mid are ruled out.`, medGrid(matrix, {}), [['lo', lo], ['hi', hi]]);
      } else {
        hi = mid - 1;
        t.emit('hi', 27, `hi = ${S(hi)}: values above mid are ruled out.`, medGrid(matrix, {}), [['lo', lo], ['hi', hi]]);
      }
    }
    t.emit('return', 30, `Return lo = ${S(lo)}, the median.`, medGrid(matrix, {}), [['answer', lo]]);
    return lo;
  },
  oracle: ({ matrix }) => {
    // The median is the value with at most half the cells strictly below it and more than half at or below it.
    const all = matrix.flat();
    const half = Math.floor(all.length / 2);
    for (const v of all) {
      const below = all.filter((x) => x < v).length;
      const upTo = all.filter((x) => x <= v).length;
      if (below <= half && upTo > half) return v;
    }
    return -1;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Each row of a matrix is sorted from small to large, and the total number of cells is odd. Return the median: the value that would sit exactly in the middle if every value of the matrix were written in one sorted list.',
    inputFormat: 'The matrix, one row per line, numbers separated by spaces: 1–5 rows and 1–5 columns with an odd number of cells, values 1 to 99, each row non-decreasing.',
    outputFormat: 'One number, the median.',
    intuition: 'The median is the smallest value that has more than half of the cells at or below it. Counting the cells at or below a guess is fast because every row is sorted, so the guess itself can be binary searched over the range of values.',
    bruteForce: 'Copy all values into one list, sort it and take the middle: O(n·m·log(n·m)) time and O(n·m) extra space.',
    optimal: 'Binary search the value between the smallest and the largest entry; for each guess count the cells at most the guess with an upper-bound search in each row, and move the window by comparing the count with half: O(n·log m·log R).',
    edgeCases: ['A single cell: its value is the median.', 'Repeated values: the median may occur several times, and the count must include all copies (<=, not <).', 'A single row: the matrix is already one sorted list and the answer is its middle entry.'],
    mistakes: ['Counting values strictly below the guess instead of at or below it, which shifts the answer by one value.', 'Binary searching over positions of the whole matrix: the matrix as a whole is not sorted, only its rows are.', 'Starting the value window at 0 and the global maximum of the type: correct, but more rounds than needed; and forgetting that the final answer is lo, not mid.'],
    hints: ['How many values must be at or below the median when the count is odd?', 'Given a guess x, how fast can you count the values at most x in one sorted row?', 'Can you binary search over values instead of over positions?'],
    interview: 'Present it as binary search on the answer: the predicate "more than half the cells are at most x" is monotone in x. Give O(n·log m·log R) and compare it with the sort-everything approach; mention a min-heap merge of the rows as another option at O(n·m·log n).',
  },
  examples: [
    { name: 'Three sorted rows', raw: { matrix: '2 6 9\n1 3 8\n4 5 7' }, why: 'Values 1 to 9 spread over the rows; the median 5 sits in the last row.' },
    { name: 'Repeated values', raw: { matrix: '1 4 4\n2 4 6\n3 4 9' }, why: 'The median 4 appears four times; counting with <= handles the copies.' },
    { name: 'Single cell', raw: { matrix: '42' }, why: 'The smallest matrix: one value, which is its own median.' },
    { name: 'One row', raw: { matrix: '3 5 8 11 20' }, why: 'With a single row the matrix is already sorted, so the answer is the middle entry 8.' },
  ],
  generate: (rand) => {
    const odd = [1, 3, 5];
    const n = odd[randInt(rand, 0, 2)] ?? 3;
    const m = odd[randInt(rand, 0, 2)] ?? 3;
    const top = rand() < 0.3 ? 9 : 99;
    const g = Array.from({ length: n }, () => Array.from({ length: m }, () => randInt(rand, 1, top)).sort((x, y) => x - y));
    return { matrix: writeGrid(g) };
  },
};

export const BS_2D = [findPeak2d, matrixMedian] as const;
