import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const MAX_SIDE = 5;

const header = solveNote(
  'returns the largest distance from an empty plot to its nearest building, or -1 when there is no building or no empty plot',
  'grid, a square of 0s (empty plots) and 1s (buildings)',
  'A plain function fits: the grid is only read and one distance comes back.',
  'Nearest-facility questions on a grid: distance to the closest exit, shop, hospital or sensor.',
);

const cellAt = (v: unknown, n: number): number | null => (typeof v === 'number' && v >= 0 && v < n ? v : null);

/** The map: B for buildings, known distances once the search has found them, and the cell in focus. */
function plotPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const g = input.grid;
  const n = g.length;
  const dist = Array.isArray(v['dist']) ? (v['dist'] as number[][]) : null;
  const cells = g.map((row, i) => row.map((x, j) => (x === 1 ? 'B' : dist === null ? '.' : (dist[i]?.[j] ?? -1) < 0 ? '' : S(dist[i]?.[j]))));
  const nr = cellAt(v['nr'], n);
  const nc = cellAt(v['nc'], n);
  const r = cellAt(v['r'], n);
  const c = cellAt(v['c'], n);
  const current: [number, number] | null = nr !== null && nc !== null ? [nr, nc] : r !== null && c !== null ? [r, c] : null;
  const tones = g.map((row, i) => row.map((x, j) => (current !== null && current[0] === i && current[1] === j ? ('on' as const) : x === 1 ? ('muted' as const) : dist !== null && (dist[i]?.[j] ?? -1) > 0 ? ('done' as const) : ('plain' as const))));
  if (Array.isArray(v['queue'])) {
    const head = typeof v['head'] === 'number' ? v['head'] : 0;
    const deps = (v['queue'] as [number, number][]).slice(head);
    return gridViz(cells, { tones, current, deps, depsLabel: 'cells waiting in the queue' });
  }
  const br = cellAt(v['br'], n);
  const bc = cellAt(v['bc'], n);
  return gridViz(cells, { tones, current, deps: br !== null && bc !== null ? [[br, bc]] : [], depsLabel: 'cell being measured against' });
}

export const furthestEmptyPlotFromBuildings = problem<In, number>({
  id: 'furthest-empty-plot-from-buildings',
  title: 'Furthest Empty Plot From Buildings',
  source: restCredit(751, 'Furthest Empty Plot From Buildings', [tufPage('furthest-empty-plot-from-buildings', 'Furthest Empty Plot From Buildings')]),
  family: 'graph',
  catalogueIds: ['t0751'],
  fields: [{ name: 'grid', label: 'Map', hint: 'A square: one row per line, 0 for an empty plot and 1 for a building, e.g. "010" then "000" then "100". 1 to 5 rows, as many columns as rows.', multiline: true }],
  limits: 'A square of side 1–5 made of 0s and 1s. (The original allows side 100; five by five keeps the all-pairs brute force under the step budget.)',
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['grid'], 'grid', MAX_SIDE, MAX_SIDE);
    if (!g.ok) return g;
    const width = g.input[0]?.length ?? 0;
    if (width !== g.input.length) return err('grid', `The map must be square: it has ${S(g.input.length)} rows but ${S(width)} columns.`);
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const cells = grid.flatMap((row, i) => row.map((x, j) => ({ x, i, j })));
    const buildings = cells.filter((p) => p.x === 1);
    const empty = cells.filter((p) => p.x === 0);
    if (buildings.length === 0 || empty.length === 0) return -1;
    return Math.max(...empty.map((e) => Math.min(...buildings.map((b) => Math.abs(e.i - b.i) + Math.abs(e.j - b.j)))));
  },
  format: (o) => S(o),
  pic: plotPic,
  brute: {
    name: 'Measure every empty plot against every building',
    idea: 'For each empty plot, look at every building, take the smallest step distance |row difference| + |column difference|, and keep the largest of those smallest distances. With n² cells this is about n⁴ distance checks.',
    watch: ['n', 'r', 'c', 'near', 'br', 'bc', 'best'],
    listing: `function solve({ grid }) {
  const n = grid.length;
  let best = -1;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === 0) {
        let near = Infinity;
        for (let br = 0; br < n; br++) {
          for (let bc = 0; bc < n; bc++) {
            if (grid[br][bc] === 1) {
              near = Math.min(near, Math.abs(r - br) + Math.abs(c - bc));
            }
          }
        }
        if (near !== Infinity) {
          best = Math.max(best, near);
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the side length of the square, n.', 'All four loops run over rows and columns from 0 to n - 1.', 'grid.length; the grid is square, so it is the width too.', 'Reading grid[0].length for columns is needed only for non-square grids.', 'Naming the size of a matrix before looping over it.'),
      N(3, 'Starts the answer at -1.', 'With no building or no empty plot the answer must stay -1.', 'Any real distance is at least 1, so it replaces -1.', 'Checking the two special cases first would need a separate scan.', 'A running maximum with a "none" sentinel.'),
      N(4, 'Picks the row of a candidate plot, r.', 'Every cell may be the empty plot furthest from buildings.', 'r runs from 0 to n - 1.', 'Listing the empty plots first would make the loops shorter but add a list.', 'The outer loop over a matrix.'),
      N(5, 'Picks the column of a candidate plot, c.', 'Together with r it names one cell.', 'c runs from 0 to n - 1.', 'One loop over r * n + c works as well but reads worse.', 'The inner loop over a matrix.'),
      N(6, 'Checks that the cell is an empty plot.', 'Only empty plots are measured; buildings are not candidates.', 'A 0 means empty.', 'Skipping with continue would save a nesting level.', 'Filtering the cells that a question is about.'),
      N(7, 'Starts this plot\'s nearest-building distance at Infinity.', 'Any real building is closer than Infinity, so the first one replaces it.', 'If it is still Infinity later, there is no building at all.', 'A large number like 99 works but hides the meaning.', 'A running minimum with an "unset" sentinel.'),
      N(8, 'Picks the row of a building to measure against, br.', 'Every cell could be a building.', 'br runs from 0 to n - 1.', 'Collecting the buildings in a list first would skip the empty cells.', 'An inner search over the whole matrix.'),
      N(9, 'Picks the column of a building to measure against, bc.', 'Together with br it names one cell.', 'bc runs from 0 to n - 1.', 'A single loop over a list of buildings would be shorter.', 'An inner search over the whole matrix.'),
      N(10, 'Checks that this cell is a building.', 'Only buildings count as nearest neighbours.', 'A 1 means a building.', 'Nothing simpler decides whether to measure.', 'Filtering the targets of a distance search.'),
      N(11, 'Keeps the smaller of the nearest so far and this building\'s distance.', 'The plot cares only about its closest building.', 'Step distance is |row difference| + |column difference|.', 'Straight-line distance would answer a different question.', 'Updating a running minimum with Manhattan distance.'),
      N(15, 'Checks that at least one building was found.', 'With no building at all, the distance means nothing and -1 must remain.', 'near is still Infinity only when no building exists.', 'Counting buildings up front would make this test unnecessary.', 'Guarding against an unset sentinel.'),
      N(16, 'Keeps the larger of the best so far and this plot\'s distance.', 'The answer is the empty plot that is furthest from its nearest building.', 'Math.max returns the bigger of the two.', 'An if (near > best) best = near does the same.', 'Updating a running maximum.'),
      N(21, 'Returns the largest nearest-building distance, or -1.', 'Every empty plot has been measured against every building.', 'best is still -1 when there were no buildings or no empty plots.', 'Returning the plot\'s position would answer "where", not "how far".', 'The end of an exhaustive min-max search.'),
    ],
    complexity: { time: 'O(n⁴)', space: 'O(1)', reason: 'Each of the n² cells is compared with all n² cells; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Breadth-first search from all buildings at once',
    idea: 'Put every building in a queue at distance 0 and spread outwards one step at a time, like rings of water. The first time a plot is reached, it is reached from its nearest building. The last plot reached is the furthest, and its distance is the answer.',
    watch: ['n', 'dist', 'queue', 'dr', 'dc', 'best', 'head', 'r', 'c', 'd', 'nr', 'nc'],
    listing: `function solve({ grid }) {
  const n = grid.length;
  const dist = grid.map((row) => row.map((x) => (x === 1 ? 0 : -1)));
  const queue = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === 1) {
        queue.push([r, c]);
      }
    }
  }
  if (queue.length === 0 || queue.length === n * n) {
    return -1;
  }
  const dr = [1, -1, 0, 0];
  const dc = [0, 0, 1, -1];
  let best = -1;
  let head = 0;
  while (head < queue.length) {
    const [r, c] = queue[head];
    head++;
    for (let d = 0; d < 4; d++) {
      const nr = r + dr[d];
      const nc = c + dc[d];
      if (nr >= 0 && nr < n && nc >= 0 && nc < n && dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1;
        best = dist[nr][nc];
        queue.push([nr, nc]);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the side length of the square, n.', 'The bounds checks and the "all buildings" test use it.', 'grid.length; the grid is square, so it is the width too.', 'Reading grid[0].length separately is needed only for non-square grids.', 'Naming the size of a matrix before searching it.'),
      N(3, 'Makes the distance table, dist: 0 on buildings, -1 elsewhere.', 'It records each plot\'s distance and doubles as the "visited" mark.', 'Two nested maps build a fresh n × n table from the grid.', 'A separate visited table plus distances would store the same thing twice.', 'Setting up a breadth-first search on a grid.'),
      N(4, 'Creates the queue of cells to spread from.', 'Breadth-first search handles cells in the order they were reached.', 'A plain array; head below marks the front instead of shift.', 'shift() would move every element on each removal.', 'A FIFO queue for breadth-first search.'),
      N(5, 'Scans the rows to find the buildings, r.', 'Every building is a starting point of the search.', 'r runs from 0 to n - 1.', 'Searching from each building separately would repeat work many times.', 'Seeding a multi-source search.'),
      N(6, 'Scans the columns of row r, c.', 'Together with r it names one cell.', 'c runs from 0 to n - 1.', 'One loop over r * n + c is equal but reads worse.', 'Seeding a multi-source search.'),
      N(7, 'Checks whether this cell is a building.', 'Only buildings start the search.', 'A 1 means a building.', 'Reading dist[r][c] === 0 would be an equal test.', 'Choosing the sources of a search.'),
      N(8, 'Adds the building to the queue.', 'All buildings start together at distance 0.', 'push appends the [row, column] pair.', 'Starting from one building at a time loses the "nearest first" order.', 'Multi-source breadth-first search.'),
      N(12, 'Checks for no buildings or no empty plots.', 'In both cases there is no distance to report.', 'An empty queue means no building; n * n entries mean no empty plot.', 'Running the search anyway would leave best at -1 too, but less clearly.', 'Handling special cases before the main work.'),
      N(13, 'Returns -1 for those special cases.', 'The problem asks for -1 when the question has no answer.', 'Stops before the search starts.', 'Throwing an error would not match the asked output.', 'Early exit on degenerate input.'),
      N(15, 'Lists the row steps of the four neighbours, dr.', 'A plot is one step from the cells above, below, left and right.', 'Paired with dc by index: down, up, right, left.', 'Writing four separate if blocks repeats the same code four times.', 'Direction arrays for grid moves.'),
      N(16, 'Lists the column steps of the four neighbours, dc.', 'Together with dr it gives the four moves.', 'dc[d] goes with dr[d] for the same direction d.', 'An array of [dr, dc] pairs is an equal layout.', 'Direction arrays for grid moves.'),
      N(17, 'Starts the answer at -1.', 'It is replaced by the distance of each newly reached plot.', 'At least one plot is reached, because both kinds of cell exist.', 'Scanning dist for its maximum at the end gives the same value.', 'Tracking the last value of a search.'),
      N(18, 'Points head at the front of the queue.', 'Items before head have been handled already.', 'head grows by one per handled cell.', 'Using shift() would cost O(length) per removal.', 'An index-based queue.'),
      N(19, 'Keeps going while cells are waiting.', 'Each waiting cell may reach new plots.', 'The queue grows as plots are found, so the test is made every pass.', 'Processing one distance level per pass is an equal layout.', 'The main loop of breadth-first search.'),
      N(20, 'Takes the cell at the front, naming its row r and column c.', 'Cells come out in order of distance from the nearest building.', 'Array destructuring splits the [row, column] pair.', 'Storing the distance in the queue too would duplicate dist.', 'Dequeuing in breadth-first search.'),
      N(21, 'Moves the front of the queue past this cell.', 'It will not be handled again.', 'head grows by one.', 'shift() removes it too but moves every other item.', 'Advancing an index-based queue.'),
      N(22, 'Tries the four directions, d.', 'Every neighbour one step away may be a new plot.', 'd runs from 0 to 3 over dr and dc.', 'Diagonal moves would be wrong: they are two steps in this distance.', 'Visiting grid neighbours.'),
      N(23, 'Works out the neighbour\'s row, nr.', 'The neighbour is one row step from r.', 'Adds dr[d] to r.', 'Inlining r + dr[d] in every use would repeat it.', 'Computing a neighbour position.'),
      N(24, 'Works out the neighbour\'s column, nc.', 'The neighbour is one column step from c.', 'Adds dc[d] to c.', 'Inlining c + dc[d] in every use would repeat it.', 'Computing a neighbour position.'),
      N(25, 'Checks that the neighbour is on the map and not reached yet.', 'Off-map cells do not exist, and a reached plot already has its smallest distance.', 'Four bounds tests, then dist === -1; && stops before reading outside the map.', 'Checking dist first would read rows that do not exist.', 'The visit test of breadth-first search.'),
      N(26, 'Gives the neighbour a distance one more than this cell\'s.', 'It is reached first from here, so this is its nearest-building distance.', 'dist[r][c] + 1, written into the table, which also marks it visited.', 'Marking when dequeued instead would let a cell be queued twice.', 'Recording a distance in breadth-first search.'),
      N(27, 'Remembers this distance as the answer so far, best.', 'Plots are reached in non-decreasing distance, so the last one is the largest.', 'A plain assignment; no comparison is needed.', 'Math.max(best, ...) is safe too but does unneeded work.', 'Reading the depth of the last level of a search.'),
      N(28, 'Adds the neighbour to the queue.', 'It may in turn reach plots one step further away.', 'push appends [nr, nc] at the back.', 'Recursion here would turn the search depth-first and break the order.', 'Enqueuing in breadth-first search.'),
      N(32, 'Returns the largest nearest-building distance.', 'The search has reached every empty plot.', 'best holds the distance of the last plot reached.', 'Scanning dist for its maximum would return the same number.', 'The end of a multi-source breadth-first search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'Each of the n² cells enters the queue at most once and checks four neighbours; the distance table and the queue each hold up to n² entries.' },
  },
  teaching: {
    statement: 'A square map of side n has a 0 for each empty plot and a 1 for each building. Distance is counted in grid steps: |row difference| + |column difference|. For every empty plot, find how far its nearest building is. Return the largest of those values, or -1 if the map has no buildings or no empty plots.',
    inputFormat: 'grid: n rows of n cells, each 0 (empty plot) or 1 (building).',
    outputFormat: 'One number: the largest nearest-building distance, or -1.',
    intuition: 'Instead of asking every plot to look for buildings, let all buildings spread outwards together, one step per round. Each plot is reached first by its nearest building, so the round in which it is reached is its distance. The last round is the answer.',
    bruteForce: 'For every empty plot, measure every building and keep the minimum; then take the maximum: O(n⁴) time, O(1) memory.',
    optimal: 'Multi-source breadth-first search from all buildings at once, over the four neighbours: O(n²) time and memory.',
    edgeCases: ['n = 1 → a single cell is either only a building or only a plot: -1.', 'No buildings at all → -1.', 'No empty plots at all → -1.', 'One building in a corner → the opposite corner, 2(n - 1) away.'],
    mistakes: ['Running a separate search from each building or each plot, which is much slower.', 'Marking cells visited when they leave the queue rather than when they enter it, so cells are queued more than once.', 'Allowing diagonal moves, which are two steps in this distance.'],
    hints: ['Which plot does a search starting from all buildings at the same time reach last?', 'Why is the first time a plot is reached also the distance to its nearest building?'],
    interview: 'Say "multi-source BFS" and why it works: all sources start in the same round, so distances come out in order. Handle the -1 cases before searching. A two-pass dynamic programming sweep (top-left then bottom-right) is a fine alternative with O(1) extra memory.',
  },
  examples: [
    { name: 'Buildings in two corners', raw: { grid: '1000\n0000\n0000\n0001' }, why: 'Several plots, such as the other two corners, are 3 steps from both buildings: answer 3.' },
    { name: 'One building in the middle', raw: { grid: '00000\n00000\n00100\n00000\n00000' }, why: 'The four corners are each 4 steps away, the furthest any plot can be.' },
    { name: 'No buildings', raw: { grid: '000\n000\n000' }, why: 'There is nothing to measure against, so the answer is -1.' },
    { name: 'No empty plots', raw: { grid: '11\n11' }, why: 'There is no plot to report on, so the answer is -1.' },
    { name: 'Single cell', raw: { grid: '0' }, why: 'The smallest map: one empty plot and no building gives -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.25 ? MAX_SIDE : MAX_SIDE - 1);
    const p = [0, 0.1, 0.3, 0.7][randInt(rand, 0, 3)] ?? 0.3;
    const rows = Array.from({ length: n }, () => Array.from({ length: n }, () => (rand() < p ? '1' : '0')).join(''));
    return { grid: rows.join('\n') };
  },
});
