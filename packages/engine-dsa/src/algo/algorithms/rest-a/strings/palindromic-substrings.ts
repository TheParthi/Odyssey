import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns how many substrings of s read the same forwards and backwards',
  's',
  'A plain function is enough: one string in, one count out.',
  'Text analysis and the warm-up for every "longest palindrome" or "palindrome partition" problem.',
);

const MAX = 12;

export const palindromicSubstrings = problem<In, number>({
  id: 'palindromic-substrings',
  title: 'Palindromic Substrings',
  source: restCredit(1070, 'Palindromic Substrings', [
    tufPage('palindromic-substrings', 'Palindromic Substrings'),
    doocs(647, 'Palindromic Substrings'),
    leetcode('palindromic-substrings', 647, 'Palindromic Substrings'),
  ]),
  family: 'string',
  catalogueIds: ['t1070'],
  fields: [{ name: 's', label: 'Text s', hint: `Lowercase letters a–z, 1 to ${String(MAX)} of them.` }],
  limits: `1–${String(MAX)} lowercase letters. (The original allows up to 1000; twelve keeps the cubic brute force short enough to watch.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    let n = 0;
    for (let a = 0; a < s.length; a++) {
      for (let b = a + 1; b <= s.length; b++) {
        const sub = s.slice(a, b);
        if (sub === [...sub].reverse().join('')) n++;
      }
    }
    return n;
  },
  format: (o) => S(o),
  pic(v, input) {
    const lo = typeof v['lo'] === 'number' ? v['lo'] : null;
    const hi = typeof v['hi'] === 'number' ? v['hi'] : null;
    const hot = [lo, hi].filter((x): x is number => x !== null && x >= 0 && x < input.s.length);
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const j = typeof v['j'] === 'number' ? v['j'] : null;
    const done: number[] = [];
    if (i !== null && j !== null) for (let k = i; k <= j && k < input.s.length; k++) done.push(k);
    return textViz([{ label: `s (count ${S(v['count'] ?? 0)})`, text: input.s, hot, done }], 'lo and hi, the two ends being compared');
  },
  brute: {
    name: 'Check every substring',
    idea: 'List every substring by its start i and end j, and test each with two pointers walking inward from both ends. There are about n²/2 substrings and each test can take n/2 steps, so the work is cubic.',
    watch: ['i', 'j', 'lo', 'hi', 'count'],
    listing: `function solve({ s }) {
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      let lo = i;
      let hi = j;
      while (lo < hi && s[lo] === s[hi]) {
        lo++;
        hi--;
      }
      if (lo >= hi) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the palindrome count at zero.', 'Each palindromic substring found adds one.', 'A plain counter.', 'Collecting the substrings themselves would use far more memory.', 'Counting matches during a search.'),
      N(3, 'Picks where the substring starts, i.', 'Every position can start a palindrome.', 'i runs over every index.', 'Choosing lengths first and then starts lists the same substrings in another order.', 'The outer loop over all substrings.'),
      N(4, 'Picks where the substring ends, j, at or after i.', 'Each (i, j) pair is one substring; j = i is a single letter, always a palindrome.', 'j runs from i to the last index.', 'Starting j at i + 1 would miss the one-letter substrings.', 'Enumerating all substrings by their two ends.'),
      N(5, 'Puts lo on the substring\'s first letter.', 'The test compares letters from the outside in.', 'lo starts at i, the left end.', 'Building the reversed substring and comparing costs extra memory.', 'Two-pointer palindrome test.'),
      N(6, 'Puts hi on the substring\'s last letter.', 'hi is the mirror partner of lo.', 'hi starts at j, the right end.', 'Same as above; pointers avoid copying.', 'Two-pointer palindrome test.'),
      N(7, 'Moves inward while the two ends match.', 'A mismatch proves this substring is not a palindrome; meeting in the middle proves it is.', 'Both conditions must hold; the loop stops at the first mismatch or when the pointers meet.', 'A for loop over half the length with a flag does the same.', 'Checking a mirror condition from both ends.'),
      N(8, 'Steps lo one letter to the right.', 'The outer pair matched; the next pair inward is checked next.', 'lo grows by one.', 'Moving both pointers in one line would hide the step.', 'Closing two pointers inward.'),
      N(9, 'Steps hi one letter to the left.', 'It stays the mirror partner of lo.', 'hi shrinks by one.', 'Moving both pointers in one line would hide the step.', 'Closing two pointers inward.'),
      N(11, 'Checks whether the pointers met or crossed.', 'Then every mirrored pair matched, so the substring is a palindrome.', 'lo >= hi is true only if the loop ended without a mismatch.', 'A separate boolean flag set on mismatch says the same thing.', 'Reading the result of a two-pointer test.'),
      N(12, 'Counts this substring as a palindrome.', 'It reads the same both ways.', 'count grows by one.', 'Storing the substring would allow listing them, at a memory cost.', 'Counting matches.'),
      N(16, 'Returns how many palindromic substrings were found.', 'Every substring has been tested.', 'count is at least n, since each single letter counts.', 'Returning a list would answer a different question.', 'Handing back the final count.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'There are n(n + 1)/2 substrings and each check walks up to half its length; only a few indices are kept.' },
  },
  optimal: {
    name: 'Expand around every centre',
    idea: 'Every palindrome has a centre: a letter (odd length) or the gap between two letters (even length). From each of the 2n - 1 centres, grow outward while the two ends match; each successful step is one more palindrome. No substring is checked twice.',
    watch: ['c', 'lo', 'hi', 'count'],
    listing: `function solve({ s }) {
  let count = 0;
  for (let c = 0; c < 2 * s.length - 1; c++) {
    let lo = Math.floor(c / 2);
    let hi = lo + (c % 2);
    while (lo >= 0 && hi < s.length && s[lo] === s[hi]) {
      count++;
      lo--;
      hi++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the palindrome count at zero.', 'Each successful expansion step adds one palindrome.', 'A plain counter.', 'Nothing more is needed: the palindromes are counted, not stored.', 'Counting matches during a search.'),
      N(3, 'Visits every centre: n letters and the n - 1 gaps between them.', 'Odd palindromes centre on a letter, even ones on a gap; together they cover all.', 'c runs from 0 to 2n - 2; even c is a letter, odd c is a gap.', 'Two separate loops (odd and even) are clearer to some readers and do the same work.', 'Expanding around centres.'),
      N(4, 'Puts lo on the centre\'s left letter.', 'Expansion starts from the middle and moves outward.', 'Half of c, rounded down, is the letter index for both kinds of centre.', 'Computing both pointers from c avoids a second loop.', 'Mapping a centre number to positions.'),
      N(5, 'Puts hi on the same letter, or the next one for a gap centre.', 'For a letter centre the first palindrome is that letter; for a gap it is the pair around it.', 'c % 2 adds 1 only for odd c.', 'An if on c % 2 would say the same in more lines.', 'Mapping a centre number to positions.'),
      N(6, 'Grows outward while both ends are inside s and match.', 'Each match means s[lo..hi] is a palindrome, because its inside already was.', 'Bounds checks first, then the letter comparison.', 'A DP table of "is palindrome" gives the same O(n²) time with O(n²) memory.', 'Growing a palindrome from its centre.'),
      N(7, 'Counts s[lo..hi] as a palindrome.', 'Its ends match and its inside is a palindrome from the previous step.', 'count grows by one.', 'Recording lo and hi would allow listing them.', 'Counting each palindrome exactly once.'),
      N(8, 'Moves lo one letter further left.', 'The next larger palindrome around this centre needs one more letter on each side.', 'lo shrinks by one.', 'Stopping after the first match would count only the smallest palindrome.', 'Expanding two pointers outward.'),
      N(9, 'Moves hi one letter further right.', 'It stays the mirror partner of lo.', 'hi grows by one.', 'Moving both in one statement would hide the step.', 'Expanding two pointers outward.'),
      N(12, 'Returns how many palindromic substrings were found.', 'Every centre has been expanded as far as it goes.', 'count is at least n, since each single letter counts.', 'Manacher\'s algorithm would get the same count in O(n), with more machinery.', 'Handing back the final count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'There are 2n - 1 centres and each expands at most n/2 times; only two pointers and a counter are kept.' },
  },
  teaching: {
    statement: 'Count the substrings of a lowercase string that are palindromes, meaning they read the same from left to right and from right to left. Substrings at different positions count separately, even if their letters are the same.',
    inputFormat: 's: a string of lowercase letters.',
    outputFormat: 'One number: how many palindromic substrings s has.',
    intuition: 'A palindrome stays a palindrome when you peel one letter off each end. Turned around: start from a centre and add a letter on each side while they match, and each step finds one new palindrome.',
    bruteForce: 'Test all n(n + 1)/2 substrings with two pointers: O(n³) time, O(1) memory.',
    optimal: 'Expand around each of the 2n - 1 centres while the ends match: O(n²) time, O(1) memory. (Manacher\'s algorithm reaches O(n).)',
    edgeCases: ['A single letter → exactly one palindrome.', 'All letters the same (aaaa) → every substring counts: n(n + 1)/2.', 'All letters different → only the n single letters count.', 'Repeated substrings at different positions are counted each time.'],
    mistakes: ['Forgetting even-length palindromes, which centre on a gap, not a letter.', 'Counting distinct palindromes instead of palindromic positions.', 'Leaving out the single letters.'],
    hints: ['If s[lo..hi] is a palindrome and the letters just outside it match, what can you say about the bigger substring?', 'Where can the centre of a palindrome of even length be?'],
    interview: 'Start with the cubic check, then expand around centres for O(n²) with O(1) memory; mention the DP table as an equal-time alternative and Manacher\'s algorithm for O(n).',
  },
  examples: [
    { name: 'Odd and even palindromes', raw: { s: 'abba' }, why: 'Four single letters, bb around a gap, and abba itself: 6.' },
    { name: 'All letters the same', raw: { s: 'aaaa' }, why: 'Every one of the 10 substrings is a palindrome.' },
    { name: 'Single letter', raw: { s: 'z' }, why: 'The smallest input: one palindrome.' },
    { name: 'No long palindromes', raw: { s: 'abcd' }, why: 'Only the four single letters count.' },
    { name: 'Mixed', raw: { s: 'racecar' }, why: 'Palindromes nest around the centre e, plus the single letters: 10 in all.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 4 : MAX);
    return { s: randWord(rand, n, rand() < 0.5 ? 'ab' : 'abcde') };
  },
});
