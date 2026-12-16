import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly mines: number[][];
}

const header = solveNote(
  'returns the order of the largest plus sign of open cells in an n × n grid with some blocked cells',
  'n and mines',
  'A plain function is enough; the grid and a few counters hold the whole state.',
  'Image and map analysis: the largest symmetric cross shape that fits between obstacles.',
);

function parseMines(raw: string | undefined, n: number): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('mines', 'Enter at least one blocked cell as "row col", separated by semicolons.');
  const parts = text.split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  const out: number[][] = [];
  for (const part of parts) {
    const rc = part.split(/[\s,]+/);
    if (rc.length !== 2 || !rc.every((t) => /^\d+$/.test(t))) return err('mines', `"${part}" should be two whole numbers "row col".`);
    const [r, c] = rc.map(Number) as [number, number];
    if (r >= n || c >= n) return err('mines', `"${part}" is outside the grid; rows and columns run from 0 to ${S(n - 1)}.`);
    if (out.some(([a, b]) => a === r && b === c)) return err('mines', `The cell (${S(r)}, ${S(c)}) is listed twice; blocked cells must be different.`);
    out.push([r, c]);
  }
  return { ok: true, input: out };
}

/** Cell values as text, with blocked cells shown as "#". */
function boardPic(cells: unknown, input: In, cur: [number, number] | null, label: string): Viz {
  const rows = Array.isArray(cells) ? (cells as unknown[]) : [];
  const n = input.n;
  const blocked = new Set(input.mines.map(([r, c]) => (r ?? 0) * n + (c ?? 0)));
  const text: string[][] = [];
  const tones: Array<Array<'plain' | 'off' | 'on'>> = [];
  for (let r = 0; r < n; r++) {
    const row = Array.isArray(rows[r]) ? (rows[r] as unknown[]) : [];
    text.push(Array.from({ length: n }, (_, c): string => (blocked.has(r * n + c) ? '#' : typeof row[c] === 'number' ? S(row[c]) : '')));
    tones.push(Array.from({ length: n }, (_, c): 'plain' | 'off' | 'on' => (blocked.has(r * n + c) ? 'off' : cur !== null && cur[0] === r && cur[1] === c ? 'on' : 'plain')));
  }
  return gridViz(text, { tones, current: cur, depsLabel: label });
}

const at = (v: unknown, w: unknown, n: number): [number, number] | null => (typeof v === 'number' && typeof w === 'number' && v < n && w < n && v >= 0 && w >= 0 ? [v, w] : null);

export const largestValidPlusSignInAGrid = problem<In, number>({
  id: 'largest-valid-plus-sign-in-a-grid',
  title: 'Largest Valid Plus Sign in a Grid',
  source: restCredit(1350, 'Largest Valid Plus Sign in a Grid', [
    page('TakeUForward practice page: "Largest Valid Plus Sign in a Grid"', 'https://takeuforward.org/practice/dsa/largest-valid-plus-sign-in-a-grid'),
  ]),
  family: 'dp',
  catalogueIds: ['t1350'],
  fields: [
    { name: 'n', label: 'Grid size n', hint: 'A whole number from 1 to 6. The grid is n × n.' },
    { name: 'mines', label: 'Blocked cells', hint: 'Pairs "row col" separated by semicolons, e.g. 0 0; 2 3. At least one, all different, each from 0 to n - 1.' },
  ],
  limits: 'n from 1 to 6; at least one blocked cell, all different. (The original allows n up to 500 and up to 5000 blocked cells; a 6 × 6 grid keeps every count readable.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 6);
    if (!n.ok) return n;
    const m = parseMines(raw['mines'], n.input);
    if (!m.ok) return m;
    return { ok: true, input: { n: n.input, mines: m.input } };
  },
  oracle({ n, mines }) {
    const open = (r: number, c: number): boolean => r >= 0 && c >= 0 && r < n && c < n && !mines.some(([a, b]) => a === r && b === c);
    const walk = (r: number, c: number, dr: number, dc: number): number => {
      let len = 0;
      while (open(r + dr * len, c + dc * len)) len += 1;
      return len;
    };
    let best = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        best = Math.max(best, Math.min(walk(r, c, -1, 0), walk(r, c, 1, 0), walk(r, c, 0, -1), walk(r, c, 0, 1)));
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    return boardPic(v['grid'], input, at(v['r'], v['c'], input.n), 'cell being grown into a plus');
  },
  brute: {
    name: 'Grow a plus from every center',
    idea: 'Mark the blocked cells, then treat every cell as a possible center and push all four arms out one step at a time while every arm cell is open. The number of steps reached is that center\'s order; the largest over all centers is the answer.',
    watch: ['grid', 'r', 'c', 'k', 'best'],
    listing: `function solve({ n, mines }) {
  const grid = Array.from({ length: n }, () => new Array(n).fill(1));
  for (const [r, c] of mines) {
    grid[r][c] = 0;
  }
  let best = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      let k = 0;
      while (r - k >= 0 && r + k < n && c - k >= 0 && c + k < n && grid[r - k][c] === 1 && grid[r + k][c] === 1 && grid[r][c - k] === 1 && grid[r][c + k] === 1) {
        k++;
      }
      best = Math.max(best, k);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Builds an n × n grid with every cell open (1).', 'The grid starts fully open; only the listed cells are blocked.', 'Array.from makes n separate rows, each filled with n ones.', 'new Array(n).fill(row) would share one row object across all rows.', 'Turning a list of obstacles into a lookup grid.'),
      N(3, 'Visits each blocked cell (r, c) from mines.', 'Every listed cell must be closed before any plus is measured.', 'for…of with destructuring gives row and column directly.', 'A Set of r·n + c keys would also work without a grid.', 'Applying a list of updates to a grid.'),
      N(4, 'Closes the cell by setting it to 0.', 'A plus sign may not use a blocked cell anywhere.', 'A direct write into grid[r][c].', 'Storing booleans instead of 0/1 works the same.', 'Marking obstacles before a search.'),
      N(6, 'Starts the best order at 0.', 'If every cell is blocked there is no plus at all, and the answer is 0.', 'Any open cell gives at least order 1, which will replace it.', 'Starting at 1 would be wrong for a fully blocked grid.', 'A running maximum with a safe starting value.'),
      N(7, 'Picks the row r of a candidate center.', 'Every cell might be the center of the largest plus.', 'r runs over all n rows.', 'Skipping border rows is possible since they can only reach order 1.', 'The outer loop over every cell of a grid.'),
      N(8, 'Picks the column c of a candidate center.', 'Together with r this names one candidate center.', 'c runs over all n columns.', 'Visiting cells in any order gives the same maximum.', 'The inner loop over every cell of a grid.'),
      N(9, 'Starts this center\'s order k at 0.', 'k counts how many layers (center first) are fully open.', 'Order 0 means even the center is blocked.', 'Starting at 1 would wrongly accept a blocked center.', 'Resetting a per-candidate counter.'),
      N(10, 'Keeps growing while all four arm cells at distance k exist and are open.', 'A plus of order k + 1 needs the cells at distance k in all four directions.', 'Bounds are checked before the grid reads, so && never reads outside the grid.', 'Growing each arm separately and taking the minimum is the same work.', 'Expanding a symmetric shape until it hits an obstacle or an edge.'),
      N(11, 'Adds one more layer to the plus.', 'The four cells at distance k were all open, so order k + 1 fits.', 'k grows by one, one more layer.', 'Recomputing from scratch for each order would repeat checks.', 'Counting how far a symmetric expansion reached.'),
      N(13, 'Keeps the larger of best and this center\'s order.', 'The answer is the largest order over all centers.', 'Math.max of the two values.', 'An if (k > best) best = k does the same.', 'Updating a running maximum.'),
      N(16, 'Returns the largest order found.', 'Every center has been grown as far as it can go.', 'best is 0 only when every cell is blocked.', 'Returning the center too would describe where the plus sits.', 'The end of an exhaustive search over centers.'),
    ],
    complexity: { time: 'O(n^3)', space: 'O(n^2)', reason: 'Each of the n² centers grows at most n/2 layers; the grid holds n² cells.' },
  },
  optimal: {
    name: 'Four sweeps of open-run lengths',
    idea: 'For every cell, the plus order it can center is the smallest of its four open runs (left, right, up, down, counting itself). One pass per row and column, done in both directions at once, updates a table with the minimum run seen so far; the largest table value is the answer.',
    watch: ['blocked', 'dp', 'i', 'j', 'left', 'right', 'up', 'down', 'best'],
    pic(v, input) {
      const ij = at(v['i'], v['j'], input.n);
      return boardPic(v['dp'], input, ij, 'cell whose arm limit is being lowered');
    },
    listing: `function solve({ n, mines }) {
  const blocked = new Set(mines.map(([r, c]) => r * n + c));
  const dp = Array.from({ length: n }, () => new Array(n).fill(n));
  for (let i = 0; i < n; i++) {
    let left = 0;
    let right = 0;
    let up = 0;
    let down = 0;
    for (let j = 0; j < n; j++) {
      left = blocked.has(i * n + j) ? 0 : left + 1;
      dp[i][j] = Math.min(dp[i][j], left);
      right = blocked.has(i * n + n - 1 - j) ? 0 : right + 1;
      dp[i][n - 1 - j] = Math.min(dp[i][n - 1 - j], right);
      up = blocked.has(j * n + i) ? 0 : up + 1;
      dp[j][i] = Math.min(dp[j][i], up);
      down = blocked.has((n - 1 - j) * n + i) ? 0 : down + 1;
      dp[n - 1 - j][i] = Math.min(dp[n - 1 - j][i], down);
    }
  }
  let best = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      best = Math.max(best, dp[i][j]);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Puts every blocked cell into a Set as the number r·n + c.', 'Checking "is this cell blocked" then takes constant time.', 'Each [r, c] pair is flattened into one whole number key.', 'A full 0/1 grid works too but costs n² memory up front.', 'Fast membership tests for a sparse list of cells.'),
      N(3, 'Fills the table dp with n, an upper bound on any order.', 'Each sweep can only lower a cell\'s value to the run it sees.', 'Array.from makes n separate rows of n copies of n.', 'Four separate run tables would use four times the memory.', 'Taking a minimum over several passes into one table.'),
      N(4, 'Picks index i: row i for the left/right runs and column i for the up/down runs.', 'Sharing one loop for rows and columns sweeps all four directions together.', 'i runs from 0 to n - 1.', 'Four separate double loops are clearer but repeat the loop overhead.', 'Combining symmetric sweeps over a square grid.'),
      N(5, 'Resets the left-to-right run length for row i.', 'A new row starts with no open cells counted yet.', 'left counts consecutive open cells ending at the current cell.', 'Storing runs in a table is only needed if they are reused later.', 'Starting a running streak count.'),
      N(6, 'Resets the right-to-left run length for row i.', 'This streak is counted from the other end of the same row.', 'right will walk columns n - 1 down to 0.', 'A separate reversed loop would need its own counter anyway.', 'Starting a running streak count.'),
      N(7, 'Resets the top-to-bottom run length for column i.', 'Vertical arms need their own streaks.', 'up walks rows 0 to n - 1 in column i.', 'Transposing the grid would let one routine serve both axes.', 'Starting a running streak count.'),
      N(8, 'Resets the bottom-to-top run length for column i.', 'The fourth direction completes the four arms.', 'down walks rows n - 1 down to 0 in column i.', 'There is no shortcut: each direction needs its own streak.', 'Starting a running streak count.'),
      N(9, 'Steps j along the row and column.', 'Each step advances all four streaks by one cell.', 'j runs from 0 to n - 1; reversed directions use n - 1 - j.', 'Running j backwards for two of the streaks needs the same index arithmetic.', 'A single sweep feeding several directional counters.'),
      N(10, 'Updates the left streak for cell (i, j).', 'A blocked cell breaks the run; an open one extends it by one.', 'The ternary resets to 0 or adds 1.', 'An if/else with two lines does the same.', 'Counting consecutive open cells in one direction.'),
      N(11, 'Lowers dp[i][j] to the left streak if that is smaller.', 'The plus at (i, j) cannot reach further left than the run allows.', 'Math.min keeps the smaller of the table value and the streak.', 'Saving the streak in its own table and combining later costs more memory.', 'Folding one directional limit into a running minimum.'),
      N(12, 'Updates the right streak for cell (i, n - 1 - j).', 'The same row is read from the right end.', 'Index i·n + (n - 1 - j) is that cell\'s key.', 'A second loop with j going down would read the same cells.', 'Counting consecutive open cells in the reverse direction.'),
      N(13, 'Lowers dp[i][n - 1 - j] to the right streak.', 'The plus cannot reach further right than this run.', 'Math.min with the stored value.', 'Keeping a separate right table is avoidable.', 'Folding one directional limit into a running minimum.'),
      N(14, 'Updates the up streak for cell (j, i) in column i.', 'Vertical runs are counted down column i from the top.', 'Key j·n + i is row j, column i.', 'Transposing would turn this into another row sweep.', 'Counting consecutive open cells down a column.'),
      N(15, 'Lowers dp[j][i] to the up streak.', 'The plus cannot reach further up than this run.', 'Math.min with the stored value.', 'Storing an up table separately would also work.', 'Folding one directional limit into a running minimum.'),
      N(16, 'Updates the down streak for cell (n - 1 - j, i).', 'Column i is read from the bottom end too.', 'Key (n - 1 - j)·n + i is that cell.', 'A separate upward loop would read the same cells.', 'Counting consecutive open cells up a column.'),
      N(17, 'Lowers dp[n - 1 - j][i] to the down streak.', 'After all four sweeps each cell holds its shortest arm, which is its order.', 'Math.min with the stored value.', 'Combining four full tables at the end is the memory-hungry alternative.', 'Folding the last directional limit into the minimum.'),
      N(20, 'Starts the best order at 0.', 'A grid where every cell is blocked has no plus at all.', 'Any open cell has a table value of at least 1.', 'Tracking the maximum during the sweeps is wrong, values are not final yet.', 'A running maximum with a safe starting value.'),
      N(21, 'Walks the rows of the finished table.', 'The answer is the largest finished value in it.', 'i runs over all rows again.', 'dp.flat() with Math.max would do the same in one line.', 'Scanning a finished table.'),
      N(22, 'Walks the columns of row i.', 'Every cell is a candidate center.', 'j runs over all columns.', 'Order of the scan does not matter for a maximum.', 'Scanning a finished table.'),
      N(23, 'Keeps the larger of best and this cell\'s order.', 'The largest plus is centered at the cell with the largest value.', 'Math.max of the two values.', 'An if comparison does the same.', 'Updating a running maximum.'),
      N(26, 'Returns the largest order.', 'Every cell\'s final value has been compared.', 'best is 0 only if all cells are blocked.', 'Returning the center as well would show where it is.', 'Reading the answer out of a finished table.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n^2)', reason: 'Each cell is touched a constant number of times by the four sweeps and the final scan; the table holds n² values.' },
  },
  teaching: {
    statement: 'An n × n board has every cell open except a given list of blocked cells. A plus of order k is an open center cell together with four straight arms (up, down, left, right), each made of k - 1 open cells. Return the largest order of a plus that fits on the board, or 0 if every cell is blocked. The cells around the plus do not matter.',
    inputFormat: 'n: the board size. mines: a list of distinct [row, col] cells that are blocked.',
    outputFormat: 'One number: the largest plus order, 0 if there is none.',
    intuition: 'A plus at a cell is limited by its shortest arm. In each direction, the arm length is just the run of consecutive open cells ending at that cell. So compute the four runs for every cell and take the minimum; the biggest minimum wins.',
    bruteForce: 'For every center, grow all four arms one layer at a time until one hits a block or the edge: O(n³) time, O(n²) memory.',
    optimal: 'Sweep every row in both directions and every column in both directions, counting open runs and lowering a per-cell minimum: O(n²) time, O(n²) memory.',
    edgeCases: ['n = 1 with its only cell blocked → 0.', 'A single open cell surrounded by blocks → order 1.', 'Blocks only on the border → the plus is limited by the board edges, not the blocks.', 'Every cell blocked → 0.'],
    mistakes: ['Returning the arm length (k - 1) instead of the order k.', 'Counting a run that ignores the center being blocked.', 'Filling rows with one shared array, so a write to one row changes every row.'],
    hints: ['If you stand on a cell, how far can each of the four arms reach?', 'Can the run of open cells to the left of each cell be computed in one pass along the row?'],
    interview: 'Describe the O(n³) "grow from each center" baseline, then the four directional run counts. Point out that one table with running minimums avoids four separate tables. Clarify that the order counts the center.',
  },
  examples: [
    { name: 'One blocked cell near the middle', raw: { n: '5', mines: '2 1' }, why: 'The block cuts the middle plus short, yet an order-2 plus still fits elsewhere.' },
    { name: 'Tiny board, fully blocked', raw: { n: '1', mines: '0 0' }, why: 'The only cell is blocked, so there is no plus at all: 0.' },
    { name: 'Only the centre is open', raw: { n: '3', mines: '0 0; 0 1; 0 2; 1 0; 1 2; 2 0; 2 1; 2 2' }, why: 'A lone open cell is a plus of order 1 with no arms.' },
    { name: 'Open centre on a large board', raw: { n: '6', mines: '0 5; 5 0' }, why: 'Corner blocks leave room for an order-3 plus in the middle.' },
  ],
  generate(rand) {
    const n = rand() < 0.75 ? randInt(rand, 1, 3) : randInt(rand, 4, 6);
    const want = randInt(rand, 1, Math.max(1, Math.min(n * n, rand() < 0.6 ? 3 : n * n)));
    const keys: number[] = [];
    while (keys.length < want) {
      const key = randInt(rand, 0, n * n - 1);
      if (!keys.includes(key)) keys.push(key);
    }
    return { n: S(n), mines: keys.map((key) => `${S(Math.floor(key / n))} ${S(key % n)}`).join('; ') };
  },
});
