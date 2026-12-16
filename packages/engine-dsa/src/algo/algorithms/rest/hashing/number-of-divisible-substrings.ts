import type { Parsed } from '../../../types.js';
import { hashViz, lower, randWord } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly word: string;
}

const MAX_LEN = 10;

/** Letter value, one digit per letter a–z: a b → 1, c d e → 2, … x y z → 9. */
const VALUES = '11222333444555666777888999';
const valuesOf = (word: string): number[] => [...word].map((ch) => Number(VALUES[ch.charCodeAt(0) - 97]));

const header = solveNote(
  'counts the substrings of word whose letter values add up to a multiple of the substring\'s length',
  'word, a lowercase word',
  'A plain function fits: one word goes in and one count comes out.',
  'Counting stretches of a sequence whose average is a whole number, such as readings that average to an exact grade.',
);

export const numberOfDivisibleSubstrings = problem<In, number>({
  id: 'number-of-divisible-substrings',
  title: 'Number of Divisible Substrings',
  source: restCredit(389, 'Number of Divisible Substrings', [
    tufPage('number-of-divisible-substrings', 'Number of Divisible Substrings'),
    doocs(2950, 'Number of Divisible Substrings'),
    leetcode('number-of-divisible-substrings', 2950, 'Number of Divisible Substrings'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0389'],
  fields: [{ name: 'word', label: 'Word', hint: `Lowercase letters a–z only, 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} lowercase letters. (The original allows words of up to 2,000 letters; ten keep every substring visible.)`,
  parse(raw): Parsed<In> {
    const w = lower(raw['word'], 'word', MAX_LEN);
    if (!w.ok) return w;
    return { ok: true, input: { word: w.input } };
  },
  oracle({ word }) {
    const groups = ['ab', 'cde', 'fgh', 'ijk', 'lmn', 'opq', 'rst', 'uvw', 'xyz'];
    const value = (ch: string): number => groups.findIndex((g) => g.includes(ch)) + 1;
    let count = 0;
    for (let a = 0; a < word.length; a++) {
      for (let b = a + 1; b <= word.length; b++) {
        const total = [...word.slice(a, b)].reduce((t, ch) => t + value(ch), 0);
        if (total % (b - a) === 0) count++;
      }
    }
    return count;
  },
  format: (o) => S(o),
  pic(v, input) {
    const seen = v['seen'] instanceof Map ? (v['seen'] as Map<number, number>) : new Map<number, number>();
    const j = typeof v['j'] === 'number' && v['j'] < input.word.length ? v['j'] : null;
    const sum = typeof v['sum'] === 'number' ? v['sum'] : null;
    return hashViz(valuesOf(input.word), seen, j, sum === null ? null : S(sum), sum === null ? null : seen.has(sum));
  },
  brute: {
    name: 'Check every substring with a running total',
    idea: 'Fix the start i, stretch the end j one letter at a time and keep the total of the letter values. The substring i..j is divisible when that total is a multiple of its length j - i + 1. All n(n + 1)/2 substrings are checked in O(1) each.',
    watch: ['weight', 'i', 'j', 'sum', 'count'],
    listing: `function solve({ word }) {
  const weight = '11222333444555666777888999';
  let count = 0;
  for (let i = 0; i < word.length; i++) {
    let sum = 0;
    for (let j = i; j < word.length; j++) {
      sum += Number(weight[word.charCodeAt(j) - 97]);
      if (sum % (j - i + 1) === 0) {
        count++;
      }
    }
  }
  return count;
}`,
    pic(v, input) {
      const i = typeof v['i'] === 'number' && v['i'] < input.word.length ? v['i'] : null;
      const j = typeof v['j'] === 'number' && v['j'] < input.word.length ? v['j'] : null;
      const marks: Record<string, number> = {};
      if (i !== null) marks['i'] = i;
      if (j !== null) marks['j'] = j;
      return arrayViz(valuesOf(input.word), { marks, highlight: Object.values(marks), range: i !== null && j !== null && j >= i ? [i, j] : null });
    },
    notes: [
      header,
      N(2, 'Writes down the value of each letter a to z as one digit.', 'The problem gives every letter a value from 1 to 9: a b are 1, c d e are 2, and so on up to x y z as 9.', 'Character k of this text is the value of the letter with position k, so the value is weight[code - 97].', 'An if-chain or a Map from letter to value works too, but one text of 26 digits is the shortest table.', 'Turning letters into numbers with a lookup table.'),
      N(3, 'Starts the count of divisible substrings at 0.', 'Each divisible substring found adds one.', 'A plain counter, increased with ++.', 'Collecting the substrings in a list would only be needed to print them.', 'Counting the items that pass a test.'),
      N(4, 'Picks the start i of the substring.', 'Every position may start some divisible substrings.', 'i walks every index from 0 to the last one.', 'Looping over lengths first is equivalent but harder to follow.', 'The outer loop of an all-substrings search.'),
      N(5, 'Resets the running total for this start.', 'A substring starting at i has no letters added yet.', 'sum becomes 0 before the end index moves.', 'Recomputing each substring\'s total from scratch would cost another factor of n.', 'Starting a fresh running total for each start point.'),
      N(6, 'Moves the end j one letter to the right.', 'Each step makes the substring i..j one letter longer.', 'j runs from i up to the last index.', 'Starting j at i + 1 would skip one-letter substrings, which always count.', 'Growing a window from a fixed left edge.'),
      N(7, 'Adds the value of letter j to the running total.', 'sum must be the total of the substring i..j.', 'The letter\'s code minus 97 indexes the weight text; Number turns the digit into a number.', 'Summing the substring again each time would repeat earlier work.', 'Extending a running sum by one element.'),
      N(8, 'Checks whether the total is a multiple of the length.', 'That is exactly the rule for a divisible substring.', 'The remainder of sum divided by j - i + 1 must be 0.', 'Comparing sum / len with Math.floor(sum / len) works but uses division twice.', 'Testing divisibility with the remainder operator.'),
      N(9, 'Counts this substring.', 'Its total is a multiple of its length.', 'count grows by one.', 'Nothing simpler records a match.', 'Counting a match.'),
      N(13, 'Returns the number of divisible substrings.', 'Every substring has been checked.', 'count holds the final total.', 'Returning the list of substrings would answer a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'n(n + 1)/2 substrings, each judged in O(1) thanks to the running total; only a few numbers are kept.' },
  },
  optimal: {
    name: 'One prefix-sum count per possible average',
    idea: 'Total divisible by length means the average of the letter values is a whole number, and with values 1 to 9 that average is one of 1 to 9. For each candidate average a, subtract a from every value: a substring has average a exactly when its shifted total is 0, i.e. two equal prefix totals. Count equal prefix totals with a map; each substring has one average, so nothing is counted twice.',
    watch: ['weight', 'avg', 'j', 'sum', 'seen', 'count'],
    listing: `function solve({ word }) {
  const weight = '11222333444555666777888999';
  let count = 0;
  for (let avg = 1; avg <= 9; avg++) {
    const seen = new Map();
    seen.set(0, 1);
    let sum = 0;
    for (let j = 0; j < word.length; j++) {
      sum += Number(weight[word.charCodeAt(j) - 97]) - avg;
      count += seen.get(sum) ?? 0;
      seen.set(sum, (seen.get(sum) ?? 0) + 1);
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Writes down the value of each letter a to z as one digit.', 'Letters are worth 1 to 9: a b are 1, c d e are 2, up to x y z as 9.', 'Character k of this text is the value of the letter at alphabet position k.', 'A Map from letter to value works too, but 26 digits in a row are shorter.', 'Turning letters into numbers with a lookup table.'),
      N(3, 'Starts the count of divisible substrings at 0.', 'Each pass adds the substrings whose average is that pass\'s value.', 'A plain counter that grows by the number of matches found.', 'Nine separate counters summed at the end would give the same total.', 'Adding up counts from several passes.'),
      N(4, 'Picks the whole-number average avg to look for.', 'A divisible substring has a whole-number average, and values 1–9 keep it between 1 and 9.', 'avg runs from 1 to 9, one pass over the word each.', 'Trying every average up to the largest total would be slower and pointless.', 'Enumerating a small set of possible answers, then counting each.'),
      N(5, 'Creates the map from a shifted prefix total to how often it has appeared.', 'Two equal prefix totals mark a substring whose shifted total is 0.', 'A Map keyed by the total, starting fresh for every avg.', 'An array with an offset works because totals stay within ±80 here.', 'Counting equal prefix sums with a hash map.'),
      N(6, 'Records the empty prefix, whose total is 0, once.', 'A substring starting at index 0 pairs with this empty prefix.', 'Key 0 gets the count 1 before any letter is read.', 'Without it, substrings that start at the first letter would be missed.', 'Seeding a prefix-sum counter.'),
      N(7, 'Starts the shifted prefix total at 0.', 'No letter has been added in this pass yet.', 'sum will be the total of (value - avg) over the letters so far.', 'Reusing the previous pass\'s total would mix two averages.', 'Starting a running prefix sum.'),
      N(8, 'Moves to letter j, the end of the substrings tested now.', 'Each letter is the last letter of some substrings.', 'j walks the word once from left to right.', 'Also looping over starts would bring back the O(n²) cost.', 'The single pass of a prefix-sum count.'),
      N(9, 'Adds the letter\'s value minus avg to the shifted total.', 'Shifting by avg makes "average equals avg" the same as "shifted total is 0".', 'The digit from the weight text, minus avg, is added to sum.', 'Comparing raw totals with avg × length needs the length, which prefix totals do not give directly.', 'Turning an average condition into a zero-sum condition.'),
      N(10, 'Adds how many earlier prefixes had this same shifted total.', 'Each such prefix starts a substring ending at j whose average is exactly avg.', 'get returns the stored count, or undefined, which ?? turns into 0.', 'Storing a list of indices would let the substrings be printed, at more memory.', 'Counting pairs of equal prefix sums.'),
      N(11, 'Records one more prefix with this shifted total.', 'Later letters may pair with this prefix.', 'Reads the old count (0 if missing) and writes it plus one.', 'Writing before counting on the line above would pair the prefix with itself.', 'Updating a frequency map after using it.'),
      N(14, 'Returns the number of divisible substrings.', 'All nine averages have been counted, and each substring has only one average.', 'count holds the sum of the nine passes.', 'Returning per-average counts would show how the answer splits.', 'The end of a count by enumeration.'),
    ],
    complexity: { time: 'O(9 · n)', space: 'O(n)', reason: 'Nine passes over the word, each with O(1) average map work per letter; one pass\'s map holds up to n + 1 different totals.' },
  },
  teaching: {
    statement: 'Each lowercase letter has a value: a and b are 1; c, d, e are 2; f, g, h are 3; i, j, k are 4; l, m, n are 5; o, p, q are 6; r, s, t are 7; u, v, w are 8; x, y, z are 9. A substring (a non-empty run of neighbouring letters) is called divisible when the sum of its letter values is a multiple of its length. Count the divisible substrings of the given word, counting each position range separately.',
    inputFormat: 'word: one word of lowercase letters a–z, at least one letter long.',
    outputFormat: 'One whole number: how many substrings of the word are divisible.',
    intuition: 'Total divisible by length is the same as a whole-number average. Values lie between 1 and 9, so only nine averages are possible. For a fixed average, subtract it from every value: the substrings with that average are the ones whose shifted total is zero, which is the classic "count subarrays with sum 0" prefix-sum count.',
    bruteForce: 'For each start, extend the end with a running total and test total % length: O(n²) time, O(1) memory. Fine for 2,000 letters.',
    optimal: 'For each average 1 to 9, count pairs of equal shifted prefix totals with a hash map: O(9 · n) time, O(n) memory.',
    edgeCases: ['A single letter: it always counts, so the answer is 1.', 'Every one-letter substring counts, so the answer is at least the word\'s length.', 'Repeated letters: every substring made of one repeated letter counts (its average is that letter\'s value).'],
    mistakes: ['Using the letter\'s alphabet position instead of its 1–9 value.', 'Forgetting to seed the map with total 0, so substrings that start at the first letter are missed.', 'Reusing one map across different averages, which mixes their prefix totals.'],
    hints: ['If a total is a multiple of the length, what can you say about the average?', 'With letter values 1 to 9, how many different whole-number averages are possible?'],
    interview: 'The O(n²) running-total check already passes the original limit, so state it first. Then offer the average trick: nine averages, each a zero-sum subarray count with a prefix map, for O(9n).',
  },
  examples: [
    { name: 'Short word', raw: { word: 'bad' }, why: 'Values 1, 1, 2: the three letters and "ba" (2 ÷ 2) count; "ad" (3 ÷ 2) and "bad" (4 ÷ 3) do not. The answer is 4.' },
    { name: 'Longer word', raw: { word: 'hello' }, why: 'Values 3, 2, 5, 5, 6: besides the five letters, "ll" (10 ÷ 2) and "ell" (12 ÷ 3) count, giving 7.' },
    { name: 'One letter', raw: { word: 'a' }, why: 'The smallest input: a single letter is always divisible, so the answer is 1.' },
    { name: 'Same letter twice', raw: { word: 'zz' }, why: 'Values 9, 9: both letters and "zz" (18 ÷ 2) count, giving 3.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, MAX_LEN);
    return { word: randWord(rand, len, rand() < 0.5 ? 'abcde' : 'abcdefghijklmnopqrstuvwxyz') };
  },
});
