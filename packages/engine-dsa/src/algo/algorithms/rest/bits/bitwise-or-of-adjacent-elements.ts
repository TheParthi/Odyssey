import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns a list whose entry i is nums[i] OR nums[i + 1], one entry per neighbouring pair',
  'nums',
  'A plain function is enough: the list is only read and a new list comes back.',
  'Combining flags of neighbouring records, such as merging the permission bits of consecutive time slots.',
);

/** The pair being combined in binary (brute), or the list with the pair marked (optimal). */
function orPic(v: Vars, input: In): Viz {
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const inPair = i >= 0 && i + 1 < input.nums.length;
  if (typeof v['value'] === 'number' && inPair) {
    const rows = [
      { label: `nums[${S(i)}]`, value: input.nums[i] ?? 0 },
      { label: `nums[${S(i + 1)}]`, value: input.nums[i + 1] ?? 0 },
      { label: 'value (OR built so far)', value: v['value'] },
    ];
    return { kind: 'bits', width: 7, rows, hot: 2 };
  }
  return arrayViz(input.nums, { marks: inPair ? { i, 'i+1': i + 1 } : {}, highlight: inPair ? [i, i + 1] : [] });
}

export const bitwiseOrOfAdjacentElements = problem<In, number[]>({
  id: 'bitwise-or-of-adjacent-elements',
  title: 'Bitwise OR of Adjacent Elements',
  source: restCredit(494, 'Bitwise OR of Adjacent Elements', [
    tufPage('bitwise-or-of-adjacent-elements', 'Bitwise OR of Adjacent Elements'),
    doocs(3173, 'Bitwise OR of Adjacent Elements'),
    page('Code360: "Bitwise OR of Adjacent Elements" (listed as similar; not checked)', 'https://www.naukri.com/code360/problems/bitwise-or-of-adjacent-elements_1214530', 'related'),
    leetcode('bitwise-or-of-adjacent-elements', 3173, 'Bitwise OR of Adjacent Elements'),
  ]),
  family: 'bits',
  catalogueIds: ['t0494'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 100, separated by commas. 2 to 10 of them.' }],
  limits: '2–10 numbers, each 0–100. (The original allows 100 numbers; ten keep every pair visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 2, max: 10, lo: 0, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const out: number[] = [];
    for (let k = 1; k < nums.length; k++) {
      const x = nums[k - 1] ?? 0;
      const y = nums[k] ?? 0;
      out.push(x + y - (x & y));
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: orPic,
  brute: {
    name: 'Build each OR one bit at a time',
    idea: 'For every neighbouring pair, look at bit positions 0 to 6 (values are at most 100, below 128) and switch a bit on in the result whenever either number has it. This spells out by hand what the OR operator does, at seven tests per pair.',
    watch: ['i', 'b', 'value', 'answer'],
    listing: `function solve({ nums }) {
  const answer = [];
  let i = 0;
  let b = 0;
  let value = 0;
  for (i = 0; i + 1 < nums.length; i++) {
    value = 0;
    for (b = 0; b < 7; b++) {
      if (((nums[i] >> b) & 1) === 1 || ((nums[i + 1] >> b) & 1) === 1) {
        value += 1 << b;
      }
    }
    answer.push(value);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts an empty result list.', 'One OR value per neighbouring pair is added in order.', 'An empty array to push into.', 'new Array(n - 1) with index writes also works.', 'Building an output list in one pass.'),
      N(3, 'Declares the pair index i before the loops.', 'i is watched on every step, so it is declared once up front.', 'let i = 0, reused by the pair loop.', 'A for-header let hides it after the loop.', 'Loop counters that the trace should show.'),
      N(4, 'Declares the bit position b before the loops.', 'b is watched on every step, like i.', 'let b = 0, reused by the bit loop.', 'A for-header let hides it after the loop.', 'Loop counters that the trace should show.'),
      N(5, 'Declares value, the OR being built for the current pair.', 'Its bits are switched on one at a time.', 'let value = 0, reset for each pair.', 'Pushing straight into the answer would hide the partial result.', 'Assembling a number bit by bit.'),
      N(6, 'Visits every pair of neighbours (i, i + 1).', 'A list of n numbers has n - 1 neighbouring pairs.', 'Stops when i + 1 would run past the end.', 'Looping i from 1 and pairing with i - 1 is the same pairs.', 'Sliding over adjacent pairs.'),
      N(7, 'Resets value for this pair.', 'Each pair\'s OR is built from no bits.', 'value = 0 before the bit loop.', 'Nothing simpler resets it.', 'Assembling a number bit by bit.'),
      N(8, 'Visits bit positions 0 to 6.', 'Values are at most 100, below 2^7 = 128, so higher bits are always 0.', 'b grows by one, 7 passes per pair.', 'Going to 31 is safe for any int but does needless work here.', 'Fixed-width scans of numbers.'),
      N(9, 'Checks whether either neighbour has bit b set.', 'OR is 1 at a position exactly when at least one input has a 1 there.', 'Shift each value right by b and keep the last bit; || joins the two tests.', 'The | operator answers this for all bits at once.', 'Defining a bit operation by its truth table.'),
      N(10, 'Switches bit b on in value.', 'One of the pair has a 1 at this position.', 'Adds 2^b; each bit is added at most once, so + acts like |.', 'value |= 1 << b says the same with a bit operator.', 'Assembling a number bit by bit.'),
      N(13, 'Adds this pair\'s OR to the answer.', 'The answer keeps the pairs in their original order.', 'Array push appends at the end.', 'answer[i] = value does the same.', 'Building an output list in one pass.'),
      N(15, 'Returns the list of pair ORs.', 'Every neighbouring pair has been combined.', 'answer holds n - 1 numbers.', 'Returning value would give only the last pair.', 'End of a single pass.'),
    ],
    complexity: { time: 'O(n · B)', space: 'O(1)', reason: 'Each of the n - 1 pairs tests B = 7 bit positions; apart from the output list only a few numbers are stored.' },
  },
  optimal: {
    name: 'One OR per pair',
    idea: 'The | operator combines all bits of two numbers at once, so walk the list once and push nums[i] | nums[i + 1] for every i up to the second-to-last index.',
    watch: ['i', 'answer'],
    listing: `function solve({ nums }) {
  const answer = [];
  let i = 0;
  for (i = 0; i + 1 < nums.length; i++) {
    answer.push(nums[i] | nums[i + 1]);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts an empty result list.', 'One value per neighbouring pair is added in order.', 'An empty array to push into.', 'nums.slice(1).map with an index does the same as one expression.', 'Building an output list in one pass.'),
      N(3, 'Declares the pair index i before the loop.', 'i is watched, so it is declared once up front.', 'let i = 0, reused by the loop.', 'A for-header let hides it after the loop.', 'Loop counters that the trace should show.'),
      N(4, 'Visits every pair of neighbours (i, i + 1).', 'A list of n numbers has n - 1 neighbouring pairs.', 'Stops when i + 1 would run past the end.', 'i < nums.length - 1 is the same test.', 'Sliding over adjacent pairs.'),
      N(5, 'Appends nums[i] OR nums[i + 1].', 'This is the pair\'s answer entry.', 'The | operator sets each bit that is set in either number.', 'Adding the two numbers is wrong whenever they share a bit.', 'Combining flags with bitwise OR.'),
      N(7, 'Returns the list of pair ORs.', 'Every neighbouring pair has been combined.', 'answer holds n - 1 numbers.', 'Changing nums in place would also work but destroys the input.', 'End of a single pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One OR per neighbouring pair; apart from the n - 1 outputs only the index is stored.' },
  },
  teaching: {
    statement: 'Given a list of n small non-negative numbers, build a list of n - 1 numbers where entry i is the bitwise OR of nums[i] and nums[i + 1] — every bit that is set in at least one of the two neighbours.',
    inputFormat: 'nums: 2 to 10 whole numbers from 0 to 100 here (up to 100 numbers in the original).',
    outputFormat: 'A list of n - 1 whole numbers, written like [7, 3]: the OR of each neighbouring pair in order.',
    intuition: 'The answer for each pair depends only on that pair, so one walk over the list does it. The OR of two numbers keeps every 1-bit from either one.',
    bruteForce: 'For each pair, test bit positions 0 to 6 by hand and switch a bit on when either number has it: 7 tests per pair, O(n · 7).',
    optimal: 'Use the | operator once per pair while walking the list: O(n) time, O(1) extra memory beyond the output.',
    edgeCases: ['Two numbers give a one-entry answer.', 'Pairs of zeros give 0.', 'Equal neighbours give the number itself, since x | x = x.', 'A neighbour of 0 leaves the other number unchanged, since x | 0 = x.'],
    mistakes: ['Using + instead of |: they differ whenever the two numbers share a 1-bit.', 'Using || (logical OR), which returns one of the numbers, not their bits combined.', 'Looping to the last index and reading past the end with nums[i + 1].'],
    hints: ['How long is the answer for a list of n numbers?', 'Which operator keeps a bit when at least one of two numbers has it?'],
    interview: 'A warm-up: confirm the output length is n - 1, use the | operator, and point out the difference from + and from logical ||.',
  },
  examples: [
    { name: 'Shared and separate bits', raw: { nums: '5, 10, 3' }, why: '5 | 10 = 15 has no shared bits, while 10 | 3 = 11 shares bit 1, so + would give 13 instead.' },
    { name: 'Smallest list', raw: { nums: '0, 0' }, why: 'Edge case: two numbers give one answer, and two zeros OR to 0.' },
    { name: 'Repeats and the largest value', raw: { nums: '100, 27, 64, 64, 1' }, why: '100 is the top of the range; 64 | 64 = 64 shows that equal neighbours stay the same.' },
    { name: 'Ten numbers', raw: { nums: '1, 2, 4, 8, 16, 32, 64, 100, 99, 7' }, why: 'The longest list allowed: powers of two OR into sums, then overlapping values do not.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 10);
    const hi = rand() < 0.3 ? 7 : 100;
    return { nums: Array.from({ length: n }, () => randInt(rand, 0, hi)).join(', ') };
  },
});
