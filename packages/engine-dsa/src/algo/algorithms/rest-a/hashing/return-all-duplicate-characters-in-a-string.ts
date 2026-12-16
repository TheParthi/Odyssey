import type { Parsed, Viz } from '../../../types.js';
import { hashViz, lower, randWord, textViz } from '../../basics/kit.js';
import { N, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns every letter that occurs more than once, written as the letter followed by its count, in alphabetical order and separated by spaces',
  's',
  'A plain function is enough: counting letters needs no state that outlives the call.',
  'Spotting repeated entries in a log, a code or a word, and saying how often each repeats.',
);

function scanPic(s: string, i: unknown, j: unknown, parts: unknown): Viz {
  const hot = [i, j].filter((x): x is number => typeof x === 'number' && x < s.length);
  const answer = Array.isArray(parts) ? parts.join(' ') : '';
  return textViz([
    { label: 's', text: s, hot },
    { label: 'answer', text: answer },
  ]);
}

function countPic(s: string, v: Readonly<Record<string, unknown>>): Viz {
  const count = Array.isArray(v['count']) ? (v['count'] as number[]) : [];
  const entries: [string, string][] = [];
  count.forEach((x, c) => {
    if (x > 0) entries.push([String.fromCharCode(97 + c), String(x)]);
  });
  const i = typeof v['i'] === 'number' && v['i'] < s.length ? v['i'] : null;
  const c = typeof v['c'] === 'number' && v['c'] < 26 ? String.fromCharCode(97 + v['c']) : i !== null ? (s[i] ?? null) : null;
  const found = c === null ? null : (count[c.charCodeAt(0) - 97] ?? 0) > 1;
  return hashViz(Array.from(s, (ch) => ch.charCodeAt(0) - 96), entries, i, c, found);
}

export const returnAllDuplicateCharactersInAString = problem<In, string>({
  id: 'return-all-duplicate-characters-in-a-string',
  title: 'Return All Duplicate Characters in a String',
  source: restCredit(1051, 'Return All Duplicate Characters in a String', [tufPage('return-all-duplicate-characters-in-a-string', 'Return All Duplicate Characters in a String')]),
  family: 'hashing',
  catalogueIds: ['t1051'],
  fields: [{ name: 's', label: 'Text s', hint: 'Lowercase letters a–z only, 1 to 12 of them.' }],
  limits: '1–12 lowercase letters. (The original allows up to 100,000; twelve keeps every comparison of the brute force visible.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', 12);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const m = new Map<string, number>();
    for (const ch of s) m.set(ch, (m.get(ch) ?? 0) + 1);
    return [...m]
      .filter(([, x]) => x > 1)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([ch, x]) => `${ch}${String(x)}`)
      .join(' ');
  },
  format: (o) => (o === '' ? '(empty string: no letter repeats)' : o),
  pic(v, input) {
    return countPic(input.s, v);
  },
  brute: {
    name: 'Count each letter by rescanning',
    idea: 'Walk the string; at the first appearance of each letter, scan the whole string again to count its copies. Letters counted more than once go into the answer, which is sorted at the end. Each count is a full scan, so the work grows with the square of the length.',
    watch: ['i', 'j', 'count', 'parts'],
    pic(v, input) {
      return scanPic(input.s, v['i'], v['j'], v['parts']);
    },
    listing: `function solve({ s }) {
  const parts = [];
  for (let i = 0; i < s.length; i++) {
    if (s.indexOf(s[i]) === i) {
      let count = 0;
      for (let j = 0; j < s.length; j++) {
        if (s[j] === s[i]) {
          count++;
        }
      }
      if (count > 1) {
        parts.push(s[i] + count);
      }
    }
  }
  parts.sort();
  return parts.join(' ');
}`,
    notes: [
      header,
      N(2, 'Creates parts, an empty list of answer pieces such as "a3".', 'Each repeated letter adds one piece; they are joined with spaces at the end.', 'An empty array literal; pieces are pushed onto it.', 'Building the final string directly would need care with the spaces between pieces.', 'Collecting pieces of a result before joining them.'),
      N(3, 'Visits each position i of s from left to right.', 'Every letter has to be considered once as a candidate repeat.', 'i runs from 0 to the last index.', 'Looping over the 26 letters instead would scan s 26 times whatever its content.', 'The outer loop of a count-by-rescanning search.'),
      N(4, 'Checks that position i is the first appearance of its letter.', 'Counting a letter again at its later copies would add it to the answer twice.', 'indexOf returns the first index of the letter; it equals i only at the first copy.', 'A set of letters already handled would avoid the indexOf scan.', 'Handling each distinct value once in a list with repeats.'),
      N(5, 'Starts the count for this letter at zero.', 'The inner scan adds one for every copy it meets, including the letter at i itself.', 'let, because count grows inside the inner loop.', 'Using split(letter).length - 1 counts in one call but hides the scan.', 'Resetting an accumulator for each new candidate.'),
      N(6, 'Scans every position j of the whole string.', 'Copies may sit before or after i, so the full string is read.', 'j runs from 0 to the last index.', 'Starting j at i would also work, because i is the first copy, and saves a little work.', 'The inner loop of a quadratic count.'),
      N(7, 'Checks whether the letter at j is the letter being counted.', 'Only matching letters add to its count.', 'Compares two one-letter strings with ===.', 'Comparing character codes gives the same result.', 'Counting matches during a scan.'),
      N(8, 'Adds one to the count.', 'Another copy of the letter was found.', 'count++ increases it by one.', 'count += 1 means the same.', 'Incrementing a counter on a match.'),
      N(11, 'Checks whether the letter occurs more than once.', 'Only repeated letters belong in the answer; a count of 1 is skipped.', 'count > 1 after the full scan.', 'count >= 2 is the same test.', 'Filtering by frequency.'),
      N(12, 'Adds the piece "letter + count" to parts.', 'The answer lists each repeated letter followed by how often it occurs.', 'Adding a string and a number in JavaScript glues them into text, such as "m2".', 'A template string gives the same text.', 'Formatting one entry of a frequency report.'),
      N(16, 'Sorts the pieces into alphabetical order.', 'Pieces were added in order of first appearance, but the answer is alphabetical.', 'Each piece starts with a different letter, so the default text sort orders them by letter.', 'Scanning the letters a to z instead of the string avoids the sort, as the optimal version does.', 'Putting a report into a required order.'),
      N(17, 'Returns the pieces joined by single spaces.', 'Every letter has been counted, so the answer is complete; no repeats give an empty string.', 'join(\' \') puts one space between neighbouring pieces and none at the ends.', 'Returning the list itself would be a different output format.', 'Turning a list of pieces into the final string.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each distinct letter triggers a full scan of n letters and indexOf costs up to n per position; the answer holds at most 26 pieces, a constant.' },
  },
  optimal: {
    name: 'One counting pass, then read the letters a to z',
    idea: 'Count every letter in a 26-slot array during a single pass. Then walk the slots from a to z: any slot above 1 is a repeated letter, and walking in letter order produces the answer already alphabetical, with no sorting.',
    watch: ['i', 'count', 'c', 'parts'],
    listing: `function solve({ s }) {
  const count = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) {
    count[s.charCodeAt(i) - 97]++;
  }
  const parts = [];
  for (let c = 0; c < 26; c++) {
    if (count[c] > 1) {
      parts.push(String.fromCharCode(97 + c) + count[c]);
    }
  }
  return parts.join(' ');
}`,
    notes: [
      header,
      N(2, 'Creates count, 26 slots all set to zero, one per letter a to z.', 'The input has only lowercase letters, so a fixed array is a complete frequency table.', 'new Array(26).fill(0); slot 0 is a, slot 25 is z.', 'A Map would also count, but would need sorting by key afterwards.', 'Counting over a small, known alphabet.'),
      N(3, 'Visits each position i of s once.', 'One pass is enough to count every letter.', 'i runs from 0 to the last index.', 'for (const ch of s) visits the same letters without an index.', 'The counting pass of a frequency solution.'),
      N(4, 'Adds one to the slot of the letter at i.', 'That slot now knows one more copy of its letter.', 'charCodeAt gives the letter\'s code; subtracting 97, the code of a, turns a..z into 0..25.', 'An object keyed by letter works too, at the cost of string keys.', 'Turning letters into array indices.'),
      N(6, 'Creates parts, an empty list of answer pieces.', 'Each repeated letter adds one piece, already in alphabetical order.', 'An empty array literal.', 'Appending to a string directly needs care with spaces.', 'Collecting pieces of a result before joining them.'),
      N(7, 'Walks the slots c from a (0) to z (25).', 'Walking in letter order gives the alphabetical order the answer needs, so no sort is needed.', 'c runs over all 26 slots whatever the input length.', 'Sorting the pieces afterwards is the alternative when the keys are not a small range.', 'Reading a counting table in key order, as counting sort does.'),
      N(8, 'Checks whether letter c occurs more than once.', 'Letters seen once, or not at all, are not duplicates.', 'count[c] > 1 reads the slot for letter c.', 'count[c] >= 2 is the same.', 'Filtering by frequency.'),
      N(9, 'Adds the piece "letter + count" to parts.', 'The answer shows each repeated letter followed by its count.', 'String.fromCharCode(97 + c) turns the slot back into its letter; adding the number appends its digits.', 'A template string gives the same text.', 'Formatting one entry of a frequency report.'),
      N(12, 'Returns the pieces joined by single spaces.', 'All 26 slots were read, so the answer is complete; with no repeats it is an empty string.', 'join(\' \') puts one space between pieces.', 'Returning the list itself would change the output format.', 'Turning a list of pieces into the final string.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n letters plus a fixed 26-slot walk; the table and the answer are bounded by the alphabet size, not by n.' },
  },
  teaching: {
    statement: 'You are given a word made of lowercase letters. Report every letter that appears at least twice, together with how many times it appears. Write each as the letter followed by its count, list them in alphabetical order separated by single spaces, and return an empty string when no letter repeats.',
    inputFormat: 's: a string of 1 or more lowercase letters a–z.',
    outputFormat: 'A string such as "e2 s3": repeated letters a to z, each followed by its count, separated by one space. Empty when nothing repeats.',
    intuition: 'This is a frequency question. Once you know how often each letter occurs, the answer is just the letters whose count is above one. With only 26 possible letters, an array of 26 counters holds everything, and reading it from a to z gives the required order for free.',
    bruteForce: 'For each first appearance of a letter, rescan the whole string to count it, collect letters with a count above one, then sort. O(n²) time.',
    optimal: 'Count all letters in one pass into 26 slots, then read the slots in order. O(n) time, O(1) extra memory.',
    edgeCases: ['A single letter → nothing can repeat, the answer is an empty string.', 'Every letter different → empty string.', 'One letter repeated everywhere, such as "zzzz" → "z4".', 'Up to 100,000 letters in the original: the quadratic rescan is too slow there, the counting pass is not.'],
    mistakes: ['Listing letters in order of first appearance instead of alphabetical order.', 'Adding a letter once for every copy, so "m2" appears twice.', 'Leaving a trailing space after the last piece, or printing a letter whose count is 1.'],
    hints: ['How many different letters can the string contain at most?', 'If the counters are kept in an array indexed a to z, in what order would you read them?'],
    interview: 'Confirm the output format (letter then count, sorted, space separated, empty when none). Mention the rescan baseline, then the 26-slot count; point out that the fixed alphabet makes both the table and the sort-free output constant-sized.',
  },
  examples: [
    { name: 'Several repeats, mixed order', raw: { s: 'programming' }, why: 'g, m and r each appear twice and are reported alphabetically, while a, i, n, o and p appear once and are left out: "g2 m2 r2".' },
    { name: 'No repeats', raw: { s: 'jumpy' }, why: 'Every letter occurs once, so the answer is an empty string.' },
    { name: 'A single letter', raw: { s: 'x' }, why: 'The smallest input: nothing can repeat.' },
    { name: 'One letter, many times', raw: { s: 'zzzzaz' }, why: 'z occurs five times; the a in between occurs once: "z5".' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, 12);
    const letters = rand() < 0.5 ? 'abcd' : 'abcdefghijklmnopqrstuvwxyz';
    return { s: randWord(rand, len, letters) };
  },
});
