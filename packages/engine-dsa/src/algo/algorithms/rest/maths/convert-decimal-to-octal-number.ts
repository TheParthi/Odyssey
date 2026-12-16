import { textViz } from '../../basics/kit.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the base-8 form of a non-negative whole number n as a string of digits 0 to 7',
  'n',
  'A plain function is enough: one number in, one string out.',
  'Writing Unix file permissions (such as 755) and other values grouped in threes of bits.',
);

/** n, the part still to convert, and the octal digits written so far. */
function octPic(v: Vars, input: In): Viz {
  const rows = [{ label: 'n (decimal)', text: S(input.n) }];
  const left = typeof v['left'] === 'number' ? v['left'] : typeof v['x'] === 'number' ? v['x'] : null;
  if (left !== null) rows.push({ label: 'still to convert', text: S(left) });
  if (typeof v['out'] === 'string' && v['out'] !== '') rows.push({ label: 'octal so far', text: v['out'] });
  if (Array.isArray(v['digits']) && v['digits'].length > 0) rows.push({ label: 'digits, lowest first', text: (v['digits'] as number[]).join('') });
  return textViz(rows, 'the number and its octal digits');
}

export const convertDecimalToOctalNumber = problem<In, string>({
  id: 'convert-decimal-to-octal-number',
  title: 'Convert Decimal to Octal Number',
  source: restCredit(770, 'Convert Decimal to Octal Number', [
    page('TakeUForward practice page: "Convert Decimal to Octal Number"', 'https://takeuforward.org/practice/dsa/convert-decimal-to-octal-number'),
  ]),
  family: 'math',
  catalogueIds: ['t0770'],
  fields: [{ name: 'n', label: 'Number n', hint: 'A whole number from 0 to 1000000000.' }],
  limits: 'n from 0 to 10^9 — the original limits; at most 10 octal digits keep every trace short.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 0, 1000000000);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    return n.toString(8);
  },
  format: (o) => o,
  pic: octPic,
  brute: {
    name: 'Subtract powers of 8, biggest first',
    idea: 'Climb to the largest power of 8 that is at most n. Then for each power from there down to 1, subtract it as many times as it fits; the count (0 to 7) is that digit. Up to seven subtractions per digit instead of one division.',
    watch: ['place', 'left', 'd', 'out'],
    listing: `function solve({ n }) {
  let place = 1;
  while (place * 8 <= n) {
    place *= 8;
  }
  let left = n;
  let out = '';
  let d = 0;
  while (place >= 1) {
    d = 0;
    while (left >= place) {
      left -= place;
      d++;
    }
    out += d;
    place = place / 8;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts place at 1, the value of the lowest octal digit.', 'The climb that follows needs a power of 8 to start from.', 'place will only hold powers of 8: 1, 8, 64, 512 and so on.', 'Starting at 8^9 and skipping leading zeros would also work.', 'Finding the top place value before writing digits left to right.'),
      N(3, 'Keeps climbing while the next power of 8 still fits in n.', 'The first digit written must not be a leading zero.', 'Compares eight times place with n before multiplying.', 'Math.log(n) / Math.log(8) would jump there at once but can round wrongly.', 'Locating the highest non-zero digit position.'),
      N(4, 'Multiplies place by 8 to reach the next digit position.', 'The condition said that power still fits in n.', 'place *= 8 moves one octal position to the left.', 'Keeping an exponent and computing 8 ** e each time does the same with more work.', 'Stepping a place value up one position.'),
      N(6, 'Copies n into left, the part not yet written as digits.', 'The subtractions change it, and n itself should stay as given.', 'A plain copy of a number.', 'Changing n directly works but hides the original in the trace.', 'Keeping a running remainder in positional conversion.'),
      N(7, 'Starts the answer as an empty string.', 'Digits are appended left to right, highest place first.', 'Each pass of the outer loop adds one digit.', 'An array of digits joined at the end is the same idea.', 'Building output from the most significant digit down.'),
      N(8, 'Declares d, the digit being counted.', 'Declaring it once before the loop keeps it visible in every step.', 'Starts at 0; each digit pass resets it.', 'Declaring it inside the loop would hide it between passes.', 'A counter reused across loop passes.'),
      N(9, 'Walks the powers of 8 from the top one down to 1.', 'Each power is one digit position of the answer, in order.', 'The loop stops once place falls below 1 (it becomes 0.125).', 'A for loop over the digit index counting down would do the same.', 'Visiting every digit position from high to low.'),
      N(10, 'Resets the digit count for this position.', 'Each position counts its own subtractions from zero.', 'd = 0 at the start of every pass.', 'Forgetting the reset would carry counts across positions.', 'Starting a fresh tally per position.'),
      N(11, 'Keeps subtracting while this power of 8 still fits.', 'How many times it fits is exactly this octal digit.', 'Runs at most 7 times, because the higher places took the rest.', 'Math.floor(left / place) gives the count in one step; that is the division the optimal method uses.', 'Division done as repeated subtraction.'),
      N(12, 'Takes one more copy of place out of left.', 'That part of n is now accounted for by this digit.', 'left shrinks by place.', 'left %= place after a division would remove all copies at once.', 'One unit of repeated subtraction.'),
      N(13, 'Counts that subtraction in d.', 'd ends as the number of times place fitted, the digit value.', 'd++ adds one to the count.', 'Counting down from 7 would need a different stop test.', 'Tallying how many times something fits.'),
      N(15, 'Appends the digit d to the answer.', 'This position is finished, so its digit can be written.', 'Adding a number to a string writes its decimal form, here 0 to 7.', 'String(d) makes the conversion explicit; the result is the same.', 'Recording one digit of the output.'),
      N(16, 'Divides place by 8 to move to the next lower position.', 'The next pass fills the digit just to the right.', 'After 1 it becomes 0.125, which ends the loop.', 'Keeping an exponent and stopping at -1 is equivalent.', 'Stepping a place value down one position.'),
      N(18, 'Returns the digits written, highest first.', 'Every position from the top digit down to the 1s place is filled.', 'For n = 0 the single pass writes "0".', 'Returning Number(out) would turn "17" into seventeen, the wrong value.', 'The end of a positional conversion.'),
    ],
    complexity: { time: 'O(8·D)', space: 'O(D)', reason: 'D = number of octal digits (about log8 n). Each digit needs up to 7 subtractions, so about 8·D steps; the answer holds D characters.' },
  },
  optimal: {
    name: 'Divide by 8 and read the remainders backwards',
    idea: 'n % 8 is the last octal digit, and dividing n by 8 (dropping the remainder) shifts the next digit into last place. Collect remainders until nothing is left, then reverse them: one division per digit instead of up to seven subtractions.',
    watch: ['x', 'digits'],
    listing: `function solve({ n }) {
  if (n === 0) {
    return '0';
  }
  const digits = [];
  let x = n;
  while (x > 0) {
    digits.push(x % 8);
    x = Math.floor(x / 8);
  }
  digits.reverse();
  return digits.join('');
}`,
    notes: [
      header,
      N(2, 'Checks for n = 0.', 'The loop below never runs for 0 and would return an empty string.', 'A single equality test before any work.', 'Seeding digits with a 0 when n is 0 is another way to cover it.', 'Guarding the one input a "while greater than zero" loop skips.'),
      N(3, 'Returns "0" for n = 0.', 'Zero is written with one digit, not with none.', 'Returns the one-character string at once.', 'Returning an empty string would print nothing for 0.', 'An early exit for a special value.'),
      N(5, 'Makes an empty list for the digits.', 'Remainders come out lowest digit first, so they are stored and reversed later.', 'Each pass pushes one digit from 0 to 7.', 'Prepending to a string avoids the reverse but copies the string every time.', 'Collecting digits that arrive in reverse order.'),
      N(6, 'Copies n into x, the part still to convert.', 'x is divided each pass while n stays as given.', 'A plain copy of a number.', 'Reusing n works but loses the original value.', 'A shrinking working copy of the input.'),
      N(7, 'Repeats while some part of n is still unconverted.', 'When x reaches 0 every non-zero digit has been read.', 'x shrinks eightfold each pass, so there are D passes.', 'Grouping the binary bits in threes is another route to the same digits.', 'The loop of base conversion by repeated division.'),
      N(8, 'Saves the last octal digit of x.', 'x % 8 is what is left over after taking out every whole 8, the 1s digit.', 'Pushes a value from 0 to 7.', 'x & 7 gives the same digit for values within 32 bits.', 'Reading the last digit of a number in some base.'),
      N(9, 'Divides x by 8, dropping the last digit.', 'The next digit moves into last place for the next pass.', 'Math.floor(x / 8) is integer division by 8.', 'x >> 3 does the same for values within 32 bits.', 'Removing the last digit of a number in some base.'),
      N(11, 'Reverses the list so the highest digit comes first.', 'The digits were collected from the right, but numbers are written from the left.', 'reverse turns the array around in place.', 'Reading the array from the end while joining avoids changing it.', 'Fixing the order after collecting digits from the right.'),
      N(12, 'Joins the digits into one string and returns it.', 'The answer is a string such as "755".', "join('') glues the digits with nothing between them.", 'Turning it into a number would read the digits as decimal, which is wrong.', 'Turning a digit list into its written form.'),
    ],
    complexity: { time: 'O(D)', space: 'O(D)', reason: 'D = number of octal digits, about log8 n: one division per digit; the digit list and the answer hold D characters each.' },
  },
  teaching: {
    statement: 'Given a whole number n that is zero or more, write it in base 8 (octal) and return the digits as a string, with no leading zeros. Zero is written as "0".',
    inputFormat: 'n: one whole number from 0 to 1,000,000,000.',
    outputFormat: 'A string of digits 0 to 7, highest place first, for example "144" for one hundred.',
    intuition: 'In base 8 each place is worth a power of 8 and holds a digit from 0 to 7. The remainder after dividing by 8 is the last digit; dividing by 8 moves every other digit one place right. Reading remainders spells the number backwards.',
    bruteForce: 'Find the largest power of 8 not above n, then for each power from there down to 1 subtract it as many times as it fits; the count is the digit. Up to 7 subtractions per digit: O(8·D).',
    optimal: 'Repeatedly take n % 8 and divide n by 8; the remainders are the digits from lowest to highest, so reverse them at the end. One division per digit: O(D) time, O(D) space for the answer.',
    edgeCases: ['n = 0 → "0", a single digit.', 'n = 7 → "7", the largest single octal digit.', 'n = 8 → "10": the first two-digit value.', 'n = 10^9 needs 10 octal digits.'],
    mistakes: ['Returning an empty string for 0 because the division loop never runs.', 'Forgetting to reverse the remainders.', 'Returning the digits as a decimal number, which changes their meaning (octal 17 is fifteen, not seventeen).'],
    hints: ['What is the last digit of a number in base 10, in terms of % 10? Now use 8.', 'After you have the last digit, how do you get rid of it?'],
    interview: 'Clarify the 0 case and whether negatives occur. Show the repeated-division loop and point out it works for any base b; as an extra, octal digits are just the binary bits read in groups of three.',
  },
  examples: [
    { name: 'Digits of every size', raw: { n: '2023' }, why: '2023 = 3·512 + 7·64 + 4·8 + 7, so the answer is 3747 — the subtraction loop runs 3, 7, 4 and 7 times.' },
    { name: 'Zero', raw: { n: '0' }, why: 'The special case: the single digit 0, which the division loop alone would miss.' },
    { name: 'A power of 8', raw: { n: '512' }, why: '8^3 gives 1000: one 1 and three 0 digits, where the inner subtraction loop does not run.' },
    { name: 'Single digit', raw: { n: '6' }, why: 'Below 8 the climb to the top power never runs and the answer is n itself.' },
    { name: 'Largest allowed n', raw: { n: '1000000000' }, why: 'Ten to the ninth needs ten octal digits, the longest trace.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.3 ? randInt(rand, 0, 70) : r < 0.7 ? randInt(rand, 0, 40000) : randInt(rand, 0, 1000000000);
    return { n: S(n) };
  },
});
