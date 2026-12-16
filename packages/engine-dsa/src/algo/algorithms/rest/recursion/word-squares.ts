import type { Parsed } from '../../../types.js';
import { randWord, textViz, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly words: string[];
}

const header = solveNote(
  'returns every word square that can be built from the words, in alphabetical order',
  'words',
  'A plain function with a recursive helper that places one row per call.',
  'Crossword and puzzle generators, and any search that fills a grid row by row under column rules.',
);

const byText = (a: ReadonlyArray<string>, b: ReadonlyArray<string>): number => (a.join(' ') < b.join(' ') ? -1 : a.join(' ') > b.join(' ') ? 1 : 0);

/** The square being filled, one word per row; the letters being compared are lit. */
function squarePic(v: Readonly<Record<string, unknown>>, input: In) {
  const sq = Array.isArray(v['square']) ? (v['square'] as unknown[]).filter((x): x is string => typeof x === 'string') : [];
  if (sq.length === 0) return textViz(input.words.map((w, r) => ({ label: `word ${S(r)}`, text: w })), 'letters');
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  const j = typeof v['j'] === 'number' ? v['j'] : null;
  const k = typeof v['k'] === 'number' ? v['k'] : null;
  return textViz(
    sq.map((w, r) => ({
      label: `row ${S(r)}`,
      text: w,
      hot: i !== null && j !== null ? (r === i ? [j] : r === j ? [i] : []) : k !== null && r < k ? [k] : [],
    })),
    'letters, by column',
  );
}

export const wordSquares = problem<In, string[][]>({
  id: 'word-squares',
  title: 'Word Squares',
  source: restCredit(639, 'Word Squares', [
    tufPage('word-squares', 'Word Squares'),
    doocs(425, 'Word Squares'),
    page('Code360: "Word Squares" (title differs slightly on the list; similar problem)', 'https://www.naukri.com/code360/problems/word-squares_1235203', 'related'),
    leetcode('word-squares', 425, 'Word Squares'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0639'],
  fields: [{ name: 'words', label: 'Words', hint: 'Different lowercase words, all the same length (1 to 4 letters), separated by commas or spaces. At most 8 words; with 3-letter words at most 5, with 4-letter words at most 3.' }],
  limits: '1–8 different words of one length from 1 to 4; (number of words)^(length) at most 125, so 3-letter words allow 5 and 4-letter words allow 3. (The original allows 1000 words; the brute force tries every choice of rows.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 1, max: 8, maxLen: 4 });
    if (!w.ok) return w;
    const words = w.input;
    const len = words[0]?.length ?? 0;
    for (const x of words) if (x.length !== len) return err('words', `"${x}" has ${S(x.length)} letters but "${words[0] ?? ''}" has ${S(len)}; all words must be the same length.`);
    if (new Set(words).size !== words.length) return err('words', 'Each word may be given only once.');
    if (words.length ** len > 125) return err('words', `${S(words.length)} words of ${S(len)} letters is too many to trace; use at most ${S(Math.floor(125 ** (1 / len) + 1e-9))}.`);
    return { ok: true, input: { words } };
  },
  oracle({ words }) {
    const len = words[0]?.length ?? 0;
    const out: string[][] = [];
    const total = words.length ** len;
    for (let code = 0; code < total; code++) {
      const rows: string[] = [];
      let c = code;
      for (let r = 0; r < len; r++) {
        rows.push(words[c % words.length] ?? '');
        c = Math.floor(c / words.length);
      }
      let ok = true;
      for (let r = 0; r < len; r++) for (let q = 0; q < len; q++) if (rows[r]?.[q] !== rows[q]?.[r]) ok = false;
      if (ok) out.push(rows);
    }
    return out.sort(byText);
  },
  format: (o) => JSON.stringify([...o].sort(byText)),
  pic: squarePic,
  brute: {
    name: 'Try every stack of words, then check the square',
    idea: 'Fill each of the L rows with any word (a word may be used again), giving words^L stacks, in alphabetical order because the words are sorted first. For each full stack, check that letter (i, j) equals letter (j, i) for every pair; keep the stacks that pass.',
    watch: ['square', 'i', 'j', 'w', 'res'],
    listing: `function solve({ words }) {
  const sorted = words.slice().sort();
  const L = sorted[0].length;
  const res = [];
  const square = [];
  function place() {
    if (square.length === L) {
      for (let i = 0; i < L; i++) {
        for (let j = i + 1; j < L; j++) {
          if (square[i][j] !== square[j][i]) return;
        }
      }
      res.push(square.slice());
      return;
    }
    for (const w of sorted) {
      square.push(w);
      place();
      square.pop();
    }
  }
  place();
  return res;
}`,
    notes: [
      header,
      N(2, 'Makes an alphabetically sorted copy of the words.', 'Filling rows in sorted order produces the squares already in alphabetical order.', 'slice copies; sort with no comparator orders strings alphabetically.', 'Sorting the answers at the end instead would also work.', 'Sorting the choices so a search emits results in order.'),
      N(3, 'Reads L, the word length, which is also the side of the square.', 'A square of L-letter words has L rows.', 'All words have the same length, so the first one tells it.', 'Passing L in as input would duplicate information.', 'Deriving a size from the data.'),
      N(4, 'Creates res, the list of squares found.', 'Each valid stack of rows is one answer.', 'An empty array, filled at the leaves.', 'Counting only would not give the squares.', 'Collecting results of an exhaustive search.'),
      N(5, 'Creates square, the rows placed so far.', 'The stack grows and shrinks as the search goes deeper and back.', 'An array used as a stack of words.', 'Passing a new array to each call avoids the undo but copies every time.', 'Shared state in backtracking.'),
      N(6, 'Declares place(): fill the remaining rows in every possible way.', 'Each call chooses the word for the next row.', 'square.length says which row is next.', 'L nested loops would only work for one fixed L.', 'Enumerating all sequences of a given length.'),
      N(7, 'Checks whether all L rows are filled.', 'A full stack is ready to be checked.', 'Compares square.length with L.', 'Checking partial stacks early is the optimal idea.', 'The leaf test of a generate-and-test search.'),
      N(8, 'Walks over each row i of the full stack.', 'Every pair of positions (i, j) and (j, i) must match.', 'i runs from 0 to L − 1.', 'Comparing whole rows with whole columns as strings is another way.', 'Checking a matrix for symmetry.'),
      N(9, 'Walks over each column j to the right of i.', 'Pairs with j < i were already compared the other way round, and j = i compares a letter with itself.', 'j runs from i + 1 to L − 1.', 'Starting j at 0 doubles the comparisons for no gain.', 'Upper-triangle symmetry check.'),
      N(10, 'Rejects the stack as soon as letter (i, j) differs from letter (j, i).', 'Row i and column i would then read differently, so it is not a word square.', 'square[i][j] is row i\'s letter j; square[j][i] is row j\'s letter i.', 'A flag set to false and checked after the loops does the same in more lines.', 'Early exit from a validation.'),
      N(13, 'Saves a copy of the square.', 'Every pair matched, so this stack reads the same across and down.', 'slice copies the rows, since square keeps changing.', 'Pushing square itself would store a reference that later becomes empty.', 'Recording a solution in backtracking.'),
      N(14, 'Returns after a full stack.', 'Nothing more can be placed.', 'A bare return to the caller.', 'Falling through would add a row past L.', 'Ending a leaf call.'),
      N(16, 'Tries each word as the next row.', 'Any word may go in any row, and words may repeat.', 'w runs over the sorted words.', 'Only words that fit the columns so far can lead anywhere; the optimal version uses that.', 'The branching loop of a generator.'),
      N(17, 'Places w as the next row.', 'Deeper calls see it as part of the square.', 'Appends the word with square.push(w).', 'Copying the array for each call avoids the pop.', 'The "choose" step of backtracking.'),
      N(18, 'Fills the remaining rows below w.', 'Every stack that starts this way is tried before the next word.', 'A recursive call.', 'An explicit stack of states would do the same.', 'The "explore" step of backtracking.'),
      N(19, 'Removes w again.', 'The next word must be tried in the same row.', 'Drops the last row with square.pop().', 'Forgetting the pop leaves rows from earlier tries.', 'The "unchoose" step of backtracking.'),
      N(22, 'Starts filling from row 0.', 'Every stack grows from the empty square.', 'One call to place explores everything.', 'Nothing simpler starts the search.', 'The first call of a recursive search.'),
      N(23, 'Returns the squares, already in alphabetical order.', 'Rows were filled from sorted words, so stacks came out sorted.', 'Returns res exactly as it was built.', 'A final sort would be needed with unsorted words.', 'Returning the results of a generator.'),
    ],
    complexity: { time: 'O(W^L · L²)', space: 'O(L)', reason: 'W words in L rows give W^L stacks, each checked with up to L²/2 comparisons; the recursion and the stack are L deep (output not counted).' },
  },
  optimal: {
    name: 'Backtracking with a prefix index: only words that fit the columns',
    idea: 'When rows 0 … k − 1 are placed, row k is already decided up to letter k: its first k letters must be letter k of each placed row (column k so far). Index every prefix of every word in a map (a trie does the same job), look up exactly the words that start with that prefix, and try only those. A square that cannot be finished is abandoned as soon as no word fits.',
    watch: ['w', 'p', 'key', 'byPrefix', 'k', 'prefix', 'square', 'res'],
    listing: `function solve({ words }) {
  const sorted = words.slice().sort();
  const L = sorted[0].length;
  const byPrefix = new Map();
  for (const w of sorted) {
    for (let p = 0; p <= L; p++) {
      const key = w.slice(0, p);
      if (!byPrefix.has(key)) {
        byPrefix.set(key, []);
      }
      byPrefix.get(key).push(w);
    }
  }
  const res = [];
  const square = [];
  function place(k) {
    if (k === L) {
      res.push(square.slice());
      return;
    }
    const prefix = square.map((row) => row[k]).join('');
    for (const w of byPrefix.get(prefix) ?? []) {
      square.push(w);
      place(k + 1);
      square.pop();
    }
  }
  place(0);
  return res;
}`,
    notes: [
      header,
      N(2, 'Makes an alphabetically sorted copy of the words.', 'Each prefix list is then sorted, so squares are found in alphabetical order.', 'slice copies; sort with no comparator orders strings alphabetically.', 'Sorting the answers at the end works too.', 'Sorting choices so a search emits results in order.'),
      N(3, 'Reads L, the word length and the side of the square.', 'The square has exactly L rows.', 'Every word has the same length, so the first one tells it.', 'Taking it as a separate input would duplicate data.', 'Deriving a size from the data.'),
      N(4, 'Creates byPrefix: for each prefix, the words that start with it.', 'Finding the words that fit a row becomes a single lookup.', 'A Map from prefix string to a list of words.', 'A trie stores the same thing as a tree of letters and shares common prefixes.', 'Prefix indexes for "all words starting with …" queries.'),
      N(5, 'Goes through each word.', 'Every word must be filed under all of its prefixes.', 'w runs over the sorted words.', 'Building lazily on first lookup is possible but harder to follow.', 'Building an index in one pass.'),
      N(6, 'Goes through each prefix length p, from 0 (empty) to L (the whole word).', 'Row k needs words by their first k letters, for every k from 0 to L − 1.', 'p runs from 0 to L.', 'Skipping p = 0 would need a special case for the first row.', 'Enumerating all prefixes of a string.'),
      N(7, 'Takes key, the first p letters of w.', 'It is the index entry w belongs under.', 'Takes w.slice(0, p), the first p letters.', 'Building it letter by letter saves copies for long words.', 'Computing prefixes.'),
      N(8, 'Checks whether this prefix has no list yet.', 'A new prefix needs an empty list before words can be added.', 'Asks the map with byPrefix.has(key).', 'get with ?? and set in one line works too but is harder to read.', 'Initialising a multimap entry.'),
      N(9, 'Starts an empty list for the new prefix.', 'The next line adds w to it.', 'Stores a new empty list with byPrefix.set(key, []).', 'A default-dict helper would hide this step.', 'Initialising a multimap entry.'),
      N(11, 'Files w under the prefix key.', 'A row needing this prefix may use w.', 'Appends to the list for key; words arrive in sorted order.', 'Storing only counts would not say which words fit.', 'Filling a prefix index.'),
      N(14, 'Creates res, the list of squares found.', 'Each completed square is one answer.', 'An empty array, filled when k reaches L.', 'Counting only would not give the squares.', 'Collecting results.'),
      N(15, 'Creates square, the rows placed so far.', 'The column letters needed for the next row come from it.', 'An array used as a stack.', 'A new array per call avoids the pop but copies each time.', 'Shared state in backtracking.'),
      N(16, 'Declares place(k): fill row k and all rows below it.', 'Each call settles one row.', 'k is the index of the row to fill.', 'Fixed nested loops only work for one length.', 'Row-by-row grid filling.'),
      N(17, 'Checks whether all L rows are placed.', 'Every row was chosen to match the columns, so the square is valid.', 'Compares k with L.', 'No final check is needed, unlike the brute force.', 'The leaf test of a pruned search.'),
      N(18, 'Saves a copy of the finished square.', 'square will keep changing as the search goes on.', 'slice copies the rows.', 'Pushing square itself would later be emptied by the pops.', 'Recording a solution in backtracking.'),
      N(19, 'Returns after a finished square.', 'There is no row k = L to fill.', 'A bare return to the caller.', 'Falling through would look up a prefix of length L.', 'Ending a leaf call.'),
      N(21, 'Builds prefix: letter k of every placed row, top to bottom.', 'Column k so far must equal row k so far, so this is how row k has to start.', 'map picks letter k from each row; join makes a string ("" for row 0).', 'Checking each candidate word letter by letter gives the same filter more slowly.', 'Deriving the constraint on the next choice from the choices so far.'),
      N(22, 'Tries each word that starts with prefix.', 'Only these words keep the square symmetric so far.', 'One Map lookup; ?? [] gives no choices when no word has that prefix.', 'Trying all words and rejecting most later is the brute force.', 'Pruned branching with an index.'),
      N(23, 'Places w as row k.', 'Deeper rows read their prefixes from it.', 'Appends the word with square.push(w).', 'A copy per call avoids the pop.', 'The "choose" step of backtracking.'),
      N(24, 'Fills the rows below.', 'Every square that starts this way is found before the next word.', 'A recursive call for row k + 1.', 'An explicit stack would do the same.', 'The "explore" step of backtracking.'),
      N(25, 'Removes w again.', 'The next candidate is tried in the same row.', 'Drops the last row with square.pop().', 'Forgetting it leaves old rows behind.', 'The "unchoose" step of backtracking.'),
      N(28, 'Starts with row 0, where every word fits the empty prefix.', 'Every square grows from the first row.', 'Calls place(0) with an empty square.', 'Nothing simpler starts the search.', 'The first call of a recursive search.'),
      N(29, 'Returns the squares in alphabetical order.', 'Candidates were always tried in sorted order.', 'Returns res exactly as it was built.', 'A final sort would be needed with unsorted lists.', 'Returning results of a pruned search.'),
    ],
    complexity: { time: 'O(W^L · L)', space: 'O(W · L²)', reason: 'In the worst case (every word fits every prefix) there are still W^L squares, each row costing O(L) to build its prefix; usually the index cuts almost every branch. The index stores each word under L + 1 prefixes of up to L letters.' },
  },
  teaching: {
    statement: 'You are given different lowercase words, all of the same length L. Stack L of them as the rows of a square (a word may be used in more than one row). The stack is a word square when, for every k, row k read left to right equals column k read top to bottom. Return every word square that can be made, as lists of rows, in alphabetical order.',
    inputFormat: 'words: different lowercase words of one common length, separated by commas or spaces.',
    outputFormat: 'A list of squares, each a list of L words from top row to bottom row, sorted alphabetically; an empty list if none exists.',
    intuition: 'A word square is a symmetric letter grid. Once the first k rows are fixed, the first k letters of row k are forced (they are column k so far). So the real question at each row is "which words start with this prefix?", and a prefix index (hash map or trie) answers it instantly.',
    bruteForce: 'Try all W^L stacks of words and check each for symmetry: O(W^L · L²).',
    optimal: 'Backtrack row by row, computing the forced prefix of the next row and trying only the words in the prefix index (map or trie). Worst case still O(W^L · L), but dead branches end immediately.',
    edgeCases: ['A single one-letter word: it forms a 1 × 1 square by itself.', 'One-letter words in general: every word is its own square.', 'No square possible: return an empty list.', 'A word may appear in several rows of the same square, e.g. a row repeated.'],
    mistakes: ['Not allowing a word to be reused in another row.', 'Saving square itself instead of a copy, so every saved answer ends up empty.', 'Building the prefix from the wrong letters (row k\'s letters instead of column k).', 'Forgetting the empty prefix, so the first row has no candidates.'],
    hints: ['After placing the first two rows of a 4 × 4 square, what do you already know about the third row?', 'How could you find all words starting with a given prefix without scanning the list?', 'Does the last row ever need a separate check?'],
    interview: 'Confirm that words may repeat and that all have the same length. Start with the generate-and-check idea, then show the forced prefix and a prefix map or trie. With 1000 words of length 4, the index is what makes it fast.',
  },
  examples: [
    { name: 'Three-letter square', raw: { words: 'tea, cat, pet, ate, ape' }, why: 'cat / ate / tea and cat / ape / tea read the same across and down; most stacks die at the second row because no word has the needed prefix.' },
    { name: 'Two-letter words, many squares', raw: { words: 'no, on, oh, ho' }, why: 'Six squares from four words; shows the answers coming out in alphabetical order without a final sort.' },
    { name: 'Four letters, rows reused', raw: { words: 'baba, abab, abba' }, why: 'Letter patterns rather than dictionary words: abab / baba / abab / baba and baba / abab / baba / abab are 4 × 4 squares that reuse rows; abba never fits.' },
    { name: 'No square at all', raw: { words: 'kit, max, dog' }, why: 'No word starts with the letter needed for the second row, so the answer is an empty list.' },
    { name: 'One one-letter word', raw: { words: 'z' }, why: 'The smallest case: "z" alone is a 1 × 1 word square.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, 4);
    const cap = [8, 8, 5, 3][len - 1] ?? 3;
    const count = randInt(rand, 1, cap);
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const set = new Set<string>();
    for (let t = 0; t < count * 4 && set.size < count; t++) set.add(randWord(rand, len, letters));
    return { words: [...set].join(', ') };
  },
});
