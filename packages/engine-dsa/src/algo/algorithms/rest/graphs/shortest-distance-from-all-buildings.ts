import type { Parsed, Viz } from '../../../types.js';
import { type Cell, cellViz, gridOf, gridText } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const MAX_CELLS = 12;

const header = solveNote(
  'returns the smallest total walking distance from one empty lot to every building, or -1 if no lot reaches them all',
  'grid (0 = empty lot, 1 = building, 2 = obstacle)',
  'A plain function is enough; each search keeps its own seen table and queue.',
  'Choosing a site that is close to everything that matters: a depot for several shops, a meeting point for friends.',
);

const isGrid = (v: unknown): v is number[][] => Array.isArray(v) && v.every((row) => Array.isArray(row));
const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const { grid } = input;
  const seen = isGrid(v['seen']) ? (v['seen'] as unknown[][]) : null;
  const reach = isGrid(v['reach']) ? v['reach'] : null;
  const sums = isGrid(v['sum']) ? v['sum'] : null;
  const total = at(v['total']) ?? 0;
  const y = at(v['y']);
  const x = at(v['x']);
  const r = at(v['r']);
  const c = at(v['c']);
  const queue = Array.isArray(v['queue']) ? (v['queue'] as unknown[]) : [];
  const head = at(v['head']) ?? 0;
  const inside = (a: number | null, b: number | null): a is number => a !== null && b !== null && a >= 0 && b >= 0 && a < grid.length && b < (grid[0]?.length ?? 0);
  const waiting = queue.slice(head).flatMap((q) => (Array.isArray(q) && typeof q[0] === 'number' && typeof q[1] === 'number' ? [[q[0], q[1]] as Cell] : []));
  return cellViz(grid, {
    text: (val, i, j) => {
      if (val === 1) return 'B';
      if (val === 2) return '#';
      if (reach !== null && sums !== null) return (reach[i]?.[j] ?? 0) > 0 ? `${S(sums[i]?.[j] ?? 0)}/${S(reach[i]?.[j] ?? 0)}` : '·';
      return r === i && c === j ? 'start' : '·';
    },
    tone: (val, i, j) => {
      if (val === 2) return 'off';
      if (val === 1) return seen?.[i]?.[j] === true ? 'done' : 'muted';
      if (reach !== null) return (reach[i]?.[j] ?? 0) === total && total > 0 ? 'done' : seen?.[i]?.[j] === true ? 'on' : 'plain';
      return seen?.[i]?.[j] === true ? 'on' : 'plain';
    },
    current: inside(y, x) && x !== null ? [y, x] : inside(r, c) && c !== null ? [r, c] : null,
    waiting,
  });
}

export const shortestDistanceFromAllBuildings = problem<In, number>({
  id: 'shortest-distance-from-all-buildings',
  title: 'Shortest Distance from All Buildings',
  source: restCredit(326, 'Shortest Distance from All Buildings', [
    tufPage('shortest-distance-from-all-buildings', 'Shortest Distance from All Buildings'),
    doocs(317, 'Shortest Distance from All Buildings'),
    leetcode('shortest-distance-from-all-buildings', 317, 'Shortest Distance from All Buildings'),
  ]),
  family: 'graph',
  catalogueIds: ['t0326'],
  fields: [
    { name: 'grid', label: 'Map', hint: `One row per line, digits 0 (empty lot), 1 (building), 2 (obstacle). Up to 4 rows and 4 columns, at most ${S(MAX_CELLS)} cells, at least one building.`, multiline: true },
  ],
  limits: `1–4 rows, 1–4 columns, at most ${S(MAX_CELLS)} cells, at least one building. (The original allows 50 × 50; this size keeps every search of the slow method under the step budget.)`,
  parse(raw): Parsed<In> {
    const g = gridOf(raw['grid'], 'grid', { maxR: 4, maxC: 4, lo: 0, hi: 2 });
    if (!g.ok) return g;
    const cells = g.input.length * (g.input[0]?.length ?? 0);
    if (cells > MAX_CELLS) return err('grid', `${S(cells)} cells is over the limit of ${S(MAX_CELLS)}; make the map smaller.`);
    if (!g.input.some((row) => row.includes(1))) return err('grid', 'The map needs at least one building (a 1).');
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const R = grid.length;
    const C = grid[0]?.length ?? 0;
    const cells = R * C;
    const kind = (k: number): number => grid[Math.floor(k / C)]?.[k % C] ?? 2;
    const d: number[][] = Array.from({ length: cells }, (_, i) => Array.from({ length: cells }, (_, j) => (i === j ? 0 : Infinity)));
    for (let k = 0; k < cells; k++) {
      for (let j = 0; j < cells; j++) {
        const near = Math.abs(Math.floor(k / C) - Math.floor(j / C)) + Math.abs((k % C) - (j % C)) === 1;
        if (near && kind(k) !== 2 && kind(j) !== 2 && (kind(k) === 0 || kind(j) === 0)) d[k]![j] = 1;
      }
    }
    for (let m = 0; m < cells; m++) {
      if (kind(m) !== 0) continue;
      for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) d[i]![j] = Math.min(d[i]![j]!, d[i]![m]! + d[m]![j]!);
    }
    const houses = Array.from({ length: cells }, (_, k) => k).filter((k) => kind(k) === 1);
    let best = Infinity;
    for (let k = 0; k < cells; k++) {
      if (kind(k) !== 0) continue;
      const total = houses.reduce((a, h) => a + d[k]![h]!, 0);
      best = Math.min(best, total);
    }
    return Number.isFinite(best) ? best : -1;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'A search from every empty lot',
    idea: 'For each empty lot, run a breadth-first search over the map. Each building it meets adds its distance; buildings and obstacles cannot be walked through. A lot that meets every building is a candidate; keep the smallest total.',
    watch: ['total', 'r', 'c', 'best', 'seen', 'queue', 'head', 'cell', 'd', 'y', 'x', 'found', 'sum'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let total = 0;
  let r = 0;
  let c = 0;
  for (r = 0; r < rows; r++) {
    for (c = 0; c < cols; c++) {
      if (grid[r][c] === 1) {
        total++;
      }
    }
  }
  let best = -1;
  let seen = [];
  let queue = [];
  let head = 0;
  let cell = [];
  let d = [];
  let y = 0;
  let x = 0;
  let found = 0;
  let sum = 0;
  for (r = 0; r < rows; r++) {
    for (c = 0; c < cols; c++) {
      if (grid[r][c] !== 0) {
        continue;
      }
      seen = grid.map((row) => row.map(() => false));
      seen[r][c] = true;
      queue = [[r, c, 0]];
      head = 0;
      found = 0;
      sum = 0;
      while (head < queue.length) {
        cell = queue[head];
        head++;
        for (d of dirs) {
          y = cell[0] + d[0];
          x = cell[1] + d[1];
          if (y >= 0 && y < rows && x >= 0 && x < cols && !seen[y][x] && grid[y][x] !== 2) {
            seen[y][x] = true;
            if (grid[y][x] === 1) {
              found++;
              sum += cell[2] + 1;
            } else {
              queue.push([y, x, cell[2] + 1]);
            }
          }
        }
      }
      if (found === total && (best === -1 || sum < best)) {
        best = sum;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Bounds checks need the height of the map.', 'grid.length counts the rows.', 'Reading grid.length in every check works but repeats the lookup.', 'Setting up a grid search.'),
      N(3, 'Reads the number of columns.', 'Bounds checks need the width of the map.', 'Every row has the same width, so row 0 is enough.', 'Reading the width of each row separately is only needed for ragged grids.', 'Setting up a grid search.'),
      N(4, 'Lists the four moves: down, up, right, left.', 'You may only walk to the four side neighbours, never diagonally.', 'Each pair is a row change and a column change.', 'Writing four separate if blocks repeats the same code four times.', 'Every 4-direction grid walk.'),
      N(5, 'Starts the building count at 0.', 'A lot is only valid if its search meets every building, so the total must be known.', 'A plain counter.', 'Counting during the searches would be too late for the comparison.', 'Counting targets before a search.'),
      N(6, 'Declares r, the row being scanned.', 'Declared before the loops so the trace can show it.', 'Starts at 0; the loops reset it.', 'let inside the for header would hide it from the trace.', 'Keeping loop variables visible for tracing.'),
      N(7, 'Declares c, the column being scanned.', 'Together with r it names a cell.', 'Starts at 0; the loops reset it.', 'Same reason as r.', 'Keeping loop variables visible for tracing.'),
      N(8, 'Walks down the rows to count buildings.', 'Every cell must be looked at once.', 'r runs from 0 to rows − 1.', 'grid.flat().filter(...) counts in one line but hides the steps.', 'Scanning a grid row by row.'),
      N(9, 'Walks across the columns of row r.', 'Together with the row loop it visits every cell.', 'c runs from 0 to cols − 1.', 'The same row-by-row choices as the row loop apply.', 'Scanning a grid row by row.'),
      N(10, 'Checks whether this cell is a building.', 'Only buildings are counted.', 'Compares the cell with 1.', 'Nothing simpler identifies a building.', 'Filtering cells by type.'),
      N(11, 'Adds one to the building count.', 'One more building every lot must reach.', 'total++ increases the counter.', 'total += 1 is the same.', 'Counting items of one kind in a grid.'),
      N(15, 'Starts best at -1, meaning no valid lot yet.', 'If no lot reaches every building, -1 is the answer.', 'A plain assignment.', 'Infinity would also work, then be turned into -1 at the end.', 'A running minimum with a "none" value.'),
      N(16, 'Declares seen, the visited table of one search.', 'Each search needs a fresh table so cells are counted once.', 'Starts empty; each search builds a full table.', 'One shared table would let one search block the next.', 'Keeping loop values visible for tracing.'),
      N(17, 'Declares queue, the cells waiting to be expanded.', 'Breadth-first search expands cells in order of distance.', 'Each entry is [row, column, distance].', 'A separate distance table would also work.', 'The queue of breadth-first search.'),
      N(18, 'Declares head, the index of the next cell to expand.', 'Reading with an index avoids the slow shift() on arrays.', 'Starts at 0 for each search.', 'queue.shift() reads better but costs O(n) per call.', 'An array used as a queue.'),
      N(19, 'Declares cell, the cell being expanded.', 'Its neighbours are looked at next.', 'Holds [row, column, distance].', 'Three separate variables would also work.', 'Keeping loop values visible for tracing.'),
      N(20, 'Declares d, the move being tried.', 'Each of the four moves gives one neighbour.', 'Holds [row change, column change].', 'for (const d of dirs) would hide it from the trace.', 'Keeping loop values visible for tracing.'),
      N(21, 'Declares y, the neighbour\'s row.', 'Computed from the cell and the move.', 'Starts at 0 until the first move is tried.', 'Same reason as d.', 'Keeping loop values visible for tracing.'),
      N(22, 'Declares x, the neighbour\'s column.', 'Computed from the cell and the move.', 'Starts at 0 until the first move is tried.', 'Same reason as d.', 'Keeping loop values visible for tracing.'),
      N(23, 'Declares found, the buildings met by the current search.', 'A lot only counts if it meets all of them.', 'Reset to 0 for each search.', 'A set of building cells would also work, at more cost.', 'Counting targets reached.'),
      N(24, 'Declares sum, the total distance of the current search.', 'This is the score of the current lot.', 'Reset to 0 for each search.', 'Storing every distance and adding later gives the same total.', 'Scoring a candidate.'),
      N(25, 'Walks down the rows looking for empty lots.', 'Every empty lot is a candidate site.', 'r runs over all rows again.', 'Collecting the empty cells first would split the work in two loops.', 'Trying every candidate.'),
      N(26, 'Walks across the columns of row r.', 'Together with the row loop it reaches every cell.', 'c runs over all columns.', 'The same row-by-row choices as the row loop apply.', 'Trying every candidate.'),
      N(27, 'Checks whether this cell is not an empty lot.', 'Only empty lots may be chosen.', 'Any value other than 0 is a building or an obstacle.', 'Wrapping the search in if (grid[r][c] === 0) nests one level deeper.', 'Skipping cells that are not candidates.'),
      N(28, 'Skips to the next cell.', 'Buildings and obstacles cannot be chosen.', 'continue jumps to the next column.', 'An else block around the search reads the same.', 'Skipping non-candidates.'),
      N(30, 'Makes a fresh seen table, all false.', 'This search must not be blocked by the previous one.', 'Two nested map calls copy the grid\'s shape with false values.', 'Reusing one table with a search stamp saves the copying.', 'Starting a new breadth-first search.'),
      N(31, 'Marks the start lot as seen.', 'The search must never walk back into it.', 'Sets seen[r][c] to true.', 'Marking on dequeue instead of enqueue can queue a cell twice.', 'Starting a new breadth-first search.'),
      N(32, 'Puts the start lot in the queue at distance 0.', 'The search grows outward from here.', 'A one-entry array [[r, c, 0]].', 'A separate distance table would also work.', 'Seeding a breadth-first search.'),
      N(33, 'Resets head to the front of the new queue.', 'The new queue starts at index 0.', 'A plain assignment.', 'Forgetting this would skip the start cell.', 'Starting a queue.'),
      N(34, 'Resets the count of buildings met.', 'The new lot has met none yet.', 'A plain assignment.', 'Forgetting this would carry over the last lot\'s count.', 'Resetting per-candidate state.'),
      N(35, 'Resets the distance total.', 'The new lot has walked nowhere yet.', 'A plain assignment.', 'Forgetting this would carry over the last lot\'s total.', 'Resetting per-candidate state.'),
      N(36, 'Keeps going while cells are waiting.', 'When the queue is used up, every reachable cell has been met.', 'head < queue.length means unread entries remain.', 'Checking queue.length > 0 is the shift() form.', 'The main loop of breadth-first search.'),
      N(37, 'Takes the next waiting cell.', 'Cells come out in order of distance from the start lot.', 'queue[head] reads it without removing it.', 'shift() removes it but costs more.', 'Dequeuing in breadth-first search.'),
      N(38, 'Moves head past that cell.', 'The next read must take the following cell.', 'head++ moves the read position by one.', 'shift() would do this implicitly.', 'Advancing an index-based queue.'),
      N(39, 'Tries each of the four moves.', 'Every side neighbour might be the next step.', 'for…of fills d with each move.', 'Four copies of the same code would also work.', 'Visiting grid neighbours.'),
      N(40, 'Works out the neighbour\'s row.', 'Row of the cell plus the move\'s row change.', 'cell[0] + d[0], the row plus the row change.', 'Nothing simpler gives it.', 'Moving on a grid.'),
      N(41, 'Works out the neighbour\'s column.', 'Column of the cell plus the move\'s column change.', 'cell[1] + d[1], the column plus the column change.', 'Nothing simpler gives it.', 'Moving on a grid.'),
      N(42, 'Checks the neighbour is on the map, unseen, and not an obstacle.', 'Off-map cells, seen cells and obstacles are never entered.', 'Bounds first, so seen[y][x] is only read inside the map.', 'Padding the map with obstacles would remove the bounds checks.', 'The guard of every grid search.'),
      N(43, 'Marks the neighbour as seen.', 'It must be counted or queued only once.', 'Sets seen[y][x] to true.', 'Marking when expanded instead can queue a cell twice.', 'Marking on enqueue.'),
      N(44, 'Checks whether the neighbour is a building.', 'A building is a destination, not a place to walk through.', 'Compares the cell with 1.', 'Queuing buildings would let paths pass through them, which is not allowed.', 'Treating targets as dead ends.'),
      N(45, 'Counts one more building met.', 'All buildings must be met for the lot to count.', 'found++ adds one to the count.', 'A set of met buildings would also work.', 'Counting targets reached.'),
      N(46, 'Adds this building\'s distance to the total.', 'The building is one step beyond the current cell.', 'cell[2] + 1 is its distance from the lot.', 'Storing distances per building and adding later gives the same total.', 'Scoring a candidate.'),
      N(48, 'Queues the empty neighbour one step further away.', 'Paths may continue through empty lots.', 'push adds [y, x, distance + 1] at the back.', 'A distance table instead of the third entry also works.', 'Growing a breadth-first search.'),
      N(53, 'Checks the lot met every building and beats the best so far.', 'Only lots that reach all buildings are allowed, and the smallest total wins.', 'found === total, then best unset or sum smaller.', 'Using <= would keep the later of equal lots; the total is the same.', 'Keeping the best valid candidate.'),
      N(54, 'Records this lot\'s total as the best.', 'It is the smallest valid total seen so far.', 'A plain assignment.', 'Storing the cell too would say where to build.', 'Updating a running minimum.'),
      N(58, 'Returns the smallest total, or -1.', 'Every lot has been tried.', 'best is still -1 when no lot reached every building.', 'Returning the cell instead answers a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O((m·n)²)', space: 'O(m·n)', reason: 'A full breadth-first search of the m × n map runs from each of up to m·n empty lots; each search keeps its own seen table and queue.' },
  },
  optimal: {
    name: 'A search from every building, adding up per lot',
    idea: 'Turn the searches around: run one breadth-first search from each building instead of from each lot. Every lot it reaches adds the distance to its running sum and one to its reach count. A lot whose reach count equals the number of buildings is valid; the smallest sum among those is the answer.',
    watch: ['reach', 'sum', 'total', 'r', 'c', 'seen', 'queue', 'head', 'cell', 'd', 'y', 'x', 'best'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const reach = grid.map((row) => row.map(() => 0));
  const sum = grid.map((row) => row.map(() => 0));
  let total = 0;
  let r = 0;
  let c = 0;
  let seen = [];
  let queue = [];
  let head = 0;
  let cell = [];
  let d = [];
  let y = 0;
  let x = 0;
  for (r = 0; r < rows; r++) {
    for (c = 0; c < cols; c++) {
      if (grid[r][c] !== 1) {
        continue;
      }
      total++;
      seen = grid.map((row) => row.map(() => false));
      seen[r][c] = true;
      queue = [[r, c, 0]];
      head = 0;
      while (head < queue.length) {
        cell = queue[head];
        head++;
        for (d of dirs) {
          y = cell[0] + d[0];
          x = cell[1] + d[1];
          if (y >= 0 && y < rows && x >= 0 && x < cols && !seen[y][x] && grid[y][x] === 0) {
            seen[y][x] = true;
            reach[y][x]++;
            sum[y][x] += cell[2] + 1;
            queue.push([y, x, cell[2] + 1]);
          }
        }
      }
    }
  }
  let best = -1;
  for (r = 0; r < rows; r++) {
    for (c = 0; c < cols; c++) {
      if (grid[r][c] === 0 && reach[r][c] === total && (best === -1 || sum[r][c] < best)) {
        best = sum[r][c];
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Bounds checks need the height of the map.', 'grid.length counts the rows.', 'Reading grid.length in every check repeats the lookup.', 'Setting up a grid search.'),
      N(3, 'Reads the number of columns.', 'Bounds checks need the width of the map.', 'Every row has the same width, so row 0 is enough.', 'Per-row widths are only needed for ragged grids.', 'Setting up a grid search.'),
      N(4, 'Lists the four moves: down, up, right, left.', 'Walking is only allowed to side neighbours.', 'Each pair is a row change and a column change.', 'Four separate if blocks would repeat the same code.', 'Every 4-direction grid walk.'),
      N(5, 'Creates reach, how many buildings have reached each lot.', 'A lot is valid only when every building\'s search reached it.', 'Two nested map calls copy the grid\'s shape with zeros.', 'A list of sets of building ids per lot would also work, with more memory.', 'Accumulating results from several searches.'),
      N(6, 'Creates sum, the total distance from the buildings to each lot.', 'Each building\'s search adds its distance here.', 'Same shape as the grid, all zeros.', 'Storing every distance separately and adding at the end costs more memory.', 'Accumulating results from several searches.'),
      N(7, 'Starts the building count at 0.', 'It is counted while the searches start, and compared with reach at the end.', 'A plain counter.', 'Counting in a separate pass first also works.', 'Counting sources.'),
      N(8, 'Declares r, the row being scanned.', 'Declared before the loops so the trace can show it.', 'Starts at 0; the loops reset it.', 'let inside the for header would hide it from the trace.', 'Keeping loop variables visible for tracing.'),
      N(9, 'Declares c, the column being scanned.', 'Together with r it names a cell.', 'Starts at 0; the loops reset it.', 'Same reason as r.', 'Keeping loop variables visible for tracing.'),
      N(10, 'Declares seen, the visited table of one search.', 'Each building\'s search needs a fresh table.', 'Starts empty; each search builds a full table.', 'Stamping cells with the search number avoids rebuilding the table.', 'Keeping loop values visible for tracing.'),
      N(11, 'Declares queue, the cells waiting to be expanded.', 'Breadth-first search expands cells in order of distance.', 'Each entry is [row, column, distance].', 'A separate distance table would also work.', 'The queue of breadth-first search.'),
      N(12, 'Declares head, the index of the next cell to expand.', 'Reading with an index avoids the slow shift().', 'Starts at 0 for each search.', 'queue.shift() reads better but costs O(n) per call.', 'An array used as a queue.'),
      N(13, 'Declares cell, the cell being expanded.', 'Its neighbours are looked at next.', 'Holds [row, column, distance].', 'Three separate variables would also work.', 'Keeping loop values visible for tracing.'),
      N(14, 'Declares d, the move being tried.', 'Each of the four moves gives one neighbour.', 'Holds [row change, column change].', 'for (const d of dirs) would hide it from the trace.', 'Keeping loop values visible for tracing.'),
      N(15, 'Declares y, the neighbour\'s row.', 'Computed from the cell and the move.', 'Starts at 0 until the first move is tried.', 'Same reason as d.', 'Keeping loop values visible for tracing.'),
      N(16, 'Declares x, the neighbour\'s column.', 'Computed from the cell and the move.', 'Starts at 0 until the first move is tried.', 'Same reason as d.', 'Keeping loop values visible for tracing.'),
      N(17, 'Walks down the rows looking for buildings.', 'Every building starts its own search.', 'r runs from 0 to rows − 1.', 'Collecting the buildings first into a list also works.', 'Running one search per source.'),
      N(18, 'Walks across the columns of row r.', 'Together with the row loop it reaches every cell.', 'c runs from 0 to cols − 1.', 'The same row-by-row choices as the row loop apply.', 'Running one search per source.'),
      N(19, 'Checks whether this cell is not a building.', 'Only buildings start searches.', 'Any value other than 1 is skipped.', 'Wrapping the search in if (grid[r][c] === 1) nests one level deeper.', 'Skipping cells that are not sources.'),
      N(20, 'Skips to the next cell.', 'Lots and obstacles do not start searches.', 'continue jumps to the next column.', 'An if block around the search reads the same.', 'Skipping non-sources.'),
      N(22, 'Counts this building.', 'At the end a valid lot must have been reached this many times.', 'total++ adds one to the count.', 'Counting in a separate pass first also works.', 'Counting sources.'),
      N(23, 'Makes a fresh seen table, all false.', 'This search must not be blocked by the previous building\'s search.', 'Two nested map calls with false.', 'A search stamp saves the copying.', 'Starting a new breadth-first search.'),
      N(24, 'Marks the building\'s own cell as seen.', 'The search must never walk back into it.', 'Sets seen[r][c] to true.', 'Marking on dequeue instead can queue a cell twice.', 'Starting a new breadth-first search.'),
      N(25, 'Puts the building in the queue at distance 0.', 'Its search grows outward from here.', 'A one-entry array [[r, c, 0]].', 'A separate distance table would also work.', 'Seeding a breadth-first search.'),
      N(26, 'Resets head to the front of the new queue.', 'The new queue starts at index 0.', 'A plain assignment.', 'Forgetting this would skip the building itself.', 'Starting a queue.'),
      N(27, 'Keeps going while cells are waiting.', 'When the queue is used up, every lot this building can reach has been met.', 'head < queue.length means unread entries remain.', 'Checking queue.length > 0 is the shift() form.', 'The main loop of breadth-first search.'),
      N(28, 'Takes the next waiting cell.', 'Cells come out in order of distance from the building.', 'queue[head] reads it without removing it.', 'shift() removes it but costs more.', 'Dequeuing in breadth-first search.'),
      N(29, 'Moves head past that cell.', 'The next read must take the following cell.', 'head++ moves the read position by one.', 'shift() would do this implicitly.', 'Advancing an index-based queue.'),
      N(30, 'Tries each of the four moves.', 'Every side neighbour might be the next step.', 'for…of fills d with each move.', 'Four copies of the same code would also work.', 'Visiting grid neighbours.'),
      N(31, 'Works out the neighbour\'s row.', 'Row of the cell plus the move\'s row change.', 'cell[0] + d[0], the row plus the row change.', 'Nothing simpler gives it.', 'Moving on a grid.'),
      N(32, 'Works out the neighbour\'s column.', 'Column of the cell plus the move\'s column change.', 'cell[1] + d[1], the column plus the column change.', 'Nothing simpler gives it.', 'Moving on a grid.'),
      N(33, 'Checks the neighbour is on the map, unseen, and an empty lot.', 'Searches only walk through empty lots; other buildings and obstacles block the way.', 'Bounds first, so seen[y][x] is only read inside the map.', 'Padding the map with obstacles would remove the bounds checks.', 'The guard of every grid search.'),
      N(34, 'Marks the lot as seen for this search.', 'Each lot must be counted once per building.', 'Sets seen[y][x] to true.', 'Marking when expanded instead can queue a lot twice.', 'Marking on enqueue.'),
      N(35, 'Adds one to the lot\'s reach count.', 'One more building can reach this lot.', 'reach[y][x]++ adds one for this lot.', 'A set of building ids per lot would also work.', 'Counting how many sources reach a cell.'),
      N(36, 'Adds this building\'s distance to the lot\'s total.', 'The lot is one step beyond the current cell.', 'cell[2] + 1 is the distance from the building.', 'Storing distances per building and adding later gives the same total.', 'Accumulating a score across searches.'),
      N(37, 'Queues the lot one step further away.', 'Paths may continue through empty lots.', 'push adds [y, x, distance + 1] at the back.', 'A distance table instead of the third entry also works.', 'Growing a breadth-first search.'),
      N(43, 'Starts best at -1, meaning no valid lot yet.', 'If no lot was reached by every building, -1 is the answer.', 'A plain assignment.', 'Infinity would also work, then be turned into -1.', 'A running minimum with a "none" value.'),
      N(44, 'Walks down the rows to judge every lot.', 'Every lot\'s reach and total are now final.', 'r runs over all rows.', 'Tracking the best inside the last search would mix two jobs.', 'Picking the best cell after the searches.'),
      N(45, 'Walks across the columns of row r.', 'Together with the row loop it reaches every cell.', 'c runs over all columns.', 'The same row-by-row choices as the row loop apply.', 'Picking the best cell after the searches.'),
      N(46, 'Checks the cell is a lot reached by every building with a smaller total.', 'Only lots reached by all buildings count, and the smallest total wins.', 'Three tests joined with &&; the last allows the first valid lot when best is -1.', 'Leaving out grid[r][c] === 0 would let a building with reach 0 slip through when there are no buildings, which cannot happen here but is fragile.', 'Keeping the best valid candidate.'),
      N(47, 'Records this lot\'s total as the best.', 'It is the smallest valid total seen so far.', 'A plain assignment.', 'Storing the cell too would say where to build.', 'Updating a running minimum.'),
      N(51, 'Returns the smallest total, or -1.', 'Every lot has been judged.', 'best is still -1 when no lot was reached by every building.', 'Returning the cell instead answers a different question.', 'The end of a multi-search method.'),
    ],
    complexity: { time: 'O(B · m·n)', space: 'O(m·n)', reason: 'One breadth-first search of the m × n map per building (B of them); the reach and sum tables and one seen table take m·n cells each. Faster than searching from every lot whenever buildings are fewer than lots.' },
  },
  teaching: {
    statement: 'A map is a grid of empty lots (0), buildings (1) and obstacles (2). You want to build a house on one empty lot so that the total walking distance from it to every building is as small as possible. You walk one cell at a time up, down, left or right, only through empty lots: buildings and obstacles cannot be crossed. Return the smallest total, or -1 if no lot can reach every building.',
    inputFormat: 'grid: one row per line, digits 0 (empty lot), 1 (building) and 2 (obstacle); every row the same width.',
    outputFormat: 'One whole number: the smallest total distance from a single lot to all buildings, or -1 when no lot reaches all of them.',
    intuition: 'Walls make straight-line distance useless, so real walking distances are needed, and breadth-first search gives them. The total for a lot is a sum over buildings, so you can collect it from the buildings\' side: one search per building adds its distance into every lot it reaches.',
    bruteForce: 'A breadth-first search from every empty lot, adding up the distances to the buildings it meets: O((m·n)²) time.',
    optimal: 'A breadth-first search from every building, with per-lot running sums and reach counts: O(B · m·n) time and O(m·n) memory. A common speed-up lets search k walk only lots that the first k − 1 searches all reached.',
    edgeCases: ['No empty lot at all → -1.', 'A building boxed in by obstacles → no lot can reach it → -1.', 'One building: the answer is the distance to its nearest lot, 1 if it has an empty neighbour.', 'A lot reached by some but not all buildings must not count.'],
    mistakes: ['Letting paths pass through buildings.', 'Forgetting to check that a lot was reached by every building (taking the smallest sum anyway).', 'Using Manhattan distance, which ignores obstacles.', 'Reusing one seen table across searches.'],
    hints: ['Can the distance from a lot to a building be found without walking, when obstacles are around?', 'The total for a lot is a sum over buildings. Can each building add its share to every lot in one walk?', 'How do you know a lot was reached by every building?'],
    interview: 'Ask whether paths may cross buildings (no) and what to return if no lot works (-1). Start from "search from every lot", then flip it to "search from every building" when buildings are fewer. Mention the pruning trick that only walks lots reached by all previous buildings.',
  },
  examples: [
    { name: 'Two buildings around a rock', raw: { grid: '1 0 2 1\n0 0 0 0\n0 0 0 0' }, why: 'The obstacle forces both buildings to reach the lots by walking around it; several lots tie or nearly tie.' },
    { name: 'A boxed-in building', raw: { grid: '1 2 0\n2 0 1' }, why: 'The top-left building is walled in by obstacles, so no lot can reach every building: -1.' },
    { name: 'One lot between two buildings', raw: { grid: '1 0 1' }, why: 'The only lot is one step from each building, so the total is 2.' },
    { name: 'No empty lot', raw: { grid: '1 1\n2 1' }, why: 'Only buildings and obstacles: there is nowhere to build, so -1.' },
  ],
  generate(rand) {
    const tier = rand();
    const big = tier < 0.15;
    const rows = randInt(rand, 1, big ? 4 : 3);
    const cols = big ? Math.min(4, Math.floor(MAX_CELLS / rows)) : randInt(rand, 1, Math.min(3, Math.floor((tier < 0.4 ? 6 : 4) / rows)));
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, () => {
      const p = rand();
      return p < 0.6 ? 0 : p < 0.8 ? 1 : 2;
    }));
    g[randInt(rand, 0, rows - 1)]![randInt(rand, 0, cols - 1)] = 1;
    return { grid: gridText(g) };
  },
});
