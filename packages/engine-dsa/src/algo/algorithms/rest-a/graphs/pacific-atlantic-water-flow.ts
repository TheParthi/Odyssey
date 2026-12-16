import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly heights: number[][];
}

const MAXR = 4;
const MAXC = 4;
const LIM = 99;

const header = solveNote(
  'returns, in row-major order, every cell whose rain can flow to both the Pacific (top and left edges) and the Atlantic (bottom and right edges)',
  'heights, the grid of land heights',
  'A plain function is enough: heights is only read and a list of [row, column] pairs comes back.',
  'Drainage and reachability questions on height maps, where flow only goes downhill or level.',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const boolGrid = (v: unknown): boolean[][] | null => (Array.isArray(v) && Array.isArray(v[0]) ? (v as boolean[][]) : null);

function picture(v: Vars, input: In): Viz {
  const h = input.heights;
  const rows = h.length;
  const cols = h[0]?.length ?? 0;
  let pac = boolGrid(v['pac']);
  let atl = boolGrid(v['atl']);
  const reach = Array.isArray(v['reach']) ? (v['reach'] as unknown[]) : null;
  if (reach !== null) {
    pac = boolGrid(reach[0]);
    atl = boolGrid(reach[1]);
    const seen = boolGrid(v['seen']);
    const ocean = at(v['ocean']);
    if (seen !== null && ocean === 0 && pac === null) pac = seen;
    if (seen !== null && ocean === 1 && atl === null) atl = seen;
  }
  const cells = h.map((row, r) => row.map((x, c) => `${S(x)}${pac?.[r]?.[c] === true ? ' P' : ''}${atl?.[r]?.[c] === true ? ' A' : ''}`));
  const tones = h.map((row, r) =>
    row.map((_, c) => {
      const p = pac?.[r]?.[c] === true;
      const a = atl?.[r]?.[c] === true;
      return p && a ? ('done' as const) : p || a ? ('on' as const) : ('plain' as const);
    }),
  );
  const r = at(v['r']);
  const c = at(v['c']);
  const current: readonly [number, number] | null = r !== null && c !== null && r < rows && c < cols ? [r, c] : null;
  const nr = at(v['nr']);
  const nc = at(v['nc']);
  const deps: Array<readonly [number, number]> = [];
  if (nr !== null && nc !== null && nr >= 0 && nc >= 0 && nr < rows && nc < cols) deps.push([nr, nc]);
  return gridViz(cells, { tones, current, deps, depsLabel: 'neighbour being looked at (P: drains to the Pacific, A: drains to the Atlantic)' });
}

export const pacificAtlanticWaterFlow = problem<In, number[][]>({
  id: 'pacific-atlantic-water-flow',
  title: 'Pacific Atlantic Water Flow',
  source: xCredit('x030', 'Pacific Atlantic Water Flow', [
    page('TakeUForward article: "Pacific Atlantic Water Flow"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/pacific-atlantic-water-flow'),
    doocs(417, 'Pacific Atlantic Water Flow'),
    leetcode('pacific-atlantic-water-flow', 417, 'Pacific Atlantic Water Flow'),
  ]),
  family: 'graph',
  catalogueIds: ['x030'],
  fields: [
    {
      name: 'heights',
      label: 'Heights',
      hint: `One row per line, 1 to ${S(MAXR)} rows of 1 to ${S(MAXC)} whole numbers from 0 to ${S(LIM)}, separated by spaces or commas. Every row the same length.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAXR)} rows, 1–${S(MAXC)} columns, heights from 0 to ${S(LIM)}. (The original allows 200 × 200 and heights up to 100,000; a small island keeps every sweep and queue visible.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['heights'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('heights', 'Enter at least one row of whole numbers.');
    if (lines.length > MAXR) return err('heights', `${S(lines.length)} rows is over the limit of ${S(MAXR)}.`);
    const grid: number[][] = [];
    for (const [i, l] of lines.entries()) {
      const parts = l.split(/[\s,]+/).filter((p) => p.length > 0);
      const bad = parts.find((p) => !/^\d+$/.test(p));
      if (bad !== undefined) return err('heights', `Row ${S(i + 1)}: "${bad}" is not a whole number from 0 to ${S(LIM)}.`);
      const nums = parts.map(Number);
      if (nums.length > MAXC) return err('heights', `Row ${S(i + 1)} has ${S(nums.length)} numbers; the limit is ${S(MAXC)}.`);
      const big = nums.find((x) => x > LIM);
      if (big !== undefined) return err('heights', `Row ${S(i + 1)}: ${S(big)} is over ${S(LIM)}.`);
      if (i > 0 && nums.length !== (grid[0]?.length ?? 0)) return err('heights', `Row ${S(i + 1)} has ${S(nums.length)} numbers; row 1 has ${S(grid[0]?.length ?? 0)}. Every row must be the same length.`);
      grid.push(nums);
    }
    return { ok: true, input: { heights: grid } };
  },
  oracle({ heights }) {
    const R = heights.length;
    const C = heights[0]?.length ?? 0;
    const out: number[][] = [];
    const ht = (r: number, c: number): number => heights[r]?.[c] ?? 0;
    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        const visited = new Set<number>();
        let pacific = false;
        let atlantic = false;
        const walk = (y: number, x: number): void => {
          if (visited.has(y * C + x)) return;
          visited.add(y * C + x);
          if (y === 0 || x === 0) pacific = true;
          if (y === R - 1 || x === C - 1) atlantic = true;
          const steps: Array<[number, number]> = [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]];
          for (const [a, b] of steps) {
            if (a >= 0 && b >= 0 && a < R && b < C && ht(a, b) <= ht(y, x)) walk(a, b);
          }
        };
        walk(r, c);
        if (pacific && atlantic) out.push([r, c]);
      }
    }
    return out;
  },
  format: (o) => (o.length === 0 ? '(none)' : o.map(([r, c]) => `[${S(r)},${S(c)}]`).join(' ')),
  pic: picture,
  brute: {
    name: 'Sweep until no cell learns a new ocean',
    idea: 'Mark the edge cells: top and left drain to the Pacific, bottom and right to the Atlantic. Then sweep the grid again and again: a cell drains to an ocean when some neighbour no higher than it already does. Stop when a sweep teaches nothing new, and list the cells marked for both. A winding uphill trail can need many sweeps, each looking at every cell: O((R×C)^2).',
    watch: ['rows', 'cols', 'pac', 'atl', 'dirs', 'both', 'changed', 'r', 'c', 'dr', 'dc', 'nr', 'nc'],
    listing: `function solve({ heights }) {
  const rows = heights.length;
  const cols = heights[0].length;
  const pac = heights.map((row, r) => row.map((_, c) => r === 0 || c === 0));
  const atl = heights.map((row, r) => row.map((_, c) => r === rows - 1 || c === cols - 1));
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const both = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || heights[nr][nc] > heights[r][c]) {
            continue;
          }
          if (pac[nr][nc] && !pac[r][c]) {
            pac[r][c] = true;
            changed = true;
          }
          if (atl[nr][nc] && !atl[r][c]) {
            atl[r][c] = true;
            changed = true;
          }
        }
      }
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (pac[r][c] && atl[r][c]) {
        both.push([r, c]);
      }
    }
  }
  return both;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows, rows.', 'The bottom edge (Atlantic) and every bounds check use it.', 'heights holds one array per row.', 'Reading heights.length in every check repeats itself.', 'Caching the size of a grid.'),
      N(3, 'Stores the number of columns, cols.', 'The right edge (Atlantic) and every bounds check use it.', 'All rows have the same length, so row 0 gives it.', 'Reading the length of each row only matters for ragged grids.', 'Caching the size of a grid.'),
      N(4, 'Makes pac: true for the cells on the top row or the left column.', 'Those cells touch the Pacific, so their rain drains there at once.', 'map builds one boolean per cell from its row and column numbers.', 'Starting all false and setting the edges in a loop says the same in more lines.', 'Seeding a reachability table from its sources.'),
      N(5, 'Makes atl: true for the cells on the bottom row or the right column.', 'Those cells touch the Atlantic directly.', 'The same map, testing the last row and the last column.', 'One table holding two bits per cell would also work but reads less clearly.', 'Seeding a second reachability table.'),
      N(6, 'Lists the four moves as row and column changes.', 'Water moves only up, down, left or right, never diagonally.', 'Each pair [dr, dc] is added to a cell\'s row and column.', 'Writing four separate checks would work but invites typos.', 'Direction tables for 4-connected grids.'),
      N(7, 'Starts the answer list, both, empty.', 'Cells that drain to both oceans are collected at the end.', 'A plain array of [row, column] pairs.', 'Declaring it here, before the loops, keeps its name valid at every step.', 'Collecting results.'),
      N(8, 'Sets changed to true so the first sweep runs.', 'The loop repeats while the previous sweep marked something new.', 'A boolean flag read by the while.', 'A do-while loop would avoid the forced first value, but the engine does not use one.', 'Repeat-until-stable loops.'),
      N(9, 'Repeats sweeps while the last one taught some cell a new ocean.', 'A sweep with no change means every cell that can drain somewhere is already marked.', 'The flag is cleared at the start of each sweep and set by any new mark.', 'Capping the sweeps at R × C would also be safe, but stopping early is faster.', 'Fixed-point iteration.'),
      N(10, 'Clears changed before this sweep.', 'Only a new mark made in this sweep should cause another one.', 'Plain assignment to false.', 'Counting marks instead of a flag says the same with a number.', 'Resetting a flag per pass.'),
      N(11, 'Visits every row r.', 'Any cell may learn that it drains to an ocean.', 'r runs from 0 to rows - 1.', 'Sweeping in another order changes how many sweeps are needed, not the answer.', 'Scanning a grid row by row.'),
      N(12, 'Visits every column c of row r.', 'Every cell of the row is checked.', 'c runs from 0 to cols - 1.', 'One loop over r · cols + c does the same with arithmetic.', 'Scanning a grid cell by cell.'),
      N(13, 'Looks at each of the four neighbours, dr and dc.', 'Rain leaving this cell must go through one of them.', 'Destructuring gives the row and column change.', 'Four copied blocks would work but invite typos.', 'Expanding a cell in a 4-connected grid.'),
      N(14, 'Computes the neighbour\'s row, nr.', 'The move changes the row by dr.', 'A plain addition.', 'Computing it inside the condition would repeat it.', 'Stepping to a neighbouring cell.'),
      N(15, 'Computes the neighbour\'s column, nc.', 'The move changes the column by dc.', 'A plain addition.', 'Computing it inside the condition would repeat it.', 'Stepping to a neighbouring cell.'),
      N(16, 'Checks whether the neighbour is off the grid or higher than this cell.', 'Water cannot leave the map this way here, and it never flows uphill.', 'The bounds tests come first so heights is never read outside the grid.', 'Allowing equal heights (>, not >=) is required: water flows across level ground.', 'Filtering moves in a flow problem.'),
      N(17, 'Skips this neighbour.', 'Water from this cell cannot go there.', 'continue moves on to the next direction.', 'Nesting the rest inside an else adds a level of indentation.', 'Guard clauses inside a loop.'),
      N(19, 'Checks whether the neighbour drains to the Pacific and this cell is not marked yet.', 'Water can step down to the neighbour and follow its route to the Pacific.', 'Both tables are read; the second test avoids marking twice.', 'Dropping !pac[r][c] would set changed on every sweep and never stop.', 'Spreading reachability one step.'),
      N(20, 'Marks this cell as draining to the Pacific.', 'A route to the Pacific through the neighbour now exists.', 'Sets pac[r][c] to true.', 'Storing the neighbour too would let the route be printed.', 'Spreading reachability one step.'),
      N(21, 'Notes that this sweep marked something new.', 'Cells higher up may now drain through this one, so another sweep is needed.', 'Sets the flag the while loop reads.', 'Counting marks would also work.', 'Fixed-point iteration.'),
      N(23, 'Checks whether the neighbour drains to the Atlantic and this cell is not marked yet.', 'The same reasoning as for the Pacific, for the other ocean.', 'Both tables are read; the second test avoids marking twice.', 'Handling both oceans in one sweep halves the number of passes over the grid.', 'Spreading reachability one step.'),
      N(24, 'Marks this cell as draining to the Atlantic.', 'A route to the Atlantic through the neighbour now exists.', 'Sets atl[r][c] to true.', 'Storing the neighbour too would let the route be printed.', 'Spreading reachability one step.'),
      N(25, 'Notes that this sweep marked something new.', 'Cells higher up may now drain through this one, so another sweep is needed.', 'Sets the flag the while loop reads.', 'Counting marks would also work.', 'Fixed-point iteration.'),
      N(31, 'Visits every row r to collect the answer.', 'The answer lists cells in row-major order.', 'r runs from 0 to rows - 1.', 'Filtering a flat list of cells would give the same order.', 'Gathering results from a grid.'),
      N(32, 'Visits every column c of row r.', 'Every cell is a candidate.', 'c runs from 0 to cols - 1.', 'One loop over r · cols + c does the same with arithmetic.', 'Gathering results from a grid.'),
      N(33, 'Checks whether this cell drains to both oceans.', 'Only those cells belong in the answer.', 'Both tables must be true.', 'Storing a count of oceans per cell would need a comparison with 2 instead.', 'Intersecting two reachability tables.'),
      N(34, 'Adds this cell to both.', 'Its rain can reach the Pacific and the Atlantic.', 'push appends the [row, column] pair.', 'Building a string here would make the output harder to compare.', 'Collecting results.'),
      N(38, 'Returns the list of cells.', 'They were collected row by row, so the order is fixed.', 'Returns the array both.', 'Sorting it again would change nothing.', 'Returning collected results.'),
    ],
    complexity: { time: 'O((R×C)^2)', space: 'O(R×C)', reason: 'One sweep looks at all R × C cells with 4 neighbours each, and a winding uphill trail can need up to about R × C sweeps. The two tables hold one mark per cell.' },
  },
  optimal: {
    name: 'Flood uphill from each ocean\'s edge',
    idea: 'Turn the question around: instead of following rain downhill from every cell, start at each ocean\'s shore and walk uphill (to neighbours at least as high). Every cell this flood reaches can drain to that ocean. Do one breadth-first flood for the Pacific and one for the Atlantic, then keep the cells both floods reached. Each cell is queued at most twice: O(R×C).',
    watch: ['rows', 'cols', 'dirs', 'reach', 'both', 'ocean', 'seen', 'queue', 'r', 'c', 'head', 'dr', 'dc', 'nr', 'nc'],
    listing: `function solve({ heights }) {
  const rows = heights.length;
  const cols = heights[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const reach = [];
  const both = [];
  for (let ocean = 0; ocean < 2; ocean++) {
    const seen = heights.map((row) => row.map(() => false));
    const queue = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (ocean === 0 ? r === 0 || c === 0 : r === rows - 1 || c === cols - 1) {
          seen[r][c] = true;
          queue.push([r, c]);
        }
      }
    }
    let head = 0;
    while (head < queue.length) {
      const [r, c] = queue[head];
      head++;
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && !seen[nr][nc] && heights[nr][nc] >= heights[r][c]) {
          seen[nr][nc] = true;
          queue.push([nr, nc]);
        }
      }
    }
    reach.push(seen);
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (reach[0][r][c] && reach[1][r][c]) {
        both.push([r, c]);
      }
    }
  }
  return both;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows, rows.', 'The bottom edge (Atlantic) and every bounds check use it.', 'heights holds one array per row.', 'Reading heights.length in every check repeats itself.', 'Caching the size of a grid.'),
      N(3, 'Stores the number of columns, cols.', 'The right edge (Atlantic) and every bounds check use it.', 'All rows have the same length, so row 0 gives it.', 'Reading the length of each row only matters for ragged grids.', 'Caching the size of a grid.'),
      N(4, 'Lists the four moves as row and column changes.', 'Water moves only up, down, left or right.', 'Each pair [dr, dc] is added to a cell\'s row and column.', 'Four copied checks would work but invite typos.', 'Direction tables for 4-connected grids.'),
      N(5, 'Starts reach, which will hold one reached-table per ocean.', 'Index 0 will be the Pacific flood, index 1 the Atlantic flood.', 'A plain array; each finished seen table is pushed onto it.', 'Two separate variables would need the flood code written twice.', 'Keeping results of a repeated search.'),
      N(6, 'Starts the answer list, both, empty.', 'Cells reached by both floods are collected at the end.', 'A plain array of [row, column] pairs.', 'Declaring it here keeps its name valid at every step.', 'Collecting results.'),
      N(7, 'Runs the flood twice: ocean 0 is the Pacific, ocean 1 the Atlantic.', 'The two oceans are independent searches with different shores.', 'ocean only decides which edge cells start the flood.', 'A helper function called twice would do the same.', 'Multi-source searches run once per source set.'),
      N(8, 'Makes seen, the reached-table for this ocean, all false.', 'Each flood needs its own marks.', 'map copies the grid\'s shape with false in every slot.', 'Reusing one table would mix up the two oceans.', 'Visited marks for breadth-first search.'),
      N(9, 'Starts this flood\'s queue empty.', 'The shore cells are added next.', 'An array used first in, first out.', 'A fresh queue per ocean keeps the floods apart.', 'Setting up a multi-source breadth-first search.'),
      N(10, 'Visits every row r to find the shore cells.', 'Shore cells start the flood.', 'r runs from 0 to rows - 1.', 'Looping over just the edges is shorter to run but longer to write.', 'Scanning a grid row by row.'),
      N(11, 'Visits every column c of row r.', 'Any cell on the right edge, left edge, top or bottom may be a shore cell.', 'c runs from 0 to cols - 1.', 'One loop over r · cols + c does the same with arithmetic.', 'Scanning a grid cell by cell.'),
      N(12, 'Checks whether this cell touches the current ocean.', 'The Pacific touches the top row and left column; the Atlantic the bottom row and right column.', 'The ternary picks the test that belongs to this ocean.', 'Two separate loops, one per ocean, would avoid the ternary.', 'Choosing the sources of a search.'),
      N(13, 'Marks the shore cell as reached.', 'Rain on it runs straight into this ocean.', 'Sets seen[r][c] to true before queueing.', 'Marking when it leaves the queue would let it be queued twice.', 'Marking on enqueue in breadth-first search.'),
      N(14, 'Queues the shore cell.', 'The flood grows uphill from every shore cell at once.', 'push appends the [row, column] pair.', 'Starting one search per shore cell would repeat a lot of work.', 'Seeding a multi-source breadth-first search.'),
      N(18, 'Starts the queue\'s read position, head, at 0.', 'Reading by index avoids shift(), which moves every remaining entry.', 'head always points at the next cell to take out.', 'queue.shift() is shorter but costs O(length) per call.', 'An array used as a first-in, first-out queue.'),
      N(19, 'Keeps flooding while cells are waiting.', 'Every cell that can drain to this ocean gets reached before the queue runs dry.', 'head < queue.length means unread entries remain.', 'A recursive depth-first flood works too but can run deep on big grids.', 'The main loop of breadth-first search.'),
      N(20, 'Takes the next cell, r and c.', 'Its neighbours may be reached uphill from it.', 'Destructuring splits the pair.', 'queue[head][0] and [1] repeat the lookup.', 'Dequeuing in breadth-first search.'),
      N(21, 'Moves head past the cell just taken.', 'The next pass must read the following entry.', 'head grows by one.', 'shift() would copy the rest of the queue each time.', 'Advancing a queue pointer.'),
      N(22, 'Looks at each of the four neighbours, dr and dc.', 'Any of them may drain into this cell.', 'Destructuring gives the row and column change.', 'Four copied blocks would work but invite typos.', 'Expanding a cell in a 4-connected grid.'),
      N(23, 'Computes the neighbour\'s row, nr.', 'The move changes the row by dr.', 'A plain addition.', 'Computing it inside the condition would repeat it.', 'Stepping to a neighbouring cell.'),
      N(24, 'Computes the neighbour\'s column, nc.', 'The move changes the column by dc.', 'A plain addition.', 'Computing it inside the condition would repeat it.', 'Stepping to a neighbouring cell.'),
      N(25, 'Checks that the neighbour is on the grid, not reached yet, and at least as high as this cell.', 'Water on a higher or level neighbour can flow down into this cell and on to the ocean.', 'The bounds tests come first so heights is never read outside the grid.', 'Using > instead of >= would wrongly stop water crossing level ground.', 'Reverse-direction search: walking uphill from the targets.'),
      N(26, 'Marks the neighbour as draining to this ocean.', 'Its water can run into this cell, which already drains there.', 'Sets seen[nr][nc] to true before queueing.', 'Marking it only when it leaves the queue would let it be queued several times.', 'Marking on enqueue in breadth-first search.'),
      N(27, 'Queues the neighbour.', 'Cells even higher up may drain through it.', 'push appends the [row, column] pair.', 'A stack instead of a queue gives depth-first order with the same result.', 'Enqueuing in breadth-first search.'),
      N(31, 'Stores this ocean\'s finished table in reach.', 'The answer needs both tables once both floods are done.', 'push appends the seen table.', 'Writing into a two-bit-per-cell table avoids the list but mixes the floods.', 'Keeping results of a repeated search.'),
      N(33, 'Visits every row r to collect the answer.', 'The answer lists cells in row-major order.', 'r runs from 0 to rows - 1.', 'Filtering a flat list of cells would give the same order.', 'Gathering results from a grid.'),
      N(34, 'Visits every column c of row r.', 'Every cell is a candidate.', 'c runs from 0 to cols - 1.', 'One loop over r · cols + c does the same with arithmetic.', 'Gathering results from a grid.'),
      N(35, 'Checks whether both floods reached this cell.', 'Only then can its rain reach both oceans.', 'reach[0] is the Pacific table and reach[1] the Atlantic one.', 'Counting reached oceans per cell would need a comparison with 2 instead.', 'Intersecting two reachability tables.'),
      N(36, 'Adds this cell to both.', 'Its rain can reach the Pacific and the Atlantic.', 'push appends the [row, column] pair.', 'Building a string here would make the output harder to compare.', 'Collecting results.'),
      N(40, 'Returns the list of cells.', 'They were collected row by row, so the order is fixed.', 'Returns the array both.', 'Sorting it again would change nothing.', 'Returning collected results.'),
    ],
    complexity: { time: 'O(R×C)', space: 'O(R×C)', reason: 'Each flood queues every cell at most once and checks 4 neighbours, and there are two floods plus one final pass. The two reached-tables and the queue each hold at most one entry per cell.' },
  },
  teaching: {
    statement: 'An island is drawn as a grid of land heights. The Pacific Ocean lies along the top and left edges and the Atlantic Ocean along the bottom and right edges. Rain falling on a cell flows to a neighbouring cell (up, down, left or right) whenever that neighbour is no higher, and a cell on an edge pours straight into the ocean beside it. Return every cell from which rain can reach both oceans, as [row, column] pairs in row-by-row order.',
    inputFormat: 'heights: one row per line, the same number of whole numbers in each row.',
    outputFormat: 'The [row, column] pairs of the cells that drain to both oceans, in row-major order.',
    intuition: 'Following water downhill from every cell repeats the same work again and again. Reverse it: from the shore, walk uphill to every cell whose water could have come down to you. Everything that walk reaches drains to that ocean. Do it once per ocean and keep the cells both walks reached.',
    bruteForce: 'Mark the edge cells and keep sweeping the grid, letting a cell inherit an ocean from any neighbour no higher than it, until nothing changes: O((R×C)^2) in the worst case.',
    optimal: 'Two multi-source breadth-first floods, one from each ocean\'s edge cells, moving only to neighbours at least as high; answer = cells reached by both: O(R×C) time and memory.',
    edgeCases: ['A 1×1 island touches all four edges, so its one cell drains to both.', 'A single row or column: every cell touches both oceans.', 'Heights of 0, and level ground where water crosses equal heights.', 'A pit lower than all its neighbours that reaches neither ocean except through its own edge.'],
    mistakes: ['Using strict comparison, so water cannot cross level ground.', 'Walking downhill from the shore instead of uphill (the reversed search must go up).', 'Starting one search per cell, which is the slow O((R×C)^2) idea.', 'Mixing up which edges belong to which ocean.'],
    hints: ['Instead of asking where each cell\'s water goes, ask which cells can send water to a given shore.', 'If water flows downhill from A to B, in which direction does the reversed search move?', 'Can one search start from all shore cells at once?'],
    interview: 'Explain the reversal (search from the targets, uphill) before coding, and say the floods are multi-source BFS or DFS. Mention that the answer is the intersection of two reachability sets, and that a recursive DFS on a 200×200 grid can be deep enough to worry about the stack.',
  },
  examples: [
    { name: 'Spiral up to the middle', raw: { heights: '1 2 3\n8 9 4\n7 6 5' }, why: 'Heights rise around the edge towards the 9 in the middle, so higher cells drain both ways through their lower neighbours. The sweeping version needs several sweeps to pass the marks along the spiral.' },
    { name: 'A single cell', raw: { heights: '5' }, why: 'The smallest island touches every edge, so its one cell drains to both oceans.' },
    { name: 'Flat ground', raw: { heights: '2 2\n2 2' }, why: 'All heights are equal; water crosses level ground, so every cell reaches both oceans.' },
    { name: 'One row', raw: { heights: '3 1 4 1' }, why: 'Every cell lies on both the top edge and the bottom edge, so all four drain to both oceans.' },
    { name: 'A pit in the middle', raw: { heights: '5 5 5\n5 0 5\n5 5 5' }, why: 'The 0 in the centre is lower than all its neighbours and is not on an edge, so its water is trapped; the eight edge cells drain both ways along the level rim.' },
  ],
  generate(rand) {
    const big = rand() < 0.2;
    const rows = big ? randInt(rand, 1, MAXR) : randInt(rand, 1, 2);
    const cols = big ? randInt(rand, 1, MAXC) : randInt(rand, 1, 3);
    const top = rand() < 0.5 ? 4 : rand() < 0.8 ? 9 : LIM;
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, (): number => randInt(rand, 0, top)));
    return { heights: g.map((row) => row.join(' ')).join('\n') };
  },
});
