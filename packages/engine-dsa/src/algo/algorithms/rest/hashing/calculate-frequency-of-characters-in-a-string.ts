import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 12;
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

const header = solveNote(
  'returns every letter of s with its count, as "letter+count" pieces in alphabetical order separated by spaces',
  's',
  'A plain function fits: one string goes in and one summary string comes out.',
  'Frequency questions over a small alphabet: letter tallies, vote counts, histogram buckets.',
);

export const calculateFrequencyOfCharactersInAString = problem<In, string>({
  id: 'calculate-frequency-of-characters-in-a-string',
  title: 'Calculate Frequency of Characters in a String',
  source: restCredit(833, 'Calculate Frequency of Characters in a String', [
    tufPage('calculate-frequency-of-characters-in-a-string', 'Calculate Frequency of Characters in a String'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0833'],
  fields: [{ name: 's', label: 'Text', hint: `1 to ${S(MAX_LEN)} lowercase letters a–z, no spaces.` }],
  limits: `1–${S(MAX_LEN)} lowercase letters. (The original allows up to 10⁵ letters; twelve keeps every scan of the brute force readable.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const sorted = s.split('').sort();
    const pieces: string[] = [];
    let start = 0;
    for (let k = 1; k <= sorted.length; k++) {
      if (k === sorted.length || sorted[k] !== sorted[start]) {
        pieces.push(`${sorted[start] ?? ''}${S(k - start)}`);
        start = k;
      }
    }
    return pieces.join(' ');
  },
  format: (o) => o,
  pic(v, input) {
    if (Array.isArray(v['counts'])) {
      const counts = v['counts'] as number[];
      const hotCol = typeof v['c'] === 'number' ? v['c'] : typeof v['i'] === 'number' && v['i'] < input.s.length ? input.s.charCodeAt(v['i']) - 97 : -1;
      const tone = (k: number): 'on' | 'done' | 'plain' => (k === hotCol ? 'on' : (counts[k] ?? 0) > 0 ? 'done' : 'plain');
      return gridViz([LETTERS.split(''), counts.map(S)], {
        tones: [LETTERS.split('').map((_, k) => tone(k)), counts.map((_, k) => tone(k))],
        rowLabels: ['letter', 'count'],
        colLabels: LETTERS.split('').map((_, k) => S(k)),
        depsLabel: 'lit: the letter being counted or read out; shaded: letters seen at least once',
      });
    }
    const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? v['i'] : null;
    const letter = typeof v['letter'] === 'string' ? v['letter'] : '';
    const matches = letter === '' ? [] : input.s.split('').flatMap((ch, k) => (ch === letter && (i === null || k < i) ? [k] : []));
    return textViz([{ label: 's', text: input.s, hot: i === null ? [] : [i], done: matches }], `lit: the position being compared with "${letter}"; shaded: copies of it already counted`);
  },
  brute: {
    name: 'Scan the whole string once per letter of the alphabet',
    idea: 'Go through the alphabet from a to z. For each letter, walk the whole string and count how often it appears; if the count is above zero, add "letter+count" to the answer. Alphabetical order comes for free, but the string is read 26 times.',
    watch: ['c', 'letter', 'i', 'count', 'parts'],
    listing: `function solve({ s }) {
  const parts = [];
  for (let c = 0; c < 26; c++) {
    const letter = String.fromCharCode(97 + c);
    let count = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === letter) {
        count++;
      }
    }
    if (count > 0) {
      parts.push(letter + count);
    }
  }
  return parts.join(' ');
}`,
    notes: [
      header,
      N(2, 'Starts the empty list parts for the "letter+count" pieces.', 'The answer is built piece by piece, one per letter that appears.', 'Pieces are pushed in alphabet order and joined at the end.', 'Building one string with += works too, but needs care with the spaces.', 'Collecting pieces of an output before joining them.'),
      N(3, 'Picks the next letter of the alphabet by its number c, 0 for a up to 25 for z.', 'Walking the alphabet in order gives the required alphabetical output directly.', 'c counts from 0 to 25.', 'Looping over the distinct letters of s would need them sorted first.', 'Enumerating a small fixed alphabet.'),
      N(4, 'Turns the number c into the letter itself.', 'The scan compares letters, and the piece printed starts with the letter.', 'Character code 97 is a, so 97 + c is the c-th letter.', 'Indexing a string "abc…z" by c gives the same letter.', 'Converting between letters and alphabet positions.'),
      N(5, 'Starts this letter\'s count at zero.', 'Each letter is counted from scratch on its own scan.', 'A fresh variable for every letter.', 'Reusing one counter would need a reset line anyway.', 'Counting occurrences with a running tally.'),
      N(6, 'Walks every position i of the string.', 'Any position may hold the current letter.', 'i runs from 0 to the last index.', 'indexOf in a loop could jump between matches, but still reads the string.', 'A full scan of the input.'),
      N(7, 'Checks whether position i holds the current letter.', 'Only matching positions add to the count.', 'A plain comparison of two one-letter strings.', 'Comparing character codes is equivalent.', 'Filtering a scan by a target value.'),
      N(8, 'Adds one to the count.', 'Another copy of the letter was found.', 'count grows by one.', 'Collecting the positions instead would also give the count, with more memory.', 'Tallying matches.'),
      N(11, 'Checks whether the letter appeared at all.', 'Letters that never appear are left out of the answer.', 'A count of zero means the scan found nothing.', 'Printing a0 for missing letters would answer a different question.', 'Skipping empty buckets in a report.'),
      N(12, 'Adds this letter\'s piece, such as "b3", to parts.', 'Each appearing letter contributes its letter and count, with no gap between them.', 'letter + count joins the letter and the number as text.', 'A template string `${letter}${count}` gives the same text.', 'Formatting one entry of a frequency report.'),
      N(15, 'Joins the pieces with single spaces and returns them.', 'The answer is one string with the pieces in alphabetical order.', 'join puts one space between neighbours and none at the ends.', 'Returning the list itself would leave the formatting to the caller.', 'The end of a frequency report.'),
    ],
    complexity: { time: 'O(26·n)', space: 'O(1)', reason: 'The string of n letters is read once for each of the 26 letters; besides the answer only a counter is kept.' },
  },
  optimal: {
    name: 'One pass into a 26-slot count array',
    idea: 'Keep 26 counters, one per letter. Read the string once and add one to the counter of each letter met. Then walk the 26 counters in order and print every letter whose counter is above zero, followed by the count.',
    watch: ['i', 'counts', 'c', 'parts'],
    listing: `function solve({ s }) {
  const counts = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) {
    counts[s.charCodeAt(i) - 97]++;
  }
  const parts = [];
  for (let c = 0; c < 26; c++) {
    if (counts[c] > 0) {
      parts.push(String.fromCharCode(97 + c) + counts[c]);
    }
  }
  return parts.join(' ');
}`,
    notes: [
      header,
      N(2, 'Makes 26 counters, all zero, one per letter a to z.', 'An array indexed by alphabet position is the simplest hash table for a fixed small alphabet.', 'new Array(26) makes the slots and fill(0) sets each to zero.', 'A Map from letter to count also works but would need sorting at the end.', 'Counting over a small known alphabet.'),
      N(3, 'Walks every position i of the string, once.', 'Each letter has to be counted exactly once.', 'i runs from 0 to the last index.', 'for…of over the string reads the letters directly.', 'A single pass that builds a frequency table.'),
      N(4, 'Adds one to the counter of the letter at position i.', 'This records one more copy of that letter.', 'charCodeAt(i) - 97 turns a…z into 0…25, the slot to increase.', 'counts[s[i]] on a plain object keyed by letter does the same.', 'Hashing a key to its bucket and incrementing it.'),
      N(6, 'Starts the empty list parts for the "letter+count" pieces.', 'The answer is built one piece per appearing letter.', 'Pieces are pushed in alphabet order and joined at the end.', 'Appending to a string with += needs care with the spaces.', 'Collecting pieces of an output before joining them.'),
      N(7, 'Walks the 26 counters in alphabet order, c from 0 to 25.', 'The answer must list letters alphabetically, which is the counters\' own order.', 'A fixed loop of 26 passes, whatever the length of s.', 'Sorting the keys of a Map would give the same order in O(k log k).', 'Reading out a frequency table in key order.'),
      N(8, 'Checks whether letter c appeared at all.', 'Letters with a zero count are left out.', 'A single comparison with zero.', 'Filtering the finished list afterwards would do the same in two passes.', 'Skipping empty buckets.'),
      N(9, 'Adds the piece for letter c, such as "a2", to parts.', 'Each appearing letter contributes its letter and count with no gap.', 'fromCharCode(97 + c) gives the letter; + appends the count as text.', 'A template string gives the same text.', 'Formatting one entry of a frequency report.'),
      N(12, 'Joins the pieces with single spaces and returns them.', 'The answer is one string listing every appearing letter alphabetically.', 'join puts one space between neighbours and none at the ends.', 'Returning the counts array would leave the formatting to the caller.', 'The end of a frequency report.'),
    ],
    complexity: { time: 'O(n + 26)', space: 'O(26)', reason: 'One pass over the n letters, then one fixed pass over 26 counters; the counters take constant memory.' },
  },
  teaching: {
    statement: 'Given a string of lowercase letters, report how many times each letter occurs. Write each letter that appears followed straight away by its count, list these pieces in alphabetical order, and separate them with single spaces. Letters that do not appear are left out.',
    inputFormat: 's: one word of lowercase letters a–z, with no spaces.',
    outputFormat: 'One line such as "a2 k1 z3": each appearing letter with its count, alphabetical, space-separated.',
    intuition: 'There are only 26 possible letters, so 26 counters indexed by letter position are a perfect hash table. Filling them takes one pass; reading them in index order gives alphabetical output without any sorting.',
    bruteForce: 'For each of the 26 letters, scan the whole string and count it: O(26·n) time, O(1) extra memory.',
    optimal: 'Count every letter in one pass into a 26-slot array, then read the slots in order: O(n + 26) time, O(26) memory.',
    edgeCases: ['A single letter → one piece, such as "q1".', 'Every letter the same → one piece with the full length, which may have two digits ("m12").', 'All letters different → every count is 1, still in alphabetical order rather than input order.'],
    mistakes: ['Printing letters in the order they first appear instead of alphabetical order.', 'Including letters with a zero count.', 'Adding a space between the letter and its count, or a trailing space at the end.'],
    hints: ['How many different letters can there be at most?', 'If each letter had its own numbered box, which box does "c" go in?'],
    interview: 'Ask about the alphabet (lowercase only? Unicode?) and the output order. The 26-counter array is the expected answer; mention that a hash map handles any alphabet but then the keys must be sorted for alphabetical output.',
  },
  examples: [
    { name: 'Mixed repeats', raw: { s: 'toffeepot' }, why: 'Letters repeat in scattered places; the output lists e, f, o, p, t alphabetically, not in reading order.' },
    { name: 'One letter', raw: { s: 'q' }, why: 'The smallest input: a single piece "q1".' },
    { name: 'Two-digit count', raw: { s: 'mmmmmmmmmmmm' }, why: 'Twelve copies of one letter: the count has two digits and there is only one piece.' },
    { name: 'All different, reverse order', raw: { s: 'zyxw' }, why: 'Every count is 1 and the input is backwards, so the order must come from the alphabet.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const alphabet = rand() < 0.5 ? 'abcd' : rand() < 0.5 ? 'aeiouxyz' : LETTERS;
    return { s: randWord(rand, n, alphabet) };
  },
});
