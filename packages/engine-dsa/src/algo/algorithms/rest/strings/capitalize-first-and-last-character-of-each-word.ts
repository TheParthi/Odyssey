import type { Parsed, Viz } from '../../../types.js';
import { randWord, textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 20;

const header = solveNote(
  'returns s with the first and the last letter of every word in capitals, other letters unchanged',
  's, the sentence',
  'A plain function fits: one sentence in, one sentence out, nothing kept between calls.',
  'Formatting headings or labels where the edges of each word must stand out.',
);

function parseSentence(raw: string | undefined): Parsed<In> {
  const v = (raw ?? '').trim();
  if (v.length === 0) return err('s', 'Enter at least one word of letters.');
  if (v.length > MAX_LEN) return err('s', `${S(v.length)} characters is over the limit of ${S(MAX_LEN)}.`);
  if (!/^[A-Za-z]+( [A-Za-z]+)*$/.test(v)) return err('s', 's must be words of letters A–Z or a–z separated by single spaces (no double spaces, digits or symbols).');
  return { ok: true, input: { s: v } };
}

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['a'])) {
    const a = v['a'].filter((x): x is string => typeof x === 'string');
    const hot = typeof v['i'] === 'number' && v['i'] < a.length ? [v['i']] : [];
    return textViz([{ label: 'a', text: a.join(''), hot }], 'the character being checked is lit');
  }
  const rows: { label: string; text: string; hot: number[] }[] = [{ label: 's', text: input.s, hot: [] }];
  if (typeof v['word'] === 'string') rows.push({ label: 'word', text: v['word'], hot: v['word'].length > 0 ? [0, v['word'].length - 1] : [] });
  if (Array.isArray(v['fixed'])) rows.push({ label: 'fixed', text: v['fixed'].filter((x): x is string => typeof x === 'string').join(' '), hot: [] });
  return textViz(rows, 'the two edge letters of the current word are lit');
}

export const capitalizeFirstAndLastCharacterOfEachWord = problem<In, string>({
  id: 'capitalize-first-and-last-character-of-each-word',
  title: 'Capitalize First and Last Character of Each Word',
  source: restCredit(711, 'Capitalize First and Last Character of Each Word', [
    tufPage('capitalize-first-and-last-character-of-each-word', 'Capitalize First and Last Character of Each Word'),
  ]),
  family: 'string',
  catalogueIds: ['t0711'],
  fields: [{ name: 's', label: 'Sentence s', hint: `Words of letters separated by single spaces, 1 to ${S(MAX_LEN)} characters in all, no space at either end.` }],
  limits: `1–${S(MAX_LEN)} characters: letters and single spaces between words, none at the ends. (The original allows 100,000 characters; twenty keeps every step visible.)`,
  parse: (raw) => parseSentence(raw['s']),
  oracle({ s }) {
    return s.replace(/\b[A-Za-z]|[A-Za-z]\b/g, (c) => c.toUpperCase());
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Split into words, rebuild each, join',
    idea: 'Cut the sentence into words at the spaces. For each word, capitalise its first letter and its last letter and keep the middle as it is (a one-letter word just becomes a capital), then glue the words back together with single spaces.',
    watch: ['words', 'fixed', 'w', 'word', 'first', 'middle', 'last'],
    listing: `function solve({ s }) {
  const words = s.split(' ');
  const fixed = [];
  for (let w = 0; w < words.length; w++) {
    const word = words[w];
    if (word.length === 1) {
      fixed.push(word.toUpperCase());
    } else {
      const first = word[0].toUpperCase();
      const middle = word.slice(1, -1);
      const last = word[word.length - 1].toUpperCase();
      fixed.push(first + middle + last);
    }
  }
  return fixed.join(' ');
}`,
    notes: [
      header,
      N(2, 'Cuts the sentence into a list of words at every space.', 'Each word is changed on its own, so it helps to have them apart.', 'split(" ") works because words are separated by exactly one space.', 'Scanning characters and spotting edges avoids the extra lists.', 'Tokenising text into words.'),
      N(3, 'Starts fixed, the list of finished words.', 'Changed words are collected here before being glued back.', 'An empty array that grows with push.', 'Writing back into words[w] would reuse the same list.', 'Collecting transformed items.'),
      N(4, 'Walks the words by their index w.', 'Every word needs its edges capitalised.', 'w runs from 0 to the last word.', 'words.map with a small function does the same in one expression.', 'Transforming every item of a list.'),
      N(5, 'Takes word number w as word.', 'The tests and slices below all work on this one word.', 'A plain read from the list.', 'A for…of loop gives the word directly.', 'Naming the current item.'),
      N(6, 'Checks whether the word has a single letter.', 'Then its first and last letter are the same one, and slicing the middle would go wrong.', 'Compares the length with 1.', 'For one letter, slice(1, -1) is empty and the letter would be written twice.', 'Handling the smallest case separately.'),
      N(7, 'Adds the one letter in capitals.', 'A one-letter word is both its first and its last letter.', 'toUpperCase turns it into a capital; a capital stays as it is.', 'Nothing else is needed for one letter.', 'Finishing the special case.'),
      N(9, 'Capitalises the first letter, first.', 'The first letter of every word must be a capital.', 'word[0] is the first letter; toUpperCase makes it a capital.', 'charAt(0) is the same read.', 'Changing one edge of a token.'),
      N(10, 'Keeps the letters between the edges, middle, unchanged.', 'Only the two edge letters change; the rest stay exactly as typed.', 'slice(1, -1) drops the first and last letters; a two-letter word gives an empty middle.', 'Lower-casing the middle would change letters the task leaves alone.', 'Taking the inside of a string.'),
      N(11, 'Capitalises the last letter, last.', 'The last letter of every word must be a capital too.', 'word[word.length - 1] is the last letter.', 'word.at(-1) reads it more briefly in newer JavaScript.', 'Changing the other edge of a token.'),
      N(12, 'Adds the rebuilt word to fixed.', 'The three pieces together form the finished word.', 'Concatenation in order: first, middle, last.', 'Building it straight into the answer string would skip the list.', 'Reassembling a token from parts.'),
      N(15, 'Joins the finished words with single spaces.', 'The answer keeps the original spacing, one space between words.', 'join(" ") puts one space between neighbours and none at the ends.', 'Adding spaces by hand risks one at the end.', 'Turning a list of words back into a sentence.'),
    ],
    complexity: { time: 'O(N)', space: 'O(N)', reason: 'Every character is copied a few times (split, slices, join), a constant number per character; the word lists hold a second copy of the text.' },
  },
  optimal: {
    name: 'One pass, looking at each character\'s neighbours',
    idea: 'A letter is the first of its word if it is at the start or follows a space, and the last of its word if it is at the end or comes before a space. Walk the characters once and capitalise exactly those letters.',
    watch: ['a', 'i', 'starts', 'ends'],
    listing: `function solve({ s }) {
  const a = s.split('');
  for (let i = 0; i < a.length; i++) {
    const starts = i === 0 || a[i - 1] === ' ';
    const ends = i === a.length - 1 || a[i + 1] === ' ';
    if (a[i] !== ' ' && (starts || ends)) {
      a[i] = a[i].toUpperCase();
    }
  }
  return a.join('');
}`,
    notes: [
      header,
      N(2, 'Copies the characters of s into an array a.', 'JavaScript strings cannot be changed, but an array cell can.', 'split("") gives one cell per character.', 'Building a new string character by character works too.', 'Editing text character by character.'),
      N(3, 'Walks every position i.', 'Each character is judged once from its neighbours.', 'i runs from 0 to the last index.', 'Jumping from space to space would need two pointers.', 'A single left-to-right pass.'),
      N(4, 'Works out starts: is i the first letter of a word?', 'A word begins at the very start or right after a space.', 'i === 0 is tested first, so a[i - 1] is never read before the start.', 'Keeping a flag "previous was a space" carries the same fact forward.', 'Spotting the start of a token from its left neighbour.'),
      N(5, 'Works out ends: is i the last letter of a word?', 'A word ends at the very end or right before a space.', 'i === a.length - 1 is tested first, so a[i + 1] is never read past the end.', 'Looking ahead is needed here; one look is enough.', 'Spotting the end of a token from its right neighbour.'),
      N(6, 'Checks that a[i] is a letter at a word\'s edge.', 'Only edge letters change; spaces and middle letters stay.', 'The space test comes first, then either edge test.', 'Spaces are never edges here, since words are single-spaced, but the test makes it explicit.', 'Choosing which items a rule applies to.'),
      N(7, 'Makes that letter a capital.', 'The task asks for capital edge letters.', 'toUpperCase leaves an existing capital unchanged.', 'Subtracting 32 from the character code works only for lowercase letters.', 'Changing one item in place.'),
      N(10, 'Joins the characters back into the answer.', 'Every edge letter is now a capital.', 'join("") glues the cells with nothing between them.', 'Returning the array would not be a string.', 'Turning a character array back into text.'),
    ],
    complexity: { time: 'O(N)', space: 'O(N)', reason: 'Each character is read once with its two neighbours; the array copy holds N characters, needed because strings cannot be changed in place.' },
  },
  teaching: {
    statement: 'Given a sentence of words separated by single spaces, turn the first letter and the last letter of every word into capitals. All other letters stay exactly as they are, and a word of one letter simply becomes that letter in capitals.',
    inputFormat: 's: words made of English letters (either case), separated by single spaces, with no space at either end.',
    outputFormat: 'The sentence with each word\'s first and last letter in capitals; every other character unchanged.',
    intuition: 'Whether a letter is at the edge of a word depends only on its two neighbours: a space (or the end of the text) on the left means it starts a word, on the right means it ends one.',
    bruteForce: 'Split into words, rebuild each from its capitalised first letter, unchanged middle and capitalised last letter, then join: O(N) time with several copies of the text.',
    optimal: 'One pass over the characters, capitalising those whose left or right neighbour is a space or the end: O(N) time, one array copy.',
    edgeCases: ['A single letter "q" becomes "Q".', 'A two-letter word has no middle: both letters become capitals.', 'Letters that are already capitals stay capitals.', 'At the 100,000-character original limit, anything quadratic such as rebuilding the whole string per word is too slow.'],
    mistakes: ['Lower-casing the middle letters, which the task does not ask for.', 'Writing a one-letter word twice by taking first + middle + last.', 'Reading a[i - 1] at i = 0 or a[i + 1] at the end without checking the bounds first.'],
    hints: ['How can you tell from its neighbours that a letter starts a word?', 'What is special about a word with only one letter?'],
    interview: 'Ask whether middle letters should be lowered (here they stay). Either approach is linear; the one-pass version shows bounds care. Mention that in languages with mutable strings or a StringBuilder the copy can be avoided.',
  },
  examples: [
    { name: 'Words of many lengths', raw: { s: 'a big orange kite' }, why: 'A one-letter word, a short word and longer ones: "A BiG OrangE KitE".' },
    { name: 'A single letter', raw: { s: 'q' }, why: 'The smallest s: one word of one letter becomes "Q".' },
    { name: 'Capitals already present', raw: { s: 'hELLo up' }, why: 'Existing capitals in the middle stay; the edges become capitals: "HELLO UP".' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 4);
    const words: string[] = [];
    for (let k = 0; k < n; k++) words.push(randWord(rand, randInt(rand, 1, 4), 'abcdeXYZ'));
    return { s: words.join(' ') };
  },
});
