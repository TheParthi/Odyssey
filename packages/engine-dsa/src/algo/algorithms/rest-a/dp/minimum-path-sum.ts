import type { Parsed } from '../../../types.js';
import type { Vars } from '../../rest/kit.js';
import { N, S, doocs, err, gridViz, intList, leetcode, nums, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly grid: number[][];
}

const MAX_SIDE = 4;
const MAX_VAL = 9;

const header = solveNote(
  'returns the smallest sum of the cells on any right/down path from the top-left cell to the bottom-right cell',
  'grid',
  'A plain function (the brute force adds a recursive helper); nothing outlives one call.',
  'Grid path problems whose cost is a sum of non-negative cells and moves only go right or down.',
);

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

function picture(v: Vars, input: In) {
  const g = input.grid;
  const r = typeof v['r'] === 'number' ? v['r'] : -1;
  const c = typeof v['c'] === 'number' ? v['c'] : -1;
  const row = nums(v['row']);
  const inside = r >= 0 && r < g.length && c >= 0 && c < (g[0] ?? []).length;
  if (row.length > 0) {
    const cells = [...g.map((line) => line.map((val): string => S(val))), row.map((x): string => (Number.isFinite(x) ? S(x) : '∞'))];
    const tones = [...g.map((line, i) => line.map((_, j): Tone => (i === r && j === c ? 'on' : i < r ? 'done' : 'plain'))), row.map((): Tone => 'done')];
    const deps: Array<readonly [number, number]> = [];
    if (inside && r > 0) deps.push([r - 1, c]);
    if (inside && c > 0) deps.push([r, c - 1]);
    return gridViz(cells, { rowLabels: [...g.map((_, i) => S(i)), 'row'], tones, current: inside ? [r, c] : null, deps, depsLabel: 'cells whose best sums are compared (above and left)' });
  }
  const cells = g.map((line) => line.map((val): string => S(val)));
  const tones = g.map((line, i) => line.map((_, j): Tone => (i === r && j === c ? 'on' : i <= r && j <= c ? 'plain' : 'muted')));
  const deps: Array<readonly [number, number]> = [];
  if (inside && r > 0) deps.push([r - 1, c]);
  if (inside && c > 0) deps.push([r, c - 1]);
  return gridViz(cells, { tones, current: inside ? [r, c] : null, deps, depsLabel: 'cells a path can arrive from' });
}

export const minimumPathSum = problem<In, number>({
  id: 'minimum-path-sum',
  title: 'Minimum Path Sum',
  source: xCredit('x038', 'Minimum Path Sum', [
    page('TakeUForward article: "Minimum Path Sum"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-path-sum'),
    doocs(64, 'Minimum Path Sum'),
    leetcode('minimum-path-sum', 64, 'Minimum Path Sum'),
  ]),
  family: 'dp',
  catalogueIds: ['x038'],
  fields: [{ name: 'grid', label: 'Grid', hint: `Rows separated by semicolons, values by commas: e.g. 1, 3; 2, 1. 1–${S(MAX_SIDE)} rows and 1–${S(MAX_SIDE)} columns, values 0 to ${S(MAX_VAL)}.`, multiline: true }],
  limits: `1–${S(MAX_SIDE)} rows and 1–${S(MAX_SIDE)} columns, every row the same length, values 0 to ${S(MAX_VAL)}. (The original allows up to 200 × 200 with values up to 200; four by four keeps the plain recursion, 69 calls at most, short enough to watch.)`,
  parse(raw): Parsed<In> {
    const text = (raw['grid'] ?? '').trim();
    if (text === '') return err('grid', 'Enter at least one row of numbers, rows separated by semicolons.');
    const rows = text.split(/[;\n]/).map((x) => x.trim()).filter((x) => x.length > 0);
    if (rows.length > MAX_SIDE) return err('grid', `${S(rows.length)} rows is over the limit of ${S(MAX_SIDE)}.`);
    const grid: number[][] = [];
    for (const line of rows) {
      const p = intList(line, 'grid', { min: 1, max: MAX_SIDE, lo: 0, hi: MAX_VAL });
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
      let sum = grid[0]?.[0] ?? 0;
      for (let k = 0; k < moves; k++) {
        if ((mask >> k) & 1) r++;
        else c++;
        sum += grid[r]?.[c] ?? 0;
      }
      low = Math.min(low, sum);
    }
    return low;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Recurse back from the goal',
    idea: 'The cheapest way to reach a cell is its own value plus the cheaper of the cheapest ways to reach the cell above and the cell to the left. Asking that question from the bottom-right corner, without remembering answers, recomputes the same cells many times: about C(m + n, m) calls.',
    watch: ['m', 'n', 'r', 'c', 'best'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  function cost(r, c) {
    if (r === 0 && c === 0) return grid[0][0];
    let best = Infinity;
    if (r > 0) best = Math.min(best, cost(r - 1, c));
    if (c > 0) best = Math.min(best, cost(r, c - 1));
    return best + grid[r][c];
  }
  return cost(m - 1, n - 1);
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'The goal cell is in the last row.', 'grid.length counts the rows.', 'Reading grid.length at the call is the same.', 'Caching grid dimensions.'),
      N(3, 'Reads the number of columns, n.', 'The goal cell is in the last column.', 'Every row has the same length, so row 0 is enough.', 'Checking each row only matters for ragged grids.', 'Caching grid dimensions.'),
      N(4, 'Declares cost, the cheapest path sum from the top-left cell to cell (r, c).', 'The answer is cost at the bottom-right corner.', 'A path into (r, c) arrives from above or from the left.', 'Recursing forward from (0, 0) toward the goal is the mirror image and works too.', 'A top-down recurrence over a grid.'),
      N(5, 'Returns the start cell\'s own value at (0, 0).', 'The only path to the start is the start itself.', 'This stops the recursion.', 'Returning 0 here would leave the first cell out of every sum.', 'The base case of a grid recurrence.'),
      N(6, 'Starts best, the cheaper of the two ways in, at Infinity.', 'A border cell may have only one way in.', 'Infinity loses every Math.min against a real sum.', 'Branching on border cases separately needs more lines.', 'A sentinel for a running minimum.'),
      N(7, 'Tries arriving from the cell above, if there is one.', 'A down move into (r, c) comes from (r - 1, c).', 'The recursive call returns the cheapest sum to that cell.', 'Calling it with r = 0 would leave the grid.', 'One branch of the recurrence.'),
      N(8, 'Tries arriving from the cell to the left, if there is one.', 'A right move into (r, c) comes from (r, c - 1).', 'Math.min keeps the cheaper way in.', 'Without memo, cells near the start are recomputed many times.', 'The other branch of the recurrence.'),
      N(9, 'Returns the cheaper way in plus this cell\'s value.', 'Every path into (r, c) pays grid[r][c] once.', 'best is finite because (r, c) is not the start.', 'Adding the value before the minimum gives the same result.', 'Combining a recurrence.'),
      N(11, 'Asks for the cheapest sum to the bottom-right cell.', 'That cell is the goal.', 'm - 1 and n - 1 are its row and column.', 'Starting from (0, 0) would need a forward recurrence instead.', 'Starting a top-down recursion.'),
    ],
    complexity: { time: 'O(2^(m + n))', space: 'O(m + n)', reason: 'Each call branches into two until it reaches the start, so the calls grow like the number of paths; the recursion is m + n deep.' },
  },
  optimal: {
    name: 'One row of best sums, filled top to bottom',
    idea: 'Fill the cheapest sums row by row. A cell only needs the cell above (still sitting in the same slot of a one-row array from the previous pass) and the cell to its left (already updated this pass), so one row of n numbers is enough.',
    watch: ['m', 'n', 'row', 'r', 'c'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  const row = new Array(n).fill(Infinity);
  row[0] = 0;
  for (let r = 0; r < m; r++) {
    row[0] += grid[r][0];
    for (let c = 1; c < n; c++) {
      row[c] = Math.min(row[c], row[c - 1]) + grid[r][c];
    }
  }
  return row[n - 1];
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'The outer loop runs once per row.', 'grid.length counts the rows.', 'Rolling over columns instead suits grids much wider than tall.', 'Caching grid dimensions.'),
      N(3, 'Reads the number of columns, n.', 'The rolling array needs one slot per column.', 'Every row has the same length.', 'Using the smaller side for the array saves memory.', 'Caching grid dimensions.'),
      N(4, 'Makes row, one best-so-far sum per column, all Infinity.', 'Before row 0 there is no cell above, so nothing can arrive from there.', 'Infinity loses every Math.min, so row 0 reads only from its left.', 'A full m × n table is the same DP with more memory.', 'A rolling one-row DP table.'),
      N(5, 'Sets row[0] to 0 so the first cell starts from nothing.', 'Line 7 adds the first cell\'s value to this.', 'This is the empty sum before the path begins.', 'Special-casing r = 0 inside the loop would add a branch.', 'Seeding a DP base case.'),
      N(6, 'Walks the rows from top to bottom.', 'Each row needs the row above finished first.', 'r runs from 0 to m - 1.', 'Walking bottom-up would answer from the goal backwards instead.', 'Filling a grid DP in row order.'),
      N(7, 'Updates column 0: it can only be reached from above.', 'There is no cell to the left of column 0.', 'row[0] still holds the sum for the cell above, so add this cell.', 'Running column 0 through Math.min with a left neighbour would read row[-1].', 'Handling a DP border.'),
      N(8, 'Walks the columns from left to right, starting at 1.', 'Each cell needs its left neighbour updated first.', 'c runs from 1 to n - 1.', 'Right to left would read a left neighbour from the old row.', 'Filling a grid DP in row order.'),
      N(9, 'Sets row[c] to the cheaper of above and left, plus this cell.', 'row[c] still holds the cell above; row[c - 1] is the cell to the left, already updated.', 'Math.min of the two, then add grid[r][c].', 'Writing into a second array and swapping is safer but uses more memory.', 'The minimum path sum recurrence in place.'),
      N(12, 'Returns the best sum for the bottom-right cell.', 'After the last row, row[n - 1] is the goal cell.', 'It is the last slot of the rolling array.', 'Returning row[0] would give the bottom-left cell instead.', 'Reading the final DP state.'),
    ],
    complexity: { time: 'O(m · n)', space: 'O(n)', reason: 'Each cell is filled once with constant work; only one row of n sums is kept.' },
  },
  teaching: {
    statement: 'You are given a rectangle of non-negative whole numbers. Starting at the top-left cell, you may move one cell right or one cell down at a time until you reach the bottom-right cell. The cost of a path is the sum of every cell it visits, both ends included. Return the smallest possible cost.',
    inputFormat: 'grid: m rows of n non-negative whole numbers each (rows separated by semicolons in this playground).',
    outputFormat: 'One whole number: the minimum path sum.',
    intuition: 'Any path into a cell comes from the cell above or the cell to its left, and the cheapest path into it must extend the cheapest path into one of those two. So every cell\'s best sum depends only on two earlier cells.',
    bruteForce: 'Recurse from the goal: cost(r, c) = grid[r][c] + min(cost(r - 1, c), cost(r, c - 1)). Without memo the same cells are solved again and again, which is exponential.',
    optimal: 'Fill the best sums row by row in a single array of n numbers: row[c] = min(row[c], row[c - 1]) + grid[r][c]. O(m · n) time and O(n) space.',
    edgeCases: ['A single cell: the answer is its value.', 'A single row or a single column has exactly one path, the sum of all its cells.', 'Cells with 0 cost make several paths tie; any tie gives the same answer.', 'The cheapest path may wander along a border rather than cut through the middle.'],
    mistakes: ['Choosing greedily the cheaper neighbour at every step, which can walk into an expensive region later.', 'Forgetting to add the start cell or the goal cell to the sum.', 'Filling column 0 with a Math.min that reads outside the array.'],
    hints: ['From which two cells can a path enter cell (r, c)?', 'If you knew the cheapest sums for those two cells, what is the cheapest for (r, c)?', 'When filling row r, which values from row r - 1 do you still need?'],
    interview: 'Start with the recurrence, note the overlapping calls, then go to the bottom-up table and finally the one-row rolling array. Mention that it works because costs are added and moves never go up or left; with moves in all four directions you would need Dijkstra.',
  },
  examples: [
    { name: 'Single cell', raw: { grid: '6' }, why: 'The smallest grid: the path is just the one cell.' },
    { name: 'One row', raw: { grid: '2, 0, 5' }, why: 'Only right moves are possible, so the answer is 2 + 0 + 5 = 7.' },
    { name: 'Avoid the middle', raw: { grid: '1, 8, 1; 1, 9, 1; 1, 1, 1' }, why: 'Going down the left side and along the bottom costs 5, cheaper than any path through the 8 or the 9.' },
    { name: 'Greedy trap', raw: { grid: '2, 4, 1; 1, 9, 1; 8, 9, 1' }, why: 'Always stepping to the cheaper neighbour goes down to 1 and is then stuck paying 8 and 9 (total 21); right, right, down, down costs only 9.' },
    { name: 'Two by three', raw: { grid: '4, 0, 3; 2, 7, 1' }, why: 'Right, right, down costs 4 + 0 + 3 + 1 = 8, the minimum.' },
  ],
  generate(rand) {
    const m = rand() < 0.15 ? 1 : randInt(rand, 1, MAX_SIDE);
    const n = randInt(rand, 1, MAX_SIDE);
    const rows: string[] = [];
    for (let i = 0; i < m; i++) rows.push(Array.from({ length: n }, (): number => randInt(rand, 0, MAX_VAL)).join(', '));
    return { grid: rows.join('; ') };
  },
});
