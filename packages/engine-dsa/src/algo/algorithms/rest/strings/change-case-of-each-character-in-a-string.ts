import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX = 30;
const POOL = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 !?.,-_@#';

const header = solveNote(
  'returns a copy of s in which every lowercase letter becomes uppercase and every uppercase letter becomes lowercase',
  's, the text to convert',
  'A plain function fits: one string in, one new string out.',
  'Text tools such as a "toggle case" button in an editor.',
);

/** The text exactly as typed (spaces kept), printable ASCII only, 0 to MAX characters. */
function parseText(raw: string | undefined): Parsed<In> {
  const s = raw ?? '';
  if (s.length > MAX) return err('s', `${String(s.length)} characters is over the limit of ${String(MAX)}.`);
  if (!/^[\x20-\x7e]*$/.test(s)) return err('s', 's may hold English letters, digits, spaces and printable symbols only (no tabs, line breaks or accented letters).');
  return { ok: true, input: { s } };
}

function draw(v: Vars, input: In): Viz {
  const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? [v['i']] : [];
  const rows = [{ label: 's', text: input.s, hot: i }];
  if (typeof v['out'] === 'string') rows.push({ label: 'out', text: v['out'], hot: v['out'].length > 0 ? [v['out'].length - 1] : [] });
  return textViz(rows, 'the character being converted and the last one written are lit');
}

export const changeCaseOfEachCharacterInAString = problem<In, string>({
  id: 'change-case-of-each-character-in-a-string',
  title: 'Change Case of Each Character in a String',
  source: restCredit(837, 'Change Case of Each Character in a String', [tufPage('change-case-of-each-character-in-a-string', 'Change Case of Each Character in a String'), tufPage('toggle-cases-in-string', 'Toggle Cases in String')]),
  family: 'string',
  catalogueIds: ['t0837', 't1442'],
  fields: [{ name: 's', label: 'Text s', hint: 'Up to 30 characters: English letters, digits, spaces and symbols. May be empty.' }],
  limits: '0–30 printable ASCII characters. (The original allows up to 100000; 30 keeps every step readable.)',
  parse: (raw) => parseText(raw['s']),
  oracle({ s }) {
    return [...s].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('');
  },
  format: (o) => JSON.stringify(o),
  pic: draw,
  brute: {
    name: 'Look each character up in two alphabets',
    idea: 'Write out the lowercase and uppercase alphabets. For each character, search both: found at position a in the lowercase one, write the uppercase letter at a; found in the uppercase one, write the lowercase partner; found in neither, copy it. Correct and easy to trust, but each character may cost up to 52 comparisons.',
    watch: ['small', 'big', 'out', 'i', 'c', 'a', 'b'],
    listing: `function solve({ s }) {
  const small = 'abcdefghijklmnopqrstuvwxyz';
  const big = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const a = small.indexOf(c);
    const b = big.indexOf(c);
    if (a >= 0) {
      out += big[a];
    } else if (b >= 0) {
      out += small[b];
    } else {
      out += c;
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Writes out the lowercase alphabet, small.', 'A letter\'s position in it pairs it with its uppercase partner.', 'Position 0 is a, position 25 is z.', 'A Map from each letter to its partner would avoid the search.', 'A lookup table spelled out by hand.'),
      N(3, 'Writes out the uppercase alphabet, big, in the same order.', 'The same position in both strings holds the two cases of one letter.', 'Position 0 is A, position 25 is Z.', 'Building it with toUpperCase would hide the table being used.', 'Two parallel tables that share an index.'),
      N(4, 'Starts the answer as an empty string, out.', 'Converted characters are appended to it one by one.', 'Each pass of the loop adds exactly one character.', 'Collecting into an array and joining at the end avoids repeated string copies in some languages.', 'Building a result string left to right.'),
      N(5, 'Visits every position i of s.', 'Every character must be converted or copied.', 'i runs from 0 to s.length - 1; an empty s skips the loop.', 'A for...of loop over the characters reads the same values.', 'A single pass over a string.'),
      N(6, 'Reads the current character, c.', 'It is the character to classify and convert.', 's[i] gives a one-character string.', 'charCodeAt(i) would give its number instead, which the faster method uses.', 'Reading one item of a sequence.'),
      N(7, 'Looks c up in the lowercase alphabet, a.', 'If c is a lowercase letter, a is its position; otherwise -1.', 'indexOf scans small from the start until it finds c.', 'This scan is what makes the method slow: up to 26 comparisons.', 'Finding a value\'s position by linear search.'),
      N(8, 'Looks c up in the uppercase alphabet, b.', 'If c is an uppercase letter, b is its position; otherwise -1.', 'indexOf scans big the same way.', 'Searching big only when a is -1 would save some work.', 'Finding a value\'s position by linear search.'),
      N(9, 'Checks whether c is a lowercase letter.', 'Lowercase letters must turn uppercase.', 'a >= 0 means indexOf found c in small.', 'Testing c >= "a" && c <= "z" decides the same without a table.', 'Branching on the result of a lookup.'),
      N(10, 'Appends the uppercase partner big[a].', 'The same position in big holds the same letter in uppercase.', 'Indexing big at a reads one character.', 'c.toUpperCase() gives the same letter using the built-in.', 'Translating through parallel tables.'),
      N(11, 'Otherwise checks whether c is an uppercase letter.', 'Uppercase letters must turn lowercase.', 'b >= 0 means indexOf found c in big.', 'Checking big first and small second gives the same result.', 'A second branch for a second category.'),
      N(12, 'Appends the lowercase partner small[b].', 'The same position in small holds the same letter in lowercase.', 'Indexing small at b reads one character.', 'c.toLowerCase() gives the same letter using the built-in.', 'Translating through parallel tables.'),
      N(14, 'Copies c unchanged.', 'Digits, spaces and symbols have no case to change.', 'c is found in neither alphabet, so it goes into out as it is.', 'Dropping such characters would change the text, which is not asked for.', 'The default branch that passes other values through.'),
      N(17, 'Returns the converted text.', 'Every character has been handled once, in order.', 'out has the same length as s.', 'Changing s itself is impossible: strings in JavaScript cannot be modified.', 'Returning a freshly built result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n characters costs at most 52 comparisons, a constant, so the total is O(n) with a large constant; out holds n characters.' },
  },
  optimal: {
    name: 'Shift the character code by 32',
    idea: 'In ASCII, a–z are the codes 97–122 and A–Z are 65–90, so the two cases of a letter are always exactly 32 apart. Read each code, test its range, and add or subtract 32. Same O(n) order as the lookup; the gain is only the constant (two range tests instead of up to 52 comparisons), and no table is needed.',
    watch: ['out', 'i', 'code'],
    listing: `function solve({ s }) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code >= 97 && code <= 122) {
      out += String.fromCharCode(code - 32);
    } else if (code >= 65 && code <= 90) {
      out += String.fromCharCode(code + 32);
    } else {
      out += s[i];
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the answer as an empty string, out.', 'Converted characters are appended to it in order.', 'One character is added per pass of the loop.', 'An array of codes turned into text at the end works as well.', 'Building a result string left to right.'),
      N(3, 'Visits every position i of s.', 'Every character must be converted or copied.', 'i runs from 0 to s.length - 1; an empty s skips the loop.', 's.replace with a callback hides the loop inside a library call.', 'A single pass over a string.'),
      N(4, 'Reads the character\'s numeric code, code.', 'Letter cases differ by a fixed amount in their codes.', 'charCodeAt(i) returns a number, 97 for a and 65 for A.', 'Comparing characters as strings ("a" <= c) also works, but the shift needs the number.', 'Working with characters as numbers.'),
      N(5, 'Checks whether code is a lowercase letter, 97–122.', 'Only those codes have an uppercase partner 32 below.', 'Two comparisons bound the range a..z.', 'A regular expression /[a-z]/ tests the same, more slowly.', 'Classifying a character by its code range.'),
      N(6, 'Appends the uppercase letter, code - 32.', 'Uppercase codes sit exactly 32 below lowercase ones.', 'String.fromCharCode turns the shifted number back into a character.', 'Flipping bit 5 with code ^ 32 does the same in one operation.', 'Mapping between two ranges that are a fixed distance apart.'),
      N(7, 'Otherwise checks for an uppercase letter, 65–90.', 'Only those codes have a lowercase partner 32 above.', 'Two comparisons bound the range A..Z.', 'Testing this range first is equally correct.', 'A second range test for a second category.'),
      N(8, 'Appends the lowercase letter, code + 32.', 'Lowercase codes sit exactly 32 above uppercase ones.', 'String.fromCharCode turns the number back into a character.', 'code | 32 sets the lowercase bit and gives the same result for letters.', 'Mapping between two ranges that are a fixed distance apart.'),
      N(10, 'Copies the character unchanged.', 'Digits, spaces and symbols have no case.', 's[i] is appended as it is.', 'Shifting these by 32 would turn, say, a space into "@" by mistake.', 'Passing values outside the mapped ranges through.'),
      N(13, 'Returns the converted text.', 'Every character has been handled once.', 'out is as long as s.', 'Returning an array of characters would need a join by the caller.', 'Returning a freshly built result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with two range tests per character; the new string holds n characters.' },
  },
  teaching: {
    statement: 'Given a piece of text, return a new text in which every lowercase English letter is replaced by its uppercase form and every uppercase letter by its lowercase form. Digits, spaces and other symbols stay exactly as they are, in the same places.',
    inputFormat: 's: text of 0 or more printable characters (letters, digits, spaces, symbols).',
    outputFormat: 'The converted text, shown in double quotes so that spaces at the ends stay visible.',
    intuition: 'Each character is handled on its own and in place, so one pass is enough. The only question per character is "is it a letter, and of which case?"',
    bruteForce: 'Find each character in a written-out lowercase and uppercase alphabet and swap it for the partner at the same position: O(n) time with up to 52 comparisons per character.',
    optimal: 'Use the ASCII codes: lowercase letters are 32 above their uppercase forms, so subtract or add 32 after a range test. Still O(n) time and O(n) for the output, with a smaller constant.',
    edgeCases: ['Empty text → empty text.', 'No letters at all (for example "42 !?") → returned unchanged.', 'Spaces at the start or end are kept.', 'Letters right next to symbols, such as "@" (64) and "[" (91), must not be shifted.'],
    mistakes: ['Shifting every character by 32, which turns spaces and digits into other symbols.', 'Using < 122 instead of <= 122 and leaving z unconverted.', 'Trying to change s in place: JavaScript strings cannot be modified.'],
    hints: ['How far apart are the codes of "a" and "A"? Is it the same for every letter?', 'Which characters should not be touched at all?'],
    interview: 'A warm-up: say the ASCII distance of 32 (or the XOR-32 bit trick), mention that non-letters pass through, and ask whether accented or other non-English letters can appear.',
  },
  examples: [
    { name: 'Mixed text', raw: { s: 'Rain at 5PM, sun Later!' }, why: 'Both cases, a digit, spaces and punctuation in one line: every branch runs.' },
    { name: 'Empty text', raw: { s: '' }, why: 'The original allows length 0; the loop never runs and the answer is empty.' },
    { name: 'Edge letters and neighbours', raw: { s: 'zA@[`{aZ' }, why: 'a, z, A and Z sit at the ends of their ranges; @ [ ` { sit just outside and must stay.' },
  ],
  generate(rand) {
    const n = rand() < 0.1 ? 0 : randInt(rand, 1, MAX);
    let s = '';
    for (let k = 0; k < n; k++) s += POOL[randInt(rand, 0, POOL.length - 1)] ?? 'a';
    return { s };
  },
});
