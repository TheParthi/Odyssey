import { bitGrid, err, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Dynamic programming on grids (Odyssey Sheet positions 431–436). Each problem climbs the same
 * ladder where it fits: plain recursion (brute), the same recursion with a memo (better), then a
 * bottom-up table that keeps only the row it still needs (optimal). Grids are kept small so the
 * plain recursion's trace stays short enough to step through.
 */

const S = String;

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
type Pos = readonly [number, number];
type Grid = ReadonlyArray<ReadonlyArray<number>>;

/** Reads g[r][c] when (r, c) is known to be inside the grid (the compiler cannot see that). */
const at2 = (g: Grid, r: number, c: number): number => g[r]?.[c] ?? 0;

/** A number as a table cell: the infinities get their symbols. */
const fmt = (v: number): string => (v === Infinity ? '∞' : v === -Infinity ? '−∞' : S(v));

interface PicOpts {
  readonly cur?: Pos | null | undefined;
  readonly deps?: ReadonlyArray<Pos> | undefined;
  readonly depsLabel?: string | undefined;
  readonly rowLabels?: ReadonlyArray<string> | undefined;
  readonly colLabels?: ReadonlyArray<string> | undefined;
  /** Tone of every cell except the current one. Default: empty text is muted, the rest done. */
  readonly tone?: ((r: number, c: number, text: string) => Tone) | undefined;
}

/** A table of cell texts as the grid picture, with the current cell lit and its inputs marked. */
function pic(cells: ReadonlyArray<ReadonlyArray<string>>, o: PicOpts = {}): Viz {
  const cur = o.cur ?? null;
  const tones = cells.map((row, r) =>
    row.map((text, c): Tone => {
      if (cur !== null && cur[0] === r && cur[1] === c) return 'on';
      if (o.tone !== undefined) return o.tone(r, c, text);
      return text === '' ? 'muted' : 'done';
    }),
  );
  return gridViz(cells, {
    tones,
    current: cur,
    deps: [...(o.deps ?? [])],
    depsLabel: o.depsLabel ?? 'cells read to compute it',
    ...(o.rowLabels !== undefined ? { rowLabels: [...o.rowLabels] } : {}),
    ...(o.colLabels !== undefined ? { colLabels: [...o.colLabels] } : {}),
  });
}

/**
 * The live call tree of a plain recursion, drawn as the `calls` picture. `enter` opens a call
 * under the call on top of the stack, `settle` writes what it returns, `pop` leaves it.
 */
class Calls {
  private readonly nodes: { id: number; parent: number | null; label: string; note: string; state: 'active' | 'returned' }[] = [];
  private readonly frames: string[] = [];
  private readonly stack: number[] = [];
  private answer: string | null = null;
  private top(): number | null {
    const last = this.stack[this.stack.length - 1];
    return last === undefined ? null : last;
  }
  enter(label: string, note = ''): void {
    const id = this.nodes.length;
    this.nodes.push({ id, parent: this.top(), label, note, state: 'active' });
    this.frames.push(label);
    this.stack.push(id);
  }
  settle(value: string): void {
    const id = this.top();
    const node = id === null ? undefined : this.nodes[id];
    if (node !== undefined) {
      node.note = `= ${value}`;
      node.state = 'returned';
    }
  }
  pop(): void {
    this.stack.pop();
    this.frames.pop();
  }
  finish(value: string): void {
    this.answer = value;
  }
  get size(): number {
    return this.nodes.length;
  }
  pic(): Viz {
    return { kind: 'calls', frames: this.frames, tree: this.nodes, current: this.top(), results: this.answer === null ? [] : [`answer ${this.answer}`] };
  }
}

const INT = /^-?\d+$/;

/** Rows of whole numbers, one row per line, every row the same width. */
function numGrid(raw: string | undefined, field: string, o: { minR: number; maxR: number; minC: number; maxC: number; lo: number; hi: number }): Parsed<number[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err(field, 'Enter at least one row of whole numbers, one row per line.');
  if (lines.length < o.minR) return err(field, `Enter at least ${S(o.minR)} rows.`);
  if (lines.length > o.maxR) return err(field, `${S(lines.length)} rows is over the limit of ${S(o.maxR)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !INT.test(p));
    if (bad !== undefined) return err(field, `Row ${S(i + 1)}: "${bad}" is not a whole number.`);
    const nums = parts.map(Number);
    const out = nums.find((v) => v < o.lo || v > o.hi);
    if (out !== undefined) return err(field, `Row ${S(i + 1)}: ${S(out)} is outside ${S(o.lo)} to ${S(o.hi)}.`);
    rows.push(nums);
  }
  const width = rows[0]?.length ?? 0;
  for (const [i, r] of rows.entries()) {
    if (r.length !== width) return err(field, `Row ${S(i + 1)} has ${S(r.length)} numbers; row 1 has ${S(width)}. Every row must be the same width.`);
  }
  if (width < o.minC) return err(field, `Each row needs at least ${S(o.minC)} numbers.`);
  if (width > o.maxC) return err(field, `${S(width)} columns is over the limit of ${S(o.maxC)}.`);
  return { ok: true, input: rows };
}

/** A random grid of whole numbers in [lo, hi], written one row per line. */
function randomGrid(rand: () => number, rows: number, cols: number, lo: number, hi: number): string {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => randInt(rand, lo, hi)).join(' ')).join('\n');
}

// ───────────────────────────── 431 Grid unique paths ─────────────────────────────

interface Dims {
  readonly m: number;
  readonly n: number;
}

const dimsFields = {
  fields: [
    { name: 'm', label: 'Rows (m)', hint: 'A whole number from 1 to 5.' },
    { name: 'n', label: 'Columns (n)', hint: 'A whole number from 1 to 5.' },
  ],
  limits: '1 ≤ m, n ≤ 5. (The original allows up to 100 each; Odyssey stops at 5 so the plain recursion, which makes 139 calls on a 5 × 5 grid, stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Dims> {
    const m = intValue(raw['m'], 'm', 1, 5);
    if (!m.ok) return m;
    const n = intValue(raw['n'], 'n', 1, 5);
    if (!n.ok) return n;
    return { ok: true, input: { m: m.input, n: n.input } };
  },
};

const pathsHeader = N(
  1,
  'Declares solve, which takes the number of rows m and columns n.',
  'The count of routes depends only on the size of the grid, not on any cell values.',
  'The input object is destructured so m and n can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any counting DP whose state is a position on a board.',
);

/** The m × n table of known path counts ('' where unknown). */
const countCells = (m: number, n: number, known: (r: number, c: number) => number | null): string[][] =>
  Array.from({ length: m }, (_, r) => Array.from({ length: n }, (_, c) => {
    const v = known(r, c);
    return v === null ? '' : S(v);
  }));

const pathsBrute: Approach<Dims, number> = {
  key: 'brute',
  name: 'Plain recursion from the goal back to the start',
  idea: 'Every route into cell (r, c) arrives either from the cell above or from the cell to the left, so paths(r, c) = paths(r − 1, c) + paths(r, c − 1), and any cell on the top row or left column has exactly one route. Correct, but the same cells are asked about again and again, so the calls grow exponentially.',
  listing: `function solve({ m, n }) {
  const paths = (r, c) => {
    if (r === 0 || c === 0) {
      return 1;
    }
    return paths(r - 1, c) + paths(r, c - 1);
  };
  return paths(m - 1, n - 1);
}`,
  syntaxLines: [5, 7, 9],
  notes: [
    pathsHeader,
    N(2, 'Defines paths(r, c): the number of routes from the top-left cell to cell (r, c).', 'The answer is paths of the bottom-right cell, and it is defined through smaller cells.', 'An arrow function that calls itself by name; it needs nothing but the two indices.', 'Counting forward from the start to the goal is the same idea read the other way round.', 'Top-down recursion over the cells of a grid.'),
    N(3, 'Checks whether the cell is on the top row or the left column.', 'From such a cell the only way back to the start is a straight line, so there is one route.', 'r === 0 means top row and c === 0 means left column; either one is enough.', 'Stopping only at (0, 0) also works but needs extra checks for leaving the grid.', 'The base case of a recursion that walks back to a corner.'),
    N(4, 'Returns 1 for an edge cell.', 'Exactly one route reaches it: all moves right, or all moves down.', 'An early return that ends this call at once.', 'No other value fits, since every edge cell is reachable in one way only.', 'Base cases that anchor a counting recursion.'),
    N(6, 'Adds the routes through the cell above to the routes through the cell on the left.', 'The last move into (r, c) is either a move down or a move right, and those routes never overlap.', 'Two recursive calls; both finish, then their counts are added.', 'Storing each answer (the better approach) stops the repeated calls on the same cell.', 'Counting by the last move made, the heart of grid DP.'),
    N(8, 'Starts the recursion at the bottom-right cell and returns its count.', 'Reaching that corner is exactly what the problem asks about.', 'One call with (m − 1, n − 1); the helper makes every other call it needs.', 'Starting at (0, 0) and counting routes to the goal is the mirror image.', 'Kicking off a top-down recursion from the goal state.'),
  ],
  complexity: { time: 'O(2^(m + n))', space: 'O(m + n)', reason: 'Each inner call makes two more, so the calls form a tree with about 2 · C(m + n − 2, m − 1) nodes (139 on a 5 × 5 grid); the call stack is at most m + n deep.' },
  run({ m, n }, t) {
    const calls = new Calls();
    t.emit('define', 2, `Define paths(r, c), the routes from (0, 0) to (r, c), on a ${S(m)} × ${S(n)} grid.`, calls.pic(), [['m', m], ['n', n]]);
    const go = (r: number, c: number): number => {
      calls.enter(`paths(${S(r)},${S(c)})`);
      const edge = r === 0 || c === 0;
      t.emit('call', 3, edge ? `paths(${S(r)}, ${S(c)}) is on the top row or left column: only one route reaches it.` : `paths(${S(r)}, ${S(c)}) is inside the grid: its last move came from above or from the left.`, calls.pic(), [['r', r], ['c', c], ['calls', calls.size]]);
      if (edge) {
        calls.settle('1');
        t.emit('base', 4, `paths(${S(r)}, ${S(c)}) returns 1: a straight line is the only route.`, calls.pic(), [['returns', 1]]);
        calls.pop();
        return 1;
      }
      const up = go(r - 1, c);
      const left = go(r, c - 1);
      calls.settle(S(up + left));
      t.emit('add', 6, `paths(${S(r)}, ${S(c)}) = ${S(up)} from above + ${S(left)} from the left = ${S(up + left)}.`, calls.pic(), [['returns', up + left]]);
      calls.pop();
      return up + left;
    };
    const out = go(m - 1, n - 1);
    calls.finish(S(out));
    t.emit('answer', 8, `There are ${S(out)} routes to the bottom-right cell, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const pathsMemo: Approach<Dims, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, but each inner cell\'s count is written into an m × n memo the first time it is found and read back after that. Every cell is solved once, so the work drops to O(m · n), but the memo and the call stack still take memory.',
  listing: `function solve({ m, n }) {
  const memo = Array.from({ length: m }, () => new Array(n).fill(0));
  const paths = (r, c) => {
    if (r === 0 || c === 0) {
      return 1;
    }
    if (memo[r][c] > 0) {
      return memo[r][c];
    }
    memo[r][c] = paths(r - 1, c) + paths(r, c - 1);
    return memo[r][c];
  };
  return paths(m - 1, n - 1);
}`,
  syntaxLines: [6, 9, 12, 14],
  notes: [
    pathsHeader,
    N(2, 'Creates the memo: one slot per cell, all 0 to mean "not worked out yet".', 'Every cell has at least one route, so 0 can never be a real answer and safely means unknown.', 'Array.from builds m separate rows, each a fresh array of n zeros.', 'A Map keyed by "r,c" works too; a table matches the shape of the grid.', 'Memoisation of a function of two indices.'),
    N(3, 'Defines paths(r, c), the routes from the start to cell (r, c).', 'It is the same recursion as before, now able to see the shared memo.', 'An arrow function that calls itself by name and reads memo from the outer scope.', 'Passing the memo as a parameter works too but clutters every call.', 'Recursive helpers with shared state.'),
    N(4, 'Checks whether the cell is on the top row or the left column.', 'Those cells have exactly one route and need neither the memo nor recursion.', 'r === 0 or c === 0 is enough to be on that edge.', 'Filling the edges of the memo with 1 first works the same way.', 'Base cases before a cache look-up.'),
    N(5, 'Returns 1 for an edge cell.', 'A straight line is the only route to a cell on the top row or left column.', 'An early return that ends this call at once.', 'No other value fits for an edge cell.', 'Base cases that anchor a counting recursion.'),
    N(7, 'Checks whether this cell\'s count is already in the memo.', 'A known count can be returned at once instead of recomputing a whole subtree.', 'A stored value is always above 0, so > 0 means "known".', 'Filling the memo with -1 and testing !== -1 is the other common style.', 'Cache look-ups before doing work.'),
    N(8, 'Returns the stored count.', 'This is the saving: a repeated cell costs one look-up instead of many calls.', 'Reads memo[r][c] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    N(10, 'Works out the count from above and from the left, and stores it.', 'The recurrence is unchanged; storing the result is what makes later visits cheap.', 'Two recursive calls, their sum written into memo[r][c].', 'Building the table row by row (the optimal approach) needs no recursion at all.', 'Top-down dynamic programming.'),
    N(11, 'Returns the count just stored.', 'The caller adds it into its own count.', 'Reads memo[r][c] back and returns it.', 'Returning the sum directly works the same; reading the slot shows it was stored.', 'The end of a memoised call.'),
    N(13, 'Starts the recursion at the bottom-right cell and returns its count.', 'That corner is the goal the problem asks about.', 'One call; the helper fills the memo as it goes.', 'Nothing else is needed to start.', 'Kicking off a memoised recursion.'),
  ],
  complexity: { time: 'O(m · n)', space: 'O(m · n)', reason: 'Each cell is computed once and looked up a constant number of times; the memo holds m · n numbers and the stack is up to m + n deep.' },
  run({ m, n }, t) {
    const memo = Array.from({ length: m }, () => new Array<number>(n).fill(0));
    const view = (cur: Pos | null, deps: Pos[] = []) => pic(countCells(m, n, (r, c) => (at2(memo, r, c) > 0 ? at2(memo, r, c) : null)), { cur, deps, depsLabel: 'cells it adds up' });
    t.emit('memo', 2, `The memo is a ${S(m)} × ${S(n)} table of zeros: nothing is known yet.`, view(null), [['m', m], ['n', n]]);
    t.emit('define', 3, 'Define paths(r, c), which reads and fills the memo.', view(null), [['memo', 'empty']]);
    const go = (r: number, c: number): number => {
      const edge = r === 0 || c === 0;
      t.emit('edge?', 4, edge ? `(${S(r)}, ${S(c)}) is on the top row or left column.` : `(${S(r)}, ${S(c)}) is an inner cell.`, view([r, c]), [['r', r], ['c', c]]);
      if (edge) {
        t.emit('base', 5, `paths(${S(r)}, ${S(c)}) = 1: a straight line is the only route.`, view([r, c]), [['returns', 1]]);
        return 1;
      }
      const known = at2(memo, r, c);
      t.emit('memo?', 7, known > 0 ? `The memo already holds ${S(known)} for (${S(r)}, ${S(c)}).` : `The memo has nothing for (${S(r)}, ${S(c)}) yet.`, view([r, c]), [['memo[r][c]', known]]);
      if (known > 0) {
        t.emit('hit', 8, `Return the stored ${S(known)} without any new calls.`, view([r, c]), [['returns', known]]);
        return known;
      }
      const up = go(r - 1, c);
      const left = go(r, c - 1);
      const row = memo[r];
      if (row !== undefined) row[c] = up + left;
      t.emit('store', 10, `memo[${S(r)}][${S(c)}] = ${S(up)} + ${S(left)} = ${S(up + left)}.`, view([r, c], [[r - 1, c], [r, c - 1]]), [['memo[r][c]', up + left]]);
      t.emit('return', 11, `paths(${S(r)}, ${S(c)}) returns ${S(up + left)}.`, view([r, c]), [['returns', up + left]]);
      return up + left;
    };
    const out = go(m - 1, n - 1);
    t.emit('answer', 13, `There are ${S(out)} routes to the bottom-right cell.`, view(null), [['answer', out]]);
    return out;
  },
};

export const uniquePaths: AlgorithmDef<Dims, number> = {
  id: 'unique-paths',
  title: 'Grid unique paths',
  source: credit(17, 'Grid unique paths', 431, 'grid-unique-paths'),
  family: 'dp',
  catalogueIds: ['t0017'],
  ...dimsFields,
  optimalName: 'Bottom-up, keeping one row',
  approaches: [pathsBrute, pathsMemo],
  listing: `function solve({ m, n }) {
  const row = new Array(n).fill(1);
  for (let r = 1; r < m; r++) {
    for (let c = 1; c < n; c++) {
      row[c] += row[c - 1];
    }
  }
  return row[n - 1];
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    pathsHeader,
    N(2, 'Starts one row of counts at 1 everywhere: the top row of the grid.', 'Every cell on the top row is reached in exactly one way, by moving right only.', 'new Array(n).fill(1) makes n slots holding 1.', 'A full m × n table works too but keeps rows that are never read again.', 'Space-saving DP that keeps only the row it still needs.'),
    N(3, 'Moves down one grid row at a time, from row 1 to row m − 1.', 'Each row\'s counts depend only on the row above, which is what the array holds.', 'A counting loop; for m = 1 it does not run and the top row is the answer.', 'Looping over columns on the outside works just as well by symmetry.', 'Bottom-up DP that sweeps a table row by row.'),
    N(4, 'Walks across the row from column 1.', 'Column 0 keeps its 1: the left column has a single route straight down.', 'A counting loop that starts at 1 and skips column 0 on purpose.', 'Starting at 0 would need a special case for the missing left neighbour.', 'Sweeping a row left to right so the left value is already updated.'),
    N(5, 'Adds the count from the left to the count from above.', 'Before the update row[c] still holds the cell above; row[c − 1] already holds the cell to the left in this row.', 'row[c] += row[c − 1] does both reads and the write in one step.', 'Two arrays, prev and cur, make the reads more obvious but use twice the memory.', 'Rolling-array updates in grid DP.'),
    N(8, 'Returns the count for the last column of the last row.', 'After the final row the array describes row m − 1, so its last slot is the bottom-right cell.', 'Reads row[n − 1] and returns it.', 'The binomial coefficient C(m + n − 2, m − 1) gives the same number directly.', 'Reading the answer out of a finished DP row.'),
  ],
  complexity: { time: 'O(m · n)', space: 'O(n)', reason: 'Two nested loops visit each inner cell once with one addition; only a single row of n counts is ever kept.' },
  run({ m, n }, t) {
    const seen: (number | null)[][] = Array.from({ length: m }, () => new Array<number | null>(n).fill(null));
    const row = new Array<number>(n).fill(1);
    seen[0] = [...row];
    let live = 0;
    const view = (cur: Pos | null, deps: Pos[] = []) =>
      pic(countCells(m, n, (r, c) => seen[r]?.[c] ?? null), { cur, deps, depsLabel: 'above and left, read to compute it', tone: (r, _c, text) => (text === '' ? 'muted' : r === live ? 'done' : 'off') });
    t.emit('init', 2, `row = [${row.join(', ')}]: each top-row cell has one route.`, view(null), [['row', `[${row.join(', ')}]`]]);
    for (let r = 1; r < m; r++) {
      live = r;
      const fresh = seen[r];
      if (fresh !== undefined) fresh[0] = 1;
      t.emit('row', 3, `Row ${S(r)}: the array now stands for this row; column 0 stays 1. Earlier rows are no longer kept.`, view([r, 0]), [['r', r]]);
      for (let c = 1; c < n; c++) {
        t.emit('col', 4, `Column ${S(c)} of row ${S(r)}: row[${S(c)}] still holds ${S(row[c] ?? 0)} from above.`, view([r, c], [[r - 1, c]]), [['r', r], ['c', c]]);
        const above = row[c] ?? 0;
        const left = row[c - 1] ?? 0;
        row[c] = above + left;
        if (fresh !== undefined) fresh[c] = above + left;
        t.emit('add', 5, `row[${S(c)}] = ${S(above)} from above + ${S(left)} from the left = ${S(above + left)}.`, view([r, c], [[r - 1, c], [r, c - 1]]), [['row', `[${row.join(', ')}]`]]);
      }
    }
    const out = row[n - 1] ?? 0;
    t.emit('answer', 8, `The bottom-right cell has ${S(out)} routes.`, view([m - 1, n - 1]), [['answer', out]]);
    return out;
  },
  oracle: ({ m, n }) => {
    let c = 1;
    for (let k = 1; k <= m - 1; k++) c = (c * (n - 1 + k)) / k;
    return Math.round(c);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A robot stands on the top-left cell of a grid with m rows and n columns and wants to reach the bottom-right cell. Each move takes it one cell to the right or one cell down. How many different routes are there?',
    inputFormat: 'Two whole numbers: m, the number of rows, and n, the number of columns, each from 1 to 5.',
    outputFormat: 'One whole number: the count of different routes from the top-left to the bottom-right cell.',
    intuition: 'The last move into any cell comes from above or from the left, so its route count is the sum of those two counts. Cells on the top row or left column have only one route.',
    bruteForce: 'Recurse from the goal: paths(r, c) = paths(r − 1, c) + paths(r, c − 1), with 1 on the edges. Exponential, because cells are recomputed.',
    optimal: 'Fill counts row by row, keeping one array: row[c] += row[c − 1]. O(m · n) time and O(n) memory.',
    edgeCases: ['A grid with one row or one column has exactly one route.', 'A 1 × 1 grid: the robot is already there, which counts as one route.', 'A square 5 × 5 grid gives 70 routes from 139 plain recursive calls.'],
    mistakes: ['Returning 0 for edge cells, which makes every count 0.', 'Updating the row right to left, so row[c − 1] still holds the old row and the counts come out wrong.'],
    hints: ['Where can the robot have been just before it stepped into a cell?', 'How many routes reach a cell on the top row?', 'Does row r need anything older than row r − 1?'],
    interview: 'Give the recurrence, show the memo, then the one-row table. Mention the closed form C(m + n − 2, m − 1) as an O(min(m, n)) alternative.',
  },
  examples: [
    { name: '3 × 4 grid', raw: { m: '3', n: '4' }, why: 'A small rectangle: 10 routes, with repeated cells in the plain recursion.' },
    { name: 'Single row', raw: { m: '1', n: '5' }, why: 'Only one route; the row loop never runs.' },
    { name: 'Largest', raw: { m: '5', n: '5' }, why: '70 routes from 139 plain calls; the memo cuts the repeats.' },
    { name: 'Tall and thin', raw: { m: '4', n: '2' }, why: 'Two columns: 4 routes.' },
  ],
  generate: (rand) => ({ m: S(randInt(rand, 1, 5)), n: S(randInt(rand, 1, 5)) }),
};

// ───────────────────────────── 432 Unique paths II (with blocked cells) ─────────────────────────────

interface Board {
  readonly grid: number[][];
}

const boardFields = {
  fields: [{ name: 'grid', label: 'Grid', hint: 'Rows of 0 and 1, one row per line; 1 is a blocked cell. Up to 4 rows and 4 columns.', multiline: true }],
  limits: '1 to 4 rows and 1 to 4 columns of 0s and 1s. (The original allows up to 100 × 100; Odyssey stops at 4 × 4 so the plain recursion, which makes 99 calls on an open 4 × 4 grid, stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Board> {
    const g = bitGrid(raw['grid'], 'grid', 4, 4);
    return g.ok ? { ok: true, input: { grid: g.input } } : g;
  },
};

const obstacleHeader = N(
  1,
  'Declares solve, which takes the grid of open (0) and blocked (1) cells.',
  'The number of routes depends on the size of the grid and on where the blocked cells are.',
  'The input object is destructured so the grid can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Counting DP on a board where some squares are forbidden.',
);

/** The board with blocked cells as X and known counts as numbers. */
const boardCells = (grid: Grid, known: (r: number, c: number) => number | null): string[][] =>
  grid.map((line, r) => line.map((v, c) => {
    if (v === 1) return 'X';
    const k = known(r, c);
    return k === null ? '' : S(k);
  }));

const blockedTone = (live: number | null) => (r: number, _c: number, text: string): Tone =>
  text === 'X' ? 'off' : text === '' ? 'muted' : live === null || r === live ? 'done' : 'off';

const obstacleBrute: Approach<Board, number> = {
  key: 'brute',
  name: 'Plain recursion from the goal back to the start',
  idea: 'Routes into an open cell come from above or from the left; a blocked cell or a cell outside the grid has no routes, and the start has one. Correct, but cells are recomputed again and again, so the calls grow exponentially.',
  listing: `function solve({ grid }) {
  const paths = (r, c) => {
    if (r < 0 || c < 0 || grid[r][c] === 1) {
      return 0;
    }
    if (r === 0 && c === 0) {
      return 1;
    }
    return paths(r - 1, c) + paths(r, c - 1);
  };
  return paths(grid.length - 1, grid[0].length - 1);
}`,
  syntaxLines: [5, 8, 10, 12],
  notes: [
    obstacleHeader,
    N(2, 'Defines paths(r, c): the number of open routes from the start to cell (r, c).', 'The answer is paths of the bottom-right cell, defined through the cells before it.', 'An arrow function that calls itself by name and reads grid from the outer scope.', 'Counting forward from the start is the same idea read the other way round.', 'Top-down recursion over the cells of a grid.'),
    N(3, 'Checks whether the cell is off the grid or blocked.', 'No route can come through a cell that does not exist or cannot be entered.', 'r < 0 or c < 0 is tested first, so grid[r][c] is only read for real cells.', 'Checking bounds before each call instead would need the test written twice.', 'Guard clauses for walls and borders in grid searches.'),
    N(4, 'Returns 0 routes for a missing or blocked cell.', 'Adding 0 leaves the caller\'s count unchanged, which is exactly right for a dead end.', 'An early return that ends this call at once.', 'Returning 0 keeps the adding line free of special cases.', 'Dead ends contribute nothing in counting recursions.'),
    N(6, 'Checks whether this is the start cell (0, 0).', 'The recursion stops at the start, where one route (the empty one) is complete.', 'Both indices must be 0; the blocked case was already handled above.', 'Using the whole top row as a base case breaks once that row can contain blocks.', 'The base case of a recursion that walks back to a corner.'),
    N(7, 'Returns 1 for the open start cell.', 'Standing on the start counts as exactly one way to be there.', 'An early return that ends this call at once.', 'No other value fits the empty route.', 'Base cases that anchor a counting recursion.'),
    N(9, 'Adds the routes through the cell above to the routes through the cell on the left.', 'The last move into (r, c) is either down or right, and those two sets of routes never overlap.', 'Two recursive calls; both finish, then their counts are added.', 'Storing each answer (the better approach) stops the repeated calls.', 'Counting by the last move made, the heart of grid DP.'),
    N(11, 'Starts the recursion at the bottom-right cell and returns its count.', 'Reaching that corner is what the problem asks about.', 'One call with the last row and last column; the helper does the rest.', 'Starting at (0, 0) and walking towards the goal is the mirror image.', 'Kicking off a top-down recursion from the goal state.'),
  ],
  complexity: { time: 'O(2^(m + n))', space: 'O(m + n)', reason: 'Each open inner cell makes two calls, so the calls form a tree that grows exponentially with m + n (99 calls on an open 4 × 4 grid); the stack is at most m + n deep.' },
  run({ grid }, t) {
    const calls = new Calls();
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    t.emit('define', 2, `Define paths(r, c), the open routes from (0, 0) to (r, c), on a ${S(rows)} × ${S(cols)} grid.`, calls.pic(), [['rows', rows], ['cols', cols]]);
    const go = (r: number, c: number): number => {
      calls.enter(`paths(${S(r)},${S(c)})`);
      const outside = r < 0 || c < 0;
      const blocked = outside || at2(grid, r, c) === 1;
      t.emit('call', 3, outside ? `paths(${S(r)}, ${S(c)}) is outside the grid: no route comes from there.` : blocked ? `Cell (${S(r)}, ${S(c)}) is blocked: no route can pass through it.` : `Cell (${S(r)}, ${S(c)}) is open.`, calls.pic(), [['r', r], ['c', c], ['calls', calls.size]]);
      if (blocked) {
        calls.settle('0');
        t.emit('dead', 4, `paths(${S(r)}, ${S(c)}) returns 0: a dead end adds nothing.`, calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      const start = r === 0 && c === 0;
      t.emit('start?', 6, start ? 'This is the start cell (0, 0).' : `(${S(r)}, ${S(c)}) is not the start: look above and to the left.`, calls.pic(), [['r', r], ['c', c]]);
      if (start) {
        calls.settle('1');
        t.emit('base', 7, 'paths(0, 0) returns 1: standing on the start is one route.', calls.pic(), [['returns', 1]]);
        calls.pop();
        return 1;
      }
      const up = go(r - 1, c);
      const left = go(r, c - 1);
      calls.settle(S(up + left));
      t.emit('add', 9, `paths(${S(r)}, ${S(c)}) = ${S(up)} from above + ${S(left)} from the left = ${S(up + left)}.`, calls.pic(), [['returns', up + left]]);
      calls.pop();
      return up + left;
    };
    const out = go(rows - 1, cols - 1);
    calls.finish(S(out));
    t.emit('answer', 11, `There are ${S(out)} open routes to the bottom-right cell, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const obstacleMemo: Approach<Board, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, but each cell\'s count is stored the first time it is found. Since 0 is a real answer here (a cell walled off from the start), the memo uses −1 for "unknown". Every cell is solved once: O(m · n) work, plus the memo and the stack.',
  listing: `function solve({ grid }) {
  const memo = grid.map((line) => line.map(() => -1));
  const paths = (r, c) => {
    if (r < 0 || c < 0 || grid[r][c] === 1) {
      return 0;
    }
    if (r === 0 && c === 0) {
      return 1;
    }
    if (memo[r][c] !== -1) {
      return memo[r][c];
    }
    memo[r][c] = paths(r - 1, c) + paths(r, c - 1);
    return memo[r][c];
  };
  return paths(grid.length - 1, grid[0].length - 1);
}`,
  syntaxLines: [6, 9, 12, 15, 17],
  notes: [
    obstacleHeader,
    N(2, 'Creates the memo: one slot per cell, all −1 to mean "not worked out yet".', 'A cell cut off from the start really has 0 routes, so 0 cannot double as "unknown".', 'grid.map builds a table of the same shape, every slot set to −1.', 'A Map keyed by "r,c" avoids the sentinel value but is slower to read.', 'Memoisation where 0 is a legitimate answer.'),
    N(3, 'Defines paths(r, c), the open routes from the start to (r, c).', 'The same recursion as the brute force, now able to use the shared memo.', 'An arrow function that calls itself by name and reads grid and memo from outside.', 'Passing the memo along as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    N(4, 'Checks whether the cell is off the grid or blocked.', 'A missing or blocked cell is a dead end and needs no memo entry.', 'The bounds tests come first so grid[r][c] is only read for real cells.', 'Padding the grid with a blocked border would remove the bounds tests.', 'Guard clauses for walls and borders.'),
    N(5, 'Returns 0 for a dead end.', 'No route passes through it, so it adds nothing to the caller.', 'An early return that ends this call at once.', 'Nothing else fits a cell that cannot be entered.', 'Dead ends in counting recursions.'),
    N(7, 'Checks whether this is the start cell.', 'The recursion stops at the start, where one route is complete.', 'Both indices must be 0; blocked starts were caught one test earlier.', 'Seeding memo[0][0] = 1 first would fold this into the look-up.', 'Base cases before a cache look-up.'),
    N(8, 'Returns 1 for the open start.', 'Standing on the start counts as one route.', 'An early return that ends this call at once.', 'No other value fits the empty route.', 'Base cases that anchor a counting recursion.'),
    N(10, 'Checks whether this cell\'s count is already in the memo.', 'A known count can be returned at once instead of re-walking a subtree.', 'Anything other than −1 is a stored answer, including 0.', 'Testing > 0 here would be a bug: walled-off cells would be recomputed every time.', 'Cache look-ups before doing work.'),
    N(11, 'Returns the stored count.', 'This is the saving: a repeat costs one look-up instead of many calls.', 'Reads memo[r][c] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    N(13, 'Works out the count from above and from the left, and stores it.', 'The recurrence is unchanged; storing the result is what makes later visits cheap.', 'Two recursive calls, their sum written into memo[r][c].', 'Filling the table row by row (the optimal approach) needs no recursion at all.', 'Top-down dynamic programming.'),
    N(14, 'Returns the count just stored.', 'The caller adds it into its own count.', 'Reads memo[r][c] back and returns it.', 'Returning the sum directly works the same; reading the slot shows it was stored.', 'The end of a memoised call.'),
    N(16, 'Starts the recursion at the bottom-right cell and returns its count.', 'That corner is the goal the problem asks about.', 'One call; the helper fills the memo as it goes.', 'Nothing else is needed to start.', 'Kicking off a memoised recursion.'),
  ],
  complexity: { time: 'O(m · n)', space: 'O(m · n)', reason: 'Each open cell is computed once and looked up a constant number of times; the memo holds m · n numbers and the stack is up to m + n deep.' },
  run({ grid }, t) {
    const memo = grid.map((line) => line.map(() => -1));
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const inside = (r: number, c: number) => r >= 0 && c >= 0;
    const view = (cur: Pos | null, deps: Pos[] = []) =>
      pic(boardCells(grid, (r, c) => (at2(memo, r, c) === -1 ? null : at2(memo, r, c))), { cur, deps: deps.filter(([r, c]) => inside(r, c)), depsLabel: 'cells it adds up', tone: blockedTone(null) });
    t.emit('memo', 2, `The memo is a ${S(rows)} × ${S(cols)} table of −1: nothing is known yet.`, view(null), [['rows', rows], ['cols', cols]]);
    t.emit('define', 3, 'Define paths(r, c), which reads and fills the memo.', view(null), [['memo', 'all −1']]);
    const go = (r: number, c: number): number => {
      const outside = !inside(r, c);
      const blocked = outside || at2(grid, r, c) === 1;
      const here: Pos | null = outside ? null : [r, c];
      t.emit('dead?', 4, outside ? `(${S(r)}, ${S(c)}) is outside the grid.` : blocked ? `Cell (${S(r)}, ${S(c)}) is blocked.` : `Cell (${S(r)}, ${S(c)}) is open.`, view(here), [['r', r], ['c', c]]);
      if (blocked) {
        t.emit('dead', 5, `paths(${S(r)}, ${S(c)}) returns 0: a dead end adds nothing.`, view(here), [['returns', 0]]);
        return 0;
      }
      const start = r === 0 && c === 0;
      t.emit('start?', 7, start ? 'This is the start cell (0, 0).' : `(${S(r)}, ${S(c)}) is not the start cell.`, view(here), [['r', r], ['c', c]]);
      if (start) {
        t.emit('base', 8, 'paths(0, 0) returns 1: standing on the start is one route.', view(here), [['returns', 1]]);
        return 1;
      }
      const known = at2(memo, r, c);
      t.emit('memo?', 10, known !== -1 ? `The memo already holds ${S(known)} for (${S(r)}, ${S(c)}).` : `The memo has −1 for (${S(r)}, ${S(c)}): not known yet.`, view(here), [['memo[r][c]', known]]);
      if (known !== -1) {
        t.emit('hit', 11, `Return the stored ${S(known)} without any new calls.`, view(here), [['returns', known]]);
        return known;
      }
      const up = go(r - 1, c);
      const left = go(r, c - 1);
      const row = memo[r];
      if (row !== undefined) row[c] = up + left;
      t.emit('store', 13, `memo[${S(r)}][${S(c)}] = ${S(up)} + ${S(left)} = ${S(up + left)}.`, view(here, [[r - 1, c], [r, c - 1]]), [['memo[r][c]', up + left]]);
      t.emit('return', 14, `paths(${S(r)}, ${S(c)}) returns ${S(up + left)}.`, view(here), [['returns', up + left]]);
      return up + left;
    };
    const out = go(rows - 1, cols - 1);
    t.emit('answer', 16, `There are ${S(out)} open routes to the bottom-right cell.`, view(null), [['answer', out]]);
    return out;
  },
};

export const uniquePathsObstacles: AlgorithmDef<Board, number> = {
  id: 'unique-paths-obstacles',
  title: 'Unique paths II (with blocked cells)',
  source: credit(257, 'Unique paths II', 432, 'unique-paths-ii'),
  family: 'dp',
  catalogueIds: ['t0257'],
  ...boardFields,
  optimalName: 'Bottom-up, keeping one row',
  approaches: [obstacleBrute, obstacleMemo],
  listing: `function solve({ grid }) {
  const cols = grid[0].length;
  const row = new Array(cols).fill(0);
  row[0] = 1;
  for (const line of grid) {
    for (let c = 0; c < cols; c++) {
      if (line[c] === 1) {
        row[c] = 0;
      } else if (c > 0) {
        row[c] += row[c - 1];
      }
    }
  }
  return row[cols - 1];
}`,
  syntaxLines: [11, 12, 13, 15],
  notes: [
    obstacleHeader,
    N(2, 'Reads the number of columns from the first row.', 'The single DP row needs one slot per column.', 'grid[0].length; every row has the same width.', 'Reading it inside the loop each time would work but repeats the same lookup.', 'Sizing a rolling DP array from the input.'),
    N(3, 'Creates one row of counts, all 0 for now.', 'Before any grid row is processed nothing has been reached.', 'new Array(cols).fill(0) makes cols slots holding 0.', 'A full m × n table works too but keeps rows that are never read again.', 'Space-saving DP that keeps only the row it still needs.'),
    N(4, 'Seeds the start with one route.', 'This 1 flows right and down through every open cell as the rows are processed.', 'A plain assignment to row[0]; if the start is blocked the first row resets it to 0.', 'Seeding an imaginary row above the grid is the same trick in other words.', 'Seeding the single source of a counting DP.'),
    N(5, 'Processes the grid one row at a time, top to bottom.', 'Each row\'s counts depend only on the row above, which is what the array holds before the update.', 'for…of hands over each row of the grid in turn.', 'A counting loop with an index does the same with more syntax.', 'Bottom-up DP that sweeps a table row by row.'),
    N(6, 'Walks across the row from column 0.', 'Column 0 must be visited too: a block there cuts off everything below it.', 'A counting loop over every column, left to right.', 'Going right to left would read row[c − 1] before it is updated, which is wrong here.', 'Sweeping a row left to right so the left value is already current.'),
    N(7, 'Checks whether this cell is blocked.', 'A blocked cell has no routes into it, whatever came before.', 'A strict comparison with 1, the blocked marker.', 'Marking blocked cells with -1 in the grid itself would save the check but change the input.', 'Obstacles in grid path counting.'),
    N(8, 'Sets the count for a blocked cell to 0.', 'Nothing can enter it, and the 0 stops routes flowing on to its right and below it.', 'A plain assignment overwrites whatever the row above left there.', 'Skipping the cell would leave the count from above, which is wrong.', 'Resetting a DP slot at an obstacle.'),
    N(9, 'For an open cell, checks whether it has a left neighbour.', 'Column 0 only receives routes from above, which row[0] already holds.', 'The else-if runs only for open cells; c > 0 means a cell exists on the left.', 'Reading row[-1] would give undefined and turn the count into NaN.', 'Edge handling for the first column of a sweep.'),
    N(10, 'Adds the count from the left to the count from above.', 'Before the update row[c] still holds the cell above; row[c − 1] already holds the cell to the left.', 'row[c] += row[c − 1] reads both and writes once.', 'Two arrays, prev and cur, make the reads more obvious but use twice the memory.', 'Rolling-array updates in grid DP.'),
    N(14, 'Returns the count for the bottom-right cell.', 'After the last grid row the array describes that row, so its last slot is the goal.', 'Reads row[cols − 1] and returns it.', 'Nothing else is needed; a blocked goal already holds 0.', 'Reading the answer out of a finished DP row.'),
  ],
  complexity: { time: 'O(m · n)', space: 'O(n)', reason: 'The two loops visit each cell once with constant work; only a single row of n counts is kept.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const seen: (number | null)[][] = grid.map((line) => line.map(() => null));
    let live: number | null = null;
    const view = (cur: Pos | null, deps: Pos[] = []) =>
      pic(boardCells(grid, (r, c) => seen[r]?.[c] ?? null), { cur, deps: deps.filter(([r, c]) => r >= 0 && c >= 0), depsLabel: 'above and left, read to compute it', tone: blockedTone(live) });
    t.emit('cols', 2, `The grid has ${S(cols)} columns, so the row needs ${S(cols)} slots.`, view(null), [['cols', cols]]);
    const row = new Array<number>(cols).fill(0);
    t.emit('init', 3, `row = [${row.join(', ')}]: nothing has been reached before the first grid row.`, view(null), [['row', `[${row.join(', ')}]`]]);
    row[0] = 1;
    t.emit('seed', 4, 'row[0] = 1: the start has one route, if it is open.', view(null), [['row', `[${row.join(', ')}]`]]);
    for (let r = 0; r < rows; r++) {
      live = r;
      const line = grid[r] ?? [];
      const out = seen[r] ?? [];
      t.emit('row', 5, `Grid row ${S(r)}: [${line.join(', ')}]. The array still holds the counts of the row above.`, view(null), [['r', r], ['row', `[${row.join(', ')}]`]]);
      for (let c = 0; c < cols; c++) {
        t.emit('col', 6, `Column ${S(c)} of row ${S(r)}.`, view([r, c]), [['r', r], ['c', c]]);
        const blocked = line[c] === 1;
        t.emit('blocked?', 7, blocked ? `Cell (${S(r)}, ${S(c)}) is blocked.` : `Cell (${S(r)}, ${S(c)}) is open.`, view([r, c]), [['cell', line[c] ?? 0]]);
        if (blocked) {
          row[c] = 0;
          t.emit('zero', 8, `row[${S(c)}] = 0: no route can enter a blocked cell.`, view([r, c]), [['row', `[${row.join(', ')}]`]]);
          continue;
        }
        t.emit('left?', 9, c > 0 ? `Column ${S(c)} has a left neighbour to add.` : `Column 0 has no left neighbour: it keeps ${S(row[0] ?? 0)} from above.`, view([r, c], r > 0 ? [[r - 1, c]] : []), [['c', c]]);
        if (c > 0) {
          const above = row[c] ?? 0;
          const left = row[c - 1] ?? 0;
          row[c] = above + left;
          out[c] = above + left;
          t.emit('add', 10, `row[${S(c)}] = ${S(above)} from above + ${S(left)} from the left = ${S(above + left)}.`, view([r, c], [[r - 1, c], [r, c - 1]]), [['row', `[${row.join(', ')}]`]]);
        } else {
          out[0] = row[0] ?? 0;
        }
      }
    }
    const answer = row[cols - 1] ?? 0;
    t.emit('answer', 14, `The bottom-right cell has ${S(answer)} open routes.`, view([rows - 1, cols - 1]), [['answer', answer]]);
    return answer;
  },
  oracle: ({ grid }) => {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    let count = 0;
    const walk = (r: number, c: number): void => {
      if (r >= rows || c >= cols || grid[r]?.[c] === 1) return;
      if (r === rows - 1 && c === cols - 1) {
        count++;
        return;
      }
      walk(r + 1, c);
      walk(r, c + 1);
    };
    walk(0, 0);
    return count;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A grid has open cells (0) and blocked cells (1). Starting on the top-left cell and moving only one cell right or one cell down at a time, never onto a blocked cell, how many different routes reach the bottom-right cell?',
    inputFormat: 'The grid, one row per line, each row a string of 0s and 1s (spaces or commas allowed). Up to 4 rows and 4 columns.',
    outputFormat: 'One whole number: the count of routes that avoid every blocked cell. 0 if the start or the goal is blocked or walled off.',
    intuition: 'Exactly as in the open grid, an open cell\'s count is the count above plus the count on the left. A blocked cell simply has count 0, which stops routes flowing through it.',
    bruteForce: 'Recurse from the goal: 0 for a blocked or missing cell, 1 at the start, otherwise the sum of above and left. Exponential.',
    optimal: 'Sweep the rows keeping one array: set blocked cells to 0, otherwise add the left neighbour. O(m · n) time, O(n) memory.',
    edgeCases: ['A blocked start cell: the answer is 0.', 'A blocked goal cell: the answer is 0.', 'A single open cell: one route.', 'A block on the top row cuts off every cell to its right in that row.'],
    mistakes: ['Filling the whole top row and left column with 1 as in the open grid, ignoring a block that cuts them off.', 'Using 0 as "unknown" in the memo, so walled-off cells are recomputed every time.'],
    hints: ['What is the count for a blocked cell?', 'How does a block on the top row affect the cells to its right?', 'Can the open-grid one-row loop be changed in one line to handle blocks?'],
    interview: 'Point out that this is the open-grid problem with one extra rule (blocked → 0), and that the top row and left column can no longer be assumed to be all 1s.',
  },
  examples: [
    { name: 'One block in the middle', raw: { grid: '0000\n0100\n0000' }, why: 'A 3 × 4 grid with (1, 1) blocked: 4 routes remain.' },
    { name: 'Start blocked', raw: { grid: '10\n00' }, why: 'No route can even begin: 0.' },
    { name: 'Goal blocked', raw: { grid: '000\n001' }, why: 'Every route would end on a block: 0.' },
    { name: 'Single open cell', raw: { grid: '0' }, why: 'Already at the goal: one route.' },
    { name: 'Open 4 × 4', raw: { grid: '0000\n0000\n0000\n0000' }, why: 'No blocks at all: 20 routes, the most work for the plain recursion.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, 4);
    const cols = randInt(rand, 1, 4);
    const p = rand() < 0.3 ? 0 : 0.2;
    return { grid: Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < p ? '1' : '0')).join('')).join('\n') };
  },
};

// ───────────────────────────── 433 Minimum falling path sum ─────────────────────────────

interface Matrix {
  readonly grid: number[][];
}

const fallFields = {
  fields: [{ name: 'grid', label: 'Matrix', hint: 'Whole numbers from −99 to 99, one row per line, spaces or commas between. Up to 4 rows and 4 columns.', multiline: true }],
  limits: '1 to 4 rows and 1 to 4 columns, each value from −99 to 99. (The original allows up to 100 × 100 and values from −1,000 to 1,000; Odyssey stops at 4 × 4 so the plain recursion, which makes 124 calls on a 4 × 4 matrix, stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Matrix> {
    const g = numGrid(raw['grid'], 'grid', { minR: 1, maxR: 4, minC: 1, maxC: 4, lo: -99, hi: 99 });
    return g.ok ? { ok: true, input: { grid: g.input } } : g;
  },
};

const fallHeader = N(
  1,
  'Declares solve, which takes the matrix of whole numbers.',
  'The cheapest falling path depends only on the values and where they sit in the matrix.',
  'The input object is destructured so the matrix can be used by the name grid.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any minimum-cost DP over the rows of a table.',
);

const fallCols = N(2, 'Reads the number of columns from the first row.', 'Moves to the left or right must stay inside the columns, so the edge positions matter.', 'grid[0].length; every row has the same width.', 'Reading grid[r].length at every use works too but repeats the lookup.', 'Bounds for sideways moves in grid DP.');

const fallLoop = (line: number) => N(line, 'Tries every column of the bottom row as the place the path ends.', 'A falling path may finish in any column, so each one has to be compared.', 'A counting loop over the columns, from 0 to cols − 1.', 'Adding a virtual row below that every column falls into would hide this loop.', 'Taking the best over several possible end states.');
const fallMin = (line: number) => N(line, 'Keeps the cheapest path found so far.', 'Only the minimum over all end columns is asked for.', 'Math.min of the running answer and the cost of ending in column c.', 'Collecting all costs and taking Math.min(...) at the end uses more memory.', 'Running minimum over candidate answers.');
const fallStart = (line: number) => N(line, 'Starts the overall answer at Infinity.', 'Any real path will be cheaper, so the first comparison always replaces it.', 'A let, because the loop below lowers it.', 'Starting from the first column\'s cost works too but needs a special first step.', 'Initialising a running minimum.');
const fallReturn = (line: number) => N(line, 'Returns the cheapest falling path found.', 'Every bottom-row end column has been compared.', 'A plain return of the running minimum.', 'Nothing else to compute.', 'The end of a minimum over choices.');

const fallBrute: Approach<Matrix, number> = {
  key: 'brute',
  name: 'Plain recursion upwards from every bottom cell',
  idea: 'The cheapest path ending at (r, c) is the cell\'s value plus the cheapest path ending at one of the three cells above it (up-left, up, up-right). Recursing from every bottom cell is correct, but each call makes three more and cells are recomputed again and again.',
  listing: `function solve({ grid }) {
  const cols = grid[0].length;
  const best = (r, c) => {
    if (c < 0 || c >= cols) {
      return Infinity;
    }
    if (r === 0) {
      return grid[0][c];
    }
    const above = Math.min(best(r - 1, c - 1), best(r - 1, c), best(r - 1, c + 1));
    return grid[r][c] + above;
  };
  let answer = Infinity;
  for (let c = 0; c < cols; c++) {
    answer = Math.min(answer, best(grid.length - 1, c));
  }
  return answer;
}`,
  syntaxLines: [6, 9, 12, 16, 18],
  notes: [
    fallHeader,
    fallCols,
    N(3, 'Defines best(r, c): the cheapest falling path from the top row that ends at cell (r, c).', 'The answer is the smallest best(...) over the bottom row, and each one is defined through the row above.', 'An arrow function that calls itself by name and reads grid from the outer scope.', 'Recursing downwards from the top row is the same idea read the other way.', 'Top-down recursion over the cells of a table.'),
    N(4, 'Checks whether column c has fallen off the left or right side.', 'Moves up-left from column 0 and up-right from the last column do not exist.', 'c < 0 or c >= cols means there is no such cell.', 'Testing before each of the three calls would repeat the check three times.', 'Guard clauses for borders in grid recursions.'),
    N(5, 'Returns Infinity for a cell outside the matrix.', 'Infinity loses every Math.min, so the missing cell is never chosen.', 'An early return that ends this call at once.', 'Returning a huge number like 10⁹ works too but can overflow in other languages.', 'Using Infinity as "this option is not available".'),
    N(7, 'Checks whether the path has reached the top row.', 'A path starts somewhere on row 0, so the recursion stops there.', 'A strict comparison of r with 0.', 'Starting from an empty row above with cost 0 works but adds a fake row.', 'The base case of a recursion that climbs to the first row.'),
    N(8, 'Returns the top cell\'s own value.', 'A path that starts and ends on this cell costs just its value.', 'Reads grid[0][c] and returns it.', 'No other value fits a one-cell path.', 'Base cases of a minimum-cost recursion.'),
    N(10, 'Finds the cheapest path into one of the three cells above.', 'A falling path reaches (r, c) from up-left, straight up or up-right, nothing else.', 'Three recursive calls, then Math.min picks the smallest; missing cells return Infinity.', 'Storing each answer (the better approach) stops the same cells being recomputed.', 'Choosing the best predecessor, the core of path DP.'),
    N(11, 'Adds this cell\'s value to the cheapest path above.', 'The path to (r, c) is the path to its predecessor plus this cell.', 'grid[r][c] + above, returned to the caller.', 'Nothing simpler; the value must be counted exactly once.', 'Building a path cost from its last step.'),
    fallStart(13),
    fallLoop(14),
    fallMin(15),
    fallReturn(17),
  ],
  complexity: { time: 'O(n · 3^m)', space: 'O(m)', reason: 'Each of the n bottom cells starts a call tree in which every call makes three more, m − 1 levels deep; the stack is at most m deep.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const calls = new Calls();
    t.emit('cols', 2, `The matrix has ${S(cols)} columns.`, calls.pic(), [['rows', rows], ['cols', cols]]);
    t.emit('define', 3, 'Define best(r, c), the cheapest falling path from the top row ending at (r, c).', calls.pic(), [['cols', cols]]);
    const go = (r: number, c: number): number => {
      calls.enter(`best(${S(r)},${S(c)})`);
      const off = c < 0 || c >= cols;
      t.emit('call', 4, off ? `best(${S(r)}, ${S(c)}) is past the side of the matrix: no path comes from there.` : r === 0 ? `best(0, ${S(c)}): column ${S(c)} is inside the matrix, on the top row.` : `best(${S(r)}, ${S(c)}) is inside the matrix and below the top row, so the path came down from row ${S(r - 1)}.`, calls.pic(), [['r', r], ['c', c], ['calls', calls.size]]);
      if (off) {
        calls.settle('∞');
        t.emit('off', 5, `best(${S(r)}, ${S(c)}) returns Infinity, so it can never be the cheapest.`, calls.pic(), [['returns', 'Infinity']]);
        calls.pop();
        return Infinity;
      }
      const v = at2(grid, r, c);
      if (r === 0) t.emit('top?', 7, `Row 0: a path starts here, on the value ${S(v)}.`, calls.pic(), [['r', r], ['c', c]]);
      if (r === 0) {
        calls.settle(S(v));
        t.emit('base', 8, `best(0, ${S(c)}) returns the top value ${S(v)}.`, calls.pic(), [['returns', v]]);
        calls.pop();
        return v;
      }
      const a = go(r - 1, c - 1);
      const b = go(r - 1, c);
      const d = go(r - 1, c + 1);
      const above = Math.min(a, b, d);
      t.emit('above', 10, `Cheapest way into (${S(r)}, ${S(c)}): min(${fmt(a)}, ${fmt(b)}, ${fmt(d)}) = ${S(above)}.`, calls.pic(), [['above', above]]);
      calls.settle(S(v + above));
      t.emit('add', 11, `best(${S(r)}, ${S(c)}) = ${S(v)} + ${S(above)} = ${S(v + above)}.`, calls.pic(), [['returns', v + above]]);
      calls.pop();
      return v + above;
    };
    let answer = Infinity;
    t.emit('start', 13, 'answer = Infinity until some path has been priced.', calls.pic(), [['answer', 'Infinity']]);
    for (let c = 0; c < cols; c++) {
      t.emit('end', 14, `Try ending the path at column ${S(c)} of the bottom row.`, calls.pic(), [['c', c]]);
      const cost = go(rows - 1, c);
      const before = answer;
      answer = Math.min(answer, cost);
      t.emit('min', 15, `Ending at column ${S(c)} costs ${S(cost)}; the cheapest so far is min(${fmt(before)}, ${S(cost)}) = ${S(answer)}.`, calls.pic(), [['answer', answer]]);
    }
    calls.finish(S(answer));
    t.emit('answer', 17, `The cheapest falling path costs ${S(answer)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', answer]]);
    return answer;
  },
};

/** The table of best costs: row 0 is the matrix's own top row, other rows as known. */
const fallCells = (grid: Grid, known: (r: number, c: number) => number | null): string[][] =>
  grid.map((line, r) => line.map((v, c) => {
    if (r === 0) return S(v);
    const k = known(r, c);
    return k === null ? '' : S(k);
  }));

const fallMemo: Approach<Matrix, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, but each cell\'s cheapest cost is stored the first time it is found. Values can be negative or 0, so null marks "unknown". Each cell is solved once: O(m · n) work, plus the memo and the stack.',
  listing: `function solve({ grid }) {
  const cols = grid[0].length;
  const memo = grid.map((line) => line.map(() => null));
  const best = (r, c) => {
    if (c < 0 || c >= cols) {
      return Infinity;
    }
    if (r === 0) {
      return grid[0][c];
    }
    if (memo[r][c] !== null) {
      return memo[r][c];
    }
    memo[r][c] = grid[r][c] + Math.min(best(r - 1, c - 1), best(r - 1, c), best(r - 1, c + 1));
    return memo[r][c];
  };
  let answer = Infinity;
  for (let c = 0; c < cols; c++) {
    answer = Math.min(answer, best(grid.length - 1, c));
  }
  return answer;
}`,
  syntaxLines: [7, 10, 13, 16, 20, 22],
  notes: [
    fallHeader,
    fallCols,
    N(3, 'Creates the memo: one slot per cell, all null to mean "not worked out yet".', 'Costs can be negative or 0, so no number is safe as an "unknown" marker.', 'grid.map builds a table of the same shape with every slot null.', 'A Map keyed by "r,c" works too; a table matches the shape of the matrix.', 'Memoisation when every number is a possible answer.'),
    N(4, 'Defines best(r, c), the cheapest falling path ending at (r, c).', 'The same recursion as the brute force, now able to use the shared memo.', 'An arrow function that calls itself by name and reads grid and memo from outside.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    N(5, 'Checks whether column c is off the side of the matrix.', 'Up-left from column 0 and up-right from the last column do not exist.', 'c < 0 or c >= cols means there is no such cell.', 'Padding each row with Infinity on both sides removes this test.', 'Guard clauses for borders in grid recursions.'),
    N(6, 'Returns Infinity for a missing cell.', 'Infinity loses every Math.min, so it is never chosen.', 'An early return that ends this call at once.', 'A huge sentinel number works too but is less clear.', 'Using Infinity as "not available".'),
    N(8, 'Checks whether the path has reached the top row.', 'Paths start on row 0, so no recursion is needed there.', 'A strict comparison of r with 0.', 'Copying row 0 into the memo first would fold this into the look-up.', 'Base cases before a cache look-up.'),
    N(9, 'Returns the top cell\'s value.', 'A path that starts here costs just this value so far.', 'Reads grid[0][c] and returns it.', 'No other value fits a one-cell path.', 'Base cases of a minimum-cost recursion.'),
    N(11, 'Checks whether this cell\'s cheapest cost is already in the memo.', 'A known cost can be returned at once instead of re-walking a subtree.', 'Anything other than null is a stored answer, including 0 and negatives.', 'A truthiness test (if (memo[r][c])) would be a bug: a stored 0 would look unknown.', 'Cache look-ups before doing work.'),
    N(12, 'Returns the stored cost.', 'This is the saving: a repeat costs one look-up instead of a whole call tree.', 'Reads memo[r][c] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    N(14, 'Works out the cheapest cost into (r, c) and stores it.', 'This cell\'s value plus the cheapest of the three cells above, exactly as before.', 'Three recursive calls, Math.min, an addition, then a write into memo[r][c].', 'Filling the table row by row (the optimal approach) needs no recursion at all.', 'Top-down dynamic programming.'),
    N(15, 'Returns the cost just stored.', 'The caller compares it with its other options.', 'Reads memo[r][c] back and returns it.', 'Returning the sum directly works the same; reading the slot shows it was stored.', 'The end of a memoised call.'),
    fallStart(17),
    fallLoop(18),
    fallMin(19),
    fallReturn(21),
  ],
  complexity: { time: 'O(m · n)', space: 'O(m · n)', reason: 'Each cell is computed once with three look-ups; the memo holds m · n numbers and the stack is at most m deep.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const memo: (number | null)[][] = grid.map((line) => line.map(() => null));
    const inside = (c: number) => c >= 0 && c < cols;
    const view = (cur: Pos | null, deps: Pos[] = []) => pic(fallCells(grid, (r, c) => memo[r]?.[c] ?? null), { cur, deps: deps.filter(([, c]) => inside(c)), depsLabel: 'cells above it, read to compute it' });
    t.emit('cols', 2, `The matrix has ${S(cols)} columns.`, view(null), [['rows', rows], ['cols', cols]]);
    t.emit('memo', 3, 'The memo starts all null; row 0 is shown with the matrix\'s own top values, the base answers.', view(null), [['memo', 'all null']]);
    t.emit('define', 4, 'Define best(r, c), which reads and fills the memo.', view(null), [['cols', cols]]);
    const go = (r: number, c: number): number => {
      const off = !inside(c);
      const here: Pos | null = off ? null : [r, c];
      t.emit('off?', 5, off ? `Column ${S(c)} is past the side of the matrix.` : `(${S(r)}, ${S(c)}) is inside the matrix.`, view(here), [['r', r], ['c', c]]);
      if (off) {
        t.emit('off', 6, `best(${S(r)}, ${S(c)}) returns Infinity: a missing cell is never chosen.`, view(here), [['returns', 'Infinity']]);
        return Infinity;
      }
      const v = at2(grid, r, c);
      t.emit('top?', 8, r === 0 ? `Row 0: the path starts on ${S(v)}.` : `Row ${S(r)} is not the top row.`, view(here), [['r', r]]);
      if (r === 0) {
        t.emit('base', 9, `best(0, ${S(c)}) returns ${S(v)}.`, view(here), [['returns', v]]);
        return v;
      }
      const known = memo[r]?.[c] ?? null;
      t.emit('memo?', 11, known !== null ? `The memo already holds ${S(known)} for (${S(r)}, ${S(c)}).` : `The memo has nothing for (${S(r)}, ${S(c)}) yet.`, view(here), [['memo[r][c]', known === null ? 'null' : known]]);
      if (known !== null) {
        t.emit('hit', 12, `Return the stored ${S(known)} without any new calls.`, view(here), [['returns', known]]);
        return known;
      }
      const a = go(r - 1, c - 1);
      const b = go(r - 1, c);
      const d = go(r - 1, c + 1);
      const value = v + Math.min(a, b, d);
      const row = memo[r];
      if (row !== undefined) row[c] = value;
      t.emit('store', 14, `memo[${S(r)}][${S(c)}] = ${S(v)} + min(${fmt(a)}, ${fmt(b)}, ${fmt(d)}) = ${S(value)}.`, view(here, [[r - 1, c - 1], [r - 1, c], [r - 1, c + 1]]), [['memo[r][c]', value]]);
      t.emit('return', 15, `best(${S(r)}, ${S(c)}) returns ${S(value)}.`, view(here), [['returns', value]]);
      return value;
    };
    let answer = Infinity;
    t.emit('start', 17, 'answer = Infinity until some path has been priced.', view(null), [['answer', 'Infinity']]);
    for (let c = 0; c < cols; c++) {
      t.emit('end', 18, `Try ending the path at column ${S(c)} of the bottom row.`, view([rows - 1, c]), [['c', c]]);
      const cost = go(rows - 1, c);
      const before = answer;
      answer = Math.min(answer, cost);
      t.emit('min', 19, `Ending at column ${S(c)} costs ${S(cost)}; the cheapest so far is min(${fmt(before)}, ${S(cost)}) = ${S(answer)}.`, view([rows - 1, c]), [['answer', answer]]);
    }
    t.emit('answer', 21, `The cheapest falling path costs ${S(answer)}.`, view(null), [['answer', answer]]);
    return answer;
  },
};

export const minFallingPathSum: AlgorithmDef<Matrix, number> = {
  id: 'min-falling-path-sum',
  title: 'Minimum falling path sum',
  source: credit(286, 'Minimum Falling Path Sum', 433, 'minimum-falling-path-sum'),
  family: 'dp',
  catalogueIds: ['t0286'],
  ...fallFields,
  optimalName: 'Bottom-up, keeping the previous row',
  approaches: [fallBrute, fallMemo],
  listing: `function solve({ grid }) {
  const cols = grid[0].length;
  let prev = [...grid[0]];
  for (let r = 1; r < grid.length; r++) {
    const cur = new Array(cols);
    for (let c = 0; c < cols; c++) {
      const left = c > 0 ? prev[c - 1] : Infinity;
      const right = c < cols - 1 ? prev[c + 1] : Infinity;
      cur[c] = grid[r][c] + Math.min(left, prev[c], right);
    }
    prev = cur;
  }
  return Math.min(...prev);
}`,
  syntaxLines: [10, 12, 14],
  notes: [
    fallHeader,
    fallCols,
    N(3, 'Starts the previous row as a copy of the top row.', 'The cheapest path ending on a top cell is just that cell, so row 0 is its own answer row.', 'The spread [...grid[0]] copies it, so the input is never changed.', 'Writing the answers into grid itself saves the copy but destroys the input.', 'Seeding a bottom-up DP with its base row.'),
    N(4, 'Moves down one row at a time, from row 1 to the last row.', 'Each row\'s best costs depend only on the row just above, which prev holds.', 'A counting loop; for a one-row matrix it does not run.', 'Recursion from the bottom (the brute and better approaches) reaches the same values top-down.', 'Bottom-up DP that sweeps a table row by row.'),
    N(5, 'Creates a fresh array for this row\'s best costs.', 'prev must stay unchanged while this row reads its neighbours on both sides.', 'new Array(cols) makes cols empty slots to fill.', 'Updating prev in place would overwrite prev[c − 1] before column c needs it.', 'Two-row rolling arrays when a cell reads both diagonals.'),
    N(6, 'Walks across the row, one column at a time.', 'Every cell of the row needs its own cheapest cost.', 'A counting loop over every column.', 'The order does not matter here, since only prev is read.', 'Filling one DP row from the row above.'),
    N(7, 'Reads the cost of the cell up and to the left, if there is one.', 'Column 0 has no up-left neighbour, so that move is impossible there.', 'A conditional expression; Infinity stands for the missing cell.', 'An if statement works too; Infinity keeps the next line free of special cases.', 'Using Infinity as "this option is not available".'),
    N(8, 'Reads the cost of the cell up and to the right, if there is one.', 'The last column has no up-right neighbour.', 'A conditional expression; Infinity stands for the missing cell.', 'Padding prev with Infinity on both ends would remove both tests.', 'Edge handling on both sides of a row.'),
    N(9, 'Sets this cell\'s cost: its value plus the cheapest of the three cells above.', 'A falling path reaches (r, c) only from up-left, up or up-right.', 'Math.min of the three, then the cell\'s own value added.', 'Nothing simpler; this is the whole recurrence.', 'Choosing the best predecessor in path DP.'),
    N(11, 'Makes the finished row the previous row.', 'The next row reads only this one; everything older can be forgotten.', 'A plain assignment of the reference; no copying is needed.', 'Keeping every row in a full table works too but uses m times the memory.', 'Rolling arrays in bottom-up DP.'),
    N(13, 'Returns the smallest cost in the last row.', 'A falling path may end in any bottom column; the cheapest one is the answer.', 'Math.min(...prev) spreads the row into Math.min.', 'A loop with a running minimum does the same for very long rows.', 'Reading the answer out of the final DP row.'),
  ],
  complexity: { time: 'O(m · n)', space: 'O(n)', reason: 'The two loops visit each cell once with three reads; only the previous row and the current row are kept.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const seen: (number | null)[][] = grid.map((line) => line.map(() => null));
    let live = 0;
    const view = (cur: Pos | null, deps: Pos[] = []) =>
      pic(fallCells(grid, (r, c) => seen[r]?.[c] ?? null), { cur, deps: deps.filter(([, c]) => c >= 0 && c < cols), depsLabel: 'cells above it, read to compute it', tone: (r, _c, text) => (text === '' ? 'muted' : r >= live - 1 ? 'done' : 'off') });
    t.emit('cols', 2, `The matrix has ${S(cols)} columns.`, view(null), [['rows', rows], ['cols', cols]]);
    let prev = [...(grid[0] ?? [])];
    t.emit('seed', 3, `prev = [${prev.join(', ')}]: a path ending on the top row costs just that cell.`, view(null), [['prev', `[${prev.join(', ')}]`]]);
    for (let r = 1; r < rows; r++) {
      live = r;
      t.emit('row', 4, `Row ${S(r)}: work out the cheapest path ending at each of its cells.`, view(null), [['r', r]]);
      const cur = new Array<number>(cols).fill(0);
      const out = seen[r] ?? [];
      t.emit('fresh', 5, `A fresh row for row ${S(r)}; prev still holds row ${S(r - 1)}.`, view(null), [['prev', `[${prev.join(', ')}]`]]);
      for (let c = 0; c < cols; c++) {
        t.emit('col', 6, `Column ${S(c)} of row ${S(r)}, value ${S(at2(grid, r, c))}.`, view([r, c]), [['r', r], ['c', c]]);
        const left = c > 0 ? (prev[c - 1] ?? 0) : Infinity;
        t.emit('left', 7, c > 0 ? `Up-left is (${S(r - 1)}, ${S(c - 1)}) with cost ${S(left)}.` : 'Column 0 has no up-left cell: left = Infinity.', view([r, c], c > 0 ? [[r - 1, c - 1]] : []), [['left', c > 0 ? left : 'Infinity']]);
        const right = c < cols - 1 ? (prev[c + 1] ?? 0) : Infinity;
        t.emit('right', 8, c < cols - 1 ? `Up-right is (${S(r - 1)}, ${S(c + 1)}) with cost ${S(right)}.` : 'The last column has no up-right cell: right = Infinity.', view([r, c], c < cols - 1 ? [[r - 1, c + 1]] : []), [['right', c < cols - 1 ? right : 'Infinity']]);
        const up = prev[c] ?? 0;
        const v = at2(grid, r, c);
        cur[c] = v + Math.min(left, up, right);
        out[c] = cur[c] ?? 0;
        t.emit('cell', 9, `cur[${S(c)}] = ${S(v)} + min(${fmt(left)}, ${S(up)}, ${fmt(right)}) = ${S(cur[c] ?? 0)}.`, view([r, c], [[r - 1, c - 1], [r - 1, c], [r - 1, c + 1]]), [['cur', `[${cur.slice(0, c + 1).join(', ')}]`]]);
      }
      prev = cur;
      t.emit('shift', 11, `Row ${S(r)} is done and becomes prev = [${prev.join(', ')}]; older rows are forgotten.`, view(null), [['prev', `[${prev.join(', ')}]`]]);
    }
    const answer = Math.min(...prev);
    t.emit('answer', 13, `The smallest cost in the last row is ${S(answer)}.`, view([rows - 1, prev.indexOf(answer)]), [['answer', answer]]);
    return answer;
  },
  oracle: ({ grid }) => {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    let best = Infinity;
    const fall = (r: number, c: number, sum: number): void => {
      if (c < 0 || c >= cols) return;
      const total = sum + (grid[r]?.[c] ?? 0);
      if (r === rows - 1) {
        best = Math.min(best, total);
        return;
      }
      for (const d of [-1, 0, 1]) fall(r + 1, c + d, total);
    };
    for (let c = 0; c < cols; c++) fall(0, c, 0);
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a matrix of whole numbers, a falling path starts on any cell of the top row and, at each step, moves to the cell directly below, below-left or below-right in the next row, until it reaches the bottom row. Return the smallest possible sum of the values along a falling path.',
    inputFormat: 'The matrix, one row per line, numbers separated by spaces or commas. Up to 4 rows and 4 columns, values from −99 to 99.',
    outputFormat: 'One whole number: the smallest sum of any falling path (it can be negative).',
    intuition: 'The cheapest path that ends on a cell must come through the cheapest of the three cells above it. So every row\'s best costs follow from the row above.',
    bruteForce: 'From every bottom cell, recurse upwards trying all three cells above: up to n · 3^(m − 1) calls.',
    optimal: 'Fill best costs row by row keeping only the previous row: cur[c] = grid[r][c] + min(prev[c − 1], prev[c], prev[c + 1]). O(m · n) time, O(n) memory.',
    edgeCases: ['A single row: the answer is its smallest value.', 'A single column: the only path goes straight down.', 'Negative values: the answer can be below 0, so 0 cannot mean "unknown" in a memo.', 'The first and last columns have only two cells above them.'],
    mistakes: ['Reading prev[c − 1] at column 0 or prev[c + 1] at the last column, which gives undefined and NaN.', 'Updating the same row in place, so up-left is already overwritten when it is needed.', 'Returning the last cell of the bottom row instead of the minimum across it.'],
    hints: ['Which cells can a falling path have been on just before it reached (r, c)?', 'Does row r need anything older than row r − 1?', 'The path may end in any column: how do you pick the answer at the end?'],
    interview: 'State the recurrence with Infinity for missing neighbours, then show why two rows are enough. Mention that the variable-start, variable-end shape means a min over the last row.',
  },
  examples: [
    { name: 'Mixed signs, 3 × 3', raw: { grid: '4 -2 7\n3 5 -1\n-6 8 2' }, why: 'The cheapest path (−2, 3, −6) zig-zags; edges use Infinity. Answer −5.' },
    { name: 'Single row', raw: { grid: '5 -3 9' }, why: 'No moves at all: the smallest top value, −3.' },
    { name: 'Single column', raw: { grid: '2\n-1\n3\n0' }, why: 'Only straight down is possible: 2 − 1 + 3 + 0 = 4.' },
    { name: 'One cell', raw: { grid: '-7' }, why: 'The smallest case: the path is that cell.' },
    { name: 'Largest 4 × 4', raw: { grid: '7 1 -4 6\n-3 8 5 0\n4 -2 6 -7\n0 5 3 -8' }, why: 'The most work for the plain recursion; the memo removes the repeats.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, 4);
    const cols = randInt(rand, 1, 4);
    return { grid: randomGrid(rand, rows, cols, rand() < 0.3 ? 0 : -99, 99) };
  },
};

// ───────────────────────────── 434 Triangle ─────────────────────────────

interface Tri {
  readonly triangle: number[][];
}

/** Rows of whole numbers where row i (from 0) holds exactly i + 1 numbers. */
function triangleRows(raw: string | undefined, field: string, maxR: number, lo: number, hi: number): Parsed<number[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err(field, 'Enter the triangle, one row per line: 1 number, then 2, then 3, …');
  if (lines.length > maxR) return err(field, `${S(lines.length)} rows is over the limit of ${S(maxR)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !INT.test(p));
    if (bad !== undefined) return err(field, `Row ${S(i + 1)}: "${bad}" is not a whole number.`);
    if (parts.length !== i + 1) return err(field, `Row ${S(i + 1)} should have ${S(i + 1)} number(s), not ${S(parts.length)}.`);
    const nums = parts.map(Number);
    const out = nums.find((v) => v < lo || v > hi);
    if (out !== undefined) return err(field, `Row ${S(i + 1)}: ${S(out)} is outside ${S(lo)} to ${S(hi)}.`);
    rows.push(nums);
  }
  return { ok: true, input: rows };
}

const triFields = {
  fields: [{ name: 'triangle', label: 'Triangle', hint: 'One row per line: 1 number, then 2, then 3, … Whole numbers from −99 to 99. Up to 6 rows.', multiline: true }],
  limits: '1 to 6 rows; row i holds i numbers, each from −99 to 99. (The original allows up to 200 rows and values from −10,000 to 10,000; Odyssey stops at 6 rows so the plain recursion, which makes 63 calls for 6 rows, stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Tri> {
    const g = triangleRows(raw['triangle'], 'triangle', 6, -99, 99);
    return g.ok ? { ok: true, input: { triangle: g.input } } : g;
  },
};

const triHeader = N(
  1,
  'Declares solve, which takes the triangle as a list of rows.',
  'The cheapest top-to-bottom path depends only on the values and where they sit.',
  'The input object is destructured so the rows can be used by the name triangle.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any minimum-cost DP over a layered structure.',
);

const triLast = N(2, 'Remembers the index of the bottom row.', 'The recursion stops there: a path on the bottom row cannot go further.', 'triangle.length − 1, because rows are numbered from 0.', 'Comparing r + 1 with triangle.length at every call works but reads worse.', 'Naming the boundary of a recursion once.');

/** The triangle padded to a square table; cells right of the diagonal are blank. */
const triCells = (tri: Grid, known: (r: number, c: number) => number | null): string[][] => {
  const size = tri.length;
  return tri.map((row, r) => Array.from({ length: size }, (_, c) => {
    if (c >= row.length) return '';
    const k = known(r, c);
    return k === null ? '' : S(k);
  }));
};
const triTone = (live: number | null) => (r: number, c: number, text: string): Tone =>
  c > r ? 'off' : text === '' ? 'muted' : live === null || r <= live + 1 ? 'done' : 'off';

const triBrute: Approach<Tri, number> = {
  key: 'brute',
  name: 'Plain recursion down from the top',
  idea: 'From cell (r, c) a path steps to (r + 1, c) or (r + 1, c + 1), so the cheapest path from (r, c) is its value plus the cheaper of the two paths below. Correct, but every call makes two more, so the calls double with each row (2^rows − 1 in all).',
  listing: `function solve({ triangle }) {
  const last = triangle.length - 1;
  const best = (r, c) => {
    if (r === last) {
      return triangle[r][c];
    }
    const down = best(r + 1, c);
    const diag = best(r + 1, c + 1);
    return triangle[r][c] + Math.min(down, diag);
  };
  return best(0, 0);
}`,
  syntaxLines: [6, 10, 12],
  notes: [
    triHeader,
    triLast,
    N(3, 'Defines best(r, c): the cheapest path from cell (r, c) down to the bottom row.', 'The answer is best(0, 0), and each cell\'s answer is defined through the two cells below it.', 'An arrow function that calls itself by name and reads triangle from the outer scope.', 'Recursing upwards from the bottom row also works, but then every bottom cell is a possible end.', 'Top-down recursion over a layered structure.'),
    N(4, 'Checks whether the cell is on the bottom row.', 'A path that has reached the bottom row is finished.', 'A strict comparison of r with the last row index.', 'Stopping one row lower with cost 0 works too but needs an imaginary row.', 'The base case of a recursion that walks to the last layer.'),
    N(5, 'Returns the bottom cell\'s own value.', 'From the bottom row the path costs only the cell it stands on.', 'Reads triangle[r][c] and returns it.', 'No other value fits a path with no moves left.', 'Base cases of a minimum-cost recursion.'),
    N(7, 'Finds the cheapest path if the next step goes straight down.', 'Straight down to (r + 1, c) is one of the only two moves allowed.', 'A recursive call for the cell below.', 'Writing both calls inside Math.min works too; two lines keep each move readable.', 'Splitting a path cost by the next move.'),
    N(8, 'Finds the cheapest path if the next step goes down and right.', 'Down-right to (r + 1, c + 1) is the other allowed move; the same cells are reached again by other routes.', 'A recursive call for the cell below and to the right.', 'Storing answers (the better approach) stops the repeated subtrees.', 'Splitting a path cost by the next move.'),
    N(9, 'Adds this cell\'s value to the cheaper of the two continuations.', 'Only the cheapest path is asked for, and this cell is on it either way.', 'Math.min of the two, plus triangle[r][c], returned to the caller.', 'Nothing simpler; this is the whole recurrence.', 'Choosing the best successor in path DP.'),
    N(11, 'Starts at the top cell and returns its cheapest path.', 'Every path starts at the single top cell, so that is the answer.', 'One call with (0, 0); the helper makes all the others.', 'Starting from the bottom needs a minimum over the whole last row.', 'Kicking off a top-down recursion from the fixed start.'),
  ],
  complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each call above the bottom row makes two more, so n rows give 2^n − 1 calls (63 for 6 rows); the stack is at most n deep.' },
  run({ triangle }, t) {
    const last = triangle.length - 1;
    const calls = new Calls();
    t.emit('last', 2, `The bottom row is row ${S(last)}.`, calls.pic(), [['last', last]]);
    t.emit('define', 3, 'Define best(r, c), the cheapest path from (r, c) to the bottom row.', calls.pic(), [['last', last]]);
    const go = (r: number, c: number): number => {
      calls.enter(`best(${S(r)},${S(c)})`);
      const v = at2(triangle, r, c);
      t.emit('call', 4, r === last ? `best(${S(r)}, ${S(c)}) is on the bottom row.` : `best(${S(r)}, ${S(c)}) on value ${S(v)}: not the bottom row yet.`, calls.pic(), [['r', r], ['c', c], ['calls', calls.size]]);
      if (r === last) {
        calls.settle(S(v));
        t.emit('base', 5, `best(${S(r)}, ${S(c)}) returns its own value ${S(v)}.`, calls.pic(), [['returns', v]]);
        calls.pop();
        return v;
      }
      const down = go(r + 1, c);
      t.emit('down', 7, `Straight down from (${S(r)}, ${S(c)}) costs ${S(down)} from there on.`, calls.pic(), [['down', down]]);
      const diag = go(r + 1, c + 1);
      t.emit('diag', 8, `Down-right from (${S(r)}, ${S(c)}) costs ${S(diag)} from there on.`, calls.pic(), [['down', down], ['diag', diag]]);
      const value = v + Math.min(down, diag);
      calls.settle(S(value));
      t.emit('add', 9, `best(${S(r)}, ${S(c)}) = ${S(v)} + min(${S(down)}, ${S(diag)}) = ${S(value)}.`, calls.pic(), [['returns', value]]);
      calls.pop();
      return value;
    };
    const out = go(0, 0);
    calls.finish(S(out));
    t.emit('answer', 11, `The cheapest path from the top costs ${S(out)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const triMemo: Approach<Tri, number> = {
  key: 'better',
  name: 'Recursion with a memo',
  idea: 'The same recursion, but each cell\'s cheapest path is stored the first time it is found. Values can be negative or 0, so null marks "unknown". Every cell is solved once: O(n²) work for n rows, plus the memo and the stack.',
  listing: `function solve({ triangle }) {
  const last = triangle.length - 1;
  const memo = triangle.map((row) => row.map(() => null));
  const best = (r, c) => {
    if (r === last) {
      return triangle[r][c];
    }
    if (memo[r][c] !== null) {
      return memo[r][c];
    }
    memo[r][c] = triangle[r][c] + Math.min(best(r + 1, c), best(r + 1, c + 1));
    return memo[r][c];
  };
  return best(0, 0);
}`,
  syntaxLines: [7, 10, 13, 15],
  notes: [
    triHeader,
    triLast,
    N(3, 'Creates the memo in the same triangular shape, every slot null.', 'Costs can be negative or 0, so no number is safe as an "unknown" marker.', 'triangle.map copies the shape row by row with null in every slot.', 'A Map keyed by "r,c" works too; the same shape is easier to picture.', 'Memoisation when every number is a possible answer.'),
    N(4, 'Defines best(r, c), the cheapest path from (r, c) to the bottom.', 'The same recursion as the brute force, now able to use the shared memo.', 'An arrow function that calls itself by name and reads triangle and memo from outside.', 'Passing the memo along as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    N(5, 'Checks whether the cell is on the bottom row.', 'Bottom cells are their own answers and need no memo entry.', 'A strict comparison of r with the last row index.', 'Copying the bottom row into the memo first would fold this into the look-up.', 'Base cases before a cache look-up.'),
    N(6, 'Returns the bottom cell\'s value.', 'No moves are left from the bottom row.', 'Reads triangle[r][c] and returns it.', 'No other value fits.', 'Base cases of a minimum-cost recursion.'),
    N(8, 'Checks whether this cell\'s answer is already in the memo.', 'Most cells are reached by two different routes; the second visit can be answered at once.', 'Anything other than null is a stored answer, including 0 and negatives.', 'A truthiness test would be a bug: a stored 0 would look unknown.', 'Cache look-ups before doing work.'),
    N(9, 'Returns the stored answer.', 'This is the saving: a repeat costs one look-up instead of a whole subtree.', 'Reads memo[r][c] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    N(11, 'Works out the cheapest path from (r, c) and stores it.', 'This cell\'s value plus the cheaper of straight down and down-right, exactly as before.', 'Two recursive calls, Math.min, an addition, then a write into memo[r][c].', 'Filling the rows from the bottom up (the optimal approach) needs no recursion at all.', 'Top-down dynamic programming.'),
    N(12, 'Returns the answer just stored.', 'The caller compares it with its other option.', 'Reads memo[r][c] back and returns it.', 'Returning the sum directly works the same; reading the slot shows it was stored.', 'The end of a memoised call.'),
    N(14, 'Starts at the top cell and returns its cheapest path.', 'Every path starts at the single top cell.', 'One call with (0, 0); the helper fills the memo as it goes.', 'Nothing else is needed to start.', 'Kicking off a memoised recursion.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'There are n(n + 1)/2 cells, each computed once with two look-ups; the memo holds one slot per cell and the stack is at most n deep.' },
  run({ triangle }, t) {
    const last = triangle.length - 1;
    const memo: (number | null)[][] = triangle.map((row) => row.map(() => null));
    const view = (cur: Pos | null, deps: Pos[] = []) =>
      pic(triCells(triangle, (r, c) => (r === last ? at2(triangle, r, c) : (memo[r]?.[c] ?? null))), { cur, deps, depsLabel: 'cells below it, read to compute it', tone: triTone(null) });
    t.emit('last', 2, `The bottom row is row ${S(last)}; its values are shown as the base answers.`, view(null), [['last', last]]);
    t.emit('memo', 3, 'The memo starts with null in every slot above the bottom row.', view(null), [['memo', 'all null']]);
    t.emit('define', 4, 'Define best(r, c), which reads and fills the memo.', view(null), [['last', last]]);
    const go = (r: number, c: number): number => {
      const v = at2(triangle, r, c);
      t.emit('bottom?', 5, r === last ? `(${S(r)}, ${S(c)}) is on the bottom row.` : `(${S(r)}, ${S(c)}) is above the bottom row.`, view([r, c]), [['r', r], ['c', c]]);
      if (r === last) {
        t.emit('base', 6, `best(${S(r)}, ${S(c)}) returns its value ${S(v)}.`, view([r, c]), [['returns', v]]);
        return v;
      }
      const known = memo[r]?.[c] ?? null;
      t.emit('memo?', 8, known !== null ? `The memo already holds ${S(known)} for (${S(r)}, ${S(c)}).` : `The memo has nothing for (${S(r)}, ${S(c)}) yet.`, view([r, c]), [['memo[r][c]', known === null ? 'null' : known]]);
      if (known !== null) {
        t.emit('hit', 9, `Return the stored ${S(known)} without any new calls.`, view([r, c]), [['returns', known]]);
        return known;
      }
      const down = go(r + 1, c);
      const diag = go(r + 1, c + 1);
      const value = v + Math.min(down, diag);
      const row = memo[r];
      if (row !== undefined) row[c] = value;
      t.emit('store', 11, `memo[${S(r)}][${S(c)}] = ${S(v)} + min(${S(down)}, ${S(diag)}) = ${S(value)}.`, view([r, c], [[r + 1, c], [r + 1, c + 1]]), [['memo[r][c]', value]]);
      t.emit('return', 12, `best(${S(r)}, ${S(c)}) returns ${S(value)}.`, view([r, c]), [['returns', value]]);
      return value;
    };
    const out = go(0, 0);
    t.emit('answer', 14, `The cheapest path from the top costs ${S(out)}.`, view(null), [['answer', out]]);
    return out;
  },
};

export const triangleMinPath: AlgorithmDef<Tri, number> = {
  id: 'triangle-min-path',
  title: 'Triangle: cheapest path from top to bottom',
  source: credit(249, 'Triangle', 434, 'triangle'),
  family: 'dp',
  catalogueIds: ['t0249'],
  ...triFields,
  optimalName: 'Bottom-up from the last row, one array',
  approaches: [triBrute, triMemo],
  listing: `function solve({ triangle }) {
  const row = [...triangle[triangle.length - 1]];
  for (let r = triangle.length - 2; r >= 0; r--) {
    for (let c = 0; c <= r; c++) {
      row[c] = triangle[r][c] + Math.min(row[c], row[c + 1]);
    }
  }
  return row[0];
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    triHeader,
    N(2, 'Starts the answer row as a copy of the bottom row.', 'From a bottom cell the cheapest path is just that cell, so the bottom row is its own answer row.', 'The spread copies it, so the input triangle is never changed.', 'Writing answers into the triangle itself saves the copy but destroys the input.', 'Seeding a bottom-up DP with its base layer.'),
    N(3, 'Moves up one row at a time, from the second-to-last row to the top.', 'Each row\'s answers depend only on the row below, which the array holds.', 'A counting loop running downwards; for a one-row triangle it does not run.', 'Going top-down instead would need a minimum over the whole last row at the end.', 'Bottom-up DP over the layers of a structure.'),
    N(4, 'Walks across row r, which has r + 1 cells.', 'Every cell of the row needs its own cheapest path.', 'A counting loop from 0 up to and including r.', 'Right to left also works here; left to right is the natural reading order.', 'Filling one DP row from the row below.'),
    N(5, 'Sets row[c] to this cell\'s value plus the cheaper of the two cells below.', 'Before the write row[c] and row[c + 1] still hold the row below; column c + 1 is not updated until later.', 'Math.min of the two, plus triangle[r][c], written back into row[c].', 'A separate array per row is clearer but uses more memory.', 'In-place rolling arrays when a cell reads only itself and its right neighbour.'),
    N(8, 'Returns row[0], the cheapest path from the top cell.', 'After the top row is processed, slot 0 describes the single top cell.', 'Reads row[0] and returns it.', 'Nothing else is needed; the top cell is the only start.', 'Reading the answer out of the final DP row.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'The two loops visit each of the n(n + 1)/2 cells once; only one array as long as the bottom row is kept.' },
  run({ triangle }, t) {
    const n = triangle.length;
    const seen: (number | null)[][] = triangle.map((row) => row.map(() => null));
    seen[n - 1] = [...(triangle[n - 1] ?? [])];
    let live: number | null = null;
    const view = (cur: Pos | null, deps: Pos[] = []) => pic(triCells(triangle, (r, c) => seen[r]?.[c] ?? null), { cur, deps, depsLabel: 'cells below it, read to compute it', tone: triTone(live) });
    const row = [...(triangle[n - 1] ?? [])];
    t.emit('seed', 2, `row = [${row.join(', ')}]: from the bottom row a path costs just its own cell.`, view(null), [['row', `[${row.join(', ')}]`]]);
    for (let r = n - 2; r >= 0; r--) {
      live = r;
      t.emit('row', 3, `Row ${S(r)}: the array still holds the answers for row ${S(r + 1)}.`, view(null), [['r', r], ['row', `[${row.join(', ')}]`]]);
      for (let c = 0; c <= r; c++) {
        t.emit('col', 4, `Cell (${S(r)}, ${S(c)}), value ${S(at2(triangle, r, c))}.`, view([r, c]), [['r', r], ['c', c]]);
        const down = row[c] ?? 0;
        const diag = row[c + 1] ?? 0;
        const v = at2(triangle, r, c);
        row[c] = v + Math.min(down, diag);
        const out = seen[r];
        if (out !== undefined) out[c] = row[c] ?? 0;
        t.emit('cell', 5, `row[${S(c)}] = ${S(v)} + min(${S(down)}, ${S(diag)}) = ${S(row[c] ?? 0)}.`, view([r, c], [[r + 1, c], [r + 1, c + 1]]), [['row', `[${row.join(', ')}]`]]);
      }
    }
    const answer = row[0] ?? 0;
    t.emit('answer', 8, `row[0] = ${S(answer)} is the cheapest path from the top.`, view([0, 0]), [['answer', answer]]);
    return answer;
  },
  oracle: ({ triangle }) => {
    let best = Infinity;
    const walk = (r: number, c: number, sum: number): void => {
      const total = sum + (triangle[r]?.[c] ?? 0);
      if (r === triangle.length - 1) {
        best = Math.min(best, total);
        return;
      }
      walk(r + 1, c, total);
      walk(r + 1, c + 1, total);
    };
    walk(0, 0, 0);
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A triangle of whole numbers has one number in its first row, two in the second, and so on. A path starts at the top and, from position c in one row, steps to position c or c + 1 in the row below, until it reaches the bottom row. Return the smallest possible sum along such a path.',
    inputFormat: 'The triangle, one row per line, numbers separated by spaces or commas: 1 number, then 2, then 3, … Up to 6 rows, values from −99 to 99.',
    outputFormat: 'One whole number: the smallest path sum from the top to the bottom row (it can be negative).',
    intuition: 'The cheapest path from any cell is its value plus the cheaper of the paths from the two cells below it. Working from the bottom row upwards, every answer is ready when it is needed and the top cell holds the result.',
    bruteForce: 'Recurse from the top trying both moves at every row: 2^n − 1 calls for n rows.',
    optimal: 'Start from a copy of the bottom row and fold each row upwards: row[c] = value + min(row[c], row[c + 1]). O(n²) time, O(n) memory.',
    edgeCases: ['A single row: the answer is its only number.', 'Negative values: the answer can be below 0, so 0 cannot mean "unknown" in a memo.', 'Equal choices below a cell: either one gives the same total.'],
    mistakes: ['Taking the smallest number in each row greedily, which may pick cells that are not adjacent.', 'Going top-down and returning the last cell of the bottom row instead of the minimum across it.', 'Looping right to left in the one-array update, which overwrites row[c + 1] before row[c] reads it.'],
    hints: ['From cell (r, c), which two cells can the path move to?', 'If you knew the cheapest path from every cell in the row below, how would you get row r?', 'Why does starting at the bottom make the final answer a single cell?'],
    interview: 'Explain why bottom-up gives one start (the top) instead of many ends, and show the one-array update that reads row[c] and row[c + 1] before they change.',
  },
  examples: [
    { name: 'Four rows', raw: { triangle: '3\n6 -2\n1 4 5\n-3 7 2 8' }, why: 'Two different routes tie at 4 below the top; the answer is 7.' },
    { name: 'Single number', raw: { triangle: '-5' }, why: 'The smallest case: the top is the bottom.' },
    { name: 'All negative', raw: { triangle: '-1\n-2 -3\n-4 -5 -6' }, why: 'Sums go below zero; the most negative route wins.' },
    { name: 'Largest', raw: { triangle: '2\n5 -1\n0 3 6\n-4 8 1 -2\n7 -6 2 9 0\n1 4 -3 5 -8 6' }, why: 'Six rows: 63 calls for the plain recursion, 21 cells for the table.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const lo = rand() < 0.3 ? 0 : -99;
    return { triangle: Array.from({ length: n }, (_, i) => Array.from({ length: i + 1 }, () => randInt(rand, lo, 99)).join(' ')).join('\n') };
  },
};

// ───────────────────────────── 435 Cherry pickup II ─────────────────────────────

const cherryFields = {
  fields: [{ name: 'grid', label: 'Cherries per cell', hint: 'Whole numbers from 0 to 99, one row per line, spaces or commas between. 2 or 3 rows and 2 to 4 columns.', multiline: true }],
  limits: '2 or 3 rows and 2 to 4 columns, each cell from 0 to 99 cherries. (The original allows up to 70 × 70 and up to 1,000 cherries per cell; Odyssey stops at 3 × 4 because every plain call branches nine ways, and a 3 × 4 grid already makes 46 calls.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Matrix> {
    const g = numGrid(raw['grid'], 'grid', { minR: 2, maxR: 3, minC: 2, maxC: 4, lo: 0, hi: 99 });
    return g.ok ? { ok: true, input: { grid: g.input } } : g;
  },
};

const cherryHeader = N(
  1,
  'Declares solve, which takes the grid of cherry counts.',
  'The most cherries the two robots can gather depends only on the counts and their positions.',
  'The input object is destructured so the grid can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Multi-agent DP where several walkers move in lock step.',
);

const cherryCols = N(2, 'Reads the number of columns from the first row.', 'Both robots must stay inside the columns, and robot B starts in the last one.', 'grid[0].length; every row has the same width.', 'Reading grid[r].length at every use works too but repeats the lookup.', 'Bounds for sideways moves in grid DP.');

const cherryHere = (line: number) => N(line, 'Counts the cherries the two robots pick up on this row.', 'If both stand on the same cell its cherries can only be taken once.', 'A conditional expression: one cell\'s count if a === b, otherwise both counts added.', 'Adding both and subtracting one when they match is the same in two steps.', 'Avoiding double counting when two walkers meet.');
const cherryDa = (line: number) => N(line, 'Tries robot A\'s three moves: down-left, straight down, down-right.', 'Each robot independently picks one of three columns in the next row.', 'da runs over −1, 0 and +1, the change in robot A\'s column.', 'Listing the nine moves in an array of pairs works too but is longer to read.', 'Enumerating small move sets in grid DP.');
const cherryDb = (line: number) => N(line, 'Tries robot B\'s three moves for each move of robot A.', 'The robots move at the same time, so every pairing of moves (9 in all) is a different next state.', 'db runs over −1, 0 and +1, nested inside the loop over da.', 'Nothing simpler covers all nine pairings.', 'Product of move sets when agents move together.');

const cherryBrute: Approach<Matrix, number> = {
  key: 'brute',
  name: 'Plain recursion over both robots together',
  idea: 'Move both robots down one row at a time. From row r with the robots in columns a and b, the best total is the cherries here plus the best of the nine ways the pair can move to row r + 1. Correct, but each call makes nine more, so the calls explode with the number of rows.',
  listing: `function solve({ grid }) {
  const cols = grid[0].length;
  const pick = (r, a, b) => {
    if (a < 0 || a >= cols || b < 0 || b >= cols) {
      return -Infinity;
    }
    const here = a === b ? grid[r][a] : grid[r][a] + grid[r][b];
    if (r === grid.length - 1) {
      return here;
    }
    let most = -Infinity;
    for (let da = -1; da <= 1; da++) {
      for (let db = -1; db <= 1; db++) {
        most = Math.max(most, pick(r + 1, a + da, b + db));
      }
    }
    return here + most;
  };
  return pick(0, 0, cols - 1);
}`,
  syntaxLines: [6, 10, 15, 16, 18, 20],
  notes: [
    cherryHeader,
    cherryCols,
    N(3, 'Defines pick(r, a, b): the most cherries collectable from row r down, with robot A in column a and robot B in column b.', 'The two robots move in step, so one row number and two columns describe everything that matters.', 'An arrow function that calls itself by name and reads grid from the outer scope.', 'Treating each robot separately fails: their choices interact when they meet.', 'DP whose state is the positions of several walkers.'),
    N(4, 'Checks whether either robot has stepped off the side of the grid.', 'Moves off the edge are not allowed, so such a state must never be chosen.', 'Four comparisons, two per robot.', 'Checking before each of the nine calls would repeat this nine times.', 'Guard clauses for borders in grid recursions.'),
    N(5, 'Returns −Infinity for an impossible state.', '−Infinity loses every Math.max, so the move is never picked.', 'An early return that ends this call at once.', 'Returning −1 only works if every caller checks for it.', 'Using −Infinity as "this option is not available" in a maximum.'),
    cherryHere(7),
    N(8, 'Checks whether the robots are on the bottom row.', 'The walk ends there, so nothing more can be collected.', 'A strict comparison of r with the last row index.', 'Stopping one row lower with value 0 works too but needs a fake row.', 'The base case of a recursion that walks to the last row.'),
    N(9, 'Returns the cherries on the bottom row.', 'With no rows left, this row\'s haul is the whole remaining total.', 'A plain return of here.', 'No other value fits the last row.', 'Base cases of a maximum-gain recursion.'),
    N(11, 'Starts the best continuation at −Infinity.', 'Any real move pair will beat it, so the first one always replaces it.', 'A let, because the loops below raise it.', 'Starting at 0 would let an all-impossible state look possible.', 'Initialising a running maximum.'),
    cherryDa(12),
    cherryDb(13),
    N(14, 'Keeps the best total over the nine next states.', 'Only the largest haul is asked for.', 'A recursive call for row r + 1 with the new columns, then Math.max with the best so far.', 'Storing answers (the better approach) stops the same states being solved again.', 'Choosing the best successor in path DP.'),
    N(17, 'Returns this row\'s cherries plus the best continuation.', 'The total from row r is what is taken here plus the most that can follow.', 'here + most, returned to the caller.', 'Nothing simpler; each row is counted exactly once.', 'Building a total from its first step.'),
    N(19, 'Starts the robots in the top corners and returns the most cherries.', 'Robot A begins in column 0 and robot B in the last column of row 0.', 'One call with (0, 0, cols − 1); the helper makes all the others.', 'Nothing else is needed to start.', 'Kicking off a top-down recursion from the fixed start.'),
  ],
  complexity: { time: 'O(9^m)', space: 'O(m)', reason: 'Each call above the bottom row makes nine more, so m rows give up to 9^(m − 1) calls at the bottom level (46 calls in all on a 3 × 4 grid); the stack is at most m deep.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const calls = new Calls();
    t.emit('cols', 2, `The grid has ${S(cols)} columns; robot B starts in column ${S(cols - 1)}.`, calls.pic(), [['rows', rows], ['cols', cols]]);
    t.emit('define', 3, 'Define pick(r, a, b), the most cherries from row r down with the robots in columns a and b.', calls.pic(), [['cols', cols]]);
    const go = (r: number, a: number, b: number): number => {
      calls.enter(`pick(${S(r)},${S(a)},${S(b)})`);
      const off = a < 0 || a >= cols || b < 0 || b >= cols;
      t.emit('call', 4, off ? `pick(${S(r)}, ${S(a)}, ${S(b)}): a robot has left the grid.` : `pick(${S(r)}, ${S(a)}, ${S(b)}): both robots are inside the grid.`, calls.pic(), [['r', r], ['a', a], ['b', b], ['calls', calls.size]]);
      if (off) {
        calls.settle('−∞');
        t.emit('off', 5, `pick(${S(r)}, ${S(a)}, ${S(b)}) returns −Infinity, so this move is never chosen.`, calls.pic(), [['returns', '-Infinity']]);
        calls.pop();
        return -Infinity;
      }
      const here = a === b ? at2(grid, r, a) : at2(grid, r, a) + at2(grid, r, b);
      t.emit('here', 7, a === b ? `Both robots share cell (${S(r)}, ${S(a)}): its ${S(here)} cherries count once.` : `Robot A takes ${S(at2(grid, r, a))} and robot B takes ${S(at2(grid, r, b))}: here = ${S(here)}.`, calls.pic(), [['here', here]]);
      t.emit('last?', 8, r === rows - 1 ? `Row ${S(r)} is the bottom row: the walk ends here.` : `Row ${S(r)} is not the bottom row: try the nine moves.`, calls.pic(), [['r', r]]);
      if (r === rows - 1) {
        calls.settle(S(here));
        t.emit('base', 9, `pick(${S(r)}, ${S(a)}, ${S(b)}) returns ${S(here)}.`, calls.pic(), [['returns', here]]);
        calls.pop();
        return here;
      }
      let most = -Infinity;
      t.emit('most', 11, 'most = −Infinity until some move pair has been tried.', calls.pic(), [['most', '-Infinity']]);
      for (let da = -1; da <= 1; da++) {
        t.emit('da', 12, `Robot A moves to column ${S(a + da)}.`, calls.pic(), [['da', da]]);
        t.emit('db', 13, `Robot B tries columns ${S(b - 1)}, ${S(b)} and ${S(b + 1)} with it.`, calls.pic(), [['da', da]]);
        for (let db = -1; db <= 1; db++) {
          const v = go(r + 1, a + da, b + db);
          const before = most;
          most = Math.max(most, v);
          t.emit('max', 14, `Moving to (${S(a + da)}, ${S(b + db)}) gives ${fmt(v)}; best so far max(${fmt(before)}, ${fmt(v)}) = ${fmt(most)}.`, calls.pic(), [['most', most === -Infinity ? '-Infinity' : most]]);
        }
      }
      calls.settle(S(here + most));
      t.emit('return', 17, `pick(${S(r)}, ${S(a)}, ${S(b)}) = ${S(here)} + ${S(most)} = ${S(here + most)}.`, calls.pic(), [['returns', here + most]]);
      calls.pop();
      return here + most;
    };
    const out = go(0, 0, cols - 1);
    calls.finish(S(out));
    t.emit('answer', 19, `The robots can collect ${S(out)} cherries, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const cherryMemo: Approach<Matrix, number> = {
  key: 'better',
  name: 'Recursion with a three-dimensional memo',
  idea: 'The same recursion, but the answer for each state (row, column of A, column of B) is stored the first time it is found. There are only m · n² states, each trying nine moves, so the work drops to O(9 · m · n²), at the cost of a memo of that size.',
  listing: `function solve({ grid }) {
  const cols = grid[0].length;
  const memo = grid.map(() => Array.from({ length: cols }, () => new Array(cols).fill(-1)));
  const pick = (r, a, b) => {
    if (a < 0 || a >= cols || b < 0 || b >= cols) {
      return -Infinity;
    }
    if (memo[r][a][b] !== -1) {
      return memo[r][a][b];
    }
    const here = a === b ? grid[r][a] : grid[r][a] + grid[r][b];
    if (r === grid.length - 1) {
      return (memo[r][a][b] = here);
    }
    let most = -Infinity;
    for (let da = -1; da <= 1; da++) {
      for (let db = -1; db <= 1; db++) {
        most = Math.max(most, pick(r + 1, a + da, b + db));
      }
    }
    memo[r][a][b] = here + most;
    return memo[r][a][b];
  };
  return pick(0, 0, cols - 1);
}`,
  syntaxLines: [7, 10, 14, 19, 20, 23, 25],
  notes: [
    cherryHeader,
    cherryCols,
    N(3, 'Creates the memo: for every row, a cols × cols table, all −1 to mean "not worked out yet".', 'Cherry counts are never negative, so −1 can never be a real answer.', 'grid.map makes one table per row; Array.from builds cols fresh rows of cols slots.', 'A Map keyed by "r,a,b" works too but is slower to read.', 'Memoisation over a three-part state.'),
    N(4, 'Defines pick(r, a, b), the most cherries from row r down with the robots at a and b.', 'The same recursion as the brute force, now able to use the shared memo.', 'An arrow function that calls itself by name and reads grid and memo from outside.', 'Passing the memo along as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    N(5, 'Checks whether either robot has stepped off the grid.', 'Such a state is impossible and has no memo slot.', 'Four comparisons, two per robot, before any memo access.', 'Padding the memo with extra columns would remove the test but waste space.', 'Guard clauses before indexing a table.'),
    N(6, 'Returns −Infinity for an impossible state.', '−Infinity loses every Math.max, so it is never chosen.', 'An early return that ends this call at once.', 'A huge negative sentinel works too but is less clear.', 'Using −Infinity as "not available" in a maximum.'),
    N(8, 'Checks whether this state\'s answer is already in the memo.', 'Many different move sequences lead to the same pair of columns on the same row.', 'Anything other than −1 is a stored answer, including 0.', 'Testing > 0 would be a bug: a stored 0 would look unknown and be recomputed.', 'Cache look-ups before doing work.'),
    N(9, 'Returns the stored answer.', 'This is the saving: a repeated state costs one look-up instead of a whole subtree.', 'Reads memo[r][a][b] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    cherryHere(11),
    N(12, 'Checks whether the robots are on the bottom row.', 'The walk ends there, so nothing below needs to be tried.', 'A strict comparison of r with the last row index.', 'Seeding the whole bottom layer first would remove this test.', 'The base case of a recursion that walks to the last row.'),
    N(13, 'Stores the bottom-row haul in the memo and returns it.', 'With no rows left, the haul on this row is all that remains; storing it lets the next pair that lands on the same two cells skip the work.', 'The assignment inside the brackets writes memo[r][a][b] and also gives back the value that is returned.', 'Leaving bottom-row states out of the memo also works, since they are cheap to recompute.', 'Base cases that are cached like any other state.'),
    N(15, 'Starts the best continuation at −Infinity.', 'Any real move pair will beat it.', 'A let, because the loops below raise it.', 'Starting at 0 would let an impossible state look possible.', 'Initialising a running maximum.'),
    cherryDa(16),
    cherryDb(17),
    N(18, 'Keeps the best total over the nine next states.', 'Only the largest haul is asked for; repeated states are now answered from the memo.', 'A recursive call for row r + 1, then Math.max with the best so far.', 'Filling the layers bottom-up (the optimal approach) needs no recursion at all.', 'Choosing the best successor in path DP.'),
    N(21, 'Stores this row\'s cherries plus the best continuation.', 'Later visits to the same state get it for free.', 'here + most written into memo[r][a][b].', 'Nothing simpler; storing is what makes the method fast.', 'Top-down dynamic programming.'),
    N(22, 'Returns the answer just stored.', 'The caller compares it with its other eight options.', 'Reads memo[r][a][b] back and returns it.', 'Returning here + most directly works the same.', 'The end of a memoised call.'),
    N(24, 'Starts the robots in the top corners and returns the most cherries.', 'Robot A begins in column 0 and robot B in the last column.', 'One call with (0, 0, cols − 1); the helper fills the memo as it goes.', 'Nothing else is needed to start.', 'Kicking off a memoised recursion.'),
  ],
  complexity: { time: 'O(9 · m · n²)', space: 'O(m · n²)', reason: 'There are m · n² states, each solved once with nine look-ups; the memo holds one number per state and the stack is at most m deep.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const memo = grid.map(() => Array.from({ length: cols }, () => new Array<number>(cols).fill(-1)));
    const labels = { rowLabels: Array.from({ length: cols }, (_, a) => `A at ${S(a)}`), colLabels: Array.from({ length: cols }, (_, b) => `B at ${S(b)}`) };
    const view = (r: number, cur: Pos | null) => {
      const layer = memo[Math.min(Math.max(r, 0), rows - 1)] ?? [];
      return pic(layer.map((line) => line.map((v) => (v === -1 ? '' : S(v)))), { cur, ...labels, depsLabel: 'states already solved on this row' });
    };
    t.emit('cols', 2, `The grid has ${S(cols)} columns; robot B starts in column ${S(cols - 1)}.`, view(0, null), [['rows', rows], ['cols', cols]]);
    t.emit('memo', 3, `The memo holds a ${S(cols)} × ${S(cols)} table for each of the ${S(rows)} rows, all −1. The picture shows the table of the row being worked on.`, view(0, null), [['memo', 'all −1']]);
    t.emit('define', 4, 'Define pick(r, a, b), which reads and fills the memo.', view(0, null), [['cols', cols]]);
    const go = (r: number, a: number, b: number): number => {
      const off = a < 0 || a >= cols || b < 0 || b >= cols;
      const here: Pos | null = off ? null : [a, b];
      t.emit('off?', 5, off ? `pick(${S(r)}, ${S(a)}, ${S(b)}): a robot has left the grid.` : `pick(${S(r)}, ${S(a)}, ${S(b)}): both robots are inside.`, view(r, here), [['r', r], ['a', a], ['b', b]]);
      if (off) {
        t.emit('off', 6, 'Return −Infinity: this move pair is impossible.', view(r, here), [['returns', '-Infinity']]);
        return -Infinity;
      }
      const known = memo[r]?.[a]?.[b] ?? -1;
      t.emit('memo?', 8, known !== -1 ? `Row ${S(r)}'s table already holds ${S(known)} for A at ${S(a)}, B at ${S(b)}.` : `Row ${S(r)}'s table has nothing for A at ${S(a)}, B at ${S(b)} yet.`, view(r, here), [['memo[r][a][b]', known]]);
      if (known !== -1) {
        t.emit('hit', 9, `Return the stored ${S(known)} without any new calls.`, view(r, here), [['returns', known]]);
        return known;
      }
      const got = a === b ? at2(grid, r, a) : at2(grid, r, a) + at2(grid, r, b);
      t.emit('here', 11, a === b ? `Both robots share cell (${S(r)}, ${S(a)}): ${S(got)} cherries, counted once.` : `Robot A takes ${S(at2(grid, r, a))} and robot B takes ${S(at2(grid, r, b))}: here = ${S(got)}.`, view(r, here), [['here', got]]);
      t.emit('last?', 12, r === rows - 1 ? `Row ${S(r)} is the bottom row.` : `Row ${S(r)} is not the bottom row: try the nine moves.`, view(r, here), [['r', r]]);
      if (r === rows - 1) {
        const slot0 = memo[r]?.[a];
        if (slot0 !== undefined) slot0[b] = got;
        t.emit('base', 13, `Store memo[${S(r)}][${S(a)}][${S(b)}] = ${S(got)} and return it: the bottom row has nothing below.`, view(r, here), [['returns', got]]);
        return got;
      }
      let most = -Infinity;
      t.emit('most', 15, 'most = −Infinity until some move pair has been tried.', view(r, here), [['most', '-Infinity']]);
      for (let da = -1; da <= 1; da++) {
        t.emit('da', 16, `Robot A moves to column ${S(a + da)}.`, view(r, here), [['da', da]]);
        t.emit('db', 17, `Robot B tries columns ${S(b - 1)}, ${S(b)} and ${S(b + 1)} with it.`, view(r, here), [['da', da]]);
        for (let db = -1; db <= 1; db++) {
          const v = go(r + 1, a + da, b + db);
          most = Math.max(most, v);
          t.emit('max', 18, `Moving to (${S(a + da)}, ${S(b + db)}) gives ${fmt(v)}; best so far ${fmt(most)}.`, view(r, here), [['most', most === -Infinity ? '-Infinity' : most]]);
        }
      }
      const value = got + most;
      const slot = memo[r]?.[a];
      if (slot !== undefined) slot[b] = value;
      t.emit('store', 21, `memo[${S(r)}][${S(a)}][${S(b)}] = ${S(got)} + ${S(most)} = ${S(value)}.`, view(r, here), [['memo[r][a][b]', value]]);
      t.emit('return', 22, `pick(${S(r)}, ${S(a)}, ${S(b)}) returns ${S(value)}.`, view(r, here), [['returns', value]]);
      return value;
    };
    const out = go(0, 0, cols - 1);
    t.emit('answer', 24, `The robots can collect ${S(out)} cherries.`, view(0, [0, cols - 1]), [['answer', out]]);
    return out;
  },
};

export const cherryPickupII: AlgorithmDef<Matrix, number> = {
  id: 'cherry-pickup-ii',
  title: 'Cherry pickup II (two robots)',
  source: credit(356, 'Cherry pickup II', 435, 'cherry-pickup-ii'),
  family: 'dp',
  catalogueIds: ['t0356'],
  ...cherryFields,
  optimalName: 'Bottom-up, keeping one cols × cols layer',
  approaches: [cherryBrute, cherryMemo],
  listing: `function solve({ grid }) {
  const cols = grid[0].length;
  let below = null;
  for (let r = grid.length - 1; r >= 0; r--) {
    const layer = [];
    for (let a = 0; a < cols; a++) {
      layer.push([]);
      for (let b = 0; b < cols; b++) {
        let most = 0;
        if (below !== null) {
          most = -Infinity;
          for (let da = -1; da <= 1; da++) {
            for (let db = -1; db <= 1; db++) {
              most = Math.max(most, below[a + da]?.[b + db] ?? -Infinity);
            }
          }
        }
        const here = a === b ? grid[r][a] : grid[r][a] + grid[r][b];
        layer[a].push(here + most);
      }
    }
    below = layer;
  }
  return below[0][cols - 1];
}`,
  syntaxLines: [15, 16, 17, 20, 21, 23, 25],
  notes: [
    cherryHeader,
    cherryCols,
    N(3, 'Holds the finished layer for the row below; null before any row is done.', 'Row r\'s answers depend only on row r + 1\'s answers, so one layer is all that must be kept.', 'A let starting at null, replaced after every row.', 'A full m × n × n table works too but keeps layers that are never read again.', 'Space-saving DP that keeps only the layer it still needs.'),
    N(4, 'Works upwards from the bottom row to the top row.', 'The bottom row needs nothing below it, and every higher row needs the row under it.', 'A counting loop running downwards from the last row index to 0.', 'Recursion from the top (the brute and better approaches) reaches the same values.', 'Bottom-up DP over the layers of a state space.'),
    N(5, 'Starts a new, empty layer for row r.', 'Its slot [a][b] will hold the most cherries from row r down with the robots at a and b.', 'An empty array that gains one row per column of robot A.', 'Allocating a filled cols × cols table first works the same.', 'Building one DP layer at a time.'),
    N(6, 'Goes through every column robot A could stand in.', 'Every pair of positions on this row needs its own answer.', 'A counting loop over the columns.', 'Only pairs reachable from the start are ever used, but computing all is simpler and still fast.', 'Enumerating states in tabulation.'),
    N(7, 'Adds an empty row to the layer for robot A in column a.', 'The values for every column of robot B are pushed into it next.', 'layer.push([]) appends a fresh array.', 'Pre-sizing with new Array(cols) and indexing works the same.', 'Growing a 2-D table row by row.'),
    N(8, 'Goes through every column robot B could stand in.', 'The pair (a, b) is the state being filled.', 'A counting loop over the columns, nested inside a.', 'Nothing simpler covers all pairs.', 'Enumerating two-part states.'),
    N(9, 'Starts the best continuation at 0.', 'On the bottom row nothing follows, so the continuation really is 0.', 'A let, raised below when a lower layer exists.', 'Handling the bottom row in its own loop works too but repeats the code.', 'Base values folded into the main loop.'),
    N(10, 'Checks whether there is a row below to continue into.', 'Only the bottom row has no layer below it.', 'below is null exactly while the bottom row is being filled.', 'Testing r === last row works the same.', 'Separating the base layer from the rest.'),
    N(11, 'Resets the best continuation to −Infinity.', 'Some of the nine moves leave the grid; a real move must win over them.', 'A plain assignment before the nine tries.', 'Starting at 0 is wrong here: it would hide that all moves are impossible.', 'Initialising a running maximum.'),
    cherryDa(12),
    cherryDb(13),
    N(14, 'Keeps the best answer among the nine cells of the layer below.', 'The pair moves to (a + da, b + db) on the next row, whose best total is already in below.', 'Optional chaining returns undefined for a column off the grid, and ?? turns that into −Infinity.', 'An explicit bounds test with four comparisons does the same in more lines.', 'Reading neighbours safely at the edges of a table.'),
    cherryHere(18),
    N(19, 'Stores this row\'s cherries plus the best continuation.', 'That is the most the robots can collect from row r down when standing at a and b.', 'here + most pushed into robot A\'s row of the layer, in column order b.', 'Indexed assignment into a pre-sized table works the same.', 'Filling a DP table entry.'),
    N(22, 'Makes the finished layer the one below for the next row up.', 'Row r − 1 reads only row r\'s layer; older layers can be forgotten.', 'A plain assignment of the reference.', 'Keeping every layer works too but uses m times the memory.', 'Rolling layers in bottom-up DP.'),
    N(24, 'Returns the answer for the starting pair: A in column 0, B in the last column, on row 0.', 'After the top row, below holds row 0\'s layer, and the robots start in the two top corners.', 'Reads below[0][cols − 1] and returns it.', 'Nothing else is needed; the start is fixed.', 'Reading the answer for the start state out of a finished table.'),
  ],
  complexity: { time: 'O(9 · m · n²)', space: 'O(n²)', reason: 'The loops visit m · n² states with nine reads each; only the layer below and the layer being built, n² numbers each, are kept.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const view = (r: number, below: number[][] | null, layer: number[][], cur: Pos | null, deps: Pos[] = []) => {
      const top = layer.length;
      const now = Array.from({ length: cols }, (_, a) => Array.from({ length: cols }, (_, b) => {
        const v = layer[a]?.[b];
        return v === undefined ? '' : S(v);
      }));
      const cells = below === null ? now : [...below.map((line) => line.map(S)), ...now];
      const shift = below === null ? 0 : cols;
      const rowLabels = [
        ...(below === null ? [] : Array.from({ length: cols }, (_, a) => `row ${S(r + 1)}: A at ${S(a)}`)),
        ...Array.from({ length: cols }, (_, a) => `row ${S(r)}: A at ${S(a)}`),
      ];
      return pic(cells, {
        cur: cur === null ? null : [cur[0] + shift, cur[1]],
        deps: deps.filter(([a, b]) => a >= 0 && a < cols && b >= 0 && b < cols),
        depsLabel: 'states on the row below it can move to',
        rowLabels,
        colLabels: Array.from({ length: cols }, (_, b) => `B at ${S(b)}`),
        tone: (rr, _c, text) => (text === '' ? 'muted' : rr < shift ? 'off' : top > 0 ? 'done' : 'plain'),
      });
    };
    t.emit('cols', 2, `The grid has ${S(cols)} columns; robot B starts in column ${S(cols - 1)}.`, view(rows - 1, null, [], null), [['rows', rows], ['cols', cols]]);
    let below: number[][] | null = null;
    t.emit('below', 3, 'below = null: no row has been finished yet.', view(rows - 1, null, [], null), [['below', 'null']]);
    for (let r = rows - 1; r >= 0; r--) {
      t.emit('row', 4, below === null ? `Row ${S(r)} is the bottom row: nothing follows it.` : `Row ${S(r)}: every state reads row ${S(r + 1)}'s layer.`, view(r, below, [], null), [['r', r]]);
      const layer: number[][] = [];
      t.emit('layer', 5, `Start an empty ${S(cols)} × ${S(cols)} layer for row ${S(r)}.`, view(r, below, layer, null), [['r', r]]);
      for (let a = 0; a < cols; a++) {
        t.emit('a', 6, `Robot A in column ${S(a)} of row ${S(r)}.`, view(r, below, layer, null), [['a', a]]);
        const line: number[] = [];
        layer.push(line);
        t.emit('push', 7, `Add an empty row to the layer for A at ${S(a)}.`, view(r, below, layer, null), [['a', a]]);
        for (let b = 0; b < cols; b++) {
          t.emit('b', 8, `Robot B in column ${S(b)}: fill the state (A at ${S(a)}, B at ${S(b)}).`, view(r, below, layer, [a, b]), [['a', a], ['b', b]]);
          let most = 0;
          if (below === null) t.emit('most0', 9, 'most = 0: on the bottom row nothing follows.', view(r, below, layer, [a, b]), [['most', 0]]);
          t.emit('below?', 10, below === null ? 'No row below: the continuation stays 0.' : `Row ${S(r + 1)}'s layer exists: look at the nine moves.`, view(r, below, layer, [a, b]), [['below', below === null ? 'null' : 'layer']]);
          if (below !== null) {
            most = -Infinity;
            t.emit('reset', 11, 'most = −Infinity until a real move is found.', view(r, below, layer, [a, b]), [['most', '-Infinity']]);
            const reads: Pos[] = [];
            const seen: string[] = [];
            t.emit('da', 12, `Robot A tries columns ${S(a - 1)}, ${S(a)} and ${S(a + 1)} of row ${S(r + 1)}.`, view(r, below, layer, [a, b]), [['a', a]]);
            t.emit('db', 13, `For each of those, robot B tries columns ${S(b - 1)}, ${S(b)} and ${S(b + 1)}: nine pairs.`, view(r, below, layer, [a, b]), [['b', b]]);
            for (let da = -1; da <= 1; da++) {
              for (let db = -1; db <= 1; db++) {
                const v = below[a + da]?.[b + db] ?? -Infinity;
                most = Math.max(most, v);
                if (v !== -Infinity) {
                  reads.push([a + da, b + db]);
                  seen.push(S(v));
                }
              }
            }
            t.emit('max', 14, `The pairs inside the grid hold ${seen.join(', ')} on the row below (the rest are off the grid, −Infinity); the best is ${S(most)}.`, view(r, below, layer, [a, b], reads), [['most', most]]);
          }
          const here = a === b ? at2(grid, r, a) : at2(grid, r, a) + at2(grid, r, b);
          t.emit('here', 18, a === b ? `Both robots share cell (${S(r)}, ${S(a)}): ${S(here)} cherries, counted once.` : `Robot A takes ${S(at2(grid, r, a))} and robot B takes ${S(at2(grid, r, b))}: here = ${S(here)}.`, view(r, below, layer, [a, b]), [['here', here]]);
          line.push(here + most);
          t.emit('store', 19, `layer[${S(a)}][${S(b)}] = ${S(here)} + ${S(most)} = ${S(here + most)}.`, view(r, below, layer, [a, b]), [['value', here + most]]);
        }
      }
      below = layer;
      t.emit('shift', 22, `Row ${S(r)}'s layer is finished and becomes the layer below; older layers are forgotten.`, view(r, null, layer, null), [['r', r]]);
    }
    const answer = below?.[0]?.[cols - 1] ?? 0;
    t.emit('answer', 24, `With A starting at column 0 and B at column ${S(cols - 1)}, the robots collect ${S(answer)} cherries.`, view(0, null, below ?? [], [0, cols - 1]), [['answer', answer]]);
    return answer;
  },
  oracle: ({ grid }) => {
    const cols = grid[0]?.length ?? 0;
    let states = new Map<string, number>([[`0,${S(cols - 1)}`, cols === 1 ? (grid[0]?.[0] ?? 0) : (grid[0]?.[0] ?? 0) + (grid[0]?.[cols - 1] ?? 0)]]);
    for (let r = 1; r < grid.length; r++) {
      const next = new Map<string, number>();
      for (const [key, total] of states) {
        const [a, b] = key.split(',').map(Number) as [number, number];
        for (const na of [a - 1, a, a + 1]) {
          for (const nb of [b - 1, b, b + 1]) {
            if (na < 0 || nb < 0 || na >= cols || nb >= cols) continue;
            const gain = na === nb ? (grid[r]?.[na] ?? 0) : (grid[r]?.[na] ?? 0) + (grid[r]?.[nb] ?? 0);
            const k = `${S(na)},${S(nb)}`;
            next.set(k, Math.max(next.get(k) ?? -1, total + gain));
          }
        }
      }
      states = next;
    }
    return Math.max(...states.values());
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A grid holds a number of cherries in each cell. Two robots start on the top row, robot A in the leftmost cell and robot B in the rightmost cell. Together they move down one row at a time; at each step each robot goes to the cell below-left, directly below or below-right, staying inside the grid. A robot takes all cherries from every cell it stands on, but a cell both robots stand on at the same time is only emptied once. Return the most cherries the two robots can collect once both reach the bottom row.',
    inputFormat: 'The grid, one row per line, cherry counts separated by spaces or commas. 2 or 3 rows and 2 to 4 columns, counts from 0 to 99.',
    outputFormat: 'One whole number: the largest number of cherries the two robots can collect together.',
    intuition: 'The robots always share the same row, so the state is just (row, column of A, column of B). From each state there are 3 × 3 move pairs, and the best total from a state is what is picked up here plus the best of those nine next states.',
    bruteForce: 'Recurse over both robots together, trying all nine move pairs per row: up to 9^(m − 1) calls.',
    optimal: 'Fill a cols × cols layer per row from the bottom up, keeping only the layer below: O(9 · m · n²) time, O(n²) memory.',
    edgeCases: ['Both robots in the same cell: its cherries count once.', 'Moves off the left or right edge are impossible and must never win.', 'A grid of all zeros: the answer is 0, so 0 cannot mean "unknown" in a memo.', 'Two columns: the robots start side by side and may merge.'],
    mistakes: ['Planning the two robots one after the other, greedily: the first robot\'s best path can spoil the second one\'s.', 'Counting a shared cell twice.', 'Starting the best continuation at 0 instead of −Infinity, so impossible moves look free.'],
    hints: ['Both robots are always on the same row. What, then, describes the whole situation?', 'How many move pairs are there from one state?', 'Which layer does row r need in order to be filled?'],
    interview: 'Explain why the robots must be planned together (shared cells), name the state (r, a, b), and show the jump from 9^m recursion to an n² layer rolled up the grid.',
  },
  examples: [
    { name: 'Better apart', raw: { grid: '3 0 4\n1 8 2' }, why: 'Meeting on the 8 gives 8; splitting (8 and 2) gives 10, so the total is 7 + 10 = 17.' },
    { name: 'Three by three', raw: { grid: '2 0 4\n1 5 3\n0 6 1' }, why: 'Edge moves fall off the grid and must be ignored.' },
    { name: 'All zeros', raw: { grid: '0 0\n0 0' }, why: 'Nothing to collect: 0, which a memo must still treat as a real answer.' },
    { name: 'Largest', raw: { grid: '5 1 0 7\n2 9 3 1\n8 0 6 4' }, why: 'A 3 × 4 grid: 46 plain calls, 48 states in the table.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 2, 3);
    const cols = randInt(rand, 2, 4);
    return { grid: randomGrid(rand, rows, cols, 0, rand() < 0.2 ? 1 : 99) };
  },
};

// ───────────────────────────── 436 Count square submatrices of ones ─────────────────────────────

const squareFields = {
  fields: [{ name: 'grid', label: 'Grid of 0s and 1s', hint: 'Rows of 0 and 1, one row per line. Up to 5 rows and 5 columns.', multiline: true }],
  limits: '1 to 5 rows and 1 to 5 columns of 0s and 1s. (The original allows up to 300 × 300; Odyssey stops at 5 × 5 so the check-every-square trace, which reads 259 cells on an all-ones 5 × 5 grid, stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Board> {
    const g = bitGrid(raw['grid'], 'grid', 5, 5);
    return g.ok ? { ok: true, input: { grid: g.input } } : g;
  },
};

const squareHeader = N(
  1,
  'Declares solve, which takes the grid of 0s and 1s.',
  'The number of all-ones squares depends only on where the 1s are.',
  'The input object is destructured so the grid can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Counting shapes inside a binary image or a seating map.',
);

const squareBrute: Approach<Board, number> = {
  key: 'brute',
  name: 'Check every square cell by cell',
  idea: 'Every square is fixed by its top-left corner and its side length k. For each one, read all k × k cells and count it if none is 0. Correct, but the same cells are read again for every square that covers them: O(rows · cols · s³) for the largest side s.',
  listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (let k = 1; r + k <= rows && c + k <= cols; k++) {
        let full = true;
        for (let i = r; i < r + k; i++) {
          for (let j = c; j < c + k; j++) {
            if (grid[i][j] === 0) {
              full = false;
            }
          }
        }
        if (full) {
          count++;
        }
      }
    }
  }
  return count;
}`,
  syntaxLines: [13, 14, 15, 18, 19, 20, 21, 23],
  notes: [
    squareHeader,
    N(2, 'Reads the number of rows.', 'A square may not run past the bottom edge.', 'grid.length counts the rows.', 'Reading grid.length in every loop test works too but repeats it.', 'Naming the bounds of a 2-D scan once.'),
    N(3, 'Reads the number of columns.', 'A square may not run past the right edge.', 'grid[0].length; every row has the same width.', 'Reading it inside the loops repeats the same lookup.', 'Naming the bounds of a 2-D scan once.'),
    N(4, 'Starts the count of all-ones squares at 0.', 'Nothing has been checked yet.', 'A let, because it grows as squares are found.', 'Collecting the squares in a list would only be needed to print them.', 'Running totals over a search.'),
    N(5, 'Tries every row as the top edge of a square.', 'Every square has exactly one top-left corner, so trying them all finds every square once.', 'A counting loop over the row indices.', 'Using the bottom-right corner instead is the view the DP approach takes.', 'Enumerating anchors of sub-rectangles.'),
    N(6, 'Tries every column as the left edge of a square.', 'Together with r this fixes the top-left corner.', 'A counting loop over the column indices.', 'Nothing simpler covers every corner.', 'Enumerating anchors of sub-rectangles.'),
    N(7, 'Tries every side length that still fits inside the grid.', 'From one corner there is a 1 × 1 square, a 2 × 2 square, and so on, until an edge is reached.', 'k grows from 1 while r + k and c + k stay within the rows and columns.', 'Stopping at the first square with a 0 would be faster, since bigger ones contain it.', 'Enumerating sizes from a fixed anchor.'),
    N(8, 'Assumes the square is all ones until a 0 is found.', 'One 0 anywhere inside is enough to rule it out.', 'A boolean flag set to true before the scan.', 'Counting the ones and comparing with k² works too.', 'Proving "every cell passes" by looking for a counter-example.'),
    N(9, 'Walks the rows of the square.', 'Every cell of the k × k block must be looked at.', 'i runs from r to r + k − 1.', 'Prefix sums can total any block in O(1), which avoids this scan.', 'Scanning a sub-block of a matrix.'),
    N(10, 'Walks the columns of the square within row i.', 'Together with i this visits all k² cells.', 'j runs from c to c + k − 1.', 'Nothing simpler visits every cell of the block.', 'Scanning a sub-block of a matrix.'),
    N(11, 'Checks whether this cell is 0.', 'A single 0 means the square is not all ones.', 'A strict comparison with 0.', 'Breaking out of both loops at once would save reads but needs a label.', 'Looking for a counter-example cell.'),
    N(12, 'Marks the square as not full.', 'It must not be counted.', 'Sets the flag to false; the scan carries on but the result is settled.', 'Returning early from a helper function is the tidier alternative.', 'Recording that a check has failed.'),
    N(16, 'Checks whether the scan found no 0.', 'Only squares made entirely of ones are counted.', 'Reads the flag left by the scan.', 'Nothing simpler.', 'Acting on the result of a full check.'),
    N(17, 'Counts the all-ones square.', 'It is one of the squares the problem asks to count.', 'count++ adds one.', 'Nothing simpler.', 'Counting matches during a search.'),
    N(22, 'Returns the number of all-ones squares.', 'Every corner and every side length has been checked.', 'A plain return of the count.', 'Nothing else to compute.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(rows · cols · s³)', space: 'O(1)', reason: 'For each of the rows · cols corners, up to s = min(rows, cols) side lengths are tried and each reads up to s² cells; only a few counters are kept.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const view = (r: number, c: number, k: number, cur: Pos | null) =>
      pic(grid.map((line) => line.map(S)), {
        cur,
        deps: Array.from({ length: k * k }, (_, x) => [r + Math.floor(x / k), c + (x % k)] as const),
        depsLabel: 'the square being checked',
        tone: (i, j, text) => (i >= r && i < r + k && j >= c && j < c + k ? (text === '0' ? 'off' : 'done') : 'plain'),
      });
    t.emit('rows', 2, `The grid has ${S(rows)} rows.`, view(0, 0, 0, null), [['rows', rows]]);
    t.emit('cols', 3, `The grid has ${S(cols)} columns.`, view(0, 0, 0, null), [['cols', cols]]);
    let count = 0;
    t.emit('count', 4, 'count = 0: no squares checked yet.', view(0, 0, 0, null), [['count', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('r', 5, `Top edge on row ${S(r)}.`, view(r, 0, 0, null), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        t.emit('c', 6, `Top-left corner at (${S(r)}, ${S(c)}).`, view(r, c, 0, [r, c]), [['r', r], ['c', c]]);
        for (let k = 1; r + k <= rows && c + k <= cols; k++) {
          t.emit('k', 7, `Try the ${S(k)} × ${S(k)} square from (${S(r)}, ${S(c)}); it fits inside the grid.`, view(r, c, k, null), [['k', k]]);
          let full = true;
          t.emit('full', 8, 'full = true until a 0 turns up.', view(r, c, k, null), [['full', true]]);
          for (let i = r; i < r + k; i++) {
            t.emit('i', 9, `Row ${S(i)} of the square.`, view(r, c, k, null), [['i', i]]);
            t.emit('j', 10, `Read columns ${S(c)} to ${S(c + k - 1)} of row ${S(i)}.`, view(r, c, k, null), [['i', i]]);
            for (let j = c; j < c + k; j++) {
              const v = at2(grid, i, j);
              t.emit('cell', 11, v === 0 ? `Cell (${S(i)}, ${S(j)}) is 0.` : `Cell (${S(i)}, ${S(j)}) is 1.`, view(r, c, k, [i, j]), [['i', i], ['j', j]]);
              if (v === 0) {
                full = false;
                t.emit('fail', 12, `full = false: the ${S(k)} × ${S(k)} square has a 0.`, view(r, c, k, [i, j]), [['full', false]]);
              }
            }
          }
          t.emit('full?', 16, full ? `No 0 inside: the ${S(k)} × ${S(k)} square is all ones.` : `The ${S(k)} × ${S(k)} square is not all ones.`, view(r, c, k, null), [['full', full]]);
          if (full) {
            count++;
            t.emit('inc', 17, `Count this square: count = ${S(count)}.`, view(r, c, k, null), [['count', count]]);
          }
        }
      }
    }
    t.emit('answer', 22, `There are ${S(count)} all-ones squares.`, view(0, 0, 0, null), [['answer', count]]);
    return count;
  },
};

export const countSquareSubmatrices: AlgorithmDef<Board, number> = {
  id: 'count-square-submatrices',
  title: 'Count square submatrices with all ones',
  source: credit(1380, 'Count Square Submatrices with All Ones', 436, 'count-square-submatrices-with-all-one'),
  family: 'dp',
  catalogueIds: ['t1380'],
  ...squareFields,
  optimalName: 'Largest square ending at each cell',
  approaches: [squareBrute],
  listing: `function solve({ grid }) {
  const cols = grid[0].length;
  const side = grid.map(() => new Array(cols).fill(0));
  let count = 0;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 1) {
        if (r === 0 || c === 0) {
          side[r][c] = 1;
        } else {
          side[r][c] = 1 + Math.min(side[r - 1][c], side[r][c - 1], side[r - 1][c - 1]);
        }
        count += side[r][c];
      }
    }
  }
  return count;
}`,
  syntaxLines: [10, 12, 14, 15, 16, 18],
  notes: [
    squareHeader,
    N(2, 'Reads the number of columns from the first row.', 'The side table needs one slot per column in every row.', 'grid[0].length; every row has the same width.', 'Reading it inside the loops repeats the same lookup.', 'Sizing a DP table from the input.'),
    N(3, 'Creates side, a table of the same shape, all 0.', 'side[r][c] will hold the largest all-ones square whose bottom-right corner is (r, c); a 0 cell keeps 0.', 'grid.map makes one fresh row of cols zeros per grid row.', 'Writing into grid itself saves memory but destroys the input.', 'A DP table that mirrors the input grid.'),
    N(4, 'Starts the total count at 0.', 'The squares are counted as each cell\'s side is found.', 'A let, because it grows in the loop.', 'Summing the whole side table at the end works the same.', 'Running totals during a DP sweep.'),
    N(5, 'Visits the rows from top to bottom.', 'A cell\'s value needs the cells above it to be done already.', 'A counting loop over the row indices.', 'Any order that finishes up, left and up-left first would work.', 'Row-major sweeps in grid DP.'),
    N(6, 'Visits the columns from left to right.', 'A cell\'s value also needs the cell on its left to be done.', 'A counting loop over the column indices.', 'Nothing simpler visits every cell in a safe order.', 'Row-major sweeps in grid DP.'),
    N(7, 'Only works on cells that hold a 1.', 'No all-ones square can end on a 0, so its side stays 0.', 'A strict comparison with 1.', 'Writing side = 0 explicitly in an else does the same; the table already holds 0.', 'Skipping cells that cannot be part of a shape.'),
    N(8, 'Checks whether the cell is on the top row or the left column.', 'There is no room above or to the left, so only a 1 × 1 square can end here.', 'r === 0 or c === 0 is enough.', 'Padding side with an extra zero row and column removes this test.', 'Edge handling in grid DP.'),
    N(9, 'Sets the side to 1 for an edge cell holding a 1.', 'The cell itself is a 1 × 1 all-ones square.', 'A plain assignment.', 'No other value fits.', 'Base cases of a grid DP.'),
    N(11, 'Sets the side to 1 plus the smallest side above, on the left and up-left.', 'A k × k square ends here exactly when squares of side k − 1 end at all three neighbours; the smallest of them limits the size.', 'Math.min of the three table values, plus one for this cell.', 'Checking the square cell by cell (the brute force) gives the same answer far more slowly.', 'The classic largest-square recurrence.'),
    N(13, 'Adds this cell\'s side to the count.', 'A side of k means k squares end here: sizes 1, 2, …, k, all sharing this bottom-right corner.', 'count += side[r][c].', 'Summing the table afterwards works the same.', 'Turning "largest" into "how many" by counting nested shapes.'),
    N(17, 'Returns the total number of all-ones squares.', 'Every square has exactly one bottom-right corner, so each was counted once.', 'A plain return of the count.', 'Nothing else to compute.', 'The end of a DP sweep.'),
  ],
  complexity: { time: 'O(rows · cols)', space: 'O(rows · cols)', reason: 'Each cell is visited once with three table reads; the side table holds one number per cell (one row plus a saved corner value would be enough, at the cost of clarity).' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const side: (number | null)[][] = grid.map((line) => line.map(() => null));
    const view = (cur: Pos | null, deps: Pos[] = []) =>
      pic(side.map((line) => line.map((v) => (v === null ? '' : S(v)))), { cur, deps, depsLabel: 'up, left and up-left, read to compute it', tone: (_r, _c, text) => (text === '' ? 'muted' : text === '0' ? 'off' : 'done') });
    t.emit('cols', 2, `The grid has ${S(rows)} rows and ${S(cols)} columns.`, view(null), [['cols', cols]]);
    t.emit('side', 3, 'side starts as a table of zeros; the picture leaves cells blank until they are visited.', view(null), [['side', 'all 0']]);
    let count = 0;
    t.emit('count', 4, 'count = 0: no squares found yet.', view(null), [['count', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('r', 5, `Row ${S(r)}: every row above it is finished.`, view(null), [['r', r]]);
      const line = side[r] ?? [];
      for (let c = 0; c < cols; c++) {
        t.emit('c', 6, `Cell (${S(r)}, ${S(c)}) holds ${S(at2(grid, r, c))}.`, view([r, c]), [['r', r], ['c', c]]);
        const one = at2(grid, r, c) === 1;
        t.emit('one?', 7, one ? `(${S(r)}, ${S(c)}) is a 1: some square may end here.` : `(${S(r)}, ${S(c)}) is a 0: no square ends here, side stays 0.`, view([r, c]), [['grid[r][c]', at2(grid, r, c)]]);
        if (!one) {
          line[c] = 0;
          continue;
        }
        const edge = r === 0 || c === 0;
        t.emit('edge?', 8, edge ? `(${S(r)}, ${S(c)}) is on the top row or left column.` : `(${S(r)}, ${S(c)}) has neighbours above, left and up-left.`, view([r, c]), [['r', r], ['c', c]]);
        if (edge) {
          line[c] = 1;
          t.emit('one', 9, `side[${S(r)}][${S(c)}] = 1: only a 1 × 1 square fits here.`, view([r, c]), [['side', 1]]);
        } else {
          const up = side[r - 1]?.[c] ?? 0;
          const left = line[c - 1] ?? 0;
          const diag = side[r - 1]?.[c - 1] ?? 0;
          line[c] = 1 + Math.min(up, left, diag);
          t.emit('grow', 11, `side[${S(r)}][${S(c)}] = 1 + min(${S(up)}, ${S(left)}, ${S(diag)}) = ${S(line[c] ?? 0)}.`, view([r, c], [[r - 1, c], [r, c - 1], [r - 1, c - 1]]), [['side', line[c] ?? 0]]);
        }
        count += line[c] ?? 0;
        t.emit('add', 13, `${S(line[c] ?? 0)} square(s) end at (${S(r)}, ${S(c)}); count = ${S(count)}.`, view([r, c]), [['count', count]]);
      }
    }
    t.emit('answer', 17, `There are ${S(count)} all-ones squares in total.`, view(null), [['answer', count]]);
    return count;
  },
  oracle: ({ grid }) => {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const pre = Array.from({ length: rows + 1 }, () => new Array<number>(cols + 1).fill(0));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const row = pre[r + 1];
        if (row !== undefined) row[c + 1] = (grid[r]?.[c] ?? 0) + (pre[r]?.[c + 1] ?? 0) + (row[c] ?? 0) - (pre[r]?.[c] ?? 0);
      }
    }
    const block = (r: number, c: number, k: number) =>
      (pre[r + k]?.[c + k] ?? 0) - (pre[r]?.[c + k] ?? 0) - (pre[r + k]?.[c] ?? 0) + (pre[r]?.[c] ?? 0);
    let total = 0;
    for (let k = 1; k <= Math.min(rows, cols); k++) {
      for (let r = 0; r + k <= rows; r++) {
        for (let c = 0; c + k <= cols; c++) if (block(r, c, k) === k * k) total++;
      }
    }
    return total;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a grid of 0s and 1s, count how many square blocks (1 × 1, 2 × 2, and larger) consist entirely of 1s. Squares of different sizes and overlapping squares are all counted.',
    inputFormat: 'The grid, one row per line, each row a string of 0s and 1s (spaces or commas allowed). Up to 5 rows and 5 columns.',
    outputFormat: 'One whole number: the count of all-ones square blocks.',
    intuition: 'Look at each square through its bottom-right corner. If the largest all-ones square ending at a cell has side k, then exactly k squares end there (sides 1 to k). And that largest side is one more than the smallest of the three neighbours above, left and up-left.',
    bruteForce: 'For every top-left corner and every side length, read the whole block and count it if it has no 0: O(rows · cols · s³).',
    optimal: 'side[r][c] = 1 + min(up, left, up-left) for a 1 (1 on the edges, 0 for a 0), adding each side to the count: O(rows · cols).',
    edgeCases: ['A grid of all 0s: the answer is 0.', 'A single row or column: only 1 × 1 squares exist, so the answer is the number of 1s.', 'A grid of all 1s: every size from 1 to min(rows, cols) appears, 55 squares on a 5 × 5 grid.'],
    mistakes: ['Adding 1 per cell instead of side[r][c], which counts only the largest square at each corner.', 'Using the maximum of the three neighbours instead of the minimum.', 'Reading neighbours on row 0 or column 0, which do not exist.'],
    hints: ['Fix the bottom-right corner of a square. What must be true of the cells just above, left and up-left?', 'If a 3 × 3 square of ones ends at a cell, how many squares end there in total?', 'Which order of visiting cells has those three neighbours ready?'],
    interview: 'Present the largest-square recurrence, then the observation that a corner with side k contributes k squares. Mention that one row plus a saved diagonal value brings the memory to O(cols).',
  },
  examples: [
    { name: 'Mixed 3 × 4', raw: { grid: '1101\n1111\n0111' }, why: 'Two 2 × 2 squares and eleven 1 × 1 squares: 13.' },
    { name: 'All zeros', raw: { grid: '00\n00' }, why: 'No 1 anywhere: 0.' },
    { name: 'Single 1', raw: { grid: '1' }, why: 'The smallest case: one 1 × 1 square.' },
    { name: 'One row', raw: { grid: '10111' }, why: 'Only 1 × 1 squares fit: the four 1s.' },
    { name: 'All ones 5 × 5', raw: { grid: '11111\n11111\n11111\n11111\n11111' }, why: '25 + 16 + 9 + 4 + 1 = 55, the most work for the brute force.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, 5);
    const cols = randInt(rand, 1, 5);
    const p = rand() < 0.3 ? 0.95 : 0.7;
    return { grid: Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < p ? '1' : '0')).join('')).join('\n') };
  },
};
