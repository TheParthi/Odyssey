import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX = 30;
const POOL = 'abcdeXY19.,!-';

const header = solveNote(
  'returns how many words s contains, a word being a run of characters with no space in it',
  's, the text to count',
  'A plain function fits: one string in, one number out.',
  'Word counters in editors, or checking that a form field holds at most so many words.',
);

/** The text exactly as typed (spaces kept), printable ASCII only, 1 to MAX characters. */
function parseText(raw: string | undefined): Parsed<In> {
  const s = raw ?? '';
  if (s.length === 0) return err('s', 'Enter some text: at least one character (spaces alone are allowed).');
  if (s.length > MAX) return err('s', `${String(s.length)} characters is over the limit of ${String(MAX)}.`);
  if (!/^[\x20-\x7e]+$/.test(s)) return err('s', 's may hold English letters, digits, spaces and printable symbols only (no tabs or line breaks).');
  return { ok: true, input: { s } };
}

function draw(v: Vars, input: In): Viz {
  const hot = typeof v['i'] === 'number' && v['i'] < input.s.length ? [v['i']] : [];
  const rows = [{ label: 's', text: input.s, hot }];
  if (typeof v['cur'] === 'string') rows.push({ label: 'cur', text: v['cur'], hot: [] });
  if (Array.isArray(v['words'])) {
    const ws = v['words'].map((w) => (typeof w === 'string' ? w : '')).join('|');
    rows.push({ label: 'words', text: ws, hot: [] });
  }
  return textViz(rows, 'the character being read is lit; finished words are separated by |');
}

export const countTheNumberOfWordsInAGivenString = problem<In, number>({
  id: 'count-the-number-of-words-in-a-given-string',
  title: 'Count the Number of Words in a Given String',
  source: restCredit(868, 'Count the Number of Words in a Given String', [tufPage('count-the-number-of-words-in-a-given-strin', 'Count the Number of Words in a Given String')]),
  family: 'string',
  catalogueIds: ['t0868'],
  fields: [{ name: 's', label: 'Text s', hint: '1 to 30 characters: letters, digits, symbols and spaces. Spaces at the ends are kept.' }],
  limits: '1–30 printable ASCII characters; only the space separates words. (The original allows up to 100000.)',
  parse: (raw) => parseText(raw['s']),
  oracle({ s }) {
    return s.split(/ +/).filter((w) => w !== '').length;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Cut the text into words, then count them',
    idea: 'Read the text and actually build each word: add non-space characters to the current word, and at every space (and at the end) save the current word if it is not empty. The answer is how many words were saved. Correct, but it stores every word, O(n) extra memory, when only a count is wanted.',
    watch: ['words', 'cur', 'i'],
    listing: `function solve({ s }) {
  const words = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === ' ') {
      if (cur.length > 0) {
        words.push(cur);
      }
      cur = '';
    } else {
      cur += s[i];
    }
  }
  if (cur.length > 0) {
    words.push(cur);
  }
  return words.length;
}`,
    notes: [
      header,
      N(2, 'Makes an empty list for the finished words, words.', 'Every complete word is saved here; its length is the answer.', 'An array that grows with push.', 'Only the count is needed, so a number would do: that is the faster method.', 'Collecting pieces of a split.'),
      N(3, 'Starts the word being read as empty, cur.', 'Characters are added until a space ends the word.', 'cur grows one character at a time.', 'Remembering only the start index of the word avoids building it.', 'Accumulating the current token of a scan.'),
      N(4, 'Reads every position i of s.', 'Each character either extends a word or separates two.', 'i runs from 0 to s.length - 1.', 's.split(" ") does this cutting in one library call.', 'A single left-to-right scan.'),
      N(5, 'Checks whether this character is a space.', 'A space ends whatever word is being read.', 'Compares s[i] with a single space.', 'Treating tabs as separators too would need a wider test; this problem has only spaces.', 'Detecting a separator.'),
      N(6, 'Checks that a word was actually being read.', 'Several spaces in a row, or spaces at the start, leave cur empty.', 'cur.length > 0 means at least one character was collected.', 'Saving empty words and filtering them later gives the same count with more memory.', 'Ignoring empty tokens between repeated separators.'),
      N(7, 'Saves the finished word.', 'It is one complete word of the text.', 'push adds cur at the end of words.', 'Increasing a counter here instead is the whole optimisation.', 'Emitting a completed token.'),
      N(9, 'Clears cur for the next word.', 'The space separates words, so the next character starts afresh.', 'cur becomes the empty string.', 'Clearing only when a word was saved gives the same result.', 'Resetting an accumulator after a separator.'),
      N(11, 'Adds the character to the current word.', 'Every non-space character belongs to a word.', 'String append with +=.', 'Storing indices instead of characters saves copying.', 'Growing the current token.'),
      N(14, 'After the scan, checks for a word still being read.', 'A word at the very end has no space after it to save it.', 'cur is non-empty exactly when s ends with a non-space character.', 'Adding a space to the end of s first would avoid this extra test.', 'Flushing the last token after a scan.'),
      N(15, 'Saves the last word.', 'Without this, a text ending in a word would be counted one short.', 'push adds cur to words.', 'Forgetting this line is the classic off-by-one of tokenizers.', 'Emitting a final token.'),
      N(17, 'Returns how many words were saved.', 'The question asks only for the count.', 'words.length is the number of non-empty words.', 'Returning words itself would answer "what are the words".', 'Measuring the result of a split.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass over n characters, but every word is copied and stored, up to n characters of extra memory.' },
  },
  optimal: {
    name: 'Count the places where a word starts',
    idea: 'Each word has exactly one first character: a non-space character that is either at index 0 or right after a space. Count those positions in one pass and keep nothing else. Same O(n) time as cutting the text; the gain is memory, O(1) instead of O(n).',
    watch: ['count', 'i'],
    listing: `function solve({ s }) {
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== ' ' && (i === 0 || s[i - 1] === ' ')) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the number of words found at 0, count.', 'Text made only of spaces has no words, so 0 is the right start.', 'count grows by one at each word start.', 'Storing the words themselves is the slower method above.', 'A running counter.'),
      N(3, 'Reads every position i of s.', 'Any position might be where a word starts.', 'i runs from 0 to s.length - 1.', 'A while loop that jumps over whole words works too, with more pointer care.', 'A single left-to-right scan.'),
      N(4, 'Checks whether a word starts at i.', 'A word starts at a non-space character with no non-space character just before it.', 'i === 0 is tested before s[i - 1], so index -1 is never read.', 'Counting spaces instead fails on repeated or edge spaces.', 'Spotting the boundaries of runs.'),
      N(5, 'Counts one more word.', 'Every word has exactly one start, so each is counted once.', 'count grows by one.', 'Counting word ends (non-space followed by space or end) gives the same total.', 'Counting events during a scan.'),
      N(8, 'Returns the number of word starts.', 'That equals the number of words.', 'count is 0 when s holds only spaces.', 'Returning count - 1 or + 1 to "fix" edges is a sign the start test is wrong.', 'Returning a tally.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass with a constant amount of work per character, and only a counter is kept.' },
  },
  teaching: {
    statement: 'Given a piece of text, count its words. A word is a maximal run of characters that contains no space; letters, digits and symbols all belong to words. Spaces may appear at the start, at the end, or several in a row, and they never form a word themselves.',
    inputFormat: 's: text of 1 or more printable characters (letters, digits, symbols and spaces).',
    outputFormat: 'One whole number: how many words s contains (0 if it holds only spaces).',
    intuition: 'Counting words is the same as counting where words begin: a non-space character whose left neighbour is a space or the start of the text.',
    bruteForce: 'Cut the text into words, keeping each one in a list, and return the list\'s length: O(n) time, O(n) memory.',
    optimal: 'Count positions that start a word in a single pass: O(n) time, O(1) memory.',
    edgeCases: ['Only spaces → 0 words.', 'A single character that is not a space → 1 word.', 'Spaces before the first word, after the last, or several between words.', 'Symbols such as "--" count as a word, since they contain no space.'],
    mistakes: ['Answering "number of spaces + 1", which is wrong with repeated, leading or trailing spaces.', 'Forgetting the last word when the text does not end with a space.', 'Reading s[i - 1] at i = 0.'],
    hints: ['How many characters of a word have a space (or nothing) on their left?', 'What should text made only of spaces return?'],
    interview: 'Ask what counts as a separator (only spaces, or tabs and line breaks too) and whether punctuation splits words. Then give the word-start count; mention split + filter as the quick library version.',
  },
  examples: [
    { name: 'Messy spacing', raw: { s: '  mint  tea, 2 cups ' }, why: 'Spaces at both ends and doubled spaces in the middle: 4 words, not the number of spaces plus one.' },
    { name: 'Only spaces', raw: { s: '    ' }, why: 'No word starts anywhere, so the answer is 0.' },
    { name: 'One character', raw: { s: 'x' }, why: 'The smallest input: one word that ends at the end of the text, with no space after it.' },
    { name: 'Symbols form words', raw: { s: 'go -- now!' }, why: '"--" holds no space, so it is a word of its own: 3 words.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const spaceRate = rand() < 0.15 ? 1 : rand() * 0.5;
    let s = '';
    for (let k = 0; k < n; k++) s += rand() < spaceRate ? ' ' : (POOL[randInt(rand, 0, POOL.length - 1)] ?? 'a');
    return { s };
  },
});
