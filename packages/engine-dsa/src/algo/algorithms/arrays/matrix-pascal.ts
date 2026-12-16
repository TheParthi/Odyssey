import { err, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { arrayViz, gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Odyssey Sheet positions 105–108 (Arrays, FAQs Medium): spiral order of a matrix and the three
 * Pascal's triangle problems. The Pascal problems are 1-based, as the source states: row 1 is
 * [1], and in Pascal's Triangle I column 1 is the first entry of a row.
 */

const S = String;
type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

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

const fmtList = (o: ReadonlyArray<number>) => `[${o.join(', ')}]`;

/** n! for small n (at most 14 here), exact in a double. */
function factorial(n: number): number {
  let f = 1;
  for (let k = 2; k <= n; k++) f *= k;
  return f;
}
/** C(n, k) from factorials: independent of every listing below. */
const choose = (n: number, k: number): number => Math.round(factorial(n) / (factorial(k) * factorial(n - k)));

// ───────────────────────────── Spiral matrix ─────────────────────────────

interface Mat {
  readonly matrix: number[][];
}

function matViz(matrix: ReadonlyArray<ReadonlyArray<number>>, taken: ReadonlyArray<ReadonlyArray<boolean>>, cur: readonly [number, number] | null, next: ReadonlyArray<readonly [number, number]> = []): Viz {
  const tones: Tone[][] = matrix.map((row, i) => row.map((_, j): Tone => (cur !== null && cur[0] === i && cur[1] === j ? 'on' : taken[i]?.[j] === true ? 'done' : 'plain')));
  return gridViz(
    matrix.map((row) => row.map(S)),
    { tones, current: cur, deps: next.map(([a, b]) => [a, b] as const), depsLabel: 'next cell in the walk' },
  );
}

const spiralBrute: Approach<Mat, number[]> = {
  key: 'brute',
  name: 'Walk and turn when blocked',
  idea: 'Simulate a walker: start at the top-left heading right, take each cell, mark it as visited, and turn clockwise whenever the next step would leave the matrix or land on a visited cell. Easy to trust, but it needs a second m × n grid of visited marks.',
  listing: `function solve({ matrix }) {
  const m = matrix.length, n = matrix[0].length;
  const seen = matrix.map((row) => row.map(() => false));
  const dr = [0, 1, 0, -1], dc = [1, 0, -1, 0];
  const out = [];
  let r = 0, c = 0, d = 0;
  for (let k = 0; k < m * n; k++) {
    out.push(matrix[r][c]);
    seen[r][c] = true;
    const nr = r + dr[d], nc = c + dc[d];
    if (nr < 0 || nr >= m || nc < 0 || nc >= n || seen[nr][nc]) {
      d = (d + 1) % 4;
    }
    r += dr[d];
    c += dc[d];
  }
  return out;
}`,
  syntaxLines: [13, 16, 18],
  notes: [
    N(1, 'Declares solve, which returns the matrix values in clockwise spiral order.', 'The playground and the tests call solve with the parsed matrix.', 'The matrix is only read; a separate grid records what was visited.', 'Returning a flat list of values is what the problem asks for.', 'Any walk over a grid that follows movement rules.'),
    N(2, 'Reads the number of rows m and columns n.', 'They bound the walk and give the total count of cells.', 'matrix[0].length is safe because there is at least one row.', 'Reading the lengths inside the loop works but repeats the lookup.', 'Any grid algorithm that checks bounds.'),
    N(3, 'Builds an m × n grid of visited marks, all false.', 'The walker must know which cells it has already taken.', 'map over each row produces a fresh row of false values.', 'The boundary approach avoids this extra grid entirely.', 'Grid walks that must not revisit a cell.'),
    N(4, 'Lists the four directions in clockwise order: right, down, left, up.', 'Turning clockwise is then just moving to the next entry.', 'dr is the row change and dc the column change for each direction.', 'A switch statement over direction names is longer and easier to get wrong.', 'Grid movement with a fixed turning order.'),
    N(5, 'Creates the output list for the values in visiting order.', 'Each cell is appended the moment the walker steps on it.', 'An empty array that grows with push.', 'Pre-sizing it to m × n and writing by index is equivalent.', 'Collecting the order of a traversal.'),
    N(6, 'Starts the walker at the top-left cell, facing right.', 'A clockwise spiral begins along the top row from the left.', 'r and c are the position; d = 0 picks "right" from the direction lists.', 'Any other start would trace a different spiral.', 'Initialising a simulation state.'),
    N(7, 'Takes exactly one step per cell, m × n times.', 'Every cell is visited once, so that many steps finish the walk.', 'k only counts; the position lives in r and c.', 'Looping until no move is possible needs an extra stopping test.', 'Simulations with a known number of steps.'),
    N(8, 'Appends the value under the walker to the output.', 'This cell is the next one in spiral order.', 'matrix[r][c] reads row r, column c.', 'Recording positions instead of values is a small change.', 'Recording a traversal as it happens.'),
    N(9, 'Marks the current cell as visited.', 'The walker must never step onto it again.', 'The matching entry of seen becomes true.', 'Overwriting the matrix with a sentinel saves memory but destroys the input.', 'Avoiding repeated visits in a grid.'),
    N(10, 'Works out where one more step in the current direction would land.', 'That cell must be checked before moving there.', 'Adds the direction\'s row and column change to the position.', 'Moving first and undoing a bad move is clumsier.', 'Look-ahead before a move in a grid.'),
    N(11, 'Asks whether that cell is outside the matrix or already visited.', 'Either way the walker cannot go there and must turn.', 'The bounds are tested first, so seen is never read outside the grid.', 'Checking seen first could read a row that does not exist.', 'Blocked-move detection in grid walks.'),
    N(12, 'Turns clockwise to the next direction.', 'In a spiral one turn is always enough to find the next free cell.', 'Adding 1 and taking the remainder by 4 wraps from "up" back to "right".', 'Keeping a list of turns per layer is more complicated.', 'Cycling through a fixed list of states.'),
    N(14, 'Moves the walker one row in the chosen direction.', 'The next cell to take is one step away.', 'Adds the row change of direction d.', 'Combining both moves in one line is equivalent.', 'Applying a move vector in a grid.'),
    N(15, 'Moves the walker one column in the chosen direction.', 'Together with the row move it reaches the next cell.', 'Adds the column change of direction d.', 'Combining both moves in one line is equivalent.', 'Applying a move vector in a grid.'),
    N(17, 'Returns the values in the order they were visited.', 'Every cell has been taken exactly once.', 'A plain return of the output list.', 'Nothing else needs computing after the walk.', 'The end of a grid traversal.'),
  ],
  complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'Each of the m·n cells is visited once with constant work, but the visited grid holds m·n marks.' },
  run({ matrix }, t) {
    const m = matrix.length;
    const n = matrix[0]?.length ?? 0;
    t.emit('size', 2, `The matrix has ${S(m)} row(s) and ${S(n)} column(s).`, matViz(matrix, [], null), [['m', m], ['n', n]]);
    const seen = matrix.map((row) => row.map(() => false));
    t.emit('seen', 3, 'Every cell starts unvisited.', matViz(matrix, seen, null), [['m', m], ['n', n]]);
    const dr = [0, 1, 0, -1];
    const dc = [1, 0, -1, 0];
    const names = ['right', 'down', 'left', 'up'];
    t.emit('dirs', 4, 'Directions in clockwise order: right, down, left, up.', matViz(matrix, seen, null), [['m', m], ['n', n]]);
    const out: number[] = [];
    t.emit('out', 5, 'out starts empty; values join it in visiting order.', matViz(matrix, seen, null), [['out', out]]);
    let r = 0;
    let c = 0;
    let d = 0;
    t.emit('start', 6, 'Start at the top-left cell, facing right.', matViz(matrix, seen, [0, 0]), [['r', r], ['c', c], ['d', names[d]]]);
    for (let k = 0; k < m * n; k++) {
      t.emit('step', 7, `Step ${S(k + 1)} of ${S(m * n)}.`, matViz(matrix, seen, [r, c]), [['k', k], ['r', r], ['c', c], ['d', names[d]]]);
      const v = matrix[r]?.[c] ?? 0;
      out.push(v);
      t.emit('take', 8, `Take ${S(v)} at row ${S(r)}, column ${S(c)}.`, matViz(matrix, seen, [r, c]), [['r', r], ['c', c], ['out', out]]);
      const row = seen[r];
      if (row !== undefined) row[c] = true;
      t.emit('mark', 9, `Mark row ${S(r)}, column ${S(c)} as visited.`, matViz(matrix, seen, [r, c]), [['r', r], ['c', c], ['out', out]]);
      const nr = r + (dr[d] ?? 0);
      const nc = c + (dc[d] ?? 0);
      const inside = nr >= 0 && nr < m && nc >= 0 && nc < n;
      t.emit('peek', 10, inside ? `Going ${S(names[d])} would land on row ${S(nr)}, column ${S(nc)}.` : `Going ${S(names[d])} would leave the matrix.`, matViz(matrix, seen, [r, c], inside ? [[nr, nc]] : []), [['nr', nr], ['nc', nc], ['d', names[d]]]);
      const blocked = !inside || seen[nr]?.[nc] === true;
      t.emit('blocked?', 11, blocked ? (inside ? 'That cell is already visited: the walker must turn.' : 'That is outside the matrix: the walker must turn.') : 'That cell is free: keep going the same way.', matViz(matrix, seen, [r, c], inside ? [[nr, nc]] : []), [['nr', nr], ['nc', nc], ['d', names[d]]]);
      if (blocked) {
        d = (d + 1) % 4;
        t.emit('turn', 12, `Turn clockwise: now facing ${S(names[d])}.`, matViz(matrix, seen, [r, c]), [['d', names[d]]]);
      }
      r += dr[d] ?? 0;
      t.emit('move r', 14, `Row becomes ${S(r)}.`, matViz(matrix, seen, null), [['r', r], ['c', c], ['d', names[d]]]);
      c += dc[d] ?? 0;
      t.emit('move c', 15, `Column becomes ${S(c)}.`, matViz(matrix, seen, null), [['r', r], ['c', c], ['d', names[d]]]);
    }
    t.emit('return', 17, `Spiral order: ${fmtList(out)}.`, matViz(matrix, seen, null), [['out', out]]);
    return out;
  },
};

export const spiralMatrix: AlgorithmDef<Mat, number[]> = {
  id: 'spiral-matrix',
  title: 'Print the matrix in spiral manner',
  source: credit(107, 'Print the matrix in spiral manner', 105, 'print-the-matrix-in-spiral-manner'),
  family: 'array',
  catalogueIds: ['t0107'],
  optimalName: 'Shrink four boundaries layer by layer',
  approaches: [spiralBrute],
  fields: [{ name: 'matrix', label: 'Matrix', hint: 'One row per line, numbers separated by spaces or commas. Up to 5 × 5.', multiline: true }],
  limits: '1–5 rows and 1–5 columns, every row the same width, each value from -100 to 100. (The original allows up to 100 × 100; five keeps every turn visible.)',
  parse(raw) {
    const g = intGrid(raw['matrix'], 'matrix', { maxR: 5, maxC: 5, lo: -100, hi: 100 });
    return g.ok ? { ok: true, input: { matrix: g.input } } : g;
  },
  listing: `function solve({ matrix }) {
  const out = [];
  let top = 0, bottom = matrix.length - 1;
  let left = 0, right = matrix[0].length - 1;
  while (top <= bottom && left <= right) {
    for (let j = left; j <= right; j++) {
      out.push(matrix[top][j]);
    }
    top++;
    for (let i = top; i <= bottom; i++) {
      out.push(matrix[i][right]);
    }
    right--;
    if (top <= bottom) {
      for (let j = right; j >= left; j--) {
        out.push(matrix[bottom][j]);
      }
      bottom--;
    }
    if (left <= right) {
      for (let i = bottom; i >= top; i--) {
        out.push(matrix[i][left]);
      }
      left++;
    }
  }
  return out;
}`,
  syntaxLines: [8, 12, 17, 19, 23, 25, 26, 28],
  notes: [
    N(1, 'Declares solve, which returns the matrix values in clockwise spiral order.', 'The playground and the tests call solve with the parsed matrix.', 'The matrix is only read; four numbers track the part not yet taken.', 'Returning a flat list of values is what the problem asks for.', 'Layer-by-layer traversals of a grid.'),
    N(2, 'Creates the output list for the values in spiral order.', 'Values are appended side by side as each edge is taken.', 'An empty array that grows with push.', 'Pre-sizing it to m × n and writing by index is equivalent.', 'Collecting the order of a traversal.'),
    N(3, 'Sets the top and bottom boundaries to the first and last rows.', 'The rows still to be taken always lie between them.', 'top counts up and bottom counts down as rows are used.', 'A visited grid would also work but costs m × n memory.', 'Shrinking a window from both ends.'),
    N(4, 'Sets the left and right boundaries to the first and last columns.', 'The columns still to be taken always lie between them.', 'matrix[0].length is safe because there is at least one row.', 'Same idea as the row boundaries, for columns.', 'Shrinking a window from both ends.'),
    N(5, 'Keeps going while an untaken rectangle remains.', 'Each pass peels one outer ring off that rectangle.', 'The rectangle is empty once either pair of boundaries crosses.', 'Counting taken cells up to m × n is another way to stop.', 'Peeling layers until nothing is left.'),
    N(6, 'Walks the top edge from left to right.', 'A clockwise ring starts along its top row.', 'j runs over the columns from left to right inclusive.', 'Nothing simpler: every cell of the edge must be taken.', 'Reading one side of a rectangle.'),
    N(7, 'Takes the value on the top edge.', 'It is the next cell in spiral order.', 'Row top, column j.', 'Storing positions instead of values is a small change.', 'Recording a traversal as it happens.'),
    N(9, 'Moves the top boundary down one row.', 'That row is now fully taken.', 'top grows by one; the rectangle loses its top row.', 'Doing this before the right edge stops the corner being taken twice.', 'Shrinking a window after using its edge.'),
    N(10, 'Walks the right edge from top to bottom.', 'After the top row, a clockwise ring goes down its right side.', 'i starts at the new top, so the corner already taken is skipped.', 'Nothing simpler: every cell of the edge must be taken.', 'Reading one side of a rectangle.'),
    N(11, 'Takes the value on the right edge.', 'It is the next cell in spiral order.', 'Row i, column right.', 'Storing positions instead of values is a small change.', 'Recording a traversal as it happens.'),
    N(13, 'Moves the right boundary one column to the left.', 'That column is now fully taken.', 'right shrinks by one; the rectangle loses its right column.', 'Doing it now stops the bottom-right corner being taken twice.', 'Shrinking a window after using its edge.'),
    N(14, 'Checks that a bottom row is still left to take.', 'If the rectangle was a single row, it is already used up.', 'top has moved down, so top > bottom means no rows remain.', 'Without this guard a single row would be read twice, backwards.', 'Guarding against degenerate one-row layers.'),
    N(15, 'Walks the bottom edge from right to left.', 'A clockwise ring comes back along its bottom row.', 'j runs from the new right boundary down to left.', 'Nothing simpler: every cell of the edge must be taken.', 'Reading one side of a rectangle backwards.'),
    N(16, 'Takes the value on the bottom edge.', 'It is the next cell in spiral order.', 'Row bottom, column j.', 'Storing positions instead of values is a small change.', 'Recording a traversal as it happens.'),
    N(18, 'Moves the bottom boundary up one row.', 'That row is now fully taken.', 'bottom shrinks by one; the rectangle loses its bottom row.', 'Doing it now stops the bottom-left corner being taken twice.', 'Shrinking a window after using its edge.'),
    N(20, 'Checks that a left column is still left to take.', 'If the rectangle was a single column, it is already used up.', 'right has moved left, so left > right means no columns remain.', 'Without this guard a single column would be read twice.', 'Guarding against degenerate one-column layers.'),
    N(21, 'Walks the left edge from bottom to top.', 'A clockwise ring closes by going up its left side.', 'i runs from the new bottom up to top.', 'Nothing simpler: every cell of the edge must be taken.', 'Reading one side of a rectangle backwards.'),
    N(22, 'Takes the value on the left edge.', 'It is the next cell in spiral order.', 'Row i, column left.', 'Storing positions instead of values is a small change.', 'Recording a traversal as it happens.'),
    N(24, 'Moves the left boundary one column to the right.', 'That column is now fully taken, closing this ring.', 'left grows by one; the next pass works on the inner rectangle.', 'Same pattern as the other three boundary moves.', 'Shrinking a window after using its edge.'),
    N(27, 'Returns the values in spiral order.', 'Every ring has been peeled, so every cell is in the list.', 'A plain return of the output list.', 'Nothing else needs computing after the walk.', 'The end of a layer-by-layer traversal.'),
  ],
  complexity: { time: 'O(m·n)', space: 'O(1) besides the output', reason: 'Each cell is taken exactly once; only four boundary numbers are kept besides the output list.' },
  run({ matrix }, t) {
    const out: number[] = [];
    const taken = matrix.map((row) => row.map(() => false));
    const take = (i: number, j: number) => {
      out.push(matrix[i]?.[j] ?? 0);
      const row = taken[i];
      if (row !== undefined) row[j] = true;
    };
    t.emit('out', 2, 'out starts empty; values join it ring by ring.', matViz(matrix, taken, null), [['out', out]]);
    let top = 0;
    let bottom = matrix.length - 1;
    t.emit('rows', 3, `Rows ${S(top)} to ${S(bottom)} are still to be taken.`, matViz(matrix, taken, null), [['top', top], ['bottom', bottom]]);
    let left = 0;
    let right = (matrix[0]?.length ?? 0) - 1;
    const b = (): Array<[string, unknown]> => [['top', top], ['bottom', bottom], ['left', left], ['right', right]];
    t.emit('cols', 4, `Columns ${S(left)} to ${S(right)} are still to be taken.`, matViz(matrix, taken, null), b());
    for (;;) {
      const go = top <= bottom && left <= right;
      t.emit('ring?', 5, go ? `Rows ${S(top)}–${S(bottom)} and columns ${S(left)}–${S(right)} remain: peel another ring.` : 'The boundaries have crossed: no cells remain.', matViz(matrix, taken, null), b());
      if (!go) break;
      for (let j = left; j <= right; j++) {
        t.emit('top edge', 6, `Top edge: column ${S(j)} of row ${S(top)}.`, matViz(matrix, taken, [top, j]), [...b(), ['j', j]]);
        take(top, j);
        t.emit('take', 7, `Append ${S(matrix[top]?.[j])} to out.`, matViz(matrix, taken, [top, j]), [...b(), ['out', out]]);
      }
      top++;
      t.emit('top++', 9, `Row ${S(top - 1)} is used up; top = ${S(top)}.`, matViz(matrix, taken, null), b());
      for (let i = top; i <= bottom; i++) {
        t.emit('right edge', 10, `Right edge: row ${S(i)} of column ${S(right)}.`, matViz(matrix, taken, [i, right]), [...b(), ['i', i]]);
        take(i, right);
        t.emit('take', 11, `Append ${S(matrix[i]?.[right])} to out.`, matViz(matrix, taken, [i, right]), [...b(), ['out', out]]);
      }
      right--;
      t.emit('right--', 13, `Column ${S(right + 1)} is used up; right = ${S(right)}.`, matViz(matrix, taken, null), b());
      const rowLeft = top <= bottom;
      t.emit('bottom?', 14, rowLeft ? `top ${S(top)} ≤ bottom ${S(bottom)}: a bottom row remains.` : `top ${S(top)} > bottom ${S(bottom)}: no row remains, skip the bottom edge.`, matViz(matrix, taken, null), b());
      if (rowLeft) {
        for (let j = right; j >= left; j--) {
          t.emit('bottom edge', 15, `Bottom edge: column ${S(j)} of row ${S(bottom)}.`, matViz(matrix, taken, [bottom, j]), [...b(), ['j', j]]);
          take(bottom, j);
          t.emit('take', 16, `Append ${S(matrix[bottom]?.[j])} to out.`, matViz(matrix, taken, [bottom, j]), [...b(), ['out', out]]);
        }
        bottom--;
        t.emit('bottom--', 18, `Row ${S(bottom + 1)} is used up; bottom = ${S(bottom)}.`, matViz(matrix, taken, null), b());
      }
      const colLeft = left <= right;
      t.emit('left?', 20, colLeft ? `left ${S(left)} ≤ right ${S(right)}: a left column remains.` : `left ${S(left)} > right ${S(right)}: no column remains, skip the left edge.`, matViz(matrix, taken, null), b());
      if (colLeft) {
        for (let i = bottom; i >= top; i--) {
          t.emit('left edge', 21, `Left edge: row ${S(i)} of column ${S(left)}.`, matViz(matrix, taken, [i, left]), [...b(), ['i', i]]);
          take(i, left);
          t.emit('take', 22, `Append ${S(matrix[i]?.[left])} to out.`, matViz(matrix, taken, [i, left]), [...b(), ['out', out]]);
        }
        left++;
        t.emit('left++', 24, `Column ${S(left - 1)} is used up; left = ${S(left)}.`, matViz(matrix, taken, null), b());
      }
    }
    t.emit('return', 27, `Spiral order: ${fmtList(out)}.`, matViz(matrix, taken, null), [['out', out]]);
    return out;
  },
  oracle({ matrix }) {
    // Independent: take the first row, rotate what is left a quarter-turn anticlockwise, repeat.
    let rest = matrix.map((row) => [...row]);
    const out: number[] = [];
    while (rest.length > 0) {
      out.push(...(rest[0] ?? []));
      rest = rest.slice(1);
      if (rest.length === 0) break;
      const cols = rest[0]?.length ?? 0;
      const cur = rest;
      rest = Array.from({ length: cols }, (_, i) => cur.map((row) => row[cols - 1 - i] ?? 0));
    }
    return out;
  },
  format: fmtList,
  teaching: {
    statement: 'Given a rectangular grid of whole numbers, list all of its values in clockwise spiral order: start at the top-left corner, go right along the top, down the right side, left along the bottom, up the left side, and keep circling inwards until every cell has been listed once.',
    inputFormat: 'A grid of m rows and n columns (each from 1 to 5 here), one row per line.',
    outputFormat: 'A single list of all m × n values in the order the spiral visits them.',
    intuition: 'The spiral is a series of rings. Each ring is four edges of the rectangle that is still untaken; after taking an edge, that edge\'s row or column is gone, so the rectangle shrinks from that side.',
    bruteForce: 'Simulate a walker that turns clockwise whenever its next step would leave the grid or hit a visited cell: O(m·n) time, but O(m·n) extra memory for the visited marks.',
    optimal: 'Keep four boundaries (top, bottom, left, right), take the four edges between them in turn and move each boundary inward after its edge: O(m·n) time and O(1) extra memory.',
    edgeCases: ['A single row: only the top edge is taken, and the bottom-edge guard stops it being read backwards.', 'A single column: the top cell, then the right edge, and the left-edge guard stops a second pass.', 'A 1 × 1 grid: the answer is just that value.', 'Values can be negative; they are listed like any other.'],
    mistakes: ['Dropping the two guards, so a single middle row or column is listed twice.', 'Moving a boundary before walking its edge, which skips or repeats a corner.', 'Mixing up rows and columns when the grid is not square.'],
    hints: ['After you have taken the whole top row, which row is the new top?', 'What can go wrong when only one row or one column is left in the middle?'],
    interview: 'Start by drawing a 3 × 4 grid and tracing the rings. State the four-boundary loop, then walk a single-row and a single-column case aloud to show the guards are needed.',
  },
  examples: [
    { name: 'Square 3 × 3', raw: { matrix: '2 4 6\n8 10 12\n14 16 18' }, why: 'One full ring, then the single centre cell.' },
    { name: 'Wide 3 × 4', raw: { matrix: '1 2 3 4\n5 6 7 8\n9 10 11 12' }, why: 'The inner ring is a single row, so the bottom-edge guard matters.' },
    { name: 'Tall 4 × 2 with negatives', raw: { matrix: '-1 5\n-7 3\n0 -2\n9 -4' }, why: 'A narrow grid with negative values: one ring takes every cell.' },
    { name: 'Single row', raw: { matrix: '7 -3 5' }, why: 'Only the top edge exists; the bottom-edge guard stops the row being read again backwards.' },
    { name: 'Single cell', raw: { matrix: '42' }, why: 'The smallest possible grid.' },
  ],
  generate(rand) {
    const m = rand() < 0.15 ? 1 : randInt(rand, 1, 5);
    const n = rand() < 0.15 ? 1 : randInt(rand, 1, 5);
    const hi = rand() < 0.5 ? 9 : 100;
    return { matrix: Array.from({ length: m }, () => Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(' ')).join('\n') };
  },
};

// ───────────────────────────── Pascal's triangle: shared pictures ─────────────────────────────

/**
 * Pascal's triangle drawn as a left-aligned grid: row labels and column labels are 1-based, as in
 * the problems. `rows[i]` holds row i + 1 as far as it is known.
 */
function triViz(size: number, rows: ReadonlyArray<ReadonlyArray<number>>, opts: { cur?: readonly [number, number] | null; deps?: ReadonlyArray<readonly [number, number]>; muted?: number; target?: readonly [number, number] | null } = {}): Viz {
  const cells = Array.from({ length: size }, (_, i) => Array.from({ length: size }, (_, j) => {
    const v = rows[i]?.[j];
    return v === undefined ? '' : S(v);
  }));
  const tones: Tone[][] = cells.map((row, i) =>
    row.map((_, j): Tone => {
      const cur = opts.cur ?? opts.target ?? null;
      if (cur !== null && cur[0] === i && cur[1] === j) return 'on';
      if (j > i) return 'off';
      if (rows[i]?.[j] === undefined) return 'plain';
      return i < (opts.muted ?? 0) ? 'muted' : 'done';
    }),
  );
  return gridViz(cells, {
    tones,
    rowLabels: cells.map((_, i) => `row ${S(i + 1)}`),
    colLabels: cells.map((_, j) => S(j + 1)),
    current: opts.cur ?? opts.target ?? null,
    deps: (opts.deps ?? []).map(([a, b]) => [a, b] as const),
    depsLabel: 'added to make it',
  });
}

// ───────────────────────────── Pascal's Triangle I: one entry ─────────────────────────────

interface RC {
  readonly r: number;
  readonly c: number;
}

const pascalIBrute: Approach<RC, number> = {
  key: 'brute',
  name: 'Build rows until row r',
  idea: 'Build the triangle row by row: every row starts and ends with 1, and each inner entry is the sum of the two entries above it. Keep going until row r exists, then read its c-th entry. Simple, but it computes about r² / 2 entries to answer for one.',
  listing: `function solve({ r, c }) {
  let row = [1];
  for (let i = 2; i <= r; i++) {
    const next = [1];
    for (let j = 1; j < i - 1; j++) {
      next.push(row[j - 1] + row[j]);
    }
    next.push(1);
    row = next;
  }
  return row[c - 1];
}`,
  syntaxLines: [7, 10, 12],
  notes: [
    N(1, 'Declares solve, which returns the entry at row r, column c (both counted from 1).', 'The playground and the tests call solve with the two parsed numbers.', 'The input object is destructured so r and c can be used by name.', 'Returning a single number is what the problem asks for.', 'Reading one value out of a table built by a rule.'),
    N(2, 'Starts with row 1, which is just [1].', 'Every later row is built from the row before it.', 'row always holds the most recent complete row.', 'Keeping every row costs O(r²) memory for nothing here.', 'Row-by-row dynamic programming with one row of memory.'),
    N(3, 'Builds rows 2, 3, … up to row r.', 'Row r is the one that holds the answer.', 'i is the number of the row being built, counted from 1.', 'The formula approach jumps straight to the answer instead.', 'Iterating a recurrence up to a target.'),
    N(4, 'Starts the new row with its leading 1.', 'Every row of the triangle begins with 1.', 'A fresh array, so the previous row stays readable.', 'Writing over the old row in place needs a right-to-left order.', 'Building one row of a table from the previous one.'),
    N(5, 'Visits the inner positions of the new row.', 'Only the entries between the two 1s need adding up.', 'Row i has i entries; positions 1 to i − 2 (from 0) are inner.', 'Looping over every position and special-casing the ends works too.', 'Filling the interior of a row.'),
    N(6, 'Adds the two entries above to make this one.', 'That is the rule that defines Pascal\'s triangle.', 'The entries above sit at positions j − 1 and j of the previous row.', 'Computing it from factorials would need large intermediate numbers.', 'Additive recurrences such as counting paths.'),
    N(8, 'Ends the new row with its trailing 1.', 'Every row of the triangle ends with 1.', 'push adds it after the inner entries.', 'Pre-filling the row with 1s and overwriting the inside is equivalent.', 'Building one row of a table from the previous one.'),
    N(9, 'Makes the new row the current one.', 'The next row is built from this one.', 'Only a reference moves; the older row is dropped.', 'Copying the array would be wasted work.', 'Rolling a single row forward in a table.'),
    N(11, 'Returns the c-th entry of row r.', 'Row r is now built and holds the answer.', 'Arrays count from 0, so column c is at index c − 1.', 'Forgetting the − 1 is the classic off-by-one here.', 'Translating 1-based positions into array indexes.'),
  ],
  complexity: { time: 'O(r²)', space: 'O(r)', reason: 'About r² / 2 additions to build every row up to r; only the previous row and the new one are kept.' },
  run({ r, c }, t) {
    const size = r;
    const tri: number[][] = [];
    let row = [1];
    tri.push(row);
    t.emit('row 1', 2, 'Row 1 is [1].', triViz(size, tri), [['row', row]]);
    for (let i = 2; i <= r; i++) {
      t.emit('row', 3, `Build row ${S(i)} from row ${S(i - 1)}.`, triViz(size, tri, { muted: i - 2 }), [['i', i], ['row', row]]);
      const next = [1];
      tri.push(next);
      t.emit('start', 4, `Row ${S(i)} starts with 1.`, triViz(size, tri, { cur: [i - 1, 0], muted: i - 2 }), [['i', i], ['next', next]]);
      for (let j = 1; j < i - 1; j++) {
        t.emit('inner', 5, `Inner position ${S(j)} (column ${S(j + 1)}).`, triViz(size, tri, { cur: [i - 1, j], deps: [[i - 2, j - 1], [i - 2, j]], muted: i - 2 }), [['i', i], ['j', j], ['next', next]]);
        const a = row[j - 1] ?? 0;
        const b = row[j] ?? 0;
        next.push(a + b);
        t.emit('add', 6, `Add the two entries above: ${S(a)} + ${S(b)} = ${S(a + b)}.`, triViz(size, tri, { cur: [i - 1, j], deps: [[i - 2, j - 1], [i - 2, j]], muted: i - 2 }), [['i', i], ['j', j], ['next', next]]);
      }
      next.push(1);
      t.emit('end', 8, `Row ${S(i)} ends with 1: [${next.join(', ')}].`, triViz(size, tri, { cur: [i - 1, i - 1], muted: i - 2 }), [['i', i], ['next', next]]);
      row = next;
      t.emit('roll', 9, `Row ${S(i)} becomes the current row; row ${S(i - 1)} is no longer needed.`, triViz(size, tri, { muted: i - 1 }), [['i', i], ['row', row]]);
    }
    const ans = row[c - 1] ?? 0;
    t.emit('return', 11, `Row ${S(r)}, column ${S(c)} (index ${S(c - 1)}) holds ${S(ans)}.`, triViz(size, tri, { target: [r - 1, c - 1], muted: r - 1 }), [['answer', ans]]);
    return ans;
  },
};

const pascalIFields = [
  { name: 'r', label: 'Row r', hint: 'Row number, counted from 1. From 1 to 12.' },
  { name: 'c', label: 'Column c', hint: 'Column number in that row, counted from 1. From 1 to r.' },
];

export const pascalTriangleI: AlgorithmDef<RC, number> = {
  id: 'pascal-triangle-i',
  title: "Pascal's Triangle I",
  source: credit(161, "Pascal's Triangle I", 106, 'pascals-triangle-i'),
  family: 'array',
  catalogueIds: ['t0161'],
  optimalName: 'Compute C(r − 1, c − 1) with a short product',
  approaches: [pascalIBrute],
  fields: pascalIFields,
  limits: '1 ≤ c ≤ r ≤ 12, both counted from 1. (The original allows r up to 30; twelve keeps the triangle readable.)',
  parse(raw) {
    const r = intValue(raw['r'], 'r', 1, 12);
    if (!r.ok) return r;
    const c = intValue(raw['c'], 'c', 1, 12);
    if (!c.ok) return c;
    if (c.input > r.input) return err('c', `Row ${S(r.input)} has only ${S(r.input)} entries, so c must be at most ${S(r.input)}.`);
    return { ok: true, input: { r: r.input, c: c.input } };
  },
  listing: `function solve({ r, c }) {
  const n = r - 1;
  const k = Math.min(c - 1, r - c);
  let res = 1;
  for (let i = 0; i < k; i++) {
    res = res * (n - i) / (i + 1);
  }
  return res;
}`,
  syntaxLines: [7, 9],
  notes: [
    N(1, 'Declares solve, which returns the entry at row r, column c (both counted from 1).', 'The playground and the tests call solve with the two parsed numbers.', 'The input object is destructured so r and c can be used by name.', 'Returning a single number is what the problem asks for.', 'Closed-form answers for one cell of a table.'),
    N(2, 'Turns the 1-based row number into the n of "n choose k".', 'Row r of the triangle holds C(r − 1, 0) up to C(r − 1, r − 1).', 'Subtracting 1 converts counting-from-1 into counting-from-0.', 'Writing r − 1 everywhere works but hides the formula.', 'Mapping a 1-based position onto a formula.'),
    N(3, 'Picks the smaller of c − 1 and its mirror r − c as k.', 'Each row is symmetric, so C(n, k) equals C(n, n − k); the smaller k means fewer steps.', 'Math.min returns the smaller of the two counts.', 'Always using c − 1 is correct but slower near the right end.', 'Using symmetry to shorten a computation.'),
    N(4, 'Starts the running product at C(n, 0) = 1.', 'Each step of the loop turns C(n, i) into C(n, i + 1).', 'res holds C(n, i) at the start of step i.', 'Computing three factorials would overflow far sooner.', 'Building a binomial coefficient step by step.'),
    N(5, 'Runs k steps, from C(n, 0) up to C(n, k).', 'Each step adds one factor to the top and one to the bottom.', 'i counts the steps already done.', 'A recursive formula would repeat work without memory.', 'Products with a known number of factors.'),
    N(6, 'Multiplies by (n − i) and divides by (i + 1).', 'C(n, i + 1) = C(n, i) × (n − i) / (i + 1), so the result stays a whole number.', 'Multiplying first keeps the division exact at every step.', 'Dividing first could leave a fraction partway through.', 'Multiplicative formula for n choose k.'),
    N(8, 'Returns C(r − 1, c − 1), the requested entry.', 'After k steps res holds exactly that value.', 'A plain return of the running product.', 'Nothing else needs computing once the product is done.', 'The end of a closed-form computation.'),
  ],
  complexity: { time: 'O(min(c, r − c))', space: 'O(1)', reason: 'The loop runs min(c − 1, r − c) times with constant work each, and only a few numbers are stored.' },
  run({ r, c }, t) {
    const n = r - 1;
    const pic = (k: number, done: number, res: number): Viz => {
      const cols = Math.max(k, 1);
      const cells = [
        Array.from({ length: cols }, (_, i) => (i < k ? S(n - i) : '')),
        Array.from({ length: cols }, (_, i) => (i < k ? S(i + 1) : '')),
        Array.from({ length: cols }, (_, i) => (i === done - 1 ? S(res) : '')),
      ];
      const tones: Tone[][] = cells.map((row) => row.map((_, i): Tone => (i === done - 1 ? 'on' : i < done ? 'done' : 'plain')));
      return gridViz(cells, { tones, rowLabels: ['× (n − i)', '÷ (i + 1)', 'res'], colLabels: Array.from({ length: cols }, (_, i) => `i=${S(i)}`), current: done > 0 ? [2, done - 1] : null, depsLabel: 'factors used' });
    };
    t.emit('n', 2, `Row ${S(r)} holds the values C(${S(n)}, 0) … C(${S(n)}, ${S(n)}); n = ${S(n)}.`, pic(0, 0, 1), [['n', n]]);
    const k = Math.min(c - 1, r - c);
    t.emit('k', 3, `Column ${S(c)} is C(${S(n)}, ${S(c - 1)}); by symmetry use k = min(${S(c - 1)}, ${S(r - c)}) = ${S(k)}.`, pic(k, 0, 1), [['n', n], ['k', k]]);
    let res = 1;
    t.emit('res', 4, 'res = 1, which is C(n, 0).', pic(k, 0, res), [['n', n], ['k', k], ['res', res]]);
    for (let i = 0; i < k; i++) {
      t.emit('step', 5, `Step i = ${S(i)} of ${S(k)}.`, pic(k, i, res), [['i', i], ['res', res]]);
      const before = res;
      res = (res * (n - i)) / (i + 1);
      t.emit('mul', 6, `${S(before)} × ${S(n - i)} ÷ ${S(i + 1)} = ${S(res)}, which is C(${S(n)}, ${S(i + 1)}).`, pic(k, i + 1, res), [['i', i], ['res', res]]);
    }
    t.emit('return', 8, `Row ${S(r)}, column ${S(c)} is ${S(res)}.`, pic(k, k, res), [['answer', res]]);
    return res;
  },
  oracle({ r, c }) {
    return choose(r - 1, c - 1);
  },
  format: (o) => S(o),
  teaching: {
    statement: "Pascal's triangle starts with row 1 = [1]. Each next row is one entry longer, starts and ends with 1, and every inner entry is the sum of the two entries just above it. Given a row number r and a column number c (both counted from 1, with c ≤ r), return the entry found there.",
    inputFormat: 'Two whole numbers r and c with 1 ≤ c ≤ r (up to 12 here).',
    outputFormat: 'One whole number: the entry at row r, column c.',
    intuition: 'The entry at row r, column c counts the ways to choose c − 1 things from r − 1, so it is C(r − 1, c − 1). That can be built with a short product instead of building the whole triangle.',
    bruteForce: 'Build the rows one by one with the "sum of the two above" rule until row r, then read entry c: O(r²) time, O(r) memory.',
    optimal: 'Compute C(r − 1, c − 1) by multiplying and dividing one factor at a time, using the smaller of c − 1 and r − c steps: O(min(c, r − c)) time, O(1) memory.',
    edgeCases: ['r = 1, c = 1: the answer is 1.', 'c = 1 or c = r: the edges of the triangle are always 1, so the loop never runs.', 'c in the middle of the row: the largest values, where symmetry saves the most steps.'],
    mistakes: ['Forgetting both inputs are 1-based and computing C(r, c) instead of C(r − 1, c − 1).', 'Dividing before multiplying, which can leave a fraction partway through.', 'Computing full factorials, which overflow long before the answer does.'],
    hints: ['Write out the first five rows. What do the entries of row 5 have to do with choosing from 4 things?', 'How does C(n, k + 1) relate to C(n, k)?'],
    interview: 'Confirm whether rows and columns are counted from 0 or 1, then give the formula C(r − 1, c − 1) and the step-by-step product, mentioning symmetry and why the division is always exact.',
  },
  examples: [
    { name: 'Middle of row 6', raw: { r: '6', c: '3' }, why: 'Two product steps: C(5, 2) = 10.' },
    { name: 'Right side of row 8', raw: { r: '8', c: '6' }, why: 'Symmetry cuts five steps down to two: C(7, 5) = C(7, 2) = 21.' },
    { name: 'Edge of a row', raw: { r: '5', c: '1' }, why: 'The first entry of any row is 1; no steps run.' },
    { name: 'Top of the triangle', raw: { r: '1', c: '1' }, why: 'The smallest input: row 1 is just [1].' },
  ],
  generate(rand) {
    const r = randInt(rand, 1, 12);
    const roll = rand();
    const c = roll < 0.15 ? 1 : roll < 0.3 ? r : randInt(rand, 1, r);
    return { r: S(r), c: S(c) };
  },
};

// ───────────────────────────── Pascal's Triangle II: one row ─────────────────────────────

interface R {
  readonly r: number;
}

const pascalIIBrute: Approach<R, number[]> = {
  key: 'brute',
  name: 'Compute each entry on its own',
  idea: 'Entry j of row r (counting j from 0) is C(r − 1, j). Work out each one separately with a product of j factors. Correct, but entry j costs j steps, so the row costs about r² / 2 steps in total, and each entry repeats work the previous one already did.',
  listing: `function solve({ r }) {
  const row = [];
  for (let j = 0; j < r; j++) {
    let val = 1;
    for (let i = 0; i < j; i++) {
      val = val * (r - 1 - i) / (i + 1);
    }
    row.push(val);
  }
  return row;
}`,
  syntaxLines: [7, 9, 11],
  notes: [
    N(1, 'Declares solve, which returns every entry of row r (counted from 1).', 'The playground and the tests call solve with the parsed row number.', 'The input object is destructured so r can be used by name.', 'Returning the whole row as a list is what the problem asks for.', 'Producing one row of a table defined by a formula.'),
    N(2, 'Creates the empty list for the row.', 'Entries are appended from left to right.', 'An array that grows to r entries.', 'Pre-sizing it to r and writing by index is equivalent.', 'Building a result list in order.'),
    N(3, 'Visits each position j of the row, from 0 to r − 1.', 'Row r has exactly r entries.', 'j counts from 0, so entry j is C(r − 1, j).', 'The optimal approach reuses the previous entry instead.', 'Computing every value of a list independently.'),
    N(4, 'Starts this entry\'s product at C(r − 1, 0) = 1.', 'Each entry is computed from scratch.', 'val is reset to 1 for every j.', 'Carrying val over from the previous j is the optimal idea.', 'Fresh accumulators per item.'),
    N(5, 'Runs j steps to turn C(r − 1, 0) into C(r − 1, j).', 'Each step adds one factor to the top and one to the bottom.', 'i counts the steps done for this entry.', 'A table of factorials would need very large numbers.', 'Products with a known number of factors.'),
    N(6, 'Multiplies by (r − 1 − i) and divides by (i + 1).', 'C(n, i + 1) = C(n, i) × (n − i) / (i + 1) with n = r − 1.', 'Multiplying first keeps every intermediate value a whole number.', 'Dividing first could leave a fraction partway through.', 'Multiplicative formula for n choose k.'),
    N(8, 'Appends the finished entry to the row.', 'val now holds C(r − 1, j).', 'push adds it at the end, keeping left-to-right order.', 'Writing row[j] = val does the same.', 'Building a result list in order.'),
    N(10, 'Returns the complete row.', 'All r entries have been computed.', 'A plain return of the list.', 'Nothing else needs computing after the loop.', 'The end of a row-building routine.'),
  ],
  complexity: { time: 'O(r²)', space: 'O(1) besides the output', reason: 'Entry j takes j multiply-divide steps, about r² / 2 steps for the row; only a counter and the running value are kept.' },
  run({ r }, t) {
    const row: number[] = [];
    t.emit('row', 2, `Row ${S(r)} will have ${S(r)} entries; start with an empty list.`, arrayViz(row), [['row', row]]);
    for (let j = 0; j < r; j++) {
      t.emit('entry', 3, `Entry ${S(j)} is C(${S(r - 1)}, ${S(j)}).`, arrayViz(row, { settled: row.map((_, k) => k) }), [['j', j], ['row', row]]);
      let val = 1;
      t.emit('val', 4, 'Start this entry\'s product at 1.', arrayViz(row, { settled: row.map((_, k) => k) }), [['j', j], ['val', val]]);
      for (let i = 0; i < j; i++) {
        t.emit('step', 5, `Step i = ${S(i)} of ${S(j)} for entry ${S(j)}.`, arrayViz(row, { settled: row.map((_, k) => k) }), [['j', j], ['i', i], ['val', val]]);
        const before = val;
        val = (val * (r - 1 - i)) / (i + 1);
        t.emit('mul', 6, `${S(before)} × ${S(r - 1 - i)} ÷ ${S(i + 1)} = ${S(val)}.`, arrayViz(row, { settled: row.map((_, k) => k) }), [['j', j], ['i', i], ['val', val]]);
      }
      row.push(val);
      t.emit('push', 8, `Entry ${S(j)} is ${S(val)}: row is now [${row.join(', ')}].`, arrayViz(row, { highlight: [j], settled: row.map((_, k) => k) }), [['j', j], ['row', row]]);
    }
    t.emit('return', 10, `Row ${S(r)} is [${row.join(', ')}].`, arrayViz(row, { settled: row.map((_, k) => k) }), [['row', row]]);
    return row;
  },
};

export const pascalTriangleII: AlgorithmDef<R, number[]> = {
  id: 'pascal-triangle-ii',
  title: "Pascal's Triangle II",
  source: credit(378, "Pascal's Triangle II", 107, 'pascals-triangle-ii'),
  family: 'array',
  catalogueIds: ['t0378'],
  optimalName: 'Each entry from the one before it',
  approaches: [pascalIIBrute],
  fields: [{ name: 'r', label: 'Row r', hint: 'Row number, counted from 1 (row 1 is [1]). From 1 to 15.' }],
  limits: 'r from 1 to 15, counted from 1. (The original allows up to 30; fifteen keeps the row readable.)',
  parse(raw) {
    const r = intValue(raw['r'], 'r', 1, 15);
    return r.ok ? { ok: true, input: { r: r.input } } : r;
  },
  listing: `function solve({ r }) {
  const row = [1];
  let val = 1;
  for (let j = 1; j < r; j++) {
    val = val * (r - j) / j;
    row.push(val);
  }
  return row;
}`,
  syntaxLines: [7, 9],
  notes: [
    N(1, 'Declares solve, which returns every entry of row r (counted from 1).', 'The playground and the tests call solve with the parsed row number.', 'The input object is destructured so r can be used by name.', 'Returning the whole row as a list is what the problem asks for.', 'Producing one row of a table defined by a formula.'),
    N(2, 'Starts the row with its first entry, 1.', 'Every row begins with C(r − 1, 0) = 1.', 'An array that will grow to r entries.', 'Starting empty and special-casing j = 0 is longer.', 'Seeding a sequence with its first term.'),
    N(3, 'Keeps the most recent entry, starting at 1.', 'Each entry is computed from the one just before it.', 'val always equals the last entry pushed.', 'Reading row[j − 1] instead works the same.', 'Running values in a recurrence.'),
    N(4, 'Computes entries 1 to r − 1 in turn.', 'Row r has r entries and the first is already there.', 'j counts from 0, so entry j is C(r − 1, j).', 'Building the whole triangle would cost O(r²).', 'Filling a sequence term by term.'),
    N(5, 'Turns C(r − 1, j − 1) into C(r − 1, j).', 'C(n, j) = C(n, j − 1) × (n − j + 1) / j with n = r − 1, so the factor is (r − j) / j.', 'Multiplying first keeps the result a whole number at every step.', 'Dividing first could leave a fraction partway through.', 'Multiplicative recurrences for n choose k.'),
    N(6, 'Appends the new entry to the row.', 'val now holds entry j.', 'push adds it at the end, keeping left-to-right order.', 'Writing row[j] = val does the same.', 'Building a result list in order.'),
    N(8, 'Returns the complete row.', 'All r entries have been computed.', 'A plain return of the list.', 'Nothing else needs computing after the loop.', 'The end of a row-building routine.'),
  ],
  complexity: { time: 'O(r)', space: 'O(1) besides the output', reason: 'One multiply-and-divide step per entry, r − 1 steps in all; only the running value is kept besides the row.' },
  run({ r }, t) {
    const row = [1];
    t.emit('row', 2, `Row ${S(r)} starts with 1.`, arrayViz(row, { settled: [0] }), [['row', row]]);
    let val = 1;
    t.emit('val', 3, 'val = 1, the entry just placed.', arrayViz(row, { settled: [0] }), [['val', val], ['row', row]]);
    for (let j = 1; j < r; j++) {
      t.emit('entry', 4, `Entry ${S(j)} comes from entry ${S(j - 1)} = ${S(val)}.`, arrayViz(row, { highlight: [j - 1], settled: row.map((_, k) => k) }), [['j', j], ['val', val]]);
      const before = val;
      val = (val * (r - j)) / j;
      t.emit('mul', 5, `${S(before)} × ${S(r - j)} ÷ ${S(j)} = ${S(val)}.`, arrayViz(row, { highlight: [j - 1], settled: row.map((_, k) => k) }), [['j', j], ['val', val]]);
      row.push(val);
      t.emit('push', 6, `Row is now [${row.join(', ')}].`, arrayViz(row, { highlight: [j], settled: row.map((_, k) => k) }), [['j', j], ['row', row]]);
    }
    t.emit('return', 8, `Row ${S(r)} is [${row.join(', ')}].`, arrayViz(row, { settled: row.map((_, k) => k) }), [['row', row]]);
    return row;
  },
  oracle({ r }) {
    return Array.from({ length: r }, (_, j) => choose(r - 1, j));
  },
  format: fmtList,
  teaching: {
    statement: "Pascal's triangle starts with row 1 = [1]. Each next row is one entry longer, starts and ends with 1, and every inner entry is the sum of the two entries just above it. Given a row number r (counted from 1), return all the entries of row r from left to right.",
    inputFormat: 'One whole number r, from 1 to 15 here.',
    outputFormat: 'A list of r whole numbers: row r of the triangle.',
    intuition: 'Row r is C(r − 1, 0), C(r − 1, 1), …, C(r − 1, r − 1). Neighbouring entries differ by a simple ratio, so each one can be made from the one before it in a single step.',
    bruteForce: 'Compute each entry C(r − 1, j) separately with its own product of j factors: O(r²) time. (Building every row of the triangle up to r is also O(r²).)',
    optimal: 'Start from 1 and get each next entry by multiplying by (r − j) and dividing by j: O(r) time and O(1) extra memory besides the row.',
    edgeCases: ['r = 1: the row is just [1].', 'r = 2: the row is [1, 1]; the step multiplies by 1 and divides by 1.', 'Larger r: the middle entries are the biggest, and the row is symmetric.'],
    mistakes: ['Treating r as 0-based and returning row r + 1.', 'Dividing before multiplying, so an intermediate value is a fraction.', 'Using factorials, which overflow long before the entries do.'],
    hints: ['Write row 6. What do you multiply 5 by to get 10, and 10 by to get 10?', 'Can you express C(n, j) using C(n, j − 1)?'],
    interview: 'Check whether rows are counted from 0 or 1, then show the ratio between neighbouring entries and build the row in one pass; mention that the row is symmetric if asked to halve the work.',
  },
  examples: [
    { name: 'Row 6', raw: { r: '6' }, why: 'A typical row: 1, 5, 10, 10, 5, 1.' },
    { name: 'Row 9', raw: { r: '9' }, why: 'A longer row whose middle entry is 70.' },
    { name: 'Row 2', raw: { r: '2' }, why: 'One step after the leading 1.' },
    { name: 'Row 1', raw: { r: '1' }, why: 'The smallest input: the loop never runs.' },
  ],
  generate(rand) {
    return { r: S(rand() < 0.15 ? 1 : randInt(rand, 1, 15)) };
  },
};

// ───────────────────────────── Pascal's Triangle III: first n rows ─────────────────────────────

interface Nn {
  readonly n: number;
}
type Rows = number[][];

const fmtRows = (o: Rows) => `[${o.map((row) => fmtList(row)).join(', ')}]`;

const pascalIIIBrute: Approach<Nn, Rows> = {
  key: 'brute',
  name: 'Compute every entry from the formula',
  idea: 'The entry at row i, position j (both from 0) is C(i, j). Compute each one separately with a product of j factors, row after row. Correct, but it ignores the rows already built, so it costs about n³ / 6 steps.',
  listing: `function solve({ n }) {
  const rows = [];
  for (let i = 0; i < n; i++) {
    const row = [];
    for (let j = 0; j <= i; j++) {
      let val = 1;
      for (let k = 0; k < j; k++) {
        val = val * (i - k) / (k + 1);
      }
      row.push(val);
    }
    rows.push(row);
  }
  return rows;
}`,
  syntaxLines: [9, 11, 13, 15],
  notes: [
    N(1, 'Declares solve, which returns the first n rows of the triangle.', 'The playground and the tests call solve with the parsed count.', 'The input object is destructured so n can be used by name.', 'Returning a list of rows is what the problem asks for.', 'Producing a whole table defined by a formula.'),
    N(2, 'Creates the empty list of rows.', 'Rows are appended from the top down.', 'An array that grows to n rows.', 'Pre-sizing it to n and writing by index is equivalent.', 'Building a table one row at a time.'),
    N(3, 'Builds rows 0 to n − 1 (rows 1 to n when counted from 1).', 'Exactly n rows are asked for.', 'i is the row\'s position counted from 0.', 'Counting from 1 works but shifts every formula by one.', 'Iterating over the rows of a table.'),
    N(4, 'Starts a fresh, empty row.', 'Its entries are computed one by one.', 'A new array for each i.', 'Reusing the previous row is the optimal idea.', 'Building one row of a table.'),
    N(5, 'Visits each position j of the row.', 'Row i (from 0) has i + 1 entries.', 'j runs from 0 to i inclusive.', 'Mirroring the left half to the right half would halve the work.', 'Filling every cell of a row.'),
    N(6, 'Starts this entry\'s product at C(i, 0) = 1.', 'Each entry is computed from scratch.', 'val is reset to 1 for every j.', 'Carrying the value over from position j − 1 would save the inner loop.', 'Fresh accumulators per item.'),
    N(7, 'Runs j steps to turn C(i, 0) into C(i, j).', 'Each step adds one factor to the top and one to the bottom.', 'k counts the steps done for this entry.', 'A table of factorials would need very large numbers.', 'Products with a known number of factors.'),
    N(8, 'Multiplies by (i − k) and divides by (k + 1).', 'C(i, k + 1) = C(i, k) × (i − k) / (k + 1).', 'Multiplying first keeps every intermediate value a whole number.', 'Dividing first could leave a fraction partway through.', 'Multiplicative formula for n choose k.'),
    N(10, 'Appends the finished entry to the row.', 'val now holds C(i, j).', 'push adds it at the end, keeping left-to-right order.', 'Writing row[j] = val does the same.', 'Building a row in order.'),
    N(12, 'Appends the finished row to the list of rows.', 'Row i is complete.', 'push adds it below the rows already there.', 'Writing rows[i] = row does the same.', 'Building a table one row at a time.'),
    N(14, 'Returns all n rows.', 'Every requested row has been computed.', 'A plain return of the list of rows.', 'Nothing else needs computing after the loops.', 'The end of a table-building routine.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(1) besides the output', reason: 'Entry (i, j) takes j steps; summed over all rows that is about n³ / 6 steps. Only counters and a running value are kept.' },
  run({ n }, t) {
    const rows: number[][] = [];
    t.emit('rows', 2, `Build ${S(n)} row(s); start with none.`, triViz(n, rows), [['rows', rows]]);
    for (let i = 0; i < n; i++) {
      t.emit('row', 3, `Row ${S(i + 1)} (index ${S(i)}) has ${S(i + 1)} entries.`, triViz(n, rows), [['i', i]]);
      const row: number[] = [];
      rows.push(row);
      t.emit('new row', 4, `Start row ${S(i + 1)} empty.`, triViz(n, rows), [['i', i], ['row', row]]);
      for (let j = 0; j <= i; j++) {
        t.emit('entry', 5, `Entry ${S(j)} of row ${S(i + 1)} is C(${S(i)}, ${S(j)}).`, triViz(n, rows, { cur: [i, j] }), [['i', i], ['j', j]]);
        let val = 1;
        t.emit('val', 6, 'Start this entry\'s product at 1.', triViz(n, rows, { cur: [i, j] }), [['i', i], ['j', j], ['val', val]]);
        for (let k = 0; k < j; k++) {
          t.emit('step', 7, `Step k = ${S(k)} of ${S(j)}.`, triViz(n, rows, { cur: [i, j] }), [['i', i], ['j', j], ['k', k], ['val', val]]);
          const before = val;
          val = (val * (i - k)) / (k + 1);
          t.emit('mul', 8, `${S(before)} × ${S(i - k)} ÷ ${S(k + 1)} = ${S(val)}.`, triViz(n, rows, { cur: [i, j] }), [['i', i], ['j', j], ['k', k], ['val', val]]);
        }
        row.push(val);
        t.emit('push', 10, `Entry ${S(j)} of row ${S(i + 1)} is ${S(val)}.`, triViz(n, rows, { cur: [i, j] }), [['i', i], ['j', j], ['row', row]]);
      }
      t.emit('add row', 12, `Row ${S(i + 1)} is complete: [${row.join(', ')}].`, triViz(n, rows), [['i', i], ['row', row]]);
    }
    t.emit('return', 14, `All ${S(n)} row(s) are built.`, triViz(n, rows), [['count', rows.length]]);
    return rows;
  },
};

export const pascalTriangleIII: AlgorithmDef<Nn, Rows> = {
  id: 'pascal-triangle-iii',
  title: "Pascal's Triangle III",
  source: credit(945, "Pascal's Triangle III", 108, 'pascals-triangle-iii'),
  family: 'array',
  catalogueIds: ['t0945'],
  optimalName: 'Each row from the row above',
  approaches: [pascalIIIBrute],
  fields: [{ name: 'n', label: 'Rows n', hint: 'How many rows to build, from 1 to 10.' }],
  limits: 'n from 1 to 10. (The original allows up to 30; ten keeps the triangle readable.)',
  parse(raw) {
    const n = intValue(raw['n'], 'n', 1, 10);
    return n.ok ? { ok: true, input: { n: n.input } } : n;
  },
  listing: `function solve({ n }) {
  const rows = [];
  for (let i = 0; i < n; i++) {
    const row = [1];
    for (let j = 1; j < i; j++) {
      row.push(rows[i - 1][j - 1] + rows[i - 1][j]);
    }
    if (i > 0) {
      row.push(1);
    }
    rows.push(row);
  }
  return rows;
}`,
  syntaxLines: [7, 10, 12, 14],
  notes: [
    N(1, 'Declares solve, which returns the first n rows of the triangle.', 'The playground and the tests call solve with the parsed count.', 'The input object is destructured so n can be used by name.', 'Returning a list of rows is what the problem asks for.', 'Building a whole table from a recurrence.'),
    N(2, 'Creates the empty list of rows.', 'Each new row is built from the last row in this list.', 'An array that grows to n rows.', 'Pre-sizing it to n and writing by index is equivalent.', 'Bottom-up dynamic programming tables.'),
    N(3, 'Builds rows 0 to n − 1 (rows 1 to n when counted from 1).', 'Exactly n rows are asked for, top to bottom.', 'i is the row\'s position counted from 0; row i has i + 1 entries.', 'Counting from 1 works but shifts every index by one.', 'Iterating over the rows of a table.'),
    N(4, 'Starts the new row with its leading 1.', 'Every row of the triangle begins with 1.', 'A fresh array for each i.', 'Pre-filling the row with 1s and overwriting the inside is equivalent.', 'Building one row of a table from the previous one.'),
    N(5, 'Visits the inner positions of the row.', 'Only the entries between the two 1s need adding up.', 'j runs from 1 to i − 1; rows 0 and 1 have no inner entries.', 'Looping over every position and special-casing the ends works too.', 'Filling the interior of a row.'),
    N(6, 'Adds the two entries above to make this one.', 'That is the rule that defines Pascal\'s triangle.', 'They sit at positions j − 1 and j of the previous row, rows[i − 1].', 'The formula C(i, j) works too but ignores the row already built.', 'Additive recurrences such as counting paths.'),
    N(8, 'Checks whether this row needs a closing 1.', 'Row 0 is a single 1, which is already there.', 'Every row after the first has at least two entries.', 'Pushing unconditionally would make the first row [1, 1].', 'Guarding the smallest case of a pattern.'),
    N(9, 'Ends the row with its trailing 1.', 'Every row after the first ends with 1.', 'push adds it after the inner entries.', 'Same effect as pre-filling the last slot with 1.', 'Building one row of a table from the previous one.'),
    N(11, 'Appends the finished row to the list of rows.', 'The next row will be built from it.', 'push adds it below the rows already there.', 'Writing rows[i] = row does the same.', 'Bottom-up dynamic programming tables.'),
    N(13, 'Returns all n rows.', 'Every requested row has been built.', 'A plain return of the list of rows.', 'Nothing else needs computing after the loop.', 'The end of a table-building routine.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1) besides the output', reason: 'Each of the about n² / 2 entries is one addition of two entries already computed; nothing is stored besides the rows returned.' },
  run({ n }, t) {
    const rows: number[][] = [];
    t.emit('rows', 2, `Build ${S(n)} row(s); start with none.`, triViz(n, rows), [['rows', rows]]);
    for (let i = 0; i < n; i++) {
      t.emit('row', 3, `Row ${S(i + 1)} (index ${S(i)}) has ${S(i + 1)} entries.`, triViz(n, rows), [['i', i]]);
      const row = [1];
      const shown = [...rows, row];
      t.emit('start', 4, `Row ${S(i + 1)} starts with 1.`, triViz(n, shown, { cur: [i, 0] }), [['i', i], ['row', row]]);
      for (let j = 1; j < i; j++) {
        t.emit('inner', 5, `Inner position ${S(j)} of row ${S(i + 1)}.`, triViz(n, shown, { cur: [i, j], deps: [[i - 1, j - 1], [i - 1, j]] }), [['i', i], ['j', j], ['row', row]]);
        const a = rows[i - 1]?.[j - 1] ?? 0;
        const b = rows[i - 1]?.[j] ?? 0;
        row.push(a + b);
        t.emit('add', 6, `Add the two entries above: ${S(a)} + ${S(b)} = ${S(a + b)}.`, triViz(n, shown, { cur: [i, j], deps: [[i - 1, j - 1], [i - 1, j]] }), [['i', i], ['j', j], ['row', row]]);
      }
      t.emit('close?', 8, i > 0 ? `Row ${S(i + 1)} has more than one entry, so it needs a closing 1.` : 'Row 1 is just [1]; no closing 1 is added.', triViz(n, shown), [['i', i], ['row', row]]);
      if (i > 0) {
        row.push(1);
        t.emit('end', 9, `Row ${S(i + 1)} ends with 1.`, triViz(n, shown, { cur: [i, i] }), [['i', i], ['row', row]]);
      }
      rows.push(row);
      t.emit('add row', 11, `Row ${S(i + 1)} is complete: [${row.join(', ')}].`, triViz(n, rows), [['i', i], ['row', row]]);
    }
    t.emit('return', 13, `All ${S(n)} row(s) are built.`, triViz(n, rows), [['count', rows.length]]);
    return rows;
  },
  oracle({ n }) {
    return Array.from({ length: n }, (_, i) => Array.from({ length: i + 1 }, (_, j) => choose(i, j)));
  },
  format: fmtRows,
  teaching: {
    statement: "Pascal's triangle starts with row 1 = [1]. Each next row is one entry longer, starts and ends with 1, and every inner entry is the sum of the two entries just above it. Given a count n, return the first n rows, top row first.",
    inputFormat: 'One whole number n, from 1 to 10 here.',
    outputFormat: 'A list of n rows; row k (counted from 1) is a list of k whole numbers.',
    intuition: 'Each row is made entirely from the row above it, so building top to bottom needs only one addition per inner entry.',
    bruteForce: 'Compute every entry C(i, j) on its own with a product of j factors: O(n³) time in total.',
    optimal: 'Build each row from the previous one: a 1, the sums of neighbouring pairs from the row above, and a closing 1: O(n²) time, which is the size of the answer.',
    edgeCases: ['n = 1: just [[1]]; the closing-1 guard must not turn it into [1, 1].', 'n = 2: the second row [1, 1] has no inner entries.', 'Larger n: every row is symmetric, a quick sanity check.'],
    mistakes: ['Adding a closing 1 to the first row, giving [1, 1].', 'Reading rows[i − 1] when i is 0.', 'Building each row in place on top of the previous one left to right, which overwrites values still needed.'],
    hints: ['What is the first and last entry of every row?', 'Which two entries of the row above are added to make position j?'],
    interview: 'Describe the row-from-row construction, then point out that O(n²) is optimal because the answer itself has about n² / 2 numbers.',
  },
  examples: [
    { name: 'Six rows', raw: { n: '6' }, why: 'Enough rows to see the inner sums grow: the last row is 1, 5, 10, 10, 5, 1.' },
    { name: 'Three rows', raw: { n: '3' }, why: 'The first row with an inner entry: 1 + 1 = 2.' },
    { name: 'Two rows', raw: { n: '2' }, why: 'The second row has no inner entries, only the two 1s.' },
    { name: 'One row', raw: { n: '1' }, why: 'The smallest input: the closing-1 guard must hold.' },
  ],
  generate(rand) {
    return { n: S(rand() < 0.15 ? 1 : randInt(rand, 1, 10)) };
  },
};
