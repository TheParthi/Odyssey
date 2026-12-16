import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly grid: number[][];
  readonly k: number;
}

const MAX = 4;

function parseGrid(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('grid', 'Enter the grid: one row per line (or rows separated by ;), whole numbers separated by spaces or commas.');
  if (lines.length > MAX) return err('grid', `The grid has ${S(lines.length)} rows; the limit is ${S(MAX)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^\d+$/.test(p) || Number(p) < 1 || Number(p) > 99);
    if (bad !== undefined) return err('grid', `Row ${S(i + 1)}: "${bad}" is not a whole number from 1 to 99.`);
    if (parts.length > MAX) return err('grid', `Row ${S(i + 1)} has ${S(parts.length)} numbers; the limit is ${S(MAX)}.`);
    if (i > 0 && parts.length !== rows[0]?.length) return err('grid', `Row ${S(i + 1)} has ${S(parts.length)} numbers; row 1 has ${S(rows[0]?.length ?? 0)}. Every row must be the same width.`);
    rows.push(parts.map(Number));
  }
  return { ok: true, input: rows };
}

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

/** The grid; cells above k are greyed out, `lit` cells are on, and `extra` (when given) is appended as "value | run". */
function picture(input: In, lit: (r: number, c: number) => boolean, current: readonly [number, number] | null, extra: number[][] | null, deps: ReadonlyArray<readonly [number, number]>, depsLabel: string): Viz {
  const cells = input.grid.map((row, r) => row.map((x, c) => {
    const run = extra?.[r]?.[c];
    return run === undefined ? S(x) : `${S(x)} | ${S(run)}`;
  }));
  const tones = input.grid.map((row, r) => row.map((x, c) => (x > input.k ? ('off' as const) : lit(r, c) ? ('on' as const) : ('plain' as const))));
  return gridViz(cells, { tones, current, deps, depsLabel });
}

const header = solveNote(
  'counts the submatrices whose largest value is at most k and whose every row reads from left to right without ever going up',
  'grid and k',
  'A plain function is enough; the grid is only read and one count comes back.',
  'Counting rectangles in a table that satisfy a per-row rule, such as runs of falling readings under a threshold.',
);

export const findSortedSubmatricesWithMaximumElementAtMostK = problem<In, number>({
  id: 'find-sorted-submatrices-with-maximum-element-at-most-k',
  title: 'Find Sorted Submatrices With Maximum Element at Most K',
  source: restCredit(923, 'Find Sorted Submatrices With Maximum Element at Most K', [
    tufPage('find-sorted-submatrices-with-maximum-element-at-most-k', 'Find Sorted Submatrices With Maximum Element at Most K'),
    doocs(3359, 'Find Sorted Submatrices With Maximum Element at Most K'),
    leetcode('find-sorted-submatrices-with-maximum-element-at-most-k', 3359, 'Find Sorted Submatrices With Maximum Element at Most K'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0923'],
  fields: [
    { name: 'grid', label: 'Grid', hint: `1 to ${S(MAX)} rows, one per line (or separated by ;). Each row has the same 1 to ${S(MAX)} whole numbers from 1 to 99.`, multiline: true },
    { name: 'k', label: 'Limit k', hint: 'A whole number from 1 to 99: every value in a counted submatrix must be at most k.' },
  ],
  limits: `Up to ${S(MAX)} × ${S(MAX)} cells, values 1–99, k from 1 to 99. (The original allows 1000 × 1000 cells with values up to 10⁹; a small grid keeps every rectangle visible.)`,
  parse(raw): Parsed<In> {
    const g = parseGrid(raw['grid']);
    if (!g.ok) return g;
    const k = intValue(raw['k'], 'k', 1, 99);
    if (!k.ok) return k;
    return { ok: true, input: { grid: g.input, k: k.input } };
  },
  oracle({ grid, k }) {
    const m = grid.length;
    const n = grid[0]?.length ?? 0;
    let count = 0;
    for (let a = 0; a < m; a++) {
      for (let b = a; b < m; b++) {
        for (let c = 0; c < n; c++) {
          for (let d = c; d < n; d++) {
            let ok = true;
            for (let r = a; r <= b && ok; r++) {
              const row = grid[r] ?? [];
              for (let x = c; x <= d; x++) {
                const here = row[x] ?? 0;
                if (here > k || (x > c && (row[x - 1] ?? 0) < here)) ok = false;
              }
            }
            if (ok) count++;
          }
        }
      }
    }
    return count;
  },
  format: (o) => S(o),
  pic(v, input) {
    const r1 = num(v['r1']);
    const c1 = num(v['c1']);
    const r2 = num(v['r2']);
    const limit = num(v['limit']);
    const m = input.grid.length;
    const n = input.grid[0]?.length ?? 0;
    if (r1 === null || c1 === null || r1 >= m || c1 >= n) return picture(input, () => false, null, null, [], 'cells in the rectangle being counted');
    const bottom = r2 === null || r2 >= m ? r1 : r2;
    const width = limit ?? 0;
    return picture(input, (r, c) => r >= r1 && r <= bottom && c >= c1 && c < c1 + width, [r1, c1], null, [], 'cells in the rectangle being counted');
  },
  brute: {
    name: 'Every top-left corner, growing downwards',
    idea: 'Fix the top-left corner. Go down one row at a time; in each row measure how far a run of values at most k, never rising, reaches to the right from the corner\'s column. The narrowest run so far is how many rectangles end on this row. Each row\'s run is measured afresh, so the work is about m²·n² cell checks.',
    watch: ['total', 'r1', 'c1', 'r2', 'w', 'limit'],
    listing: `function solve({ grid, k }) {
  const m = grid.length;
  const n = grid[0].length;
  let total = 0;
  let r1 = 0;
  let c1 = 0;
  let r2 = 0;
  let w = 0;
  let limit = 0;
  for (r1 = 0; r1 < m; r1++) {
    for (c1 = 0; c1 < n; c1++) {
      limit = n - c1;
      for (r2 = r1; r2 < m; r2++) {
        w = 0;
        while (c1 + w < n && grid[r2][c1 + w] <= k && (w === 0 || grid[r2][c1 + w - 1] >= grid[r2][c1 + w])) {
          w++;
        }
        limit = Math.min(limit, w);
        if (limit === 0) {
          break;
        }
        total += limit;
      }
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows in m.', 'Row loops run up to m.', 'grid.length counts the rows.', 'Reading grid.length each time also works but is noisier.', 'Any loop over a matrix.'),
      N(3, 'Stores the number of columns in n.', 'Every row has the same width, so row 0 tells it.', 'grid[0].length counts the entries of the first row.', 'Reading each row\'s own length is only needed for ragged grids.', 'Any loop over a matrix.'),
      N(4, 'Starts the count of valid submatrices at 0.', 'Rectangles are added as they are found.', 'A plain running total.', 'Collecting rectangles in a list would only be needed to print them.', 'Counting problems.'),
      N(5, 'Declares r1, the top row of the rectangles being counted.', 'Declaring it outside the loop lets the picture show it.', 'Overwritten by the loop straight away.', 'for (let r1 ...) is the usual form.', 'Loops whose counter is watched.'),
      N(6, 'Declares c1, the left column of the rectangles.', 'Top row and left column together fix the corner.', 'Overwritten by the loop straight away.', 'for (let c1 ...) is the usual form.', 'Loops whose counter is watched.'),
      N(7, 'Declares r2, the bottom row being tried.', 'Rectangles grow downward from the corner one row at a time.', 'Overwritten by the loop straight away.', 'for (let r2 ...) is the usual form.', 'Loops whose counter is watched.'),
      N(8, 'Declares w, the run length measured in the current row.', 'The run says how wide a rectangle can be in this row.', 'Reset to 0 for every row.', 'Precomputing all runs once is what the faster version does.', 'Measuring a stretch of valid cells.'),
      N(9, 'Declares limit, the narrowest run among the rows so far.', 'Every row of a rectangle must fit, so the narrowest row decides the width.', 'Reset for every corner.', 'Recomputing the minimum from scratch each row would repeat work.', 'Running minimum over rows.'),
      N(10, 'Picks every possible top row r1.', 'Each rectangle has exactly one top row.', 'r1 runs from 0 to m - 1.', 'Fixing the bottom row instead is the mirror image.', 'Enumerating rectangles by a corner.'),
      N(11, 'Picks every possible left column c1.', 'With r1 this fixes the top-left corner.', 'c1 runs from 0 to n - 1.', 'Fixing the right edge instead would need runs to the left.', 'Enumerating rectangles by a corner.'),
      N(12, 'Starts limit at the widest possible width, n - c1.', 'Before any row is measured, any width up to the right edge is allowed.', 'The number of columns from c1 to the end.', 'Infinity would also work but prints poorly.', 'Seeding a running minimum.'),
      N(13, 'Grows the rectangle downward, one bottom row r2 at a time.', 'Each bottom row gives a new set of rectangles with this corner.', 'r2 runs from r1 down to the last row.', 'Trying every bottom row from scratch would lose the running minimum.', 'Extending a rectangle row by row.'),
      N(14, 'Resets w for the new row.', 'Each row\'s run is measured on its own.', 'w = 0 before scanning right.', 'Reusing the previous row\'s value would be wrong.', 'Starting a fresh scan.'),
      N(15, 'Keeps going while the next cell is at most k and not larger than the one to its left.', 'Only such a run can be part of a valid row.', 'The first cell needs only the k test; later ones also need the non-rising test.', 'Checking the whole rectangle cell by cell is slower still.', 'Measuring a run with a condition per step.'),
      N(16, 'Extends the run by one cell.', 'This cell keeps the row valid.', 'w increases by one with ++.', 'Collecting the cells would only be needed to show them.', 'Advancing a scan.'),
      N(18, 'Narrows limit to this row\'s run if it is shorter.', 'A rectangle down to r2 can only be as wide as its narrowest row.', 'Math.min of limit and w.', 'An if comparison does the same.', 'Running minimum.'),
      N(19, 'Checks whether no width is left.', 'If even one column fails, no deeper rectangle with this corner can work.', 'Compares limit with 0.', 'Continuing would only add zeros.', 'Stopping early once nothing more can count.'),
      N(20, 'Stops growing downward for this corner.', 'Every deeper rectangle would include the failing cell.', 'break leaves the r2 loop.', 'Letting the loop finish wastes steps.', 'Pruning a search.'),
      N(22, 'Adds limit rectangles: widths 1 to limit, all ending on row r2.', 'Each width from 1 to limit gives one valid rectangle with this corner and bottom row.', 'total grows by limit.', 'Looping over widths and adding one each time gives the same count.', 'Counting a family of rectangles at once.'),
      N(26, 'Returns the total count.', 'Every corner and every bottom row has been tried.', 'total is returned as is.', 'Returning the list of rectangles is a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(m²·n²)', space: 'O(1)', reason: 'There are m·n corners, each grows through up to m rows, and each row\'s run scan can take up to n steps; only a few counters are stored.' },
  },
  optimal: {
    name: 'Row runs, then a monotonic stack per column',
    idea: 'First compute, for every cell, run: how many cells starting there and going right stay at most k without rising. Then fix the left column j. A rectangle with left column j, top t and bottom b is valid for every width up to the smallest run among rows t..b. So the count for column j is the sum, over all row ranges, of their minimum run, which a monotonic stack adds up in one pass down the column.',
    watch: ['total', 'i', 'j', 'run', 'st', 'acc', 'cur'],
    pic(v, input) {
      const run = Array.isArray(v['run']) ? (v['run'] as unknown[]).map(nums) : null;
      const i = num(v['i']);
      const j = num(v['j']);
      const m = input.grid.length;
      const n = input.grid[0]?.length ?? 0;
      const ok = i !== null && j !== null && i >= 0 && i < m && j >= 0 && j < n;
      const st = nums(v['st']);
      return picture(input, () => false, ok ? [i, j] : null, run, j !== null && j < n ? st.map((r) => [r, j] as const) : [], 'rows on the stack (value | run)');
    },
    listing: `function solve({ grid, k }) {
  const m = grid.length;
  const n = grid[0].length;
  const run = grid.map((row) => row.map(() => 0));
  let total = 0;
  let i = 0;
  let j = 0;
  let st = [];
  let acc = [];
  let cur = 0;
  for (i = 0; i < m; i++) {
    for (j = n - 1; j >= 0; j--) {
      if (grid[i][j] > k) {
        run[i][j] = 0;
      } else if (j + 1 < n && grid[i][j] >= grid[i][j + 1]) {
        run[i][j] = run[i][j + 1] + 1;
      } else {
        run[i][j] = 1;
      }
    }
  }
  for (j = 0; j < n; j++) {
    st = [];
    acc = [];
    for (i = 0; i < m; i++) {
      while (st.length > 0 && run[st[st.length - 1]][j] >= run[i][j]) {
        st.pop();
        acc.pop();
      }
      if (st.length === 0) {
        cur = run[i][j] * (i + 1);
      } else {
        cur = acc[acc.length - 1] + run[i][j] * (i - st[st.length - 1]);
      }
      st.push(i);
      acc.push(cur);
      total += cur;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows in m.', 'Row loops run up to m.', 'grid.length counts the rows.', 'Reading grid.length each time also works but is noisier.', 'Any loop over a matrix.'),
      N(3, 'Stores the number of columns in n.', 'Every row has the same width, so row 0 tells it.', 'grid[0].length counts the entries of the first row.', 'Reading each row\'s own length is only needed for ragged grids.', 'Any loop over a matrix.'),
      N(4, 'Makes run, a table of zeros the same shape as the grid.', 'run[i][j] will be how far a valid stretch reaches right from cell (i, j).', 'Maps every row to a row of zeros.', 'Storing runs in the grid itself would destroy the input.', 'Precomputing per-cell reach before counting.'),
      N(5, 'Starts the count of valid submatrices at 0.', 'Each column adds its share.', 'A plain running total.', 'A BigInt would be needed for the full-size original, not here.', 'Counting problems.'),
      N(6, 'Declares i, the row index.', 'Declaring it outside the loops lets the picture show it.', 'Overwritten by each loop.', 'for (let i ...) is the usual form.', 'Loops whose counter is watched.'),
      N(7, 'Declares j, the column index.', 'Used for the run table and then as the left edge.', 'Overwritten by each loop.', 'for (let j ...) is the usual form.', 'Loops whose counter is watched.'),
      N(8, 'Declares st, the stack of row indices for one column.', 'Its rows have strictly increasing runs from bottom to top of the stack.', 'Reset for every column.', 'Scanning upward for each row instead costs O(m) per row.', 'Monotonic stacks over a histogram.'),
      N(9, 'Declares acc, a count stored beside each stack entry.', 'acc for a row is how many valid rectangles have that row as their bottom, in this column.', 'Kept in step with st: pushed and popped together.', 'Storing pairs in one stack is equivalent.', 'Carrying partial sums on a monotonic stack.'),
      N(10, 'Declares cur, the count for the current bottom row.', 'It is computed, stored on the stack, and added to the total.', 'Overwritten for every row.', 'Inlining it would repeat a long expression three times.', 'Holding an intermediate result.'),
      N(11, 'Goes through every row to fill its runs.', 'Each row\'s runs depend only on that row.', 'i runs from 0 to m - 1.', 'The order of rows does not matter here.', 'Filling a per-row table.'),
      N(12, 'Goes through the columns from right to left.', 'A cell\'s run builds on the run of the cell to its right.', 'j starts at n - 1 and goes down to 0.', 'Left to right would need the right neighbour before it exists.', 'Suffix computations along a row.'),
      N(13, 'Checks whether the cell is above k.', 'Such a cell can be in no rectangle at all.', 'Compares grid[i][j] with k.', 'Marking it with -1 would need extra checks later.', 'Blocking cells that break a rule.'),
      N(14, 'Sets the run to 0.', 'No valid stretch starts at a blocked cell.', 'A plain assignment.', 'The table already holds 0, but writing it keeps the rule visible.', 'Recording a barrier.'),
      N(15, 'Checks whether the run can continue into the right neighbour.', 'The row must not rise, so the cell must be at least its right neighbour; the neighbour\'s own run already accounts for k.', 'Tests that a right neighbour exists and is not larger.', 'Checking k for the neighbour again is unneeded: its run is 0 if it is blocked.', 'Extending runs along a row.'),
      N(16, 'Sets the run to one more than the neighbour\'s run.', 'This cell joins the stretch that starts to its right.', 'run[i][j + 1] + 1.', 'Rescanning to the right is what the brute force does.', 'Suffix recurrence on a row.'),
      N(18, 'Sets the run to 1: only this cell.', 'It is at most k, but the next cell rises or does not exist.', 'A plain assignment.', 'Treating the last column as a special case first would split the logic.', 'Base case of a run.'),
      N(22, 'Fixes j as the left column of the rectangles being counted.', 'Every rectangle has exactly one left column.', 'j runs from 0 to n - 1.', 'Fixing the right column would need runs to the left instead.', 'Reducing a 2-D count to many 1-D counts.'),
      N(23, 'Empties the stack for this column.', 'Each column is its own histogram of runs.', 'A fresh empty array.', 'Clearing with length = 0 also works.', 'Resetting per-pass state.'),
      N(24, 'Empties the partial counts in step with the stack.', 'acc entries belong to st entries.', 'A fresh empty array.', 'Clearing with length = 0 also works.', 'Resetting per-pass state.'),
      N(25, 'Takes each row i as the bottom of the rectangles.', 'Counting by bottom row covers every rectangle once.', 'i runs down the column.', 'Fixing the top row would be the mirror image.', 'Sweeping a histogram.'),
      N(26, 'Checks whether the row on top of the stack has a run at least as long as row i.', 'Such a row can never again be the smallest in a range that reaches down to row i or below.', 'Compares run values in column j.', 'Keeping equal runs with > also works, just with longer stacks.', 'Keeping a monotonic stack in order.'),
      N(27, 'Pops that row off the stack.', 'Row i now limits every range passing through it.', 'pop removes the top index.', 'Leaving it would break the increasing order.', 'Pruning a monotonic stack.'),
      N(28, 'Pops its partial count too.', 'acc must stay in step with st.', 'pop removes the matching count.', 'A stack of pairs would pop both at once.', 'Keeping parallel stacks aligned.'),
      N(30, 'Checks whether no row above has a smaller run.', 'Then row i\'s run is the minimum for every top row from 0 to i.', 'An empty stack means no smaller run above.', 'A sentinel entry at the bottom would remove this case.', 'Handling the bottom of a monotonic stack.'),
      N(31, 'Counts run[i][j] widths for each of the i + 1 top rows.', 'Every range ending at row i has row i\'s run as its minimum.', 'run[i][j] * (i + 1).', 'Adding row by row would give the same number slowly.', 'Sum of range minimums ending here.'),
      N(33, 'Reuses the count of the nearest row above with a smaller run, then adds row i\'s share.', 'Top rows above that row see the same minimum as before; the rows between it and i see run[i][j].', 'acc top plus run[i][j] times the distance to that row.', 'Recomputing every range\'s minimum is the slow way.', 'Sum of subarray minimums with a monotonic stack.'),
      N(35, 'Pushes row i onto the stack.', 'It may limit ranges ending further down.', 'push adds the index.', 'Pushing the run value would lose the distance information.', 'Growing a monotonic stack.'),
      N(36, 'Pushes row i\'s count beside it.', 'Rows below will build on it.', 'push appends cur to acc.', 'Recomputing it later would repeat work.', 'Carrying partial sums.'),
      N(37, 'Adds row i\'s count to the total.', 'These are all valid rectangles with left column j and bottom row i.', 'total grows by cur.', 'Summing acc at the end of each column gives the same total.', 'Accumulating an answer.'),
      N(40, 'Returns the total count.', 'Every left column and bottom row has been counted.', 'total is returned as is.', 'The full-size original needs a 64-bit total; JavaScript numbers are fine here.', 'The end of a counting sweep.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'Runs are filled once per cell; for each column every row is pushed and popped at most once. The run table takes m·n slots and the stacks up to m.' },
  },
  teaching: {
    statement: 'You get a grid of positive whole numbers and a limit k. Count the rectangular blocks of neighbouring cells (submatrices) in which no value exceeds k and every row, read from left to right, never goes up: each value is at most the one before it.',
    inputFormat: 'grid: rows of equal length, one per line or separated by ;. k: the limit.',
    outputFormat: 'One whole number: how many submatrices meet both rules (a single cell counts if it is at most k).',
    intuition: 'Only the rows have an ordering rule, so each row can be judged on its own: from a cell, how far right does a valid stretch reach? A rectangle is valid exactly when every one of its rows reaches across its full width, so the narrowest row decides. Fix the left column and the problem turns into summing minimums over row ranges, a classic monotonic-stack job.',
    bruteForce: 'For every top-left corner, grow downward, measuring each row\'s valid stretch afresh and keeping the narrowest: about m²·n² work.',
    optimal: 'Precompute every cell\'s rightward run, then for each column sum the minimum run over all row ranges with a monotonic stack: O(m·n).',
    edgeCases: ['A single cell: 1 if it is at most k, else 0.', 'Every value above k: the answer is 0.', 'Equal neighbours count as not rising, so a row of equal values is valid.', 'The original allows a 1000 × 1000 grid, so the count needs 64-bit integers there.'],
    mistakes: ['Requiring rows to be non-decreasing instead of non-increasing.', 'Checking columns for order too; only rows have that rule.', 'Popping with > instead of >= and then double counting, or mixing the two inconsistently.'],
    hints: ['If you fix the left column, how wide can a rectangle be in each row?', 'For a fixed column, you need the sum of the minimum over every range of rows. Which structure handles "nearest smaller value above"?'],
    interview: 'Clarify the direction of sorting and whether columns matter. Reduce to per-row runs, then to "count rectangles in a histogram", and use the sum-of-subarray-minimums stack. Mention the answer can exceed 32 bits at full size.',
  },
  examples: [
    { name: 'Mixed grid with a blocked cell', raw: { grid: '7 5 8 2\n6 6 3 1\n9 4 4 8', k: '7' }, why: 'The 8s and the 9 are above k, the 6 → 6 and 4 → 4 pairs show that equal neighbours are allowed; runs differ row by row, so the stack pops.' },
    { name: 'Single cell above k', raw: { grid: '12', k: '5' }, why: 'The smallest grid, and its only cell is blocked: the answer is 0.' },
    { name: 'Rising rows', raw: { grid: '1 2 3; 2 3 4', k: '9' }, why: 'Every row rises, so only single cells and vertical strips one column wide count.' },
    { name: 'Everything valid', raw: { grid: '4 3; 4 2; 3 1', k: '4' }, why: 'Every row falls and every value is at most k, so every one of the 18 submatrices counts.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX);
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.5 ? 5 : 30;
    const rows = Array.from({ length: m }, () => {
      const row = Array.from({ length: n }, () => randInt(rand, 1, hi));
      if (rand() < 0.4) row.sort((a, b) => b - a);
      return row.join(' ');
    });
    return { grid: rows.join('; '), k: S(randInt(rand, 1, hi)) };
  },
});
