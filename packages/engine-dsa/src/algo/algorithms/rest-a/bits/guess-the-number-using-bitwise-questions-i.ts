import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'finds the hidden number n using only the question "how many set bits do n and num share?"',
  'n, which only the judge helper reads',
  'A plain function with a nested judge keeps the rule visible: the search code never touches n directly.',
  'Interactive problems, where the answer can only be learned through a limited question.',
);

/** Notes for the judge helper, lines 2–9 of both listings. */
const judge: LineNote[] = [
  N(2, 'Declares the judge: commonSetBits(num) answers one question.', 'The problem is interactive; this helper plays the hidden side and is the only code that reads n.', 'It returns how many 1-bits n and num have in common.', 'Passing the judge in from outside would hide how it answers.', 'Simulating an interactive judge in a playground.'),
  N(3, 'Keeps only the bits set in both n and num.', 'Shared set bits are exactly the 1-bits of n & num.', 'Bitwise AND sets a bit only where both inputs have it.', 'Testing every bit position separately would be longer.', 'Intersecting two bit sets.'),
  N(4, 'Starts the shared-bit count at 0.', 'The judge counts the 1-bits of v.', 'A plain counter.', 'A built-in popcount does not exist in JavaScript numbers.', 'Counting set bits by hand.'),
  N(5, 'Loops while v still has a 1-bit.', 'Once v is 0 every set bit has been counted.', 'Each pass shifts v right by one.', 'Kernighan\'s v &= v - 1 trick loops once per set bit instead.', 'Bit counting by shifting.'),
  N(6, 'Adds the lowest bit of v to the count.', 'v & 1 is 1 exactly when the lowest bit is set.', 'The count grows by 0 or 1.', 'An if on v & 1 does the same in two lines.', 'Reading the lowest bit.'),
  N(7, 'Shifts v right by one bit.', 'The next bit moves into the lowest place.', 'v >>= 1 halves v, dropping the bit just counted.', 'Using >>> would also work for these non-negative values.', 'Walking the bits of a number.'),
  N(9, 'Hands the count back as the judge\'s answer.', 'That count is all the solver ever learns about n.', 'Returns c, between 0 and 30.', 'Returning n & num would leak more than the problem allows.', 'Answering an interactive query.'),
];

function bitsPic(v: Readonly<Record<string, unknown>>, guess: string): Viz {
  const rows: { label: string; value: number }[] = [];
  if (typeof v['num'] === 'number') rows.push({ label: 'question num', value: v['num'] });
  if (typeof v['v'] === 'number') rows.push({ label: 'n & num (left to count)', value: v['v'] });
  const g = v[guess];
  if (typeof g === 'number') rows.push({ label: guess, value: g });
  return { kind: 'bits', width: 30, rows, hot: rows.length === 0 ? null : rows.length - 1 };
}

export const guessTheNumberUsingBitwiseQuestionsI = problem<In, number>({
  id: 'guess-the-number-using-bitwise-questions-i',
  title: 'Guess the Number Using Bitwise Questions I',
  source: restCredit(966, 'Guess the Number Using Bitwise Questions I', [
    page('TakeUForward practice page: "Guess the Number Using Bitwise Questions I"', 'https://takeuforward.org/practice/dsa/guess-the-number-using-bitwise-questions-i'),
    doocs(3064, 'Guess the Number Using Bitwise Questions I'),
    leetcode('guess-the-number-using-bitwise-questions-i', 3064, 'Guess the Number Using Bitwise Questions I'),
  ]),
  family: 'bits',
  catalogueIds: ['t0966'],
  fields: [{ name: 'n', label: 'Hidden number n', hint: 'A whole number from 1 to 40. Only the judge helper reads it; the search must discover it.' }],
  limits: 'n from 1 to 40 here so the one-by-one guessing stays watchable (the original allows 1 to 2^30 - 1; the bit-by-bit method handles that range and still asks only 30 questions).',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 40);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle: ({ n }) => n,
  format: (o) => S(o),
  pic: (v) => bitsPic(v, 'x'),
  brute: {
    name: 'Guess numbers one by one',
    idea: 'Ask once with every bit set to learn how many 1-bits n has. Then try x = 1, 2, 3, …: x is n exactly when x has that many 1-bits and shares all of them with n. Up to n questions, so hopeless for large n.',
    watch: ['total', 'x', 'ones', 'y', 'got', 'num', 'v', 'c'],
    listing: `function solve({ n }) {
  function commonSetBits(num) {
    let v = n & num;
    let c = 0;
    while (v > 0) {
      c += v & 1;
      v >>= 1;
    }
    return c;
  }
  const total = commonSetBits(1073741823);
  for (let x = 1; x < 1073741824; x++) {
    let ones = 0;
    for (let y = x; y > 0; y >>= 1) {
      ones += y & 1;
    }
    const got = commonSetBits(x);
    if (ones === total && got === total) {
      return x;
    }
  }
}`,
    notes: [
      header,
      ...judge,
      N(11, 'Asks with all 30 bits set to learn how many 1-bits n has.', 'n & (2^30 - 1) is n itself, so the answer is n\'s bit count.', '1073741823 is 2^30 - 1, thirty 1-bits.', 'Skipping this would need another way to tell n from its supersets.', 'Learning a global property with one question.'),
      N(12, 'Tries candidates x = 1, 2, 3, … in turn.', 'The hidden number is one of them; the loop stops when it is found.', 'x counts up through the allowed range.', 'Testing bits one at a time would need far fewer questions.', 'Exhaustive guessing.'),
      N(13, 'Starts counting x\'s own 1-bits.', 'A match must have exactly as many 1-bits as n.', 'A fresh counter for each x.', 'Asking the judge about x alone cannot reveal x\'s own count.', 'Counting bits of a candidate.'),
      N(14, 'Walks the bits of x from the lowest.', 'Each bit of x is checked once.', 'y starts at x and shifts right until it is 0.', 'Kernighan\'s y &= y - 1 visits only the 1-bits.', 'Walking the bits of a number.'),
      N(15, 'Adds the lowest bit of y.', 'It is 1 exactly when that bit of x is set.', 'ones grows by 0 or 1.', 'A lookup table of bit counts would be faster for many numbers.', 'Reading the lowest bit.'),
      N(17, 'Asks the judge how many bits x shares with n.', 'If all of n\'s bits are in x, the answer equals total.', 'One question per candidate.', 'Putting the call inside the if would ask twice when traced.', 'Querying the hidden side.'),
      N(18, 'Checks that x has as many bits as n and contains all of them.', 'Containing every bit of n with no extras means x equals n.', 'Both counts must equal total.', 'Checking only got === total would also accept supersets of n.', 'Identifying a set by size and containment.'),
      N(19, 'Returns the candidate that matched.', 'It is the hidden number.', 'The loop ends here at the first match.', 'Continuing the loop would only waste questions.', 'Stopping an exhaustive search at the answer.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(1)', reason: 'Up to n candidates are tried, and counting each candidate\'s bits (and the judge\'s answer) costs O(log n) work.' },
  },
  optimal: {
    name: 'Ask about one bit at a time',
    idea: 'Ask with num = 2^i for i = 0..29. The judge answers 1 exactly when bit i of n is set, so thirty questions spell out n bit by bit. Collect the set bits into the answer with OR.',
    watch: ['ans', 'i', 'got', 'num', 'v', 'c'],
    listing: `function solve({ n }) {
  function commonSetBits(num) {
    let v = n & num;
    let c = 0;
    while (v > 0) {
      c += v & 1;
      v >>= 1;
    }
    return c;
  }
  let ans = 0;
  for (let i = 0; i < 30; i++) {
    const got = commonSetBits(1 << i);
    if (got === 1) {
      ans |= 1 << i;
    }
  }
  return ans;
}`,
    notes: [
      header,
      ...judge,
      N(11, 'Starts the answer with no bits set.', 'Bits are added as the questions reveal them.', 'ans begins at 0.', 'Building a list of bit positions first would need another pass.', 'Assembling a number bit by bit.'),
      N(12, 'Visits each bit position 0 to 29.', 'n fits in 30 bits, so these questions cover every possibility.', 'i runs from 0 to 29.', 'Stopping early would need to know n\'s highest bit, which is hidden.', 'Enumerating bit positions.'),
      N(13, 'Asks how many bits n shares with 2^i.', '2^i has a single 1-bit, so the answer is 1 if bit i of n is set and 0 otherwise.', '1 << i builds 2^i.', 'Asking with several bits at once mixes the answers together.', 'One-bit probe questions.'),
      N(14, 'Checks whether bit i of n is set.', 'Only set bits go into the answer.', 'The judge answered 1 for a set bit.', 'got > 0 says the same thing here.', 'Decoding a probe answer.'),
      N(15, 'Sets bit i of the answer.', 'n has this bit, so the answer must too.', 'ans |= 1 << i turns that bit on.', 'ans += 1 << i also works because the bit was off.', 'Setting a bit with OR.'),
      N(18, 'Returns the rebuilt number.', 'All 30 bits have been learned.', 'ans now equals n.', 'Returning early would risk missing a higher bit.', 'The end of a bitwise reconstruction.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Exactly 30 questions, one per bit of the range (log2 of 2^30), and only the answer and a counter are kept.' },
    pic: (v) => bitsPic(v, 'ans'),
  },
  teaching: {
    statement: 'A judge holds a hidden number n between 1 and 2^30 - 1. You may ask questions of one kind: give a number num (0 to 2^30 - 1) and the judge tells you how many 1-bits n and num have in common, that is the bit count of n AND num. Find n.',
    inputFormat: 'n: the hidden number. In this playground only the judge helper inside the listing reads it.',
    outputFormat: 'One number: n, rebuilt from the judge\'s answers.',
    intuition: 'A question with one bit set is a yes/no question about that single bit of n. Thirty such questions read off every bit.',
    bruteForce: 'Learn n\'s bit count with one question, then test candidates 1, 2, 3, … until one has the same bit count and shares all of them with n: up to n questions, about a billion in the worst case.',
    optimal: 'For each i from 0 to 29 ask with num = 2^i; an answer of 1 means bit i is set. Thirty questions, O(log n) time, O(1) memory.',
    edgeCases: ['n = 1: only bit 0 answers 1.', 'n = 2^30 - 1: every question answers 1.', 'Asking with num = 0 always gets 0, so it teaches nothing.', 'A power of two has exactly one bit to find.'],
    mistakes: ['Asking 2^30 or more, outside the allowed range, where answers are not reliable.', 'Treating the answer as n & num instead of a count of shared bits.', 'Stopping at the first 0 answer, as if n\'s bits were contiguous.'],
    hints: ['What does the judge say if num has exactly one bit set?', 'How many different bit positions can n use?'],
    interview: 'Point out that a one-bit question is a direct read of that bit, so 30 questions suffice and no adaptivity is needed. If asked for fewer questions, note that each answer for a single bit carries one bit of information, so 30 is optimal for one-bit questions.',
  },
  examples: [
    { name: 'Several bits', raw: { n: '13' }, why: '13 is 1101 in binary: the questions for bits 0, 2 and 3 answer 1, bit 1 answers 0.' },
    { name: 'Smallest n', raw: { n: '1' }, why: 'Only bit 0 is set; the brute force finds it with its first guess.' },
    { name: 'A power of two', raw: { n: '8' }, why: 'One set bit; the brute force rejects 1..7 because they lack bit 3.' },
    { name: 'Largest allowed here', raw: { n: '40' }, why: '40 = 101000 in binary; the brute force needs forty guesses while the bit method still asks thirty questions.' },
  ],
  generate(rand) {
    return { n: S(rand() < 0.2 ? randInt(rand, 1, 4) : randInt(rand, 1, 40)) };
  },
});
