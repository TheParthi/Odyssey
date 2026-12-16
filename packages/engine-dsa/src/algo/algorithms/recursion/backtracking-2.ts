import { edgeList, err, intValue, randInt, word } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Backtracking, part 2 (Odyssey sheet positions 184–189): Word Search, N Queen, Rat in a Maze,
 * M Coloring, Sudoku Solver (taught on a 4×4 board) and Expression Add Operators.
 * Each brute force builds whole candidates and checks them only at the end; each optimal
 * listing checks every choice as it is made and abandons a branch the moment it fails.
 */

const S = String;
type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
type Cell = readonly [number, number];

/** Rows of letters (or digits), one per line, all the same width. */
function letterRows(raw: string | undefined, field: string, opts: { maxR: number; maxC: number; alphabet: RegExp; describe: string }): Parsed<string[]> {
  const rows = (raw ?? '').split('\n').map((l) => l.replace(/[\s,]+/g, '')).filter((l) => l.length > 0);
  if (rows.length === 0) return err(field, 'Enter at least one row, one row per line.');
  if (rows.length > opts.maxR) return err(field, `${S(rows.length)} rows is over the limit of ${S(opts.maxR)}.`);
  const width = rows[0]?.length ?? 0;
  for (const [i, r] of rows.entries()) {
    if (!opts.alphabet.test(r)) return err(field, `Row ${S(i + 1)} may only contain ${opts.describe}.`);
    if (r.length !== width) return err(field, `Row ${S(i + 1)} has ${S(r.length)} cells; row 1 has ${S(width)}. Every row must be the same width.`);
  }
  if (width > opts.maxC) return err(field, `${S(width)} columns is over the limit of ${S(opts.maxC)}.`);
  return { ok: true, input: rows };
}

const DIRS: ReadonlyArray<readonly [number, number, string]> = [
  [1, 0, 'down'],
  [-1, 0, 'up'],
  [0, 1, 'right'],
  [0, -1, 'left'],
];

const at = (cells: ReadonlyArray<Cell>): string => cells.map(([r, c]) => `(${S(r)},${S(c)})`).join(' ');

// ───────────────────────────── 184. Word Search ─────────────────────────────

interface WS {
  readonly board: string[];
  readonly word: string;
}

/** The board with cells on the current path lit, and one cell possibly marked as a mismatch. */
function wsPic(board: ReadonlyArray<string>, path: ReadonlyArray<Cell>, cur: Cell | null, bad: boolean): Viz {
  const on = new Set(path.map(([r, c]) => `${S(r)},${S(c)}`));
  const tones = board.map((row, r) =>
    [...row].map((_, c): Tone => {
      if (bad && cur !== null && cur[0] === r && cur[1] === c) return 'off';
      return on.has(`${S(r)},${S(c)}`) ? 'on' : 'plain';
    }),
  );
  return gridViz(
    board.map((row) => [...row]),
    { tones, current: cur, deps: [...path], depsLabel: 'cells on the current path' },
  );
}

const wsBrute: Approach<WS, boolean> = {
  key: 'brute',
  name: 'Walk every path of the word\'s length, compare at the end',
  idea: 'From every starting cell, walk every path of non-repeating neighbouring cells that is as long as the word, and only when a path is complete compare its letters with the word. A wrong first letter is not noticed until the whole path has been walked, so almost all the work is wasted.',
  listing: `function solve({ board, word }) {
  const R = board.length, C = board[0].length;
  const used = board.map((row) => [...row].map(() => false));
  function walk(r, c, path) {
    path += board[r][c];
    if (path.length === word.length) return path === word;
    used[r][c] = true;
    let found = false;
    for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (y < 0 || y >= R || x < 0 || x >= C || used[y][x]) continue;
      if (walk(y, x, path)) found = true;
    }
    used[r][c] = false;
    return found;
  }
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      if (walk(r, c, '')) return true;
    }
  }
  return false;
}`,
  syntaxLines: [12, 15, 19, 20, 22],
  notes: [
    N(1, 'Declares solve, which says whether the word can be traced through neighbouring cells of the board.', 'The playground and the tests call solve with the parsed board rows and the word.', 'The input object is destructured so board and word can be used by name.', 'A nested walker does the work; solve only prepares state and tries every start.', 'A first, obviously-correct answer before adding early stopping.'),
    N(2, 'Reads the number of rows and columns of the board.', 'Every neighbour step must be checked against the board edges.', 'board is a list of equal-length strings, so the first row gives the width.', 'Reading board.length in every check also works but is noisier to read.', 'Any grid walk that must stay inside the grid.'),
    N(3, 'Creates a grid of flags, all false, saying which cells the current path uses.', 'A cell may appear at most once in one path, so the walk must know where it has been.', 'map over each row builds a fresh array of false values of the same shape.', 'A Set of "r,c" keys works too; an array of flags is direct to index.', 'Self-avoiding walks on a grid: mazes, word games, path counting.'),
    N(4, 'Defines the walker: extend the path to cell (r, c), carrying the letters read so far.', 'Each call adds exactly one cell, so the depth of the recursion is the path length.', 'path is a string passed by value, so each call has its own copy to extend.', 'Building the path text and comparing at the end is what makes this the slow version.', 'Generate-then-test enumerations of paths.'),
    N(5, 'Appends the letter in this cell to the path.', 'The path\'s letters are what will be compared with the word at the end.', 'String += makes a new string; the caller\'s path is not changed.', 'Comparing letter by letter as we go would be faster; that is exactly the optimal idea.', 'Accumulating a candidate before testing it.'),
    N(6, 'When the path is as long as the word, returns whether it spells the word.', 'Longer paths can never match, so this is where a path ends.', 'One string comparison decides the whole path.', 'Testing the first letters earlier would cut most paths short; the brute force waits on purpose.', 'The final check of a generate-then-test search.'),
    N(7, 'Marks this cell as used by the path.', 'The walk below must not step back onto it.', 'The flag is set before exploring and cleared on line 13.', 'Copying the used grid into every call avoids the undo but costs a copy per call.', 'The "choose" step of a backtracking walk.'),
    N(8, 'Starts with no successful path found below this cell.', 'All four directions are tried, and any one of them may succeed.', 'A plain boolean that a successful walk sets to true.', 'Returning at the first success would be faster; the brute force keeps going.', 'Combining results from several recursive branches.'),
    N(9, 'Tries each of the four neighbours: down, up, right, left.', 'A path moves one step horizontally or vertically at a time.', 'The array lists the four neighbour positions; destructuring names them y and x.', 'A direction table with dr, dc works the same; listing the cells reads more plainly.', 'Four-way moves on any grid.'),
    N(10, 'Skips a neighbour that is off the board or already on the path.', 'Off-board cells do not exist and reused cells are not allowed.', 'The bounds are tested first so used[y][x] is never read outside the grid.', 'Checking inside the next call instead costs one extra call per bad neighbour.', 'Guarding a grid step before taking it.'),
    N(11, 'Walks on into the neighbour and remembers if that branch spelled the word.', 'Any complete path from here that matches makes the answer true.', 'The recursive call extends a copy of path by the neighbour\'s letter.', 'An early return here would skip the rest; the brute force deliberately does not.', 'The "explore" step of a backtracking walk.'),
    N(13, 'Unmarks this cell before returning.', 'Other paths, tried later, are allowed to pass through this cell.', 'It clears exactly the flag line 7 set.', 'Without the undo, later starts would see cells as used that are not on their path.', 'The "unchoose" step of backtracking.'),
    N(14, 'Returns whether any branch below this cell spelled the word.', 'The caller needs to know whether to report success.', 'found was set by line 11 if any neighbour\'s walk matched.', 'Nothing simpler: the result is the OR of the four branches.', 'Passing a yes/no result back up a recursion.'),
    N(16, 'Goes through every row as a possible starting row.', 'The word may start anywhere on the board.', 'r counts from 0 to R − 1.', 'Only starting where the first letter matches would be smarter; the brute force tries all.', 'Trying every cell as a start of a grid search.'),
    N(17, 'Goes through every column of that row.', 'Together with line 16 this visits every cell once as a start.', 'c counts from 0 to C − 1.', 'A single loop over R × C indices would do the same with more arithmetic.', 'Nested loops over a 2D grid.'),
    N(18, 'Walks every path from (r, c) and stops if one spelled the word.', 'One matching path anywhere is enough for the answer true.', 'The walk starts with an empty path; line 5 adds this cell\'s letter first.', 'Collecting all paths first and filtering would cost memory for every path.', 'Early exit once a yes/no question is answered.'),
    N(21, 'Reports that no path on the board spells the word.', 'Every start and every path from it was tried.', 'Reached only when no call on line 18 returned true.', 'Nothing simpler: false is the only remaining answer.', 'The fallback answer of an exhaustive search.'),
  ],
  complexity: { time: 'O(R·C · 4 · 3^(L−1))', space: 'O(R·C + L)', reason: 'Every start begins every self-avoiding path of length L (up to 4 choices first, then 3), and each path is only judged once complete. The used grid takes R·C cells and the recursion is L deep.' },
  run({ board, word: w }, t) {
    const R = board.length;
    const C = (board[0] ?? '').length;
    const path: Cell[] = [];
    t.emit('size', 2, `The board has ${S(R)} row(s) and ${S(C)} column(s); the word "${w}" has ${S(w.length)} letter(s).`, wsPic(board, path, null, false), [['R', R], ['C', C]]);
    const used = board.map((row) => [...row].map(() => false));
    t.emit('init', 3, 'No cell is on a path yet: every used flag is false.', wsPic(board, path, null, false), [['R', R], ['C', C]]);
    const walk = (r: number, c: number, prev: string): boolean => {
      const p = prev + (board[r]?.[c] ?? '');
      path.push([r, c]);
      const vars = () => [['r', r], ['c', c], ['path', p]] as const;
      t.emit('call', 4, `Call walk(${S(r)}, ${S(c)}) with the path "${prev}" read so far.`, wsPic(board, path, [r, c], false), [['r', r], ['c', c], ['path', prev]]);
      t.emit('extend', 5, `walk(${S(r)}, ${S(c)}): add the letter "${board[r]?.[c] ?? ''}", the path reads "${p}".`, wsPic(board, path, [r, c], false), vars());
      if (p.length === w.length) {
        const ok = p === w;
        t.emit('compare', 6, ok ? `The path is ${S(w.length)} long and reads "${p}", exactly the word: return true.` : `The path is ${S(w.length)} long and reads "${p}", not "${w}": return false.`, wsPic(board, path, [r, c], !ok), vars());
        path.pop();
        return ok;
      }
      const row = used[r];
      if (row !== undefined) row[c] = true;
      t.emit('mark', 7, `Mark (${S(r)},${S(c)}) as used so the path cannot come back to it.`, wsPic(board, path, [r, c], false), vars());
      let found = false;
      t.emit('found', 8, 'Nothing found below this cell yet; try all four neighbours.', wsPic(board, path, [r, c], false), vars());
      t.emit('next', 9, `The neighbours of (${S(r)},${S(c)}) are tried in the order down, up, right, left.`, wsPic(board, path, [r, c], false), vars());
      for (const [dr, dc, name] of DIRS) {
        const y = r + dr;
        const x = c + dc;
        if (y < 0 || y >= R || x < 0 || x >= C || used[y]?.[x] === true) {
          t.emit('skip', 10, y < 0 || y >= R || x < 0 || x >= C ? `Neighbour ${name}, (${S(y)},${S(x)}), is off the board: skip it.` : `Neighbour ${name}, (${S(y)},${S(x)}), is already on the path: skip it.`, wsPic(board, path, [r, c], false), [...vars(), ['y', y], ['x', x]]);
          continue;
        }
        t.emit('walk', 11, `Neighbour ${name}, (${S(y)},${S(x)}), is free: walk on into it with the path "${p}".`, wsPic(board, path, [r, c], false), [...vars(), ['y', y], ['x', x]]);
        if (walk(y, x, p)) {
          found = true;
          t.emit('hit', 11, `The walk through (${S(y)},${S(x)}) spelled "${w}": found = true (and the brute force keeps going).`, wsPic(board, path, [r, c], false), [...vars(), ['found', true]]);
        }
      }
      if (row !== undefined) row[c] = false;
      t.emit('unmark', 13, `Unmark (${S(r)},${S(c)}): later paths may use it again.`, wsPic(board, path, [r, c], false), [...vars(), ['found', found]]);
      path.pop();
      t.emit('return', 14, `walk(${S(r)}, ${S(c)}) returns ${S(found)}.`, wsPic(board, path, null, false), [...vars(), ['found', found]]);
      return found;
    };
    for (let r = 0; r < R; r++) {
      t.emit('row', 16, `Try starts in row ${S(r)}.`, wsPic(board, path, null, false), [['r', r]]);
      for (let c = 0; c < C; c++) {
        t.emit('col', 17, `Try starting at (${S(r)},${S(c)}).`, wsPic(board, path, [r, c], false), [['r', r], ['c', c]]);
        if (walk(r, c, '')) {
          t.emit('yes', 18, `A path starting at (${S(r)},${S(c)}) spells "${w}": return true.`, wsPic(board, path, null, false), [['r', r], ['c', c]]);
          return true;
        }
      }
    }
    t.emit('no', 21, `No path of ${S(w.length)} cell(s) spells "${w}": return false.`, wsPic(board, path, null, false), []);
    return false;
  },
};

export const wordSearch: AlgorithmDef<WS, boolean> = {
  id: 'word-search',
  title: 'Word Search',
  source: credit(61, 'Word Search', 184, 'word-search'),
  family: 'recursion',
  catalogueIds: ['t0061'],
  fields: [
    { name: 'board', label: 'Board', hint: '1 to 4 rows of 1 to 4 letters, one row per line, every row the same length.', multiline: true },
    { name: 'word', label: 'Word', hint: '1 to 4 letters. Upper and lower case are different letters.' },
  ],
  limits: 'Board up to 4 × 4 letters; word 1–4 letters. (The original allows a 6 × 6 board and a word of up to 15 letters; these limits keep the brute force, which walks every path, inside the step budget.)',
  parse(raw) {
    const b = letterRows(raw['board'], 'board', { maxR: 4, maxC: 4, alphabet: /^[A-Za-z]+$/, describe: 'letters A–Z or a–z' });
    if (!b.ok) return b;
    const w = word(raw['word'], 'word', { min: 1, max: 4, alphabet: /^[A-Za-z]+$/, describe: 'letters A–Z or a–z' });
    if (!w.ok) return w;
    return { ok: true, input: { board: b.input, word: w.input } };
  },
  optimalName: 'Backtracking that matches one letter per step and stops at the first mismatch',
  approaches: [wsBrute],
  listing: `function solve({ board, word }) {
  const R = board.length, C = board[0].length;
  const used = board.map((row) => [...row].map(() => false));
  function match(r, c, k) {
    if (k === word.length) return true;
    if (r < 0 || r >= R || c < 0 || c >= C) return false;
    if (used[r][c] || board[r][c] !== word[k]) return false;
    used[r][c] = true;
    const found = match(r + 1, c, k + 1) || match(r - 1, c, k + 1) || match(r, c + 1, k + 1) || match(r, c - 1, k + 1);
    used[r][c] = false;
    return found;
  }
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      if (match(r, c, 0)) return true;
    }
  }
  return false;
}`,
  syntaxLines: [12, 16, 17, 19],
  notes: [
    N(1, 'Declares solve, which says whether the word can be traced through neighbouring cells of the board.', 'The playground and the tests call solve with the parsed board rows and the word.', 'The input object is destructured so board and word can be used by name.', 'A nested matcher does the searching; solve only tries every starting cell.', 'Grid search problems with a yes/no answer.'),
    N(2, 'Reads the number of rows and columns of the board.', 'The matcher must recognise a step off the edge of the board.', 'board is a list of equal-length strings, so the first row gives the width.', 'Reading board.length in every check also works but is noisier to read.', 'Any grid walk that must stay inside the grid.'),
    N(3, 'Creates a grid of flags, all false, saying which cells the current path uses.', 'A cell may be used at most once in one spelling of the word.', 'map over each row builds a fresh array of false values of the same shape.', 'Overwriting the board letter with a marker saves the grid, but changes the input.', 'Self-avoiding walks on a grid.'),
    N(4, 'Defines the matcher: can word[k..] be spelled starting at cell (r, c)?', 'Splitting the word letter by letter lets every step be checked at once.', 'k is how many letters are already matched; each call tries to match one more.', 'Passing k instead of a growing string avoids building text at every step.', 'Matching a sequence along a path, letter by letter.'),
    N(5, 'Succeeds as soon as every letter has been matched.', 'k equal to the word length means the whole word lies on the path.', 'This test comes first, so a match that ends on an edge cell still counts.', 'Testing k === word.length − 1 after a match also works but needs care for one-letter words.', 'The success test of a step-by-step matcher.'),
    N(6, 'Fails when (r, c) is off the board.', 'A neighbour of an edge cell may not exist.', 'The four comparisons cover above, below, left of and right of the grid.', 'Checking before each call saves calls but repeats the test four times in the caller.', 'Guarding a grid recursion at its entry.'),
    N(7, 'Fails when the cell is already used or its letter is not word[k].', 'This is the pruning: a wrong letter ends the branch at once, before any deeper work.', 'The used flag is read first; the letter test compares one character.', 'The brute force waited for a full path before comparing; this stops one letter in.', 'Cutting a search the moment a partial answer is wrong.'),
    N(8, 'Marks this cell as used.', 'The rest of the word must not step back onto it.', 'The flag is set before going deeper and cleared on line 10.', 'Copying the used grid per call would avoid the undo at the cost of a copy.', 'The "choose" step of backtracking.'),
    N(9, 'Tries to match the rest of the word from each neighbour, stopping at the first success.', 'The next letter may sit below, above, right or left of this one.', '|| evaluates left to right and stops at the first true, so no extra branches are explored.', 'A loop over directions with an early return does the same in more lines.', 'Short-circuit search over a few alternatives.'),
    N(10, 'Unmarks the cell before returning.', 'Paths explored later, from other branches, may pass through it.', 'It clears exactly the flag line 8 set.', 'Leaving it set would wrongly block other spellings of the word.', 'The "unchoose" step of backtracking.'),
    N(11, 'Returns whether the rest of the word was found from here.', 'The caller combines it with its own result.', 'found holds the short-circuited OR of the four directions.', 'Nothing simpler: the result is passed straight up.', 'Passing a yes/no result back up a recursion.'),
    N(13, 'Goes through every row as a possible starting row.', 'The word may start anywhere on the board.', 'r counts from 0 to R − 1.', 'Indexing cells by one number would need division to recover the row.', 'Trying every cell as a start of a grid search.'),
    N(14, 'Goes through every column of that row.', 'Together with line 13 this offers every cell as the first letter.', 'c counts from 0 to C − 1.', 'Collecting the cells that hold word[0] first is a small extra speed-up, not needed here.', 'Nested loops over a 2D grid.'),
    N(15, 'Tries to spell the word starting at (r, c) and stops at the first success.', 'One spelling anywhere is enough for the answer true.', 'match checks word[0] against this cell on line 7 straight away.', 'Collecting every spelling would do useless work after the first.', 'Early exit once a yes/no question is answered.'),
    N(18, 'Reports that the word cannot be spelled on this board.', 'Every start was tried and every branch failed.', 'Reached only when no call on line 15 returned true.', 'Nothing simpler: false is the only remaining answer.', 'The fallback answer of an exhaustive search.'),
  ],
  complexity: { time: 'O(R·C · 3^L)', space: 'O(R·C + L)', reason: 'Each of the R·C starts explores at most 4 then 3 branches per letter, L letters deep, but a wrong letter cuts a branch after one step, so real boards cost far less. The used grid takes R·C cells and the recursion is L deep.' },
  run({ board, word: w }, t) {
    const R = board.length;
    const C = (board[0] ?? '').length;
    const path: Cell[] = [];
    t.emit('size', 2, `The board has ${S(R)} row(s) and ${S(C)} column(s); the word "${w}" has ${S(w.length)} letter(s).`, wsPic(board, path, null, false), [['R', R], ['C', C]]);
    const used = board.map((row) => [...row].map(() => false));
    t.emit('init', 3, 'No cell is on a path yet: every used flag is false.', wsPic(board, path, null, false), [['R', R], ['C', C]]);
    const match = (r: number, c: number, k: number): boolean => {
      const vars = [['r', r], ['c', c], ['k', k]] as const;
      if (k === w.length) {
        t.emit('done', 5, `k = ${S(k)}: all ${S(w.length)} letter(s) of "${w}" are matched along ${at(path)}: return true.`, wsPic(board, path, null, false), vars);
        return true;
      }
      if (r < 0 || r >= R || c < 0 || c >= C) {
        t.emit('edge', 6, `match(${S(r)}, ${S(c)}, ${S(k)}): (${S(r)},${S(c)}) is off the board: return false.`, wsPic(board, path, null, false), vars);
        return false;
      }
      const letter = board[r]?.[c] ?? '';
      if (used[r]?.[c] === true || letter !== w[k]) {
        t.emit('reject', 7, used[r]?.[c] === true ? `match(${S(r)}, ${S(c)}, ${S(k)}): (${S(r)},${S(c)}) is already on the path: return false.` : `match(${S(r)}, ${S(c)}, ${S(k)}): the cell holds "${letter}" but word[${S(k)}] is "${w[k] ?? ''}": return false.`, wsPic(board, path, [r, c], true), vars);
        return false;
      }
      t.emit('call', 4, `match(${S(r)}, ${S(c)}, ${S(k)}): the cell holds "${letter}", which is word[${S(k)}].`, wsPic(board, path, [r, c], false), vars);
      const row = used[r];
      if (row !== undefined) row[c] = true;
      path.push([r, c]);
      t.emit('mark', 8, `Mark (${S(r)},${S(c)}) as used; ${S(k + 1)} letter(s) matched so far.`, wsPic(board, path, [r, c], false), vars);
      let found = false;
      for (const [dr, dc, name] of DIRS) {
        t.emit('try', 9, `From (${S(r)},${S(c)}) try ${name}, (${S(r + dr)},${S(c + dc)}), for word[${S(k + 1)}].`, wsPic(board, path, [r, c], false), vars);
        if (match(r + dr, c + dc, k + 1)) {
          found = true;
          break;
        }
      }
      if (row !== undefined) row[c] = false;
      path.pop();
      t.emit('unmark', 10, `Unmark (${S(r)},${S(c)}) before leaving it.`, wsPic(board, path, null, false), [...vars, ['found', found]]);
      t.emit('return', 11, found ? `The rest of the word was found from (${S(r)},${S(c)}): return true.` : `No direction from (${S(r)},${S(c)}) finishes the word: return false.`, wsPic(board, path, null, false), [...vars, ['found', found]]);
      return found;
    };
    for (let r = 0; r < R; r++) {
      t.emit('row', 13, `Try starts in row ${S(r)}.`, wsPic(board, path, null, false), [['r', r]]);
      for (let c = 0; c < C; c++) {
        t.emit('col', 14, `Try starting at (${S(r)},${S(c)}).`, wsPic(board, path, [r, c], false), [['r', r], ['c', c]]);
        if (match(r, c, 0)) {
          t.emit('yes', 15, `"${w}" can be spelled starting at (${S(r)},${S(c)}): return true.`, wsPic(board, path, null, false), [['r', r], ['c', c]]);
          return true;
        }
      }
    }
    t.emit('no', 18, `No starting cell leads to "${w}": return false.`, wsPic(board, path, null, false), []);
    return false;
  },
  oracle({ board, word: w }) {
    // Iterative search over (cell, letters matched, cells used as a bit mask).
    const R = board.length;
    const C = (board[0] ?? '').length;
    const stack: Array<[number, number, number, number]> = [];
    for (let i = 0; i < R * C; i++) {
      const r = Math.floor(i / C);
      const c = i % C;
      if (board[r]?.[c] === w[0]) stack.push([r, c, 1, 1 << i]);
    }
    while (stack.length > 0) {
      const top = stack.pop();
      if (top === undefined) break;
      const [r, c, k, mask] = top;
      if (k === w.length) return true;
      for (const [dr, dc] of DIRS) {
        const y = r + dr;
        const x = c + dc;
        const bit = 1 << (y * C + x);
        if (y >= 0 && y < R && x >= 0 && x < C && (mask & bit) === 0 && board[y]?.[x] === w[k]) stack.push([y, x, k + 1, mask | bit]);
      }
    }
    return false;
  },
  format: (o) => (o ? 'true: the word can be traced on the board.' : 'false: the word cannot be traced on the board.'),
  teaching: {
    statement: 'You are given a small board of letters and a word. Decide whether the word can be traced on the board: start on any cell, then move one cell up, down, left or right for each next letter, never using the same cell twice in one tracing. Upper and lower case letters are different.',
    inputFormat: 'board: rows of letters, one row per line, all the same length. word: the letters to trace.',
    outputFormat: 'true if the word can be traced, false otherwise.',
    intuition: 'Try every cell as the first letter. From a cell that holds the right letter, the next letter must be one of its four neighbours, so recurse there with one more letter matched. Mark cells while they are on the path and unmark them on the way back so other paths may use them.',
    bruteForce: 'Walk every path of non-repeating cells as long as the word, from every start, and compare the letters only when a path is complete. Correct, but a path that starts with the wrong letter is still walked to the end.',
    optimal: 'Backtracking that compares one letter per step: a call fails at once when its cell is off the board, already used, or holds the wrong letter, and the search stops at the first full match. Worst case O(R·C·3^L), usually far less.',
    edgeCases: ['A one-letter word: true exactly when that letter appears somewhere on the board.', 'A word that needs the same cell twice, like "ABA" on a board with a single A next to a B: false.', 'A board of one row or one column, where only two directions ever stay on the board.'],
    mistakes: ['Forgetting to unmark a cell on the way back, which blocks later paths through it.', 'Checking the bounds after reading board[r][c], which reads outside the grid.', 'Testing k === word.length after the bounds check, so a word that ends on an edge cell is missed.'],
    hints: ['Where can the first letter be? Where can the second letter be, given the first?', 'What should a call do when its cell holds the wrong letter?', 'Why must a cell be unmarked before the call returns?'],
    interview: 'State the recursion match(r, c, k) and its three failure tests, then explain the mark/unmark step. Mention the cost bound O(R·C·3^L) (three choices after the first step, since you cannot go back) and that pruning on letters makes real inputs fast.',
  },
  examples: [
    { name: 'Word bends round a corner', raw: { board: 'GOAT\nRSEA\nNIPS', word: 'SEAT' }, why: 'One S is a dead end; from the other the path goes right, up and right, past off-board neighbours.' },
    { name: 'Would need a cell twice', raw: { board: 'AB\nCD', word: 'ABA' }, why: 'The only A is already used, so the search fails and returns false.' },
    { name: 'One letter', raw: { board: 'Q', word: 'Q' }, why: 'The smallest board and word: a single matching cell.' },
    { name: 'Letter is missing', raw: { board: 'ab\ncd', word: 'abdz' }, why: 'Three letters match, the last is nowhere: every branch fails.' },
  ],
  generate(rand) {
    const R = randInt(rand, 1, 4);
    const C = randInt(rand, 1, 4);
    const letters = rand() < 0.5 ? 'AB' : 'ABCD';
    const rows = Array.from({ length: R }, () => Array.from({ length: C }, () => letters[randInt(rand, 0, letters.length - 1)] ?? 'A').join(''));
    const len = randInt(rand, 1, 4);
    const w = Array.from({ length: len }, () => letters[randInt(rand, 0, letters.length - 1)] ?? 'A').join('');
    return { board: rows.join('\n'), word: w };
  },
};

// ───────────────────────────── 185. N Queen ─────────────────────────────

interface NQ {
  readonly n: number;
}

/** Queen columns, one per row, drawn as board rows: 1 → ".Q..". */
const boardRows = (cols: ReadonlyArray<number>, n: number): string[] => cols.map((c) => `${'.'.repeat(c)}Q${'.'.repeat(n - c - 1)}`);

/** Queen columns row by row; boards are ordered by this sequence. */
const queenKey = (b: ReadonlyArray<string>): number[] => b.map((row) => row.indexOf('Q'));

/** The board so far. Optimal: cells a placed queen attacks are muted. Brute: clashing queens are marked. */
function qPic(n: number, cols: ReadonlyArray<number>, cur: Cell | null, o: { attacked?: boolean | undefined; clash?: ReadonlyArray<number> | undefined } = {}): Viz {
  const cells = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (cols[r] === c ? 'Q' : '.')));
  const hits = (r: number, c: number): boolean => cols.some((q, qr) => q === c || qr - q === r - c || qr + q === r + c);
  const tones = cells.map((row, r) =>
    row.map((_, c): Tone => {
      if (cols[r] === c) return o.clash?.includes(r) === true ? 'off' : 'on';
      if (o.attacked === true && r >= cols.length && hits(r, c)) return 'muted';
      return 'plain';
    }),
  );
  return gridViz(cells, { tones, current: cur, deps: cols.map((c, r) => [r, c] as const), depsLabel: 'queens placed so far' });
}

const nqBrute: Approach<NQ, string[][]> = {
  key: 'brute',
  name: 'Every arrangement with one queen per row and column, diagonals checked at the end',
  idea: 'Give each row a different column, trying every such arrangement (n! of them), and only when all n queens are down check every pair for a shared diagonal. A diagonal clash between the first two queens is not noticed until the whole board is filled.',
  listing: `function solve({ n }) {
  const out = [], cols = [], taken = new Array(n).fill(false);
  function place(row) {
    if (row === n) {
      const safe = cols.every((c, a) => cols.every((d, b) => a === b || Math.abs(c - d) !== Math.abs(a - b)));
      if (safe) out.push(cols.map((c) => '.'.repeat(c) + 'Q' + '.'.repeat(n - c - 1)));
      return;
    }
    for (let c = 0; c < n; c++) {
      if (taken[c]) continue;
      taken[c] = true; cols.push(c);
      place(row + 1);
      taken[c] = false; cols.pop();
    }
  }
  place(0);
  return out;
}`,
  syntaxLines: [8, 14, 15, 18],
  notes: [
    N(1, 'Declares solve, which lists every way to place n queens so that no two attack each other.', 'The playground and the tests call solve with the parsed board size n.', 'The input object is destructured so n can be used by name.', 'A nested recursive helper fills the board; solve only sets up state.', 'A first, obviously-correct answer before adding early checks.'),
    N(2, 'Creates the answer list, the queen column of each filled row, and a flag per column.', 'One queen per column is enforced while filling; only diagonals wait until the end.', 'cols[r] is the column of the queen in row r; taken[c] says column c already has one.', 'Trying all n^n column choices without taken would be even slower.', 'Building permutations: each column used exactly once.'),
    N(3, 'Defines the step: put a queen somewhere in row `row`.', 'Every row needs exactly one queen, so the board is filled one row at a time.', 'row counts the rows already filled; cols holds their choices.', 'Placing queens cell by cell over all n² cells would make far more arrangements.', 'Row-by-row search for board placement puzzles.'),
    N(4, 'Checks whether every row has a queen.', 'Only a full board is judged in this brute force.', 'row equal to n means rows 0 to n − 1 are all filled.', 'Checking at every row is the optimal idea, held back here on purpose.', 'The base case of a fill-the-board recursion.'),
    N(5, 'Tests every pair of queens for a shared diagonal.', 'Rows and columns are already distinct, so a diagonal is the only possible attack.', 'Two queens share a diagonal exactly when their column gap equals their row gap.', 'Three sets of used diagonals would answer in O(1) per queen; that is the optimal version.', 'Validating a complete candidate against pairwise rules.'),
    N(6, 'Records the board as text rows when no pair clashes.', 'A safe full board is one answer.', 'Each row is dots with a Q at the queen\'s column, e.g. ".Q..".', 'Recording the column list and drawing later works too; the strings are the required output.', 'Turning internal state into the output format.'),
    N(7, 'Returns to the previous row.', 'A full board has no more rows to fill.', 'Control goes back to the caller, which moves its queen on.', 'An else around the loop would nest the code one level deeper.', 'Ending a branch of a recursion.'),
    N(9, 'Tries each column for this row\'s queen.', 'The queen of this row could be in any of the n columns.', 'c runs from 0 to n − 1; each value is one branch.', 'Columns are tried left to right, so boards come out in increasing order of queen columns.', 'Enumerating choices for one slot.'),
    N(10, 'Skips a column that already holds a queen.', 'Two queens in one column attack each other, and this check is cheap.', 'The taken flag is read in O(1).', 'Dropping this check too would give the n^n brute force.', 'Building permutations without repeats.'),
    N(11, 'Puts the queen in column c: marks the column and records it.', 'This is the choice explored on this branch.', 'Both statements sit on one line because they always go together.', 'Passing copies down would avoid the undo at the cost of copying.', 'The "choose" step of backtracking.'),
    N(12, 'Fills the remaining rows.', 'The next row is filled with this queen in place.', 'The call returns once every arrangement below has been tried.', 'A loop with an explicit stack is possible but harder to read.', 'The "explore" step of backtracking.'),
    N(13, 'Takes the queen back out of column c.', 'The next column for this row must start from the same board.', 'It undoes exactly line 11.', 'Without the undo, later branches would see a queen that is not there.', 'The "unchoose" step of backtracking.'),
    N(16, 'Starts filling at row 0 with an empty board.', 'Nothing has been placed yet.', 'One top-level call explores every arrangement.', 'Starting at the last row works as well but reads less naturally.', 'Kicking off a recursive search.'),
    N(17, 'Returns every safe board found.', 'Each was recorded when it passed the diagonal test.', 'They come out ordered by the queen columns, row by row.', 'No sort is needed because columns were tried in increasing order.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n! · n²)', space: 'O(n)', reason: 'All n! column orders are built and each full board checks all n² pairs of queens. The recursion, cols and taken hold n entries (the output aside).' },
  run({ n }, t) {
    const out: string[][] = [];
    const cols: number[] = [];
    const taken: boolean[] = new Array<boolean>(n).fill(false);
    t.emit('init', 2, `An empty ${S(n)} × ${S(n)} board: no queens, no column taken.`, qPic(n, cols, null), [['n', n]]);
    const place = (row: number): void => {
      t.emit('call', 3, `place(${S(row)}): queens so far in columns [${cols.join(', ')}].`, qPic(n, cols, null), [['row', row], ['cols', [...cols]]]);
      if (row === n) {
        t.emit('full', 4, `All ${S(n)} rows have a queen: check the diagonals now.`, qPic(n, cols, null), [['row', row], ['cols', [...cols]]]);
        const clash: number[] = [];
        for (let a = 0; a < n; a++) {
          for (let b = a + 1; b < n; b++) {
            if (Math.abs((cols[a] ?? 0) - (cols[b] ?? 0)) === b - a) clash.push(a, b);
          }
        }
        const safe = clash.length === 0;
        t.emit('check', 5, safe ? 'No two queens share a diagonal: the board is safe.' : `Rows ${[...new Set(clash)].join(', ')} have queens on a shared diagonal: not safe.`, qPic(n, cols, null, { clash }), [['cols', [...cols]], ['safe', safe]]);
        if (safe) out.push(boardRows(cols, n));
        t.emit('record', 6, safe ? `Record board ${S(out.length)}: ${boardRows(cols, n).join(' / ')}.` : 'Not safe, so nothing is recorded for this arrangement.', qPic(n, cols, null, { clash }), [['safe', safe], ['boards', out.length]]);
        t.emit('return', 7, `Return from place(${S(row)}).`, qPic(n, cols, null), [['row', row]]);
        return;
      }
      t.emit('loop', 9, `Row ${S(row)}: try its queen in each column 0 to ${S(n - 1)} not already taken.`, qPic(n, cols, null), [['row', row]]);
      for (let c = 0; c < n; c++) {
        if (taken[c] === true) {
          t.emit('skip', 10, `Column ${S(c)} already has a queen: skip it.`, qPic(n, cols, [row, c]), [['row', row], ['c', c]]);
          continue;
        }
        taken[c] = true;
        cols.push(c);
        t.emit('put', 11, `Put row ${S(row)}'s queen in column ${S(c)}.`, qPic(n, cols, [row, c]), [['row', row], ['c', c], ['cols', [...cols]]]);
        t.emit('recurse', 12, `Fill the rows below row ${S(row)}.`, qPic(n, cols, [row, c]), [['row', row], ['c', c]]);
        place(row + 1);
        taken[c] = false;
        cols.pop();
        t.emit('undo', 13, `Back in row ${S(row)}: take the queen out of column ${S(c)}.`, qPic(n, cols, [row, c]), [['row', row], ['c', c], ['cols', [...cols]]]);
      }
    };
    t.emit('start', 16, 'Start filling from row 0.', qPic(n, cols, null), [['n', n]]);
    place(0);
    t.emit('return', 17, out.length === 0 ? `No safe board exists for n = ${S(n)}: return an empty list.` : `Return the ${S(out.length)} safe board(s).`, qPic(n, cols, null), [['boards', out.length]]);
    return out;
  },
};

export const nQueens: AlgorithmDef<NQ, string[][]> = {
  id: 'n-queens',
  title: 'N Queen',
  source: credit(76, 'N Queen', 185, 'n-queen'),
  family: 'recursion',
  catalogueIds: ['t0076'],
  fields: [{ name: 'n', label: 'Board size n', hint: 'A whole number from 1 to 5.' }],
  limits: 'n from 1 to 5. (The original allows n up to 9; beyond 5 the brute force, which builds all n! arrangements, would not fit the step budget.)',
  parse(raw) {
    const n = intValue(raw['n'], 'n', 1, 5);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  optimalName: 'Row-by-row backtracking with sets of used columns and diagonals',
  approaches: [nqBrute],
  listing: `function solve({ n }) {
  const out = [], cols = [];
  const colUsed = new Set(), diag = new Set(), anti = new Set();
  function place(row) {
    if (row === n) {
      out.push(cols.map((c) => '.'.repeat(c) + 'Q' + '.'.repeat(n - c - 1)));
      return;
    }
    for (let c = 0; c < n; c++) {
      if (colUsed.has(c) || diag.has(row - c) || anti.has(row + c)) continue;
      colUsed.add(c); diag.add(row - c); anti.add(row + c); cols.push(c);
      place(row + 1);
      colUsed.delete(c); diag.delete(row - c); anti.delete(row + c); cols.pop();
    }
  }
  place(0);
  return out;
}`,
  syntaxLines: [8, 14, 15, 18],
  notes: [
    N(1, 'Declares solve, which lists every way to place n queens so that no two attack each other.', 'The playground and the tests call solve with the parsed board size n.', 'The input object is destructured so n can be used by name.', 'A nested recursive helper places queens; solve only sets up state.', 'Board placement puzzles solved by backtracking.'),
    N(2, 'Creates the answer list and the queen column of each filled row.', 'cols is the partial board; out collects finished ones.', 'cols[r] is the column of the queen in row r.', 'A full n × n array of cells works too but needs more copying to print.', 'Keeping the smallest state that describes a partial answer.'),
    N(3, 'Creates sets of the columns and the two kinds of diagonal already attacked.', 'They answer "is this cell attacked?" in constant time.', 'Cells on one "\\" diagonal share row − c; cells on one "/" diagonal share row + c.', 'Scanning every placed queen is O(n) per test; the sets make it O(1).', 'Constraint checks in placement puzzles (queens, Sudoku).'),
    N(4, 'Defines the step: put a queen somewhere in row `row`.', 'Every row needs exactly one queen, so rows are filled in order.', 'Every queen already placed is safe, so the partial board is always valid.', 'Checking only at the end is the brute force; checking here prunes early.', 'Row-by-row search for placement puzzles.'),
    N(5, 'Checks whether every row has a queen.', 'Each queen was checked when placed, so a full board is an answer.', 'row equal to n means rows 0 to n − 1 are filled.', 'No final diagonal test is needed, unlike the brute force.', 'The base case of a validated-as-you-go search.'),
    N(6, 'Records the board as text rows.', 'A full, safe board is one answer.', 'Each row is dots with a Q at the queen\'s column, e.g. ".Q..".', 'Recording the column list and drawing later works too; strings are the required output.', 'Turning internal state into the output format.'),
    N(7, 'Returns to the previous row.', 'There is no row left to fill on a full board.', 'The caller then moves its own queen to the next column.', 'An else around the loop would nest the code one level deeper.', 'Ending a branch of a recursion.'),
    N(9, 'Tries each column for this row\'s queen.', 'The queen could go in any column of this row.', 'c runs from 0 to n − 1, so boards come out ordered by their queen columns.', 'Trying columns in another order would need a sort at the end.', 'Enumerating choices for one slot.'),
    N(10, 'Skips a cell attacked along its column or either diagonal.', 'A queen there would be attacked by one already placed, so no board below can be safe.', 'Three set lookups, one per kind of line through the cell.', 'The brute force placed it anyway and found out only at the end.', 'Pruning a search as soon as a constraint fails.'),
    N(11, 'Places the queen: marks its column and both diagonals and records its column.', 'The rows below must avoid every line this queen attacks.', 'Four statements on one line because they always go together.', 'Passing new sets down would avoid the undo at the cost of copying.', 'The "choose" step of backtracking.'),
    N(12, 'Fills the remaining rows.', 'Only cells safe from every placed queen will be tried there.', 'The call returns once every safe arrangement below has been found.', 'Stopping at the first board would answer "is there one?"; here all are wanted.', 'The "explore" step of backtracking.'),
    N(13, 'Removes the queen and its marks again.', 'The next column of this row must start from the same board.', 'It undoes exactly line 11, in the same order.', 'Leaving marks behind would block cells that are actually free.', 'The "unchoose" step of backtracking.'),
    N(16, 'Starts at row 0 with an empty board.', 'Nothing has been placed yet.', 'One top-level call finds every safe board.', 'Starting at the last row works as well but reads less naturally.', 'Kicking off a recursive search.'),
    N(17, 'Returns every safe board found.', 'Each was recorded when its last row got a queen.', 'They come out ordered by the queen columns, row by row.', 'No sort is needed because columns were tried in increasing order.', 'The end of a backtracking enumeration.'),
  ],
  complexity: { time: 'O(n!)', space: 'O(n)', reason: 'Row r has at most n − r free columns, so fewer than n! partial boards are visited, and the diagonal sets cut most of them; each check is O(1). The sets, cols and the recursion hold O(n) entries.' },
  run({ n }, t) {
    const out: string[][] = [];
    const cols: number[] = [];
    t.emit('init', 2, `An empty ${S(n)} × ${S(n)} board and no answers yet.`, qPic(n, cols, null, { attacked: true }), [['n', n]]);
    const colUsed = new Set<number>();
    const diag = new Set<number>();
    const anti = new Set<number>();
    t.emit('sets', 3, 'No column or diagonal is attacked yet.', qPic(n, cols, null, { attacked: true }), [['n', n]]);
    const place = (row: number): void => {
      t.emit('call', 4, `place(${S(row)}): queens so far in columns [${cols.join(', ')}]; muted cells are attacked.`, qPic(n, cols, null, { attacked: true }), [['row', row], ['cols', [...cols]]]);
      if (row === n) {
        t.emit('full', 5, `All ${S(n)} rows have a queen, and every queen was safe when placed.`, qPic(n, cols, null), [['row', row], ['cols', [...cols]]]);
        out.push(boardRows(cols, n));
        t.emit('record', 6, `Record board ${S(out.length)}: ${boardRows(cols, n).join(' / ')}.`, qPic(n, cols, null), [['boards', out.length]]);
        t.emit('return', 7, `Return from place(${S(row)}).`, qPic(n, cols, null), [['row', row]]);
        return;
      }
      for (let c = 0; c < n; c++) {
        t.emit('try', 9, `Row ${S(row)}: try column ${S(c)}.`, qPic(n, cols, [row, c], { attacked: true }), [['row', row], ['c', c]]);
        if (colUsed.has(c) || diag.has(row - c) || anti.has(row + c)) {
          const why = colUsed.has(c) ? `column ${S(c)} already has a queen` : diag.has(row - c) ? `a queen on the "\\" diagonal row − c = ${S(row - c)} attacks it` : `a queen on the "/" diagonal row + c = ${S(row + c)} attacks it`;
          t.emit('skip', 10, `(${S(row)},${S(c)}) is attacked: ${why}. Skip it.`, qPic(n, cols, [row, c], { attacked: true }), [['row', row], ['c', c]]);
          continue;
        }
        colUsed.add(c);
        diag.add(row - c);
        anti.add(row + c);
        cols.push(c);
        t.emit('put', 11, `(${S(row)},${S(c)}) is safe: place the queen and mark column ${S(c)}, diagonals ${S(row - c)} and ${S(row + c)}.`, qPic(n, cols, [row, c], { attacked: true }), [['row', row], ['c', c], ['cols', [...cols]]]);
        t.emit('recurse', 12, `Fill the rows below row ${S(row)}.`, qPic(n, cols, [row, c], { attacked: true }), [['row', row], ['c', c]]);
        place(row + 1);
        colUsed.delete(c);
        diag.delete(row - c);
        anti.delete(row + c);
        cols.pop();
        t.emit('undo', 13, `Back in row ${S(row)}: remove the queen from column ${S(c)} and its marks.`, qPic(n, cols, [row, c], { attacked: true }), [['row', row], ['c', c], ['cols', [...cols]]]);
      }
    };
    t.emit('start', 16, 'Start placing from row 0.', qPic(n, cols, null, { attacked: true }), [['n', n]]);
    place(0);
    t.emit('return', 17, out.length === 0 ? `No safe board exists for n = ${S(n)}: return an empty list.` : `Return the ${S(out.length)} safe board(s).`, qPic(n, cols, null), [['boards', out.length]]);
    return out;
  },
  oracle({ n }) {
    // Count through all n^n column choices in order; keep the ones where no two queens meet.
    const found: string[][] = [];
    const total = n ** n;
    for (let code = 0; code < total; code++) {
      const cols: number[] = [];
      let x = code;
      for (let r = n - 1; r >= 0; r--) {
        cols[r] = x % n;
        x = Math.floor(x / n);
      }
      let ok = true;
      for (let a = 0; a < n && ok; a++) {
        for (let b = a + 1; b < n && ok; b++) {
          const ca = cols[a] ?? 0;
          const cb = cols[b] ?? 0;
          if (ca === cb || Math.abs(ca - cb) === b - a) ok = false;
        }
      }
      if (ok) found.push(boardRows(cols, n));
    }
    return found;
  },
  format(o) {
    const sorted = [...o].sort((x, y) => {
      const a = queenKey(x);
      const b = queenKey(y);
      for (let k = 0; k < a.length && k < b.length; k++) if (a[k] !== b[k]) return (a[k] ?? 0) - (b[k] ?? 0);
      return a.length - b.length;
    });
    return sorted.length === 0 ? 'No safe board: an empty list.' : `${S(sorted.length)} board(s): ${sorted.map((b) => `[${b.join(', ')}]`).join(' ')}`;
  },
  teaching: {
    statement: 'Place n queens on an n × n chessboard so that no two attack each other: no two may share a row, a column or a diagonal. List every such board. Write each board as n text rows, with Q for a queen and a dot for an empty square, and list the boards ordered by the queen\'s column in the first row, then the second row, and so on.',
    inputFormat: 'n: the board size, a whole number.',
    outputFormat: 'A list of boards, each a list of n strings such as ".Q..". An empty list when no board exists.',
    intuition: 'Each row needs exactly one queen, so fill the rows one at a time. Before placing a queen, check that its column and both diagonals are free; if no column of a row is free, back up and move the previous queen.',
    bruteForce: 'Try every way to give the n rows different columns (n! arrangements) and check all pairs of queens for a shared diagonal only once the board is full. Correct, but most arrangements fail on their first two queens.',
    optimal: 'Backtracking row by row with three sets: used columns, used row − c diagonals and used row + c diagonals. A cell is tried only if all three are free, so every partial board is already safe.',
    edgeCases: ['n = 1: one board, ["Q"].', 'n = 2 and n = 3: no safe board exists, so the answer is an empty list.', 'n = 4: exactly two boards, mirror images of each other.'],
    mistakes: ['Using one diagonal set for both directions: row − c and row + c describe different lines.', 'Forgetting to remove the queen\'s marks after the recursive call, so later branches see attacks that are gone.', 'Pushing cols itself instead of building fresh strings, so every recorded board changes as the search goes on.'],
    hints: ['How many queens can one row hold? What does that suggest about the order of filling?', 'Which number is the same for every cell on one "\\" diagonal? On one "/" diagonal?', 'When a row has no safe column, what must change?'],
    interview: 'Explain the row-by-row choice, then the three O(1) checks with row − c and row + c. Mention that the answer count grows fast (92 boards for n = 8) and that a bit mask version of the sets is a common follow-up.',
  },
  examples: [
    { name: 'n = 4', raw: { n: '4' }, why: 'The smallest board with answers: two boards, and plenty of attacked cells to skip.' },
    { name: 'n = 1', raw: { n: '1' }, why: 'The smallest input: one queen on one square.' },
    { name: 'n = 3', raw: { n: '3' }, why: 'Every branch dies early, so the answer is an empty list.' },
  ],
  generate(rand) {
    return { n: S(rand() < 0.2 ? 5 : randInt(rand, 1, 4)) };
  },
};

// ───────────────────────────── 186. Rat in a Maze ─────────────────────────────

interface RM {
  readonly grid: number[][];
}

/** The maze: walls muted, the path so far lit, the current cell marked. */
function ratPic(grid: ReadonlyArray<ReadonlyArray<number>>, path: ReadonlyArray<Cell>, cur: Cell | null, bad = false): Viz {
  const on = new Set(path.map(([r, c]) => `${S(r)},${S(c)}`));
  const n = grid.length;
  const inside = cur !== null && cur[0] >= 0 && cur[0] < n && cur[1] >= 0 && cur[1] < n;
  const tones = grid.map((row, r) =>
    row.map((v, c): Tone => {
      if (bad && cur !== null && inside && cur[0] === r && cur[1] === c) return 'off';
      if (on.has(`${S(r)},${S(c)}`)) return 'on';
      if (r === n - 1 && c === n - 1 && v === 1) return 'done';
      return v === 0 ? 'muted' : 'plain';
    }),
  );
  return gridViz(
    grid.map((row) => row.map(S)),
    { tones, current: inside ? cur : null, deps: [...path], depsLabel: 'cells on the current path' },
  );
}

const ratBrute: Approach<RM, string[]> = {
  key: 'brute',
  name: 'Step every way first, check the cell after stepping, sort at the end',
  idea: 'From each cell step up, right, down and left without looking, and let the next call find out whether it landed off the maze, on a wall or on its own path. Every dead step costs a whole call, and because the moves are tried in no particular order the paths must be sorted at the end.',
  listing: `function solve({ grid }) {
  const n = grid.length, out = [];
  const seen = grid.map((row) => row.map(() => false));
  function go(r, c, path) {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    if (grid[r][c] === 0 || seen[r][c]) return;
    if (r === n - 1 && c === n - 1) {
      out.push(path);
      return;
    }
    seen[r][c] = true;
    go(r - 1, c, path + 'U');
    go(r, c + 1, path + 'R');
    go(r + 1, c, path + 'D');
    go(r, c - 1, path + 'L');
    seen[r][c] = false;
  }
  go(0, 0, '');
  out.sort();
  return out;
}`,
  syntaxLines: [10, 17, 21],
  notes: [
    N(1, 'Declares solve, which lists every route of the rat from the top-left to the bottom-right cell.', 'The playground and the tests call solve with the parsed grid of 0s and 1s.', 'The input object is destructured so the grid can be used by name.', 'A nested walker does the work; solve sets up state, starts it and sorts.', 'A first, obviously-correct answer before tidying the search.'),
    N(2, 'Reads the maze size and creates the list of routes.', 'Every step is checked against the edges, and every finished route is collected.', 'The maze is n × n, so grid.length is both height and width.', 'Passing n into every call would work but adds a parameter.', 'Any grid search that collects whole routes.'),
    N(3, 'Creates a grid of flags saying which cells the current route already uses.', 'A route may not visit a cell twice, or it could loop for ever.', 'map over each row makes a fresh array of false values of the same shape.', 'Setting grid cells to 0 while on the path would also work, but changes the input.', 'Self-avoiding walks: mazes, word grids, tours.'),
    N(4, 'Defines the walker: the rat has just stepped onto (r, c) along `path`.', 'Each call handles exactly one step of the route.', 'path is the string of move letters taken to get here.', 'Checking the step before calling saves a call; this version checks after, on purpose.', 'Recursive route search on a grid.'),
    N(5, 'Gives up if the step left the maze.', 'A step off the edge does not lead anywhere.', 'The four comparisons cover every side of the grid.', 'Checking before the call would avoid the call altogether; that is the optimal idea.', 'Guarding a grid recursion at its entry.'),
    N(6, 'Gives up on a wall or a cell already on this route.', 'The rat may only stand on 1s and may not revisit a cell.', 'Reading grid first is safe because line 5 already confirmed the cell is inside.', 'Merging this with line 5 into one long test works too, but is harder to read.', 'Rejecting an invalid state after moving into it.'),
    N(7, 'Checks whether the rat reached the bottom-right cell.', 'Reaching it completes one route.', 'n − 1 is the last row and the last column.', 'Testing before the wall check would accept a blocked destination.', 'The goal test of a route search.'),
    N(8, 'Records the finished route.', 'path is a string, so it can be stored as it is.', 'push appends it to out; strings never change afterwards.', 'Nothing to copy, unlike a route kept as a shared array.', 'Collecting the results of an exhaustive search.'),
    N(9, 'Stops at the destination.', 'A route ends the moment it arrives; going on would make a longer, different route.', 'Control goes back to the caller, which tries its next direction.', 'An else around the rest of the body would nest it more deeply.', 'Ending a branch of a recursion.'),
    N(11, 'Marks this cell as part of the current route.', 'The steps below must not come back here.', 'The flag is cleared on line 16 when this cell is left.', 'Copying the flags into every call avoids the undo at a copy per call.', 'The "choose" step of backtracking.'),
    N(12, 'Steps up, adding U to the route.', 'Every direction must be tried to find every route.', 'The next call checks whether this step was allowed.', 'Calling blindly costs a call for every wall and edge.', 'The "explore" step, one direction at a time.'),
    N(13, 'Steps right, adding R to the route.', 'Every direction must be tried to find every route.', 'The next call checks whether this step was allowed.', 'The order U, R, D, L is not alphabetical, so results need sorting later.', 'The "explore" step, one direction at a time.'),
    N(14, 'Steps down, adding D to the route.', 'Every direction must be tried to find every route.', 'The next call checks whether this step was allowed.', 'A direction table in a loop is shorter; four lines show each move plainly.', 'The "explore" step, one direction at a time.'),
    N(15, 'Steps left, adding L to the route.', 'Every direction must be tried to find every route.', 'The next call checks whether this step was allowed.', 'Left is tried last here; any order finds the same set of routes.', 'The "explore" step, one direction at a time.'),
    N(16, 'Unmarks this cell before leaving it.', 'Other routes, explored later, may pass through it.', 'It clears exactly the flag line 11 set.', 'Leaving it marked would wrongly block those other routes.', 'The "unchoose" step of backtracking.'),
    N(18, 'Starts the rat at the top-left cell with an empty route.', 'Every route begins at (0, 0); a wall there is caught by line 6.', 'One top-level call explores every route.', 'Checking the start cell here first would save one call.', 'Kicking off a recursive search.'),
    N(19, 'Sorts the routes alphabetically.', 'They were found in U, R, D, L order, which is not the order the answer is wanted in.', 'Default string sort compares letter by letter, which is the required order.', 'Trying the moves in alphabetical order makes this sort unnecessary.', 'Putting enumerated results into a required order.'),
    N(20, 'Returns the routes.', 'Every route has been found and sorted.', 'A plain return of the list, possibly empty.', 'Nothing is left to compute.', 'The end of an enumerate-then-sort solution.'),
  ],
  complexity: { time: 'O(4^(n²))', space: 'O(n²)', reason: 'Each cell on a route tries four steps and each step costs a call, so the number of calls grows exponentially with the number of open cells; sorting adds O(k log k) string comparisons for k routes. The flags take n² cells and the recursion is up to n² deep.' },
  run({ grid }, t) {
    const n = grid.length;
    const out: string[] = [];
    const path: Cell[] = [];
    t.emit('init', 2, `The maze is ${S(n)} × ${S(n)}; no routes found yet.`, ratPic(grid, path, null), [['n', n]]);
    const seen = grid.map((row) => row.map(() => false));
    t.emit('seen', 3, 'No cell is on the route yet.', ratPic(grid, path, null), [['n', n]]);
    const go = (r: number, c: number, p: string): void => {
      const vars = [['r', r], ['c', c], ['path', p]] as const;
      if (r < 0 || r >= n || c < 0 || c >= n) {
        t.emit('edge', 5, `go(${S(r)}, ${S(c)}, "${p}"): that step left the maze. Return.`, ratPic(grid, path, null), vars);
        return;
      }
      if (grid[r]?.[c] === 0 || seen[r]?.[c] === true) {
        t.emit('wall', 6, grid[r]?.[c] === 0 ? `go(${S(r)}, ${S(c)}, "${p}"): (${S(r)},${S(c)}) is a wall. Return.` : `go(${S(r)}, ${S(c)}, "${p}"): (${S(r)},${S(c)}) is already on this route. Return.`, ratPic(grid, path, [r, c], true), vars);
        return;
      }
      t.emit('call', 4, `go(${S(r)}, ${S(c)}, "${p}"): the rat stands on an open cell.`, ratPic(grid, path, [r, c]), vars);
      if (r === n - 1 && c === n - 1) {
        path.push([r, c]);
        t.emit('goal', 7, `(${S(r)},${S(c)}) is the bottom-right cell: the route "${p}" is complete.`, ratPic(grid, path, [r, c]), vars);
        out.push(p);
        t.emit('record', 8, `Record "${p}". ${S(out.length)} route(s) so far.`, ratPic(grid, path, [r, c]), [...vars, ['out', [...out]]]);
        path.pop();
        t.emit('return', 9, 'The route ends here: return to try other directions.', ratPic(grid, path, null), vars);
        return;
      }
      const row = seen[r];
      if (row !== undefined) row[c] = true;
      path.push([r, c]);
      t.emit('mark', 11, `Mark (${S(r)},${S(c)}) as on the route.`, ratPic(grid, path, [r, c]), vars);
      const steps: ReadonlyArray<readonly [number, number, string, number]> = [
        [-1, 0, 'U', 12],
        [0, 1, 'R', 13],
        [1, 0, 'D', 14],
        [0, -1, 'L', 15],
      ];
      for (const [dr, dc, ch, line] of steps) {
        t.emit('step', line, `From (${S(r)},${S(c)}) step ${ch} to (${S(r + dr)},${S(c + dc)}) without checking first.`, ratPic(grid, path, [r, c]), vars);
        go(r + dr, c + dc, p + ch);
      }
      if (row !== undefined) row[c] = false;
      path.pop();
      t.emit('unmark', 16, `All four steps from (${S(r)},${S(c)}) tried: unmark it and go back.`, ratPic(grid, path, null), vars);
    };
    t.emit('start', 18, 'Start the rat at (0,0) with an empty route.', ratPic(grid, path, [0, 0]), []);
    go(0, 0, '');
    out.sort();
    t.emit('sort', 19, `Sort the ${S(out.length)} route(s) alphabetically: ${out.length === 0 ? 'nothing to sort' : out.join(', ')}.`, ratPic(grid, path, null), [['out', [...out]]]);
    t.emit('return', 20, out.length === 0 ? 'The rat cannot reach the bottom-right cell: return an empty list.' : `Return the ${S(out.length)} route(s).`, ratPic(grid, path, null), [['out', [...out]]]);
    return out;
  },
};

export const ratInMaze: AlgorithmDef<RM, string[]> = {
  id: 'rat-in-maze',
  title: 'Rat in a Maze',
  source: credit(240, 'Rat in a Maze', 186, 'rat-in-a-maze'),
  family: 'recursion',
  catalogueIds: ['t0240'],
  fields: [{ name: 'grid', label: 'Maze', hint: '2 to 4 rows of 0s and 1s, one row per line, as many columns as rows. 1 is open, 0 is a wall. A maze may have at most 10 open cells.', multiline: true }],
  limits: 'A square maze from 2 × 2 to 4 × 4; at most 10 open cells. (The original allows up to 5 × 5 with no limit on open cells; an open 4 × 4 maze already has over a thousand partial routes, too many to trace.)',
  parse(raw) {
    const g = (() => {
      const lines = (raw['grid'] ?? '').split('\n').map((l) => l.replace(/[\s,]+/g, '')).filter((l) => l.length > 0);
      if (lines.length < 2) return err('grid', 'Enter at least 2 rows of 0s and 1s, one row per line.');
      if (lines.length > 4) return err('grid', `${S(lines.length)} rows is over the limit of 4.`);
      for (const [i, l] of lines.entries()) {
        if (!/^[01]+$/.test(l)) return err('grid', `Row ${S(i + 1)} may only contain 0 and 1.`);
        if (l.length !== lines.length) return err('grid', `Row ${S(i + 1)} has ${S(l.length)} cells; the maze must be square, ${S(lines.length)} × ${S(lines.length)}.`);
      }
      return { ok: true as const, input: lines.map((l) => [...l].map(Number)) };
    })();
    if (!g.ok) return g;
    const open = g.input.flat().filter((v) => v === 1).length;
    if (open > 10) return err('grid', `${S(open)} open cells is over the limit of 10: close a few more cells with 0.`);
    return { ok: true, input: { grid: g.input } };
  },
  optimalName: 'Backtracking that checks each step before taking it, moves in alphabetical order',
  approaches: [ratBrute],
  listing: `function solve({ grid }) {
  const n = grid.length, out = [];
  const seen = grid.map((row) => row.map(() => false));
  const moves = [[1, 0, 'D'], [0, -1, 'L'], [0, 1, 'R'], [-1, 0, 'U']];
  function go(r, c, path) {
    if (r === n - 1 && c === n - 1) {
      out.push(path);
      return;
    }
    seen[r][c] = true;
    for (const [dr, dc, ch] of moves) {
      const y = r + dr, x = c + dc;
      if (y < 0 || y >= n || x < 0 || x >= n || grid[y][x] === 0 || seen[y][x]) continue;
      go(y, x, path + ch);
    }
    seen[r][c] = false;
  }
  if (grid[0][0] === 1) go(0, 0, '');
  return out;
}`,
  syntaxLines: [9, 15, 17, 20],
  notes: [
    N(1, 'Declares solve, which lists every route of the rat from the top-left to the bottom-right cell.', 'The playground and the tests call solve with the parsed grid of 0s and 1s.', 'The input object is destructured so the grid can be used by name.', 'A nested walker does the searching; solve sets up state and starts it.', 'Route-finding problems that want every route, not just one.'),
    N(2, 'Reads the maze size and creates the list of routes.', 'Every step is checked against the edges, and every finished route is collected.', 'The maze is n × n, so grid.length is both height and width.', 'Passing n into every call would work but adds a parameter.', 'Any grid search that collects whole routes.'),
    N(3, 'Creates a grid of flags saying which cells the current route already uses.', 'A route may not visit a cell twice, or it could loop for ever.', 'map over each row makes a fresh array of false values of the same shape.', 'Setting grid cells to 0 while on the path also works, but changes the input.', 'Self-avoiding walks: mazes, word grids, tours.'),
    N(4, 'Lists the four moves in alphabetical order of their letters: D, L, R, U.', 'Trying moves in this order finds the routes already in sorted order.', 'Each entry is the row change, the column change and the letter to append.', 'Any order finds the same routes, but then they must be sorted afterwards.', 'Generating results directly in the order they are wanted.'),
    N(5, 'Defines the walker: the rat stands on (r, c) having moved along `path`.', 'Every call is on a valid cell, because steps are checked before they are taken.', 'path is the string of move letters taken to get here.', 'Checking inside the call instead costs one call per blocked step.', 'Recursive route search on a grid.'),
    N(6, 'Checks whether the rat reached the bottom-right cell.', 'Reaching it completes one route.', 'n − 1 is the last row and the last column.', 'The destination is never entered unless it is open, so no wall test is needed here.', 'The goal test of a route search.'),
    N(7, 'Records the finished route.', 'path is a string, so it can be stored as it is.', 'push appends it to out; strings never change afterwards.', 'Nothing to copy, unlike a route kept as a shared array.', 'Collecting the results of a search.'),
    N(8, 'Stops at the destination.', 'A route ends the moment it arrives; no route passes through it.', 'Control goes back to the caller, which tries its next move.', 'An else around the rest of the body would nest it more deeply.', 'Ending a branch of a recursion.'),
    N(10, 'Marks this cell as part of the current route.', 'The moves below must not come back here.', 'The flag is cleared on line 16 when this cell is left.', 'Copying the flags into every call avoids the undo at a copy per call.', 'The "choose" step of backtracking.'),
    N(11, 'Tries each move, in alphabetical order.', 'Every direction may lead to a different route.', 'Destructuring gives the row step, column step and letter.', 'Four separate lines would read the same but repeat the check four times.', 'Looping over a direction table on a grid.'),
    N(12, 'Works out the cell this move would land on.', 'The landing cell is what must be checked.', 'Adds the move\'s row and column change to the current cell.', 'Computing inside the call is the brute-force version.', 'Neighbour arithmetic on a grid.'),
    N(13, 'Skips a move that leaves the maze, hits a wall or revisits the route.', 'Such a move can never be part of a route, so no call is spent on it.', 'Bounds are tested first, so grid[y][x] is never read outside the maze.', 'The brute force made the call and rejected it inside, costing a call per bad move.', 'Pruning a search before exploring a branch.'),
    N(14, 'Moves to the neighbour, appending the move letter to the route.', 'From there the rest of the route is searched.', 'path + ch makes a new string; this call\'s path is unchanged.', 'Using one shared array of letters needs a push and pop around the call.', 'The "explore" step of backtracking.'),
    N(16, 'Unmarks this cell before leaving it.', 'Other routes, explored later, may pass through it.', 'It clears exactly the flag line 10 set.', 'Leaving it marked would wrongly block those other routes.', 'The "unchoose" step of backtracking.'),
    N(18, 'Starts at the top-left cell, but only if it is open.', 'A rat on a wall cannot move, so there is no route at all.', 'The start is checked here because go assumes it stands on an open cell.', 'Checking inside go is the brute-force style.', 'Validating the start state before a search.'),
    N(19, 'Returns the routes.', 'They are already sorted, because moves were tried in alphabetical order.', 'A plain return of the list, possibly empty.', 'No sort is needed, unlike in the brute force.', 'The end of a backtracking enumeration.'),
  ],
  complexity: { time: 'O(4^(n²))', space: 'O(n²)', reason: 'In the worst case the search follows every self-avoiding route, which grows exponentially with the n² cells, but each blocked move costs only a test, not a call. The flags take n² cells and the recursion is up to n² deep.' },
  run({ grid }, t) {
    const n = grid.length;
    const out: string[] = [];
    const path: Cell[] = [];
    t.emit('init', 2, `The maze is ${S(n)} × ${S(n)}; no routes found yet.`, ratPic(grid, path, null), [['n', n]]);
    const seen = grid.map((row) => row.map(() => false));
    t.emit('seen', 3, 'No cell is on the route yet.', ratPic(grid, path, null), [['n', n]]);
    const moves: ReadonlyArray<readonly [number, number, string]> = [
      [1, 0, 'D'],
      [0, -1, 'L'],
      [0, 1, 'R'],
      [-1, 0, 'U'],
    ];
    t.emit('moves', 4, 'Moves are tried in the order D, L, R, U, so routes come out alphabetically.', ratPic(grid, path, null), []);
    const go = (r: number, c: number, p: string): void => {
      const vars = [['r', r], ['c', c], ['path', p]] as const;
      t.emit('call', 5, `go(${S(r)}, ${S(c)}, "${p}"): the rat stands on (${S(r)},${S(c)}).`, ratPic(grid, path, [r, c]), vars);
      if (r === n - 1 && c === n - 1) {
        path.push([r, c]);
        t.emit('goal', 6, `(${S(r)},${S(c)}) is the bottom-right cell: the route "${p}" is complete.`, ratPic(grid, path, [r, c]), vars);
        out.push(p);
        t.emit('record', 7, `Record "${p}". ${S(out.length)} route(s) so far.`, ratPic(grid, path, [r, c]), [...vars, ['out', [...out]]]);
        path.pop();
        t.emit('return', 8, 'The route ends here: return to try other moves.', ratPic(grid, path, null), vars);
        return;
      }
      const row = seen[r];
      if (row !== undefined) row[c] = true;
      path.push([r, c]);
      t.emit('mark', 10, `Mark (${S(r)},${S(c)}) as on the route.`, ratPic(grid, path, [r, c]), vars);
      for (const [dr, dc, ch] of moves) {
        const y = r + dr;
        const x = c + dc;
        t.emit('move', 11, `Try move ${ch}.`, ratPic(grid, path, [r, c]), [...vars, ['ch', ch]]);
        t.emit('land', 12, `Move ${ch} would land on (${S(y)},${S(x)}).`, ratPic(grid, path, [y, x]), [...vars, ['y', y], ['x', x]]);
        if (y < 0 || y >= n || x < 0 || x >= n || grid[y]?.[x] === 0 || seen[y]?.[x] === true) {
          const why = y < 0 || y >= n || x < 0 || x >= n ? 'is outside the maze' : grid[y]?.[x] === 0 ? 'is a wall' : 'is already on the route';
          t.emit('skip', 13, `(${S(y)},${S(x)}) ${why}: skip move ${ch} without a call.`, ratPic(grid, path, [y, x], true), [...vars, ['y', y], ['x', x]]);
          continue;
        }
        t.emit('go', 14, `(${S(y)},${S(x)}) is open and new: move ${ch}, the route becomes "${p + ch}".`, ratPic(grid, path, [y, x]), [...vars, ['y', y], ['x', x]]);
        go(y, x, p + ch);
      }
      if (row !== undefined) row[c] = false;
      path.pop();
      t.emit('unmark', 16, `All moves from (${S(r)},${S(c)}) tried: unmark it and go back.`, ratPic(grid, path, null), vars);
    };
    if (grid[0]?.[0] === 1) {
      t.emit('start', 18, 'The start cell (0,0) is open: begin there with an empty route.', ratPic(grid, path, [0, 0]), []);
      go(0, 0, '');
    } else {
      t.emit('blocked', 18, 'The start cell (0,0) is a wall: the rat cannot move at all.', ratPic(grid, path, [0, 0], true), []);
    }
    t.emit('return', 19, out.length === 0 ? 'The rat cannot reach the bottom-right cell: return an empty list.' : `Return the ${S(out.length)} route(s), already in alphabetical order.`, ratPic(grid, path, null), [['out', [...out]]]);
    return out;
  },
  oracle({ grid }) {
    // Explicit stack of (cell, route letters, visited cells as a bit mask); sort at the end.
    const n = grid.length;
    const found: string[] = [];
    if (grid[0]?.[0] !== 1) return found;
    const stack: Array<[number, number, string, number]> = [[0, 0, '', 1]];
    const step: Record<string, readonly [number, number]> = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };
    while (stack.length > 0) {
      const top = stack.pop();
      if (top === undefined) break;
      const [r, c, p, mask] = top;
      if (r === n - 1 && c === n - 1) {
        found.push(p);
        continue;
      }
      for (const [ch, [dr, dc]] of Object.entries(step)) {
        const y = r + dr;
        const x = c + dc;
        const bit = 1 << (y * n + x);
        if (y >= 0 && y < n && x >= 0 && x < n && grid[y]?.[x] === 1 && (mask & bit) === 0) stack.push([y, x, p + ch, mask | bit]);
      }
    }
    return found.sort();
  },
  format: (o) => (o.length === 0 ? 'No route: an empty list.' : `${S(o.length)} route(s): ${o.join(', ')}`),
  teaching: {
    statement: 'A rat stands on the top-left cell of a square maze and wants to reach the bottom-right cell. Cells marked 1 are open and cells marked 0 are walls. In one move the rat goes up (U), down (D), left (L) or right (R) to an open cell, and it may not visit any cell twice on one route. List every route as a string of move letters, in alphabetical order.',
    inputFormat: 'grid: an n × n square of 0s and 1s, one row per line.',
    outputFormat: 'Every route from (0,0) to (n−1,n−1) as a string of U/D/L/R, sorted alphabetically; an empty list if there is none (including when the start or the end is a wall).',
    intuition: 'Stand on a cell, mark it, and try each move to an open, unvisited neighbour; when the rat reaches the bottom-right cell, record the letters. Unmark the cell on the way back so other routes can use it. Trying the moves as D, L, R, U makes the routes come out in alphabetical order.',
    bruteForce: 'Step in all four directions without looking and let the next call reject a step off the maze, onto a wall or onto the route, then sort all routes at the end. Correct, but every bad step costs a whole call.',
    optimal: 'Backtracking that checks each step before taking it and tries moves in the alphabetical order D, L, R, U, so no call is wasted and no final sort is needed. Worst case still exponential, as the number of routes itself can be.',
    edgeCases: ['The start cell is a wall: no route at all, an empty list.', 'The bottom-right cell is a wall: an empty list, even if everything else is open.', 'A 2 × 2 maze with all four cells open: exactly two routes, "DR" and "RD".'],
    mistakes: ['Forgetting to unmark the cell when backtracking, which hides routes that share cells.', 'Reading grid[y][x] before checking y and x are inside the maze.', 'Forgetting that the start cell itself might be a wall.'],
    hints: ['What does the rat need to remember so that it never walks in a circle?', 'When should a cell be unmarked, and why?', 'In which order should the four moves be tried so that the routes are already sorted?'],
    interview: 'Describe the mark, explore, unmark pattern and why the visited flags must be undone. Point out that trying D, L, R, U in that order gives sorted output for free, and that the worst case is exponential because the answer itself can be.',
  },
  examples: [
    { name: 'Two routes', raw: { grid: '1100\n1100\n0110\n0011' }, why: 'Two routes that differ only in how they reach the second row, plus walls and edges to skip.' },
    { name: 'No way through', raw: { grid: '10\n10' }, why: 'The bottom-right cell is a wall, so the answer is an empty list.' },
    { name: 'Start is a wall', raw: { grid: '011\n111\n111' }, why: 'The rat cannot move at all: an empty list straight away.' },
    { name: 'Open 2 × 2', raw: { grid: '11\n11' }, why: 'The smallest open maze: "DR" and "RD", and the route must not go back over itself.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 4);
    const g = Array.from({ length: n }, () => Array.from({ length: n }, () => (rand() < 0.7 ? 1 : 0)));
    const first = g[0];
    const last = g[n - 1];
    if (first !== undefined && rand() < 0.9) first[0] = 1;
    if (last !== undefined && rand() < 0.9) last[n - 1] = 1;
    let open = g.flat().filter((v) => v === 1).length;
    while (open > 10) {
      const r = randInt(rand, 0, n - 1);
      const c = randInt(rand, 0, n - 1);
      const row = g[r];
      if (row === undefined || row[c] === 0 || (r === 0 && c === 0) || (r === n - 1 && c === n - 1)) continue;
      row[c] = 0;
      open -= 1;
    }
    return { grid: g.map((row) => row.join('')).join('\n') };
  },
};

// ───────────────────────────── 187. M Coloring Problem ─────────────────────────────

interface MC {
  readonly n: number;
  readonly m: number;
  readonly edges: number[][];
}

const neighbours = (n: number, edges: ReadonlyArray<ReadonlyArray<number>>): number[][] => {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    if (u === undefined || v === undefined) continue;
    adj[u]?.push(v);
    adj[v]?.push(u);
  }
  return adj;
};

/** Row 0: each vertex's colour ('' while uncoloured). Row 1: its neighbours. */
function colorPic(n: number, adj: ReadonlyArray<ReadonlyArray<number>>, color: ReadonlyArray<number>, cur: number | null, bad: ReadonlyArray<number> = []): Viz {
  const cells = [
    Array.from({ length: n }, (_, v) => ((color[v] ?? -1) < 0 ? '' : S(color[v]))),
    Array.from({ length: n }, (_, v) => (adj[v] ?? []).join(',') || '—'),
  ];
  const tones = [
    Array.from({ length: n }, (_, v): Tone => (bad.includes(v) ? 'off' : (color[v] ?? -1) >= 0 ? 'done' : 'plain')),
    Array.from({ length: n }, (): Tone => 'muted'),
  ];
  return gridViz(cells, {
    rowLabels: ['colour', 'neighbours'],
    colLabels: Array.from({ length: n }, (_, v) => `v${S(v)}`),
    tones,
    current: cur === null || cur >= n ? null : [0, cur],
    deps: cur === null ? [] : (adj[cur] ?? []).map((w) => [0, w] as const),
    depsLabel: 'neighbours of the current vertex',
  });
}

const mcBrute: Approach<MC, boolean> = {
  key: 'brute',
  name: 'Try every colouring, check all edges at the end',
  idea: 'Read each number from 0 to mⁿ − 1 in base m as a full colouring of the n vertices, and accept the first one in which no edge joins two vertices of the same colour. All mⁿ colourings may be built, even when the very first two vertices already clash.',
  listing: `function solve({ n, m, edges }) {
  for (let code = 0; code < m ** n; code++) {
    const color = Array.from({ length: n }, (_, v) => Math.floor(code / m ** v) % m);
    if (edges.every(([u, v]) => color[u] !== color[v])) return true;
  }
  return false;
}`,
  syntaxLines: [5, 7],
  notes: [
    N(1, 'Declares solve, which says whether the graph can be coloured with at most m colours.', 'The playground and the tests call solve with the vertex count, colour count and edge list.', 'The input object is destructured so the three fields can be used by name.', 'A single counting loop is the simplest exhaustive search.', 'A first, obviously-correct answer before writing a pruned search.'),
    N(2, 'Counts code from 0 to mⁿ − 1, one number per possible colouring.', 'Each of the n vertices takes one of m colours, so there are mⁿ colourings.', 'The digits of code in base m are the colours of the vertices.', 'Nested loops would need n levels; one counter covers any n.', 'Enumerating every assignment of a small number of choices.'),
    N(3, 'Turns code into a colour for every vertex.', 'The colouring must be spelled out before its edges can be checked.', 'Vertex v takes the v-th base-m digit: divide by m^v and keep the remainder.', 'An odometer array that adds one with carry avoids the division, with more lines.', 'Decoding a counter into a tuple of digits.'),
    N(4, 'Returns true as soon as a colouring has no edge with equal colours at both ends.', 'One valid colouring is enough to answer yes.', 'every stops at the first clashing edge; if none clash the colouring is valid.', 'Checking edges while assigning colours is the optimal idea, held back here.', 'Validating a complete candidate against all constraints.'),
    N(6, 'Reports that no colouring works.', 'Every one of the mⁿ colourings had a clash.', 'Reached only after the loop finishes without returning.', 'Nothing simpler: false is the only remaining answer.', 'The fallback answer of an exhaustive search.'),
  ],
  complexity: { time: 'O(mⁿ · (n + E))', space: 'O(n)', reason: 'Up to mⁿ colourings are built, each costing n to decode and up to E edge checks. Only one colouring of n vertices is held at a time.' },
  run({ n, m, edges }, t) {
    const adj = neighbours(n, edges);
    const none: number[] = new Array<number>(n).fill(-1);
    for (let code = 0; code < m ** n; code++) {
      t.emit('code', 2, `code = ${S(code)} of ${S(m ** n)} possible colourings.`, colorPic(n, adj, none, null), [['code', code]]);
      const color = Array.from({ length: n }, (_, v) => Math.floor(code / m ** v) % m);
      t.emit('decode', 3, `In base ${S(m)}, code ${S(code)} colours the vertices [${color.join(', ')}].`, colorPic(n, adj, color, null), [['code', code], ['color', color]]);
      const clash = edges.find(([u, v]) => u !== undefined && v !== undefined && color[u] === color[v]);
      if (clash === undefined) {
        t.emit('valid', 4, `No edge has the same colour at both ends: return true.`, colorPic(n, adj, color, null), [['color', color]]);
        return true;
      }
      t.emit('clash', 4, `Edge ${S(clash[0])}–${S(clash[1])} has colour ${S(color[clash[0] ?? 0])} at both ends: this colouring fails.`, colorPic(n, adj, color, null, clash), [['color', color]]);
    }
    t.emit('none', 6, `All ${S(m ** n)} colourings had a clash: return false.`, colorPic(n, adj, none, null), []);
    return false;
  },
};

export const mColoring: AlgorithmDef<MC, boolean> = {
  id: 'm-coloring',
  title: 'M Coloring Problem',
  source: credit(184, 'M Coloring Problem', 187, 'm-coloring-problem'),
  family: 'recursion',
  catalogueIds: ['t0184'],
  fields: [
    { name: 'n', label: 'Vertices n', hint: 'A whole number from 1 to 5. Vertices are numbered 0 to n − 1.' },
    { name: 'm', label: 'Colours m', hint: 'A whole number from 1 to 3, and at most n.' },
    { name: 'edges', label: 'Edges', hint: 'One edge per line as "u v", up to 10 lines. Undirected; no vertex joined to itself.', multiline: true },
  ],
  limits: 'n from 1 to 5; m from 1 to 3 (and m ≤ n); up to 10 edges. (The original allows 20 vertices; the brute force tries mⁿ colourings, so n and m are kept small.)',
  parse(raw) {
    const n = intValue(raw['n'], 'n', 1, 5);
    if (!n.ok) return n;
    const m = intValue(raw['m'], 'm', 1, Math.min(3, n.input));
    if (!m.ok) return m;
    const e = edgeList(raw['edges'], 'edges', n.input, { weighted: false, maxEdges: 10, maxW: 1 });
    if (!e.ok) return e;
    const loop = e.input.find(({ u, v }) => u === v);
    if (loop !== undefined) return err('edges', `The edge ${S(loop.u)} ${S(loop.v)} joins a vertex to itself; no colouring could ever allow it.`);
    return { ok: true, input: { n: n.input, m: m.input, edges: e.input.map(({ u, v }) => [u, v]) } };
  },
  optimalName: 'Colour vertex by vertex, skipping colours a neighbour already has',
  approaches: [mcBrute],
  listing: `function solve({ n, m, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
  const color = new Array(n).fill(-1);
  function paint(v) {
    if (v === n) return true;
    for (let c = 0; c < m; c++) {
      if (adj[v].some((w) => color[w] === c)) continue;
      color[v] = c;
      if (paint(v + 1)) return true;
      color[v] = -1;
    }
    return false;
  }
  return paint(0);
}`,
  syntaxLines: [12, 14, 16],
  notes: [
    N(1, 'Declares solve, which says whether the graph can be coloured with at most m colours.', 'The playground and the tests call solve with the vertex count, colour count and edge list.', 'The input object is destructured so the three fields can be used by name.', 'A nested recursive helper colours the vertices; solve builds the graph first.', 'Constraint problems on graphs: colouring, scheduling, register allocation.'),
    N(2, 'Creates an empty neighbour list for every vertex.', 'Checking a colour needs the neighbours of one vertex, fast.', 'Array.from with a function makes n separate empty arrays.', 'new Array(n).fill([]) would share one array between all vertices, a classic bug.', 'Turning an edge list into an adjacency list.'),
    N(3, 'Records each edge in both endpoints\' lists.', 'The graph is undirected, so u is a neighbour of v and v of u.', 'Two pushes per edge.', 'An n × n matrix works too and costs n² space.', 'Building an undirected adjacency list.'),
    N(4, 'Marks every vertex as not coloured yet, with −1.', 'A neighbour with no colour must never count as a clash.', 'Colours are 0 to m − 1, so −1 can never equal a real colour.', 'null would work as well; −1 keeps the array all numbers.', 'A sentinel for "not assigned yet".'),
    N(5, 'Defines the step: choose a colour for vertex v, given colours for 0 to v − 1.', 'Vertices are coloured in order, so every earlier vertex already has its colour.', 'v counts the vertices already coloured.', 'Colouring the most-connected vertex first is a known speed-up, not needed here.', 'Assign-one-variable-per-level backtracking.'),
    N(6, 'Succeeds once every vertex has a colour.', 'Every colour was checked against the neighbours when chosen, so the colouring is valid.', 'v equal to n means vertices 0 to n − 1 are coloured.', 'No final edge check is needed, unlike the brute force.', 'The base case of a validated-as-you-go search.'),
    N(7, 'Tries each colour for vertex v.', 'Any of the m colours might work.', 'c runs from 0 to m − 1.', 'Trying colours in another order finds the same yes/no answer.', 'Enumerating choices for one variable.'),
    N(8, 'Skips a colour that a neighbour already has.', 'Using it would break an edge now, so nothing below can succeed.', 'some scans v\'s neighbours; uncoloured ones hold −1 and never match.', 'The brute force found such clashes only after colouring everything.', 'Pruning as soon as a constraint fails.'),
    N(9, 'Gives vertex v colour c.', 'This is the choice being explored.', 'The colour is written into the shared array.', 'Passing a copied array down avoids the undo at a copy per call.', 'The "choose" step of backtracking.'),
    N(10, 'Colours the remaining vertices and stops at once if that worked.', 'One full colouring is all the question needs.', 'The true result is passed straight up through every level.', 'Collecting every colouring would answer a different question (how many).', 'The "explore" step with an early exit.'),
    N(11, 'Removes the colour again.', 'The next colour for v, and other branches, must see v as uncoloured.', 'Resets to −1, the "no colour" sentinel.', 'Forgetting this makes later neighbour checks see a colour that is gone.', 'The "unchoose" step of backtracking.'),
    N(13, 'Reports that no colour for v leads to a full colouring.', 'Every colour clashed or led to a dead end, so the caller must change its own choice.', 'Control returns to the previous vertex, which tries its next colour.', 'Nothing simpler: false sends the search back one level.', 'Backtracking out of a dead end.'),
    N(15, 'Starts colouring at vertex 0 and returns the answer.', 'Nothing is coloured yet.', 'paint(0) returns true or false for the whole graph.', 'Starting from a different vertex works equally well.', 'Kicking off a recursive search.'),
  ],
  complexity: { time: 'O(mⁿ · n)', space: 'O(n + E)', reason: 'In the worst case all mⁿ partial colourings are tried with a neighbour check each, but a clash cuts its whole subtree at once. The adjacency list holds 2E entries and the recursion is n deep.' },
  run({ n, m, edges }, t) {
    const adj: number[][] = Array.from({ length: n }, () => []);
    const color: number[] = new Array<number>(n).fill(-1);
    t.emit('adj', 2, `Make an empty neighbour list for each of the ${S(n)} vertices.`, colorPic(n, adj, color, null), [['n', n], ['m', m]]);
    for (const [u, v] of edges) {
      if (u === undefined || v === undefined) continue;
      adj[u]?.push(v);
      adj[v]?.push(u);
    }
    t.emit('edges', 3, edges.length === 0 ? 'There are no edges, so no vertex has a neighbour.' : `Record the ${S(edges.length)} edge(s) in both endpoints' lists.`, colorPic(n, adj, color, null), [['edges', edges.length]]);
    t.emit('color', 4, 'No vertex has a colour yet (−1 everywhere).', colorPic(n, adj, color, null), [['color', [...color]]]);
    const paint = (v: number): boolean => {
      t.emit('call', 5, `paint(${S(v)}): vertices 0 to ${S(v - 1)} are coloured [${color.slice(0, v).join(', ')}].`, colorPic(n, adj, color, v), [['v', v], ['color', [...color]]]);
      if (v === n) {
        t.emit('done', 6, `All ${S(n)} vertices are coloured with no clash: return true.`, colorPic(n, adj, color, null), [['v', v], ['color', [...color]]]);
        return true;
      }
      for (let c = 0; c < m; c++) {
        t.emit('try', 7, `Try colour ${S(c)} for vertex ${S(v)}.`, colorPic(n, adj, color, v), [['v', v], ['c', c]]);
        const nb = (adj[v] ?? []).filter((w) => color[w] === c);
        if (nb.length > 0) {
          t.emit('skip', 8, `Neighbour ${nb.map(S).join(', ')} already has colour ${S(c)}: skip it.`, colorPic(n, adj, color, v, nb), [['v', v], ['c', c]]);
          continue;
        }
        color[v] = c;
        t.emit('set', 9, `No neighbour of ${S(v)} has colour ${S(c)}: colour it ${S(c)}.`, colorPic(n, adj, color, v), [['v', v], ['c', c], ['color', [...color]]]);
        t.emit('recurse', 10, `Colour the vertices after ${S(v)}.`, colorPic(n, adj, color, v), [['v', v], ['c', c]]);
        if (paint(v + 1)) {
          t.emit('yes', 10, `The rest could be coloured: pass true up from paint(${S(v)}).`, colorPic(n, adj, color, v), [['v', v], ['color', [...color]]]);
          return true;
        }
        color[v] = -1;
        t.emit('undo', 11, `Colour ${S(c)} for vertex ${S(v)} led to a dead end: take it back.`, colorPic(n, adj, color, v), [['v', v], ['c', c], ['color', [...color]]]);
      }
      t.emit('fail', 13, `No colour works for vertex ${S(v)} with the colours before it: return false.`, colorPic(n, adj, color, v), [['v', v]]);
      return false;
    };
    const ok = paint(0);
    t.emit('return', 15, ok ? `The graph can be coloured with ${S(m)} colour(s): return true.` : `The graph cannot be coloured with ${S(m)} colour(s): return false.`, colorPic(n, adj, color, null), [['answer', ok]]);
    return ok;
  },
  oracle({ n, m, edges }) {
    // Odometer over every colouring: add one to the last digit, carrying leftwards.
    const digits = new Array<number>(n).fill(0);
    for (;;) {
      let clash = false;
      for (const [u, v] of edges) if (digits[u ?? 0] === digits[v ?? 0]) clash = true;
      if (!clash) return true;
      let k = n - 1;
      while (k >= 0 && digits[k] === m - 1) {
        digits[k] = 0;
        k -= 1;
      }
      if (k < 0) return false;
      digits[k] = (digits[k] ?? 0) + 1;
    }
  },
  format: (o) => (o ? 'true: at most m colours are enough.' : 'false: m colours are not enough.'),
  teaching: {
    statement: 'You are given an undirected graph with n vertices, numbered 0 to n − 1, and a number m. Decide whether each vertex can be given one of m colours so that the two ends of every edge have different colours.',
    inputFormat: 'n: the number of vertices. m: the number of colours. edges: one undirected edge per line, "u v".',
    outputFormat: 'true if such a colouring exists, false otherwise.',
    intuition: 'Colour the vertices one at a time. For each vertex, try each colour that none of its already-coloured neighbours uses; if a vertex has no such colour, go back and change the previous vertex. Reaching the last vertex means a valid colouring exists.',
    bruteForce: 'Try all mⁿ colourings and check every edge of each one. Correct, but a clash between the first two vertices is only noticed after all n vertices are coloured.',
    optimal: 'Backtracking: assign colours vertex by vertex and check only the neighbours of the vertex being coloured, so a clash cuts off a whole subtree. Worst case O(mⁿ · n), usually much less.',
    edgeCases: ['A single vertex with no edges and m = 1: true.', 'A triangle with m = 2: false, since its three vertices all touch each other.', 'A graph in separate pieces: each piece must be colourable, and one bad piece makes the answer false.'],
    mistakes: ['Not undoing the colour after a failed branch, so later checks see a colour that no longer applies.', 'Adding each edge in only one direction, so one endpoint never sees the other.', 'Treating an uncoloured neighbour as a clash, for example by starting every colour at 0 instead of −1.'],
    hints: ['When choosing a colour for vertex v, which vertices can it clash with right now?', 'What should happen when no colour fits vertex v?', 'Why is it enough to check only the neighbours of v?'],
    interview: 'Present the vertex-by-vertex backtracking with the neighbour check, and say that the general problem is NP-complete, so exponential worst case is expected. Mention ordering vertices by degree as a practical speed-up and that m = 2 can be decided in linear time by a bipartite check.',
  },
  examples: [
    { name: 'Ring of five, 3 colours', raw: { n: '5', m: '3', edges: '0 1\n1 2\n2 3\n3 4\n4 0' }, why: 'Colourable: an odd ring cannot alternate two colours, so the last vertex needs the third.' },
    { name: 'Four all joined, 3 colours', raw: { n: '4', m: '3', edges: '0 1\n0 2\n0 3\n1 2\n1 3\n2 3' }, why: 'Not colourable: four vertices that all touch need four colours, so every branch dies.' },
    { name: 'One vertex', raw: { n: '1', m: '1', edges: '' }, why: 'The smallest graph: no edges, one colour is plenty.' },
    { name: 'Two pieces, one bad', raw: { n: '5', m: '2', edges: '0 1\n2 3\n3 4\n2 4' }, why: 'The edge 0–1 is easy, but the triangle 2, 3, 4 cannot use only 2 colours.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const m = randInt(rand, 1, Math.min(3, n));
    const p = rand() < 0.5 ? 0.3 : 0.7;
    const lines: string[] = [];
    for (let u = 0; u < n; u++) {
      for (let v = u + 1; v < n; v++) if (rand() < p) lines.push(`${S(u)} ${S(v)}`);
    }
    return { n: S(n), m: S(m), edges: lines.join('\n') };
  },
};

// ───────────────────────────── 188. Sudoku Solver (4 × 4) ─────────────────────────────

interface SU {
  readonly board: string[];
}

/** The cells of row i, column i and box i (2 × 2 boxes, numbered left to right, top to bottom). */
const SUDOKU_GROUPS: ReadonlyArray<{ name: string; cells: Cell[] }> = [0, 1, 2, 3].flatMap((i) => [
  { name: `row ${S(i)}`, cells: [0, 1, 2, 3].map((k): Cell => [i, k]) },
  { name: `column ${S(i)}`, cells: [0, 1, 2, 3].map((k): Cell => [k, i]) },
  { name: `box ${S(i)}`, cells: [0, 1, 2, 3].map((k): Cell => [2 * Math.floor(i / 2) + Math.floor(k / 2), 2 * (i % 2) + (k % 2)]) },
]);

/** The first group that holds a repeated digit (blanks ignored), or null. */
function sudokuClash(b: ReadonlyArray<ReadonlyArray<string>>): { name: string; cells: Cell[]; digit: string } | null {
  for (const g of SUDOKU_GROUPS) {
    const seen = new Map<string, Cell>();
    for (const [r, c] of g.cells) {
      const d = b[r]?.[c] ?? '.';
      if (d === '.') continue;
      const first = seen.get(d);
      if (first !== undefined) return { name: g.name, cells: [first, [r, c]], digit: d };
      seen.set(d, [r, c]);
    }
  }
  return null;
}

/** Every solved 4 × 4 Sudoku, built once, row by row from the 24 orderings of 1234. For the oracle and the generator. */
let solvedCache: string[][] | null = null;
function allSolved(): string[][] {
  if (solvedCache !== null) return solvedCache;
  const perms: string[] = [];
  const permute = (left: string, acc: string): void => {
    if (left === '') perms.push(acc);
    for (let i = 0; i < left.length; i++) permute(left.slice(0, i) + left.slice(i + 1), acc + (left[i] ?? ''));
  };
  permute('1234', '');
  const out: string[][] = [];
  const build = (rows: string[]): void => {
    if (rows.length === 4) {
      out.push(rows);
      return;
    }
    for (const p of perms) {
      const next = [...rows, p];
      const padded = [...next, ...Array.from({ length: 4 - next.length }, () => '....')];
      if (sudokuClash(padded.map((r) => [...r])) === null) build(next);
    }
  };
  build([]);
  solvedCache = out;
  return out;
}

/** The board: digits placed by the search lit, given digits plain, clashing cells marked. */
function sPic(b: ReadonlyArray<ReadonlyArray<string>>, given: ReadonlyArray<string>, cur: Cell | null, bad: ReadonlyArray<Cell> = [], blanks: ReadonlyArray<Cell> = []): Viz {
  const isBad = (r: number, c: number): boolean => bad.some(([y, x]) => y === r && x === c);
  const tones = b.map((row, r) =>
    row.map((_, c): Tone => {
      if (isBad(r, c)) return 'off';
      return given[r]?.[c] === '.' ? 'on' : 'plain';
    }),
  );
  return gridViz(
    b.map((row) => row.map((d) => (d === '.' ? '' : d))),
    { tones, current: cur, deps: [...blanks], depsLabel: 'blank cells of the puzzle' },
  );
}

const sudokuBrute: Approach<SU, string[]> = {
  key: 'brute',
  name: 'Fill every blank with every digit, check the whole board at the end',
  idea: 'Count through all 4^k ways to write a digit into the k blanks, and after each one check every row, column and box. The first full board that passes is the answer. Nothing is checked while filling, so a clash in the first blank is found only after all blanks are written.',
  listing: `function solve({ board }) {
  const b = board.map((row) => [...row]);
  const blanks = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (b[r][c] === '.') blanks.push([r, c]);
  const groups = [0, 1, 2, 3].flatMap((i) => [[0, 1, 2, 3].map((k) => [i, k]), [0, 1, 2, 3].map((k) => [k, i]), [0, 1, 2, 3].map((k) => [2 * Math.floor(i / 2) + Math.floor(k / 2), 2 * (i % 2) + (k % 2)])]);
  for (let code = 0; code < 4 ** blanks.length; code++) {
    blanks.forEach(([r, c], k) => { b[r][c] = String((Math.floor(code / 4 ** (blanks.length - 1 - k)) % 4) + 1); });
    if (groups.every((g) => new Set(g.map(([r, c]) => b[r][c])).size === 4)) return b.map((row) => row.join(''));
  }
  return [];
}`,
  syntaxLines: [9, 11],
  notes: [
    N(1, 'Declares solve, which fills the blanks of a 4 × 4 Sudoku and returns the solved rows.', 'The playground and the tests call solve with the parsed board rows.', 'The input object is destructured so the board can be used by name.', 'One counting loop is the simplest exhaustive search.', 'A first, obviously-correct answer before writing a pruned search.'),
    N(2, 'Copies the board into a grid of single characters.', 'Strings cannot be changed in place, and the caller\'s board should stay untouched.', 'Spreading a row string gives an array of its characters.', 'Rebuilding row strings on every write would be slower and noisier.', 'Working on a mutable copy of an input grid.'),
    N(3, 'Creates the list of blank cells.', 'Only the blanks are filled; the given digits never change.', 'Each entry will be a [row, column] pair.', 'Scanning the whole board on every try would repeat this work 4^k times.', 'Collecting the free variables of a puzzle once.'),
    N(4, 'Finds every blank, marked with a dot, row by row.', 'The order of the blanks fixes the order of the digits in code.', 'Two loops over the 4 × 4 cells push each dot\'s position.', 'filter over 16 indices does the same with index arithmetic.', 'Locating cells to fill in a grid puzzle.'),
    N(5, 'Lists the 12 groups that must each hold 1 to 4: four rows, four columns and four 2 × 2 boxes.', 'A board is solved exactly when every group has four different digits.', 'For group i, box cells are found from the box\'s top-left corner (2·⌊i/2⌋, 2·(i mod 2)).', 'Checking rows, columns and boxes in three separate loops works the same.', 'Expressing all constraints of a grid puzzle as cell groups.'),
    N(6, 'Counts code from 0 to 4^k − 1, one number per way to fill the k blanks.', 'Each blank takes one of 4 digits, so there are 4^k fillings.', 'Read in base 4, code gives one digit per blank, the first blank most significant.', 'Nested loops would need k levels; one counter covers any k.', 'Enumerating every assignment of a few variables.'),
    N(7, 'Writes the digits that code stands for into the blanks.', 'The whole board must be filled before it can be checked.', 'Blank k gets base-4 digit k of code, plus 1 to turn 0–3 into 1–4.', 'An odometer array with carry avoids the division, with more lines.', 'Decoding a counter into an assignment.'),
    N(8, 'Returns the board as rows if every group has four different digits.', 'That is exactly the definition of a solved Sudoku.', 'A Set drops repeats, so size 4 means no digit appears twice in the group.', 'Checking each blank as it is written is the optimal idea, held back here.', 'Validating a complete candidate against all constraints.'),
    N(10, 'Returns an empty list when no filling works.', 'Every one of the 4^k fillings broke some row, column or box.', 'Reached only when the loop ends without returning.', 'Returning null would also work; an empty list keeps the output type the same.', 'The "no solution" answer of an exhaustive search.'),
  ],
  complexity: { time: 'O(4^k · 16)', space: 'O(16)', reason: 'Up to 4^k fillings of the k blanks are written, and each is checked over 12 groups of 4 cells. Only the one 4 × 4 board is stored.' },
  run({ board }, t) {
    const b = board.map((row) => [...row]);
    t.emit('copy', 2, 'Copy the board so its cells can be written.', sPic(b, board, null), []);
    const blanks: Cell[] = [];
    t.emit('blanks', 3, 'Start an empty list of blank cells.', sPic(b, board, null), []);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (b[r]?.[c] === '.') blanks.push([r, c]);
    t.emit('find', 4, blanks.length === 0 ? 'There are no blanks: the board is already full.' : `The ${S(blanks.length)} blank(s) are at ${at(blanks)}.`, sPic(b, board, null, [], blanks), [['blanks', blanks.length]]);
    t.emit('groups', 5, 'The 12 groups to check: rows 0–3, columns 0–3 and boxes 0–3.', sPic(b, board, null, [], blanks), []);
    const total = 4 ** blanks.length;
    t.emit('count', 6, `There are 4^${S(blanks.length)} = ${S(total)} way(s) to fill the blanks; try them in order from code 0.`, sPic(b, board, null, [], blanks), [['total', total]]);
    for (let code = 0; code < total; code++) {
      const digits = blanks.map((_, k) => S((Math.floor(code / 4 ** (blanks.length - 1 - k)) % 4) + 1));
      blanks.forEach(([r, c], k) => {
        const row = b[r];
        if (row !== undefined) row[c] = digits[k] ?? '1';
      });
      t.emit('fill', 7, blanks.length === 0 ? 'code = 0: nothing to write.' : `code = ${S(code)}: write ${digits.join(', ')} into the blanks.`, sPic(b, board, null, [], blanks), [['code', code], ['digits', digits]]);
      const clash = sudokuClash(b);
      if (clash === null) {
        t.emit('solved', 8, 'Every row, column and box holds four different digits: return the board.', sPic(b, board, null, [], blanks), [['code', code]]);
        return b.map((row) => row.join(''));
      }
      t.emit('reject', 8, `${clash.name} has the digit ${clash.digit} twice: this filling fails.`, sPic(b, board, null, clash.cells, blanks), [['code', code]]);
    }
    t.emit('none', 10, `All ${S(total)} filling(s) broke a rule: there is no solution, return an empty list.`, sPic(b, board, null, [], blanks), []);
    return [];
  },
};

export const sudokuSolver: AlgorithmDef<SU, string[]> = {
  id: 'sudoku-solver',
  title: 'Sudoku Solver',
  source: credit(92, 'Sudoku Solver', 188, 'sudoko-solver'),
  family: 'recursion',
  catalogueIds: ['t0092'],
  fields: [{ name: 'board', label: 'Board (4 × 4)', hint: '4 rows of 4 characters, one row per line: digits 1–4, and a dot for a blank. At most 5 blanks.', multiline: true }],
  limits: 'A 4 × 4 Sudoku with 2 × 2 boxes and digits 1–4, with at most 5 blanks. (The original is the classic 9 × 9 board with 3 × 3 boxes; Odyssey teaches the same method on a 4 × 4 board so the brute force, which tries 4^k fillings, stays traceable.)',
  parse(raw) {
    const b = letterRows(raw['board'], 'board', { maxR: 4, maxC: 4, alphabet: /^[1-4.]+$/, describe: 'the digits 1–4 and dots for blanks' });
    if (!b.ok) return b;
    if (b.input.length !== 4 || (b.input[0] ?? '').length !== 4) return err('board', 'The board must be exactly 4 rows of 4 characters.');
    const blanks = b.input.join('').split('').filter((ch) => ch === '.').length;
    if (blanks > 5) return err('board', `${S(blanks)} blanks is over the limit of 5.`);
    const clash = sudokuClash(b.input.map((r) => [...r]));
    if (clash !== null) return err('board', `The given digits already break the rules: ${clash.name} has ${clash.digit} twice.`);
    return { ok: true, input: { board: b.input } };
  },
  optimalName: 'Backtracking that checks the row, column and box before writing each digit',
  approaches: [sudokuBrute],
  listing: `function solve({ board }) {
  const b = board.map((row) => [...row]);
  function fits(r, c, d) {
    for (let k = 0; k < 4; k++) {
      if (b[r][k] === d || b[k][c] === d) return false;
      if (b[2 * Math.floor(r / 2) + Math.floor(k / 2)][2 * Math.floor(c / 2) + (k % 2)] === d) return false;
    }
    return true;
  }
  function fill(pos) {
    if (pos === 16) return true;
    const r = Math.floor(pos / 4), c = pos % 4;
    if (b[r][c] !== '.') return fill(pos + 1);
    for (const d of ['1', '2', '3', '4']) {
      if (!fits(r, c, d)) continue;
      b[r][c] = d;
      if (fill(pos + 1)) return true;
      b[r][c] = '.';
    }
    return false;
  }
  return fill(0) ? b.map((row) => row.join('')) : [];
}`,
  syntaxLines: [7, 9, 19, 21, 23],
  notes: [
    N(1, 'Declares solve, which fills the blanks of a 4 × 4 Sudoku and returns the solved rows.', 'The playground and the tests call solve with the parsed board rows.', 'The input object is destructured so the board can be used by name.', 'Two nested helpers: one tests a digit, one fills cells in order.', 'Constraint puzzles: Sudoku, crosswords, timetables.'),
    N(2, 'Copies the board into a grid of single characters.', 'Strings cannot be changed in place, and the caller\'s board should stay untouched.', 'Spreading a row string gives an array of its characters.', 'Rebuilding row strings on every write would be slower and noisier.', 'Working on a mutable copy of an input grid.'),
    N(3, 'Defines fits: may digit d go into cell (r, c) right now?', 'A digit is allowed only if its row, column and box do not already hold it.', 'Only the 3 groups through (r, c) are checked, not the whole board.', 'Keeping sets of used digits per row, column and box makes this O(1), with more bookkeeping.', 'The constraint test of any placement search.'),
    N(4, 'Walks k over the four positions of the row, the column and the box together.', 'Each group has exactly four cells, so one loop covers all three.', 'k is the column in the row, the row in the column, and the slot in the box.', 'Three separate loops would read the same and be longer.', 'Scanning the groups through one cell.'),
    N(5, 'Rejects d if the row or the column already has it.', 'A digit may appear only once per row and once per column.', 'b[r][k] walks along the row; b[k][c] walks down the column.', 'A set per row and column avoids the scan at the cost of keeping it updated.', 'Checking the line constraints of a grid.'),
    N(6, 'Rejects d if the 2 × 2 box already has it.', 'A digit may appear only once per box as well.', 'The box starts at (2·⌊r/2⌋, 2·⌊c/2⌋); k picks one of its four cells.', 'For a 9 × 9 board the same formula uses 3 instead of 2.', 'Checking the box constraint of a Sudoku.'),
    N(8, 'Accepts d when nothing in the row, column or box clashes.', 'Then writing it keeps the board valid.', 'Reached only after all four k have been checked.', 'Nothing simpler: no clash means allowed.', 'The success case of a constraint test.'),
    N(10, 'Defines fill: complete the board from cell number pos onwards.', 'Cells are filled in reading order, 0 to 15, so every earlier cell is settled.', 'pos encodes a cell: row ⌊pos/4⌋, column pos mod 4.', 'Searching for the blank with fewest options first is faster on big boards.', 'Backtracking over the cells of a grid in a fixed order.'),
    N(11, 'Succeeds when every cell is behind us.', 'Every digit written was allowed when written, so the board is solved.', 'pos 16 is one past the last cell.', 'No final check of the board is needed, unlike the brute force.', 'The base case of a validated-as-you-go search.'),
    N(12, 'Turns pos into a row and a column.', 'The board is indexed by row and column.', 'Division by 4 gives the row; the remainder gives the column.', 'Passing r and c and stepping them by hand works too, with more cases.', 'Walking a grid with a single counter.'),
    N(13, 'Moves straight on past a given digit.', 'Given digits are fixed; only blanks are filled.', 'The same fill continues at the next cell.', 'Precomputing the list of blanks would skip givens without a call each.', 'Skipping fixed cells in a fill-in search.'),
    N(14, 'Tries each digit from 1 to 4 in this blank.', 'The blank must hold one of them.', 'Digits are tried in increasing order, so the first solution found is the smallest reading row by row.', 'Trying only the digits not yet used in the row would prune a little more.', 'Enumerating choices for one cell.'),
    N(15, 'Skips a digit that clashes with its row, column or box.', 'A clash now cannot be repaired later, so no deeper work is done for it.', 'fits checks just the three groups through this cell.', 'The brute force wrote every digit and found clashes only on the full board.', 'Pruning a search as soon as a rule breaks.'),
    N(16, 'Writes the digit into the blank.', 'This is the choice being explored.', 'The shared board is changed in place.', 'Copying the board for every call avoids the undo but costs 16 cells per call.', 'The "choose" step of backtracking.'),
    N(17, 'Fills the rest of the board and stops at once if that worked.', 'One solved board is the answer.', 'The true result is passed straight back up.', 'Searching on would count solutions, which is a different question.', 'The "explore" step with an early exit.'),
    N(18, 'Clears the blank again.', 'This digit led to a dead end; the next digit must start from a blank cell.', 'Writing the dot back restores exactly what was there.', 'Leaving the digit would make fits reject digits that are actually allowed.', 'The "unchoose" step of backtracking.'),
    N(20, 'Reports that no digit works in this blank.', 'The caller must change an earlier choice.', 'Control returns to the previous blank, which tries its next digit.', 'Nothing simpler: false sends the search back one cell.', 'Backtracking out of a dead end.'),
    N(22, 'Runs the search and returns the solved rows, or an empty list if there is none.', 'The caller wants the board as text rows.', 'join turns each row of characters back into a string.', 'Returning the grid of characters would also work; rows of text match the input.', 'Turning internal state into the output format.'),
  ],
  complexity: { time: 'O(4^k)', space: 'O(16)', reason: 'In the worst case every blank tries all 4 digits, but each check costs only the 3 groups through one cell and a clash cuts the whole branch. The board and a recursion at most 16 deep are all the memory.' },
  run({ board }, t) {
    const b = board.map((row) => [...row]);
    const blanks: Cell[] = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (b[r]?.[c] === '.') blanks.push([r, c]);
    t.emit('copy', 2, `Copy the board; it has ${S(blanks.length)} blank(s).`, sPic(b, board, null, [], blanks), [['blanks', blanks.length]]);
    const fits = (r: number, c: number, d: string): boolean => {
      t.emit('fits', 3, `fits(${S(r)}, ${S(c)}, "${d}"): may ${d} go into (${S(r)},${S(c)})?`, sPic(b, board, [r, c], [], blanks), [['r', r], ['c', c], ['d', d]]);
      t.emit('scan', 4, `Scan row ${S(r)}, column ${S(c)} and the box of (${S(r)},${S(c)}) together, k = 0 to 3.`, sPic(b, board, [r, c], [], blanks), [['r', r], ['c', c], ['d', d]]);
      for (let k = 0; k < 4; k++) {
        if (b[r]?.[k] === d || b[k]?.[c] === d) {
          const cell: Cell = b[r]?.[k] === d ? [r, k] : [k, c];
          t.emit('line', 5, `k = ${S(k)}: ${b[r]?.[k] === d ? `row ${S(r)}` : `column ${S(c)}`} already has ${d} at (${S(cell[0])},${S(cell[1])}): return false.`, sPic(b, board, [r, c], [cell], blanks), [['k', k], ['d', d]]);
          return false;
        }
        const br = 2 * Math.floor(r / 2) + Math.floor(k / 2);
        const bc = 2 * Math.floor(c / 2) + (k % 2);
        if (b[br]?.[bc] === d) {
          t.emit('box', 6, `k = ${S(k)}: the box already has ${d} at (${S(br)},${S(bc)}): return false.`, sPic(b, board, [r, c], [[br, bc]], blanks), [['k', k], ['d', d]]);
          return false;
        }
      }
      t.emit('ok', 8, `No ${d} in row ${S(r)}, column ${S(c)} or their box: return true.`, sPic(b, board, [r, c], [], blanks), [['r', r], ['c', c], ['d', d]]);
      return true;
    };
    const fill = (pos: number): boolean => {
      t.emit('call', 10, `fill(${S(pos)}): cells before ${S(pos)} are settled.`, sPic(b, board, pos < 16 ? [Math.floor(pos / 4), pos % 4] : null, [], blanks), [['pos', pos]]);
      if (pos === 16) {
        t.emit('done', 11, 'pos = 16: every cell is filled and every digit was allowed: return true.', sPic(b, board, null, [], blanks), [['pos', pos]]);
        return true;
      }
      const r = Math.floor(pos / 4);
      const c = pos % 4;
      t.emit('cell', 12, `pos ${S(pos)} is the cell (${S(r)},${S(c)}).`, sPic(b, board, [r, c], [], blanks), [['pos', pos], ['r', r], ['c', c]]);
      if (b[r]?.[c] !== '.') {
        t.emit('given', 13, `(${S(r)},${S(c)}) holds the given ${b[r]?.[c] ?? ''}: move on to the next cell.`, sPic(b, board, [r, c], [], blanks), [['pos', pos]]);
        return fill(pos + 1);
      }
      const row = b[r];
      for (const d of ['1', '2', '3', '4']) {
        t.emit('try', 14, `(${S(r)},${S(c)}) is blank: try the digit ${d}.`, sPic(b, board, [r, c], [], blanks), [['pos', pos], ['d', d]]);
        if (!fits(r, c, d)) {
          t.emit('skip', 15, `${d} breaks a rule at (${S(r)},${S(c)}): skip it.`, sPic(b, board, [r, c], [], blanks), [['pos', pos], ['d', d]]);
          continue;
        }
        if (row !== undefined) row[c] = d;
        t.emit('write', 16, `Write ${d} into (${S(r)},${S(c)}).`, sPic(b, board, [r, c], [], blanks), [['pos', pos], ['d', d]]);
        t.emit('recurse', 17, `Fill the cells after (${S(r)},${S(c)}).`, sPic(b, board, [r, c], [], blanks), [['pos', pos], ['d', d]]);
        if (fill(pos + 1)) {
          t.emit('yes', 17, `The rest of the board was filled: pass true up from fill(${S(pos)}).`, sPic(b, board, [r, c], [], blanks), [['pos', pos]]);
          return true;
        }
        if (row !== undefined) row[c] = '.';
        t.emit('undo', 18, `${d} at (${S(r)},${S(c)}) led to a dead end: clear the cell again.`, sPic(b, board, [r, c], [], blanks), [['pos', pos], ['d', d]]);
      }
      t.emit('fail', 20, `No digit works at (${S(r)},${S(c)}) with the cells before it: return false.`, sPic(b, board, [r, c], [[r, c]], blanks), [['pos', pos]]);
      return false;
    };
    const ok = fill(0);
    const out = ok ? b.map((row) => row.join('')) : [];
    t.emit('return', 22, ok ? `Solved: return ${out.join(' / ')}.` : 'The blanks cannot be filled without breaking a rule: return an empty list.', sPic(b, board, null, [], blanks), [['solved', ok]]);
    return out;
  },
  oracle({ board }) {
    // Among all 288 solved 4 × 4 boards, keep those that agree with every given digit; take the smallest.
    const match = allSolved()
      .filter((g) => g.every((row, r) => [...row].every((d, c) => board[r]?.[c] === '.' || board[r]?.[c] === d)))
      .map((g) => g.join('\n'))
      .sort();
    return match.length === 0 ? [] : (match[0] ?? '').split('\n');
  },
  format: (o) => (o.length === 0 ? 'No solution: an empty list.' : `Solved: ${o.join(' / ')}`),
  teaching: {
    statement: 'Fill the blanks of a Sudoku so that every row, every column and every box contains each digit exactly once. Odyssey teaches it on a 4 × 4 board with 2 × 2 boxes and the digits 1 to 4; the classic puzzle is 9 × 9 with 3 × 3 boxes and works the same way. Return the solved board, or an empty list if the blanks cannot be filled. If several fillings work, return the one that is smallest when the cells are read row by row.',
    inputFormat: 'board: 4 rows of 4 characters, digits 1–4 for given cells and a dot for a blank.',
    outputFormat: 'The solved board as 4 rows of digits, or an empty list if there is no solution.',
    intuition: 'Go through the cells in reading order. At a blank, try each digit that its row, column and box do not already contain, write it, and carry on with the next cell. If some later blank has no allowed digit, come back, clear the cell and try its next digit.',
    bruteForce: 'Write every combination of digits into the k blanks (4^k of them) and check every row, column and box of the full board each time. Correct, but a clash in the first blank is only noticed when the whole board is written.',
    optimal: 'Backtracking with a check before each write: fits looks only at the row, column and box through the cell, so a bad digit is rejected at once and its whole branch is never explored.',
    edgeCases: ['A board with no blanks: it is already solved and is returned as it is.', 'Givens that do not break any rule yet still leave no way to fill the blanks: an empty list.', 'A blank whose only candidate digit leads to a dead end later, forcing a step back.'],
    mistakes: ['Computing the box start as r − r % 2 for the row but forgetting it for the column (or the reverse).', 'Not clearing a cell after a failed digit, so later checks see a digit that is no longer there.', 'Recursing to the next cell without returning its result, so a found solution is lost.'],
    hints: ['Which cells does one digit placement affect?', 'How do you find the top-left corner of the box that holds (r, c)?', 'When a blank has no allowed digit, which cell should change?'],
    interview: 'Describe fill(pos) with the fits check and the write/undo pair. For a 9 × 9 board, mention sets or bit masks per row, column and box for O(1) checks, and choosing the blank with the fewest options first, which solves most puzzles almost instantly.',
  },
  examples: [
    { name: 'Needs a step back', raw: { board: '3.2.\n2.43\n431.\n1.34' }, why: 'The first digit that fits the top row leads to a dead end, so the search clears it and tries again.' },
    { name: 'Straight fill', raw: { board: '14..\n2.14\n..32\n3241' }, why: 'Every blank is decided by its row, column and box.' },
    { name: 'No filling works', raw: { board: '1.4.\n4.31\n3124\n.21.' }, why: 'The givens are legal, but no way of filling the blanks is: every branch fails.' },
    { name: 'Already full', raw: { board: '1234\n3412\n2143\n4321' }, why: 'No blanks at all: the board is checked once and returned.' },
  ],
  generate(rand) {
    const grids = allSolved();
    const g = (grids[randInt(rand, 0, grids.length - 1)] ?? []).map((row) => [...row]);
    const k = randInt(rand, 0, 5);
    const cells = Array.from({ length: 16 }, (_, i) => i);
    for (let i = cells.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const a = cells[i] ?? 0;
      cells[i] = cells[j] ?? 0;
      cells[j] = a;
    }
    for (const p of cells.slice(0, k)) {
      const row = g[Math.floor(p / 4)];
      if (row !== undefined) row[p % 4] = '.';
    }
    if (rand() < 0.3) {
      // Change one given digit; keep the change only if the givens still obey the rules.
      const p = cells[k] ?? 15;
      const row = g[Math.floor(p / 4)];
      if (row !== undefined) {
        const old = row[p % 4] ?? '1';
        row[p % 4] = S(randInt(rand, 1, 4));
        if (sudokuClash(g) !== null) row[p % 4] = old;
      }
    }
    return { board: g.map((row) => row.join('')).join('\n') };
  },
};

// ───────────────────────────── 189. Expression Add Operators ─────────────────────────────

interface EA {
  readonly num: string;
  readonly target: number;
}

interface CallNode {
  id: number;
  parent: number | null;
  label: string;
  note: string;
  state: 'active' | 'returned';
}

/**
 * The live call stack and the call tree, for the `calls` picture. When a call returns, the calls
 * it made are folded away (it stays as one returned node), so the picture shows the current path
 * and the finished siblings along it, and stays small enough to copy at every step.
 */
class CallTree {
  readonly tree: CallNode[] = [];
  readonly frames: string[] = [];
  readonly results: string[] = [];
  current: number | null = null;
  private nextId = 0;

  enter(frame: string, label: string, note: string): number {
    const id = this.nextId;
    this.nextId += 1;
    this.tree.push({ id, parent: this.current, label, note, state: 'active' });
    this.frames.push(frame);
    this.current = id;
    return id;
  }

  leave(id: number): void {
    this.frames.pop();
    const idx = this.tree.findIndex((x) => x.id === id);
    const node = this.tree[idx];
    if (node !== undefined) {
      // Every node after this one was added while it was running, so all are its descendants.
      this.tree.length = idx + 1;
      node.state = 'returned';
      this.current = node.parent;
    }
  }

  pic(): Viz {
    return { kind: 'calls', frames: this.frames, tree: this.tree, current: this.current, results: this.results };
  }
}

/** Evaluates digits joined by + - * with the usual precedence: multiply first, then add and subtract left to right. */
function evalExpr(expr: string): number {
  const tokens = expr.split(/([+\-*])/).filter((s) => s !== '');
  const terms: number[] = [];
  let sign = 1;
  let product: number | null = null;
  let op = '+';
  for (const tok of tokens) {
    if (tok === '+' || tok === '-' || tok === '*') {
      if (tok !== '*') {
        terms.push(sign * (product ?? 0));
        product = null;
        sign = tok === '-' ? -1 : 1;
      }
      op = tok;
      continue;
    }
    const v = Number(tok);
    product = op === '*' && product !== null ? product * v : v;
  }
  terms.push(sign * (product ?? 0));
  return terms.reduce((s, v) => s + v, 0);
}

/** The expression as a one-row grid: digits and the operators between them. */
function exprPic(num: string, ops: ReadonlyArray<string>, bad = false): Viz {
  const cells: string[] = [];
  const tones: Tone[] = [];
  for (let g = 0; g < num.length; g++) {
    if (g > 0) {
      cells.push(ops[g - 1] ?? '');
      tones.push(ops[g - 1] === '' ? 'muted' : 'on');
    }
    cells.push(num[g] ?? '');
    tones.push(bad ? 'off' : 'plain');
  }
  return gridViz([cells], {
    rowLabels: ['expr'],
    colLabels: cells.map((_, k) => (k % 2 === 0 ? `d${S(k / 2)}` : 'op')),
    tones: [tones],
    depsLabel: 'operator slots',
  });
}

const eaBrute: Approach<EA, string[]> = {
  key: 'brute',
  name: 'Build every expression, then evaluate each one from scratch',
  idea: 'Each gap between two digits gets one of four choices: nothing (join the digits), +, − or ×. Count through all 4^(n−1) choices, build the text, throw away numbers with a leading zero, and evaluate what is left by splitting it into terms and factors. Every expression is re-read from the start to get its value.',
  listing: `function solve({ num, target }) {
  const out = [], ops = ['', '+', '-', '*'];
  for (let code = 0; code < 4 ** (num.length - 1); code++) {
    const expr = [...num].map((d, g) => (g === 0 ? '' : ops[Math.floor(code / 4 ** (g - 1)) % 4]) + d).join('');
    const parts = expr.split(/[+\\-*]/);
    if (parts.some((p) => p.length > 1 && p[0] === '0')) continue;
    const value = expr.split(/(?=[+-])/).reduce((s, term) => s + (term[0] === '-' ? -1 : 1) * term.replace(/^[+-]/, '').split('*').reduce((p, f) => p * Number(f), 1), 0);
    if (value === target) out.push(expr);
  }
  out.sort();
  return out;
}`,
  syntaxLines: [9, 12],
  notes: [
    N(1, 'Declares solve, which lists every way to put +, − and × between the digits so the result is target.', 'The playground and the tests call solve with the digit string and the target.', 'The input object is destructured so both fields can be used by name.', 'One counting loop over all operator choices is the simplest search.', 'A first, obviously-correct answer before writing the backtracking.'),
    N(2, 'Creates the answer list and the four choices for each gap.', 'Between two digits there can be nothing (they join into a longer number), +, − or ×.', 'The empty string stands for "join"; the others are the operators.', 'Treating "join" as a fourth operator keeps the enumeration to one counter.', 'Encoding choices as a small table.'),
    N(3, 'Counts code from 0 to 4^(n−1) − 1, one number per way to fill the n − 1 gaps.', 'Each of the n − 1 gaps independently takes one of four choices.', 'The base-4 digits of code are the choices, gap 1 least significant.', 'Nested loops would need n − 1 levels; one counter covers any length.', 'Enumerating every assignment of a few choices.'),
    N(4, 'Builds the expression text that code stands for.', 'The text is both the answer to report and the thing to evaluate.', 'Each digit after the first is preceded by the choice for its gap.', 'Building it character by character in a loop works the same, in more lines.', 'Decoding a counter into a candidate answer.'),
    N(5, 'Splits the expression into its numbers.', 'Numbers such as "05" are not allowed and must be found.', 'Splitting at every +, − or × leaves only the operands.', 'Tracking the operands while building would avoid re-splitting; that is the optimal idea.', 'Re-reading a candidate to check a rule.'),
    N(6, 'Skips the expression if any number has a leading zero.', 'Writing 05 for five is not allowed, though 0 on its own is.', 'A number longer than one digit must not start with 0.', 'The optimal search never builds such numbers in the first place.', 'Filtering candidates by a format rule.'),
    N(7, 'Evaluates the expression: multiply inside each term, then add up the signed terms.', '× binds tighter than + and −, so terms must be found first.', 'Splitting before each + or − gives signed terms; each is split at × and multiplied out.', 'eval would do this in one call but runs arbitrary code, which is unsafe in real software.', 'Evaluating a simple arithmetic expression by hand.'),
    N(8, 'Keeps the expression when its value equals the target.', 'Those are exactly the answers.', 'A plain comparison; push stores the text.', 'Nothing simpler: the value is all that is needed.', 'Collecting the results of a generate-then-test search.'),
    N(10, 'Sorts the expressions in character order.', 'They were built in counting order, which is not the required order.', 'Default string sort compares character by character; * comes before + and −.', 'Generating in sorted order would need the gaps in a different counting order.', 'Putting enumerated results into a required order.'),
    N(11, 'Returns the expressions.', 'Every choice of operators has been tried.', 'A plain return of the sorted list.', 'Nothing is left to compute.', 'The end of an enumerate-then-sort solution.'),
  ],
  complexity: { time: 'O(n · 4^(n−1))', space: 'O(n)', reason: 'All 4^(n−1) operator choices are built and each is split and evaluated in O(n). Apart from the answers, only one expression is held at a time.' },
  run({ num, target }, t) {
    const out: string[] = [];
    const ops = ['', '+', '-', '*'];
    const none: string[] = [];
    t.emit('init', 2, 'No expressions yet. Each gap may be empty (join), +, - or *.', exprPic(num, none), [['target', target]]);
    const total = 4 ** (num.length - 1);
    for (let code = 0; code < total; code++) {
      const chosen = Array.from({ length: num.length - 1 }, (_, g) => ops[Math.floor(code / 4 ** g) % 4] ?? '');
      t.emit('code', 3, `code = ${S(code)} of ${S(total)}: its base-4 digits pick the gaps [${chosen.map((o) => (o === '' ? 'join' : o)).join(', ')}].`, exprPic(num, chosen), [['code', code]]);
      const expr = [...num].map((d, g) => (g === 0 ? '' : (chosen[g - 1] ?? '')) + d).join('');
      t.emit('expr', 4, `The expression is ${expr}.`, exprPic(num, chosen), [['code', code], ['expr', expr]]);
      const parts = expr.split(/[+\-*]/);
      t.emit('parts', 5, `Its numbers are ${parts.join(', ')}.`, exprPic(num, chosen), [['expr', expr], ['parts', parts]]);
      const lead = parts.find((p) => p.length > 1 && p[0] === '0');
      if (lead !== undefined) {
        t.emit('zero', 6, `${lead} starts with a 0 and is longer than one digit: skip ${expr}.`, exprPic(num, chosen, true), [['expr', expr]]);
        continue;
      }
      const value = evalExpr(expr);
      t.emit('value', 7, `${expr} evaluates to ${S(value)}.`, exprPic(num, chosen), [['expr', expr], ['value', value]]);
      if (value === target) out.push(expr);
      t.emit('test', 8, value === target ? `${S(value)} is the target: keep ${expr}.` : `${S(value)} is not the target ${S(target)}: drop it.`, exprPic(num, chosen), [['value', value], ['out', [...out]]]);
    }
    out.sort();
    t.emit('sort', 10, `Sort the ${S(out.length)} expression(s) by character order.`, exprPic(num, none), [['out', [...out]]]);
    t.emit('return', 11, out.length === 0 ? `No expression gives ${S(target)}: return an empty list.` : `Return the ${S(out.length)} expression(s): ${out.join(', ')}.`, exprPic(num, none), [['out', [...out]]]);
    return out;
  },
};

export const expressionAddOperators: AlgorithmDef<EA, string[]> = {
  id: 'expression-add-operators',
  title: 'Expression Add Operators',
  source: credit(353, 'Expression Add Operators', 189, 'expression-add-operators'),
  family: 'recursion',
  catalogueIds: ['t0353'],
  fields: [
    { name: 'num', label: 'Digits', hint: '1 to 5 digits, e.g. 232 or 204.' },
    { name: 'target', label: 'Target', hint: 'A whole number from -99999 to 99999.' },
  ],
  limits: '1–5 digits; target from −99999 to 99999. (The original allows up to 10 digits and any 32-bit target; with 5 digits there are already 256 operator choices to trace.)',
  parse(raw) {
    const s = word(raw['num'], 'num', { min: 1, max: 5, alphabet: /^[0-9]+$/, describe: 'the digits 0–9' });
    if (!s.ok) return s;
    const tg = intValue(raw['target'], 'target', -99999, 99999);
    if (!tg.ok) return tg;
    return { ok: true, input: { num: s.input, target: tg.input } };
  },
  optimalName: 'Backtracking that carries the value and the last product',
  approaches: [eaBrute],
  listing: `function solve({ num, target }) {
  const out = [];
  function go(i, expr, value, last) {
    if (i === num.length) {
      if (value === target) out.push(expr);
      return;
    }
    for (let j = i; j < num.length; j++) {
      if (j > i && num[i] === '0') break;
      const part = num.slice(i, j + 1), x = Number(part);
      if (i === 0) {
        go(j + 1, part, x, x);
      } else {
        go(j + 1, expr + '+' + part, value + x, x);
        go(j + 1, expr + '-' + part, value - x, -x);
        go(j + 1, expr + '*' + part, value - last + last * x, last * x);
      }
    }
  }
  go(0, '', 0, 0);
  out.sort();
  return out;
}`,
  syntaxLines: [7, 13, 17, 18, 19, 23],
  notes: [
    N(1, 'Declares solve, which lists every way to put +, − and × between the digits so the result is target.', 'The playground and the tests call solve with the digit string and the target.', 'The input object is destructured so both fields can be used by name.', 'A nested recursive helper builds expressions left to right.', 'Search problems that build an expression or a string piece by piece.'),
    N(2, 'Creates the list of answers.', 'Every expression that reaches the target is collected here.', 'An empty array shared by all calls.', 'Returning lists from each call and joining them costs extra copying.', 'Collecting results of a recursive search.'),
    N(3, 'Defines the step: digits before i are used, expr is the text so far, value its result, last its final term.', 'Carrying the value means no expression is ever re-evaluated from scratch.', 'last is the signed value of the last term, needed to undo it when a × follows.', 'Re-evaluating expr at the end (the brute force) costs O(n) per expression.', 'Backtracking with running totals.'),
    N(4, 'Checks whether every digit has been used.', 'Only expressions that use all the digits count.', 'i equal to the length means nothing is left.', 'Stopping earlier would leave digits out.', 'The base case of a left-to-right builder.'),
    N(5, 'Keeps the expression when its value is the target.', 'The value was kept up to date at every step, so it is ready.', 'A comparison and a push of the finished text.', 'No parsing is needed, unlike the brute force.', 'Testing a completed candidate in O(1).'),
    N(6, 'Returns to the caller.', 'Nothing remains to add after the last digit.', 'Control goes back to try the next operator or the next number length.', 'An else around the loop would nest it more deeply.', 'Ending a branch of a recursion.'),
    N(8, 'Chooses where the next number ends: it is num[i..j].', 'The next number may be one digit or several joined together.', 'j runs from i to the last index; each j is one branch.', 'Treating "join" as a fourth operator (the brute force) works but needs the leading-zero check afterwards.', 'Splitting a string into pieces during a search.'),
    N(9, 'Stops making longer numbers that start with 0.', 'A number like 05 is not allowed; 0 on its own is.', 'If num[i] is 0, only j = i is allowed, then the loop ends.', 'The brute force built such numbers and threw them away later.', 'Pruning invalid choices before exploring them.'),
    N(10, 'Takes the digits from i to j as the next number, as text and as a value.', 'The text goes into the expression and the value into the running total.', 'slice copies the digits; Number turns them into a number.', 'Building the value digit by digit (x = x·10 + d) avoids slicing again.', 'Reading a number out of a digit string.'),
    N(11, 'Checks whether this is the first number.', 'The first number has no operator in front of it.', 'i is 0 only for the very first call.', 'Starting with a "+" in front and stripping it later is messier.', 'Handling the first element of a sequence differently.'),
    N(12, 'Starts the expression with this number.', 'Its value and its last term are both just x.', 'The recursion continues after index j.', 'Nothing simpler: the first number is the whole expression so far.', 'Seeding a running total.'),
    N(14, 'Adds the number with +.', 'value grows by x and x becomes the last term.', 'The new text is expr + "+" + part.', 'Nothing to undo: strings and numbers are passed by value.', 'Extending a running sum.'),
    N(15, 'Subtracts the number with −.', 'value shrinks by x and the last term is −x.', 'Storing −x lets a later × multiply the signed term correctly.', 'Storing x and a separate sign works too, with another parameter.', 'Extending a running sum with a negative term.'),
    N(16, 'Multiplies the last term by the number with ×.', '× binds tighter, so the last term must be taken back out and put in again multiplied.', 'value − last removes the old term; + last · x adds the new one; last becomes last · x.', 'Re-evaluating the whole text would cost O(n) here; this is O(1).', 'Handling operator precedence in a running total.'),
    N(20, 'Starts with no digits used and an empty expression.', 'The first call will place the first number.', 'value and last start at 0; the first number replaces them.', 'Starting at index 1 with the first digit fixed would miss multi-digit first numbers.', 'Kicking off a recursive search.'),
    N(21, 'Sorts the expressions in character order.', 'The search builds + before − before ×, which is not character order.', 'Default string sort: * comes before + and −.', 'Trying × first, then +, then − would still not sort longer numbers correctly.', 'Putting search results into a required order.'),
    N(22, 'Returns the expressions.', 'Every valid split and operator choice has been tried.', 'A plain return of the sorted list.', 'Nothing is left to compute.', 'The end of a backtracking enumeration.'),
  ],
  complexity: { time: 'O(n · 4^(n−1))', space: 'O(n)', reason: 'There are up to 4^(n−1) expressions and building each text costs O(n), but the value is updated in O(1) per step and numbers with a leading zero are never built. The recursion is at most n deep.' },
  run({ num, target }, t) {
    const out: string[] = [];
    const c = new CallTree();
    t.emit('init', 2, 'No expressions found yet.', c.pic(), [['target', target]]);
    const go = (i: number, expr: string, value: number, last: number): void => {
      const id = c.enter(`go(${S(i)}, "${expr}", ${S(value)}, ${S(last)})`, expr === '' ? 'start' : expr, `= ${S(value)}`);
      const vars = [['i', i], ['expr', expr], ['value', value], ['last', last]] as const;
      t.emit('call', 3, i === 0 ? 'go(0): no digits used yet.' : `go(${S(i)}): "${expr}" so far, worth ${S(value)}, last term ${S(last)}.`, c.pic(), vars);
      if (i === num.length) {
        t.emit('end', 4, `All ${S(num.length)} digit(s) are used: ${expr} = ${S(value)}.`, c.pic(), vars);
        if (value === target) {
          out.push(expr);
          c.results.push(expr);
        }
        t.emit('test', 5, value === target ? `${S(value)} is the target: keep ${expr}.` : `${S(value)} is not the target ${S(target)}.`, c.pic(), vars);
        c.leave(id);
        t.emit('return', 6, `Return from ${expr}.`, c.pic(), vars);
        return;
      }
      for (let j = i; j < num.length; j++) {
        t.emit('end-at', 8, `The next number starts at index ${S(i)}; try ending it at index ${S(j)}.`, c.pic(), [...vars, ['j', j]]);
        if (j > i && num[i] === '0') {
          t.emit('zero', 9, `num[${S(i)}] is 0, so a longer number would start with 0: stop here.`, c.pic(), [...vars, ['j', j]]);
          break;
        }
        const part = num.slice(i, j + 1);
        const x = Number(part);
        t.emit('part', 10, `The next number is ${part}.`, c.pic(), [...vars, ['j', j], ['part', part]]);
        if (i === 0) {
          t.emit('first', 11, 'This is the first number, so no operator goes in front of it.', c.pic(), [...vars, ['part', part]]);
          t.emit('seed', 12, `Start the expression as ${part}, worth ${S(x)}.`, c.pic(), [...vars, ['part', part]]);
          go(j + 1, part, x, x);
        } else {
          t.emit('plus', 14, `Try ${expr}+${part}: value ${S(value)} + ${S(x)} = ${S(value + x)}.`, c.pic(), [...vars, ['part', part]]);
          go(j + 1, `${expr}+${part}`, value + x, x);
          t.emit('minus', 15, `Try ${expr}-${part}: value ${S(value)} − ${S(x)} = ${S(value - x)}.`, c.pic(), [...vars, ['part', part]]);
          go(j + 1, `${expr}-${part}`, value - x, -x);
          const nv = value - last + last * x;
          t.emit('times', 16, `Try ${expr}*${part}: take the last term ${S(last)} back out and add ${S(last)} × ${S(x)}, giving ${S(nv)}.`, c.pic(), [...vars, ['part', part]]);
          go(j + 1, `${expr}*${part}`, nv, last * x);
        }
      }
      c.leave(id);
    };
    t.emit('start', 20, `Start with all ${S(num.length)} digit(s) of ${num} unused.`, c.pic(), [['num', num]]);
    go(0, '', 0, 0);
    out.sort();
    t.emit('sort', 21, `Sort the ${S(out.length)} expression(s) by character order.`, c.pic(), [['out', [...out]]]);
    t.emit('return', 22, out.length === 0 ? `No expression gives ${S(target)}: return an empty list.` : `Return the ${S(out.length)} expression(s): ${out.join(', ')}.`, c.pic(), [['out', [...out]]]);
    return out;
  },
  oracle({ num, target }) {
    // Every way to cut the digits into numbers (no leading zeros) and join them with + - *.
    const found: string[] = [];
    const build = (rest: string, acc: string): void => {
      if (rest === '') {
        if (evalExpr(acc) === target) found.push(acc);
        return;
      }
      for (let len = 1; len <= rest.length; len++) {
        const piece = rest.slice(0, len);
        if (piece.length > 1 && piece.startsWith('0')) break;
        if (acc === '') build(rest.slice(len), piece);
        else for (const op of ['+', '-', '*']) build(rest.slice(len), acc + op + piece);
      }
    };
    build(num, '');
    return found.sort();
  },
  format: (o) => (o.length === 0 ? 'No expression: an empty list.' : `${S(o.length)} expression(s): ${[...o].sort().join(', ')}`),
  teaching: {
    statement: 'You are given a string of digits and a target number. Insert +, − or × between some of the digits (digits with nothing between them join into one number) so that the expression, evaluated with × before + and −, equals the target. A number may not have a leading zero, though 0 by itself is fine. List every such expression, sorted in character order.',
    inputFormat: 'num: a string of digits. target: a whole number, possibly negative.',
    outputFormat: 'Every expression that equals the target, as text, sorted in character order; an empty list if there is none.',
    intuition: 'Build the expression left to right: choose how long the next number is, then which operator goes in front of it. Keep the running value and the last term, so that a × can take the last term back out and put it in again multiplied.',
    bruteForce: 'Give each gap one of four choices (join, +, −, ×), build all 4^(n−1) texts, discard those with a leading zero, and evaluate each one from scratch. Correct, but every expression is re-read to get its value.',
    optimal: 'Backtracking with (index, text, value, last term): + and − update the value directly, × uses value − last + last·x. Leading-zero numbers are never built. Still 4^(n−1) expressions in the worst case, but each step is O(1) apart from building the text.',
    edgeCases: ['A single digit: the only expression is the digit itself.', 'Zeros: "204" allows 2*0+4 and 20-4, but never 2*04.', 'A negative target, such as -10 for "234" (2-3*4).'],
    mistakes: ['Handling × as if it applied to the whole value so far, instead of only to the last term.', 'Allowing numbers like "05", or forbidding the single digit "0".', 'Putting an operator in front of the first number.'],
    hints: ['Before choosing an operator, what else must be chosen about the next number?', 'If the expression so far is 2+3 and you add *4, which part of the value changes?', 'When is a number with more than one digit not allowed?'],
    interview: 'Explain the four values carried by the recursion, and especially the value − last + last·x trick for ×. Mention the leading-zero rule and that results can overflow 32-bit integers in languages with fixed-size numbers, so use 64-bit arithmetic.',
  },
  examples: [
    { name: 'Two ways to make 8', raw: { num: '232', target: '8' }, why: 'Both 2*3+2 and 2+3*2 work; the sort puts the one starting 2* first.' },
    { name: 'A zero in the middle', raw: { num: '204', target: '4' }, why: 'The 0 may stand alone or end 20, but may not start 04; only 2*0+4 works.' },
    { name: 'One digit', raw: { num: '5', target: '5' }, why: 'The smallest input: the digit itself is the only expression.' },
    { name: 'Nothing works', raw: { num: '12', target: '5' }, why: 'None of 12, 1+2, 1-2, 1*2 is 5: an empty list.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, 5);
    const digits = Array.from({ length: len }, () => S(rand() < 0.2 ? 0 : randInt(rand, 1, 9))).join('');
    let target = randInt(rand, -20, 60);
    if (rand() < 0.6) {
      const ops = ['', '+', '-', '*'];
      const expr = [...digits].map((d, g) => (g === 0 ? '' : (ops[randInt(rand, 0, 3)] ?? '')) + d).join('');
      const v = evalExpr(expr);
      if (Math.abs(v) <= 99999) target = v;
    }
    return { num: digits, target: S(target) };
  },
};

/** Sheet order: 184–189. */
export const BACKTRACKING_2 = [wordSearch, nQueens, ratInMaze, mColoring, sudokuSolver, expressionAddOperators] as const;
