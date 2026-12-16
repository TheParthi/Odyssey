import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly grid: string[];
  readonly d: number;
}

const header = solveNote(
  'counts the climbing routes from the bottom row to the top row of the grid',
  'grid (rows of "." and "#") and d (the longest allowed jump)',
  'A plain function is enough; the work is a recursion or a few row arrays.',
  'Counting paths on a grid where moves have a length limit and a "no two sideways moves" rule.',
);

const MOD = 1000000007;
const MAX_ROWS = 3;
const MAX_COLS = 3;
const MAX_D = 3;
const MAX_CELLS = 6;

export const routesToClimbARectangularGrid = problem<In, number>({
  id: 'routes-to-climb-a-rectangular-grid',
  title: 'Routes to Climb a Rectangular Grid',
  source: restCredit(1361, 'Routes to Climb a Rectangular Grid', [
    page('TakeUForward practice page: "Routes to Climb a Rectangular Grid"', 'https://takeuforward.org/practice/dsa/routes-to-climb-a-rectangular-grid'),
  ]),
  family: 'dp',
  catalogueIds: ['t1361'],
  fields: [
    { name: 'grid', label: 'Grid rows (top row first)', hint: `1 to ${S(MAX_ROWS)} rows of equal length (1 to ${S(MAX_COLS)} characters), separated by commas or spaces, at most ${S(MAX_CELLS)} cells in all. "." is a usable cell, "#" a blocked one.` },
    { name: 'd', label: 'Longest jump d', hint: `A whole number from 1 to ${S(MAX_D)}: no move may be longer than this (straight-line distance).` },
  ],
  limits: `1–${S(MAX_ROWS)} rows, 1–${S(MAX_COLS)} columns, at most ${S(MAX_CELLS)} cells, d from 1 to ${S(MAX_D)}. (The original allows 750 × 750 and d up to 750; the slow version lists every route one by one, so the grid stays tiny.)`,
  parse(raw): Parsed<In> {
    const text = (raw['grid'] ?? '').trim();
    if (text === '') return err('grid', 'Enter at least one row of "." and "#".');
    const rows = text.split(/[\s,]+/).filter((r) => r.length > 0);
    if (rows.length > MAX_ROWS) return err('grid', `At most ${S(MAX_ROWS)} rows here; got ${S(rows.length)}.`);
    for (const r of rows) {
      if (!/^[.#]+$/.test(r)) return err('grid', `Row "${r}" may only use "." and "#".`);
      if (r.length > MAX_COLS) return err('grid', `Row "${r}" is longer than ${S(MAX_COLS)} cells.`);
      if (r.length !== (rows[0] ?? '').length) return err('grid', 'Every row must have the same length.');
    }
    if (rows.length * (rows[0] ?? '').length > MAX_CELLS) return err('grid', `At most ${S(MAX_CELLS)} cells here (rows × columns); got ${S(rows.length * (rows[0] ?? '').length)}.`);
    const d = intValue(raw['d'], 'd', 1, MAX_D);
    if (!d.ok) return d;
    return { ok: true, input: { grid: rows, d: d.input } };
  },
  oracle({ grid, d }) {
    const n = grid.length;
    const m = (grid[0] ?? '').length;
    const open = (r: number, c: number): boolean => (grid[r] ?? '')[c] === '.';
    const memo = new Map<string, number>();
    const from = (r: number, c: number, sideUsed: boolean): number => {
      const key = `${S(r)},${S(c)},${sideUsed ? 1 : 0}`;
      const hit = memo.get(key);
      if (hit !== undefined) return hit;
      let total = r === 0 ? 1 : 0;
      for (let c2 = 0; c2 < m; c2++) {
        const gap = Math.abs(c2 - c);
        if (!sideUsed && c2 !== c && open(r, c2) && gap <= d) total += from(r, c2, true);
        if (r > 0 && open(r - 1, c2) && Math.hypot(gap, 1) <= d) total += from(r - 1, c2, false);
      }
      memo.set(key, total % MOD);
      return total % MOD;
    };
    let answer = 0;
    for (let c = 0; c < m; c++) if (open(n - 1, c)) answer = (answer + from(n - 1, c, false)) % MOD;
    return answer;
  },
  format: (o) => S(o),
  pic(v, input) {
    const cells = input.grid.map((row) => [...row]);
    const tones = input.grid.map((row) => [...row].map((ch): 'plain' | 'off' => (ch === '#' ? 'off' : 'plain')));
    const n = input.grid.length;
    const m = (input.grid[0] ?? '').length;
    const r = typeof v['r'] === 'number' && v['r'] >= 0 && v['r'] < n ? v['r'] : null;
    const any = Array.isArray(v['any']) ? (v['any'] as unknown[]) : null;
    if (r !== null && any !== null) {
      any.forEach((x, c) => {
        const row = cells[r];
        if (row !== undefined && c < m && typeof x === 'number') row[c] = `${row[c] ?? ''} ${S(x)}`;
      });
    }
    const c = typeof v['c'] === 'number' && v['c'] >= 0 && v['c'] < m ? v['c'] : null;
    const nc = typeof v['nc'] === 'number' && v['nc'] >= 0 && v['nc'] < m ? v['nc'] : null;
    const deps: Array<readonly [number, number]> = [];
    if (r !== null && nc !== null) {
      deps.push([r, nc]);
      if (r > 0) deps.push([r - 1, nc]);
    }
    return gridViz(cells, { tones, current: r !== null && c !== null ? [r, c] : null, deps, depsLabel: 'cells a move from here may land on' });
  },
  brute: {
    name: 'Walk every route',
    idea: 'Start from every open bottom cell and follow every allowed move: a sideways jump on the same row (only if the last move was not sideways) or a jump up one row, each no longer than d. Every time the walk stands on the top row, that is one more finished route. The number of routes grows exponentially with the rows.',
    watch: ['MOD', 'n', 'm', 'r', 'c', 'side', 'ways', 'dc', 'nc', 'total'],
    listing: `function solve({ grid, d }) {
  const MOD = 1000000007;
  const n = grid.length;
  const m = grid[0].length;
  function walk(r, c, side) {
    let ways = 0;
    let dc = 0;
    if (r === 0) {
      ways = ways + 1;
    }
    for (let nc = 0; nc < m; nc++) {
      dc = nc - c;
      if (!side && nc !== c && grid[r][nc] === '.' && dc * dc <= d * d) {
        ways = (ways + walk(r, nc, true)) % MOD;
      }
      if (r > 0 && grid[r - 1][nc] === '.' && dc * dc + 1 <= d * d) {
        ways = (ways + walk(r - 1, nc, false)) % MOD;
      }
    }
    return ways;
  }
  let total = 0;
  for (let c = 0; c < m; c++) {
    if (grid[n - 1][c] === '.') {
      total = (total + walk(n - 1, c, false)) % MOD;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Sets MOD, the number the count is reduced by.', 'The statement asks for the number of routes modulo 10^9 + 7.', 'A constant applied after every addition.', 'Tiny grids never reach it, but the real limits do.', 'Any counting problem with a modulo.'),
      N(3, 'Stores n, the number of rows.', 'Routes start on row n - 1 (the bottom) and end on row 0 (the top).', 'grid.length read once.', 'Reading grid.length every time works; n is clearer.', 'Grid dimensions.'),
      N(4, 'Stores m, the number of columns.', 'Every move lands on a column from 0 to m - 1.', 'The length of the first row; all rows are the same length.', 'Checking every row\'s length is the parser\'s job.', 'Grid dimensions.'),
      N(5, 'Declares walk(r, c, side): routes that continue from cell (r, c).', 'Every route is a chain of moves, so the count from a cell is a sum over its next moves.', 'side is true when the move into this cell was sideways.', 'Passing the whole path so far works but is never needed.', 'Depth-first enumeration of paths.'),
      N(6, 'Starts this cell\'s route count at zero.', 'Finishing here and each next move add their own routes.', 'A local let for this call.', 'A global counter would need resetting between starts.', 'Summing over choices.'),
      N(7, 'Starts dc, the column difference of the move being tried.', 'Both distance tests use it.', 'A local let reused for every target column.', 'Recomputing nc - c in each test repeats work.', 'Caching a value used twice.'),
      N(8, 'Checks whether this cell is on the top row.', 'A route may end on any open top cell.', 'Row 0 is the top row.', 'Checking at the caller instead would miss starts on a one-row grid.', 'Recognising a finished path.'),
      N(9, 'Counts the route that stops here.', 'Stopping on the top row is one finished route; carrying on sideways is a different one.', 'Adds 1 to ways for the route that stops here.', 'Returning 1 immediately would forget the sideways move on the top row.', 'Counting a path ending.'),
      N(11, 'Tries every column nc as the landing column of the next move.', 'A move goes to the same row or the row above, at any column within reach.', 'nc runs over all m columns.', 'Looping only over c - d..c + d is faster, but the tests below already reject far columns.', 'Trying every neighbour.'),
      N(12, 'Works out how far sideways this move goes.', 'The straight-line distance depends on the column difference.', 'nc - c; its square is used, so its sign does not matter.', 'Math.abs would also work.', 'Distance in a grid move.'),
      N(13, 'Checks a sideways jump to (r, nc).', 'Allowed only after a non-sideways move, to an open different cell, at distance |dc| ≤ d.', 'Compares squares to avoid square roots.', 'Testing Math.abs(dc) <= d is the same here.', 'Guarding a move by all its rules.'),
      N(14, 'Adds every route that continues with that sideways jump.', 'Each route from (r, nc) with side = true extends this one.', 'Recurses and adds modulo MOD.', 'Memoizing walk would turn this into a DP.', 'Combining sub-counts.'),
      N(16, 'Checks a jump up to (r - 1, nc).', 'There must be a row above, the cell must be open, and dc² + 1 ≤ d².', 'Uses squares again: one row up plus dc across.', 'Math.hypot(dc, 1) <= d compares the same lengths with rounding.', 'Euclidean distance limit without square roots.'),
      N(17, 'Adds every route that continues with that upward jump.', 'Moving up resets the sideways rule, so side is false there.', 'Recurses and adds modulo MOD.', 'Forgetting to reset side would forbid legal routes.', 'Combining sub-counts.'),
      N(20, 'Returns the routes that continue from this cell.', 'Every next move has been tried.', 'The caller adds it to its own count.', 'Collecting the routes themselves costs far more memory.', 'Finishing a counting recursion.'),
      N(22, 'Starts the total over all starting cells.', 'A route may start on any open bottom cell.', 'A let summed over the bottom row.', 'One extra start state would work, but a loop is clearer.', 'Summing over sources.'),
      N(23, 'Tries every column of the bottom row as a start.', 'Every open bottom cell starts its own routes.', 'c runs over all m columns.', 'Filtering open cells first is the same work.', 'Multiple starting points.'),
      N(24, 'Checks whether this bottom cell is open.', 'Routes may only use open cells.', 'Compares the character with ".".', 'A blocked start simply contributes nothing.', 'Skipping blocked sources.'),
      N(25, 'Adds every route that starts here.', 'The first move may be sideways, so side starts false.', 'walk(n - 1, c, false), modulo MOD.', 'Starting with side = true would forbid a first sideways move.', 'Combining counts from several starts.'),
      N(28, 'Returns the number of routes.', 'Every start has been walked.', 'total already reduced modulo MOD.', 'Nothing else is needed.', 'Final answer of a path count.'),
    ],
    complexity: { time: 'O(routes · m)', space: 'O(n)', reason: 'Every route is walked separately and each visited cell scans m columns; the recursion is at most 2n cells deep.' },
  },
  better: {
    name: 'Row by row, summing each window directly',
    idea: 'Count by cell instead of by route. fresh[c] = routes that just arrived at column c of this row from below (or start there, on the bottom row). any[c] = fresh[c] plus one sideways jump from any fresh cell within d. The next row\'s fresh[c] sums any[] over columns within reach of an upward jump. Each window is summed with a loop.',
    watch: ['MOD', 'n', 'm', 'up', 'fresh', 'any', 'ways', 'r', 'c', 'c2', 'total'],
    listing: `function solve({ grid, d }) {
  const MOD = 1000000007;
  const n = grid.length;
  const m = grid[0].length;
  const up = Math.floor(Math.sqrt(d * d - 1));
  let fresh = [];
  for (let c = 0; c < m; c++) {
    fresh.push(grid[n - 1][c] === '.' ? 1 : 0);
  }
  let any = [];
  let ways = 0;
  for (let r = n - 1; r >= 0; r--) {
    any = [];
    for (let c = 0; c < m; c++) {
      ways = fresh[c];
      for (let c2 = Math.max(0, c - d); c2 <= Math.min(m - 1, c + d); c2++) {
        if (c2 !== c && grid[r][c] === '.') {
          ways = (ways + fresh[c2]) % MOD;
        }
      }
      any.push(ways);
    }
    if (r > 0) {
      fresh = [];
      for (let c = 0; c < m; c++) {
        ways = 0;
        for (let c2 = Math.max(0, c - up); c2 <= Math.min(m - 1, c + up); c2++) {
          ways = (ways + any[c2]) % MOD;
        }
        fresh.push(grid[r - 1][c] === '.' ? ways : 0);
      }
    }
  }
  let total = 0;
  for (let c = 0; c < m; c++) {
    total = (total + any[c]) % MOD;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Sets MOD, the number every count is reduced by.', 'The statement asks for the count modulo 10^9 + 7.', 'Applied after every addition.', 'BigInt avoids it but is slower and not what is asked.', 'Modular counting DP.'),
      N(3, 'Stores n, the number of rows.', 'The DP runs from the bottom row n - 1 up to row 0.', 'grid.length read once.', 'Naming it keeps the loops readable.', 'Grid dimensions.'),
      N(4, 'Stores m, the number of columns.', 'Each row array has m entries.', 'The first row\'s length.', 'All rows have equal length, checked by the parser.', 'Grid dimensions.'),
      N(5, 'Works out up, the widest column shift an upward jump can make.', 'Going up one row and k columns has length √(k² + 1), which must be at most d.', 'The largest k with k² + 1 ≤ d² is ⌊√(d² - 1)⌋; for d = 1 it is 0, straight up only.', 'Testing every k with a loop works but is longer.', 'Turning a Euclidean limit into a column window.'),
      N(6, 'Starts fresh, routes arriving at each cell of the current row from below.', 'On the bottom row every open cell is the start of exactly one route.', 'An array filled next.', 'A 2-D table for all rows works but only one row is needed at a time.', 'Rolling-row DP over a grid.'),
      N(7, 'Walks over the bottom row\'s columns.', 'Each column gets its starting count.', 'c runs from 0 to m - 1.', 'Array.from with a callback does the same in one line.', 'Initialising a DP row.'),
      N(8, 'Puts 1 for an open bottom cell and 0 for a blocked one.', 'A route can start on any open bottom cell and nowhere else.', 'A conditional expression pushed onto fresh.', 'Leaving blocked cells as 1 would count impossible routes.', 'Base row of a path-count DP.'),
      N(10, 'Prepares any, routes standing on each cell after the optional sideways jump.', 'Only from these counts can a route move up or finish.', 'Rebuilt for every row.', 'Merging fresh and any into one array would lose which routes may still jump sideways.', 'Two states per cell.'),
      N(11, 'Prepares ways, the running sum for one cell.', 'Both window sums below reuse it.', 'A let reset before each sum.', 'Separate names for the two sums work too.', 'Accumulator for a window sum.'),
      N(12, 'Goes up the grid from the bottom row to the top row.', 'Routes only ever stay on a row or move up, so each row depends only on the one below.', 'r runs from n - 1 down to 0.', 'Recursion with memo is the top-down alternative.', 'Bottom-up DP over rows.'),
      N(13, 'Starts this row\'s any array empty.', 'It is about to be filled column by column.', 'A new empty array.', 'Reusing the old array needs care with old values.', 'Starting a fresh DP row.'),
      N(14, 'Picks the cell c of this row to fill any[c].', 'Every cell gets its own count.', 'c runs over all columns.', 'Only open cells matter, but blocked ones simply get 0.', 'Filling a DP row.'),
      N(15, 'Starts with the routes that arrived at c from below and stay.', 'Not jumping sideways is always allowed.', 'ways = fresh[c] (0 for a blocked cell).', 'Starting at 0 would forget routes that do not jump sideways.', 'Including the "do nothing" choice.'),
      N(16, 'Tries every column c2 within d of c as the source of a sideways jump.', 'A sideways jump of k columns has length k, so it must be at most d.', 'c2 from max(0, c - d) to min(m - 1, c + d).', 'Prefix sums make this window O(1) (the optimal way).', 'Window sum over neighbours.'),
      N(17, 'Checks that c2 is another cell and that c is open.', 'A jump must change cells and land on an open one.', 'Two plain comparisons.', 'Checking grid[r][c] once outside the loop would save tests.', 'Guarding a transition.'),
      N(18, 'Adds the fresh routes at c2 that jump sideways to c.', 'They arrived from below at c2, so one sideways jump is still allowed.', 'fresh[c2] added modulo MOD.', 'Using any[c2] would allow two sideways jumps in a row.', 'Transition that respects the "no two sideways moves" rule.'),
      N(21, 'Stores the count for cell c.', 'These routes may now finish (top row) or move up.', 'Pushed onto any.', 'Writing any[c] = ways is the same.', 'Saving a DP value.'),
      N(23, 'Checks whether there is a row above.', 'On the top row the routes finish instead of moving up.', 'The test r > 0 is enough.', 'Running the up step on row 0 would read past the grid.', 'Stopping at the last layer.'),
      N(24, 'Starts the next row\'s fresh array.', 'It collects routes arriving from this row.', 'A new empty array.', 'Two arrays swapped each row work too.', 'Rolling rows in a grid DP.'),
      N(25, 'Picks the cell c of the row above.', 'Each cell above collects jumps from the cells below within reach.', 'c runs over all columns.', 'Pushing from each lower cell to the cells above is the same sum.', 'Pull-style DP transition.'),
      N(26, 'Resets ways for this cell\'s window sum.', 'Each upper cell needs its own sum.', 'ways is set back to 0.', 'Starting at fresh[c] here would be wrong: nothing arrives without a jump.', 'Resetting an accumulator.'),
      N(27, 'Tries every lower column c2 within up of c.', 'Only those lower cells can jump to (r - 1, c) within distance d.', 'c2 from max(0, c - up) to min(m - 1, c + up).', 'Prefix sums make the window O(1).', 'Window sum over the row below.'),
      N(28, 'Adds the routes standing at (r, c2).', 'Each of them can jump up to (r - 1, c).', 'any[c2] added modulo MOD.', 'Using fresh[c2] would forbid a sideways jump before going up.', 'Summing transitions.'),
      N(30, 'Stores the arrivals at (r - 1, c), or 0 if that cell is blocked.', 'Routes can only land on open cells.', 'A conditional expression pushed onto fresh.', 'Skipping the check would count routes through walls.', 'Masking blocked cells.'),
      N(34, 'Starts the total over the top row.', 'A route may finish on any open top cell.', 'A let summed next.', 'reduce works in one line.', 'Summing final states.'),
      N(35, 'Walks over the top row\'s columns.', 'Each column adds its finished routes.', 'c runs over all columns.', 'Nothing faster is needed: one row.', 'Final sum over end states.'),
      N(36, 'Adds the routes standing on top cell c.', 'any already includes the optional sideways jump on the top row.', 'any[c] added modulo MOD.', 'Using fresh would miss routes that end with a sideways jump.', 'Reading the answer.'),
      N(38, 'Returns the number of routes.', 'Every finished route was counted exactly once.', 'total reduced modulo MOD.', 'Nothing else is needed.', 'Returning the final answer.'),
    ],
    complexity: { time: 'O(n·m·d)', space: 'O(m)', reason: 'Each cell sums a window of up to 2d + 1 cells, twice; only two rows of counts are kept.' },
  },
  optimal: {
    name: 'Row by row with prefix sums',
    idea: 'The same two counts per cell (fresh and any), but each window sum is read from a prefix-sum array of the row in O(1): a window from lo to hi is pre[hi + 1] - pre[lo]. The sideways window includes c itself, which is exactly "stay or jump from another fresh cell".',
    watch: ['MOD', 'n', 'm', 'up', 'fresh', 'any', 'pre', 'lo', 'hi', 'r', 'c', 'total'],
    listing: `function solve({ grid, d }) {
  const MOD = 1000000007;
  const n = grid.length;
  const m = grid[0].length;
  const up = Math.floor(Math.sqrt(d * d - 1));
  let fresh = [];
  for (let c = 0; c < m; c++) {
    fresh.push(grid[n - 1][c] === '.' ? 1 : 0);
  }
  let any = [];
  let pre = [];
  let lo = 0;
  let hi = 0;
  for (let r = n - 1; r >= 0; r--) {
    pre = [0];
    for (let c = 0; c < m; c++) {
      pre.push((pre[c] + fresh[c]) % MOD);
    }
    any = [];
    for (let c = 0; c < m; c++) {
      lo = Math.max(0, c - d);
      hi = Math.min(m - 1, c + d);
      any.push(grid[r][c] === '.' ? (pre[hi + 1] - pre[lo] + MOD) % MOD : 0);
    }
    if (r > 0) {
      pre = [0];
      for (let c = 0; c < m; c++) {
        pre.push((pre[c] + any[c]) % MOD);
      }
      fresh = [];
      for (let c = 0; c < m; c++) {
        lo = Math.max(0, c - up);
        hi = Math.min(m - 1, c + up);
        fresh.push(grid[r - 1][c] === '.' ? (pre[hi + 1] - pre[lo] + MOD) % MOD : 0);
      }
    }
  }
  let total = 0;
  for (let c = 0; c < m; c++) {
    total = (total + any[c]) % MOD;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Sets MOD, the number every count is reduced by.', 'The statement asks for the count modulo 10^9 + 7.', 'Applied after every addition and subtraction.', 'Without it, counts on a 750 × 750 grid overflow.', 'Modular counting DP.'),
      N(3, 'Stores n, the number of rows.', 'The DP climbs from row n - 1 to row 0.', 'grid.length read once.', 'Naming it keeps the loops readable.', 'Grid dimensions.'),
      N(4, 'Stores m, the number of columns.', 'Each row array and prefix array is sized by m.', 'The first row\'s length.', 'All rows have equal length, checked by the parser.', 'Grid dimensions.'),
      N(5, 'Works out up, the widest column shift an upward jump can make.', 'One row up and k columns across has length √(k² + 1) ≤ d exactly when k² ≤ d² - 1.', '⌊√(d² - 1)⌋; for d = 1 that is 0, straight up only.', 'Comparing squares inside the loop works but needs the loop over all columns.', 'Euclidean limit as a column window.'),
      N(6, 'Starts fresh, routes arriving at each cell of the current row from below.', 'On the bottom row, each open cell is where exactly one route starts.', 'An array filled next.', 'A full 2-D table is not needed: rows only look one row down.', 'Rolling-row DP over a grid.'),
      N(7, 'Walks over the bottom row\'s columns.', 'Each column gets its starting count.', 'c runs from 0 to m - 1.', 'Array.from with a callback does the same.', 'Initialising a DP row.'),
      N(8, 'Puts 1 for an open bottom cell and 0 for a blocked one.', 'Routes start only on open bottom cells.', 'A conditional expression pushed onto fresh.', 'Leaving blocked cells at 1 would count impossible routes.', 'Base row of a path-count DP.'),
      N(10, 'Prepares any, routes standing on each cell after the optional sideways jump.', 'These are the routes that may finish or move up.', 'Rebuilt for every row.', 'One merged array would lose the "one sideways jump" rule.', 'Two states per cell.'),
      N(11, 'Prepares pre, the prefix sums of the row being read.', 'Any window sum is then one subtraction.', 'Rebuilt twice per row: over fresh, then over any.', 'A sliding window sum also works; prefix sums are simpler to read.', 'Prefix sums for window queries.'),
      N(12, 'Prepares lo, the left end of the current window.', 'Windows stop at column 0.', 'Set for every cell.', 'Computing it inside the index expression makes the line hard to read.', 'Clamping a window to the grid.'),
      N(13, 'Prepares hi, the right end of the current window.', 'Windows stop at column m - 1.', 'Set for every cell.', 'Same as lo: kept as a name for clarity.', 'Clamping a window to the grid.'),
      N(14, 'Goes up the grid from the bottom row to the top row.', 'Each row only depends on the row below it.', 'r runs from n - 1 down to 0.', 'A top-down memoized recursion computes the same numbers.', 'Bottom-up DP over rows.'),
      N(15, 'Starts the prefix sums of fresh with 0.', 'pre[k] will be the sum of fresh[0..k - 1].', 'A one-entry array.', 'Starting empty shifts every index by one.', 'Prefix sums for range totals.'),
      N(16, 'Walks over the columns to build the prefix sums.', 'One entry per column.', 'c from 0 to m - 1.', 'reduce could build it in one line.', 'Prefix-sum construction.'),
      N(17, 'Appends the sum of fresh[0..c].', 'Each prefix is the previous one plus one value.', 'pre[c] + fresh[c], modulo MOD.', 'Recomputing each prefix from scratch costs O(m²).', 'Prefix sums for range totals.'),
      N(19, 'Starts this row\'s any array empty.', 'It is filled column by column next.', 'A new empty array.', 'Reusing the old array needs care with stale values.', 'Starting a fresh DP row.'),
      N(20, 'Picks the cell c of this row to fill any[c].', 'Every cell gets its own count.', 'c runs over all columns.', 'Blocked cells still get an entry (0) so indexes line up.', 'Filling a DP row.'),
      N(21, 'Sets lo to the leftmost column a sideways jump of length ≤ d can come from.', 'A sideways jump of k columns has length k.', 'Math.max(0, c - d) keeps it on the grid.', 'Without the max the window would start off the grid.', 'A window clamped to the grid.'),
      N(22, 'Sets hi to the rightmost such column.', 'The window is symmetric around c.', 'min(m - 1, c + d).', 'Without the min the window would end off the grid.', 'A window clamped to the grid.'),
      N(23, 'Stores the window sum of fresh (0 for a blocked cell).', 'fresh[c] is "no sideways jump"; the other fresh cells in reach are "one sideways jump", so the whole window is exactly any[c].', 'pre[hi + 1] - pre[lo], plus MOD before % so it stays non-negative.', 'Adding the window and subtracting fresh[c] twice is a common slip.', 'O(1) window sum from prefix sums.'),
      N(25, 'Checks whether there is a row above.', 'On the top row the routes finish instead.', 'The test r > 0 is enough.', 'Running the step on row 0 would read row -1.', 'Stopping at the last layer.'),
      N(26, 'Starts the prefix sums of any with 0.', 'The upward windows sum any.', 'A one-entry array, reused name.', 'A second array name would work too.', 'Prefix sums for range totals.'),
      N(27, 'Walks over the columns to build them.', 'One entry per column.', 'c from 0 to m - 1.', 'reduce could build it in one line.', 'Prefix-sum construction.'),
      N(28, 'Appends the sum of any[0..c].', 'Each prefix is the previous one plus one value.', 'pre[c] + any[c], modulo MOD.', 'Recomputing from scratch costs O(m²).', 'Prefix sums for range totals.'),
      N(30, 'Starts the next row\'s fresh array.', 'It collects routes arriving from this row.', 'A new empty array.', 'Two arrays swapped each row work too.', 'Rolling rows in a grid DP.'),
      N(31, 'Picks the cell c of the row above.', 'Each upper cell pulls from a window below it.', 'c runs over all columns.', 'Pushing from lower cells adds the same amounts.', 'Pull-style DP transition.'),
      N(32, 'Sets lo to the leftmost lower column that can jump up to c.', 'Upward jumps shift at most up columns.', 'Math.max(0, c - up) keeps it on the grid.', 'Using d here would allow jumps longer than d.', 'A window clamped to the grid.'),
      N(33, 'Sets hi to the rightmost such column.', 'The window is symmetric around c.', 'min(m - 1, c + up).', 'Same clamping as lo.', 'A window clamped to the grid.'),
      N(34, 'Stores the arrivals at (r - 1, c), or 0 if blocked.', 'Every route standing in the window can jump up to this open cell.', 'Window sum of any from the prefix array.', 'Summing fresh instead would forbid "sideways, then up".', 'O(1) window sum from prefix sums.'),
      N(38, 'Starts the total over the top row.', 'A route may finish on any open top cell.', 'A let summed next.', 'reduce works in one line.', 'Summing final states.'),
      N(39, 'Walks over the top row\'s columns.', 'Each column adds its finished routes.', 'c runs over all columns.', 'Only one row, so a plain loop is enough.', 'Final sum over end states.'),
      N(40, 'Adds the routes standing on top cell c.', 'any includes routes that end with a sideways jump on the top row.', 'any[c] modulo MOD.', 'Using fresh would miss those routes.', 'Reading the answer.'),
      N(42, 'Returns the number of routes.', 'Every finished route was counted exactly once.', 'total reduced modulo MOD.', 'Nothing else is needed.', 'Returning the final answer.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(m)', reason: 'Each row does four passes of m cells with O(1) work each; only a few arrays of length m are kept.' },
  },
  teaching: {
    statement: 'A climbing wall is a grid: "." cells can be stood on and "#" cells cannot. A route starts on an open cell of the bottom row and ends on an open cell of the top row. Each move goes either sideways along the same row or up exactly one row, to an open cell, and its straight-line length (Euclidean distance between cell positions) may be at most d. Two sideways moves may never come one right after the other. Count the different routes (sequences of cells), modulo 1,000,000,007.',
    inputFormat: 'grid: rows of "." and "#", top row first, all the same length. d: the longest allowed move.',
    outputFormat: 'One number: the number of routes, modulo 1,000,000,007.',
    intuition: 'A route visits each row once or twice: it arrives (from below, or by starting there), then may make one sideways jump. So two counts per cell are enough: routes that just arrived, and routes standing there after the optional sideways jump. Each count is a sum over a window of the row below or the same row.',
    bruteForce: 'Depth-first search from every open bottom cell through every legal move, adding one whenever the walk stands on the top row. The number of routes grows exponentially.',
    optimal: 'Row-by-row DP with two counts per cell; window sums come from prefix sums, so each row costs O(m) and the whole grid O(n·m).',
    edgeCases: ['A single row: each open cell is a route on its own, and so is each sideways jump between two open cells within d.', 'A single column: the only route is straight up, and any "#" breaks it.', 'd = 1: upward moves must go straight up.', 'A blocked top row (or bottom row) gives 0.'],
    mistakes: ['Allowing two sideways moves in a row.', 'Using d as the upward window: a diagonal jump is longer than its column shift.', 'Forgetting that a route may end with a sideways jump on the top row.', 'Subtracting prefix sums under a modulo without adding MOD first.'],
    hints: ['How many cells of one row can a route use at most?', 'What do you need to know about a cell to continue the count: just the cell, or also how the route got there?', 'Each new count is a sum over a range of columns. How can a range sum be O(1)?'],
    interview: 'Clarify that routes are counted as sequences of cells, that the start and end are any open cells of the bottom and top rows, and how distance is measured. Show the two-state row DP, then add prefix sums to remove the factor d.',
  },
  examples: [
    { name: 'All open, long jumps', raw: { grid: '..., ...', d: '2' }, why: 'Every cell is open and diagonal jumps fit, so routes multiply from one row to the next.' },
    { name: 'Walls force a detour', raw: { grid: '#., .., .#', d: '1' }, why: 'With d = 1 upward moves go straight up, so the only route steps sideways on the middle row to get under the open top cell.' },
    { name: 'One row', raw: { grid: '.#.', d: '2' }, why: 'Start and end are on the same row: each open cell alone, plus the jumps 0→2 and 2→0.' },
    { name: 'One column with a wall', raw: { grid: '., #, .', d: '3' }, why: 'A move goes up only one row, so the "#" in the middle blocks every route: 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_ROWS);
    const m = randInt(rand, 1, Math.min(MAX_COLS, Math.floor(MAX_CELLS / n)));
    const wall = rand() < 0.3 ? 0 : 0.3;
    const rows = Array.from({ length: n }, (): string => Array.from({ length: m }, (): string => (rand() < wall ? '#' : '.')).join(''));
    return { grid: rows.join(', '), d: S(randInt(rand, 1, MAX_D)) };
  },
});
