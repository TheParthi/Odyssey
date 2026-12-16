import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly str1: string;
  readonly str2: string;
}

const MAX = 15;
const POOL = 'abcdeXYZ0129 #-!';

const header = solveNote(
  'returns str1 followed directly by str2, with nothing added between them',
  'str1 and str2',
  'A plain function fits: two strings in, one string out.',
  'Joining pieces of text, such as a folder path and a file name.',
);

/** One field exactly as typed (spaces kept), printable ASCII only, 1 to MAX characters. */
function parseText(raw: string | undefined, field: string): Parsed<string> {
  const s = raw ?? '';
  if (s.length === 0) return err(field, `Enter ${field}: at least one character.`);
  if (s.length > MAX) return err(field, `${field} has ${String(s.length)} characters, over the limit of ${String(MAX)}.`);
  if (!/^[\x20-\x7e]+$/.test(s)) return err(field, `${field} may hold English letters, digits, spaces and printable symbols only.`);
  return { ok: true, input: s };
}

function draw(v: Vars, input: In): Viz {
  const at = (x: unknown, n: number): number[] => (typeof x === 'number' && x < n ? [x] : []);
  const rows = [
    { label: 'str1', text: input.str1, hot: at(v['i'], input.str1.length) },
    { label: 'str2', text: input.str2, hot: at(v['j'], input.str2.length) },
  ];
  if (Array.isArray(v['chars'])) {
    const text = v['chars'].map((c) => (typeof c === 'string' ? c : '')).join('');
    rows.push({ label: 'chars', text, hot: text.length > 0 ? [text.length - 1] : [] });
  }
  return textViz(rows, 'the character being copied and the last one placed are lit');
}

export const concatenateOneStringToAnother = problem<In, string>({
  id: 'concatenate-one-string-to-another',
  title: 'Concatenate One String to Another',
  source: restCredit(865, 'Concatenate One String to Another', [tufPage('concatenate-one-string-to-another', 'Concatenate One String to Another')]),
  family: 'string',
  catalogueIds: ['t0865'],
  fields: [
    { name: 'str1', label: 'First text str1', hint: '1 to 15 characters: letters, digits, spaces and symbols. Spaces are kept.' },
    { name: 'str2', label: 'Second text str2', hint: '1 to 15 characters: letters, digits, spaces and symbols. Spaces are kept.' },
  ],
  limits: 'Each text 1–15 printable ASCII characters. (The original allows up to 100000 each; 15 keeps every copy step readable.)',
  parse(raw): Parsed<In> {
    const a = parseText(raw['str1'], 'str1');
    if (!a.ok) return a;
    const b = parseText(raw['str2'], 'str2');
    if (!b.ok) return b;
    return { ok: true, input: { str1: a.input, str2: b.input } };
  },
  oracle({ str1, str2 }) {
    return str1.concat(str2);
  },
  format: (o) => JSON.stringify(o),
  pic: draw,
  brute: {
    name: 'Copy every character into a new buffer',
    idea: 'Do by hand what a C programmer\'s strcat does: make an empty buffer, copy the characters of str1 into it one at a time, then those of str2, and finally turn the buffer into a string. It is O(n + m), the same order as the built-in; the built-in only saves the per-character loop, so the gain is small and lies in clarity and speed of a single block copy.',
    watch: ['chars', 'i', 'j'],
    listing: `function solve({ str1, str2 }) {
  const chars = [];
  for (let i = 0; i < str1.length; i++) {
    chars.push(str1[i]);
  }
  for (let j = 0; j < str2.length; j++) {
    chars.push(str2[j]);
  }
  return chars.join('');
}`,
    notes: [
      header,
      N(2, 'Makes an empty buffer of characters, chars.', 'The joined text is assembled here one character at a time.', 'An array grows at the end in O(1) on average per push.', 'Appending to a string with += works too but may copy the string again in some languages.', 'Building output in a growable buffer.'),
      N(3, 'Walks str1 from its first character to its last, i.', 'str1 comes first in the answer, in its own order.', 'i runs from 0 to str1.length - 1.', 'A for...of loop reads the same characters.', 'Copying one sequence element by element.'),
      N(4, 'Copies str1[i] to the end of the buffer.', 'Each character must appear in the answer exactly once, in order.', 'push adds it after everything copied so far.', 'Writing into a preallocated array of size n + m by index is the C way.', 'Appending to a buffer.'),
      N(6, 'Walks str2 from its first character to its last, j.', 'str2 follows str1 directly, with no separator.', 'j runs from 0 to str2.length - 1.', 'One loop over both strings with an if to choose the source is longer.', 'Copying the second sequence after the first.'),
      N(7, 'Copies str2[j] to the end of the buffer.', 'It lands right after the characters already copied.', 'push adds it at index str1.length + j.', 'Using unshift would put it at the front, reversing the order.', 'Appending to a buffer.'),
      N(9, 'Turns the buffer into one string and returns it.', 'The caller expects text, not an array of characters.', 'join(\'\') glues the characters with nothing between them.', 'join() with no argument would put commas between them.', 'Finishing a buffer into a string.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Every character of both strings is copied once; the buffer and the result each hold n + m characters.' },
  },
  optimal: {
    name: 'Use the language\'s join operator',
    idea: 'JavaScript\'s + on two strings builds the joined string in one block copy, done inside the engine. It is still O(n + m), because every character ends up in the new string, so the gain over the manual copy is only a constant factor and shorter, clearer code.',
    watch: ['out'],
    pic(v, input) {
      const rows = [
        { label: 'str1', text: input.str1, hot: [] as number[] },
        { label: 'str2', text: input.str2, hot: [] as number[] },
      ];
      if (typeof v['out'] === 'string') rows.push({ label: 'out', text: v['out'], hot: Array.from({ length: input.str2.length }, (_, k) => input.str1.length + k) });
      return textViz(rows, 'the part of out that came from str2 is lit');
    },
    listing: `function solve({ str1, str2 }) {
  const out = str1 + str2;
  return out;
}`,
    notes: [
      header,
      N(2, 'Joins the two texts with +, giving out.', 'The + operator on strings places the second right after the first.', 'The engine allocates n + m characters and copies both strings in.', 'str1.concat(str2) and the template `${str1}${str2}` do the same.', 'Joining a small, fixed number of strings.'),
      N(3, 'Returns the joined text.', 'It is exactly what the problem asks for.', 'out is str1.length + str2.length characters long.', 'Returning str1 + str2 directly skips the name, at the cost of a step to look at.', 'Returning a computed result.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'The new string has n + m characters and each one is copied once, though in a single fast block.' },
  },
  teaching: {
    statement: 'Given two pieces of text, str1 and str2, return one text made of str1 followed immediately by str2. Nothing is inserted between them and nothing is removed, including spaces.',
    inputFormat: 'str1 and str2: two texts of 1 or more printable characters each (letters, digits, spaces, symbols).',
    outputFormat: 'The joined text, shown in double quotes so that spaces at the ends stay visible.',
    intuition: 'The answer\'s first str1.length characters are str1, and the rest are str2. Every character is copied once, so no method can beat O(n + m).',
    bruteForce: 'Copy each character of str1, then of str2, into a buffer and join it into a string: O(n + m) time and memory.',
    optimal: 'Use the built-in string join (+ or concat): still O(n + m), as the output must be written, but done as one fast block copy.',
    edgeCases: ['Single-character texts, such as "a" and "b" → "ab".', 'A space at the end of str1 or the start of str2 is kept.', 'Equal texts are simply repeated: "ab" and "ab" → "abab".'],
    mistakes: ['Adding a space or comma between the two texts.', 'Trimming spaces from the ends of either text.', 'Using join() without an argument on a character array, which inserts commas.', 'Repeated += inside a loop over many strings, which can turn quadratic in languages without string builders.'],
    hints: ['How long is the answer, and where does str2 start inside it?', 'Does your language already have an operator for this?'],
    interview: 'A warm-up: mention that strings are immutable in JavaScript, Java and Python, so a new string of length n + m is always made; for joining many strings in a loop, use a builder or an array and join once.',
  },
  examples: [
    { name: 'Spaces at the seam', raw: { str1: 'red ', str2: ' tape' }, why: 'Both spaces at the join point must survive: the answer has two spaces in the middle.' },
    { name: 'Single characters', raw: { str1: 'Q', str2: '7' }, why: 'The smallest input the original allows: one character each.' },
    { name: 'Symbols and digits', raw: { str1: 'v2.1', str2: '-beta#3' }, why: 'Digits and punctuation are copied like any other character.' },
  ],
  generate(rand) {
    const pick = (): string => {
      const n = randInt(rand, 1, MAX);
      let s = '';
      for (let k = 0; k < n; k++) s += POOL[randInt(rand, 0, POOL.length - 1)] ?? 'a';
      return s;
    };
    return { str1: pick(), str2: pick() };
  },
});
