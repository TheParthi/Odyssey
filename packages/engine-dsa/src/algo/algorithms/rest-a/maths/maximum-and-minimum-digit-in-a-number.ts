import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the smallest and the largest decimal digit of n, smallest first',
  'n',
  'A plain function is enough; the answer is two numbers in a small array.',
  'Digit questions: checksums, validating codes, or the first step of digit-rearranging problems.',
);

const digitsOf = (n: number): number[] => S(n).split('').map(Number);

export const maximumAndMinimumDigitInANumber = problem<In, number[]>({
  id: 'maximum-and-minimum-digit-in-a-number',
  title: 'Maximum and Minimum Digit in a Number',
  source: restCredit(970, 'Maximum and Minimum Digit in a Number', [tufPage('maximum-and-minimum-digit-in-a-number', 'Maximum and Minimum Digit in a Number')]),
  family: 'math',
  catalogueIds: ['t0970'],
  fields: [{ name: 'n', label: 'Number n', hint: 'A whole number from 0 to 999999999999999 (up to 15 digits).' }],
  limits: 'n from 0 to 999,999,999,999,999 (15 digits). The original allows up to 10^18; 15 digits keeps every value exact in a JavaScript number.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 0, 999999999999999);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const ds = digitsOf(n);
    return [Math.min(...ds), Math.max(...ds)];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const ds = digitsOf(input.n);
    const marks: Record<string, number> = {};
    if (typeof v['lo'] === 'number' && ds.includes(v['lo'])) marks['min'] = ds.indexOf(v['lo']);
    if (typeof v['hi'] === 'number' && ds.includes(v['hi'])) marks['max'] = ds.indexOf(v['hi']);
    const d = v['d'];
    const highlight = typeof d === 'number' ? ds.flatMap((x, k) => (x === d ? [k] : [])) : [];
    const x = v['x'];
    const left = typeof x === 'number' ? (x > 0 ? S(x).length : 0) : ds.length;
    const settled = ds.flatMap((_, k) => (k >= left ? [k] : []));
    return arrayViz(ds, { marks, highlight, settled });
  },
  brute: {
    name: 'Ask about every digit 0 to 9',
    idea: 'Write n as text and ask, for each digit 0, 1, …, 9 in turn, whether it appears. The first digit that appears is the smallest, the last one that appears is the largest. Ten scans of the text.',
    watch: ['text', 'd', 'lo', 'hi'],
    listing: `function solve({ n }) {
  const text = String(n);
  let lo = -1;
  let hi = -1;
  for (let d = 0; d <= 9; d++) {
    if (text.includes(String(d))) {
      if (lo === -1) {
        lo = d;
      }
      hi = d;
    }
  }
  return [lo, hi];
}`,
    notes: [
      header,
      N(2, 'Turns n into its decimal text, text.', 'As text, each digit is one character and can be searched for directly.', 'String(n) writes the number in base 10 with no leading zeros.', 'Peeling digits with % 10 avoids the text copy; the optimal approach does that.', 'Whenever the digits matter more than the value.'),
      N(3, 'Starts lo at -1, meaning "no digit found yet".', 'No real digit is negative, so -1 cannot be confused with an answer.', 'It is replaced by the first digit that turns up in the scan.', 'Starting at 10 and taking a minimum would also work.', 'A sentinel for "not set yet".'),
      N(4, 'Starts hi at -1 as well.', 'hi will end as the last digit, in increasing order, that appears.', 'Every digit found overwrites it, so the final value is the largest.', 'Scanning 9 down to 0 and stopping at the first hit is the mirror image.', 'A running "latest found" value.'),
      N(5, 'Tries each candidate digit d from 0 up to 9.', 'Going upward means the first hit is the minimum and the last hit is the maximum.', 'd takes the ten values 0, 1, …, 9.', 'Only ten candidates exist, so this loop never grows with n.', 'Counting over a small fixed alphabet.'),
      N(6, 'Checks whether digit d occurs anywhere in text.', 'Only digits that really appear can be the minimum or maximum.', 'includes scans the text for the one-character string of d.', 'A count array filled in one pass would answer all ten questions at once.', 'Membership tests over a short string.'),
      N(7, 'Checks whether this is the first digit found.', 'The first digit found while counting upward is the smallest.', 'lo is still -1 only until the first hit.', 'Math.min would work too but hides why the order matters.', 'Recording only the first match.'),
      N(8, 'Records d as the smallest digit.', 'Nothing smaller appeared, or it would have been found earlier.', 'A plain assignment, made at most once.', 'Breaking out here would lose the maximum, which needs the full scan.', 'Capturing the first hit of an ordered search.'),
      N(10, 'Records d as the largest digit so far.', 'Every later hit is larger, so the last one written is the maximum.', 'Overwrites hi on every digit that appears.', 'A second loop from 9 downward could stop early instead.', 'Keeping the latest of an increasing sequence.'),
      N(13, 'Returns the pair [smallest, largest].', 'All ten candidates were tried, so both answers are final.', 'An array literal with lo first, as the problem asks.', 'Returning an object { min, max } reads well but is not the asked shape.', 'Returning two results at once.'),
    ],
    complexity: { time: 'O(10·d)', space: 'O(d)', reason: 'Ten includes-scans over the d characters of the text, and the text itself takes d characters of memory.' },
  },
  optimal: {
    name: 'Peel digits off with % 10',
    idea: 'The last digit of x is x % 10, and Math.floor(x / 10) drops it. Start min and max at the last digit (so n = 0 works), then peel the rest one by one, updating both in one pass with no text.',
    watch: ['x', 'd', 'lo', 'hi'],
    listing: `function solve({ n }) {
  let x = n;
  let lo = x % 10;
  let hi = x % 10;
  x = Math.floor(x / 10);
  while (x > 0) {
    const d = x % 10;
    if (d < lo) {
      lo = d;
    }
    if (d > hi) {
      hi = d;
    }
    x = Math.floor(x / 10);
  }
  return [lo, hi];
}`,
    notes: [
      header,
      N(2, 'Copies n into x, the part not yet read.', 'x shrinks as digits are peeled off; n itself stays as given.', 'A plain copy of a number.', 'Changing n directly would also work but loses the original for display.', 'A working copy for a peeling loop.'),
      N(3, 'Starts lo at the last digit of n.', 'Every number has at least one digit, even 0, so this is a real starting value.', 'x % 10 is the remainder after dividing by ten: the units digit.', 'Starting lo at 10 would need a do-while to handle n = 0.', 'Seeding a minimum with the first element.'),
      N(4, 'Starts hi at the same last digit.', 'With one digit read, it is both the smallest and the largest so far.', 'The same x % 10 as the line above.', 'Starting at -1 also works once the loop reads every digit.', 'Seeding a maximum with the first element.'),
      N(5, 'Drops the digit just read from x.', 'That digit is already counted; the loop reads the remaining ones.', 'Integer division by ten: Math.floor(x / 10).', 'x = (x - x % 10) / 10 gives the same result.', 'Advancing a digit-peeling loop.'),
      N(6, 'Keeps going while x still has digits.', 'When x reaches 0 every digit has been read.', 'Each pass removes one digit, so it runs once per remaining digit.', 'Testing x !== 0 is the same for non-negative x.', 'The loop condition of digit peeling.'),
      N(7, 'Reads the current last digit of x into d.', 'This is the next digit to compare against lo and hi.', 'x % 10 again: the units digit of what is left.', 'Reading String(x) from the end would need the text.', 'Taking one digit per pass.'),
      N(8, 'Checks whether d is smaller than the smallest so far.', 'Only a smaller digit changes the minimum.', 'A strict comparison; equal digits change nothing.', 'lo = Math.min(lo, d) does the same in one line.', 'Updating a running minimum.'),
      N(9, 'Makes d the new smallest digit.', 'It beat every digit read before it.', 'A plain assignment.', 'Storing its position too would allow pointing at it.', 'Updating a running minimum.'),
      N(11, 'Checks whether d is larger than the largest so far.', 'Only a larger digit changes the maximum.', 'A second independent test: one digit may change neither, one or (never both) answers.', 'else if would be wrong only if lo and hi could start apart, which they do not here.', 'Updating a running maximum.'),
      N(12, 'Makes d the new largest digit.', 'It beat every digit read before it.', 'A plain assignment.', 'hi = Math.max(hi, d) is the one-line form.', 'Updating a running maximum.'),
      N(14, 'Drops the digit just compared.', 'Moves the loop to the next digit to the left.', 'Math.floor(x / 10) again.', 'Forgetting this line makes the loop run forever.', 'Advancing a digit-peeling loop.'),
      N(16, 'Returns [smallest, largest].', 'Every digit has been read, so both values are final.', 'An array literal, smallest first, as the problem asks.', 'Returning [hi, lo] is the classic order slip.', 'Returning two results at once.'),
    ],
    complexity: { time: 'O(d)', space: 'O(1)', reason: 'One pass per decimal digit (about 19 for the largest original input) and only four numbers are kept.' },
  },
  teaching: {
    statement: 'You are given a non-negative whole number n. Look at its decimal digits and report the smallest digit and the largest digit, in that order.',
    inputFormat: 'n: one non-negative whole number.',
    outputFormat: 'Two numbers in a list: the smallest digit, then the largest digit.',
    intuition: 'The units digit of any number is n % 10, and dividing by ten (rounding down) throws that digit away. Repeating the two steps visits every digit once, right to left, and a running minimum and maximum finish the job.',
    bruteForce: 'Write n as text and check each digit 0 to 9 for presence: the first present one is the minimum, the last is the maximum. Ten passes over the text.',
    optimal: 'Seed min and max with the units digit, then peel the remaining digits with % 10 and floor-division by 10, updating both in one pass: O(number of digits) time, O(1) memory.',
    edgeCases: ['n = 0 → its only digit is 0, so the answer is [0, 0]; a loop that only runs while n > 0 must still count it.', 'A single digit → the same digit twice.', 'All digits equal (like 7777) → both answers are that digit.', 'Zeros inside the number (like 506) → 0 is the minimum even though it is not at either end.'],
    mistakes: ['Starting with while (n > 0) and min = 10, which returns [10, -1] for n = 0.', 'Returning [max, min] instead of [min, max].', 'For the original 10^18 limit, using a 32-bit int; it needs a 64-bit integer (long), or reading n as text.'],
    hints: ['What does n % 10 give you, and what does Math.floor(n / 10) leave behind?', 'How can you make sure n = 0 still has one digit counted?'],
    interview: 'Ask about the order of the two results and about n = 0. Mention that the text approach and the % 10 approach are both linear in the number of digits; the arithmetic one avoids building a string.',
  },
  examples: [
    { name: 'Minimum and maximum both move', raw: { n: '3816' }, why: 'Reading right to left, 1 lowers the minimum and 8 raises the maximum; 3 changes neither.' },
    { name: 'Zero', raw: { n: '0' }, why: 'The one-digit edge case: the loop body never runs and the answer is [0, 0].' },
    { name: 'A zero in the middle', raw: { n: '50629' }, why: 'The 0 is neither the first nor the last digit but is still the minimum.' },
    { name: 'All digits the same', raw: { n: '4444' }, why: 'No comparison ever succeeds; both answers stay at 4.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, 15);
    let text = S(len === 1 ? randInt(rand, 0, 9) : randInt(rand, 1, 9));
    for (let k = 1; k < len; k++) text += S(randInt(rand, 0, 9));
    return { n: text };
  },
});
