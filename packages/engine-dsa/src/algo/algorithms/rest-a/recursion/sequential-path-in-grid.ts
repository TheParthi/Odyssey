import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, intValue, page, problem, randInt, restCredit, solveNote, type Vars } from '../../rest/kit.js';

interface In {
  readonly grid: number[][];
  readonly k: number;
}

type Out = number[][];

const header = solveNote(
  'returns a walk that visits every cell once and meets the numbered cells in order 1, 2, …, k, or an empty list if none exists',
  'grid and k',
  'A plain function with an inner recursive helper keeps the path and the visited marks in one place.',
  'Route planning that must cover every square while hitting checkpoints in order.',
);

const MAX_R = 3;
const MAX_C = 3;
const MAX_CELLS = 6;

function parseGrid(raw: string | undefined): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('grid', 'Enter the grid: rows separated by ";", numbers in a row separated by spaces or commas.');
  const rows = text.split(/\s*;\s*|\n/).filter((r) => r.trim() !== '');
  if (rows.length > MAX_R) return err('grid', `${S(rows.length)} rows is over the limit of ${S(MAX_R)}.`);
  const grid: number[][] = [];
  for (const r of rows) {
    const parts = r.trim().split(/[\s,]+/);
    for (const p of parts) if (!/^\d+$/.test(p)) return err('grid', `"${p}" is not a whole number of 0 or more.`);
    grid.push(parts.map(Number));
  }
  const width = grid[0]?.length ?? 0;
  if (width > MAX_C) return err('grid', `${S(width)} columns is over the limit of ${S(MAX_C)}.`);
  if (grid.some((row) => row.length !== width)) return err('grid', 'Every row needs the same number of values.');
  if (grid.length * width > MAX_CELLS) return err('grid', `The grid has ${S(grid.length * width)} cells; the limit is ${S(MAX_CELLS)}.`);
  return { ok: true, input: grid };
}

function cellText(v: Vars, input: In): { cells: string[][]; tones: ('plain' | 'on' | 'done' | 'muted')[][]; current: [number, number] | null } {
  const path = Array.isArray(v['path']) ? (v['path'] as number[][]) : [];
  const order = input.grid.map((row) => row.map(() => 0));
  path.forEach((p, i) => {
    const line = order[p[0] ?? 0];
    if (line !== undefined) line[p[1] ?? 0] = i + 1;
  });
  const r = typeof v['r'] === 'number' ? v['r'] : null;
  const c = typeof v['c'] === 'number' ? v['c'] : null;
  const cells = input.grid.map((row, i) => row.map((x, j) => {
    const step = order[i]?.[j] ?? 0;
    const label = x === 0 ? '·' : S(x);
    return step === 0 ? label : `${label} (#${S(step)})`;
  }));
  const tones = input.grid.map((row, i) => row.map((_, j) => (i === r && j === c ? ('on' as const) : (order[i]?.[j] ?? 0) > 0 ? ('done' as const) : ('plain' as const))));
  return { cells, tones, current: r !== null && c !== null ? [r, c] : null };
}

function isValid(grid: number[][], cells: number[], width: number): boolean {
  let want = 1;
  for (let x = 0; x < cells.length; x++) {
    const id = cells[x] ?? 0;
    const value = grid[Math.floor(id / width)]?.[id % width] ?? 0;
    if (value !== 0) {
      if (value !== want) return false;
      want++;
    }
    if (x > 0) {
      const before = cells[x - 1] ?? 0;
      const dr = Math.abs(Math.floor(before / width) - Math.floor(id / width));
      const dc = Math.abs((before % width) - (id % width));
      if (dr + dc !== 1) return false;
    }
  }
  return true;
}

export const sequentialPathInGrid = problem<In, Out>({
  id: 'sequential-path-in-grid',
  title: 'Sequential Path in Grid',
  source: restCredit(1086, 'Sequential Path in Grid', [
    page('TakeUForward practice page: "Sequential Path in Grid"', 'https://takeuforward.org/practice/dsa/sequential-path-in-grid'),
  ]),
  family: 'recursion',
  catalogueIds: ['t1086'],
  fields: [
    { name: 'grid', label: 'Grid', hint: 'Rows separated by ";", values in a row by spaces. 0 is a plain cell; 1 to k each appear once. At most 3 rows, 3 columns and 6 cells.' },
    { name: 'k', label: 'Highest number k', hint: 'A whole number from 1 to the number of cells. The grid must hold 1 to k exactly once each.' },
  ],
  limits: 'Up to 3 rows and 3 columns, at most 6 cells; k from 1 to the cell count. (The original allows 5 × 5; six cells keep the full search on screen.) The original accepts any valid path; Odyssey returns the lexicographically smallest one, so answers can be compared.',
  parse(raw): Parsed<In> {
    const g = parseGrid(raw['grid']);
    if (!g.ok) return g;
    const grid = g.input;
    const cellCount = grid.length * (grid[0]?.length ?? 0);
    const k = intValue(raw['k'], 'k', 1, cellCount);
    if (!k.ok) return k;
    const seen = new Set<number>();
    for (const row of grid) {
      for (const x of row) {
        if (x > k.input) return err('grid', `${S(x)} is larger than k = ${S(k.input)}.`);
        if (x !== 0 && seen.has(x)) return err('grid', `${S(x)} appears more than once.`);
        if (x !== 0) seen.add(x);
      }
    }
    if (seen.size !== k.input) return err('grid', `The grid must contain every number from 1 to ${S(k.input)} exactly once.`);
    return { ok: true, input: { grid, k: k.input } };
  },
  oracle({ grid }) {
    const width = grid[0]?.length ?? 0;
    const total = grid.length * width;
    const perm = Array.from({ length: total }, (_, i) => i);
    for (;;) {
      if (isValid(grid, perm, width)) return perm.map((id) => [Math.floor(id / width), id % width]);
      let a = total - 2;
      while (a >= 0 && (perm[a] ?? 0) > (perm[a + 1] ?? 0)) a--;
      if (a < 0) return [];
      let b = total - 1;
      while ((perm[b] ?? 0) < (perm[a] ?? 0)) b--;
      const tmp = perm[a] ?? 0;
      perm[a] = perm[b] ?? 0;
      perm[b] = tmp;
      const tail = perm.splice(a + 1).reverse();
      perm.push(...tail);
    }
  },
  format: (o) => (o.length === 0 ? '[]' : `[${o.map((p) => `[${S(p[0])}, ${S(p[1])}]`).join(', ')}]`),
  pic(v, input) {
    const { cells, tones, current } = cellText(v, input);
    return gridViz(cells, { tones, current, depsLabel: 'visit order shown as #' });
  },
  brute: {
    name: 'Every full walk, order checked at the end',
    idea: 'Backtrack over every walk that covers all cells once, from every start, trying neighbours in the order up, left, right, down. Only when a walk covers the whole grid, check that its numbered cells read 1, 2, …, k.',
    watch: ['r', 'c', 'path'],
    listing: `function solve({ grid, k }) {
  const m = grid.length;
  const n = grid[0].length;
  const seen = grid.map((row) => row.map(() => false));
  const path = [];
  const moves = [[-1, 0], [0, -1], [0, 1], [1, 0]];
  function walk(r, c) {
    seen[r][c] = true;
    path.push([r, c]);
    if (path.length === m * n) {
      const order = path.map(([a, b]) => grid[a][b]).filter((x) => x !== 0);
      let ok = order.length === k;
      for (let i = 0; i < order.length; i++) {
        if (order[i] !== i + 1) ok = false;
      }
      if (ok) return true;
    } else {
      for (const [dr, dc] of moves) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= m || nc < 0 || nc >= n) continue;
        if (seen[nr][nc]) continue;
        const done = walk(nr, nc);
        if (done) return true;
      }
    }
    seen[r][c] = false;
    path.pop();
    return false;
  }
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      const found = walk(r, c);
      if (found) return path;
    }
  }
  return [];
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows as m.', 'Bounds checks and the "all cells covered" test need it.', 'grid.length read once.', 'Reading grid.length everywhere works but is noisier.', 'Naming grid dimensions.'),
      N(3, 'Stores the number of columns as n.', 'Bounds checks and the cell count need it.', 'The length of the first row; all rows are equally long.', 'Checking each row\'s own length is only needed for ragged grids.', 'Naming grid dimensions.'),
      N(4, 'Marks every cell as not yet visited.', 'A cell may be entered only once on the walk.', 'A grid of false values with the same shape as the input.', 'Overwriting grid cells with a marker would destroy the numbers.', 'Visited marks for grid backtracking.'),
      N(5, 'Starts the walk as an empty list of cells.', 'The answer is the sequence of cells visited.', 'Each entry will be a [row, column] pair.', 'Storing only directions would need re-walking to print cells.', 'Recording a backtracking path.'),
      N(6, 'Lists the four moves in the order up, left, right, down.', 'In this order the neighbours come out sorted by (row, column), so the first full walk found is the smallest.', 'Each move is a row change and a column change.', 'Any order finds a walk; this one makes the answer unique.', 'Fixing exploration order for a canonical answer.'),
      N(7, 'Declares walk(r, c): continue the walk by stepping onto (r, c).', 'Each call extends the path by one cell and explores from there.', 'Returns true as soon as a complete valid walk is found.', 'An explicit stack would avoid recursion but hides the structure.', 'Depth-first backtracking on a grid.'),
      N(8, 'Marks (r, c) as visited.', 'Deeper steps must not come back to it.', 'Sets seen[r][c] to true.', 'Copying the seen grid per call would be much slower.', 'The "choose" step of backtracking.'),
      N(9, 'Adds (r, c) to the walk.', 'The path is the answer if this branch succeeds.', 'push appends the pair.', 'Building a new array per call would cost O(cells) each time.', 'Growing a backtracking path.'),
      N(10, 'Checks whether every cell is now on the walk.', 'Only a complete walk can be judged.', 'Compares the path length with m · n.', 'Counting unvisited cells each time would be O(cells).', 'Recognising a full-length candidate.'),
      N(11, 'Lists the numbers met on the walk, skipping plain cells.', 'These must read 1, 2, …, k in that order.', 'Maps each cell to its value and drops the zeros.', 'Checking as the walk goes is the pruning the optimal version adds.', 'Extracting the checkpoints of a route.'),
      N(12, 'Starts by assuming the order is right if every number was met.', 'A full walk meets all k numbers, but the check keeps the logic honest.', 'ok is true when the count matches k.', 'Skipping the count check is safe here but less obvious.', 'Validating a candidate in a brute-force search.'),
      N(13, 'Looks at each number met, in walk order.', 'The i-th number met must be exactly i + 1.', 'i runs over the listed numbers.', 'Comparing with a sorted copy would accept the wrong order.', 'Verifying a sequence is 1..k.'),
      N(14, 'Flags the walk as wrong if a number is out of place.', 'One misplaced number spoils the whole walk.', 'Sets ok to false when order[i] is not i + 1.', 'Returning immediately would also work; the loop is kept simple.', 'Checking order element by element.'),
      N(16, 'Reports success if the order was right.', 'The path is complete and valid, so the search can stop.', 'Returns true, leaving path and seen as they are.', 'Continuing to collect all walks would answer a different question.', 'Early exit on the first solution.'),
      N(18, 'Tries each of the four moves from (r, c).', 'The walk may continue to any unvisited neighbour.', 'Destructures each move into dr and dc.', 'Writing four separate blocks repeats code.', 'Neighbour loop in grid search.'),
      N(19, 'Works out the neighbour\'s row.', 'The move changes the row by dr.', 'Adds the row change dr to r.', 'Computing inside the bounds check would hide it from the trace.', 'Neighbour arithmetic.'),
      N(20, 'Works out the neighbour\'s column.', 'The move changes the column by dc.', 'Adds the column change dc to c.', 'Same as for the row.', 'Neighbour arithmetic.'),
      N(21, 'Skips neighbours outside the grid.', 'Reading outside the grid would crash or loop.', 'Checks all four edges at once.', 'Padding the grid with a border avoids the check but changes the data.', 'Bounds checks in grid search.'),
      N(22, 'Skips neighbours already on the walk.', 'Every cell must be visited exactly once.', 'Reads seen[nr][nc].', 'Searching the path list instead costs O(cells).', 'Avoiding revisits in backtracking.'),
      N(23, 'Steps onto the neighbour and explores from there.', 'The rest of the walk is the same problem from a new cell.', 'Calls walk(nr, nc) and stores whether it succeeded.', 'Calling it inside the if would hide the call from the trace.', 'Recursing in depth-first search.'),
      N(24, 'Stops if that branch found a complete walk.', 'The first walk found is the answer; nothing else needs exploring.', 'Returns true straight up the call chain.', 'Ignoring the result would keep searching and lose the path.', 'Propagating success in backtracking.'),
      N(27, 'Unmarks (r, c) after a dead end.', 'Other walks may still pass through this cell.', 'Sets seen[r][c] back to false.', 'Forgetting it blocks cells for other branches.', 'The "un-choose" step of backtracking.'),
      N(28, 'Removes (r, c) from the walk.', 'The path must match the cells actually marked.', 'pop drops the last pair.', 'Slicing a new array is slower.', 'Shrinking a backtracking path.'),
      N(29, 'Reports that no walk works from here.', 'The caller then tries its next neighbour.', 'Returns false to the caller.', 'Throwing would be an odd way to signal a normal failure.', 'Signalling failure in backtracking.'),
      N(31, 'Tries every row as the starting row.', 'The walk may start on any cell.', 'r runs over the rows top to bottom.', 'Starting only at cell 1 would miss walks that begin on a plain cell.', 'Trying every start in grid search.'),
      N(32, 'Tries every column as the starting column.', 'Together with r this covers each start cell in reading order.', 'c runs left to right.', 'Any order finds a walk; reading order gives the smallest.', 'Trying every start in grid search.'),
      N(33, 'Starts a walk at (r, c).', 'This start may lead to a complete valid walk.', 'Calls walk(r, c) and stores the result.', 'Calling inside the if hides the call from the trace.', 'Launching a search from one start.'),
      N(34, 'Returns the walk if this start worked.', 'path holds every cell in visiting order.', 'Returns the path array itself.', 'Copying it first is unnecessary here.', 'Returning the first solution.'),
      N(37, 'Returns an empty list when no start works.', 'The problem asks for an empty answer if no valid walk exists.', 'All starts failed, so nothing is returned.', 'Returning null would need a different output format.', 'The "no solution" result.'),
    ],
    complexity: { time: 'O(cells · 3^cells)', space: 'O(cells)', reason: 'From each start the walk branches into at most three unvisited neighbours per step; checking a full walk costs O(cells). The path, marks and call stack are O(cells).' },
  },
  optimal: {
    name: 'Backtracking that refuses out-of-order numbers',
    idea: 'Same walk, but carry the next number expected. Stepping onto a numbered cell is allowed only if it is exactly that number. Wrong walks die at the first misplaced number instead of at full length.',
    watch: ['r', 'c', 'next', 'v', 'want', 'path'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  const seen = grid.map((row) => row.map(() => false));
  const path = [];
  const moves = [[-1, 0], [0, -1], [0, 1], [1, 0]];
  function walk(r, c, next) {
    const v = grid[r][c];
    if (v !== 0 && v !== next) return false;
    seen[r][c] = true;
    path.push([r, c]);
    const want = v === 0 ? next : next + 1;
    if (path.length === m * n) return true;
    for (const [dr, dc] of moves) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= m || nc < 0 || nc >= n) continue;
      if (seen[nr][nc]) continue;
      const done = walk(nr, nc, want);
      if (done) return true;
    }
    seen[r][c] = false;
    path.pop();
    return false;
  }
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      const found = walk(r, c, 1);
      if (found) return path;
    }
  }
  return [];
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows as m.', 'Bounds checks and the "all cells covered" test need it.', 'grid.length read once.', 'Reading grid.length everywhere works but is noisier.', 'Naming grid dimensions.'),
      N(3, 'Stores the number of columns as n.', 'Bounds checks and the cell count need it.', 'The length of the first row; all rows are equally long.', 'Checking each row\'s own length is only needed for ragged grids.', 'Naming grid dimensions.'),
      N(4, 'Marks every cell as not yet visited.', 'A cell may be entered only once on the walk.', 'A grid of false values with the same shape as the input.', 'Overwriting grid cells with a marker would destroy the numbers.', 'Visited marks for grid backtracking.'),
      N(5, 'Starts the walk as an empty list of cells.', 'The answer is the sequence of cells visited.', 'Each entry will be a [row, column] pair.', 'Storing only directions would need re-walking to print cells.', 'Recording a backtracking path.'),
      N(6, 'Lists the four moves in the order up, left, right, down.', 'In this order the neighbours come out sorted by (row, column), so the first full walk found is the smallest.', 'Each move is a row change and a column change.', 'Any order finds a walk; this one makes the answer unique.', 'Fixing exploration order for a canonical answer.'),
      N(7, 'Declares walk(r, c, next): step onto (r, c) when next is the number due.', 'Carrying the expected number lets a wrong step be refused at once.', 'Returns true as soon as a full valid walk exists.', 'Checking the order only at the end is the brute force above.', 'Backtracking with a constraint carried in the state.'),
      N(8, 'Reads the value of the cell being entered.', 'Whether the step is legal depends on it.', 'grid[r][c]: 0 for a plain cell, else its number.', 'Reading it twice in the next lines would work but is noisier.', 'Inspecting a cell before committing to it.'),
      N(9, 'Refuses a numbered cell that is not the number due.', 'Meeting it now would break the order 1, 2, …, k, so no walk through here can work.', 'Returns false before marking anything, so nothing needs undoing.', 'Letting the walk continue and failing at the end costs far more.', 'Pruning a search at the first violation.'),
      N(10, 'Marks (r, c) as visited.', 'Deeper steps must not come back to it.', 'Sets seen[r][c] to true.', 'Copying the seen grid per call would be much slower.', 'The "choose" step of backtracking.'),
      N(11, 'Adds (r, c) to the walk.', 'The path is the answer if this branch succeeds.', 'push appends the pair.', 'Building a new array per call would cost O(cells) each time.', 'Growing a backtracking path.'),
      N(12, 'Works out which number is due after this cell.', 'A plain cell leaves the due number unchanged; a numbered one moves it on.', 'next stays for 0, otherwise next + 1.', 'A shared counter would need undoing on backtrack; passing it down does not.', 'Passing state down instead of undoing it.'),
      N(13, 'Succeeds once every cell is on the walk.', 'Every number was accepted only when due, so a full walk is in order.', 'Compares the path length with m · n.', 'Re-checking the order here is unnecessary thanks to the pruning.', 'Recognising a complete solution.'),
      N(14, 'Tries each of the four moves from (r, c).', 'The walk may continue to any unvisited neighbour.', 'Destructures each move into dr and dc.', 'Writing four separate blocks repeats code.', 'Neighbour loop in grid search.'),
      N(15, 'Works out the neighbour\'s row.', 'The move changes the row by dr.', 'Adds the row change dr to r.', 'Computing inside the bounds check would hide it from the trace.', 'Neighbour arithmetic.'),
      N(16, 'Works out the neighbour\'s column.', 'The move changes the column by dc.', 'Adds the column change dc to c.', 'Same as for the row.', 'Neighbour arithmetic.'),
      N(17, 'Skips neighbours outside the grid.', 'Reading outside the grid would crash or loop.', 'Checks all four edges at once.', 'Padding the grid with a border avoids the check but changes the data.', 'Bounds checks in grid search.'),
      N(18, 'Skips neighbours already on the walk.', 'Every cell must be visited exactly once.', 'Reads seen[nr][nc].', 'Searching the path list instead costs O(cells).', 'Avoiding revisits in backtracking.'),
      N(19, 'Steps onto the neighbour with the updated due number.', 'The rest of the walk is the same problem from a new cell.', 'Calls walk(nr, nc, want) and stores whether it succeeded.', 'Calling it inside the if would hide the call from the trace.', 'Recursing in depth-first search.'),
      N(20, 'Stops if that branch found a complete walk.', 'The first walk found is the answer; nothing else needs exploring.', 'Returns true straight up the call chain.', 'Ignoring the result would keep searching and lose the path.', 'Propagating success in backtracking.'),
      N(22, 'Unmarks (r, c) after a dead end.', 'Other walks may still pass through this cell.', 'Sets seen[r][c] back to false.', 'Forgetting it blocks cells for other branches.', 'The "un-choose" step of backtracking.'),
      N(23, 'Removes (r, c) from the walk.', 'The path must match the cells actually marked.', 'pop drops the last pair.', 'Slicing a new array is slower.', 'Shrinking a backtracking path.'),
      N(24, 'Reports that no walk works from here.', 'The caller then tries its next neighbour.', 'Returns false to the caller.', 'Throwing would be an odd way to signal a normal failure.', 'Signalling failure in backtracking.'),
      N(26, 'Tries every row as the starting row.', 'The walk may start on any cell, plain or numbered 1.', 'r runs over the rows top to bottom.', 'Starting only at cell 1 would miss walks that begin on a plain cell.', 'Trying every start in grid search.'),
      N(27, 'Tries every column as the starting column.', 'Together with r this covers each start cell in reading order.', 'c runs left to right.', 'Any order finds a walk; reading order gives the smallest.', 'Trying every start in grid search.'),
      N(28, 'Starts a walk at (r, c) expecting number 1 first.', 'No number has been met yet, so 1 is due.', 'Calls walk(r, c, 1) and stores the result.', 'A start on a numbered cell other than 1 is refused at once inside walk.', 'Launching a search from one start.'),
      N(29, 'Returns the walk if this start worked.', 'path holds every cell in visiting order.', 'Returns the path array itself.', 'Copying it first is unnecessary here.', 'Returning the first solution.'),
      N(32, 'Returns an empty list when no start works.', 'The problem asks for an empty answer if no valid walk exists.', 'All starts failed, so nothing is returned.', 'Returning null would need a different output format.', 'The "no solution" result.'),
    ],
    complexity: { time: 'O(cells · 3^cells)', space: 'O(cells)', reason: 'In the worst case (k small) the pruning rarely fires and every walk is still explored; in practice misplaced numbers cut branches early. Path, marks and stack are O(cells).' },
  },
  teaching: {
    statement: 'A small grid holds the numbers 1 to k once each, and 0 in every other cell. Find a walk that starts on any cell, moves up, down, left or right one cell at a time, visits every cell exactly once, and meets the numbered cells in the order 1, 2, …, k. Return the walk as a list of [row, column] pairs, or an empty list if no such walk exists. When several walks work, Odyssey returns the one that is smallest when compared pair by pair.',
    inputFormat: 'grid: rows of whole numbers (0 for a plain cell, 1..k for checkpoints). k: the highest number in the grid.',
    outputFormat: 'A list of [row, column] pairs in visiting order, covering every cell; or [] when impossible.',
    intuition: 'This is a Hamiltonian path on a grid with checkpoints. Backtracking explores walks cell by cell; carrying "the next number due" lets a walk be dropped the moment it steps on a number too early.',
    bruteForce: 'Explore every full walk from every start and test the number order only at full length.',
    optimal: 'The same backtracking, pruned: a numbered cell can be entered only when it is the number due. Worst case is still exponential (the problem is a Hamiltonian path search), but tiny grids make that fine.',
    edgeCases: ['A 1 × 1 grid holding 1 → the walk is just [0, 0].', 'A single row or column → only walks from one end to the other can cover it.', 'Number 1 in the middle of a row with 2 at one end and 3 at the other → no valid walk: [].', 'Every cell numbered (k = cells) → the walk is forced to follow 1, 2, … exactly.'],
    mistakes: ['Starting only from the cell holding 1 — the walk may start on a plain cell and reach 1 later.', 'Forgetting to undo the visited mark and the path on a dead end.', 'Calling the recursion inside a condition and then losing track of the path.'],
    hints: ['What is the only number you are allowed to step on next?', 'If a walk steps on 3 before 2, can any continuation fix that?'],
    interview: 'Name it as a Hamiltonian path with ordering constraints: exponential in general, fine for 5 × 5. Show the order-checking prune, and mention parity or connectivity checks as extra pruning for bigger grids.',
  },
  examples: [
    { name: 'Checkpoints force a snake', raw: { grid: '1 0 0; 0 3 2', k: '3' }, why: 'Several starts and turns die before the walk finds a route meeting 1, 2, 3 in order.' },
    { name: 'One cell', raw: { grid: '1', k: '1' }, why: 'The smallest grid: the walk is that single cell.' },
    { name: 'No valid walk', raw: { grid: '2 1 3', k: '3' }, why: 'A row must be walked end to end, and neither direction meets 1 before 2 and 3: the answer is [].' },
    { name: 'A column with plain cells', raw: { grid: '0; 1; 0', k: '1' }, why: 'Only end-to-end walks cover a column; the top start already works.' },
  ],
  generate(rand) {
    const small: ReadonlyArray<readonly [number, number]> = [[1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 2], [2, 2]];
    const big: ReadonlyArray<readonly [number, number]> = [[2, 3], [3, 2]];
    const shapes = rand() < 0.15 ? big : small;
    const [rows, cols] = shapes[randInt(rand, 0, shapes.length - 1)] ?? [1, 1];
    const total = rows * cols;
    const k = randInt(rand, 1, total);
    const ids = Array.from({ length: total }, (_, i) => i);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const tmp = ids[i] ?? 0;
      ids[i] = ids[j] ?? 0;
      ids[j] = tmp;
    }
    const flat = new Array<number>(total).fill(0);
    for (let x = 0; x < k; x++) flat[ids[x] ?? 0] = x + 1;
    const lines: string[] = [];
    for (let r = 0; r < rows; r++) lines.push(flat.slice(r * cols, r * cols + cols).join(' '));
    return { grid: lines.join('; '), k: S(k) };
  },
});
