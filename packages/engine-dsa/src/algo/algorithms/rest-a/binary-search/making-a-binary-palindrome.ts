import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, nums as numsOf, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns, for every number, the fewest +1 / -1 steps that turn it into a binary palindrome',
  'nums',
  'A plain function is enough: each number is answered on its own and the results are collected in order.',
  'Rounding a value to the nearest member of a fixed, sparse set (here: numbers whose bits read the same both ways).',
);

export const makingABinaryPalindrome = problem<In, number[]>({
  id: 'making-a-binary-palindrome',
  title: 'Making a Binary Palindrome',
  source: restCredit(1294, 'Making a Binary Palindrome', [tufPage('making-a-binary-palindrome', 'Making a Binary Palindrome')]),
  family: 'search-sort',
  catalogueIds: ['t1294'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 1000, separated by commas. 1 to 6 of them.' }],
  limits: '1–6 numbers, each 1–1000. (The original allows up to 5000 numbers, each up to 5000; six small values keep every step readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const isPal = (v: number): boolean => {
      let rev = 0;
      let t = v;
      while (t > 0) {
        rev = rev * 2 + (t & 1);
        t = Math.floor(t / 2);
      }
      return rev === v;
    };
    return nums.map((x): number => {
      let best = Infinity;
      for (let p = 1; p <= 2 * x + 2; p++) if (isPal(p)) best = Math.min(best, Math.abs(p - x));
      return best;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const pals = numsOf(v['pals']);
    if (pals.length > 0) {
      const marks: Record<string, number> = {};
      if (typeof v['lo'] === 'number' && v['lo'] < pals.length) marks['lo'] = v['lo'];
      if (typeof v['hi'] === 'number' && v['hi'] < pals.length) marks['hi'] = v['hi'];
      if (typeof v['mid'] === 'number' && v['mid'] < pals.length) marks['mid'] = v['mid'];
      return arrayViz(pals, { marks, highlight: Object.values(marks) });
    }
    const at = numsOf(v['ans']).length;
    const marks: Record<string, number> = at < input.nums.length ? { x: at } : {};
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled: Array.from({ length: Math.min(at, input.nums.length) }, (_, k): number => k) });
  },
  brute: {
    name: 'Walk outwards from each number',
    idea: 'For each number try distance d = 0, 1, 2, … and test the two candidates x - d and x + d by writing them in binary and comparing the text with its reverse. The first d that hits a palindrome is the answer, but every step costs a fresh conversion.',
    watch: ['ans', 'x', 'd', 'found', 'down', 'up'],
    listing: `function solve({ nums }) {
  const ans = [];
  for (const x of nums) {
    let d = 0;
    let found = false;
    while (!found) {
      const down = (x - d).toString(2);
      const up = (x + d).toString(2);
      if (x - d >= 1 && down === down.split('').reverse().join('')) {
        found = true;
      } else if (up === up.split('').reverse().join('')) {
        found = true;
      } else {
        d++;
      }
    }
    ans.push(d);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list for the answers.', 'One answer is produced per input number, in the same order.', 'Each finished number pushes its distance onto the end.', 'Mapping over nums would also work, but a loop shows each search.', 'Collecting one result per item of a list.'),
      N(3, 'Takes the next number x from the list.', 'Each number is solved independently of the others.', 'for…of walks the values of nums from first to last.', 'An index loop is only needed when the position matters.', 'Answering a batch of independent queries.'),
      N(4, 'Starts the distance d at 0.', 'x itself might already be a palindrome, which costs no steps.', 'd counts how far from x the search has moved.', 'Starting at 1 would miss numbers that need no change.', 'Searching outwards from a starting point.'),
      N(5, 'Marks that no palindrome has been found yet.', 'The loop below keeps widening the search until this flips.', 'A boolean flag the two hit branches set to true.', 'A while (true) with break does the same with a jump.', 'Loops that end on a discovery rather than a count.'),
      N(6, 'Keeps widening while nothing has been found.', 'Some palindrome always exists above x (all ones), so this ends.', 'The flag is read at the top of every pass.', 'A fixed cap on d would be needed if no answer were guaranteed.', 'Open-ended searches with a guaranteed stopping point.'),
      N(7, 'Writes x - d in binary as text.', 'The text form makes "reads the same both ways" a string comparison.', 'toString(2) gives the base-2 digits with no leading zeros.', 'Reversing the bits with arithmetic avoids building strings.', 'Checking a property of a number\'s digits in some base.'),
      N(8, 'Writes x + d in binary as text.', 'The nearest palindrome may lie above x instead of below.', 'The same conversion for the upper candidate.', 'Testing only one side would miss the closer palindrome.', 'Two-sided searches around a target value.'),
      N(9, 'Checks whether x - d is positive and a palindrome.', 'Values below 1 are not allowed answers, and the lower one is tried first.', 'The text is compared with its reversed copy; && stops early when x - d < 1.', 'Checking the upper side first gives the same distance.', 'Testing a candidate with a guard before the real test.'),
      N(10, 'Records that a palindrome was found at distance d.', 'The lower candidate works, so d is the fewest steps.', 'Setting the flag makes the while loop stop.', 'A break would leave the loop at once instead.', 'Ending a search on its first success.'),
      N(11, 'Taken when x + d reads the same both ways.', 'The upper candidate is a palindrome at this same distance.', 'The reversed text of up equals up itself.', 'Both sides at equal distance give the same answer, so order is free.', 'The second of two candidate checks.'),
      N(12, 'Records that the upper candidate was a palindrome.', 'Distance d is enough to reach a palindrome from above.', 'The flag stops the while loop at its next check.', 'Recording which side won is possible but not asked for.', 'Ending a search on its first success.'),
      N(14, 'Widens the search by one step.', 'Neither x - d nor x + d is a palindrome, so d is too small.', 'd grows by one and both sides are tested again.', 'Jumping straight to the next palindrome is what the faster method does.', 'The step of an outward linear search.'),
      N(17, 'Saves d as this number\'s answer.', 'The search stopped at the smallest working distance.', 'push adds it after the answers for earlier numbers.', 'Storing the palindrome itself would answer a different question.', 'Collecting one result per item.'),
      N(19, 'Returns the list of distances.', 'Every number has been answered in its original order.', 'ans has exactly one entry per input number.', 'Printing them instead would not allow checking.', 'Finishing a batch of queries.'),
    ],
    complexity: { time: 'O(n·g)', space: 'O(n)', reason: 'Each number walks up to half the gap g between neighbouring palindromes, converting two values per step; g grows like the square root of the value.' },
  },
  optimal: {
    name: 'List every palindrome, then binary search',
    idea: 'Binary palindromes are rare and easy to build: take a "left half" h, mirror its bits (with or without repeating the middle bit), and you get every palindrome. Sort them once; for each x a binary search finds the first palindrome ≥ x, and the answer is the closer of it and the one just below.',
    watch: ['bits', 'limit', 'pals', 'h', 'b', 'r', 'ans', 'x', 'lo', 'hi', 'mid', 'above', 'below'],
    listing: `function solve({ nums }) {
  const bits = Math.max(...nums).toString(2).length;
  const limit = 2 ** Math.ceil(bits / 2);
  const pals = [];
  for (let h = 1; h < limit; h++) {
    const b = h.toString(2);
    const r = b.split('').reverse().join('');
    pals.push(parseInt(b + r, 2));
    pals.push(parseInt(b + r.slice(1), 2));
  }
  pals.sort((p, q) => p - q);
  const ans = [];
  for (const x of nums) {
    let lo = 0;
    let hi = pals.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pals[mid] < x) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    const above = pals[lo] - x;
    const below = lo > 0 ? x - pals[lo - 1] : above;
    ans.push(Math.min(above, below));
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Counts the bits of the largest number.', 'Palindromes only need to reach just past the biggest value asked about.', 'toString(2).length is the number of binary digits.', 'Using a fixed bound (the original limit) also works but builds more.', 'Sizing a precomputed table to the queries.'),
      N(3, 'Sets how many left halves to try.', 'A half of ceil(bits / 2) bits, mirrored, reaches the all-ones palindrome of at least that many bits, which is ≥ every x.', '2 ** k is one more than the largest k-bit half.', 'A loop that stops once a palindrome passes the maximum is the alternative.', 'Bounding a generate-by-halves enumeration.'),
      N(4, 'Starts the empty list of palindromes.', 'All candidates are collected first, then searched many times.', 'An array filled by the loop below.', 'A Set is unnecessary because each half gives distinct values.', 'Precomputing a sorted answer table.'),
      N(5, 'Picks the next left half h.', 'Every binary palindrome is fixed by its left half and its length parity.', 'h runs from 1 so the leading bit is always 1.', 'Testing every number for palindromicity would be far slower.', 'Generating structured values from a smaller seed.'),
      N(6, 'Writes the half h in binary.', 'The palindrome is built from these digits.', 'toString(2) gives the bits with a leading 1.', 'Bit shifting builds the same number without text.', 'Building numbers digit by digit.'),
      N(7, 'Reverses the half\'s bits.', 'The right side of a palindrome is the left side backwards.', 'split, reverse and join flip the text.', 'Arithmetic reversal avoids strings but is longer to read.', 'Mirroring a sequence.'),
      N(8, 'Adds the even-length palindrome (half + full mirror).', 'For h = 10 this is 1001: the half followed by its reverse.', 'parseInt with base 2 turns the text back into a number.', 'Skipping even lengths would miss palindromes like 1001.', 'Building palindromes of even length.'),
      N(9, 'Adds the odd-length palindrome (shared middle bit).', 'For h = 10 this is 101: the last bit of the half becomes the centre.', 'r.slice(1) drops the repeated middle bit before joining.', 'Skipping odd lengths would miss palindromes like 101.', 'Building palindromes of odd length.'),
      N(11, 'Sorts the palindromes by value.', 'Binary search needs sorted values; the loop made them out of order.', 'The comparator p - q sorts numerically, not as text.', 'Generating them in order is possible but fiddly.', 'Preparing a table for binary search.'),
      N(12, 'Starts the empty list of answers.', 'One distance is produced per input number.', 'Each query pushes its result here.', 'Writing into a preallocated array works too.', 'Collecting one result per query.'),
      N(13, 'Takes the next number x to answer.', 'Each number is one query against the same table.', 'for…of walks the input values in order.', 'Sorting the queries could share work but is not needed.', 'Answering many queries against one table.'),
      N(14, 'Puts lo at the start of the table.', 'The answer index lies somewhere in the whole table.', 'lo is the left end of the search range.', 'A library lower-bound call does the same.', 'Opening a lower-bound binary search.'),
      N(15, 'Puts hi at the last palindrome.', 'The last one is at least x, so the answer index is ≤ hi.', 'hi is the right end, kept inclusive.', 'An exclusive end (pals.length) needs a different update rule.', 'Opening a lower-bound binary search.'),
      N(16, 'Keeps halving while the range has more than one index.', 'When lo meets hi the first palindrome ≥ x is found.', 'Each pass throws away half of the range.', 'A linear scan would cost the table length per query.', 'The loop of a lower-bound search.'),
      N(17, 'Picks the middle index mid.', 'Testing the middle splits the range in half.', '>> 1 halves the sum and rounds down.', 'Math.floor((lo + hi) / 2) is the same here.', 'Every binary search step.'),
      N(18, 'Checks whether the middle palindrome is below x.', 'Below x means the answer lies to its right.', 'One comparison against the query.', 'Using <= would find the first palindrome strictly above x.', 'Deciding which half to keep.'),
      N(19, 'Moves lo just past mid.', 'pals[mid] < x, so mid and everything left of it are too small.', 'lo becomes mid + 1.', 'Setting lo = mid could loop forever.', 'Shrinking the range from the left.'),
      N(21, 'Moves hi down to mid.', 'pals[mid] ≥ x, so mid may itself be the answer.', 'hi becomes mid, keeping it in range.', 'hi = mid - 1 could skip the answer.', 'Shrinking the range from the right.'),
      N(24, 'Measures the gap up to the first palindrome ≥ x.', 'That palindrome is the closest one from above.', 'pals[lo] - x is never negative here.', 'Measuring with Math.abs is fine but hides the direction.', 'Comparing a value with its two neighbours in a sorted table.'),
      N(25, 'Measures the gap down to the palindrome just below.', 'The closest palindrome from below is the previous entry.', 'If lo is 0 there is none below, so the upper gap is reused.', 'Using Infinity for "none" works equally well.', 'Handling the missing neighbour at the edge.'),
      N(26, 'Saves the smaller of the two gaps.', 'The fewest steps go to whichever neighbour is closer.', 'Math.min picks the smaller distance.', 'Returning the palindrome itself would be another question.', 'Nearest-value queries in a sorted list.'),
      N(28, 'Returns the list of distances.', 'Every number has been answered in input order.', 'ans has one entry per number.', 'Printing would not let the result be checked.', 'Finishing a batch of queries.'),
    ],
    complexity: { time: 'O(√V log V + n log V)', space: 'O(√V)', reason: 'About 2√V palindromes up to the largest value V are built and sorted once; each of the n numbers then costs one binary search over them.' },
  },
  teaching: {
    statement: 'A binary palindrome is a positive number whose binary digits (no leading zeros) read the same left to right and right to left, such as 5 (101) or 9 (1001). For each number in a list, find the fewest moves to turn it into a binary palindrome, where one move adds 1 to it or subtracts 1 from it. Return the answers in the same order.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'A list of the same length: the fewest moves for each number.',
    intuition: 'Adding or subtracting 1 repeatedly just walks along the number line, so the answer is the distance to the nearest binary palindrome. Palindromes are sparse and can be built from their left half, so build them all once and look each number up.',
    bruteForce: 'For each number, test x, x ± 1, x ± 2, … until one is a palindrome. Each test converts to binary text: O(gap) tests per number.',
    optimal: 'Build every palindrome up to just past the largest number by mirroring each left half (odd and even length), sort them, and binary search the nearest one for each number.',
    edgeCases: ['A single number, which may already be a palindrome (answer 0), such as 1.', 'A power of two such as 16 (10000) sits next to the all-ones palindrome 15 (1111): one move.', 'The palindrome below and above can be equally far; the distance is the same either way.', 'Going below 1 is not allowed, so for small numbers only the upper side may count.'],
    mistakes: ['Forgetting odd-length palindromes (101) or even-length ones (1001) when building from halves.', 'Sorting the table with the default sort, which compares numbers as text.', 'Only looking at the first palindrome above x and ignoring the one just below.'],
    hints: ['If every move changes the number by 1, what is the number of moves to reach a target value?', 'How many binary palindromes have at most 10 bits? Could you list them all?', 'A palindrome is decided by its first half. How do you rebuild the whole from the half?'],
    interview: 'Restate the move cost as distance on the number line first. Then argue that palindromes are few (about 2√V) and can be generated, and finish with a lower-bound binary search. The follow-up for values up to 10^18 is to build only the few candidates near x from x\'s own left half (half, half ± 1, and the all-ones / 100…001 neighbours).',
  },
  examples: [
    { name: 'Mixed: one already a palindrome', raw: { nums: '5, 6, 12' }, why: '5 is 101 (0 moves); 6 is one away from 5 or 7; 12 is three away from both 9 and 15.' },
    { name: 'Upper side is closer', raw: { nums: '14, 2' }, why: '14 (1110) is one below 15 (1111), so the upper candidate wins; 2 drops to 1.' },
    { name: 'Single smallest value', raw: { nums: '1' }, why: 'The smallest input: 1 is already a palindrome, so the answer is 0.' },
    { name: 'Larger values', raw: { nums: '1000, 40, 64' }, why: 'Ten-bit values need halves up to 31; 64 (1000000) sits one above 63 (111111).' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const hi = rand() < 0.6 ? 60 : 1000;
    return { nums: Array.from({ length: n }, (): number => randInt(rand, 1, hi)).join(', ') };
  },
});
