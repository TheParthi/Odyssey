import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

type Op = ['update', number, number, number] | ['sum', number, number, number, number];

interface In {
  readonly matrix: number[][];
  readonly ops: Op[];
}

type Out = Array<number | null>;

const header = solveNote(
  'builds one NumMatrix from the grid, runs every operation in order and returns what each call answered (null for an update)',
  'matrix and ops',
  'solve stands in for the judge of a design problem: it makes the object once and calls its methods line by line.',
  'Design questions where a class is built once and then queried and changed many times.',
);

function parseMatrix(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('matrix', 'Enter the grid: one row per line, numbers separated by spaces or commas.');
  if (lines.length > 4) return err('matrix', `${S(lines.length)} rows is over the limit of 4 rows.`);
  const rows: number[][] = [];
  for (const [k, line] of lines.entries()) {
    const r = intList(line, 'matrix', { min: 1, max: 4, lo: -1000, hi: 1000 });
    if (!r.ok) return err('matrix', `Row ${S(k + 1)}: ${r.errors[0]?.message ?? 'not a list of whole numbers.'}`);
    if (rows.length > 0 && r.input.length !== (rows[0] ?? []).length) return err('matrix', `Row ${S(k + 1)} has ${S(r.input.length)} numbers; every row must have ${S((rows[0] ?? []).length)}.`);
    rows.push(r.input);
  }
  return { ok: true, input: rows };
}

function parseOps(raw: string | undefined, m: number, n: number): Parsed<Op[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation: "sum r1 c1 r2 c2" or "update r c value", one per line.');
  if (lines.length > 6) return err('ops', `${S(lines.length)} operations is over the limit of 6.`);
  const out: Op[] = [];
  for (const [k, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const word = (parts[0] ?? '').toLowerCase();
    const nums = parts.slice(1);
    if (!nums.every((p) => /^-?\d+$/.test(p))) return err('ops', `Operation ${S(k + 1)} ("${line}"): the numbers after the name must be whole numbers.`);
    const v = nums.map(Number);
    if (word === 'update') {
      if (v.length !== 3) return err('ops', `Operation ${S(k + 1)}: update needs three numbers: row col value.`);
      const [r, c, val] = v as [number, number, number];
      if (r < 0 || r >= m || c < 0 || c >= n) return err('ops', `Operation ${S(k + 1)}: cell (${S(r)}, ${S(c)}) is outside the ${S(m)} × ${S(n)} grid.`);
      if (val < -1000 || val > 1000) return err('ops', `Operation ${S(k + 1)}: the new value must be from -1000 to 1000.`);
      out.push(['update', r, c, val]);
    } else if (word === 'sum' || word === 'sumregion') {
      if (v.length !== 4) return err('ops', `Operation ${S(k + 1)}: sum needs four numbers: row1 col1 row2 col2.`);
      const [r1, c1, r2, c2] = v as [number, number, number, number];
      if (r1 < 0 || c1 < 0 || r2 >= m || c2 >= n) return err('ops', `Operation ${S(k + 1)}: the rectangle must lie inside the ${S(m)} × ${S(n)} grid.`);
      if (r1 > r2 || c1 > c2) return err('ops', `Operation ${S(k + 1)}: row1 must be at most row2 and col1 at most col2.`);
      out.push(['sum', r1, c1, r2, c2]);
    } else {
      return err('ops', `Operation ${S(k + 1)} ("${line}") must start with "sum" or "update".`);
    }
  }
  return { ok: true, input: out };
}

/** The grid's values after the first `count` operations. */
function replay(input: In, count: number): number[][] {
  const g = input.matrix.map((r) => r.slice());
  for (const op of input.ops.slice(0, count)) {
    if (op[0] === 'update') {
      const row = g[op[1]];
      if (row !== undefined) row[op[2]] = op[3];
    }
  }
  return g;
}

function isGrid(x: unknown): x is number[][] {
  return Array.isArray(x) && x.every((r) => Array.isArray(r));
}

/** The rectangle being summed at this step, if any, as its cells. */
function rect(v: Readonly<Record<string, unknown>>): Array<[number, number]> {
  let box: number[] | null = null;
  if (typeof v['row1'] === 'number' && typeof v['col1'] === 'number' && typeof v['row2'] === 'number' && typeof v['col2'] === 'number') box = [v['row1'], v['col1'], v['row2'], v['col2']];
  else if (Array.isArray(v['op']) && v['op'][0] === 'sum') box = (v['op'] as number[]).slice(1);
  if (box === null) return [];
  const [a = 0, b = 0, c = -1, d = -1] = box;
  const out: Array<[number, number]> = [];
  for (let r = a; r <= c; r++) for (let q = b; q <= d; q++) out.push([r, q]);
  return out;
}

function valuesViz(v: Readonly<Record<string, unknown>>, input: In, key: string): Viz {
  const own = v[key];
  const vals = isGrid(own) ? own : replay(input, Array.isArray(v['results']) ? v['results'].length : 0);
  let current: [number, number] | null = null;
  if (typeof v['r'] === 'number' && typeof v['c'] === 'number' && v['r'] < vals.length) current = [v['r'], v['c']];
  else if (typeof v['row'] === 'number' && typeof v['col'] === 'number') current = [v['row'], v['col']];
  else if (Array.isArray(v['op']) && v['op'][0] === 'update') current = [v['op'][1] as number, v['op'][2] as number];
  const area = rect(v);
  const cells = vals.map((r) => r.map(S));
  const tones = vals.map((r, i) => r.map((_, j) => (area.some(([a, b]) => a === i && b === j) ? ('on' as const) : ('plain' as const))));
  return gridViz(cells, { tones, current, deps: area, depsLabel: 'cells inside the rectangle being summed' });
}

/** Notes for the driver lines 1–13 shared by every approach. */
function driverNotes(): LineNote[] {
  return [
    header,
    N(2, 'Builds the NumMatrix object from the starting grid.', 'The judge creates the object once; every later call works on its saved state.', 'new runs the constructor, which prepares whatever the approach keeps.', 'Recomputing from the raw grid on every call would make the class pointless.', 'The first call of every design problem.'),
    N(3, 'Starts the list of answers, one per operation.', 'The output holds what each call returned, in the order the calls were made.', 'An empty array that grows by one entry per operation.', 'Printing the answers one by one would lose the single list the judge compares.', 'Collecting the outputs of a sequence of calls.'),
    N(4, 'Takes the next operation from the list.', 'Operations must run in the given order because updates change later sums.', 'A for…of loop over ops; op[0] names the call, the rest are its numbers.', 'Sorting or batching the operations would change their answers.', 'Replaying a scripted sequence of method calls.'),
    N(5, 'Checks whether this operation is an update.', 'Updates return nothing, sums return a number, so they are handled differently.', 'Compares the operation name with the text "update".', 'A map from names to methods works too but hides the two cases.', 'Dispatching on the kind of call in a design driver.'),
    N(6, 'Calls update(row, col, value) on the object.', 'The cell gets its new value and the saved structure must follow.', 'op[1], op[2] and op[3] are the row, the column and the new value.', 'Changing the grid outside the object would leave its saved sums stale.', 'Any change to data a structure has summarised.'),
    N(7, 'Records null as the answer of the update.', 'update returns nothing, and the judge expects null in its place.', 'Pushes the JavaScript null value onto results.', 'Skipping the entry would shift every later answer to the wrong position.', 'Void calls in design-problem output.'),
    N(9, 'Calls sumRegion on the rectangle and records the total.', 'This is the question the class exists to answer quickly.', 'op[1..4] are row1, col1, row2, col2, all inclusive corners.', 'Summing outside the class would ignore whatever the class saved.', 'Answering a range query on a 2D grid.'),
    N(12, 'Returns every answer in call order.', 'All operations have run, so the list is complete.', 'results holds a number for each sum and null for each update.', 'Returning only the sums would make it unclear which call gave which answer.', 'The end of a design-problem driver.'),
  ];
}

function classNote(choice: string): LineNote {
  return N(14, 'Declares the NumMatrix class before solve runs.', 'The design problem asks for a class with a constructor, update and sumRegion.', 'The class body holds only methods; fields are set inside the constructor.', choice, 'Design problems where state must survive between calls.');
}

const DRIVER = `function solve({ matrix, ops }) {
  const grid = new NumMatrix(matrix);
  const results = [];
  for (const op of ops) {
    if (op[0] === 'update') {
      grid.update(op[1], op[2], op[3]);
      results.push(null);
    } else {
      results.push(grid.sumRegion(op[1], op[2], op[3], op[4]));
    }
  }
  return results;
}
`;

export const rangeSumQuery2dMutable = problem<In, Out>({
  id: 'range-sum-query-2d-mutable',
  title: 'Range Sum Query 2D - Mutable',
  source: restCredit(406, 'Range Sum Query 2D - Mutable', [
    page('TakeUForward practice page: "Range Sum Query 2D - Mutable"', 'https://takeuforward.org/practice/dsa/range-sum-query-2d---mutable'),
    doocs(308, 'Range Sum Query 2D - Mutable'),
    leetcode('range-sum-query-2d-mutable', 308, 'Range Sum Query 2D - Mutable'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t0406'],
  fields: [
    { name: 'matrix', label: 'Grid', hint: 'One row per line, whole numbers from -1000 to 1000. 1 to 4 rows, 1 to 4 numbers per row, all rows the same length.', multiline: true },
    { name: 'ops', label: 'Operations', hint: 'One per line: "sum r1 c1 r2 c2" (inclusive corners, 0-based) or "update r c value". 1 to 6 operations.', multiline: true },
  ],
  limits: 'Grid of 1–4 rows and 1–4 columns, values -1000 to 1000; 1–6 operations. (The original allows a 200 × 200 grid and 5,000 calls; four by four keeps every cell visible.)',
  parse(raw): Parsed<In> {
    const m = parseMatrix(raw['matrix']);
    if (!m.ok) return m;
    const o = parseOps(raw['ops'], m.input.length, (m.input[0] ?? []).length);
    if (!o.ok) return o;
    return { ok: true, input: { matrix: m.input, ops: o.input } };
  },
  oracle({ matrix, ops }) {
    const g = matrix.map((r) => [...r]);
    return ops.map((op) => {
      if (op[0] === 'update') {
        const row = g[op[1]];
        if (row !== undefined) row[op[2]] = op[3];
        return null;
      }
      const [, r1, c1, r2, c2] = op;
      return g.slice(r1, r2 + 1).reduce((acc, row) => acc + row.slice(c1, c2 + 1).reduce((x, y) => x + y, 0), 0);
    });
  },
  format: (o) => `[${o.map((x) => (x === null ? 'null' : S(x))).join(', ')}]`,
  pic: (v, input) => valuesViz(v, input, 'this.cells'),
  brute: {
    name: 'Keep the grid, add up the rectangle on every query',
    idea: 'Store a copy of the grid. An update overwrites one cell in O(1); a sum walks every cell of the rectangle, which can be the whole m × n grid on every query.',
    watch: ['op', 'row', 'col', 'val', 'r', 'c', 'total', 'results'],
    listing: `${DRIVER}class NumMatrix {
  constructor(matrix) {
    this.cells = matrix.map((row) => row.slice());
  }
  update(row, col, val) {
    this.cells[row][col] = val;
  }
  sumRegion(row1, col1, row2, col2) {
    let total = 0;
    for (let r = row1; r <= row2; r++) {
      for (let c = col1; c <= col2; c++) {
        total += this.cells[r][c];
      }
    }
    return total;
  }
}`,
    notes: [
      ...driverNotes(),
      classNote('A plain function with a global grid would work but would not match the class the problem asks for.'),
      N(15, 'Starts the constructor with the caller\'s grid.', 'The object needs its own copy of the values to answer later calls.', 'matrix arrives as an array of rows of numbers.', 'Keeping a reference to the caller\'s array would let outside changes leak in.', 'Every class that keeps state between calls.'),
      N(16, 'Copies the grid row by row into this.cells.', 'Updates must change the object\'s values, not the caller\'s input.', 'map with slice makes a new array for every row.', 'A single slice would copy only the outer array and share the rows.', 'Defensive copying of a 2D array.'),
      N(18, 'Enters update with a cell and its new value.', 'An update replaces the value at (row, col); nothing else changes.', 'row and col are 0-based; val is the new number, not an amount to add.', 'Treating val as a delta is a classic misreading of this method.', 'Point updates on a grid.'),
      N(19, 'Overwrites the cell with the new value.', 'This grid is all the brute force keeps, so one write is the whole update.', 'A direct index into the row and column.', 'A fancier structure would need more work here to stay correct.', 'O(1) point updates when queries are allowed to be slow.'),
      N(21, 'Enters sumRegion with the two inclusive corners.', 'The question is the total of every cell from (row1, col1) to (row2, col2).', 'Both corners are included, so the box has (row2-row1+1) × (col2-col1+1) cells.', 'Treating the far corner as exclusive drops the last row and column.', 'Rectangle queries on a grid.'),
      N(22, 'Starts the running total at 0.', 'The total is built by adding one cell at a time.', 'A plain number, reset on every query.', 'Keeping the total from an earlier query would add old cells in.', 'Accumulating a sum.'),
      N(23, 'Walks the rows of the rectangle, r.', 'Every row between row1 and row2 holds cells of the box.', 'r runs from row1 up to and including row2.', 'Using r < row2 would leave out the last row.', 'Scanning a 2D window row by row.'),
      N(24, 'Walks the columns of the rectangle in this row, c.', 'Each column between col1 and col2 is one cell of the box in row r.', 'c runs from col1 up to and including col2.', 'Swapping the loops gives the same total, column by column.', 'The inner loop of a 2D scan.'),
      N(25, 'Adds the cell at (r, c) to the total.', 'Every cell inside the rectangle counts exactly once.', 'Reads the current value from this.cells, so earlier updates are seen.', 'Reading from the original matrix would ignore the updates.', 'Summing a 2D window cell by cell.'),
      N(28, 'Returns the rectangle\'s total.', 'Every cell in the box has been added.', 'total is a plain number; negative cells may make it negative.', 'Caching it would be wrong once a later update changes a cell inside.', 'The end of a brute-force range query.'),
    ],
    complexity: { time: 'O(m·n) per query', space: 'O(m·n)', reason: 'An update is one write, but a sum may visit every one of the m·n cells; the copy of the grid takes m·n memory.' },
  },
  better: {
    name: 'Prefix sums per row',
    idea: 'Keep, for every row, its running prefix sums. A query adds one difference per row, O(m); an update rebuilds the prefix of its own row from the changed column on, O(n). Both sides are now linear instead of one side being m·n.',
    watch: ['op', 'row', 'col', 'val', 'r', 'c', 'total', 'results', 'this.pre'],
    listing: `${DRIVER}class NumMatrix {
  constructor(matrix) {
    this.cells = matrix.map((row) => row.slice());
    this.pre = matrix.map((row) => new Array(row.length + 1).fill(0));
    for (let r = 0; r < this.cells.length; r++) {
      this.rebuild(r, 0);
    }
  }
  rebuild(r, from) {
    for (let c = from; c < this.cells[r].length; c++) {
      this.pre[r][c + 1] = this.pre[r][c] + this.cells[r][c];
    }
  }
  update(row, col, val) {
    this.cells[row][col] = val;
    this.rebuild(row, col);
  }
  sumRegion(row1, col1, row2, col2) {
    let total = 0;
    for (let r = row1; r <= row2; r++) {
      total += this.pre[r][col2 + 1] - this.pre[r][col1];
    }
    return total;
  }
}`,
    notes: [
      ...driverNotes(),
      classNote('Prefix sums over the whole grid would make queries O(1) but every update O(m·n).'),
      N(15, 'Starts the constructor with the caller\'s grid.', 'The object keeps the values and one prefix row per grid row.', 'matrix arrives as an array of equal-length rows.', 'Building column prefixes instead works the same with the roles swapped.', 'Preparing a structure that answers queries faster.'),
      N(16, 'Copies the grid into this.cells.', 'Rebuilding a row\'s prefix needs the current values of that row.', 'map with slice copies every row separately.', 'Reading back values as differences of prefixes would save memory but is harder to follow.', 'Keeping the raw values next to a summary.'),
      N(17, 'Makes one prefix array per row, one slot longer than the row.', 'pre[r][c] will be the sum of the first c cells of row r, so slot 0 is 0.', 'new Array(len + 1).fill(0) gives the leading zero for free.', 'Without the extra slot, every query would need a special case for col1 = 0.', 'The standard shape of a prefix-sum array.'),
      N(18, 'Walks every row to fill its prefix.', 'Each row\'s prefix sums are independent of the others.', 'r runs from 0 to the last row.', 'Filling all rows inside one big loop does the same work.', 'Initialising per-row summaries.'),
      N(19, 'Builds row r\'s prefix from column 0.', 'At the start nothing is filled, so the whole row is computed.', 'rebuild(r, 0) is the same helper an update uses, starting at 0.', 'Writing the loop twice would invite the two copies to drift apart.', 'Reusing one helper for build and update.'),
      N(22, 'Enters rebuild for row r from column from.', 'Only prefix slots after the changed column depend on it.', 'from is the first column whose value may have changed.', 'Rebuilding the whole row is simpler but repeats work left of from.', 'Partial recomputation of a prefix array.'),
      N(23, 'Walks the columns from from to the end of the row, c.', 'Every prefix slot to the right of the change includes the changed cell.', 'c runs from from up to the last column.', 'Adding the change\'s delta to each slot gives the same result.', 'Updating a 1D prefix array after a point change.'),
      N(24, 'Sets slot c + 1 to the previous prefix plus cell c.', 'The sum of the first c + 1 cells is the sum of the first c plus cell c.', 'Reads pre[r][c], which is already correct, then adds this.cells[r][c].', 'Summing the row from scratch for every slot would be quadratic.', 'The prefix-sum recurrence.'),
      N(27, 'Enters update with a cell and its new value.', 'The new value replaces the old; the row\'s prefix must follow.', 'row and col are 0-based; val is the replacement value.', 'Adding val to the cell is the common misreading.', 'Point updates against a summary.'),
      N(28, 'Writes the new value into this.cells.', 'rebuild reads this.cells, so the value must be in place first.', 'A direct index assignment.', 'Calling rebuild before this line would rebuild with the old value.', 'Ordering a write before its recomputation.'),
      N(29, 'Rebuilds row row\'s prefix from column col on.', 'Slots left of col do not contain the changed cell, so they stay right.', 'Calls the shared helper with the changed row and column.', 'A Fenwick tree would cut this O(n) step to O(log n).', 'Keeping a per-row summary in step with a change.'),
      N(31, 'Enters sumRegion with the two inclusive corners.', 'The total of the rectangle is wanted.', 'row1..row2 and col1..col2 are inclusive, 0-based.', 'Using exclusive corners would drop the last row and column.', 'Rectangle queries on a grid.'),
      N(32, 'Starts the running total at 0.', 'One row\'s slice is added per pass.', 'A plain number, new for each query.', 'Reusing a total across queries would mix answers.', 'Accumulating a sum.'),
      N(33, 'Walks the rows of the rectangle, r.', 'Each row contributes one contiguous slice of columns.', 'r runs from row1 up to and including row2.', 'A 2D prefix table would answer in O(1) but make updates O(m·n).', 'Combining per-row answers.'),
      N(34, 'Adds row r\'s slice total from its prefix array.', 'Cells col1..col2 sum to pre[col2 + 1] minus pre[col1].', 'Two reads and a subtraction per row, no matter how wide the slice.', 'Looping over the columns here would fall back to the brute force.', 'The prefix-difference trick for a range sum.'),
      N(36, 'Returns the rectangle\'s total.', 'Every row of the box has added its slice.', 'total may be negative when cells are negative.', 'Caching the answer would go stale after updates.', 'The end of a range query.'),
    ],
    complexity: { time: 'O(m + n) per call', space: 'O(m·n)', reason: 'A sum reads two prefix slots in each of up to m rows; an update rebuilds up to n slots of one row; the grid and the prefix rows take m·n memory.' },
  },
  optimal: {
    name: '2D Fenwick tree',
    idea: 'Keep a 2D binary indexed tree: cell (i, j) of the tree stores the sum of a block whose size is set by the lowest set bits of i and j. An update touches O(log m · log n) blocks; a prefix sum reads as many; any rectangle is four prefix sums by inclusion-exclusion.',
    watch: ['op', 'row', 'col', 'val', 'delta', 'i', 'j', 'rows', 'cols', 'total', 'results', 'this.tree'],
    listing: `${DRIVER}class NumMatrix {
  constructor(matrix) {
    this.m = matrix.length;
    this.n = matrix[0].length;
    this.vals = matrix.map((row) => row.map(() => 0));
    this.tree = Array.from({ length: this.m + 1 }, () => new Array(this.n + 1).fill(0));
    for (let r = 0; r < this.m; r++) {
      for (let c = 0; c < this.n; c++) {
        this.update(r, c, matrix[r][c]);
      }
    }
  }
  update(row, col, val) {
    const delta = val - this.vals[row][col];
    this.vals[row][col] = val;
    for (let i = row + 1; i <= this.m; i += i & -i) {
      for (let j = col + 1; j <= this.n; j += j & -j) {
        this.tree[i][j] += delta;
      }
    }
  }
  prefix(rows, cols) {
    let total = 0;
    for (let i = rows; i > 0; i -= i & -i) {
      for (let j = cols; j > 0; j -= j & -j) {
        total += this.tree[i][j];
      }
    }
    return total;
  }
  sumRegion(row1, col1, row2, col2) {
    return this.prefix(row2 + 1, col2 + 1) - this.prefix(row1, col2 + 1) - this.prefix(row2 + 1, col1) + this.prefix(row1, col1);
  }
}`,
    pic(v, input) {
      const tree = v['this.tree'];
      if (!isGrid(tree) || tree.length < 2) return valuesViz(v, input, 'this.vals');
      const body = tree.slice(1).map((r) => r.slice(1));
      const i = typeof v['i'] === 'number' ? v['i'] : 0;
      const j = typeof v['j'] === 'number' ? v['j'] : 0;
      const current: [number, number] | null = i >= 1 && j >= 1 && i <= body.length && j <= (body[0] ?? []).length ? [i - 1, j - 1] : null;
      return gridViz(
        body.map((r) => r.map(S)),
        { rowLabels: body.map((_, k) => `t${S(k + 1)}`), colLabels: (body[0] ?? []).map((_, k) => `t${S(k + 1)}`), current, depsLabel: 'the Fenwick tree; the marked cell is the block this pass touches' },
      );
    },
    notes: [
      ...driverNotes(),
      classNote('A 2D segment tree gives the same O(log m · log n) bounds with far more code.'),
      N(15, 'Starts the constructor with the caller\'s grid.', 'The tree must be built from the starting values before any call.', 'matrix arrives as an array of equal-length rows.', 'A smarter O(m·n) build exists, but reusing update keeps one code path.', 'Building a Fenwick tree from initial data.'),
      N(16, 'Saves the number of rows, m.', 'The update loop stops when its row index passes m.', 'matrix.length is the row count.', 'Reading this.vals.length every time works but is noisier.', 'Storing the bounds a tree walk needs.'),
      N(17, 'Saves the number of columns, n.', 'The inner update loop stops when its column index passes n.', 'All rows have the same length, so row 0 gives it.', 'Storing a per-row length is unnecessary for a rectangular grid.', 'Storing the bounds a tree walk needs.'),
      N(18, 'Keeps the current values, starting as all zeros.', 'update works with the change (new minus old), so it must know the old value.', 'map turns every row into a row of zeros of the same length.', 'Starting from the real values would make the build\'s deltas zero and leave the tree empty.', 'Turning set-to-value into add-a-delta.'),
      N(19, 'Makes the tree, (m + 1) × (n + 1), all zeros.', 'Fenwick trees are 1-based: index 0 is never used, so one extra row and column.', 'Array.from builds a fresh row for every index.', 'new Array(m + 1).fill(row) would share one row object across all rows.', 'Allocating a 1-based Fenwick tree.'),
      N(20, 'Walks every row of the starting grid, r.', 'Every starting value must be added into the tree.', 'r runs from 0 to m - 1.', 'Any order works because additions commute.', 'Bulk-loading a structure one point at a time.'),
      N(21, 'Walks every column of that row, c.', 'Each cell is one point to add.', 'c runs from 0 to n - 1.', 'Skipping zero cells would save work but adds a branch.', 'The inner loop of a 2D bulk load.'),
      N(22, 'Adds the starting value of (r, c) through update.', 'Since vals starts at 0, the update\'s delta is exactly the starting value.', 'Calls the same update the judge uses.', 'A separate build routine would duplicate the climbing loops.', 'Building a Fenwick tree by repeated point updates.'),
      N(26, 'Enters update with a cell and its new value.', 'The cell is set to val, so every tree block that covers it must change by the difference.', 'row and col are 0-based grid indices.', 'Taking val as an amount to add is a common misreading of this method.', 'Point updates in a Fenwick tree.'),
      N(27, 'Works out the change, delta = new value minus old value.', 'The tree stores sums, so it can only be told how much a cell grew or shrank.', 'Reads the old value from this.vals.', 'Storing no values would force a query to recover the old one.', 'Turning an assignment into an addition.'),
      N(28, 'Stores the new value as the cell\'s current value.', 'The next update of this cell needs the right old value.', 'A direct write into this.vals.', 'Forgetting this line makes repeated updates of one cell add up wrongly.', 'Keeping a shadow copy next to a Fenwick tree.'),
      N(29, 'Climbs the tree rows that cover row, i.', 'Tree row i covers grid rows (i - lowbit(i), i]; adding lowbit(i) jumps to the next covering row.', 'i starts at row + 1 (1-based) and grows by i & -i until it passes m.', 'Walking every row from row + 1 to m would be O(m), not O(log m).', 'The upward walk of a Fenwick update.'),
      N(30, 'Climbs the tree columns that cover col, j.', 'The same lowest-bit rule works in the second dimension.', 'j starts at col + 1 and grows by j & -j until it passes n.', 'A 1D tree per row would make queries O(m · log n).', 'The inner walk of a 2D Fenwick update.'),
      N(31, 'Adds delta to block (i, j).', 'This block\'s rectangle contains the changed cell, so its sum moves by delta.', 'A += on one tree cell.', 'Setting the block to val would erase the other cells it covers.', 'Updating every block that covers a point.'),
      N(35, 'Enters prefix(rows, cols): the sum of the top-left rows × cols corner.', 'Any rectangle is four such corners combined.', 'rows and cols are counts (1-based ends); 0 gives an empty corner.', 'Querying the rectangle directly in the tree is far more complicated.', 'Prefix queries in a Fenwick tree.'),
      N(36, 'Starts the corner\'s total at 0.', 'The corner is split into disjoint tree blocks that are added up.', 'A plain number, new for every call.', 'Reusing a total from another call would mix corners.', 'Accumulating block sums.'),
      N(37, 'Walks down the tree rows, i.', 'Removing the lowest set bit each time splits rows 1..rows into disjoint blocks.', 'i starts at rows and drops by i & -i until it reaches 0.', 'Walking one row at a time would cost O(m).', 'The downward walk of a Fenwick query.'),
      N(38, 'Walks down the tree columns, j.', 'The same split for columns 1..cols.', 'j starts at cols and drops by j & -j until 0.', 'Mixing up the + and - directions gives wrong sums silently.', 'The inner walk of a 2D Fenwick query.'),
      N(39, 'Adds block (i, j) to the corner\'s total.', 'The chosen blocks tile the corner exactly once.', 'Reads one tree cell.', 'Reading this.vals instead would be the brute force again.', 'Summing disjoint blocks.'),
      N(42, 'Returns the sum of the top-left corner.', 'Every block of the corner has been added.', 'total is 0 when rows or cols is 0.', 'Returning early for 0 is unnecessary; the loops simply do not run.', 'The end of a Fenwick prefix query.'),
      N(44, 'Enters sumRegion with the two inclusive corners.', 'The rectangle\'s total is wanted, built from corner sums.', 'row1..row2 and col1..col2 are 0-based and inclusive.', 'Passing the far corner as exclusive would drop its row and column.', 'Rectangle queries over a Fenwick tree.'),
      N(45, 'Combines four corners into the rectangle\'s total.', 'Big corner minus the strip above minus the strip to the left, plus the doubly removed top-left corner.', 'Corners are given as counts, so row2 + 1 and col2 + 1 include the far edge.', 'Forgetting the + back of the top-left corner subtracts it twice.', 'Inclusion-exclusion with 2D prefix sums.'),
    ],
    complexity: { time: 'O(log m · log n) per call', space: 'O(m·n)', reason: 'update and each of the four prefix reads climb O(log m) tree rows and O(log n) tree columns; building calls update once per cell, O(m·n·log m·log n).' },
  },
  teaching: {
    statement: 'Design a class NumMatrix around a grid of whole numbers. The constructor receives the grid. update(row, col, val) replaces the value of one cell with val. sumRegion(row1, col1, row2, col2) returns the total of every cell in the rectangle whose top-left corner is (row1, col1) and bottom-right corner is (row2, col2), both corners included. Calls of the two methods arrive mixed together, many times.',
    inputFormat: 'matrix: the grid, one row per line. ops: one call per line, "sum r1 c1 r2 c2" or "update r c value", 0-based indices, run in order.',
    outputFormat: 'The list of answers in call order: the rectangle total for each sum, and null for each update (it returns nothing).',
    intuition: 'Queries want sums ready in advance; updates want as little saved as possible. A Fenwick tree keeps sums of blocks whose sizes are powers of two in each direction, so any top-left corner is a few blocks and any cell lies in only a few blocks. Four corners make any rectangle.',
    bruteForce: 'Keep the grid and add up the rectangle cell by cell on every query: O(1) per update but O(m·n) per query.',
    optimal: 'A 2D Fenwick tree: update climbs O(log m · log n) blocks with the change, and sumRegion is four prefix reads of the same cost combined by inclusion-exclusion.',
    edgeCases: ['Cells and new values can be negative, so a rectangle\'s total can be negative or zero.', 'A 1 × 1 grid: every query is that single cell.', 'A rectangle that is a single cell, or the whole grid.', 'Updating the same cell twice: the second change must use the value set by the first.'],
    mistakes: ['Adding val to the cell instead of replacing it (forgetting to subtract the old value).', 'Mixing 0-based grid indices with the 1-based tree indices (off-by-one at row 0 or column 0).', 'Forgetting to add back the top-left corner in inclusion-exclusion.'],
    hints: ['If you know the sum of every top-left corner, how many of them make an arbitrary rectangle?', 'Can each corner sum be split into a few blocks whose sizes are powers of two, so one cell lies in only a few blocks too?'],
    interview: 'Ask how many updates versus queries to expect: with almost no updates, a 2D prefix table answers in O(1). Walk from brute force to per-row prefix sums (O(m) / O(n)), then the 2D Fenwick tree; mention that the old value must be kept to turn "set" into "add".',
  },
  examples: [
    { name: 'Mixed updates and sums', raw: { matrix: '2 -1 4 0\n3 5 -2 1\n0 6 1 -3', ops: 'sum 1 1 2 3\nupdate 1 2 7\nsum 0 0 2 2\nsum 2 0 2 0\nupdate 0 0 -5\nsum 0 0 1 1' }, why: 'Sums before and after updates, a single-cell sum on the bottom row, and an update that turns a cell negative.' },
    { name: 'One cell grid', raw: { matrix: '4', ops: 'sum 0 0 0 0\nupdate 0 0 -9\nsum 0 0 0 0' }, why: 'The smallest grid: each sum is the one cell, and the update replaces 4 with -9 rather than adding to it.' },
    { name: 'Same cell updated twice', raw: { matrix: '1 2\n3 4', ops: 'update 1 1 10\nupdate 1 1 -6\nsum 0 0 1 1\nsum 1 0 1 1' }, why: 'The second update must start from 10, not 4, so the stored old value matters. Total of the grid is 1 + 2 + 3 - 6 = 0.' },
    { name: 'Wide grid, sums only', raw: { matrix: '-7 3 8 -2\n5 0 -4 9', ops: 'sum 0 1 1 2\nsum 0 0 1 3\nsum 1 3 1 3' }, why: 'Only queries: middle columns, the whole grid and the far corner cell.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, 4);
    const n = randInt(rand, 1, 4);
    const big = rand() < 0.3;
    const val = (): number => (big ? randInt(rand, -1000, 1000) : randInt(rand, -9, 9));
    const matrix = Array.from({ length: m }, () => Array.from({ length: n }, val).join(' ')).join('\n');
    const count = randInt(rand, 1, 6);
    const ops: string[] = [];
    for (let k = 0; k < count; k++) {
      if (rand() < 0.4) {
        ops.push(`update ${S(randInt(rand, 0, m - 1))} ${S(randInt(rand, 0, n - 1))} ${S(val())}`);
      } else {
        const r1 = randInt(rand, 0, m - 1);
        const c1 = randInt(rand, 0, n - 1);
        ops.push(`sum ${S(r1)} ${S(c1)} ${S(randInt(rand, r1, m - 1))} ${S(randInt(rand, c1, n - 1))}`);
      }
    }
    return { matrix, ops: ops.join('\n') };
  },
});
