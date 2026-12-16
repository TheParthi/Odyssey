import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly low: string;
  readonly high: string;
}

const MAX = 99999;
const GAP = 200;

const header = solveNote(
  'counts the numbers from low to high (both included) that read the same after a half-turn',
  'low and high, both given as digit strings',
  'A plain function (with one recursive helper in the optimal version) keeps the idea visible.',
  'Counting symmetric codes inside a numbered range, e.g. ticket or seat numbers that read the same upside down.',
);

const UPSIDE: Readonly<Record<string, string>> = { '0': '0', '1': '1', '6': '9', '8': '8', '9': '6' };

function digits(raw: string | undefined, field: string): Parsed<string> {
  const t = (raw ?? '').trim();
  if (t === '') return err(field, `Enter ${field} as a whole number from 0 to ${S(MAX)}.`);
  if (!/^\d+$/.test(t)) return err(field, `"${t}" is not a whole number made of digits.`);
  if (t.length > 1 && t.startsWith('0')) return err(field, `"${t}" starts with 0; write numbers without leading zeros.`);
  if (Number(t) > MAX) return err(field, `${t} is over the limit of ${S(MAX)}.`);
  return { ok: true, input: t };
}

export const strobogrammaticNumberIII = problem<In, number>({
  id: 'strobogrammatic-number-iii',
  title: 'Strobogrammatic Number III',
  source: restCredit(797, 'Strobogrammatic Number III', [
    page('TakeUForward practice page: "Strobogrammatic Number III"', 'https://takeuforward.org/practice/dsa/strobogrammatic-number-iii'),
    doocs(248, 'Strobogrammatic Number III'),
    leetcode('strobogrammatic-number-iii', 248, 'Strobogrammatic Number III'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0797'],
  fields: [
    { name: 'low', label: 'Low end', hint: `A whole number from 0 to ${S(MAX)}, no leading zeros. The range includes it.` },
    { name: 'high', label: 'High end', hint: `A whole number from low to low + ${S(GAP)} (at most ${S(MAX)}). The range includes it.` },
  ],
  limits: `low and high from 0 to ${S(MAX)}, low ≤ high ≤ low + ${S(GAP)}. (The original allows numbers of up to 15 digits with any gap; the gap limit keeps the number-by-number brute force under the step budget.)`,
  parse(raw): Parsed<In> {
    const lo = digits(raw['low'], 'low');
    if (!lo.ok) return lo;
    const hi = digits(raw['high'], 'high');
    if (!hi.ok) return hi;
    if (Number(hi.input) < Number(lo.input)) return err('high', `high (${hi.input}) must not be below low (${lo.input}).`);
    if (Number(hi.input) - Number(lo.input) > GAP) return err('high', `high may be at most ${S(GAP)} above low here, so every number can be shown being tested.`);
    return { ok: true, input: { low: lo.input, high: hi.input } };
  },
  oracle({ low, high }) {
    let total = 0;
    for (let x = Number(low); x <= Number(high); x++) {
      const t = String(x);
      const turned = t
        .split('')
        .reverse()
        .map((c) => UPSIDE[c] ?? '#')
        .join('');
      if (turned === t) total++;
    }
    return total;
  },
  format: (o) => S(o),
  pic(v) {
    const s = typeof v['s'] === 'string' ? v['s'] : '';
    const count = typeof v['count'] === 'number' ? v['count'] : 0;
    const j = typeof v['j'] === 'number' && v['j'] < s.length ? v['j'] : null;
    const hot = j === null ? [] : [j, s.length - 1 - j];
    const rows = [{ label: `number being tested (count = ${S(count)})`, text: s === '' ? ' ' : s, hot }];
    if (Array.isArray(v['out'])) {
      const out = v['out'] as string[];
      rows.push({ label: `built at length ${S(v['k'])}: ${S(out.length)} so far`, text: out[out.length - 1] ?? ' ', hot: [] });
    }
    return textViz(rows, 'digit positions');
  },
  brute: {
    name: 'Test every number in the range',
    idea: 'Walk through every number from low to high. For each one, compare its digits from both ends inwards: the left digit, turned upside down, must equal the right digit. Count the numbers that pass. Simple, but the work grows with the size of the range, which can be astronomically large in the original.',
    watch: ['x', 's', 'j', 'ok', 'count'],
    listing: `function solve({ low, high }) {
  const flip = { '0': '0', '1': '1', '6': '9', '8': '8', '9': '6' };
  let count = 0;
  let s = '';
  let ok = true;
  let j = 0;
  for (let x = Number(low); x <= Number(high); x++) {
    s = String(x);
    ok = true;
    for (j = 0; j < s.length - j; j++) {
      if (flip[s[j]] !== s[s.length - 1 - j]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Sets up flip: what each digit becomes after a half-turn.', 'Turning a number upside down turns each digit and reverses their order; 6 and 9 swap.', 'An object from digit to turned digit; 2, 3, 4, 5 and 7 are missing, so they give undefined.', 'A chain of ifs would hold the same mapping in more lines.', 'A lookup table for a fixed character mapping.'),
      N(3, 'Starts count at 0, the number of symmetric numbers found.', 'Nothing has been tested yet.', 'A plain counter, increased once per passing number.', 'Collecting the numbers in a list would also give the count, using more memory.', 'Counting matches during a scan.'),
      N(4, 'Declares s, the current number written as digits.', 'Digits are compared by position, which is easiest on a string.', 'Declared once before the loop and reused for every number.', 'Splitting the number with % 10 and / 10 avoids strings but needs more lines.', 'Turning a number into its digit string.'),
      N(5, 'Declares ok, whether the current number has passed so far.', 'One mismatch is enough to reject the number, and the loop needs somewhere to say so.', 'A boolean flag, reset for each number.', 'A helper function returning true or false would replace the flag.', 'A pass/fail flag inside a checking loop.'),
      N(6, 'Declares j, the position counted from the left end.', 'It is declared before the loops so every step can show it.', 'Starts at 0 and is reset by the inner loop.', 'Declaring it in the loop header works the same.', 'Loop variables declared up front.'),
      N(7, 'Takes each number x from low to high in turn.', 'Every number in the range is a candidate, and none can be skipped without more insight.', 'low and high arrive as text, so Number turns them into numbers for counting.', 'The optimal approach builds only symmetric numbers instead of testing all of them.', 'The outer loop of a generate-and-test search.'),
      N(8, 'Writes x as its digit string, s.', 'The test compares digits at mirrored positions.', 'String(x) gives the decimal digits with no leading zeros.', 'x.toString() is the same.', 'Working on the digits of a number.'),
      N(9, 'Marks the number as passing until a mismatch is found.', 'Each number starts innocent; the inner loop may reject it.', 'ok is set back to true for every x.', 'Forgetting this reset would carry a rejection over to the next number.', 'Resetting a flag per item.'),
      N(10, 'Walks j from the left end towards the middle, including the middle digit.', 'Each pair (j, mirror of j) is checked once; the middle digit is paired with itself.', 'j < s.length - j means j is not past its mirror position s.length - 1 - j.', 'Going over all positions would check every pair twice, harmlessly but slowly.', 'Two ends moving inwards over a string.'),
      N(11, 'Checks that the left digit, turned, differs from the right digit.', 'After a half-turn the left digit lands on the right, so the two must match.', 'flip[s[j]] is undefined for 2, 3, 4, 5, 7, which never equals a digit, so those fail too.', 'Checking s[j] === s[mirror] would test an ordinary palindrome, which is a different property.', 'Comparing mirrored positions under a mapping.'),
      N(12, 'Rejects the number.', 'One mismatched pair is enough: it does not read the same upside down.', 'ok becomes false.', 'Returning early is not possible here because the outer loop goes on.', 'Recording a failed check.'),
      N(13, 'Stops checking this number.', 'The rest of the pairs cannot change the verdict.', 'break leaves only the inner loop.', 'Without it the loop would run on, wasting steps but giving the same answer.', 'Stopping a check at the first failure.'),
      N(16, 'Checks whether the number passed every pair.', 'Only numbers whose every pair matched are strobogrammatic.', 'ok is still true when no mismatch broke the loop.', 'Testing j against the middle after the loop would say the same.', 'Reading a pass/fail flag after a check.'),
      N(17, 'Counts the number.', 'It reads the same after a half-turn and lies in the range.', 'count grows by one.', 'Pushing x into a list would let you print the numbers too.', 'Counting matches.'),
      N(20, 'Returns how many numbers passed.', 'Every number in the range has been tested.', 'count is returned as it stands.', 'Returning a list instead would answer a different question.', 'The end of a generate-and-test count.'),
    ],
    complexity: { time: 'O((H − L + 1) · d)', space: 'O(d)', reason: 'Every number from L to H is tested, each by comparing at most d digits from both ends; only one digit string is held at a time.' },
  },
  optimal: {
    name: 'Build only symmetric numbers, length by length, and count those in range',
    idea: 'A symmetric number of length k is a mirrored pair (00, 11, 69, 88, 96) wrapped around a symmetric middle of length k − 2, so build them from the middle outwards for every length between low\'s and high\'s; only the outermost pair may not be 00. Count the ones that are not below low and not above high. The work follows the number of symmetric numbers, not the size of the range.',
    watch: ['n', 'k', 'inner', 'out', 's', 'count'],
    listing: `function solve({ low, high }) {
  const pairs = [['0', '0'], ['1', '1'], ['6', '9'], ['8', '8'], ['9', '6']];
  let count = 0;
  let s = '';
  function grow(k, n) {
    if (k === 0) {
      return [''];
    }
    if (k === 1) {
      return ['0', '1', '8'];
    }
    const inner = grow(k - 2, n);
    const out = [];
    for (const [a, b] of pairs) {
      if (a === '0' && k === n) {
        continue;
      }
      for (const mid of inner) {
        out.push(a + mid + b);
      }
    }
    return out;
  }
  for (let n = low.length; n <= high.length; n++) {
    for (s of grow(n, n)) {
      if ((n > low.length || s >= low) && (n < high.length || s <= high)) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Lists the mirrored pairs that can sit at the two ends of a symmetric number.', 'Each pair survives a half-turn: the left digit turned becomes the right digit.', 'An array of [left, right] digit pairs.', 'Deriving them from a flip table at run time is the same data with more code.', 'A fixed table of building blocks.'),
      N(3, 'Starts count at 0.', 'No number has been built or counted yet.', 'A plain counter.', 'Summing list lengths per length works only when the whole length is inside the range.', 'Counting matches.'),
      N(4, 'Declares s, the symmetric number being checked against the range.', 'Declared up front so each step can show it.', 'It takes each built number in turn.', 'Declaring it in the loop header is the same.', 'Loop variables declared up front.'),
      N(5, 'Declares grow(k, n): every symmetric digit string of length k inside a number of length n.', 'A length-k answer is a pair around a length-(k − 2) answer, so the problem shrinks by 2 each call.', 'n is passed so the outermost call knows it is the outermost (k === n).', 'An iterative loop from the middle out builds the same lists.', 'Building answers from smaller answers of the same kind.'),
      N(6, 'Checks for length 0, the empty middle of an even-length number.', 'The recursion must stop somewhere; even lengths shrink to nothing.', 'A strict comparison k === 0.', 'Stopping at k = 2 would need the pairs repeated as a base case.', 'The empty base case of a recursion.'),
      N(7, 'Returns one empty middle.', 'Wrapping a pair around "" gives a two-digit number.', 'An array holding the empty string.', 'Returning [] would make every even length look empty.', 'The identity element for wrapping.'),
      N(9, 'Checks for length 1, the centre of an odd-length number.', 'A centre digit is turned in place, so it must turn into itself.', 'A strict comparison k === 1.', 'A separate function for odd lengths would duplicate the wrapping.', 'The second base case of a recursion.'),
      N(10, 'Returns the self-symmetric digits 0, 1 and 8.', '6 and 9 turn into each other, so neither can stand alone in the centre.', 'A fixed array; "0" is also the one-digit number 0.', 'Adding 6 or 9 here is a classic mistake.', 'A base case made of self-symmetric pieces.'),
      N(12, 'Builds every symmetric middle two digits shorter, inner.', 'Each one will be wrapped by each pair.', 'One recursive call, reused for every pair.', 'Calling grow once per pair would repeat the same work.', 'Solving the smaller instance first.'),
      N(13, 'Creates out, the strings of length k.', 'They are collected as pairs are wrapped around middles.', 'An empty array, filled below.', 'A Set is not needed: each pair and middle gives a different string.', 'Collecting one level of results.'),
      N(14, 'Takes each mirrored pair (a, b).', 'Every pair can wrap any middle.', 'The pair is unpacked into the left digit a and the right digit b.', 'Looping over middles first would also work; only the order changes.', 'Branching over the outer digits.'),
      N(15, 'Checks for the 00 pair on the outermost layer.', 'A number may not start with 0, but inner layers may hold zeros (1001 is fine).', 'a is "0" and this call builds the full length n.', 'Filtering leading zeros after building would waste work.', 'Pruning invalid choices before building them.'),
      N(16, 'Skips the 00 pair here.', 'It would give a number with a leading zero.', 'continue moves to the next pair.', 'An if block around the inner loop is the same logic.', 'Pruning inside a generator.'),
      N(18, 'Takes each shorter symmetric middle.', 'The pair wraps every one of them.', 'mid runs over inner.', 'Any order works because only the count matters.', 'Combining choices from two levels.'),
      N(19, 'Wraps the pair around the middle and keeps the result.', 'a + mid + b is symmetric: its ends match after a half-turn and so does its middle.', 'String concatenation pushed onto out.', 'Arrays of digits avoid string copies but need joins later.', 'Building a larger answer from a smaller one.'),
      N(22, 'Returns every symmetric string of length k.', 'The caller wraps them again, or they are the numbers of length n.', 'out holds them all.', 'Returning only a count would not let the caller compare with low and high.', 'Returning one level of a recursive build.'),
      N(24, 'Takes each number length n from low\'s length to high\'s length.', 'Numbers in the range have between low.length and high.length digits.', 'Lengths come straight from the input strings.', 'Building every length up to 15 and filtering would also work, more slowly.', 'Splitting a range by number length.'),
      N(25, 'Takes each symmetric number s of length n.', 'Only these can be counted; everything else is never built.', 'grow(n, n) builds them with no leading zero.', 'Generating and testing all n-digit numbers is the brute force.', 'Iterating over a generated candidate list.'),
      N(26, 'Checks that s is not below low and not above high.', 'Lengths strictly between low\'s and high\'s are always inside; the end lengths need a comparison.', 'Equal-length digit strings compare correctly as text, so s >= low and s <= high are safe there.', 'Converting to Number works here, but not for the original 15-digit inputs beyond safe precision in some languages.', 'Range checks on numbers held as strings.'),
      N(27, 'Counts s as one answer.', 'It is symmetric and inside the range.', 'count grows by one.', 'A list of the numbers would show which ones.', 'Counting matches.'),
      N(31, 'Returns the count.', 'Every length has been built and filtered.', 'count is returned as it stands.', 'Subtracting counts below low from counts up to high is another way.', 'The end of a counting search.'),
    ],
    complexity: { time: 'O(5^(d/2) · d)', space: 'O(5^(d/2) · d)', reason: 'd is the number of digits of high. About 5^(d/2) symmetric numbers exist per length (a pair choice for each layer), each a string of up to d digits; the lists of one length are held at once.' },
  },
  teaching: {
    statement: 'A number is strobogrammatic when it reads the same after turning it upside down (a half-turn): 0, 1 and 8 stay themselves, 6 and 9 swap, and the other digits do not survive. Given two numbers low and high as digit strings, count the strobogrammatic numbers x with low ≤ x ≤ high.',
    inputFormat: 'low and high: whole numbers written as digit strings with no leading zeros (except 0 itself), low ≤ high.',
    outputFormat: 'One whole number: how many strobogrammatic numbers lie in the range, ends included.',
    intuition: 'There are very few symmetric numbers compared with all numbers: each one is fixed by its outer half. So instead of testing every number in the range, build every symmetric number with the right number of digits and count the ones that land inside.',
    bruteForce: 'Test each number from low to high by comparing mirrored digit pairs: O((H − L + 1) · d) time, hopeless when the range spans 15-digit numbers.',
    optimal: 'For every length from low\'s to high\'s, build all symmetric numbers from the middle out (pair around a shorter symmetric middle, no 00 outside) and count those between low and high, comparing equal-length strings as text.',
    edgeCases: ['A one-number range such as low = high = 8 → 1; low = high = 7 → 0.', 'low = 0 → 0 itself counts, the only symmetric number allowed to start with 0.', 'A range with no symmetric number at all → 0.', 'low and high with different lengths → middle lengths count completely.'],
    mistakes: ['Allowing 6 or 9 in the centre of an odd-length number.', 'Forbidding 0 on inner layers too (losing 1001, 609 …).', 'Comparing strings of different lengths as text ("9" > "10").', 'Testing ordinary palindromes instead of the turned digits.'],
    hints: ['How many strobogrammatic numbers have 15 digits, compared with all 15-digit numbers?', 'Can you build every strobogrammatic number of a given length directly?'],
    interview: 'Clarify that both ends are included and that the inputs are strings (they can exceed 64-bit in variants). Mention range scanning as the baseline, then build-by-length; point out that only the end lengths need comparisons.',
  },
  examples: [
    { name: 'Across three lengths', raw: { low: '5', high: '120' }, why: 'Lengths 1, 2 and 3 all appear: 8 (one digit), 11, 69, 88, 96, then 101 and 111 — seven in all; even and odd lengths both run.' },
    { name: 'Single digits from 0', raw: { low: '0', high: '9' }, why: 'Includes 0, the only number allowed to start with 0: 0, 1 and 8 give 3.' },
    { name: 'Four-digit window', raw: { low: '6000', high: '6100' }, why: 'Only 6009 fits; inner layers may be 00 but the outer one may not.' },
    { name: 'Nothing in range', raw: { low: '300', high: '400' }, why: 'No three-digit number starting with 3 survives a half-turn, so the answer is 0.' },
    { name: 'Five digits', raw: { low: '68000', high: '68199' }, why: 'Two five-digit answers, 68089 and 68189, with centres 0 and 1.' },
  ],
  generate(rand) {
    const r = rand();
    const top = r < 0.3 ? 200 : r < 0.6 ? 2000 : r < 0.85 ? 20000 : MAX;
    const low = randInt(rand, 0, top);
    const high = Math.min(MAX, low + randInt(rand, 0, rand() < 0.3 ? 10 : GAP));
    return { low: S(low), high: S(high) };
  },
});
