import { textViz } from '../../basics/kit.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly lo: number;
  readonly hi: number;
}

const header = solveNote(
  'returns every palindrome number from lo to hi, smallest first',
  'lo and hi',
  'A plain function returning an array; nothing needs a class.',
  'Generating numbers with a digit pattern: palindromes, repeated-digit codes, mirrored IDs.',
);

const MAX = 100_000;
const WIDTH = 200;

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const rows = [{ label: 'range', text: `${S(input.lo)} to ${S(input.hi)}` }];
  for (const name of ['x', 'len', 'h', 's', 'back', 'p']) {
    const val = v[name];
    if (typeof val === 'number' || typeof val === 'string') rows.push({ label: name, text: S(val) });
  }
  const out = Array.isArray(v['out']) ? (v['out'] as unknown[]) : [];
  rows.push({ label: 'found', text: out.length === 0 ? 'none yet' : `${S(out.length)}, last ${S(out[out.length - 1])}` });
  return textViz(rows, 'the number being built or checked and the palindromes found so far');
}

export const findAllPalindromeNumbersInAGivenRange = problem<In, number[]>({
  id: 'find-all-palindrome-numbers-in-a-given-range',
  title: 'Find All Palindrome Numbers in a Given Range',
  source: restCredit(812, 'Find All Palindrome Numbers in a Given Range', [
    page('TakeUForward practice page: "Find All Palindrome Numbers in a Given Range"', 'https://takeuforward.org/practice/dsa/find-all-palindrome-numbers-in-a-given-range'),
  ]),
  family: 'math',
  catalogueIds: ['t0812'],
  fields: [
    { name: 'lo', label: 'min', hint: 'A whole number from 1 to 100000, for example 840.' },
    { name: 'hi', label: 'max', hint: 'A whole number from min to 100000, at most 200 above min.' },
  ],
  limits: '1 ≤ min ≤ max ≤ 10⁵ and max − min ≤ 200. (The original allows any range up to 10⁵; 200 keeps the check-every-number trace readable.)',
  parse(raw): Parsed<In> {
    const lo = intValue(raw['lo'], 'lo', 1, MAX);
    if (!lo.ok) return lo;
    const hi = intValue(raw['hi'], 'hi', 1, MAX);
    if (!hi.ok) return hi;
    if (hi.input < lo.input) return err('hi', `max (${S(hi.input)}) must not be below min (${S(lo.input)}).`);
    if (hi.input - lo.input > WIDTH) return err('hi', `The range ${S(lo.input)} to ${S(hi.input)} is wider than ${S(WIDTH)} numbers; narrow it so the trace stays readable.`);
    return { ok: true, input: { lo: lo.input, hi: hi.input } };
  },
  oracle({ lo, hi }) {
    const found: number[] = [];
    for (let x = lo; x <= hi; x++) {
      let rev = 0;
      for (let t = x; t > 0; t = Math.floor(t / 10)) rev = rev * 10 + (t % 10);
      if (rev === x) found.push(x);
    }
    return found;
  },
  format: (o) => (o.length === 0 ? '[] (no palindromes in the range)' : `[${o.join(', ')}]`),
  pic,
  brute: {
    name: 'Check every number in the range',
    idea: 'Walk x from min to max. Write x as text, reverse the text, and keep x when the two read the same. Every number is looked at, palindrome or not.',
    watch: ['x', 's', 'back', 'out'],
    listing: `function solve({ lo, hi }) {
  const out = [];
  let s = '';
  let back = '';
  for (let x = lo; x <= hi; x++) {
    s = String(x);
    back = s.split('').reverse().join('');
    if (s === back) out.push(x);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates the empty list of palindromes.', 'Matches are added as they are found, already in increasing order.', 'A plain array; push keeps insertion order.', 'Counting first and filling a fixed array later needs two passes.', 'Collecting the items that pass a test.'),
      N(3, 'Prepares the text form of the current number.', 'Declared once outside the loop so each pass only reassigns it.', 'An empty string until the first number is written.', 'A const inside the loop would work but is re-created every pass.', 'Reusing scratch variables across loop passes.'),
      N(4, 'Prepares the reversed text.', 'Each pass compares the number with this reversed copy.', 'An empty string until the first reversal.', 'Reversing arithmetically with % 10 avoids strings but is the same idea.', 'Holding the mirrored form of a value.'),
      N(5, 'Walks x over every number from lo to hi.', 'Both ends are included, and every number must be tested.', 'Counting upward gives the required increasing order for free.', 'Generating only palindromes skips the non-matches (the optimal approach).', 'Scanning a closed range.'),
      N(6, 'Writes x as decimal text.', 'Palindromes are about digits, and text gives the digits in order.', 'String never adds leading zeros, so 10 becomes "10".', 'Extracting digits with % 10 gives them backwards, which also works.', 'Turning a number into its digits.'),
      N(7, 'Reverses the digits of x.', 'A palindrome reads the same after reversing.', 'split makes a character array, reverse flips it, join glues it back.', 'Comparing s[i] with s[len − 1 − i] avoids building the copy.', 'Mirroring strings and numbers.'),
      N(8, 'Keeps x if its text equals the reversed text.', 'Equal text both ways is the definition of a palindrome.', 'Single digits always match themselves, so 1 to 9 are kept.', 'Comparing numbers Number(back) === x is the same test.', 'Filtering by a property.'),
      N(10, 'Returns the palindromes found.', 'Every number in the range has been tested.', 'They are in increasing order because x only grew.', 'Sorting would be needed only if the scan were out of order.', 'Returning a filtered list.'),
    ],
    complexity: { time: 'O((hi − lo + 1) · d)', space: 'O(d)', reason: 'Each of the hi − lo + 1 numbers is written out and reversed, d digits each (d ≤ 6); the output list is not counted.' },
  },
  optimal: {
    name: 'Build palindromes from their first half',
    idea: 'A palindrome is fixed by its first half: 123 gives 12321 for length 5 and 123321 for length 6. For each length, start from the first half of min, mirror it, and count the half upward until the palindrome passes max. Only candidate palindromes are visited.',
    watch: ['shortest', 'longest', 'len', 'half', 'h', 's', 'p', 'out'],
    listing: `function solve({ lo, hi }) {
  const out = [];
  const shortest = String(lo).length;
  const longest = String(hi).length;
  for (let len = shortest; len <= longest; len++) {
    const half = Math.ceil(len / 2);
    let h = len === shortest ? Number(String(lo).slice(0, half)) : 10 ** (half - 1);
    while (h < 10 ** half) {
      const s = String(h);
      const p = Number(s + s.slice(0, len - half).split('').reverse().join(''));
      if (p > hi) break;
      if (p >= lo) out.push(p);
      h++;
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates the empty list of palindromes.', 'Built palindromes are added in increasing order.', 'A plain array, filled by push.', 'A Set would add nothing: each palindrome is built once.', 'Collecting generated items.'),
      N(3, 'Counts the digits of lo.', 'No palindrome in the range is shorter than lo.', 'The length of its decimal text.', 'Math.floor(Math.log10(lo)) + 1 gives the same with rounding risk.', 'Finding the digit length of a number.'),
      N(4, 'Counts the digits of hi.', 'No palindrome in the range is longer than hi.', 'The length of its decimal text.', 'Looping lengths 1 to 6 always would build many useless candidates.', 'Bounding a search by digit length.'),
      N(5, 'Tries each digit length from shortest to longest.', 'Shorter palindromes are smaller, so this keeps the output sorted.', 'len is the number of digits of the palindromes built in this pass.', 'Sorting at the end would also work but costs extra.', 'Generating by size class.'),
      N(6, 'Works out how many digits the first half has.', 'The first ceil(len / 2) digits decide the whole palindrome.', 'For odd len the middle digit belongs to the half.', 'Treating odd and even lengths with two separate loops is longer.', 'Splitting a mirrored pattern into its free part.'),
      N(7, 'Chooses the first half to start from.', 'For the shortest length, smaller halves give palindromes below lo; later lengths start at the smallest half with no leading zero.', 'The ternary picks the first digits of lo, or 10^(half − 1).', 'Starting from 10^(half − 1) always is correct but wastes steps.', 'Starting a search near its lower bound.'),
      N(8, 'Keeps going while the half still has half digits.', 'Past 10^half − 1 the half would gain a digit, which belongs to the next length.', 'The condition reads h only.', 'A for loop over h is the same.', 'Enumerating fixed-width numbers.'),
      N(9, 'Writes the half as text.', 'Its digits are copied and mirrored.', 'String of a number with no leading zeros.', 'Digit arithmetic would work too.', 'Turning a number into digits.'),
      N(10, 'Builds the palindrome from the half.', 'The second half is the first half reversed, without the middle digit when len is odd.', 's.slice(0, len − half) drops that middle digit before reversing.', 'Reversing all of s would double the middle digit for odd lengths.', 'Mirroring a prefix into a full pattern.'),
      N(11, 'Stops this length once the palindrome passes hi.', 'Larger halves only give larger palindromes, so none can fit.', 'break leaves the while loop.', 'Checking every remaining half would waste steps.', 'Cutting a sorted search short.'),
      N(12, 'Keeps the palindrome if it is not below lo.', 'The starting half of lo can give a palindrome a little below lo.', 'Push only when p is in range.', 'Starting from a carefully rounded half avoids the check but is trickier.', 'Filtering the edge of a generated range.'),
      N(13, 'Moves to the next first half.', 'The next half gives the next larger palindrome of this length.', 'Adds 1 to h with the ++ operator.', 'Jumping by more would skip palindromes.', 'Advancing a generator.'),
      N(16, 'Returns the palindromes found.', 'Every length and every useful half has been tried.', 'Already in increasing order.', 'No sort is needed.', 'Returning a generated list.'),
    ],
    complexity: { time: 'O((P + L) · d)', space: 'O(d)', reason: 'Only P palindromes in range plus about one extra half per length L are built, d digits each, instead of every number; output not counted.' },
  },
  teaching: {
    statement: 'Given two whole numbers min and max, list every number from min to max (both included) that reads the same forwards and backwards, in increasing order. Single-digit numbers count as palindromes.',
    inputFormat: 'min and max: whole numbers with 1 ≤ min ≤ max ≤ 10⁵ and max − min ≤ 200 here.',
    outputFormat: 'The palindromes in increasing order, written as a bracketed list; an empty list when there are none.',
    intuition: 'A palindrome is decided by its first half. Instead of testing every number, build palindromes from halves and keep those inside the range.',
    bruteForce: 'For each x from min to max, compare its digits with their reverse. O((max − min + 1) · d).',
    optimal: 'For each length, mirror first halves starting near min and stop once past max. Only about one built number per palindrome found: O((P + L) · d).',
    edgeCases: ['A range with no palindromes, such as 12 to 21: the list is empty.', 'A range crossing a digit length, such as 95 to 105: 99 then 101.', 'Single digits like 1 to 9 are all palindromes.'],
    mistakes: ['Reversing the whole first half for odd lengths, which doubles the middle digit (123 → 123321 instead of 12321).', 'Excluding max or min from the range.', 'Treating numbers ending in 0 such as 10 as palindromes "010".'],
    hints: ['How many digits of a 5-digit palindrome can you choose freely?', 'Do palindromes of one length come in the same order as their first halves?'],
    interview: 'Start with the check-every-number scan, then point out that palindromes are rare (about 1,000 below 10⁵) and can be generated from halves. Mention keeping the output sorted by length first, then half.',
  },
  examples: [
    { name: 'Three digits', raw: { lo: '840', hi: '905' }, why: 'Halves 84 to 90 give 848, 858, …, 898 and 909, which is past max; brute tests 66 numbers to find 6.' },
    { name: 'Crossing a length', raw: { lo: '95', hi: '105' }, why: '99 is the last 2-digit palindrome and 101 the first 3-digit one; the length loop runs twice.' },
    { name: 'None', raw: { lo: '12', hi: '21' }, why: 'The empty case: 11 is just below and 22 just above, so the list is empty.' },
    { name: 'Single digits', raw: { lo: '3', hi: '14' }, why: 'Every single digit 3 to 9 counts, then 11.' },
    { name: 'Five digits', raw: { lo: '43170', hi: '43370' }, why: 'Starting half 431 builds 43134, below min and skipped; 43234 and 43334 fit, and 43434 stops the search.' },
  ],
  generate(rand) {
    const r = rand();
    const lo = r < 0.3 ? randInt(rand, 1, 30) : r < 0.6 ? randInt(rand, 1, 1200) : randInt(rand, 1, MAX);
    const hi = Math.min(MAX, lo + randInt(rand, 0, rand() < 0.5 ? 15 : 90));
    return { lo: S(lo), hi: S(hi) };
  },
});
