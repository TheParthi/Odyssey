import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly board: number[][];
}

const header = solveNote(
  'crushes every run of three or more equal candies, lets the rest fall, and repeats until the board is stable',
  'board',
  'A plain function that changes the board in place and returns it, as the problem asks.',
  'Match-three games, and any "repeat until nothing changes" grid simulation.',
);

function parseBoard(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('board', 'Enter the board: one row per line, numbers 0 to 9 separated by spaces.');
  if (lines.length < 3 || lines.length > 5) return err('board', `The board has ${S(lines.length)} rows; it needs 3 to 5.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^\d+$/.test(p) || Number(p) > 9);
    if (bad !== undefined) return err('board', `Row ${S(i + 1)}: "${bad}" is not a whole number from 0 to 9.`);
    if (parts.length < 3 || parts.length > 5) return err('board', `Row ${S(i + 1)} has ${S(parts.length)} cells; rows need 3 to 5.`);
    if (i > 0 && parts.length !== rows[0]?.length) return err('board', `Row ${S(i + 1)} has ${S(parts.length)} cells; row 1 has ${S(rows[0]?.length ?? 0)}. Every row must be the same width.`);
    rows.push(parts.map(Number));
  }
  return { ok: true, input: rows };
}

/** Cell text and colour: 0 is empty, a negative (marked) or crushed cell is shown as about to go. */
function boardViz(board: ReadonlyArray<ReadonlyArray<number>>, crushed: (r: number, c: number) => boolean, current: [number, number] | null, deps: Array<[number, number]>, label: string): Viz {
  const m = board.length;
  const n = board[0]?.length ?? 0;
  const inside = ([r, c]: [number, number]): boolean => r >= 0 && r < m && c >= 0 && c < n;
  const cells = board.map((row) => row.map((x) => (x === 0 ? '·' : S(Math.abs(x)))));
  const tones = board.map((row, r) => row.map((x, c) => (x === 0 ? ('muted' as const) : x < 0 || crushed(r, c) ? ('off' as const) : ('plain' as const))));
  return gridViz(cells, { tones, current: current !== null && inside(current) ? current : null, deps: deps.filter(inside), depsLabel: label });
}

const grid = (v: unknown, input: In): number[][] => (Array.isArray(v) ? (v as number[][]) : input.board);
function at(v: Readonly<Record<string, unknown>>, a: string, b: string): [number, number] | null {
  const x = v[a];
  const y = v[b];
  return typeof x === 'number' && typeof y === 'number' ? [x, y] : null;
}

export const candyCrush = problem<In, number[][]>({
  id: 'candy-crush',
  title: 'Candy Crush',
  source: restCredit(310, 'Candy Crush', [
    page('TakeUForward practice page: "Candy Crush"', 'https://takeuforward.org/practice/dsa/candy-crush'),
    doocs(723, 'Candy Crush'),
    leetcode('candy-crush', 723, 'Candy Crush'),
  ]),
  family: 'array',
  catalogueIds: ['t0310'],
  fields: [{ name: 'board', label: 'Board', hint: 'One row per line, 3 to 5 rows of 3 to 5 numbers each. 1–9 are candy types, 0 is an empty cell.', multiline: true }],
  limits: '3–5 rows and 3–5 columns; each cell 0 to 9 (0 = empty). (The original allows 50 × 50 boards with candy types up to 2000; five by five keeps every cell visible.)',
  parse(raw): Parsed<In> {
    const b = parseBoard(raw['board']);
    if (!b.ok) return b;
    return { ok: true, input: { board: b.input } };
  },
  oracle({ board }) {
    const b = board.map((row) => row.slice());
    const m = b.length;
    const n = b[0]?.length ?? 0;
    const cell = (r: number, c: number): number => b[r]?.[c] ?? 0;
    for (;;) {
      const mark = b.map((row) => row.map(() => false));
      /** Marks every maximal run of 3+ equal non-zero cells along a line; says whether it marked any. */
      const markRuns = (cells: Array<[number, number]>): boolean => {
        let marked = false;
        let s = 0;
        for (let e = 1; e <= cells.length; e++) {
          const [sr, sc] = cells[s] ?? [0, 0];
          const [er, ec] = cells[e] ?? [-1, -1];
          if (e < cells.length && cell(er, ec) === cell(sr, sc)) continue;
          if (cell(sr, sc) !== 0 && e - s >= 3) {
            marked = true;
            for (let t = s; t < e; t++) {
              const [tr, tc] = cells[t] ?? [0, 0];
              const mr = mark[tr];
              if (mr !== undefined) mr[tc] = true;
            }
          }
          s = e;
        }
        return marked;
      };
      const lines: Array<Array<[number, number]>> = [
        ...Array.from({ length: m }, (_, r) => Array.from({ length: n }, (_, c): [number, number] => [r, c])),
        ...Array.from({ length: n }, (_, c) => Array.from({ length: m }, (_, r): [number, number] => [r, c])),
      ];
      const any = lines.map(markRuns).some((x) => x);
      if (!any) return b;
      for (let c = 0; c < n; c++) {
        const kept: number[] = [];
        for (let r = 0; r < m; r++) if (cell(r, c) !== 0 && mark[r]?.[c] !== true) kept.push(cell(r, c));
        const column = [...new Array<number>(m - kept.length).fill(0), ...kept];
        column.forEach((x, r) => {
          const row = b[r];
          if (row !== undefined) row[c] = x;
        });
      }
    }
  },
  format: (o) => o.map((row) => row.map(S).join(' ')).join('\n'),
  pic(v, input) {
    return boardViz(grid(v['board'], input), () => false, at(v, 'r', 'c'), [], 'cells compared with the current one');
  },
  brute: {
    name: 'Mark on a copy, let candies fall one cell at a time',
    idea: 'Each round, build a separate true/false grid and mark every cell that starts a run of three across or down. If nothing is marked, stop. Otherwise empty the marked cells and let candies drop by repeatedly swapping a candy with an empty cell below it until nothing moves.',
    watch: ['r', 'c', 'v', 'found', 'moved', 'crush', 'board'],
    pic(v, input, line) {
      const board = grid(v['board'], input);
      const crush = Array.isArray(v['crush']) ? (v['crush'] as boolean[][]) : null;
      const cur = at(v, 'r', 'c');
      let deps: Array<[number, number]> = [];
      if (cur !== null && (line === 11 || line === 12)) deps = [[cur[0], cur[1] + 1], [cur[0], cur[1] + 2]];
      if (cur !== null && (line === 15 || line === 16)) deps = [[cur[0] + 1, cur[1]], [cur[0] + 2, cur[1]]];
      if (cur !== null && line >= 32 && line <= 35) deps = [[cur[0] - 1, cur[1]]];
      return boardViz(board, (r, c) => crush?.[r]?.[c] === true, cur, deps, 'cells compared with the current one');
    },
    listing: `function solve({ board }) {
  const m = board.length;
  const n = board[0].length;
  while (true) {
    const crush = board.map((r) => r.map(() => false));
    let found = false;
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < n; c++) {
        const v = board[r][c];
        if (v === 0) continue;
        if (c + 2 < n && board[r][c + 1] === v && board[r][c + 2] === v) {
          crush[r][c] = crush[r][c + 1] = crush[r][c + 2] = true;
          found = true;
        }
        if (r + 2 < m && board[r + 1][c] === v && board[r + 2][c] === v) {
          crush[r][c] = crush[r + 1][c] = crush[r + 2][c] = true;
          found = true;
        }
      }
    }
    if (!found) break;
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < n; c++) {
        if (crush[r][c]) board[r][c] = 0;
      }
    }
    let moved = true;
    while (moved) {
      moved = false;
      for (let r = m - 1; r > 0; r--) {
        for (let c = 0; c < n; c++) {
          if (board[r][c] === 0 && board[r - 1][c] !== 0) {
            board[r][c] = board[r - 1][c];
            board[r - 1][c] = 0;
            moved = true;
          }
        }
      }
    }
  }
  return board;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'Every loop over rows stops at m.', 'board.length is the row count.', 'Reading board.length inside each loop works but repeats itself.', 'Naming grid dimensions once.'),
      N(3, 'Reads the number of columns, n.', 'Every loop over columns stops at n.', 'All rows have the same width, so row 0 gives it.', 'The input checks guarantee the board is rectangular.', 'Naming grid dimensions once.'),
      N(4, 'Starts another round of crushing.', 'A fall can line up new runs, so rounds repeat until a round finds nothing.', 'while (true) runs until the break below.', 'A loop condition on a flag set at the end would need the flag before the first round.', 'Simulations that repeat until the state is stable.'),
      N(5, 'Makes a fresh grid of false marks, crush.', 'Every run must be found on the board as it is now, before anything is removed.', 'map builds a new m × n grid of false.', 'Marking in place (the optimal idea) saves this O(mn) copy.', 'Deciding all changes first, applying them after.'),
      N(6, 'Starts the round with nothing found.', 'If no run is found, the board is stable and the work is done.', 'Set to true by any mark below.', 'Counting marked cells would work too.', 'A "did anything change" flag.'),
      N(7, 'Walks r over every row.', 'Any cell can start a run going right or down.', 'r runs from 0 to m - 1.', 'Separate passes for rows and columns are also fine (the optimal one does that).', 'Scanning every cell of a grid.'),
      N(8, 'Walks c over every column of row r.', 'Together with r this visits every cell once.', 'c runs from 0 to n - 1.', 'Stopping at n - 3 would skip cells that only start a vertical run.', 'Scanning every cell of a grid.'),
      N(9, 'Reads the candy v at (r, c).', 'Its neighbours to the right and below are compared with it.', 'A plain read from the board.', 'Reading board[r][c] in each comparison repeats the lookup.', 'Naming the value under test.'),
      N(10, 'Skips empty cells.', 'Three empty cells in a row are not a run of candies.', 'continue jumps to the next column when v is 0.', 'Forgetting this would "crush" empty space forever and never stop.', 'Excluding a sentinel value from matching.'),
      N(11, 'Checks whether v starts a run of three going right.', 'Three equal neighbours in a row are crushed.', 'The cell two to the right must exist, then both neighbours must equal v.', 'A run of four is caught as two overlapping runs of three.', 'Detecting a fixed-length pattern.'),
      N(12, 'Marks the three cells of the row run.', 'They will be emptied after the whole board is scanned.', 'Chained assignment sets all three marks to true.', 'Emptying them now would break runs that share these cells.', 'Recording a match without changing the board.'),
      N(13, 'Notes that this round found a run.', 'The round must clear, drop and look again.', 'Sets found to true.', 'Nothing more is needed; the marks hold the detail.', 'Raising a change flag.'),
      N(15, 'Checks whether v starts a run of three going down.', 'Vertical runs are crushed just like horizontal ones.', 'The cell two rows below must exist, then both must equal v.', 'One cell can be in a row run and a column run at once; both are marked.', 'Detecting a fixed-length pattern.'),
      N(16, 'Marks the three cells of the column run.', 'They will be emptied together with all other marks.', 'Chained assignment sets the three marks to true.', 'Overlapping marks are harmless: true stays true.', 'Recording a match without changing the board.'),
      N(17, 'Notes that this round found a run.', 'The round must clear, drop and look again.', 'Sets found to true.', 'Same flag as the row case.', 'Raising a change flag.'),
      N(21, 'Stops when the round found no run.', 'Without a run nothing is crushed and nothing falls, so the board is final.', 'break leaves the while (true) loop.', 'Running the fall anyway would change nothing useful.', 'The exit test of a repeat-until-stable loop.'),
      N(22, 'Walks r over every row to clear marks.', 'Every marked cell must be emptied.', 'r runs from 0 to m - 1.', 'Clearing inside the scan would hide runs from later cells.', 'A second pass applying the decided changes.'),
      N(23, 'Walks c over every column of row r.', 'Together with r this visits every mark.', 'c runs from 0 to n - 1.', 'Keeping a list of marked cells would skip unmarked ones.', 'A second pass applying the decided changes.'),
      N(24, 'Empties the cell if it was marked.', 'Crushed candies disappear, leaving a 0.', 'One check per cell; marked cells become 0.', 'Writing 0 into the crush grid instead would lose the board value.', 'Applying a batch of removals.'),
      N(27, 'Assumes something can still move.', 'Candies keep dropping until a full pass moves nothing.', 'Starts true so the loop runs at least once.', 'Counting the gap below each candy would drop it in one go (the optimal idea).', 'A repeat-until-stable inner loop.'),
      N(28, 'Repeats drop passes while the last one moved a candy.', 'A candy may need several passes to fall several cells.', 'Each pass moves every candy at most one cell down.', 'This is what makes the brute force slow: up to m passes per round.', 'Bubble-style settling.'),
      N(29, 'Assumes this pass will move nothing.', 'Any swap below sets it back to true.', 'moved is reset at the start of each pass.', 'Leaving it true would loop forever.', 'A per-pass change flag.'),
      N(30, 'Walks r from the bottom row up to row 1.', 'Each cell is compared with the cell above it.', 'r goes from m - 1 down to 1; row 0 has nothing above.', 'Going top-down would also work, just more slowly.', 'Scanning pairs of vertical neighbours.'),
      N(31, 'Walks c over every column.', 'Each column falls on its own.', 'c runs from 0 to n - 1.', 'Columns are independent, so the order does not matter.', 'Scanning every cell of a row.'),
      N(32, 'Checks for an empty cell with a candy right above it.', 'That candy must fall one cell.', 'Both conditions: below is 0, above is not 0.', 'Moving 0s is pointless, hence the second condition.', 'Finding a single unstable spot.'),
      N(33, 'Moves the candy down into the empty cell.', 'Gravity: candies fall into gaps below them.', 'Copies the value from the row above.', 'A swap of the two cells does the same thing.', 'One step of settling.'),
      N(34, 'Empties the cell the candy left.', 'The candy now lives one row lower.', 'Writes 0 into the cell above.', 'Without it the candy would be duplicated.', 'Completing a move as a swap.'),
      N(35, 'Notes that this pass moved something.', 'Another pass is needed in case the candy can fall further.', 'Sets moved to true.', 'Nothing else is needed.', 'Raising a change flag.'),
      N(41, 'Returns the stable board.', 'A round found no run, so nothing will change again.', 'The same board object, changed in place.', 'Returning a copy would cost O(mn) for nothing.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(m³n²)', space: 'O(mn)', reason: 'There can be O(mn) rounds; each one scans the board in O(mn) and then needs up to m drop passes of O(mn) each. The crush grid takes O(mn) memory.' },
  },
  optimal: {
    name: 'Mark in place with negatives, drop each column in one pass',
    idea: 'Mark crushed candies by making them negative, so the board itself remembers both the value (by its size) and the mark (by its sign). Then drop each column in a single bottom-up pass with a write pointer: positive candies are copied down, and the rest of the column above is filled with 0.',
    watch: ['r', 'c', 'v', 'found', 'write', 'board'],
    pic(v, input, line) {
      const board = grid(v['board'], input);
      const cur = at(v, 'r', 'c');
      let deps: Array<[number, number]> = [];
      if (cur !== null && (line === 9 || line === 10)) deps = [[cur[0], cur[1] + 1], [cur[0], cur[1] + 2]];
      if (cur !== null && (line === 18 || line === 19)) deps = [[cur[0] + 1, cur[1]], [cur[0] + 2, cur[1]]];
      const w = typeof v['write'] === 'number' && typeof v['c'] === 'number' ? ([v['write'], v['c']] as [number, number]) : null;
      if (w !== null) deps = [w];
      return boardViz(board, () => false, cur ?? w, deps, line >= 25 ? 'the write position: where the next kept candy lands' : 'cells compared with the current one');
    },
    listing: `function solve({ board }) {
  const m = board.length;
  const n = board[0].length;
  while (true) {
    let found = false;
    for (let r = 0; r < m; r++) {
      for (let c = 0; c + 2 < n; c++) {
        const v = Math.abs(board[r][c]);
        if (v !== 0 && Math.abs(board[r][c + 1]) === v && Math.abs(board[r][c + 2]) === v) {
          board[r][c] = board[r][c + 1] = board[r][c + 2] = -v;
          found = true;
        }
      }
    }
    for (let r = 0; r + 2 < m; r++) {
      for (let c = 0; c < n; c++) {
        const v = Math.abs(board[r][c]);
        if (v !== 0 && Math.abs(board[r + 1][c]) === v && Math.abs(board[r + 2][c]) === v) {
          board[r][c] = board[r + 1][c] = board[r + 2][c] = -v;
          found = true;
        }
      }
    }
    if (!found) break;
    for (let c = 0; c < n; c++) {
      let write = m - 1;
      for (let r = m - 1; r >= 0; r--) {
        if (board[r][c] > 0) {
          board[write][c] = board[r][c];
          write--;
        }
      }
      while (write >= 0) {
        board[write][c] = 0;
        write--;
      }
    }
  }
  return board;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'Every loop over rows stops at m.', 'board.length is the row count.', 'Reading board.length inside each loop works but repeats itself.', 'Naming grid dimensions once.'),
      N(3, 'Reads the number of columns, n.', 'Every loop over columns stops at n.', 'All rows have the same width, so row 0 gives it.', 'The input checks guarantee the board is rectangular.', 'Naming grid dimensions once.'),
      N(4, 'Starts another round of crushing.', 'A fall can line up new runs, so rounds repeat until a round finds nothing.', 'while (true) runs until the break below.', 'Recursion per round would work too, with deeper call stacks.', 'Simulations that repeat until the state is stable.'),
      N(5, 'Starts the round with nothing found.', 'If no run is found, the board is stable and the work is done.', 'Set to true by any mark below.', 'Counting marked cells would work too.', 'A "did anything change" flag.'),
      N(6, 'Walks r over every row for horizontal runs.', 'Rows and columns are scanned in two separate passes.', 'r runs from 0 to m - 1.', 'One combined pass also works; two keep each test simple.', 'Scanning a grid row by row.'),
      N(7, 'Walks c over every column where a run of three can start.', 'A run starting at c needs c + 1 and c + 2 to exist.', 'The test c + 2 < n stops two columns early.', 'Looping to n and checking bounds inside costs extra tests.', 'Bounding a window so it fits.'),
      N(8, 'Reads the candy type v at (r, c), ignoring a mark.', 'A cell already marked by another run still has its type and can join a new run.', 'Math.abs turns a marked (negative) value back into its type.', 'A separate mark grid (the brute force) needs no abs, but costs O(mn) memory.', 'Reading a value whose sign is used as a flag.'),
      N(9, 'Checks for a run of three equal candies going right.', 'Three equal neighbours in a row are crushed.', 'v must not be 0, and both neighbours must have the same type (by absolute value).', 'Comparing raw values would miss runs that share a marked cell.', 'Detecting a fixed-length pattern.'),
      N(10, 'Marks the three cells by making them negative.', 'They stay readable as type v for other runs but are flagged for removal.', 'Chained assignment writes -v into all three.', 'Writing 0 now would break vertical runs through these cells.', 'Storing a flag in a value\'s sign.'),
      N(11, 'Notes that this round found a run.', 'The round must drop candies and look again.', 'Sets found to true.', 'Nothing more is needed; the signs hold the detail.', 'Raising a change flag.'),
      N(15, 'Walks r over every row where a vertical run can start.', 'A run starting at row r needs rows r + 1 and r + 2.', 'The test r + 2 < m stops two rows early.', 'Looping to m and checking bounds inside costs extra tests.', 'Bounding a window so it fits.'),
      N(16, 'Walks c over every column.', 'Any column can hold a vertical run.', 'c runs from 0 to n - 1.', 'The order of columns does not matter.', 'Scanning a grid row by row.'),
      N(17, 'Reads the candy type v at (r, c), ignoring a mark.', 'A cell marked by a row run can also be part of a column run.', 'Math.abs recovers the type from a negative mark.', 'Without abs, a cross-shaped match would lose its vertical arm.', 'Reading a value whose sign is used as a flag.'),
      N(18, 'Checks for a run of three equal candies going down.', 'Vertical runs are crushed just like horizontal ones.', 'v must not be 0, and the two cells below must have the same type.', 'Comparing raw values would miss runs that share a marked cell.', 'Detecting a fixed-length pattern.'),
      N(19, 'Marks the three cells by making them negative.', 'They will be dropped out of their column below.', 'Chained assignment writes -v into all three.', 'Re-marking an already negative cell keeps it negative.', 'Storing a flag in a value\'s sign.'),
      N(20, 'Notes that this round found a run.', 'The round must drop candies and look again.', 'Sets found to true.', 'Same flag as the row pass.', 'Raising a change flag.'),
      N(24, 'Stops when the round found no run.', 'Without a run nothing is crushed and nothing falls, so the board is final.', 'break leaves the while (true) loop.', 'Running the drop anyway would change nothing useful.', 'The exit test of a repeat-until-stable loop.'),
      N(25, 'Takes each column in turn for the drop.', 'Candies fall straight down, so every column settles on its own.', 'c runs from 0 to n - 1.', 'Bubbling candies one cell per pass (the brute force) needs up to m passes.', 'Processing independent columns.'),
      N(26, 'Puts the write position at the bottom row.', 'The lowest surviving candy lands at the bottom.', 'write starts at m - 1 and moves up as candies are placed.', 'Collecting survivors into a new array costs O(m) extra memory.', 'The slow pointer of a compaction.'),
      N(27, 'Reads the column from the bottom up with r.', 'Survivors keep their order, so they are read in the order they will be written.', 'r goes from m - 1 down to 0; it never falls behind write.', 'Reading top-down would place survivors in the wrong order.', 'The fast pointer of a compaction.'),
      N(28, 'Checks whether the cell holds a surviving candy.', 'Marked cells are negative and empty cells are 0; only positives stay.', 'A single comparison with 0.', 'Testing !== 0 would also keep marked candies.', 'Filtering while compacting.'),
      N(29, 'Copies the candy down to the write position.', 'It falls past every removed or empty cell below it.', 'write is at or below r, so nothing unread is overwritten.', 'Swapping instead of copying works too but then needs no later fill.', 'Stable in-place compaction.'),
      N(30, 'Moves the write position up one row.', 'The next survivor lands just above this one.', 'write shrinks by one.', 'Nothing else tracks how many survivors there are.', 'Advancing the slow pointer.'),
      N(33, 'Fills the rest of the column above the survivors.', 'Everything above the last survivor is now empty.', 'Loops while write is still on the board.', 'Skipping this would leave stale or negative values at the top.', 'Padding after a compaction.'),
      N(34, 'Empties the cell at the write position.', 'No candy is left to fill it.', 'Writes 0 into that cell.', 'Nothing new falls in from above the board.', 'Padding after a compaction.'),
      N(35, 'Moves the write position up one row.', 'The fill continues until row 0 is done.', 'write shrinks by one, ending at -1.', 'A for loop from write down to 0 does the same.', 'Advancing the slow pointer.'),
      N(39, 'Returns the stable board.', 'A round found no run, so nothing will change again.', 'The same board object, changed in place.', 'Returning a copy would cost O(mn) for nothing.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(m²n²)', space: 'O(1)', reason: 'Each round crushes at least three candies, so there are at most O(mn) rounds, and each round is two O(mn) scans plus an O(mn) drop. Marks live in the board\'s own signs, so no extra grid is needed.' },
  },
  teaching: {
    statement: 'A board of candies is given; each number from 1 up is a candy type and 0 is an empty cell. Repeatedly: find every candy that is part of three or more equal candies in a straight line across or down, and remove all of them at once. Then let the remaining candies fall straight down to fill the gaps. Stop when no such line exists, and return the board.',
    inputFormat: 'board: rows of whole numbers, one row per line. 0 is empty; other numbers are candy types.',
    outputFormat: 'The final board, one row per line.',
    intuition: 'Two rules make it work. First, decide every removal before removing anything, because one candy can be in a row match and a column match at once. Second, falling is a compaction per column: the surviving candies keep their order and slide to the bottom.',
    bruteForce: 'Mark runs on a separate true/false grid, clear the marks, then let candies fall one cell per pass until nothing moves; repeat. Up to m passes per drop and an O(mn) mark grid.',
    optimal: 'Mark runs in place by negating values (abs gives the type back), then drop each column in one bottom-up pass with a write pointer; repeat until a round finds nothing. O(mn) per round, O(1) extra memory.',
    edgeCases: ['A board that is already stable comes back unchanged.', 'Rows of 0s are never crushed: empty cells are not candies.', 'A cross or L shape: a cell in both a row run and a column run is removed once, and both arms go.', 'A run of four or five is removed entirely, not just three of it.', 'A fall can create a new run, so one round is not enough.'],
    mistakes: ['Removing a run as soon as it is found, which breaks a crossing run that shares a cell.', 'Treating three 0s in a row as a match.', 'Stopping after one round instead of repeating until nothing is crushed.', 'Comparing marked (negative) values directly, so a shared cell blocks the second run.'],
    hints: ['Why must all runs be found before any candy is removed?', 'When a column settles, in what order do the surviving candies end up?', 'Could the board itself remember which cells are marked, without a second grid?'],
    interview: 'Clarify that only straight lines across or down count (no diagonals) and that removals are simultaneous. Describe the round: mark, stop if nothing, drop, repeat. Then improve marking with the sign trick and the drop with a two-pointer compaction.',
  },
  examples: [
    { name: 'Chain reaction', raw: { board: '4 5 6\n1 2 3\n8 8 8\n1 2 3\n1 2 3' }, why: 'Crushing the row of 8s drops 1 2 3 onto two more copies, making three vertical runs in a second round.' },
    { name: 'Cross shape and empty cells', raw: { board: '0 0 0\n0 3 0\n2 3 2\n3 3 3' }, why: 'The 3s form a row and a column sharing one cell; the row of 0s is never crushed.' },
    { name: 'Already stable', raw: { board: '1 2 3\n3 1 2\n2 3 1' }, why: 'No run anywhere: the first round finds nothing and the board comes back unchanged.' },
    { name: 'Run of four over a gap', raw: { board: '1 6 2 3\n5 5 5 5\n4 0 1 3' }, why: 'All four 5s go; above the empty cell the 6 has two cells to fall.' },
  ],
  generate(rand) {
    const m = randInt(rand, 3, 5);
    const n = randInt(rand, 3, 5);
    const kinds = randInt(rand, 2, 4);
    const palette = Array.from({ length: kinds }, () => randInt(rand, 1, 9));
    const zeros = rand() < 0.3;
    const rows = Array.from({ length: m }, () =>
      Array.from({ length: n }, () => (zeros && rand() < 0.15 ? 0 : (palette[randInt(rand, 0, kinds - 1)] ?? 1))).join(' '),
    );
    return { board: rows.join('\n') };
  },
});
