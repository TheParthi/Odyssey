import type { Parsed } from '../../../types.js';
import { lower, textViz } from '../../basics/kit.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the digits of the number words found in s, reading left to right and skipping every other letter',
  's',
  'A plain function is enough; the text is the only input.',
  'Pulling numbers out of spelled-out text, such as voice-typed codes or garbled transcripts.',
);

const MAX = 16;
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

export const convertNumberWordsToDigits = problem<In, string>({
  id: 'convert-number-words-to-digits',
  title: 'Convert Number Words to Digits',
  source: restCredit(1093, 'Convert Number Words to Digits', [
    tufPage('convert-number-words-to-digits', 'Convert Number Words to Digits'),
    { label: 'TakeUForward article: "Convert Number Words to Digits"', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/convert-number-words-to-digits', relation: 'same-problem' },
  ]),
  family: 'string',
  catalogueIds: ['t1093'],
  fields: [{ name: 's', label: 'Text s', hint: `1 to ${S(MAX)} lowercase letters a–z, no spaces.` }],
  limits: `1–${S(MAX)} lowercase letters. (The original allows up to 100,000; ${S(MAX)} keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const s = lower((raw['s'] ?? '').trim(), 's', MAX);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const found = s.match(new RegExp(WORDS.join('|'), 'g')) ?? [];
    return found.map((w) => S(WORDS.indexOf(w))).join('');
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const len = typeof v['len'] === 'number' && v['len'] <= 5 ? v['len'] : 1;
    const d = typeof v['d'] === 'number' && v['d'] < 10 ? v['d'] : null;
    const width = d !== null ? (WORDS[d]?.length ?? 1) : len;
    const hot = i === null || i >= input.s.length ? [] : Array.from({ length: Math.min(width, input.s.length - i) }, (_, x) => i + x);
    const out = typeof v['out'] === 'string' ? v['out'] : '';
    return textViz([
      { label: 's', text: input.s, hot, done: i === null ? [] : Array.from({ length: Math.min(i, input.s.length) }, (_, x) => x) },
      { label: 'digits', text: out },
    ]);
  },
  brute: {
    name: 'Try all ten words at every position',
    idea: 'At each position, test every one of the ten number words to see whether it starts there. If one does, write its digit and jump past the word; otherwise skip one letter. Always ten tests per position, each comparing up to five letters.',
    watch: ['i', 'd', 'found', 'out'],
    listing: `function solve({ s }) {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  let out = '';
  let i = 0;
  while (i < s.length) {
    let found = -1;
    for (let d = 0; d < 10; d++) {
      if (s.startsWith(words[d], i)) {
        found = d;
      }
    }
    if (found >= 0) {
      out += String(found);
      i += words[found].length;
    } else {
      i++;
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Lists the ten number words, in digit order.', 'A word\'s position in the list is its digit, so no separate table is needed.', 'Index 0 holds "zero", index 9 holds "nine".', 'A Map from word to digit is the other common choice.', 'Using array positions as values.'),
      N(3, 'Starts the answer out as an empty string.', 'Digits are appended as words are found; none found means an empty answer.', 'String concatenation in a loop is fine at these sizes.', 'Collecting digits in an array and joining once is faster for huge inputs.', 'Building an output string step by step.'),
      N(4, 'Starts the reading position i at 0.', 'Words are matched from left to right.', 'i jumps by a whole word on a match and by one letter otherwise.', 'A for loop cannot jump by a variable amount as cleanly.', 'A scanner with variable-length steps.'),
      N(5, 'Keeps going while letters remain.', 'Every position may start a number word.', 'Stops when i reaches the end of s.', 'Nothing simpler.', 'The main loop of a left-to-right scan.'),
      N(6, 'Resets found to -1, meaning "no word starts here yet".', 'Each position is judged fresh.', '-1 is not a digit, so it means "none".', 'A boolean plus a digit variable would need two resets.', 'A sentinel for "nothing matched".'),
      N(7, 'Tries each digit d from 0 to 9.', 'Any of the ten words might start at i.', 'd indexes the words list.', 'Stopping at the first match is safe (no word is a prefix of another) but this version checks all ten.', 'Exhaustive matching against a small dictionary.'),
      N(8, 'Checks whether word d starts exactly at position i.', 'A match must line up letter by letter from i.', 'startsWith with a start position compares in place, without copying.', 'Comparing s.slice(i, i + len) builds a new string each time.', 'Matching a pattern at a fixed position.'),
      N(9, 'Records d as the matching digit.', 'The word for d starts at i.', 'At most one word can match, since none is a prefix of another.', 'Breaking out of the loop here would save a few checks.', 'Remembering a match.'),
      N(12, 'Checks whether a number word starts at i.', 'Only then is a digit written.', 'found is -1 when none of the ten words matched.', 'Testing found !== -1 says the same.', 'Branching on a match.'),
      N(13, 'Appends the matched digit to the answer.', 'The digits appear in the order their words appear.', 'String(found) turns the digit into a character.', 'Looking the digit up in a table would be needed for non-ordered words.', 'Writing output on a match.'),
      N(14, 'Jumps past the whole matched word.', 'Its letters are used up and must not start another match.', 'i grows by the word\'s length (3 to 5).', 'Moving by one would let an overlapping word match inside it.', 'Consuming a matched token.'),
      N(16, 'Skips one letter.', 'No number word starts here, so this letter is just noise.', 'i grows by one letter.', 'Skipping more than one could jump over the start of a word.', 'Discarding unmatched input.'),
      N(19, 'Returns the collected digits.', 'Every position has been handled.', 'out may be empty if no number word was found.', 'Returning a number would lose leading zeros.', 'The end of a scan.'),
    ],
    complexity: { time: 'O(10·5·N) = O(N)', space: 'O(N)', reason: 'At each of the N positions all ten words are compared, each over at most five letters; the answer string can hold up to N/3 digits.' },
  },
  optimal: {
    name: 'Look up the next 3, 4 or 5 letters in a word map',
    idea: 'Every number word is 3, 4 or 5 letters long. At each position, take the next 3 letters, then 4, then 5, and look each up in a map from word to digit. At most three lookups per position, and at most one can match.',
    watch: ['i', 'len', 'out'],
    listing: `function solve({ s }) {
  const digit = new Map([['zero', '0'], ['one', '1'], ['two', '2'], ['three', '3'], ['four', '4'], ['five', '5'], ['six', '6'], ['seven', '7'], ['eight', '8'], ['nine', '9']]);
  let out = '';
  let i = 0;
  while (i < s.length) {
    let len = 3;
    while (len <= 5 && !digit.has(s.slice(i, i + len))) {
      len++;
    }
    if (len <= 5) {
      out += digit.get(s.slice(i, i + len));
      i += len;
    } else {
      i++;
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Builds a map from each number word to its digit, digit.', 'A hash lookup answers "is this a number word?" in one step.', 'new Map with ten [word, digit] pairs.', 'A trie walks letter by letter and stops early on a miss; the map is shorter to write.', 'Dictionary lookup of fixed tokens.'),
      N(3, 'Starts the answer out as an empty string.', 'Digits are appended in order of appearance.', 'An empty string is the answer if nothing matches.', 'An array of digits joined at the end is the same.', 'Building an output string.'),
      N(4, 'Starts the reading position i at 0.', 'Words are matched left to right.', 'i jumps by a word length or by one letter.', 'Nothing simpler.', 'A scanner with variable-length steps.'),
      N(5, 'Keeps going while letters remain.', 'Each position might start a word.', 'Stops at the end of s.', 'Nothing simpler.', 'The main loop of a left-to-right scan.'),
      N(6, 'Starts the candidate length len at 3, the shortest word length.', 'one, two and six have 3 letters; no word is shorter.', 'len will try 3, 4 and 5.', 'Trying 5, 4, 3 instead works too, since only one length can match.', 'Bounding a search by known token sizes.'),
      N(7, 'Grows len while the next len letters are not a number word.', 'Only lengths 3–5 can match; stop at the first that does.', 'slice(i, i + len) takes the candidate; digit.has looks it up.', 'Checking all three lengths without stopping is the same work at most.', 'Trying a few fixed-size windows.'),
      N(8, 'Tries one letter longer.', 'The shorter candidate was not a number word.', 'len grows by one.', 'Nothing simpler.', 'Widening a candidate window.'),
      N(10, 'Checks whether some length matched.', 'If len passed 5, no number word starts at i.', 'len stops at 3, 4 or 5 on a match, or reaches 6 otherwise.', 'A separate found flag says the same with more code.', 'Branching on a match.'),
      N(11, 'Appends the digit of the matched word.', 'The word maps to exactly one digit.', 'digit.get with the same slice returns its digit.', 'Storing the slice in a variable saves one slice.', 'Writing output on a match.'),
      N(12, 'Jumps past the matched word.', 'Its letters are used up.', 'i grows by len, the matched length.', 'Moving by one could match a word inside this one.', 'Consuming a matched token.'),
      N(14, 'Skips one letter.', 'No number word starts at i.', 'i grows by one letter.', 'Skipping more could miss the start of a word.', 'Discarding unmatched input.'),
      N(17, 'Returns the collected digits.', 'Every position has been handled.', 'May be empty when there were no number words.', 'Returning a number would drop leading zeros such as in "0" + "1".', 'The end of a scan.'),
    ],
    complexity: { time: 'O(N)', space: 'O(N + S)', reason: 'At most three slices of up to five letters and three map lookups per position; the answer takes O(N) and the word map O(S), S being the total letters of the ten words.' },
  },
  teaching: {
    statement: 'A string s of lowercase letters may contain English number words from "zero" to "nine" mixed with other letters. Read s from left to right: whenever a number word starts at the current position, write its digit and continue right after the word; otherwise skip one letter. Return the digits written, in order, as a string (empty if none).',
    inputFormat: 's: lowercase letters a–z, no spaces.',
    outputFormat: 'A string of digits, possibly empty.',
    intuition: 'Only ten words matter and they are 3 to 5 letters long, so at each position there are at most three candidates to look up. No word is the beginning of another, so at most one can match.',
    bruteForce: 'Compare all ten words at every position: still linear, but with a constant of about 50 letter comparisons per position.',
    optimal: 'Look up the next 3, 4 and 5 letters in a word → digit map and jump past a match: O(N) time, O(N + S) space.',
    edgeCases: ['No number words at all, such as "xyz" → the empty string.', 'A single letter → the empty string, since every word has at least 3 letters.', 'Words that share letters across a boundary, such as "nineight": after "nine" the scan continues at "ight", which is not a word.', 'Repeated words such as "oneone" → "11".'],
    mistakes: ['Moving i by one after a match, which can find a second word inside the first.', 'Reading past the end of s when slicing (slice simply returns a shorter string, which is safe).', 'Returning a number instead of a string and losing leading zeros.'],
    hints: ['How long can a number word be? How many candidates does that leave at each position?', 'After a match, where must the scan continue?'],
    interview: 'Ask whether overlapping words count (here they do not: matching resumes after the word). A map of ten words or a small trie both give O(N); a trie is worth mentioning when the dictionary is large.',
  },
  examples: [
    { name: 'Words with noise in between', raw: { s: 'qsixtwoxnine' }, why: 'Letters q and x are skipped; six, two and nine give "629", using 3- and 4-letter matches.' },
    { name: 'Overlap is not counted twice', raw: { s: 'sevenineight' }, why: '"seven" is used, so the scan restarts at "ineight": i and n are skipped (no "nine" is left to find) and "eight" gives 8, answer "78".' },
    { name: 'Single letter', raw: { s: 'z' }, why: 'The smallest input: too short for any word, so the answer is empty.' },
    { name: 'Five-letter words', raw: { s: 'threezero' }, why: '"three" needs the 5-letter window, then "zero" the 4-letter one: "30".' },
  ],
  generate(rand) {
    const parts: string[] = [];
    let len = 0;
    const target = randInt(rand, 1, MAX);
    while (len < target) {
      const piece = rand() < 0.5 ? (WORDS[randInt(rand, 0, 9)] ?? 'one') : 'abcehinorstuvwxz'[randInt(rand, 0, 15)] ?? 'x';
      if (len + piece.length > MAX) break;
      parts.push(piece);
      len += piece.length;
    }
    const s = parts.join('');
    return { s: s === '' ? 'q' : s };
  },
});
