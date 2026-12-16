import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX = 20;
const POOL = 'abcxyzABCXYZmnMN09 !#.';

const header = solveNote(
  'returns a copy of s in which every letter is replaced by the next letter of the alphabet, z by a and Z by A, other characters unchanged',
  's, the text to shift',
  'A plain function fits: one string in, one new string out.',
  'Simple letter shifts, such as a Caesar cipher with a shift of one.',
);

/** The text exactly as typed (spaces kept), printable ASCII only, 1 to MAX characters. */
function parseText(raw: string | undefined): Parsed<In> {
  const s = raw ?? '';
  if (s.length === 0) return err('s', 'Enter some text: at least one character.');
  if (s.length > MAX) return err('s', `${String(s.length)} characters is over the limit of ${String(MAX)}.`);
  if (!/^[\x20-\x7e]+$/.test(s)) return err('s', 's may hold English letters, digits, spaces and printable symbols only (no tabs, line breaks or accented letters).');
  return { ok: true, input: { s } };
}

function draw(v: Vars, input: In): Viz {
  const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? [v['i']] : [];
  const rows = [{ label: 's', text: input.s, hot: i }];
  if (typeof v['k'] === 'number' && typeof v['small'] === 'string' && typeof v['big'] === 'string') {
    rows.push({ label: 'small', text: v['small'], hot: v['k'] < 26 ? [v['k']] : [] });
    rows.push({ label: 'big', text: v['big'], hot: v['k'] < 26 ? [v['k']] : [] });
  }
  if (typeof v['out'] === 'string') rows.push({ label: 'out', text: v['out'], hot: v['out'].length > 0 ? [v['out'].length - 1] : [] });
  return textViz(rows, 'the character being shifted, the alphabet position being compared and the last character written are lit');
}

export const changeEveryLetterWithTheNextLexicographic = problem<In, string>({
  id: 'change-every-letter-with-the-next-lexicographic',
  title: 'Change Every Letter with the Next Lexicographic',
  source: restCredit(846, 'Change Every Letter with the Next Lexicographic', [tufPage('change-every-letter-with-the-next-lexicographic', 'Change Every Letter with the Next Lexicographic')]),
  family: 'string',
  catalogueIds: ['t0846'],
  fields: [{ name: 's', label: 'Text s', hint: '1 to 20 characters: English letters, digits, spaces and symbols.' }],
  limits: '1–20 printable ASCII characters. (The original allows up to 100000; 20 keeps the alphabet scan of the slow method readable.)',
  parse: (raw) => parseText(raw['s']),
  oracle({ s }) {
    const from = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const to = 'bcdefghijklmnopqrstuvwxyzaBCDEFGHIJKLMNOPQRSTUVWXYZA';
    const table = new Map([...from].map((c, k) => [c, to[k] ?? c] as const));
    return [...s].map((c) => table.get(c) ?? c).join('');
  },
  format: (o) => JSON.stringify(o),
  pic: draw,
  brute: {
    name: 'Scan the alphabet for every character',
    idea: 'For each character, walk the 26 positions of the lowercase and uppercase alphabets side by side. When the character matches position k, write the letter at position (k + 1) % 26 of the same alphabet, which wraps z to a. If no position matches, the character is not a letter and is copied. Correct, but up to 26 steps per character.',
    watch: ['small', 'big', 'out', 'i', 'next', 'k'],
    listing: `function solve({ s }) {
  const small = 'abcdefghijklmnopqrstuvwxyz';
  const big = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < s.length; i++) {
    let next = s[i];
    for (let k = 0; k < 26; k++) {
      if (small[k] === s[i]) {
        next = small[(k + 1) % 26];
        break;
      }
      if (big[k] === s[i]) {
        next = big[(k + 1) % 26];
        break;
      }
    }
    out += next;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Writes out the lowercase alphabet, small.', 'The letter after position k is at position k + 1.', 'Position 0 is a and position 25 is z.', 'A Map from each letter to its successor would skip the scan.', 'An ordered table to step through.'),
      N(3, 'Writes out the uppercase alphabet, big, in the same order.', 'Uppercase letters shift inside their own alphabet and stay uppercase.', 'Position 0 is A and position 25 is Z.', 'One 52-letter string would mix the cases at the z/A seam.', 'Two parallel tables that share an index.'),
      N(4, 'Starts the answer as an empty string, out.', 'Shifted characters are appended to it in order.', 'One character is added per character of s.', 'An array joined at the end is the usual choice in languages with costly string appends.', 'Building a result string left to right.'),
      N(5, 'Visits every position i of s.', 'Every character must be shifted or copied.', 'i runs from 0 to s.length - 1.', 'A for...of loop would read the same characters.', 'A single pass over a string.'),
      N(6, 'Assumes the character stays as it is, next.', 'Non-letters are copied unchanged; letters overwrite this below.', 'next starts as s[i] itself.', 'Deciding after the scan with a found flag works too.', 'A default value that a search may replace.'),
      N(7, 'Tries each alphabet position k from 0 to 25.', 'The character\'s position decides which letter comes after it.', 'k walks both alphabets at once.', 'indexOf would hide this same scan inside a library call.', 'Linear search over a small fixed table.'),
      N(8, 'Checks whether the character is the lowercase letter at k.', 'A match tells us the character\'s place in the alphabet.', 'Compares small[k] with s[i].', 'A range test on the character code answers in one step.', 'Testing one table entry during a search.'),
      N(9, 'Takes the next lowercase letter, wrapping z to a.', 'The letter after position k is at k + 1, and after 25 comes 0.', '(k + 1) % 26 is k + 1 except for k = 25, where it is 0.', 'An if for k === 25 does the wrap with more code.', 'Stepping around a cycle with the remainder.'),
      N(10, 'Stops scanning the alphabet.', 'The character has been found; later positions cannot match.', 'break leaves the inner loop only.', 'Letting the loop run to 25 wastes steps but gives the same answer.', 'Ending a search once the item is found.'),
      N(12, 'Checks whether the character is the uppercase letter at k.', 'Uppercase letters are matched in their own alphabet.', 'Compares big[k] with s[i].', 'Searching big in a second loop would cost a second scan.', 'Testing one table entry during a search.'),
      N(13, 'Takes the next uppercase letter, wrapping Z to A.', 'Case is kept: an uppercase letter stays uppercase.', '(k + 1) % 26 wraps position 25 back to 0.', 'Using small here would wrongly lower the case.', 'Stepping around a cycle with the remainder.'),
      N(14, 'Stops scanning after the uppercase match.', 'The successor is known; there is nothing more to find.', 'break leaves the inner loop only.', 'A return is not possible here: other characters remain.', 'Ending a search once the item is found.'),
      N(17, 'Appends next to out.', 'It is the shifted letter, or the original character when no letter matched.', 'String append adds one character.', 'Writing into a preallocated array by index is the same idea.', 'Emitting one output item per input item.'),
      N(19, 'Returns the shifted text.', 'Every character has been handled once, in order.', 'out has the same length as s.', 'Modifying s is impossible: strings cannot be changed in place.', 'Returning a freshly built result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n characters costs at most 26 scan steps, a constant, so O(26 · n) = O(n); out holds n characters.' },
  },
  optimal: {
    name: 'Add one to the character code',
    idea: 'Letters have consecutive ASCII codes (a–z are 97–122, A–Z are 65–90), so the next letter is simply code + 1. Only z and Z need care: they wrap back 25 places to a and A. Same O(n) order as the scan; the gain is the constant (a couple of comparisons instead of up to 26 steps per character), and no table is needed.',
    watch: ['out', 'i', 'code'],
    listing: `function solve({ s }) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code === 122 || code === 90) {
      out += String.fromCharCode(code - 25);
    } else if ((code >= 97 && code < 122) || (code >= 65 && code < 90)) {
      out += String.fromCharCode(code + 1);
    } else {
      out += s[i];
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the answer as an empty string, out.', 'Shifted characters are appended to it in order.', 'One character is added per character of s.', 'An array of codes turned into text at the end works as well.', 'Building a result string left to right.'),
      N(3, 'Visits every position i of s.', 'Every character must be shifted or copied.', 'i runs from 0 to s.length - 1.', 's.replace(/[a-z]/gi, …) hides the same loop in a library call.', 'A single pass over a string.'),
      N(4, 'Reads the character\'s numeric code, code.', 'Neighbouring letters have neighbouring codes, so arithmetic finds the next one.', 'charCodeAt(i) returns a number such as 97 for a.', 'Comparing characters as strings cannot add one to them.', 'Working with characters as numbers.'),
      N(5, 'Checks for the last letter of either alphabet, z (122) or Z (90).', 'They have no next letter and must wrap around.', 'Two equality tests on the code.', 'Handling the wrap with a remainder, (code - base + 1) % 26 + base, covers all letters in one formula.', 'Treating the boundary of a cycle specially.'),
      N(6, 'Appends a or A: the code minus 25.', 'z is 25 places after a, and Z 25 after A.', 'String.fromCharCode turns 97 or 65 back into a letter.', 'Writing the literal "a" or "A" would need another test for the case.', 'Wrapping from the end of a range to its start.'),
      N(7, 'Otherwise checks for any other letter, a–y or A–Y.', 'These letters move up by exactly one code.', 'The upper bounds are strict (< 122, < 90) since z and Z were handled above.', 'A regular expression /[a-y]/i tests the same, more slowly.', 'Classifying a character by its code range.'),
      N(8, 'Appends the next letter: the code plus 1.', 'Letters within one alphabet have consecutive codes.', 'String.fromCharCode turns code + 1 back into a letter.', 'Looking the letter up in a table is the slow method above.', 'Stepping to a neighbour in an ordered range.'),
      N(10, 'Copies the character unchanged.', 'Digits, spaces and symbols are not letters and are left alone.', 's[i] is appended as it is.', 'Adding one to them too would turn, say, "9" into ":".', 'Passing values outside the mapped ranges through.'),
      N(13, 'Returns the shifted text.', 'Every character has been handled once.', 'out is as long as s.', 'Returning an array of characters would need a join by the caller.', 'Returning a freshly built result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with a few comparisons per character; the new string holds n characters.' },
  },
  teaching: {
    statement: 'Given a piece of text, replace every English letter by the letter that follows it in the alphabet, keeping its case: a becomes b, M becomes N, and the alphabet wraps so z becomes a and Z becomes A. Any character that is not a letter stays as it is. Return the new text.',
    inputFormat: 's: text of 1 or more printable characters (letters, digits, spaces, symbols).',
    outputFormat: 'The shifted text, shown in double quotes so that spaces at the ends stay visible.',
    intuition: 'Each character is changed on its own and in place, so one pass is enough. Inside one alphabet, "the next letter" is just "the next code", except at z and Z, where it wraps to the start.',
    bruteForce: 'For each character, scan the 26 positions of both alphabets; on a match at k, write the letter at (k + 1) % 26: O(n) time with up to 26 steps per character.',
    optimal: 'Use the codes: add 1 to letters a–y and A–Y, subtract 25 from z and Z, copy the rest. O(n) time and O(n) for the output, with a small constant.',
    edgeCases: ['A single character, such as "z" → "a".', 'Z wraps to A and keeps its uppercase.', 'Text with no letters (for example "42 !") is returned unchanged.', '"@" (64), "[" (91), "`" (96) and "{" (123) sit next to the letter ranges and must not be shifted.'],
    mistakes: ['Adding 1 to z and getting "{" instead of a.', 'Wrapping Z to lowercase a instead of A.', 'Shifting digits or symbols as if they were letters.'],
    hints: ['What is special about the codes of a, b, c, …?', 'Which two letters have no "next" letter, and what should they become?'],
    interview: 'A warm-up: mention consecutive codes, the z/Z wrap, and that non-letters pass through. The general Caesar shift by k uses (code - base + k) % 26 + base.',
  },
  examples: [
    { name: 'Mixed text with wraps', raw: { s: 'Zoo at 9, buzz!' }, why: 'Z and z wrap around, other letters move up by one, and the digit, spaces and symbols stay.' },
    { name: 'Single letter z', raw: { s: 'z' }, why: 'The smallest input, and the lowercase wrap on its own.' },
    { name: 'Range neighbours', raw: { s: '@AYZ[`ayz{' }, why: 'Letters at both ends of each range next to the symbols just outside them.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    let s = '';
    for (let k = 0; k < n; k++) s += POOL[randInt(rand, 0, POOL.length - 1)] ?? 'a';
    return { s };
  },
});
