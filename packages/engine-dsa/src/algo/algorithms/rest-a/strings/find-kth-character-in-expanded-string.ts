import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
  readonly k: number;
}

const header = solveNote(
  'returns the character standing at index k of the expanded text, where each letter is repeated by its place in its word',
  's and k',
  'A plain function is enough: the text and the index are the whole state.',
  'Answering "what is at position k" of a text that is too long to build, a common streaming question.',
);

const MAX_LEN = 16;
const MAX_WORD = 5;

/** The expanded text: inside every word the letter at place p (from 0) is written p + 1 times. */
function expand(s: string): string {
  return s.replace(/[a-z]+/g, (w) => [...w].map((c, p) => c.repeat(p + 1)).join(''));
}

function parseText(raw: string | undefined): Parsed<string> {
  const s = (raw ?? '').trim();
  if (s.length === 0) return err('s', 'Enter at least one lowercase word.');
  if (s.length > MAX_LEN) return err('s', `${S(s.length)} characters is over the limit of ${S(MAX_LEN)}.`);
  if (!/^[a-z]+( [a-z]+)*$/.test(s)) return err('s', 'Use lowercase letters a–z only, with exactly one space between words.');
  const long = s.split(' ').find((w) => w.length > MAX_WORD);
  if (long !== undefined) return err('s', `"${long}" is longer than ${S(MAX_WORD)} letters; keep words short so the expanded text stays readable.`);
  return { ok: true, input: s };
}

function wordStart(s: string, w: number): number {
  return s
    .split(' ')
    .slice(0, w)
    .reduce((acc, x) => acc + x.length + 1, 0);
}

export const findKthCharacterInExpandedString = problem<In, string>({
  id: 'find-kth-character-in-expanded-string',
  title: 'Find Kth Character in Expanded String',
  source: restCredit(1090, 'Find Kth Character in Expanded String', [tufPage('find-kth-character-in-expanded-string', 'Find Kth Character in Expanded String')]),
  family: 'string',
  catalogueIds: ['t1090'],
  fields: [
    { name: 's', label: 'Text s', hint: `Lowercase words with single spaces, at most ${S(MAX_LEN)} characters, each word at most ${S(MAX_WORD)} letters.` },
    { name: 'k', label: 'Index k', hint: 'A whole number from 0 up to (length of the expanded text) - 1.' },
  ],
  limits: `s: 1–${S(MAX_LEN)} characters, words of 1–${S(MAX_WORD)} lowercase letters; k a valid index of the expanded text. (The original allows s up to 100,000 characters, so the expanded text can be far too long to build.)`,
  parse(raw): Parsed<In> {
    const s = parseText(raw['s']);
    if (!s.ok) return s;
    const total = expand(s.input).length;
    const k = intValue(raw['k'], 'k', 0, total - 1);
    if (!k.ok) return err('k', `k must be a whole number from 0 to ${S(total - 1)} (the expanded text has ${S(total)} characters).`);
    return { ok: true, input: { s: s.input, k: k.input } };
  },
  oracle({ s, k }) {
    return expand(s)[k] ?? '';
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const t = expand(input.s);
    const i = typeof v['i'] === 'number' ? [v['i']] : [];
    const pos = typeof v['pos'] === 'number' && v['pos'] < t.length ? [v['pos']] : [];
    return textViz([
      { label: 's', text: input.s, hot: i },
      { label: 'expanded', text: t, hot: pos, done: [input.k] },
    ]);
  },
  brute: {
    name: 'Walk the expanded text one position at a time',
    idea: 'Go through s letter by letter, and for each letter step over its copies one by one (one copy for the first letter of a word, two for the second, and so on), counting positions until the count reaches k. Nothing is built, but every expanded position is visited, which can be about n² steps for long words.',
    watch: ['i', 'run', 'r', 'pos'],
    listing: `function solve({ s, k }) {
  let pos = 0;
  let run = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === ' ') {
      if (pos === k) {
        return ' ';
      }
      pos++;
      run = 0;
      continue;
    }
    run++;
    for (let r = 0; r < run; r++) {
      if (pos === k) {
        return s[i];
      }
      pos++;
    }
  }
}`,
    notes: [
      header,
      N(2, 'Starts pos, the index in the expanded text, at 0.', 'pos counts how many expanded characters have been passed so far.', 'It goes up by one for every copy of a letter and for every space.', 'Building the expanded text and indexing it would cost memory equal to its length.', 'Counting positions of a virtual sequence instead of storing it.'),
      N(3, 'Starts run, the place of the letter inside its word, at 0.', 'The number of copies a letter gets is its place in the word plus one.', 'run is raised before each letter and reset to 0 at each space.', 'Computing the place from the index of the last space works too but needs another variable.', 'Tracking a position that restarts at every separator.'),
      N(4, 'Visits each character of s from left to right, i.', 'The expanded text keeps the order of s, so its positions are met in order.', 'i runs from 0 to the last index of s.', 'Splitting into words first would need a second loop over the letters anyway.', 'The outer loop of any walk over a text.'),
      N(5, 'Checks whether the character is the space between two words.', 'A space is copied once and also resets the letter places for the next word.', 'Compares s[i] with a single space character.', 'Testing for "not a letter" would also work since only spaces and letters occur.', 'Handling separators differently from content.'),
      N(6, 'Checks whether this space sits exactly at index k.', 'If so, the answer is the space itself.', 'Compares the running position with k.', 'Waiting until pos passes k would need an extra step back.', 'Stopping a counted walk at the wanted index.'),
      N(7, 'Returns a space as the answer.', 'Index k landed on a separator of the expanded text.', 'The space appears once in the expanded text, exactly where it was.', 'Returning s[i] would return the same space character.', 'The rare answer where k points between two words.'),
      N(9, 'Moves pos past the space.', 'The space takes exactly one position in the expanded text.', 'pos grows by one.', 'Skipping this would shift every later position by one.', 'Counting a single-copy item in a virtual sequence.'),
      N(10, 'Resets run to 0 for the next word.', 'Letter places count from the start of each word.', 'The next letter will raise run to 1 and get one copy.', 'Forgetting the reset would give the next word ever longer runs.', 'Restarting a counter at a word boundary.'),
      N(11, 'Skips the letter handling below for this space.', 'A space has no copies to step over.', 'continue jumps to the next i straight away.', 'An else block around the letter code would work equally.', 'Ending one pass of a loop early.'),
      N(13, 'Raises run, the number of copies this letter gets.', 'The first letter of a word gets 1 copy, the second 2, and so on.', 'run grows by one for every letter of the word.', 'Storing the word index and subtracting gives the same count with more work.', 'Deriving a repeat count from the place in a group.'),
      N(14, 'Steps over the copies of this letter one at a time, r.', 'Each copy takes one position, and k may land on any of them.', 'r runs from 0 to run - 1.', 'Jumping by run at once is the faster idea used by the optimal approach.', 'Visiting each item of a virtual run.'),
      N(15, 'Checks whether this copy is at index k.', 'The copy at index k is the answer.', 'Compares pos with k before moving on.', 'Checking after pos++ would need pos - 1, which is easy to get wrong.', 'Stopping a counted walk at the wanted index.'),
      N(16, 'Returns the current letter.', 'Every copy of a letter is that same letter.', 's[i] is the letter whose copy is at index k.', 'Returning r or pos would give a position, not the character.', 'The usual end of the walk.'),
      N(18, 'Moves pos past this copy.', 'The copy took one position of the expanded text.', 'pos grows by one.', 'Adding run once after the loop would skip the check on each copy.', 'Counting copies one by one.'),
    ],
    complexity: { time: 'O(|t|)', space: 'O(1)', reason: 'Every position of the expanded text t is stepped over once, and a word of length L expands to L(L+1)/2 positions; only counters are stored.' },
  },
  optimal: {
    name: 'Skip whole words by their expanded size, then find the letter',
    idea: 'A word of length L expands to 1 + 2 + … + L = L(L+1)/2 characters. Subtract whole word sizes (and one for each space) from k until k falls inside a word, then find the place j whose block 1 + … + j covers what is left.',
    watch: ['w', 'len', 'size', 'rest', 'j'],
    pic(v, input) {
      const t = expand(input.s);
      const w = typeof v['w'] === 'number' ? v['w'] : null;
      const words = input.s.split(' ');
      const start = w === null ? 0 : wordStart(input.s, w);
      const hot = w === null || w >= words.length ? [] : typeof v['j'] === 'number' ? [start + v['j']] : Array.from({ length: words[w]?.length ?? 0 }, (_, x) => start + x);
      return textViz([
        { label: 's', text: input.s, hot },
        { label: 'expanded', text: t, done: [input.k] },
      ]);
    },
    listing: `function solve({ s, k }) {
  const words = s.split(' ');
  let rest = k;
  for (let w = 0; w < words.length; w++) {
    const len = words[w].length;
    const size = len * (len + 1) / 2;
    if (rest < size) {
      let j = 0;
      while ((j + 1) * (j + 2) / 2 <= rest) {
        j++;
      }
      return words[w][j];
    }
    rest -= size;
    if (rest === 0) {
      return ' ';
    }
    rest--;
  }
}`,
    notes: [
      header,
      N(2, 'Splits s into its words.', 'Each word expands on its own, and the spaces stay single.', 'split on one space works because words are separated by exactly one space.', 'Walking s by index with a word-length counter avoids the array but is harder to read.', 'Working group by group when each group has its own rule.'),
      N(3, 'Copies k into rest, the distance still to cover.', 'rest shrinks as whole words and spaces are skipped.', 'It starts at k and only ever goes down.', 'Keeping a running start position and comparing with k is the same idea mirrored.', 'Turning a global index into an offset inside one block.'),
      N(4, 'Visits the words in order, w.', 'Index k falls inside some word or on some space; they are met left to right.', 'w runs from the first word to the last.', 'A binary search over prefix sizes would be faster for many queries on one text.', 'Skipping blocks of known size.'),
      N(5, 'Reads the length of the current word, len.', 'The expanded size of a word depends only on its length.', 'words[w].length counts its letters.', 'Counting letters one by one would repeat the brute force.', 'Getting the one number a formula needs.'),
      N(6, 'Computes the expanded size of the word, size.', 'Letter places 1, 2, …, len add up to len(len + 1)/2.', 'The triangle-number formula, exact in whole numbers since len(len + 1) is even.', 'Adding 1 + 2 + … + len in a loop gives the same value more slowly.', 'Sizing a block from a sum formula.'),
      N(7, 'Checks whether index k lands inside this word.', 'If rest is smaller than the word\'s size, the answer is one of its letters.', 'rest is the offset from the start of this word\'s block.', 'Using <= would wrongly include the first position after the block.', 'Deciding whether a target is in the current block.'),
      N(8, 'Starts the letter place j at 0, the first letter.', 'The first letter covers offsets 0 only; later letters cover longer stretches.', 'j will move right until its block covers rest.', 'Solving the quadratic j(j+1)/2 <= rest with a square root works but invites rounding errors.', 'Locating an offset among growing blocks.'),
      N(9, 'Checks whether the blocks up to letter j end at or before rest.', 'Letters 0 … j take (j + 1)(j + 2)/2 positions; if that is still <= rest, the answer is further right.', 'The triangle number of j + 1 is the first offset after letter j\'s copies.', 'Subtracting each letter\'s count from rest would also work.', 'Scanning cumulative sizes until one passes the target.'),
      N(10, 'Moves to the next letter of the word.', 'Letter j ends before offset rest, so the answer is a later letter.', 'j grows by one, to the next letter.', 'A binary search on j is overkill for words this short.', 'Advancing through blocks.'),
      N(12, 'Returns the letter at place j of the word.', 'Offset rest lies among the copies of that letter.', 'words[w][j] is that letter.', 'Building the word\'s expansion to read one character would waste space.', 'Answering from the located block.'),
      N(14, 'Subtracts the whole word\'s expanded size from rest.', 'The answer lies after this word, so its positions are skipped in one go.', 'rest decreases by size.', 'Stepping over each copy is what the brute force did.', 'Skipping a block of known size.'),
      N(15, 'Checks whether rest now points at the space after this word.', 'Right after a word comes one space, at offset 0 of what remains.', 'rest === 0 means index k is that space.', 'Checking the space before the word instead would need a special first word.', 'Catching separators between blocks.'),
      N(16, 'Returns a space as the answer.', 'Index k landed on a separator.', 'The space appears once in the expanded text.', 'Returning words[w] would be the word, not the character.', 'The rare answer where k points between two words.'),
      N(18, 'Skips the single space after the word.', 'The next word starts one position after this word\'s block.', 'rest decreases by one.', 'Folding the space into size (size + 1) works except for the last word.', 'Accounting for a one-character separator.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each word is handled once and the letter search inside the found word is at most its length; the split words take O(n) memory (O(1) with index walking).' },
  },
  teaching: {
    statement: 'A line of text s has lowercase words separated by single spaces. Expand it: inside each word, the first letter is written once, the second letter twice, the third three times, and so on, while each space stays a single space. Given an index k (counting from 0) that is valid in the expanded text, return the character at that index.',
    inputFormat: 's: lowercase words separated by exactly one space, no leading or trailing spaces. k: a whole number, 0 <= k < length of the expanded text.',
    outputFormat: 'One character (a letter, or a space if k points at a separator).',
    intuition: 'The expanded text can be huge, but its shape is simple: a word of length L becomes a block of L(L+1)/2 characters. Jump over whole blocks until k falls inside one, then find which letter\'s copies cover the leftover offset.',
    bruteForce: 'Walk the expanded text position by position, counting until k: O(length of the expanded text) time, O(1) memory.',
    optimal: 'Subtract each word\'s triangle-number size (and 1 per space) from k; inside the right word, move j until the cumulative size 1 + … + (j + 1) passes the offset: O(n) time.',
    edgeCases: ['s is a single letter → k must be 0 and the answer is that letter.', 'k points at a space between two words → the answer is a space.', 'k is the last index → the answer is the last letter of the last word.', 'With s up to 100,000 characters the expanded text can be billions long, so building it is not an option.'],
    mistakes: ['Repeating letters by their place in the whole text instead of restarting at each word.', 'Forgetting that the space between words takes one position.', 'Using <= instead of < when testing whether k falls inside a block.'],
    hints: ['How many characters does a word of length L turn into?', 'If k is past the first word\'s block and its space, what is k measured from the start of the second word?'],
    interview: 'Ask whether spaces are copied and whether k is 0-based. Start from "build it and index", then point out the expanded size is quadratic per word and switch to block skipping with the triangle-number formula; mention 64-bit sizes for long words.',
  },
  examples: [
    { name: 'Letter in the second word', raw: { s: 'ab cde', k: '7' }, why: '"ab" becomes "abb" (3 characters), then the space, so index 7 is offset 3 of "cddeee", the first copy of e; the inner letter search moves past c and d.' },
    { name: 'Index on the space', raw: { s: 'hi yo', k: '3' }, why: '"hi" expands to "hii" (indices 0–2), so index 3 is the single space.' },
    { name: 'One letter only', raw: { s: 'z', k: '0' }, why: 'The smallest input: the expanded text is "z" itself.' },
    { name: 'Inside one long word', raw: { s: 'abcd', k: '9' }, why: 'The block is "abbcccdddd" (10 characters); index 9 is the last copy of d.' },
  ],
  generate(rand) {
    const words = randInt(rand, 1, 3);
    const parts: string[] = [];
    for (let w = 0; w < words; w++) {
      const len = randInt(rand, 1, 4);
      let x = '';
      for (let c = 0; c < len; c++) x += 'abcdefgh'[randInt(rand, 0, 7)] ?? 'a';
      parts.push(x);
    }
    const s = parts.join(' ');
    const total = expand(s).length;
    return { s, k: S(randInt(rand, 0, total - 1)) };
  },
});
