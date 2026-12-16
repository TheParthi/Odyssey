import type { Parsed } from '../../../types.js';
import { N, S, doocs, err, gfg, gridViz, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly m: number;
  readonly n: number;
  readonly r: number;
  readonly c: number;
}

const MAX_CELLS = 12;
const DR = [-2, -1, 2, 1, -2, 1, 2, -1];
const DC = [-1, 2, 1, -2, 1, 2, -1, -2];

const header = solveNote(
  'returns a board numbering the knight\'s visits 0, 1, 2, … so that every square is visited exactly once, or an empty list if no such tour exists',
  'the board size m × n and the start square (r, c)',
  'A plain function with one recursive helper; the board is shared and undone on the way back.',
  'Finding one complete path through every cell under movement rules.',
);

const rowsOf = (x: unknown): number[][] => (Array.isArray(x) ? (x as unknown[]).map((row) => (Array.isArray(row) ? (row as number[]) : [])) : []);

export const theKnightsTour = problem<In, number[][]>({
  id: 'the-knights-tour',
  title: "The Knight's Tour",
  source: restCredit(674, "The Knight's Tour", [
    page('TakeUForward practice page: "The Knight\'s Tour"', 'https://takeuforward.org/practice/dsa/the-knights-tour'),
    doocs(2664, "The Knight's Tour"),
    gfg('the-knights-tour-problem', 'The Knight\'s Tour Problem (related: square board)', 'related'),
    leetcode('the-knights-tour', 2664, "The Knight's Tour"),
  ]),
  family: 'recursion',
  catalogueIds: ['t0674'],
  fields: [
    { name: 'm', label: 'Rows m', hint: 'A whole number from 1 to 5. Rows times columns must be at most 12.' },
    { name: 'n', label: 'Columns n', hint: 'A whole number from 1 to 5. Rows times columns must be at most 12.' },
    { name: 'r', label: 'Start row r', hint: 'A row index from 0 to m − 1.' },
    { name: 'c', label: 'Start column c', hint: 'A column index from 0 to n − 1.' },
  ],
  limits: `1 ≤ m, n ≤ 5 with m · n ≤ ${S(MAX_CELLS)}; 0 ≤ r < m, 0 ≤ c < n. (The original allows boards up to 5 × 5 and promises a tour exists; here boards stay at ${S(MAX_CELLS)} squares so the full search fits the step budget, and a start with no tour returns an empty list.)`,
  parse(raw): Parsed<In> {
    const m = intValue(raw['m'], 'm', 1, 5);
    if (!m.ok) return m;
    const n = intValue(raw['n'], 'n', 1, 5);
    if (!n.ok) return n;
    if (m.input * n.input > MAX_CELLS) return err('n', `The board may have at most ${S(MAX_CELLS)} squares here; ${S(m.input)} × ${S(n.input)} has ${S(m.input * n.input)}.`);
    const r = intValue(raw['r'], 'r', 0, m.input - 1);
    if (!r.ok) return r;
    const c = intValue(raw['c'], 'c', 0, n.input - 1);
    if (!c.ok) return c;
    return { ok: true, input: { m: m.input, n: n.input, r: r.input, c: c.input } };
  },
  oracle({ m, n, r, c }) {
    const g = Array.from({ length: m }, () => new Array<number>(n).fill(-1));
    const path: [number, number, number][] = [[r, c, 0]];
    const at = (x: number, y: number): number => g[x]?.[y] ?? -2;
    const put = (x: number, y: number, v: number): void => {
      const row = g[x];
      if (row !== undefined) row[y] = v;
    };
    put(r, c, 0);
    while (path.length > 0) {
      if (path.length === m * n) return g.map((row) => row.slice());
      const top = path[path.length - 1];
      if (top === undefined) break;
      const [x, y, k] = top;
      if (k >= 8) {
        put(x, y, -1);
        path.pop();
        continue;
      }
      top[2] = k + 1;
      const nx = x + (DR[k] ?? 0);
      const ny = y + (DC[k] ?? 0);
      if (nx >= 0 && nx < m && ny >= 0 && ny < n && at(nx, ny) === -1) {
        put(nx, ny, path.length);
        path.push([nx, ny, 0]);
      }
    }
    return [];
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const fromVar = rowsOf(v['board']);
    const board = fromVar.length > 0 ? fromVar : Array.from({ length: input.m }, () => new Array<number>(input.n).fill(-1));
    const cells = Array.from({ length: input.m }, (_, i) => Array.from({ length: input.n }, (_, j) => {
      const val = board[i]?.[j] ?? -1;
      return val < 0 ? '' : S(val);
    }));
    const cur: [number, number] | null = typeof v['x'] === 'number' && typeof v['y'] === 'number' ? [v['x'], v['y']] : null;
    const nx = typeof v['nx'] === 'number' ? v['nx'] : null;
    const ny = typeof v['ny'] === 'number' ? v['ny'] : null;
    const tones = cells.map((row, i) => row.map((t, j) => (cur !== null && cur[0] === i && cur[1] === j ? ('on' as const) : t !== '' ? ('done' as const) : ('plain' as const))));
    const deps: [number, number][] = nx !== null && ny !== null && nx >= 0 && nx < input.m && ny >= 0 && ny < input.n ? [[nx, ny]] : [];
    return gridViz(cells, { tones, current: cur, deps, depsLabel: 'square the knight is trying next' });
  },
  brute: {
    name: 'Explore every knight path, keep the first full one',
    idea: 'Depth-first search over every path the knight can take from the start without revisiting a square, trying the eight moves in a fixed order. The first time a path covers the whole board, copy the board; the search still runs to the very end, exploring every path.',
    watch: ['x', 'y', 'step', 'k', 'nx', 'ny', 'board', 'tour'],
    listing: `function solve({ m, n, r, c }) {
  const dr = [-2, -1, 2, 1, -2, 1, 2, -1];
  const dc = [-1, 2, 1, -2, 1, 2, -1, -2];
  const board = Array.from({ length: m }, () => new Array(n).fill(-1));
  let tour = [];
  let nx = 0;
  let ny = 0;
  function visit(x, y, step) {
    let k = 0;
    board[x][y] = step;
    if (step === m * n - 1 && tour.length === 0) {
      tour = board.map((row) => row.slice());
    }
    for (k = 0; k < 8; k++) {
      nx = x + dr[k];
      ny = y + dc[k];
      if (nx >= 0 && nx < m && ny >= 0 && ny < n && board[nx][ny] === -1) {
        visit(nx, ny, step + 1);
      }
    }
    board[x][y] = -1;
  }
  visit(r, c, 0);
  return tour;
}`,
    notes: [
      header,
      N(2, 'Lists the row change of each of the eight knight moves.', 'A knight moves two squares one way and one square the other; dr[k] is move k\'s row part.', 'Eight entries, read together with dc at the same index.', 'Any fixed order works; a different order may find a different tour.', 'Encoding the moves of a grid piece as offset tables.'),
      N(3, 'Lists the column change of each of the eight knight moves.', 'dc[k] pairs with dr[k] to make move k.', 'Each pair has one part of size 2 and one of size 1.', 'A list of [dr, dc] pairs says the same thing.', 'Encoding the moves of a grid piece as offset tables.'),
      N(4, 'Builds the board: m rows of n squares, each -1 (unvisited).', 'A square holding -1 is still unvisited.', 'Array.from makes m separate rows; fill(-1) marks every square unvisited.', 'A separate visited grid plus a path list holds the same facts.', 'Grid search with a marked board.'),
      N(9, 'Prepares k, the index of the move this call is trying.', 'Each call needs its own move index, since deeper calls run their own loops.', 'A let inside visit gives every call a separate k.', 'Declaring k in the for header works the same but is out of view between passes.', 'Per-call loop state in recursion.'),
      N(5, 'Starts tour, the copy of the first complete board found.', 'The live board is undone as the search backs up, so a full tour must be copied.', 'Empty until a path covers every square.', 'Stopping the search at once is the optimal version.', 'Recording the first solution of an exhaustive search.'),
      N(6, 'Prepares nx, the row of the square the knight is trying.', 'Shared by every call; each call uses it before recursing and not after.', 'Set from x and dr[k] on every try.', 'A const inside the loop works the same.', 'A reusable scratch variable.'),
      N(7, 'Prepares ny, the column of the square the knight is trying.', 'Shared like nx and set just before it is used.', 'Set from y and dc[k] on every try.', 'A const inside the loop works the same.', 'A reusable scratch variable.'),
      N(8, 'Declares visit(x, y, step): the knight stands on (x, y) as its step-th square.', 'Each call extends the path by one square and tries every move from there.', 'step counts from 0 at the start square.', 'An explicit stack of (square, next move) does the same without recursion.', 'Depth-first search with backtracking.'),
      N(10, 'Writes the visit number on the current square.', 'This marks the square as used and records the order of the tour.', 'board[x][y] becomes step.', 'A separate visited flag would need the order stored somewhere else.', 'Choosing in backtracking.'),
      N(11, 'Checks whether this is the last square and no tour has been kept yet.', 'Visit number m · n - 1 means every square is on the path.', 'Only the first complete board is kept.', 'Keeping every tour would answer a different question.', 'Detecting a complete solution.'),
      N(12, 'Copies the whole board into tour.', 'The live board will be undone as the search backs up.', 'map with slice copies each row.', 'Assigning board itself would leave tour emptied later.', 'Snapshotting a solution.'),
      N(14, 'Tries each of the eight moves k in the fixed order.', 'Any of them might continue the path.', 'k runs from 0 to 7.', 'Ordering moves by fewest onward exits (Warnsdorff) finds tours faster but may pick another tour.', 'The choice loop of backtracking.'),
      N(15, 'Computes the row of the square move k lands on.', 'The landing square must be checked before moving.', 'x plus the row change of move k.', 'Precomputing every square\'s neighbours would save this arithmetic.', 'Applying a move offset.'),
      N(16, 'Computes the column of the square move k lands on.', 'Row and column together give the landing square.', 'y plus the column change of move k.', 'Precomputing every square\'s neighbours would save this arithmetic.', 'Applying a move offset.'),
      N(17, 'Checks that the landing square is on the board and unvisited.', 'The knight may not leave the board or land twice on a square.', 'Bounds first, so board[nx][ny] is only read inside the board.', 'A border of padding squares would remove the bounds tests.', 'Filtering moves in grid search.'),
      N(18, 'Moves the knight there as the next step.', 'All paths that continue through that square are explored.', 'A recursive call with step + 1.', 'Without recursion, a stack of move indices does the same.', 'Exploring a choice in depth.'),
      N(21, 'Clears the current square on the way back.', 'Other paths may pass through it at a different step.', 'board[x][y] goes back to -1.', 'Forgetting this blocks the square for every later path.', 'Undoing a choice in backtracking.'),
      N(23, 'Starts the knight on (r, c) as square number 0.', 'The tour must begin on the given square.', 'The first call explores every path from there.', 'Trying all start squares is a different problem.', 'Launching a depth-first search.'),
      N(24, 'Returns the first complete tour, or an empty list if none exists.', 'The whole search has finished.', 'tour is still empty when no path covered the board.', 'Returning board would return a cleared board.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(8^(m·n))', space: 'O(m·n)', reason: 'Each of up to m·n steps may try eight moves, so the full search tree is bounded by 8 to the power m·n; the board and the recursion take one entry per square.' },
  },
  optimal: {
    name: 'Backtracking that stops at the first tour',
    idea: 'The same depth-first search in the same move order, but a flag stops every loop as soon as one path covers the board, and the squares of that path are left marked. The first tour found is the answer, so nothing after it is explored.',
    watch: ['x', 'y', 'step', 'k', 'nx', 'ny', 'found', 'board'],
    listing: `function solve({ m, n, r, c }) {
  const dr = [-2, -1, 2, 1, -2, 1, 2, -1];
  const dc = [-1, 2, 1, -2, 1, 2, -1, -2];
  const board = Array.from({ length: m }, () => new Array(n).fill(-1));
  let found = false;
  let nx = 0;
  let ny = 0;
  function visit(x, y, step) {
    let k = 0;
    board[x][y] = step;
    if (step === m * n - 1) {
      found = true;
      return;
    }
    for (k = 0; k < 8 && !found; k++) {
      nx = x + dr[k];
      ny = y + dc[k];
      if (nx >= 0 && nx < m && ny >= 0 && ny < n && board[nx][ny] === -1) {
        visit(nx, ny, step + 1);
      }
    }
    if (!found) {
      board[x][y] = -1;
    }
  }
  visit(r, c, 0);
  return found ? board : [];
}`,
    notes: [
      header,
      N(2, 'Lists the row change of each of the eight knight moves.', 'A knight moves two squares one way and one square the other; dr[k] is move k\'s row part.', 'Eight entries, read together with dc at the same index.', 'Any fixed order works; a different order may find a different tour.', 'Encoding the moves of a grid piece as offset tables.'),
      N(3, 'Lists the column change of each of the eight knight moves.', 'dc[k] pairs with dr[k] to make move k.', 'Each pair has one part of size 2 and one of size 1.', 'A list of [dr, dc] pairs says the same thing.', 'Encoding the moves of a grid piece as offset tables.'),
      N(4, 'Builds the board: m rows of n squares, each -1 (unvisited).', 'A square holding -1 is still unvisited; at the end the board is the answer.', 'Array.from makes m separate rows; fill(-1) marks every square unvisited.', 'A separate visited grid plus a path list holds the same facts.', 'Grid search with a marked board.'),
      N(9, 'Prepares k, the index of the move this call is trying.', 'Each call needs its own move index, since deeper calls run their own loops.', 'A let inside visit gives every call a separate k.', 'Declaring k in the for header works the same but is out of view between passes.', 'Per-call loop state in recursion.'),
      N(5, 'Starts found, whether a complete tour has been reached.', 'Once true, every pending loop stops and nothing is undone.', 'A flag shared by all calls.', 'Returning true or false from visit does the same through return values.', 'Stopping a backtracking search at the first solution.'),
      N(6, 'Prepares nx, the row of the square the knight is trying.', 'Shared by every call; each call uses it before recursing and not after.', 'Set from x and dr[k] on every try.', 'A const inside the loop works the same.', 'A reusable scratch variable.'),
      N(7, 'Prepares ny, the column of the square the knight is trying.', 'Shared like nx and set just before it is used.', 'Set from y and dc[k] on every try.', 'A const inside the loop works the same.', 'A reusable scratch variable.'),
      N(8, 'Declares visit(x, y, step): the knight stands on (x, y) as its step-th square.', 'Each call extends the path by one square and tries moves until a tour is found.', 'step counts from 0 at the start square.', 'An explicit stack of (square, next move) does the same without recursion.', 'Depth-first search with backtracking.'),
      N(10, 'Writes the visit number on the current square.', 'This marks the square as used and records the order of the tour.', 'board[x][y] becomes step.', 'A separate visited flag would need the order stored somewhere else.', 'Choosing in backtracking.'),
      N(11, 'Checks whether this square completes the tour.', 'Visit number m · n - 1 means every square is on the path.', 'm · n squares are numbered 0 to m · n - 1.', 'Counting unvisited squares would cost a scan of the board.', 'Detecting a complete solution.'),
      N(12, 'Raises the found flag.', 'Every caller sees it and stops trying further moves.', 'found becomes true and stays true.', 'A thrown exception could also unwind the search, but less clearly.', 'Signalling success up a recursion.'),
      N(13, 'Returns from the last square.', 'There is nowhere left to go, and the board must stay as it is.', 'A bare return; the square stays marked.', 'Falling through would try moves from a full board for nothing.', 'The base case of backtracking.'),
      N(15, 'Tries each move k in the fixed order while no tour is found.', 'After success there is no reason to keep searching.', 'k runs from 0 to 7, stopping early once found is true.', 'Checking found inside the body works too, with an extra line.', 'The choice loop of backtracking with early exit.'),
      N(16, 'Computes the row of the square move k lands on.', 'The landing square must be checked before moving.', 'x plus the row change of move k.', 'Precomputing every square\'s neighbours would save this arithmetic.', 'Applying a move offset.'),
      N(17, 'Computes the column of the square move k lands on.', 'Row and column together give the landing square.', 'y plus the column change of move k.', 'Precomputing every square\'s neighbours would save this arithmetic.', 'Applying a move offset.'),
      N(18, 'Checks that the landing square is on the board and unvisited.', 'The knight may not leave the board or land twice on a square.', 'Bounds first, so board[nx][ny] is only read inside the board.', 'A border of padding squares would remove the bounds tests.', 'Filtering moves in grid search.'),
      N(19, 'Moves the knight there as the next step.', 'All paths that continue through that square are explored, until one succeeds.', 'A recursive call with step + 1.', 'Without recursion, a stack of move indices does the same.', 'Exploring a choice in depth.'),
      N(22, 'Checks whether the search below this square failed.', 'Only a failed square is cleared; a square on the found tour must keep its number.', 'found is still false when no move from here completed the tour.', 'Clearing always and copying the board at success is the brute-force version.', 'Conditional undo in backtracking.'),
      N(23, 'Clears the current square on the way back.', 'Other paths may pass through it at a different step.', 'board[x][y] goes back to -1.', 'Forgetting this blocks the square for every later path.', 'Undoing a choice in backtracking.'),
      N(26, 'Starts the knight on (r, c) as square number 0.', 'The tour must begin on the given square.', 'The first call searches until a tour is found or every path fails.', 'Trying all start squares is a different problem.', 'Launching a depth-first search.'),
      N(27, 'Returns the numbered board, or an empty list if no tour exists.', 'With found true, the board holds the first tour in move order.', 'When found is false every square was cleared again.', 'Returning the cleared board would hide that no tour exists.', 'The end of a backtracking search.'),
    ],
    complexity: { time: 'O(8^(m·n))', space: 'O(m·n)', reason: 'In the worst case the search still walks the whole tree, up to eight moves for each of m·n steps; the board and recursion depth are one entry per square.' },
  },
  teaching: {
    statement: 'A knight stands on square (r, c) of an m × n board. Using knight moves (two squares in one direction and one square at right angles), it must visit every square exactly once. Number the squares in the order visited, 0 for the start. Return the numbered board for the first such tour found when the eight moves are always tried in a fixed order, or an empty list if there is none.',
    inputFormat: 'm and n: the board\'s rows and columns. r and c: the start square, counted from 0.',
    outputFormat: 'An m × n grid of numbers: the visit number of each square, 0 to m·n − 1, or an empty list when no tour exists.',
    intuition: 'There is no formula for a tour on a small odd-shaped board: build it square by square, and when the knight gets stuck before covering the board, back up and try its next move. The visit numbers on the board double as the visited marks.',
    bruteForce: 'Explore every non-repeating knight path from the start, keeping the first one that covers the board: exponential, bounded by O(8^(m·n)).',
    optimal: 'The same backtracking, stopped as soon as one tour is found; on boards with a tour this explores far fewer paths. The worst case stays exponential, which is why the boards are tiny.',
    edgeCases: ['A 1 × 1 board → the start alone is a tour: [[0]].', 'Boards like 3 × 3 or 2 × n have no tour at all → empty list.', 'On a 3 × 4 board only some start squares have a tour; the centre squares do not.'],
    mistakes: ['Leaving a square marked after its branch fails, which blocks every other path through it.', 'Clearing the squares of the successful path on the way back, returning an empty-looking board.', 'Reading board[nx][ny] before checking that (nx, ny) is on the board.'],
    hints: ['What should happen to a square\'s mark when every move from it leads to a dead end?', 'Once one complete tour is found, does the search need to continue?'],
    interview: 'State the move order you use, because it decides which tour is returned. Write plain backtracking with the board as the visited set, stop at the first tour, and mention Warnsdorff\'s rule (move to the square with the fewest onward exits) as the practical speed-up for larger boards.',
  },
  examples: [
    { name: '3 × 4 from a corner', raw: { m: '3', n: '4', r: '0', c: '0' }, why: 'A tour exists, but the search hits many dead ends first and backs up before finding it.' },
    { name: '1 × 1 board', raw: { m: '1', n: '1', r: '0', c: '0' }, why: 'The start square is already the whole board: the answer is [[0]].' },
    { name: '3 × 3, no tour', raw: { m: '3', n: '3', r: '0', c: '0' }, why: 'The centre square cannot be reached by a knight, so every path fails and the answer is empty.' },
    { name: '4 × 3 from an edge', raw: { m: '4', n: '3', r: '0', c: '1' }, why: 'A tall board where the first tour in move order is found quickly.' },
  ],
  generate(rand) {
    if (rand() < 0.1) {
      const tall = rand() < 0.5;
      const m = tall ? 4 : 3;
      const n = tall ? 3 : 4;
      return { m: S(m), n: S(n), r: S(randInt(rand, 0, m - 1)), c: S(randInt(rand, 0, n - 1)) };
    }
    const m = randInt(rand, 1, 5);
    const n = randInt(rand, 1, Math.min(5, Math.floor(9 / m)));
    return { m: S(m), n: S(n), r: S(randInt(rand, 0, m - 1)), c: S(randInt(rand, 0, n - 1)) };
  },
});
