import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly heights: number[][];
}

const MAX_SIDE = 5;
const MAX_H = 9;

const header = solveNote(
  'returns, for every person in the grid, how many people they can see to their right and below',
  'heights, the grid of heights (rows top to bottom)',
  'A plain function is enough; the grid is only read.',
  'Line-of-sight counts along rows and columns: queues, skylines, people in a hall.',
);

function parseGrid(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('heights', 'Enter at least one row: heights separated by spaces, rows on separate lines (or separated by ;).');
  if (lines.length > MAX_SIDE) return err('heights', `${S(lines.length)} rows is over the limit of ${S(MAX_SIDE)}.`);
  const grid: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length > MAX_SIDE) return err('heights', `Row ${S(i + 1)} has ${S(parts.length)} heights; the limit is ${S(MAX_SIDE)}.`);
    const row: number[] = [];
    for (const p of parts) {
      if (!/^\d+$/.test(p) || Number(p) < 1 || Number(p) > MAX_H) return err('heights', `Row ${S(i + 1)}: "${p}" is not a whole number from 1 to ${S(MAX_H)}.`);
      row.push(Number(p));
    }
    const first = grid[0];
    if (first !== undefined && first.length !== row.length) return err('heights', `Row ${S(i + 1)} has ${S(row.length)} heights but row 1 has ${S(first.length)}; every row needs the same length.`);
    grid.push(row);
  }
  return { ok: true, input: { heights: grid } };
}

type V = Readonly<Record<string, unknown>>;

/** The heights grid with each person's count so far; the current person lit, the person being looked at as a dependency. */
function draw(v: V, input: In, line: number): Viz {
  const answer = Array.isArray(v['answer']) ? (v['answer'] as unknown[]) : [];
  const cells = input.heights.map((row, r) =>
    row.map((h, c) => {
      const a = answer[r];
      const got = Array.isArray(a) ? (a as unknown[])[c] : undefined;
      return typeof got === 'number' && got > 0 ? `${S(h)} · sees ${S(got)}` : S(h);
    }),
  );
  const m = input.heights.length;
  const n = input.heights[0]?.length ?? 0;
  const inside = (a: number, b: number): boolean => a >= 0 && a < m && b >= 0 && b < n;
  const r = typeof v['r'] === 'number' ? v['r'] : -1;
  const c = typeof v['c'] === 'number' ? v['c'] : -1;
  const k = typeof v['k'] === 'number' ? v['k'] : -1;
  const current: [number, number] | null = inside(r, c) ? [r, c] : null;
  const deps: Array<[number, number]> = [];
  if (current !== null && line >= 10 && line <= 21) {
    const cell: [number, number] = line >= 17 ? [k, c] : [r, k];
    if (inside(cell[0], cell[1])) deps.push(cell);
  }
  return gridViz(cells, {
    tones: cells.map((row, i) => row.map((_, j) => (current !== null && current[0] === i && current[1] === j ? ('on' as const) : ('plain' as const)))),
    current,
    deps,
    depsLabel: 'the person being looked at',
  });
}

export const numberOfPeopleThatCanBeSeenInAGrid = problem<In, number[][]>({
  id: 'number-of-people-that-can-be-seen-in-a-grid',
  title: 'Number of People That Can Be Seen in a Grid',
  source: restCredit(663, 'Number of People That Can Be Seen in a Grid', [
    tufPage('number-of-people-that-can-be-seen-in-a-grid', 'Number of People That Can Be Seen in a Grid'),
    doocs(2282, 'Number of People That Can Be Seen in a Grid'),
    leetcode('number-of-people-that-can-be-seen-in-a-grid', 2282, 'Number of People That Can Be Seen in a Grid'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0663'],
  fields: [
    {
      name: 'heights',
      label: 'Heights grid',
      hint: `One row per line (or rows separated by ;), heights separated by spaces. Heights 1 to ${S(MAX_H)}; 1 to ${S(MAX_SIDE)} rows and columns; all rows the same length.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_SIDE)} rows and 1–${S(MAX_SIDE)} columns; heights from 1 to ${S(MAX_H)}. (The original allows 400 × 400 grids and heights up to 10⁵.)`,
  parse: (raw) => parseGrid(raw['heights']),
  oracle({ heights }) {
    const m = heights.length;
    const n = heights[0]?.length ?? 0;
    const at = (r: number, c: number): number => heights[r]?.[c] ?? 0;
    const sees = (a: number, b: number, between: number[]): boolean => between.every((x) => x < Math.min(a, b));
    return heights.map((row, r) =>
      row.map((h, c) => {
        let count = 0;
        for (let c2 = c + 1; c2 < n; c2++) if (sees(h, at(r, c2), row.slice(c + 1, c2))) count++;
        for (let r2 = r + 1; r2 < m; r2++) {
          const between: number[] = [];
          for (let k = r + 1; k < r2; k++) between.push(at(k, c));
          if (sees(h, at(r2, c), between)) count++;
        }
        return count;
      }),
    );
  },
  format: (o) => o.map((row) => row.join(' ')).join('; '),
  pic: (v, input) => draw(v, input, -1),
  brute: {
    name: 'Look right and down from every person',
    idea: 'For each person, walk along the row to the right and then down the column, keeping block, the tallest height passed so far. Another person is visible exactly when block is lower than both of them. Each person walks up to m + n cells, so the total is O(mn(m + n)).',
    watch: ['r', 'c', 'h', 'k', 'block', 'answer'],
    pic: (v, input, line) => draw(v, input, line),
    listing: `function solve({ heights }) {
  const rows = heights.length;
  const cols = heights[0].length;
  const answer = [];
  for (let r = 0; r < rows; r++) {
    answer.push(new Array(cols).fill(0));
    for (let c = 0; c < cols; c++) {
      const h = heights[r][c];
      let block = 0;
      for (let k = c + 1; k < cols; k++) {
        if (block < h && block < heights[r][k]) {
          answer[r][c]++;
        }
        block = Math.max(block, heights[r][k]);
      }
      block = 0;
      for (let k = r + 1; k < rows; k++) {
        if (block < h && block < heights[k][c]) {
          answer[r][c]++;
        }
        block = Math.max(block, heights[k][c]);
      }
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows.', 'The downward walks stop at the last row.', 'heights.length counts the rows.', 'Reading heights.length in every loop test works too.', 'Naming grid dimensions once.'),
      N(3, 'Stores the number of columns.', 'The rightward walks stop at the last column.', 'Every row has the same length, so row 0 gives it.', 'Reading the length of each row separately is only needed for ragged grids.', 'Naming grid dimensions once.'),
      N(4, 'Starts answer, the grid of counts, empty.', 'Each person gets one count; rows are added as they are reached.', 'An array of rows, filled row by row.', 'Building the full zero grid first also works.', 'Building an output grid the same shape as the input.'),
      N(5, 'Picks row r of the grid.', 'Every person in every row needs a count.', 'r runs from the top row down.', 'Any visiting order works here, because each count is computed on its own.', 'Row-major traversal of a grid.'),
      N(6, 'Adds a row of zeros to answer for row r.', 'Each person starts having seen nobody.', 'new Array(cols).fill(0) makes the row.', 'Pushing counts one by one would also work.', 'Preparing an output row.'),
      N(7, 'Picks the person in column c of row r.', 'This person will look right and then down.', 'c runs from left to right.', 'Order does not matter in this brute force.', 'Visiting each cell of a row.'),
      N(8, 'Reads the person\'s height h.', 'Visibility compares the walls in between with this height.', 'A direct read of heights[r][c]; the grid is never changed.', 'Reading it inside every test would repeat the lookup.', 'Caching the current cell\'s value.'),
      N(9, 'Starts block, the tallest person passed so far, at 0.', 'Before the first step nobody stands in between, and every height is at least 1.', '0 is below every real height.', 'Rescanning the gap for each target would add another factor of n.', 'A running maximum along a line of sight.'),
      N(10, 'Walks k to the right along row r.', 'Everyone to the right is a candidate to be seen.', 'k runs from c + 1 to the last column.', 'Stopping once someone at least as tall as h is passed would save time; the brute keeps it plain.', 'Scanning one direction from a cell.'),
      N(11, 'Checks that everyone in between is shorter than both people.', 'That is exactly the rule for seeing someone.', 'block < h and block < heights[r][k]: the tallest in between is shorter than each of them.', 'Comparing with <= would let an equal-height person in between be looked over.', 'A line-of-sight test with a running maximum.'),
      N(12, 'Adds one to the count of person (r, c).', 'Person (r, k) is visible.', '++ on the answer cell.', 'Collecting the visible people in a list would show who, not just how many.', 'Counting matches.'),
      N(14, 'Raises block to include person (r, k).', 'For the next k, this person stands in between.', 'Math.max keeps the tallest height so far.', 'Updating before the test would put the target inside its own gap.', 'Growing a window by one cell.'),
      N(16, 'Resets block to 0 for the downward walk.', 'The column walk has its own people in between.', 'A fresh running maximum.', 'Forgetting this reset would carry the row\'s tallest into the column.', 'Restarting a running value between scans.'),
      N(17, 'Walks k down column c.', 'Everyone below is a candidate to be seen.', 'k runs from r + 1 to the last row.', 'Stopping early is possible once someone at least as tall is passed.', 'Scanning one direction from a cell.'),
      N(18, 'Checks that everyone in between is shorter than both people.', 'The same visibility rule, now along the column.', 'block < h and block < heights[k][c].', 'Using <= would ignore an equal-height person blocking the view.', 'A line-of-sight test with a running maximum.'),
      N(19, 'Adds one to the count of person (r, c).', 'Person (k, c) is visible.', '++ on the answer cell.', 'A list of positions would show who is seen as well.', 'Counting matches.'),
      N(21, 'Raises block to include person (k, c).', 'For the next k, this person stands in between.', 'Math.max keeps the tallest height so far.', 'Updating before the test would put the target inside its own gap.', 'Growing a window by one cell.'),
      N(25, 'Returns the grid of counts.', 'Every person has looked right and down.', 'answer has the same shape as heights.', 'Returning a flat list would lose the grid shape.', 'Returning a per-cell result grid.'),
    ],
    complexity: { time: 'O(mn(m + n))', space: 'O(1)', reason: 'Each of the mn people walks up to n - 1 cells right and m - 1 cells down; apart from the answer grid only a few numbers are kept.' },
  },
  optimal: {
    name: 'One monotonic stack per row and per column',
    idea: 'Scan each row from right to left with a stack of heights that strictly decrease from bottom to top. A new person sees everyone they pop (those shorter), plus the first person who is not shorter, if any. An equal-height person is popped too, because they are now hidden behind the newcomer. Columns are scanned the same way from bottom to top.',
    watch: ['r', 'c', 'h', 'stack', 'answer'],
    listing: `function solve({ heights }) {
  const rows = heights.length;
  const cols = heights[0].length;
  const answer = [];
  for (let r = 0; r < rows; r++) {
    answer.push(new Array(cols).fill(0));
  }
  for (let r = 0; r < rows; r++) {
    const stack = [];
    for (let c = cols - 1; c >= 0; c--) {
      const h = heights[r][c];
      while (stack.length > 0 && stack[stack.length - 1] < h) {
        stack.pop();
        answer[r][c]++;
      }
      if (stack.length > 0) {
        answer[r][c]++;
      }
      while (stack.length > 0 && stack[stack.length - 1] === h) {
        stack.pop();
      }
      stack.push(h);
    }
  }
  for (let c = 0; c < cols; c++) {
    const stack = [];
    for (let r = rows - 1; r >= 0; r--) {
      const h = heights[r][c];
      while (stack.length > 0 && stack[stack.length - 1] < h) {
        stack.pop();
        answer[r][c]++;
      }
      if (stack.length > 0) {
        answer[r][c]++;
      }
      while (stack.length > 0 && stack[stack.length - 1] === h) {
        stack.pop();
      }
      stack.push(h);
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows.', 'The column scans start from the last row.', 'heights.length counts the rows.', 'Reading heights.length in each loop works too.', 'Naming grid dimensions once.'),
      N(3, 'Stores the number of columns.', 'The row scans start from the last column.', 'Every row has the same length, so row 0 gives it.', 'Per-row lengths are only needed for ragged grids.', 'Naming grid dimensions once.'),
      N(4, 'Starts answer, the grid of counts.', 'Both passes add to the same counts, so the grid must exist first.', 'An array of rows.', 'Two separate grids added at the end would use more memory.', 'Building an output grid.'),
      N(5, 'Walks over the rows to create them.', 'Every row needs a zero row before either pass writes to it.', 'r runs over all rows.', 'Array.from with a callback would do this in one expression.', 'Preparing an output grid.'),
      N(6, 'Adds a row of zeros for row r.', 'Each person starts having seen nobody.', 'fill(0) gives cols zeros.', 'Using fill on an outer array of rows would share one row object, a classic bug.', 'Allocating independent rows.'),
      N(8, 'Picks row r for the rightward-looking pass.', 'Each row is an independent line of people looking right.', 'r runs over all rows.', 'Rows could be handled in any order.', 'Applying a 1-D stack method to every row.'),
      N(9, 'Starts an empty stack for this row.', 'It will hold the heights to the right that are still visible from further left.', 'Heights strictly decrease from bottom to top.', 'Reusing one stack across rows would mix different rows.', 'A fresh monotonic stack per line.'),
      N(10, 'Moves c from the right end to the left end of the row.', 'When person c is handled, everyone to their right is already summarised in the stack.', 'c counts down from cols - 1.', 'A left-to-right scan would answer "who sees me" instead.', 'Right-to-left monotonic stack scans.'),
      N(11, 'Reads the height h of person (r, c).', 'Everything on this step compares with it.', 'A direct read of heights[r][c]; the grid is never changed.', 'Reading it in each test would repeat the lookup.', 'Caching the current cell\'s value.'),
      N(12, 'Keeps popping while the nearest stacked person is shorter than h.', 'Each of them is visible from (r, c), and none can be seen past (r, c) by anyone further left.', 'Compares the top height with h.', 'Popping on <= here would miss the equal-height case, which counts once and then is removed below.', 'Maintaining a monotonic stack.'),
      N(13, 'Pops the shorter person.', 'They are hidden behind (r, c) for everyone further left.', 'pop removes the top height.', 'Keeping them would make later counts too large.', 'Discarding dominated candidates.'),
      N(14, 'Counts the popped person as seen.', 'Everyone between them and (r, c) was already popped as shorter than them.', '++ on the answer cell.', 'Counting stack.length differences works too but reads worse.', 'Counting during pops.'),
      N(16, 'Checks whether anyone at least as tall is still to the right.', 'The first such person is visible too, but nobody behind them.', 'A non-empty stack has that person on top.', 'Counting them in the pop loop would wrongly remove a taller person.', 'Counting the first blocker.'),
      N(17, 'Counts that first person who is not shorter.', 'They are visible: everyone between them was shorter than both.', '++ on the answer cell.', 'Skipping this would undercount whenever a taller person stands to the right.', 'Counting the boundary element of a stack.'),
      N(19, 'Keeps popping while the top has exactly height h.', 'An equal person behind (r, c) can no longer be seen from further left.', 'Compares the top height with h for equality.', 'Leaving them would let a taller person on the left count them twice.', 'Removing equal elements from a strict stack.'),
      N(20, 'Pops the equal-height person.', 'They are fully hidden behind (r, c).', 'pop removes the top height.', 'Without it, the stack would stop being strictly decreasing.', 'Keeping a stack strictly monotonic.'),
      N(22, 'Pushes h onto the stack.', 'Person (r, c) may be seen by people further left.', 'push puts h on top, the smallest height in the stack.', 'Pushing before the pops would compare h with itself.', 'The last step of a monotonic stack pass.'),
      N(25, 'Picks column c for the downward-looking pass.', 'Each column is an independent line of people looking down.', 'c runs over all columns.', 'Transposing the grid and reusing the row pass also works but copies the grid.', 'Applying a 1-D stack method to every column.'),
      N(26, 'Starts an empty stack for this column.', 'It holds the heights below that are still visible from above.', 'Heights strictly decrease from bottom to top.', 'Reusing the row stack would mix unrelated people.', 'A fresh monotonic stack per line.'),
      N(27, 'Moves r from the bottom row up to the top row.', 'When person r is handled, everyone below is summarised in the stack.', 'r counts down from rows - 1.', 'A top-down scan would answer "who sees me from above" instead.', 'Bottom-to-top monotonic stack scans.'),
      N(28, 'Reads the height h of person (r, c).', 'Everything on this step compares with it.', 'A direct read of heights[r][c]; the grid is never changed.', 'Reading it in each test would repeat the lookup.', 'Caching the current cell\'s value.'),
      N(29, 'Keeps popping while the nearest stacked person below is shorter than h.', 'They are visible from (r, c) and hidden from anyone above it.', 'Compares the top height with h.', 'Popping on <= would mishandle equal heights.', 'Maintaining a monotonic stack.'),
      N(30, 'Pops the shorter person.', 'They can no longer be seen past (r, c).', 'pop removes the top height.', 'Keeping them would overcount for people above.', 'Discarding dominated candidates.'),
      N(31, 'Counts the popped person as seen.', 'Everyone between was already popped as shorter than them.', '++ on the answer cell, adding to the row count.', 'A separate column grid summed later costs extra memory.', 'Counting during pops.'),
      N(33, 'Checks whether anyone at least as tall is still below.', 'The first such person is visible, but nobody behind them.', 'A non-empty stack has that person on top.', 'Counting them in the pop loop would remove a taller person.', 'Counting the first blocker.'),
      N(34, 'Counts that first person who is not shorter.', 'Everyone between them and (r, c) was shorter than both.', '++ on the answer cell.', 'Skipping it would undercount whenever someone taller stands below.', 'Counting the boundary element of a stack.'),
      N(36, 'Keeps popping while the top has exactly height h.', 'An equal person below (r, c) is hidden from everyone above.', 'Compares the top height with h for equality.', 'Leaving them would let a taller person above count them wrongly.', 'Removing equal elements from a strict stack.'),
      N(37, 'Pops the equal-height person.', 'They are fully hidden behind (r, c).', 'pop removes the top height.', 'Without it the stack is no longer strictly decreasing.', 'Keeping a stack strictly monotonic.'),
      N(39, 'Pushes h onto the stack.', 'Person (r, c) may be seen by people above.', 'push puts h on top.', 'Pushing before the pops would compare h with itself.', 'The last step of a monotonic stack pass.'),
      N(42, 'Returns the grid of counts.', 'Both passes have added their counts.', 'answer has the same shape as heights.', 'Returning a flat list would lose the grid shape.', 'Returning a per-cell result grid.'),
    ],
    complexity: { time: 'O(mn)', space: 'O(max(m, n))', reason: 'Every height is pushed and popped at most once in its row pass and once in its column pass; a stack holds at most one row or column at a time (the answer grid is the output).' },
  },
  teaching: {
    statement: 'A grid holds the heights of people standing in rows and columns. A person can see another person who is in the same row to their right, or in the same column below them, when everyone standing strictly between the two is shorter than both of them. Return a grid of the same shape giving, for each person, how many people they can see.',
    inputFormat: 'heights: rows of positive whole numbers, every row the same length.',
    outputFormat: 'A grid of counts the same shape as the input, rows separated by "; " and counts by spaces.',
    intuition: 'Looking right along a row, someone shorter than a newcomer is hidden from everyone further left once the newcomer stands in front of them. That is the "pop the shorter ones" rule of a monotonic stack. The pops are exactly the people the newcomer sees, plus the first person who is not shorter.',
    bruteForce: 'From every person walk right and down with a running maximum of the people in between: O(mn(m + n)).',
    optimal: 'A right-to-left monotonic stack per row and a bottom-to-top one per column: O(mn) time, O(max(m, n)) extra memory.',
    edgeCases: ['A single row: only rightward looks count.', 'A single column: only downward looks count.', 'A 1 × 1 grid: the answer is 0.', 'Equal heights side by side: the nearer one is seen, and it hides every person behind it.'],
    mistakes: ['Forgetting to count the first person who is at least as tall (the one left on the stack).', 'Not popping equal heights, so a taller person further away counts someone hidden behind an equal one.', 'Counting people to the left or above, which the problem does not ask for.'],
    hints: ['Looking along one row only: which people to the right can never be seen again once someone taller stands in front of them?', 'When you pop shorter people for the newcomer, how many of them does the newcomer see?'],
    interview: 'Reduce the grid to independent 1-D lines first: rows looking right, columns looking down. Then solve the 1-D "visible people in a queue" problem with a monotonic stack and explain the equal-height rule carefully.',
  },
  examples: [
    { name: 'Mixed grid with equal heights', raw: { heights: '3 1 2\n2 2 4\n2 5 2' }, why: 'Row 2 and column 0 contain side-by-side equal heights, which block the people behind them.' },
    { name: 'Single person', raw: { heights: '7' }, why: 'The smallest grid: nobody else to see, so the count is 0.' },
    { name: 'Single row', raw: { heights: '4 1 3 2 5' }, why: 'Only rightward looks exist; the 4 sees the 1, the 3 and the 5 but not the 2 hidden behind the 3.' },
    { name: 'Single column', raw: { heights: '2; 3; 1; 1' }, why: 'Only downward looks exist; the equal pair of 1s at the bottom means the 3 sees just one of them.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX_SIDE);
    const n = randInt(rand, 1, MAX_SIDE);
    const hi = rand() < 0.4 ? 3 : MAX_H;
    const rows = Array.from({ length: m }, () => Array.from({ length: n }, () => S(randInt(rand, 1, hi))).join(' '));
    return { heights: rows.join('\n') };
  },
});
