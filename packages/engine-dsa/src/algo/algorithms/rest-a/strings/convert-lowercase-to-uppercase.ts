import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly ch: string;
}

const header = solveNote(
  'returns the uppercase form of a lowercase letter and any other character unchanged',
  'ch, a one-character string',
  'A plain function is enough; there is no state to keep between calls.',
  'Normalising letters before comparing or displaying them.',
);

function codePic(code: unknown): Viz {
  const rows: Array<{ label: string; value: number }> = [];
  if (typeof code === 'number') {
    rows.push({ label: 'character code', value: code });
    if (code >= 97 && code <= 122) rows.push({ label: 'code - 32 (uppercase)', value: code - 32 });
  }
  return { kind: 'bits', width: 7, rows, hot: rows.length === 0 ? null : rows.length - 1 };
}

export const convertLowercaseToUppercase = problem<In, string>({
  id: 'convert-lowercase-to-uppercase',
  title: 'Convert lowercase to uppercase',
  source: restCredit(1242, 'Convert lowercase to uppercase', [tufPage('ascii-character-processing-1', 'Convert lowercase to uppercase')]),
  family: 'string',
  catalogueIds: ['t1242'],
  fields: [{ name: 'ch', label: 'Character', hint: 'Exactly one visible ASCII character: a letter, a digit or a symbol such as # or ?.' }],
  limits: 'Exactly one visible ASCII character (codes 33 to 126). Spaces are not accepted because the input box trims them.',
  parse(raw): Parsed<In> {
    const t = (raw['ch'] ?? '').trim();
    if (t.length === 0) return err('ch', 'Enter one character.');
    if (t.length > 1) return err('ch', `"${t}" is ${S(t.length)} characters; enter exactly one.`);
    const c = t.charCodeAt(0);
    if (c < 33 || c > 126) return err('ch', `"${t}" is not a visible ASCII character (codes 33 to 126).`);
    return { ok: true, input: { ch: t } };
  },
  oracle({ ch }) {
    return /^[a-z]$/.test(ch) ? ch.toUpperCase() : ch;
  },
  format: (o) => o,
  pic(v, input) {
    if (typeof v['lower'] === 'string' && typeof v['upper'] === 'string') {
      const i = typeof v['i'] === 'number' ? [v['i']] : [];
      return textViz([
        { label: 'lowercase', text: v['lower'], hot: i },
        { label: 'uppercase', text: v['upper'], hot: i },
        { label: 'input', text: input.ch },
      ]);
    }
    return textViz([{ label: 'input', text: input.ch }]);
  },
  brute: {
    name: 'Look the letter up in an alphabet table',
    idea: 'Write out the 26 lowercase letters and the 26 uppercase letters in the same order. Scan the lowercase row for the character; if it is found at position i, the answer is the uppercase letter at the same position, otherwise the character is returned as it is.',
    watch: ['lower', 'upper', 'i'],
    listing: `function solve({ ch }) {
  const lower = 'abcdefghijklmnopqrstuvwxyz';
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < lower.length; i++) {
    if (lower[i] === ch) {
      return upper[i];
    }
  }
  return ch;
}`,
    notes: [
      header,
      N(2, 'Writes out the lowercase alphabet as lower.', 'Its positions say which letter is which.', 'A string literal of the 26 letters in order.', 'Character codes avoid the table entirely; that is the optimal version.', 'Lookup tables for small fixed alphabets.'),
      N(3, 'Writes out the uppercase alphabet as upper, in the same order.', 'Position i of upper is the capital form of position i of lower.', 'A string literal of the 26 capitals in order.', 'A Map from each lowercase letter to its capital would also work.', 'Paired tables for translating symbols.'),
      N(4, 'Walks through the lowercase alphabet, position by position.', 'The character can only be converted if it appears in this row.', 'i runs from 0 to 25.', 'lower.indexOf(ch) does the same search in one call.', 'A linear search in a small table.'),
      N(5, 'Checks whether position i holds the input character.', 'A match tells which capital to return.', 'A strict comparison of two one-character strings.', 'Comparing codes would need charCodeAt on both sides.', 'The test of a linear search.'),
      N(6, 'Returns the capital at the same position.', 'Both rows are in the same order, so position i matches.', 'upper[i] reads one character of the string.', 'Continuing the loop after a match would waste steps.', 'Translating through a pair of tables.'),
      N(9, 'Returns the character unchanged.', 'It is not a lowercase letter, so the rules leave it as it is.', 'The whole table was scanned without a match.', 'Throwing an error here would wrongly reject digits and symbols.', 'The not-found case of a lookup.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'The table has a fixed 26 letters, so the scan takes at most 26 steps whatever the input; the two strings are constant.' },
  },
  optimal: {
    name: 'ASCII arithmetic: subtract 32',
    idea: 'In ASCII, a to z are codes 97 to 122 and A to Z are codes 65 to 90, so each capital is exactly 32 below its lowercase letter. Read the character\'s code; if it is in the lowercase range, subtract 32 and turn the code back into a character.',
    watch: ['code'],
    pic: (v) => codePic(v['code']),
    listing: `function solve({ ch }) {
  const code = ch.charCodeAt(0);
  if (code >= 97 && code <= 122) {
    return String.fromCharCode(code - 32);
  }
  return ch;
}`,
    notes: [
      header,
      N(2, 'Reads the ASCII code of the character into code.', 'The conversion is arithmetic on this number.', 'charCodeAt(0) gives the code of the first (only) character.', 'codePointAt(0) gives the same value for ASCII characters.', 'Treating characters as numbers.'),
      N(3, 'Checks whether code is a lowercase letter, 97 to 122.', 'Only lowercase letters change; everything else stays the same.', 'Two comparisons joined with &&.', 'A test like ch >= \'a\' && ch <= \'z\' compares the same codes as strings.', 'Range checks on character codes.'),
      N(4, 'Returns the character whose code is 32 less.', 'Each capital sits exactly 32 codes below its lowercase letter.', 'String.fromCharCode turns the number back into a one-character string.', 'Clearing bit 5 with code & ~32 gives the same number.', 'Shifting between parallel ranges of a code table.'),
      N(6, 'Returns the character unchanged.', 'Digits, capitals and symbols are left as they are.', 'ch is returned as given.', 'Subtracting 32 from these would produce wrong characters.', 'The pass-through case of a conversion.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One code lookup, two comparisons and at most one subtraction; nothing is stored.' },
  },
  teaching: {
    statement: 'You are given one character. If it is a lowercase English letter (a to z), return the same letter in uppercase, working it out from its ASCII code rather than with a built-in case-conversion function. Any other character (a capital, a digit, a symbol) is returned unchanged.',
    inputFormat: 'ch: exactly one character.',
    outputFormat: 'One character: the uppercase form of ch, or ch itself.',
    intuition: 'Characters are stored as numbers. In ASCII the lowercase letters are a block of 26 codes starting at 97 and the capitals a block starting at 65, in the same order, so moving between them is a fixed step of 32.',
    bruteForce: 'Search a written-out lowercase alphabet for the character and return the capital at the same position: at most 26 comparisons.',
    optimal: 'If the code is between 97 and 122, return the character with code - 32; otherwise return the character: O(1).',
    edgeCases: ['The boundary letters a and z must both be converted (97 and 122 are included).', 'A capital letter is returned unchanged, not lowered or shifted again.', 'Digits and symbols such as 7 or # are returned unchanged.', 'The characters just outside the range, ` (96) and { (123), must not change.'],
    mistakes: ['Subtracting 32 from every character, which turns digits and symbols into other symbols.', 'Using < 122 instead of <= 122, which leaves z lowercase.', 'Adding 32 instead of subtracting it, which goes the wrong way.'],
    hints: ['What are the ASCII codes of a and A?', 'Is the gap the same for every letter?', 'Which characters must not be touched at all?'],
    interview: 'Mention the 32-code gap (bit 5 in binary) and that the range test must include both ends. If asked about non-English text, say that ASCII arithmetic only covers a to z and full Unicode needs library support.',
  },
  examples: [
    { name: 'A lowercase letter', raw: { ch: 'g' }, why: 'g is code 103; 103 - 32 = 71, which is G.' },
    { name: 'Already a capital', raw: { ch: 'Q' }, why: 'Q is outside 97 to 122, so it is returned unchanged.' },
    { name: 'A digit', raw: { ch: '7' }, why: 'Digits are not letters and must not be shifted.' },
    { name: 'The last letter', raw: { ch: 'z' }, why: 'z is code 122, the top of the range, and must still be converted to Z.' },
    { name: 'Just past z', raw: { ch: '{' }, why: '{ is code 123, one past z, so it stays as it is.' },
  ],
  generate(rand) {
    const code = rand() < 0.6 ? randInt(rand, 97, 122) : randInt(rand, 33, 126);
    return { ch: String.fromCharCode(code) };
  },
});
