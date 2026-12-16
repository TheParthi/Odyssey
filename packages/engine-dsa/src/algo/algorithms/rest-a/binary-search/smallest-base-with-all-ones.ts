import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly n: string;
}

const TITLE = 'Smallest Base With All Ones';
const HI = 150;

const header = solveNote(
  'returns, as a string, the smallest base k ≥ 2 in which the number n is written using only the digit 1',
  'n (a decimal string)',
  'A plain function is enough: the answer is one base found by a search.',
  'Number-base puzzles and repunits (numbers like 111…1); the same search shape fits any "longest pattern first" problem.',
);

/** Digits of value in base b, most significant first. */
function digits(value: number, b: number): number[] {
  const out: number[] = [];
  let rest = value;
  while (rest > 0) {
    out.unshift(rest % b);
    rest = Math.floor(rest / b);
  }
  return out;
}

/** n written in the base the step is trying; every 1 is lit. */
function picture(v: Vars, input: In): Viz {
  const value = Number(input.n);
  const b = typeof v['mid'] === 'number' ? v['mid'] : typeof v['base'] === 'number' ? v['base'] : null;
  if (b === null || b < 2) return arrayViz(String(value).split('').map((ch): number => Number(ch)));
  const ds = digits(value, b);
  return arrayViz(ds, { highlight: ds.flatMap((d, i) => (d === 1 ? [i] : [])) });
}

export const smallestBaseWithAllOnes = problem<In, string>({
  id: 'smallest-base-with-all-ones',
  title: TITLE,
  source: restCredit(1333, TITLE, [tufPage('smallest-base-with-all-ones', TITLE)]),
  family: 'search-sort',
  catalogueIds: ['t1333'],
  fields: [{ name: 'n', label: 'n', hint: `A whole number from 3 to ${S(HI)}, written in decimal without leading zeros.` }],
  limits: `3 ≤ n ≤ ${S(HI)}. (The original allows n up to 10^18, given as a string, so real code needs 64-bit or big-integer arithmetic; small n keeps the plain base-by-base search readable.)`,
  parse(raw): Parsed<In> {
    const text = (raw['n'] ?? '').trim();
    if (text === '') return err('n', 'Enter a whole number from 3 upward.');
    if (!/^[1-9]\d*$/.test(text)) return err('n', `"${text}" must be a decimal whole number without leading zeros or signs.`);
    const value = Number(text);
    if (value < 3 || value > HI) return err('n', `${text} is outside 3 to ${S(HI)}.`);
    return { ok: true, input: { n: text } };
  },
  oracle({ n }) {
    const value = Number(n);
    const repunit = (b: number, len: number): number => {
      let s = 0;
      for (let t = 0; t < len; t++) s = s * b + 1;
      return s;
    };
    for (let len = 60; len >= 3; len--) {
      const guess = Math.round(value ** (1 / (len - 1)));
      for (const b of [guess - 1, guess, guess + 1]) {
        if (b >= 2 && repunit(b, len) === value) return S(b);
      }
    }
    return S(value - 1);
  },
  format: (o) => o,
  pic: (v, input) => picture(v, input),
  brute: {
    name: 'Try every base from 2 upward',
    idea: 'For each base starting at 2, peel digits off n with % and integer division and stop at the first digit that is not 1. The first base whose digits are all 1 is the answer; base n - 1 always works because n is "11" there.',
    watch: ['value', 'base', 'rest'],
    listing: `function solve({ n }) {
  const value = Number(n);
  for (let base = 2; base < value; base++) {
    let rest = value;
    while (rest > 0 && rest % base === 1) {
      rest = Math.floor(rest / base);
    }
    if (rest === 0) {
      return String(base);
    }
  }
}`,
    notes: [
      header,
      N(2, 'Turns the decimal string into a number.', 'Bases and digits are computed with arithmetic.', 'Number(n) is exact for the small limits here.', 'For n up to 10^18 a BigInt is needed, since a double loses precision there.', 'Parsing a numeric string before arithmetic.'),
      N(3, 'Tries bases 2, 3, … in increasing order.', 'The first base that works is the smallest one, so the search can stop there.', 'base runs up to value - 1, where n is always "11".', 'Going past value - 1 is pointless: in base value or more, n is a single digit.', 'Linear search for the smallest valid parameter.'),
      N(4, 'Copies n into rest for digit peeling.', 'Each base needs a fresh copy to divide down.', 'rest starts as the whole value.', 'Dividing value itself would destroy it for the next base.', 'Digit extraction on a working copy.'),
      N(5, 'Keeps peeling while the lowest digit is 1.', 'A digit other than 1 means this base fails, so peeling can stop.', 'rest % base is the lowest digit in this base.', 'Collecting all digits first and checking afterwards does more work.', 'Early exit when a pattern breaks.'),
      N(6, 'Drops the lowest digit.', 'The next digit becomes the lowest one.', 'Integer division by the base.', 'Subtracting 1 and then dividing gives the same result here.', 'Walking through the digits of a number.'),
      N(8, 'Checks whether every digit was a 1.', 'rest reaches 0 only when the peeling ran out of digits without a failure.', 'A failed digit leaves rest above 0.', 'Tracking a separate boolean would duplicate this information.', 'Deciding success after a digit scan.'),
      N(9, 'Returns this base as a string.', 'It is the first, and so the smallest, base that works.', 'String(base) matches the required output type.', 'Returning a number would not match the expected string output.', 'Returning the first hit of an increasing search.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(1)', reason: 'Up to n - 2 bases, each checked with at most log n divisions; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Longest run of ones first, binary search on the base',
    idea: 'A smaller base needs more digits, so try the number of ones from the most possible (base 2) down to 3. For a fixed number of ones, 1 + k + k² + … grows with k, so binary search k. The first length that has a matching base gives the smallest base; if none does, n - 1 works with two ones.',
    watch: ['value', 'len', 'lo', 'hi', 'mid', 'sum', 't'],
    listing: `function solve({ n }) {
  const value = Number(n);
  for (let len = Math.floor(Math.log2(value)) + 1; len >= 3; len--) {
    let lo = 2;
    let hi = value - 1;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      let sum = 0;
      for (let t = 0; t < len && sum <= value; t++) {
        sum = sum * mid + 1;
      }
      if (sum === value) {
        return String(mid);
      }
      if (sum < value) {
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
  }
  return String(value - 1);
}`,
    notes: [
      header,
      N(2, 'Turns the decimal string into a number.', 'The search compares sums against it.', 'Number(n) is exact for the small limits here.', 'For n up to 10^18 a BigInt is needed, since a double loses precision there.', 'Parsing a numeric string before arithmetic.'),
      N(3, 'Tries the number of ones from the largest possible down to 3.', 'More ones means a smaller base, so the first length that works gives the smallest base.', 'Base 2 gives the most digits: floor(log2 n) + 1.', 'Trying lengths upward would find larger bases first.', 'Searching the dimension that orders the answers.'),
      N(4, 'Sets the lowest base to try to 2.', 'Bases start at 2.', 'lo is the left end of the search range.', 'Starting at 1 would make every sum equal to len, a wasted check.', 'Binary search bounds.'),
      N(5, 'Sets the highest base to try to n - 1.', 'In any base of n or more, n has only one digit.', 'hi is the right end of the search range.', 'The tighter bound n^(1 / (len - 1)) cuts the range; n - 1 keeps the listing simple.', 'Binary search bounds.'),
      N(6, 'Searches while the range is not empty.', 'Each pass halves the range of bases.', 'Stops when lo passes hi.', 'Scanning bases one by one would be linear per length.', 'Binary search on a monotone function.'),
      N(7, 'Picks the middle base to test.', 'Testing the middle halves the range whichever way it goes.', 'Integer average of lo and hi.', 'lo + (hi - lo) / 2 avoids overflow in fixed-width languages.', 'Binary search midpoint.'),
      N(8, 'Starts the value of 1 1 … 1 in base mid at zero.', 'It is built one digit at a time.', 'Horner\'s rule: multiply by the base, add the next digit.', 'Adding powers computed with ** is the same with more multiplications.', 'Evaluating a number from its digits.'),
      N(9, 'Adds the ones one by one, stopping early if the sum passes n.', 'Once the sum is above n it can only grow, so the rest is not needed.', 't counts the digits added so far.', 'Without the early stop, big bases could overflow in fixed-width code.', 'Horner evaluation with an overflow guard.'),
      N(10, 'Appends one more digit 1 in base mid.', 'Shifting left one digit is multiplying by the base.', 'sum becomes sum × mid + 1.', 'Keeping a separate power variable would need one more line.', 'Horner\'s rule for digit strings.'),
      N(12, 'Checks whether this base writes n as all ones.', 'That is exactly the property asked for.', 'Compares the built sum with n.', 'Converting n to base mid and checking digits is slower.', 'Testing a candidate.'),
      N(13, 'Returns this base as a string.', 'This length is the longest that works, so its base is the smallest.', 'String(mid) matches the required output type.', 'Returning a number would not match the expected string output.', 'Returning the first hit of an ordered search.'),
      N(15, 'Checks whether the sum is too small.', 'A larger base gives a larger sum for the same number of ones.', 'sum < value moves the search right.', 'Checking sum > value first is the same with the branches swapped.', 'Steering a binary search.'),
      N(16, 'Moves the lower bound past mid.', 'Every base up to mid gives a sum that is too small.', 'lo becomes mid + 1.', 'Setting lo = mid could loop forever.', 'Shrinking a binary search range.'),
      N(18, 'Moves the upper bound below mid.', 'Every base from mid up gives a sum that is too large.', 'hi becomes mid - 1.', 'Setting hi = mid could loop forever.', 'Shrinking a binary search range.'),
      N(22, 'Returns n - 1 as a string.', 'No base works with three or more ones, and n is "11" in base n - 1.', 'String(value - 1) matches the output type.', 'Binary searching length 2 too would only find n - 1 again.', 'The fallback that always exists.'),
    ],
    complexity: { time: 'O(log² n · log n)', space: 'O(1)', reason: 'Up to log n lengths, each a binary search of log n steps that adds up to log n digits; only a few numbers are stored.' },
  },
  teaching: {
    statement: 'You get a whole number n (at least 3) written as a decimal string. A base k ≥ 2 is good for n when n written in base k uses only the digit 1, like 111 or 11111. Return the smallest good base, also as a string.',
    inputFormat: 'n: a decimal whole number as text, at least 3, without leading zeros.',
    outputFormat: 'The smallest good base, as text.',
    intuition: 'n - 1 always works, since n is "11" there. A smaller base needs more ones to reach the same value, so look for the longest possible run of ones first. With the number of ones fixed, the value 1 + k + k² + … only grows as k grows, so the matching k can be binary searched.',
    bruteForce: 'Try bases 2, 3, …, n - 1 and peel digits with % and division until a digit is not 1: O(n log n), far too slow for n near 10^18.',
    optimal: 'For each count of ones from about log2(n) + 1 down to 3, binary search the base whose repunit equals n; the first hit is the smallest base. Otherwise return n - 1. About 60 × 60 × 60 operations at most for 10^18, using 64-bit or big-integer arithmetic with an overflow guard.',
    edgeCases: ['n = 3 → "11" in base 2, so the answer is 2.', 'n of the form 2^m - 1 (like 7 or 31) → base 2 works.', 'No run of three or more ones fits (like 10) → the answer is n - 1.', 'n near 10^18 → plain doubles lose precision; use 64-bit integers or BigInt and stop the sum before it overflows.'],
    mistakes: ['Searching bases upward from 2 for large n, which is far too slow.', 'Trying lengths from short to long, which finds a larger base first.', 'Letting 1 + k + k² + … overflow instead of stopping once it passes n.', 'Using floating-point roots without checking neighbours, which can miss the exact base by one.'],
    hints: ['In which base is n always written as 11?', 'If the base gets smaller, do you need more or fewer ones?', 'With the number of ones fixed, is the value increasing in the base?'],
    interview: 'Mention the n - 1 fallback right away. Then swap the search: iterate the number of ones (at most about 60 for 10^18) from long to short, and binary search the base or take the integer (len - 1)-th root and verify neighbours. Stress overflow-safe evaluation and the string input and output.',
  },
  examples: [
    { name: 'Three ones in base 6', raw: { n: '43' }, why: '43 = 36 + 6 + 1, so it is 111 in base 6; no smaller base works.' },
    { name: 'All ones in base 2', raw: { n: '31' }, why: '31 is 11111 in binary, so the smallest base is 2 even though 111 in base 5 also works.' },
    { name: 'Only "11" works', raw: { n: '10' }, why: 'No base writes 10 with three or more ones, so the answer is 9.' },
    { name: 'Smallest n', raw: { n: '3' }, why: '3 is 11 in base 2.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.3) {
      const b = randInt(rand, 2, 11);
      let s = 1 + b;
      const len = randInt(rand, 2, 6);
      for (let t = 2; t < len && s * b + 1 <= HI; t++) s = s * b + 1;
      return { n: S(Math.max(3, Math.min(HI, s))) };
    }
    return { n: S(randInt(rand, 3, r < 0.6 ? 40 : HI)) };
  },
});
