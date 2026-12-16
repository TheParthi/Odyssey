import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the digit character that shows the one-digit number n',
  'n, a whole number from 0 to 9',
  'A plain function: one small number comes in and one character goes out.',
  'Writing numbers as text by hand: printing a number one digit at a time, or building a string of digits.',
);

export const integerToDigitCharacter = problem<In, string>({
  id: 'integer-to-digit-character',
  title: 'Integer to Digit Character',
  source: restCredit(1437, 'Integer to Digit Character', [tufPage('integer-to-digit-character', 'Integer to Digit Character')]),
  family: 'string',
  catalogueIds: ['t1437'],
  fields: [{ name: 'n', label: 'Number n', hint: 'One whole number from 0 to 9.' }],
  limits: 'n is a whole number from 0 to 9. (The same as the original.)',
  parse(raw): Parsed<In> {
    const a = intValue(raw['n'], 'n', 0, 9);
    if (!a.ok) return a;
    return { ok: true, input: { n: a.input } };
  },
  oracle({ n }) {
    return n.toString();
  },
  format: (o) => `'${o}'`,
  pic(v, input) {
    const ch = typeof v['ch'] === 'string' ? v['ch'] : '';
    const k = typeof v['k'] === 'number' ? S(v['k']) : '';
    const code = typeof v['code'] === 'number' ? S(v['code']) : '';
    return textViz([
      { label: 'n', text: S(input.n), hot: [0] },
      { label: 'k', text: k },
      { label: 'code', text: code },
      { label: 'ch', text: ch, hot: ch === '' ? [] : [0] },
    ], 'the number, the steps taken or the code computed, and the character so far');
  },
  brute: {
    name: "Step up from '0' n times",
    idea: "Start at the character '0' and move to the next character in the table n times. Since the digits follow each other, after n moves the character reached is the digit for n. At most nine moves.",
    watch: ['ch', 'k'],
    listing: `function solve({ n }) {
  let ch = '0';
  for (let k = 0; k < n; k++) {
    ch = String.fromCharCode(ch.charCodeAt(0) + 1);
  }
  return ch;
}`,
    notes: [
      header,
      N(2, "Starts at the character '0'.", "'0' is the digit for the number 0, the bottom of the range.", 'ch is a one-character string that will move up the table.', 'Starting from any other character would need a different number of steps.', 'Counting up from a known starting symbol.'),
      N(3, 'Repeats the step n times, with k counting the steps.', 'Each step raises the digit by one, so n steps reach the digit for n.', 'For n = 0 the loop does not run at all and ch stays 0.', 'The optimal version jumps the n steps with one addition.', 'Doing something a given number of times.'),
      N(4, 'Moves ch to the next character in the table.', "The digit after '3' is '4' because digit codes are consecutive.", 'Reads the code of ch, adds one, and turns the new code back into a character.', 'Indexing a string of ten digits would be a direct lookup instead of a walk.', 'Stepping through an ordered alphabet.'),
      N(6, 'Returns the character reached, which shows n.', 'After n steps from 0 the character is the digit for n.', 'A one-character string from 0 to 9.', 'Returning its code would give a number, not the character asked for.', 'The end of a counting walk.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most nine single steps, since n is never more than 9, and one character is kept.' },
  },
  optimal: {
    name: "Add n to the code of '0'",
    idea: "The digit characters have consecutive codes starting at 48 for '0'. So the digit for n has code 48 + n, and turning that code into a character gives the answer in one step.",
    watch: ['code', 'ch'],
    listing: `function solve({ n }) {
  const code = 48 + n;
  const ch = String.fromCharCode(code);
  return ch;
}`,
    notes: [
      header,
      N(2, 'Computes the code of the wanted digit: 48 plus n.', "48 is the code of '0', and the digit for n sits n places after it.", "A plain addition; in C++ it is written '0' + n.", 'Stepping up one character at a time is the brute force.', 'Turning an offset back into a character, such as a letter from its alphabet position.'),
      N(3, 'Turns the code into its one-character string.', 'The answer must be a character, not a number.', 'String.fromCharCode builds the string for a given code.', 'String(n) or n.toString() also gives the digit, by a general number-to-text routine.', 'Going from a number code back to text.'),
      N(4, 'Returns the digit character.', 'It is the text form of n.', 'A one-character string from 0 to 9.', 'Returning String.fromCharCode(48 + n) directly works; the names make each step visible.', 'The end of a constant-time conversion.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One addition and one code-to-character call; one number and one character are kept.' },
  },
  teaching: {
    statement: 'You are given a whole number n from 0 to 9. Return the character that shows it: the number 4 becomes the character 4. The character is not the number: the character 4 is stored as the code 52.',
    inputFormat: 'n: one whole number from 0 to 9.',
    outputFormat: "One character from 0 to 9, shown here in quotes, for example '4'.",
    intuition: "The digit characters are lined up in the character table starting at '0'. The digit for n is n places after '0', so its code is the code of '0' plus n.",
    bruteForce: "Start at '0' and step to the next character n times: at most nine steps.",
    optimal: "Build the character with code 48 + n (in C++: '0' + n). O(1).",
    edgeCases: ["n = 0 gives '0': no steps are needed.", "n = 9 gives '9', the last digit character.", 'The output is text, so the number 0 and the character 0 must not be confused.'],
    mistakes: ['Returning the character with code n (a control character) instead of code 48 + n.', 'Returning the number 48 + n instead of turning it into a character.', "Adding the number 0 instead of the character '0'."],
    hints: ["What is the code of '0'?", "How many places after '0' is the digit for n?"],
    interview: "The mirror of digit-to-integer. Mention that writing a whole number as text is this step repeated: take n % 10, turn it into a character with '0' + digit, divide by 10, and reverse at the end.",
  },
  examples: [
    { name: 'Four', raw: { n: '4' }, why: "A middle value: four steps from '0', or code 52 directly." },
    { name: 'Zero', raw: { n: '0' }, why: 'The smallest value: the loop never runs and the answer is the starting character.' },
    { name: 'Nine', raw: { n: '9' }, why: 'The largest value: the most steps, ending at the last digit character.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 0, 9)) };
  },
});
