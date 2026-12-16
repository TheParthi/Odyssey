import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly ch: string;
}

const DIGITS = '0123456789';

const header = solveNote(
  'returns the whole number that the digit character ch stands for',
  'ch, one character from 0 to 9',
  'A plain function: one character comes in and one small number goes out.',
  'Reading numbers from text by hand: parsing a string such as "4071" one character at a time.',
);

function parseDigit(raw: string | undefined): Parsed<In> {
  const s = raw ?? '';
  if (s.length === 0) return err('ch', 'Enter one digit character, 0 to 9.');
  if (s.length > 1) return err('ch', `Enter exactly one character, not ${S(s.length)}.`);
  if (!/^[0-9]$/.test(s)) return err('ch', `"${s}" is not a digit; only the characters 0 to 9 are accepted.`);
  return { ok: true, input: { ch: s } };
}

export const digitCharacterToInteger = problem<In, number>({
  id: 'digit-character-to-integer',
  title: 'Digit Character to Integer',
  source: restCredit(1436, 'Digit Character to Integer', [tufPage('digit-character-to-integer', 'Digit Character to Integer')]),
  family: 'string',
  catalogueIds: ['t1436'],
  fields: [{ name: 'ch', label: 'Digit character ch', hint: 'Exactly one of the characters 0, 1, 2, 3, 4, 5, 6, 7, 8 or 9.' }],
  limits: 'ch is one character from 0 to 9. (The same as the original.)',
  parse: (raw) => parseDigit(raw['ch']),
  oracle({ ch }) {
    return Number(ch);
  },
  format: (o) => S(o),
  pic(v, input) {
    const k = typeof v['k'] === 'number' ? v['k'] : null;
    const code = typeof v['code'] === 'number' ? S(v['code']) : '';
    const value = typeof v['value'] === 'number' ? S(v['value']) : '';
    return textViz([
      { label: 'ch', text: input.ch, hot: [0] },
      { label: 'digits', text: DIGITS, hot: k === null || k >= DIGITS.length ? [] : [k], done: k === null ? [] : Array.from({ length: Math.min(k, DIGITS.length) }, (_, j): number => j) },
      { label: 'code', text: code },
      { label: 'value', text: value },
    ], 'the digit character, the ten digits in order, its code and its value');
  },
  brute: {
    name: 'Find ch in the row of ten digit characters',
    idea: 'Write the digit characters in order, 0 first. The position of a digit in that row is exactly its value, so walk the row until the character there is ch and return the position. Up to ten comparisons for one character.',
    watch: ['digits', 'k'],
    listing: `function solve({ ch }) {
  const digits = '0123456789';
  let k = 0;
  while (digits[k] !== ch) {
    k++;
  }
  return k;
}`,
    notes: [
      header,
      N(2, 'Lists the ten digit characters in value order.', 'Putting 0 at position 0 makes every position equal to the value of its digit.', 'A string literal from 0 up to 9.', 'An array of ten strings would work the same; a string is shorter to write.', 'Mapping symbols to numbers through their position in a fixed table.'),
      N(3, 'Starts the search at position k = 0.', 'The row is read from its first digit, which is 0.', 'k is the position being looked at and grows by one each pass.', 'digits.indexOf(ch) runs the same search in one call.', 'A linear search over a short fixed list.'),
      N(4, 'Keeps going while the digit at position k is not ch.', 'The first position holding ch is the answer; the input is promised to be a digit, so it is always found.', 'Two one-character strings compared with !==.', 'Comparing codes would already be the direct method of the optimal version.', 'A search loop that stops at the first match.'),
      N(5, 'Moves to the next position.', 'The digit at k was not ch, so the answer is further along.', 'k grows by exactly one.', 'Skipping ahead could jump over ch.', 'Advancing a linear search.'),
      N(7, 'Returns the position k, which is the value of ch.', 'Because the row starts at 0, position and value are the same number.', 'k is a whole number from 0 to 9 when the loop stops.', 'Returning digits[k] would give back the character, not the number.', 'Turning a search position into an answer.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most ten comparisons against a fixed row of ten characters, whatever ch is.' },
  },
  optimal: {
    name: "Subtract the code of '0'",
    idea: "The digit characters have consecutive codes: '0' is 48, '1' is 49, up to '9' at 57. So the code of ch minus 48 is how far ch is from '0', which is its value. One subtraction, no search.",
    watch: ['code', 'value'],
    listing: `function solve({ ch }) {
  const code = ch.charCodeAt(0);
  const value = code - 48;
  return value;
}`,
    notes: [
      header,
      N(2, 'Reads the character code of ch.', 'Characters are stored as numbers, and digit codes are lined up in order.', "charCodeAt(0) gives the code of the only character, 48 for '0' up to 57 for '9'.", "In C++ a char already is a number, so ch - '0' does both steps at once.", 'Doing arithmetic on characters through their codes.'),
      N(3, "Subtracts 48, the code of '0', from the code.", "The distance from '0' to ch in the code table equals the digit's value.", "48 is written as a number here; '0'.charCodeAt(0) would name it.", 'Looking the code up in a table of ten entries is the brute force again.', "Any character-to-offset conversion, such as a letter's place in the alphabet."),
      N(4, 'Returns the value, a whole number from 0 to 9.', 'It is the number the character ch stands for.', 'A plain return of the computed value.', 'Returning code - 48 directly also works; the name makes the step visible.', 'The end of a constant-time conversion.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One code lookup and one subtraction; two numbers are kept.' },
  },
  teaching: {
    statement: 'You are given one character ch that is always a digit, from 0 to 9. Return the whole number it stands for: the character 6 becomes the number 6. Note that the character and the number are different things: the character 6 is stored as the code 54.',
    inputFormat: 'ch: exactly one character from 0 to 9.',
    outputFormat: 'One whole number from 0 to 9.',
    intuition: "The ten digit characters sit next to each other in the character table, starting with '0'. How far ch is from '0' in that table is exactly its value.",
    bruteForce: 'Compare ch with each of 0, 1, …, 9 in order and return the position of the match: at most ten comparisons.',
    optimal: "Take the code of ch and subtract 48, the code of '0' (in C++: ch - '0'). O(1).",
    edgeCases: ["ch = '0' must give 0, not 48: forgetting the subtraction is the usual bug.", "ch = '9' gives 9, the largest value.", 'Every input is a single digit, so there is no sign or second character to handle.'],
    mistakes: ["Returning the character code (54 for '6') instead of subtracting 48.", "Subtracting the number 0 instead of the character '0'.", "Returning the character itself, so the answer prints the same but is text, not a number."],
    hints: ["What is the code of '0', and what is the code of '1'?", "How far is '7' from '0' in the character table?"],
    interview: "A warm-up that sets up string-to-number parsing: building a number from text is value = value * 10 + (ch - '0') for each character. Mention that it relies on the digits having consecutive codes, which every common encoding guarantees.",
  },
  examples: [
    { name: 'Seven', raw: { ch: '7' }, why: 'A middle digit: the search walks eight positions, the subtraction gives 55 - 48 = 7.' },
    { name: 'Zero', raw: { ch: '0' }, why: 'The smallest digit: its code is 48, so the answer is 0, not 48.' },
    { name: 'Nine', raw: { ch: '9' }, why: 'The largest digit: the search reaches the last position.' },
  ],
  generate(rand) {
    return { ch: DIGITS[randInt(rand, 0, 9)] ?? '0' };
  },
});
