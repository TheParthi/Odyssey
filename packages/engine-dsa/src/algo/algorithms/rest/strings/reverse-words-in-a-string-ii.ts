import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string[];
}

const MAX_LEN = 16;
const LETTERS = 'abcdXY12';

const header = solveNote(
  'reverses the order of the words in the character array s, in place, and hands the same array back',
  's, the array of characters',
  'A plain function fits: the array is changed where it lies, so no object needs to keep state.',
  'Text tools that must rearrange a fixed buffer, such as an editor or an embedded device with no spare memory.',
);

function parseChars(raw: string | undefined): Parsed<In> {
  const v = (raw ?? '').trim();
  if (v.length === 0) return err('s', 'Enter at least one word of letters or digits.');
  if (v.length > MAX_LEN) return err('s', `${S(v.length)} characters is over the limit of ${S(MAX_LEN)}.`);
  if (!/^[A-Za-z0-9]+( [A-Za-z0-9]+)*$/.test(v)) return err('s', 's must be words of letters or digits separated by single spaces (no double spaces, no symbols).');
  return { ok: true, input: { s: v.split('') } };
}

/** The character array as it stands, with the cells being touched lit. */
function draw(v: Vars, input: In): Viz {
  const arr = Array.isArray(v['s']) ? (v['s'] as string[]) : Array.isArray(v['a']) ? (v['a'] as string[]) : input.s;
  const hot: number[] = [];
  if (typeof v['lo'] === 'number' && typeof v['hi'] === 'number') {
    if (v['lo'] < arr.length) hot.push(v['lo']);
    if (v['hi'] >= 0 && v['hi'] < arr.length) hot.push(v['hi']);
  } else if (typeof v['end'] === 'number' && v['end'] < arr.length) {
    hot.push(v['end']);
  } else if (typeof v['pos'] === 'number' && v['pos'] < arr.length) {
    hot.push(v['pos']);
  } else if (typeof v['i'] === 'number' && v['i'] < arr.length) {
    hot.push(v['i']);
  }
  const rows = [{ label: 's', text: arr.join(''), hot }];
  if (typeof v['cur'] === 'string' && v['cur'].length > 0) rows.push({ label: 'cur', text: v['cur'], hot: [] });
  return textViz(rows, 'the characters being read or written are lit');
}

export const reverseWordsInAStringIi = problem<In, string[]>({
  id: 'reverse-words-in-a-string-ii',
  title: 'Reverse Words in a String II',
  source: restCredit(459, 'Reverse Words in a String II', [
    tufPage('reverse-words-in-a-string-ii', 'Reverse Words in a String II'),
    doocs(186, 'Reverse Words in a String II'),
    leetcode('reverse-words-in-a-string-ii', 186, 'Reverse Words in a String II'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0459'],
  fields: [{ name: 's', label: 'Characters s', hint: `Words of letters or digits separated by single spaces, 1 to ${S(MAX_LEN)} characters in all. No space at either end.` }],
  limits: `1–${S(MAX_LEN)} characters: letters, digits and single spaces between words, none at the ends. (The original allows 100,000 characters; sixteen keeps every swap visible.)`,
  parse: (raw) => parseChars(raw['s']),
  oracle({ s }) {
    return s.join('').split(' ').reverse().join(' ').split('');
  },
  format: (o) => o.join(''),
  pic: draw,
  brute: {
    name: 'Copy the words out, then write them back reversed',
    idea: 'Read the characters once, cutting them into a separate list of words at every space. Then overwrite the array from the left with the words taken from last to first, putting one space between them. Simple, but the word list is a second copy of the whole input.',
    watch: ['i', 'cur', 'words', 'w', 'j', 'pos', 's'],
    listing: `function solve({ s }) {
  const words = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === ' ') {
      words.push(cur);
      cur = '';
    } else {
      cur += s[i];
    }
  }
  words.push(cur);
  let pos = 0;
  for (let w = words.length - 1; w >= 0; w--) {
    for (let j = 0; j < words[w].length; j++) {
      s[pos] = words[w][j];
      pos++;
    }
    if (w > 0) {
      s[pos] = ' ';
      pos++;
    }
  }
  return s;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list, words, for the words found.', 'The words must be stored somewhere before the array is overwritten.', 'Each finished word is pushed onto the end of this list.', 'Calling s.join("").split(" ") builds the same list in one hidden step.', 'Splitting text into tokens before rearranging them.'),
      N(3, 'Starts cur as the empty word being built.', 'Characters arrive one at a time and must be collected until a space ends the word.', 'cur grows by one character per non-space cell.', 'Remembering only the start index and slicing later saves the string building.', 'Accumulating a token character by character.'),
      N(4, 'Walks every index i of the array.', 'Every character belongs either to a word or is a separating space.', 'i runs from 0 to the last index.', 'A for…of loop over s reads the same characters without the index.', 'A single left-to-right tokenizing pass.'),
      N(5, 'Checks whether the character at i is a space.', 'A space closes the word built so far.', 'Compares the one-character string with a single space.', 'A regular expression test would also work but is heavier for one character.', 'Spotting a separator during tokenizing.'),
      N(6, 'Pushes the finished word onto words.', 'The space means cur now holds a complete word.', 'push appends cur to the end, keeping the original order.', 'Pushing to the front with unshift would reverse as we go, at a higher cost per call.', 'Closing a token at a separator.'),
      N(7, 'Clears cur for the next word.', 'The next character starts a new word.', 'Assigns the empty string.', 'Keeping a start index instead would avoid the reset.', 'Resetting an accumulator after a token ends.'),
      N(9, 'Adds the character to the word being built.', 'It is not a space, so it belongs to the current word.', 'String concatenation appends s[i] to cur.', 'Collecting into an array and joining later suits very long words.', 'Growing a token one character at a time.'),
      N(12, 'Pushes the last word onto words.', 'The final word has no space after it, so the loop never pushed it.', 'The same push as inside the loop, done once more after it.', 'Appending a sentinel space to the input would avoid this line but changes the input.', 'Flushing the last token after a tokenizing loop.'),
      N(13, 'Starts the write position pos at the first cell.', 'The reversed text is written over the array from the left.', 'pos moves right by one for every character written.', 'Building a new array and copying it back is the same idea with one more copy.', 'Overwriting a buffer from the start.'),
      N(14, 'Takes the words from the last one back to the first, w.', 'The last word must come first in the answer.', 'w counts down from words.length - 1 to 0.', 'Calling words.reverse() first and looping forwards gives the same order.', 'Visiting a list backwards.'),
      N(15, 'Walks every character j of word number w.', 'Each word is copied letter by letter into the array.', 'j runs over the positions of words[w].', 'A slice assignment is not available on plain arrays, so a loop is needed.', 'Copying a token into a buffer.'),
      N(16, 'Writes the character into the array at pos.', 'This is where the next character of the answer belongs.', 'An assignment into the input array, which is the in-place output.', 'Writing into a fresh array would leave the caller\'s array unchanged.', 'Writing output into a buffer.'),
      N(17, 'Moves pos to the next free cell.', 'The following character goes just after this one.', 'pos grows by one.', 'Computing pos from the word lengths would be harder to read.', 'Advancing a write cursor.'),
      N(19, 'Checks whether more words still follow.', 'Only words that are not the last one written need a space after them.', 'w > 0 means at least one earlier word remains to be written.', 'Writing a space after every word and trimming later would overflow the array.', 'Putting separators between items but not after the last.'),
      N(20, 'Writes a space at pos.', 'Words in the answer are separated by exactly one space, as in the input.', 'Assigns the space character into the array.', 'Copying the original space cells is not possible because they move.', 'Writing a separator into a buffer.'),
      N(21, 'Moves pos past the space.', 'The next word starts after the space.', 'pos grows by one.', 'Folding this into the line above with pos++ inside the index is harder to read.', 'Advancing a write cursor.'),
      N(24, 'Returns the same array s, now holding the reversed words.', 'The task changes s in place; returning it lets the result be shown.', 'Every cell has been overwritten, and the length is unchanged.', 'Returning words.reverse().join(" ") would not change s at all.', 'Ending an in-place rewrite.'),
    ],
    complexity: { time: 'O(N)', space: 'O(N)', reason: 'Every character is read once and written once, but the list of words holds a full second copy of the text.' },
  },
  optimal: {
    name: 'Reverse everything, then reverse each word',
    idea: 'Reversing the whole array puts the words in the right order but spells each one backwards. A second pass finds each word between spaces and reverses just that stretch, which spells it forwards again. Both passes only swap cells, so no extra memory is needed.',
    watch: ['s', 'start', 'end', 'a', 'lo', 'hi', 'tmp'],
    listing: `function solve({ s }) {
  reverse(s, 0, s.length - 1);
  let start = 0;
  for (let end = 0; end <= s.length; end++) {
    if (end === s.length || s[end] === ' ') {
      reverse(s, start, end - 1);
      start = end + 1;
    }
  }
  return s;
}
function reverse(a, lo, hi) {
  while (lo < hi) {
    const tmp = a[lo];
    a[lo] = a[hi];
    a[hi] = tmp;
    lo++;
    hi--;
  }
}`,
    notes: [
      header,
      N(2, 'Reverses the whole array from the first cell to the last.', 'Afterwards the last word sits first, though every word is spelled backwards.', 'Calls the helper with the bounds 0 and s.length - 1.', 'Reversing each word first and the whole array second gives the same result.', 'The first half of the "reverse twice" trick for rotating or reordering in place.'),
      N(3, 'Sets start to 0, the first cell of the first word.', 'Each word runs from start to the cell before the next space.', 'start is moved past each space as words are fixed.', 'Searching for the word start again each time would repeat work.', 'Tracking where the current token began.'),
      N(4, 'Walks end over every cell, plus one past the last.', 'The position just past the array acts as a final space, so the last word gets fixed too.', 'end runs from 0 to s.length inclusive.', 'Stopping at s.length - 1 would need an extra call after the loop for the last word.', 'Scanning for token boundaries with a virtual end marker.'),
      N(5, 'Checks whether end is at a space or past the end.', 'Either one marks the end of the current word.', 'The || stops early when end is past the array, so s[end] is never read there.', 'Appending a space to the array would avoid the first test but change its length.', 'Detecting the end of a token, including the last one.'),
      N(6, 'Reverses the word from start to end - 1.', 'This stretch was spelled backwards by the first reversal; reversing it again fixes it.', 'The helper swaps pairs from both ends of that stretch.', 'Copying the word out and back would use extra memory.', 'The second half of the "reverse twice" trick.'),
      N(7, 'Moves start to the cell after the space.', 'The next word begins right after this boundary.', 'end + 1 skips the single space.', 'Words are separated by exactly one space, so no loop is needed to skip more.', 'Starting the next token after a separator.'),
      N(10, 'Returns the same array s, now holding the reversed words.', 'The work happened in place; returning s lets the result be shown.', 'Every word was reversed twice, the whole order once.', 'Building a new array would break the "no extra memory" goal.', 'Ending an in-place rearrangement.'),
      N(12, 'Defines reverse(a, lo, hi), which flips the cells from lo to hi.', 'The same flip is needed for the whole array and for every word.', 'It changes the array a in place and returns nothing.', 'Array.prototype.reverse only flips a whole array, not a stretch.', 'A reusable in-place reversal helper.'),
      N(13, 'Keeps swapping while lo is left of hi.', 'When the two indices meet or cross, every pair has been swapped.', 'Each pass moves both indices one step inward.', 'A for loop over half the length does the same with more arithmetic.', 'The two-pointer squeeze of an in-place reversal.'),
      N(14, 'Saves the left character in tmp.', 'The next line overwrites a[lo], so its old value must be kept.', 'A plain copy of one character.', 'Destructuring [a[lo], a[hi]] = [a[hi], a[lo]] swaps in one line but builds a temporary array.', 'The first step of a three-step swap.'),
      N(15, 'Copies the right character into the left cell.', 'The left cell must receive its mirror partner.', 'Assigns a[hi] into a[lo].', 'Order matters: doing this before saving tmp would lose a[lo].', 'The middle step of a three-step swap.'),
      N(16, 'Puts the saved left character into the right cell.', 'This completes the swap of the two mirror cells.', 'Assigns tmp into a[hi].', 'Skipping it would duplicate one character and lose the other.', 'The last step of a three-step swap.'),
      N(17, 'Moves lo one cell to the right.', 'The pair at lo is done; the next pair is one step inside.', 'lo grows by one.', 'Moving only one index per pass would leave pairs unswapped.', 'Closing in from the left.'),
      N(18, 'Moves hi one cell to the left.', 'The pair at hi is done; the next pair is one step inside.', 'hi shrinks by one.', 'Moving both at once keeps the pairs mirrored.', 'Closing in from the right.'),
    ],
    complexity: { time: 'O(N)', space: 'O(1)', reason: 'Each cell is swapped once in the full reversal and once in its own word\'s reversal; only a few indices are stored.' },
  },
  teaching: {
    statement: 'You are given a sentence as an array of single characters. The words are made of letters or digits and are separated by exactly one space, with no spaces at the ends. Reverse the order of the words by changing the array itself, without building a second array for the answer. Here the changed array is shown as text.',
    inputFormat: 's: the sentence typed as text; it is turned into one array cell per character.',
    outputFormat: 'The array after the change, shown as the sentence it now spells.',
    intuition: 'Reversing all the characters puts the words in the right order but spells each word backwards. Reversing each word once more spells it forwards again. Two reversals, both done by swapping cells, give the answer in place.',
    bruteForce: 'Cut the characters into a list of words, then overwrite the array with the words from last to first: O(N) time but O(N) extra memory for the word list.',
    optimal: 'Reverse the whole array, then reverse each word between spaces: O(N) time and O(1) extra memory.',
    edgeCases: ['A single character such as "x" stays as it is.', 'A single word is reversed twice and comes back unchanged.', 'Two one-letter words "a b" swap to "b a".', 'Words of different lengths move to new positions, so copying cell by cell in place does not work.'],
    mistakes: ['Forgetting the last word, which has no space after it.', 'Swapping with the right index computed as s.length instead of s.length - 1.', 'Building a new array and returning it, when the task asks for the given array to change.'],
    hints: ['What does reversing the whole array do to the word order? And to each word\'s spelling?', 'After the full reversal, how can you fix the spelling of one word without touching the others?'],
    interview: 'Ask whether there can be extra spaces (here there cannot). State the O(N)-memory split-and-join idea, then give the double reversal. Mention that the same trick rotates an array in place by k steps.',
  },
  examples: [
    { name: 'Three words of different lengths', raw: { s: 'cats chase mice' }, why: 'The words move to new positions and must each be spelled forwards again: "mice chase cats".' },
    { name: 'A single character', raw: { s: 'x' }, why: 'The smallest input: one word of one letter, so the swap loop never runs.' },
    { name: 'Mixed letters and digits', raw: { s: 'go 2 Bed now' }, why: 'Four words including a digit and a capital letter; the answer is "now Bed 2 go".' },
    { name: 'Two one-letter words', raw: { s: 'a b' }, why: 'Only the full reversal swaps anything; each word is too short to change.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 4);
    const words: string[] = [];
    for (let k = 0; k < n; k++) {
      const len = randInt(rand, 1, 3);
      let w = '';
      for (let c = 0; c < len; c++) w += LETTERS[randInt(rand, 0, LETTERS.length - 1)] ?? 'a';
      words.push(w);
    }
    return { s: words.join(' ') };
  },
});
