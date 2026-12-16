import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly str: string;
}

const header = solveNote(
  'returns str with every space character removed and all other characters kept in order',
  'str',
  'A plain function is enough; nothing but the text and the answer is needed.',
  'Normalising input such as phone numbers, codes or IDs typed with spaces.',
);

const MAX = 40;

function parseText(raw: string | undefined, field: string): Parsed<string> {
  const s = raw ?? '';
  if (s.length === 0) return err(field, 'Enter at least one character.');
  if (s.length > MAX) return err(field, `${String(s.length)} characters is over the limit of ${String(MAX)}.`);
  if (!/^[\x20-\x7E]+$/.test(s)) return err(field, 'Only printable ASCII characters (letters, digits, punctuation and spaces) are accepted.');
  return { ok: true, input: s };
}

const spacesOf = (s: string): number[] => [...s].flatMap((ch, k) => (ch === ' ' ? [k] : []));

export const removeSpacesFromAString = problem<In, string>({
  id: 'remove-spaces-from-a-string',
  title: 'Remove Spaces from a String',
  source: restCredit(1010, 'Remove Spaces from a String', [tufPage('remove-spaces-from-a-string', 'Remove Spaces from a String')]),
  family: 'string',
  catalogueIds: ['t1010'],
  fields: [{ name: 'str', label: 'Text', hint: `1 to ${String(MAX)} printable characters; spaces anywhere, including the ends.` }],
  limits: `1–${String(MAX)} printable ASCII characters. (The original allows up to 100,000; ${String(MAX)} keeps every step readable.)`,
  parse(raw): Parsed<In> {
    const s = parseText(raw['str'], 'str');
    if (!s.ok) return s;
    return { ok: true, input: { str: s.input } };
  },
  oracle({ str }) {
    return str.split(' ').join('');
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const kept = Array.isArray(v['kept']) ? (v['kept'] as string[]).join('') : '';
    const seen = i === null ? [] : Array.from({ length: Math.min(i, input.str.length) }, (_, k) => k);
    return textViz([
      { label: 'str', text: input.str, hot: i === null ? [] : [i], done: seen.filter((k) => input.str[k] !== ' '), off: seen.filter((k) => input.str[k] === ' ') },
      { label: 'kept', text: kept },
    ]);
  },
  brute: {
    name: 'Find a space, cut it out, repeat',
    idea: 'Search the text for its first space, rebuild the text without that one character, and search again from the start until no space is left. Each cut copies the whole text, so many spaces mean roughly n² work.',
    watch: ['s', 'at'],
    pic(v) {
      const s = typeof v['s'] === 'string' ? v['s'] : '';
      const at = typeof v['at'] === 'number' && v['at'] >= 0 ? [v['at']] : [];
      return textViz([{ label: 's', text: s.replace(/ /g, '·'), hot: at, off: spacesOf(s).filter((k) => !at.includes(k)) }], 'the text, spaces shown as ·');
    },
    listing: `function solve({ str }) {
  let s = str;
  let at = s.indexOf(' ');
  while (at !== -1) {
    s = s.slice(0, at) + s.slice(at + 1);
    at = s.indexOf(' ');
  }
  return s;
}`,
    notes: [
      header,
      N(2, 'Copies the text into s, the version being cut down.', 'Each pass replaces s with a shorter text; str itself is left alone.', 'Strings are immutable, so this just names the same text.', 'Working on an array of characters with splice would cut in place but still shift.', 'A working copy for a repeated-edit loop.'),
      N(3, 'Finds the index at of the first space in s.', 'The loop needs to know whether any space is left, and where.', 'indexOf scans from the start and gives -1 when there is none.', 'Searching from the last cut position would skip re-reading the start.', 'Locating the next thing to remove.'),
      N(4, 'Repeats while a space was found.', 'Every space must go; -1 means the text is clean.', 'at is -1 only when indexOf found no space.', 'A recursive "remove one, recurse" version has the same cost and a deep stack.', 'Loop until a search fails.'),
      N(5, 'Rebuilds s without the character at position at.', 'Strings cannot be edited, so the two sides of the space are glued together.', 'slice(0, at) is the part before, slice(at + 1) the part after.', 'This copies the whole text for each space removed: that is the quadratic cost.', 'Deleting one character from an immutable string.'),
      N(6, 'Finds the next first space in the shorter s.', 'The cut moved every later character one place left, so the search starts over.', 'indexOf from the beginning again.', 'Passing at as the start index would avoid rescanning the clean prefix.', 'Refreshing the loop condition after an edit.'),
      N(8, 'Returns the text with no spaces left.', 'The loop stopped only when indexOf found no space.', 's is the original when there were no spaces, and "" when it was all spaces.', 'Trimming only the ends would leave inner spaces, which is a different task.', 'The end of a repeated-edit loop.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of up to n spaces costs a rescan and a full copy of the text, about n steps each; one copy of the text is held at a time.' },
  },
  optimal: {
    name: 'Copy the non-space characters in one pass',
    idea: 'Walk the text once. Every character that is not a space is pushed onto a list; spaces are simply not copied. Join the list at the end. Each character is touched once, and the order is kept.',
    watch: ['i', 'kept'],
    listing: `function solve({ str }) {
  const kept = [];
  for (let i = 0; i < str.length; i++) {
    if (str[i] !== ' ') {
      kept.push(str[i]);
    }
  }
  return kept.join('');
}`,
    notes: [
      header,
      N(2, 'Starts kept, an empty list for the characters to keep.', 'Pushing to a list is cheap, and the text is joined once at the end.', 'An empty array literal.', 'Appending to a string with += is fine in JavaScript but costly in languages that copy.', 'Collecting the output before joining it.'),
      N(3, 'Visits each position i of the text once.', 'Each character must be judged, in order, to keep the order of the rest.', 'i runs from 0 up to str.length - 1.', 'for...of over the string reads the same characters without an index.', 'A single left-to-right scan.'),
      N(4, 'Checks that str[i] is not a space.', 'Only the space character is removed; tabs are not part of the input.', 'A strict comparison with the one-character string " ".', 'A regular expression /\\s/ would also remove other whitespace, which is not asked.', 'Filtering out one specific value.'),
      N(5, 'Copies the character into kept.', 'It is not a space, so it stays, in this position.', 'push appends at the end, preserving order.', 'A write pointer into a character array is the in-place equivalent in C++ or Java.', 'Keeping an element that passed a filter.'),
      N(8, 'Joins the kept characters into the answer.', 'The problem asks for a string.', 'join with an empty separator; all-spaces input gives "".', 'Returning the array would not match the expected output.', 'Turning collected characters back into text.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One constant-time comparison per character and one push per kept character; the list holds at most n characters.' },
  },
  teaching: {
    statement: 'Given a line of text, return the same text with every space character taken out. All other characters (letters, digits, symbols) stay, in their original order.',
    inputFormat: 'str: one line of printable ASCII text, at least one character long; spaces may appear anywhere, including at the start or end.',
    outputFormat: 'The text with no spaces, shown in quotes; "" if it was all spaces.',
    intuition: 'Removing is the same as "copying everything except". Instead of cutting spaces out one by one, which shifts the rest every time, copy each non-space character once into a new list.',
    bruteForce: 'Find the first space, rebuild the text without it, and repeat until none is left: up to n rebuilds of up to n characters, O(n²).',
    optimal: 'One pass that copies non-space characters into a list, then a single join: O(n) time, O(n) for the answer (O(1) extra with an in-place write pointer in languages with mutable strings).',
    edgeCases: ['One character → either itself, or "" if it is a space.', 'Only spaces → the answer is the empty string.', 'No spaces → the text comes back unchanged.', 'Spaces at both ends and several in a row are all removed.', 'At the original 100,000 characters, the cut-and-repeat method becomes too slow.'],
    mistakes: ['Using trim, which only removes spaces at the ends.', 'Using a whitespace class like \\s, which also removes tabs and other characters that are not spaces.', 'Erasing inside a loop that moves forward by one, which skips the second of two adjacent spaces.'],
    hints: ['Is it easier to delete the spaces or to copy everything else?', 'How many times does each character need to be looked at?'],
    interview: 'Clarify "space" versus "any whitespace". Show the single pass with a write pointer (in place, O(1) extra in C++/Java) and say why repeated erase is O(n²).',
  },
  examples: [
    { name: 'Spaces everywhere', raw: { str: ' take  U forward ' }, why: 'Leading, trailing and doubled spaces are all removed, leaving "takeUforward".' },
    { name: 'Only spaces', raw: { str: '   ' }, why: 'Every character is removed and the answer is the empty string.' },
    { name: 'No spaces', raw: { str: 'a1#B' }, why: 'Nothing to remove: the brute-force loop never runs and the text is returned as it is.' },
    { name: 'One character', raw: { str: 'x' }, why: 'The smallest input.' },
  ],
  generate(rand) {
    const pool = 'ab Z9#  ';
    const n = randInt(rand, 1, rand() < 0.3 ? 4 : MAX);
    let s = '';
    for (let k = 0; k < n; k++) s += pool[randInt(rand, 0, pool.length - 1)] ?? 'a';
    return { str: s };
  },
});
