import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly str: string;
  readonly pos: number;
  readonly len: number;
}

const MAX = 16;
const POOL = 'abHIJ07$-';

const header = solveNote(
  'returns the len characters of str that start at index pos',
  'str, pos (a 0-based start index) and len (how many characters to take)',
  'A plain function: the answer is read straight out of the input string.',
  'Cutting fields out of fixed-width records, codes or dates such as the year in 2024-05-01.',
);

const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from) }, (_, k): number => from + k);

export const extractSubstring = problem<In, string>({
  id: 'extract-substring',
  title: 'Extract Substring',
  source: restCredit(1245, 'Extract Substring', [tufPage('strings-cpp-3', 'Extract Substring')]),
  family: 'string',
  catalogueIds: ['t1245'],
  fields: [
    { name: 'str', label: 'String str', hint: `1 to ${String(MAX)} letters, digits or symbols.` },
    { name: 'pos', label: 'Start index pos', hint: 'From 0 up to the length of str minus 1.' },
    { name: 'len', label: 'Length len', hint: 'From 0 up to the number of characters from pos to the end.' },
  ],
  limits: `str has 1–${String(MAX)} visible ASCII characters; 0 ≤ pos < length of str; 0 ≤ len and pos + len ≤ length of str. (The original allows strings up to 100; ${String(MAX)} keeps every cell readable.)`,
  parse(raw): Parsed<In> {
    const s = raw['str'] ?? '';
    if (s.length === 0) return err('str', 'Enter at least one character.');
    if (s.length > MAX) return err('str', `${String(s.length)} characters is over the limit of ${String(MAX)}.`);
    if (!/^[\x21-\x7E]+$/.test(s)) return err('str', 'Only visible ASCII characters (letters, digits and symbols, no spaces) are accepted.');
    const p = intValue(raw['pos'], 'pos', 0, s.length - 1);
    if (!p.ok) return p;
    const l = intValue(raw['len'], 'len', 0, s.length - p.input);
    if (!l.ok) return l;
    return { ok: true, input: { str: s, pos: p.input, len: l.input } };
  },
  oracle({ str, pos, len }) {
    return str.substring(pos, pos + len);
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const at = typeof v['i'] === 'number' ? v['i'] : null;
    const taken = typeof v['out'] === 'string' ? v['out'] : '';
    return textViz([
      { label: 'str', text: input.str, hot: at === null || at >= input.str.length ? [] : [at], done: range(input.pos, input.pos + input.len) },
      { label: 'out', text: taken },
      { label: 'window', text: `pos ${S(input.pos)}, len ${S(input.len)}` },
    ]);
  },
  brute: {
    name: 'Scan the whole string and keep the characters inside the window',
    idea: 'Walk every index of str from 0 to the end. Keep a character only when its index is at least pos and less than pos + len. It is correct but looks at every character, even those far outside the wanted window.',
    watch: ['out', 'i'],
    listing: `function solve({ str, pos, len }) {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    if (i >= pos && i < pos + len) {
      out += str[i];
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the answer as an empty string.', 'Characters are added to it as the scan finds them.', "An empty text '' is the starting value.", 'An array plus join would also work; strings this short are fine.', 'Building a result while scanning.'),
      N(3, 'Visits every index i of str in order.', 'The brute force does not jump to pos; it checks each place.', 'i runs from 0 to str.length - 1.', 'Starting at pos would skip the useless part; that is the optimal version.', 'A full scan with a filter.'),
      N(4, 'Checks whether index i lies inside the window [pos, pos + len).', 'Only characters in that half-open range belong to the substring.', 'Two comparisons: i is at least pos and strictly below pos + len.', 'Using <= pos + len would take one character too many.', 'Testing membership in a half-open index range.'),
      N(5, 'Appends str[i] to out.', 'This character is inside the window, so it is part of the answer.', '+= adds one character at the end of out.', 'Prepending would reverse the substring.', 'Collecting the elements that pass a filter.'),
      N(8, 'Returns the collected substring.', 'Every index has been checked, so out holds exactly the window.', 'out has len characters, in their original order.', 'Returning inside the loop would cut the answer short.', 'Finishing a filtered scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(len)', reason: 'All n indices are visited; only the len wanted characters are stored.' },
  },
  optimal: {
    name: 'Jump to pos and copy exactly len characters',
    idea: 'Strings allow direct access by index, so start at pos and copy characters up to index pos + len - 1. The loop runs len times, no matter how long str is. This is what substr(pos, len) does.',
    watch: ['out', 'i'],
    listing: `function solve({ str, pos, len }) {
  let out = '';
  for (let i = pos; i < pos + len; i++) {
    out += str[i];
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the answer as an empty string.', 'When len is 0 this empty string is already the answer.', "An empty text '' that the loop will extend.", 'A pre-sized buffer gains nothing for so few characters.', 'Preparing an accumulator before a copy loop.'),
      N(3, 'Walks i from pos up to, but not including, pos + len.', 'Only the indices inside the window matter, so the loop starts right there.', 'i takes the values pos, pos + 1, …, pos + len - 1; len passes in all.', 'Ending at pos + len inclusive would read one character too many.', 'Copying a slice given its start and length.'),
      N(4, 'Appends str[i] to out.', 'Every index the loop visits is inside the window.', 'Direct indexing reads the character in O(1).', 'No range check is needed here, unlike the brute force.', 'A straight copy of consecutive elements.'),
      N(6, 'Returns the len copied characters.', 'The loop stopped right after the last index of the window.', 'out now equals str from pos, len characters long.', "str.slice(pos, pos + len) is the built-in way to write the whole function.", 'Ending a slice copy.'),
    ],
    complexity: { time: 'O(len)', space: 'O(len)', reason: 'The loop runs len times and the answer holds len characters; the rest of str is never read.' },
  },
  teaching: {
    statement: 'Given a string str and two whole numbers pos and len, return the part of str that starts at index pos (counting from 0) and is len characters long. The input always fits: pos is a valid index and pos + len is at most the length of str. len may be 0, giving an empty answer.',
    inputFormat: 'str: 1 or more visible characters. pos: a start index from 0 to length - 1. len: a count from 0 to length - pos.',
    outputFormat: 'The extracted substring, shown in quotes so that an empty answer is visible.',
    intuition: 'A substring is a window of consecutive characters. Its first index is pos and its last is pos + len - 1, so the window is the half-open range [pos, pos + len).',
    bruteForce: 'Scan every index of str and keep the characters whose index lies in the window. O(n).',
    optimal: 'Start the loop at pos and copy len characters, or call substr(pos, len) / slice(pos, pos + len). O(len).',
    edgeCases: ['len is 0: the answer is the empty string.', 'pos is 0 and len is the full length: the answer is the whole string.', 'The window ends exactly at the last character.'],
    mistakes: ['Treating the second number as an end index rather than a length (substr versus substring).', 'Stopping at pos + len inclusive, which copies one character too many.', 'Counting pos from 1 instead of 0.'],
    hints: ['What is the index of the last character you need?', 'Is there any reason to look at characters before pos?'],
    interview: 'A warm-up about indexing. Point out the difference between (start, length) and (start, end) APIs: C++ substr takes a length, JavaScript slice and substring take an end. Mention the half-open range convention.',
  },
  examples: [
    { name: 'A window in the middle', raw: { str: 'Odyssey2024', pos: '2', len: '4' }, why: 'Four characters from index 2: the scan skips both ends.' },
    { name: 'Length zero', raw: { str: 'abc#9', pos: '3', len: '0' }, why: 'The edge case len = 0: the answer is empty and the copy loop never runs.' },
    { name: 'The whole string', raw: { str: 'X-7', pos: '0', len: '3' }, why: 'pos 0 and len equal to the length return everything.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 1 : randInt(rand, 1, MAX);
    let s = '';
    for (let k = 0; k < n; k++) s += POOL[randInt(rand, 0, POOL.length - 1)] ?? 'a';
    const pos = randInt(rand, 0, n - 1);
    const len = rand() < 0.15 ? 0 : randInt(rand, 0, n - pos);
    return { str: s, pos: S(pos), len: S(len) };
  },
});
