import { bitGrid } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const MAX_SIDE = 5;
const TITLE = "Check if There is a Path With Equal Number of 0's And 1's";
const SLUG = 'check-if-there-is-a-path-with-equal-number-of-0s-and-1s';

const header = solveNote(
  'returns true when some right-and-down path from the top-left cell to the bottom-right cell passes as many 0s as 1s',
  'grid, a list of rows of 0s and 1s',
  'A plain function is enough: the grid is only read and one true or false comes back.',
  'Grid path questions that ask whether some monotone path reaches an exact total, not just the best total.',
);

const at = (v: Vars, k: string): number => (typeof v[k] === 'number' ? v[k] : -1);

function drawWalk(v: Vars, input: In): Viz {
  const g = input.grid;
  const r = at(v, 'r');
  const c = at(v, 'c');
  const cur = r >= 0 && r < g.length && c >= 0 && c < (g[0]?.length ?? 0);
  return gridViz(
    g.map((row) => row.map((x) => S(x))),
    {
      tones: g.map((row) => row.map((x) => (x === 1 ? ('on' as const) : ('plain' as const)))),
      current: cur ? [r, c] : null,
      deps: [],
      depsLabel: 'the cell the walk is standing on is outlined; 1s are shaded',
    },
  );
}

function drawRanges(v: Vars, input: In): Viz {
  const g = input.grid;
  const lo = Array.isArray(v['lo']) ? (v['lo'] as number[][]) : null;
  const hi = Array.isArray(v['hi']) ? (v['hi'] as number[][]) : null;
  const r = at(v, 'r');
  const c = at(v, 'c');
  const n = g[0]?.length ?? 0;
  const filled = (a: number, b: number): boolean => r > a || (r === a && c > b);
  const cells = g.map((row, a) => row.map((x, b) => (lo !== null && hi !== null && filled(a, b) ? `${S(lo[a]?.[b] ?? 0)}..${S(hi[a]?.[b] ?? 0)}` : S(x))));
  const tones = g.map((row, a) => row.map((x, b) => (lo !== null && filled(a, b) ? ('done' as const) : x === 1 ? ('on' as const) : ('plain' as const))));
  const cur = r >= 0 && r < g.length && c >= 0 && c < n;
  const deps: [number, number][] = [];
  if (cur && r > 0) deps.push([r - 1, c]);
  if (cur && c > 0) deps.push([r, c - 1]);
  return gridViz(cells, {
    tones,
    current: cur ? [r, c] : null,
    deps,
    depsLabel: 'the cells above and to the left, whose ranges of 1-counts this cell extends; finished cells show "fewest..most" 1s',
  });
}

function anyBalancedPath(g: number[][]): boolean {
  const m = g.length;
  const n = g[0]?.length ?? 0;
  const moves = m + n - 2;
  for (let mask = 0; mask < 1 << moves; mask++) {
    let downs = 0;
    for (let b = 0; b < moves; b++) if ((mask >> b) & 1) downs++;
    if (downs !== m - 1) continue;
    let r = 0;
    let c = 0;
    let ones = g[0]?.[0] ?? 0;
    for (let b = 0; b < moves; b++) {
      if ((mask >> b) & 1) r++;
      else c++;
      ones += g[r]?.[c] ?? 0;
    }
    if (ones * 2 === moves + 1) return true;
  }
  return false;
}

export const checkIfThereIsAPathWithEqualNumberOf0sAnd1s = problem<In, boolean>({
  id: SLUG,
  title: TITLE,
  source: restCredit(573, TITLE, [tufPage(SLUG, TITLE), doocs(2510, TITLE), leetcode(SLUG, 2510, TITLE)]),
  family: 'dp',
  catalogueIds: ['t0573'],
  fields: [{ name: 'grid', label: 'Grid', hint: `One row per line, each a run of 0s and 1s (spaces or commas allowed). 2 to ${S(MAX_SIDE)} rows and columns.` }],
  limits: `2–${S(MAX_SIDE)} rows and 2–${S(MAX_SIDE)} columns of 0s and 1s. (The original allows 100 × 100; five by five keeps the path-by-path search under the step budget.)`,
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['grid'], 'grid', MAX_SIDE, MAX_SIDE);
    if (!g.ok) return g;
    if (g.input.length < 2) return err('grid', 'Enter at least 2 rows: the grid must be at least 2 by 2.');
    if ((g.input[0]?.length ?? 0) < 2) return err('grid', 'Each row needs at least 2 cells: the grid must be at least 2 by 2.');
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    return anyBalancedPath(grid);
  },
  format: (o) => S(o),
  pic: drawRanges,
  brute: {
    name: 'Walk every path',
    idea: 'Start at the top-left cell with a balance of 0, add 1 for every 1 and subtract 1 for every 0, and try going down and going right from every cell. A path that ends at the bottom-right with balance 0 is the answer.',
    watch: ['r', 'c', 'bal', 'now', 'found'],
    pic: drawWalk,
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  function walk(r, c, bal) {
    const now = bal + (grid[r][c] === 1 ? 1 : -1);
    if (r === m - 1 && c === n - 1) {
      return now === 0;
    }
    let found = false;
    if (r + 1 < m) {
      found = walk(r + 1, c, now);
    }
    if (!found && c + 1 < n) {
      found = walk(r, c + 1, now);
    }
    return found;
  }
  return walk(0, 0, 0);
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows as m.', 'The walk must know where the bottom edge is.', 'Reads the outer array length once.', 'A short name keeps the bound checks readable.', 'Naming grid sizes before a search.'),
      N(3, 'Stores the number of columns as n.', 'The walk must know where the right edge is.', 'Every row has the same length, so row 0 is enough.', 'Reading grid[r].length each time gives the same number.', 'Naming grid sizes before a search.'),
      N(4, 'Defines walk(r, c, bal): can a path from cell (r, c) still finish balanced?', 'bal is the 1s minus 0s collected before this cell, which is all the past that matters.', 'A recursive helper that tries both moves.', 'A loop over all move strings would also work but hides the branching.', 'Depth-first search over grid paths.'),
      N(5, 'Adds this cell to the balance: +1 for a 1, -1 for a 0.', 'Equal numbers of 0s and 1s means the balance ends at exactly 0.', 'A conditional expression picks +1 or -1.', 'Counting 0s and 1s separately would carry two numbers instead of one.', 'Turning "equal counts" into "sum is zero".'),
      N(6, 'Checks whether the walk stands on the bottom-right cell.', 'The path is complete there and can be judged.', 'Both indices at their last value.', 'Checking before adding the cell would forget the last cell.', 'The base case of a path search.'),
      N(7, 'Reports whether this complete path is balanced.', 'Only a final balance of 0 means equal 0s and 1s.', 'Returns the comparison itself.', 'Returning the balance would make every caller test it.', 'Judging a finished candidate.'),
      N(9, 'Starts found as false for this cell.', 'Nothing has been found below or to the right yet.', 'A plain flag updated by the two moves.', 'Returning straight from the first move would need a condition with a call in it.', 'Combining the results of two branches.'),
      N(10, 'Checks that a move down stays inside the grid.', 'The bottom row has no cell below it.', 'r + 1 must be a valid row.', 'Calling first and checking inside walk works too, at the cost of extra calls.', 'Bounds check before a recursive move.'),
      N(11, 'Tries every path that goes down from here.', 'A balanced path may continue downward.', 'Recurses with the updated balance.', 'Trying right first would find the same answer.', 'The first branch of a two-way search.'),
      N(13, 'Checks that nothing was found yet and a move right stays inside.', 'Once one balanced path exists, the rest need not be tried.', 'Skips the right move when found is already true.', 'Always trying both moves is correct but slower.', 'Short-circuiting a search once it succeeds.'),
      N(14, 'Tries every path that goes right from here.', 'The balanced path may continue to the right instead.', 'Recurses with the updated balance.', 'Same choice as the down move.', 'The second branch of a two-way search.'),
      N(16, 'Reports whether either move led to a balanced finish.', 'The caller only needs yes or no.', 'Returns the flag.', 'Counting the balanced paths would be a different question.', 'Returning the result of a branch.'),
      N(18, 'Starts the walk at the top-left with an empty balance.', 'Every path begins at cell (0, 0) with nothing collected.', 'walk(0, 0, 0) and returns its answer.', 'Starting from the bottom-right and walking back works too.', 'Launching a recursive search.'),
    ],
    complexity: { time: 'O(2^(m + n))', space: 'O(m + n)', reason: 'There are C(m + n - 2, m - 1) paths and each is walked separately; the recursion is only as deep as one path, m + n - 1 cells.' },
  },
  better: {
    name: 'Walk with a memo of (cell, balance)',
    idea: 'Two different paths that reach the same cell with the same balance have exactly the same future. Remember the answer for each (row, column, balance) state, so each state is searched only once.',
    watch: ['r', 'c', 'bal', 'now', 'key', 'found', 'memo'],
    pic: drawWalk,
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  const memo = new Map();
  function walk(r, c, bal) {
    const now = bal + (grid[r][c] === 1 ? 1 : -1);
    if (r === m - 1 && c === n - 1) {
      return now === 0;
    }
    const key = r + ',' + c + ',' + now;
    if (memo.has(key)) {
      return memo.get(key);
    }
    let found = false;
    if (r + 1 < m) {
      found = walk(r + 1, c, now);
    }
    if (!found && c + 1 < n) {
      found = walk(r, c + 1, now);
    }
    memo.set(key, found);
    return found;
  }
  return walk(0, 0, 0);
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows as m.', 'The walk must know where the bottom edge is.', 'Reads the outer array length once.', 'A short name keeps the bound checks readable.', 'Naming grid sizes before a search.'),
      N(3, 'Stores the number of columns as n.', 'The walk must know where the right edge is.', 'Every row has the same length, so row 0 is enough.', 'Reading grid[r].length each time gives the same number.', 'Naming grid sizes before a search.'),
      N(4, 'Creates an empty memo of finished states.', 'A state that was already searched must not be searched again.', 'A Map from a text key to true or false.', 'A 3-D array indexed by balance + offset is faster but harder to read.', 'Top-down dynamic programming.'),
      N(5, 'Defines walk(r, c, bal): can a path from (r, c) still finish balanced?', 'The answer depends only on the cell and the balance so far, which makes it memoisable.', 'A recursive helper that tries both moves.', 'Passing the whole path would make every state unique and kill the memo.', 'Recursive search with a small state.'),
      N(6, 'Adds this cell to the balance: +1 for a 1, -1 for a 0.', 'Equal counts means the final balance is exactly 0.', 'A conditional expression picks +1 or -1.', 'Two separate counters would double the state.', 'Turning "equal counts" into "sum is zero".'),
      N(7, 'Checks whether the walk stands on the bottom-right cell.', 'The path is complete there and can be judged.', 'Both indices at their last value.', 'Checking before adding the cell would forget it.', 'The base case of a path search.'),
      N(8, 'Reports whether this complete path is balanced.', 'Only a final balance of 0 means equal 0s and 1s.', 'Returns the comparison itself.', 'Memoising the base case too is allowed but not needed.', 'Judging a finished candidate.'),
      N(10, 'Builds the memo key from the cell and the balance after it.', 'These three numbers decide everything that can still happen.', 'Joins them with commas so (1, 12) and (11, 2) never collide.', 'A number key like r * 1000 + ... works but needs care with negative balances.', 'Encoding a DP state as a key.'),
      N(11, 'Checks whether this state was searched before.', 'Another path already arrived here with the same balance.', 'memo.has looks the key up.', 'Testing memo.get(key) !== undefined is the same thing.', 'The lookup step of memoisation.'),
      N(12, 'Returns the stored answer without searching again.', 'The future from this state is identical, so its answer is too.', 'memo.get returns the saved true or false.', 'Searching again gives the same result, only slower.', 'Reusing a solved subproblem.'),
      N(14, 'Starts found as false for this state.', 'Nothing has been found below or to the right yet.', 'A plain flag updated by the two moves.', 'Returning from inside the branches would skip saving to the memo.', 'Combining two branch results.'),
      N(15, 'Checks that a move down stays inside the grid.', 'The bottom row has no cell below it.', 'r + 1 must be a valid row.', 'Bounds checking inside walk would cost extra calls.', 'Bounds check before a recursive move.'),
      N(16, 'Tries every path that goes down from here.', 'A balanced path may continue downward.', 'Recurses with the updated balance.', 'Right first would find the same answer.', 'The first branch of a two-way search.'),
      N(18, 'Checks that nothing was found yet and a move right stays inside.', 'One balanced path is enough; the rest can be skipped.', 'Skips the right move when found is already true.', 'Trying both is correct but slower.', 'Short-circuiting a search once it succeeds.'),
      N(19, 'Tries every path that goes right from here.', 'The balanced path may continue to the right instead.', 'Recurses with the updated balance.', 'Same choice as the down move.', 'The second branch of a two-way search.'),
      N(21, 'Saves the answer for this state.', 'The next path arriving with the same balance can reuse it.', 'memo.set stores the flag under the key.', 'Saving only true results would leave every failing state searched again.', 'The store step of memoisation.'),
      N(22, 'Reports whether either move led to a balanced finish.', 'The caller only needs yes or no.', 'Returns the flag.', 'Counting paths would need numbers in the memo instead.', 'Returning the result of a branch.'),
      N(24, 'Starts the walk at the top-left with an empty balance.', 'Every path begins at cell (0, 0) with nothing collected.', 'walk(0, 0, 0) and returns its answer.', 'A bottom-up table over (cell, balance) is the iterative twin.', 'Launching a memoised search.'),
    ],
    complexity: { time: 'O(m·n·(m + n))', space: 'O(m·n·(m + n))', reason: 'There are m·n cells and at most m + n balances per cell, each searched once with constant work; the memo holds one entry per state.' },
  },
  optimal: {
    name: 'Fewest and most 1s per cell',
    idea: 'For every cell keep the fewest and the most 1s any path to it can collect. Swapping one down-right corner of a path for right-down changes the count by at most one, so every count in between is reachable too. A balanced path exists exactly when half the path length lies in that range at the last cell.',
    watch: ['m', 'n', 'r', 'c', 'lo', 'hi', 'half'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  if ((m + n - 1) % 2 === 1) {
    return false;
  }
  const lo = Array.from({ length: m }, () => new Array(n).fill(0));
  const hi = Array.from({ length: m }, () => new Array(n).fill(0));
  let r = 0;
  let c = 0;
  for (r = 0; r < m; r++) {
    for (c = 0; c < n; c++) {
      if (r === 0 && c === 0) {
        lo[r][c] = grid[r][c];
        hi[r][c] = grid[r][c];
      } else if (r === 0) {
        lo[r][c] = lo[r][c - 1] + grid[r][c];
        hi[r][c] = hi[r][c - 1] + grid[r][c];
      } else if (c === 0) {
        lo[r][c] = lo[r - 1][c] + grid[r][c];
        hi[r][c] = hi[r - 1][c] + grid[r][c];
      } else {
        lo[r][c] = Math.min(lo[r - 1][c], lo[r][c - 1]) + grid[r][c];
        hi[r][c] = Math.max(hi[r - 1][c], hi[r][c - 1]) + grid[r][c];
      }
    }
  }
  const half = (m + n - 1) / 2;
  return lo[m - 1][n - 1] <= half && half <= hi[m - 1][n - 1];
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows as m.', 'The path length and the loop bounds depend on it.', 'Reads the outer array length once.', 'A short name keeps the formulas readable.', 'Naming grid sizes before filling tables.'),
      N(3, 'Stores the number of columns as n.', 'The path length and the inner loop depend on it.', 'Every row has the same length, so row 0 is enough.', 'Reading grid[r].length each time gives the same number.', 'Naming grid sizes before filling tables.'),
      N(4, 'Checks whether every path has an odd number of cells.', 'Every right-and-down path visits exactly m + n - 1 cells; an odd count can never split evenly.', 'The remainder after dividing by 2.', 'Skipping this check still gives false, since half would not be a whole number, but does all the work first.', 'A parity test that rules out the answer early.'),
      N(5, 'Answers false at once for an odd path length.', 'No path of odd length has equal 0s and 1s.', 'Returns before building any table.', 'Running the tables anyway would waste m·n steps.', 'Early exit on an impossible case.'),
      N(7, 'Builds lo, the fewest 1s any path can collect up to each cell.', 'Together with hi it gives the full range of reachable counts.', 'Array.from makes m separate rows of n zeros.', 'Filling with one shared row would make all rows the same object.', 'Setting up a 2-D DP table.'),
      N(8, 'Builds hi, the most 1s any path can collect up to each cell.', 'The upper end of the reachable range.', 'Same shape as lo, separate rows.', 'One table of [low, high] pairs works too but is harder to read.', 'Setting up a second DP table beside the first.'),
      N(9, 'Declares r, the row being filled.', 'Declaring it before the loop lets the picture follow it.', 'let, reused by the outer for loop.', 'A let in the for header would hide it between passes.', 'Loop counters that the trace has to watch.'),
      N(10, 'Declares c, the column being filled.', 'The picture marks the current cell (r, c).', 'let, reused by the inner for loop.', 'Same choice as r.', 'Loop counters that the trace has to watch.'),
      N(11, 'Visits the rows top to bottom.', 'Each cell needs the cell above it, which an earlier row already filled.', 'r runs from 0 to m - 1.', 'Any order that fills above and left first is fine.', 'Row-major filling of a grid DP.'),
      N(12, 'Visits the columns left to right.', 'Each cell needs the cell to its left, which was just filled.', 'c runs from 0 to n - 1.', 'Same as for rows.', 'Row-major filling of a grid DP.'),
      N(13, 'Checks for the starting cell.', 'Only one path reaches it: the path of that single cell.', 'Both indices are 0.', 'Padding the tables with an extra row would remove this case but needs sentinel values.', 'The base case of a grid DP.'),
      N(14, 'Sets the fewest 1s at the start to the start cell\'s value.', 'The single-cell path holds exactly that many 1s.', 'Copies the grid bit at (0, 0) into the table.', 'Nothing simpler fits a single-cell path.', 'Seeding a DP table.'),
      N(15, 'Sets the most 1s at the start to the same value.', 'There is only one path here, so fewest and most agree.', 'Copies the grid bit at (0, 0) into the table.', 'Nothing simpler fits a single-cell path.', 'Seeding a DP table.'),
      N(16, 'Handles a cell in the top row (not the start).', 'Such a cell is reached only from its left neighbour.', 'Taken when r is 0 and c is not.', 'Folding it into the general case needs an "infinite" value for missing neighbours.', 'An edge case of a grid DP.'),
      N(17, 'Fewest 1s here: fewest to the left plus this cell.', 'There is only one way in, so the count just grows by this bit.', 'Adds the bit to the left cell\'s value.', 'Nothing to choose between with one neighbour.', 'Extending a prefix total along an edge.'),
      N(18, 'Most 1s here: most to the left plus this cell.', 'Same single way in, so the same addition.', 'Adds the bit to the left cell\'s value.', 'Nothing to choose between with one neighbour.', 'Extending a prefix total along an edge.'),
      N(19, 'Handles a cell in the left column (not the start).', 'Such a cell is reached only from the cell above.', 'Taken when c is 0 and r is not.', 'Same choice as the top row.', 'An edge case of a grid DP.'),
      N(20, 'Fewest 1s here: fewest above plus this cell.', 'There is only one way in, from above.', 'Adds the bit to the value above.', 'Nothing to choose between with one neighbour.', 'Extending a prefix total along an edge.'),
      N(21, 'Most 1s here: most above plus this cell.', 'Same single way in.', 'Adds the bit to the value above.', 'Nothing to choose between with one neighbour.', 'Extending a prefix total along an edge.'),
      N(23, 'Fewest 1s here: the smaller of the two ways in, plus this cell.', 'A path arrives from above or from the left; the emptier of the two keeps the count lowest.', 'Math.min of the two neighbours, then adds the bit.', 'Storing every reachable count per cell is the memo approach; two numbers are enough here.', 'Min-path DP on a grid.'),
      N(24, 'Most 1s here: the larger of the two ways in, plus this cell.', 'The fuller of the two incoming paths gives the highest count.', 'Math.max of the two neighbours, then adds the bit.', 'Same reason as lo: two numbers replace a whole set.', 'Max-path DP on a grid.'),
      N(28, 'Works out how many 1s a balanced path must have: half its length.', 'A path of m + n - 1 cells with equal 0s and 1s holds exactly half of them as 1s.', 'The parity check guarantees this is a whole number.', 'Comparing balances instead of counts works the same way.', 'Turning a balance condition into a target count.'),
      N(29, 'Answers whether the target count lies between the fewest and the most.', 'Neighbouring paths differ by at most one 1, so every count between the extremes is reachable.', 'Two comparisons joined with &&.', 'Checking only lo or only hi would miss half the cases.', 'Range reasoning: extremes plus continuity give every value.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'Each cell is filled once from at most two neighbours; the two tables hold m·n numbers each (one row of each would be enough).' },
  },
  teaching: {
    statement: 'You get a rectangular grid of 0s and 1s. Starting at the top-left cell, you may only move one cell down or one cell right until you reach the bottom-right cell. Decide whether some such path passes through exactly as many 0s as 1s, counting both end cells.',
    inputFormat: 'grid: m rows of n cells, each 0 or 1, with m and n at least 2.',
    outputFormat: 'true if at least one down-and-right path has equal numbers of 0s and 1s, otherwise false.',
    intuition: 'Every path has the same length, m + n - 1 cells, so the question is whether some path holds exactly half of them as 1s. If that length is odd the answer is no. Otherwise find the fewest and the most 1s any path can collect: paths that differ in one corner differ by at most one 1, so every count in between also occurs.',
    bruteForce: 'Try every path with a recursive walk that keeps a balance (+1 per 1, -1 per 0): exponential in m + n.',
    optimal: 'Memoise (cell, balance) for O(m·n·(m + n)), or keep just the fewest and most 1s per cell and test whether half the path length lies between them: O(m·n).',
    edgeCases: ['An odd path length (m + n - 1 odd), such as a 2 × 2 grid → always false.', 'A grid of only 1s or only 0s → false.', 'A balanced path that must turn early and avoid the obvious edges.', 'The smallest allowed even case, 2 × 3.'],
    mistakes: ['Counting moves instead of cells: the path has m + n - 1 cells, including both ends.', 'Trusting only the minimum or only the maximum count instead of checking the range between them.', 'Saving only successful states in the memo, so failing states are searched again and again.'],
    hints: ['How many cells does every path visit? What does that say about odd sizes?', 'If one path has 2 ones and another has 5, could some path have 3 or 4? Think about swapping one corner of a path.'],
    interview: 'Start with the parity observation, then the (cell, balance) memo, which is the expected answer. The min/max range argument is a strong follow-up: explain why counts between the extremes are all reachable before relying on it.',
  },
  examples: [
    { name: 'A balanced path exists', raw: { grid: '1001\n0110\n1010' }, why: 'Paths have 6 cells, so 3 must be 1s; several paths manage it.' },
    { name: 'Odd path length', raw: { grid: '10\n01' }, why: 'A 2 × 2 grid has paths of 3 cells, which can never split evenly: false straight away.' },
    { name: 'All ones', raw: { grid: '111\n111' }, why: 'Every path holds only 1s, so no path is balanced; the memo reuses a state reached by two paths.' },
    { name: 'The first path tried fails', raw: { grid: '0101\n1110\n1110' }, why: 'The first path the search tries (down to the bottom row, then right) holds four 1s; it has to back up and try other turns before it finds one with three.' },
  ],
  generate(rand) {
    const m = randInt(rand, 2, MAX_SIDE);
    const n = randInt(rand, 2, MAX_SIDE);
    const p = rand() < 0.3 ? 0.8 : 0.5;
    const rows = Array.from({ length: m }, () => Array.from({ length: n }, () => (rand() < p ? '1' : '0')).join(''));
    return { grid: rows.join('\n') };
  },
});
