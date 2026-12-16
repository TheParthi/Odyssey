import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly ch: string;
}

const TITLE = 'Toggle Character Case';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const header = solveNote(
  'returns ch with its case flipped: small letters become capitals, capitals become small, anything else stays',
  'ch, a single character',
  'A plain function: the answer depends on one character and nothing else.',
  'Case-insensitive search, "swap case" buttons in editors, or normalising one typed key.',
);

function parseChar(raw: string | undefined, field: string): Parsed<string> {
  const s = raw ?? '';
  if (s.length === 0) return err(field, 'Enter one character.');
  if (s.length > 1) return err(field, `Enter exactly one character, not ${String(s.length)}.`);
  if (!/^[\x21-\x7E]$/.test(s)) return err(field, 'Only a visible ASCII character (a letter, a digit or a symbol) is accepted.');
  return { ok: true, input: s };
}

export const toggleCharacterCase = problem<In, string>({
  id: 'toggle-character-case',
  title: TITLE,
  source: restCredit(1438, TITLE, [tufPage('toggle-character-case', TITLE)]),
  family: 'string',
  catalogueIds: ['t1438'],
  fields: [{ name: 'ch', label: 'Character ch', hint: 'One visible character: a letter, a digit or a symbol such as # or ?.' }],
  limits: 'Exactly one visible ASCII character (codes 33 to 126). The original allows any printable ASCII character; the space (code 32) is left out only because the input box trims it, and it would come back unchanged anyway.',
  parse(raw): Parsed<In> {
    const c = parseChar(raw['ch'], 'ch');
    if (!c.ok) return c;
    return { ok: true, input: { ch: c.input } };
  },
  oracle({ ch }) {
    const up = ch.toUpperCase();
    return up === ch ? ch.toLowerCase() : up;
  },
  format: (o) => o,
  pic(v, input) {
    const k = typeof v['k'] === 'number' ? v['k'] : null;
    const code = typeof v['code'] === 'number' ? String(v['code']) : '';
    const before = k === null ? [] : Array.from({ length: Math.min(k, 26) }, (_, j): number => j);
    const hot = k === null || k >= 26 ? [] : [k];
    return textViz([
      { label: 'ch', text: input.ch, hot: [0] },
      { label: 'lower', text: LOWER, hot, done: before },
      { label: 'upper', text: UPPER, hot, done: before },
      { label: 'code', text: code },
    ]);
  },
  brute: {
    name: 'Look ch up in the two alphabets',
    idea: 'Write the small alphabet and the capital alphabet one above the other, so the same position holds the two forms of one letter. Walk the 26 positions: if ch is the small letter there, answer the capital at that position, and the other way round. If no position matches, ch is not a letter and comes back unchanged.',
    watch: ['lower', 'upper', 'k'],
    listing: `function solve({ ch }) {
  const lower = 'abcdefghijklmnopqrstuvwxyz';
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let k = 0; k < 26; k++) {
    if (lower[k] === ch) {
      return upper[k];
    }
    if (upper[k] === ch) {
      return lower[k];
    }
  }
  return ch;
}`,
    notes: [
      header,
      N(2, 'Lists the 26 small letters in alphabet order.', 'The small form of a letter must be found before its partner can be picked.', 'A string literal from a to z; position k holds the k-th letter.', 'An array of letters would work the same; a string is shorter to write.', 'Lookup tables that pair two forms of the same thing.'),
      N(3, 'Lists the 26 capital letters in the same order.', 'Position k here is the partner of position k in lower, which makes the swap a lookup.', 'A string literal from A to Z, lined up with lower.', 'A Map from each letter to its partner is clearer but takes 52 entries.', 'Two parallel lists read with one shared index.'),
      N(4, 'Visits each alphabet position k from 0 to 25.', 'ch may be any of the 26 letters in either case, so every position may need checking.', 'k grows by one per pass; the loop ends after the last letter.', 'The optimal version replaces this loop with arithmetic on the character code.', 'A linear search through a short fixed table.'),
      N(5, 'Checks whether ch is the small letter at position k.', 'If it is, its capital partner sits at the same position in upper.', 'Compares two one-character strings with ===.', 'indexOf on lower would find the position without writing the loop.', 'Matching one value against a table entry.'),
      N(6, 'Returns the capital letter that pairs with ch.', 'A small letter toggles to its capital form, and the search is over.', 'Reads upper at the position where lower matched.', 'Returning early avoids checking the remaining letters for nothing.', 'Stopping a search on the first match.'),
      N(8, 'Checks whether ch is the capital letter at position k.', 'Capitals must be toggled too, in the opposite direction.', 'Compares ch with the entry of upper at the same position.', 'Checking both tables in one pass halves the work of two separate loops.', 'Searching two parallel tables together.'),
      N(9, 'Returns the small letter that pairs with ch.', 'A capital toggles to its small form.', 'Reads lower at the position where upper matched.', 'The same early exit as the other branch keeps the shape symmetric.', 'Stopping a search on the first match.'),
      N(12, 'Returns ch unchanged when no position matched.', 'Digits and symbols have no case, so the task keeps them as they are.', 'The loop finished all 26 positions without a match.', 'Returning an empty text or an error here would be wrong for symbols.', 'The fall-through answer after a failed search.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most 26 positions are checked against two fixed 26-letter tables, whatever ch is.' },
  },
  optimal: {
    name: 'Shift the character code by 32',
    idea: 'In ASCII the capitals A to Z have codes 65 to 90 and the small letters a to z have codes 97 to 122, so each small letter sits exactly 32 above its capital. Read the code once: in the small range subtract 32, in the capital range add 32, otherwise return ch as it is.',
    watch: ['code'],
    listing: `function solve({ ch }) {
  const code = ch.charCodeAt(0);
  if (code >= 97 && code <= 122) {
    return String.fromCharCode(code - 32);
  }
  if (code >= 65 && code <= 90) {
    return String.fromCharCode(code + 32);
  }
  return ch;
}`,
    notes: [
      header,
      N(2, 'Reads the ASCII code of ch into code.', 'Both letter ranges and the gap of 32 between them are facts about codes, not about text.', 'charCodeAt(0) gives the number stored for the first and only character.', 'In C++ a char already is a small number, so no call is needed there.', 'Any character test that uses ranges of the code table.'),
      N(3, 'Checks whether code lies in the small-letter range 97 to 122.', "97 is the code of 'a' and 122 the code of 'z'; every small letter lies between them.", 'Two comparisons joined with && test both ends of the range.', "Writing ch >= 'a' && ch <= 'z' compares the same codes without numbers.", 'Range tests for letters, digits or any block of the table.'),
      N(4, 'Returns the capital form by moving 32 codes down.', 'Every capital letter sits exactly 32 codes below its small partner.', 'code - 32 is turned back into a one-character string by fromCharCode.', 'Flipping bit 5 with code ^ 32 does the same job for letters in both directions.', 'Converting a letter between cases without a library call.'),
      N(6, 'Checks whether code lies in the capital range 65 to 90.', "65 is the code of 'A' and 90 the code of 'Z'.", 'The same two-sided range test as before, on the capital block.', 'An else if would read the same; separate ifs with early returns stay flat.', 'The second case of a three-way classification.'),
      N(7, 'Returns the small form by moving 32 codes up.', 'Every small letter sits exactly 32 codes above its capital partner.', 'code + 32 is turned back into a one-character string.', 'toLowerCase() would also do it, but the task is about the code arithmetic.', 'Converting a letter between cases without a library call.'),
      N(9, 'Returns ch unchanged for digits and symbols.', 'Characters outside both letter ranges have no other case.', 'Neither range test passed, so control falls through to here.', 'Adding or subtracting 32 here would turn symbols into other symbols.', 'The default branch that leaves a value untouched.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One code lookup, at most four comparisons and one subtraction or addition, with a single number stored.' },
  },
  teaching: {
    statement: 'You are given one character ch. If it is a small English letter, return the same letter as a capital; if it is a capital English letter, return it as a small letter. Any other character, such as a digit or a punctuation mark, is returned exactly as it is.',
    inputFormat: 'ch: exactly one visible ASCII character.',
    outputFormat: 'One character: ch with its case flipped, or ch itself when it is not a letter.',
    intuition: 'A letter and its other case are two entries of the same alphabet position. In ASCII both alphabets are stored in order and exactly 32 codes apart, so toggling is a move of 32 codes up or down, applied only inside the two letter ranges.',
    bruteForce: 'Line up the small and capital alphabets and search the 26 positions for ch; on a match answer the partner letter at the same position. No match means ch is not a letter, so return it.',
    optimal: 'Read the code of ch. If it is 97–122 subtract 32; if it is 65–90 add 32; otherwise return ch. Constant time, no table.',
    edgeCases: ["The ends of the alphabet, 'a', 'z', 'A' and 'Z', must all toggle correctly.", "Characters just outside the letter ranges, such as '@' (64), '[' (91), '`' (96) and '{' (123), are symbols and stay the same.", 'Digits have no case and come back unchanged.'],
    mistakes: ['Adding or subtracting 32 for every character, which turns symbols and digits into other symbols.', 'Using > and < instead of >= and <=, which leaves the first and last letters untoggled.', 'Swapping the direction: subtracting 32 from a capital gives a symbol, not a small letter.'],
    hints: ['How far apart are the codes of A and a?', 'Which characters should not be touched at all?'],
    interview: 'A warm-up on character encoding. Mention that the gap is 32 because the two alphabets differ in a single bit, so ch ^ 32 toggles any letter, and that library calls such as toupper and tolower exist but the interviewer usually wants the code arithmetic.',
  },
  examples: [
    { name: 'A small letter', raw: { ch: 'g' }, why: 'A small letter in the middle of the alphabet becomes the capital G.' },
    { name: 'A capital letter', raw: { ch: 'M' }, why: 'A capital becomes small: the brute force finds it in the capital row at position 12.' },
    { name: 'A symbol', raw: { ch: '#' }, why: 'Not a letter, so every comparison fails and # comes back unchanged.' },
    { name: 'The last letter', raw: { ch: 'z' }, why: 'Code 122, the top end of the small range, still toggles, to Z.' },
    { name: 'Just past Z', raw: { ch: '[' }, why: 'Code 91, one past Z: a symbol right next to the capitals that must stay the same.' },
  ],
  generate(rand) {
    const roll = rand();
    if (roll < 0.35) return { ch: LOWER[randInt(rand, 0, 25)] ?? 'a' };
    if (roll < 0.7) return { ch: UPPER[randInt(rand, 0, 25)] ?? 'A' };
    return { ch: String.fromCharCode(randInt(rand, 33, 126)) };
  },
});
