import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, page, problem, randInt, restCredit, solveNote, type Vars } from '../../rest/kit.js';

interface In {
  readonly grid: string[];
}

const header = solveNote(
  'returns the moves (D, L, R, U) of the alphabetically first shortest route from A to B, or an empty string when B cannot be reached',
  'grid, one string per row',
  'A plain function with an array used as a queue keeps the breadth-first search visible.',
  'Route finding on a floor plan or game map where every step costs the same.',
);

const cell = (v: unknown): readonly [number, number] | null =>
  Array.isArray(v) && typeof v[0] === 'number' && typeof v[1] === 'number' ? [v[0], v[1]] : null;

function picture(v: Vars, input: In): Viz {
  const g = input.grid;
  const seen = Array.isArray(v['seen']) ? (v['seen'] as boolean[][]) : null;
  const came = Array.isArray(v['came']) ? (v['came'] as string[][]) : null;
  const cells = g.map((row, r) => [...row].map((ch, c) => (ch === '.' && came !== null && (came[r]?.[c] ?? '') !== '' ? (came[r]?.[c] ?? '').toLowerCase() : ch)));
  const tones = g.map((row, r) =>
    [...row].map((ch, c) => (ch === '#' ? ('off' as const) : seen?.[r]?.[c] === true || (came !== null && (came[r]?.[c] ?? '') !== '') ? ('done' as const) : ('plain' as const))),
  );
  const yx = typeof v['y'] === 'number' && typeof v['x'] === 'number' ? ([v['y'], v['x']] as const) : null;
  const rc = typeof v['r'] === 'number' && typeof v['c'] === 'number' && v['r'] < g.length && v['c'] < (g[0]?.length ?? 0) ? ([v['r'], v['c']] as const) : null;
  const current = yx ?? rc ?? cell(v['start']);
  const nr = v['nr'];
  const nc = v['nc'];
  const deps: Array<readonly [number, number]> = [];
  if (typeof nr === 'number' && typeof nc === 'number' && nr >= 0 && nc >= 0 && nr < g.length && nc < (g[0]?.length ?? 0)) deps.push([nr, nc]);
  return gridViz(cells, { tones, current, deps, depsLabel: 'neighbour being tried (lowercase letters: the move that first reached a cell)' });
}

export const labyrinth = problem<In, string>({
  id: 'labyrinth',
  title: 'Labyrinth',
  source: restCredit(1110, 'Labyrinth', [
    page('TakeUForward practice page: "Labyrinth"', 'https://takeuforward.org/practice/dsa/labyrinth'),
    page('CSES 1193 (a similar task)', 'https://cses.fi/problemset/task/1193', 'related'),
  ]),
  family: 'graph',
  catalogueIds: ['t1110'],
  fields: [
    {
      name: 'grid',
      label: 'Map',
      hint: 'One row per line, 1 to 5 rows of 1 to 6 characters, all the same width. "." is floor, "#" is a wall, exactly one A (start) and one B (goal).',
      multiline: true,
    },
  ],
  limits: '1–5 rows, 1–6 columns, exactly one A and one B. (The original allows 1000 × 1000; a small map keeps every visited cell visible.)',
  parse(raw): Parsed<In> {
    const lines = (raw['grid'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('grid', 'Enter the map, one row per line, using . # A and B.');
    if (lines.length > 5) return err('grid', `${S(lines.length)} rows is over the limit of 5.`);
    const width = lines[0]?.length ?? 0;
    if (width > 6) return err('grid', `${S(width)} columns is over the limit of 6.`);
    for (const [i, l] of lines.entries()) {
      if (!/^[.#AB]+$/.test(l)) return err('grid', `Row ${S(i + 1)} may only contain the characters . # A and B.`);
      if (l.length !== width) return err('grid', `Row ${S(i + 1)} has ${S(l.length)} cells; row 1 has ${S(width)}. Every row must be the same width.`);
    }
    const all = lines.join('');
    const a = all.split('A').length - 1;
    const b = all.split('B').length - 1;
    if (a !== 1) return err('grid', `The map needs exactly one A (start); it has ${S(a)}.`);
    if (b !== 1) return err('grid', `The map needs exactly one B (goal); it has ${S(b)}.`);
    return { ok: true, input: { grid: lines } };
  },
  oracle({ grid }) {
    const R = grid.length;
    const C = grid[0]?.length ?? 0;
    const open = (r: number, c: number): boolean => r >= 0 && c >= 0 && r < R && c < C && grid[r]?.[c] !== '#';
    const dist = grid.map((row) => [...row].map(() => Number.POSITIVE_INFINITY));
    let a: [number, number] = [0, 0];
    let b: [number, number] = [0, 0];
    grid.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'A') a = [r, c]; if (ch === 'B') b = [r, c]; }));
    const at = (r: number, c: number): number => dist[r]?.[c] ?? Number.POSITIVE_INFINITY;
    const set = (r: number, c: number, d: number): void => { const row = dist[r]; if (row !== undefined) row[c] = d; };
    set(b[0], b[1], 0);
    const dirs: Array<[number, number, string]> = [[1, 0, 'D'], [0, -1, 'L'], [0, 1, 'R'], [-1, 0, 'U']];
    let changed = true;
    while (changed) {
      changed = false;
      for (let r = 0; r < R; r++) {
        for (let c = 0; c < C; c++) {
          if (!open(r, c)) continue;
          for (const [dr, dc] of dirs) {
            if (open(r + dr, c + dc) && at(r + dr, c + dc) + 1 < at(r, c)) {
              set(r, c, at(r + dr, c + dc) + 1);
              changed = true;
            }
          }
        }
      }
    }
    if (at(a[0], a[1]) === Number.POSITIVE_INFINITY) return '';
    let [r, c] = a;
    let route = '';
    while (r !== b[0] || c !== b[1]) {
      const here = at(r, c);
      const pick = dirs.find(([dr, dc]) => open(r + dr, c + dc) && at(r + dr, c + dc) === here - 1);
      if (pick === undefined) return '?';
      r += pick[0];
      c += pick[1];
      route += pick[2];
    }
    return route;
  },
  format: (o) => (o === '' ? '(empty: B cannot be reached)' : o),
  pic: picture,
  brute: {
    name: 'Breadth-first search carrying whole routes',
    idea: 'Search outward from A level by level, and let every queue entry carry the full route that reached it. Trying moves in the order D, L, R, U makes the first route to reach B both shortest and alphabetically first. Copying a route into every entry costs time and memory proportional to its length.',
    watch: ['rows', 'cols', 'moves', 'start', 'r', 'c', 'seen', 'queue', 'head', 'path', 'dr', 'dc', 'letter', 'nr', 'nc'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const moves = [[1, 0, 'D'], [0, -1, 'L'], [0, 1, 'R'], [-1, 0, 'U']];
  let start = [0, 0];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 'A') {
        start = [r, c];
      }
    }
  }
  const seen = grid.map((line) => [...line].map(() => false));
  seen[start[0]][start[1]] = true;
  const queue = [[start[0], start[1], '']];
  let head = 0;
  while (head < queue.length) {
    const [r, c, path] = queue[head];
    head++;
    if (grid[r][c] === 'B') {
      return path;
    }
    for (const [dr, dc, letter] of moves) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) {
        continue;
      }
      if (grid[nr][nc] === '#' || seen[nr][nc]) {
        continue;
      }
      seen[nr][nc] = true;
      queue.push([nr, nc, path + letter]);
    }
  }
  return '';
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows, rows.', 'Every bounds check compares a row index with it.', 'grid holds one string per row, so its length is the row count.', 'Reading grid.length inside every check works but repeats itself.', 'Caching the size of a grid.'),
      N(3, 'Stores the number of columns, cols.', 'Every bounds check compares a column index with it.', 'All rows have the same width, so row 0 gives it.', 'Checking grid[r].length per row only matters for ragged grids.', 'Caching the size of a grid.'),
      N(4, 'Lists the four moves as row change, column change and letter.', 'Trying them in alphabetical order (D, L, R, U) makes the first route found alphabetically first among the shortest.', 'Each entry is [dr, dc, letter]; down adds 1 to the row, left takes 1 from the column.', 'Any fixed order finds a shortest route, but only this one gives the alphabetical tie-break.', 'Direction tables for grid searches.'),
      N(5, 'Starts the start cell at [0, 0] until A is found.', 'The scan below overwrites it with the real position of A.', 'A two-item array [row, column].', 'Returning early from the scan would need a labelled break.', 'A placeholder before a search.'),
      N(6, 'Visits every row r.', 'A could be in any row.', 'r runs from 0 to rows - 1.', 'indexOf on each row string finds A with less code, but hides the scan.', 'Scanning a grid row by row.'),
      N(7, 'Visits every column c of row r.', 'A could be in any column.', 'c runs from 0 to cols - 1.', 'A single loop over r · cols + c does the same with arithmetic.', 'Scanning a grid cell by cell.'),
      N(8, 'Checks whether this cell is A.', 'The search must begin where A stands.', 'grid[r][c] is one character of the row string.', 'Comparing with a regular expression is slower for one character.', 'Locating a marker in a grid.'),
      N(9, 'Records the start cell, start.', 'Exactly one A exists, so this is the start.', 'A new [r, c] pair replaces the placeholder.', 'Storing a single number r · cols + c saves an array.', 'Remembering a found position.'),
      N(13, 'Makes the visited table, seen, all false.', 'A cell is queued at most once; a second visit can only be longer or later in order.', 'One boolean per cell, shaped like the grid.', 'A Set of "r,c" strings works but builds a string per lookup.', 'Visited marks for breadth-first search.'),
      N(14, 'Marks the start as visited.', 'No route should come back through A.', 'The start\'s row and column index the table.', 'Marking it when it leaves the queue would let it be queued twice.', 'Marking on enqueue in breadth-first search.'),
      N(15, 'Puts the start in the queue with an empty route.', 'The search begins at A, zero moves made.', 'Each entry is [row, column, route so far].', 'Storing only cells and rebuilding routes later is the optimal version.', 'Seeding a breadth-first search.'),
      N(16, 'Starts the read position of the queue, head, at 0.', 'Reading by index avoids shift(), which moves every remaining entry.', 'head always points at the next entry to take out.', 'queue.shift() is simpler but O(length) per call.', 'An array used as a first-in, first-out queue.'),
      N(17, 'Keeps going while entries are waiting.', 'Every reachable cell is processed once before the queue runs dry.', 'head < queue.length means unread entries remain.', 'Counting levels separately is only needed when the distance is printed.', 'The main loop of breadth-first search.'),
      N(18, 'Takes the next cell r, c and its route, path.', 'Cells leave in the order they were reached, so nearer cells come first.', 'Destructuring splits the entry into its three parts.', 'Using queue[head][0] and so on repeats the lookup.', 'Dequeuing in breadth-first search.'),
      N(19, 'Moves head past the entry just taken.', 'The next pass must read the following entry.', 'head grows by one.', 'Removing the entry with shift() would cost a copy of the rest.', 'Advancing a queue pointer.'),
      N(20, 'Checks whether this cell is B.', 'Reaching B ends the search with the best route.', 'grid[r][c] is compared with the goal letter.', 'Checking when B is enqueued also works and stops a little earlier.', 'Goal test in breadth-first search.'),
      N(21, 'Returns the route that reached B.', 'Breadth-first order makes it shortest, and the move order makes it alphabetically first.', 'path holds the letters of every move from A.', 'Returning its length answers a different question.', 'Ending a search at the goal.'),
      N(23, 'Tries each move in the order D, L, R, U.', 'Every neighbour of the cell might extend the route.', 'Destructuring gives dr, dc and the move letter.', 'Four copied blocks of code would work but invite typos.', 'Expanding a cell in a grid search.'),
      N(24, 'Computes the neighbour\'s row, nr.', 'The move changes the row by dr.', 'A plain addition.', 'Computing it inside the bounds check would repeat it.', 'Stepping to a neighbouring cell.'),
      N(25, 'Computes the neighbour\'s column, nc.', 'The move changes the column by dc.', 'A plain addition.', 'Computing it inside the bounds check would repeat it.', 'Stepping to a neighbouring cell.'),
      N(26, 'Checks whether the neighbour lies outside the map.', 'Moves off the edge are not allowed.', 'Row and column must each be between 0 and their size minus 1.', 'Padding the map with a wall border removes this check.', 'Bounds checks in grid searches.'),
      N(27, 'Skips this move: it leaves the map.', 'There is no cell there to visit.', 'continue jumps to the next move.', 'Nesting the rest of the body in an else adds indentation.', 'Guard clauses inside a loop.'),
      N(29, 'Checks whether the neighbour is a wall or already queued.', 'Walls cannot be entered, and a queued cell already has a route no worse.', 'Both tests are joined with ||.', 'Allowing repeats would still work but could blow up the queue.', 'Filtering neighbours in breadth-first search.'),
      N(30, 'Skips this move: wall or already reached.', 'Nothing useful can come from it.', 'continue jumps to the next move.', 'Folding both checks into one if is possible but harder to read.', 'Guard clauses inside a loop.'),
      N(32, 'Marks the neighbour as reached.', 'The first route to reach a cell is the shortest and alphabetically first, so later ones are refused.', 'The seen table entry becomes true.', 'Marking on dequeue would allow duplicates in the queue.', 'Marking on enqueue in breadth-first search.'),
      N(33, 'Queues the neighbour with the route extended by this move.', 'It will be expanded after every cell already waiting.', 'path + letter builds a new string, one letter longer.', 'Keeping one letter per cell and walking back at the end avoids these copies.', 'Enqueuing in breadth-first search.'),
      N(36, 'Returns an empty string: B was never reached.', 'The queue ran dry, so walls cut A off from B.', 'An empty route means "no way through".', 'Returning null would force callers to check two kinds of value.', 'The "unreachable" result of a search.'),
    ],
    complexity: { time: 'O((R·C)²)', space: 'O((R·C)²)', reason: 'Each of the R·C cells is queued once, but each queue entry copies a route that can be up to R·C letters long, both in time and in memory.' },
  },
  optimal: {
    name: 'Breadth-first search with one move letter per cell',
    idea: 'Run the same level-by-level search, but each cell only remembers the letter of the move that first reached it. After the search, start at B and follow those letters backwards to A, then reverse them. The tie-break stays the same because the queue order is unchanged.',
    watch: ['came', 'start', 'goal', 'r', 'c', 'queue', 'head', 'dr', 'dc', 'letter', 'nr', 'nc', 'steps', 'y', 'x'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const moves = [[1, 0, 'D'], [0, -1, 'L'], [0, 1, 'R'], [-1, 0, 'U']];
  const came = grid.map((line) => [...line].map(() => ''));
  const startRow = grid.findIndex((line) => line.includes('A'));
  const start = [startRow, grid[startRow].indexOf('A')];
  const goalRow = grid.findIndex((line) => line.includes('B'));
  const goal = [goalRow, grid[goalRow].indexOf('B')];
  came[start[0]][start[1]] = 'S';
  const queue = [start];
  let head = 0;
  while (head < queue.length) {
    const [r, c] = queue[head];
    head++;
    for (const [dr, dc, letter] of moves) {
      const [nr, nc] = [r + dr, c + dc];
      if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && grid[nr][nc] !== '#' && came[nr][nc] === '') {
        came[nr][nc] = letter;
        queue.push([nr, nc]);
      }
    }
  }
  if (came[goal[0]][goal[1]] === '') {
    return '';
  }
  const steps = [];
  let [y, x] = goal;
  while (came[y][x] !== 'S') {
    const [dr, dc, letter] = moves.find((mv) => mv[2] === came[y][x]);
    steps.push(letter);
    y -= dr;
    x -= dc;
  }
  return steps.reverse().join('');
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows, rows.', 'Every bounds check compares a row index with it.', 'grid holds one string per row, so its length is the row count.', 'Reading grid.length inside every check repeats itself.', 'Caching the size of a grid.'),
      N(3, 'Stores the number of columns, cols.', 'Every bounds check compares a column index with it.', 'All rows have the same width, so row 0 gives it.', 'Checking grid[r].length per row only matters for ragged grids.', 'Caching the size of a grid.'),
      N(4, 'Lists the four moves as row change, column change and letter.', 'Trying them in the order D, L, R, U gives the alphabetical tie-break among shortest routes.', 'Each entry is [dr, dc, letter]; the same table is used again to walk back.', 'Any fixed order finds a shortest route, but only this one is alphabetically first.', 'Direction tables for grid searches.'),
      N(5, 'Makes the table came: the letter of the move that first reached each cell.', 'It replaces both the visited marks and the stored routes: one character per cell.', 'An empty string means "not reached yet".', 'Storing the parent cell instead works too but needs two numbers per cell.', 'Parent pointers for rebuilding a path.'),
      N(6, 'Finds startRow, the row that holds A.', 'The search starts at A, and exactly one row contains it.', 'findIndex returns the first row whose text includes A.', 'Two nested loops over every cell find it too, one cell per step.', 'Locating a marker in a grid.'),
      N(7, 'Records the start cell, start, as [row, column].', 'The column is where A sits inside that row.', 'indexOf gives the position of A in the row string.', 'A single number row · cols + column would also identify the cell.', 'Remembering a found position.'),
      N(8, 'Finds goalRow, the row that holds B.', 'The walk back begins at B, so its position is needed.', 'findIndex returns the first row whose text includes B.', 'Finding B in the same nested scan as A saves one pass, at many more steps.', 'Locating a second marker.'),
      N(9, 'Records the goal cell, goal, as [row, column].', 'Exactly one B exists, so this is the goal.', 'indexOf gives the position of B in the row string.', 'A single number row · cols + column would also identify the cell.', 'Remembering a found position.'),
      N(10, 'Marks the start with S in came.', 'S stops the walk back and keeps the start from being reached again.', 'Any non-empty mark makes the cell count as reached.', 'Leaving it empty would let a neighbour "reach" A and loop the walk back.', 'Marking the source of a search.'),
      N(11, 'Puts the start cell in the queue.', 'The search grows outward from A.', 'The queue holds plain [row, column] pairs, no routes.', 'Storing routes in the queue is the brute force.', 'Seeding a breadth-first search.'),
      N(12, 'Starts the read position of the queue, head, at 0.', 'Reading by index avoids shift(), which moves every remaining entry.', 'head always points at the next entry to take out.', 'queue.shift() is shorter but O(length) per call.', 'An array used as a first-in, first-out queue.'),
      N(13, 'Keeps going while cells are waiting.', 'Every reachable cell gets its letter before the queue runs dry.', 'head < queue.length means unread entries remain.', 'Stopping as soon as B is marked saves work on large maps.', 'The main loop of breadth-first search.'),
      N(14, 'Takes the next cell, r and c.', 'Cells leave in the order they were reached, nearest first.', 'Destructuring splits the pair.', 'queue[head][0] and [1] repeat the lookup.', 'Dequeuing in breadth-first search.'),
      N(15, 'Moves head past the cell just taken.', 'The next pass must read the following entry.', 'head grows by one.', 'shift() would copy the rest of the queue.', 'Advancing a queue pointer.'),
      N(16, 'Tries each move in the order D, L, R, U.', 'Every neighbour might be reached for the first time from here.', 'Destructuring gives dr, dc and the move letter.', 'Four copied blocks would work but invite typos.', 'Expanding a cell in a grid search.'),
      N(17, 'Computes the neighbour’s row and column, nr and nc.', 'The move changes the row by dr and the column by dc.', 'Two plain additions, unpacked into two names at once.', 'Computing them inside the condition would repeat them.', 'Stepping to a neighbouring cell.'),
      N(18, 'Checks that the neighbour is on the map, not a wall, and not reached yet.', 'Only such a cell gets a first, shortest arrival from here.', 'The bounds tests come first so the grid is never read outside the map.', 'Separate guard clauses with continue say the same in more lines.', 'Filtering neighbours in breadth-first search.'),
      N(19, 'Records the move letter that reached the neighbour.', 'This is the last move of its shortest, alphabetically first route.', 'came[nr][nc] stores one letter instead of a whole route.', 'Storing the whole route is what made the brute force slow.', 'Parent pointers in breadth-first search.'),
      N(20, 'Queues the neighbour.', 'It will be expanded after every cell already waiting.', 'push appends the [row, column] pair.', 'A second queue per level is only needed when levels matter.', 'Enqueuing in breadth-first search.'),
      N(24, 'Checks whether B was never reached.', 'Walls may cut A off from B entirely.', 'An empty letter at B means no move ever arrived there.', 'Checking inside the search loop would stop earlier but split the logic.', 'Detecting an unreachable goal.'),
      N(25, 'Returns an empty string: there is no route.', 'The problem asks for an empty answer when B cannot be reached.', 'An empty route means "no way through".', 'Returning null would force callers to check two kinds of value.', 'The "unreachable" result of a search.'),
      N(27, 'Starts the list of moves, steps, empty.', 'The walk back collects moves from B towards A.', 'A plain array that grows with push.', 'Building a string by prepending letters copies it every time.', 'Collecting a path in reverse.'),
      N(28, 'Starts the walk back at the goal, y and x.', 'The letters lead from each cell back to the one before it.', 'Destructuring copies the goal\'s row and column.', 'Walking forward from A is impossible: A does not know which way B lies.', 'Rebuilding a path from its end.'),
      N(29, 'Keeps walking until the start mark S is reached.', 'Every other reached cell has a letter that points back one step.', 'The loop stops at A, whose mark is S.', 'Counting a known distance down to 0 works the same.', 'Following parent pointers.'),
      N(30, 'Looks up the move that arrived here: dr, dc and letter.', 'Undoing it gives the previous cell on the route.', 'find returns the entry of moves whose letter matches came[y][x].', 'Storing the move index instead of the letter avoids the search.', 'Decoding a parent pointer.'),
      N(31, 'Adds this move to steps.', 'It is one move of the route, collected from the end backwards.', 'push appends the letter.', 'unshift would keep the order but costs a shift every time.', 'Collecting a path in reverse.'),
      N(32, 'Steps back one row, y.', 'The move added dr to the row, so going back subtracts it.', 'A plain subtraction.', 'Storing parent cells would replace this arithmetic with a lookup.', 'Undoing a grid move.'),
      N(33, 'Steps back one column, x.', 'The move added dc to the column, so going back subtracts it.', 'A plain subtraction.', 'Storing parent cells would replace this arithmetic with a lookup.', 'Undoing a grid move.'),
      N(35, 'Returns the moves in order from A to B.', 'They were collected from B backwards, so they are reversed first.', 'reverse flips the array in place and join glues the letters into one string.', 'Building the string from the end would need repeated copies.', 'Finishing a rebuilt path.'),
    ],
    complexity: { time: 'O(R·C)', space: 'O(R·C)', reason: 'Each cell is queued and expanded once with four neighbour checks, and the walk back is at most R·C steps. The came table and the queue each hold at most one entry per cell.' },
  },
  teaching: {
    statement: 'A map is drawn on a grid: "." is floor, "#" is a wall, A is where you stand and B is where you want to be. One move goes one cell down (D), left (L), right (R) or up (U), staying on the map and off the walls. Return the moves of a shortest route from A to B as a string. If several shortest routes exist, return the one that comes first alphabetically. If B cannot be reached, return an empty string.',
    inputFormat: 'grid: the map, one row per line, all rows the same width, with exactly one A and one B.',
    outputFormat: 'A string of the letters D, L, R and U, or an empty string when there is no route.',
    intuition: 'Every move costs the same, so breadth-first search finds shortest routes: it reaches all cells at distance 1, then all at distance 2, and so on. Expanding moves in alphabetical order makes the first arrival at each cell use the alphabetically first shortest route, so remembering just that last move per cell is enough to rebuild it.',
    bruteForce: 'Breadth-first search whose queue entries carry the whole route so far: correct, but each entry copies a route up to R·C letters long, O((R·C)²).',
    optimal: 'Breadth-first search that stores only the arriving move per cell, then walks back from B and reverses: O(R·C) time and memory.',
    edgeCases: ['A single row or a single column map.', 'Walls that cut A off from B → empty string.', 'A and B next to each other → one move.', 'Several shortest routes → the alphabetically first one (D < L < R < U).'],
    mistakes: ['Marking cells visited when they leave the queue instead of when they enter it, so a cell is queued several times.', 'Reading the grid before checking the bounds, which reads past the edge of the map.', 'Forgetting to reverse the moves collected from B back to A.'],
    hints: ['When every move costs the same, which search finds shortest routes?', 'Instead of carrying the whole route, what is the least a cell must remember so the route can be rebuilt?'],
    interview: 'Say that unit edge costs make BFS optimal. Discuss parent pointers versus stored paths (memory), and ask how ties should be broken; on the original page any shortest route is accepted, so the alphabetical rule here only fixes one answer for checking.',
  },
  examples: [
    { name: 'Two equal routes', raw: { grid: 'A..\n.#.\n..B' }, why: 'Going down first and going right first both take 4 moves; DDRR comes first alphabetically.' },
    { name: 'Winding corridor', raw: { grid: 'A#...\n.#.#.\n...#B' }, why: 'Walls force the route down, right, up, right and down again: DDRRUURRDD.' },
    { name: 'Walled off, one row', raw: { grid: 'A#B' }, why: 'A one-row map where the wall cuts A off: the answer is empty.' },
    { name: 'One column', raw: { grid: 'B\n.\nA' }, why: 'A one-column map: two moves up.' },
  ],
  generate(rand) {
    // Mostly small maps: every floor cell adds four neighbour checks to the trace. One in four uses the full size.
    const big = rand() < 0.25;
    let rows = randInt(rand, 1, big ? 4 : 3);
    const cols = randInt(rand, 1, big ? 5 : 3);
    if (rows * cols < 2) rows = 2;
    const wall = rand() < 0.3 ? 0.1 : 0.3;
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, (): string => (rand() < wall ? '#' : '.')));
    const a = randInt(rand, 0, rows * cols - 1);
    let b = randInt(rand, 0, rows * cols - 2);
    if (b >= a) b++;
    const ra = g[Math.floor(a / cols)];
    if (ra !== undefined) ra[a % cols] = 'A';
    const rb = g[Math.floor(b / cols)];
    if (rb !== undefined) rb[b % cols] = 'B';
    return { grid: g.map((r) => r.join('')).join('\n') };
  },
});
