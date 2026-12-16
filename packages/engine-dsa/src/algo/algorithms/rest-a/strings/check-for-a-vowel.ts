import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly ch: string;
}

const TITLE = 'Check for a Vowel';
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
const VOWELS = 'aeiouAEIOU';
const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

const header = solveNote(
  'returns true when the letter ch is a vowel (a, e, i, o or u in either case) and false otherwise',
  'ch, a single English letter',
  'A plain function: the answer depends on one character and nothing else.',
  'Word games, pluralising or choosing "a" or "an", and other spelling rules that look at one letter.',
);

export const checkForAVowel = problem<In, boolean>({
  id: 'check-for-a-vowel',
  title: TITLE,
  source: restCredit(1439, TITLE, [tufPage('check-for-a-vowel', TITLE)]),
  family: 'string',
  catalogueIds: ['t1439'],
  fields: [{ name: 'ch', label: 'Letter ch', hint: 'One English letter, small or capital, such as E or k.' }],
  limits: 'Exactly one English letter, A to Z or a to z, the same as the original limits.',
  parse(raw): Parsed<In> {
    const s = raw['ch'] ?? '';
    if (s.length === 0) return err('ch', 'Enter one letter.');
    if (s.length > 1) return err('ch', `Enter exactly one letter, not ${String(s.length)} characters.`);
    if (!/^[A-Za-z]$/.test(s)) return err('ch', `"${s}" is not an English letter A to Z or a to z.`);
    return { ok: true, input: { ch: s } };
  },
  oracle({ ch }) {
    return /^[aeiou]$/i.test(ch);
  },
  format: (o) => String(o),
  pic(v, input) {
    const k = typeof v['k'] === 'number' ? v['k'] : null;
    const idx = typeof v['idx'] === 'number' ? v['idx'] : null;
    const mask = typeof v['mask'] === 'number' ? v['mask'] : null;
    const set: number[] = [];
    if (mask !== null) for (let j = 0; j < 26; j++) if (((mask >> j) & 1) === 1) set.push(j);
    return textViz([
      { label: 'ch', text: input.ch, hot: [0] },
      { label: 'vowels', text: VOWELS, hot: k === null || k >= VOWELS.length ? [] : [k], done: k === null ? [] : Array.from({ length: Math.min(k, VOWELS.length) }, (_, j): number => j) },
      { label: 'mask bits', text: ALPHABET, hot: idx === null ? [] : [idx], done: set },
    ]);
  },
  brute: {
    name: 'Compare ch with each of the ten vowels',
    idea: 'Write out the five vowels in both cases, ten characters in all, and compare ch with each in turn. Any match means ch is a vowel; if all ten comparisons fail it is a consonant. At most ten comparisons for one letter.',
    watch: ['vowels', 'k'],
    listing: `function solve({ ch }) {
  const vowels = 'aeiouAEIOU';
  for (let k = 0; k < vowels.length; k++) {
    if (vowels[k] === ch) {
      return true;
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Lists the five vowels in small and capital form.', 'The check ignores case, so both forms of each vowel must count.', 'A ten-character string literal, small vowels first.', 'Lowering ch first would let the list hold only five letters.', 'Membership tests against a small fixed set.'),
      N(3, 'Visits each vowel by its position k.', 'ch must be compared with every vowel before it can be called a consonant.', 'k runs from 0 to 9 across the vowels text.', 'includes() does the same loop inside the library.', 'A linear membership test over a short list.'),
      N(4, 'Checks whether ch equals the vowel at position k.', 'One equal comparison proves ch is a vowel.', 'Compares two one-character strings with ===.', 'Comparing codes would work too but adds a conversion for nothing.', 'Testing one candidate against a value.'),
      N(5, 'Returns true as soon as a vowel matches.', 'The remaining comparisons cannot change a positive answer.', 'Leaves the function early with true.', 'Setting a flag and breaking would also work but takes more lines.', 'Stopping a search on the first hit.'),
      N(8, 'Returns false after all ten comparisons failed.', 'Reaching this line means ch is a letter that is not a vowel.', 'The loop finished without returning, so the answer is negative.', 'Returning false inside the loop on the first mismatch would be wrong.', 'The "not found" answer after a full search.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most ten comparisons against a fixed ten-character list, whatever the letter is.' },
  },
  optimal: {
    name: 'One bit per letter: a vowel mask',
    idea: 'Number the letters a = 0 to z = 25 and build a 26-bit number with a 1 at the positions of a, e, i, o and u (0, 4, 8, 14, 20). Fold ch to its small form with | 32, subtract the code of a to get its position, and read that bit of the mask. One shift and one AND decide the answer, with no comparisons against letters.',
    watch: ['mask', 'idx'],
    listing: `function solve({ ch }) {
  const mask = (1 << 0) | (1 << 4) | (1 << 8) | (1 << 14) | (1 << 20);
  const idx = (ch.charCodeAt(0) | 32) - 97;
  return ((mask >> idx) & 1) === 1;
}`,
    notes: [
      header,
      N(2, 'Builds a mask with one bit set for each vowel position.', 'a, e, i, o and u are letters 0, 4, 8, 14 and 20 of the alphabet, so those five bits mark the vowels.', 'Each 1 << p sets bit p, and | joins the five bits into one number.', 'Writing the number 1065233 directly is shorter but hides where it came from.', 'Storing a small set of positions as bits of one integer.'),
      N(3, "Works out ch's position in the alphabet, ignoring case.", 'The mask is indexed by position 0 to 25, the same for small and capital letters.', "| 32 sets the bit that separates capitals from small letters, so 'E' (69) becomes 'e' (101); subtracting 97 gives 4.", 'Calling toLowerCase() first would also fold the case, at the cost of a new string.', 'Case-insensitive character work in ASCII.'),
      N(4, 'Returns whether the bit at that position is set.', 'A set bit means the letter is one of the five vowels.', 'mask >> idx brings the bit to the lowest place; & 1 keeps only that bit.', 'Testing mask & (1 << idx) against 0 is the same check written the other way.', 'Reading one flag out of a packed bit set.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A fixed mask, one OR, one subtraction, one shift and one AND, whatever the letter.' },
  },
  teaching: {
    statement: 'You are given one English letter ch, small or capital. Return true if it is a vowel, that is one of a, e, i, o, u in either case, and false if it is any other letter. The letter y counts as a consonant here.',
    inputFormat: 'ch: exactly one letter, A to Z or a to z.',
    outputFormat: 'One word: true when ch is a vowel, false otherwise.',
    intuition: 'Only five letters are vowels, and case does not matter. So either fold the letter to one case and test it against five letters, or remember the five vowel positions in a single number and look the letter up there.',
    bruteForce: 'Compare ch with each of the ten characters a, e, i, o, u, A, E, I, O, U. Any match gives true; otherwise false.',
    optimal: 'Fold ch to small with | 32, take its position p = code - 97, and read bit p of a mask that has bits 0, 4, 8, 14 and 20 set. O(1) with no letter comparisons.',
    edgeCases: ['A capital vowel such as E must give true, the same as its small form.', 'y is not a vowel in this problem, so it gives false.', 'The first and last letters, a (a vowel) and z (not one), sit at the ends of the alphabet.'],
    mistakes: ['Checking only the small vowels, so capital vowels wrongly give false.', 'Counting y as a vowel when the task lists only five.', 'Writing ch == "a" || "e" || ..., which is always true because a non-empty string is truthy.'],
    hints: ['How can one test cover both E and e?', 'Which five positions in the alphabet hold vowels?'],
    interview: 'A warm-up. Ask whether y counts and whether capitals can appear. A switch with five cases or a lookup string is the expected answer; the bit-mask version is a nice extra that shows you can pack a set into one integer.',
  },
  examples: [
    { name: 'A capital vowel', raw: { ch: 'E' }, why: 'Case must not matter: E is found among the capital vowels and the mask bit 4 is set.' },
    { name: 'A small consonant', raw: { ch: 'k' }, why: 'All ten comparisons fail, and bit 10 of the mask is 0, so the answer is false.' },
    { name: 'The letter y', raw: { ch: 'y' }, why: 'y is a consonant here; a common trap.' },
    { name: 'The first letter', raw: { ch: 'a' }, why: 'Position 0: the very first comparison and the lowest bit of the mask both say vowel.' },
  ],
  generate(rand) {
    if (rand() < 0.4) return { ch: VOWELS[randInt(rand, 0, VOWELS.length - 1)] ?? 'a' };
    return { ch: LETTERS[randInt(rand, 0, LETTERS.length - 1)] ?? 'b' };
  },
});
