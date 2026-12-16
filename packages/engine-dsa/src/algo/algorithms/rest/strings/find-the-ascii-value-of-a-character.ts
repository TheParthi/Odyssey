import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, page, S, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly c: string;
}

const header = solveNote(
  'returns the ASCII code of the single character c',
  'c, one printable character',
  'A plain function fits: one character in, one number out.',
  'Character arithmetic: shifting letters (Caesar cipher), turning a digit character into its value, sorting by code.',
);

const shown = (s: string): string => (s === ' ' ? '␣' : s);

function draw(v: Vars, input: In): Viz {
  const code = v['code'];
  const rows = [{ label: 'c', text: shown(input.c), hot: [0] }];
  if (typeof code === 'number') rows.push({ label: 'code', text: S(code), hot: [] });
  if (typeof code === 'number' && code >= 32 && code <= 126) rows.push({ label: 'is', text: shown(String.fromCharCode(code)), hot: [] });
  return textViz(rows, 'the character, the code being looked at, and the character that code stands for; ␣ is a space');
}

function parseChar(raw: string | undefined): Parsed<In> {
  const c = raw ?? '';
  if (c.length === 0) return err('c', 'Enter one character.');
  if (c.length > 1) return err('c', `Enter exactly one character; "${c}" has ${S(c.length)}.`);
  if (!/^[\x20-\x7e]$/.test(c)) return err('c', 'Only printable ASCII characters (codes 32 to 126) are accepted.');
  return { ok: true, input: { c } };
}

export const findTheAsciiValueOfACharacter = problem<In, number>({
  id: 'find-the-ascii-value-of-a-character',
  title: 'Find the ASCII Value of a Character',
  source: restCredit(939, 'Find the ASCII Value of a Character', [tufPage('find-the-ascii-value-of-a-character', 'Find the ASCII Value of a Character'), page('TakeUForward practice page: "Print ASCII Value II" (prints the value instead of returning it)', 'https://takeuforward.org/practice/dsa/print-ascii-value-ii')]),
  family: 'string',
  catalogueIds: ['t0939', 't1435'],
  fields: [{ name: 'c', label: 'Character c', hint: 'Exactly one printable character: a letter, digit, symbol or a single space.' }],
  limits: 'One printable ASCII character, code 32 (space) to 126 (~). (The same as the original.)',
  parse: (raw) => parseChar(raw['c']),
  oracle({ c }) {
    return new TextEncoder().encode(c)[0] ?? -1;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every printable code until one matches',
    idea: 'Walk through the printable codes from 32 upward, turn each code into its character, and stop at the one equal to c. It shows what the ASCII table is: a numbered list of characters. The table has only 95 entries, so this is still constant time; the direct lookup wins by at most 95 steps, a small gain.',
    watch: ['code'],
    listing: `function solve({ c }) {
  let code = 32;
  while (String.fromCharCode(code) !== c) {
    code++;
  }
  return code;
}`,
    notes: [
      header,
      N(2, 'Starts at code 32, the first printable character (the space).', 'The input is promised to be printable, and codes below 32 are control characters.', 'code will walk upward through the table.', 'Starting at 0 also works, just 32 steps slower.', 'Searching a numbered table from its first useful entry.'),
      N(3, 'Keeps going while the character for this code is not c.', 'The first code whose character equals c is the answer.', 'String.fromCharCode turns a code into its one-character string, which is compared with c.', 'Comparing codes instead would need charCodeAt, which is the direct answer.', 'A linear search that stops at the first hit.'),
      N(4, 'Moves to the next code.', 'This code stands for a different character.', 'code grows by one.', 'Jumping by more could step over the answer.', 'Advancing a linear search.'),
      N(6, 'Returns the code that matched.', 'The loop only ends when the character for code equals c.', 'code is a number from 32 to 126.', 'Returning the character itself would be the question turned around.', 'The end of a linear search.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most 95 printable codes are tried, a fixed number that does not depend on any input size; one counter is kept.' },
  },
  optimal: {
    name: 'Ask the string for its character code',
    idea: 'Every JavaScript string already stores each character as a number. charCodeAt(0) reads that number for the first (and only) character directly; for printable ASCII it is exactly the ASCII value.',
    watch: ['code'],
    listing: `function solve({ c }) {
  const code = c.charCodeAt(0);
  return code;
}`,
    notes: [
      header,
      N(2, 'Reads the code of the character at index 0.', 'Characters are stored as numbers; this reads the number instead of searching for it.', 'charCodeAt returns the UTF-16 code unit, which equals the ASCII value for codes 0 to 127.', 'codePointAt(0) gives the same here and also handles emoji correctly.', 'Turning a character into a number for arithmetic.'),
      N(3, 'Returns the code.', 'It is the ASCII value asked for.', 'A number from 32 to 126 for printable input.', 'Returning c.charCodeAt(0) directly works; the name only makes the step visible.', 'The end of a direct lookup.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One built-in read of a value the string already stores; nothing grows with the input.' },
  },
  teaching: {
    statement: 'Given one printable character, return its ASCII value: the number that the ASCII table assigns to it (for example, the digit characters 0 to 9 are numbered 48 to 57).',
    inputFormat: 'c: exactly one printable ASCII character (a letter, a digit, a symbol or a space).',
    outputFormat: 'One whole number from 32 to 126: the ASCII code of c.',
    intuition: 'Computers store characters as numbers, and ASCII is the agreed numbering. Languages expose that number directly (charCodeAt in JavaScript, ord in Python, a cast to int in C, C++ and Java).',
    bruteForce: 'Walk the printable codes 32 to 126 and stop at the one whose character equals c: at most 95 steps, constant time.',
    optimal: 'Read the stored code with charCodeAt(0): one step, constant time and memory.',
    edgeCases: ['A space → 32, the smallest printable code.', 'The tilde ~ → 126, the largest printable code.', 'A digit character such as 7 → 55, not 7: the character and the number differ.', 'Upper case and lower case differ by exactly 32 (A is 65, a is 97).'],
    mistakes: ['Returning the digit value instead of the code for a digit character ("7" → 7 instead of 55).', 'Assuming every code fits in ASCII; characters outside it (é, emoji) need codePointAt and are not ASCII.', 'Using parseInt on the character, which only works for digits and returns the wrong thing anyway.'],
    hints: ['How does a computer store a character in memory?', 'Which built-in turns a character into that stored number in your language?'],
    interview: 'A warm-up. State the one-liner and mention useful facts around it: letters are consecutive, upper and lower case differ by 32, and digits start at 48, which is why c - \'0\' gives a digit\'s value.',
  },
  examples: [
    { name: 'A lower-case letter', raw: { c: 'm' }, why: 'Lower-case letters run from 97 upward, so m is 109.' },
    { name: 'A digit is not its own value', raw: { c: '4' }, why: 'The character 4 has code 52, not 4.' },
    { name: 'The space, smallest printable code', raw: { c: ' ' }, why: 'Edge of the range: the space is 32, found on the very first try.' },
    { name: 'The tilde, largest printable code', raw: { c: '~' }, why: 'Edge of the range: ~ is 126, the last code the brute force tries.' },
  ],
  generate(rand) {
    return { c: String.fromCharCode(randInt(rand, 32, 126)) };
  },
});
