import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly grid: number[][];
}

const MAXN = 4;

const header = solveNote(
  'returns how many cells the shortest clear route from the top-left to the bottom-right corner visits, moving in any of eight directions, or -1 when there is none',
  'grid, rows of 0 (clear) and 1 (blocked)',
  'A plain function keeps the search visible; the grid itself is only read.',
  'Shortest routes on a map where every move, straight or diagonal, costs one step.',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

function picture(v: Vars, input: In): Viz {
  const g = input.grid;
  const n = g.length;
  const dist = Array.isArray(v['dist']) ? (v['dist'] as unknown[][]) : null;
  const far = at(v['far']);
  const reached = (r: number, c: number): number | null => {
    const d = dist?.[r]?.[c];
    if (typeof d !== 'number') return null;
    if (far !== null) return d < far ? d : null;
    return d > 0 ? d : null;
  };
  const cells = g.map((row, r) => row.map((x, c) => (x === 1 ? '#' : (() => { const d = reached(r, c); return d === null ? '·' : S(d); })())));
  const tones = g.map((row, r) => row.map((x, c) => (x === 1 ? ('off' as const) : reached(r, c) !== null ? ('done' as const) : ('plain' as const))));
  const r = at(v['r']);
  const c = at(v['c']);
  const current: readonly [number, number] | null = r !== null && c !== null && r < n && c < n ? [r, c] : null;
  const deps: Array<readonly [number, number]> = [];
  let nr = at(v['nr']);
  let nc = at(v['nc']);
  const dr = at(v['dr']);
  const dc = at(v['dc']);
  if (nr === null && r !== null && dr !== null) nr = r + dr;
  if (nc === null && c !== null && dc !== null) nc = c + dc;
  if (nr !== null && nc !== null && nr >= 0 && nc >= 0 && nr < n && nc < n) deps.push([nr, nc]);
  return gridViz(cells, { tones, current, deps, depsLabel: 'neighbour being looked at (numbers: cells on the shortest route so far, counting both ends)' });
}

export const shortestPathInBinaryMatrix = problem<In, number>({
  id: 'shortest-path-in-binary-matrix',
  title: 'Shortest Path in Binary Matrix',
  source: xCredit('x033', 'Shortest Path in Binary Matrix', [
    page('TakeUForward article: "Shortest Path in Binary Matrix"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/shortest-path-in-binary-matrix'),
    doocs(1091, 'Shortest Path in Binary Matrix'),
    leetcode('shortest-path-in-binary-matrix', 1091, 'Shortest Path in Binary Matrix'),
  ]),
  family: 'graph',
  catalogueIds: ['x033'],
  fields: [
    {
      name: 'grid',
      label: 'Square grid',
      hint: `One row per line, 1 to ${S(MAXN)} rows, each with as many 0s and 1s as there are rows. 0 is clear, 1 is blocked.`,
      multiline: true,
    },
  ],
  limits: `A square grid of 1×1 up to ${S(MAXN)}×${S(MAXN)} cells, each 0 or 1. (The original allows up to 100×100; ${S(MAXN)}×${S(MAXN)} keeps the repeated-sweep version short enough to step through.)`,
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['grid'], 'grid', MAXN, MAXN);
    if (!g.ok) return g;
    const n = g.input.length;
    const w = g.input[0]?.length ?? 0;
    if (w !== n) return err('grid', `The grid must be square: it has ${S(n)} row(s) but ${S(w)} column(s).`);
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const n = grid.length;
    const id = (r: number, c: number): number => r * n + c;
    const total = n * n;
    const d: number[][] = Array.from({ length: total }, (_, a): number[] => Array.from({ length: total }, (__, b): number => (a === b ? 0 : Number.POSITIVE_INFINITY)));
    const open = (r: number, c: number): boolean => grid[r]?.[c] === 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!open(r, c)) continue;
        for (let r2 = Math.max(0, r - 1); r2 <= Math.min(n - 1, r + 1); r2++) {
          for (let c2 = Math.max(0, c - 1); c2 <= Math.min(n - 1, c + 1); c2++) {
            if ((r2 !== r || c2 !== c) && open(r2, c2)) {
              const row = d[id(r, c)];
              if (row !== undefined) row[id(r2, c2)] = 1;
            }
          }
        }
      }
    }
    for (let k = 0; k < total; k++) {
      for (let a = 0; a < total; a++) {
        for (let b = 0; b < total; b++) {
          const via = (d[a]?.[k] ?? Number.POSITIVE_INFINITY) + (d[k]?.[b] ?? Number.POSITIVE_INFINITY);
          const row = d[a];
          if (row !== undefined && via < (row[b] ?? Number.POSITIVE_INFINITY)) row[b] = via;
        }
      }
    }
    if (!open(0, 0) || !open(n - 1, n - 1)) return -1;
    const edges = d[0]?.[total - 1] ?? Number.POSITIVE_INFINITY;
    return edges === Number.POSITIVE_INFINITY ? -1 : edges + 1;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Sweep the grid until no route gets shorter',
    idea: 'Give the start cell the length 1 and every other cell a "not reached" value far. Then sweep all cells again and again: a clear cell takes one more than the best of its eight neighbours whenever that is shorter. When a full sweep changes nothing, every length is final. A winding route needs many sweeps, and each sweep looks at every cell: O(n^4) in the worst case.',
    watch: ['n', 'far', 'dirs', 'dist', 'changed', 'r', 'c', 'dr', 'dc', 'near'],
    listing: `function solve({ grid }) {
  const n = grid.length;
  const far = n * n + 1;
  const dirs = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const dist = grid.map((row) => row.map(() => far));
  if (grid[0][0] === 0) {
    dist[0][0] = 1;
  }
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c] === 1) {
          continue;
        }
        for (const [dr, dc] of dirs) {
          const near = (dist[r + dr] ?? [])[c + dc] ?? far;
          if (near + 1 < dist[r][c]) {
            dist[r][c] = near + 1;
            changed = true;
          }
        }
      }
    }
  }
  return dist[n - 1][n - 1] === far ? -1 : dist[n - 1][n - 1];
}`,
    notes: [
      header,
      N(2, 'Stores the side length of the square grid, n.', 'Every loop bound and the goal corner (n - 1, n - 1) use it.', 'The grid has n rows, and the square shape gives n columns too.', 'Reading grid.length in every loop works but repeats itself.', 'Caching the size of a grid.'),
      N(3, 'Sets far, a length no real route can reach.', 'A route visits each cell at most once, so it is at most n · n cells long; far means "not reached".', 'n * n + 1 is one more than the longest possible route.', 'Infinity would also work but prints badly in the variables panel.', 'A sentinel value for "no distance yet".'),
      N(4, 'Lists the eight moves as row and column changes.', 'A move may go straight or diagonally, so all eight surrounding cells are neighbours.', 'Each pair [dr, dc] is added to a cell\'s row and column.', 'Two nested loops over -1, 0, 1 skipping (0, 0) give the same eight.', 'Direction tables for 8-connected grids.'),
      N(5, 'Makes the table dist, every cell starting at far.', 'Nothing has been reached before the first sweep.', 'map copies the grid\'s shape, putting far in every slot.', 'A flat array indexed by r * n + c saves the nested arrays.', 'Distance tables for grid searches.'),
      N(6, 'Checks whether the start corner is clear.', 'A blocked start means no route exists at all.', 'grid[0][0] is 0 for a clear cell.', 'Returning -1 here at once would also be correct and quicker.', 'Guarding the source of a search.'),
      N(7, 'Gives the start the length 1.', 'The route length counts cells, and the start is the first cell.', 'A single assignment at row 0, column 0.', 'Counting moves instead would give 0 here and need + 1 at the end.', 'Seeding a shortest-path computation.'),
      N(9, 'Sets changed to true so the first sweep runs.', 'The loop repeats while the last sweep improved something.', 'A boolean flag checked by the while.', 'A do-while loop would avoid the forced first value, but the engine does not use one.', 'Repeat-until-stable loops.'),
      N(10, 'Repeats sweeps while the last one changed a length.', 'A sweep with no change means every length is already the shortest.', 'The flag is reset at the start of each sweep and set by any improvement.', 'Capping the sweeps at n · n would also be safe, but stopping early is faster.', 'Fixed-point iteration (the idea behind Bellman-Ford).'),
      N(11, 'Clears changed before this sweep.', 'Only an improvement in this sweep should cause another one.', 'Plain assignment to false.', 'Counting changes instead of a flag says the same with a number.', 'Resetting a flag per pass.'),
      N(12, 'Visits every row r.', 'Any clear cell may get a shorter length.', 'r runs from 0 to n - 1.', 'Sweeping in another order changes how many sweeps are needed, not the answer.', 'Scanning a grid row by row.'),
      N(13, 'Visits every column c of row r.', 'Every cell of the row is checked.', 'c runs from 0 to n - 1.', 'One loop over r · n + c does the same with arithmetic.', 'Scanning a grid cell by cell.'),
      N(14, 'Checks whether this cell is blocked.', 'A route can never stand on a blocked cell.', 'grid[r][c] is 1 for blocked.', 'Leaving blocked cells at far without this check would still be correct but slower.', 'Skipping walls in a grid search.'),
      N(15, 'Skips the blocked cell.', 'It keeps the length far for ever.', 'continue moves on to the next column.', 'Nesting the rest inside an else adds a level of indentation.', 'Guard clauses inside a loop.'),
      N(17, 'Looks at each of the eight neighbours, dr and dc.', 'The last move into this cell came from one of them.', 'Destructuring gives the row and column change.', 'Writing eight separate lines would work but invites typos.', 'Expanding a cell in an 8-connected grid.'),
      N(18, 'Reads near, the neighbour\'s current length, or far when it is off the grid.', 'A neighbour outside the grid cannot lead anywhere.', 'dist[r + dr] is undefined past the top or bottom edge, and the ?? fall-backs turn that into far.', 'Four explicit bounds checks say the same in more words.', 'Safe reads at the edges of a grid.'),
      N(19, 'Checks whether coming from that neighbour gives a shorter route.', 'One more cell than the neighbour\'s route beats the current length only if it is smaller.', 'near + 1 is compared with dist[r][c]; far + 1 never wins.', 'Strict < means an equal length is left alone and does not trigger another sweep.', 'Relaxing a distance.'),
      N(20, 'Records the shorter length for this cell.', 'The route through that neighbour is the best found so far.', 'dist[r][c] becomes near + 1.', 'Storing the neighbour too would let the route itself be rebuilt.', 'Relaxing a distance.'),
      N(21, 'Notes that this sweep improved something.', 'Other cells may now improve through this one, so another sweep is needed.', 'Sets the flag the while loop reads.', 'Counting improvements would also work.', 'Fixed-point iteration.'),
      N(27, 'Returns the bottom-right corner\'s length, or -1 if it was never reached.', 'A corner still at far has no clear route to it (or it is blocked).', 'The ternary turns far into -1.', 'Returning far itself would leak the sentinel to the caller.', 'Reporting an unreachable target.'),
    ],
    complexity: { time: 'O(n^4)', space: 'O(n^2)', reason: 'One sweep looks at all n² cells with 8 neighbours each, and a winding route can need up to about n² sweeps before nothing changes. The table holds one length per cell.' },
  },
  optimal: {
    name: 'Breadth-first search from the top-left corner',
    idea: 'Every move costs one step, so breadth-first search reaches cells in order of route length. Start from the top-left corner with length 1, take cells from a queue in order, and give each clear, unreached neighbour one more than the current cell. The first time the bottom-right corner leaves the queue, its length is the answer. Each cell is queued at most once: O(n^2).',
    watch: ['n', 'dirs', 'dist', 'queue', 'head', 'r', 'c', 'dr', 'dc', 'nr', 'nc'],
    listing: `function solve({ grid }) {
  const n = grid.length;
  if (grid[0][0] === 1 || grid[n - 1][n - 1] === 1) {
    return -1;
  }
  const dirs = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const dist = grid.map((row) => row.map(() => 0));
  dist[0][0] = 1;
  const queue = [[0, 0]];
  let head = 0;
  while (head < queue.length) {
    const [r, c] = queue[head];
    head++;
    if (r === n - 1 && c === n - 1) {
      return dist[r][c];
    }
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nc >= 0 && nr < n && nc < n && grid[nr][nc] === 0 && dist[nr][nc] === 0) {
        dist[nr][nc] = dist[r][c] + 1;
        queue.push([nr, nc]);
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Stores the side length of the square grid, n.', 'The goal corner is (n - 1, n - 1) and every bounds check uses n.', 'The grid has n rows and, being square, n columns.', 'Reading grid.length in every check repeats itself.', 'Caching the size of a grid.'),
      N(3, 'Checks whether either corner is blocked.', 'A route must start and end on clear cells; a blocked corner rules out every route.', 'Both corners are read before any search work.', 'Letting the search find this out would still work, but the early exit is clearer.', 'Guarding the source and target of a search.'),
      N(4, 'Returns -1: no route can exist.', 'The problem asks for -1 when there is no clear route.', 'Ends solve at once.', 'Throwing an error would force callers to catch a normal answer.', 'Early exits for impossible inputs.'),
      N(6, 'Lists the eight moves as row and column changes.', 'Straight and diagonal moves both count as one step.', 'Each pair [dr, dc] is added to a cell\'s row and column.', 'Nested loops over -1, 0, 1 skipping (0, 0) give the same eight moves.', 'Direction tables for 8-connected grids.'),
      N(7, 'Makes the table dist, 0 meaning "not reached yet".', 'Every real route length is at least 1, so 0 is free to mean unreached.', 'map copies the grid\'s shape with 0 in every slot.', 'Writing lengths into a copy of the grid would mix walls (1) with lengths.', 'Distance tables that double as visited marks.'),
      N(8, 'Gives the start corner the length 1.', 'The route length counts cells, and the start is the first one.', 'A single assignment; it also marks the start as reached.', 'Counting moves would give 0 here, colliding with "not reached".', 'Seeding a breadth-first search.'),
      N(9, 'Puts the start corner in the queue.', 'The search grows outward from it.', 'The queue holds [row, column] pairs.', 'A queue of single numbers r * n + c would also work.', 'Seeding a breadth-first search.'),
      N(10, 'Starts the queue\'s read position, head, at 0.', 'Reading by index avoids shift(), which moves every remaining entry.', 'head always points at the next cell to take out.', 'queue.shift() is shorter but costs O(length) per call.', 'An array used as a first-in, first-out queue.'),
      N(11, 'Keeps going while cells are waiting.', 'Cells come out in order of route length, so the goal comes out with its shortest length.', 'head < queue.length means unread entries remain.', 'Processing level by level is only needed when the level itself is printed.', 'The main loop of breadth-first search.'),
      N(12, 'Takes the next cell, r and c.', 'It is the waiting cell with the shortest route.', 'Destructuring splits the pair.', 'queue[head][0] and [1] repeat the lookup.', 'Dequeuing in breadth-first search.'),
      N(13, 'Moves head past the cell just taken.', 'The next pass must read the following entry.', 'head grows by one.', 'shift() would copy the rest of the queue each time.', 'Advancing a queue pointer.'),
      N(14, 'Checks whether this cell is the bottom-right corner.', 'Breadth-first order guarantees its length is now the shortest.', 'Compares both coordinates with n - 1.', 'Testing when the corner is queued would stop a little earlier and is also correct.', 'Goal test in breadth-first search.'),
      N(15, 'Returns the corner\'s route length.', 'It counts every cell from start to goal, both ends included.', 'dist[r][c] was set when the cell was first queued.', 'Returning dist - 1 would count moves instead of cells.', 'Ending a search at the goal.'),
      N(17, 'Looks at each of the eight neighbours, dr and dc.', 'Any of them may be reached for the first time from here.', 'Destructuring gives the row and column change.', 'Eight copied blocks would work but invite typos.', 'Expanding a cell in an 8-connected grid.'),
      N(18, 'Computes the neighbour\'s row, nr.', 'The move changes the row by dr.', 'A plain addition.', 'Computing it inside the condition would repeat it.', 'Stepping to a neighbouring cell.'),
      N(19, 'Computes the neighbour\'s column, nc.', 'The move changes the column by dc.', 'A plain addition.', 'Computing it inside the condition would repeat it.', 'Stepping to a neighbouring cell.'),
      N(20, 'Checks that the neighbour is on the grid, clear, and not reached yet.', 'Only such a cell gets its first, and therefore shortest, length from here.', 'The bounds tests come first so the grid is never read outside its edges.', 'Separate guard clauses with continue say the same in more lines.', 'Filtering neighbours in breadth-first search.'),
      N(21, 'Gives the neighbour one more than the current cell.', 'Its route is this cell\'s route plus one more cell.', 'Setting dist also marks it as reached, so it is never queued twice.', 'Marking it only when it leaves the queue would let it be queued several times.', 'Marking on enqueue in breadth-first search.'),
      N(22, 'Queues the neighbour.', 'It will be expanded after every cell already waiting, all of which are no farther.', 'push appends the [row, column] pair.', 'A second queue per level is only needed when levels matter.', 'Enqueuing in breadth-first search.'),
      N(26, 'Returns -1: the goal corner was never reached.', 'The queue ran dry, so blocked cells cut the corners apart.', 'Reached only when the goal never left the queue.', 'Returning 0 would look like a real length.', 'The "unreachable" result of a search.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n^2)', reason: 'Each of the n² cells is queued and expanded at most once, checking 8 neighbours. The distance table and the queue each hold at most one entry per cell.' },
  },
  teaching: {
    statement: 'You are given a square grid of 0s and 1s; 0 is a clear cell and 1 is blocked. Find a route from the top-left cell to the bottom-right cell that stands only on clear cells, where each move goes to one of the eight surrounding cells (straight or diagonal). Return the number of cells on the shortest such route, counting both corners. If no route exists, return -1.',
    inputFormat: 'grid: n rows of n digits, each 0 (clear) or 1 (blocked).',
    outputFormat: 'One whole number: the number of cells on the shortest clear route, or -1.',
    intuition: 'Every move costs the same, whether straight or diagonal, so the shortest route is the one with the fewest moves. Breadth-first search finds exactly that: it reaches every cell one move away, then every cell two moves away, and so on, so the first time it arrives somewhere it has used the fewest moves possible.',
    bruteForce: 'Give the start length 1 and sweep the whole grid again and again, letting each clear cell take one more than its best neighbour, until a sweep changes nothing: O(n^4) in the worst case.',
    optimal: 'Breadth-first search from the top-left corner over the eight neighbours, marking cells as they are queued; stop when the bottom-right corner leaves the queue: O(n^2) time and memory.',
    edgeCases: ['A 1×1 grid with a clear cell: the answer is 1.', 'Either corner blocked: the answer is -1 at once.', 'A full row of 1s cuts the grid in two even with diagonal moves: -1.', 'A route that must turn back on itself around walls.'],
    mistakes: ['Using only four directions; diagonal moves are allowed and change the answer.', 'Counting moves instead of cells (off by one): a 1×1 clear grid has answer 1, not 0.', 'Forgetting to check that the start or the end corner itself is blocked.', 'Marking cells visited when they leave the queue, so the same cell is queued many times.'],
    hints: ['If every move costs the same, which search visits cells in order of distance?', 'What should the length of the start cell be, given that cells are counted?', 'How many neighbours does a cell have when diagonals count?'],
    interview: 'Say "unit-weight shortest path, so BFS", mention the eight directions and the corner checks before writing code, and state the cell-count convention. A follow-up is A* with the Chebyshev distance as the heuristic, which explores fewer cells on big open grids.',
  },
  examples: [
    { name: 'One diagonal move', raw: { grid: '01\n10' }, why: 'The straight neighbours are blocked, but the diagonal step reaches the corner: 2 cells.' },
    { name: 'Around the wall', raw: { grid: '0000\n1110\n0000\n0110' }, why: 'The wall forces the route along the top row, down the right side and diagonally back: 6 cells. The sweeping version needs extra sweeps because the route runs against its scan order.' },
    { name: 'Blocked start', raw: { grid: '10\n00' }, why: 'The top-left corner itself is blocked, so no route can start: -1.' },
    { name: 'A single clear cell', raw: { grid: '0' }, why: 'The smallest grid: start and goal are the same cell, so the route has 1 cell.' },
    { name: 'Cut in two', raw: { grid: '000\n111\n000' }, why: 'The middle row is all blocked; even diagonal moves cannot cross it, so -1.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? randInt(rand, 1, 2) : randInt(rand, 2, MAXN);
    const wall = rand() < 0.4 ? 0.15 : 0.35;
    const g = Array.from({ length: n }, () => Array.from({ length: n }, (): number => (rand() < wall ? 1 : 0)));
    const first = g[0];
    if (first !== undefined && rand() < 0.85) first[0] = 0;
    const lastRow = g[n - 1];
    if (lastRow !== undefined && rand() < 0.85) lastRow[n - 1] = 0;
    return { grid: g.map((row) => row.join('')).join('\n') };
  },
});
