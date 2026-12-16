import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 16;

const header = solveNote(
  'returns s with every space character taken out and all other characters kept in order',
  's, the text to clean',
  'A plain function fits: one string goes in, one new string comes out, and nothing is stored between calls.',
  'Cleaning typed input: phone numbers, card numbers, codes pasted with stray spaces.',
);

const shown = (s: string): string => s.replace(/ /g, '␣');

function draw(v: Vars, input: In): Viz {
  if (typeof v['t'] === 'string') {
    const t = v['t'];
    const k = typeof v['k'] === 'number' && v['k'] >= 0 ? [v['k']] : [];
    return textViz([{ label: 't', text: shown(t), hot: k }], 'the lit cell is the first space still left; ␣ marks a space');
  }
  const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? v['i'] : null;
  const done = i === null ? [] : Array.from({ length: i }, (_, j): number => j);
  const kept = Array.isArray(v['kept']) ? v['kept'].map((x) => S(x)).join('') : '';
  return textViz(
    [
      { label: 's', text: shown(input.s), hot: i === null ? [] : [i], done },
      { label: 'kept', text: shown(kept) },
    ],
    'top: the text, lit at the character being read; bottom: the characters kept so far',
  );
}

function parseText(raw: string | undefined): Parsed<In> {
  const s = raw ?? '';
  if (s.length === 0) return err('s', 'Enter some text: at least one character (a single space is fine).');
  if (s.length > MAX_LEN) return err('s', `${S(s.length)} characters is over the limit of ${S(MAX_LEN)}.`);
  if (!/^[\x20-\x7e]+$/.test(s)) return err('s', 'Only plain keyboard characters (letters, digits, punctuation and spaces) are accepted.');
  return { ok: true, input: { s } };
}

export const removeAllSpaces = problem<In, string>({
  id: 'remove-all-spaces',
  title: 'Remove All Spaces',
  source: restCredit(1443, 'Remove All Spaces', [tufPage('remove-all-spaces', 'Remove All Spaces')]),
  family: 'string',
  catalogueIds: ['t1443'],
  fields: [{ name: 's', label: 'Text s', hint: `1 to ${S(MAX_LEN)} keyboard characters; spaces anywhere, even only spaces.` }],
  limits: `1–${S(MAX_LEN)} printable keyboard characters, spaces included. (The original allows up to 100,000 characters per string and 100,000 in total per test file; sixteen keeps every character visible.)`,
  parse: (raw) => parseText(raw['s']),
  oracle({ s }) {
    return s.split(' ').join('');
  },
  format: (o) => JSON.stringify(o),
  pic: draw,
  brute: {
    name: 'Find a space, cut it out, repeat',
    idea: 'While the text still holds a space, find the first one and rebuild the text from the part before it and the part after it. Each cut copies the whole remaining text, so a text full of spaces costs about n copies of length n: O(n²), far too slow for 100,000 characters.',
    watch: ['t', 'k'],
    listing: `function solve({ s }) {
  let t = s;
  let k = t.indexOf(' ');
  while (k !== -1) {
    t = t.slice(0, k) + t.slice(k + 1);
    k = t.indexOf(' ');
  }
  return t;
}`,
    notes: [
      header,
      N(2, 'Copies the text into t, the version that gets cut.', 'Strings cannot be changed in place, so every cut makes a new t.', 'A plain assignment; s itself is left as it was given.', 'Reassigning s directly would also work but hides what the input was.', 'Keeping the original next to a working copy.'),
      N(3, 'Finds the index of the first space in t, or -1 if there is none.', 'The loop needs to know where to cut, or that it is finished.', 'indexOf scans t from the left until it meets a space character.', 'Searching from the left keeps the rule simple: always cut the first space.', 'Locating the next thing to remove.'),
      N(4, 'Keeps going while a space was found.', 'Every space must go, and -1 means none are left.', 'The condition only reads k, so re-checking it changes nothing.', 'A for loop over indexes would break because t shrinks while it runs.', 'Repeating a find-and-fix step until nothing is found.'),
      N(5, 'Rebuilds t without the character at index k.', 'This is the cut that removes one space.', 'slice(0, k) is the part before the space, slice(k + 1) the part after it.', 'Each cut copies the whole text, which is what makes this approach quadratic.', 'Deleting one character from an immutable string.'),
      N(6, 'Looks for the next space in the shortened text.', 'The loop condition needs a fresh position after every cut.', 'indexOf starts again from the left of the new t.', 'Starting the search at k would save reading, but not the copying cost.', 'Refreshing the loop variable after a change.'),
      N(8, 'Returns t, which now has no spaces at all.', 'The loop only stops once indexOf reports -1.', 'The final string is handed back as the answer.', 'An all-space input ends here as the empty string, which is allowed.', 'Returning the cleaned working copy.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n)', reason: 'Up to n cuts, and each cut copies the rest of the text, so the copying adds up to about n times n characters; one working copy is held.' },
  },
  optimal: {
    name: 'One pass, keep every character that is not a space',
    idea: 'Read the text once from left to right. Each character that is not a space is added to a list of kept characters; spaces are simply skipped. Joining the list at the end gives the answer in O(n) time, because no character is ever copied more than twice.',
    watch: ['kept', 'i', 'ch'],
    listing: `function solve({ s }) {
  const kept = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch !== ' ') {
      kept.push(ch);
    }
  }
  return kept.join('');
}`,
    notes: [
      header,
      N(2, 'Starts an empty list for the characters that stay.', 'Adding to a list is cheap, while adding to a string may copy it.', 'An empty array; push will add one character at a time.', 'Appending with += also reads well and is fast in modern engines.', 'Building a result piece by piece.'),
      N(3, 'Walks over every position of the text once.', 'Every character has to be judged: keep it or drop it.', 'i runs from 0 to the last index of s.', 'for...of over s gives the same characters without an index.', 'A single filtering scan.'),
      N(4, 'Reads the character at position i into ch.', 'It is tested on the next line and maybe stored after that.', 'A plain index read from the input string.', 'Writing s[i] in both places works the same.', 'Naming the current item of a scan.'),
      N(5, 'Checks whether ch is anything other than a space.', 'Only the space character is removed; tabs never appear here.', 'A strict comparison with a one-space string.', 'A test like /\\s/ would also drop other whitespace, which the task does not ask for.', 'Deciding whether an item passes a filter.'),
      N(6, 'Adds ch to the end of the kept list.', 'Keeping characters in reading order keeps their original order.', 'push puts the character after all the ones kept so far.', 'Inserting at the front would reverse the text.', 'Collecting the items that pass a filter.'),
      N(9, 'Joins the kept characters into one string and returns it.', 'The answer must be a string, not a list of characters.', "join('') glues the pieces together with nothing between them.", 'If every character was a space the list is empty and the result is the empty string.', 'Finishing a build-then-join string pattern.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n characters is read once and pushed at most once, and the join copies the kept characters a single time.' },
  },
  teaching: {
    statement: 'You get a line of text s. Produce the same text with every space character removed. Letters, digits and punctuation stay exactly where they were relative to each other; nothing else changes. If s is made of spaces only, the answer is the empty string.',
    inputFormat: 's: a line of plain keyboard characters (codes 32 to 126), at least one character long; spaces may appear anywhere.',
    outputFormat: 'The text without spaces, shown in double quotes so an empty result is visible.',
    intuition: 'Removing is the same as keeping: walk the text once and keep every character that is not a space. Cutting spaces out of the string one at a time works too, but each cut copies the rest of the text.',
    bruteForce: 'Find the first space, rebuild the string around it, and repeat until no space is left: O(n²) time in the worst case (a text full of spaces).',
    optimal: 'One pass that collects the non-space characters in a list and joins them at the end: O(n) time and O(n) extra space for the result.',
    edgeCases: ['A single character: one letter stays as it is, while a single space becomes the empty string.', 'Text made only of spaces gives the empty string.', 'Spaces at the start, at the end and several in a row all disappear.', 'Text with no spaces comes back unchanged.', 'With up to 100,000 characters the repeated-cut approach is too slow.'],
    mistakes: ['Using trim, which only removes spaces at the two ends and leaves the inner ones.', 'Calling replace(" ", "") in JavaScript, which only removes the first space unless a global pattern or replaceAll is used.', 'Erasing from a string inside an index loop and then skipping the character that slid into the erased position.'],
    hints: ['Is it easier to remove the spaces, or to keep everything else?', 'What does each cut-and-rebuild step cost when the text is long?', 'Which data structure lets you add characters cheaply before making the final string?'],
    interview: 'Mention that strings are immutable in JavaScript, Java and Python, so a builder (an array, StringBuilder or list) gives O(n). In C++ the erase-remove idiom, s.erase(remove(s.begin(), s.end(), \' \'), s.end()), does it in place in one pass.',
  },
  examples: [
    { name: 'Two words', raw: { s: 'Good day' }, why: 'One space between two words; the answer is "Goodday".' },
    { name: 'Spaces at both ends and in a row', raw: { s: '  a  b c ' }, why: 'Leading, trailing and doubled spaces all go, leaving "abc".' },
    { name: 'Only a space', raw: { s: ' ' }, why: 'The smallest input, and every character is a space, so the answer is the empty string.' },
    { name: 'One letter', raw: { s: 'Q' }, why: 'Length 1 with no space: the loop finds nothing to remove and the text comes back as it is.' },
    { name: 'Symbols and digits', raw: { s: '7 + 5 = 12' }, why: 'Digits and punctuation are kept in order; only the four spaces disappear: "7+5=12".' },
  ],
  generate(rand) {
    const pool = 'abcXYZ019.,!?-   ';
    const n = randInt(rand, 1, rand() < 0.3 ? 4 : 12);
    const allSpaces = rand() < 0.1;
    let s = '';
    for (let k = 0; k < n; k++) s += allSpaces ? ' ' : (pool[randInt(rand, 0, pool.length - 1)] ?? ' ');
    return { s };
  },
});
