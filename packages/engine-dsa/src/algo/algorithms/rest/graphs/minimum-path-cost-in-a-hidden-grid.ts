import type { Parsed, Viz } from '../../../types.js';
import { type Cell, cellViz, gridOf, gridText } from '../../graph/kit.js';
import { N, S, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly grid: number[][];
  readonly start: [number, number];
  readonly target: [number, number];
}

const MAX = 4;

const header = solveNote(
  'returns the least total cost of the cells entered on the way from start to target (the start cell itself is free), or -1 if the target cannot be reached',
  'grid (cell costs, 0 = blocked), start and target (each [row, column])',
  'A plain function; the cost table is local to it. The original hides the grid behind a robot, which is explained in the teaching.',
  'Route planning on a map where every square has its own entry price, such as terrain cost for a game unit or a rover.',
);

const num = (x: unknown): number => (typeof x === 'number' ? x : -1);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const table = Array.isArray(v['dist']) ? (v['dist'] as unknown[][]) : Array.isArray(v['cost']) ? (v['cost'] as unknown[][]) : [];
  const known = (y: number, x: number): number | null => {
    const d = table[y]?.[x];
    return typeof d === 'number' && Number.isFinite(d) ? d : null;
  };
  const r = num(v['r']);
  const c = num(v['c']);
  const pq = Array.isArray(v['pq']) ? (v['pq'] as unknown[]) : [];
  const waiting: Cell[] = pq.flatMap((p) => (Array.isArray(p) && typeof p[1] === 'number' && typeof p[2] === 'number' ? [[p[1], p[2]] as Cell] : []));
  const [tr, tc] = input.target;
  return cellViz(input.grid, {
    text: (g, y, x) => {
      const d = known(y, x);
      const mark = y === input.start[0] && x === input.start[1] ? 'S ' : y === tr && x === tc ? 'T ' : '';
      if (g === 0) return '#';
      return d === null ? `${mark}${S(g)}` : `${mark}${S(g)} → ${S(d)}`;
    },
    tone: (g, y, x) => (g === 0 ? 'muted' : y === tr && x === tc ? 'on' : known(y, x) !== null ? 'done' : 'plain'),
    current: r >= 0 && c >= 0 && r < input.grid.length ? [r, c] : null,
    waiting,
    waitingLabel: 'waiting in the queue (cell cost → best total so far)',
  });
}

function cellOf(raw: string | undefined, field: string, grid: number[][], what: string): Parsed<[number, number]> {
  const p = intList(raw, field, { min: 2, max: 2, lo: 0, hi: MAX - 1 });
  if (!p.ok) return err(field, `Enter the ${what} as two numbers "row, column" (0-based). ${p.errors[0]?.message ?? ''}`);
  const [y, x] = p.input as [number, number];
  if (y >= grid.length || x >= (grid[0]?.length ?? 0)) return err(field, `(${S(y)}, ${S(x)}) is outside the ${S(grid.length)} × ${S(grid[0]?.length ?? 0)} grid.`);
  if (grid[y]?.[x] === 0) return err(field, `The ${what} (${S(y)}, ${S(x)}) is a blocked cell (0); it must be open.`);
  return { ok: true, input: [y, x] };
}

export const minimumPathCostInAHiddenGrid = problem<In, number>({
  id: 'minimum-path-cost-in-a-hidden-grid',
  title: 'Minimum Path Cost in a Hidden Grid',
  source: restCredit(620, 'Minimum Path Cost in a Hidden Grid', [
    tufPage('minimum-path-cost-in-a-hidden-grid', 'Minimum Path Cost In a Hidden Grid'),
    doocs(1810, 'Minimum Path Cost in a Hidden Grid'),
    leetcode('minimum-path-cost-in-a-hidden-grid', 1810, 'Minimum Path Cost in a Hidden Grid'),
  ]),
  family: 'graph',
  catalogueIds: ['t0620'],
  fields: [
    { name: 'grid', label: 'Grid of costs', hint: `One row per line, up to ${S(MAX)} rows of up to ${S(MAX)} digits. 0 = blocked, 1–9 = the cost of stepping into that cell.`, multiline: true },
    { name: 'start', label: 'Start cell', hint: 'Row and column, 0-based, like "2, 0". Must be an open cell.' },
    { name: 'target', label: 'Target cell', hint: 'Row and column, 0-based, like "0, 3". Must be open and differ from the start.' },
  ],
  limits: `Up to ${S(MAX)} × ${S(MAX)} cells with costs 0–9 (0 = blocked). (The original allows 100 × 100 and costs up to 100, and hides the grid behind a robot interface; here the grid is typed in.)`,
  parse(raw): Parsed<In> {
    const g = gridOf(raw['grid'], 'grid', { maxR: MAX, maxC: MAX, lo: 0, hi: 9 });
    if (!g.ok) return g;
    const start = cellOf(raw['start'], 'start', g.input, 'start');
    if (!start.ok) return start;
    const target = cellOf(raw['target'], 'target', g.input, 'target');
    if (!target.ok) return target;
    if (start.input[0] === target.input[0] && start.input[1] === target.input[1]) return err('target', 'The target must be a different cell from the start.');
    return { ok: true, input: { grid: g.input, start: start.input, target: target.input } };
  },
  oracle({ grid, start, target }) {
    const R = grid.length;
    const C = grid[0]?.length ?? 0;
    const best = new Array<number>(R * C).fill(Number.POSITIVE_INFINITY);
    const done = new Array<boolean>(R * C).fill(false);
    best[start[0] * C + start[1]] = 0;
    for (;;) {
      let pick = -1;
      for (let k = 0; k < R * C; k++) if (!done[k] && Number.isFinite(best[k] as number) && (pick < 0 || (best[k] as number) < (best[pick] as number))) pick = k;
      if (pick < 0) break;
      done[pick] = true;
      const py = Math.floor(pick / C);
      const px = pick % C;
      for (const [ny, nx] of [[py - 1, px], [py + 1, px], [py, px - 1], [py, px + 1]] as const) {
        if (ny < 0 || nx < 0 || ny >= R || nx >= C) continue;
        const w = grid[ny]?.[nx] ?? 0;
        if (w === 0) continue;
        const k = ny * C + nx;
        if ((best[pick] as number) + w < (best[k] as number)) best[k] = (best[pick] as number) + w;
      }
    }
    const end = best[target[0] * C + target[1]] as number;
    return Number.isFinite(end) ? end : -1;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Relax every cell until nothing improves',
    idea: 'Give the start cost 0 and every other cell Infinity. Sweep the whole grid again and again; from every reached cell try to lower each open neighbour\'s cost to "my cost + its entry price". When a full sweep changes nothing, every cost is final (this is Bellman-Ford on the grid).',
    watch: ['cost', 'changed', 'r', 'c', 'dr', 'dc'],
    listing: `function solve({ grid, start, target }) {
  const R = grid.length;
  const C = grid[0].length;
  const cost = grid.map((row) => row.map(() => Infinity));
  cost[start[0]][start[1]] = 0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let changed = true;
  let r = 0;
  let c = 0;
  while (changed) {
    changed = false;
    for (r = 0; r < R; r++) {
      for (c = 0; c < C; c++) {
        if (cost[r][c] === Infinity) {
          continue;
        }
        for (const [dr, dc] of dirs) {
          if (grid[r + dr]?.[c + dc] > 0 && cost[r][c] + grid[r + dr][c + dc] < cost[r + dr][c + dc]) {
            cost[r + dr][c + dc] = cost[r][c] + grid[r + dr][c + dc];
            changed = true;
          }
        }
      }
    }
  }
  return cost[target[0]][target[1]] === Infinity ? -1 : cost[target[0]][target[1]];
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, R.', 'The sweeps visit every row from 0 to R - 1.', 'grid.length counts the rows.', 'Reading grid.length inside every loop test works too but is less readable.', 'Grid searches that loop over all cells.'),
      N(3, 'Reads the number of columns, C.', 'The sweeps visit every column from 0 to C - 1.', 'All rows have the same width, so row 0\'s length is enough.', 'The parser already refused ragged rows, so no check is needed here.', 'Grid searches that loop over all cells.'),
      N(4, 'Makes a cost table the shape of the grid, every entry Infinity.', 'Infinity means "no way to get here found yet".', 'map over rows and cells builds a fresh number for each cell.', 'Using -1 for "unknown" would need extra checks in every comparison.', 'The distance table of any shortest-path algorithm.'),
      N(5, 'Sets the start cell\'s cost to 0.', 'The robot already stands there; its own cell is never paid.', 'A single assignment at [row][column] of the start.', 'Charging the start cell would add the same amount to every answer, which is wrong here.', 'The source of a shortest-path search.'),
      N(6, 'Lists the four moves: down, up, right, left.', 'The robot may only step to the four side neighbours.', 'Each pair is a row change and a column change.', 'Writing four separate if blocks repeats the same code four times.', 'Any 4-direction grid walk.'),
      N(7, 'Sets changed to true so the first sweep runs.', 'The loop repeats while the last sweep improved something.', 'A boolean flag, true means "sweep again".', 'Running exactly R · C sweeps (Bellman-Ford\'s bound) also works but wastes sweeps.', 'Repeat-until-stable loops.'),
      N(8, 'Prepares r, the row being swept.', 'Declared once so every step can show it.', 'Reset by the for loop each sweep.', 'A let inside the for header would hide it outside the loop.', 'Loop counters of a grid sweep.'),
      N(9, 'Prepares c, the column being swept.', 'Declared once so every step can show it.', 'Reset by the inner for loop each row.', 'Same reason as r.', 'Loop counters of a grid sweep.'),
      N(10, 'Repeats sweeps while the previous one improved some cost.', 'A sweep with no improvement means every cost is final.', 'Tests the flag set during the last sweep.', 'A fixed number of sweeps would either waste work or risk stopping early.', 'Fixed-point iteration, as in Bellman-Ford.'),
      N(11, 'Clears the flag at the start of a sweep.', 'Only an improvement in this sweep should cause another one.', 'Sets changed to false; any relaxation sets it back to true.', 'Counting improvements would work but only the yes/no matters.', 'Repeat-until-stable loops.'),
      N(12, 'Visits every row in order.', 'Every reached cell may improve its neighbours.', 'r runs from 0 to R - 1.', 'Visiting only recently changed cells is what a queue-based version does.', 'Sweeping a grid row by row.'),
      N(13, 'Visits every column of the row.', 'Together with r this visits each cell once per sweep.', 'c runs from 0 to C - 1.', 'Same as for rows.', 'Sweeping a grid cell by cell.'),
      N(14, 'Checks whether this cell has not been reached yet.', 'An unreached cell has no cost to pass on.', 'Compares its cost with Infinity.', 'Without the check Infinity + price is still Infinity, so it would only waste steps.', 'Skipping nodes with no known distance.'),
      N(15, 'Skips the unreached cell.', 'Nothing can be relaxed from it this sweep.', 'continue moves to the next column.', 'Wrapping the rest in an if would nest the code deeper.', 'Early skip inside a loop.'),
      N(17, 'Tries each of the four moves from this cell.', 'Each open neighbour might be reached more cheaply through here.', 'dr and dc are the row and column change of the move.', 'Order of the moves does not change the final costs.', 'Relaxing the edges of a grid cell.'),
      N(18, 'Checks the neighbour is inside the grid, open, and cheaper to reach through here.', 'Only a real improvement to a real cell counts.', 'grid[r + dr]?.[c + dc] is undefined off the grid, and undefined > 0 is false; 0 is a wall.', 'Separate bounds tests are clearer but longer; the optimal listing uses them.', 'Edge relaxation on a grid.'),
      N(19, 'Lowers the neighbour\'s cost to this cell\'s cost plus its entry price.', 'Stepping into a cell costs that cell\'s value.', 'One assignment into the cost table.', 'Charging the cell being left instead would price every route differently from the problem.', 'Edge relaxation.'),
      N(20, 'Notes that this sweep improved something.', 'Another sweep is needed in case the improvement spreads further.', 'Sets the flag to true.', 'Nothing simpler signals the loop.', 'Repeat-until-stable loops.'),
      N(26, 'Returns the target\'s cost, or -1 if it stayed Infinity.', 'After a quiet sweep every cost is the cheapest possible.', 'A conditional expression turns Infinity into -1.', 'Returning Infinity would not match the required output.', 'Reporting a shortest-path result.'),
    ],
    complexity: { time: 'O((R · C)²)', space: 'O(R · C)', reason: 'Each sweep touches all R · C cells and their four neighbours; up to R · C sweeps may be needed before costs settle. The cost table holds one number per cell.' },
  },
  optimal: {
    name: 'Dijkstra over the cells',
    idea: 'Every cell is a node and stepping into a cell costs its value, which is never negative. Keep a queue of cells ordered by the cheapest total found so far; always expand the cheapest one. The first time the target comes off the queue, its total is the answer.',
    watch: ['dist', 'pq', 'd', 'r', 'c', 'dr', 'dc', 'y', 'x'],
    listing: `function solve({ grid, start, target }) {
  const R = grid.length;
  const C = grid[0].length;
  const dist = grid.map((row) => row.map(() => Infinity));
  dist[start[0]][start[1]] = 0;
  const pq = [[0, start[0], start[1]]];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let d = 0;
  let r = 0;
  let c = 0;
  let y = 0;
  let x = 0;
  while (pq.length > 0) {
    pq.sort((p, q) => p[0] - q[0]);
    [d, r, c] = pq.shift();
    if (r === target[0] && c === target[1]) {
      return d;
    }
    for (const [dr, dc] of dirs) {
      y = r + dr;
      x = c + dc;
      if (y < 0 || y >= R || x < 0 || x >= C || grid[y][x] === 0) {
        continue;
      }
      if (d + grid[y][x] < dist[y][x]) {
        dist[y][x] = d + grid[y][x];
        pq.push([dist[y][x], y, x]);
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, R.', 'Neighbour rows must stay between 0 and R - 1.', 'grid.length counts the rows.', 'Reading grid.length in each test also works but reads worse.', 'Bounds checks in grid searches.'),
      N(3, 'Reads the number of columns, C.', 'Neighbour columns must stay between 0 and C - 1.', 'Row 0\'s length; all rows are the same width.', 'The parser already refused ragged rows.', 'Bounds checks in grid searches.'),
      N(4, 'Makes the distance table, every cell Infinity.', 'Infinity means "no route found yet" and loses every comparison.', 'map builds a fresh number per cell, the same shape as the grid.', 'A flat array indexed r · C + c works too but is harder to read.', 'The distance table of Dijkstra\'s algorithm.'),
      N(5, 'Sets the start cell\'s distance to 0.', 'The robot starts there and never pays for its own cell.', 'One assignment into the start cell entry.', 'Charging the start would shift every answer.', 'The source of a shortest-path search.'),
      N(6, 'Queues the start cell as [cost, row, column].', 'Dijkstra expands cells cheapest first, beginning at the start.', 'An array of triples, sorted before each pick.', 'A binary heap makes each pick O(log size); a sorted array keeps the listing short.', 'The priority queue of Dijkstra.'),
      N(7, 'Lists the four moves: down, up, right, left.', 'Only side neighbours can be entered.', 'Each pair is a row change and a column change.', 'Four separate blocks would repeat the same code.', 'Any 4-direction grid walk.'),
      N(8, 'Prepares d, the cost of the cell being expanded.', 'Declared once so every step can show it.', 'Filled from the queue each pass.', 'A const inside the loop would hide it from other steps.', 'Loop variables of Dijkstra.'),
      N(9, 'Prepares r, the row of the cell being expanded.', 'Declared once so every step can show it.', 'Filled from the queue each pass.', 'Same reason as d.', 'Loop variables of Dijkstra.'),
      N(10, 'Prepares c, the column of the cell being expanded.', 'Declared once so every step can show it.', 'Filled from the queue each pass.', 'Same reason as d.', 'Loop variables of Dijkstra.'),
      N(11, 'Prepares y, the row of the neighbour being tried.', 'Declared once so every step can show it.', 'Set from r and the move each time.', 'Computing r + dr in every expression repeats the arithmetic.', 'Neighbour coordinates in grid searches.'),
      N(12, 'Prepares x, the column of the neighbour being tried.', 'Declared once so every step can show it.', 'Set from c and the move each time.', 'Same reason as y.', 'Neighbour coordinates in grid searches.'),
      N(13, 'Keeps going while some cell is waiting.', 'An empty queue means every reachable cell was expanded.', 'Tests the queue length.', 'A fixed number of passes would not know when to stop.', 'The main loop of Dijkstra.'),
      N(14, 'Orders the queue from cheapest to dearest.', 'The cheapest waiting cell can no longer be improved, so it is safe to expand.', 'Sorts the triples by their first number.', 'A heap would do this in O(log size).', 'Picking the next node in Dijkstra.'),
      N(15, 'Takes the cheapest cell off the queue.', 'It is the cell to expand now.', 'shift removes the first triple; destructuring fills d, r and c.', 'Popping from the end of a reverse-sorted array is faster but less obvious.', 'Popping the minimum of a priority queue.'),
      N(16, 'Checks whether this cell is the target.', 'Cells come off in cost order, so the target\'s first appearance carries the cheapest total.', 'Compares row and column with the target\'s.', 'Waiting until the queue empties also works but does extra work.', 'Early exit in single-target Dijkstra.'),
      N(17, 'Returns the cheapest total to the target.', 'No cheaper waiting cell exists, so no cheaper route exists.', 'Returns d directly.', 'Reading dist at the end gives the same value.', 'The answer of a single-target shortest-path search.'),
      N(19, 'Tries each of the four moves.', 'Each open neighbour might get a cheaper total through this cell.', 'dr and dc are the row and column change.', 'The move order only changes tie order, not the answer.', 'Relaxing the edges of a grid cell.'),
      N(20, 'Works out the neighbour\'s row.', 'The move changes the row by dr.', 'Adds dr to the current row r.', 'Writing r + dr in every later test repeats work.', 'Neighbour coordinates.'),
      N(21, 'Works out the neighbour\'s column.', 'The move changes the column by dc.', 'Adds dc to the current column c.', 'Same as for the row.', 'Neighbour coordinates.'),
      N(22, 'Checks whether the neighbour is off the grid or blocked.', 'The robot cannot leave the grid or enter a 0 cell.', 'Four bounds tests, then the wall test; || stops before reading outside the grid.', 'Padding the grid with a border of walls removes the bounds tests.', 'Guarding grid moves.'),
      N(23, 'Skips that move.', 'There is nothing to relax.', 'continue goes to the next direction.', 'Nesting the rest inside an if works too.', 'Early skip inside a loop.'),
      N(25, 'Checks whether entering the neighbour from here beats its best known total.', 'Only an improvement is worth recording and queueing.', 'd plus the neighbour\'s entry price, compared with its distance.', 'Queueing every move without the check would flood the queue.', 'Edge relaxation.'),
      N(26, 'Records the cheaper total for the neighbour.', 'It is the best known way to stand on that cell.', 'One assignment into the table.', 'Nothing simpler keeps the table correct.', 'Edge relaxation.'),
      N(27, 'Queues the neighbour at its new total.', 'It must be expanded later in cost order.', 'push adds a triple; the next sort places it.', 'Updating an existing queue entry would need to find it first.', 'Feeding a priority queue.'),
      N(31, 'Returns -1: the target never came off the queue.', 'The queue ran dry, so walls cut the target off.', 'A constant reached only when the target is unreachable.', 'A separate reachability search first would add work.', 'The "unreachable" answer of a shortest-path search.'),
    ],
    complexity: { time: 'O(R · C · log(R · C))', space: 'O(R · C)', reason: 'Each cell is improved at most a few times (four neighbours), so the queue sees O(R · C) pushes, each O(log) with a heap. The distance table and queue hold O(R · C) entries. In the original, the DFS that maps the hidden grid first adds O(R · C) robot moves.' },
  },
  teaching: {
    statement: 'A robot stands on a grid of cells. Each cell is either blocked (0) or open with an entry cost: moving into that cell costs its value, and the cell the robot starts on is free. Moves go up, down, left or right. Find the least total cost for the robot to reach the target cell, or -1 if it cannot. In the original problem the grid is hidden: you only get a robot interface that can test whether a move is possible, make a move (learning the entered cell\'s cost) and say whether it stands on the target. Here the grid, start and target are typed in directly, which is what the first phase of the real solution reconstructs.',
    inputFormat: 'grid: rows of digits, 0 = blocked, 1–9 = entry cost. start and target: "row, column", 0-based, both open and different.',
    outputFormat: 'One whole number: the cheapest total cost of the cells entered from start to target, or -1 when the target is unreachable.',
    intuition: 'Once the map is known it is a weighted shortest-path problem where every cell is a node and entering it costs its value. Costs are never negative, so Dijkstra works: the cheapest unexpanded cell can never be improved later. Because the price sits on the cell being entered, every route into a cell pays the same last step, so the first total written for a cell is already its best and no out-of-date queue entries ever appear.',
    bruteForce: 'Bellman-Ford style: keep sweeping all cells, lowering neighbours\' costs, until a sweep changes nothing. Up to R · C sweeps of R · C cells: O((R · C)²).',
    optimal: 'Phase 1 in the original: depth-first search with the robot (move, record the cell\'s cost, recurse, move back the opposite way) to draw the map. Phase 2: Dijkstra from the start over the drawn map, O(R · C log(R · C)).',
    edgeCases: ['The target is walled off: answer -1.', 'Start and target side by side: the answer is just the target\'s cost.', 'A single row or column: there is only one way to go.', 'A cheap long detour beats a short dear route.'],
    mistakes: ['Charging the start cell\'s cost.', 'Using plain BFS, which counts steps, not costs.', 'Forgetting that a 0 cell is a wall, not a free cell.', 'In the original: forgetting to move the robot back after exploring a branch, so the map gets drawn at the wrong place.'],
    hints: ['If you could see the whole grid, which classic algorithm would you use?', 'Is any cost negative? What does that allow?', 'In the original, how does the robot get back after exploring one direction?'],
    interview: 'Split the problem in two: map the hidden grid with a DFS that backtracks the robot (use coordinates relative to the start, so a 2R × 2C table is enough), then run Dijkstra on the map. Say why BFS is wrong (weights differ) and why Dijkstra is right (no negative costs).',
  },
  examples: [
    { name: 'Cheap detour wins', raw: { grid: '1 9 1\n1 9 1\n1 1 1', start: '0, 0', target: '0, 2' }, why: 'Going straight across costs 9 + 1 = 10; walking round the bottom costs 6 cells of 1 each.' },
    { name: 'Walled off', raw: { grid: '2 0 3\n2 0 3', start: '0, 0', target: '1, 2' }, why: 'A column of walls splits the grid, so the answer is -1.' },
    { name: 'Mixed walls and prices', raw: { grid: '5 1 0 2\n3 0 4 1\n2 2 2 0\n0 7 1 3', start: '3, 1', target: '0, 3' }, why: 'Several routes around the walls compete; the cheapest one bends around two walls.' },
    { name: 'One row, start not charged', raw: { grid: '4 1 3', start: '0, 2', target: '0, 0' }, why: 'Only the entered cells count: 1 + 4 = 5, never the 3 under the start.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, MAX);
    const cols = randInt(rand, rows === 1 ? 2 : 1, MAX);
    const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < 0.25 ? 0 : randInt(rand, 1, 9))));
    const cells: Cell[] = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push([y, x]);
    const a = randInt(rand, 0, cells.length - 1);
    let b = randInt(rand, 0, cells.length - 2);
    if (b >= a) b += 1;
    const [sy, sx] = cells[a] as Cell;
    const [ty, tx] = cells[b] as Cell;
    (grid[sy] as number[])[sx] = randInt(rand, 1, 9);
    (grid[ty] as number[])[tx] = randInt(rand, 1, 9);
    return { grid: gridText(grid), start: `${S(sy)}, ${S(sx)}`, target: `${S(ty)}, ${S(tx)}` };
  },
});
