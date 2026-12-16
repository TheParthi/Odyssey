import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the smallest number at or above n whose even digits and odd digits are equally many',
  'n',
  'A plain function is enough; the digits are read from the number as text.',
  'Digit-counting searches: the next number with some property of its digits.',
);

/** The digits of the number being looked at, with the digit in focus lit. */
function fairPic(v: Vars, input: In): Viz {
  if (typeof v['k'] === 'number') {
    return textViz([{ label: 'candidate k', text: S(v['k']) }], 'the candidate being tested, digit by digit');
  }
  const s = S(input.n);
  const i = typeof v['i'] === 'number' ? v['i'] : typeof v['p'] === 'number' ? v['p'] : null;
  const kept = i === null ? [] : Array.from({ length: i }, (_, j) => j);
  return textViz([{ label: 'n', text: s, hot: i === null ? [] : [i], done: kept }], 'digits of n (kept prefix done, the position being raised lit)');
}

function isFair(k: number): boolean {
  const ds = S(k).split('').map(Number);
  return ds.filter((d) => d % 2 === 0).length * 2 === ds.length;
}

export const closestFairInteger = problem<In, number>({
  id: 'closest-fair-integer',
  title: 'Closest Fair Integer',
  source: restCredit(723, 'Closest Fair Integer', [
    page('TakeUForward practice page: "Closest Fair Integer"', 'https://takeuforward.org/practice/dsa/closest-fair-integer'),
    doocs(2417, 'Closest Fair Integer'),
    leetcode('closest-fair-integer', 2417, 'Closest Fair Integer'),
  ]),
  family: 'math',
  catalogueIds: ['t0723'],
  fields: [{ name: 'n', label: 'Number n', hint: 'A whole number from 1 to 9999.' }],
  limits: 'n from 1 to 9999. (The original allows n up to 10^9; 9999 keeps the counting-up brute force inside the step budget.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 9999);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    let k = n;
    while (!isFair(k)) k++;
    return k;
  },
  format: (o) => S(o),
  pic: fairPic,
  brute: {
    name: 'Count up, skipping odd lengths',
    idea: 'Test n, n + 1, n + 2, … and stop at the first number whose even and odd digits are equally many. A number with an odd count of digits can never be fair, so jump straight to the next power of ten whenever the length is odd.',
    watch: ['k', 'digits', 'even', 'ch'],
    listing: `function solve({ n }) {
  let k = n;
  while (true) {
    const digits = String(k);
    if (digits.length % 2 === 1) {
      k = 10 ** digits.length;
      continue;
    }
    let even = 0;
    for (const ch of digits) {
      if (Number(ch) % 2 === 0) even++;
    }
    if (even * 2 === digits.length) {
      return k;
    }
    k++;
  }
}`,
    notes: [
      header,
      N(2, 'Starts the candidate k at n itself.', 'n may already be fair, and the answer is never below n.', 'A copy of n that the loop is free to raise.', 'Changing n directly would lose the original value for the reader.', 'Any "first number at or above n with a property" search.'),
      N(3, 'Repeats until a fair candidate is found.', 'There is always a fair number above n (for example 10, 1001, 100011, …), so the loop ends.', 'while (true) with a return inside as the only exit.', 'A loop condition calling a helper would hide the digit count.', 'Search loops whose exit is found in the middle.'),
      N(4, 'Writes k as text, digits.', 'Text lets the loop read each digit and the length directly.', 'String(k) gives the decimal digits, most significant first.', 'Repeated % 10 and division would also produce the digits, in reverse.', 'Digit-by-digit checks of a number.'),
      N(5, 'Checks whether k has an odd number of digits.', 'Fair needs as many even as odd digits, so the length must be even.', 'The remainder of the length by 2.', 'Testing every number of an odd length would waste hundreds of checks.', 'Pruning candidates that cannot work.'),
      N(6, 'Jumps k to the first number with one more digit.', 'Every number of this odd length is unfair, so skip the whole block.', '10 ** length is 1 followed by length zeros.', 'k++ would get there too, one number at a time.', 'Skipping a range known to hold no answer.'),
      N(7, 'Starts the next pass with the new k.', 'The jumped-to number still has to be tested.', 'continue goes back to the top of the while loop.', 'Falling through would count digits of the old text.', 'Restarting a loop pass after changing the candidate.'),
      N(9, 'Resets the even-digit counter, even.', 'Each candidate is counted from scratch.', 'A plain counter starting at 0.', 'Counting odd digits instead would work the same way.', 'Counting a property over a sequence.'),
      N(10, 'Walks through the digits of k one by one, ch.', 'Every digit is either even or odd and must be counted.', 'for … of over a string yields one character at a time.', 'An index loop over digits[i] reads the same characters.', 'Visiting every character of a short string.'),
      N(11, 'Adds one to even when the digit is even.', 'Only the even count is needed; odd = length - even.', 'Number(ch) turns the character into its digit; % 2 === 0 means even.', 'Comparing with the characters "02468" would also work.', 'Classifying each digit by parity.'),
      N(13, 'Checks whether exactly half of the digits are even.', 'Half even means the other half is odd: that is fair.', 'even * 2 equal to the length avoids a division.', 'Counting odd digits too and comparing both is the same test.', 'Testing a balance between two kinds of items.'),
      N(14, 'Returns k, the first fair number reached.', 'Every smaller candidate at or above n was tested or skipped for a sound reason.', 'The number itself, not its text.', 'Returning digits would give text instead of a number.', 'The end of a first-match search.'),
      N(16, 'Moves to the next candidate.', 'k was not fair, so the answer is larger.', 'k grows by one with the ++ operator.', 'A smarter jump needs the digit construction of the optimal approach.', 'Linear scans upward.'),
    ],
    complexity: { time: 'O(g · log n)', space: 'O(log n)', reason: 'g is the distance from n to the answer (it can reach about 2·10^(d/2 − 1) for d digits), and each candidate costs one pass over its log n digits; only the digit text is stored.' },
  },
  optimal: {
    name: 'Build the answer digit by digit',
    idea: 'An odd length can never be fair, so the answer is the smallest fair number one digit longer: 1, then zeros, then ones. For an even length, keep the longest possible prefix of n, raise the next digit by the least amount, and fill the rest with the smallest digits that balance the count: zeros for the evens still needed, then ones for the odds.',
    watch: ['s', 'len', 'half', 'ev', 'p', 'i', 'd', 'e', 'o'],
    listing: `function solve({ n }) {
  const s = String(n);
  const len = s.length;
  if (len % 2 === 1) {
    return Number('1' + '0'.repeat((len + 1) / 2) + '1'.repeat((len - 1) / 2));
  }
  const half = len / 2;
  const ev = [0];
  for (let p = 0; p < len; p++) {
    ev.push(ev[p] + (Number(s[p]) % 2 === 0 ? 1 : 0));
  }
  if (ev[len] === half) {
    return n;
  }
  for (let i = len - 1; i >= 0; i--) {
    for (let d = Number(s[i]) + 1; d <= 9; d++) {
      const e = half - ev[i] - (d % 2 === 0 ? 1 : 0);
      const o = half - (i - ev[i]) - (d % 2 === 1 ? 1 : 0);
      if (e >= 0 && o >= 0) {
        return Number(s.slice(0, i) + d + '0'.repeat(e) + '1'.repeat(o));
      }
    }
  }
  return Number('1' + '0'.repeat(half + 1) + '1'.repeat(half));
}`,
    notes: [
      header,
      N(2, 'Writes n as text, s.', 'The construction works on digit positions, which text gives directly.', 'String(n) gives the decimal digits, most significant first.', 'An array of digits from % 10 would work but comes out reversed.', 'Digit-construction problems.'),
      N(3, 'Stores the number of digits, len.', 'The length decides whether any number of this size can be fair.', 'The length of the digit text.', 'Math.floor(Math.log10(n)) + 1 gives the same with rounding risks.', 'Working on numbers by their digit count.'),
      N(4, 'Checks whether n has an odd number of digits.', 'No odd-length number is fair, so the answer must be longer.', 'The remainder of len by 2.', 'Searching inside this length would never succeed.', 'Ruling out a whole size class at once.'),
      N(5, 'Returns the smallest fair number with len + 1 digits.', 'It must start with a non-zero digit; 1 is smallest and odd, then zeros (even) and ones (odd) balance it.', '1, then (len + 1) / 2 zeros, then (len - 1) / 2 ones, read as a number.', 'Starting with 1 then ones then zeros would be larger.', 'Building the smallest number with a fixed digit mix.'),
      N(7, 'Stores half, how many even (and odd) digits a fair number of this length has.', 'The construction must hit exactly half of each kind.', 'len is even here, so len / 2 is whole.', 'Tracking both counts separately is the same idea.', 'Balance targets for a construction.'),
      N(8, 'Starts the prefix counts of even digits, ev, with 0.', 'ev[i] will say how many even digits the first i digits of n hold.', 'An array whose first entry is the empty prefix.', 'Recounting the prefix at every position would repeat work.', 'Prefix sums over a sequence.'),
      N(9, 'Walks the digits of n, position p.', 'Every prefix count is needed before the construction looks at positions.', 'p runs from 0 to len - 1.', 'Counting inside the construction loop costs a pass per position.', 'Building a prefix-count table.'),
      N(10, 'Adds the running count of even digits up to p.', 'ev[p + 1] equals ev[p] plus one when digit p is even.', 'Number(s[p]) % 2 === 0 tests the digit; the ternary turns it into 1 or 0.', 'Counting odd digits instead works the same with i - ev[i].', 'Prefix sums of a yes/no property.'),
      N(12, 'Checks whether n itself is already fair.', 'If so, n is the smallest number at or above n that is fair.', 'ev[len] is the even count of all of n.', 'Skipping this check would return a number above n.', 'Returning early when the input already qualifies.'),
      N(13, 'Returns n unchanged.', 'n is fair and nothing smaller is allowed.', 'The original number.', 'Building it again from digits gives the same value.', 'The trivial case of a "next" search.'),
      N(15, 'Picks the position i where the answer first differs from n, last position first.', 'Keeping a longer prefix of n gives a smaller answer, so the latest possible position is tried first.', 'i runs from len - 1 down to 0.', 'Trying i = 0 first would give a larger answer.', 'Next-greater constructions over digits.'),
      N(16, 'Tries each larger digit d at position i, smallest first.', 'The answer must be bigger than n at this position, but as little as possible.', 'd runs from the digit of n at i plus one up to 9.', 'Trying digits from 9 down would find a larger answer first.', 'Raising one digit minimally.'),
      N(17, 'Counts the even digits e still needed after the prefix and d.', 'The rest must bring the even count up to half.', 'half minus the prefix evens ev[i], minus one more if d is even.', 'Counting by recursion over the rest is far slower.', 'Remaining quota after a partial choice.'),
      N(18, 'Counts the odd digits o still needed.', 'The rest must bring the odd count up to half too.', 'The prefix has i - ev[i] odd digits; subtract one more if d is odd.', 'o could also be computed as (len - i - 1) - e.', 'Remaining quota after a partial choice.'),
      N(19, 'Checks that neither quota is negative.', 'A negative quota means the prefix and d already have too many of one kind.', 'Both e and o must be at least 0; they always add up to the digits left.', 'Trying to fill and failing would cost more work.', 'Feasibility checks in greedy constructions.'),
      N(20, 'Returns the prefix, d, then e zeros and o ones.', 'Zeros are the smallest even digit and ones the smallest odd digit, and smaller digits go first.', 'Text is concatenated and read back as a number.', 'Ones before zeros would make a larger number.', 'Filling the tail of a number as small as possible.'),
      N(24, 'Returns the smallest fair number with len + 2 digits.', 'No number of this length at or above n is fair (for example n = 99), so the next even length is needed.', '1, then half + 1 zeros, then half ones.', 'Moving to len + 1 would give an odd length again.', 'Falling back to the next size class.'),
    ],
    complexity: { time: 'O(log² n)', space: 'O(log n)', reason: 'There are log n positions, each trying at most 9 digits and building an answer string of log n digits once; the prefix counts and the digit text take O(log n) memory.' },
  },
  teaching: {
    statement: 'Call a positive whole number fair when it has exactly as many even digits as odd digits (0, 2, 4, 6, 8 are even; 1, 3, 5, 7, 9 are odd). Given n, find the smallest fair number that is n or larger.',
    inputFormat: 'n: one positive whole number.',
    outputFormat: 'One number: the smallest fair number that is greater than or equal to n.',
    intuition: 'A fair number has an even number of digits. If n has an odd length, jump to the smallest fair number one digit longer. Otherwise, the answer agrees with n on as long a prefix as possible; at the first changed position the digit goes up, and the rest is filled with zeros and ones in the amounts that balance the count.',
    bruteForce: 'Count up from n, testing each number by counting its even digits, and skip any odd-length block by jumping to the next power of ten. Correct, but the gap to the answer can be thousands of numbers for large n.',
    optimal: 'Construct the answer: try the latest position first and the smallest raise there, check the remaining even/odd quotas are both non-negative, and fill them with zeros then ones. If nothing fits, use the smallest fair number two digits longer.',
    edgeCases: ['n = 1 (smallest input): one digit is an odd length, so the answer is 10.', 'n already fair → return n itself.', 'A run of nines such as 9999 cannot be raised at any position → the answer is two digits longer (100011).', 'Any odd-length n such as 100 → 1001.'],
    mistakes: ['Testing odd-length numbers one by one instead of skipping them.', 'Filling the tail with ones before zeros, which gives a larger number.', 'Forgetting the answer can be n itself.'],
    hints: ['Can a number with 3 digits ever be fair?', 'If the answer must differ from n, where should the first difference be to keep it small?', 'Once a prefix is fixed, which even digit and which odd digit are the cheapest to place?'],
    interview: 'Start by observing the even-length rule, then state the count-up search and why its gap can be large for big n. The digit construction (longest prefix, minimal raise, cheapest fill) is the classic "next greater number with a digit property" pattern.',
  },
  examples: [
    { name: 'One digit', raw: { n: '7' }, why: 'An odd length: the answer is the smallest two-digit fair number, 10.' },
    { name: 'Already fair', raw: { n: '3412' }, why: 'Two even and two odd digits: n itself is the answer.' },
    { name: 'All even digits', raw: { n: '2468' }, why: 'The last digit cannot fix it; raising the third digit to 7 and ending with 1 gives 2471.' },
    { name: 'Nothing fits in four digits', raw: { n: '9999' }, why: 'Every position is already 9, so the answer jumps two lengths up to 100011.' },
    { name: 'Three digits', raw: { n: '100' }, why: 'An odd length again; the answer is 1001.' },
  ],
  generate(rand) {
    const hi = [9, 99, 999, 9999][randInt(rand, 0, 3)] ?? 9999;
    return { n: S(randInt(rand, 1, hi)) };
  },
});
