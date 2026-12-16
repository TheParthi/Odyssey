import type { Parsed } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly matrix: number[][];
}

const MAXR = 3;
const MAXC = 3;
const TOP = 2147483647;

const header = solveNote(
  'returns the length of the longest path through the grid that moves up, down, left or right to a strictly larger value at every step',
  'matrix',
  'A plain function with an inner recursive helper; the grid is only read.',
  'Height maps and dependency grids: the longest strictly uphill walk, the deepest chain of prerequisites.',
);

function parseMatrix(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('matrix', 'Enter the grid: one row per line (or rows separated by ;), whole numbers separated by spaces or commas.');
  if (lines.length > MAXR) return err('matrix', `The grid has ${S(lines.length)} rows; the limit is ${S(MAXR)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^\d+$/.test(p) || Number(p) > TOP);
    if (bad !== undefined) return err('matrix', `Row ${S(i + 1)}: "${bad}" is not a whole number from 0 to ${S(TOP)}.`);
    if (parts.length > MAXC) return err('matrix', `Row ${S(i + 1)} has ${S(parts.length)} numbers; the limit is ${S(MAXC)}.`);
    if (i > 0 && parts.length !== rows[0]?.length) return err('matrix', `Row ${S(i + 1)} has ${S(parts.length)} numbers; row 1 has ${S(rows[0]?.length ?? 0)}. Every row must be the same width.`);
    rows.push(parts.map(Number));
  }
  return { ok: true, input: rows };
}

export const longestIncreasingPathInAMatrix = problem<In, number>({
  id: 'longest-increasing-path-in-a-matrix',
  title: 'Longest Increasing Path in a Matrix',
  source: restCredit(108, 'Longest Increasing Path in a Matrix', [
    page('TakeUForward practice page: "Longest Increasing Path in a Matrix"', 'https://takeuforward.org/practice/dsa/longest-increasing-path-in-a-matrix'),
    doocs(329, 'Longest Increasing Path in a Matrix'),
    page('GeeksforGeeks Practice: "Longest Increasing Path in a Matrix"', 'https://www.geeksforgeeks.org/problems/longest-increasing-path-in-a-matrix/1', 'related'),
    leetcode('longest-increasing-path-in-a-matrix', 329, 'Longest Increasing Path in a Matrix'),
  ]),
  family: 'dp',
  catalogueIds: ['t0108'],
  fields: [{ name: 'matrix', label: 'Grid', hint: `1 to ${S(MAXR)} rows, one per line (or separated by ;). Each row has the same 1 to ${S(MAXC)} whole numbers from 0 to ${S(TOP)}.` }],
  limits: `1–${S(MAXR)} rows and 1–${S(MAXC)} columns, values 0 to 2^31 - 1. (The original allows 200 × 200; a small grid keeps the plain search, which re-walks every path, within the step budget.)`,
  parse(raw): Parsed<In> {
    const m = parseMatrix(raw['matrix']);
    if (!m.ok) return m;
    return { ok: true, input: { matrix: m.input } };
  },
  oracle({ matrix }) {
    const cells = matrix.flatMap((row, r) => row.map((v, c) => ({ r, c, v })));
    cells.sort((a, b) => b.v - a.v);
    const len = matrix.map((row) => row.map(() => 1));
    for (const { r, c, v } of cells) {
      for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
        const w = matrix[r + dr]?.[c + dc];
        if (w !== undefined && w > v) {
          const here = len[r] ?? [];
          here[c] = Math.max(here[c] ?? 1, 1 + (len[r + dr]?.[c + dc] ?? 0));
        }
      }
    }
    return Math.max(...len.flat());
  },
  format: (o) => S(o),
  pic(v, input) {
    const memo = Array.isArray(v['memo']) ? (v['memo'] as number[][]) : null;
    const cells = input.matrix.map((row, r) => row.map((x, c) => (memo !== null && (memo[r]?.[c] ?? 0) > 0 ? `${S(x)} (${S(memo[r]?.[c] ?? 0)})` : S(x))));
    const tones = input.matrix.map((row, r) => row.map((_, c) => (memo !== null && (memo[r]?.[c] ?? 0) > 0 ? ('done' as const) : ('plain' as const))));
    const r = v['r'];
    const c = v['c'];
    const current: [number, number] | null = typeof r === 'number' && typeof c === 'number' ? [r, c] : null;
    const nr = v['nr'];
    const nc = v['nc'];
    const deps: [number, number][] = typeof nr === 'number' && typeof nc === 'number' && nr >= 0 && nc >= 0 && nr < input.matrix.length && nc < (input.matrix[0]?.length ?? 0) ? [[nr, nc]] : [];
    return gridViz(cells, { tones, current, deps, depsLabel: 'neighbour being tried' });
  },
  brute: {
    name: 'Walk every uphill path from every cell',
    idea: 'From each cell, try all four neighbours; whenever a neighbour is larger, walk on from it recursively and keep the longest result. Nothing is remembered, so a cell reachable along many paths is explored again each time — exponential in the worst case.',
    watch: ['r', 'c', 'k', 'nr', 'nc', 'longest', 'i', 'j', 'best'],
    listing: `function solve({ matrix }) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const moves = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function walk(r, c) {
    let longest = 1;
    let k = 0;
    let nr = 0;
    let nc = 0;
    for (k = 0; k < 4; k++) {
      nr = r + moves[k][0];
      nc = c + moves[k][1];
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && matrix[nr][nc] > matrix[r][c]) {
        longest = Math.max(longest, 1 + walk(nr, nc));
      }
    }
    return longest;
  }
  let best = 0;
  let i = 0;
  let j = 0;
  for (i = 0; i < rows; i++) {
    for (j = 0; j < cols; j++) {
      best = Math.max(best, walk(i, j));
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Counts the rows.', 'Every neighbour must stay inside the grid.', 'rows = matrix.length.', 'Reading matrix.length in each check works but is noisier.', 'Grid searches that check bounds.'),
      N(3, 'Counts the columns.', 'All rows have the same width, so row 0 gives it.', 'cols = matrix[0].length.', 'Checking matrix[nr] !== undefined also catches the edges.', 'Grid searches that check bounds.'),
      N(4, 'Lists the four moves: down, up, right, left.', 'Paths may only move to side neighbours, never diagonally.', 'Each pair is a row change and a column change.', 'Four copied blocks of code would do the same with more lines.', 'Any four-direction grid walk.'),
      N(5, 'Defines walk(r, c): the longest uphill path starting at cell (r, c).', 'The answer is the best walk over all starting cells.', 'A recursive inner function that reads the grid.', 'A stack-based loop is possible but harder to follow.', 'Depth-first search over a grid.'),
      N(6, 'Starts with a path of length 1, the cell itself.', 'A cell with no larger neighbour is a path of one cell.', 'longest begins at 1 for this cell alone.', 'Starting at 0 and adding 1 at the end is the same.', 'Base value of a longest-path search.'),
      N(7, 'Declares k, the index of the move being tried.', 'Declared before the loop so the trace can show it.', 'k goes from 0 to 3.', 'for (const [dr, dc] of moves) hides the index.', 'Listings that watch a loop variable.'),
      N(8, 'Declares nr, the neighbour\'s row.', 'Declared before the loop to keep steps cheap and visible.', 'Set from r and the move.', 'A const inside the loop would be out of view between passes.', 'Grid neighbour bookkeeping.'),
      N(9, 'Declares nc, the neighbour\'s column.', 'Pairs with nr to name one neighbour.', 'Set from c and the move.', 'A const inside the loop would be out of view between passes.', 'Grid neighbour bookkeeping.'),
      N(10, 'Tries each of the four moves.', 'The path may continue in any direction that goes uphill.', 'k runs over 0, 1, 2, 3.', 'Unrolling the four moves gives four copies of the same code.', 'Visiting the neighbours of a grid cell.'),
      N(11, 'Computes the neighbour\'s row.', 'The move\'s row change is added to r.', 'nr = r + moves[k][0].', 'Separate dr/dc arrays work the same.', 'Stepping to a neighbour.'),
      N(12, 'Computes the neighbour\'s column.', 'The move\'s column change is added to c.', 'nc = c + moves[k][1].', 'Separate dr/dc arrays work the same.', 'Stepping to a neighbour.'),
      N(13, 'Checks the neighbour is inside the grid and strictly larger.', 'Only a strictly larger value continues an increasing path.', 'Bounds are checked first so matrix[nr] is never read off the grid.', 'Using >= would allow flat steps and endless loops.', 'Filtering moves in a grid search.'),
      N(14, 'Keeps the longer of the current best and going through the neighbour.', 'Going there gives 1 + the longest path from the neighbour.', 'Recursion computes walk(nr, nc) from scratch every time.', 'Storing walk results is exactly the memo fix.', 'Combining child results in a DFS.'),
      N(17, 'Returns the longest path from (r, c).', 'All four moves have been tried.', 'longest is at least 1.', 'Returning the path itself would need it tracked.', 'Returning a DFS result.'),
      N(19, 'Starts the overall best at 0.', 'Any cell gives at least 1, so this is replaced at once.', 'best begins at 0 before any cell is tried.', 'Starting at 1 is also correct because the grid is never empty.', 'Running maximum.'),
      N(20, 'Declares i, the starting row.', 'Declared before the loop so the trace shows it.', 'let i = 0, reused by the loop.', 'Reusing r would clash with walk\'s parameter.', 'Listings that watch loop variables.'),
      N(21, 'Declares j, the starting column.', 'Declared before the loop so the trace shows it.', 'let j = 0, reused by the loop.', 'Reusing c would clash with walk\'s parameter.', 'Listings that watch loop variables.'),
      N(22, 'Tries every row as a start.', 'The longest path may start anywhere.', 'i runs over the rows.', 'Starting only from local minima also works but needs a check.', 'Outer loop over grid cells.'),
      N(23, 'Tries every column as a start.', 'Together with i this visits every cell.', 'j runs over the columns.', 'A flat index r * cols + c works too.', 'Inner loop over grid cells.'),
      N(24, 'Keeps the longest path from any start so far.', 'walk(i, j) is the best path starting at this cell.', 'Math.max with the running best.', 'Collecting all results then taking max costs memory.', 'Running maximum over starts.'),
      N(27, 'Returns the longest increasing path.', 'Every cell has been a start.', 'best is at least 1.', 'Returning the path cells would need extra tracking.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(4^(m·n))', space: 'O(m·n)', reason: 'Without memory a cell is re-explored along every path that reaches it, which grows exponentially; the recursion stack is at most m·n deep.' },
  },
  optimal: {
    name: 'Depth-first search with a memo per cell',
    idea: 'The longest uphill path from a cell never depends on how we got there, because a strictly increasing path can never come back. So compute walk(r, c) once, store it in memo, and reuse it. Every cell is solved once and looks at four neighbours.',
    watch: ['memo', 'r', 'c', 'k', 'nr', 'nc', 'longest', 'i', 'j', 'best'],
    listing: `function solve({ matrix }) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const moves = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const memo = matrix.map((row) => row.map(() => 0));
  function walk(r, c) {
    if (memo[r][c] !== 0) {
      return memo[r][c];
    }
    let longest = 1;
    let k = 0;
    let nr = 0;
    let nc = 0;
    for (k = 0; k < 4; k++) {
      nr = r + moves[k][0];
      nc = c + moves[k][1];
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && matrix[nr][nc] > matrix[r][c]) {
        longest = Math.max(longest, 1 + walk(nr, nc));
      }
    }
    memo[r][c] = longest;
    return longest;
  }
  let best = 0;
  let i = 0;
  let j = 0;
  for (i = 0; i < rows; i++) {
    for (j = 0; j < cols; j++) {
      best = Math.max(best, walk(i, j));
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Counts the rows.', 'Neighbours must stay inside the grid.', 'rows = matrix.length.', 'Reading matrix.length in each check is noisier.', 'Grid searches with bounds checks.'),
      N(3, 'Counts the columns.', 'Rows all have the same width.', 'cols = matrix[0].length.', 'Optional chaining on matrix[nr] would also catch the edges.', 'Grid searches with bounds checks.'),
      N(4, 'Lists the four side moves.', 'Paths move up, down, left or right only.', 'Each pair is a row change and a column change.', 'Four copied blocks would do the same with more lines.', 'Any four-direction grid walk.'),
      N(5, 'Makes a memo grid of zeros, one per cell.', '0 means "not computed yet"; real answers are at least 1.', 'map builds a fresh row for every row of the matrix.', 'new Array(rows).fill(new Array(cols)) would share one row between all rows.', 'Top-down DP over a grid.'),
      N(6, 'Defines walk(r, c), the longest uphill path from (r, c).', 'Its value is fixed for each cell, so it can be cached.', 'A recursive inner function sharing memo.', 'Kahn-style peeling by out-degree gives the same answer bottom up.', 'Memoised DFS on a DAG.'),
      N(7, 'Checks whether this cell is already solved.', 'Many paths reach the same cell; each needs the same answer.', 'Any non-zero memo entry is a finished answer.', 'Without it this is the exponential brute force.', 'Cache lookup in memoisation.'),
      N(8, 'Returns the stored length.', 'Recomputing it would give the same number at full cost.', 'Reads memo[r][c].', 'Skipping the memo returns the same value, slowly.', 'A cache hit in memoised search.'),
      N(10, 'Starts the path at length 1, the cell alone.', 'A cell with no larger neighbour ends every path.', 'longest begins at 1 for this cell alone.', 'Starting at 0 then adding 1 at the end is the same.', 'Base value of a longest-path DP.'),
      N(11, 'Declares k, the move being tried.', 'Declared before the loop so the trace shows it.', 'k runs over 0 to 3.', 'for...of over moves hides the index.', 'Listings that watch a loop variable.'),
      N(12, 'Declares nr, the neighbour\'s row.', 'Declared early so each step can show it.', 'Set from r plus the move.', 'A const inside the loop hides it between passes.', 'Grid neighbour bookkeeping.'),
      N(13, 'Declares nc, the neighbour\'s column.', 'Pairs with nr to name the neighbour.', 'Set from c plus the move.', 'A const inside the loop hides it between passes.', 'Grid neighbour bookkeeping.'),
      N(14, 'Tries each of the four moves.', 'The path may continue in any uphill direction.', 'k runs over 0, 1, 2, 3.', 'Unrolling the moves gives four copies of the same code.', 'Visiting grid neighbours.'),
      N(15, 'Computes the neighbour\'s row.', 'Adds the move\'s row change to r.', 'nr = r + moves[k][0].', 'Separate dr/dc arrays work the same.', 'Stepping to a neighbour.'),
      N(16, 'Computes the neighbour\'s column.', 'Adds the move\'s column change to c.', 'nc = c + moves[k][1].', 'Separate dr/dc arrays work the same.', 'Stepping to a neighbour.'),
      N(17, 'Checks the neighbour is on the grid and strictly larger.', 'Strictly larger means the path cannot loop, so the memo is safe.', 'Bounds first, so matrix[nr] is never read off the grid.', 'Using >= would allow cycles between equal cells.', 'Filtering moves in a grid DFS.'),
      N(18, 'Keeps the longer of the current best and going through the neighbour.', 'Through the neighbour the path is 1 + walk(nr, nc).', 'walk(nr, nc) is computed once and then read from memo.', 'Pushing the neighbour on an explicit stack also works.', 'Combining child results in a DFS.'),
      N(21, 'Stores the answer for this cell.', 'Every later visit will reuse it.', 'memo[r][c] = longest, at least 1.', 'Storing before exploring would save a wrong 1.', 'Filling the cache after the work is done.'),
      N(22, 'Returns the longest path from this cell.', 'The caller adds 1 for its own step.', 'Returns longest.', 'Returning memo[r][c] is the same number.', 'Returning a DFS result.'),
      N(24, 'Starts the overall best at 0.', 'Every cell gives at least 1, so it is replaced at once.', 'best begins at 0 before any cell is tried.', 'Starting at 1 is also right because the grid is never empty.', 'Running maximum.'),
      N(25, 'Declares i, the starting row.', 'Declared before the loop so the trace shows it.', 'let i = 0, reused by the loop.', 'Reusing r would clash with walk\'s parameter.', 'Listings that watch loop variables.'),
      N(26, 'Declares j, the starting column.', 'Declared before the loop so the trace shows it.', 'let j = 0, reused by the loop.', 'Reusing c would clash with walk\'s parameter.', 'Listings that watch loop variables.'),
      N(27, 'Tries every row as a start.', 'The longest path may start anywhere.', 'i runs over the rows.', 'Starting only from cells with no smaller neighbour also works.', 'Outer loop over grid cells.'),
      N(28, 'Tries every column as a start.', 'With i this visits every cell once.', 'j runs over the columns.', 'A flat index works too.', 'Inner loop over grid cells.'),
      N(29, 'Keeps the longest path from any start.', 'Cells already solved answer instantly from memo.', 'Math.max with the running best.', 'Taking the max over memo at the end is the same.', 'Running maximum over starts.'),
      N(32, 'Returns the longest increasing path.', 'Every cell has been solved exactly once.', 'best is at least 1.', 'Returning memo itself would answer "from each cell".', 'The end of a memoised DFS.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'Each cell is solved once and checks four neighbours; memo holds one number per cell and the recursion stack is at most m·n deep.' },
  },
  teaching: {
    statement: 'You are given a grid of non-negative whole numbers. A path moves from a cell to the cell directly above, below, left or right of it (never diagonally, never off the grid), and each step must go to a strictly larger number. Return the number of cells on the longest such path.',
    inputFormat: 'matrix: a rectangular grid of whole numbers from 0 to 2^31 - 1, one row per line.',
    outputFormat: 'One number: how many cells the longest strictly increasing path visits (at least 1).',
    intuition: 'Because every step goes strictly uphill, a path can never return to a cell, so the moves form a DAG. The longest path from a cell is 1 plus the longest path from its best larger neighbour, which is the same no matter how we arrived: cache it.',
    bruteForce: 'Start a DFS from every cell and explore every uphill path without remembering anything: exponential in the worst case.',
    optimal: 'DFS with a memo: each cell computes its longest path once from its four neighbours: O(m·n) time and space. Sorting cells by value or peeling the DAG by out-degree gives the same bound bottom up.',
    edgeCases: ['A single cell → 1.', 'All values equal → no step is allowed, so 1.', 'Values up to 2^31 - 1 are only compared, never added, so nothing overflows.', 'The best path may snake around corners rather than run straight.'],
    mistakes: ['Allowing equal neighbours (>=), which creates cycles and breaks the memo.', 'Using a "visited" set as in ordinary DFS; it is not needed because strict increase already prevents revisits, and it wrongly blocks reuse.', 'Building the memo with fill of one shared row array.'],
    hints: ['Can an increasing path ever visit the same cell twice?', 'Does the longest path starting at a cell depend on the path that led you there?'],
    interview: 'Point out the DAG (strict increase), give the memoised DFS, and mention the topological (out-degree peeling) alternative for when recursion depth is a concern on a 200 × 200 grid.',
  },
  examples: [
    { name: 'Snake around a corner', raw: { matrix: '2 3 4; 1 8 5; 0 7 6' }, why: 'The longest path 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 spirals inward around corners: 9 cells.' },
    { name: 'One cell', raw: { matrix: '6' }, why: 'The smallest grid: the answer is 1.' },
    { name: 'All equal', raw: { matrix: '4 4; 4 4' }, why: 'No step is strictly uphill, so every path is one cell.' },
    { name: 'Huge values', raw: { matrix: '2147483647 2147483646; 0 1' }, why: 'Values at the 32-bit limit are only compared: 0 → 1 → 2147483646 → 2147483647, length 4.' },
    { name: 'Many routes to one peak', raw: { matrix: '1 2 3; 2 3 4; 3 4 5' }, why: 'Several routes reach the same cells, which the memo answers once: the length is 5.' },
  ],
  generate(rand) {
    const r = randInt(rand, 1, MAXR);
    const c = randInt(rand, 1, MAXC);
    const big = rand() < 0.15;
    const hi = rand() < 0.5 ? 4 : 12;
    const rows = Array.from({ length: r }, () => Array.from({ length: c }, () => (big ? TOP - randInt(rand, 0, hi) : randInt(rand, 0, hi))).join(' '));
    return { matrix: rows.join('; ') };
  },
});
