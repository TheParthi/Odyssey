import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly str1: string;
  readonly str2: string;
}

const MAX = 12;
const POOL = 'abcXYZ0129#+!';

const header = solveNote(
  'returns str1 followed directly by str2, with nothing between them',
  'str1 and str2',
  'A plain function: two strings in, one string out, nothing else to keep.',
  'Building file paths, messages, keys or URLs out of smaller pieces of text.',
);

function parseText(raw: string | undefined, field: string): Parsed<string> {
  const s = raw ?? '';
  if (s.length === 0) return err(field, 'Enter at least one character.');
  if (s.length > MAX) return err(field, `${String(s.length)} characters is over the limit of ${String(MAX)}.`);
  if (!/^[\x21-\x7E]+$/.test(s)) return err(field, 'Only visible ASCII characters (letters, digits and symbols, no spaces) are accepted.');
  return { ok: true, input: s };
}

function randText(rand: () => number): string {
  const n = rand() < 0.25 ? 1 : randInt(rand, 1, MAX);
  let s = '';
  for (let k = 0; k < n; k++) s += POOL[randInt(rand, 0, POOL.length - 1)] ?? 'a';
  return s;
}

export const stringConcatenationBuilder = problem<In, string>({
  id: 'string-concatenation-builder',
  title: 'String Concatenation Builder',
  source: restCredit(1244, 'String Concatenation Builder', [tufPage('strings-cpp-1', 'String Concatenation Builder')]),
  family: 'string',
  catalogueIds: ['t1244'],
  fields: [
    { name: 'str1', label: 'First string str1', hint: `1 to ${String(MAX)} letters, digits or symbols.` },
    { name: 'str2', label: 'Second string str2', hint: `1 to ${String(MAX)} letters, digits or symbols.` },
  ],
  limits: `Each string has 1–${String(MAX)} visible ASCII characters. (The original allows up to 100 each; ${String(MAX)} keeps every cell readable.)`,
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
  format: (o) => o,
  pic(v, input) {
    const built = Array.isArray(v['out']) ? (v['out'] as unknown[]).map(String).join('') : typeof v['result'] === 'string' ? v['result'] : '';
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const j = typeof v['j'] === 'number' ? v['j'] : null;
    return textViz([
      { label: 'str1', text: input.str1, hot: i === null || i >= input.str1.length ? [] : [i], done: Array.from({ length: Math.min(i ?? (j === null ? 0 : input.str1.length), input.str1.length) }, (_, k): number => k) },
      { label: 'str2', text: input.str2, hot: j === null || j >= input.str2.length ? [] : [j], done: Array.from({ length: Math.min(j ?? 0, input.str2.length) }, (_, k): number => k) },
      { label: 'result', text: built },
    ]);
  },
  brute: {
    name: 'Copy every character, one at a time, into a new buffer',
    idea: 'Make an empty list of characters. Walk str1 and append each of its characters, then walk str2 and append each of its characters. Joining the list gives the result. This is what a + does under the hood, spelt out by hand.',
    watch: ['out', 'i', 'j'],
    listing: `function solve({ str1, str2 }) {
  const out = [];
  for (let i = 0; i < str1.length; i++) {
    out.push(str1[i]);
  }
  for (let j = 0; j < str2.length; j++) {
    out.push(str2[j]);
  }
  return out.join('');
}`,
    notes: [
      header,
      N(2, 'Starts an empty list that will hold the result characters.', 'The joined string is built piece by piece, so it needs somewhere to grow.', 'An empty array; push adds to its end in O(1).', 'Adding to a string with += in a loop copies it each time in some languages.', 'Collecting output before turning it into a string.'),
      N(3, 'Walks str1 from its first character to its last.', 'All of str1 must come first in the result, in its own order.', 'i runs over every index of str1.', 'Reversing the two loops would put str2 first, which is wrong.', 'A left-to-right copy of one sequence.'),
      N(4, 'Appends the character str1[i] to the end of out.', 'Each character of str1 keeps its place, so the result starts with str1.', 'push adds one item at the end of the array.', 'Inserting at the front would reverse the order.', 'Copying one element into a growing buffer.'),
      N(6, 'Walks str2 from its first character to its last.', 'str2 goes straight after str1, with no separator between them.', 'j runs over every index of str2.', 'A separate index j keeps the two walks easy to tell apart.', 'Appending a second sequence after the first.'),
      N(7, 'Appends the character str2[j] to the end of out.', 'After the last of str1, the characters of str2 follow in order.', 'push again adds one character at the end.', 'Pushing a space first would add a separator the problem does not want.', 'Finishing a buffer with the second part.'),
      N(9, 'Joins the collected characters into one string and returns it.', 'The caller expects a string, not a list of characters.', "join('') glues the characters with nothing in between.", "join() without an argument would put commas between them.", 'Turning a character buffer into the final text.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Every one of the n + m characters is copied once into a buffer of that size.' },
  },
  optimal: {
    name: 'One concatenation with the + operator',
    idea: 'Strings support joining directly: str1 + str2 makes a new string with str2 placed right after str1. The language does the copying in one step, so the code is a single expression.',
    watch: ['result'],
    listing: `function solve({ str1, str2 }) {
  const result = str1 + str2;
  return result;
}`,
    notes: [
      header,
      N(2, 'Joins str1 and str2 into result with the + operator.', 'The task is exactly the concatenation that + performs on strings.', 'A new string is made holding str1 then str2; neither input changes.', 'str1.append(str2) in C++ would change str1 itself instead of making a new string.', 'Building text out of known pieces.'),
      N(3, 'Returns the joined string.', 'The function must hand the new string back to its caller.', 'result already holds str1 followed by str2.', 'Returning str1 + str2 directly would also work without the name.', 'Ending a function that builds one value.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'The new string holds all n + m characters, and each is copied once to make it.' },
  },
  teaching: {
    statement: 'Given two strings str1 and str2, return one string made of all of str1 followed immediately by all of str2. Nothing is added between them and neither string is changed.',
    inputFormat: 'str1: 1 or more visible characters. str2: 1 or more visible characters.',
    outputFormat: 'One string: str1 then str2.',
    intuition: 'Concatenation means placing one string right after the other. Every character of the first comes first, in order, then every character of the second.',
    bruteForce: 'Copy each character of str1, then each character of str2, into a new buffer, and join it. O(n + m).',
    optimal: 'Use the language\'s concatenation: str1 + str2. Still O(n + m), because the new string must hold every character, but it is one line.',
    edgeCases: ['Both strings have length 1: the result has length 2.', 'Symbols and digits are copied exactly like letters.', 'The two strings may be equal: the result is that string twice.'],
    mistakes: ['Adding a space or other separator between the two strings.', 'Putting str2 before str1.', 'In C++, writing "abc" + "def" with two literals, which adds pointers rather than joining strings.'],
    hints: ['Which character of the result comes right after the last character of str1?', 'Does the language already have an operator that joins strings?'],
    interview: 'A warm-up about strings. Mention that joining costs time proportional to the total length, and that joining many pieces with + in a loop can be quadratic, which is why string builders or a join over a list exist.',
  },
  examples: [
    { name: 'Letters and digits', raw: { str1: 'Code', str2: '2024' }, why: 'A word and a number: the digits follow the letters with no gap.' },
    { name: 'One character each', raw: { str1: 'x', str2: '#' }, why: 'The smallest case from the constraints: both strings have length 1.' },
    { name: 'Symbols', raw: { str1: 'a+b', str2: '=c!' }, why: 'Special characters are copied exactly like letters.' },
  ],
  generate(rand) {
    return { str1: randText(rand), str2: randText(rand) };
  },
});
