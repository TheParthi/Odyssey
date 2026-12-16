import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly grid: string[];
}

const MAX = 5;

const header = solveNote(
  'returns how many right/down routes lead from the top-left cell to the bottom-right cell without stepping on a trap, modulo 1,000,000,007',
  'n (the side of the square) and grid (one string per row, "." free and "*" a trap)',
  'A plain function is enough; the recursive helper only needs the cell it stands on.',
  'Counting routes through a city grid with closed blocks, or through any layered map with one-way moves.',
);

function picture(v: Vars, input: In): Viz {
  const dp = Array.isArray(v['dp']) ? (v['dp'] as number[][]) : null;
  const r = typeof v['r'] === 'number' ? v['r'] : -1;
  const c = typeof v['c'] === 'number' ? v['c'] : -1;
  const inside = r >= 0 && c >= 0 && r < input.n && c < input.n;
  const done = (i: number, j: number): boolean => dp !== null && (i < r || (i === r && j <= c));
  const cells = input.grid.map((row, i) => [...row].map((ch, j) => (ch === '*' ? '*' : dp === null ? '.' : done(i, j) ? S(dp[i]?.[j] ?? 0) : '')));
  const tones = input.grid.map((row, i) => [...row].map((ch, j) => (ch === '*' ? ('off' as const) : done(i, j) ? ('done' as const) : ('plain' as const))));
  const deps: Array<readonly [number, number]> = [];
  if (dp !== null && inside) {
    if (r > 0) deps.push([r - 1, c]);
    if (c > 0) deps.push([r, c - 1]);
  }
  return gridViz(cells, { tones, current: inside ? [r, c] : null, deps, depsLabel: dp !== null ? 'cells whose counts are added (above and left)' : 'read to compute it' });
}

export const gridPaths = problem<In, number>({
  id: 'grid-paths',
  title: 'Grid Paths',
  source: restCredit(1118, 'Grid Paths', [tufPage('grid-paths-', 'Grid Paths')]),
  family: 'dp',
  catalogueIds: ['t1118'],
  fields: [
    { name: 'n', label: 'Side n', hint: `A whole number from 1 to ${String(MAX)}: the grid is n × n.` },
    { name: 'grid', label: 'Grid', hint: 'Exactly n rows of n characters: "." is a free cell, "*" is a trap.', multiline: true },
  ],
  limits: `n from 1 to ${String(MAX)}. (The original allows n up to 1000, which is why the count is taken modulo 10^9 + 7; a 5 × 5 grid keeps every cell of the table visible and the plain recursion inside the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX);
    if (!n.ok) return n;
    const lines = (raw['grid'] ?? '').split('\n').map((l) => l.replace(/\s+/g, '')).filter((l) => l.length > 0);
    if (lines.length === 0) return err('grid', 'Enter the grid, one row per line, using . and *.');
    if (lines.length !== n.input) return err('grid', `n is ${S(n.input)}, so the grid needs ${S(n.input)} rows; ${S(lines.length)} given.`);
    for (const [i, l] of lines.entries()) {
      if (l.length !== n.input) return err('grid', `Row ${S(i + 1)} has ${S(l.length)} characters; every row needs exactly ${S(n.input)}.`);
      if (!/^[.*]+$/.test(l)) return err('grid', `Row ${S(i + 1)} ("${l}") may only use "." and "*".`);
    }
    return { ok: true, input: { n: n.input, grid: lines } };
  },
  oracle({ n, grid }) {
    const moves = 2 * n - 2;
    let count = 0;
    for (let mask = 0; mask < 1 << moves; mask++) {
      let downs = 0;
      for (let b = 0; b < moves; b++) if ((mask >> b) & 1) downs++;
      if (downs !== n - 1) continue;
      let r = 0;
      let c = 0;
      let ok = grid[0]?.[0] === '.';
      for (let b = 0; b < moves && ok; b++) {
        if ((mask >> b) & 1) r++;
        else c++;
        ok = grid[r]?.[c] === '.';
      }
      if (ok) count++;
    }
    return count % 1000000007;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Count every route by recursion',
    idea: 'From a cell, a route either goes down or goes right next, so the routes from here are the routes from the cell below plus the routes from the cell to the right. Plain recursion walks every route separately, so the work grows with the number of routes.',
    watch: ['r', 'c'],
    listing: `function solve({ n, grid }) {
  function paths(r, c) {
    if (r >= n || c >= n) return 0;
    if (grid[r][c] === '*') return 0;
    if (r === n - 1 && c === n - 1) return 1;
    return (paths(r + 1, c) + paths(r, c + 1)) % 1000000007;
  }
  return paths(0, 0);
}`,
    notes: [
      header,
      N(2, 'Defines paths(r, c): the number of routes from cell (r, c) to the bottom-right corner.', 'The count from a cell splits cleanly into the counts from its two possible next cells.', 'It calls itself on the cell below and the cell to the right.', 'A table filled row by row (the optimal approach) avoids walking each route separately.', 'Writing a route-counting recurrence directly.'),
      N(3, 'A step off the bottom or right edge leads nowhere: 0 routes.', 'Moves only go down or right, so a cell outside the grid can never reach the corner.', 'Checks both coordinates against n before reading the grid.', 'Checking before each call instead of at the start moves the same test into two places.', 'The out-of-bounds base case of a grid recursion.'),
      N(4, 'A trap cell blocks every route through it: 0 routes.', 'Routes may not pass through a "*" cell, including the start and the corner.', 'Reads the character at row r, column c.', 'Marking traps in a separate boolean grid gives the same test.', 'The blocked-cell base case.'),
      N(5, 'Standing on the corner itself counts as one finished route.', 'Every route that reaches the corner ends here and is counted once.', 'Returns 1 when both coordinates are n - 1.', 'Returning 0 here would make every count 0.', 'The goal base case of a counting recursion.'),
      N(6, 'Adds the routes going down and the routes going right.', 'The two first moves lead to different routes, so their counts simply add.', 'Two recursive calls, summed and kept below 1,000,000,007.', 'Remembering each cell\'s count in a table would stop the repeated calls.', 'Sum rule for counting, with a modulus.'),
      N(8, 'Counts the routes from the top-left cell and returns that.', 'The question is about routes from (0, 0).', 'Calls paths(0, 0) once.', 'Counting backwards from the corner is the same recursion mirrored.', 'Launching a top-down recursion from the start.'),
    ],
    complexity: { time: 'O(2^(2n))', space: 'O(n)', reason: 'Without memory each route is walked on its own, and an open n × n grid has about 4^n / √n routes; the recursion is at most 2n - 1 calls deep.' },
  },
  optimal: {
    name: 'Fill a table of route counts row by row',
    idea: 'dp[r][c] is the number of routes from the start to (r, c). The last move into a free cell came from above or from the left, so dp[r][c] = dp[r - 1][c] + dp[r][c - 1], and a trap holds 0. Row-by-row order makes both neighbours ready first.',
    watch: ['r', 'c', 'up', 'left', 'dp'],
    listing: `function solve({ n, grid }) {
  const MOD = 1000000007;
  const dp = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === '*') {
        dp[r][c] = 0;
      } else if (r === 0 && c === 0) {
        dp[r][c] = 1;
      } else {
        const up = r > 0 ? dp[r - 1][c] : 0;
        const left = c > 0 ? dp[r][c - 1] : 0;
        dp[r][c] = (up + left) % MOD;
      }
    }
  }
  return dp[n - 1][n - 1];
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Route counts grow very fast, so the problem asks for them modulo this prime.', 'A constant used in every addition.', 'Writing the number inline is easy to mistype.', 'Any counting problem with a large answer.'),
      N(3, 'Builds an n × n table of zeros.', 'Each cell will hold the number of routes that reach it.', 'Array.from makes n separate rows, each a fresh array of n zeros.', 'Array(n).fill(new Array(n)) would share one row object between all rows, a classic bug.', 'Allocating a 2D DP table.'),
      N(4, 'Visits the rows from top to bottom.', 'A cell needs the cell above it, which lies in an earlier row.', 'r runs from 0 to n - 1.', 'Keeping only the previous row would cut memory to O(n).', 'Row-major order for a grid DP.'),
      N(5, 'Visits the cells of the row from left to right.', 'A cell needs the cell to its left, which comes earlier in the row.', 'c runs from 0 to n - 1.', 'Going right to left would read the left neighbour before it is filled.', 'Column order inside a grid DP.'),
      N(6, 'Checks whether this cell is a trap.', 'No route may stand on a trap, so its count must be 0.', 'Compares the character with "*".', 'Skipping the cell with continue works because the table starts at 0.', 'Blocking cells in a grid DP.'),
      N(7, 'Sets the trap cell\'s count to 0.', 'Cells after it then add nothing from here.', 'A plain assignment (the table already held 0; this makes the rule visible).', 'Leaving it out gives the same table, but hides the rule.', 'Writing a blocked DP cell.'),
      N(8, 'Checks whether this is the free start cell.', 'The start has no cell above or to its left, yet one route begins here.', 'Both coordinates are 0.', 'Seeding dp[0][0] before the loops is the other common way.', 'The base case of a grid-path DP.'),
      N(9, 'Gives the start cell exactly one route: the empty route.', 'Every other count is built from this 1.', 'A plain assignment.', 'Seeding it with 0 would make every count 0.', 'Seeding a counting DP.'),
      N(11, 'Reads the count of the cell above, or 0 on the top row.', 'A route can enter this cell by moving down from above.', 'The conditional guards against reading row -1.', 'Padding the table with an extra row of zeros removes the condition.', 'Reading one dependency of a grid DP.'),
      N(12, 'Reads the count of the cell to the left, or 0 in the first column.', 'A route can also enter by moving right from the left.', 'The conditional guards against reading column -1.', 'A padded column of zeros removes this condition too.', 'Reading the other dependency.'),
      N(13, 'Stores the sum of both counts for this cell.', 'Routes entering from above and from the left are different routes, so they add.', 'up + left, kept below the modulus.', 'Adding without the modulus overflows exact integers for large n.', 'The transition of a route-counting DP.'),
      N(17, 'Returns the count stored at the bottom-right corner.', 'That cell counts every route from the start to the corner.', 'Reads dp[n - 1][n - 1]; it is 0 when the corner is a trap.', 'Returning dp itself would answer a bigger question than asked.', 'Reading the answer from a filled DP table.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'Each of the n² cells is filled once from two neighbours; the full table is kept, though one row would be enough.' },
  },
  teaching: {
    statement: 'A square grid of n rows and n columns has free cells "." and trap cells "*". Starting on the top-left cell, you may only move one cell right or one cell down at a time, and you may never stand on a trap. Count the different routes that end on the bottom-right cell. The count can be huge, so give it modulo 1,000,000,007.',
    inputFormat: 'n: the side of the grid. grid: n rows of n characters, each "." or "*".',
    outputFormat: 'One number: the count of routes modulo 1,000,000,007 (0 if the start or the corner is a trap, or no route exists).',
    intuition: 'Any route into a cell arrives from the cell above or the cell to its left. So the number of routes into a cell is the sum of the two neighbours\' counts, and those are known if you fill the grid from the top-left.',
    bruteForce: 'Recursively follow every route from the start, adding 1 each time one reaches the corner: exponential in n.',
    optimal: 'Fill dp[r][c] = dp[r - 1][c] + dp[r][c - 1] row by row, with 0 on traps and 1 at the start. O(n²) time and memory (O(n) with one row).',
    edgeCases: ['n = 1: one route if the single cell is free, 0 if it is a trap.', 'The start cell is a trap: 0 routes.', 'The corner is a trap: 0 routes.', 'A full row or column of traps cuts every route off.'],
    mistakes: ['Giving dp[0][0] the value 1 even when the start is a trap.', 'Forgetting the modulus on each addition.', 'Building the rows with fill on one shared array, so every row is the same object.'],
    hints: ['Where can the last move into a cell come from?', 'In what order should cells be filled so both of those neighbours are ready?'],
    interview: 'Say first that moves are only right and down, so the grid is a DAG and a table works. Mention the O(n) one-row version and that traps on the start or corner give 0.',
  },
  examples: [
    { name: 'Traps in the middle', raw: { n: '4', grid: '....\n.*..\n...*\n*...' }, why: 'Traps block some routes, including one on the last row; three routes are left.' },
    { name: 'Open 3 × 3', raw: { n: '3', grid: '...\n...\n...' }, why: 'With no traps the count is the number of ways to order 2 downs and 2 rights: 6.' },
    { name: 'Single cell', raw: { n: '1', grid: '.' }, why: 'The edge case n = 1: the start is the corner, one route.' },
    { name: 'Start is a trap', raw: { n: '2', grid: '*.\n..' }, why: 'No route can begin, so the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const trap = rand() < 0.3 ? 0 : rand() < 0.5 ? 0.15 : 0.35;
    const rows = Array.from({ length: n }, () => Array.from({ length: n }, () => (rand() < trap ? '*' : '.')).join(''));
    return { n: S(n), grid: rows.join('\n') };
  },
});
