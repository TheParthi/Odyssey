import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly grid: number[][];
}

const header = solveNote(
  'returns the smallest XOR of the values along any right/down path from the top-left to the bottom-right cell',
  'grid',
  'A plain function (with a helper for the search); no state outlives one call.',
  'Path problems where the cost is not a sum: XOR, bitwise OR, or any score that cannot be minimised greedily.',
);

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

export const minimumXorPathInAGrid = problem<In, number>({
  id: 'minimum-xor-path-in-a-grid',
  title: 'Minimum XOR Path in a Grid',
  source: restCredit(1323, 'Minimum XOR Path in a Grid', [page('TakeUForward practice page: "Minimum XOR Path in a Grid"', 'https://takeuforward.org/practice/dsa/minimum-xor-path-in-a-grid')]),
  family: 'dp',
  catalogueIds: ['t1323'],
  fields: [{ name: 'grid', label: 'Grid', hint: 'Rows separated by semicolons, values by commas: e.g. 1, 2; 3, 4. 1–4 rows and 1–4 columns, values 0 to 1023.' }],
  limits: '1–4 rows and 1–4 columns, every row the same length, values 0 to 1023. (The original allows m · n ≤ 1000; four by four keeps every path visible.)',
  parse(raw): Parsed<In> {
    const text = (raw['grid'] ?? '').trim();
    if (text === '') return err('grid', 'Enter at least one row of numbers, rows separated by semicolons.');
    const rows = text.split(/[;\n]/).map((r) => r.trim()).filter((r) => r.length > 0);
    if (rows.length > 4) return err('grid', `${String(rows.length)} rows is over the limit of 4.`);
    const grid: number[][] = [];
    for (const row of rows) {
      const p = intList(row, 'grid', { min: 1, max: 4, lo: 0, hi: 1023 });
      if (!p.ok) return p;
      if (grid.length > 0 && p.input.length !== (grid[0] ?? []).length) return err('grid', 'Every row must have the same number of values.');
      grid.push(p.input);
    }
    return { ok: true, input: { grid } };
  },
  oracle({ grid }) {
    const m = grid.length;
    const n = (grid[0] ?? []).length;
    const moves = m + n - 2;
    let low = Number.MAX_SAFE_INTEGER;
    for (let mask = 0; mask < 1 << moves; mask++) {
      let downs = 0;
      for (let k = 0; k < moves; k++) downs += (mask >> k) & 1;
      if (downs !== m - 1) continue;
      let r = 0;
      let c = 0;
      let acc = grid[0]?.[0] ?? 0;
      for (let k = 0; k < moves; k++) {
        if ((mask >> k) & 1) r++;
        else c++;
        acc ^= grid[r]?.[c] ?? 0;
      }
      low = Math.min(low, acc);
    }
    return low;
  },
  format: (o) => S(o),
  pic(v, input) {
    const g = input.grid;
    const can = Array.isArray(v['can']) ? (v['can'] as unknown[][]) : null;
    const r = typeof v['r'] === 'number' ? v['r'] : -1;
    const c = typeof v['c'] === 'number' ? v['c'] : -1;
    const cells = g.map((row, i) =>
      row.map((val, j): string => {
        const set = can?.[i]?.[j];
        return set instanceof Set ? `${String(val)} → {${[...(set as Set<number>)].join(',')}}` : String(val);
      }),
    );
    const tones = g.map((row, i) => row.map((_, j): Tone => (i === r && j === c ? 'on' : can?.[i]?.[j] instanceof Set ? 'done' : 'plain')));
    const deps: Array<readonly [number, number]> = [];
    if (r > 0 && c >= 0) deps.push([r - 1, c]);
    if (c > 0 && r >= 0) deps.push([r, c - 1]);
    return gridViz(cells, { tones, current: r >= 0 && c >= 0 && r < g.length ? [r, c] : null, deps: can === null ? [] : deps, depsLabel: can === null ? 'cells on the current path' : 'cells whose XOR sets feed this one' });
  },
  brute: {
    name: 'Walk every path',
    idea: 'Depth-first search: from each cell go down and go right, carrying the XOR so far. At the bottom-right cell, keep the smallest XOR seen. There are C(m + n - 2, m - 1) paths, which explodes for large grids.',
    watch: ['m', 'n', 'best', 'r', 'c', 'acc', 'x'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  let best = Infinity;
  function walk(r, c, acc) {
    const x = acc ^ grid[r][c];
    if (r === m - 1 && c === n - 1) {
      best = Math.min(best, x);
      return;
    }
    if (r + 1 < m) walk(r + 1, c, x);
    if (c + 1 < n) walk(r, c + 1, x);
  }
  walk(0, 0, 0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'The walk must know where the last row is.', 'grid.length counts the rows.', 'Reading grid.length inside every check works too, at a small cost.', 'Caching grid dimensions.'),
      N(3, 'Reads the number of columns, n.', 'The walk must know where the last column is.', 'Every row has the same length, so row 0 is enough.', 'Checking each row\'s own length is only needed for ragged grids.', 'Caching grid dimensions.'),
      N(4, 'Starts the best XOR at Infinity.', 'Any real path XOR is smaller, so the first finished path replaces it.', 'Values are at most 1023, so their XOR is too.', 'Starting at 1024 would also work, as a tighter sentinel.', 'A running minimum with a sentinel.'),
      N(5, 'Declares walk, which arrives at cell (r, c) carrying the XOR acc of the cells before it.', 'Each call extends one partial path by one cell.', 'It is called for every path prefix, so cells are visited once per path through them.', 'Carrying the path as an array would cost memory and copying.', 'Depth-first search over paths.'),
      N(6, 'Adds this cell\'s value to the running XOR, x.', 'The path cost is the XOR of every cell on it.', 'acc ^ grid[r][c]: XOR is its own undo, so order does not matter.', 'Using + here would solve the sum version, a different problem.', 'Extending a path score.'),
      N(7, 'Checks whether this is the bottom-right cell.', 'A path is complete only there.', 'Both r and c must be at their last index.', 'Checking only r would stop paths early on the last row.', 'The base case of a path search.'),
      N(8, 'Keeps the smaller of best and this path\'s XOR.', 'The answer is the minimum over all paths.', 'Math.min compares the two.', 'Collecting every path XOR and taking the minimum at the end uses more memory.', 'Updating a running minimum.'),
      N(9, 'Ends this finished path.', 'Nothing lies beyond the goal cell.', 'A bare return goes back to the caller.', 'Without it, the two moves below would just fail their bounds checks.', 'Leaving a base case.'),
      N(11, 'Moves down if a row remains below.', 'Down is one of the two allowed moves.', 'The call carries x, the XOR including this cell.', 'Going up or left is not allowed, so there are no cycles to guard against.', 'Branching in a DFS.'),
      N(12, 'Moves right if a column remains to the right.', 'Right is the other allowed move.', 'The call carries the same x.', 'Swapping the order of the two moves changes the visiting order, not the answer.', 'Branching in a DFS.'),
      N(14, 'Starts the walk at the top-left cell with nothing XORed yet.', 'Every path starts at (0, 0).', 'acc = 0 because 0 ^ v = v.', 'Passing grid[0][0] as acc would XOR the first cell twice and cancel it.', 'Starting a recursion.'),
      N(15, 'Returns the smallest path XOR.', 'Every path has been walked.', 'best holds the minimum found.', 'Returning the path itself would need it tracked during the walk.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(C(m + n - 2, m - 1) · (m + n))', space: 'O(m + n)', reason: 'Each of the C(m + n - 2, m - 1) paths is walked cell by cell; the recursion is one path deep.' },
  },
  optimal: {
    name: 'Set of reachable XORs per cell',
    idea: 'A smallest XOR cannot be built from smallest pieces (XOR is not monotone), so keep every XOR value that can reach each cell. Values are below 1024, so each cell holds at most 1024 values. A cell\'s set is its top neighbour\'s and left neighbour\'s sets, each XORed with the cell\'s value.',
    watch: ['m', 'n', 'can', 'r', 'c', 'here', 'v'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  const can = [];
  for (let r = 0; r < m; r++) {
    can.push([]);
    for (let c = 0; c < n; c++) {
      const here = new Set();
      if (r === 0 && c === 0) here.add(grid[0][0]);
      if (r > 0) {
        for (const v of can[r - 1][c]) {
          here.add(v ^ grid[r][c]);
        }
      }
      if (c > 0) {
        for (const v of can[r][c - 1]) {
          here.add(v ^ grid[r][c]);
        }
      }
      can[r].push(here);
    }
  }
  return Math.min(...can[m - 1][n - 1]);
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'The table has one row of sets per grid row.', 'grid.length counts the rows.', 'Using grid.length directly everywhere is the same.', 'Caching grid dimensions.'),
      N(3, 'Reads the number of columns, n.', 'Each table row has n sets.', 'Every row has the same length.', 'Reading each row\'s own length only matters for ragged grids.', 'Caching grid dimensions.'),
      N(4, 'Starts the table can, one set of reachable XORs per cell.', 'can[r][c] will hold every XOR some path to (r, c) can have.', 'Rows are added as they are filled.', 'A boolean array of 1024 entries per cell is the bitset version of the same idea.', 'A DP table whose cells hold sets.'),
      N(5, 'Walks the rows from top to bottom.', 'A cell needs the cell above it finished first.', 'r runs from 0 to m - 1.', 'Walking anti-diagonals also respects the order, with more index work.', 'Filling a grid DP in row order.'),
      N(6, 'Adds an empty row to the table.', 'This row\'s sets are pushed into it below.', 'can[r] becomes a new empty array.', 'Preallocating every row up front is the same.', 'Growing a 2-D table row by row.'),
      N(7, 'Walks the columns from left to right.', 'A cell needs the cell to its left finished first.', 'c runs from 0 to n - 1.', 'Right to left would read a left neighbour not yet computed.', 'Filling a grid DP in row order.'),
      N(8, 'Starts the empty set of XORs that can reach this cell, here.', 'Different paths may produce the same XOR; a set keeps one copy.', 'A Set ignores repeated adds.', 'An array would grow with duplicates, up to the number of paths.', 'Collecting distinct states.'),
      N(9, 'Seeds the start cell with its own value.', 'The only path to (0, 0) is the cell itself.', 'The XOR of a single value is that value.', 'Seeding with 0 would leave out the first cell.', 'The base case of a grid DP.'),
      N(10, 'Checks whether there is a cell above.', 'A path can arrive from above by a down move.', 'Row 0 has nothing above it.', 'Padding the table with an empty row avoids this test.', 'Guarding a neighbour read.'),
      N(11, 'Takes each XOR v that can reach the cell above.', 'Each of them extends to this cell.', 'for...of over a Set visits each value once.', 'Looping over 0..1023 with a lookup is the bitset version.', 'Transition from a neighbour state.'),
      N(12, 'Adds v XOR this cell\'s value to here.', 'A path with XOR v above becomes v ^ grid[r][c] here.', 'The set drops repeats.', 'Keeping only the minimum here would be wrong: a larger XOR can shrink later.', 'Applying a transition to every state.'),
      N(15, 'Checks whether there is a cell to the left.', 'A path can arrive from the left by a right move.', 'Column 0 has nothing to its left.', 'Padding the table with an empty column avoids this test.', 'Guarding a neighbour read.'),
      N(16, 'Takes each XOR v that can reach the cell to the left.', 'Each of them extends to this cell.', 'for...of over a Set visits each value once.', 'Merging both neighbour sets first, then XORing once, is the same work.', 'Transition from a neighbour state.'),
      N(17, 'Adds v XOR this cell\'s value to here.', 'A path with XOR v on the left becomes v ^ grid[r][c] here.', 'Values already present from above are not duplicated.', 'An array plus includes checks would be slower.', 'Applying a transition to every state.'),
      N(20, 'Stores this cell\'s finished set in the table.', 'The cells below and to the right will read it.', 'push appends it at column c of row r.', 'Writing can[r][c] = here is the same here.', 'Saving a DP cell.'),
      N(23, 'Returns the smallest XOR that reaches the bottom-right cell.', 'Its set holds every possible path XOR, so its minimum is the answer.', 'Math.min over the spread set.', 'Scanning 0..1023 upward for the first value present is the bitset version.', 'Reading the answer from the final DP cell.'),
    ],
    complexity: { time: 'O(m · n · 1024)', space: 'O(m · n · 1024)', reason: 'Every XOR is below 1024, so each cell\'s set has at most 1024 values, and each is pushed from at most two neighbours.' },
  },
  teaching: {
    statement: 'You are given a grid of whole numbers from 0 to 1023. Start at the top-left cell and reach the bottom-right cell, moving only right or down. The cost of a path is the bitwise XOR of every value on it, including the first and last cells. Return the smallest cost of any path.',
    inputFormat: 'grid: m rows of n whole numbers each (rows separated by semicolons in this playground).',
    outputFormat: 'One whole number: the minimum XOR over all right/down paths.',
    intuition: 'For sums you keep only the best value per cell, because a smaller sum stays smaller. XOR breaks that: a larger value now can cancel bits later. But XOR values never exceed 1023, so you can afford to remember every reachable value at each cell.',
    bruteForce: 'Walk every right/down path with DFS: C(m + n - 2, m - 1) paths, astronomically many for a 30 × 30 grid.',
    optimal: 'A DP whose cells are sets (or 1024-bit bitsets) of reachable XORs: O(m · n · 1024) time.',
    edgeCases: ['A single cell: the only path is that cell, so the answer is its value.', 'A single row or column has exactly one path.', 'Two paths can XOR to the same value; the set stores it once.', 'The answer can be 0 when values cancel along some path.'],
    mistakes: ['Keeping only the minimum XOR at each cell, like a min-sum DP; XOR is not monotone, so this can miss the true answer.', 'Starting the XOR at grid[0][0] and then XORing the first cell again, which cancels it.', 'Moving left or up, which the rules forbid.'],
    hints: ['Why does "keep the smallest so far" fail for XOR, when it works for sums?', 'How many different XOR values are possible if every value is below 1024?', 'What does a cell need from its top and left neighbours?'],
    interview: 'Point out that min-XOR has no optimal substructure on the value itself, then use the small value range (below 1024) as the state: a bitset per cell. Mention the m · n ≤ 1000 limit that keeps 1024 · m · n small.',
  },
  examples: [
    { name: 'Single cell', raw: { grid: '5' }, why: 'The only path is the one cell, so the answer is 5.' },
    { name: 'One row', raw: { grid: '3, 6, 5' }, why: 'Only one path; 3 ^ 6 ^ 5 = 0, so the values cancel completely.' },
    { name: 'One column', raw: { grid: '7; 1; 2' }, why: 'Only the down moves exist: 7 ^ 1 ^ 2 = 4.' },
    { name: 'Two by two', raw: { grid: '2, 7; 4, 6' }, why: 'Right then down gives 2 ^ 7 ^ 6 = 3; down then right gives 2 ^ 4 ^ 6 = 0, the answer.' },
    { name: 'Three by three', raw: { grid: '1, 2, 3; 4, 5, 6; 7, 8, 9' }, why: 'Six paths; the bottom-right set holds every path XOR and its smallest is the answer.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, 4);
    const n = randInt(rand, 1, m === 4 ? 3 : 4);
    const hi = rand() < 0.6 ? 15 : 1023;
    const rows: string[] = [];
    for (let i = 0; i < m; i++) rows.push(Array.from({ length: n }, (): number => randInt(rand, 0, hi)).join(', '));
    return { grid: rows.join('; ') };
  },
});
