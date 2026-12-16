import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const TITLE = 'Reverse Number - III';
const BIG = 1_000_000_000;

const header = solveNote(
  'returns the number whose digits are the digits of n in the opposite order, worked out by a recursive helper',
  'n',
  'The recursion lives in a helper so solve stays a plain entry point that starts it once.',
  'Recursion practice on digits: reversing, summing or checking a number one digit per call.',
);

const digitsOf = (x: number): number[] => S(x).split('').map(Number);

export const reverseNumberIii = problem<In, number>({
  id: 'reverse-number-iii',
  title: TITLE,
  source: restCredit(1423, TITLE, [tufPage('reverse-number-iii', TITLE)]),
  family: 'recursion',
  catalogueIds: ['t1423'],
  fields: [{ name: 'n', label: 'Number n', hint: `A whole number from 0 to ${S(BIG)}.` }],
  limits: 'n from 0 to 1,000,000,000 (the full original range; at most ten digits, so every call stays visible).',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 0, BIG);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    return Number(S(n).split('').reverse().join(''));
  },
  format: (o) => S(o),
  pic(v, input) {
    const ds = digitsOf(input.n);
    const m = typeof v['m'] === 'number' ? v['m'] : null;
    const len = m === null ? ds.length : m === 0 ? 0 : S(m).length;
    const live = m !== null && m > 0;
    return arrayViz(ds, { marks: live ? { m: len - 1 } : {}, highlight: live ? [len - 1] : [], settled: ds.map((_, k): number => k).filter((k) => k >= len) });
  },
  brute: {
    name: 'Place the last digit by its power of ten',
    idea: 'rev(m) takes the last digit of m and puts it in the highest place: it multiplies that digit by 10 to the power (number of digits of m minus 1) and adds the reverse of m without its last digit. Counting the digits again in every call costs d steps per call, so d calls cost about d² steps.',
    watch: ['m', 'c', 'last', 'size', 'rest'],
    listing: `function solve({ n }) {
  function countDigits(m) {
    let c = 0;
    while (m > 0) {
      m = Math.floor(m / 10);
      c++;
    }
    return c;
  }
  function rev(m) {
    if (m < 10) {
      return m;
    }
    const last = m % 10;
    const size = countDigits(m);
    const rest = rev(Math.floor(m / 10));
    return last * 10 ** (size - 1) + rest;
  }
  return rev(n);
}`,
    notes: [
      header,
      N(2, 'Enters countDigits(m), which says how many digits m has.', 'rev needs the digit count to know which place value the last digit moves to.', 'm is a private copy of the number, so dividing it here does not disturb rev.', 'S(m).length would count digits through text instead of arithmetic.', 'Whenever a place value depends on the length of a number.'),
      N(3, 'Starts the digit counter c at zero.', 'No digit has been removed yet, so none has been counted.', 'A let that grows by one per division below.', 'Starting at 1 would miscount, because the loop counts every digit itself.', 'The usual start of any counting loop.'),
      N(4, 'Keeps going while m still has digits.', 'Each pass removes exactly one digit, so the passes equal the digit count.', 'm > 0 turns false right after the leading digit has been divided away.', 'A for loop over the digits of a string would hide the arithmetic.', 'Peeling digits off a number from the right.'),
      N(5, 'Drops the last digit of m.', 'Integer division by 10 shifts every digit one place right.', 'Math.floor removes the fraction that plain division by 10 leaves.', 'Math.trunc gives the same result for the non-negative m used here.', 'Removing the units digit of a whole number.'),
      N(6, 'Counts the digit just removed.', 'One digit disappeared in the line before, so the count rises by one.', 'The ++ operator adds one to c in place.', 'c += 1 says the same thing written out in full.', 'Tallying one event per loop pass.'),
      N(8, 'Returns how many digits m had.', 'm is now 0, so every digit has been counted exactly once.', 'The counter c is handed back to rev, which waits for it.', 'Math.floor(Math.log10(m)) + 1 is a formula, but it misbehaves at 0.', 'Ending a counting helper with its total.'),
      N(10, 'Enters rev(m), which returns the digits of m reversed.', 'Each call handles the last digit and passes the rest to a smaller call.', 'm is this call\'s own number; every call keeps its own frame.', 'An accumulator parameter avoids the digit counting; the optimal version uses one.', 'Recursion that combines its own piece with a sub-answer.'),
      N(11, 'Checks for the base case: m has only one digit.', 'A single digit reads the same backwards, so no further call is needed.', 'Every m below 10, including 0, is one digit long.', 'Stopping at m === 0 also works but needs the power of ten handled differently.', 'The stopping point of a digit recursion.'),
      N(12, 'Returns the single digit unchanged.', 'Reversing one digit leaves it as it is.', 'This value travels back to the waiting call, which adds its own digit.', 'Returning 0 here and adding the digit above would need one more call.', 'The base-case value of a recursion.'),
      N(14, 'Takes the last digit of m as last.', 'This digit becomes the first digit of the reversed number.', 'm % 10 is the remainder after dividing by 10: the units digit.', 'Reading the last character of S(m) works too but mixes text in.', 'Picking off the units digit.'),
      N(15, 'Counts the digits of m as size.', 'The last digit must move to the highest place, which is 10 to the power size - 1.', 'The helper divides a copy of m until nothing is left: size steps.', 'Passing size down from the caller as size - 1 would avoid this recount.', 'Finding the place value a digit moves to.'),
      N(16, 'Reverses m without its last digit and keeps it as rest.', 'The leading part is the same problem, one digit shorter.', 'This call waits here until the deeper calls have all returned.', 'Building the answer on the way down needs an accumulator instead.', 'The recursive call on a smaller input.'),
      N(17, 'Puts last in the top place and adds the reversed rest.', 'last is the new leading digit; rest fills the places below it.', '10 ** (size - 1) is the place value; a 0 there just adds nothing.', 'Joining text and converting back with Number gives the same answer.', 'Assembling a number from a digit and a place value.'),
      N(19, 'Starts the recursion on n and returns its answer.', 'rev(n) is the whole reversed number.', 'The first call; the deepest call is the one on the leading digit.', 'A loop with a running total needs no recursion, but the task asks for it.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(d^2)', space: 'O(d)', reason: 'n has d digits, so there are d calls and each one recounts up to d digits; the stack holds at most d frames.' },
  },
  optimal: {
    name: 'Carry the reversed part down as an accumulator',
    idea: 'rev(m, acc) holds the digits still to move (m) and the reversed number built so far (acc). Each call shifts acc one place left, drops the last digit of m into the free units place, and recurses on m without that digit. When m reaches 0, acc is the answer. One constant-time call per digit.',
    watch: ['m', 'acc'],
    listing: `function solve({ n }) {
  function rev(m, acc) {
    if (m === 0) {
      return acc;
    }
    return rev(Math.floor(m / 10), acc * 10 + (m % 10));
  }
  return rev(n, 0);
}`,
    notes: [
      header,
      N(2, 'Enters rev(m, acc): m holds the digits still to move, acc the reversed part.', 'Carrying the partial answer down means no work is left once a call returns.', 'Both are this call\'s own values; nothing is shared between calls.', 'A shared outer variable would also work but hides the state in the closure.', 'Tail recursion with an accumulator.'),
      N(3, 'Checks for the base case: no digits left in m.', 'When m is 0 every digit has already been moved into acc.', 'For n = 0 this is true on the very first call.', 'Testing m < 10 would need one more digit handled in the base case.', 'The stopping point of a digit recursion.'),
      N(4, 'Returns the finished reversed number acc.', 'All digits have moved, so acc is the answer for every call above.', 'Each waiting call just passes this value up unchanged.', 'Returning acc from a loop would be the iterative twin of this line.', 'Ending an accumulator recursion.'),
      N(6, 'Moves the last digit of m into acc and recurses on the rest.', 'One digit per call, so each call brings m closer to 0.', 'acc * 10 frees the units place and m % 10 fills it; Math.floor drops that digit from m.', 'A while loop doing the same two updates avoids the call stack.', 'The recursive step of an accumulator recursion.'),
      N(8, 'Starts the recursion with all of n to move and nothing built yet.', 'acc = 0 is the reverse of an empty set of digits.', 'The answer comes straight back from the deepest call.', 'A default parameter acc = 0 would let the caller omit it.', 'The entry call that seeds an accumulator.'),
    ],
    complexity: { time: 'O(d)', space: 'O(d)', reason: 'One constant-time call per digit of n; the call stack holds d + 1 frames at its deepest.' },
  },
  teaching: {
    statement: 'You are given a whole number n that is zero or more. Using recursion, return the number formed by writing the digits of n in the opposite order. Zeros that end up in front disappear, so a number ending in zeros gets shorter.',
    inputFormat: 'n: one whole number from 0 to 1,000,000,000.',
    outputFormat: 'One whole number: the digits of n reversed, without leading zeros.',
    intuition: 'The last digit of n must become the first digit of the answer. Peel it off with % 10, drop it with integer division by 10, and the rest is the same problem on a shorter number. Carrying the reversed part along as an extra parameter means each call does constant work.',
    bruteForce: 'rev(m) = (last digit) × 10^(digits of m − 1) + rev(m without its last digit), recounting the digits in every call: O(d²) for d digits.',
    optimal: 'rev(m, acc): if m is 0 return acc, else call rev(m / 10 rounded down, acc × 10 + m % 10). O(d) time, O(d) stack.',
    edgeCases: ['n = 0 → 0: the base case is hit at once.', 'n = 1,000,000,000 → 1: all nine trailing zeros vanish in front.', 'A single digit such as 7 → 7.', 'A palindrome such as 12321 reverses to itself.'],
    mistakes: ['Forgetting the base case, so the calls never stop.', 'Using plain m / 10 without rounding down, which leaves fractions and never reaches 0.', 'Joining digits as text and returning a string such as "001" instead of the number 1.'],
    hints: ['Which digit of n is easy to take off, and which arithmetic takes it?', 'If you already had the reversed part of the digits you moved so far, how would one more digit join it?'],
    interview: 'State the base case (m is 0) and the step (shift the accumulator, add m % 10, recurse on m / 10). Mention that it is a tail call, that the stack depth is the digit count, and that trailing zeros of n disappear. If asked about negative numbers or 32-bit overflow, reverse the absolute value and check the range before returning.',
  },
  examples: [
    { name: 'Three different digits', raw: { n: '738' }, why: 'Every call moves one digit, so 738 becomes 837 after three calls.' },
    { name: 'Zero', raw: { n: '0' }, why: 'The smallest input: both versions stop in their first call.' },
    { name: 'Trailing zeros', raw: { n: '5600' }, why: 'The two zeros move to the front and vanish, giving 65.' },
    { name: 'Largest n', raw: { n: '1000000000' }, why: 'The top of the range: ten digits, and the answer is just 1.' },
  ],
  generate(rand) {
    const d = randInt(rand, 1, rand() < 0.7 ? 5 : 9);
    let n = randInt(rand, 0, 9);
    for (let k = 1; k < d; k++) n = n * 10 + (rand() < 0.25 ? 0 : randInt(rand, 0, 9));
    if (rand() < 0.05) n = BIG;
    return { n: S(n) };
  },
});
