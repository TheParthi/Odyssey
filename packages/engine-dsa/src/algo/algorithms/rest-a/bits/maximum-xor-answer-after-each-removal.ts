import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly maximumBit: number;
}

const header = solveNote(
  'returns, for each query, the k below 2^maximumBit that makes the XOR of the kept numbers largest, removing the last number after each query',
  'nums and maximumBit',
  'A plain function is enough; the answers go into one array.',
  'Questions that ask for the best value to XOR with a running total.',
);

function bitsPic(width: number, x: unknown, k: unknown): Viz {
  const rows: Array<{ label: string; value: number }> = [];
  if (typeof x === 'number') rows.push({ label: 'x, XOR of the kept numbers', value: x });
  if (typeof k === 'number') rows.push({ label: 'k, the chosen answer', value: k });
  if (typeof x === 'number' && typeof k === 'number') rows.push({ label: 'x XOR k', value: x ^ k });
  return { kind: 'bits', width, rows, hot: rows.length === 0 ? null : rows.length - 1 };
}

export const maximumXorAnswerAfterEachRemoval = problem<In, number[]>({
  id: 'maximum-xor-answer-after-each-removal',
  title: 'Maximum XOR Answer After Each Removal',
  source: restCredit(1239, 'Maximum XOR Answer After Each Removal', [
    tufPage('maximum-xor-answer-after-each-removal', 'Maximum XOR Answer After Each Removal'),
  ]),
  family: 'bits',
  catalogueIds: ['t1239'],
  fields: [
    { name: 'nums', label: 'Sorted numbers', hint: 'Whole numbers in non-decreasing order, each from 0 to 2^maximumBit - 1, separated by commas. 1 to 8 of them.' },
    { name: 'maximumBit', label: 'maximumBit', hint: 'A whole number from 1 to 4. Every k must be below 2^maximumBit.' },
  ],
  limits: '1–8 numbers in non-decreasing order, each from 0 to 2^maximumBit - 1; maximumBit from 1 to 4. (The original allows 10^5 numbers and maximumBit up to 20; small sizes keep every query and every bit readable.)',
  parse(raw): Parsed<In> {
    const m = intValue(raw['maximumBit'], 'maximumBit', 1, 4);
    if (!m.ok) return m;
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 0, hi: (1 << m.input) - 1 });
    if (!a.ok) return a;
    for (let i = 1; i < a.input.length; i++) {
      if ((a.input[i] ?? 0) < (a.input[i - 1] ?? 0)) return err('nums', `The numbers must be in non-decreasing order; ${S(a.input[i])} comes after ${S(a.input[i - 1])}.`);
    }
    return { ok: true, input: { nums: a.input, maximumBit: m.input } };
  },
  oracle({ nums, maximumBit }) {
    const out: number[] = [];
    for (let len = nums.length; len >= 1; len--) {
      const x = nums.slice(0, len).reduce((p, v) => p ^ v, 0);
      let k = 0;
      for (let b = maximumBit - 1; b >= 0; b--) if (((x >> b) & 1) === 0) k += 2 ** b;
      out.push(k);
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    return bitsPic(input.maximumBit, v['x'], typeof v['bestK'] === 'number' ? v['bestK'] : typeof v['mask'] === 'number' && typeof v['x'] === 'number' ? v['x'] ^ v['mask'] : undefined);
  },
  brute: {
    name: 'Recompute the XOR and try every k',
    idea: 'For each query, XOR the numbers still kept from scratch, then try every k from 0 to 2^maximumBit - 1 and keep the one that gives the largest x XOR k. Simple, but it costs n work per query plus 2^maximumBit tries.',
    watch: ['limit', 'answer', 'len', 'x', 'i', 'bestK', 'k'],
    listing: `function solve({ nums, maximumBit }) {
  const limit = 1 << maximumBit;
  const answer = [];
  for (let len = nums.length; len >= 1; len--) {
    let x = 0;
    for (let i = 0; i < len; i++) {
      x = x ^ nums[i];
    }
    let bestK = 0;
    for (let k = 0; k < limit; k++) {
      if ((x ^ k) > (x ^ bestK)) {
        bestK = k;
      }
    }
    answer.push(bestK);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Computes limit = 2^maximumBit, the first value k may not reach.', 'Every candidate k must be below it.', 'Shifting 1 left by maximumBit places doubles it that many times.', 'Math.pow(2, maximumBit) gives the same number.', 'Turning a bit count into a range of values.'),
      N(3, 'Creates the empty answer list.', 'One answer is added per query, in query order.', 'An array literal that push will fill.', 'Pre-sizing with new Array(n) needs index bookkeeping.', 'Collecting one result per round.'),
      N(4, 'Runs one query for each kept length, from all n down to 1.', 'Each query removes the last number, so the kept part shrinks by one.', 'len starts at nums.length and drops by one per query.', 'Actually removing with pop would change the input array.', 'Simulating a shrinking array by its length.'),
      N(5, 'Starts this query\'s XOR x at zero.', 'The XOR is rebuilt from nothing for each query.', 'Zero is the neutral value of XOR.', 'Reusing the last query\'s x is the optimal idea, skipped here on purpose.', 'Starting a fold from its neutral value.'),
      N(6, 'Walks over the numbers still kept, indexes 0 to len - 1.', 'All of them take part in this query\'s XOR.', 'i stops before len, the current length.', 'Walking to nums.length would include removed numbers.', 'Folding over a prefix of an array.'),
      N(7, 'Folds nums[i] into x.', 'x must become the XOR of every kept number.', 'One XOR with the current number.', 'reduce would do the same in one call.', 'Keeping a running XOR total.'),
      N(9, 'Starts the best k at zero.', 'Zero is always allowed, so it is a safe first candidate.', 'bestK is replaced whenever a better k appears.', 'Starting at -1 would need a special case in the comparison.', 'A running best with a valid starting candidate.'),
      N(10, 'Tries every k from 0 up to limit - 1.', 'Each allowed k might be the best one.', 'k runs over the whole allowed range.', 'Building k bit by bit is the fast way; this tries them all.', 'Exhaustive search over a small range.'),
      N(11, 'Checks whether k gives a larger x XOR k than bestK does.', 'Only a strictly larger value improves the answer.', 'Both XOR values are computed and compared.', 'Using >= would keep the last tie, but ties cannot happen: different k give different x XOR k.', 'Comparing candidates by their score.'),
      N(12, 'Makes k the new best.', 'It produced the largest x XOR k seen so far.', 'A plain assignment.', 'Storing the value x ^ k too would save one XOR per comparison.', 'Updating a running best.'),
      N(15, 'Adds this query\'s best k to the answer.', 'Answers are listed in the order the queries run.', 'push appends to the end.', 'unshift would reverse the order the problem asks for.', 'Recording a round\'s result.'),
      N(17, 'Returns the list of answers.', 'Every query has been answered.', 'answer holds n numbers, one per query.', 'Returning only the last answer would drop the others.', 'The end of a multi-query simulation.'),
    ],
    complexity: { time: 'O(n^2 + n·2^m)', space: 'O(1)', reason: 'Each of the n queries re-XORs up to n numbers and tries 2^m values of k (m = maximumBit); only the answer list is stored.' },
  },
  optimal: {
    name: 'One running XOR and an all-ones mask',
    idea: 'The largest value below 2^maximumBit is all ones. x XOR k reaches it exactly when k flips every bit of x, so k = x XOR mask. Compute x once for the whole array, then after each query remove the last number by XORing it out again.',
    watch: ['mask', 'x', 'v', 'answer', 'q'],
    listing: `function solve({ nums, maximumBit }) {
  const mask = (1 << maximumBit) - 1;
  let x = 0;
  for (const v of nums) {
    x = x ^ v;
  }
  const answer = [];
  for (let q = 0; q < nums.length; q++) {
    answer.push(x ^ mask);
    x = x ^ nums[nums.length - 1 - q];
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Builds mask, the number made of maximumBit one-bits.', 'It is the largest value any x XOR k can reach.', '2^maximumBit minus one sets every lower bit to 1.', 'Adding the bits one by one in a loop gives the same mask.', 'Making an all-ones mask of a given width.'),
      N(3, 'Starts the running XOR x at zero.', 'The XOR of no numbers is zero.', 'A let that will absorb every number once.', 'reduce over nums would give the same value in one call.', 'Starting a fold from its neutral value.'),
      N(4, 'Visits every number v of the array once.', 'The first query keeps all n numbers, so x needs them all.', 'A for…of loop over the values.', 'An index loop works the same; the index is not needed here.', 'One pass to build a total.'),
      N(5, 'Folds the value v into x.', 'After the loop x is the XOR of the whole array.', 'One XOR per number.', 'Nothing cheaper exists; each number must be read.', 'Keeping a running XOR total.'),
      N(7, 'Creates the empty answer list.', 'One answer per query goes in, in query order.', 'An array literal that push fills.', 'A pre-sized array needs index bookkeeping.', 'Collecting results round by round.'),
      N(8, 'Runs query q, from 0 to n - 1.', 'There is one query per number, each removing the last kept one.', 'q counts queries already answered.', 'Counting down a length works too; the formula for the removed index changes.', 'Simulating a sequence of removals.'),
      N(9, 'Records k = x XOR mask as this query\'s answer.', 'Flipping every bit of x gives x XOR k = mask, the largest allowed value.', 'XOR with the all-ones mask flips each of the low maximumBit bits.', 'Trying every k gives the same k in 2^maximumBit steps.', 'The best partner for XOR is the bitwise complement.'),
      N(10, 'Removes the last kept number from x.', 'XOR undoes itself, so XORing that number again takes it out.', 'The last kept index is n - 1 - q.', 'Recomputing x from scratch costs O(n) per query.', 'Undoing an XOR in O(1).'),
      N(12, 'Returns the list of answers.', 'Every query has been answered in order.', 'answer has one entry per number of the input.', 'Reversing it would list the queries backwards.', 'The end of a removal simulation.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass builds x and one pass answers the queries, each step a constant number of XORs; besides the answer list, only x and mask are kept.' },
  },
  teaching: {
    statement: 'You are given a sorted list of n non-negative numbers, each below 2^maximumBit. Answer n queries. In each query, choose a whole number k with 0 <= k < 2^maximumBit so that (XOR of all numbers still in the list) XOR k is as large as possible; that k is the query\'s answer. Then remove the last number of the list. Return the n answers in order.',
    inputFormat: 'nums: a list of non-negative whole numbers in non-decreasing order, each below 2^maximumBit. maximumBit: a positive whole number.',
    outputFormat: 'A list of n numbers: the answer k of each query, first query first.',
    intuition: 'The largest possible result is the number whose maximumBit bits are all 1. Whatever x is, choosing k as x with every bit flipped reaches it, so the answer is simply x XOR mask. The only work left is keeping x up to date as numbers are removed, and XOR removes a number when applied a second time.',
    bruteForce: 'For each query, recompute the XOR of the kept numbers and try every k below 2^maximumBit: O(n² + n·2^maximumBit) time.',
    optimal: 'Build x once, then for each query output x XOR mask and XOR the last kept number back out of x: O(n) time, O(1) extra memory.',
    edgeCases: ['A single number → one query, answered with that number\'s bits flipped.', 'maximumBit = 1 → masks and answers are only 0 or 1.', 'The sorted order does not matter to the method; only which number is last does.', 'Repeated numbers cancel out in the XOR (v XOR v = 0).'],
    mistakes: ['Using ~x, which flips all 32 bits and gives a negative number; only the low maximumBit bits may be flipped.', 'Removing the first number instead of the last.', 'Answering after the removal instead of before it, which shifts every answer by one query.'],
    hints: ['What is the largest value x XOR k can ever reach when k is below 2^maximumBit?', 'Which k gets there for a given x?', 'How can a number be taken back out of an XOR total?'],
    interview: 'Point out that the best k is always the complement of x within maximumBit bits, so the problem reduces to maintaining a running XOR. Mention that XOR is its own inverse, which makes each removal O(1).',
  },
  examples: [
    { name: 'Four numbers, three bits', raw: { nums: '1, 3, 4, 6', maximumBit: '3' }, why: 'Shows x shrinking as 6, 4 and 3 are removed in turn, and k always flipping x into 111.' },
    { name: 'A single number', raw: { nums: '5', maximumBit: '3' }, why: 'The smallest input: one query, k = 5 with every bit flipped = 2.' },
    { name: 'One-bit numbers', raw: { nums: '0, 0, 1', maximumBit: '1' }, why: 'maximumBit = 1: every answer is 0 or 1, and equal numbers cancel.' },
    { name: 'Repeated values, four bits', raw: { nums: '2, 2, 7, 9, 15', maximumBit: '4' }, why: 'The two 2s cancel each other inside x; the mask is 1111.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, 4);
    const n = randInt(rand, 1, 8);
    const nums = Array.from({ length: n }, (): number => randInt(rand, 0, (1 << m) - 1)).sort((a, b) => a - b);
    return { nums: nums.join(', '), maximumBit: S(m) };
  },
});
