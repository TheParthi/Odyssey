import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly grid: number[][];
}

const header = solveNote(
  'returns a grid of the smallest possible positive values that keeps every row\'s and column\'s order',
  'grid',
  'A plain function; the input grid is only read and a new grid is returned.',
  'Rank compression with constraints: compressing scores, versions or priorities while keeping their order.',
);

/** Each cell's value is 1 + the largest value among smaller cells in its row or column (memoised recursion). */
function rankByRecursion(grid: ReadonlyArray<ReadonlyArray<number>>): number[][] {
  const m = grid.length;
  const n = grid[0]?.length ?? 0;
  const memo = grid.map((row) => row.map(() => 0));
  const at = (r: number, c: number): number => grid[r]?.[c] ?? 0;
  const rank = (r: number, c: number): number => {
    const known = memo[r]?.[c] ?? 0;
    if (known > 0) return known;
    let best = 0;
    for (let k = 0; k < n; k++) if (at(r, k) < at(r, c)) best = Math.max(best, rank(r, k));
    for (let k = 0; k < m; k++) if (at(k, c) < at(r, c)) best = Math.max(best, rank(k, c));
    const row = memo[r];
    if (row !== undefined) row[c] = best + 1;
    return best + 1;
  };
  return grid.map((row, r) => row.map((_, c) => rank(r, c)));
}

export const minimizeMaximumValueInGrid = problem<In, number[][]>({
  id: 'minimize-maximum-value-in-grid',
  title: 'Minimize Maximum Value in Grid',
  source: restCredit(978, 'Minimize Maximum Value in Grid', [tufPage('minimize-maximum-value-in-grid', 'Minimize Maximum Value in Grid')]),
  family: 'greedy',
  catalogueIds: ['t0978'],
  fields: [{ name: 'grid', label: 'Grid', hint: 'One row per line, whole numbers 1 to 99 separated by commas or spaces. All values different. Up to 4 rows and 4 columns, at most 12 cells.' }],
  limits: 'Up to 4 rows and 4 columns, at most 12 cells, distinct values 1–99. (The original allows up to 100,000 cells with values up to 10^9; twelve keeps every comparison visible.)',
  parse(raw): Parsed<In> {
    const lines = (raw['grid'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('grid', 'Enter at least one row of whole numbers.');
    if (lines.length > 4) return err('grid', `${S(lines.length)} rows is over the limit of 4.`);
    const grid: number[][] = [];
    for (const [i, line] of lines.entries()) {
      const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
      if (!parts.every((p) => /^\d+$/.test(p))) return err('grid', `Row ${S(i + 1)} ("${line}") should hold whole numbers only.`);
      grid.push(parts.map(Number));
    }
    const width = grid[0]?.length ?? 0;
    if (grid.some((row) => row.length !== width)) return err('grid', `Every row must have the same number of values as row 1 (${S(width)}).`);
    if (width > 4) return err('grid', `${S(width)} columns is over the limit of 4.`);
    if (width * grid.length > 12) return err('grid', `${S(width * grid.length)} cells is over the limit of 12.`);
    const all = grid.flat();
    const bad = all.find((x) => x < 1 || x > 99);
    if (bad !== undefined) return err('grid', `${S(bad)} is outside 1 to 99.`);
    if (new Set(all).size !== all.length) return err('grid', 'All values must be different.');
    return { ok: true, input: { grid } };
  },
  oracle: ({ grid }) => rankByRecursion(grid),
  format: (o) => o.map((row) => row.join(' ')).join(' / '),
  pic(v, input) {
    const out = Array.isArray(v['out']) ? (v['out'] as number[][]) : null;
    const cells = input.grid.map((row, r) => row.map((x, c) => {
      const y = out?.[r]?.[c];
      return typeof y === 'number' && y > 0 ? `${S(x)}→${S(y)}` : S(x);
    }));
    const r = v['r'];
    const c = v['c'];
    const current: readonly [number, number] | null = typeof r === 'number' && typeof c === 'number' && r < input.grid.length && c < (input.grid[0]?.length ?? 0) ? [r, c] : null;
    const k = v['k'];
    const deps: Array<readonly [number, number]> = [];
    if (current !== null && typeof k === 'number') {
      if (k < (input.grid[0]?.length ?? 0)) deps.push([current[0], k]);
      if (k < input.grid.length) deps.push([k, current[1]]);
    }
    const tones = input.grid.map((row, rr) => row.map((_, cc) => {
      const y = out?.[rr]?.[cc];
      return typeof y === 'number' && y > 0 ? ('done' as const) : ('plain' as const);
    }));
    return gridViz(cells, { current, deps, tones, depsLabel: 'original → new value; highlighted: cells compared' });
  },
  brute: {
    name: 'Raise values until every order holds',
    idea: 'Start every cell at 1. Sweep the grid again and again: whenever a smaller cell in the same row or column has a value that is not below this cell\'s, raise this cell to one more. Stop after a sweep that changes nothing; every cell then sits at its lowest legal value.',
    watch: ['m', 'n', 'changed', 'r', 'c', 'k', 'out'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  const out = grid.map((row) => row.map(() => 1));
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < n; c++) {
        for (let k = 0; k < n; k++) {
          if (grid[r][k] < grid[r][c] && out[r][k] + 1 > out[r][c]) {
            out[r][c] = out[r][k] + 1;
            changed = true;
          }
        }
        for (let k = 0; k < m; k++) {
          if (grid[k][c] < grid[r][c] && out[k][c] + 1 > out[r][c]) {
            out[r][c] = out[k][c] + 1;
            changed = true;
          }
        }
      }
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'Column scans run over every row.', 'grid.length counts the rows.', 'Reading it inside every loop works but repeats the lookup.', 'Naming grid dimensions once.'),
      N(3, 'Reads the number of columns, n.', 'Row scans run over every column.', 'Every row has the same length, so row 0 is enough.', 'grid[r].length per row is equivalent for a rectangular grid.', 'Naming grid dimensions once.'),
      N(4, 'Starts every new value at 1.', '1 is the smallest positive value, and values only ever go up from here.', 'Two nested maps build an m by n grid of ones.', 'Starting at 0 would break the "positive" rule for minimum cells.', 'Fixed-point iteration from the lowest start.'),
      N(5, 'Sets changed to true so the first sweep happens.', 'The loop runs until a sweep changes nothing.', 'A flag standing in for "something moved".', 'A do-while would avoid the initial true but is not used here.', 'Iterate-until-stable loops.'),
      N(6, 'Sweeps again while the last sweep raised something.', 'A raise can make a larger neighbour too low, so another sweep is needed.', 'The loop stops after a sweep with changed still false.', 'Processing cells in sorted order removes the repeats; that is the optimal approach.', 'Fixed-point (relaxation) loops, like Bellman–Ford.'),
      N(7, 'Clears the flag at the start of the sweep.', 'Only raises made in this sweep should keep the loop going.', 'Set to false; any raise sets it back to true.', 'Counting raises would also work.', 'Resetting a change flag per round.'),
      N(8, 'Picks the row r of the cell to fix.', 'Every cell is checked in each sweep.', 'r runs over every row.', 'A queue of cells that need rechecking would skip calm cells.', 'Visiting every cell of a grid.'),
      N(9, 'Picks the column c of the cell to fix.', 'Together with r it names one cell.', 'c runs over every column.', 'Column-major order also converges, maybe in a different number of sweeps.', 'Visiting every cell of a grid.'),
      N(10, 'Looks at every cell k in the same row.', 'Any smaller cell in the row must end up with a smaller new value.', 'k runs over the columns of row r.', 'Only the cells just below in value matter, but finding them needs sorting.', 'Checking row constraints.'),
      N(11, 'Checks for a smaller row cell whose new value is not below this one.', 'That breaks the order: the smaller original must have the smaller new value.', 'grid[r][k] < grid[r][c] says k is smaller; out[r][k] + 1 > out[r][c] says the order is broken.', 'Comparing with >= instead would raise cells that are already fine.', 'Detecting a violated constraint.'),
      N(12, 'Raises this cell to one more than that smaller cell.', 'That is the lowest value that restores the order with cell k.', 'out[r][c] becomes out[r][k] + 1.', 'Raising by more than one would overshoot the minimum.', 'Relaxing one constraint.'),
      N(13, 'Notes that the sweep changed something.', 'Raising this cell may break order with larger cells, so another sweep is needed.', 'Sets changed to true.', 'Without it the loop could stop too early.', 'Flagging that the fixed point is not reached.'),
      N(16, 'Looks at every cell k in the same column.', 'Smaller cells in the column constrain this cell too.', 'k runs over the rows of column c.', 'Merging both scans into one loop needs care when m ≠ n.', 'Checking column constraints.'),
      N(17, 'Checks for a smaller column cell whose new value is not below this one.', 'Same order rule as for rows, now down the column.', 'grid[k][c] < grid[r][c] and out[k][c] + 1 > out[r][c].', 'The same test as the row check, on the column.', 'Detecting a violated constraint.'),
      N(18, 'Raises this cell to one more than that column cell.', 'The lowest value that respects this column neighbour.', 'out[r][c] becomes out[k][c] + 1.', 'Taking Math.max with the row result is the same thing.', 'Relaxing one constraint.'),
      N(19, 'Notes that the sweep changed something.', 'Another sweep must check the effects of the raise.', 'Sets changed to true.', 'Same role as the row case.', 'Flagging that the fixed point is not reached.'),
      N(25, 'Returns the grid of new values.', 'A sweep with no raise means every order holds with values as low as possible.', 'out is a fresh grid; the input is unchanged.', 'Returning only the maximum would answer a weaker question.', 'Returning the fixed point.'),
    ],
    complexity: { time: 'O(L·mn(m + n))', space: 'O(mn)', reason: 'Each sweep checks every cell against its row and column; up to L sweeps, where L is at most the longest chain of ordered cells (≤ mn).' },
  },
  optimal: {
    name: 'Sort the cells, then rank row and column greedily',
    idea: 'Handle cells from smallest original value to largest. When a cell comes up, every smaller cell in its row and column already has its value, and the largest of those is the last one written in that row or column. So its value is max(rowTop, colTop) + 1.',
    watch: ['m', 'n', 'r', 'c', 'cells', 'value', 'val', 'rowTop', 'colTop', 'out'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  const cells = [];
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      cells.push([grid[r][c], r, c]);
    }
  }
  cells.sort((a, b) => a[0] - b[0]);
  const rowTop = new Array(m).fill(0);
  const colTop = new Array(n).fill(0);
  const out = grid.map((row) => row.map(() => 0));
  for (const [value, r, c] of cells) {
    const val = Math.max(rowTop[r], colTop[c]) + 1;
    out[r][c] = val;
    rowTop[r] = val;
    colTop[c] = val;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'Sizes the per-row table and the cell loop.', 'grid.length counts the rows.', 'Nothing simpler.', 'Naming grid dimensions once.'),
      N(3, 'Reads the number of columns, n.', 'Sizes the per-column table and the cell loop.', 'Row 0\'s length; every row has the same width.', 'Nothing simpler.', 'Naming grid dimensions once.'),
      N(4, 'Starts an empty list of cells.', 'The cells will be sorted by original value.', 'Each entry will be [value, row, column].', 'Sorting indices 0 … mn - 1 by value avoids the triples.', 'Flattening a grid for sorting.'),
      N(5, 'Walks the rows, r.', 'Every cell must be listed once.', 'r runs over 0 … m - 1.', 'grid.flatMap would build the list in one expression.', 'Visiting every cell of a grid.'),
      N(6, 'Walks the columns, c.', 'Together with r it names one cell.', 'c runs over 0 … n - 1.', 'The same flatMap idea covers this loop as well.', 'Visiting every cell of a grid.'),
      N(7, 'Adds the cell as [value, row, column].', 'After sorting, the row and column say where the new value goes.', 'push appends the triple.', 'An object { v, r, c } reads better but is longer.', 'Remembering positions before sorting.'),
      N(10, 'Sorts the cells from smallest to largest original value.', 'A cell can only be valued once all smaller cells it is compared with are valued.', 'Compares the first entries numerically.', 'The default sort would compare as text (10 before 9).', 'Processing in dependency order.'),
      N(11, 'Makes rowTop: the largest new value written so far in each row.', 'A new cell must be above every smaller cell already placed in its row.', 'Starts at 0 for every row, so the first cell gets 1.', 'Rescanning the row each time costs O(n) per cell.', 'Keeping a running maximum per group.'),
      N(12, 'Makes colTop: the largest new value written so far in each column.', 'A new cell must also be above every smaller cell in its column.', 'Starts at 0 for every column.', 'Rescanning the column each time costs O(m) per cell.', 'Keeping a running maximum per group.'),
      N(13, 'Makes the output grid, all 0 until filled.', '0 marks "not valued yet"; every cell will be overwritten.', 'Two nested maps copy the shape of grid.', 'Writing into grid itself would destroy the original values.', 'A separate result grid.'),
      N(14, 'Takes the cells in increasing original value.', 'All smaller cells in the same row and column are already valued.', 'Destructures each triple into value, r and c.', 'An index loop over cells works the same.', 'The greedy pass in sorted order.'),
      N(15, 'Computes the smallest legal value, val.', 'It must exceed the largest value already placed in its row and in its column.', 'Math.max of the two tops, plus one.', 'Taking only the row top would ignore the column order.', 'The greedy choice: as low as the constraints allow.'),
      N(16, 'Writes val into the output grid.', 'This cell is now final.', 'out[r][c] = val.', 'Nothing simpler.', 'Recording a greedy decision.'),
      N(17, 'Updates the top of row r.', 'Later (larger) cells in this row must be above val.', 'val is larger than the old top, so it simply replaces it.', 'Math.max would be the defensive form, but val is always larger.', 'Updating a running maximum per group.'),
      N(18, 'Updates the top of column c.', 'Later cells in this column must be above val.', 'val replaces the old column top.', 'Same reasoning as the row.', 'Updating a running maximum per group.'),
      N(20, 'Returns the new grid.', 'Every cell has its smallest legal value, so the maximum is as small as possible.', 'out has the same shape as grid.', 'Returning the maximum alone would drop the asked grid.', 'Returning a constructed result.'),
    ],
    complexity: { time: 'O(mn log(mn))', space: 'O(mn)', reason: 'Sorting the m·n cells dominates; the pass after it does constant work per cell. The cell list and output grid each hold m·n entries.' },
  },
  teaching: {
    statement: 'You are given a grid of different positive whole numbers. Replace every number with a positive whole number so that inside each row and inside each column, the order between any two cells stays the same: a cell that was smaller than another stays smaller. Make the largest new number as small as possible and return the new grid.',
    inputFormat: 'grid: rows of distinct positive whole numbers, all rows the same width.',
    outputFormat: 'The new grid, same shape. Odyssey returns the grid where every cell is as small as it can be, which also gives the smallest maximum.',
    intuition: 'A cell only has to beat the smaller cells in its own row and column. If those already have their final values, the best choice is one more than the largest of them. Visiting cells from smallest to largest guarantees that, and one counter per row and per column remembers the largest so far.',
    bruteForce: 'Start all cells at 1 and keep sweeping: raise any cell that is not above a smaller row or column neighbour to one more than it, until a sweep changes nothing.',
    optimal: 'Sort the cells by value; give each max(rowTop[r], colTop[c]) + 1 and update both tops. O(mn log mn) time, O(mn) memory.',
    edgeCases: ['A single cell → it becomes 1.', 'One row or one column → the values become their ranks 1, 2, 3, ….', 'Original values up to 10^9 → only comparisons are used, so no sums can overflow.', 'Values are distinct, so there are no ties to break.'],
    mistakes: ['Ranking each row on its own and ignoring the columns (or the other way round).', 'Processing cells in grid order instead of value order, so a smaller cell later in the grid has not been valued yet.', 'Sorting the values as text, which puts 10 before 9.'],
    hints: ['Which cells does one cell actually have to be larger than?', 'If you visit cells from the smallest original value upward, what do you need to remember per row and per column?'],
    interview: 'Point out that it is a longest-path-in-a-DAG problem in disguise, and that sorting gives a valid processing order. Mention that with equal values allowed (the harder variant) cells of equal value in one row or column must share a value, which needs union-find.',
  },
  examples: [
    { name: 'Two rows, mixed order', raw: { grid: '3 8 1\n6 2 9' }, why: 'Row and column orders both push values up; the bottom-right cell ends highest.' },
    { name: 'Column forces a raise', raw: { grid: '1 5\n2 7\n9 8' }, why: 'Cell 8 is the smaller one in its row but must still sit above 5 and 7 in its column, which pushes 9 even higher.' },
    { name: 'Single cell', raw: { grid: '42' }, why: 'The smallest grid: the answer is just 1, and the sweep finds nothing to raise.' },
    { name: 'One row', raw: { grid: '30, 10, 20, 40' }, why: 'With one row the new values are simply the ranks 3, 1, 2, 4.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, 3);
    const n = randInt(rand, 1, 4);
    const pool = Array.from({ length: 99 }, (_, k) => k + 1);
    for (let k = pool.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = pool[k] ?? 0;
      pool[k] = pool[j] ?? 0;
      pool[j] = t;
    }
    const rows: string[] = [];
    for (let r = 0; r < m; r++) rows.push(pool.slice(r * n, r * n + n).join(' '));
    return { grid: rows.join('\n') };
  },
});
