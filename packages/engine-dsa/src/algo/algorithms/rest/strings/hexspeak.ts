import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly num: string;
}

const MAX = 1_000_000_000_000;
const SPEAK = '01ABCDEF';

const header = solveNote(
  'returns the Hexspeak spelling of the decimal number num, or "ERROR" when it has none',
  'num, the decimal number as text',
  'A plain function fits: one number in, one word out, no state to keep between calls.',
  'Spotting "readable" hexadecimal values such as magic numbers in memory dumps.',
);

function parseNum(raw: string | undefined): Parsed<In> {
  const v = (raw ?? '').trim();
  if (v.length === 0) return err('num', 'Enter a whole number from 1 to 1000000000000.');
  if (!/^[0-9]+$/.test(v)) return err('num', 'num must be digits 0–9 only, with no sign, spaces or decimal point.');
  if (v.length > 1 && v.startsWith('0')) return err('num', 'num must not start with a zero.');
  const n = Number(v);
  if (n < 1 || n > MAX) return err('num', `${v} is outside the range 1 to 1000000000000.`);
  return { ok: true, input: { num: v } };
}

/** The hexadecimal text being read (or still left to peel) and the word built so far. */
function draw(v: Vars, input: In): Viz {
  const rows: { label: string; text: string; hot: number[] }[] = [];
  if (typeof v['hex'] === 'string') {
    const i = typeof v['i'] === 'number' && v['i'] < v['hex'].length ? [v['i']] : [];
    rows.push({ label: 'hex', text: v['hex'], hot: i });
  } else if (typeof v['n'] === 'number') {
    const left = v['n'] > 0 ? v['n'].toString(16).toUpperCase() : '';
    rows.push({ label: 'n in hex', text: left, hot: left.length > 0 ? [left.length - 1] : [] });
  } else {
    rows.push({ label: 'num', text: input.num, hot: [] });
  }
  if (typeof v['out'] === 'string') rows.push({ label: 'out', text: v['out'], hot: [] });
  return textViz(rows, 'the hexadecimal digit being turned into a letter is lit');
}

export const hexspeak = problem<In, string>({
  id: 'hexspeak',
  title: 'Hexspeak',
  source: restCredit(543, 'Hexspeak', [
    tufPage('hexspeak', 'Hexspeak'),
    doocs(1271, 'Hexspeak'),
    leetcode('hexspeak', 1271, 'Hexspeak'),
  ]),
  family: 'string',
  catalogueIds: ['t0543'],
  fields: [{ name: 'num', label: 'Number num', hint: 'A whole number from 1 to 1000000000000, written in decimal with no leading zero.' }],
  limits: 'num from 1 to 10^12 (at most 13 decimal digits, so at most 10 hexadecimal digits). Same as the original.',
  parse: (raw) => parseNum(raw['num']),
  oracle({ num }) {
    const spelled = Number(num).toString(16).toUpperCase().replace(/0/g, 'O').replace(/1/g, 'I');
    return /^[A-FIO]+$/.test(spelled) ? spelled : 'ERROR';
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Convert with the library, then check each digit',
    idea: 'Let the language write the number in hexadecimal, then read that text left to right: a 0 becomes O, a 1 becomes I, a letter A–F stays, and any digit 2–9 means the number has no Hexspeak spelling.',
    watch: ['hex', 'out', 'i', 'c'],
    listing: `function solve({ num }) {
  const hex = Number(num).toString(16).toUpperCase();
  let out = '';
  for (let i = 0; i < hex.length; i++) {
    const c = hex[i];
    if (c === '0') {
      out += 'O';
    } else if (c === '1') {
      out += 'I';
    } else if (c >= 'A' && c <= 'F') {
      out += c;
    } else {
      return 'ERROR';
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Writes num in hexadecimal capital letters, hex.', 'Hexspeak is read off the base-16 form of the number, and the answer uses capitals.', 'Number turns the text into a number; toString(16) gives base 16; toUpperCase makes a–f into A–F.', 'Dividing by 16 by hand gives the same digits; the library call is shorter to trust.', 'Any time a number must be shown in another base.'),
      N(3, 'Starts the answer out as an empty word.', 'Letters are added one per hexadecimal digit, left to right.', 'An empty string that grows by concatenation.', 'Collecting into an array and joining at the end suits very long text.', 'Building an output string character by character.'),
      N(4, 'Walks every hexadecimal digit by its index i.', 'Each digit must be turned into a letter or rejected.', 'i runs from 0 to the last index of hex.', 'A for…of loop over hex reads the same characters without an index.', 'A single left-to-right pass over text.'),
      N(5, 'Takes the digit at index i as c.', 'The checks below all look at this one character.', 'Indexing a string gives a one-character string.', 'Calling hex.charAt(i) is the same thing written longer.', 'Naming the current item of a scan.'),
      N(6, 'Checks whether the digit is a zero.', 'Hexspeak shows a zero as the capital letter O.', 'Compares the character with the text "0".', 'A lookup table would replace the whole chain of ifs.', 'Mapping special characters one by one.'),
      N(7, 'Appends the letter O to the answer.', 'A zero digit is spelled as O.', 'String concatenation adds one character at the end.', 'Replacing all zeros at once with a regular expression also works.', 'Translating a symbol into its stand-in.'),
      N(8, 'Checks whether the digit is a one, when it was not a zero.', 'Hexspeak shows a one as the capital letter I.', 'This branch runs only after the zero test failed.', 'Testing for 1 first instead would not change the answer.', 'A chain of exclusive cases.'),
      N(9, 'Appends the letter I to the answer.', 'A one digit is spelled as I.', 'String concatenation adds one character at the end.', 'A lookup string such as "OI" indexed by the digit is an alternative.', 'Translating a symbol into its stand-in.'),
      N(10, 'Checks whether the digit is already a letter from A to F.', 'Hexadecimal letters are allowed in Hexspeak exactly as they are.', 'Two string comparisons: capital letters compare in alphabet order.', 'A regular expression /[A-F]/ says the same thing.', 'Testing that a character lies in a range.'),
      N(11, 'Appends the letter unchanged.', 'A, B, C, D, E and F are already valid Hexspeak letters.', 'String concatenation adds c at the end.', 'Nothing needs converting here.', 'Copying an allowed symbol through.'),
      N(13, 'Gives up and returns "ERROR".', 'A digit from 2 to 9 has no letter in Hexspeak, so the whole number fails.', 'Returning ends the scan at the first bad digit.', 'Marking a flag and finishing the loop would waste the remaining work.', 'Stopping early as soon as the answer is known.'),
      N(16, 'Returns the spelled word.', 'Every digit turned into an allowed letter, so the word is valid Hexspeak.', 'out now holds one letter per hexadecimal digit.', 'Returning hex after replacements would need the same checks elsewhere.', 'The end of a translate-and-validate pass.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(log n)', reason: 'A number n has about log16(n) hexadecimal digits; each is read once, and both hex and out hold that many characters.' },
  },
  optimal: {
    name: 'Peel base-16 digits through one lookup table',
    idea: 'Take the last hexadecimal digit with n % 16, look its letter up in a 16-character table where the digits 2–9 are marked unusable, put the letter in front of the answer, and divide n by 16. The first unusable digit stops everything with "ERROR".',
    watch: ['map', 'n', 'out', 'd', 'ch'],
    listing: `function solve({ num }) {
  const map = 'OI########ABCDEF';
  let n = Number(num);
  let out = '';
  while (n > 0) {
    const d = n % 16;
    const ch = map[d];
    if (ch === '#') {
      return 'ERROR';
    }
    out = ch + out;
    n = Math.floor(n / 16);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Builds the table map: the letter for each base-16 digit, # where there is none.', 'One table replaces the whole chain of tests: index d gives the letter for digit d.', 'Position 0 is O, 1 is I, 2–9 are #, and 10–15 are A–F.', 'A Map or object would work too; a 16-character string is the smallest.', 'Lookup tables for translating small digit ranges.'),
      N(3, 'Turns the decimal text into the number n.', 'The digits are peeled off arithmetically, so a number is needed.', 'Number reads the whole text; 10^12 is far below the safe-integer limit.', 'parseInt(num, 10) does the same here.', 'Moving from text input to arithmetic.'),
      N(4, 'Starts the answer out as an empty word.', 'Letters are found from the last digit to the first, so each new one goes in front.', 'An empty string that grows at the front.', 'Pushing to an array and reversing at the end avoids repeated front-insertion.', 'Building output from least significant digit up.'),
      N(5, 'Keeps going while digits remain in n.', 'When n reaches 0 every hexadecimal digit has been read.', 'Each pass divides n by 16, so it runs once per hexadecimal digit.', 'A for loop over the digit count would need that count first.', 'The classic digit-peeling loop.'),
      N(6, 'Takes the last base-16 digit, d.', 'The remainder after dividing by 16 is exactly the lowest hexadecimal digit.', 'The % operator gives a value from 0 to 15.', 'n & 15 gives the same for small numbers, but bit operators cut at 32 bits.', 'Reading the lowest digit of a number in any base.'),
      N(7, 'Looks up the letter ch for that digit in the table.', 'The table already knows which letter, if any, each digit becomes.', 'Indexing the string map at d.', 'A chain of if tests would do the same with more lines.', 'Translating a value through a table.'),
      N(8, 'Checks whether the digit has no letter.', 'Digits 2 to 9 are marked # and make the whole number fail.', 'Compares the looked-up character with the marker #.', 'Testing d >= 2 && d <= 9 directly would also work.', 'Rejecting input as soon as one part is invalid.'),
      N(9, 'Returns "ERROR" at the first unusable digit.', 'One bad digit is enough; the rest need not be read.', 'Returning ends the loop and the function at once.', 'Finishing the loop and checking afterwards would waste work.', 'Stopping early when the answer is settled.'),
      N(11, 'Puts the letter in front of the answer.', 'Digits come out last-first, so prepending keeps them in reading order.', 'String concatenation with ch on the left.', 'Appending and reversing once at the end is the alternative.', 'Rebuilding a number\'s digits in the right order.'),
      N(12, 'Drops the digit just read by dividing n by 16.', 'The next pass must see the next hexadecimal digit as the lowest one.', 'Math.floor removes the fraction left by the division.', 'Subtracting d first and then dividing gives the same number.', 'Shifting a number one digit to the right in its base.'),
      N(14, 'Returns the spelled word.', 'Every digit had a letter, so the word is valid Hexspeak.', 'out holds the letters in reading order.', 'Nothing else is needed: the error case returned earlier.', 'The end of a digit-peeling loop.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(log n)', reason: 'The loop runs once per hexadecimal digit, about log16(n) times; only the answer grows, one letter per digit.' },
  },
  teaching: {
    statement: 'Hexspeak writes a positive number as a word: first write it in hexadecimal with capital letters, then show every 0 as the letter O and every 1 as the letter I. The result counts only if every character is one of A, B, C, D, E, F, I or O. Given the number in decimal, return its Hexspeak word, or the text ERROR if it has none.',
    inputFormat: 'num: a decimal whole number from 1 to 10^12, given as text with no leading zero.',
    outputFormat: 'The Hexspeak word in capital letters, or the word ERROR when some hexadecimal digit is 2 to 9.',
    intuition: 'Every hexadecimal digit decides one letter on its own: 0 → O, 1 → I, 10–15 → A–F, and 2–9 → impossible. So translate digit by digit, and stop at the first impossible one.',
    bruteForce: 'Ask the language for the hexadecimal text, then scan it with a chain of tests, building the word: O(log n) time and memory.',
    optimal: 'Peel the hexadecimal digits with % 16 and / 16, translate each through a 16-character table, and stop at the first unusable digit: O(log n) time, nothing stored but the answer.',
    edgeCases: ['num = 1 is the single hexadecimal digit 1, so the answer is "I".', 'A one-digit num such as 7 is the hexadecimal digit 7, which has no letter: ERROR.', 'num = 10 is the hexadecimal digit A, valid as it is.', 'The largest num, 10^12, is still exact in a JavaScript number.'],
    mistakes: ['Checking the decimal digits instead of the hexadecimal ones.', 'Leaving the letters lower-case: toString(16) gives a–f.', 'Building the word from the last digit by appending, which spells it backwards.'],
    hints: ['Which hexadecimal digits have a letter, and which never can?', 'How do you get the lowest hexadecimal digit of a number without converting it to text?'],
    interview: 'Ask whether the answer must be capitals and what to return on failure. A library conversion is fine to start; then show the % 16 loop with a lookup table and note it stops early. Both are O(log n) because a number has log16(n) hexadecimal digits.',
  },
  examples: [
    { name: 'Spells a drink', raw: { num: '12648430' }, why: 'In hexadecimal this is C0FFEE, whose zero turns into O: the answer is "COFFEE".' },
    { name: 'A one and a letter', raw: { num: '2753' }, why: 'Hexadecimal AC1: the A and C stay and the 1 becomes I, giving "ACI".' },
    { name: 'A digit with no letter', raw: { num: '100' }, why: 'Hexadecimal 64 contains 6 and 4, which have no Hexspeak letter, so the answer is ERROR.' },
    { name: 'One decimal digit', raw: { num: '7' }, why: 'The smallest length: the single hexadecimal digit 7 has no letter, so ERROR.' },
  ],
  generate(rand) {
    if (rand() < 0.5) {
      const len = randInt(rand, 1, 9);
      let h = SPEAK[randInt(rand, 1, SPEAK.length - 1)] ?? 'A';
      for (let k = 1; k < len; k++) h += SPEAK[randInt(rand, 0, SPEAK.length - 1)] ?? '0';
      return { num: S(parseInt(h, 16)) };
    }
    const top = rand() < 0.3 ? 300 : MAX;
    return { num: S(randInt(rand, 1, top)) };
  },
});
