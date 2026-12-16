import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intList, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const MAX_ROWS = 3;
const MAX_COLS = 4;

const header = solveNote(
  'returns the most chocolates two friends can collect walking down the grid from the two top corners',
  'grid, a table of chocolate counts',
  'A plain function is enough: the grid is only read and one number comes back.',
  'Two agents moving in lock-step over the same board, where shared cells count once (robots, harvesters).',
);

function draw(v: Vars, input: In): Viz {
  const { grid } = input;
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const r = typeof v['r'] === 'number' && v['r'] >= 0 && v['r'] < rows ? v['r'] : -1;
  const a = typeof v['a'] === 'number' && v['a'] >= 0 && v['a'] < cols ? v['a'] : -1;
  const b = typeof v['b'] === 'number' && v['b'] >= 0 && v['b'] < cols ? v['b'] : -1;
  const cells = grid.map((row) => row.map((x) => S(x)));
  const tones = grid.map((row, i) => row.map((_, j) => (i === r && (j === a || j === b) ? ('on' as const) : ('plain' as const))));
  const deps: Array<[number, number]> = [];
  if (r >= 0 && r + 1 < rows && typeof v['da'] === 'number' && typeof v['db'] === 'number') {
    const na = a + v['da'];
    const nb = b + v['db'];
    if (a >= 0 && na >= 0 && na < cols) deps.push([r + 1, na]);
    if (b >= 0 && nb >= 0 && nb < cols) deps.push([r + 1, nb]);
  }
  return gridViz(cells, {
    tones,
    rowLabels: grid.map((_, i) => `row ${S(i)}`),
    current: r >= 0 && a >= 0 ? [r, a] : null,
    deps,
    depsLabel: 'the cells the two friends stand on (lit) and the next cells being tried',
  });
}

export const ninjaAndHisFriends = problem<In, number>({
  id: 'ninja-and-his-friends',
  title: 'Ninja and his Friends',
  source: restCredit(773, 'Ninja and his Friends', [
    page('TakeUForward practice page: "Ninja and his Friends"', 'https://takeuforward.org/practice/dsa/ninja-and-his-friends'),
    page('Code360: "Ninja and his Friends" (similar problem; title differs per the list)', 'https://www.naukri.com/code360/problems/ninja-and-his-friends_3125885', 'related'),
  ]),
  family: 'dp',
  catalogueIds: ['t0773'],
  fields: [{ name: 'grid', label: 'Chocolates grid', hint: `Rows separated by semicolons, numbers in a row by commas, each 0 to 100. ${S(2)}–${S(MAX_ROWS)} rows of ${S(2)}–${S(MAX_COLS)} numbers, all rows the same length.` }],
  limits: `2–${S(MAX_ROWS)} rows, 2–${S(MAX_COLS)} columns, each cell 0–100. (The original allows 50 × 50; three rows keep the try-all-nine-moves search inside the step budget.)`,
  parse(raw): Parsed<In> {
    const text = (raw['grid'] ?? '').trim();
    if (text === '') return err('grid', 'Enter the grid: rows separated by semicolons, numbers by commas.');
    const parts = text.split(/[;\n]+/).map((r) => r.trim()).filter((r) => r.length > 0);
    if (parts.length < 2 || parts.length > MAX_ROWS) return err('grid', `The grid has ${S(parts.length)} rows; it needs 2 to ${S(MAX_ROWS)}.`);
    const out: number[][] = [];
    for (const [k, r] of parts.entries()) {
      const p = intList(r, 'grid', { min: 2, max: MAX_COLS, lo: 0, hi: 100 });
      if (!p.ok) return err('grid', `Row ${S(k + 1)}: ${p.errors[0]?.message ?? 'not a list of numbers'} Each row needs 2 to ${S(MAX_COLS)} numbers from 0 to 100.`);
      if (out.length > 0 && p.input.length !== (out[0]?.length ?? 0)) return err('grid', `Row ${S(k + 1)} has ${S(p.input.length)} numbers but row 1 has ${S(out[0]?.length ?? 0)}; all rows must be the same length.`);
      out.push(p.input);
    }
    return { ok: true, input: { grid: out } };
  },
  oracle({ grid }) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    let best = 0;
    const total = 9 ** (rows - 1);
    for (let code = 0; code < total; code++) {
      let a = 0;
      let b = cols - 1;
      let sum = (grid[0]?.[a] ?? 0) + (a === b ? 0 : grid[0]?.[b] ?? 0);
      let x = code;
      let ok = true;
      for (let r = 1; r < rows; r++) {
        a += (x % 3) - 1;
        b += (Math.floor(x / 3) % 3) - 1;
        x = Math.floor(x / 9);
        if (a < 0 || a >= cols || b < 0 || b >= cols) {
          ok = false;
          break;
        }
        sum += (grid[r]?.[a] ?? 0) + (a === b ? 0 : grid[r]?.[b] ?? 0);
      }
      if (ok) best = Math.max(best, sum);
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try all nine move pairs on every row',
    idea: 'Both friends go down one row per step, and each can go down-left, straight down or down-right, so every step has 3 × 3 = 9 move pairs. Recursively try them all, collect each cell (a shared cell once), and keep the best total: 9^(rows - 1) paths.',
    watch: ['r', 'a', 'b', 'here', 'da', 'db', 'best'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  function collect(r, a, b) {
    if (a < 0 || a >= cols || b < 0 || b >= cols) {
      return -1;
    }
    const here = a === b ? grid[r][a] : grid[r][a] + grid[r][b];
    if (r === rows - 1) {
      return here;
    }
    let best = -1;
    for (let da = -1; da <= 1; da++) {
      for (let db = -1; db <= 1; db++) {
        best = Math.max(best, collect(r + 1, a + da, b + db));
      }
    }
    return here + best;
  }
  return collect(0, 0, cols - 1);
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows.', 'The walk ends on the last row.', 'grid.length read once.', 'Reading grid.length each time works the same.', 'Naming a size used in several places.'),
      N(3, 'Stores the number of columns.', 'Moves must stay between column 0 and cols - 1.', 'The length of the first row; all rows are equal.', 'Reading grid[r].length each time works the same.', 'Naming a size used in several places.'),
      N(4, 'Declares collect(r, a, b): the most chocolates from row r down, with the friends in columns a and b.', 'Both move one row per step, so one row number describes both.', 'Three parameters: the row and the two columns.', 'Two separate row numbers would always be equal, so one is enough.', 'A recursion over a joint state of two walkers.'),
      N(5, 'Checks whether either friend stepped off the grid.', 'A move outside the columns is not allowed.', 'Four bounds tests joined with ||.', 'Checking before calling would repeat the test at every call site.', 'Rejecting invalid states at the top of a recursion.'),
      N(6, 'Returns -1 to mark the move as impossible.', 'Any real total is 0 or more, so -1 always loses the Math.max.', 'A sentinel below every real answer.', '-Infinity also works but is avoided in traced values here.', 'Signalling a dead branch.'),
      N(8, 'Collects this row\'s chocolates, counting a shared cell once.', 'If both friends stand on the same cell, its chocolates are taken only once.', 'A ternary picks one cell or the sum of two.', 'Adding both and subtracting on a tie works the same.', 'Scoring a joint state.'),
      N(9, 'Checks whether this is the last row.', 'No moves are left below it.', 'Compares r with rows - 1.', 'Recursing to r = rows with 0 would work but adds calls.', 'The base case of the recursion.'),
      N(10, 'Returns just this row\'s chocolates.', 'Nothing more can be collected.', 'Returns the value of here alone.', 'Returning 0 would drop the last row.', 'Ending a path at the bottom row.'),
      N(12, 'Starts the best continuation at -1.', 'Some move pair below is always on the grid, so it replaces -1.', 'The same sentinel as off-grid moves.', 'Starting at 0 also works because a valid move always exists.', 'A running maximum with a sentinel.'),
      N(13, 'Tries the first friend\'s three moves: left, down, right.', 'Each friend may shift one column or stay.', 'da runs over -1, 0, 1.', 'Listing the three moves in an array works the same.', 'Branching over a walker\'s moves.'),
      N(14, 'Tries the second friend\'s three moves for each of the first\'s.', 'The pair of moves together decides the next state: 9 options.', 'db runs over -1, 0, 1.', 'Moving the friends one at a time breaks the shared-cell rule.', 'Branching over joint moves.'),
      N(15, 'Keeps the best total from the next row for this move pair.', 'Each pair leads to a smaller version of the same question.', 'collect(r + 1, a + da, b + db) folded in with Math.max.', 'Without a memo, the same states below are solved many times.', 'The recurrence of a grid DP with two walkers.'),
      N(18, 'Returns this row\'s chocolates plus the best continuation.', 'The friends collect here and then follow the best moves below.', 'Adds here and best together.', 'Storing it in a memo would avoid recomputation (the better approach).', 'Combining a step\'s gain with the best future.'),
      N(20, 'Starts the friends at the two top corners.', 'One begins in column 0, the other in the last column, on row 0.', 'collect(0, 0, cols - 1).', 'Swapping the two friends gives the same answer.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(9^R)', space: 'O(R)', reason: 'Each row offers 9 move pairs and there are R - 1 moves, so 9^(R - 1) paths are walked; the stack is R deep.' },
  },
  better: {
    name: 'Same recursion, remembering each (row, a, b)',
    idea: 'The best total from a state depends only on the row and the two columns, not on how the friends got there. There are only R · C · C states, so storing each answer the first time brings the work down to O(R · C² · 9).',
    watch: ['r', 'a', 'b', 'key', 'da', 'db', 'best', 'memo'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const memo = new Array(rows * cols * cols).fill(-1);
  function collect(r, a, b) {
    if (a < 0 || a >= cols || b < 0 || b >= cols) {
      return -1;
    }
    const key = (r * cols + a) * cols + b;
    if (memo[key] !== -1) {
      return memo[key];
    }
    let best = 0;
    if (r < rows - 1) {
      for (let da = -1; da <= 1; da++) {
        for (let db = -1; db <= 1; db++) {
          best = Math.max(best, collect(r + 1, a + da, b + db));
        }
      }
    }
    memo[key] = (a === b ? grid[r][a] : grid[r][a] + grid[r][b]) + best;
    return memo[key];
  }
  return collect(0, 0, cols - 1);
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows.', 'It sizes the memo and marks the last row.', 'grid.length read once.', 'Reading grid.length each time works the same.', 'Naming a size used in several places.'),
      N(3, 'Stores the number of columns.', 'It sizes the memo and bounds the moves.', 'The length of the first row.', 'Reading grid[r].length each time works the same.', 'Naming a size used in several places.'),
      N(4, 'Makes one memo slot per (row, a, b), all -1.', 'Real totals are 0 or more, so -1 can mean "not solved yet".', 'A flat array of rows · cols · cols slots.', 'A 3-D nested array or a Map with string keys also works, more slowly.', 'Memoising a three-part state.'),
      N(5, 'Declares collect(r, a, b): the most chocolates from row r down, friends in columns a and b.', 'One row number describes both friends because they move together.', 'Three parameters.', 'Two separate row numbers would always be equal.', 'A memoised recursion over a joint state.'),
      N(6, 'Checks whether either friend stepped off the grid.', 'Such a move is not allowed.', 'Four bounds tests joined with ||.', 'Checking before each call would repeat the test.', 'Rejecting invalid states.'),
      N(7, 'Returns -1 to mark the move as impossible.', 'It loses every Math.max against a real total.', 'A sentinel below every real answer.', '-Infinity also works but is avoided in traced values here.', 'Signalling a dead branch.'),
      N(9, 'Turns (r, a, b) into one slot number.', 'A flat array needs a single index per state.', '(r · cols + a) · cols + b is unique for each triple.', 'A string key like "r,a,b" in a Map is easier to read but slower.', 'Flattening a multi-dimensional index.'),
      N(10, 'Checks whether this state was solved before.', 'Different move sequences reach the same (row, a, b).', 'A slot other than -1 holds a finished answer.', 'Skipping it turns this back into the brute force.', 'The lookup of top-down memoisation.'),
      N(11, 'Returns the stored answer at once.', 'Solving the state again would repeat a whole subtree.', 'Reads the stored memo[key].', 'Nothing is cheaper than a stored value.', 'Reusing an overlapping subproblem.'),
      N(13, 'Starts the best continuation at 0.', 'On the last row there is nothing below; otherwise some move always stays on the grid and scores 0 or more.', 'A plain zero, the neutral start.', 'Starting at -1 needs a special case for the last row.', 'A running maximum with a safe start.'),
      N(14, 'Checks whether there is a row below.', 'On the last row no moves remain.', 'Compares r with rows - 1.', 'Recursing to r = rows and returning 0 there adds many calls.', 'The base case folded into a guard.'),
      N(15, 'Tries the first friend\'s three moves: left, down, right.', 'Each friend may shift one column or stay.', 'da runs over -1, 0, 1.', 'Listing the moves in an array works the same.', 'Branching over a walker\'s moves.'),
      N(16, 'Tries the second friend\'s three moves for each of the first\'s.', 'The pair of moves decides the next state: 9 options.', 'db runs over -1, 0, 1.', 'Moving the friends one at a time breaks the shared-cell rule.', 'Branching over joint moves.'),
      N(17, 'Keeps the best total from the next row for this move pair.', 'Each pair leads to a smaller version of the question, now solved at most once.', 'Math.max with collect(r + 1, a + da, b + db).', 'Without the memo the same states are solved again and again.', 'The recurrence of a grid DP with two walkers.'),
      N(21, 'Stores this row\'s chocolates (a shared cell once) plus the best continuation.', 'That is the answer for this state; saving it lets later visits reuse it.', 'A ternary picks one cell or two, then best is added.', 'Saving before the loop would store an unfinished value.', 'The store of top-down memoisation.'),
      N(22, 'Returns the stored answer.', 'The caller needs this state\'s best total.', 'Reads the slot just written.', 'Returning the expression again would compute it twice.', 'Ending one memoised call.'),
      N(24, 'Starts the friends at the two top corners.', 'One in column 0, the other in the last column, on row 0.', 'collect(0, 0, cols - 1).', 'Swapping the friends gives the same answer.', 'Kicking off a memoised search.'),
    ],
    complexity: { time: 'O(R · C² · 9)', space: 'O(R · C²)', reason: 'Each of the R · C · C states is solved once with 9 move pairs; the memo holds R · C² numbers and the stack is R deep.' },
  },
  optimal: {
    name: 'Bottom-up, one row of (a, b) pairs at a time',
    idea: 'Fill a C × C table for the last row first: each pair just collects its cells. Then go up one row at a time: a pair\'s value is its own chocolates plus the best of the nine pairs it can move to in the row below. Only the row below is needed, so two C × C tables are enough.',
    watch: ['r', 'a', 'b', 'da', 'db', 'best', 'cur', 'next'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  let next = [];
  let cur = [];
  let r = 0;
  let a = 0;
  let b = 0;
  let da = 0;
  let db = 0;
  let best = 0;
  for (r = rows - 1; r >= 0; r--) {
    cur = Array.from({ length: cols }, () => new Array(cols).fill(0));
    for (a = 0; a < cols; a++) {
      for (b = 0; b < cols; b++) {
        best = 0;
        if (r < rows - 1) {
          for (da = Math.max(-1, -a); da <= Math.min(1, cols - 1 - a); da++) {
            for (db = Math.max(-1, -b); db <= Math.min(1, cols - 1 - b); db++) {
              best = Math.max(best, next[a + da][b + db]);
            }
          }
        }
        cur[a][b] = (a === b ? grid[r][a] : grid[r][a] + grid[r][b]) + best;
      }
    }
    next = cur;
  }
  return next[0][cols - 1];
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows.', 'The table is filled from the last row up to row 0.', 'grid.length read once.', 'Reading grid.length each time works the same.', 'Naming a size used in several places.'),
      N(3, 'Stores the number of columns.', 'Each table is cols × cols, one cell per pair of columns.', 'The length of the first row.', 'Reading grid[r].length each time works the same.', 'Naming a size used in several places.'),
      N(4, 'Declares next, the finished table for the row below.', 'A row\'s values depend only on the row directly below it.', 'Starts empty; it is set after the last row is filled.', 'A full R × C × C table works too, with R times the memory.', 'Rolling DP tables.'),
      N(5, 'Declares cur, the table being filled for row r.', 'New values must not overwrite the row below while it is still being read.', 'Starts empty; rebuilt for every row.', 'Updating one table in place would mix rows.', 'Rolling DP tables.'),
      N(6, 'Declares the row counter r before the loop.', 'Watched names declared up front can be shown on every step.', 'let r = 0, set by the for loop.', 'Declaring it in the for header hides it from the trace.', 'Keeping traced loop variables in scope.'),
      N(7, 'Declares a, the first friend\'s column.', 'Every pair (a, b) gets a value.', 'let a = 0, reused for every row.', 'Declaring it in the for header hides it from the trace.', 'Keeping traced loop variables in scope.'),
      N(8, 'Declares b, the second friend\'s column.', 'Every pair (a, b) gets a value.', 'let b = 0, reused for every row.', 'Declaring it in the for header hides it from the trace.', 'Keeping traced loop variables in scope.'),
      N(9, 'Declares da, the first friend\'s move.', 'Each pair looks at three moves for the first friend.', 'let da = 0, overwritten by its loop.', 'Declaring it in the for header hides it from the trace.', 'Keeping traced loop variables in scope.'),
      N(10, 'Declares db, the second friend\'s move.', 'Each pair looks at three moves for the second friend.', 'let db = 0, overwritten by its loop.', 'Declaring it in the for header hides it from the trace.', 'Keeping traced loop variables in scope.'),
      N(11, 'Declares best, the best value reachable in the row below.', 'Each pair adds the best of its nine next pairs.', 'let best = 0, reset for every pair.', 'Computing the max inline makes the line hard to read.', 'Keeping traced loop variables in scope.'),
      N(12, 'Goes from the last row up to row 0.', 'A row needs the row below to be finished first.', 'r counts down from rows - 1.', 'Going top-down needs "best so far from the top", a forward DP, which also works.', 'Ordering a DP so dependencies come first.'),
      N(13, 'Makes a fresh cols × cols table of zeros for row r.', 'Every pair (a, b) on this row gets its own value.', 'Array.from builds separate rows.', 'new Array(cols).fill(row) would share one row object.', 'Allocating the next DP layer.'),
      N(14, 'Walks over every column a of the first friend.', 'All pairs must be filled, not only reachable ones.', 'a from 0 to cols - 1.', 'Only a ≤ b is needed by symmetry, halving the work.', 'Filling a 2-D table.'),
      N(15, 'Walks over every column b of the second friend.', 'All pairs must be filled.', 'b from 0 to cols - 1.', 'Only b ≥ a is needed by symmetry.', 'Filling a 2-D table.'),
      N(16, 'Resets best for this pair.', 'Each pair looks at its own nine next pairs.', 'Sets best back to 0.', 'Carrying it from the last pair would mix pairs.', 'Resetting a per-cell accumulator.'),
      N(17, 'Checks whether there is a row below.', 'On the last row nothing more can be collected.', 'Compares r with rows - 1.', 'A padded extra row of zeros removes this check.', 'Handling the base row inside the loop.'),
      N(18, 'Tries the first friend\'s moves that stay on the grid.', 'Each friend may shift one column or stay, but never off the edge.', 'da runs from max(-1, -a) to min(1, cols - 1 - a), clipping the edges.', 'Looping over -1..1 and testing bounds inside costs an extra check per pair.', 'Branching over a walker\'s moves with clipped bounds.'),
      N(19, 'Tries the second friend\'s moves that stay on the grid.', 'Together they give up to nine next pairs.', 'db runs from max(-1, -b) to min(1, cols - 1 - b), clipping the edges.', 'Moving the friends one at a time breaks the shared-cell rule.', 'Branching over joint moves with clipped bounds.'),
      N(20, 'Keeps the best value among the next pairs.', 'The friends should move to whichever pair below collects the most.', 'Math.max with next[a + da][b + db].', 'Storing the move too would let the path be printed.', 'The transition of a grid DP with two walkers.'),
      N(24, 'Sets this pair\'s value: its chocolates (a shared cell once) plus the best below.', 'That is the most the friends can collect from here down.', 'A ternary picks one cell or two, then best is added.', 'Adding both cells and subtracting on a tie works the same.', 'Writing a DP cell.'),
      N(27, 'Makes this row\'s table the "row below" for the next pass.', 'The row above needs exactly this table.', 'next now points at cur.', 'Copying cell by cell is slower and pointless.', 'Swapping rolling DP tables.'),
      N(29, 'Returns the value for the friends at the two top corners.', 'Row 0\'s table is in next after the last swap; they start in columns 0 and cols - 1.', 'Reads next[0][cols - 1].', 'Returning the max over all pairs would ignore the fixed starts.', 'Reading the answer from the final DP layer.'),
    ],
    complexity: { time: 'O(R · C² · 9)', space: 'O(C²)', reason: 'Every row fills C × C pairs, each looking at 9 next pairs; only two C × C tables are kept.' },
  },
  teaching: {
    statement: 'A grid holds chocolates in each cell. Two friends start on the top row: one in the leftmost cell, one in the rightmost. Each step, both move down one row, each to the cell straight below or one column to the left or right of it, staying inside the grid. Each friend collects the chocolates of every cell they stand on, but a cell both stand on at the same time counts only once. Return the most chocolates they can collect together by the bottom row.',
    inputFormat: 'grid: R rows of C whole numbers from 0 to 100 (R, C at least 2).',
    outputFormat: 'One whole number: the most chocolates the two friends can collect together.',
    intuition: 'Moving the friends together, one row at a time, means a single state (row, column of one, column of the other) captures everything. From each state there are nine move pairs, and the best total from a state never depends on the past: a 3-D DP that can roll down to two C × C tables.',
    bruteForce: 'Recursively try all nine move pairs on every row: O(9^R).',
    optimal: 'DP over (row, a, b), filled bottom-up with two rolling C × C tables: O(R · C² · 9) time, O(C²) memory.',
    edgeCases: ['Two columns only → the friends can only stay or swap sides, and meeting on one cell counts it once.', 'All zeros → the answer is 0.', 'Both friends on the same cell → its chocolates must not be counted twice.'],
    mistakes: ['Moving the friends independently (separate DPs), which cannot handle the shared-cell rule.', 'Counting a shared cell twice.', 'Forgetting to keep both friends inside the grid when trying moves.'],
    hints: ['Why should both friends move down at the same time?', 'What three numbers describe the situation after some steps?', 'How many different move pairs are there per step?'],
    interview: 'This is the Cherry Pickup II / Chocolates Pickup pattern: state (row, a, b), nine transitions, shared cell once. Write the memoised recursion first, then the bottom-up version with two C × C tables, and mention the a ≤ b symmetry as a constant-factor saving.',
  },
  examples: [
    { name: 'Friends drift inward', raw: { grid: '3, 1, 4, 6; 0, 7, 8, 2; 5, 9, 3, 1' }, why: 'Both friends do best by drifting toward the middle columns; a 3 × 4 grid shows all nine move pairs.' },
    { name: 'Narrow grid, shared cell', raw: { grid: '2, 5; 9, 1' }, why: 'With two columns the friends could meet on the 9, but it would count once; staying apart (9 + 1) is better.' },
    { name: 'All zeros', raw: { grid: '0, 0, 0; 0, 0, 0; 0, 0, 0' }, why: 'Nothing to collect: the answer is 0 whatever the moves.' },
    { name: 'Only one can take the 50', raw: { grid: '1, 0, 1; 0, 50, 0; 6, 0, 6' }, why: 'Only one friend can take the 50 (sharing counts it once), and from the middle both bottom corners are still reachable.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 2, MAX_ROWS);
    const cols = rand() < 0.8 ? randInt(rand, 2, 3) : MAX_COLS;
    const hi = rand() < 0.5 ? 9 : 100;
    return { grid: Array.from({ length: rows }, () => Array.from({ length: cols }, () => S(randInt(rand, 0, hi))).join(', ')).join('; ') };
  },
});
