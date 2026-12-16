import type { Parsed, Viz } from '../../../types.js';
import { type Cell, cellViz } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

/** Sum of Remoteness: an n × n grid, -1 a blocked cell, any other number a cell's value. */
interface In {
  readonly grid: number[][];
}

const MAX_N = 3;
const MAX_V = 99;

const header = solveNote(
  'returns the sum, over every open cell, of the values of all open cells it cannot reach',
  'grid (rows of -1 for blocked cells and positive values for open cells)',
  'A plain function; the grid is only read, never changed.',
  'Scoring how cut off each part of a map is: value you cannot reach from where you stand.',
);

const cells = (v: unknown): Cell[] => (Array.isArray(v) ? v.filter((x): x is Cell => Array.isArray(x) && x.length >= 2).map((x) => [x[0], x[1]] as Cell) : []);
const num = (v: unknown): number => (typeof v === 'number' ? v : -1);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const seen = Array.isArray(v['seen']) ? (v['seen'] as unknown[][]) : [];
  const r = num(v['r']);
  const c = num(v['c']);
  const x = num(v['x']);
  const y = num(v['y']);
  const sr = num(v['sr']);
  const sc = num(v['sc']);
  const current: Cell | null = x >= 0 && y >= 0 && x < input.grid.length && y < input.grid.length ? [x, y] : r >= 0 && c >= 0 ? [r, c] : sr >= 0 && sc >= 0 && sr < input.grid.length && sc < input.grid.length ? [sr, sc] : null;
  return cellViz(input.grid, {
    text: (val) => (val === -1 ? '#' : S(val)),
    tone: (val, i, j) => (val === -1 ? 'muted' : seen[i]?.[j] === true ? 'done' : 'plain'),
    current,
    waiting: cells(v['stack']),
    waitingLabel: 'waiting on the stack',
  });
}

export const sumOfRemotenessOfAllCells = problem<In, number>({
  id: 'sum-of-remoteness-of-all-cells',
  title: 'Sum of Remoteness of All Cells',
  source: restCredit(703, 'Sum of Remoteness of All Cells', [
    tufPage('sum-of-remoteness-of-all-cells', 'Sum of Remoteness of All Cells'),
    doocs(2852, 'Sum of Remoteness of All Cells'),
    leetcode('sum-of-remoteness-of-all-cells', 2852, 'Sum of Remoteness of All Cells'),
  ]),
  family: 'graph',
  catalogueIds: ['t0703'],
  fields: [
    { name: 'grid', label: 'Grid', hint: 'A square grid, one row per line, numbers separated by spaces: -1 = blocked, 1 to 99 = an open cell\'s value. 1 × 1 up to 3 × 3.', multiline: true },
  ],
  limits: 'A square grid from 1 × 1 to 3 × 3; each cell is -1 (blocked) or a value from 1 to 99. (The original allows 300 × 300 and values up to 10^6, so its answer needs a 64-bit integer; 3 × 3 keeps the brute force, which floods from every cell, inside the step budget.)',
  parse(raw): Parsed<In> {
    const lines = (raw['grid'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('grid', 'Enter at least one row, like "3 -1 5".');
    if (lines.length > MAX_N) return err('grid', `${S(lines.length)} rows is over the limit of ${S(MAX_N)}.`);
    const grid: number[][] = [];
    for (const [i, line] of lines.entries()) {
      const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
      for (const p of parts) {
        if (!/^-?\d+$/.test(p)) return err('grid', `Row ${S(i + 1)}: "${p}" is not a whole number.`);
        const x = Number(p);
        if (x !== -1 && (x < 1 || x > MAX_V)) return err('grid', `Row ${S(i + 1)}: ${p} is not allowed; use -1 (blocked) or a value from 1 to ${S(MAX_V)}.`);
      }
      if (parts.length !== lines.length) return err('grid', `Row ${S(i + 1)} has ${S(parts.length)} cells, but the grid has ${S(lines.length)} rows; the grid must be square.`);
      grid.push(parts.map(Number));
    }
    return { ok: true, input: { grid } };
  },
  oracle({ grid }) {
    const n = grid.length;
    const label = grid.map((row, i) => row.map((_, j) => i * n + j));
    let moved = true;
    while (moved) {
      moved = false;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if ((grid[i]?.[j] ?? -1) === -1) continue;
          for (const [a, b] of [[i + 1, j], [i, j + 1]] as const) {
            if ((grid[a]?.[b] ?? -1) === -1) continue;
            const lo = Math.min(label[i]?.[j] ?? 0, label[a]?.[b] ?? 0);
            if (label[i]?.[j] !== lo || label[a]?.[b] !== lo) {
              (label[i] as number[])[j] = lo;
              (label[a] as number[])[b] = lo;
              moved = true;
            }
          }
        }
      }
    }
    const open: Array<[number, number]> = [];
    grid.forEach((row, i) => {
      row.forEach((val, j) => {
        if (val !== -1) open.push([label[i]?.[j] ?? 0, val]);
      });
    });
    let out = 0;
    for (const [lp] of open) for (const [lq, vq] of open) if (lp !== lq) out += vq;
    return out;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Flood from every open cell',
    idea: 'For each open cell, flood out with a stack to mark every open cell it can reach, then add up the values of the open cells left unmarked. That is the cell\'s remoteness; summing them gives the answer, but each flood repeats work done for its neighbours.',
    watch: ['sr', 'sc', 'seen', 'stack', 'r', 'c', 'nr', 'nc', 'x', 'y', 'total'],
    listing: `function solve({ grid }) {
  const n = grid.length;
  let total = 0;
  let stack = [];
  let seen = [];
  let sr = 0, sc = 0, r = 0, c = 0, nr = 0, nc = 0, x = 0, y = 0;
  for (sr = 0; sr < n; sr++) {
    for (sc = 0; sc < n; sc++) {
      if (grid[sr][sc] === -1) {
        continue;
      }
      seen = grid.map((row) => row.map(() => false));
      seen[sr][sc] = true;
      stack = [[sr, sc]];
      while (stack.length > 0) {
        [r, c] = stack.pop();
        for ([nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
          if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] !== -1 && !seen[nr][nc]) {
            seen[nr][nc] = true;
            stack.push([nr, nc]);
          }
        }
      }
      for (x = 0; x < n; x++) {
        for (y = 0; y < n; y++) {
          if (grid[x][y] !== -1 && !seen[x][y]) {
            total += grid[x][y];
          }
        }
      }
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Reads the side length n of the square grid.', 'Every bounds check and loop below needs it.', 'The number of rows equals the number of columns here.', 'Reading grid[0].length too would allow rectangles, which the problem does not use.', 'Setting up any grid walk.'),
      N(3, 'Starts the running answer at 0.', 'Each cell\'s remoteness is added to it in turn.', 'A plain number; the original needs a 64-bit integer for large grids.', 'Storing each cell\'s remoteness in its own table would show the parts, at extra memory.', 'Accumulating a sum over many searches.'),
      N(4, 'Declares the stack of cells waiting to be expanded.', 'The flood fill uses depth-first order, newest cell first.', 'A plain array used with push and pop.', 'A queue gives breadth-first order; the reached set is the same.', 'Iterative flood fill.'),
      N(5, 'Declares the reached-cell table, seen.', 'Each flood rebuilds it, so it is declared once outside the loops.', 'Starts as an empty array; line 12 fills it.', 'A Set of "r,c" strings works too, with string building on every check.', 'Visited marks for a grid search.'),
      N(6, 'Declares every loop variable up front.', 'With many names watched, declaring them early lets the trace read them cheaply at every step.', 'One let statement giving each name the value 0.', 'Declaring them inside the loops is the usual style but hides them between passes.', 'Keeping loop variables visible for tracing.'),
      N(7, 'Picks the row sr of the cell to flood from.', 'Every open cell needs its own remoteness.', 'sr runs over every row.', 'Skipping cells already flooded is exactly the optimal idea.', 'The outer loop over grid cells.'),
      N(8, 'Picks the column sc of the cell to flood from.', 'Together with sr it names the start cell.', 'sc runs over every column.', 'A single loop over n × n indices works with division and remainder.', 'Visiting every cell of a grid.'),
      N(9, 'Checks whether the start cell is blocked.', 'Blocked cells have no remoteness and add nothing.', 'Compares the cell with -1.', 'Filtering open cells into a list first would avoid the check later.', 'Skipping walls in a grid walk.'),
      N(10, 'Skips the blocked cell.', 'There is nothing to flood from a wall.', 'continue jumps to the next column.', 'Wrapping the rest in if (open) reads the same.', 'Skipping work that does not apply.'),
      N(12, 'Makes a fresh table of false marks for this flood.', 'Each start cell needs its own record of what it reaches.', 'map builds a new row of false values for each grid row.', 'Reusing the table without clearing it would mix two floods.', 'Resetting visited marks per search.'),
      N(13, 'Marks the start cell as reached.', 'A cell can always reach itself, so its own value never counts as remote.', 'Sets seen[sr][sc] to true.', 'Marking when popped instead can push a cell twice.', 'Seeding a flood fill.'),
      N(14, 'Puts the start cell on the stack.', 'The flood begins there.', 'A fresh array holding [sr, sc].', 'A recursive fill would use the call stack instead.', 'Seeding iterative depth-first search.'),
      N(15, 'Keeps expanding while cells wait on the stack.', 'An empty stack means every reachable cell is marked.', 'Tests the stack length.', 'Recursion would stop when the calls return.', 'The main loop of a flood fill.'),
      N(16, 'Takes the newest cell (r, c) off the stack.', 'Its four neighbours are looked at next.', 'pop removes the last pair, unpacked into r and c.', 'shift would take the oldest, giving breadth-first order.', 'Popping in depth-first search.'),
      N(17, 'Tries the four neighbours (nr, nc): down, up, right, left.', 'Movement is only along rows and columns.', 'A small literal list of the four positions, unpacked one at a time.', 'A direction table [[1,0],…] plus additions does the same in two steps.', 'Four-way moves on a grid.'),
      N(18, 'Checks the neighbour is inside the grid, open and not yet reached.', 'Only such cells extend the flood.', 'Bounds first, so grid[nr][nc] is never read outside the grid; && stops at the first false.', 'Padding the grid with a border of -1 would remove the bounds checks.', 'The guard of every grid search.'),
      N(19, 'Marks the neighbour as reached.', 'So no later step pushes it again.', 'Sets seen[nr][nc] to true.', 'Marking when popped also works but may push duplicates.', 'Marking in a flood fill.'),
      N(20, 'Pushes the neighbour to expand later.', 'Cells further away may only be reachable through it.', 'push adds [nr, nc] at the end, which pop takes next.', 'A recursive call would go deeper at once.', 'Pushing in iterative depth-first search.'),
      N(24, 'Scans every row x after the flood.', 'The unreached open cells are scattered anywhere in the grid.', 'x runs over every row.', 'Keeping a running sum of reached values and subtracting from the total avoids this scan.', 'Collecting results after a search.'),
      N(25, 'Scans every column y of row x.', 'Together they visit every cell once.', 'y runs over every column.', 'Same choice as the row loop.', 'Visiting every cell of a grid.'),
      N(26, 'Checks the cell is open but was not reached.', 'Exactly these cells count toward the start cell\'s remoteness.', 'Two tests joined with &&.', 'Counting reached cells instead gives the complement.', 'Selecting the cells a search missed.'),
      N(27, 'Adds that cell\'s value to the answer.', 'It is open and unreachable from the start cell.', 'total grows by grid[x][y].', 'Adding to a per-cell table first would show each remoteness separately.', 'Summing a measure over pairs.'),
      N(33, 'Returns the total remoteness.', 'Every open cell has added its own remoteness.', 'total holds the sum.', 'Returning the per-cell values would be a different question.', 'The end of an all-sources sum.'),
    ],
    complexity: { time: 'O(n⁴)', space: 'O(n²)', reason: 'There are n² start cells, and each flood plus scan touches all n² cells. The marks table and stack hold at most n² cells.' },
  },
  optimal: {
    name: 'One flood per region, then count by size',
    idea: 'Every cell of a region can reach exactly the same cells, so they all share one remoteness: the total value of the grid minus the region\'s own value. Flood each region once, recording its size and value sum, and add size × (all − sum).',
    watch: ['all', 'sr', 'sc', 'seen', 'stack', 'r', 'c', 'nr', 'nc', 'size', 'sum', 'total'],
    listing: `function solve({ grid }) {
  const n = grid.length;
  const seen = grid.map((row) => row.map(() => false));
  let all = 0;
  let total = 0;
  let stack = [];
  let sr = 0, sc = 0, r = 0, c = 0, nr = 0, nc = 0, size = 0, sum = 0;
  for (sr = 0; sr < n; sr++) {
    for (sc = 0; sc < n; sc++) {
      if (grid[sr][sc] !== -1) {
        all += grid[sr][sc];
      }
    }
  }
  for (sr = 0; sr < n; sr++) {
    for (sc = 0; sc < n; sc++) {
      if (grid[sr][sc] === -1 || seen[sr][sc]) {
        continue;
      }
      seen[sr][sc] = true;
      stack = [[sr, sc]];
      size = 0;
      sum = 0;
      while (stack.length > 0) {
        [r, c] = stack.pop();
        size++;
        sum += grid[r][c];
        for ([nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
          if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] !== -1 && !seen[nr][nc]) {
            seen[nr][nc] = true;
            stack.push([nr, nc]);
          }
        }
      }
      total += size * (all - sum);
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Reads the side length n of the square grid.', 'The loops and bounds checks need it.', 'The number of rows equals the number of columns here.', 'Reading grid[0].length too would allow rectangles.', 'Setting up any grid walk.'),
      N(3, 'Makes one table of reached marks for the whole run.', 'Each cell belongs to exactly one region, so it only needs marking once overall.', 'map builds a false row for each grid row.', 'The brute force rebuilt this table for every cell; sharing it is the whole saving.', 'Visited marks shared by many searches.'),
      N(4, 'Starts the grand total of all open values at 0.', 'A region\'s remoteness is everything outside it: all minus its own sum.', 'A plain number filled by the first scan.', 'Summing the other regions directly would need all regions known first.', 'Using a total and a complement instead of summing the rest.'),
      N(5, 'Starts the answer at 0.', 'Each region adds its share once.', 'A plain number; the original needs 64 bits.', 'Storing per-region results would let you show them.', 'Accumulating a sum over groups.'),
      N(6, 'Declares the stack of cells waiting to be expanded.', 'Each region is flooded depth-first.', 'A plain array used with push and pop.', 'A queue would give breadth-first order; the region found is the same.', 'Iterative flood fill.'),
      N(7, 'Declares every loop variable and the region counters up front.', 'Declared early, they can be shown on every step of the trace.', 'One let statement setting each name to 0.', 'Declaring them inside the loops hides them between passes.', 'Keeping loop variables visible for tracing.'),
      N(8, 'Scans every row for the first pass.', 'The grand total must be known before any region\'s share is computed.', 'sr runs over every row.', 'grid.flat() with a filter and a reduce is the one-line version.', 'A pre-pass that computes a total.'),
      N(9, 'Scans every column of the row.', 'Together the loops visit every cell once.', 'sc runs over every column.', 'Same choice as the row loop.', 'Visiting every cell of a grid.'),
      N(10, 'Checks the cell is open.', 'Blocked cells carry no value.', 'Compares the cell with -1.', 'Adding -1 values and correcting later would be error-prone.', 'Skipping walls in a grid walk.'),
      N(11, 'Adds the cell\'s value to the grand total.', 'all ends as the value of every open cell.', 'all grows by grid[sr][sc].', 'Summing during the floods works too, but then the shares must wait until the end.', 'Building a total for a complement trick.'),
      N(15, 'Scans every row again, now looking for new regions.', 'Each region is found at its first unreached open cell.', 'sr runs over every row.', 'Union-find over neighbouring cells finds the same regions without a stack.', 'Counting and measuring connected regions.'),
      N(16, 'Scans every column of the row.', 'Together the loops try every cell as a region start.', 'sc runs over every column.', 'Same choice as the row loop.', 'Visiting every cell of a grid.'),
      N(17, 'Checks whether the cell is blocked or already in a measured region.', 'Such a cell must not start a new flood.', 'Two tests joined with ||.', 'Checking only seen would let walls start empty "regions".', 'Skipping cells already handled.'),
      N(18, 'Skips this cell and moves on.', 'It is a wall or its region was already measured.', 'continue jumps to the next column.', 'Wrapping the rest in an if reads the same.', 'Skipping work that is already done.'),
      N(20, 'Marks the start cell as reached.', 'It belongs to the new region.', 'Sets seen[sr][sc] to true.', 'Marking when popped can push a cell twice.', 'Seeding a flood fill.'),
      N(21, 'Puts the start cell on the stack.', 'The flood of this region begins there.', 'A fresh array holding [sr, sc].', 'A recursive fill would use the call stack instead.', 'Seeding iterative depth-first search.'),
      N(22, 'Resets the region\'s cell count to 0.', 'size counts how many cells share this region\'s remoteness.', 'A plain counter, bumped once per popped cell.', 'Pushing cells into a list and reading its length works too.', 'Measuring a connected region.'),
      N(23, 'Resets the region\'s value sum to 0.', 'sum is the value this region can reach, so it is subtracted from all.', 'A plain number, grown per popped cell.', 'Recomputing it from a cell list afterwards costs a second pass.', 'Measuring a connected region.'),
      N(24, 'Keeps expanding while cells wait on the stack.', 'An empty stack means the region is fully measured.', 'Tests the stack length.', 'Recursion would stop when the calls return.', 'The main loop of a flood fill.'),
      N(25, 'Takes the newest cell (r, c) off the stack.', 'It is counted, then its neighbours are looked at.', 'pop removes the last pair, unpacked into r and c.', 'shift would take the oldest, giving breadth-first order.', 'Popping in depth-first search.'),
      N(26, 'Counts the cell in the region.', 'Every cell of the region adds the same remoteness, so their number multiplies it.', 'size grows by one.', 'Counting at push time gives the same total.', 'Measuring a connected region.'),
      N(27, 'Adds the cell\'s value to the region\'s sum.', 'These values are reachable, so they are not remote for the region.', 'sum grows by grid[r][c].', 'Adding at push time gives the same total.', 'Measuring a connected region.'),
      N(28, 'Tries the four neighbours (nr, nc): down, up, right, left.', 'Movement is only along rows and columns.', 'A literal list of four positions, unpacked one at a time.', 'A direction table plus additions does the same in two steps.', 'Four-way moves on a grid.'),
      N(29, 'Checks the neighbour is inside the grid, open and not yet reached.', 'Only such cells belong to this region and still need expanding.', 'Bounds first, so the grid is never read outside; && stops at the first false.', 'Padding the grid with -1 removes the bounds checks.', 'The guard of every grid search.'),
      N(30, 'Marks the neighbour as reached.', 'It is in the region and must not be pushed again, now or by a later region scan.', 'Sets seen[nr][nc] to true.', 'Marking when popped may push duplicates.', 'Marking in a flood fill.'),
      N(31, 'Pushes the neighbour to expand later.', 'Its own neighbours may extend the region.', 'push adds [nr, nc] at the end.', 'A recursive call would go deeper at once.', 'Pushing in iterative depth-first search.'),
      N(35, 'Adds size × (all − sum): the remoteness of every cell in this region at once.', 'Each of the size cells cannot reach exactly the open value outside the region, all − sum.', 'One multiplication replaces size separate floods.', 'Adding (all − sum) inside the while loop per cell gives the same result.', 'Counting by groups instead of by members.'),
      N(38, 'Returns the total remoteness.', 'Every region has added the share of all its cells.', 'total holds the sum.', 'Returning per-region values would be a different question.', 'The end of a region-by-region sum.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'The first scan reads n² cells; the floods together pop each open cell once and test its four neighbours. The marks table and the stack hold at most n² cells.' },
  },
  teaching: {
    statement: 'An n × n grid holds -1 for a blocked cell or a positive value for an open cell. From an open cell you may step up, down, left or right onto open cells. The remoteness of an open cell is the total value of all open cells it cannot reach. Return the sum of the remoteness of every open cell.',
    inputFormat: 'grid: a square grid, one row per line, numbers separated by spaces; -1 is blocked and 1 to 99 is an open cell\'s value.',
    outputFormat: 'One whole number: the remoteness of all open cells added together (0 when every open cell can reach every other).',
    intuition: 'Cells in the same connected region reach exactly the same cells, so they share one remoteness: everything outside the region. Measure each region once (cell count and value sum), and it contributes count × (grand total − its sum).',
    bruteForce: 'Flood from every open cell and add up the values it did not reach: n² floods of O(n²) each, O(n⁴) time.',
    optimal: 'Sum all open values once, then flood each region once, recording size and sum, and add size × (all − sum): O(n²) time and O(n²) memory. Union-find over neighbouring cells is an equally good way to find the regions.',
    edgeCases: ['A 1 × 1 grid → one region with nothing outside it: 0.', 'Every cell blocked → no open cells: 0.', 'All cells open and joined → everyone reaches everything: 0.', 'Open cells touching only diagonally are in different regions.'],
    mistakes: ['Counting diagonal neighbours as reachable; only four directions move.', 'Adding a cell\'s own region to its remoteness instead of everything outside it.', 'Using a 32-bit integer in the original: 300 × 300 cells of value 10^6 overflow it.'],
    hints: ['Do two cells in the same region ever have different remoteness?', 'If you know the value of all open cells and of one region, what is that region\'s remoteness?', 'How many times does that remoteness get added?'],
    interview: 'Say the observation out loud first: remoteness is a property of the region, not the cell. Then either flood fill (BFS/DFS) or union-find; mention the 64-bit answer in the original limits.',
  },
  examples: [
    { name: 'Two regions split by a wall', raw: { grid: '4 -1 7\n2 -1 -1\n-1 5 1' }, why: 'Region {4, 2} (value 6, 2 cells) and region {5, 1} (value 6, 2 cells) are split, and 7 is alone. all = 19, so 2 × 13 + 1 × 12 + 2 × 13 = 64.' },
    { name: 'A single cell', raw: { grid: '9' }, why: 'The smallest grid: one open cell reaches everything there is, so the answer is 0.' },
    { name: 'Everything joined', raw: { grid: '3 8\n1 6' }, why: 'One region holds every open cell, so nothing is remote: 0.' },
    { name: 'Diagonal does not connect', raw: { grid: '5 -1\n-1 3' }, why: 'The two open cells only touch at a corner, so each cannot reach the other: 3 + 5 = 8.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const wall = rand() * 0.6;
    const rows = Array.from({ length: n }, () => Array.from({ length: n }, () => (rand() < wall ? -1 : randInt(rand, 1, rand() < 0.8 ? 9 : MAX_V))).join(' '));
    return { grid: rows.join('\n') };
  },
});
