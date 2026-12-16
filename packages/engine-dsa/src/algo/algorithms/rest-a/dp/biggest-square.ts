import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { N, S, gridViz, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly grid: number[][];
}

const MAX_R = 4;
const MAX_C = 5;

const header = solveNote(
  'returns the area of the largest square block made only of 1 cells, or 0 when the grid has no 1 at all',
  'grid, one array of 0s and 1s per row',
  'A plain function is enough; the grid and one table are all the state needed.',
  'Finding the largest clear square area on a map, a floor plan or an image mask.',
);

function picture(v: Vars, input: In): Viz {
  const g = input.grid;
  const dp = Array.isArray(v['dp']) ? (v['dp'] as number[][]) : null;
  const r = typeof v['r'] === 'number' ? v['r'] : -1;
  const c = typeof v['c'] === 'number' ? v['c'] : -1;
  const rows = g.length;
  const cols = g[0]?.length ?? 0;
  const done = (i: number, j: number): boolean => dp !== null && (i < r || (i === r && j <= c));
  const cells = g.map((row, i) => row.map((x, j) => (dp !== null && done(i, j) && x === 1 ? S(dp[i]?.[j] ?? 0) : S(x))));
  const tones = g.map((row, i) => row.map((x, j) => (x === 0 ? ('off' as const) : done(i, j) ? ('done' as const) : ('plain' as const))));
  const deps: Array<readonly [number, number]> = [];
  const k = typeof v['k'] === 'number' ? v['k'] : 0;
  if (dp !== null && r > 0 && c > 0 && r < rows && c < cols) deps.push([r - 1, c], [r, c - 1], [r - 1, c - 1]);
  if (dp === null && r >= 0 && c >= 0 && k > 0) {
    for (let i = r; i < Math.min(rows, r + k); i++) for (let j = c; j < Math.min(cols, c + k); j++) deps.push([i, j]);
  }
  const ci = typeof v['i'] === 'number' ? v['i'] : -1;
  const cj = typeof v['j'] === 'number' ? v['j'] : -1;
  const inside = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < rows && j < cols;
  const current: readonly [number, number] | null = dp === null && inside(ci, cj) ? [ci, cj] : inside(r, c) ? [r, c] : null;
  return gridViz(cells, {
    tones,
    current,
    deps,
    depsLabel: dp !== null ? 'neighbours whose squares are combined (numbers: side of the largest square ending there)' : 'cells of the square being checked',
  });
}

export const biggestSquare = problem<In, number>({
  id: 'biggest-square',
  title: 'Biggest Square',
  source: restCredit(1121, 'Biggest Square', [tufPage('biggest-square', 'Biggest Square')]),
  family: 'dp',
  catalogueIds: ['t1121'],
  fields: [
    {
      name: 'grid',
      label: 'Grid',
      hint: `1 to ${String(MAX_R)} rows of 1 to ${String(MAX_C)} digits, all the same width: 1 is usable land, 0 is rock.`,
      multiline: true,
    },
  ],
  limits: `1–${String(MAX_R)} rows and 1–${String(MAX_C)} columns. (The original allows 300 × 300; a small grid keeps every table cell visible and the check-every-square brute force inside the step budget.)`,
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['grid'], 'grid', MAX_R, MAX_C);
    if (!g.ok) return g;
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const pre = Array.from({ length: rows + 1 }, () => new Array<number>(cols + 1).fill(0));
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const above = pre[i]?.[j + 1] ?? 0;
        const left = pre[i + 1]?.[j] ?? 0;
        const diag = pre[i]?.[j] ?? 0;
        const row = pre[i + 1];
        if (row !== undefined) row[j + 1] = (grid[i]?.[j] ?? 0) + above + left - diag;
      }
    }
    const sum = (i: number, j: number, k: number): number =>
      (pre[i + k]?.[j + k] ?? 0) - (pre[i]?.[j + k] ?? 0) - (pre[i + k]?.[j] ?? 0) + (pre[i]?.[j] ?? 0);
    for (let k = Math.min(rows, cols); k >= 1; k--) {
      for (let i = 0; i + k <= rows; i++) {
        for (let j = 0; j + k <= cols; j++) if (sum(i, j, k) === k * k) return k * k;
      }
    }
    return 0;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Grow a square from every corner and check every cell',
    idea: 'Take each cell as the top-left corner and try sides 1, 2, 3, … while the square fits in the grid. Check every cell inside; stop growing at the first square that holds a 0, since any larger one would contain it too. Each check costs k² cells.',
    watch: ['n', 'm', 'best', 'r', 'c', 'k', 'full', 'i', 'j'],
    listing: `function solve({ grid }) {
  const n = grid.length;
  const m = grid[0].length;
  let best = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < m; c++) {
      for (let k = 1; r + k <= n && c + k <= m; k++) {
        let full = true;
        for (let i = r; i < r + k; i++) {
          for (let j = c; j < c + k; j++) {
            if (grid[i][j] === 0) full = false;
          }
        }
        if (!full) break;
        best = Math.max(best, k * k);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, n.', 'The loops must stay inside the grid vertically.', 'The length of the outer array.', 'Passing n separately could disagree with the grid.', 'Deriving sizes from the data.'),
      N(3, 'Reads the number of columns, m.', 'The loops must stay inside the grid horizontally.', 'The length of the first row; every row has the same width.', 'Reading each row\'s own length handles ragged grids, which cannot occur here.', 'Deriving sizes from the data.'),
      N(4, 'Starts the best area at 0.', 'A grid with no 1 has no square, and 0 is the answer for it.', 'A running maximum.', 'Tracking the side instead of the area and squaring at the end also works.', 'A running maximum with a safe start.'),
      N(5, 'Tries every row as the top edge of a square.', 'The largest square can start on any row.', 'r runs over every row.', 'Skipping rows too close to the bottom for a bigger square than best is an optimisation.', 'Enumerating corners of candidate squares.'),
      N(6, 'Tries every column as the left edge.', 'Together with r this picks the top-left corner.', 'c runs over every column.', 'Starting only from cells holding 1 skips obviously empty corners.', 'Enumerating corners of candidate squares.'),
      N(7, 'Grows the side k while the square still fits in the grid.', 'Sides that run past the bottom or right edge are impossible.', 'k starts at 1 and the condition checks both edges.', 'Going from the largest side down finds the first full square but checks more cells.', 'Enumerating sizes from a fixed corner.'),
      N(8, 'Assumes the k × k square is full of 1s until a 0 is seen.', 'One 0 anywhere inside spoils the whole square.', 'A boolean flag set before the scan.', 'Counting the 1s and comparing with k² does the same test.', 'Checking that every item passes a test.'),
      N(9, 'Scans the rows of the square.', 'Every cell of the square has to be checked.', 'i runs from r to r + k - 1.', 'Only checking the new bottom row and right column each time k grows is the smarter middle step.', 'Scanning a sub-rectangle.'),
      N(10, 'Scans the columns of the square.', 'Together with i this reaches each cell once.', 'j runs from c to c + k - 1.', 'A 2D prefix sum would answer "is it full?" in O(1).', 'Scanning a sub-rectangle.'),
      N(11, 'Marks the square as not full when a cell is 0.', 'A 0 is rock, which a square of land may not contain.', 'Sets full to false; the scan carries on, which is wasteful but simple.', 'Breaking out of both loops at once needs a label or a helper.', 'Spotting a counterexample.'),
      N(14, 'Stops growing from this corner once a square is not full.', 'Every larger square from the same corner contains this one, so it holds the same 0.', 'break leaves the k loop.', 'Carrying on to larger k would only re-find the same 0.', 'Stopping a search at the first failure that rules out the rest.'),
      N(15, 'Records this square\'s area if it beats the best.', 'A full k × k square has area k².', 'Math.max of best and k * k.', 'Recording only the side and squaring at the end gives the same answer.', 'Updating a running maximum.'),
      N(19, 'Returns the largest area found.', 'Every corner and every fitting size has been tried.', 'best is 0 when the grid has no 1.', 'Returning the side length answers a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n · m · min(n, m)³)', space: 'O(1)', reason: 'Each of the n · m corners grows up to min(n, m) sizes, and checking size k costs k² cells, adding up to about min(n, m)³ per corner.' },
  },
  optimal: {
    name: 'Largest square ending at each cell',
    idea: 'dp[r][c] is the side of the largest all-1 square whose bottom-right corner is (r, c). For a 1 cell it is 1 + the smallest of the three neighbours above, to the left and diagonally above-left, because each of them limits how far the square can extend.',
    watch: ['n', 'm', 'dp', 'side', 'r', 'c'],
    listing: `function solve({ grid }) {
  const n = grid.length;
  const m = grid[0].length;
  const dp = Array.from({ length: n }, () => new Array(m).fill(0));
  let side = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < m; c++) {
      if (grid[r][c] === 1) {
        if (r === 0 || c === 0) {
          dp[r][c] = 1;
        } else {
          dp[r][c] = 1 + Math.min(dp[r - 1][c], dp[r][c - 1], dp[r - 1][c - 1]);
        }
        side = Math.max(side, dp[r][c]);
      }
    }
  }
  return side * side;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, n.', 'The table has one row per grid row.', 'The length of the outer array.', 'Passing n separately could disagree with the grid.', 'Deriving sizes from the data.'),
      N(3, 'Reads the number of columns, m.', 'The table has one column per grid column.', 'The length of the first row.', 'Every row has the same width, so any row would do.', 'Deriving sizes from the data.'),
      N(4, 'Builds an n × m table of zeros.', 'A 0 cell ends no square, so 0 is the right default.', 'Array.from makes separate rows, each filled with 0.', 'Filling with one shared row object would make every row the same array.', 'Allocating a 2D DP table.'),
      N(5, 'Starts the largest side found at 0.', 'If no cell is 1, the answer stays 0.', 'A running maximum of dp values.', 'Scanning the finished table for its maximum afterwards also works.', 'Tracking the best cell while filling.'),
      N(6, 'Visits the rows from top to bottom.', 'Each cell needs the row above, which must already be filled.', 'r runs over every row.', 'Keeping only the previous row would cut memory to O(m).', 'Row-major order for a grid DP.'),
      N(7, 'Visits the cells of the row from left to right.', 'Each cell also needs its left neighbour, filled just before.', 'c runs over every column.', 'Right to left would read the left neighbour before it exists.', 'Column order inside a grid DP.'),
      N(8, 'Only land cells can end a square.', 'A 0 cell keeps dp = 0 because no square of 1s can end on rock.', 'Compares the cell with 1.', 'Writing dp = 0 explicitly for 0 cells is redundant with the zero-filled table.', 'Skipping cells that cannot contribute.'),
      N(9, 'Checks whether the cell is on the top row or left column.', 'There is no room above or to the left, so the square can only be 1 × 1.', 'Either coordinate being 0 is enough.', 'Padding the table with an extra zero row and column removes this case.', 'The border case of a grid DP.'),
      N(10, 'A border land cell ends a square of side 1.', 'The cell itself is a full 1 × 1 square.', 'A plain assignment.', 'Reading out-of-range neighbours as 0 gives the same 1 through the general formula.', 'Seeding the edges of a grid DP.'),
      N(12, 'Extends the smallest of the three neighbouring squares by one.', 'The squares ending above, left and diagonally above-left each limit the new square; the weakest one decides.', '1 + Math.min of the three neighbouring dp values.', 'Checking the new row and column cell by cell is the slower middle step.', 'The classic maximal-square transition.'),
      N(14, 'Keeps the largest side seen so far.', 'The answer is the biggest square anywhere, not only at the corner.', 'Math.max of side and the new dp value.', 'A final pass over the whole table finds the same maximum.', 'Tracking the best value while filling.'),
      N(18, 'Returns the area of the largest square.', 'The question asks for the area, not the side.', 'side * side; 0 when the grid has no 1.', 'Returning side alone is a common slip, since many versions ask for the side.', 'Converting the DP\'s answer into the units asked for.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(n · m)', reason: 'Each cell is filled once from three neighbours in O(1); the table has n · m cells (one row would be enough).' },
  },
  teaching: {
    statement: 'A field is a grid of n rows and m columns. A cell holding 1 is usable land and a cell holding 0 is rock. Find the largest square block of cells (sides parallel to the grid) that contains only land, and report its area. If there is no land at all, the answer is 0.',
    inputFormat: 'grid: n rows of m digits, each 0 or 1.',
    outputFormat: 'One number: the area (side × side) of the largest all-1 square.',
    intuition: 'A square of side k ending at a cell needs squares of side k - 1 ending at its upper, left and upper-left neighbours. So the best side at a cell is one more than the weakest of those three, and a single pass from the top-left fills them all.',
    bruteForce: 'From every top-left corner, grow the side and check every cell of the square until a 0 appears: roughly O(n · m · min(n, m)³).',
    optimal: 'dp[r][c] = 1 + min(dp[r - 1][c], dp[r][c - 1], dp[r - 1][c - 1]) for land cells, 0 for rock; the answer is the largest value squared. O(n · m) time and memory.',
    edgeCases: ['No 1 anywhere: 0.', 'A single row or column: the answer is 1 if any cell is 1.', 'The whole grid is 1s: min(n, m)².', 'A large block of 1s broken by a single 0 in the middle.'],
    mistakes: ['Returning the side instead of the area.', 'Taking the minimum of only two neighbours and forgetting the diagonal.', 'Counting a rectangle of 1s as a square.'],
    hints: ['If a square of side k ends at a cell, what must be true of the cells just above, left and diagonal?', 'Which of those three neighbours limits how big the square can be?'],
    interview: 'Confirm whether the answer is the side or the area. Explain the three-neighbour minimum with a picture, and mention the one-row memory version and the prefix-sum alternative.',
  },
  examples: [
    { name: 'A 2 × 2 block among scattered land', raw: { grid: '10100\n10111\n11111\n10010' }, why: 'Several 1s, but the largest full square is 2 × 2 in the middle right: area 4.' },
    { name: 'All rock', raw: { grid: '00\n00' }, why: 'No land at all, so the answer is 0.' },
    { name: 'Single row', raw: { grid: '0110' }, why: 'One row can only hold 1 × 1 squares: area 1.' },
    { name: 'All land', raw: { grid: '111\n111\n111' }, why: 'The whole 3 × 3 grid is one square: area 9.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, MAX_R);
    const cols = randInt(rand, 1, MAX_C);
    const p = rand() < 0.3 ? 0.95 : rand() < 0.5 ? 0.7 : 0.4;
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < p ? '1' : '0')).join(''));
    return { grid: g.join('\n') };
  },
});
