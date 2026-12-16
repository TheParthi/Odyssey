import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly grid: string[];
  readonly r: number;
  readonly c: number;
  readonly maxLeft: number;
  readonly maxRight: number;
}

const header = solveNote(
  'counts the cells reachable from (r, c) with at most maxLeft left moves and maxRight right moves, up and down being free',
  'grid, r, c, maxLeft and maxRight',
  'A plain function over a grid of strings keeps every reached cell and its left-move count visible.',
  'Grid reachability where some kinds of move are rationed and others are free.',
);

const inGrid = (g: ReadonlyArray<string>, y: unknown, x: unknown): y is number =>
  typeof y === 'number' && typeof x === 'number' && y >= 0 && x >= 0 && y < g.length && x < (g[0]?.length ?? 0);

function picture(v: Vars, input: In): Viz {
  const g = input.grid;
  const unreached = g.length * (g[0]?.length ?? 0);
  const lefts = Array.isArray(v['lefts']) ? (v['lefts'] as number[][]) : null;
  const cells = g.map((row, y) =>
    [...row].map((ch, x): string => {
      if (ch === '*') return '*';
      const used = lefts?.[y]?.[x];
      return used === undefined || used >= unreached ? '' : `L${S(used)} R${S(used + x - input.c)}`;
    }),
  );
  const tones = g.map((row, y) =>
    [...row].map((ch, x): 'off' | 'on' | 'done' | 'plain' => {
      if (ch === '*') return 'off';
      if (y === input.r && x === input.c) return 'on';
      const used = lefts?.[y]?.[x];
      return used !== undefined && used < unreached ? 'done' : 'plain';
    }),
  );
  const current = inGrid(g, v['y'], v['x']) ? ([v['y'], v['x'] as number] as const) : null;
  const deps: Array<readonly [number, number]> = [];
  if (inGrid(g, v['ny'], v['nx'])) deps.push([v['ny'], v['nx'] as number]);
  return gridViz(cells, { tones, current, deps, depsLabel: 'Lk Rm: fewest left moves k found so far and the right moves m that then follow; * is an obstacle' });
}

export const labyrinthIi = problem<In, number>({
  id: 'labyrinth-ii',
  title: 'Labyrinth-II',
  source: restCredit(1221, 'Labyrinth-II', [tufPage('labyrinth-ii', 'Labyrinth-II')]),
  family: 'graph',
  catalogueIds: ['t1221'],
  fields: [
    { name: 'grid', label: 'Grid', hint: 'One row per line, 1 to 3 rows of 1 to 4 characters, all the same width. "." is free, "*" is an obstacle.', multiline: true },
    { name: 'r', label: 'Start row r', hint: 'Row of the start cell, counted from 0. The start must be ".".' },
    { name: 'c', label: 'Start column c', hint: 'Column of the start cell, counted from 0.' },
    { name: 'maxLeft', label: 'maxLeft', hint: 'Most left moves allowed in total, 0 to 1000000000.' },
    { name: 'maxRight', label: 'maxRight', hint: 'Most right moves allowed in total, 0 to 1000000000.' },
  ],
  limits: '1–3 rows and 1–4 columns (the original allows 2000 × 2000); maxLeft and maxRight from 0 to 10^9 as in the original; the start cell is free.',
  parse(raw): Parsed<In> {
    const lines = (raw['grid'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('grid', 'Enter the grid, one row per line, using . and *.');
    if (lines.length > 3) return err('grid', `${S(lines.length)} rows is over the limit of 3.`);
    const width = lines[0]?.length ?? 0;
    if (width > 4) return err('grid', `${S(width)} columns is over the limit of 4.`);
    for (const [i, l] of lines.entries()) {
      if (!/^[.*]+$/.test(l)) return err('grid', `Row ${S(i + 1)} may only contain . and *.`);
      if (l.length !== width) return err('grid', `Row ${S(i + 1)} has ${S(l.length)} cells; row 1 has ${S(width)}. Every row must be the same width.`);
    }
    const r = intValue(raw['r'], 'r', 0, lines.length - 1);
    if (!r.ok) return r;
    const c = intValue(raw['c'], 'c', 0, width - 1);
    if (!c.ok) return c;
    if (lines[r.input]?.[c.input] !== '.') return err('r', `The start cell (${S(r.input)}, ${S(c.input)}) is an obstacle; it must be ".".`);
    const ml = intValue(raw['maxLeft'], 'maxLeft', 0, 1_000_000_000);
    if (!ml.ok) return ml;
    const mr = intValue(raw['maxRight'], 'maxRight', 0, 1_000_000_000);
    if (!mr.ok) return mr;
    return { ok: true, input: { grid: lines, r: r.input, c: c.input, maxLeft: ml.input, maxRight: mr.input } };
  },
  oracle({ grid, r, c, maxLeft, maxRight }) {
    const R = grid.length;
    const C = grid[0]?.length ?? 0;
    const capL = Math.min(maxLeft, R * C);
    const capR = Math.min(maxRight, R * C);
    const seen = new Set<string>();
    const cells = new Set<string>();
    const stack: Array<[number, number, number, number]> = [[r, c, 0, 0]];
    seen.add(`${S(r)},${S(c)},0,0`);
    while (stack.length > 0) {
      const top = stack.pop();
      if (top === undefined) break;
      const [y, x, usedL, usedR] = top;
      cells.add(`${S(y)},${S(x)}`);
      const next: Array<[number, number, number, number]> = [
        [y - 1, x, usedL, usedR],
        [y + 1, x, usedL, usedR],
        [y, x - 1, usedL + 1, usedR],
        [y, x + 1, usedL, usedR + 1],
      ];
      for (const [ny, nx, nl, nr] of next) {
        if (ny < 0 || nx < 0 || ny >= R || nx >= C || grid[ny]?.[nx] !== '.') continue;
        if (nl > capL || nr > capR) continue;
        const key = `${S(ny)},${S(nx)},${S(nl)},${S(nr)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        stack.push([ny, nx, nl, nr]);
      }
    }
    return cells.size;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Repeated sweeps that relax the fewest left moves',
    idea: 'For each cell keep the fewest left moves needed to reach it. Sweep the whole grid again and again, pushing each reached cell\'s count to its free neighbours (+1 only for a left step), until a sweep changes nothing. Because right moves = left moves + (column - c) on every path, the fewest lefts also give the fewest rights.',
    watch: ['rows', 'cols', 'unreached', 'lefts', 'changed', 'y', 'x', 'count', 'used'],
    listing: `function solve({ grid, r, c, maxLeft, maxRight }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const unreached = rows * cols;
  const lefts = grid.map((line) => [...line].map(() => unreached));
  lefts[r][c] = 0;
  let changed = true;
  while (changed) {
    changed = false;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (lefts[y][x] === unreached) {
          continue;
        }
        if (y > 0 && grid[y - 1][x] === '.' && lefts[y][x] < lefts[y - 1][x]) {
          lefts[y - 1][x] = lefts[y][x];
          changed = true;
        }
        if (y + 1 < rows && grid[y + 1][x] === '.' && lefts[y][x] < lefts[y + 1][x]) {
          lefts[y + 1][x] = lefts[y][x];
          changed = true;
        }
        if (x + 1 < cols && grid[y][x + 1] === '.' && lefts[y][x] < lefts[y][x + 1]) {
          lefts[y][x + 1] = lefts[y][x];
          changed = true;
        }
        if (x > 0 && grid[y][x - 1] === '.' && lefts[y][x] + 1 < lefts[y][x - 1]) {
          lefts[y][x - 1] = lefts[y][x] + 1;
          changed = true;
        }
      }
    }
  }
  let count = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const used = lefts[y][x];
      if (used < unreached && used <= maxLeft && used + x - c <= maxRight) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows, rows.', 'Every bounds check on a row index compares with it.', 'grid holds one string per row, so its length is the row count.', 'Reading grid.length in each check would work but repeats itself.', 'Caching the size of a grid before scanning it.'),
      N(3, 'Stores the number of columns, cols.', 'Every bounds check on a column index compares with it.', 'All rows share one width, so the first row gives it.', 'Checking each row\'s own length only matters for ragged grids.', 'Caching the size of a grid before scanning it.'),
      N(4, 'Picks the marker unreached, the number of cells.', 'A cell never reached must look worse than any real count of left moves.', 'A route with the fewest lefts never repeats a cell, so it needs fewer lefts than there are cells.', 'Infinity also works but prints badly in the variables panel.', 'Choosing a safe "infinite" value for a shortest-path table.'),
      N(5, 'Builds lefts: the fewest left moves known for each cell, all unreached.', 'The sweeps lower these numbers until they are the true minimum.', 'One number per character of every row, shaped like the grid.', 'Tracking rights as well is unnecessary: rights follow from lefts and the column.', 'Setting up a distance table for a shortest-path search.'),
      N(6, 'Sets the start cell to 0 left moves.', 'You stand there already, so no move is needed.', 'r and c index the start cell in the table.', 'Every other cell stays unreached until a sweep reaches it.', 'Seeding the source of a shortest-path search.'),
      N(7, 'Sets changed to true so the first sweep runs.', 'The loop below repeats while the last sweep improved something.', 'A boolean flag checked by the while loop.', 'A for loop with a fixed number of sweeps would need a proven bound.', 'Repeat-until-stable loops such as Bellman-Ford.'),
      N(8, 'Repeats sweeps while the last one changed a count.', 'A sweep with no change means every count is final.', 'The loop condition reads the flag set during the sweep.', 'Stopping after rows × cols sweeps is also safe but always slow.', 'Relaxing until a fixed point is reached.'),
      N(9, 'Clears changed at the start of this sweep.', 'Only an improvement during this sweep should cause another one.', 'Any relaxation below sets it back to true.', 'Counting the improvements instead of a flag gives the same stop rule.', 'Resetting a progress flag per pass.'),
      N(10, 'Visits every row y.', 'Any reached cell may improve a neighbour.', 'y runs from 0 to rows - 1.', 'Visiting only cells that changed last time is the queue idea of the optimal version.', 'Scanning a grid row by row.'),
      N(11, 'Visits every column x of row y.', 'Any reached cell may improve a neighbour.', 'x runs from 0 to cols - 1.', 'One loop over y · cols + x does the same with arithmetic.', 'Scanning a grid cell by cell.'),
      N(12, 'Checks whether this cell is still unreached.', 'An unreached cell (or an obstacle) has nothing to pass on.', 'Obstacles are never written, so they stay at the marker too.', 'Testing for "*" separately would add a second check for the same skip.', 'Skipping cells without a known distance.'),
      N(13, 'Skips this cell.', 'There is no count to push to its neighbours yet.', 'continue moves on to the next column.', 'Wrapping the four pushes in an if would add nesting.', 'Guard clauses inside a scan.'),
      N(15, 'Checks the cell above: inside, free, and improved by this count.', 'Moving up is free, so it can be reached with the same number of lefts.', 'The bounds test comes first so the grid is never read outside.', 'Writing a helper for the four directions hides the cost difference.', 'Relaxing an edge of weight 0.'),
      N(16, 'Gives the cell above this cell\'s left count.', 'An up move adds no left moves.', 'The table entry is overwritten with the smaller value.', 'Taking Math.min would hide whether anything changed.', 'Relaxing a shortest-path estimate.'),
      N(17, 'Notes that this sweep improved something.', 'Another sweep is needed in case the change spreads further.', 'The flag becomes true.', 'Ignoring it would end the search too early.', 'Reporting progress in a fixed-point loop.'),
      N(19, 'Checks the cell below: inside, free, and improved by this count.', 'Moving down is free, so the left count carries over unchanged.', 'y + 1 < rows keeps the read inside the grid.', 'Padding the grid with obstacles would remove the bounds tests.', 'Relaxing an edge of weight 0.'),
      N(20, 'Gives the cell below this cell\'s left count.', 'A down move adds no left moves.', 'The table entry is overwritten with the smaller value.', 'Taking Math.min would hide whether anything changed.', 'Relaxing a shortest-path estimate.'),
      N(21, 'Notes that this sweep improved something.', 'The improvement may let further cells improve too.', 'The flag becomes true.', 'Ignoring it would end the search too early.', 'Reporting progress in a fixed-point loop.'),
      N(23, 'Checks the cell to the right: inside, free, and improved.', 'A right move adds no left moves; rights are counted later from the column.', 'x + 1 < cols keeps the read inside the row.', 'Counting rights here too would need a second table for the same fact.', 'Relaxing an edge of weight 0.'),
      N(24, 'Gives the right-hand cell this cell\'s left count.', 'Its right moves will be lefts + (its column - c), so fewer lefts also means fewer rights.', 'The table entry is overwritten with the smaller value.', 'Storing pairs (lefts, rights) is unnecessary because of that identity.', 'Relaxing a shortest-path estimate.'),
      N(25, 'Notes that this sweep improved something.', 'The improvement may spread to more cells.', 'The flag becomes true.', 'Ignoring it would end the search too early.', 'Reporting progress in a fixed-point loop.'),
      N(27, 'Checks the cell to the left: inside, free, and improved by one more left.', 'A left move is the only move that spends a left.', 'The candidate is this count plus 1.', 'Treating left as free would ignore the limit that makes the problem.', 'Relaxing an edge of weight 1.'),
      N(28, 'Gives the left-hand cell this count plus one.', 'Reaching it this way costs one extra left move.', 'The table entry is overwritten with the smaller value.', 'Taking Math.min would hide whether anything changed.', 'Relaxing a shortest-path estimate.'),
      N(29, 'Notes that this sweep improved something.', 'The new count may improve cells further along.', 'The flag becomes true.', 'Ignoring it would end the search too early.', 'Reporting progress in a fixed-point loop.'),
      N(34, 'Starts the answer, count, at 0.', 'The cells within both budgets are counted next.', 'A plain counter.', 'Counting during the sweeps fails: counts still drop later.', 'Counting after a search has settled.'),
      N(35, 'Visits every row y again.', 'Every cell must be judged against the limits.', 'y runs from 0 to rows - 1.', 'Filtering a flattened table does the same in one expression.', 'Scanning a grid row by row.'),
      N(36, 'Visits every column x of row y.', 'Every cell must be judged against the limits.', 'x runs from 0 to cols - 1.', 'Filtering a flattened table does the same in one expression.', 'Scanning a grid cell by cell.'),
      N(37, 'Reads used, the fewest left moves to reach this cell.', 'Both limits are checked with this one number.', 'A plain read from the settled table.', 'Reading lefts[y][x] three times in the condition is harder to read.', 'Naming a value before testing it.'),
      N(38, 'Checks reached, lefts within maxLeft, and rights within maxRight.', 'Rights on any route = lefts + (x - c), so the fewest lefts also give the fewest rights.', 'used + x - c is the matching number of right moves.', 'Searching routes with their own right counts is what the oracle does, much more slowly.', 'Checking two budgets that are tied by an identity.'),
      N(39, 'Counts this cell as reachable.', 'Its best route keeps within both budgets.', 'count grows by one.', 'Collecting the cells in a list would allow printing them too.', 'Tallying cells that pass a test.'),
      N(43, 'Returns count, the number of reachable cells.', 'The start cell always passes, so the answer is at least 1.', 'The tally is the answer.', 'Returning the table would answer a different question.', 'Returning a count from a grid search.'),
    ],
    complexity: { time: 'O((R·C)²)', space: 'O(R·C)', reason: 'Each sweep costs R·C cells with four checks, and a count can take up to R·C sweeps to travel along a winding route; one table of R·C numbers is kept.' },
  },
  optimal: {
    name: '0-1 breadth-first search on left moves',
    idea: 'Up, down and right cost nothing; left costs 1. A 0-1 BFS keeps a deque: a cell reached for free goes to the front, one reached with a left move goes to the back, so cells come out in order of fewest lefts and each count settles in O(R·C). Then rights = lefts + (column - c) decides the right budget.',
    watch: ['rows', 'cols', 'unreached', 'lefts', 'moves', 'deque', 'y', 'x', 'dy', 'dx', 'cost', 'ny', 'nx', 'count', 'used'],
    listing: `function solve({ grid, r, c, maxLeft, maxRight }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const unreached = rows * cols;
  const lefts = grid.map((line) => [...line].map(() => unreached));
  lefts[r][c] = 0;
  const moves = [[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 1]];
  const deque = [[r, c]];
  while (deque.length > 0) {
    const [y, x] = deque.shift();
    for (const [dy, dx, cost] of moves) {
      const ny = y + dy;
      const nx = x + dx;
      if (ny < 0 || nx < 0 || ny >= rows || nx >= cols || grid[ny][nx] === '*') {
        continue;
      }
      if (lefts[y][x] + cost < lefts[ny][nx]) {
        lefts[ny][nx] = lefts[y][x] + cost;
        if (cost === 0) {
          deque.unshift([ny, nx]);
        } else {
          deque.push([ny, nx]);
        }
      }
    }
  }
  let count = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const used = lefts[y][x];
      if (used < unreached && used <= maxLeft && used + x - c <= maxRight) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows, rows.', 'Every bounds check on a row index compares with it.', 'grid holds one string per row, so its length is the row count.', 'Reading grid.length in each check would work but repeats itself.', 'Caching the size of a grid before searching it.'),
      N(3, 'Stores the number of columns, cols.', 'Every bounds check on a column index compares with it.', 'All rows share one width, so the first row gives it.', 'Checking each row\'s own length only matters for ragged grids.', 'Caching the size of a grid before searching it.'),
      N(4, 'Picks the marker unreached, the number of cells.', 'An unreached cell must compare worse than any real left count.', 'A route with the fewest lefts never repeats a cell, so it needs fewer lefts than there are cells.', 'Infinity also works but prints badly in the variables panel.', 'Choosing a safe "infinite" value for a distance table.'),
      N(5, 'Builds lefts: the fewest left moves known per cell, all unreached.', 'The search lowers each entry to its true minimum.', 'One number per character of every row, shaped like the grid.', 'A second table for rights is unnecessary: rights follow from lefts and the column.', 'Setting up a distance table for 0-1 BFS.'),
      N(6, 'Sets the start cell to 0 left moves.', 'You stand there already, so no move is needed.', 'r and c index the start cell in the table.', 'Every other cell stays unreached until the search reaches it.', 'Seeding the source of a shortest-path search.'),
      N(7, 'Lists the four moves as [row change, column change, left cost].', 'Only the left move spends a left; the others cost 0.', 'Each entry is [dy, dx, cost]; left is [0, -1, 1].', 'Four copied blocks would hide that the moves differ only in cost.', 'Weighted direction tables for grid searches.'),
      N(8, 'Puts the start cell in the deque.', 'The search spreads out from the start.', 'The deque holds [row, column] pairs.', 'A priority queue (Dijkstra) also works but costs a log factor.', 'Seeding a 0-1 breadth-first search.'),
      N(9, 'Keeps going while cells are waiting.', 'Every reachable cell gets its fewest lefts before the deque empties.', 'deque.length > 0 means work remains.', 'Stopping early is impossible: every cell is counted.', 'The main loop of 0-1 BFS.'),
      N(10, 'Takes the front cell, y and x.', 'The front always holds a cell with the fewest lefts still waiting.', 'shift removes the first pair; a real deque does this in O(1).', 'Taking from the back would break the order and need repeated work.', 'Popping the front of a deque.'),
      N(11, 'Tries each move with its dy, dx and cost.', 'Every neighbour may be reached more cheaply from here.', 'Destructuring splits each table entry.', 'Separate if blocks per direction say the same in more lines.', 'Expanding a cell in a grid search.'),
      N(12, 'Computes the neighbour\'s row, ny.', 'The move changes the row by dy.', 'A plain addition.', 'Computing it inside the condition would repeat it.', 'Stepping to a neighbouring cell.'),
      N(13, 'Computes the neighbour\'s column, nx.', 'The move changes the column by dx.', 'A plain addition.', 'Computing it inside the condition would repeat it.', 'Stepping to a neighbouring cell.'),
      N(14, 'Checks whether the neighbour is outside the grid or an obstacle.', 'Such cells can never be entered.', 'The bounds tests run first, so the grid is only read inside.', 'Padding the grid with obstacles removes the bounds tests.', 'Filtering neighbours in a grid search.'),
      N(15, 'Skips this move.', 'There is no free cell to reach that way.', 'continue jumps to the next move.', 'Nesting the rest inside an else adds indentation.', 'Guard clauses inside a loop.'),
      N(17, 'Checks whether this route gives the neighbour fewer lefts.', 'Only an improvement is worth recording and spreading.', 'Current count plus the move\'s cost is compared with the stored one.', 'A visited flag alone is wrong here: a later pop can still be cheaper.', 'Relaxing an edge in 0-1 BFS.'),
      N(18, 'Stores the neighbour\'s new, smaller left count.', 'This is now its best known number of lefts.', 'lefts[y][x] + cost is written into the table.', 'Math.min would hide whether the deque needs the cell.', 'Relaxing a shortest-path estimate.'),
      N(19, 'Checks whether the move was free.', 'Free moves go to the front and left moves to the back, keeping the deque sorted.', 'cost is 0 for up, down and right, 1 for left.', 'One plain queue for both would mix counts and break the order.', 'The 0-1 BFS placement rule.'),
      N(20, 'Puts the neighbour at the front of the deque.', 'It has the same count as the cell just taken, the smallest waiting.', 'unshift adds at the front (O(1) in a real deque).', 'Pushing it to the back would let larger counts jump ahead.', 'Front insertion for weight-0 edges.'),
      N(22, 'Puts the neighbour at the back of the deque.', 'Its count is one more, so it waits behind every equal-count cell.', 'push adds at the end.', 'Putting it in front would process a larger count too early.', 'Back insertion for weight-1 edges.'),
      N(27, 'Starts the answer, count, at 0.', 'The cells within both budgets are counted next.', 'A plain counter.', 'Counting inside the search fails: counts can still drop later.', 'Counting after a search has settled.'),
      N(28, 'Visits every row y.', 'Every cell must be judged against the limits.', 'y runs from 0 to rows - 1.', 'Filtering a flattened table does the same in one expression.', 'Scanning a grid row by row.'),
      N(29, 'Visits every column x of row y.', 'Every cell must be judged against the limits.', 'x runs from 0 to cols - 1.', 'Filtering a flattened table does the same in one expression.', 'Scanning a grid cell by cell.'),
      N(30, 'Reads used, the fewest left moves to reach this cell.', 'Both limits are checked with this one number.', 'A plain read from the settled table.', 'Reading lefts[y][x] three times in the condition is harder to read.', 'Naming a value before testing it.'),
      N(31, 'Checks reached, lefts within maxLeft, and rights within maxRight.', 'Rights on any route = lefts + (x - c), so the fewest lefts also give the fewest rights.', 'used + x - c is the matching number of right moves.', 'Tracking rights separately in the search gives the same numbers twice.', 'Checking two budgets that are tied by an identity.'),
      N(32, 'Counts this cell as reachable.', 'Its best route keeps within both budgets.', 'count grows by one.', 'Collecting the cells in a list would allow printing them too.', 'Tallying cells that pass a test.'),
      N(36, 'Returns count, the number of reachable cells.', 'The start cell always passes, so the answer is at least 1.', 'The tally is the answer.', 'Returning the table would answer a different question.', 'Returning a count from a grid search.'),
    ],
    complexity: { time: 'O(R·C)', space: 'O(R·C)', reason: 'With a real deque each cell is settled after a constant number of pushes and expanded with four checks; the table and deque hold O(R·C) entries.' },
  },
  teaching: {
    statement: 'A grid has free cells "." and obstacles "*". You stand on the free cell in row r, column c (both counted from 0). You may step up, down, left or right onto free cells inside the grid. Up and down steps are unlimited, but in total you may make at most maxLeft steps to the left and at most maxRight steps to the right. Count the cells you can reach, the start included.',
    inputFormat: 'grid: one row per line of . and *. r, c: the start cell. maxLeft, maxRight: the two budgets (0 to 10^9).',
    outputFormat: 'One whole number: how many cells can be reached.',
    intuition: 'On any route, rights - lefts equals how far the column moved: rights = lefts + (x - c). So a route with the fewest left moves to a cell also has the fewest right moves. Find the fewest lefts per cell (a shortest path where left costs 1 and every other move costs 0), then check both budgets with that one number.',
    bruteForce: 'Search over states (row, column, lefts used, rights used) explodes with the budgets. A better brute force keeps only the fewest lefts per cell and sweeps the grid until nothing improves: O((R·C)²).',
    optimal: '0-1 BFS: free moves push to the front of a deque, left moves to the back. Each cell\'s fewest lefts settle in O(R·C); then count cells with lefts <= maxLeft and lefts + (x - c) <= maxRight.',
    edgeCases: ['A 1 × 1 grid: only the start, answer 1.', 'maxLeft and maxRight both 0: only the start\'s own column, by up and down moves.', 'Budgets near 10^9: nothing overflows because the counts never exceed the number of cells.', 'A start boxed in by obstacles: answer 1.'],
    mistakes: ['Plain BFS with a visited flag: the first arrival may use more lefts than a later, roundabout one.', 'Tracking lefts and rights as separate shortest paths, which double-counts the work; one decides the other.', 'Forgetting that the start counts as reached.'],
    hints: ['On a route that ends in column x, how are the left and right moves related?', 'If left costs 1 and other moves cost 0, which shortest-path method fits weights of only 0 and 1?'],
    interview: 'State the identity rights = lefts + (x - c) first; it reduces two budgets to one shortest path. Then name 0-1 BFS (deque) as the O(R·C) tool, and mention Dijkstra as the slower but safe alternative.',
  },
  examples: [
    { name: 'Left budget runs out', raw: { grid: '....\n.*..\n....', r: '0', c: '2', maxLeft: '1', maxRight: '1' }, why: 'Column 0 needs two left moves, so only columns 1 to 3 count: 8 cells (one of them is an obstacle).' },
    { name: 'Boxed in', raw: { grid: '.*.\n*.*\n.*.', r: '1', c: '1', maxLeft: '0', maxRight: '0' }, why: 'Obstacles on all four sides and zero budgets: only the start, 1.' },
    { name: 'Single cell', raw: { grid: '.', r: '0', c: '0', maxLeft: '0', maxRight: '0' }, why: 'The smallest grid: the answer is 1.' },
    { name: 'Huge budgets', raw: { grid: '..*.\n*...', r: '0', c: '0', maxLeft: '1000000000', maxRight: '1000000000' }, why: 'Budgets near the 32-bit limit never bind: all 6 free cells are reachable.' },
    { name: 'Winding back', raw: { grid: '...\n**.\n...', r: '0', c: '0', maxLeft: '1', maxRight: '2' }, why: 'Going right twice, down twice, then left once reaches 6 cells; the last cell would need a second left move.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, 3);
    const cols = randInt(rand, 1, 4);
    const wall = rand() < 0.3 ? 0.1 : 0.3;
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, (): string => (rand() < wall ? '*' : '.')));
    const r = randInt(rand, 0, rows - 1);
    const c = randInt(rand, 0, cols - 1);
    const row = g[r];
    if (row !== undefined) row[c] = '.';
    const budget = (): number => (rand() < 0.1 ? randInt(rand, 0, 1_000_000_000) : randInt(rand, 0, 3));
    return { grid: g.map((x) => x.join('')).join('\n'), r: S(r), c: S(c), maxLeft: S(budget()), maxRight: S(budget()) };
  },
});
