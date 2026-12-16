import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, nums, page, problem, randInt, restCredit, solveNote } from '../kit.js';

type Move = [number, number, number];

interface In {
  readonly n: number;
  readonly moves: Move[];
}

const header = solveNote(
  'creates one game on an n × n board, plays every move in order and returns what each move call answered',
  'n and moves',
  'solve stands in for the caller of the class: it builds the object once and calls move for each line of input.',
  'Design questions, where the judge calls a class\'s methods in a sequence and checks each answer.',
);

/** True when player p owns every cell of some row, column or diagonal of the board. */
function hasLine(board: ReadonlyArray<ReadonlyArray<number>>, p: number): boolean {
  const n = board.length;
  const idx = Array.from({ length: n }, (_, t) => t);
  if (idx.some((r) => idx.every((c) => board[r]?.[c] === p))) return true;
  if (idx.some((c) => idx.every((r) => board[r]?.[c] === p))) return true;
  if (idx.every((t) => board[t]?.[t] === p)) return true;
  return idx.every((t) => board[t]?.[n - 1 - t] === p);
}

function parseMoves(raw: string | undefined, n: number): Parsed<Move[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('moves', 'Enter at least one move: row col player, one per line.');
  if (lines.length > n * n) return err('moves', `${S(lines.length)} moves is more than the ${S(n * n)} cells of the board.`);
  const board = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const out: Move[] = [];
  let won = 0;
  for (const [k, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length !== 3 || !parts.every((p) => /^\d+$/.test(p))) return err('moves', `Move ${S(k + 1)} ("${line}") should be three whole numbers: row col player.`);
    const [r, c, p] = parts.map(Number) as Move;
    if (r >= n || c >= n) return err('moves', `Move ${S(k + 1)}: row and col must be 0 to ${S(n - 1)}.`);
    if (p !== 1 && p !== 2) return err('moves', `Move ${S(k + 1)}: player must be 1 or 2.`);
    if (won !== 0) return err('moves', `Move ${S(k + 1)} comes after player ${S(won)} has already won; the game is over by then.`);
    const row = board[r] ?? [];
    if (row[c] !== 0) return err('moves', `Move ${S(k + 1)}: cell (${S(r)}, ${S(c)}) is already taken. Every move must use a new cell.`);
    row[c] = p;
    if (hasLine(board, p)) won = p;
    out.push([r, c, p]);
  }
  return { ok: true, input: out };
}

/** The board after the first `count` moves; player 1 is X, player 2 is O. */
function boardAfter(input: In, count: number): number[][] {
  const board = Array.from({ length: input.n }, () => new Array<number>(input.n).fill(0));
  for (const [r, c, p] of input.moves.slice(0, count)) {
    const row = board[r];
    if (row !== undefined) row[c] = p;
  }
  return board;
}

/**
 * How many moves are on the board at this step. In solve (where results is visible) it is the
 * number of answers so far; inside move() the current move counts as placed.
 */
function placed(v: Readonly<Record<string, unknown>>, input: In): { count: number; at: [number, number] | null } {
  const at: [number, number] | null = typeof v['row'] === 'number' && typeof v['col'] === 'number' ? [v['row'], v['col']] : null;
  if (Array.isArray(v['results'])) return { count: v['results'].length, at };
  if (at !== null) return { count: input.moves.findIndex(([a, b]) => a === at[0] && b === at[1]) + 1, at };
  return { count: 0, at: null };
}

function boardViz(board: number[][], at: [number, number] | null, deps: Array<[number, number]>, rowLabels: string[] | null, colLabels: string[] | null, label: string): Viz {
  const cells = board.map((r) => r.map((x) => (x === 1 ? 'X' : x === 2 ? 'O' : '')));
  const tones = board.map((r) => r.map((x) => (x === 1 ? ('on' as const) : x === 2 ? ('done' as const) : ('plain' as const))));
  return gridViz(cells, {
    tones,
    current: at,
    deps,
    depsLabel: label,
    ...(rowLabels === null ? {} : { rowLabels }),
    ...(colLabels === null ? {} : { colLabels }),
  });
}

export const designTicTacToe = problem<In, number[]>({
  id: 'design-tic-tac-toe',
  title: 'Design Tic-Tac-Toe',
  source: restCredit(298, 'Design Tic-Tac-Toe', [
    page('TakeUForward practice page: "Design Tic-Tac-Toe"', 'https://takeuforward.org/practice/dsa/design-tic-tac-toe'),
    doocs(348, 'Design Tic-Tac-Toe'),
    leetcode('design-tic-tac-toe', 348, 'Design Tic-Tac-Toe'),
  ]),
  family: 'array',
  catalogueIds: ['t0298'],
  fields: [
    { name: 'n', label: 'Board size n', hint: 'A whole number from 2 to 5: the board is n × n.' },
    { name: 'moves', label: 'Moves', hint: 'One move per line: row col player (player is 1 or 2). Each cell at most once; no moves after someone has won.', multiline: true },
  ],
  limits: 'n from 2 to 5; 1 to n² moves, each on a new cell, player 1 or 2, none after a win. (The original allows n up to 100 and up to n² calls; five keeps the board readable.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, 5);
    if (!n.ok) return n;
    const m = parseMoves(raw['moves'], n.input);
    if (!m.ok) return m;
    return { ok: true, input: { n: n.input, moves: m.input } };
  },
  oracle({ n, moves }) {
    const board = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    return moves.map(([r, c, p]) => {
      const row = board[r];
      if (row !== undefined) row[c] = p;
      return hasLine(board, p) ? p : 0;
    });
  },
  format: (o) => `[${o.map(S).join(', ')}]`,
  pic(v, input) {
    const { count, at } = placed(v, input);
    const board = boardAfter(input, count);
    const deps: Array<[number, number]> = [];
    if (at !== null && typeof v['i'] === 'number' && v['i'] < input.n) {
      const i = v['i'];
      const n = input.n;
      deps.push([at[0], i], [i, at[1]]);
      if (at[0] === at[1]) deps.push([i, i]);
      if (at[0] + at[1] === n - 1) deps.push([i, n - 1 - i]);
    }
    return boardViz(board, at, deps, null, null, 'cells checked for the mover in this pass (row, column, diagonals)');
  },
  brute: {
    name: 'Keep the board, scan the lines through each move',
    idea: 'Store the whole board. After placing a mark, scan the move\'s row and column, and the two diagonals if the cell is on them, to see whether every cell belongs to the mover. Each move costs O(n).',
    watch: ['row', 'col', 'player', 'i', 'rowWin', 'colWin', 'diagWin', 'antiWin', 'results'],
    listing: `function solve({ n, moves }) {
  const game = new TicTacToe(n);
  const results = [];
  for (const [row, col, player] of moves) {
    results.push(game.move(row, col, player));
  }
  return results;
}
class TicTacToe {
  constructor(n) {
    this.n = n;
    this.board = Array.from({ length: n }, () => new Array(n).fill(0));
  }
  move(row, col, player) {
    this.board[row][col] = player;
    let rowWin = true;
    let colWin = true;
    let diagWin = row === col;
    let antiWin = row + col === this.n - 1;
    for (let i = 0; i < this.n; i++) {
      if (this.board[row][i] !== player) rowWin = false;
      if (this.board[i][col] !== player) colWin = false;
      if (this.board[i][i] !== player) diagWin = false;
      if (this.board[i][this.n - 1 - i] !== player) antiWin = false;
    }
    if (rowWin || colWin || diagWin || antiWin) {
      return player;
    }
    return 0;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the game object for an n × n board.', 'All moves are played on one shared game, as the judge would do.', 'new TicTacToe(n) runs the constructor below.', 'A plain board array without a class would hide the design part of the task.', 'Driving a design class from a list of operations.'),
      N(3, 'Creates the list of answers, results.', 'Each move call returns a number that the caller wants to see.', 'An empty array that grows with push.', 'Printing each answer instead would lose them for comparison.', 'Collecting the outputs of a sequence of calls.'),
      N(4, 'Takes the next move: row, col and player.', 'Moves must be played in the given order.', 'Destructures each [row, col, player] triple from the list.', 'An index loop over moves would work the same way.', 'Replaying a list of operations.'),
      N(5, 'Plays the move and stores its answer.', 'move returns 0 while nobody has won, or the winner\'s number.', 'The return value of game.move goes straight into results.', 'Stopping at the first win is the caller\'s choice; the input never has moves after one.', 'Recording each call\'s result.'),
      N(7, 'Returns every move\'s answer.', 'The caller compares the whole sequence of answers.', 'results has one entry per move.', 'Returning only the last answer would hide when the win happened.', 'The end of a replay.'),
      N(9, 'Declares the TicTacToe class.', 'The problem asks for an object that remembers the game between calls.', 'A class with a constructor and one method, move.', 'A closure holding the state would work too, but a class matches the stated interface.', 'Design problems with state kept across calls.'),
      N(10, 'Starts the constructor, given the board size n.', 'The board has to exist before the first move.', 'Runs once, when new TicTacToe(n) is called.', 'Creating the board lazily on the first move adds a check to every move.', 'Setting up an object\'s state.'),
      N(11, 'Remembers the board size.', 'move needs n to know where lines end and where the anti-diagonal runs.', 'Stored as this.n.', 'Reading this.board.length works too but says less.', 'Keeping a parameter for later calls.'),
      N(12, 'Creates an n × n board of zeros.', 'Zero marks an empty cell; 1 and 2 mark the players.', 'Array.from builds n separate rows, each filled with n zeros.', 'new Array(n).fill(new Array(n)) would share one row n times, a classic bug.', 'Allocating a 2-D grid.'),
      N(14, 'Starts a move: the player marks the cell (row, col).', 'Each call places one mark and reports whether it won.', 'The arguments arrive from solve.', 'Checking the whole board here would be O(n²) per move.', 'A method that changes state and answers a question.'),
      N(15, 'Writes the player\'s mark on the board.', 'The win check below must see this new mark.', 'A plain assignment into the 2-D array.', 'The input never reuses a cell, so no check for an occupied cell is needed.', 'Applying a move before evaluating it.'),
      N(16, 'Assumes the move\'s row is a full line until a cell disproves it.', 'The row through (row, col) is one place a new win can appear.', 'Starts true; any other mark in the row sets it false.', 'Counting the player\'s cells and comparing with n works too.', 'An "all cells match" check with a flag.'),
      N(17, 'Assumes the move\'s column is full, until disproved.', 'The column through (row, col) can also complete with this move.', 'Starts true like rowWin.', 'A separate loop per line would read the board the same number of times.', 'An "all cells match" check with a flag.'),
      N(18, 'Starts diagWin true only if the cell is on the main diagonal.', 'A cell off the diagonal cannot complete it.', 'row === col is exactly the main diagonal.', 'Scanning the diagonal anyway would be wasted work and could report an old win.', 'Skipping lines a move does not touch.'),
      N(19, 'Starts antiWin true only if the cell is on the anti-diagonal.', 'The other diagonal runs from top-right to bottom-left.', 'Its cells satisfy row + col = n - 1.', 'Testing col === n - 1 - row is the same condition.', 'Skipping lines a move does not touch.'),
      N(20, 'Walks i across the board, one position per pass.', 'Position i of each of the four lines is checked in the same pass.', 'i runs from 0 to n - 1.', 'Four separate loops read the same cells.', 'Scanning several lines in lockstep.'),
      N(21, 'Checks cell i of the move\'s row.', 'Any cell not owned by the player rules the row out.', 'Compares board[row][i] with player.', 'Breaking early would need four flags tracked separately anyway.', 'Disproving an "all match" claim.'),
      N(22, 'Checks cell i of the move\'s column.', 'Any cell not owned by the player rules the column out.', 'Compares board[i][col] with player.', 'Same idea as the row check, down a column.', 'Disproving an "all match" claim.'),
      N(23, 'Checks cell i of the main diagonal.', 'If the move is not on it, diagWin is already false and stays false.', 'Compares board[i][i] with player.', 'Guarding with if (row === col) would skip the read but add a test.', 'Disproving an "all match" claim.'),
      N(24, 'Checks cell i of the anti-diagonal.', 'If the move is not on it, antiWin is already false.', 'Compares board[i][n - 1 - i] with player.', 'Same as the diagonal check, mirrored.', 'Disproving an "all match" claim.'),
      N(26, 'Asks whether any of the four lines survived.', 'A line still true is fully owned by the player: a win.', 'Combines the four flags with ||.', 'Only lines through the new cell can be new wins, so these four are enough.', 'Turning several checks into one verdict.'),
      N(27, 'Reports the winner.', 'The problem asks move to return the winning player\'s number.', 'Returns player (1 or 2).', 'Returning true would lose who won.', 'Ending a call with a result.'),
      N(29, 'Reports that nobody has won yet.', 'None of the four lines is complete.', 'Returns 0, the problem\'s "no winner" value.', 'Returning null would make the answers harder to compare.', 'The default answer of a check.'),
    ],
    complexity: { time: 'O(n) per move', space: 'O(n²)', reason: 'Each move scans one row, one column and up to two diagonals of length n; the board stores all n² cells.' },
  },
  optimal: {
    name: 'Count marks per line, ±1 per player',
    idea: 'A player wins when one row, column or diagonal holds n of their marks. Keep one counter per row, per column and for each diagonal; add +1 for player 1 and -1 for player 2. A counter that reaches +n or -n means a win, so each move is O(1).',
    watch: ['row', 'col', 'player', 'add', 'goal', 'this.rows', 'this.cols', 'this.diag', 'this.anti', 'results'],
    pic(v, input) {
      const { count, at } = placed(v, input);
      const board = boardAfter(input, count);
      const rows = nums(v['this.rows']);
      const cols = nums(v['this.cols']);
      const rowLabels = rows.length === input.n ? rows.map((x, r) => `${S(r)} (${x > 0 ? '+' : ''}${S(x)})`) : null;
      const colLabels = cols.length === input.n ? cols.map((x, c) => `${S(c)} (${x > 0 ? '+' : ''}${S(x)})`) : null;
      const diag = typeof v['this.diag'] === 'number' ? S(v['this.diag']) : '–';
      const anti = typeof v['this.anti'] === 'number' ? S(v['this.anti']) : '–';
      return boardViz(board, at, [], rowLabels, colLabels, `labels show each line's counter (+1 per X, -1 per O); diagonal ${diag}, anti-diagonal ${anti}`);
    },
    listing: `function solve({ n, moves }) {
  const game = new TicTacToe(n);
  const results = [];
  for (const [row, col, player] of moves) {
    results.push(game.move(row, col, player));
  }
  return results;
}
class TicTacToe {
  constructor(n) {
    this.n = n;
    this.rows = new Array(n).fill(0);
    this.cols = new Array(n).fill(0);
    this.diag = 0;
    this.anti = 0;
  }
  move(row, col, player) {
    const add = player === 1 ? 1 : -1;
    this.rows[row] += add;
    this.cols[col] += add;
    if (row === col) {
      this.diag += add;
    }
    if (row + col === this.n - 1) {
      this.anti += add;
    }
    const goal = add * this.n;
    if (this.rows[row] === goal || this.cols[col] === goal || this.diag === goal || this.anti === goal) {
      return player;
    }
    return 0;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the game object for an n × n board.', 'All moves are played on one shared game, as the judge would do.', 'new TicTacToe(n) runs the constructor below.', 'A plain set of arrays without a class would hide the design part of the task.', 'Driving a design class from a list of operations.'),
      N(3, 'Creates the list of answers, results.', 'Each move call returns a number that the caller wants to see.', 'An empty array that grows with push.', 'Printing each answer instead would lose them for comparison.', 'Collecting the outputs of a sequence of calls.'),
      N(4, 'Takes the next move: row, col and player.', 'Moves must be played in the given order.', 'Destructures each [row, col, player] triple from the list.', 'An index loop over moves would work the same way.', 'Replaying a list of operations.'),
      N(5, 'Plays the move and stores its answer.', 'move returns 0 while nobody has won, or the winner\'s number.', 'The return value of game.move goes straight into results.', 'Stopping at the first win is the caller\'s choice; the input never has moves after one.', 'Recording each call\'s result.'),
      N(7, 'Returns every move\'s answer.', 'The caller compares the whole sequence of answers.', 'results has one entry per move.', 'Returning only the last answer would hide when the win happened.', 'The end of a replay.'),
      N(9, 'Declares the TicTacToe class.', 'The object must remember line counts between calls.', 'A class with a constructor and one method, move.', 'A closure holding the counters would work too, but a class matches the stated interface.', 'Design problems with state kept across calls.'),
      N(10, 'Starts the constructor, given the board size n.', 'The counters must exist before the first move.', 'Runs once, when new TicTacToe(n) is called.', 'Storing the full board is not needed at all for this approach.', 'Setting up an object\'s state.'),
      N(11, 'Remembers the board size.', 'A line is won when its counter reaches n in size, and the anti-diagonal test needs n.', 'Stored as this.n.', 'Reading this.rows.length works too but says less.', 'Keeping a parameter for later calls.'),
      N(12, 'Creates one counter per row, all 0.', 'rows[r] tracks how the marks in row r are split between the players.', 'An array of n zeros.', 'Two arrays, one per player, would also work and need no signs.', 'Summarising a line by a single number.'),
      N(13, 'Creates one counter per column, all 0.', 'cols[c] does for column c what rows does for rows.', 'An array of n zeros.', 'A Map is unnecessary: columns are 0 to n - 1.', 'Summarising a line by a single number.'),
      N(14, 'Creates the main-diagonal counter.', 'There is only one main diagonal, so one number is enough.', 'The counter starts at 0.', 'A third array would waste space for a single line.', 'Tracking a special line separately.'),
      N(15, 'Creates the anti-diagonal counter.', 'The other diagonal is also a single line.', 'The counter starts at 0.', 'Same reasoning as the main diagonal.', 'Tracking a special line separately.'),
      N(17, 'Starts a move: the player marks the cell (row, col).', 'Each call updates at most four counters and reports a win.', 'The arguments arrive from solve.', 'No board is kept, so the cell itself is never stored.', 'A method that changes state and answers a question.'),
      N(18, 'Chooses +1 for player 1 and -1 for player 2.', 'Opposite signs let one counter tell whose marks fill a line.', 'A line reaches +n only if all n marks are player 1\'s, -n only if all are player 2\'s.', 'Separate counters per player avoid signs at the cost of twice the memory.', 'Encoding two parties in one signed sum.'),
      N(19, 'Adds the move to its row\'s counter.', 'The new mark is in row row.', 'rows[row] goes up or down by one.', 'Recounting the row would cost O(n).', 'Updating a running summary in O(1).'),
      N(20, 'Adds the move to its column\'s counter.', 'The new mark is in column col.', 'cols[col] goes up or down by one.', 'Recounting the column would cost O(n).', 'Updating a running summary in O(1).'),
      N(21, 'Checks whether the cell is on the main diagonal.', 'Only those cells change the diagonal counter.', 'Compares row and col with ===.', 'Updating the diagonal for every move would corrupt it.', 'Touching a line only for its own cells.'),
      N(22, 'Adds the move to the diagonal counter.', 'The new mark lies on the main diagonal.', 'diag goes up or down by one.', 'Nothing else needs changing for the diagonal.', 'Updating a running summary in O(1).'),
      N(24, 'Checks whether the cell is on the anti-diagonal.', 'Those cells have row + col = n - 1.', 'A centre cell of an odd board is on both diagonals, so this is a separate if, not else if.', 'Using else if would miss the centre cell\'s second diagonal.', 'Touching a line only for its own cells.'),
      N(25, 'Adds the move to the anti-diagonal counter.', 'The new mark lies on the anti-diagonal.', 'anti goes up or down by one.', 'Nothing else needs changing for that diagonal.', 'Updating a running summary in O(1).'),
      N(27, 'Works out the counter value that means a win for this player.', 'Player 1 wins a line at +n, player 2 at -n.', 'add × n gives the right sign.', 'Comparing Math.abs(counter) === n also works, since counters only move toward the mover.', 'Precomputing a target once for several comparisons.'),
      N(28, 'Checks the four lines through the cell against the goal.', 'Only lines through the new mark can have just been completed.', 'Four comparisons joined with ||.', 'Checking every counter would be O(n) and could see an older win.', 'Turning several checks into one verdict.'),
      N(29, 'Reports the winner.', 'The problem asks move to return the winning player\'s number.', 'Returns player (1 or 2).', 'Returning true would lose who won.', 'Ending a call with a result.'),
      N(31, 'Reports that nobody has won yet.', 'None of the four lines is full of this player\'s marks.', 'Returns 0, the problem\'s "no winner" value.', 'Returning null would make the answers harder to compare.', 'The default answer of a check.'),
    ],
    complexity: { time: 'O(1) per move', space: 'O(n)', reason: 'Each move updates and compares at most four counters; the object stores 2n + 2 counters instead of the n² board.' },
  },
  teaching: {
    statement: 'Design a class for tic-tac-toe on an n × n board between player 1 and player 2. The constructor receives n. A method move(row, col, player) places that player\'s mark on an empty cell and returns the player\'s number if this move gives them a full row, a full column or a full diagonal, and 0 otherwise. No moves are made after a win.',
    inputFormat: 'n: the board size. moves: one move per line, "row col player", played in order. Every move uses a new cell and none comes after a win.',
    outputFormat: 'The list of values move returned, one per move: 0, 1 or 2.',
    intuition: 'A new mark can only complete the lines that pass through it: its row, its column and maybe a diagonal. And a line is full of one player\'s marks exactly when the count of that player\'s marks in it reaches n — opponents can never be removed. So a number per line is enough to remember.',
    bruteForce: 'Keep the full board and, after each move, scan the four lines through the new cell: O(n) per move, O(n²) memory.',
    optimal: 'Keep a signed counter per row, per column and per diagonal (+1 for player 1, -1 for player 2); a counter at +n or -n is a win: O(1) per move, O(n) memory.',
    edgeCases: ['n = 2: two marks in a line already win, so a win can come on the third move.', 'A centre cell of an odd board lies on both diagonals and must update both counters.', 'A full board with no winner: every answer is 0.', 'Every cell is used once (distinct moves), so a counter only ever moves toward the mover\'s sign.'],
    mistakes: ['Using else if for the anti-diagonal, so the centre cell never counts for it.', 'Checking the whole board after every move, which is O(n²) per move.', 'Creating the board with fill on a shared row, so all rows change together.'],
    hints: ['Which lines can a single new mark possibly complete?', 'Can you tell that a line is full of one player\'s marks from a single number, if marks are never removed?'],
    interview: 'Start with "only lines through the new move matter" (O(n) per move), then compress each line to a counter for O(1). Mention the sign trick versus two counter arrays, and that the design keeps O(n) memory instead of the board.',
  },
  examples: [
    { name: 'Player 1 wins a row', raw: { n: '3', moves: '0 0 1\n0 2 2\n2 2 1\n1 1 2\n2 0 1\n1 0 2\n2 1 1' }, why: 'A classic game on 3 × 3: X completes the bottom row on the seventh move. Several moves land on the diagonals.' },
    { name: 'Player 2 wins the anti-diagonal', raw: { n: '3', moves: '0 0 1\n0 2 2\n1 0 1\n1 1 2\n0 1 1\n2 0 2' }, why: 'O fills the top-right to bottom-left diagonal; the centre cell updates both diagonal counters.' },
    { name: 'Draw on a full board', raw: { n: '3', moves: '0 0 1\n0 1 2\n0 2 1\n1 1 2\n1 0 1\n1 2 2\n2 1 1\n2 0 2\n2 2 1' }, why: 'All nine cells fill without a winner, so every answer is 0.' },
    { name: 'Smallest board', raw: { n: '2', moves: '0 0 1\n1 1 2\n0 1 1' }, why: 'n = 2: two marks complete a line, so X wins on the third move.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 5);
    const cells: Array<[number, number]> = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) cells.push([r, c]);
    for (let t = cells.length - 1; t > 0; t--) {
      const u = randInt(rand, 0, t);
      const a = cells[t];
      const b = cells[u];
      if (a !== undefined && b !== undefined) {
        cells[t] = b;
        cells[u] = a;
      }
    }
    const count = randInt(rand, 1, n * n);
    let player = rand() < 0.5 ? 1 : 2;
    const board = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const lines: string[] = [];
    for (const [r, c] of cells.slice(0, count)) {
      const row = board[r];
      if (row !== undefined) row[c] = player;
      lines.push(`${S(r)} ${S(c)} ${S(player)}`);
      if (hasLine(board, player)) break;
      player = 3 - player;
    }
    return { n: S(n), moves: lines.join('\n') };
  },
});
