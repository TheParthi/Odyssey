import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly grid: string[];
}

const header = solveNote(
  'returns the fewest battles on the way from S to the exit E when every rival knows the route in advance',
  'grid, one string per row',
  'A plain function with an array used as a queue keeps each breadth-first search visible step by step.',
  'Pursuit and evasion on a grid: who can get to a meeting point no later than you.',
);

const MAX_R = 4;
const MAX_C = 5;
const MAX_RIVAL_CELLS = 3;

/** The map with each cell's known distance (from the search running now) written beside it. */
function picture(v: Vars, input: In): Viz {
  const g = input.grid;
  const dist = Array.isArray(v['dist']) ? (v['dist'] as unknown[][]) : null;
  const d = (r: number, c: number): number => {
    const x = dist?.[r]?.[c];
    return typeof x === 'number' ? x : -1;
  };
  const cells = g.map((row, r) => [...row].map((ch, c) => (d(r, c) >= 0 ? `${ch} ${S(d(r, c))}` : ch)));
  const tones = g.map((row, r) => [...row].map((ch, c) => (ch === 'T' ? ('off' as const) : d(r, c) >= 0 ? ('done' as const) : ('plain' as const))));
  const at = (a: unknown, b: unknown): readonly [number, number] | null =>
    typeof a === 'number' && typeof b === 'number' && a >= 0 && b >= 0 && a < g.length && b < (g[0]?.length ?? 0) ? [a, b] : null;
  const current = at(v['r'], v['c']) ?? at(v['i'], v['j']);
  const next = at(v['nr'], v['nc']);
  return gridViz(cells, { tones, current, deps: next === null ? [] : [next], depsLabel: 'a number after a letter is that cell\'s distance in the search shown; the marked neighbour is being tried' });
}

/** Breadth-first distances from E, used by parse and the generator only. */
function reachable(g: ReadonlyArray<string>): boolean {
  const R = g.length;
  const C = g[0]?.length ?? 0;
  let start = -1;
  let goal = -1;
  g.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'S') start = r * C + c; if (ch === 'E') goal = r * C + c; }));
  const seen = new Set<number>([start]);
  const todo = [start];
  while (todo.length > 0) {
    const x = todo.pop() ?? 0;
    if (x === goal) return true;
    const r = Math.floor(x / C);
    const c = x % C;
    for (const [a, b] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]] as const) {
      if (a >= 0 && b >= 0 && a < R && b < C && g[a]?.[b] !== 'T' && !seen.has(a * C + b)) {
        seen.add(a * C + b);
        todo.push(a * C + b);
      }
    }
  }
  return false;
}

export const minimumTrainerBattles = problem<In, number>({
  id: 'minimum-trainer-battles',
  title: 'Minimum Trainer Battles',
  source: restCredit(1265, 'Minimum Trainer Battles', [tufPage('minimum-trainer-battles', 'Minimum Trainer Battles')]),
  family: 'graph',
  catalogueIds: ['t1265'],
  fields: [
    {
      name: 'grid',
      label: 'Forest',
      hint: 'One row per line, 1 to 4 rows of 1 to 5 characters, all the same width. S start, E exit (one of each), T tree, a digit 0-9 is an open cell with that many rivals; at most 3 cells may hold rivals (digits 1-9).',
      multiline: true,
    },
  ],
  limits: '1–4 rows, 1–5 columns, exactly one S and one E, at most 3 cells with rivals, and E must be reachable from S. (The original allows 1000 × 1000 with any number of rivals; a small map keeps every search visible.)',
  parse(raw): Parsed<In> {
    const lines = (raw['grid'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('grid', 'Enter the forest, one row per line, using S, E, T and digits.');
    if (lines.length > MAX_R) return err('grid', `${S(lines.length)} rows is over the limit of ${S(MAX_R)}.`);
    const width = lines[0]?.length ?? 0;
    if (width > MAX_C) return err('grid', `${S(width)} columns is over the limit of ${S(MAX_C)}.`);
    for (const [i, l] of lines.entries()) {
      if (!/^[SET0-9]+$/.test(l)) return err('grid', `Row ${S(i + 1)} may only contain S, E, T and the digits 0-9.`);
      if (l.length !== width) return err('grid', `Row ${S(i + 1)} has ${S(l.length)} cells; row 1 has ${S(width)}. Every row must be the same width.`);
    }
    const all = lines.join('');
    const s = all.split('S').length - 1;
    const e = all.split('E').length - 1;
    if (s !== 1) return err('grid', `The forest needs exactly one S (start); it has ${S(s)}.`);
    if (e !== 1) return err('grid', `The forest needs exactly one E (exit); it has ${S(e)}.`);
    const rivals = [...all].filter((ch) => ch >= '1' && ch <= '9').length;
    if (rivals > MAX_RIVAL_CELLS) return err('grid', `${S(rivals)} cells hold rivals; the limit here is ${S(MAX_RIVAL_CELLS)} (use 0 for empty cells).`);
    if (!reachable(lines)) return err('grid', 'Trees cut S off from E; there must be a way out.');
    return { ok: true, input: { grid: lines } };
  },
  oracle({ grid }) {
    const R = grid.length;
    const C = grid[0]?.length ?? 0;
    const INF = 1e9;
    const d: number[][] = grid.map((row) => [...row].map((ch): number => (ch === 'E' ? 0 : INF)));
    let changed = true;
    while (changed) {
      changed = false;
      for (let r = 0; r < R; r++) {
        for (let c = 0; c < C; c++) {
          if (grid[r]?.[c] === 'T') continue;
          const around = [d[r - 1]?.[c], d[r + 1]?.[c], d[r]?.[c - 1], d[r]?.[c + 1]].map((x, k): number => {
            const [a, b] = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]][k] ?? [0, 0];
            return grid[a ?? 0]?.[b ?? 0] === 'T' || x === undefined ? INF : x;
          });
          const best = Math.min(...around) + 1;
          const row = d[r];
          if (row !== undefined && best < (row[c] ?? INF)) {
            row[c] = best;
            changed = true;
          }
        }
      }
    }
    let mine = INF;
    grid.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'S') mine = d[r]?.[c] ?? INF; }));
    let total = 0;
    grid.forEach((row, r) => [...row].forEach((ch, c) => { if (/[0-9]/.test(ch) && (d[r]?.[c] ?? INF) <= mine) total += Number(ch); }));
    return total;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'One search per rival cell',
    idea: 'Rivals cannot catch you on the way if they cannot also reach the exit in time, and any rival who reaches the exit no later than you can simply wait there. So find your own shortest distance to E with a breadth-first search, then run a fresh search from every cell that holds rivals and add its rivals when their distance to E is no more than yours. A search per rival cell makes this quadratic in the size of the map.',
    watch: ['you', 'them', 'battles', 'i', 'j', 'dist', 'queue', 'head', 'r', 'c', 'nr', 'nc'],
    listing: `function solve({ grid }) {
  const R = grid.length;
  const C = grid[0].length;
  const moves = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function reach(sr, sc) {
    const dist = grid.map((row) => row.split('').map(() => -1));
    dist[sr][sc] = 0;
    const queue = [[sr, sc]];
    let head = 0;
    let r = sr, c = sc, nr = -1, nc = -1;
    while (head < queue.length) {
      [r, c] = queue[head];
      head++;
      if (grid[r][c] === 'E') {
        return dist[r][c];
      }
      for (const [dr, dc] of moves) {
        nr = r + dr;
        nc = c + dc;
        if (nr >= 0 && nr < R && nc >= 0 && nc < C && grid[nr][nc] !== 'T' && dist[nr][nc] === -1) {
          dist[nr][nc] = dist[r][c] + 1;
          queue.push([nr, nc]);
        }
      }
    }
    return -1;
  }
  let you = -1;
  let them = -1;
  let battles = 0;
  for (let i = 0; i < R; i++) {
    for (let j = 0; j < C; j++) {
      if (grid[i][j] === 'S') {
        you = reach(i, j);
      }
    }
  }
  for (let i = 0; i < R; i++) {
    for (let j = 0; j < C; j++) {
      if (grid[i][j] >= '1' && grid[i][j] <= '9') {
        them = reach(i, j);
        if (them !== -1 && them <= you) {
          battles += Number(grid[i][j]);
        }
      }
    }
  }
  return battles;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows of the forest.', 'Every bounds check on a neighbour needs the height of the map.', 'grid is an array of row strings, so its length is the row count.', 'Reading grid.length inside every check would repeat the same work.', 'Caching the size of a grid before searching it.'),
      N(3, 'Reads the number of columns, the length of the first row.', 'Bounds checks need the width as well as the height.', 'Every row has the same width, which parse made sure of.', 'Using grid[r].length per row would be needed only for ragged rows.', 'Caching the size of a grid before searching it.'),
      N(4, 'Lists the four moves: down, up, right and left.', 'Everyone moves one step in one of these four directions each turn.', 'Each pair is a change of row and a change of column.', 'Diagonal moves are not allowed, so four pairs are enough.', 'Neighbour offsets for a 4-connected grid.'),
      N(5, 'Enters reach, a breadth-first search that returns the distance from (sr, sc) to E.', 'Both you and every rival need the same question answered: how many steps to the exit.', 'It explores cells in order of distance, so the first time it takes E off the queue, that distance is shortest.', 'Writing the search once as a helper is clearer than repeating it for each start.', 'Shortest paths in a grid where every step costs the same.'),
      N(6, 'Makes a fresh distance table with every cell unvisited (-1).', 'Each search starts from a different cell, so old distances must not leak in.', 'One row of -1 values is built for each row string.', 'Reusing one table would need clearing it, which costs the same.', 'Per-search visited markers.'),
      N(7, 'Marks the starting cell at distance 0.', 'Standing on the start takes no moves.', 'dist[sr][sc] is set before anything is queued.', 'Marking on enqueue, as here, stops a cell from being queued twice.', 'Initialising a breadth-first search.'),
      N(8, 'Puts the starting cell in the queue.', 'The search grows outward from it, one distance layer at a time.', 'The queue holds [row, column] pairs.', 'An array with a head index works as a queue without the cost of shift().', 'Seeding a breadth-first search.'),
      N(9, 'Points head at the first queued cell not yet taken.', 'Cells are taken from the front in the order they were added.', 'head only ever moves forward.', 'queue.shift() would move every remaining item each time.', 'An index-based queue.'),
      N(10, 'Declares the current cell and the neighbour being tried.', 'Declaring them once keeps them visible in the trace for the whole search.', 'r and c start on the start cell; nr and nc start off the map at -1.', 'Declaring them inside the loop would hide them between passes.', 'Loop variables declared up front so they can be watched.'),
      N(11, 'Repeats while some queued cell has not been taken yet.', 'An empty queue means every reachable cell has been explored.', 'head < queue.length is the same as "the queue is not empty".', 'Stopping early at E is handled inside, so this is the give-up condition.', 'The main loop of a breadth-first search.'),
      N(12, 'Takes the next cell from the front of the queue.', 'Cells come out in order of distance, nearest first.', 'Destructuring copies the pair into r and c.', 'Reading queue[head][0] and [1] each time would be harder to follow.', 'Dequeuing in breadth-first order.'),
      N(13, 'Moves the front of the queue past the cell just taken.', 'The same cell must not be taken twice.', 'head++ advances by one.', 'Taking and advancing on separate lines keeps each change visible.', 'Advancing an index-based queue.'),
      N(14, 'Checks whether the cell taken is the exit.', 'The first time E comes off the queue its distance is the shortest one.', 'grid[r][c] is the character of the current cell.', 'Checking when E is queued would also work, a step earlier.', 'Stopping a breadth-first search at its target.'),
      N(15, 'Returns the number of steps from the start to the exit.', 'That is all the caller needs; the rest of the map does not matter.', 'dist[r][c] was set when E was first queued.', 'Finishing the search would only waste steps.', 'Early exit from a search.'),
      N(17, 'Tries each of the four moves from the current cell.', 'Every open neighbour is one step further from the start.', 'dr and dc are the row and column changes of one move.', 'Unrolling the four moves would repeat the same lines four times.', 'Visiting the neighbours of a grid cell.'),
      N(18, 'Works out the neighbour\'s row.', 'The neighbour is the current cell shifted by one move.', 'nr = r + dr, which may fall off the map.', 'The bounds are checked on the next line, before nr is used.', 'Computing a neighbour position.'),
      N(19, 'Works out the neighbour\'s column.', 'The column changes by dc for left and right moves.', 'nc = c + dc, which may also fall off the map.', 'Computing and then checking keeps each line short.', 'Computing a neighbour position.'),
      N(20, 'Checks that the neighbour is on the map, not a tree, and not yet visited.', 'Only open, new cells extend the search.', 'The bounds come first so grid[nr][nc] is never read off the map.', 'Checking dist instead of a separate visited set keeps one table.', 'Filtering neighbours in a grid search.'),
      N(21, 'Gives the neighbour a distance one more than the current cell.', 'It is reached by one more move than the cell it was reached from.', 'Breadth-first order makes this the shortest distance to it.', 'Setting it here, not when taken, stops the cell being queued twice.', 'Labelling distances in a breadth-first search.'),
      N(22, 'Adds the neighbour to the back of the queue.', 'It will be expanded after every cell nearer to the start.', 'push appends the [row, column] pair.', 'A stack here would turn the search into depth-first and break the distances.', 'Enqueuing in breadth-first order.'),
      N(26, 'Returns -1 because the exit could not be reached from this start.', 'Trees can wall rivals off; they then can never meet you.', 'The queue ran out without taking E.', 'Returning a huge number would also work but -1 reads as "never".', 'Reporting an unreachable target.'),
      N(28, 'Declares your distance to the exit, not known yet.', 'Every rival is compared with it.', 'It is set by the search from S.', 'Finding S and searching in one place keeps that step easy to see.', 'A value filled in by a later scan.'),
      N(29, 'Declares the latest rival cell\'s distance to the exit.', 'Each rival cell gets its own search and its own distance.', 'It starts at -1 and is overwritten per rival cell.', 'Declaring it here keeps it visible in the trace between rival cells.', 'A reused variable for per-item results.'),
      N(30, 'Starts the battle count at zero.', 'Rivals are added one cell at a time.', 'battles is the final answer.', 'Starting the count once, before the scan, avoids counting twice.', 'An accumulator for a sum.'),
      N(31, 'Goes over every row, looking for S.', 'The start may be anywhere on the map.', 'i is the row index.', 'parse could have stored S\'s position, but scanning keeps the listing self-contained.', 'Scanning a grid for a marker.'),
      N(32, 'Goes over every column of the row.', 'Together with i it visits every cell.', 'j is the column index.', 'Searching each row with indexOf would hide the visit.', 'Scanning a grid cell by cell.'),
      N(33, 'Checks whether this cell is the start.', 'Your own distance is measured from S.', 'grid[i][j] is the character at row i, column j.', 'There is exactly one S, so this branch runs once.', 'Finding the start cell.'),
      N(34, 'Searches from S and keeps your shortest distance to the exit.', 'Taking a shortest route is always best: it gives rivals the least time.', 'reach runs a breadth-first search from (i, j).', 'A longer route could only let more rivals arrive in time.', 'Measuring your own shortest path.'),
      N(38, 'Goes over every row again, now looking for rivals.', 'Each cell with rivals has to be judged on its own.', 'i is the row index again.', 'Merging this with the S scan would need your distance before it is known.', 'Scanning a grid for items to test.'),
      N(39, 'Goes over every column of the row.', 'Every cell is visited once in this scan.', 'j is the column index.', 'The order of cells does not change the total.', 'Scanning a grid cell by cell.'),
      N(40, 'Checks whether this cell holds at least one rival.', 'Cells with 0 rivals, trees, S and E cannot cause a battle.', 'Comparing characters to \'1\' and \'9\' picks out digits 1 to 9.', 'Searching from empty cells would only waste time.', 'Filtering cells by their content.'),
      N(41, 'Searches from the rival cell and keeps its distance to the exit.', 'Whether these rivals can meet you depends only on reaching E in time.', 'reach runs a fresh breadth-first search from (i, j).', 'This repeated search is what the optimal version saves.', 'One search per candidate, the brute-force pattern.'),
      N(42, 'Checks that the rivals can reach the exit no later than you.', 'If they can, they wait at the exit or meet you on the way; if not, they never catch you.', 'them is -1 when trees cut them off, so that case is ruled out first.', 'Equal distance counts: arriving at the same moment is enough for a battle.', 'Comparing arrival times in a pursuit problem.'),
      N(43, 'Adds this cell\'s rivals to the battle count.', 'Every rival from the cell can intercept you, and each one fights once.', 'Number turns the digit character into its value.', 'Counting the cell as one battle would be wrong when it holds several rivals.', 'Summing values of the cells that pass a test.'),
      N(48, 'Returns the total number of battles.', 'No route can avoid these rivals, and a shortest route meets no others.', 'battles holds the sum of all rivals who can reach E in time.', 'Returning a count of cells instead would ignore how many rivals each holds.', 'Returning an accumulated total.'),
    ],
    complexity: { time: 'O((R * C)^2)', space: 'O(R * C)', reason: 'Up to one breadth-first search over the whole R by C map for every rival cell, each with its own distance table.' },
  },
  optimal: {
    name: 'One search from the exit',
    idea: 'Everyone, you included, is really racing to the exit. Run a single breadth-first search from E: it gives every cell\'s distance to the exit at once. Your distance is the one at S; a cell\'s rivals fight you exactly when that cell is reachable and its distance is no more than yours. One search over the map gives the answer in linear time.',
    watch: ['dist', 'queue', 'head', 'r', 'c', 'nr', 'nc', 'i', 'j', 'you', 'battles'],
    listing: `function solve({ grid }) {
  const R = grid.length;
  const C = grid[0].length;
  const moves = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const dist = grid.map((row) => row.split('').map(() => -1));
  const queue = [];
  for (let i = 0; i < R; i++) {
    for (let j = 0; j < C; j++) {
      if (grid[i][j] === 'E') {
        dist[i][j] = 0;
        queue.push([i, j]);
      }
    }
  }
  let head = 0;
  let r = 0, c = 0, nr = -1, nc = -1;
  while (head < queue.length) {
    [r, c] = queue[head];
    head++;
    for (const [dr, dc] of moves) {
      nr = r + dr;
      nc = c + dc;
      if (nr >= 0 && nr < R && nc >= 0 && nc < C && grid[nr][nc] !== 'T' && dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1;
        queue.push([nr, nc]);
      }
    }
  }
  let you = -1;
  for (let i = 0; i < R; i++) {
    for (let j = 0; j < C; j++) {
      if (grid[i][j] === 'S') {
        you = dist[i][j];
      }
    }
  }
  let battles = 0;
  for (let i = 0; i < R; i++) {
    for (let j = 0; j < C; j++) {
      if (grid[i][j] >= '1' && grid[i][j] <= '9' && dist[i][j] !== -1 && dist[i][j] <= you) {
        battles += Number(grid[i][j]);
      }
    }
  }
  return battles;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows of the forest.', 'Every bounds check on a neighbour needs the height of the map.', 'grid is an array of row strings, so its length is the row count.', 'Reading grid.length inside every check would repeat the same work.', 'Caching the size of a grid before searching it.'),
      N(3, 'Reads the number of columns, the length of the first row.', 'Bounds checks need the width as well as the height.', 'Every row has the same width, which parse made sure of.', 'Using grid[r].length per row would be needed only for ragged rows.', 'Caching the size of a grid before searching it.'),
      N(4, 'Lists the four moves: down, up, right and left.', 'Everyone moves one step in one of these four directions each turn.', 'Each pair is a change of row and a change of column.', 'Diagonal moves are not allowed, so four pairs are enough.', 'Neighbour offsets for a 4-connected grid.'),
      N(5, 'Makes the distance-to-exit table with every cell unknown (-1).', 'One table will hold the distance from every cell to E.', 'Moves are reversible, so distance to E equals distance from E.', 'A single table from E replaces one table per rival in the brute force.', 'Reverse search from the common target.'),
      N(6, 'Starts an empty queue for the search.', 'The search will grow outward from E, one layer at a time.', 'It holds [row, column] pairs.', 'An array with a head index avoids the cost of shift().', 'Setting up a breadth-first search.'),
      N(7, 'Goes over every row, looking for E.', 'The search starts at the exit, which may be anywhere.', 'i is the row index.', 'parse could store E\'s position, but scanning keeps the listing self-contained.', 'Scanning a grid for a marker.'),
      N(8, 'Goes over every column of the row.', 'Together with i it visits every cell.', 'j is the column index.', 'indexOf on each row would hide the visit.', 'Scanning a grid cell by cell.'),
      N(9, 'Checks whether this cell is the exit.', 'Only E is at distance 0.', 'grid[i][j] is the character at row i, column j.', 'There is exactly one E, so this runs once.', 'Finding the source of a reverse search.'),
      N(10, 'Marks the exit at distance 0.', 'Standing on the exit takes no moves.', 'dist[i][j] is set before the exit is queued.', 'Marking on enqueue stops a cell being queued twice.', 'Initialising a breadth-first search.'),
      N(11, 'Queues the exit as the first cell to expand.', 'Distances spread out from it.', 'push adds the [row, column] pair.', 'Several sources could be queued the same way if there were more exits.', 'Seeding a breadth-first search.'),
      N(15, 'Points head at the first queued cell not yet taken.', 'Cells are taken from the front in the order they were added.', 'head only ever moves forward.', 'queue.shift() would move every remaining item each time.', 'An index-based queue.'),
      N(16, 'Declares the current cell and the neighbour being tried.', 'Declaring them once keeps them visible in the trace for the whole search.', 'They are overwritten as the search runs; -1 means no neighbour yet.', 'Declaring them inside the loop would hide them between passes.', 'Loop variables declared up front so they can be watched.'),
      N(17, 'Repeats until every reachable cell has been expanded.', 'All distances are needed, not just one, so there is no early exit.', 'head < queue.length means some queued cell is still waiting.', 'Stopping at S would leave rivals farther than you unlabelled, which is fine, but full labelling is simpler to reason about.', 'The main loop of a breadth-first search.'),
      N(18, 'Takes the next cell from the front of the queue.', 'Cells come out in order of distance to E, nearest first.', 'Destructuring copies the pair into r and c.', 'Reading queue[head][0] and [1] each time would be harder to follow.', 'Dequeuing in breadth-first order.'),
      N(19, 'Moves the front of the queue past the cell just taken.', 'The same cell must not be expanded twice.', 'head++ advances by one.', 'Taking and advancing on separate lines keeps each change visible.', 'Advancing an index-based queue.'),
      N(20, 'Tries each of the four moves from the current cell.', 'Every open neighbour is one step further from the exit.', 'dr and dc are the row and column changes of one move.', 'Unrolling the four moves would repeat the same lines four times.', 'Visiting the neighbours of a grid cell.'),
      N(21, 'Works out the neighbour\'s row.', 'The neighbour is the current cell shifted by one move.', 'nr = r + dr, which may fall off the map.', 'The bounds are checked before nr is used as an index.', 'Computing a neighbour position.'),
      N(22, 'Works out the neighbour\'s column.', 'The column changes by dc for left and right moves.', 'nc = c + dc, which may also fall off the map.', 'Computing and then checking keeps each line short.', 'Computing a neighbour position.'),
      N(23, 'Checks that the neighbour is on the map, not a tree, and not yet labelled.', 'Only open, new cells get a distance.', 'The bounds come first so grid[nr][nc] is never read off the map.', 'dist doubles as the visited set, so no second table is needed.', 'Filtering neighbours in a grid search.'),
      N(24, 'Gives the neighbour a distance to E one more than the current cell.', 'From the neighbour, one move reaches the current cell, which is that far from E.', 'Breadth-first order makes the first label the shortest.', 'Labelling at enqueue time keeps every cell in the queue at most once.', 'Labelling distances in a breadth-first search.'),
      N(25, 'Adds the neighbour to the back of the queue.', 'It will be expanded after every cell nearer to E.', 'push appends the [row, column] pair.', 'A stack would make this depth-first and give wrong distances.', 'Enqueuing in breadth-first order.'),
      N(29, 'Declares your distance to the exit, read from the table next.', 'Every rival cell is compared with it.', 'It starts at -1 and is set when S is found.', 'S is always reachable, which parse checked, so it will not stay -1.', 'A value filled in by a later scan.'),
      N(30, 'Goes over every row, looking for S.', 'Your distance is the label at your start cell.', 'i is the row index.', 'This could be merged with the E scan by remembering S\'s position there.', 'Scanning a grid for a marker.'),
      N(31, 'Goes over every column of the row.', 'Together with i it visits every cell.', 'j is the column index.', 'The order does not matter; there is one S.', 'Scanning a grid cell by cell.'),
      N(32, 'Checks whether this cell is the start.', 'Only S\'s label is your distance.', 'grid[i][j] is the character at row i, column j.', 'There is exactly one S, so this runs once.', 'Finding the start cell.'),
      N(33, 'Reads your shortest distance to the exit from the table.', 'The single search already measured it; no second search is needed.', 'dist[i][j] is the label the search gave S.', 'This replaces the brute force\'s separate search from S.', 'Reading a precomputed distance.'),
      N(37, 'Starts the battle count at zero.', 'Rivals are added one cell at a time.', 'battles is the final answer.', 'Starting once, before the scan, avoids counting twice.', 'An accumulator for a sum.'),
      N(38, 'Goes over every row, now judging rival cells.', 'Each cell with rivals is judged by its own label.', 'i is the row index.', 'The order of cells does not change the total.', 'Scanning a grid for items to test.'),
      N(39, 'Goes over every column of the row.', 'Every cell is visited once in this scan.', 'j is the column index.', 'Reading labels is constant time per cell.', 'Scanning a grid cell by cell.'),
      N(40, 'Checks that the cell has rivals and that they reach the exit no later than you.', 'Such rivals can wait at the exit or meet you on the way; the rest never catch you.', 'A label of -1 means trees wall them off, so it is ruled out before the comparison.', 'Equal distance counts: arriving at the same moment is enough for a battle.', 'Comparing precomputed arrival times.'),
      N(41, 'Adds this cell\'s rivals to the battle count.', 'Every rival from the cell can intercept you, and each one fights once.', 'Number turns the digit character into its value.', 'Counting the cell as a single battle would ignore how many rivals it holds.', 'Summing values of the cells that pass a test.'),
      N(45, 'Returns the total number of battles.', 'No route avoids these rivals, and a shortest route meets no others.', 'battles holds the sum of every rival who reaches E in time.', 'Returning a count of cells would ignore the digits.', 'Returning an accumulated total.'),
    ],
    complexity: { time: 'O(R * C)', space: 'O(R * C)', reason: 'One breadth-first search labels each cell once, and two scans read the labels; the table and queue hold one entry per cell.' },
  },
  teaching: {
    statement: 'A forest is drawn as a grid. S is where you start, E is the exit, T is a tree nobody can enter, and a digit 0-9 is an open cell with that many rival trainers in it. Each turn you and every rival move one step up, down, left or right, or stay put, onto any cell that is not a tree. You must announce your whole route before you set off, and the rivals use it to try to stand on the same cell as you at the same moment; each rival who manages it fights you once and then leaves. Rivals who cannot catch you do nothing. Choose your route to the exit so that the number of battles is as small as possible, and report that number.',
    inputFormat: 'grid: 1 to 4 rows of 1 to 5 characters, all rows the same width, using S, E, T and digits; exactly one S and one E, at most 3 cells with digits 1-9, and the exit reachable from the start.',
    outputFormat: 'One whole number: the fewest battles.',
    intuition: 'A rival who can reach the exit no later than you can just wait there, so they always get their battle. A rival who needs longer to reach the exit than you cannot meet you anywhere on a shortest route, because meeting you at some cell would let them follow you to the exit in time. So the answer is the number of rivals whose distance to E is at most yours.',
    bruteForce: 'Search from S to get your distance, then run a separate breadth-first search from every rival cell to E and add its rivals when they arrive no later. With many rival cells that is a full search per cell: O((R·C)^2).',
    optimal: 'Search once, from E. The table gives every cell\'s distance to the exit, so your distance and each rival\'s are simple look-ups. O(R·C) time and space.',
    edgeCases: ['A single row (grid has one row): the search moves only left and right.', 'A single column (each row has one character): the search moves only up and down.', 'Rivals walled off by trees never reach the exit and never fight.', 'A rival exactly as far from E as you still fights: arriving together is enough.'],
    mistakes: ['Comparing rivals\' distance to S instead of to E: rivals do not need to meet you at the start, only somewhere on your route.', 'Using strictly less than: a rival who reaches the exit at the same moment as you still battles.', 'Counting each rival cell as one battle instead of adding its digit.', 'Treating unreachable cells (distance -1) as distance 0 and adding their rivals.'],
    hints: ['If a rival can stand on the exit before you get there, what can they do?', 'Why is a shortest route always at least as good as a longer one?', 'You need many distances to the same target. Which single search gives them all?'],
    interview: 'Explain the exchange argument first (any interception point lets the rival reach E in time, and anyone reaching E in time can wait), then the trick: reverse the search so one breadth-first search from the exit answers every rival at once. Mention O(R·C) for a 1000 by 1000 grid.',
  },
  examples: [
    { name: 'One rival close, one walled off', raw: { grid: 'S01\nT0E\n3T0' }, why: 'You need 3 moves. The 1 next to the exit needs 1 and fights. The 3 in the corner is boxed in by trees, so its search returns -1 and it never fights. Answer 1.' },
    { name: 'Single row', raw: { grid: 'SE' }, why: 'The smallest map: one row, no rivals, 0 battles.' },
    { name: 'Single column', raw: { grid: 'S\n2\nE' }, why: 'One character per row. The two rivals stand between you and the exit and need 1 move against your 2: 2 battles.' },
    { name: 'A tie counts, too far does not', raw: { grid: 'S0E05\n70T00' }, why: 'You need 2 moves. The 5 rivals also need exactly 2 and fight; the 7 rivals need 3 and never catch you. Answer 5.' },
    { name: 'Largest map', raw: { grid: 'S0000\n0TT10\n20T0E\n0000T' }, why: 'You need 6 moves round the trees. The 1 rival needs 2 and the 2 rivals need exactly 6, so both cells fight: 3 battles.' },
  ],
  generate(rand) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const big = rand() < 0.2;
      const R = big ? randInt(rand, 2, MAX_R) : randInt(rand, 1, 2);
      const C = big ? randInt(rand, 2, MAX_C) : randInt(rand, 1, 3);
      if (R * C < 2) continue;
      const cells: string[] = Array.from({ length: R * C }, (): string => (rand() < 0.25 ? 'T' : '0'));
      const s = randInt(rand, 0, R * C - 1);
      let e = randInt(rand, 0, R * C - 2);
      if (e >= s) e++;
      cells[s] = 'S';
      cells[e] = 'E';
      const rivals = randInt(rand, 0, MAX_RIVAL_CELLS);
      for (let k = 0; k < rivals; k++) {
        const at = randInt(rand, 0, R * C - 1);
        if (cells[at] === '0' || cells[at] === 'T') cells[at] = S(randInt(rand, 1, 9));
      }
      const rows = Array.from({ length: R }, (_, r) => cells.slice(r * C, r * C + C).join(''));
      if (reachable(rows)) return { grid: rows.join('\n') };
    }
    return { grid: 'S1E' };
  },
});
