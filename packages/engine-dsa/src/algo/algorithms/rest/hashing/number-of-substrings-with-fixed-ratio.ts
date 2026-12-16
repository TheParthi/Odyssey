import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly s: string;
  readonly num1: number;
  readonly num2: number;
}

const MAX_LEN = 10;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const digits = (s: string): number[] => [...s].map(Number);

const header = solveNote(
  'counts the substrings of a binary string whose zeros and ones are in the ratio num1 : num2',
  's (a string of 0s and 1s), num1 and num2',
  'A plain function fits: the string and two numbers go in and one count comes out.',
  'Counting stretches of a two-kind sequence with a fixed mix, such as wins to losses or red to blue votes.',
);

export const numberOfSubstringsWithFixedRatio = problem<In, number>({
  id: 'number-of-substrings-with-fixed-ratio',
  title: 'Number of Substrings With Fixed Ratio',
  source: restCredit(590, 'Number of Substrings With Fixed Ratio', [
    tufPage('number-of-substrings-with-fixed-ratio', 'Number of Substrings With Fixed Ratio'),
    doocs(2489, 'Number of Substrings With Fixed Ratio'),
    leetcode('number-of-substrings-with-fixed-ratio', 2489, 'Number of Substrings With Fixed Ratio'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0590'],
  fields: [
    { name: 's', label: 'Binary string s', hint: `Only the characters 0 and 1, 1 to ${S(MAX_LEN)} of them.` },
    { name: 'num1', label: 'num1 (zeros part)', hint: 'A whole number from 1 to the length of s.' },
    { name: 'num2', label: 'num2 (ones part)', hint: 'A whole number from 1 to the length of s, sharing no common factor with num1.' },
  ],
  limits: `s has 1–${S(MAX_LEN)} characters; num1 and num2 are from 1 to the length of s and coprime. (The original allows 100,000 characters; ten keep every substring visible.)`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim();
    if (s === '') return err('s', 'Enter a string of 0s and 1s.');
    if (!/^[01]+$/.test(s)) return err('s', 'Only the characters 0 and 1 are accepted.');
    if (s.length > MAX_LEN) return err('s', `${S(s.length)} characters is over the limit of ${S(MAX_LEN)}.`);
    const a = intValue(raw['num1'], 'num1', 1, s.length);
    if (!a.ok) return a;
    const b = intValue(raw['num2'], 'num2', 1, s.length);
    if (!b.ok) return b;
    if (gcd(a.input, b.input) !== 1) return err('num2', `${S(a.input)} and ${S(b.input)} share a common factor; the ratio must be given in lowest terms (coprime numbers).`);
    return { ok: true, input: { s, num1: a.input, num2: b.input } };
  },
  oracle({ s, num1, num2 }) {
    let total = 0;
    for (let a = 0; a < s.length; a++) {
      for (let b = a + 1; b <= s.length; b++) {
        const piece = s.slice(a, b);
        const z = piece.split('').filter((ch) => ch === '0').length;
        const o = piece.length - z;
        if (z === 0 || o === 0) continue;
        const g = gcd(z, o);
        if (z / g === num1 && o / g === num2) total++;
      }
    }
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    const seen = v['seen'] instanceof Map ? (v['seen'] as Map<number, number>) : new Map<number, number>();
    const j = typeof v['j'] === 'number' && v['j'] < input.s.length ? v['j'] : null;
    const sum = typeof v['sum'] === 'number' ? v['sum'] : null;
    return hashViz(digits(input.s), seen, j, sum === null ? null : S(sum), sum === null ? null : seen.has(sum));
  },
  brute: {
    name: 'Count zeros and ones of every substring',
    idea: 'Fix a start i and stretch the end j one character at a time, counting zeros and ones as you go. The substring has the ratio num1 : num2 exactly when zeros × num2 equals ones × num1, a check with no division. All n(n + 1)/2 substrings are checked in O(1) each.',
    watch: ['i', 'j', 'zeros', 'ones', 'count'],
    pic(v, input) {
      const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? v['i'] : null;
      const j = typeof v['j'] === 'number' && v['j'] < input.s.length ? v['j'] : null;
      const marks: Record<string, number> = {};
      if (i !== null) marks['i'] = i;
      if (j !== null) marks['j'] = j;
      return arrayViz(digits(input.s), { marks, highlight: Object.values(marks), range: i !== null && j !== null && j >= i ? [i, j] : null });
    },
    listing: `function solve({ s, num1, num2 }) {
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    let zeros = 0;
    let ones = 0;
    for (let j = i; j < s.length; j++) {
      if (s[j] === '0') {
        zeros++;
      } else {
        ones++;
      }
      if (zeros * num2 === ones * num1) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of matching substrings at 0.', 'Each substring with the right ratio adds one.', 'A plain counter, increased with ++.', 'Collecting the substrings would only be needed to print them.', 'Counting the items that pass a test.'),
      N(3, 'Picks the start i of the substring.', 'Every position can start a matching substring.', 'i runs over every index.', 'Looping over lengths first is equivalent but harder to follow.', 'The outer loop of an all-substrings search.'),
      N(4, 'Resets the zero count for this start.', 'No characters of the new substring have been read yet.', 'zeros becomes 0 before j moves.', 'Recounting each substring from scratch would cost another factor of n.', 'Starting fresh running counts for each start.'),
      N(5, 'Resets the one count for this start.', 'Both counts describe s[i..j] only.', 'ones becomes 0 before j moves.', 'Storing ones as length minus zeros would also work.', 'Starting fresh running counts for each start.'),
      N(6, 'Moves the end j one character to the right.', 'Each step makes the substring one character longer.', 'j runs from i to the last index.', 'Starting j at i + 1 would skip one-character substrings (which never match, but the loop stays uniform).', 'Growing a window from a fixed left edge.'),
      N(7, 'Checks whether the new character is a 0.', 'The new character changes exactly one of the two counts.', 'Compares s[j] with the character \'0\'.', 'Adding Number(s[j]) to ones and its complement to zeros avoids the branch.', 'Classifying an item into one of two kinds.'),
      N(8, 'Counts one more zero.', 'The character just added is a 0.', 'zeros grows by one.', 'Nothing simpler records it.', 'Updating a running count.'),
      N(10, 'Counts one more one.', 'The character just added is a 1.', 'ones grows by one.', 'Nothing simpler records it.', 'Updating a running count.'),
      N(12, 'Checks whether zeros : ones equals num1 : num2.', 'zeros / ones = num1 / num2 is the same as zeros × num2 = ones × num1, which needs no division.', 'Two products compared exactly; both counts start at zero but a non-empty substring cannot make both 0.', 'Dividing would risk dividing by zero and comparing fractions.', 'Comparing ratios by cross-multiplying.'),
      N(13, 'Counts this substring.', 'Its zeros and ones are in the wanted ratio.', 'count grows by one.', 'Nothing simpler records a match.', 'Counting a match.'),
      N(17, 'Returns the number of matching substrings.', 'Every substring has been checked.', 'count holds the total.', 'Returning the substrings would answer a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'n(n + 1)/2 substrings, each judged in O(1) from the running counts; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Weighted prefix sums counted in a map',
    idea: 'Give each 0 the weight num2 and each 1 the weight -num1. A substring has the wanted ratio exactly when its weights add to 0, which happens when two prefix sums are equal. Walk once, and at each position add how many earlier prefixes had the same sum.',
    watch: ['seen', 'sum', 'count', 'j'],
    listing: `function solve({ s, num1, num2 }) {
  const seen = new Map();
  seen.set(0, 1);
  let sum = 0;
  let count = 0;
  for (let j = 0; j < s.length; j++) {
    sum += s[j] === '0' ? num2 : -num1;
    count += seen.get(sum) ?? 0;
    seen.set(sum, (seen.get(sum) ?? 0) + 1);
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates the map from a prefix sum to how many prefixes have it.', 'Two equal prefix sums mark a substring whose weights add to 0.', 'A Map keyed by the sum; sums can be negative.', 'An array with an offset works too because sums stay within ±n · max(num1, num2).', 'Counting equal prefix sums with a hash map.'),
      N(3, 'Records the empty prefix, with sum 0, once.', 'Substrings that start at index 0 pair with the empty prefix.', 'Key 0 gets the count 1 before any character is read.', 'Without it, every matching substring starting at the first character is missed.', 'Seeding a prefix-sum counter.'),
      N(4, 'Starts the weighted prefix sum at 0.', 'No characters have been read yet.', 'sum will be zeros × num2 - ones × num1 for the prefix read so far.', 'Keeping zeros and ones separately and combining them each time is equivalent.', 'Starting a running prefix sum.'),
      N(5, 'Starts the count of matching substrings at 0.', 'Each pair of equal prefix sums adds one.', 'A plain counter, increased by map counts.', 'Summing c(c - 1)/2 over the map at the end also works.', 'Accumulating pair counts.'),
      N(6, 'Moves to character j, the end of the substrings tested now.', 'Each character is the last character of some substrings.', 'j walks the string once.', 'Also looping over starts would bring back the O(n²) cost.', 'The single pass of a prefix-sum count.'),
      N(7, 'Adds num2 for a 0 or subtracts num1 for a 1.', 'With these weights a substring sums to zeros × num2 - ones × num1, which is 0 exactly at the wanted ratio.', 'A conditional expression picks the weight.', 'Weights +1 and -1 would only work for the ratio 1 : 1.', 'Turning a ratio condition into a zero-sum condition.'),
      N(8, 'Adds how many earlier prefixes had this same sum.', 'Each such prefix starts a substring ending at j with weight total 0.', 'get returns the stored count or undefined, which ?? turns into 0.', 'Storing a list of indices would let the substrings be listed, at more memory.', 'Counting pairs of equal prefix sums.'),
      N(9, 'Records one more prefix with this sum.', 'Later characters may pair with this prefix.', 'Reads the old count (0 if missing) and writes it plus one.', 'Writing before counting would pair the prefix with itself, an empty substring.', 'Updating a frequency map after using it.'),
      N(11, 'Returns the number of matching substrings.', 'Every end position has been counted.', 'count holds the total.', 'Returning the map too would show how the sums repeated.', 'The end of a prefix-sum count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with O(1) average map work per character; the map holds up to n + 1 different sums.' },
  },
  teaching: {
    statement: 'You get a string s made of 0s and 1s and two whole numbers num1 and num2 that share no common factor. Count the non-empty substrings (runs of neighbouring characters) in which the number of 0s and the number of 1s are in the ratio num1 : num2. For example, with ratio 2 : 1 a substring needs twice as many 0s as 1s. Each position range counts separately.',
    inputFormat: 's: a string of the characters 0 and 1. num1, num2: whole numbers from 1 to the length of s, with no common factor.',
    outputFormat: 'One whole number: how many substrings have zeros : ones equal to num1 : num2.',
    intuition: 'zeros : ones = num1 : num2 is the same as zeros × num2 - ones × num1 = 0. Give every 0 the weight num2 and every 1 the weight -num1, and the question becomes "how many substrings sum to 0?", which is the classic count of equal prefix sums.',
    bruteForce: 'For each start, extend the end with running zero and one counts and cross-multiply: O(n²) time, too slow for 100,000 characters.',
    optimal: 'One pass with a weighted prefix sum and a map of how often each sum has appeared: O(n) time, O(n) memory.',
    edgeCases: ['A single character can never match, because both parts of the ratio are at least 1: the answer is 0.', 'Ratio 1 : 1 counts the substrings with as many 0s as 1s.', 'A string of only 0s or only 1s has no matching substring.', 'With 100,000 characters the answer can exceed 32 bits.'],
    mistakes: ['Comparing zeros / ones with num1 / num2 using floating-point division, or dividing by a zero count.', 'Forgetting to seed the map with sum 0, which misses substrings starting at index 0.', 'Swapping the weights, so that the ratio num2 : num1 is counted instead.'],
    hints: ['Write the ratio condition without division.', 'If each character gets a weight, what must the weights of a matching substring add up to?'],
    interview: 'Restate the ratio as zeros × num2 = ones × num1. The O(n²) running-count check is the baseline; the weighting trick turns it into the zero-sum subarray count with a prefix map in O(n).',
  },
  examples: [
    { name: 'Ratio 1 : 1', raw: { s: '100110', num1: '1', num2: '1' }, why: 'Every substring with as many 0s as 1s counts, including overlapping ones like "10" (twice), "01", "1001", "0011", "0110" and the whole "100110": 7 in all.' },
    { name: 'Ratio 1 : 2', raw: { s: '1011010', num1: '1', num2: '2' }, why: 'Substrings need twice as many 1s as 0s: "101" (twice), "011", "110" and the six-character "101101" give 5.' },
    { name: 'Ratio 3 : 1', raw: { s: '0010', num1: '3', num2: '1' }, why: 'Only the whole string has three 0s for one 1, so the answer is 1.' },
    { name: 'Single character', raw: { s: '1', num1: '1', num2: '1' }, why: 'The smallest input: one character cannot hold both a 0 and a 1, so the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const s = Array.from({ length: n }, () => (rand() < 0.5 ? '0' : '1')).join('');
    let a = randInt(rand, 1, Math.min(n, 3));
    let b = randInt(rand, 1, Math.min(n, 3));
    if (gcd(a, b) !== 1) {
      a = 1;
      b = randInt(rand, 1, Math.min(n, 3));
    }
    return { s, num1: S(a), num2: S(b) };
  },
});
