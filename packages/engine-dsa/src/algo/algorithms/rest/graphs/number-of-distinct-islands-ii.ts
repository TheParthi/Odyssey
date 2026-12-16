import type { Parsed, Viz } from '../../../types.js';
import { cellViz, gridOf, gridText } from '../../graph/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const header = solveNote(
  'returns how many island shapes are different, when a shape turned or mirrored counts as the same shape',
  'grid (1 = land, 0 = water)',
  'A plain function is enough; each island is collected into a list of cells first.',
  'Matching parts or patterns whatever way they lie: puzzle pieces, stamped parts on a sheet, tile shapes.',
);

const WAYS_LINE = '  const ways = [[1, 0, 0, 1], [1, 0, 0, -1], [-1, 0, 0, 1], [-1, 0, 0, -1], [0, 1, 1, 0], [0, 1, -1, 0], [0, -1, 1, 0], [0, -1, -1, 0]];';

const isGrid = (v: unknown): v is unknown[][] => Array.isArray(v) && v.every((row) => Array.isArray(row));
const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const { grid } = input;
  const seen = isGrid(v['seen']) ? v['seen'] : null;
  const island = new Set((Array.isArray(v['cells']) ? (v['cells'] as unknown[]) : []).flatMap((p) => (Array.isArray(p) ? [`${S(p[0])},${S(p[1])}`] : [])));
  const y = at(v['y']);
  const x = at(v['x']);
  const r = at(v['r']);
  const c = at(v['c']);
  const ok = (a: number | null, b: number | null): boolean => a !== null && b !== null && a >= 0 && b >= 0 && a < grid.length && b < (grid[0]?.length ?? 0);
  const waiting = (Array.isArray(v['stack']) ? (v['stack'] as unknown[]) : []).flatMap((p) => (Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number' ? [[p[0], p[1]] as [number, number]] : []));
  return cellViz(grid, {
    text: (val) => (val === 1 ? '■' : '·'),
    tone: (val, i, j) => (val === 0 ? 'muted' : island.has(`${S(i)},${S(j)}`) ? 'on' : seen?.[i]?.[j] === true ? 'done' : 'plain'),
    current: ok(y, x) ? [y as number, x as number] : ok(r, c) ? [r as number, c as number] : null,
    waiting,
    waitingLabel: 'land cells waiting on the stack',
  });
}

export const numberOfDistinctIslandsII = problem<In, number>({
  id: 'number-of-distinct-islands-ii',
  title: 'Number of Distinct Islands II',
  source: restCredit(513, 'Number of Distinct Islands II', [
    tufPage('number-of-distinct-islands-ii', 'Number of Distinct Islands II'),
    doocs(711, 'Number of Distinct Islands II'),
    leetcode('number-of-distinct-islands-ii', 711, 'Number of Distinct Islands II'),
  ]),
  family: 'graph',
  catalogueIds: ['t0513'],
  fields: [
    { name: 'grid', label: 'Map', hint: 'One row per line, 1 for land and 0 for water. Up to 5 rows and 5 columns.', multiline: true },
  ],
  limits: '1–5 rows and 1–5 columns of 0s and 1s. (The original allows 50 × 50; this size keeps every step visible.)',
  parse(raw): Parsed<In> {
    const g = gridOf(raw['grid'], 'grid', { maxR: 5, maxC: 5, lo: 0, hi: 1 });
    if (!g.ok) return g;
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const R = grid.length;
    const C = grid[0]?.length ?? 0;
    const used = new Set<string>();
    const islands: Array<Array<[number, number]>> = [];
    const flood = (i: number, j: number, out: Array<[number, number]>): void => {
      if (i < 0 || j < 0 || i >= R || j >= C || grid[i]?.[j] !== 1 || used.has(`${S(i)},${S(j)}`)) return;
      used.add(`${S(i)},${S(j)}`);
      out.push([i, j]);
      flood(i - 1, j, out);
      flood(i + 1, j, out);
      flood(i, j - 1, out);
      flood(i, j + 1, out);
    };
    for (let i = 0; i < R; i++) {
      for (let j = 0; j < C; j++) {
        if (grid[i]?.[j] === 1 && !used.has(`${S(i)},${S(j)}`)) {
          const out: Array<[number, number]> = [];
          flood(i, j, out);
          islands.push(out);
        }
      }
    }
    const shift = (pts: Array<[number, number]>): string => {
      const a = Math.min(...pts.map((p) => p[0]));
      const b = Math.min(...pts.map((p) => p[1]));
      return pts.map((p) => `${S(p[0] - a)}/${S(p[1] - b)}`).sort().join('|');
    };
    const forms = (pts: Array<[number, number]>): Set<string> => {
      const out = new Set<string>();
      let cur = pts;
      for (let turn = 0; turn < 4; turn++) {
        cur = cur.map(([i, j]) => [j, -i] as [number, number]);
        out.add(shift(cur));
        out.add(shift(cur.map(([i, j]) => [i, -j] as [number, number])));
      }
      return out;
    };
    const groups: Array<Set<string>> = [];
    for (const isl of islands) {
      const me = shift(isl);
      if (!groups.some((g) => g.has(me))) groups.push(forms(isl));
    }
    return groups.length;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Compare each island with every shape kept so far',
    idea: 'Collect each island\'s cells with a depth-first search. Keep a list of distinct shapes, each written as text after sliding it to the top-left. For a new island, try all eight turns and mirror images against every kept shape; if none matches, keep its own text as a new shape.',
    watch: ['seen', 'kept', 'r', 'c', 'stack', 'cells', 'cell', 'd', 'y', 'x', 'pts', 'own', 'key', 'base', 'w', 'same'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
${WAYS_LINE}
  const seen = grid.map((row) => row.map(() => false));
  const kept = [];
  let r = 0;
  let c = 0;
  let stack = [];
  let cells = [];
  let cell = [];
  let d = [];
  let y = 0;
  let x = 0;
  let pts = [];
  let own = '';
  let key = '';
  let base = '';
  let w = [];
  let same = false;
  for (r = 0; r < rows; r++) {
    for (c = 0; c < cols; c++) {
      if (grid[r][c] === 0 || seen[r][c]) {
        continue;
      }
      seen[r][c] = true;
      stack = [[r, c]];
      cells = [];
      while (stack.length > 0) {
        cell = stack.pop();
        cells.push(cell);
        for (d of dirs) {
          y = cell[0] + d[0];
          x = cell[1] + d[1];
          if (y >= 0 && y < rows && x >= 0 && x < cols && grid[y][x] === 1 && !seen[y][x]) {
            seen[y][x] = true;
            stack.push([y, x]);
          }
        }
      }
      pts = cells.map((p) => [p[0], p[1]]);
      pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
      own = pts.map((p) => (p[0] - pts[0][0]) + ':' + (p[1] - pts[0][1])).join(' ');
      same = false;
      for (base of kept) {
        for (w of ways) {
          pts = cells.map((p) => [w[0] * p[0] + w[1] * p[1], w[2] * p[0] + w[3] * p[1]]);
          pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
          key = pts.map((p) => (p[0] - pts[0][0]) + ':' + (p[1] - pts[0][1])).join(' ');
          if (key === base) {
            same = true;
          }
        }
      }
      if (!same) {
        kept.push(own);
      }
    }
  }
  return kept.length;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Bounds checks need the height of the map.', 'grid.length counts the rows.', 'Reading grid.length in every check repeats the lookup.', 'Setting up a grid search.'),
      N(3, 'Reads the number of columns.', 'Bounds checks need the width of the map.', 'Every row has the same width, so row 0 is enough.', 'Per-row widths are only needed for ragged grids.', 'Setting up a grid search.'),
      N(4, 'Lists the four moves: down, up, right, left.', 'Land cells join an island only through their sides.', 'Each pair is a row change and a column change.', 'Four separate if blocks would repeat the same code.', 'Every 4-direction grid walk.'),
      N(5, 'Lists the eight ways to turn or mirror a shape.', 'Each [a, b, c, d] sends a cell (i, j) to (a·i + b·j, c·i + d·j): the four turns and their mirror images.', 'Entries are 0, 1 or −1, so each way only swaps and flips the coordinates.', 'Writing eight small functions would say the same thing with more lines.', 'Comparing shapes up to rotation and reflection.'),
      N(6, 'Creates seen, one flag per cell, all false.', 'Each land cell must belong to exactly one island.', 'Two nested map calls copy the grid\'s shape.', 'Writing 0 into the grid would destroy the caller\'s input.', 'Marking visited cells in a flood fill.'),
      N(7, 'Creates kept, the list of distinct shapes found so far.', 'Each new island is compared against these.', 'An empty array of shape texts.', 'A Set of all eight texts of each shape is what the fast method does.', 'Collecting distinct items by pairwise comparison.'),
      N(8, 'Declares r, the row being scanned.', 'Declared before the loops so the trace can show it.', 'Starts at 0; the loops reset it.', 'let inside the for header would hide it from the trace.', 'Keeping loop variables visible for tracing.'),
      N(9, 'Declares c, the column being scanned.', 'Together with r it names a cell.', 'Starts at 0; the loops reset it.', 'The same reason as r applies.', 'Keeping loop variables visible for tracing.'),
      N(10, 'Declares stack, the land cells waiting to be expanded.', 'A depth-first search collects the island.', 'Starts empty; each island refills it.', 'A queue (breadth-first) collects the same cells in another order.', 'The stack of an iterative depth-first search.'),
      N(11, 'Declares cells, the cells of the current island.', 'The shape is worked out from this list.', 'Starts empty; each island refills it.', 'Recording a path string instead only works up to translation.', 'Collecting a connected component.'),
      N(12, 'Declares cell, the land cell being expanded.', 'Its neighbours are looked at next.', 'Holds [row, column].', 'Two separate variables would also work.', 'Keeping loop values visible for tracing.'),
      N(13, 'Declares d, the move being tried.', 'Each move gives one neighbour.', 'Holds [row change, column change].', 'for (const d of dirs) would hide it from the trace.', 'Keeping loop values visible for tracing.'),
      N(14, 'Declares y, the neighbour\'s row.', 'Computed from the cell and the move.', 'Starts at 0 until the first move is tried.', 'The same reason as d applies.', 'Keeping loop values visible for tracing.'),
      N(15, 'Declares x, the neighbour\'s column.', 'Computed from the cell and the move.', 'Starts at 0 until the first move is tried.', 'The same reason as d applies.', 'Keeping loop values visible for tracing.'),
      N(16, 'Declares pts, the island\'s cells after a turn or mirror.', 'Each of the eight ways produces new coordinates.', 'Starts as an empty array.', 'Transforming cells in place would lose the original island.', 'Keeping loop values visible for tracing.'),
      N(17, 'Declares own, the island\'s shape text as it lies.', 'If no kept shape matches, this text is kept.', 'Starts as an empty string.', 'Keeping the cell list instead of text makes comparisons slower.', 'Writing a shape as text so it can be compared.'),
      N(18, 'Declares key, the shape text of one turned or mirrored copy.', 'It is compared with a kept shape.', 'Starts as an empty string.', 'Comparing cell lists directly would need sorting anyway.', 'Writing a shape as text so it can be compared.'),
      N(19, 'Declares base, the kept shape being compared with.', 'Each kept shape is tried in turn.', 'Starts as an empty string.', 'for (const base of kept) would hide it from the trace.', 'Keeping loop values visible for tracing.'),
      N(20, 'Declares w, the turn or mirror being applied.', 'Each of the eight ways is tried.', 'Starts as an empty array.', 'The same reason as base applies.', 'Keeping loop values visible for tracing.'),
      N(21, 'Declares same, whether the island matched a kept shape.', 'Only an unmatched island adds a new shape.', 'Starts false until a match is seen.', 'Breaking out of two loops at once would need a label.', 'A found flag for a nested search.'),
      N(22, 'Walks down the rows looking for unvisited land.', 'Each unvisited land cell starts a new island.', 'r runs from 0 to rows − 1.', 'Collecting land cells first works the same.', 'Finding connected components in a grid.'),
      N(23, 'Walks across the columns of row r.', 'Together with the row loop it reaches every cell.', 'c runs from 0 to cols − 1.', 'The same row-by-row choices as the row loop apply.', 'Finding connected components in a grid.'),
      N(24, 'Checks whether this cell is water or already part of an island.', 'Only new land starts an island.', 'Either test true means skip.', 'Wrapping the search in an if block nests one level deeper.', 'Skipping cells that cannot start a component.'),
      N(25, 'Skips to the next cell.', 'Water and visited land need no work.', 'continue jumps to the next column.', 'An if block around the rest reads the same.', 'Skipping cells that need no work.'),
      N(27, 'Marks the first cell of the island as seen.', 'It must not be collected twice.', 'Sets seen[r][c] to true.', 'Marking on pop instead of push can push a cell twice.', 'Starting a flood fill.'),
      N(28, 'Puts that cell on the stack.', 'The search grows from it.', 'A one-entry array [[r, c]].', 'A recursive function call does the same with the call stack.', 'Seeding a depth-first search.'),
      N(29, 'Starts an empty cell list for this island.', 'Each island\'s cells are collected separately.', 'A new empty array.', 'Clearing the old list with length = 0 would also alter what kept might share.', 'Starting a component.'),
      N(30, 'Keeps going while cells are waiting.', 'An empty stack means the whole island is collected.', 'stack.length > 0.', 'A recursive search stops when the calls return.', 'The main loop of an iterative depth-first search.'),
      N(31, 'Takes the most recently added cell.', 'pop gives depth-first order; any order collects the same island.', 'stack.pop() removes and returns the last entry.', 'shift() would make it breadth-first.', 'Popping in depth-first search.'),
      N(32, 'Adds the cell to the island.', 'The shape is built from these cells.', 'push appends [row, column].', 'Pushing on enqueue instead collects the same cells.', 'Collecting a component.'),
      N(33, 'Tries each of the four moves.', 'Any side neighbour that is land belongs to the same island.', 'for…of fills d with each move.', 'Four copies of the same code would also work.', 'Visiting grid neighbours.'),
      N(34, 'Works out the neighbour\'s row.', 'Row of the cell plus the move\'s row change.', 'cell[0] + d[0], the row plus the row change.', 'Nothing simpler gives it.', 'Moving on a grid.'),
      N(35, 'Works out the neighbour\'s column.', 'Column of the cell plus the move\'s column change.', 'cell[1] + d[1], the column plus the column change.', 'Nothing simpler gives it.', 'Moving on a grid.'),
      N(36, 'Checks the neighbour is on the map, land, and not yet seen.', 'Only new land of this island is added.', 'Bounds first, so grid[y][x] is only read inside the map.', 'Padding the map with water removes the bounds checks.', 'The guard of every flood fill.'),
      N(37, 'Marks the neighbour as seen.', 'It must be pushed only once.', 'Sets seen[y][x] to true.', 'Marking on pop can push a cell twice.', 'Marking on push.'),
      N(38, 'Pushes the neighbour onto the stack.', 'Its own neighbours are checked later.', 'push appends [y, x].', 'A recursive call would do the same.', 'Growing a depth-first search.'),
      N(42, 'Copies the island\'s cells as they lie.', 'The island\'s own text is built from an untouched copy.', 'map makes new [row, column] pairs.', 'Sorting cells directly would also work, but cells is reused below.', 'Preparing a shape for normalising.'),
      N(43, 'Sorts the cells, top row first, then left to right.', 'The same shape must always give the same text, whatever order the search found it in.', 'The comparator orders by row, then by column.', 'Sorting the final strings instead would also work.', 'Putting a set of points in a fixed order.'),
      N(44, 'Writes the shape as text, measured from its first cell.', 'Subtracting the first cell slides the shape to a fixed place, so where it sits on the map stops mattering.', 'Each cell becomes "row:column" relative to the first one; the parts are joined with spaces.', 'Subtracting the smallest row and smallest column also removes the position.', 'Normalising a shape for translation.'),
      N(45, 'Resets same: no match yet for this island.', 'Each island starts unmatched.', 'A plain assignment.', 'Forgetting this would carry over the last island\'s result.', 'Resetting a found flag.'),
      N(46, 'Tries each kept shape.', 'The island is new only if it matches none of them.', 'for…of fills base with each kept text.', 'Stopping at the first match would save work; this version keeps going.', 'Pairwise comparison against known items.'),
      N(47, 'Tries each of the eight turns and mirrors.', 'The island may match a kept shape only after being turned or flipped.', 'for…of fills w with each way.', 'Comparing only the shape as it lies would count turned copies twice.', 'Trying every symmetry.'),
      N(48, 'Turns or mirrors every cell of the island.', 'This produces one of the eight orientations.', '(i, j) becomes (w[0]·i + w[1]·j, w[2]·i + w[3]·j).', 'Turning by 90° four times and mirroring each gives the same eight.', 'Applying a rotation or reflection to points.'),
      N(49, 'Sorts the turned cells, top row first.', 'The text must not depend on the order of the cells.', 'Same comparator as before.', 'Sorting the final strings instead would also work.', 'Putting a set of points in a fixed order.'),
      N(50, 'Writes the turned shape as text from its first cell.', 'Now it can be compared with a kept shape text.', 'Same text rule as the island\'s own text.', 'Subtracting the smallest row and column also works.', 'Normalising a shape for translation.'),
      N(51, 'Checks whether this orientation equals the kept shape.', 'Equal texts mean the island is that shape, turned or mirrored.', 'String comparison.', 'Comparing sets of cells would need more code.', 'Testing for a match.'),
      N(52, 'Records that the island matches a kept shape.', 'It must not be added as a new shape.', 'Sets same to true.', 'Breaking out of both loops would save work.', 'Setting a found flag.'),
      N(56, 'Checks whether the island matched no kept shape.', 'An unmatched island is a new distinct shape.', '!same is true when no orientation matched.', 'Counting matches would also work.', 'Deciding after a nested search.'),
      N(57, 'Keeps the island\'s own text as a new shape.', 'Later islands are compared against it.', 'push appends own to kept.', 'Keeping all eight texts makes later checks a single lookup — the fast method.', 'Adding a new distinct item.'),
      N(61, 'Returns the number of distinct shapes.', 'Every island has been compared.', 'kept.length counts the shapes kept.', 'Returning the shapes themselves answers a bigger question.', 'The end of a pairwise grouping.'),
    ],
    complexity: { time: 'O(m·n + I·S·c log c)', space: 'O(m·n)', reason: 'Collecting the islands visits each cell once. Each of the I islands is then turned eight ways (each with a sort of its c cells) for every one of the S kept shapes, so the comparison work grows with islands × kept shapes.' },
  },
  optimal: {
    name: 'One canonical text per island, counted in a set',
    idea: 'Give every island a single canonical text: write all eight turned and mirrored copies as text (each slid to a fixed place) and keep the smallest. Two islands are the same shape exactly when their canonical texts are equal, so a set of canonical texts counts the distinct shapes with no pairwise comparison.',
    watch: ['seen', 'shapes', 'r', 'c', 'stack', 'cells', 'cell', 'd', 'y', 'x', 'w', 'pts', 'key', 'best'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
${WAYS_LINE}
  const seen = grid.map((row) => row.map(() => false));
  const shapes = new Set();
  let r = 0;
  let c = 0;
  let stack = [];
  let cells = [];
  let cell = [];
  let d = [];
  let y = 0;
  let x = 0;
  let w = [];
  let pts = [];
  let key = '';
  let best = '';
  for (r = 0; r < rows; r++) {
    for (c = 0; c < cols; c++) {
      if (grid[r][c] === 0 || seen[r][c]) {
        continue;
      }
      seen[r][c] = true;
      stack = [[r, c]];
      cells = [];
      while (stack.length > 0) {
        cell = stack.pop();
        cells.push(cell);
        for (d of dirs) {
          y = cell[0] + d[0];
          x = cell[1] + d[1];
          if (y >= 0 && y < rows && x >= 0 && x < cols && grid[y][x] === 1 && !seen[y][x]) {
            seen[y][x] = true;
            stack.push([y, x]);
          }
        }
      }
      best = '';
      for (w of ways) {
        pts = cells.map((p) => [w[0] * p[0] + w[1] * p[1], w[2] * p[0] + w[3] * p[1]]);
        pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
        key = pts.map((p) => (p[0] - pts[0][0]) + ':' + (p[1] - pts[0][1])).join(' ');
        if (best === '' || key < best) {
          best = key;
        }
      }
      shapes.add(best);
    }
  }
  return shapes.size;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Bounds checks need the height of the map.', 'grid.length counts the rows.', 'Reading grid.length in every check repeats the lookup.', 'Setting up a grid search.'),
      N(3, 'Reads the number of columns.', 'Bounds checks need the width of the map.', 'Every row has the same width, so row 0 is enough.', 'Per-row widths are only needed for ragged grids.', 'Setting up a grid search.'),
      N(4, 'Lists the four moves: down, up, right, left.', 'Land cells join an island only through their sides.', 'Each pair is a row change and a column change.', 'Four separate if blocks would repeat the same code.', 'Every 4-direction grid walk.'),
      N(5, 'Lists the eight ways to turn or mirror a shape.', 'Each [a, b, c, d] sends a cell (i, j) to (a·i + b·j, c·i + d·j): the four turns and their mirror images.', 'Entries are 0, 1 or −1, so each way only swaps and flips the coordinates.', 'Writing eight small functions would say the same thing with more lines.', 'Comparing shapes up to rotation and reflection.'),
      N(6, 'Creates seen, one flag per cell, all false.', 'Each land cell must belong to exactly one island.', 'Two nested map calls copy the grid\'s shape.', 'Writing 0 into the grid would destroy the caller\'s input.', 'Marking visited cells in a flood fill.'),
      N(7, 'Creates shapes, the set of canonical texts.', 'Equal shapes give equal texts, so the set keeps one per distinct shape.', 'new Set() ignores repeated texts.', 'A list with an includes check also works but is slower.', 'Counting distinct items with a set.'),
      N(8, 'Declares r, the row being scanned.', 'Declared before the loops so the trace can show it.', 'Starts at 0; the loops reset it.', 'let inside the for header would hide it from the trace.', 'Keeping loop variables visible for tracing.'),
      N(9, 'Declares c, the column being scanned.', 'Together with r it names a cell.', 'Starts at 0; the loops reset it.', 'The same reason as r applies.', 'Keeping loop variables visible for tracing.'),
      N(10, 'Declares stack, the land cells waiting to be expanded.', 'A depth-first search collects the island.', 'Starts empty; each island refills it.', 'A queue (breadth-first) collects the same cells in another order.', 'The stack of an iterative depth-first search.'),
      N(11, 'Declares cells, the cells of the current island.', 'The shape is worked out from this list.', 'Starts empty; each island refills it.', 'Recording a path string instead only works up to translation.', 'Collecting a connected component.'),
      N(12, 'Declares cell, the land cell being expanded.', 'Its neighbours are looked at next.', 'Holds [row, column].', 'Two separate variables would also work.', 'Keeping loop values visible for tracing.'),
      N(13, 'Declares d, the move being tried.', 'Each move gives one neighbour.', 'Holds [row change, column change].', 'for (const d of dirs) would hide it from the trace.', 'Keeping loop values visible for tracing.'),
      N(14, 'Declares y, the neighbour\'s row.', 'Computed from the cell and the move.', 'Starts at 0 until the first move is tried.', 'The same reason as d applies.', 'Keeping loop values visible for tracing.'),
      N(15, 'Declares x, the neighbour\'s column.', 'Computed from the cell and the move.', 'Starts at 0 until the first move is tried.', 'The same reason as d applies.', 'Keeping loop values visible for tracing.'),
      N(16, 'Declares w, the turn or mirror being applied.', 'Each of the eight ways is tried for every island.', 'Starts as an empty array.', 'for (const w of ways) would hide it from the trace.', 'Keeping loop values visible for tracing.'),
      N(17, 'Declares pts, the island\'s cells after a turn or mirror.', 'Each way produces new coordinates.', 'Starts as an empty array.', 'Transforming cells in place would lose the original island.', 'Keeping loop values visible for tracing.'),
      N(18, 'Declares key, the text of one orientation.', 'It is compared with the best text so far.', 'Starts as an empty string.', 'Comparing cell lists directly would need a custom order.', 'Writing a shape as text so it can be compared.'),
      N(19, 'Declares best, the smallest text among the eight.', 'The smallest one is the island\'s canonical text.', 'Starts as an empty string meaning none yet.', 'The largest would work equally well, as long as it is always the same rule.', 'Choosing one representative of a group.'),
      N(20, 'Walks down the rows looking for unvisited land.', 'Each unvisited land cell starts a new island.', 'r runs from 0 to rows − 1.', 'Collecting land cells first works the same.', 'Finding connected components in a grid.'),
      N(21, 'Walks across the columns of row r.', 'Together with the row loop it reaches every cell.', 'c runs from 0 to cols − 1.', 'The same row-by-row choices as the row loop apply.', 'Finding connected components in a grid.'),
      N(22, 'Checks whether this cell is water or already part of an island.', 'Only new land starts an island.', 'Either test true means skip.', 'Wrapping the search in an if block nests one level deeper.', 'Skipping cells that cannot start a component.'),
      N(23, 'Skips to the next cell.', 'Water and visited land need no work.', 'continue jumps to the next column.', 'An if block around the rest reads the same.', 'Skipping cells that need no work.'),
      N(25, 'Marks the first cell of the island as seen.', 'It must not be collected twice.', 'Sets seen[r][c] to true.', 'Marking on pop instead of push can push a cell twice.', 'Starting a flood fill.'),
      N(26, 'Puts that cell on the stack.', 'The search grows from it.', 'A one-entry array [[r, c]].', 'A recursive function call does the same with the call stack.', 'Seeding a depth-first search.'),
      N(27, 'Starts an empty cell list for this island.', 'Each island\'s cells are collected separately.', 'A new empty array.', 'Reusing the old array would mix two islands.', 'Starting a component.'),
      N(28, 'Keeps going while cells are waiting.', 'An empty stack means the whole island is collected.', 'stack.length > 0 means work remains.', 'A recursive search stops when the calls return.', 'The main loop of an iterative depth-first search.'),
      N(29, 'Takes the most recently added cell.', 'pop gives depth-first order; any order collects the same island.', 'stack.pop() removes and returns the last entry.', 'shift() would make it breadth-first.', 'Popping in depth-first search.'),
      N(30, 'Adds the cell to the island.', 'The shape is built from these cells.', 'push appends [row, column].', 'Pushing on enqueue instead collects the same cells.', 'Collecting a component.'),
      N(31, 'Tries each of the four moves.', 'Any side neighbour that is land belongs to the same island.', 'for…of fills d with each move.', 'Four copies of the same code would also work.', 'Visiting grid neighbours.'),
      N(32, 'Works out the neighbour\'s row.', 'Row of the cell plus the move\'s row change.', 'cell[0] + d[0], the row plus the row change.', 'Nothing simpler gives it.', 'Moving on a grid.'),
      N(33, 'Works out the neighbour\'s column.', 'Column of the cell plus the move\'s column change.', 'cell[1] + d[1], the column plus the column change.', 'Nothing simpler gives it.', 'Moving on a grid.'),
      N(34, 'Checks the neighbour is on the map, land, and not yet seen.', 'Only new land of this island is added.', 'Bounds first, so grid[y][x] is only read inside the map.', 'Padding the map with water removes the bounds checks.', 'The guard of every flood fill.'),
      N(35, 'Marks the neighbour as seen.', 'It must be pushed only once.', 'Sets seen[y][x] to true.', 'Marking on pop can push a cell twice.', 'Marking on push.'),
      N(36, 'Pushes the neighbour onto the stack.', 'Its own neighbours are checked later.', 'push appends [y, x].', 'A recursive call would do the same.', 'Growing a depth-first search.'),
      N(40, 'Resets best: no orientation written yet.', 'Each island picks its own smallest text.', 'The empty string means "none yet".', 'Starting with the first orientation\'s text needs that text first.', 'Starting a running minimum.'),
      N(41, 'Tries each of the eight turns and mirrors.', 'The canonical text must be the same whichever way the island lies.', 'for…of fills w with each way.', 'Fewer ways (turns only) would count mirror images as different.', 'Trying every symmetry.'),
      N(42, 'Turns or mirrors every cell of the island.', 'This produces one of the eight orientations.', '(i, j) becomes (w[0]·i + w[1]·j, w[2]·i + w[3]·j).', 'Turning by 90° four times and mirroring each gives the same eight.', 'Applying a rotation or reflection to points.'),
      N(43, 'Sorts the turned cells, top row first, then left to right.', 'The text must not depend on the order of the cells.', 'The comparator orders by row, then by column.', 'Sorting the final strings instead would also work.', 'Putting a set of points in a fixed order.'),
      N(44, 'Writes this orientation as text, measured from its first cell.', 'Subtracting the first cell slides the shape to a fixed place, so position stops mattering.', 'Each cell becomes "row:column" relative to the first; parts are joined with spaces.', 'Subtracting the smallest row and column also removes the position.', 'Normalising a shape for translation.'),
      N(45, 'Checks whether this text is the first or smaller than the best.', 'The smallest of the eight is the same for every copy of the shape.', 'String comparison with <.', 'Any fixed rule that picks one of the eight works.', 'Choosing a canonical form.'),
      N(46, 'Records this text as the best so far.', 'It is the smallest orientation seen for this island.', 'A plain assignment.', 'Keeping all eight in the set would also work, with a different counting rule.', 'Updating a running minimum.'),
      N(49, 'Adds the island\'s canonical text to the set.', 'A repeated shape adds nothing new.', 'Set.add ignores a text already present.', 'A map from text to count would also tell how often each shape occurs.', 'Counting distinct items with a set.'),
      N(52, 'Returns the number of distinct shapes.', 'Every island has added its canonical text.', 'shapes.size counts the texts.', 'Returning the texts answers a bigger question.', 'The end of counting distinct items.'),
    ],
    complexity: { time: 'O(m·n·log(m·n))', space: 'O(m·n)', reason: 'Each cell is collected once; each island of c cells is turned eight times with a sort of c log c, and the c values add up to at most m·n. The seen table, the stack and the texts take O(m·n).' },
  },
  teaching: {
    statement: 'A map is a grid of land (1) and water (0). An island is a group of land cells joined through their sides. Two islands have the same shape if one can be moved onto the other after turning it by 90°, 180° or 270°, mirroring it, or both. Count how many different island shapes there are.',
    inputFormat: 'grid: one row per line, 1 for land and 0 for water; every row the same width.',
    outputFormat: 'One whole number: the number of island shapes that remain different after allowing turns and mirror images.',
    intuition: 'An island has eight orientations. If every island is described by one chosen orientation — say the one whose text comes first in dictionary order — then two islands are the same shape exactly when those chosen texts are equal.',
    bruteForce: 'Keep a list of distinct shapes; compare every new island, in all eight orientations, with every kept shape: work grows with islands × kept shapes.',
    optimal: 'Compute one canonical text per island (the smallest of its eight normalised orientations) and put it in a set; the set size is the answer: O(m·n·log(m·n)).',
    edgeCases: ['No land at all → 0.', 'A single land cell → 1.', 'Mirror images of an L shape are the same shape here (unlike in the first Distinct Islands problem).', 'Islands of different sizes can never match.'],
    mistakes: ['Only handling turns and forgetting mirror images (or the other way round).', 'Building the text without sorting the cells, so the search order changes the text.', 'Forgetting to slide each orientation to a fixed place before writing it.', 'Using diagonal neighbours when building islands.'],
    hints: ['How many different ways can a shape lie after turning and mirroring?', 'If you could pick one of those ways for every island by a fixed rule, how would you compare two islands?', 'What must you do to the coordinates so that where the island sits on the map does not matter?'],
    interview: 'Start from the first Distinct Islands problem (translation only), then explain the eight symmetries as coordinate swaps and sign flips. Say how you normalise: sort the cells and subtract the first one. Pick the smallest of the eight texts as the canonical form and count a set.',
  },
  examples: [
    { name: 'A turned L and a single cell', raw: { grid: '1 1 0 0 1\n1 0 0 0 1\n0 0 0 1 1\n1 0 0 0 0\n1 1 0 1 0' }, why: 'The two three-cell L shapes are turns of each other and count once; the four-cell hook and the single cell are different, so the answer is 3.' },
    { name: 'Mirror images', raw: { grid: '1 1 0 1 1\n0 1 0 1 0\n0 1 0 1 0' }, why: 'The two hooks are mirror images of each other, so they are the same shape: 1. Allowing only sliding would give 2.' },
    { name: 'Lines of two lengths', raw: { grid: '1 1 1\n0 0 0\n1 0 1\n1 0 1\n1 0 0' }, why: 'A flat line of three and an upright line of three are the same shape turned; the line of two is different: 2.' },
    { name: 'All water', raw: { grid: '0 0\n0 0' }, why: 'No land means no islands: 0.' },
    { name: 'One cell', raw: { grid: '1' }, why: 'The smallest map with land: one island, one shape.' },
  ],
  generate(rand) {
    const big = rand() < 0.15;
    const rows = randInt(rand, big ? 4 : 1, big ? 5 : 3);
    const cols = randInt(rand, big ? 4 : 1, big ? 5 : 3);
    const p = 0.3 + rand() * 0.35;
    return { grid: gridText(Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < p ? 1 : 0)))) };
  },
});
