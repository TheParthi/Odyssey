import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the base-2 form of a non-negative whole number n as a string of 0s and 1s',
  'n',
  'A plain function is enough: one number in, one string out.',
  'Showing how a number is stored in memory, building bit masks, or printing flags as bits.',
);

/** n's bit pattern and, once the walk starts, the part still to be written as bits. */
function binPic(v: Vars, input: In): Viz {
  const rows = [{ label: 'n', value: input.n }];
  const left = typeof v['left'] === 'number' ? v['left'] : typeof v['x'] === 'number' ? v['x'] : null;
  if (left !== null) rows.push({ label: 'still to convert', value: left });
  const width = Math.max(1, input.n.toString(2).length);
  return { kind: 'bits', width, rows, hot: rows.length > 1 ? 1 : null };
}

export const convertDecimalToBinaryNumber = problem<In, string>({
  id: 'convert-decimal-to-binary-number',
  title: 'Convert Decimal to Binary Number',
  source: restCredit(759, 'Convert Decimal to Binary Number', [
    page('TakeUForward practice page: "Convert Decimal to Binary Number"', 'https://takeuforward.org/practice/dsa/convert-decimal-to-binary-number'),
  ]),
  family: 'math',
  catalogueIds: ['t0759'],
  fields: [{ name: 'n', label: 'Number n', hint: 'A whole number from 0 to 1000000000.' }],
  limits: 'n from 0 to 10^9 — the original limits; at most 30 bits keep every trace short.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 0, 1000000000);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    return n.toString(2);
  },
  format: (o) => o,
  pic: binPic,
  brute: {
    name: 'Subtract powers of two, biggest first',
    idea: 'First climb to the largest power of two that is at most n. Then walk the powers back down to 1: when the power still fits into what is left, write 1 and subtract it, otherwise write 0. Two passes over the bit positions instead of one.',
    watch: ['place', 'left', 'out'],
    listing: `function solve({ n }) {
  let place = 1;
  while (place * 2 <= n) {
    place *= 2;
  }
  let left = n;
  let out = '';
  while (place >= 1) {
    if (left >= place) {
      left -= place;
      out += '1';
    } else {
      out += '0';
    }
    place = place / 2;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts place at 1, the value of the lowest bit.', 'The climb that follows needs a power of two to start from.', 'place will only ever hold powers of two: 1, 2, 4, 8 and so on.', 'Starting at 2^30 and skipping leading zeros would also work but needs that extra skip.', 'Finding the top place value before writing digits left to right.'),
      N(3, 'Keeps climbing while the next power of two still fits in n.', 'The first digit written must be the highest 1 bit, so no leading zeros appear.', 'It compares the doubled place with n before doubling.', 'Math.log2 would give the top power at once but brings floating-point rounding worries.', 'Locating the highest set bit by doubling.'),
      N(4, 'Doubles place to the next power of two.', 'The condition said that power still fits in n.', 'place *= 2 moves one bit position to the left.', 'A shift (place <<= 1) breaks above 2^30 because shifts work on 32-bit signed ints.', 'Stepping a place value up one position.'),
      N(6, 'Copies n into left, the part not yet written as bits.', 'The subtractions below change it, and n itself should stay as given.', 'A plain copy of a number.', 'Changing n directly works too but hides the original value from the trace.', 'Keeping a running remainder in positional conversion.'),
      N(7, 'Starts the answer as an empty string.', 'Bits are appended left to right, highest place first.', 'Each pass of the next loop adds exactly one character.', 'Collecting characters in an array and joining at the end is the same idea.', 'Building output from the most significant digit down.'),
      N(8, 'Walks the powers of two from the top one down to 1.', 'Each power is one bit position of the answer, in order.', 'The loop stops once place falls below 1 (it becomes 0.5).', 'A for loop counting the bit index down from the top would do the same.', 'Visiting every digit position of a number from high to low.'),
      N(9, 'Checks whether this power of two still fits in what is left.', 'If it fits, this bit must be 1: all lower powers together add up to less than it.', 'One comparison of left with place.', 'Integer division Math.floor(left / place) gives the same 0 or 1.', 'Greedy choice of a digit when each place can be used at most once.'),
      N(10, 'Takes this power of two out of left.', 'That part of n is now written down by the 1 bit.', 'left shrinks by place.', 'left % place gives the same new value in one step.', 'Removing the part a digit accounts for.'),
      N(11, 'Writes a 1 for this bit position.', 'The power of two was used, so the bit is set.', 'Appends the character 1 to out.', 'Pushing the number 1 into an array and joining later is equivalent.', 'Recording a set bit.'),
      N(13, 'Writes a 0 for this bit position.', 'The power of two is bigger than what is left, so the bit is clear.', 'Appends the character 0 to out.', 'Skipping zeros would give the wrong number of digits.', 'Recording a clear bit inside the number.'),
      N(15, 'Halves place to move to the next lower bit.', 'The next pass looks at the bit just to the right.', 'Division by 2; after 1 it becomes 0.5, which ends the loop.', 'place >>= 1 would end at 0 instead, with a different stop test.', 'Stepping a place value down one position.'),
      N(17, 'Returns the bits written, highest first.', 'Every position from the top 1 bit down to the 1s place has a digit.', 'For n = 0 the walk writes a single 0, which is the right answer.', 'Returning out.length would count bits instead.', 'The end of a positional conversion.'),
    ],
    complexity: { time: 'O(D)', space: 'O(D)', reason: 'D = number of bits of n (about log2 n). One pass climbs D places, a second pass writes D digits; the answer string holds D characters.' },
  },
  optimal: {
    name: 'Divide by 2 and read the remainders backwards',
    idea: 'n % 2 is the lowest bit, and halving n (dropping the remainder) shifts the next bit into the lowest place. Repeat until nothing is left, collecting remainders, then reverse them so the highest bit comes first.',
    watch: ['x', 'bits'],
    listing: `function solve({ n }) {
  if (n === 0) {
    return '0';
  }
  const bits = [];
  let x = n;
  while (x > 0) {
    bits.push(x % 2);
    x = Math.floor(x / 2);
  }
  bits.reverse();
  return bits.join('');
}`,
    notes: [
      header,
      N(2, 'Checks for n = 0.', 'The loop below never runs for 0, so it would return an empty string.', 'A single equality test before any work.', 'Seeding bits with a 0 when n is 0 is another way to cover it.', 'Guarding the one input a "while greater than zero" loop skips.'),
      N(3, 'Returns "0" for n = 0.', 'Zero is written with one digit, not with none.', 'Returns the one-character string at once.', 'Returning an empty string would print nothing for 0.', 'An early exit for a special value.'),
      N(5, 'Makes an empty list for the bits.', 'Remainders arrive lowest bit first, so they are stored and reversed later.', 'Each pass pushes one 0 or 1.', 'Prepending to a string (s = r + s) avoids the reverse but copies the string every time.', 'Collecting digits that come out in reverse order.'),
      N(6, 'Copies n into x, the part still to convert.', 'x is halved each pass while n stays as given.', 'A plain copy of a number.', 'Reusing n works but loses the original value.', 'Keeping a shrinking working copy of the input.'),
      N(7, 'Repeats while some part of n is still unconverted.', 'Once x is 0, every 1 bit of n has been read.', 'x halves every pass, so the loop runs D times, D = number of bits.', 'A for loop over 31 fixed positions would also print leading zeros.', 'The loop of base conversion by repeated division.'),
      N(8, 'Saves the lowest bit of x.', 'x % 2 is 1 exactly when x is odd, which is its lowest bit.', 'Pushes 0 or 1 onto the end of bits.', 'x & 1 gives the same bit but only for values that fit in 32 bits.', 'Reading the last digit of a number in some base.'),
      N(9, 'Halves x, dropping its lowest bit.', 'The next bit moves down into the lowest place for the next pass.', 'Math.floor(x / 2) is integer division by 2.', 'x >> 1 does the same for 32-bit values; Math.floor is safe for any size here.', 'Removing the last digit of a number in some base.'),
      N(11, 'Reverses the list so the highest bit comes first.', 'The bits were collected lowest first, but numbers are written highest first.', 'reverse turns the array around in place.', 'Reading the array from the end while joining does the same without changing it.', 'Fixing the order after collecting digits from the right.'),
      N(12, 'Joins the bits into one string and returns it.', 'The answer is a string such as "1011".', "join('') glues the digits with nothing between them.", "join() with no argument would put commas between them.", 'Turning a digit list into its written form.'),
    ],
    complexity: { time: 'O(D)', space: 'O(D)', reason: 'D = number of bits of n, about log2 n: one pass per bit, and the bits list and the answer each hold D characters.' },
  },
  teaching: {
    statement: 'Given a whole number n that is zero or more, write it in base 2 (binary) and return the digits as a string, with no leading zeros. Zero is written as "0".',
    inputFormat: 'n: one whole number from 0 to 1,000,000,000.',
    outputFormat: 'A string of 0s and 1s, highest bit first, for example "1101" for thirteen.',
    intuition: 'In base 2 each place is worth a power of two and holds 0 or 1. The last bit tells whether the number is odd, and halving the number shifts the next bit into that last place. Reading those last bits one by one spells the number backwards.',
    bruteForce: 'Find the largest power of two not above n, then walk the powers down, writing 1 and subtracting when the power fits and 0 when it does not: two passes, O(D) time.',
    optimal: 'Repeatedly take n % 2 and halve n; the remainders are the bits from lowest to highest, so reverse them at the end: one pass, O(D) time and O(D) space for the answer.',
    edgeCases: ['n = 0 → "0", a single digit, not an empty string.', 'n = 1 → "1".', 'A power of two such as 256 → a 1 followed only by 0s.', 'n = 10^9 needs 30 bits.'],
    mistakes: ['Returning an empty string for 0 because the division loop never runs.', 'Forgetting to reverse the remainders, which prints the bits backwards.', 'Using shifts (>>, <<) on values that might pass 2^31, where they wrap around in JavaScript.'],
    hints: ['Which bit of a number tells you whether it is odd?', 'What happens to the bits of a number when you halve it and drop the remainder?'],
    interview: 'Clarify what to return for 0 and whether negatives can occur. The repeated-division answer is expected; mention that the same loop with base b converts to any base, and that the built-in toString(2) exists but is not what is being tested.',
  },
  examples: [
    { name: 'Odd number with mixed bits', raw: { n: '37' }, why: '37 = 32 + 4 + 1, so it gives 100101: both 1 and 0 bits, and an odd last bit.' },
    { name: 'Zero', raw: { n: '0' }, why: 'The special case: the answer is the single digit 0, which the division loop alone would miss.' },
    { name: 'A power of two', raw: { n: '256' }, why: 'One 1 bit followed by eight 0 bits.' },
    { name: 'One', raw: { n: '1' }, why: 'The smallest non-zero input: the climb to the top power never runs.' },
    { name: 'Largest allowed n', raw: { n: '1000000000' }, why: 'Ten to the ninth needs all 30 bits, the longest trace.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.3 ? randInt(rand, 0, 16) : r < 0.7 ? randInt(rand, 0, 5000) : randInt(rand, 0, 1000000000);
    return { n: S(n) };
  },
});
