import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly ch: string;
}

const DIGITS = '0123456789';

const header = solveNote(
  'returns "Digit" when ch is one of the characters 0 to 9 and "Not Digit" otherwise',
  'ch, a single character',
  'A plain function: the answer depends on one character and nothing else.',
  'Validating keyboard input one key at a time, such as a PIN pad or a number field.',
);

function parseChar(raw: string | undefined, field: string): Parsed<string> {
  const s = raw ?? '';
  if (s.length === 0) return err(field, 'Enter one character.');
  if (s.length > 1) return err(field, `Enter exactly one character, not ${String(s.length)}.`);
  if (!/^[\x21-\x7E]$/.test(s)) return err(field, 'Only a visible ASCII character (a letter, a digit or a symbol) is accepted.');
  return { ok: true, input: s };
}

export const checkIfADigit = problem<In, string>({
  id: 'check-if-a-digit',
  title: 'Check if a Digit',
  source: restCredit(1243, 'Check if a Digit', [tufPage('ascii-character-processing-cpp-2', 'Check if a Digit')]),
  family: 'string',
  catalogueIds: ['t1243'],
  fields: [{ name: 'ch', label: 'Character ch', hint: 'One visible character: a letter, a digit or a symbol such as # or %.' }],
  limits: 'Exactly one visible ASCII character (codes 33 to 126): a letter, a digit or a special character, as in the original.',
  parse(raw): Parsed<In> {
    const c = parseChar(raw['ch'], 'ch');
    if (!c.ok) return c;
    return { ok: true, input: { ch: c.input } };
  },
  oracle({ ch }) {
    return /^[0-9]$/.test(ch) ? 'Digit' : 'Not Digit';
  },
  format: (o) => o,
  pic(v, input) {
    const k = typeof v['k'] === 'number' ? v['k'] : null;
    const code = typeof v['code'] === 'number' ? String(v['code']) : '';
    return textViz([
      { label: 'ch', text: input.ch, hot: [0] },
      { label: 'digits', text: DIGITS, hot: k === null || k >= DIGITS.length ? [] : [k], done: k === null ? [] : Array.from({ length: Math.min(k, DIGITS.length) }, (_, j): number => j) },
      { label: 'code', text: code },
    ]);
  },
  brute: {
    name: 'Compare ch with each of the ten digit characters',
    idea: 'Write out the ten digit characters 0 to 9 and compare ch with each one in turn. If any comparison matches, ch is a digit; if none does, it is not. Up to ten comparisons for one character.',
    watch: ['digits', 'k'],
    listing: `function solve({ ch }) {
  const digits = '0123456789';
  for (let k = 0; k < digits.length; k++) {
    if (digits[k] === ch) {
      return 'Digit';
    }
  }
  return 'Not Digit';
}`,
    notes: [
      header,
      N(2, 'Lists the ten digit characters in one text.', 'These are the only characters that count as a digit here.', 'A string literal holding 0 through 9 in order.', 'A Set of digits would also work; ten characters are easy to scan.', 'Checking membership against a small fixed alphabet.'),
      N(3, 'Visits each digit character by its position k.', 'ch must be compared with every digit before saying it is not one.', 'k runs from 0 to 9 across the digits text.', 'The optimal version avoids the loop by using character codes.', 'A linear membership test over a short list.'),
      N(4, 'Checks whether ch equals the digit at position k.', 'One equal comparison is enough to prove ch is a digit.', 'Compares two one-character strings with ===.', 'Comparing numbers here would need a conversion first, which is not needed.', 'Testing one candidate against a value.'),
      N(5, 'Returns "Digit" as soon as a match is found.', 'Once ch matched a digit, the other comparisons cannot change the answer.', 'Leaves the function early with the text Digit.', 'Setting a flag and breaking would also work but takes more lines.', 'Stopping a search on the first hit.'),
      N(8, 'Returns "Not Digit" after all ten comparisons failed.', 'Reaching this line means ch matched none of 0 to 9.', 'The loop finished without returning, so the answer is negative.', 'Returning inside the loop on a mismatch would be wrong after only one test.', 'The "not found" answer after a full search.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most ten comparisons against a fixed ten-character text, whatever ch is.' },
  },
  optimal: {
    name: 'Check the character code range 48 to 57',
    idea: 'In ASCII the digits 0 to 9 have the consecutive codes 48 to 57. Read the code of ch once and test whether it lies in that range: two comparisons decide the answer.',
    watch: ['code'],
    listing: `function solve({ ch }) {
  const code = ch.charCodeAt(0);
  if (code >= 48 && code <= 57) {
    return 'Digit';
  }
  return 'Not Digit';
}`,
    notes: [
      header,
      N(2, 'Reads the ASCII code of ch into code.', 'Digits sit next to each other in the code table, so one number test covers all ten.', 'charCodeAt(0) gives the code of the first and only character.', 'In C++ a char already is a small number, so no call is needed there.', 'Classifying characters by their position in the character table.'),
      N(3, 'Checks whether code lies between 48 and 57.', "48 is the code of '0' and 57 the code of '9'; every digit lies between them.", 'Two comparisons joined with && test both ends of the range.', "Writing ch >= '0' && ch <= '9' is the same test without numbers.", 'Any range test on characters: letters, digits, uppercase.'),
      N(4, 'Returns "Digit" when the code is in range.', 'Only the ten digit characters have codes in that range.', 'Leaves the function with the positive answer.', 'Returning a boolean would not match the required text output.', 'Reporting a classification as a word.'),
      N(6, 'Returns "Not Digit" for every other character.', 'Letters and symbols all have codes outside 48 to 57.', 'The if was false, so control falls through to here.', 'An else block would do the same; the early return keeps it flat.', 'The default branch of a two-way classification.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One code lookup and two comparisons, with a single number stored.' },
  },
  teaching: {
    statement: 'You are given one character ch, which may be a letter, a digit or a symbol. Return the text "Digit" if ch is one of 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, and the text "Not Digit" otherwise.',
    inputFormat: 'ch: exactly one visible ASCII character.',
    outputFormat: 'One line: Digit or Not Digit.',
    intuition: 'Characters are stored as numbers. The ten digits have neighbouring codes, 48 for 0 up to 57 for 9, so a digit is exactly a character whose code falls in that small range.',
    bruteForce: 'Compare ch with each of the ten characters 0 to 9; a match means Digit. At most ten comparisons.',
    optimal: "Take the code of ch and test 48 <= code <= 57 (or ch >= '0' && ch <= '9'). Two comparisons, O(1).",
    edgeCases: ["The ends of the range, '0' and '9', must both count as digits.", "Characters just outside the range, such as '/' (47) and ':' (58), are not digits.", 'Letters that look like digits, such as O or l, are not digits.'],
    mistakes: ["Comparing with the numbers 0 and 9 instead of the characters '0' and '9' (codes 48 and 57).", 'Using > and < instead of >= and <=, which drops 0 and 9.', 'Returning true or false instead of the exact words Digit and Not Digit.'],
    hints: ['Are the codes of the digit characters next to each other?', "What are the codes of '0' and '9'?"],
    interview: "A warm-up about character encoding. Mention that C++ has isdigit from <cctype>, that ch - '0' turns a digit into its value, and that the range trick also works for letters.",
  },
  examples: [
    { name: 'A digit', raw: { ch: '7' }, why: 'A digit in the middle of the range: the brute force matches it on its eighth comparison.' },
    { name: 'A letter', raw: { ch: 'q' }, why: 'Letters have codes above 57, so every comparison fails.' },
    { name: 'Just above nine', raw: { ch: ':' }, why: 'Code 58, one past 9: the edge just outside the range.' },
    { name: 'Zero', raw: { ch: '0' }, why: 'Code 48, the lower end of the range, still counts as a digit.' },
  ],
  generate(rand) {
    if (rand() < 0.45) return { ch: DIGITS[randInt(rand, 0, 9)] ?? '0' };
    return { ch: String.fromCharCode(randInt(rand, 33, 126)) };
  },
});
