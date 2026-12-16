import type { Parsed, Viz } from '../../../types.js';
import { type Cell, charGridOf, cellViz, gridText } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly grid: string[][];
}

const header = solveNote(
  'returns the fewest steps from the start cell * to any food cell #, or -1 if no food can be reached',
  'grid (rows of single characters)',
  'A plain function; the queue and distance table are local to it.',
  'Finding the nearest open shop, exit or charger on a map with walls.',
);

const cells = (v: unknown): Cell[] => (Array.isArray(v) ? v.filter((x): x is Cell => Array.isArray(x) && x.length === 2) : []);
const num = (v: unknown): number => (typeof v === 'number' ? v : -1);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const dist = Array.isArray(v['dist']) ? (v['dist'] as number[][]) : [];
  const head = num(v['head']);
  const r = num(v['r']);
  const c = num(v['c']);
  const d = (y: number, x: number): number => dist[y]?.[x] ?? -1;
  return cellViz(input.grid, {
    text: (ch, y, x) => (ch === 'O' && d(y, x) >= 0 ? S(d(y, x)) : d(y, x) > 0 ? `${S(ch)}${S(d(y, x))}` : S(ch)),
    tone: (ch, y, x) => (ch === 'X' ? 'muted' : ch === '#' ? 'on' : d(y, x) >= 0 ? 'done' : 'plain'),
    current: r >= 0 && c >= 0 ? [r, c] : null,
    waiting: cells(v['queue']).slice(Math.max(0, head)),
  });
}

const MAX_FOOD = 4;

export const shortestPathToGetFood = problem<In, number>({
  id: 'shortest-path-to-get-food',
  title: 'Shortest Path to Get Food',
  source: restCredit(214, 'Shortest Path to Get Food', [
    tufPage('shortest-path-to-get-food', 'Shortest Path to Get Food'),
    doocs(1730, 'Shortest Path to Get Food'),
    leetcode('shortest-path-to-get-food', 1730, 'Shortest Path to Get Food'),
  ]),
  family: 'graph',
  catalogueIds: ['t0214'],
  fields: [
    { name: 'grid', label: 'Map', hint: 'One row per line, up to 5 rows of up to 5 cells. * = you (exactly one), # = food (0 to 4), O = open, X = wall.', multiline: true },
  ],
  limits: 'Up to 5 × 5 cells, exactly one *, at most 4 food cells. (The original allows 200 × 200 and any number of food cells; this size keeps every step visible and the brute force short.)',
  parse(raw): Parsed<In> {
    const g = charGridOf(raw['grid'], 'grid', { maxR: 5, maxC: 5, alphabet: '*#OX' });
    if (!g.ok) return g;
    const flat = g.input.flat();
    const starts = flat.filter((ch) => ch === '*').length;
    if (starts !== 1) return err('grid', `The map must have exactly one * (your position); it has ${S(starts)}.`);
    const food = flat.filter((ch) => ch === '#').length;
    if (food > MAX_FOOD) return err('grid', `${S(food)} food cells is over the limit of ${S(MAX_FOOD)} here.`);
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const R = grid.length;
    const C = grid[0]?.length ?? 0;
    const INF = 1e9;
    const d = grid.map((row) => row.map((ch) => (ch === '*' ? 0 : INF)));
    let moved = true;
    while (moved) {
      moved = false;
      for (let y = 0; y < R; y++) {
        for (let x = 0; x < C; x++) {
          if (grid[y]?.[x] === 'X') continue;
          for (const [a, b] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]] as const) {
            const via = (d[a]?.[b] ?? INF) + 1;
            const row = d[y] as number[];
            if (grid[a]?.[b] !== undefined && grid[a]?.[b] !== 'X' && via < (row[x] ?? INF)) {
              row[x] = via;
              moved = true;
            }
          }
        }
      }
    }
    let best = INF;
    grid.forEach((row, y) => row.forEach((ch, x) => { if (ch === '#') best = Math.min(best, d[y]?.[x] ?? INF); }));
    return best >= INF ? -1 : best;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Search from every food cell',
    idea: 'For each food cell in turn, run a breadth-first search outward from it until it reaches the start, and keep the smallest distance found. Correct, but the same map is searched once per food cell, so the cost grows with the number of food cells.',
    watch: ['rows', 'cols', 'dirs', 'best', 'fr', 'fc', 'dist', 'queue', 'head', 'r', 'c', 'dr', 'dc', 'nr', 'nc'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let best = -1;
  let dist = [];
  let queue = [];
  let head = 0;
  let r = -1;
  let c = -1;
  let nr = -1;
  let nc = -1;
  let dr = 0;
  let dc = 0;
  for (let fr = 0; fr < rows; fr++) {
    for (let fc = 0; fc < cols; fc++) {
      if (grid[fr][fc] !== '#') {
        continue;
      }
      dist = grid.map((row) => row.map(() => -1));
      dist[fr][fc] = 0;
      queue = [[fr, fc]];
      head = 0;
      while (head < queue.length) {
        [r, c] = queue[head];
        head++;
        if (grid[r][c] === '*') {
          break;
        }
        for ([dr, dc] of dirs) {
          nr = r + dr;
          nc = c + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
            continue;
          }
          if (grid[nr][nc] === 'X' || dist[nr][nc] !== -1) {
            continue;
          }
          dist[nr][nc] = dist[r][c] + 1;
          queue.push([nr, nc]);
        }
      }
      if (grid[r][c] === '*' && (best === -1 || dist[r][c] < best)) {
        best = dist[r][c];
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Bounds checks need to know where the map ends.', 'grid.length counts the row arrays.', 'Reading grid.length inside every check works but repeats itself.', 'Any grid walk that must stay inside the edges.'),
      N(3, 'Reads the number of columns.', 'Every row has the same width, so row 0 tells it.', 'grid[0].length; the parser guarantees at least one row.', 'A ragged grid would need each row\'s own length.', 'Any grid walk that must stay inside the edges.'),
      N(4, 'Lists the four moves: down, up, right, left.', 'You may step to any side neighbour, never diagonally.', 'Each pair is a row change and a column change.', 'Writing four separate if blocks repeats the same code four times.', 'Moving on a grid with 4-way steps.'),
      N(5, 'Starts best at -1, meaning "no food reached yet".', 'If no search ever reaches the start, -1 is the answer.', 'A sentinel value that any real distance replaces.', 'Infinity would also work but needs a conversion back to -1.', 'A running minimum with a "none" value.'),
      N(6, 'Declares dist, the distance table of the current search.', 'Each food cell gets its own fresh table.', 'Declared here, replaced before every search.', 'Keeping one table per food cell would use more memory for nothing.', 'Breadth-first search on a grid.'),
      N(7, 'Declares queue, the cells found but not yet expanded.', 'Breadth-first search expands cells in the order they were found.', 'An array plus the head index below.', 'shift() on the array would also work but costs more per step.', 'Breadth-first search on a grid.'),
      N(8, 'Declares head, the position of the next cell to expand.', 'Reading from head instead of removing from the front keeps each step O(1).', 'A plain index into queue.', 'Array.shift is simpler to read but O(length) each time.', 'A fast array-backed queue.'),
      N(9, 'Declares r, the row of the cell being expanded.', 'Declared up front so the trace can show it at every step.', 'Starts at -1, meaning "none yet".', 'A const inside the loop would vanish between steps.', 'Keeping loop variables visible for tracing.'),
      N(10, 'Declares c, the column of the cell being expanded.', 'Paired with r to name the current cell.', 'Starts at -1, meaning "none yet".', 'Same choice as for r.', 'Keeping loop variables visible for tracing.'),
      N(11, 'Declares nr, the row of the neighbour being tried.', 'Each move produces a candidate neighbour cell.', 'Starts at -1, meaning "none yet".', 'Computing r + dr inside every test would repeat it.', 'Keeping loop variables visible for tracing.'),
      N(12, 'Declares nc, the column of the neighbour being tried.', 'Paired with nr to name the neighbour.', 'Starts at -1, meaning "none yet".', 'Same choice as for nr.', 'Keeping loop variables visible for tracing.'),
      N(13, 'Declares dr, the row change of the current move.', 'The move loop below unpacks each pair into dr and dc.', 'Starts at 0, meaning no move yet.', 'for (const [dr, dc] of dirs) is the usual form; it hides them between steps.', 'Keeping loop variables visible for tracing.'),
      N(14, 'Declares dc, the column change of the current move.', 'Paired with dr to describe one of the four moves.', 'Starts at 0, meaning no move yet.', 'Same choice as for dr.', 'Keeping loop variables visible for tracing.'),
      N(15, 'Scans the rows, fr, looking for food cells.', 'Each food cell gets its own search.', 'fr runs from 0 to rows − 1.', 'Collecting the food cells into a list first would separate finding from searching.', 'Visiting every cell of a grid.'),
      N(16, 'Scans the columns, fc, of row fr.', 'Together with fr this visits every cell once.', 'fc runs from 0 to cols − 1.', 'A single index over rows × cols would also work.', 'Visiting every cell of a grid.'),
      N(17, 'Checks whether this cell is not food.', 'Only food cells start a search.', 'Compares the character with \'#\'.', 'Searching from every cell would answer a far bigger question.', 'Filtering cells by type.'),
      N(18, 'Skips to the next cell.', 'Open cells, walls and the start are not search origins.', 'continue jumps to the next fc.', 'Wrapping the search in an if block reads the same.', 'Skipping items that do not qualify.'),
      N(20, 'Makes a fresh distance table full of -1.', '-1 marks "not reached by this search yet".', 'map over rows and cells builds a new 2D array.', 'Reusing the old table would leave marks from the previous food cell.', 'Resetting state between independent searches.'),
      N(21, 'Gives the food cell distance 0.', 'The search measures how far each cell is from this food.', 'Writes 0 into dist[fr][fc].', 'Starting at 1 would make every answer one too big.', 'Seeding a breadth-first search.'),
      N(22, 'Puts the food cell in the queue.', 'The search grows outward from it, one ring at a time.', 'A fresh array holding [fr, fc].', 'Seeding several cells at once is the multi-source idea.', 'Seeding a breadth-first search.'),
      N(23, 'Resets head to the front of the new queue.', 'The new queue starts at index 0.', 'Assigns 0 to head again.', 'Forgetting this would skip cells of the new search.', 'Resetting a queue index.'),
      N(24, 'Keeps going while some found cell is not yet expanded.', 'When head passes the end, every reachable cell has been seen.', 'Compares head with the queue length.', 'Using queue.length > 0 with shift is the textbook form.', 'The main loop of breadth-first search.'),
      N(25, 'Reads the next cell into r and c.', 'Cells come out in the order of their distance from the food.', 'Destructuring assigns the pair to the existing r and c.', 'queue.shift() would remove it instead of moving an index.', 'Dequeuing in breadth-first search.'),
      N(26, 'Moves head past that cell.', 'The next pass reads the following cell.', 'head++ adds one.', 'Doing this before reading would skip the first cell.', 'Advancing an array-backed queue.'),
      N(27, 'Checks whether this cell is the start *.', 'Breadth-first order means the first time we dequeue the start, its distance is the shortest from this food.', 'Compares the character with \'*\'.', 'Checking when the start is pushed would stop one ring earlier, also correct.', 'Stopping a search at the target.'),
      N(28, 'Stops this food\'s search.', 'The distance to the start is now known; nothing further helps.', 'break leaves the while loop.', 'Searching the whole map would also work, just slower.', 'Early exit from a search.'),
      N(30, 'Tries each of the four moves from (r, c).', 'Every open side neighbour is one step further from the food.', 'Destructuring assigns each pair to the existing dr and dc.', 'Writing the four neighbours out by hand repeats the same tests.', 'Expanding a cell on a grid.'),
      N(31, 'Computes the neighbour\'s row.', 'The move changes the row by dr.', 'Adds dr to r: r + dr.', 'A precomputed neighbour list per cell would avoid the arithmetic.', 'Grid neighbour arithmetic.'),
      N(32, 'Computes the neighbour\'s column.', 'The move changes the column by dc.', 'Adds dc to c: c + dc.', 'Same as for the row.', 'Grid neighbour arithmetic.'),
      N(33, 'Checks whether the neighbour lies off the map.', 'Cells outside the grid do not exist and cannot be stepped on.', 'Four comparisons joined with ||.', 'Padding the grid with a border of walls would remove this test.', 'Bounds checking in grid walks.'),
      N(34, 'Skips a move that leaves the map.', 'There is nothing to visit there.', 'continue jumps to the next move.', 'Nesting the rest inside an if block reads the same.', 'Skipping invalid moves.'),
      N(36, 'Checks whether the neighbour is a wall or already reached.', 'Walls block movement; a reached cell already has its shortest distance.', 'Two tests joined with ||.', 'Marking walls as reached at the start would fold both into one test.', 'The visited and blocked check of grid BFS.'),
      N(37, 'Skips that neighbour.', 'Visiting it again could only give a longer distance.', 'continue jumps to the next move.', 'Same pattern as the bounds skip above.', 'Skipping visited or blocked cells.'),
      N(39, 'Sets the neighbour\'s distance to one more than the current cell\'s.', 'It is first reached from (r, c), so this is its shortest distance from the food.', 'Reads dist[r][c] and adds 1.', 'Storing the previous cell too would let you print the path.', 'Distance labelling in breadth-first search.'),
      N(40, 'Queues the neighbour for later expansion.', 'Its own neighbours are one step further again.', 'push appends to the end.', 'Pushing to the front would break the distance order.', 'Enqueuing in breadth-first search.'),
      N(43, 'Checks whether this search reached the start with a better distance.', 'The last cell read is the start only if the search broke out there.', 'Tests the character, then whether best is unset or larger.', 'Using Math.min with Infinity avoids the -1 special case.', 'Keeping the minimum over several searches.'),
      N(44, 'Records the new shortest distance.', 'This food is the nearest found so far.', 'Assigns dist[r][c] to best.', 'Remembering which food cell it was would add one more variable.', 'Updating a running minimum.'),
      N(48, 'Returns the shortest distance, or -1 if no food was reachable.', 'Every food cell has been tried.', 'best is -1 when no search reached the start.', 'Returning the food cell\'s position would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(F × R × C)', space: 'O(R × C)', reason: 'Each of the F food cells runs a breadth-first search over at most R × C cells; one distance table and queue of R × C cells is kept at a time.' },
  },
  optimal: {
    name: 'One breadth-first search from the start',
    idea: 'Search outward from * in rings of equal distance. Breadth-first order means the first food cell taken out of the queue is the nearest one, so the search stops there. Each cell is queued at most once.',
    watch: ['rows', 'cols', 'dist', 'dirs', 'start', 'r', 'c', 'nr', 'nc', 'dr', 'dc', 'head', 'queue'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dist = grid.map((row) => row.map(() => -1));
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const start = grid.flat().indexOf('*');
  let r = Math.floor(start / cols);
  let c = start % cols;
  let nr = -1;
  let nc = -1;
  let dr = 0;
  let dc = 0;
  let head = 0;
  const queue = [[r, c]];
  dist[r][c] = 0;
  while (head < queue.length) {
    [r, c] = queue[head];
    head++;
    if (grid[r][c] === '#') {
      return dist[r][c];
    }
    for ([dr, dc] of dirs) {
      nr = r + dr;
      nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
        continue;
      }
      if (grid[nr][nc] === 'X' || dist[nr][nc] !== -1) {
        continue;
      }
      dist[nr][nc] = dist[r][c] + 1;
      queue.push([nr, nc]);
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Bounds checks need to know where the map ends.', 'grid.length counts the row arrays.', 'Reading grid.length inside every check works but repeats itself.', 'Any grid walk that must stay inside the edges.'),
      N(3, 'Reads the number of columns.', 'Every row has the same width, so row 0 tells it.', 'grid[0].length; the parser guarantees at least one row.', 'A ragged grid would need each row\'s own length.', 'Any grid walk that must stay inside the edges.'),
      N(4, 'Makes a distance table full of -1.', '-1 means "not reached yet"; it doubles as the visited mark.', 'map over rows and cells builds a new 2D array of the same shape.', 'A separate visited table plus a distance per queue entry also works.', 'Distance labelling on a grid.'),
      N(5, 'Lists the four moves: down, up, right, left.', 'You may step to any side neighbour, never diagonally.', 'Each pair is a row change and a column change.', 'Four separate if blocks would repeat the same tests.', 'Moving on a grid with 4-way steps.'),
      N(6, 'Finds the start * as a position in the flattened grid.', 'The search must begin where you stand.', 'flat() joins the rows; indexOf finds the one * (the parser checked there is exactly one).', 'Two nested loops over rows and columns would find it too, with more steps.', 'Locating a marked cell in a grid.'),
      N(7, 'Turns that position into the start row r.', 'Each row holds cols cells, so dividing by cols gives the row.', 'Math.floor(start / cols).', 'Storing row and column while scanning would avoid the arithmetic.', 'Converting a flat index to 2D.'),
      N(8, 'Turns the position into the start column c.', 'The remainder after full rows is the column.', 'The remainder start % cols.', 'Same alternative as for the row.', 'Converting a flat index to 2D.'),
      N(9, 'Declares nr, the row of the neighbour being tried.', 'Declared up front so the trace can show it at every step.', 'Starts at -1, meaning "none yet".', 'Computing r + dr inside every test would repeat it.', 'Keeping loop variables visible for tracing.'),
      N(10, 'Declares nc, the column of the neighbour being tried.', 'Paired with nr to name the neighbour.', 'Starts at -1, meaning "none yet".', 'Same choice as for nr.', 'Keeping loop variables visible for tracing.'),
      N(11, 'Declares dr, the row change of the current move.', 'The move loop unpacks each pair into dr and dc.', 'Starts at 0, meaning no move yet.', 'for (const [dr, dc] of dirs) is the usual form; it hides them between steps.', 'Keeping loop variables visible for tracing.'),
      N(12, 'Declares dc, the column change of the current move.', 'Paired with dr to describe one move.', 'Starts at 0, meaning no move yet.', 'Same choice as for dr.', 'Keeping loop variables visible for tracing.'),
      N(13, 'Declares head, the index of the next cell to expand.', 'Reading from head instead of removing from the front keeps each step O(1).', 'A plain index into queue.', 'Array.shift is simpler to read but O(length) each time.', 'A fast array-backed queue.'),
      N(14, 'Starts the queue with the start cell.', 'The search grows outward from where you stand.', 'An array holding the pair [r, c].', 'Seeding from every food cell at once would search backwards instead; same answer.', 'Seeding a breadth-first search.'),
      N(15, 'Gives the start distance 0.', 'You are zero steps from where you stand.', 'Writes 0 into dist[r][c], which also marks it reached.', 'Forgetting this lets a neighbour re-queue the start.', 'Seeding a breadth-first search.'),
      N(16, 'Keeps going while some found cell is not yet expanded.', 'When head passes the end, every reachable cell has been seen.', 'Compares head with the queue length.', 'queue.length > 0 with shift is the textbook form.', 'The main loop of breadth-first search.'),
      N(17, 'Reads the next cell into r and c.', 'Cells come out in order of distance from the start.', 'Destructuring assigns the pair to the existing r and c.', 'queue.shift() would remove it instead of moving an index.', 'Dequeuing in breadth-first search.'),
      N(18, 'Moves head past that cell.', 'The next pass reads the following cell.', 'head++ adds one.', 'Doing this before reading would skip the first cell.', 'Advancing an array-backed queue.'),
      N(19, 'Checks whether this cell holds food.', 'In breadth-first order, the first food dequeued is the nearest one.', 'Compares the character with \'#\'.', 'Checking when a food cell is pushed would stop slightly earlier, also correct.', 'Stopping a search at the first target.'),
      N(20, 'Returns this food\'s distance.', 'No other food can be closer, because closer cells were all dequeued before it.', 'Reads dist[r][c].', 'Continuing to search would only find foods that are as far or further.', 'Early exit from a shortest-path search.'),
      N(22, 'Tries each of the four moves from (r, c).', 'Every open side neighbour is one step further from the start.', 'Destructuring assigns each pair to the existing dr and dc.', 'Writing the four neighbours out by hand repeats the same tests.', 'Expanding a cell on a grid.'),
      N(23, 'Computes the neighbour\'s row.', 'The move changes the row by dr.', 'Adds dr to r: r + dr.', 'A precomputed neighbour list per cell would avoid the arithmetic.', 'Grid neighbour arithmetic.'),
      N(24, 'Computes the neighbour\'s column.', 'The move changes the column by dc.', 'Adds dc to c: c + dc.', 'Same as for the row.', 'Grid neighbour arithmetic.'),
      N(25, 'Checks whether the neighbour lies off the map.', 'Cells outside the grid do not exist.', 'Four comparisons joined with ||.', 'Padding the grid with a border of walls would remove this test.', 'Bounds checking in grid walks.'),
      N(26, 'Skips a move that leaves the map.', 'There is nothing to visit there.', 'continue jumps to the next move.', 'Nesting the rest inside an if block reads the same.', 'Skipping invalid moves.'),
      N(28, 'Checks whether the neighbour is a wall or already reached.', 'Walls block movement; a reached cell already has its shortest distance.', 'Two tests joined with ||.', 'Overwriting walls as reached at the start would merge both tests.', 'The visited and blocked check of grid BFS.'),
      N(29, 'Skips that neighbour.', 'Visiting it again could only give a longer distance.', 'continue jumps to the next move.', 'Same pattern as the bounds skip.', 'Skipping visited or blocked cells.'),
      N(31, 'Sets the neighbour\'s distance to one more than the current cell\'s.', 'It is first reached from (r, c), so this is its shortest distance.', 'dist[r][c] + 1, which also marks it reached.', 'Storing the previous cell too would let you print the route.', 'Distance labelling in breadth-first search.'),
      N(32, 'Queues the neighbour for later expansion.', 'Its own neighbours are one step further again.', 'push appends to the end.', 'Pushing to the front would break the distance order.', 'Enqueuing in breadth-first search.'),
      N(35, 'Returns -1: no food is reachable.', 'The queue emptied without ever dequeuing a food cell.', 'A fixed value, as the problem asks.', 'Throwing an error would force every caller to catch it.', 'Reporting "unreachable" from a search.'),
    ],
    complexity: { time: 'O(R × C)', space: 'O(R × C)', reason: 'Each cell enters the queue at most once and tries four moves. The distance table and the queue hold up to R × C entries (the original can reuse the grid itself as the visited mark).' },
  },
  teaching: {
    statement: 'You stand on the cell * of a rectangular map. Cells marked # hold food, O cells are open floor and X cells are walls. Each step moves you up, down, left or right onto a cell that is not a wall. Return the smallest number of steps needed to stand on any food cell, or -1 if walls cut you off from all of them.',
    inputFormat: 'grid: one row per line, using only *, #, O and X. Exactly one *. Up to 5 × 5 here, with at most 4 food cells.',
    outputFormat: 'One whole number: the fewest steps to reach any food cell, or -1 when no food cell can be reached.',
    intuition: 'Every step costs the same, so the nearest food is found by exploring in rings: all cells one step away, then all two steps away, and so on. That is breadth-first search, and the first ring that contains food gives the answer.',
    bruteForce: 'Run a breadth-first search from each food cell back to the start and keep the smallest result: O(F × R × C) for F food cells.',
    optimal: 'One breadth-first search from the start that stops at the first food cell it takes out of the queue: O(R × C) time and space.',
    edgeCases: ['Food right next to the start → 1.', 'Walls cut the start off from every food → -1.', 'No food on the map at all → -1.', 'Food cells may be walked over on the way to another food; the first one reached ends the search anyway.'],
    mistakes: ['Using depth-first search, which finds a path but not the shortest one.', 'Marking a cell visited only when it is dequeued, so it can be queued many times.', 'Letting the search step onto X cells or off the edge of the map.'],
    hints: ['All steps cost the same. Which search explores cells in order of distance?', 'When can you stop without looking at the rest of the map?'],
    interview: 'Say it is an unweighted shortest path, so BFS. Mention marking on enqueue, the early stop at the first food, and that searching backwards from all food cells at once (multi-source BFS) gives the same answer.',
  },
  examples: [
    { name: 'The nearer food is behind a corner', raw: { grid: '*OOXO\nOXOOO\nOOX#O\nX#OOO' }, why: 'Two food cells: the one at row 3 is 4 steps away, the one at row 2 is 5; the walls force detours.' },
    { name: 'Walled off', raw: { grid: 'O#O\nXXX\nO*O' }, why: 'A full row of walls separates you from the only food, so the answer is -1.' },
    { name: 'Food next door', raw: { grid: '*#' }, why: 'A single row: the food is one step away.' },
    { name: 'No food at all', raw: { grid: '*O\nOX' }, why: 'Nothing to reach: the search runs out and returns -1.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, 4);
    const cols = randInt(rand, rows === 1 ? 2 : 1, 4);
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < 0.25 ? 'X' : 'O')));
    const spots = Array.from({ length: rows * cols }, (_, i) => i);
    for (let i = spots.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = spots[i] as number;
      spots[i] = spots[j] as number;
      spots[j] = t;
    }
    const food = Math.min(spots.length - 1, randInt(rand, 0, 3));
    spots.slice(0, food + 1).forEach((p, k) => {
      const row = g[Math.floor(p / cols)] as string[];
      row[p % cols] = k === 0 ? '*' : '#';
    });
    return { grid: gridText(g).replace(/ /g, '') };
  },
});
