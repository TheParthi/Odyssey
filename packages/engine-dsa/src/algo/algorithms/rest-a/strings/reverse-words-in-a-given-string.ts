import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the words of s in reverse order, separated by exactly one space',
  's',
  'A plain function is enough; the answer is one new string.',
  'Reordering tokens: flipping a path, a sentence, or a "last, first" name list.',
);

const MAX = 40;

function parseText(raw: string | undefined, field: string): Parsed<string> {
  const s = raw ?? '';
  if (s.length === 0) return err(field, 'Enter some text with at least one word.');
  if (s.length > MAX) return err(field, `${String(s.length)} characters is over the limit of ${String(MAX)}.`);
  if (!/^[A-Za-z0-9 ]+$/.test(s)) return err(field, 'Only letters, digits and spaces are accepted.');
  if (s.trim().length === 0) return err(field, 'The text must contain at least one word, not only spaces.');
  return { ok: true, input: s };
}

const shown = (s: string): string => s.replace(/ /g, '·');
const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => from + k);

export const reverseWordsInAGivenString = problem<In, string>({
  id: 'reverse-words-in-a-given-string',
  title: 'Reverse words in a given string',
  source: restCredit(1073, 'Reverse words in a given string', [tufPage('reverse-words-in-a-given-string', 'Reverse words in a given string')]),
  family: 'string',
  catalogueIds: ['t1073'],
  fields: [{ name: 's', label: 'Text', hint: `1 to ${String(MAX)} characters: letters, digits and spaces, with at least one word. Extra spaces are allowed anywhere.` }],
  limits: `1–${String(MAX)} characters of letters, digits and spaces, at least one word. (The original allows up to 10,000; ${String(MAX)} keeps every step readable.)`,
  parse(raw): Parsed<In> {
    const s = parseText(raw['s'], 's');
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    return s.split(' ').filter((w) => w !== '').reverse().join(' ');
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const end = typeof v['end'] === 'number' ? v['end'] : null;
    const start = typeof v['start'] === 'number' ? v['start'] : null;
    const words = Array.isArray(v['words']) ? (v['words'] as string[]).join(' ') : '';
    const hot = end === null || end < 0 ? [] : start === null ? [end] : range(start, end);
    const done = end === null ? [] : range(end + 1, input.s.length - 1).filter((k) => input.s[k] !== ' ');
    const off = end === null ? [] : range(end + 1, input.s.length - 1).filter((k) => input.s[k] === ' ');
    return textViz(
      [
        { label: 's', text: shown(input.s), hot, done, off },
        { label: 'answer', text: shown(words) },
      ],
      'the text, spaces shown as ·',
    );
  },
  brute: {
    name: 'Build each word, prepend it to the answer',
    idea: 'Read the text left to right, gathering letters into the current word. Each time a word ends, glue it in front of the answer built so far. Every prepend copies the whole answer, so many words cost about n² character copies.',
    watch: ['i', 'word', 'result'],
    pic(v, input) {
      const i = typeof v['i'] === 'number' ? v['i'] : null;
      const word = typeof v['word'] === 'string' ? v['word'] : '';
      const result = typeof v['result'] === 'string' ? v['result'] : '';
      return textViz(
        [
          { label: 's', text: shown(input.s), hot: i === null || i >= input.s.length ? [] : [i], done: i === null ? [] : range(0, i - 1) },
          { label: 'word', text: word },
          { label: 'result', text: shown(result) },
        ],
        'the text, spaces shown as ·',
      );
    },
    listing: `function solve({ s }) {
  let result = '';
  let word = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== ' ') {
      word += s[i];
    } else if (word.length > 0) {
      result = result.length === 0 ? word : word + ' ' + result;
      word = '';
    }
  }
  if (word.length > 0) {
    result = result.length === 0 ? word : word + ' ' + result;
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Starts the answer, result, as an empty string.', 'Words are added to its front as they are completed.', 'An empty string means "no word placed yet".', 'Collecting words in an array and reversing it is the cleaner alternative.', 'Building an answer incrementally.'),
      N(3, 'Starts the current word as an empty string.', 'Letters are gathered here until a space ends the word.', 'An empty word means the scan is between words.', 'Slicing by start and end indices avoids building the word letter by letter.', 'Accumulating a token while scanning.'),
      N(4, 'Reads every character of s, left to right.', 'Every character is either part of a word or a separator.', 'i runs from 0 to the last index.', 'Splitting on spaces first hides this loop inside a library call.', 'A hand-written tokenizer.'),
      N(5, 'Checks whether this character is part of a word.', 'Anything but a space belongs to the current word.', 'Compares s[i] with a single space.', 'A regular expression test would also accept tabs, which the input never has.', 'Classifying a character.'),
      N(6, 'Adds the character to the current word.', 'The word keeps growing until a space ends it.', 'String += makes a new, one-letter-longer string.', 'Remembering the start index and slicing once is cheaper.', 'Growing a token.'),
      N(7, 'On a space, checks whether a word just ended.', 'Several spaces in a row must not create empty words.', 'word.length > 0 is true only right after a run of letters.', 'Splitting and filtering out empty strings handles the same case.', 'Ignoring repeated separators.'),
      N(8, 'Puts the finished word in front of the answer.', 'Later words must come first in the reversed answer.', 'The first word becomes the answer; later ones are joined with one space before it.', 'Prepending copies the whole answer each time; this is the slow part.', 'Reversing order by prepending.'),
      N(9, 'Empties the current word.', 'The next letter starts a new word.', 'Assigns the empty string.', 'Tracking a start index would make this a single number reset.', 'Resetting a token after it is used.'),
      N(12, 'Checks whether the text ended in the middle of a word.', 'No space follows the last word when there are no trailing spaces, so the loop never placed it.', 'word is non-empty only if the text ended on a letter.', 'Appending a space to s before the loop would avoid this repeat.', 'Flushing the last token after a scan.'),
      N(13, 'Puts the last word in front of the answer.', 'It is the last word of s, so it must come first.', 'Same rule as inside the loop.', 'A shared helper would avoid repeating this line.', 'Flushing the final token.'),
      N(15, 'Returns the reversed sentence.', 'Every word has been placed, in reverse order, with single spaces.', 'Leading and trailing spaces of s never reached the answer.', 'Trimming afterwards is unnecessary because no extra spaces were added.', 'Returning a built string.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each completed word is prepended, which copies the whole answer so far; with many short words that is about n²/2 character copies. The answer takes O(n) memory.' },
  },
  optimal: {
    name: 'Scan from the end with two pointers',
    idea: 'Walk from the right end of the text. Skip spaces to find the end of a word, walk left to its start, take that slice, and continue left of it. Words come out last-first, so collecting them in order and joining once gives the answer in O(n).',
    watch: ['words', 'end', 'start'],
    listing: `function solve({ s }) {
  const words = [];
  let end = s.length - 1;
  while (end >= 0) {
    while (end >= 0 && s[end] === ' ') {
      end--;
    }
    if (end < 0) {
      break;
    }
    let start = end;
    while (start > 0 && s[start - 1] !== ' ') {
      start--;
    }
    words.push(s.slice(start, end + 1));
    end = start - 1;
  }
  return words.join(' ');
}`,
    notes: [
      header,
      N(2, 'Creates words, the list of words found from right to left.', 'Taken from the end, they are already in the reversed order the answer needs.', 'An empty array; push adds to its end.', 'Building one string directly works too; one join at the end is simpler.', 'Collecting parts before one final join.'),
      N(3, 'Puts end on the last character of s.', 'The scan runs from right to left.', 's.length - 1 is the last valid index.', 'Scanning left to right would need a reverse at the end.', 'Starting a right-to-left scan.'),
      N(4, 'Repeats while characters remain to the left.', 'Each pass takes out at most one word.', 'end below 0 means the whole text was read.', 'A for loop fits badly because end jumps by a whole word.', 'The outer loop of a token scan.'),
      N(5, 'Skips spaces while moving left.', 'Spaces between, before or after words must not become empty words.', 'end >= 0 is checked first so s[end] is never read out of range.', 'Trimming the text first would still leave runs of inner spaces.', 'Skipping separators.'),
      N(6, 'Moves end one place left.', 'The character under it was a space.', 'A simple decrement.', 'Nothing else changes while skipping.', 'Advancing a pointer over separators.'),
      N(8, 'Checks whether only spaces were left.', 'Leading spaces in s leave no word to take.', 'end below 0 means the skip ran off the start.', 'Checking inside the inner loop would complicate it.', 'Stopping cleanly at the edge of the input.'),
      N(9, 'Stops the outer loop.', 'There are no more words to the left.', 'break leaves the while loop and goes to the return.', 'Letting the loop test fail would also work, but slice must not run first.', 'Leaving a loop early.'),
      N(11, 'Puts start on the word\'s last letter.', 'start will walk left to the word\'s first letter.', 'It begins equal to end.', 'Searching with lastIndexOf(\' \', end) does the same walk in a library call.', 'Marking the other end of a token.'),
      N(12, 'Moves left while the previous character is a letter or digit.', 'The word continues until a space or the start of the text.', 'start > 0 is checked first so s[start - 1] is never out of range.', 'Testing s[start] instead would step one place too far.', 'Finding a token\'s first character.'),
      N(13, 'Moves start one place left.', 'The character before it still belongs to the word.', 'A simple decrement.', 'Nothing else changes while walking the word.', 'Extending a token to the left.'),
      N(15, 'Adds the word s[start..end] to the list.', 'This is the next word in reversed order.', 'slice(start, end + 1) includes both ends.', 'slice(start, end) would cut off the last letter.', 'Cutting a token out of a string.'),
      N(16, 'Moves end to just left of the word.', 'The next pass looks for the word before this one.', 'start - 1 is a space or -1.', 'Setting end = start would take the same word again.', 'Continuing the scan after a token.'),
      N(18, 'Joins the words with single spaces.', 'The required output has exactly one space between words and none at the ends.', 'join(\' \') puts one space between neighbours only.', 'Adding spaces by hand risks a trailing space.', 'Assembling the final string once.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each character is passed by end or start a constant number of times, and the final join is linear. The list of words holds O(n) characters.' },
  },
  teaching: {
    statement: 'A line of text contains words made of letters and digits, separated by spaces. There may be extra spaces at the start, at the end, or several between words. Return a new line with the words in reverse order, separated by exactly one space and with no spaces at either end.',
    inputFormat: 's: a string of letters, digits and spaces containing at least one word.',
    outputFormat: 'One string: the words in reverse order, joined by single spaces.',
    intuition: 'A word is a maximal run of non-space characters. Reading the text from the right end meets the words in exactly the order the answer wants them, so each word can be cut out and collected as soon as both its ends are found.',
    bruteForce: 'Scan left to right building each word, and prepend every finished word to the answer: simple, but each prepend copies the answer, O(n²) in the worst case.',
    optimal: 'Two pointers from the right end: skip spaces, find the word\'s start, slice it, collect it; join once at the end. O(n) time, O(n) memory.',
    edgeCases: ['A single character such as "a" → "a".', 'Leading and trailing spaces → they disappear.', 'Several spaces between two words → exactly one space in the answer.', 'Only one word surrounded by spaces → that word alone.'],
    mistakes: ['Splitting on a single space and keeping the empty strings, which puts extra spaces in the answer.', 'Forgetting the last word when the text does not end with a space.', 'Reading s[-1] by checking the character before testing the index bound.'],
    hints: ['From which end of the text do the words appear in the order the answer needs?', 'What marks the start and the end of a word, and how do extra spaces fit in?'],
    interview: 'Ask whether extra spaces can occur and whether the result may keep them. Then the split–filter–reverse–join one-liner is fine; be ready to write the two-pointer scan by hand, and mention the in-place version (reverse the whole text, then each word) for a mutable character array.',
  },
  examples: [
    { name: 'Messy spacing', raw: { s: '  sky is   blue 42 ' }, why: 'Leading, trailing and repeated spaces all vanish: "42 blue is sky".' },
    { name: 'Clean sentence', raw: { s: 'cats chase mice' }, why: 'No extra spaces; the last word has no space after it, so the brute force flushes it after the loop.' },
    { name: 'Single character', raw: { s: 'a' }, why: 'The smallest input: one one-letter word comes back unchanged.' },
    { name: 'One word in spaces', raw: { s: '   Go2  ' }, why: 'Only one word, with digits and capitals, surrounded by spaces.' },
  ],
  generate(rand) {
    const letters = 'abcXYZ019';
    const count = randInt(rand, 1, 5);
    const words: string[] = [];
    for (let k = 0; k < count; k++) {
      let w = '';
      const len = randInt(rand, 1, 4);
      for (let c = 0; c < len; c++) w += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
      words.push(w);
    }
    let s = ' '.repeat(randInt(rand, 0, 2));
    words.forEach((w, k) => {
      s += (k === 0 ? '' : ' '.repeat(randInt(rand, 1, 3))) + w;
    });
    s += ' '.repeat(randInt(rand, 0, 2));
    return { s: s.slice(0, MAX).trim().length === 0 ? 'a' : s.slice(0, MAX) };
  },
});
