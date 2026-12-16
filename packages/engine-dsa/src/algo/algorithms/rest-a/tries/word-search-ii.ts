import type { Parsed, Viz } from '../../../types.js';
import { randWord, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly board: string[];
  readonly words: string[];
}

const TITLE = 'Word Search II';
const MAX_R = 3;
const MAX_C = 4;
const MAX_LEN = 4;

const header = solveNote(
  'returns, in dictionary order, every listed word that can be traced on the board through side-by-side cells without reusing a cell',
  'board (one string per row) and words',
  'A plain function with inner helper functions; the recursion needs no class.',
  'Word games such as Boggle, where many words are hunted on one letter grid.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const str = (x: unknown): string | null => (typeof x === 'string' ? x : null);

/** The board: cells in use are shown with their letter and marked, the current cell is lit. */
function boardPic(v: Vars, input: In): Viz {
  const grid = Array.isArray(v['grid']) ? (v['grid'] as string[][]) : input.board.map((row) => row.split(''));
  const y = num(v['y']);
  const x = num(v['x']);
  const inside = y !== null && x !== null && y >= 0 && x >= 0 && y < input.board.length && x < (input.board[0] ?? '').length;
  const cells = input.board.map((row) => row.split(''));
  const tones = grid.map((row, r) => row.map((ch, c): 'plain' | 'on' | 'done' => (inside && r === y && c === x ? 'on' : ch === '#' ? 'done' : 'plain')));
  return gridViz(cells, { tones, current: inside && y !== null && x !== null ? [y, x] : null, depsLabel: 'cells on the current path are marked; the lit cell is being tried' });
}

/** The trie of the words while it is being built (optimal, lines 12–24). */
function triePic(v: Vars): Viz {
  const kids = Array.isArray(v['kids']) ? (v['kids'] as Array<Record<string, number>>) : [{}];
  const end = Array.isArray(v['end']) ? (v['end'] as string[]) : [''];
  const nodes: { id: number; ch: string; parent: number | null; end: number; prefix: number }[] = [{ id: 0, ch: '', parent: null, end: 0, prefix: 0 }];
  const parent: number[] = [-1];
  kids.forEach((links, id) => {
    for (const [ch, child] of Object.entries(links)) {
      parent[child] = id;
      nodes.push({ id: child, ch, parent: id, end: (end[child] ?? '') === '' ? 0 : 1, prefix: 0 });
    }
  });
  nodes.sort((a, b) => a.id - b.id);
  const path: number[] = [];
  let at = num(v['node']);
  while (at !== null && at >= 0 && path.length <= nodes.length) {
    path.unshift(at);
    at = at === 0 ? null : (parent[at] ?? null);
  }
  const word = str(v['w']) ?? '';
  const k = num(v['k']);
  const found = Array.isArray(v['found']) ? (v['found'] as string[]) : [];
  return { kind: 'trie', nodes, path, word, at: k !== null && k < word.length ? k : null, answers: found };
}

/** Every word readable along a path of different side-by-side cells, up to `maxLen` letters. */
function pathWords(board: string[], maxLen: number): Set<string> {
  const rows = board.length;
  const cols = (board[0] ?? '').length;
  const seen = new Set<string>();
  const used: boolean[][] = board.map((row) => row.split('').map((): boolean => false));
  const walk = (r: number, c: number, text: string): void => {
    const t = text + (board[r]?.[c] ?? '');
    seen.add(t);
    if (t.length === maxLen) return;
    (used[r] ?? [])[c] = true;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && used[nr]?.[nc] === false) walk(nr, nc, t);
    }
    (used[r] ?? [])[c] = false;
  };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) walk(r, c, '');
  return seen;
}

export const wordSearchII = problem<In, string[]>({
  id: 'word-search-ii',
  title: TITLE,
  source: xCredit('x051', TITLE, [
    page(`TakeUForward article: "${TITLE}"`, 'https://takeuforward.org/blogs/data-structure-and-algorithm/word-search-ii'),
    doocs(212, TITLE),
    leetcode('word-search-ii', 212, TITLE),
  ]),
  family: 'trie',
  catalogueIds: ['x051'],
  fields: [
    { name: 'board', label: 'Board rows', hint: `1 to ${S(MAX_R)} rows of lowercase letters, all the same length (1 to ${S(MAX_C)}), separated by commas, e.g. "cats, orea".` },
    { name: 'words', label: 'Words', hint: `1 to 4 different words of 1–${S(MAX_LEN)} lowercase letters, separated by commas or spaces.` },
  ],
  limits: `Board of 1–${S(MAX_R)} rows by 1–${S(MAX_C)} columns of letters a–z; 1–4 different words of 1–${S(MAX_LEN)} letters. (The original allows a 12 × 12 board, 30,000 words and words of up to 10 letters; a tiny board keeps the search readable step by step.)`,
  parse(raw): Parsed<In> {
    const rows = (raw['board'] ?? '').split(/[\s,]+/).filter((r) => r.length > 0);
    if (rows.length === 0) return err('board', 'Enter at least one row of letters, such as "cats".');
    if (rows.length > MAX_R) return err('board', `${S(rows.length)} rows is over the limit of ${S(MAX_R)}.`);
    for (const r of rows) {
      if (!/^[a-z]+$/.test(r)) return err('board', `Row "${r}" must be lowercase letters a–z only.`);
      if (r.length > MAX_C) return err('board', `Row "${r}" is longer than ${S(MAX_C)} letters.`);
      if (r.length !== (rows[0] ?? '').length) return err('board', 'Every row must have the same number of letters.');
    }
    const w = wordList(raw['words'], 'words', { min: 1, max: 4, maxLen: MAX_LEN });
    if (!w.ok) return w;
    if (new Set(w.input).size !== w.input.length) return err('words', 'Every word must be different; remove the repeated word.');
    return { ok: true, input: { board: rows, words: w.input } };
  },
  oracle({ board, words }) {
    const seen = pathWords(board, MAX_LEN);
    return words.filter((w) => seen.has(w)).sort((a, b) => (a < b ? -1 : 1));
  },
  format: (o) => JSON.stringify(o),
  pic: boardPic,
  brute: {
    name: 'Search the board separately for every word',
    idea: 'Take the words one at a time. For each, try every cell as a start and run a depth-first search that matches the word letter by letter, marking cells on the current path so none is used twice and unmarking them on the way back. Each word repeats the whole board search.',
    watch: ['grid', 'rows', 'cols', 'found', 'word', 'hit', 'i', 'r', 'c', 'y', 'x', 'k'],
    listing: `function solve({ board, words }) {
  const grid = board.map((row) => row.split(''));
  const rows = grid.length;
  const cols = grid[0].length;
  const found = [];
  let word = '';
  let hit = false;
  let i = 0;
  let r = 0;
  let c = 0;
  function dfs(y, x, k) {
    if (k === word.length) {
      return true;
    }
    if (y < 0 || x < 0 || y >= rows || x >= cols || grid[y][x] !== word[k]) {
      return false;
    }
    grid[y][x] = '#';
    hit = dfs(y + 1, x, k + 1) || dfs(y - 1, x, k + 1) || dfs(y, x + 1, k + 1) || dfs(y, x - 1, k + 1);
    grid[y][x] = board[y][x];
    return hit;
  }
  for (i = 0; i < words.length; i++) {
    word = words[i];
    hit = false;
    for (r = 0; r < rows && !hit; r++) {
      for (c = 0; c < cols && !hit; c++) {
        hit = dfs(r, c, 0);
      }
    }
    if (hit) {
      found.push(word);
    }
  }
  return found.sort();
}`,
    notes: [
      header,
      N(2, 'Copies the board into a grid of single letters.', 'Cells on the current path are overwritten with # and must be editable.', 'Each row string is split into an array of its letters.', 'Keeping a separate visited grid of booleans would leave the board untouched.', 'Grid searches that mark visited cells in place.'),
      N(3, 'Stores the number of rows.', 'The bounds test reads it on every call.', 'grid.length counts the rows.', 'Reading grid.length each time works the same.', 'Caching grid sizes for bounds checks.'),
      N(4, 'Stores the number of columns.', 'Every row has the same length, so row 0 gives it.', 'grid[0].length counts the letters of the first row.', 'Reading it per row would only matter for ragged grids.', 'Caching grid sizes for bounds checks.'),
      N(5, 'Starts the list of words found.', 'Each word that can be traced is added once.', 'A plain array, sorted at the end.', 'A set would also prevent repeats, but each word is searched only once here.', 'Collecting results of independent searches.'),
      N(6, 'Declares word, the word being searched for.', 'The search function compares letters of this word.', "let word = '' until the first word is read.", 'Passing the word into every call would add a parameter.', 'Shared state read by a recursive helper.'),
      N(7, 'Declares hit, whether the current search succeeded.', 'The loops stop as soon as a start cell works.', 'let hit = false; every call sets it just before returning it.', 'Returning without storing would need a local per call frame.', 'Carrying a search result back to the caller.'),
      N(8, 'Declares i, the word index.', 'i is watched, so it is declared once at the top.', 'let i = 0, reused by the word loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(9, 'Declares r, the start row.', 'r is watched, so it is declared once at the top.', 'let r = 0, reused by the row loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(10, 'Declares c, the start column.', 'c is watched, so it is declared once at the top.', 'let c = 0, reused by the column loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(11, 'Defines dfs: can the rest of the word, from letter k, be traced starting at cell (y, x)?', 'Each call matches one letter and asks its neighbours for the next one.', 'Recursion depth is at most the word length.', 'An explicit stack would avoid recursion but needs manual unmarking.', 'Depth-first search with backtracking on a grid.'),
      N(12, 'Checks whether every letter of the word is already matched.', 'Matching all letters means the word is on the board.', 'k equal to the word length means nothing is left.', 'Checking k === word.length - 1 after matching would also work, with more care.', 'The success base case of a backtracking search.'),
      N(13, 'Reports success for this path.', 'The whole word has been traced.', 'true travels back up through every call.', 'Recording the path here would let the cells be shown too.', 'Ending a successful search.'),
      N(15, 'Checks whether the cell is off the board, already used, or the wrong letter.', 'Any of these makes this cell a dead end for letter k.', 'Bounds first, so grid[y][x] is read only inside the board; a used cell holds # and never matches.', 'Checking the neighbour before calling would save calls but repeat the test four times.', 'The failure base case of a grid search.'),
      N(16, 'Reports that this cell cannot continue the word.', 'The caller will try its next neighbour.', 'false travels back to the caller.', 'Throwing would be far slower and harder to follow.', 'Pruning a dead branch.'),
      N(18, 'Marks the cell as used on the current path.', 'A word may not use the same cell twice.', 'The letter is replaced by #, which matches no letter.', 'A visited matrix of booleans would keep the grid intact.', 'In-place visited marks in backtracking.'),
      N(19, 'Tries the four neighbours for the next letter.', 'The next letter must sit right below, above, right or left of this cell.', '|| stops at the first neighbour that succeeds.', 'A direction array and a loop would do the same in more lines.', 'Exploring the four side-by-side moves of a grid.'),
      N(20, 'Puts the original letter back in the cell.', 'Other paths, and later words, may use this cell.', 'The letter is copied back from the unchanged board strings.', 'Saving the letter in a local before marking would also work.', 'Undoing a mark when backtracking.'),
      N(21, 'Returns whether any neighbour completed the word.', 'The caller only needs yes or no.', 'hit was set by line 19 after all child calls returned.', 'Returning the || expression directly would skip the unmark step.', 'Passing a result up a recursion.'),
      N(23, 'Takes the words one by one.', 'In this approach every word gets its own full search.', 'i runs over every index of words.', 'Searching for all words at once is what the trie approach does.', 'Repeating a search per query.'),
      N(24, 'Reads the word to search for.', 'dfs compares cells against it.', 'word = words[i].', 'Nothing simpler reads it.', 'Reading the current query.'),
      N(25, 'Resets hit for this word.', 'The previous word’s result must not stop this search.', 'hit = false before any start is tried.', 'Nothing else resets it.', 'Per-query resets.'),
      N(26, 'Tries every row as a start, until the word is found.', 'The first letter may be anywhere.', 'r runs over the rows while hit is false.', 'Searching on after success would only repeat the same answer.', 'Trying every start of a grid search.'),
      N(27, 'Tries every column in that row, until the word is found.', 'Together with r, every cell is a possible start.', 'c runs over the columns while hit is false.', 'Pre-checking the first letter here would skip some calls.', 'Trying every start of a grid search.'),
      N(28, 'Searches for the word starting at this cell.', 'dfs reports whether the whole word can be traced from here.', 'Starts at letter 0 of the word.', 'Nothing simpler starts the search.', 'Launching a backtracking search.'),
      N(31, 'Checks whether the word was found from some start.', 'Only found words go in the answer.', 'hit holds the last search’s result.', 'Nothing simpler tests it.', 'Acting on a search result.'),
      N(32, 'Adds the word to the answer.', 'It can be traced on the board.', 'found.push(word).', 'Nothing simpler records it.', 'Collecting results.'),
      N(35, 'Returns the found words in dictionary order.', 'A fixed order makes the answer easy to compare.', 'sort with no comparator orders strings letter by letter.', 'Returning them in input order is also valid if the caller accepts any order.', 'Normalising an any-order answer.'),
    ],
    complexity: { time: 'O(W·R·C·4·3^(L-1))', space: 'O(L)', reason: 'For each of W words every one of the R·C cells starts a search; the first step has 4 directions and each later step at most 3 (the cell just left is marked). The recursion is at most L calls deep.' },
  },
  optimal: {
    name: 'Put the words in a trie and search the board once',
    idea: 'Insert every word into a trie, storing the whole word at the node where it ends. Then start one depth-first search from every cell, moving through the trie together with the board: a cell is entered only if the trie has a child for its letter. Reaching a node that ends a word reports that word once and clears it, so shared prefixes are searched only once for all words.',
    watch: ['grid', 'kids', 'end', 'found', 'node', 'w', 'i', 'k', 'r', 'c', 'y', 'x', 'at', 'next'],
    pic(v, input, line) {
      return line >= 12 && line <= 24 ? triePic(v) : boardPic(v, input);
    },
    listing: `function solve({ board, words }) {
  const grid = board.map((row) => row.split(''));
  const kids = [{}];
  const end = [''];
  const found = [];
  let node = 0;
  let w = '';
  let i = 0;
  let k = 0;
  let r = 0;
  let c = 0;
  for (i = 0; i < words.length; i++) {
    w = words[i];
    node = 0;
    for (k = 0; k < w.length; k++) {
      if (kids[node][w[k]] === undefined) {
        kids[node][w[k]] = kids.length;
        kids.push({});
        end.push('');
      }
      node = kids[node][w[k]];
    }
    end[node] = w;
  }
  function step(y, x, at) {
    if (y < 0 || x < 0 || y >= grid.length || x >= grid[0].length) {
      return;
    }
    if (kids[at][grid[y][x]] !== undefined) {
      visit(y, x, kids[at][grid[y][x]]);
    }
  }
  function visit(y, x, next) {
    if (end[next] !== '') {
      found.push(end[next]);
      end[next] = '';
    }
    grid[y][x] = '#';
    step(y + 1, x, next);
    step(y - 1, x, next);
    step(y, x + 1, next);
    step(y, x - 1, next);
    grid[y][x] = board[y][x];
  }
  for (r = 0; r < grid.length; r++) {
    for (c = 0; c < grid[0].length; c++) {
      step(r, c, 0);
    }
  }
  return found.sort();
}`,
    notes: [
      header,
      N(2, 'Copies the board into a grid of single letters.', 'Cells on the current path are overwritten with # and must be editable.', 'Each row string is split into an array of its letters.', 'A separate visited grid would leave the letters untouched, at the cost of a second grid.', 'Grid searches that mark visited cells in place.'),
      N(3, 'Creates the trie as a list of child-link objects, starting with the root.', 'All words share one trie, so common prefixes are stored once.', 'kids[n] maps a letter to the number of the child node.', 'Node objects with pointers also work; numbered nodes are easier to draw.', 'Array-backed tries.'),
      N(4, 'Creates the per-node word slots, empty for the root.', 'A node where a word ends stores that word, ready to report.', "end[n] is the word ending at node n, or '' for none.", 'A boolean flag would need the letters on the path rebuilt to report the word.', 'Storing the full key at a trie leaf.'),
      N(5, 'Starts the list of found words.', 'Each word is reported the first time its node is reached.', 'A plain array, sorted at the end.', 'A set would hide repeats, but clearing end[] already prevents them.', 'Collecting search results.'),
      N(6, 'Declares node, the trie cursor for insertion.', 'Insertion walks one node per letter.', 'let node = 0, the root.', 'Nothing else tracks the insertion point.', 'Cursor variables for walking a tree.'),
      N(7, 'Declares w, the word being inserted.', 'w is watched, so it is declared once at the top.', "let w = '' until the first word is read.", 'Reading words[i] everywhere would be harder to follow.', 'Naming the current item.'),
      N(8, 'Declares i, the word index.', 'i is watched, so it is declared once at the top.', 'let i = 0, reused by the insertion loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(9, 'Declares k, the letter index.', 'k is watched, so it is declared once at the top.', 'let k = 0, reused by the letter loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(10, 'Declares r, the start row.', 'r is watched, so it is declared once at the top.', 'let r = 0, reused by the row loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(11, 'Declares c, the start column.', 'c is watched, so it is declared once at the top.', 'let c = 0, reused by the column loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(12, 'Inserts the words one by one.', 'The board search needs every word in the trie first.', 'i runs over every index of words.', 'Inserting lazily during the search is not possible: the search must know all words.', 'Building a trie from a word list.'),
      N(13, 'Reads the word to insert.', 'Its letters decide its path in the trie.', 'w = words[i], the next word in the list.', 'Nothing simpler reads it.', 'Reading the current item.'),
      N(14, 'Goes back to the root.', 'Every word’s path starts at the root.', 'node = 0, the root node number.', 'Nothing else restarts the walk.', 'Starting each trie insertion at the root.'),
      N(15, 'Follows the word letter by letter.', 'Each letter is one level deeper in the trie.', 'k runs over every index of w.', 'A recursive insert would add one call per letter.', 'Walking a word through a trie.'),
      N(16, 'Checks whether this letter has a child node yet.', 'A missing child must be created before it can be followed.', 'Looks up the letter in the node’s link object.', "The 'in' operator gives the same test.", 'Lazy creation of trie nodes.'),
      N(17, 'Links the letter to a new node number.', 'The new node will be the next slot of kids.', 'kids.length is the number the next pushed node receives.', 'A separate counter would hand out the same numbers.', 'Allocating a node in an array-backed tree.'),
      N(18, 'Adds the new node’s empty link object.', 'Its number must now exist as a slot in kids.', 'kids.push({}) creates the slot.', 'Nothing simpler creates it.', 'Allocating a node in an array-backed tree.'),
      N(19, 'Gives the new node an empty word slot.', 'end must stay the same length as kids.', "end.push('') keeps the arrays parallel.", 'A map keyed by node number would not need this, but costs lookups.', 'Keeping parallel arrays in step.'),
      N(21, 'Moves down to the child for this letter.', 'The rest of the word continues from there.', 'node = kids[node][w[k]].', 'Nothing simpler moves the cursor.', 'Descending a trie.'),
      N(23, 'Stores the whole word at its last node.', 'Reaching this node on the board means the word has been traced.', 'end[node] = w, the whole word.', 'A true/false flag would need the path letters to rebuild the word.', 'Marking word ends in a trie.'),
      N(25, 'Defines step: try to enter cell (y, x) from trie node at.', 'Each move first asks whether the cell exists and fits some word.', 'It only decides; the work of entering is done by visit.', 'One combined function would need local variables per frame.', 'Guarding moves in a grid search.'),
      N(26, 'Checks whether the cell is off the board.', 'A move past an edge cannot continue any word.', 'Four comparisons against the grid size.', 'Checking before each call would repeat the test four times in visit.', 'Bounds checks in grid searches.'),
      N(27, 'Gives up on a cell outside the board.', 'Nothing can be read there.', 'A bare return ends this call.', 'Returning a value is unnecessary: found is updated directly.', 'Pruning an impossible move.'),
      N(29, 'Checks that the trie continues with this cell’s letter.', 'If no word continues with it, the whole branch can be skipped. A used cell holds #, which is never a trie letter.', 'Looks up the letter in node at’s links.', 'A separate visited test is not needed because # has no child.', 'Trie pruning of a grid search.'),
      N(30, 'Enters the cell with the matching trie child.', 'The path so far plus this letter is a prefix of some word.', 'Passes the child node number to visit.', 'Recomputing the child inside visit would need the grid letter before it is marked.', 'Advancing the board and the trie together.'),
      N(33, 'Defines visit: the cell (y, x) has just been entered at trie node next.', 'It reports a finished word and explores the neighbours.', 'Marks, recurses into four neighbours, then unmarks.', 'Merging it with step would need per-frame locals.', 'Depth-first search with backtracking.'),
      N(34, 'Checks whether a word ends at this trie node.', 'The path traced so far spells that word.', "A non-empty end slot holds the word.", 'A boolean flag would need the path letters to rebuild the word.', 'Detecting a complete key during a trie walk.'),
      N(35, 'Adds the word to the answer.', 'It has just been traced on the board.', 'found.push(end[next]).', 'Nothing simpler records it.', 'Collecting results.'),
      N(36, 'Clears the word from its node.', 'The same word may be traceable from other paths; it must be reported only once.', "end[next] = '' makes later visits silent.", 'Checking found for repeats would cost a scan each time.', 'De-duplicating results in a trie search.'),
      N(38, 'Marks the cell as used on the current path.', 'A word may not use the same cell twice.', 'The letter is replaced by #, which has no trie child.', 'A visited grid of booleans would keep the letters intact.', 'In-place visited marks in backtracking.'),
      N(39, 'Tries the cell below.', 'The next letter may sit directly below.', 'step checks bounds and the trie before entering.', 'A direction loop would do all four in fewer lines.', 'Exploring the side-by-side moves of a grid.'),
      N(40, 'Tries the cell above.', 'The next letter may sit directly above.', 'step checks bounds and the trie before entering.', 'A direction loop would do all four in fewer lines.', 'Exploring the side-by-side moves of a grid.'),
      N(41, 'Tries the cell to the right.', 'The next letter may sit directly to the right.', 'step checks bounds and the trie before entering.', 'A direction loop would do all four in fewer lines.', 'Exploring the side-by-side moves of a grid.'),
      N(42, 'Tries the cell to the left.', 'The next letter may sit directly to the left.', 'step checks bounds and the trie before entering.', 'A direction loop would do all four in fewer lines.', 'Exploring the side-by-side moves of a grid.'),
      N(43, 'Puts the original letter back in the cell.', 'Other paths may use this cell.', 'The letter is copied back from the unchanged board strings.', 'Saving it in a local before marking would also work.', 'Undoing a mark when backtracking.'),
      N(45, 'Tries every row as a start.', 'A word may start anywhere.', 'r runs over the rows.', 'Starting only at cells whose letter begins some word is what step already checks.', 'Trying every start of a grid search.'),
      N(46, 'Tries every column in that row.', 'Together with r, every cell is a start.', 'c runs over the columns.', 'Nothing simpler covers every cell.', 'Trying every start of a grid search.'),
      N(47, 'Starts a search at this cell from the trie root.', 'One search finds every word starting here, all at once.', 'step checks the cell’s letter against the root’s children.', 'One search per word per cell is the brute force.', 'Launching a trie-guided search.'),
      N(50, 'Returns the found words in dictionary order.', 'A fixed order makes the answer easy to compare.', 'sort with no comparator orders strings letter by letter.', 'The input order is equally valid if any order is accepted.', 'Normalising an any-order answer.'),
    ],
    complexity: { time: 'O(S + R·C·4·3^(L-1))', space: 'O(S)', reason: 'Building the trie touches each of the S letters of all words once. The board search starts at R·C cells and, guided by the trie, follows at most 4 then 3 directions per level for at most L levels, shared by all words. The trie has at most S nodes.' },
  },
  teaching: {
    statement: 'You get a rectangular board of letters and a list of different words. A word can be traced if its letters appear in order along a path of cells where each cell touches the previous one on a side (up, down, left or right) and no cell is used twice in that word. Return every word of the list that can be traced.',
    inputFormat: 'board: rows of lowercase letters, all the same length. words: different lowercase words.',
    outputFormat: 'The traceable words, in dictionary order (an empty list if none).',
    intuition: 'Searching for each word separately repeats the same board walks for words that share a start such as "ca". Putting all words in a trie lets one walk follow every word at once, and stops as soon as the letters on the path start no word at all.',
    bruteForce: 'For every word, start a backtracking search at every cell: O(W·R·C·4·3^(L-1)).',
    optimal: 'Build a trie of the words, then run one trie-guided backtracking search from every cell, reporting and clearing each word when its end node is reached: O(S + R·C·4·3^(L-1)).',
    edgeCases: [
      'A one-letter word is found if that letter is anywhere on the board.',
      'A word that needs the same cell twice (such as "aba" on a board "ab") is not found.',
      'A word reachable from several starts must appear only once.',
      'A board of a single cell.',
      'No word can be traced → an empty list.',
    ],
    mistakes: [
      'Forgetting to unmark a cell after exploring it, which hides it from other paths.',
      'Reporting the same word twice when it can be traced along two paths.',
      'Allowing diagonal moves, which the problem does not allow.',
    ],
    hints: [
      'If "cat" and "car" are both listed, does the search for "ca" have to be done twice?',
      'What should the search do when the letters so far start no word in the list?',
      'How can a word be reported once even if two different paths spell it?',
    ],
    interview: 'Start from single-word search with backtracking, then point out the repeated work across words. The trie removes it. Mention clearing found words (and, as an extra, pruning trie branches that have no words left) to stop repeated work on large word lists.',
  },
  examples: [
    { name: 'Shared prefix, one word missing', raw: { board: 'cats, orea, dogs', words: 'cat, care, dog, sea' }, why: 'cat and care share the trie path c-a; no e touches an s, so sea is not on the board.' },
    { name: 'A cell cannot be used twice', raw: { board: 'ab', words: 'aba, ba' }, why: 'aba would need the a-cell twice, so only ba is found.' },
    { name: 'Found along several paths', raw: { board: 'ab, ba', words: 'ab' }, why: 'ab can be traced from both a-cells, but it is reported once.' },
    { name: 'Single cell, one-letter words', raw: { board: 'a', words: 'a, b' }, why: 'The smallest board: the one-letter word a is found, b is not.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, MAX_R);
    const cols = randInt(rand, 1, MAX_C);
    const letters = rand() < 0.3 ? 'abc' : 'abcd';
    const board = Array.from({ length: rows }, () => randWord(rand, cols, letters));
    const set = new Set<string>();
    const count = randInt(rand, 1, 4);
    for (let t = 0; t < count; t++) {
      if (rand() < 0.5) {
        let r = randInt(rand, 0, rows - 1);
        let c = randInt(rand, 0, cols - 1);
        const used = new Set<string>([`${S(r)},${S(c)}`]);
        let w = board[r]?.[c] ?? 'a';
        const len = randInt(rand, 1, MAX_LEN);
        while (w.length < len) {
          const moves = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([dr, dc]) => [r + dr, c + dc] as const).filter(([nr, nc]) => nr >= 0 && nc >= 0 && nr < rows && nc < cols && !used.has(`${S(nr)},${S(nc)}`));
          const pick = moves[randInt(rand, 0, moves.length - 1)];
          if (pick === undefined) break;
          [r, c] = pick;
          used.add(`${S(r)},${S(c)}`);
          w += board[r]?.[c] ?? 'a';
        }
        set.add(w);
      } else {
        set.add(randWord(rand, randInt(rand, 1, MAX_LEN), letters));
      }
    }
    return { board: board.join(', '), words: [...set].join(', ') };
  },
});
