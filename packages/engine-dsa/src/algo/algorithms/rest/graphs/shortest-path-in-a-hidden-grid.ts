import type { Parsed, Viz } from '../../../types.js';
import { type Cell, cellViz, charGridOf, gridText } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly grid: string[][];
}

const MAX_R = 4;
const MAX_C = 5;

const header = solveNote(
  'returns the fewest moves from the robot\'s start S to the target T, or -1 if T cannot be reached',
  'grid (rows of S, T, . for open and # for blocked)',
  'A plain function is enough; the grid stands in for the robot\'s sensors.',
  'Robots and game agents that must map an unknown place before planning a route.',
);

const pos = (v: unknown): Cell | null => (Array.isArray(v) && typeof v[0] === 'number' && typeof v[1] === 'number' ? [v[0], v[1]] : null);
const table = (v: unknown): unknown[][] | null => (Array.isArray(v) && v.every((r) => Array.isArray(r)) ? (v as unknown[][]) : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const dist = table(v['dist']);
  const known = table(v['known']);
  const r = typeof v['r'] === 'number' ? v['r'] : null;
  const c = typeof v['c'] === 'number' ? v['c'] : null;
  const current = (r !== null && c !== null && r < input.grid.length && c < (input.grid[0]?.length ?? 0) ? ([r, c] as Cell) : null);
  const queue = Array.isArray(v['queue']) && typeof v['head'] === 'number' ? (v['queue'] as unknown[]).slice(v['head']).map(pos).filter((x): x is Cell => x !== null) : [];
  return cellViz(input.grid, {
    text: (ch, y, x) => {
      const d = dist?.[y]?.[x];
      if (typeof d === 'number' && d >= 0) return ch === 'S' || ch === 'T' ? `${S(ch)}${S(d)}` : S(d);
      if (known !== null && known[y]?.[x] === '?') return '?';
      return S(ch);
    },
    tone: (ch, y, x) => {
      if (ch === '#') return 'off';
      const d = dist?.[y]?.[x];
      if (typeof d === 'number' && d >= 0) return 'done';
      if (known !== null && known[y]?.[x] !== '?' && known[y]?.[x] !== undefined) return 'on';
      return ch === 'T' ? 'on' : 'plain';
    },
    current,
    waiting: queue,
  });
}

function countOf(grid: string[][], ch: string): number {
  return grid.reduce((s, row) => s + row.filter((x) => x === ch).length, 0);
}

export const shortestPathInAHiddenGrid = problem<In, number>({
  id: 'shortest-path-in-a-hidden-grid',
  title: 'Shortest Path in a Hidden Grid',
  source: restCredit(525, 'Shortest Path in a Hidden Grid', [
    tufPage('shortest-path-in-a-hidden-grid', 'Shortest Path in a Hidden Grid'),
    doocs(1778, 'Shortest Path in a Hidden Grid'),
    leetcode('shortest-path-in-a-hidden-grid', 1778, 'Shortest Path in a Hidden Grid'),
  ]),
  family: 'graph',
  catalogueIds: ['t0525'],
  fields: [
    { name: 'grid', label: 'Grid', hint: `One row per line: S = robot start, T = target, . = open, # = blocked. Exactly one S and one T. Up to ${S(MAX_R)} rows and ${S(MAX_C)} columns.`, multiline: true },
  ],
  limits: `1–${S(MAX_R)} rows, 1–${S(MAX_C)} columns, exactly one S and one T. (The original allows 500 × 500 and hides the grid behind a robot interface; here the grid is typed in and the robot\'s moves are simulated on it.)`,
  parse(raw): Parsed<In> {
    const g = charGridOf(raw['grid'], 'grid', { maxR: MAX_R, maxC: MAX_C, alphabet: 'ST.#' });
    if (!g.ok) return g;
    if (countOf(g.input, 'S') !== 1) return err('grid', 'The grid needs exactly one S (the robot\'s start).');
    if (countOf(g.input, 'T') !== 1) return err('grid', 'The grid needs exactly one T (the target).');
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const key = (r: number, c: number): string => `${S(r)},${S(c)}`;
    const sr = grid.findIndex((row) => row.includes('S'));
    const sc = (grid[sr] as string[]).indexOf('S');
    let layer: Cell[] = [[sr, sc]];
    const done = new Set<string>([key(sr, sc)]);
    let steps = 0;
    while (layer.length > 0) {
      if (layer.some(([r, c]) => grid[r]?.[c] === 'T')) return steps;
      const nextLayer: Cell[] = [];
      for (const [r, c] of layer) {
        for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]] as Cell[]) {
          const ch = grid[y]?.[x];
          if (ch !== undefined && ch !== '#' && !done.has(key(y, x))) {
            done.add(key(y, x));
            nextLayer.push([y, x]);
          }
        }
      }
      layer = nextLayer;
      steps++;
    }
    return -1;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Relax every cell again and again until nothing improves',
    idea: 'Give the start distance 0 and every other cell "unknown". Sweep over the whole grid; from every cell with a known distance, offer distance + 1 to each open neighbour if that is better. Repeat full sweeps until one changes nothing; then the target\'s distance is final.',
    watch: ['dist', 'changed', 'r', 'c', 'd', 'nr', 'nc', 'answer'],
    listing: `function solve({ grid }) {
  const dist = grid.map((row) => row.map((ch) => (ch === 'S' ? 0 : -1)));
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let changed = true;
  let r = 0;
  let c = 0;
  let d = [];
  let nr = 0;
  let nc = 0;
  let answer = -1;
  while (changed) {
    changed = false;
    for (r = 0; r < grid.length; r++) {
      for (c = 0; c < grid[r].length; c++) {
        if (dist[r][c] === -1) {
          continue;
        }
        for (d of dirs) {
          nr = r + d[0];
          nc = c + d[1];
          if (grid[nr]?.[nc] !== undefined && grid[nr][nc] !== '#' && (dist[nr][nc] === -1 || dist[nr][nc] > dist[r][c] + 1)) {
            dist[nr][nc] = dist[r][c] + 1;
            changed = true;
          }
        }
      }
    }
  }
  for (r = 0; r < grid.length; r++) {
    for (c = 0; c < grid[r].length; c++) {
      if (grid[r][c] === 'T') {
        answer = dist[r][c];
      }
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Builds dist: 0 at the start S, -1 ("not reached yet") everywhere else.', 'Distances grow outward from the start; nothing else is known at first.', 'map over rows and cells copies the grid\'s shape with numbers in it.', 'Infinity instead of -1 would make the comparisons simpler but prints poorly.', 'Initialising a shortest-distance table.'),
      N(3, 'Lists the four moves: down, up, right, left.', 'These are the only moves the robot has.', 'Each pair is a change in row and a change in column.', 'Writing four separate blocks of code would repeat the same logic.', 'Grid problems with 4-way movement.'),
      N(4, 'Sets changed to true so the first sweep runs.', 'Sweeps repeat until one of them improves nothing.', 'Starts true; each sweep resets it to false first.', 'A fixed count of rows × cols sweeps would also be enough, but wastes passes.', 'Repeat-until-stable loops (Bellman-Ford style).'),
      N(5, 'Declares r, the row being swept.', 'Declared before the loops so the picture can show it every step.', 'Starts at 0; the for loops reset it.', 'let inside the for header hides it outside the loop.', 'Keeping loop variables visible for tracing.'),
      N(6, 'Declares c, the column being swept.', 'Together with r it names the cell being worked on.', 'Starts at 0; the for loops reset it.', 'Same reason as r.', 'Keeping loop variables visible for tracing.'),
      N(7, 'Declares d, the move being tried.', 'The inner loop fills it with one of the four moves.', 'Starts as an empty array.', 'for (const d of dirs) would hide it outside the loop.', 'Keeping loop variables visible for tracing.'),
      N(8, 'Declares nr, the neighbour\'s row.', 'Each move leads to a neighbour cell whose distance may improve.', 'Starts at 0; set by r + d[0].', 'Computing it inline in the condition would hide it from the picture.', 'Naming the neighbour in grid searches.'),
      N(9, 'Declares nc, the neighbour\'s column.', 'Pairs with nr to name the neighbour cell.', 'Starts at 0; set by c + d[1].', 'Same reason as nr.', 'Naming the neighbour in grid searches.'),
      N(10, 'Starts the answer at -1, meaning "target not reached".', 'If the target never got a distance, -1 is the right answer.', 'A plain assignment.', 'Declaring it here, before the sweeps, keeps it visible on every step.', 'Defaulting to the "impossible" answer.'),
      N(11, 'Repeats full sweeps while the last one improved something.', 'Once a sweep changes nothing, every distance is final.', 'Checks the changed flag.', 'Breadth-first search reaches the final distances in one pass instead.', 'Iterating to a fixed point.'),
      N(12, 'Resets changed to false for this sweep.', 'Only an improvement during this sweep should set it again.', 'A plain assignment.', 'Counting improvements would also work.', 'Detecting a quiet pass.'),
      N(13, 'Visits every row, top to bottom.', 'Each sweep looks at the whole grid.', 'r runs from 0 to the last row.', 'Sweeping in a different order changes how many sweeps are needed, not the answer.', 'Full scans of a grid.'),
      N(14, 'Visits every column of row r.', 'Every cell gets its turn to pass its distance on.', 'c runs from 0 to the last column.', 'Alternating sweep directions can converge faster.', 'Full scans of a grid.'),
      N(15, 'Checks whether this cell has not been reached yet.', 'A cell with no known distance has nothing to pass on.', 'Compares dist[r][c] with -1.', 'Skipping this test would add 1 to -1 and spread nonsense.', 'Only relaxing from known cells.'),
      N(16, 'Skips to the next cell.', 'Unreached cells, including walls, cannot help their neighbours.', 'continue jumps to the next c.', 'Wrapping the rest in an else block does the same.', 'Early skip inside a loop.'),
      N(18, 'Tries each of the four moves from (r, c).', 'Any neighbour might be reached more cheaply through this cell.', 'for…of fills d with each move.', 'Four copied blocks would repeat the same code.', 'Relaxing all edges of a cell.'),
      N(19, 'Works out the neighbour\'s row.', 'The move changes the row by d[0].', 'Adds the row change d[0] to r.', 'Inlining it would hide the neighbour from the picture.', 'Moving on a grid.'),
      N(20, 'Works out the neighbour\'s column.', 'The move changes the column by d[1].', 'Adds the column change d[1] to c.', 'Same reason as nr.', 'Moving on a grid.'),
      N(21, 'Checks the neighbour is inside, open, and improved by going through (r, c).', 'Only open cells can be entered, and only a shorter distance is worth recording.', 'grid[nr]?.[nc] is undefined outside the grid; then the wall test; then unknown or longer distance.', 'Splitting the test over several ifs is clearer but longer.', 'The relaxation step of shortest paths.'),
      N(22, 'Records the shorter distance for the neighbour.', 'One more move than (r, c) is the best known way there.', 'Adds one to dist[r][c].', 'Storing the parent too would let the route be printed.', 'Relaxing an edge.'),
      N(23, 'Notes that this sweep improved something.', 'Another sweep is needed, since the improvement may spread further.', 'Sets changed to true.', 'Without it the loop would stop after one sweep.', 'Detecting progress in a fixed-point loop.'),
      N(29, 'Scans every row for the target.', 'The target\'s distance is the answer.', 'r runs over the rows again.', 'Storing T\'s position during parsing would avoid this scan.', 'Locating a marked cell.'),
      N(30, 'Scans every column of row r.', 'Every cell is checked for T.', 'c runs over the columns.', 'indexOf on each row would do the same.', 'Locating a marked cell.'),
      N(31, 'Checks whether this cell is the target T.', 'Only T\'s distance matters.', 'Compares the cell with \'T\'.', 'Comparing positions would need T found first.', 'Locating a marked cell.'),
      N(32, 'Takes T\'s distance as the answer.', 'dist holds the fewest moves, or -1 if T was never reached.', 'Copies dist[r][c].', 'Returning here directly also works.', 'Reading the result from a distance table.'),
      N(36, 'Returns the fewest moves, or -1.', 'The sweeps have settled every distance.', 'answer holds T\'s distance.', 'Returning the route would need parent links.', 'The end of a shortest-path search.'),
    ],
    complexity: { time: 'O((mn)²)', space: 'O(mn)', reason: 'Each sweep costs m·n cells; in the worst case (a winding corridor) about m·n sweeps are needed before nothing changes.' },
  },
  optimal: {
    name: 'Explore the hidden map depth-first, then breadth-first search it',
    idea: 'First let the robot walk: a depth-first search moves into every open neighbour it has not seen, writing each cell onto a map, and steps back when stuck. Then, on that map, a breadth-first search from the start finds the fewest moves to the target, layer by layer.',
    watch: ['known', 'r', 'c', 'dist', 'queue', 'head'],
    listing: `function solve({ grid }) {
  const sr = grid.findIndex((row) => row.includes('S'));
  const sc = grid[sr].indexOf('S');
  const known = grid.map((row) => row.map(() => '?'));
  const dist = grid.map((row) => row.map(() => -1));
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const queue = [];
  let head = 0;
  let r = sr;
  let c = sc;
  function explore(r, c) {
    known[r][c] = grid[r][c];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (grid[nr]?.[nc] !== undefined && grid[nr][nc] !== '#' && known[nr][nc] === '?') {
        explore(nr, nc);
      }
    }
  }
  explore(sr, sc);
  dist[sr][sc] = 0;
  queue.push([sr, sc]);
  while (head < queue.length) {
    [r, c] = queue[head];
    head++;
    if (known[r][c] === 'T') {
      return dist[r][c];
    }
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (known[nr]?.[nc] !== undefined && known[nr][nc] !== '?' && dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1;
        queue.push([nr, nc]);
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Finds the row of the start S.', 'The robot does not know where it is; the start serves as the origin of its map.', 'findIndex returns the first row containing S.', 'The original gives no coordinates at all, so solutions call the start (0, 0) and allow negative offsets.', 'Fixing a reference point before exploring.'),
      N(3, 'Finds the column of the start S.', 'Together with sr it is where the robot stands.', 'indexOf on that row.', 'Scanning every cell would do the same with more code.', 'Fixing a reference point before exploring.'),
      N(4, 'Makes the robot\'s map, known, with every cell unknown ("?").', 'The robot learns cells only by walking into them.', 'Same shape as the grid, filled with \'?\'.', 'A Map from "r,c" strings to cell types suits a grid of unknown size.', 'Building a map of an unseen space.'),
      N(5, 'Makes dist, the fewest moves to each cell, all -1 ("not reached") for now.', 'The breadth-first search in the second phase fills it in layer by layer.', 'Same shape as the grid, filled with -1.', 'A Map keyed by "r,c" would suit a grid of unknown size.', 'Initialising BFS distances.'),
      N(6, 'Lists the four moves: down, up, right, left.', 'These are the robot\'s only possible moves.', 'Each pair is a row change and a column change.', 'The original names them U, D, L, R; numbers are easier to add.', 'Grid problems with 4-way movement.'),
      N(7, 'Creates the empty queue for the breadth-first search.', 'Cells wait here in order of their distance from S.', 'A plain array; cells are taken from the front using head.', 'A queue of "r,c" strings works too.', 'Preparing a BFS queue.'),
      N(8, 'Sets head, the position of the next cell to take from the queue.', 'Moving an index is cheaper than removing from the front of an array.', 'Starts at 0, the front of the queue.', 'queue.shift() is simpler but costs O(length) each time.', 'An array used as a queue.'),
      N(9, 'Declares r, the row of the cell the search is on.', 'The search phase fills it; the walk uses its own r, so both phases show their current cell.', 'Starts at the start row.', 'A separate name for each phase would work but adds names to follow.', 'Keeping the current cell visible for tracing.'),
      N(10, 'Declares c, the column of the cell the search is on.', 'Pairs with r to name the current cell.', 'Starts at the start column.', 'Same reason as r.', 'Keeping the current cell visible for tracing.'),
      N(11, 'Defines explore, the robot\'s walk from cell (r, c).', 'Depth-first search is how a robot that can only step and step back maps a maze.', 'A nested function that calls itself for each new open neighbour.', 'Breadth-first exploration would need the robot to teleport between far cells.', 'Mapping an unknown space by walking.'),
      N(12, 'Writes the current cell onto the map.', 'The robot is standing here, so it now knows this cell (and whether it is T).', 'Copies grid[r][c] into known[r][c].', 'Recording only "open" would lose where the target is.', 'Marking a cell as visited in a DFS.'),
      N(13, 'Tries each of the four moves from here.', 'Every open, unseen neighbour must be visited for the map to be complete.', 'for…of with destructuring into dr and dc.', 'Stopping at the target would leave shorter routes unmapped.', 'Expanding a cell in DFS.'),
      N(14, 'Works out the neighbour\'s row.', 'The move changes the row by dr.', 'Adds the row change dr to r.', 'Inlining it in the test would repeat the sum.', 'Moving on a grid.'),
      N(15, 'Works out the neighbour\'s column.', 'The move changes the column by dc.', 'Adds the column change dc to c.', 'Same reason as the row.', 'Moving on a grid.'),
      N(16, 'Checks the move is possible and the cell is still unknown.', 'In the original this is canMove(direction) plus "not on my map yet".', 'Inside the grid, not a wall, and still \'?\' on the map.', 'Revisiting known cells would loop forever between two open cells.', 'The visited test of DFS.'),
      N(17, 'Steps into the neighbour and explores from there.', 'After the call returns, the robot steps back the opposite way to (r, c).', 'A recursive call; returning plays the role of the move back.', 'An explicit stack of moves would avoid recursion depth limits on huge grids.', 'Depth-first search with backtracking.'),
      N(21, 'Starts the walk from the start cell.', 'Afterwards the map holds every cell reachable from S.', 'One call; recursion covers the rest.', 'Calling it from T is impossible: the robot starts at S.', 'Running a DFS from a source.'),
      N(22, 'Sets the start\'s distance to 0.', 'The robot is there already; no moves needed.', 'A plain assignment into dist.', 'Starting from T and searching to S gives the same number.', 'Seeding a breadth-first search.'),
      N(23, 'Puts the start cell in the queue.', 'The search spreads outward from S.', 'push appends one [row, col] pair.', 'Seeding with T and searching backwards gives the same number.', 'Seeding a breadth-first search.'),
      N(24, 'Keeps going while cells wait in the queue.', 'An empty queue means every mapped cell reachable from S was reached.', 'Compares head with the queue length.', 'A layer-by-layer loop counts distance without dist, at the cost of more code.', 'The main loop of BFS.'),
      N(25, 'Takes the next waiting cell into r and c.', 'BFS takes cells in order of distance, nearest first.', 'Destructures queue[head] into the outer r and c.', 'shift would also work, more slowly.', 'Dequeuing in BFS.'),
      N(26, 'Moves head past the taken cell.', 'The next pass takes the following cell.', 'head++ adds one.', 'Forgetting it would loop on the same cell.', 'Dequeuing in BFS.'),
      N(27, 'Checks whether this cell is the target.', 'BFS reaches every cell first by a shortest route, so its distance is final.', 'Reads the map at (r, c).', 'Checking when a cell is queued instead saves one layer of work.', 'Stopping a BFS at the goal.'),
      N(28, 'Returns the target\'s distance: the fewest moves.', 'No shorter route can exist, because BFS goes in distance order.', 'Reads dist at (r, c).', 'Continuing would only find longer routes.', 'The end of a BFS with a goal.'),
      N(30, 'Tries each of the four moves from (r, c).', 'Each mapped, unvisited neighbour is one move further away.', 'for…of with destructuring.', 'A neighbour list built during exploration would serve the same purpose.', 'Expanding a cell in BFS.'),
      N(31, 'Works out the neighbour\'s row.', 'The move changes the row by dr.', 'Adds the row change dr to r.', 'Inlining it would repeat the sum.', 'Moving on a grid.'),
      N(32, 'Works out the neighbour\'s column.', 'The move changes the column by dc.', 'Adds the column change dc to c.', 'Same reason as the row.', 'Moving on a grid.'),
      N(33, 'Checks the neighbour is on the map and not yet given a distance.', 'Only cells the robot actually walked are usable; each gets its first (shortest) distance once.', 'Inside the grid, not \'?\' on the map, and dist still -1.', 'Reading grid instead of known would cheat: the robot cannot see unmapped cells.', 'The visited test of BFS.'),
      N(34, 'Gives the neighbour a distance one more than (r, c).', 'It is first reached from (r, c), so this is its shortest distance.', 'dist[r][c] plus 1.', 'Storing parents too would let the route be printed.', 'Labelling a BFS layer.'),
      N(35, 'Queues the neighbour.', 'Its own neighbours are one move further still.', 'push appends [nr, nc].', 'unshift would break the distance order.', 'Enqueuing in BFS.'),
      N(39, 'Returns -1: the target was never reached.', 'The robot\'s map has no route from S to T.', 'A plain return of the "impossible" value.', 'Checking whether T is on the map before BFS would also give -1 early.', 'The fallback of a BFS that misses its goal.'),
    ],
    complexity: { time: 'O(mn)', space: 'O(mn)', reason: 'The walk enters each open cell once and the search takes each mapped cell once, four moves each; the map, distances and queue each hold up to m·n cells.' },
  },
  teaching: {
    statement: 'A robot stands somewhere in a rectangular grid it cannot see. Some cells are blocked, one is the target. The robot can only ask whether it can step in a direction, step, and ask whether it is on the target. Find the fewest steps from the robot\'s start to the target, or -1 if there is no way. Here the hidden grid is typed in as text, and the robot\'s questions are answered by looking at it.',
    inputFormat: 'grid: rows of characters, S for the robot\'s start, T for the target, . for an open cell and # for a blocked one. Exactly one S and one T.',
    outputFormat: 'One number: the fewest moves from S to T, or -1 if the target cannot be reached.',
    intuition: 'Shortest routes on a grid with equal-cost moves are what breadth-first search finds. The twist in the original is that the robot cannot jump around, so a breadth-first search cannot be run directly: first walk the whole reachable area depth-first (stepping back after each dead end) to draw a map, then run the breadth-first search on the map.',
    bruteForce: 'Keep a distance table and sweep the whole grid again and again, offering distance + 1 to neighbours, until a full sweep changes nothing: up to O((mn)²) work.',
    optimal: 'Map the reachable cells with a depth-first walk, then run breadth-first search on the map from S until T is taken from the queue: O(mn) time and memory.',
    edgeCases: ['The target is walled off, so the answer is -1.', 'S and T are next to each other: the answer is 1.', 'A single row: the route is a straight line or blocked.', 'A winding corridor where the only route doubles back.'],
    mistakes: ['Running breadth-first search directly with the robot: it cannot teleport between queued cells without walking back.', 'Forgetting to step the robot back after exploring a neighbour, so its real position no longer matches the search.', 'Stopping the depth-first walk at the target: the first route found is often not the shortest.'],
    hints: ['If the grid were visible, which search finds the fewest moves?', 'The robot can only walk. Which search order lets it explore everything while only ever stepping to a neighbour or back?'],
    interview: 'Clarify that the robot does not know its coordinates: use the start as (0, 0) and allow negative offsets (or shift by the maximum size). Explain the two phases, depth-first mapping with backtracking moves and breadth-first search on the map, and that each is linear in the number of cells.',
  },
  examples: [
    { name: 'Route around a wall', raw: { grid: 'S . # .\n. # . T\n. . . .' }, why: 'The direct way is blocked; the robot must go down and around: 6 moves.' },
    { name: 'Target walled off', raw: { grid: 'S . #\n. # T' }, why: 'The map never reaches T, so the answer is -1.' },
    { name: 'Neighbours', raw: { grid: 'T S' }, why: 'The smallest grid: one move.' },
    { name: 'Winding corridor', raw: { grid: 'S . . . .\n# # # # .\n. . . . .\nT # # # #' }, why: 'The only route snakes back and forth, so the sweeping method needs several sweeps.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, MAX_R);
    const cols = randInt(rand, rows === 1 ? 2 : 1, MAX_C);
    const wall = rand() * 0.4;
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < wall ? '#' : '.')));
    const a = randInt(rand, 0, rows * cols - 1);
    let b = randInt(rand, 0, rows * cols - 2);
    if (b >= a) b++;
    (g[Math.floor(a / cols)] as string[])[a % cols] = 'S';
    (g[Math.floor(b / cols)] as string[])[b % cols] = 'T';
    return { grid: gridText(g) };
  },
});
