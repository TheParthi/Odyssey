import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly grid: number[][];
  readonly k: number;
}

const TITLE = 'Minimum Increments to Equalize Grid';
const MAX = 4;

const header = solveNote(
  'returns the fewest k × k block increments that make every cell equal, or -1 when no number of them can',
  'grid and k',
  'A plain function is enough: the answer is one number built from a single sweep over the cells.',
  'Levelling a height map or image with a fixed-size stamp that can only add.',
);

function parseGrid(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('grid', 'Enter the grid: rows separated by ; (or new lines), whole numbers in a row separated by spaces or commas.');
  if (lines.length > MAX) return err('grid', `The grid has ${S(lines.length)} rows; the limit is ${S(MAX)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^-?\d+$/.test(p) || Math.abs(Number(p)) > 9);
    if (bad !== undefined) return err('grid', `Row ${S(i + 1)}: "${bad}" is not a whole number from -9 to 9.`);
    if (parts.length > MAX) return err('grid', `Row ${S(i + 1)} has ${S(parts.length)} numbers; the limit is ${S(MAX)}.`);
    if (i > 0 && parts.length !== rows[0]?.length) return err('grid', `Row ${S(i + 1)} has ${S(parts.length)} numbers but row 1 has ${S(rows[0]?.length ?? 0)}. Every row must be the same width.`);
    rows.push(parts.map((p): number => (Number(p) === 0 ? 0 : Number(p))));
  }
  return { ok: true, input: rows };
}

/** A grid of numbers with the cell the step is on lit and the tile corners marked. */
function picture(cells: ReadonlyArray<ReadonlyArray<number>>, input: In, v: Vars): Viz {
  const m = input.grid.length;
  const n = input.grid[0]?.length ?? 0;
  const k = input.k;
  const r = v['r'];
  const c = v['c'];
  const at = typeof r === 'number' && typeof c === 'number' && r >= 0 && r < m && c >= 0 && c < n ? ([r, c] as const) : null;
  return gridViz(
    cells.map((row) => row.map((x) => S(x))),
    {
      current: at,
      tones: cells.map((row, i) => row.map((_, j): 'plain' | 'on' | 'done' => (at !== null && at[0] === i && at[1] === j ? 'on' : i <= m - k && j <= n - k ? 'done' : 'plain'))),
      depsLabel: 'shaded cells can be the top-left corner of a k × k block',
    },
  );
}

export const minimumIncrementsToEqualizeGrid = problem<In, number>({
  id: 'minimum-increments-to-equalize-grid',
  title: TITLE,
  source: restCredit(1330, TITLE, [tufPage('minimum-increments-to-equalize-grid', TITLE)]),
  family: 'array',
  catalogueIds: ['t1330'],
  fields: [
    { name: 'grid', label: 'grid', hint: 'Rows separated by ; — whole numbers from -9 to 9. Up to 4 rows and 4 columns.' },
    { name: 'k', label: 'k', hint: 'Block side, from 1 up to the smaller of the row and column counts.' },
  ],
  limits: '1–4 rows and 1–4 columns, values -9 to 9, 1 ≤ k ≤ min(rows, columns). (The original allows 1000 × 1000 grids with values ±10^5, so the answer needs 64-bit integers; a small grid keeps every block visible.)',
  parse(raw): Parsed<In> {
    const g = parseGrid(raw['grid']);
    if (!g.ok) return g;
    const m = g.input.length;
    const n = g.input[0]?.length ?? 0;
    const k = intValue(raw['k'], 'k', 1, MAX);
    if (!k.ok) return k;
    if (k.input > Math.min(m, n)) return err('k', `k (${S(k.input)}) must not exceed the smaller side of the grid (${S(Math.min(m, n))}).`);
    return { ok: true, input: { grid: g.input, k: k.input } };
  },
  oracle({ grid, k }) {
    const m = grid.length;
    const n = grid[0]?.length ?? 0;
    const xa: number[][] = grid.map((row) => row.map((): number => 0));
    const xb: number[][] = grid.map((row) => row.map((): number => 0));
    let fixed: number | null = null;
    let lo = -Infinity;
    let hi = Infinity;
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < n; c++) {
        let ca = 0;
        let cb = 0;
        for (let i = Math.max(0, r - k + 1); i <= r; i++) {
          for (let j = Math.max(0, c - k + 1); j <= c; j++) {
            if (i <= m - k && j <= n - k && !(i === r && j === c)) {
              ca += xa[i]?.[j] ?? 0;
              cb += xb[i]?.[j] ?? 0;
            }
          }
        }
        const na = -(grid[r]?.[c] ?? 0) - ca;
        const nb = 1 - cb;
        if (r <= m - k && c <= n - k) {
          (xa[r] as number[])[c] = na;
          (xb[r] as number[])[c] = nb;
          if (nb > 0) lo = Math.max(lo, Math.ceil(-na / nb));
          else if (nb < 0) hi = Math.min(hi, Math.floor(-na / nb));
          else if (na < 0) return -1;
        } else if (nb === 0) {
          if (na !== 0) return -1;
        } else {
          if (na % nb !== 0) return -1;
          const t = -na / nb;
          if (fixed !== null && fixed !== t) return -1;
          fixed = t;
        }
      }
    }
    let sa = 0;
    let sb = 0;
    for (let r = 0; r <= m - k; r++) {
      for (let c = 0; c <= n - k; c++) {
        sa += xa[r]?.[c] ?? 0;
        sb += xb[r]?.[c] ?? 0;
      }
    }
    let t: number;
    if (fixed !== null) t = fixed;
    else if (sb >= 0) t = lo;
    else t = hi;
    if (!Number.isFinite(t) || t < lo || t > hi) return -1;
    return sa + sb * t + 0;
  },
  format: (o) => S(o),
  pic: (v, input) => picture(Array.isArray(v['cur']) ? (v['cur'] as number[][]) : input.grid, input, v),
  brute: {
    name: 'Simulate on a copy, raising the target when forced',
    idea: 'Pick a target T (start at the largest cell). Walk the possible block corners row by row: the corner cell can now only be changed by its own block, so stamp exactly T - value there. Then check every cell. If some cell ended above T, T must grow by that much, so raise it and start over; a cell below T, or the same cell failing twice, means it is impossible.',
    watch: ['m', 'n', 'target', 'failed', 'cur', 'ops', 'bad', 'x', 'over', 'r', 'c', 'i', 'j'],
    listing: `function solve({ grid, k }) {
  const m = grid.length;
  const n = grid[0].length;
  let target = Math.max(...grid.flat());
  const failed = new Set();
  let cur = grid;
  let ops = 0;
  let bad = -1;
  let x = 0;
  let over = 0;
  while (true) {
    cur = grid.map((row) => row.slice());
    ops = 0;
    bad = -1;
    for (let r = 0; r <= m - k && bad < 0; r++) {
      for (let c = 0; c <= n - k && bad < 0; c++) {
        x = target - cur[r][c];
        if (x < 0) {
          bad = r * n + c;
        } else if (x > 0) {
          ops += x;
          for (let i = r; i < r + k; i++) {
            for (let j = c; j < c + k; j++) {
              cur[i][j] += x;
            }
          }
        }
      }
    }
    for (let r = 0; r < m && bad < 0; r++) {
      for (let c = 0; c < n && bad < 0; c++) {
        if (cur[r][c] !== target) {
          bad = r * n + c;
        }
      }
    }
    if (bad < 0) {
      return ops;
    }
    over = cur[Math.floor(bad / n)][bad % n] - target;
    if (over < 0 || failed.has(bad)) {
      return -1;
    }
    failed.add(bad);
    target += over;
  }
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows into m.', 'Block corners may only sit in rows 0 to m - k.', 'grid.length is the row count.', 'Reading grid.length each time works but is longer to read.', 'Any grid scan that needs its bounds.'),
      N(3, 'Reads the number of columns into n.', 'Block corners may only sit in columns 0 to n - k.', 'All rows have the same width, so row 0 tells it.', 'Reading each row\'s length is only needed for ragged grids.', 'Any grid scan that needs its bounds.'),
      N(4, 'Starts the target at the largest cell.', 'Blocks only add, so the final common value can never be below the largest cell.', 'Math.max over the flattened grid.', 'Starting lower would only fail and be raised again.', 'Choosing the smallest value worth trying first.'),
      N(5, 'Creates an empty set of cells that already forced a raise.', 'A cell that fails twice cannot be fixed by raising, which proves the answer is -1.', 'Cells are stored as one number r * n + c.', 'Counting restarts with a fixed cap would be a guess, not a proof.', 'Detecting a loop that makes no progress.'),
      N(6, 'Declares the working copy of the grid.', 'It is replaced with a fresh copy on every attempt.', 'Starts as the input so the name exists before the loop.', 'Declaring it inside the loop works but hides it at the loop header.', 'Holding the state of one simulation.'),
      N(7, 'Declares the operation count for an attempt.', 'Each attempt counts its own block stamps.', 'Reset to 0 at the top of every attempt.', 'Keeping one count across attempts would add up failed tries.', 'Per-attempt tallies.'),
      N(8, 'Declares the failing cell, -1 meaning none.', 'Both scans stop as soon as one cell is wrong.', 'A cell is stored as r * n + c.', 'A pair [r, c] works too but needs two comparisons.', 'Flagging the first failure in a scan.'),
      N(9, 'Declares the stamp count for the current corner.', 'It is reused for every corner of every attempt.', 'Starts at 0; set before each use.', 'A const inside the loop would be shorter but hidden between corners.', 'Reusing one scratch value.'),
      N(10, 'Declares how far the failing cell is above the target.', 'That amount is exactly how much the target must grow.', 'Starts at 0; set after a failure.', 'Recomputing it in each check would repeat the same read.', 'Carrying a correction to the next attempt.'),
      N(11, 'Repeats attempts until one succeeds or proves impossible.', 'Each restart has a strictly larger target, and a cell can only cause one restart.', 'The loop is left only by a return.', 'A for loop with a counter would need a bound that is hard to justify.', 'Retry loops whose exit is decided inside.'),
      N(12, 'Makes a fresh copy of the grid.', 'Every attempt starts from the original values.', 'Each row is copied with slice.', 'Changing grid itself would ruin the next attempt.', 'Simulating on scratch data.'),
      N(13, 'Resets the operation count.', 'A new attempt has made no stamps yet.', 'ops is set back to 0.', 'Subtracting the old count is error-prone.', 'Per-attempt reset.'),
      N(14, 'Clears the failing cell.', 'Nothing has failed in this attempt yet.', 'bad = -1 means no failure.', 'Using null would need a different check in the loops.', 'Per-attempt reset.'),
      N(15, 'Walks the rows where a block can start.', 'A block starting below row m - k would hang off the grid.', 'Stops early once a cell has failed.', 'Scanning all rows would stamp blocks that cannot exist.', 'Row-major sweep over block corners.'),
      N(16, 'Walks the columns where a block can start.', 'A block starting right of column n - k would hang off the grid.', 'Stops early once a cell has failed.', 'Visiting columns first would also work if done consistently.', 'Row-major sweep over block corners.'),
      N(17, 'Works out how many stamps this corner needs.', 'Blocks with later corners never cover this cell, so its own block is its last chance.', 'x = target minus the current value.', 'Stamping fewer now would leave the cell short forever.', 'Greedy choices forced by a sweep order.'),
      N(18, 'Checks whether the corner is already above the target.', 'Blocks cannot subtract, so this attempt cannot work.', 'A negative x means the cell overshot.', 'Clamping x to 0 would hide a cell that can never match.', 'Detecting a forced failure.'),
      N(19, 'Remembers the corner that overshot.', 'The target may need to grow by the overshoot.', 'Stores r * n + c; the loops then stop.', 'Returning -1 at once would miss targets that are simply too low.', 'Recording the first failure.'),
      N(20, 'Handles a corner that still needs stamps.', 'x > 0 means the corner is below the target.', 'Taken only when x is positive; x = 0 needs nothing.', 'Running the stamp loops for x = 0 would waste steps.', 'Skipping no-op work.'),
      N(21, 'Adds this corner\'s stamps to the operation count.', 'Each stamp is one operation.', 'ops grows by x, the stamp count.', 'Counting cell by cell would multiply by k².', 'Tallying operations.'),
      N(22, 'Walks the rows of the k × k block.', 'Every cell of the block gets the same stamps.', 'i runs from r to r + k - 1.', 'A 2D difference array would avoid this loop; here it shows each cell change.', 'Applying a rectangle update directly.'),
      N(23, 'Walks the columns of the k × k block.', 'Every cell of the block gets the same stamps.', 'j runs from c to c + k - 1.', 'Same as above: direct updates keep the simulation easy to follow.', 'Applying a rectangle update directly.'),
      N(24, 'Adds x to one cell of the block.', 'x stamps of the block raise each covered cell by x.', 'cur[i][j] grows by x.', 'Adding 1 x times would be the same with more steps.', 'Rectangle increments.'),
      N(30, 'Walks every row to check the result.', 'Cells that are not corners were only changed by other blocks.', 'Skipped entirely once a corner has failed.', 'Checking only corners would miss the edge cells.', 'Verifying a simulation.'),
      N(31, 'Walks every column to check the result.', 'Every cell must equal the target.', 'Stops at the first mismatch.', 'Collecting all mismatches is not needed: one is enough to act on.', 'Verifying a simulation.'),
      N(32, 'Checks whether this cell differs from the target.', 'Every cell must end exactly equal.', 'A strict !== comparison.', 'Checking only cells above the target would miss cells left short.', 'Equality check per cell.'),
      N(33, 'Remembers the cell that differs.', 'Whether it is above or below decides what happens next.', 'Stores r * n + c; the loops then stop.', 'Storing the difference here would duplicate the line below.', 'Recording the first failure.'),
      N(37, 'Checks whether the attempt worked.', 'No failure means every cell equals the target.', 'bad is still -1.', 'Re-scanning the grid would repeat the check above.', 'Deciding success after a simulation.'),
      N(38, 'Returns the number of stamps used.', 'This is the smallest target that works, and a larger target always costs more stamps.', 'ops is returned as it stands.', 'Trying larger targets too would only find larger counts.', 'Returning the first feasible answer of an increasing search.'),
      N(40, 'Measures how far the failing cell is above the target.', 'A cell above the target can only be matched by raising the target that much.', 'Reads the cell from bad and subtracts the target.', 'Raising by 1 each time would work but take many more attempts.', 'Computing a forced correction.'),
      N(41, 'Checks whether the failure can never be fixed.', 'A cell below the target only falls further behind as the target grows, and a cell failing twice did not move with the target.', 'over < 0 or a repeat in failed.', 'Retrying forever would never end for an impossible grid.', 'Proving impossibility in a retry loop.'),
      N(42, 'Returns -1: no target works.', 'No number of block stamps can make the cells equal.', 'Leaves the loop with -1.', 'Throwing an error would not match the expected output.', 'Reporting an impossible instance.'),
      N(44, 'Remembers that this cell caused a raise.', 'If it fails again, raising did not help it.', 'Adds the cell number to the set.', 'A boolean grid would work as well.', 'Marking visited states.'),
      N(45, 'Raises the target by the overshoot.', 'That is the smallest new target this cell can accept.', 'target grows by over, then the loop starts a new attempt.', 'Jumping higher could skip the cheapest working target.', 'Raising a lower bound to a forced value.'),
    ],
    complexity: { time: 'O(m·n·(m·n + k²))', space: 'O(m·n)', reason: 'Each cell can force at most one restart, and each attempt stamps up to m·n blocks of k² cells; the copy holds the grid.' },
  },
  optimal: {
    name: 'One sweep with 2D prefix sums; the target enters linearly',
    idea: 'Sweep once with the largest cell as the target, keeping a 2D prefix sum of the stamps so each cell\'s coverage is four reads. Raising the target by δ adds δ to the corners of the non-overlapping k × k tiling and to the cells the tiling misses, and changes nothing else. So those cells decide δ: missed cells force it, otherwise the most negative tiling corner sets it.',
    watch: ['m', 'n', 'top', 'P', 'ops', 'tiles', 'low', 'shift', 'r', 'c', 'r1', 'c1', 'base', 'need'],
    listing: `function solve({ grid, k }) {
  const m = grid.length;
  const n = grid[0].length;
  const top = Math.max(...grid.flat());
  const P = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  let ops = 0;
  let tiles = 0;
  let low = Infinity;
  let shift = null;
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      const r1 = Math.max(0, r - k + 1);
      const c1 = Math.max(0, c - k + 1);
      const base = P[r][c + 1] + P[r + 1][c] - P[r][c];
      const need = top - grid[r][c] - (base - P[r1][c + 1] - P[r + 1][c1] + P[r1][c1]);
      if (r <= m - k && c <= n - k) {
        P[r + 1][c + 1] = base + need;
        ops += need;
        if (r % k === 0 && c % k === 0) {
          tiles++;
          low = Math.min(low, need);
        } else if (need < 0) {
          return -1;
        }
      } else {
        P[r + 1][c + 1] = base;
        if (r < m - m % k && c < n - n % k) {
          if (need !== 0) {
            return -1;
          }
        } else if (shift === null) {
          shift = -need;
        } else if (shift !== -need) {
          return -1;
        }
      }
    }
  }
  if (shift === null) {
    shift = -low;
  }
  if (low + shift < 0) {
    return -1;
  }
  return ops + shift * tiles;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows into m.', 'Block corners may only sit in rows 0 to m - k.', 'grid.length is the row count.', 'Reading grid.length each time works but is longer to read.', 'Any grid scan that needs its bounds.'),
      N(3, 'Reads the number of columns into n.', 'Block corners may only sit in columns 0 to n - k.', 'All rows have the same width, so row 0 tells it.', 'Reading each row\'s length is only needed for ragged grids.', 'Any grid scan that needs its bounds.'),
      N(4, 'Uses the largest cell as the trial target.', 'Everything below is computed for this target and then corrected by a shift.', 'Math.max over the flattened grid.', 'Any fixed number works because the sweep is linear; the maximum keeps values readable.', 'Solving for one parameter value, then adjusting.'),
      N(5, 'Builds an (m + 1) × (n + 1) prefix-sum table of zeros.', 'P[r][c] will hold the total stamps at corners above and left of (r, c).', 'An extra row and column of zeros remove edge checks.', 'Summing the k × k window directly costs k² reads per cell.', '2D range sums that grow cell by cell.'),
      N(6, 'Starts the stamp count for the trial target at zero.', 'The final answer is this count plus the shift times the tiling size.', 'A plain running sum.', 'Summing P at the end would give the same number.', 'Accumulating a total during a sweep.'),
      N(7, 'Starts the count of tiling corners at zero.', 'Raising the target by one adds one stamp at each of these corners.', 'Counted as the sweep meets them.', 'The formula (floor(m / k)) · (floor(n / k)) gives the same value.', 'Measuring how the cost grows with a parameter.'),
      N(8, 'Starts the smallest tiling-corner stamp count at Infinity.', 'The shift must lift the most negative corner to zero.', 'Infinity loses to any real number in Math.min.', 'Starting at 0 would wrongly force a shift when all corners are positive.', 'Running minima over a sweep.'),
      N(9, 'Marks the forced shift as unknown.', 'Only cells missed by the tiling can force it.', 'null means no such cell has been seen.', 'Using NaN would make comparisons harder to read.', 'A value that is set once and then checked.'),
      N(10, 'Walks the rows top to bottom.', 'Stamps for a cell depend only on corners above or to its left.', 'r runs over every row.', 'Any other order would read stamps that are not decided yet.', 'Row-major sweeps for greedy grid decisions.'),
      N(11, 'Walks the columns left to right.', 'Same reason: earlier corners are settled before this cell.', 'c runs over every column.', 'Right to left would need the sweep mirrored everywhere.', 'Row-major sweeps for greedy grid decisions.'),
      N(12, 'Finds the top row of corners whose block covers this cell.', 'A block at corner row i covers rows i to i + k - 1.', 'Clamped at 0 near the top edge.', 'Leaving it unclamped would read P[-1].', 'Window bounds near an edge.'),
      N(13, 'Finds the left column of corners whose block covers this cell.', 'A block at corner column j covers columns j to j + k - 1.', 'Clamped at 0 near the left edge.', 'Leaving it unclamped would read P[r][-1].', 'Window bounds near an edge.'),
      N(14, 'Computes the prefix sum up to this cell with its own stamps still 0.', 'This cell\'s stamps are not decided yet, but the window sum needs the rest.', 'Standard inclusion-exclusion: above + left - above-left.', 'Storing it now and patching later would need a second write.', 'Building a 2D prefix sum incrementally.'),
      N(15, 'Works out how much this cell still needs for the trial target.', 'Target minus value minus the stamps from blocks already covering it.', 'The window sum is four reads of P.', 'Looping over the k × k window gives the same number in k² steps.', 'Coverage from a 2D prefix sum.'),
      N(16, 'Checks whether this cell can be a block corner.', 'A corner\'s own block is its last chance to change, so its stamp count is forced.', 'r ≤ m - k and c ≤ n - k.', 'Treating every cell as a corner would stamp blocks off the grid.', 'Separating decision cells from check cells.'),
      N(17, 'Stores this corner\'s stamps in the prefix sum.', 'Later cells must see these stamps in their windows.', 'P gets base plus need.', 'Rejecting negatives here would be too early: some corners move with the target.', 'Finishing an incremental prefix-sum cell.'),
      N(18, 'Adds this corner\'s stamps to the count.', 'The total at the trial target is the sum of all corner stamps.', 'ops grows by need, which may be negative for now.', 'Clamping at zero would break the linear correction.', 'Linear bookkeeping.'),
      N(19, 'Checks whether this corner belongs to the k × k tiling.', 'Only tiling corners gain stamps when the target rises; other corners do not.', 'Both coordinates are multiples of k.', 'Tracking how each corner reacts by running a second sweep also works.', 'Spotting which unknowns depend on a parameter.'),
      N(20, 'Counts one more tiling corner.', 'Each adds one stamp per unit of shift.', 'tiles++ adds one to the count.', 'Computing the count by formula at the end is equivalent.', 'Counting the slope of the cost.'),
      N(21, 'Keeps the most negative tiling-corner stamp count.', 'The shift must be at least -low to make every tiling corner non-negative.', 'Math.min with the running low.', 'Storing all corner values and scanning later uses more memory.', 'Running minima over a sweep.'),
      N(22, 'Handles a corner outside the tiling that needs negative stamps.', 'Its stamps do not change with the target, so it can never be fixed.', 'Taken only when need < 0.', 'Waiting until the end would waste the rest of the sweep.', 'Early exit on a permanent failure.'),
      N(23, 'Returns -1: no target works.', 'A block cannot be applied a negative number of times.', 'Leaves the sweep immediately.', 'Throwing would not match the expected output.', 'Reporting an impossible instance.'),
      N(26, 'Copies the prefix sum unchanged for a non-corner cell.', 'No block starts here, so it adds no stamps.', 'P[r + 1][c + 1] gets base unchanged.', 'Skipping the write would leave a zero that breaks later sums.', 'Keeping a prefix-sum table complete.'),
      N(27, 'Checks whether this cell lies inside the tiling.', 'Inside the tiling, raising the target raises this cell\'s coverage by the same amount, so its need never changes.', 'r and c are both below the last full tile edge.', 'Ignoring the tiling would mix up cells that move and cells that do not.', 'Separating fixed constraints from moving ones.'),
      N(28, 'Checks whether this tiled cell is off.', 'Its need is the same for every target, so it must already be 0.', 'A strict need !== 0 test.', 'Hoping a shift fixes it is wrong: shifts cancel out here.', 'Checking a fixed constraint.'),
      N(29, 'Returns -1: no target works.', 'This cell would be off by the same amount for every target.', 'Leaves the sweep immediately.', 'Continuing would only find more of the same.', 'Reporting an impossible instance.'),
      N(31, 'Handles the first cell the tiling misses.', 'Such a cell\'s need grows one for one with the shift, so the shift must be exactly -need.', 'shift is still null, so it is set here.', 'Solving all missed cells together at the end needs extra storage.', 'Fixing a parameter from the first equation.'),
      N(32, 'Fixes the shift.', 'This cell becomes exactly right only with this shift.', 'shift takes the value -need.', 'Taking a minimum here would allow cells to end above the target.', 'Solving one linear equation.'),
      N(33, 'Checks a later missed cell against the fixed shift.', 'All missed cells must agree on the same shift.', 'Taken only when the shift differs.', 'Ignoring a disagreement would return a wrong count.', 'Checking consistency of equations.'),
      N(34, 'Returns -1: the missed cells disagree.', 'No single target satisfies them all.', 'Leaves the sweep immediately.', 'Picking one of the shifts would leave another cell wrong.', 'Reporting an impossible instance.'),
      N(39, 'Checks whether no cell forced the shift.', 'Then the tiling covers the whole grid and any large enough target works.', 'shift is still null.', 'Always using -low would ignore a forced shift.', 'Choosing between a fixed and a free parameter.'),
      N(40, 'Uses the smallest shift that makes every tiling corner non-negative.', 'More shift only adds stamps, so the smallest valid one is cheapest.', 'shift takes the value -low.', 'Any larger shift is valid but costs tiles stamps per unit.', 'Taking the tightest lower bound.'),
      N(42, 'Checks whether some tiling corner is still negative after the shift.', 'A forced shift may be too small for the corners.', 'low + shift < 0.', 'Skipping this check would accept negative stamp counts.', 'Validating the chosen parameter.'),
      N(43, 'Returns -1: the forced target is too low for some corner.', 'That corner would need a negative number of blocks.', 'Leaves the function with -1.', 'Raising the target further would break the missed cells.', 'Reporting an impossible instance.'),
      N(45, 'Returns the stamps at the final target.', 'Each unit of shift adds one stamp at every tiling corner.', 'ops plus shift times tiles.', 'Re-running the sweep at the final target gives the same number in twice the time.', 'Correcting a trial answer by a linear term.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'Each cell costs a constant number of prefix-sum reads; the prefix-sum table holds (m + 1)(n + 1) numbers.' },
  },
  teaching: {
    statement: 'You get a grid of whole numbers (possibly negative) and a block size k. One operation chooses a k × k square that lies fully inside the grid and adds 1 to every cell in it. Return the smallest number of operations that makes all cells equal, or -1 if no number of operations can.',
    inputFormat: 'grid: rows separated by ; with whole numbers in a row separated by spaces or commas. k: the block side, 1 ≤ k ≤ min(rows, columns).',
    outputFormat: 'One number: the fewest operations, or -1.',
    intuition: 'Read the grid top-left to bottom-right. The top-left cell of a possible block can only be changed by blocks whose corner is at or above-left of it, and by the time the sweep reaches it all of those are decided except its own. So once the final value T is fixed, every block count is forced. The only freedom is T, and everything depends on T in a straight line: raising T by one adds one block at each corner of the non-overlapping k × k tiling.',
    bruteForce: 'Try a target T starting at the largest cell, simulate stamping block by block on a copy, and check the result. If a cell ends above T, raise T by that much and start again; a cell below T or the same cell failing twice proves -1. Up to m·n attempts of O(m·n·k²) each.',
    optimal: 'One sweep at T = largest cell with a 2D prefix sum of the stamps gives each corner\'s count and each other cell\'s error. Cells the tiling misses force the shift exactly; corners off the tiling and tiled non-corners must already be valid; tiling corners need the shift to make them non-negative. Answer: stamps + shift × number of tiles. O(m·n).',
    edgeCases: ['k = 1 → every cell is its own block: raise each to the largest value.', 'k equal to both sides → one block covers everything: 0 if all cells are equal, otherwise -1.', 'A single row or column (then k must be 1).', 'Negative values → the target may be below zero; nothing changes in the method.', 'Grid sides not multiples of k → the cells past the last full tile fix the target exactly.', 'Large grids (1000 × 1000, values ±10^5) → the count needs 64-bit integers. Odyssey\'s limits (4 × 4, values -9 to 9) keep every count far below 2^31, so the solutions here return a 32-bit int; at the original limits the totals and the returned answer must be 64-bit.'],
    mistakes: ['Assuming the target is always the largest cell; sometimes it must be higher.', 'Clamping a negative stamp count to 0 instead of reporting -1 or raising the target.', 'Summing each k × k window cell by cell, which is O(m·n·k²) and too slow at 1000 × 1000.', 'Forgetting that blocks must fit inside the grid, so the last k - 1 rows and columns cannot be corners.'],
    hints: ['Sweep row by row: which blocks can still change the cell you are on?', 'If you fix the final value, is the number of blocks at each corner forced?', 'What happens to every forced count if the final value goes up by one?'],
    interview: 'Start with the forced-greedy argument for a fixed target and the 2D difference / prefix-sum trick for coverage. Then point out that the counts are linear in the target, so one sweep plus a correction finds the best target; mention the tiling observation (only tiling corners and uncovered cells react). Ask about the -1 rule and 64-bit totals.',
  },
  examples: [
    { name: 'Target must rise above the maximum', raw: { grid: '9 0 9; 9 0 9', k: '2' }, why: 'At target 9 the middle column needs 9 stamps, which pushes the right column to 18; the cells the tiling misses force target 18, and 9 + 9 = 18 stamps reach it.' },
    { name: 'Single cells (k = 1)', raw: { grid: '3 -2; 0 1', k: '1' }, why: 'Each cell is raised to 3 separately: 0 + 5 + 3 + 2 = 10.' },
    { name: 'One block covering a mismatched grid', raw: { grid: '1 4; 4 1', k: '2' }, why: 'The only block covers every cell, so the differences never change: -1.' },
    { name: 'A missed cell left short', raw: { grid: '1 1 1; 1 1 0', k: '2' }, why: 'The top-right cell forces the target to stay 1, and then the bottom-right cell can never gain anything: -1.' },
    { name: 'A corner that would need negative stamps', raw: { grid: '5 9 9; 5 9 9', k: '2' }, why: 'The second corner is always 4 above what it should be, whatever the target: -1.' },
    { name: 'Grid tiled exactly by blocks', raw: { grid: '2 0 0 2; 2 0 0 2', k: '2' }, why: 'The two middle columns need 2 each; the block with its corner at (0, 1) covers exactly them, so 2 stamps.' },
    { name: 'Forced target too low for a corner', raw: { grid: '5 3 1; 5 3 1', k: '2' }, why: 'The right column forces the target down to 3, but the first corner already holds 5: -1.' },
    { name: 'Single cell', raw: { grid: '-4', k: '1' }, why: 'One cell is already equal to itself: 0.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, rand() < 0.3 ? 2 : MAX);
    const n = randInt(rand, 1, rand() < 0.3 ? 2 : MAX);
    const k = randInt(rand, 1, Math.min(m, n));
    const lo = rand() < 0.3 ? -9 : 0;
    const hi = rand() < 0.5 ? 3 : 9;
    let grid: number[][] = Array.from({ length: m }, (): number[] => Array.from({ length: n }, (): number => randInt(rand, lo, hi)));
    if (rand() < 0.5) {
      const t = randInt(rand, 0, 6);
      const base: number[][] = Array.from({ length: m }, (): number[] => Array.from({ length: n }, (): number => t));
      for (let r = 0; r <= m - k; r++) {
        for (let c = 0; c <= n - k; c++) {
          const s = rand() < 0.5 ? 0 : randInt(rand, 1, 3);
          for (let i = r; i < r + k; i++) for (let j = c; j < c + k; j++) (base[i] as number[])[j] = (base[i]?.[j] ?? 0) - s;
        }
      }
      grid = base.map((row) => row.map((x): number => Math.max(-9, Math.min(9, x))));
    }
    return { grid: grid.map((row) => row.join(' ')).join('; '), k: S(k) };
  },
});
