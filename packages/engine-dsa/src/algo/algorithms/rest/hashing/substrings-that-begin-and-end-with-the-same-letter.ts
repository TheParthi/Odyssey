import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns how many substrings of s have the same first and last letter, single letters included',
  's, a word of lowercase letters',
  'A plain function fits: one word goes in and one count comes out.',
  'Counting pairs of equal items in a sequence: matching tags, repeated readings, paired events.',
);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const hot: number[] = [];
  for (const key of ['i', 'j']) {
    const x = v[key];
    if (typeof x === 'number' && x < input.s.length && !hot.includes(x)) hot.push(x);
  }
  return textViz([{ label: 's', text: input.s, hot }], 'the start i and the end j of the substring being judged are lit');
}

function seenPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const chars = input.s.split('');
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const added = chars.map((ch, k) => (k <= i ? S(chars.slice(0, k + 1).filter((x) => x === ch).length) : ''));
  const tone = chars.map((_, k) => (k === i ? ('on' as const) : k < i ? ('done' as const) : ('plain' as const)));
  return gridViz([chars, added], {
    tones: [tone, tone],
    rowLabels: ['s', 'adds'],
    colLabels: chars.map((_, k) => S(k)),
    depsLabel: 'under each letter read so far: how many times that letter had been seen by then, which is what it added to count',
  });
}

export const substringsThatBeginAndEndWithTheSameLetter = problem<In, number>({
  id: 'substrings-that-begin-and-end-with-the-same-letter',
  title: 'Substrings That Begin and End With the Same Letter',
  source: restCredit(799, 'Substrings That Begin and End With the Same Letter', [
    tufPage('substrings-that-begin-and-end-with-the-same-letter', 'Substrings That Begin and End With the Same Letter'),
    doocs(2083, 'Substrings That Begin and End With the Same Letter'),
    leetcode('substrings-that-begin-and-end-with-the-same-letter', 2083, 'Substrings That Begin and End With the Same Letter'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0799'],
  fields: [{ name: 's', label: 'Word s', hint: `Lowercase letters a–z only, 1 to ${S(MAX_LEN)} of them.` }],
  limits: `A word of 1–${S(MAX_LEN)} lowercase letters. (The original allows 100,000 letters, so the answer needs a 64-bit integer there; twelve keeps every pair visible.)`,
  parse(raw): Parsed<In> {
    const w = lower(raw['s'], 's', MAX_LEN);
    if (!w.ok) return w;
    return { ok: true, input: { s: w.input } };
  },
  oracle({ s }) {
    let total = 0;
    for (let code = 97; code <= 122; code++) {
      const k = s.split(String.fromCharCode(code)).length - 1;
      total += (k * (k + 1)) / 2;
    }
    return total;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Compare the two ends of every substring',
    idea: 'A substring is fixed by its start i and its end j with i ≤ j, and only its two end letters matter. Try every such pair and count the ones where s[i] equals s[j]. That is n(n + 1)/2 pairs, so the work grows with the square of the length.',
    watch: ['i', 'j', 'count'],
    listing: `function solve({ s }) {
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      if (s[i] === s[j]) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of matching substrings at 0.', 'Each matching (start, end) pair adds exactly one.', 'A plain number; it can reach n(n + 1)/2.', 'In languages with 32-bit ints this needs a long for the full limits.', 'Starting a tally before an exhaustive search.'),
      N(3, 'Picks the start i of the substring.', 'Any position can be where a substring begins.', 'i runs from 0 to the last index.', 'Looping over lengths first visits the same substrings in another order.', 'The outer loop of an all-substrings search.'),
      N(4, 'Picks the end j, at or after the start.', 'Starting j at i includes one-letter substrings, which always match.', 'j runs from i to the last index.', 'Starting at i + 1 would miss every single-letter substring.', 'Enumerating each (start, end) pair once.'),
      N(5, 'Checks whether the substring s[i..j] starts and ends with the same letter.', 'Only the two end letters decide the question.', 'Compares the characters at i and j directly.', 'Slicing out the substring would copy letters for nothing.', 'Testing a property that depends only on endpoints.'),
      N(6, 'Counts this substring.', 'Its two ends match.', 'count grows by one.', 'Nothing simpler records a match.', 'Counting hits in an exhaustive search.'),
      N(10, 'Returns the number of matching substrings.', 'Every (start, end) pair has been checked.', 'count holds the total.', 'Returning the substrings themselves would cost far more memory.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The two loops visit n(n + 1)/2 start–end pairs; only a counter and two indices are stored.' },
  },
  optimal: {
    name: 'Count each letter as you go',
    idea: 'When the letter at position i is read and it has now been seen k times, it closes k new matching substrings: one ending here for each earlier copy, plus the letter on its own. So keep a running count per letter and add that count to the total. One pass, 26 counters.',
    watch: ['seen', 'count', 'i', 'c'],
    pic: seenPic,
    listing: `function solve({ s }) {
  const seen = new Array(26).fill(0);
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i) - 97;
    seen[c]++;
    count += seen[c];
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates 26 counters, one per letter, all at 0.', 'Each letter\'s count so far tells how many substrings it closes.', 'new Array(26).fill(0) indexed by letter number 0–25.', 'A Map from letter to count does the same for any alphabet.', 'A fixed-size frequency table for a small alphabet.'),
      N(3, 'Starts the total at 0.', 'Each letter read adds the substrings it closes.', 'A plain number; it can reach n(n + 1)/2.', 'For the full limits this must be a 64-bit integer in typed languages.', 'Starting a running total.'),
      N(4, 'Reads the word one position at a time.', 'Each position is the end of some substrings; they are counted when it is read.', 'i runs from 0 to the last index.', 'A for...of loop would hide the index the picture uses.', 'A single left-to-right pass.'),
      N(5, 'Turns the letter at i into a number from 0 to 25.', 'The number is the slot of this letter in seen.', 'charCodeAt gives the code; subtracting 97 (the code of a) shifts it to 0.', 'Using the letter itself as a Map key avoids the arithmetic.', 'Mapping a lowercase letter to an array index.'),
      N(6, 'Counts this copy of the letter.', 'Now seen[c] is how many copies of it exist up to and including i.', 'Adds one to the slot.', 'Adding to count first and then incrementing gives k - 1 and misses the single letter.', 'Updating a frequency table.'),
      N(7, 'Adds the substrings that end at i with this letter at both ends.', 'They start at each earlier copy of the letter or at i itself: seen[c] of them.', 'count grows by the letter\'s current count.', 'Summing k(k + 1)/2 per letter at the end gives the same total.', 'Counting equal pairs with a running frequency.'),
      N(9, 'Returns the total number of matching substrings.', 'Every end position has been read.', 'count holds the sum over all positions.', 'The closed formula over the final counts is an equal alternative.', 'The end of a one-pass count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(|Σ|)', reason: 'One pass over the word with constant work per letter; the table has one counter per letter of the alphabet (26).' },
  },
  teaching: {
    statement: 'Given a word of lowercase letters, count its substrings (contiguous, non-empty pieces) whose first letter equals its last letter. A one-letter substring counts, since it starts and ends with the same letter. Substrings at different positions count separately even if they read the same.',
    inputFormat: 's: a word of lowercase letters a–z.',
    outputFormat: 'One whole number: how many substrings start and end with the same letter.',
    intuition: 'A matching substring is just a choice of two positions holding the same letter (possibly the same position twice). A letter that appears k times gives k(k + 1)/2 such choices, and that can be counted while reading the word.',
    bruteForce: 'Try every start i and end j with i ≤ j and count the pairs with s[i] equal to s[j]: O(n²) time, O(1) memory.',
    optimal: 'Keep a running count per letter; each new copy of a letter adds its current count to the total: O(n) time, 26 counters.',
    edgeCases: ['A single letter → exactly one substring: the letter itself.', 'All letters different → only the n one-letter substrings count.', 'All letters the same → every substring counts: n(n + 1)/2.', 'At the full limit the answer is about 5 · 10⁹, beyond a 32-bit integer.'],
    mistakes: ['Forgetting the one-letter substrings (starting j at i + 1).', 'Adding the count before incrementing it, which drops the letter on its own.', 'Storing the answer in a 32-bit int at the full limits.'],
    hints: ['Which part of a substring decides whether it qualifies?', 'If a letter has appeared k times so far, how many qualifying substrings end at its newest copy?'],
    interview: 'Clarify that single letters count and positions are what make substrings different. Show the O(n²) pair check, then the counting insight; mention the 64-bit answer and the closed form sum of k(k + 1)/2.',
  },
  examples: [
    { name: 'Repeated letters', raw: { s: 'banana' }, why: 'a appears 3 times (6), n twice (3) and b once (1): 10 in total.' },
    { name: 'Single letter', raw: { s: 'z' }, why: 'The smallest input: the only substring is the letter itself.' },
    { name: 'All different', raw: { s: 'abcd' }, why: 'No letter repeats, so only the four one-letter substrings count.' },
    { name: 'All the same', raw: { s: 'kkkkkkkkkkkk' }, why: 'Twelve equal letters: every one of the 78 substrings counts, the largest answer allowed here.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'ab' : 'abcdef';
    return { s: randWord(rand, randInt(rand, 1, MAX_LEN), letters) };
  },
});
