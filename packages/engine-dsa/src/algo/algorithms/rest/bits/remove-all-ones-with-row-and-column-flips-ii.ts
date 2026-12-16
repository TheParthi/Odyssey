import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const MAX_CELLS = 8;

const header = solveNote(
  'returns the fewest moves that empty the grid, where a move picks a 1 and zeroes its whole row and whole column',
  'grid, a list of rows of 0s and 1s',
  'A plain function fits: the grid is only read and one number comes back.',
  'Fewest-moves puzzles on small boards, where each board can be packed into the bits of one number.',
);

/** The board being looked at: a bitmask state in the BFS, the current copy in the recursion, else the input. */
function flipsPic(v: Vars, input: In): Viz {
  const m = input.grid.length;
  const n = input.grid[0]?.length ?? 0;
  let board: number[][] = input.grid;
  if (typeof v['mask'] === 'number' && v['mask'] >= 0) {
    const mask = v['mask'];
    board = input.grid.map((row, i) => row.map((_, j) => (mask >> (i * n + j)) & 1));
  } else if (Array.isArray(v['g'])) {
    board = v['g'] as number[][];
  }
  let cur: [number, number] | null = null;
  if (typeof v['cell'] === 'number' && v['cell'] >= 0 && v['cell'] < m * n) cur = [Math.floor(v['cell'] / n), v['cell'] % n];
  else if (typeof v['i'] === 'number' && typeof v['j'] === 'number' && v['i'] < m && v['j'] < n) cur = [v['i'], v['j']];
  const cells = board.map((row) => row.map((x) => S(x)));
  const tones = board.map((row, i) => row.map((x, j) => (cur !== null && (cur[0] === i || cur[1] === j) ? ('on' as const) : x === 1 ? ('plain' as const) : ('off' as const))));
  return gridViz(cells, { tones, current: cur, depsLabel: 'row and column of the cell being tried' });
}

/** Independent check: a table over every bitmask, filled from small masks up (a move only removes bits). */
function oracle({ grid }: In): number {
  const m = grid.length;
  const n = grid[0]?.length ?? 0;
  const cells = m * n;
  let start = 0;
  grid.forEach((row, i) => row.forEach((x, j) => { if (x === 1) start += 2 ** (i * n + j); }));
  const best: number[] = new Array<number>(2 ** cells).fill(0);
  for (let s = 1; s <= start; s++) {
    let low = Number.MAX_SAFE_INTEGER;
    for (let c = 0; c < cells; c++) {
      if (Math.floor(s / 2 ** c) % 2 === 1) {
        const r = Math.floor(c / n);
        const col = c % n;
        let t = s;
        for (let q = 0; q < cells; q++) if ((Math.floor(q / n) === r || q % n === col) && Math.floor(t / 2 ** q) % 2 === 1) t -= 2 ** q;
        low = Math.min(low, 1 + (best[t] ?? 0));
      }
    }
    best[s] = low;
  }
  return best[start] ?? 0;
}

export const removeAllOnesWithRowAndColumnFlipsII = problem<In, number>({
  id: 'remove-all-ones-with-row-and-column-flips-ii',
  title: 'Remove All Ones With Row and Column Flips II',
  source: restCredit(785, 'Remove All Ones With Row and Column Flips II', [
    tufPage('remove-all-ones-with-row-and-column-flips-ii', 'Remove All Ones With Row and Column Flips II'),
    doocs(2174, 'Remove All Ones With Row and Column Flips II'),
    leetcode('remove-all-ones-with-row-and-column-flips-ii', 2174, 'Remove All Ones With Row and Column Flips II'),
  ]),
  family: 'bits',
  catalogueIds: ['t0785'],
  fields: [{ name: 'grid', label: 'Grid', hint: 'One row per line, made of 0s and 1s, e.g. "0110" then "1001". At most 8 cells in all (rows × columns ≤ 8); all rows the same width.', multiline: true }],
  limits: 'rows × columns ≤ 8 cells of 0s and 1s. (The original allows up to 15 cells; eight keep the brute force\'s every-order search and each BFS level readable.)',
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['grid'], 'grid', MAX_CELLS, MAX_CELLS);
    if (!g.ok) return g;
    const cells = g.input.length * (g.input[0]?.length ?? 0);
    if (cells > MAX_CELLS) return err('grid', `The grid has ${S(cells)} cells; at most ${S(MAX_CELLS)} (rows × columns) are allowed.`);
    return { ok: true, input: { grid: g.input } };
  },
  oracle,
  format: (o) => S(o),
  pic: flipsPic,
  brute: {
    name: 'Try every move in every order',
    idea: 'From the current board, try each 1 as the next move: copy the board with that row and column zeroed, and solve the smaller board the same way. The answer is one plus the best of those, and 0 for a board with no 1s. The same boards are reached again and again in different orders, and nothing is remembered.',
    watch: ['m', 'n', 'g', 'i', 'j', 'h', 'sub', 'best'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  function fewest(g) {
    let best = -1;
    let i = 0;
    let j = 0;
    let h = null;
    let sub = 0;
    for (i = 0; i < m; i++) {
      for (j = 0; j < n; j++) {
        if (g[i][j] === 1) {
          h = g.map((row, r) => row.map((x, c) => (r === i || c === j ? 0 : x)));
          sub = 1 + fewest(h);
          if (best === -1 || sub < best) {
            best = sub;
          }
        }
      }
    }
    if (best === -1) {
      return 0;
    }
    return best;
  }
  return fewest(grid);
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'The cell loops in every call need to know where the board ends.', 'grid.length counts the row arrays.', 'Reading g.length inside each call works too; the size never changes.', 'Naming a matrix\'s sizes before looping over it.'),
      N(3, 'Reads the number of columns, n.', 'Every row has the same width, so the first row gives it.', 'grid[0].length; the parser guarantees at least one row.', 'Checking each row\'s own length is only needed for ragged input.', 'Naming a matrix\'s sizes before looping over it.'),
      N(4, 'Defines fewest(g): the fewest moves that empty board g.', 'Each move leaves a smaller board of the same kind, so the question repeats on it.', 'A recursive function over a board copy; it closes over m and n.', 'Packing the board into a bitmask would allow memory of solved boards; this version keeps plain arrays and no memory.', 'Exhaustive search over sequences of moves.'),
      N(5, 'Starts best at -1, meaning no move has been tried yet.', 'If the board has no 1 at all, best stays -1 and the call reports 0 moves.', 'A sentinel that no real move count can equal.', 'Infinity also works but prints less clearly in the trace.', 'Running minimum with a "nothing yet" marker.'),
      N(6, 'Declares the row index i before the loops.', 'i is watched on every step; declaring it up front keeps it visible.', 'let i = 0, reused by the row loop.', 'Declaring it in the for header hides it after the loop.', 'Loop counters that the trace should show.'),
      N(7, 'Declares the column index j before the loops.', 'j is watched on every step, like i.', 'let j = 0, reused by the column loop.', 'Declaring it in the for header hides it after the loop.', 'Loop counters that the trace should show.'),
      N(8, 'Declares h, the board after the move being tried.', 'Each tried move builds a fresh copy; h holds it while the recursive call runs.', 'Starts as null until a move is tried.', 'Changing g in place and undoing it later saves copies but is easy to get wrong.', 'Branching searches that copy their state.'),
      N(9, 'Declares sub, the move count of the branch just explored.', 'It is compared with best after each recursive call.', 'Starts at 0; set once per tried move.', 'Comparing the call\'s result inline would hide the value from the trace.', 'Collecting a child result before comparing it.'),
      N(10, 'Visits every row of the board.', 'Any 1, in any row, may be the next move.', 'i runs from 0 to m - 1.', 'Stopping at the first 1 would miss better moves elsewhere.', 'Scanning a matrix row by row.'),
      N(11, 'Visits every column of row i.', 'Together with the row loop this reaches every cell.', 'j runs from 0 to n - 1.', 'Nothing shorter covers all cells.', 'Scanning a matrix cell by cell.'),
      N(12, 'Checks whether cell (i, j) holds a 1.', 'A move may only start from a cell that holds a 1.', 'A plain comparison with 1.', 'Moves from a 0 are forbidden by the rules, so they are skipped.', 'Filtering legal moves before trying them.'),
      N(13, 'Builds h: a copy of g with row i and column j set to 0.', 'This is the board the move leaves behind; g must stay unchanged for the other tries.', 'Two nested map calls keep a cell only if it is outside row i and column j.', 'Copying once and zeroing with loops is the same work in more lines.', 'Applying a move to a copy of the state.'),
      N(14, 'Solves the smaller board and adds this move.', 'The moves needed after this one, plus this one, give the cost of starting here.', 'A recursive call on h, plus 1.', 'Memoizing results by board would avoid solving the same board twice; brute force does not.', 'The recursive step of an exhaustive search.'),
      N(15, 'Checks whether this branch beats the best so far.', 'Only a smaller count improves the answer; the first branch always counts.', 'best === -1 accepts the first branch; sub < best accepts later improvements.', 'Math.min with an Infinity start would avoid the -1 test.', 'Keeping a running minimum.'),
      N(16, 'Records this branch\'s count as the best.', 'It is the fewest moves found so far from this board.', 'A plain assignment.', 'Storing the move as well would let the sequence be printed.', 'Updating a running minimum.'),
      N(21, 'Checks whether no move was possible at all.', 'best is still -1 only when the board held no 1s.', 'A comparison with the sentinel.', 'Counting 1s first would answer the same question with an extra pass.', 'Base case of a recursive search.'),
      N(22, 'Returns 0: an empty board needs no moves.', 'This is the base case that ends every branch of the search.', 'Returns the number 0.', 'Checking for an empty board at the top of the function is the same test, earlier.', 'Base case of a recursive search.'),
      N(24, 'Returns the fewest moves found for board g.', 'Every first move was tried and the smallest total kept.', 'best holds the minimum over all branches.', 'Returning early on finding 1 would be a fair shortcut; the plain version tries all.', 'End of an exhaustive search call.'),
      N(26, 'Solves the whole input board.', 'The answer to the problem is the fewest moves for the starting board.', 'Calls fewest on grid itself; fewest never changes its argument.', 'Copying grid first would only matter if fewest changed it.', 'Starting a recursive search from the initial state.'),
    ],
    complexity: { time: 'O(c! · c²)', space: 'O(c²)', reason: 'With c cells, each level tries up to c moves and copies a c-cell board, and orders of moves repeat without memory — factorial in the worst case; the stack holds up to min(m, n) board copies.' },
  },
  optimal: {
    name: 'Breadth-first search over bitmask boards',
    idea: 'Pack the board into one number, one bit per cell. Precompute a mask for each row and each column; a move is then mask & ~(row | column). Breadth-first search from the start mask, one level per move, never visiting a mask twice; the level at which 0 appears is the answer.',
    watch: ['m', 'n', 'i', 'j', 'bit', 'rowMask', 'colMask', 'start', 'seen', 'level', 'ops', 'next', 'mask', 'cell', 'after'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  const rowMask = new Array(m).fill(0);
  const colMask = new Array(n).fill(0);
  let start = 0;
  let i = 0;
  let j = 0;
  let bit = 0;
  for (i = 0; i < m; i++) {
    for (j = 0; j < n; j++) {
      bit = 1 << (i * n + j);
      rowMask[i] |= bit;
      colMask[j] |= bit;
      if (grid[i][j] === 1) {
        start |= bit;
      }
    }
  }
  const seen = new Set([start]);
  let level = [start];
  let ops = 0;
  let next = [];
  let mask = -1;
  let cell = 0;
  let after = 0;
  while (!seen.has(0)) {
    next = [];
    for (mask of level) {
      for (cell = 0; cell < m * n; cell++) {
        if (((mask >> cell) & 1) === 1) {
          after = mask & ~(rowMask[Math.floor(cell / n)] | colMask[cell % n]);
          if (!seen.has(after)) {
            seen.add(after);
            next.push(after);
          }
        }
      }
    }
    level = next;
    ops++;
  }
  return ops;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'Row masks and cell numbers both depend on it.', 'grid.length counts the row arrays.', 'Nothing simpler gives it.', 'Naming a matrix\'s sizes before packing it into bits.'),
      N(3, 'Reads the number of columns, n.', 'Cell (i, j) becomes bit i·n + j, so n is the stride between rows.', 'grid[0].length; every row has this width.', 'Nothing simpler gives it.', 'Naming a matrix\'s sizes before packing it into bits.'),
      N(4, 'Makes one empty mask per row.', 'rowMask[i] will hold a 1 on every cell of row i, so a move can clear the row with one AND.', 'An array of m zeros.', 'Computing ((1 << n) - 1) << (i · n) directly also works but is harder to read.', 'Precomputing masks for whole lines of a bit board.'),
      N(5, 'Makes one empty mask per column.', 'colMask[j] will hold a 1 on every cell of column j.', 'An array of n zeros.', 'Building column masks by a loop per move would repeat work.', 'Precomputing masks for whole lines of a bit board.'),
      N(6, 'Starts the packed board at 0 (no 1s yet).', 'The 1s of the grid are added bit by bit below.', 'A plain number used as a set of cells.', 'A string key like "0110" works too but is slower to change.', 'Packing small grids into an integer.'),
      N(7, 'Declares the row index i before the loops.', 'Many names are watched; declaring loop counters up front keeps the trace fast and readable.', 'let i = 0, reused by the row loop.', 'A for-header let hides it after the loop.', 'Loop counters that the trace should show.'),
      N(8, 'Declares the column index j before the loops.', 'Same reason as i: it is watched on every step.', 'let j = 0, reused by the column loop.', 'A for-header let hides it after the loop.', 'Loop counters that the trace should show.'),
      N(9, 'Declares bit, the single-bit mask of the current cell.', 'The cell\'s bit is used three times, so it is computed once.', 'Starts at 0; set for every cell.', 'Repeating the shift three times works but reads worse.', 'Naming a value used several times.'),
      N(10, 'Visits every row.', 'Each cell must be given its bit in the row, column and start masks.', 'i runs from 0 to m - 1.', 'One loop over cell numbers would need division to find the row.', 'Scanning a matrix row by row.'),
      N(11, 'Visits every column of row i.', 'Together with the row loop this reaches every cell once.', 'j runs from 0 to n - 1.', 'Nothing shorter covers all cells.', 'Scanning a matrix cell by cell.'),
      N(12, 'Computes the bit for cell (i, j).', 'Cells are numbered row by row, so (i, j) is cell i·n + j.', '1 shifted left by the cell number; at most 8 cells, far inside 32 bits.', '2 ** (i * n + j) gives the same number without bit operators.', 'Mapping 2D positions to bit positions.'),
      N(13, 'Adds this cell to its row\'s mask.', 'A move on row i must clear this cell.', 'OR sets the bit without touching the others.', 'Adding bit with + works only because each bit is added once.', 'Building masks bit by bit.'),
      N(14, 'Adds this cell to its column\'s mask.', 'A move on column j must clear this cell.', 'OR sets the bit without touching the others.', 'Adding bit with + works only because each bit is added once.', 'Building masks bit by bit.'),
      N(15, 'Checks whether the cell holds a 1.', 'Only 1s belong in the starting board.', 'A plain comparison with 1.', 'start |= grid[i][j] * bit avoids the branch but hides the meaning.', 'Packing a 0/1 grid into a number.'),
      N(16, 'Sets this cell\'s bit in the start board.', 'The cell holds a 1, so the packed board must show it.', 'OR adds the bit.', 'start += bit works since each bit is set once.', 'Packing a 0/1 grid into a number.'),
      N(20, 'Marks the start board as seen.', 'A board reached once is never worth searching again: BFS met it at its smallest move count.', 'A Set of numbers gives O(1) membership checks.', 'An array of 2^cells booleans works as well for so few cells.', 'Visited set of a breadth-first search.'),
      N(21, 'Puts the start board in the first level.', 'Level k holds every board reachable in exactly k moves and not sooner.', 'An array with one mask.', 'A single queue with stored distances also works; levels make the move count obvious.', 'Level-by-level breadth-first search.'),
      N(22, 'Starts the move count at 0.', 'Before any move the board is the start board.', 'A counter raised once per finished level.', 'Storing a distance per board costs memory for the same answer.', 'Counting BFS levels.'),
      N(23, 'Declares next, the boards one move further on.', 'Each level builds the next one, then replaces it.', 'An empty array, refilled every level.', 'Declaring it inside the loop works but hides it from the trace between levels.', 'Level-by-level breadth-first search.'),
      N(24, 'Declares mask, the board being expanded, as -1 for "none yet".', 'The picture draws the input grid until a real board is being expanded.', 'A number that no packed board can equal.', 'null would also work; -1 keeps the type a number.', 'Sentinel values for loop variables.'),
      N(25, 'Declares cell, the cell number being tried as a move.', 'It is watched, so it is declared once before the loops.', 'Starts at cell 0, the top-left corner.', 'A for-header let hides it after the loop.', 'Loop counters that the trace should show.'),
      N(26, 'Declares after, the board a move leaves.', 'Each tried move produces one candidate board.', 'Starts at 0 until a move is tried.', 'Computing it inside the Set test would hide it from the trace.', 'Naming a computed state before testing it.'),
      N(27, 'Keeps searching until the empty board 0 has been reached.', 'Once 0 is seen, the level counter says how many moves reached it.', 'seen.has(0) is a constant-time Set lookup.', 'Checking each new board for 0 and returning at once saves the rest of the level.', 'Stopping a BFS at its target.'),
      N(28, 'Starts an empty list for the next level.', 'Boards found now are one move further than the current level.', 'A fresh array each level.', 'Clearing with next.length = 0 would also empty the previous level\'s array, which level still points to.', 'Level-by-level breadth-first search.'),
      N(29, 'Takes each board of the current level in turn.', 'Every board at this distance must try every move.', 'for...of over the level array, writing into the declared mask.', 'An index loop does the same with more code.', 'Expanding one BFS level.'),
      N(30, 'Tries every cell as the next move.', 'A move can start from any cell that holds a 1.', 'cell runs from 0 to m·n - 1.', 'Walking only the set bits with mask & -mask is faster but harder to read.', 'Generating the neighbours of a state.'),
      N(31, 'Checks whether this cell holds a 1 on this board.', 'Moves may only start from a 1.', 'Shift the board right by cell and keep the last bit.', 'mask & (1 << cell) tests the same bit.', 'Reading one bit of a packed board.'),
      N(32, 'Applies the move: clears the cell\'s whole row and whole column.', 'This is the board the move leaves behind.', 'OR the row and column masks, invert, AND with the board.', 'Clearing cell by cell takes a loop per move.', 'Applying a move to a packed board.'),
      N(33, 'Checks whether this board is new.', 'A board seen before was already reached in as few or fewer moves.', 'A constant-time Set lookup on the number.', 'Skipping the check still gives the right answer but explores far more boards.', 'Visited test of a breadth-first search.'),
      N(34, 'Marks the new board as seen.', 'Marking at discovery stops the same board joining this level twice.', 'Set.add stores the number once.', 'Marking when the board is expanded allows duplicates in a level.', 'Visited set of a breadth-first search.'),
      N(35, 'Adds the new board to the next level.', 'It is one move further than the current board.', 'Array push at the end of next.', 'A queue with distances does the same in one list.', 'Building the next BFS level.'),
      N(40, 'Moves on to the next level.', 'Every board one move further is now the frontier.', 'level now points to next.', 'Nothing simpler swaps the levels.', 'Level-by-level breadth-first search.'),
      N(41, 'Counts one more move.', 'The boards just reached needed one more move than the previous level.', 'ops grows by one.', 'Storing the count with each board costs more memory.', 'Counting BFS levels.'),
      N(43, 'Returns the number of levels needed to reach the empty board.', 'BFS reaches every board at its smallest move count, so this is the fewest moves.', 'ops is 0 when the grid had no 1s to begin with.', 'Returning the path would need parent pointers per board.', 'Answer of a shortest-path search on an unweighted graph.'),
    ],
    complexity: { time: 'O(2^c · c)', space: 'O(2^c)', reason: 'With c = m·n cells there are at most 2^c boards; each is expanded once by trying c cells, and each move is one AND with precomputed masks. The seen set and levels hold at most 2^c boards.' },
  },
  teaching: {
    statement: 'A small grid holds 0s and 1s. One move picks a cell holding a 1 and turns every cell of that cell\'s row and that cell\'s column into 0. Return the fewest moves that leave the whole grid as 0s. A grid that is already all 0s needs no moves.',
    inputFormat: 'grid: rows of 0s and 1s, one row per line, all rows the same width; rows × columns is at most 8 here (15 in the original).',
    outputFormat: 'One whole number: the smallest number of moves that clears every 1 from the grid.',
    intuition: 'Each move turns one board into a smaller one, so this is a shortest path from the start board to the empty board. With at most 15 cells a board fits in the bits of one number, and breadth-first search finds the fewest moves.',
    bruteForce: 'Recursively try every 1 as the next move on a copy of the board, solve the rest the same way and keep the minimum. Correct, but the same boards are solved many times over: factorial in the worst case.',
    optimal: 'Encode boards as bitmasks with precomputed row and column masks, and run a level-by-level BFS from the start mask with a visited set until the empty mask appears. O(2^c · c) time for c cells.',
    edgeCases: ['A grid of all 0s needs 0 moves.', 'A single row (or single column) with any 1s needs exactly 1 move.', 'A single cell holding 1 needs 1 move.', 'Ones on a diagonal of a square need one move per row.'],
    mistakes: ['Allowing a move on a cell holding 0 — the rules need a 1 there.', 'Using a greedy rule such as "pick the cell that clears the most 1s"; it can need more moves than BFS finds.', 'Forgetting the visited set, so the BFS revisits boards and blows up.'],
    hints: ['The grid has at most 15 cells. How many different boards can exist?', 'If every board is a node and every move an edge, what does "fewest moves" become?'],
    interview: 'Point at the tiny limit (m·n ≤ 15) first: it invites a bitmask state. Explain the plain recursion, then the BFS over masks with precomputed row and column masks, and give O(2^(mn) · mn).',
  },
  examples: [
    { name: 'Two overlapping steps', raw: { grid: '110\n011' }, why: 'No single cell\'s row and column cover all four 1s, so two moves are needed.' },
    { name: 'Already empty', raw: { grid: '00\n00\n00' }, why: 'Edge case: no 1s, so the answer is 0 and the search never starts.' },
    { name: 'One long row', raw: { grid: '10110101' }, why: 'Every 1 shares the single row, so one move clears them all.' },
    { name: 'Tall grid, diagonal ones', raw: { grid: '10\n01\n10\n01' }, why: 'Four rows and two columns: picking a 1 in each column clears everything, two moves.' },
    { name: 'No single move is enough', raw: { grid: '1001\n0011' }, why: 'Picking the right-hand 1 of the bottom row clears column 3 and row 1, leaving one 1: two moves; BFS meets repeated boards here.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, 4);
    const n = randInt(rand, 1, Math.floor(MAX_CELLS / m));
    const p = rand() < 0.2 ? 0.9 : rand() < 0.2 ? 0.05 : 0.5;
    const rows = Array.from({ length: m }, () => Array.from({ length: n }, () => (rand() < p ? '1' : '0')).join(''));
    return { grid: rows.join('\n') };
  },
});
