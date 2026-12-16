import type { Parsed, Viz } from '../../../types.js';
import { randWord, wordList } from '../../basics/kit.js';
import { N, S, doocs, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly words: string[];
}

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const MAX_WORDS = 6;
const MAX_LEN = 6;

const header = solveNote(
  'returns true when every row k of the words reads the same as column k, and false otherwise',
  'words',
  'A plain function fits: the words are read and one true or false comes back.',
  'Checking that a table or matrix is symmetric across its main diagonal.',
);

/** The words as a square grid; the cell being checked and its mirror are on, missing cells are muted. */
function square(v: Vars, input: In): Viz {
  const size = Math.max(input.words.length, ...input.words.map((w) => w.length));
  const cells = Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => input.words[r]?.[c] ?? ''));
  const r = typeof v['r'] === 'number' ? v['r'] : null;
  const c = typeof v['c'] === 'number' ? v['c'] : null;
  const ok = r !== null && c !== null && r < size && c < size;
  const tones = cells.map((row, i) => row.map((x, j): Tone => (ok && ((i === r && j === c) || (i === c && j === r)) ? 'on' : x === '' ? 'muted' : 'plain')));
  return gridViz(cells, { tones, current: ok ? [r, c] : null, deps: ok ? [[c, r]] : [], rowLabels: cells.map((_, i) => `row ${S(i)}`), depsLabel: 'the mirror cell it must equal' });
}

export const validWordSquare = problem<In, boolean>({
  id: 'valid-word-square',
  title: 'Valid Word Square',
  source: restCredit(618, 'Valid Word Square', [
    tufPage('valid-word-square', 'Valid Word Square'),
    doocs(422, 'Valid Word Square'),
    leetcode('valid-word-square', 422, 'Valid Word Square'),
  ]),
  family: 'string',
  catalogueIds: ['t0618'],
  fields: [{ name: 'words', label: 'Words (rows)', hint: '1 to 6 words of lowercase letters, 1 to 6 letters each, separated by spaces or commas. Word k is row k.' }],
  limits: '1–6 words, each 1–6 lowercase letters. (The original allows 500 words of up to 500 letters; six keep the whole square drawable.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 1, max: MAX_WORDS, maxLen: MAX_LEN });
    if (!w.ok) return w;
    return { ok: true, input: { words: w.input } };
  },
  oracle({ words }) {
    const longest = Math.max(...words.map((w) => w.length));
    const size = Math.max(words.length, longest);
    for (let k = 0; k < size; k++) {
      const row = words[k] ?? '';
      const column = words
        .map((w) => w[k] ?? ' ')
        .join('')
        .trimEnd();
      if (row !== column) return false;
    }
    return true;
  },
  format: (o) => S(o),
  pic: square,
  brute: {
    name: 'Pad into a full square grid and compare mirrors',
    idea: 'Find the size of the smallest square that holds every word, pad every row (and the missing rows) with dots, then compare each cell with its mirror across the diagonal. Padding turns "missing" into an ordinary character, so one comparison covers both mismatches and ragged lengths, at the cost of building a whole grid.',
    watch: ['size', 'row', 'grid', 'r', 'c'],
    listing: `function solve({ words }) {
  let size = words.length;
  for (const w of words) {
    size = Math.max(size, w.length);
  }
  const grid = [];
  for (let r = 0; r < size; r++) {
    const row = words[r] ?? '';
    grid.push(row.padEnd(size, '.').split(''));
  }
  for (let r = 0; r < size; r++) {
    for (let c = r + 1; c < size; c++) {
      if (grid[r][c] !== grid[c][r]) {
        return false;
      }
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Starts the square size at the number of words.', 'The square needs at least one row per word.', 'size may grow below if a word is longer than the word count.', 'Taking only the longest word would miss extra rows with short words.', 'Sizing a container before filling it.'),
      N(3, 'Looks at every word w.', 'The longest word decides how many columns the square needs.', 'for…of over the words.', 'Math.max over a mapped list of lengths does the same in one line.', 'Finding a maximum in one pass.'),
      N(4, 'Grows size if this word is longer.', 'Every letter must fit inside the square.', 'Math.max keeps the larger of the two.', 'An if with an assignment is the same test written out.', 'Updating a running maximum.'),
      N(6, 'Starts the empty grid of characters.', 'Rows of equal length make every mirror cell exist.', 'One array of characters per row is pushed below.', 'Comparing the ragged words directly is the optimal version.', 'Normalising data into a regular shape before checking it.'),
      N(7, 'Builds rows 0 to size - 1.', 'The square has as many rows as columns.', 'r runs over every row index.', 'Building only words.length rows would leave mirror cells missing.', 'Filling a grid row by row.'),
      N(8, 'Takes word r, or an empty word if there is no such row.', 'Rows past the last word are entirely empty.', '?? supplies the empty string when words[r] is undefined.', 'A separate if for "past the end" would say the same in more lines.', 'Defaulting a missing entry.'),
      N(9, 'Pads the row with dots to the full size and stores its characters.', 'A dot marks "no letter here", so missing cells compare like any other.', 'padEnd adds dots on the right; split turns the text into characters.', 'Using a space works too; any character that is not a letter is safe.', 'Padding ragged rows into a rectangle.'),
      N(11, 'Visits every row r of the grid.', 'Every cell above the diagonal must be compared with its mirror.', 'r runs over every row index.', 'Comparing whole row and column strings is the oracle\'s way.', 'Scanning a square matrix.'),
      N(12, 'Visits the cells to the right of the diagonal in row r.', 'Each pair (r, c) and (c, r) needs checking only once, and the diagonal mirrors itself.', 'c starts at r + 1.', 'Starting c at 0 checks every pair twice and every diagonal cell once for nothing.', 'Visiting the upper triangle of a matrix.'),
      N(13, 'Checks whether the cell differs from its mirror.', 'Row r, column c must equal row c, column r in a word square.', 'Two reads of the grid, compared with !==.', 'Building column c as a string and comparing whole strings works too.', 'Testing symmetry cell by cell.'),
      N(14, 'Returns false at the first mismatch.', 'One wrong pair is enough to break the square.', 'return stops both loops at once.', 'A flag and break would need extra lines to leave two loops.', 'Failing fast in a validation.'),
      N(18, 'Returns true: every cell matched its mirror.', 'No pair differed, so each row reads the same as its column.', 'Reached only after both loops finish.', 'Counting mismatches would do more work for the same answer.', 'The end of a full validation.'),
    ],
    complexity: { time: 'O(s²)', space: 'O(s²)', reason: 'The padded grid has s × s cells for s = max(word count, longest word), and about half of them are compared.' },
  },
  optimal: {
    name: 'Check each letter against its mirror in place',
    idea: 'Walk over every letter that exists, word r at position c. Its mirror is word c at position r. If that mirror does not exist (no word c, or word c is too short) or holds a different letter, the square is broken. Checking only real letters needs no grid.',
    watch: ['n', 'r', 'w', 'c'],
    listing: `function solve({ words }) {
  const n = words.length;
  for (let r = 0; r < n; r++) {
    const w = words[r];
    for (let c = 0; c < w.length; c++) {
      if (c >= n || r >= words[c].length) {
        return false;
      }
      if (w[c] !== words[c][r]) {
        return false;
      }
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Notes the number of words, n.', 'A letter in column c needs a word c to mirror it, so c must be below n.', 'n is read once and reused in the inner test.', 'Reading words.length each time works equally well.', 'Caching a bound used inside a loop.'),
      N(3, 'Visits every row r, one per word.', 'Every letter of every word has a mirror to check.', 'r runs from 0 to n - 1.', 'Padding into a grid first is the brute force.', 'Scanning a ragged two-dimensional structure.'),
      N(4, 'Takes word r as w.', 'Its letters are the cells of row r.', 'A plain array read.', 'Indexing words[r][c] everywhere reads worse.', 'Naming the current row.'),
      N(5, 'Visits every letter position c of word r.', 'Only letters that exist need a mirror; missing cells are covered from the other side.', 'c runs from 0 to the word\'s length - 1.', 'Running c to the longest word needs the padded grid.', 'Visiting every real cell of a ragged row.'),
      N(6, 'Checks whether the mirror cell is missing.', 'Word r has a letter at c, so word c must exist and have a letter at r.', 'c >= n means there is no word c; r >= words[c].length means word c is too short. || stops early, so words[c] is never read out of range.', 'Comparing with undefined would also fail, but less clearly.', 'Bounds-checking a ragged array before reading it.'),
      N(7, 'Returns false because a letter has no mirror.', 'Row r is longer than column r, or the other way round.', 'return leaves both loops at once.', 'A flag and break would need extra lines to leave two loops.', 'Failing fast in a validation.'),
      N(9, 'Checks whether the letter differs from its mirror.', 'Row r, column c must equal row c, column r.', 'Both cells are known to exist by now.', 'Checking only c > r would halve the work but needs the length test both ways.', 'Testing symmetry cell by cell.'),
      N(10, 'Returns false at the first different letter.', 'One wrong pair is enough to break the square.', 'return leaves both loops at once.', 'Counting mismatches would do more work for the same answer.', 'Failing fast in a validation.'),
      N(14, 'Returns true: every letter matched its mirror.', 'No letter lacked a mirror and none differed, so every row equals its column.', 'Reached only after both loops finish.', 'Building the columns and comparing strings gives the same answer with more memory.', 'The end of a full validation.'),
    ],
    complexity: { time: 'O(L)', space: 'O(1)', reason: 'Each of the L letters in all the words is checked once against its mirror (at most n² for n words of length n); nothing is built.' },
  },
  teaching: {
    statement: 'You are given a list of words; word k is row k of a block of letters. The words may have different lengths. The block is a word square when, for every k, row k reads exactly the same as column k (the letters at position k of each word, from the top down, stopping where the column ends). Return true if the words form a word square and false otherwise.',
    inputFormat: 'words: one or more words of lowercase letters.',
    outputFormat: 'true if the words read the same across and down, otherwise false.',
    intuition: 'Row k equals column k for every k exactly when the block is symmetric across its diagonal: the letter at row r, column c equals the letter at row c, column r, and one exists only when the other does.',
    bruteForce: 'Pad all rows to a full square with a filler character and compare every cell with its mirror: O(s²) time and memory.',
    optimal: 'For each real letter words[r][c], check that words[c][r] exists and is equal: O(L) time for L letters, O(1) extra memory.',
    edgeCases: ['A single one-letter word → always a word square.', 'Words of different lengths can still form a square (for example "dog", "on", "g").', 'More words than the first word has letters → some column is too short and the answer is false.', 'Only lowercase letters appear, so any non-letter is a safe padding character.'],
    mistakes: ['Reading words[c][r] without checking that word c exists and is long enough.', 'Only checking letters that exist in row r, and forgetting that the mirror might exist when the letter does not (covered by visiting the mirror\'s own row).', 'Assuming all words have the same length.'],
    hints: ['Which cell must words[r][c] be equal to?', 'What should happen if that cell does not exist at all?'],
    interview: 'Restate the rule as symmetry across the diagonal, then handle ragged lengths explicitly. Mention the padded-grid version as the simple baseline.',
  },
  examples: [
    { name: 'Full square', raw: { words: 'cat, ace, tea' }, why: 'Each row reads the same as its column: c-a-t, a-c-e, t-e-a. Answer true.' },
    { name: 'Ragged but valid', raw: { words: 'dog, on, g' }, why: 'Words of lengths 3, 2, 1 still mirror each other exactly: true.' },
    { name: 'One letter differs', raw: { words: 'abc, bde, cfg' }, why: 'Row 1 ends with e but column 1 ends with f: false.' },
    { name: 'A letter with no mirror', raw: { words: 'ab, b, c' }, why: 'Word 2 has a letter in column 0, but word 0 has nothing at position 2: false.' },
    { name: 'Single letter', raw: { words: 'a' }, why: 'The smallest case: one word of one letter is a word square.' },
  ],
  generate(rand) {
    if (rand() < 0.5) {
      const s = randInt(rand, 1, MAX_WORDS);
      const g = Array.from({ length: s }, () => Array.from({ length: s }, () => 'a'));
      for (let i = 0; i < s; i++) {
        for (let j = i; j < s; j++) {
          const ch = randWord(rand, 1, 'abc');
          (g[i] as string[])[j] = ch;
          (g[j] as string[])[i] = ch;
        }
      }
      if (rand() < 0.4) {
        const i = randInt(rand, 0, s - 1);
        const j = randInt(rand, 0, s - 1);
        (g[i] as string[])[j] = 'z';
      }
      return { words: g.map((row) => row.join('')).join(', ') };
    }
    const n = randInt(rand, 1, MAX_WORDS);
    return { words: Array.from({ length: n }, () => randWord(rand, randInt(rand, 1, MAX_LEN), 'ab')).join(', ') };
  },
});
