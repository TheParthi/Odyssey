import { bitGrid } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, gridViz, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly grid: number[][];
}

const TITLE = 'Minimum Obstacle Removal to Reach Corner';

const header = solveNote(
  'returns the fewest obstacle cells that must be cleared to walk from the top-left cell to the bottom-right cell',
  'grid',
  'A plain function is enough; the whole state is one number per cell.',
  'Shortest paths where some moves are free and others cost exactly one.',
);

function draw(v: Vars, input: In, depsLabel: string, deps: Array<[number, number]>): Viz {
  const grid = input.grid;
  const dist = Array.isArray(v['dist']) ? (v['dist'] as number[][]) : null;
  const big = grid.length * (grid[0]?.length ?? 0);
  const cells = grid.map((row, r) =>
    row.map((x, c) => {
      const d = dist?.[r]?.[c];
      const shown = d === undefined ? '' : d >= big ? '∞' : S(d);
      return x === 1 ? `#${shown}` : shown === '' ? '.' : shown;
    }),
  );
  const tones = grid.map((row) => row.map((x): 'plain' | 'muted' => (x === 1 ? 'muted' : 'plain')));
  const r = v['nr'] !== undefined ? v['nr'] : v['r'];
  const c = v['nc'] !== undefined ? v['nc'] : v['c'];
  let current: [number, number] | null = null;
  if (typeof r === 'number' && typeof c === 'number' && r >= 0 && c >= 0 && r < grid.length && c < (grid[0]?.length ?? 0)) current = [r, c];
  return gridViz(cells, { tones, current, deps, depsLabel });
}

export const minimumObstacleRemovalToReachCorner = problem<In, number>({
  id: 'minimum-obstacle-removal-to-reach-corner',
  title: TITLE,
  source: xCredit('x062', TITLE, [
    page(`TakeUForward article: "${TITLE}"`, 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-obstacle-removal-to-reach-corner'),
    doocs(2290, TITLE),
    leetcode('minimum-obstacle-removal-to-reach-corner', 2290, TITLE),
  ]),
  family: 'graph',
  catalogueIds: ['x062'],
  fields: [{ name: 'grid', label: 'Grid', hint: 'One row per line, 0 for an empty cell and 1 for an obstacle, e.g. "010" then "100". Up to 5 rows and 5 columns, at least 2 cells; the top-left and bottom-right cells must be 0.', multiline: true }],
  limits: 'Up to 5 × 5 cells, at least 2; the two corners are empty. (The original allows up to 10^5 cells; 25 keeps every relaxation readable.)',
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['grid'], 'grid', 5, 5);
    if (!g.ok) return g;
    const grid = g.input;
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    if (rows * cols < 2) return { ok: false, errors: [{ field: 'grid', message: 'The grid needs at least 2 cells, so the start and the target are different.' }] };
    if (grid[0]?.[0] !== 0 || grid[rows - 1]?.[cols - 1] !== 0) return { ok: false, errors: [{ field: 'grid', message: 'The top-left and bottom-right cells must both be 0.' }] };
    return { ok: true, input: { grid } };
  },
  oracle({ grid }) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const total = rows * cols;
    const best: number[] = Array.from({ length: total }, (): number => Infinity);
    const fixed: boolean[] = Array.from({ length: total }, (): boolean => false);
    best[0] = 0;
    for (let round = 0; round < total; round++) {
      let u = -1;
      for (let x = 0; x < total; x++) {
        if (!fixed[x] && (u === -1 || (best[x] ?? Infinity) < (best[u] ?? Infinity))) u = x;
      }
      if (u === -1 || best[u] === Infinity) break;
      fixed[u] = true;
      const ur = Math.floor(u / cols);
      const uc = u % cols;
      const around: Array<[number, number]> = [[ur - 1, uc], [ur + 1, uc], [ur, uc - 1], [ur, uc + 1]];
      for (const [a, b] of around) {
        if (a < 0 || b < 0 || a >= rows || b >= cols) continue;
        const via = (best[u] ?? Infinity) + (grid[a]?.[b] ?? 0);
        if (via < (best[a * cols + b] ?? Infinity)) best[a * cols + b] = via;
      }
    }
    return best[total - 1] ?? -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const deps: Array<[number, number]> = [];
    const r = v['r'];
    const c = v['c'];
    if (typeof r === 'number' && typeof c === 'number') {
      const around: Array<[number, number]> = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
      for (const [a, b] of around) if (a >= 0 && b >= 0 && a < input.grid.length && b < (input.grid[0]?.length ?? 0)) deps.push([a, b]);
    }
    return draw(v, input, 'neighbours read for this cell (# marks an obstacle)', deps);
  },
  brute: {
    name: 'Relax every cell until nothing changes',
    idea: 'Give every cell a removal count, start 0 and the rest "unreached". Sweep the grid again and again: a cell\'s count can drop to its cheapest neighbour\'s count plus 1 if the cell is an obstacle. Stop when a whole sweep changes nothing. Each sweep is O(R·C) and up to O(R·C) sweeps may be needed.',
    watch: ['rows', 'cols', 'big', 'dist', 'changed', 'r', 'c', 'near'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const big = rows * cols;
  const dist = grid.map((row) => row.map(() => big));
  dist[0][0] = 0;
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const near = Math.min(r > 0 ? dist[r - 1][c] : big, r + 1 < rows ? dist[r + 1][c] : big, c > 0 ? dist[r][c - 1] : big, c + 1 < cols ? dist[r][c + 1] : big);
        if (near + grid[r][c] < dist[r][c]) {
          dist[r][c] = near + grid[r][c];
          changed = true;
        }
      }
    }
  }
  return dist[rows - 1][cols - 1];
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Every bounds check needs the grid height.', 'grid.length counts the row arrays.', 'Reading it inside each check would repeat the lookup.', 'Caching grid sizes before a grid search.'),
      N(3, 'Reads the number of columns.', 'Every bounds check needs the grid width.', 'All rows have the same length, so row 0 gives it.', 'Using grid[r].length each time works but is noisier.', 'Caching grid sizes before a grid search.'),
      N(4, 'Sets big, a count larger than any real answer.', 'A path never clears more cells than the grid has, so rows · cols means "not reached yet".', 'The product of the two sizes.', 'Infinity works too but prints as null in the variables panel.', 'A safe sentinel for "unreached".'),
      N(5, 'Fills a dist grid with big everywhere.', 'dist[r][c] will hold the fewest removals known to reach cell (r, c).', 'Two nested maps build a fresh grid of the same shape.', 'Array(rows).fill(row) would share one row array between all rows.', 'Setting up a distance table for a shortest-path search.'),
      N(6, 'Sets the start cell\'s count to 0.', 'The walk begins there and the start is always empty.', 'A plain assignment.', 'Adding grid[0][0] would also give 0, since the corner is empty.', 'Seeding the source of a shortest-path search.'),
      N(7, 'Sets changed to true so the first sweep runs.', 'The loop below keeps sweeping until a sweep improves nothing.', 'A boolean flag, true before any sweep.', 'A for loop with a fixed count of rows · cols sweeps would also be correct, but slower on easy grids.', 'Repeat-until-stable loops.'),
      N(8, 'Sweeps again while the last sweep improved some cell.', 'An improvement can make a neighbour improvable, so the work is not done yet.', 'Tests the flag at the top of each pass.', 'Stopping after one sweep misses paths that go up or left.', 'Bellman-Ford style relaxation until no change.'),
      N(9, 'Clears the flag for this sweep.', 'Only an improvement during this sweep should cause another one.', 'Assigns false; line 15 sets it back to true on any change.', 'Counting changes instead of a flag also works.', 'Resetting a change flag at the start of a pass.'),
      N(10, 'Visits every row r.', 'Every cell is offered a chance to improve on every sweep.', 'r runs from 0 to rows - 1.', 'A queue of changed cells would avoid useless visits; that is the optimal idea.', 'Row-major sweep over a grid.'),
      N(11, 'Visits every column c in row r.', 'Together with r this touches every cell once per sweep.', 'c runs from 0 to cols - 1.', 'Column-major order works the same.', 'Row-major sweep over a grid.'),
      N(12, 'Finds the smallest count among the cell\'s neighbours, near.', 'The best way into (r, c) comes from its cheapest neighbour.', 'Math.min over the four neighbours; a missing neighbour counts as big.', 'A loop over four directions does the same in more lines.', 'Pulling the best value from neighbours.'),
      N(13, 'Checks whether entering from that neighbour beats the current count.', 'Entering costs 1 more when this cell is an obstacle, 0 when it is empty.', 'near + grid[r][c] compared with dist[r][c].', 'Using <= would mark unchanged cells as changed and never stop.', 'The relaxation test of a shortest-path search.'),
      N(14, 'Lowers the cell\'s count.', 'A cheaper route into it has been found.', 'Stores near + grid[r][c].', 'Storing near alone would forget the cost of clearing this cell.', 'Relaxing a distance.'),
      N(15, 'Marks that this sweep changed something.', 'Neighbours of this cell may now improve, so another sweep is needed.', 'Sets the flag to true.', 'Returning early here would give a wrong, unfinished answer.', 'Recording progress in a repeat-until-stable loop.'),
      N(20, 'Returns the count for the bottom-right cell.', 'No sweep improves anything any more, so every count is final.', 'Reads dist at the last row and last column.', 'Returning big when unreachable is impossible here: every grid cell can be reached by clearing obstacles.', 'Reading the target\'s shortest distance.'),
    ],
    complexity: { time: 'O((R·C)²)', space: 'O(R·C)', reason: 'Each sweep visits all R·C cells, and a count can be lowered at most R·C times, so up to R·C sweeps may run. The dist grid has one entry per cell.' },
  },
  optimal: {
    name: '0-1 BFS with a double-ended queue',
    idea: 'Moving into an empty cell costs 0, into an obstacle costs 1. Keep a deque ordered by cost: a cell reached for free goes to the front, a cell reached by clearing goes to the back. Cells then leave the deque in order of their removal count, like Dijkstra without a heap.',
    watch: ['dist', 'deque', 'r', 'c', 'dr', 'dc', 'nr', 'nc', 'cost'],
    pic(v, input) {
      const q = Array.isArray(v['deque']) ? (v['deque'] as Array<[number, number]>) : [];
      return draw(v, input, 'cells waiting in the deque (# marks an obstacle)', q.map(([a, b]): [number, number] => [a, b]));
    },
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const big = rows * cols;
  const dist = grid.map((row) => row.map(() => big));
  dist[0][0] = 0;
  const deque = [[0, 0]];
  const moves = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (deque.length > 0) {
    const [r, c] = deque.shift();
    for (const [dr, dc] of moves) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
      const cost = dist[r][c] + grid[nr][nc];
      if (cost < dist[nr][nc]) {
        dist[nr][nc] = cost;
        if (grid[nr][nc] === 0) {
          deque.unshift([nr, nc]);
        } else {
          deque.push([nr, nc]);
        }
      }
    }
  }
  return dist[rows - 1][cols - 1];
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Bounds checks need the grid height.', 'grid.length counts the rows.', 'Reading it in every check repeats the lookup.', 'Caching grid sizes before a grid search.'),
      N(3, 'Reads the number of columns.', 'Bounds checks need the grid width.', 'Row 0\'s length; every row has the same length.', 'grid[r].length each time works but is noisier.', 'Caching grid sizes before a grid search.'),
      N(4, 'Sets big, a count no real path reaches.', 'It marks cells not reached yet.', 'rows · cols is more than any path can clear.', 'Infinity prints as null in the variables panel, so a finite sentinel is clearer.', 'A safe sentinel for "unreached".'),
      N(5, 'Fills a dist grid with big.', 'dist[r][c] holds the fewest removals known to reach (r, c).', 'Two nested maps make a fresh grid of the same shape.', 'Array(rows).fill(row) would share one row between all rows.', 'A distance table for shortest paths.'),
      N(6, 'Sets the start cell\'s count to 0.', 'The walk begins there, and the start is empty.', 'A plain assignment.', 'Nothing simpler seeds the search.', 'Seeding the source of a shortest-path search.'),
      N(7, 'Creates the deque holding just the start cell.', 'The search grows outwards from the start.', 'An array of [row, col] pairs; the front is index 0.', 'A real deque with head and tail indices avoids the O(n) cost of shift and unshift; a plain array keeps the listing short.', 'Setting up a 0-1 BFS.'),
      N(8, 'Lists the four moves: down, up, right, left.', 'Walking goes to edge-sharing cells only.', 'Each pair is a row change and a column change.', 'Writing the four neighbours out by hand repeats code.', 'Direction vectors in grid searches.'),
      N(9, 'Keeps going while some cell waits in the deque.', 'An empty deque means no count can improve any more.', 'Checks the deque length.', 'Stopping at the target as soon as it is popped also works and can save time.', 'The main loop of a BFS.'),
      N(10, 'Takes the front cell (r, c) from the deque.', 'The front always holds a cell with the smallest count still waiting.', 'shift removes and returns index 0; destructuring splits the pair.', 'Taking from the back would break the cost order.', 'Popping the cheapest cell in a 0-1 BFS.'),
      N(11, 'Tries each of the four moves (dr, dc).', 'Every neighbour may be reached more cheaply through this cell.', 'for-of over the move list with destructuring.', 'An index loop over moves does the same.', 'Expanding a cell\'s neighbours.'),
      N(12, 'Works out the neighbour\'s row, nr.', 'The move shifts the row by dr.', 'Adds dr to the current row r.', 'Nothing simpler finds the neighbour.', 'Neighbour arithmetic in a grid.'),
      N(13, 'Works out the neighbour\'s column, nc.', 'The move shifts the column by dc.', 'Adds dc to the current column c.', 'Nothing simpler finds the neighbour.', 'Neighbour arithmetic in a grid.'),
      N(14, 'Skips a neighbour outside the grid.', 'There is no cell there to walk into.', 'Four comparisons joined with ||; continue jumps to the next move.', 'Padding the grid with a border avoids the checks but changes the input.', 'Bounds checks in grid searches.'),
      N(15, 'Works out the count to reach the neighbour through (r, c).', 'Entering an obstacle costs one removal; an empty cell is free.', 'dist[r][c] plus the neighbour\'s grid value (0 or 1).', 'Adding the current cell\'s value instead would charge the wrong cell.', 'Edge weights of 0 or 1 in a grid.'),
      N(16, 'Checks whether that beats the neighbour\'s best count.', 'Only an improvement needs recording and exploring.', 'A strict comparison.', 'Using <= would re-queue cells for nothing.', 'The relaxation test of a shortest-path search.'),
      N(17, 'Records the lower count for the neighbour.', 'A cheaper route to it has been found.', 'Stores cost into dist.', 'Waiting to store until the cell is popped is the plain-BFS mistake that gives wrong counts.', 'Relaxing a distance.'),
      N(18, 'Checks whether the neighbour is empty (a free move).', 'Free moves keep the same count, so the neighbour belongs at the front.', 'Tests its grid value against 0.', 'Comparing cost with dist[r][c] gives the same answer.', 'Choosing the deque end in a 0-1 BFS.'),
      N(19, 'Puts the neighbour at the front of the deque.', 'Its count equals the current smallest, so it must be handled before costlier cells.', 'unshift adds at index 0.', 'Pushing it to the back would let costlier cells go first.', 'Zero-weight edges in a 0-1 BFS.'),
      N(21, 'Puts the neighbour at the back of the deque.', 'Its count is one more than the current one, so it waits behind the cheaper cells.', 'push adds at the end.', 'Pushing to the front would break the cost order.', 'Weight-one edges in a 0-1 BFS.'),
      N(26, 'Returns the count for the bottom-right cell.', 'The deque emptied, so every count is final.', 'Reads dist at the last row and column.', 'Returning when the target is first popped would also be correct.', 'Reading the target\'s shortest distance.'),
    ],
    complexity: { time: 'O(R×C)', space: 'O(R×C)', reason: 'With a true deque each cell is settled with O(1) work per neighbour, so the search is linear in the number of cells; the dist grid and deque hold up to R·C entries. (The plain array\'s shift and unshift used here are O(length) each, fine at this size.)' },
  },
  teaching: {
    statement: 'A grid has empty cells (0) and obstacles (1). You start in the top-left cell and want to reach the bottom-right cell, moving up, down, left or right. You may clear any obstacle, which turns it into an empty cell. Return the fewest obstacles you must clear. The two corners are always empty.',
    inputFormat: 'grid: rows of 0s and 1s, all the same length.',
    outputFormat: 'One number: the fewest obstacles to clear.',
    intuition: 'Think of moving into a cell as costing its value: 0 for empty, 1 for an obstacle. The answer is the cheapest path. With only 0 and 1 costs, a deque replaces Dijkstra\'s heap: free moves go to the front, paid moves to the back.',
    bruteForce: 'Keep a count per cell and sweep the grid repeatedly, lowering each cell to its cheapest neighbour plus its own cost, until a sweep changes nothing: up to O((R·C)²).',
    optimal: '0-1 BFS: pop the front cell, push free neighbours to the front and obstacle neighbours to the back when their count improves: O(R·C).',
    edgeCases: ['A clear path exists → the answer is 0.', 'A 1 × 2 grid → the start and target are neighbours: 0.', 'A full wall of obstacles across the grid → at least one must be cleared.', 'A long winding free path versus one short cleared cell: the free path wins (count 0 beats 1).'],
    mistakes: ['Using a plain BFS that counts steps instead of removals.', 'Adding the cost of the cell being left instead of the cell being entered.', 'Pushing every neighbour to the back, which breaks the cost order.', 'Treating "visited" as final the first time a cell is seen.'],
    hints: ['What does a move into an obstacle cost compared with a move into an empty cell?', 'With only costs 0 and 1, how could a deque keep cells in cost order?'],
    interview: 'Model it as a shortest path with edge weights 0 and 1. Mention Dijkstra (O(V log V)) first, then 0-1 BFS (O(V)). Point out that a count must be relaxed, not just visited once.',
  },
  examples: [
    { name: 'Wall with one gap far away', raw: { grid: '0100\n0101\n1110\n0000' }, why: 'Going around costs more than clearing one cell, so a single removal is enough.' },
    { name: 'Free winding path', raw: { grid: '0000\n1110\n0000\n0111\n0000' }, why: 'A snake-shaped empty path needs no removals; the sweeps must carry counts up, down and sideways.' },
    { name: 'Smallest grid', raw: { grid: '00' }, why: 'Start and target touch, so nothing is cleared.' },
    { name: 'Two walls', raw: { grid: '010\n110\n011\n010' }, why: 'Two layers of obstacles must be crossed; cells are pushed to the back of the deque.' },
  ],
  generate(rand) {
    const big = rand() < 0.2;
    const rows = randInt(rand, 1, big ? 5 : 3);
    const cols = randInt(rand, rows === 1 ? 2 : 1, big ? 5 : 3);
    const p = rand() < 0.3 ? 0.2 : 0.5;
    const grid = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c): number => ((r === 0 && c === 0) || (r === rows - 1 && c === cols - 1) ? 0 : rand() < p ? 1 : 0)));
    return { grid: grid.map((row) => row.join('')).join('\n') };
  },
});
