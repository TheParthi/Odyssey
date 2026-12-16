import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly N: string;
}

const header = solveNote(
  'returns the number N written with exactly two digits after the decimal point, rounded half up',
  'N, the number as it was typed',
  'A plain function: one number comes in and one printed text goes out, so nothing needs a class.',
  'Prices, marks and measurements printed to two decimal places.',
);

function parseNumber(raw: string | undefined, field: string): Parsed<string> {
  const s = (raw ?? '').trim();
  if (s.length === 0) return err(field, 'Type a number from 0 to 100 with at most four digits after the point, such as 4.2938.');
  if (!/^\d{1,3}(\.\d{1,4})?$/.test(s)) return err(field, `"${s}" is not a number like 7, 7.4 or 4.2938 (digits, then an optional point and 1 to 4 digits).`);
  if (/^0\d/.test(s)) return err(field, `"${s}" starts with a zero that is not needed; write it without leading zeros.`);
  if (Number(s) > 100) return err(field, `${s} is above 100.`);
  return { ok: true, input: s };
}

const cell = (v: unknown): string => (typeof v === 'number' ? S(v) : '');

export const fixedPrecisionOutput = problem<In, string>({
  id: 'fixed-precision-output',
  title: 'Fixed Precision Output',
  source: restCredit(1156, 'Fixed Precision Output', [tufPage('hello-world-4', 'Fixed Precision Output')]),
  family: 'math',
  catalogueIds: ['t1156'],
  fields: [{ name: 'N', label: 'Number N', hint: 'A number from 0 to 100 with at most four digits after the point, such as 7, 7.4 or 4.2938.' }],
  limits: 'N from 0 to 100, at most four digits after the point, no leading zeros. (Same range as the original. It reads N as a float; here N is kept as typed so that halves such as 2.675 round the school way, up.)',
  parse(raw): Parsed<In> {
    const n = parseNumber(raw['N'], 'N');
    if (!n.ok) return n;
    return { ok: true, input: { N: n.input } };
  },
  oracle({ N: text }) {
    const [w = '0', f = ''] = text.split('.');
    const x = Number(w) * 10000 + Number((f + '0000').slice(0, 4));
    const down = Math.floor(x / 100);
    const pick = 2 * (x - down * 100) >= 100 ? down + 1 : down;
    return `${S(Math.floor(pick / 100))}.${S(pick % 100).padStart(2, '0')}`;
  },
  format: (o) => o,
  pic(v, input) {
    const digits = Array.isArray(v['digits']) ? (v['digits'] as unknown[]).map(cell).join('') : '';
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    return textViz([
      { label: 'typed N', text: input.N },
      { label: 'digits', text: digits, hot: i === null || i < 0 ? [] : [i] },
      { label: 'scaled', text: typeof v['tenThousandths'] === 'number' ? S(v['tenThousandths']) : '' },
      { label: 'hundredths', text: typeof v['cents'] === 'number' ? S(v['cents']) : '' },
      { label: 'printed', text: typeof v['printed'] === 'string' ? v['printed'] : '' },
    ]);
  },
  brute: {
    name: 'Round the digits by hand',
    idea: 'Do what you would do on paper: keep the whole part and the first two decimals, look at the third decimal, and if it is 5 or more add one to the last kept digit, carrying into the digits on its left when a 9 turns into 0.',
    watch: ['dot', 'whole', 'frac', 'digits', 'third', 'i', 'carry', 'k', 'printed'],
    listing: `function solve({ N }) {
  const dot = N.indexOf('.');
  const whole = dot === -1 ? N : N.slice(0, dot);
  const frac = dot === -1 ? '' : N.slice(dot + 1);
  const digits = (whole + (frac + '000').slice(0, 3)).split('').map(Number);
  const third = digits.pop();
  let i = digits.length - 1;
  let carry = third >= 5 ? 1 : 0;
  while (carry === 1 && i >= 0) {
    if (digits[i] === 9) {
      digits[i] = 0;
      i = i - 1;
    } else {
      digits[i] = digits[i] + 1;
      carry = 0;
    }
  }
  if (carry === 1) {
    digits.unshift(1);
  }
  const k = digits.length - 2;
  const printed = digits.slice(0, k).join('') + '.' + digits.slice(k).join('');
  return printed;
}`,
    notes: [
      header,
      N(2, 'Finds where the decimal point is, or -1 if there is none.', 'The digits before and after the point play different roles.', 'indexOf returns the position of the first "." in the text.', 'Splitting on "." gives both parts at once; the position keeps each step visible.', 'Taking a typed decimal number apart.'),
      N(3, 'Takes the whole-number part, the digits before the point.', 'These digits are kept as they are, unless a carry reaches them.', 'slice copies the characters before the point; with no point it is all of N.', 'Number(N) with Math.floor would give it as a number, losing nothing here.', 'Separating the whole part of a decimal.'),
      N(4, 'Takes the digits after the point (none if there is no point).', 'Only the first three of them matter for rounding to two places.', 'slice copies everything after the point.', 'Reading them as a number would lose leading zeros such as the 0 in 7.05.', 'Separating the fraction of a decimal.'),
      N(5, 'Lines up the whole part and exactly three decimals as single digits.', 'Two decimals are kept and the third decides the rounding; padding with zeros makes 7.4 look like 7.400.', 'Pads the fraction with zeros, keeps 3, joins with the whole part and turns each character into a number.', 'Working on the text directly would need character arithmetic for the carry.', 'Preparing digits for school-style rounding.'),
      N(6, 'Takes off the third decimal; it only decides the rounding.', 'Rounding half up depends on that digit alone: 5 or more goes up, less goes down.', 'pop removes and returns the last digit.', 'Looking at digits[digits.length - 1] and dropping it later does the same.', 'Rounding at a fixed position.'),
      N(7, 'Points i at the last kept digit, the second decimal.', 'A round-up adds one there first.', 'i is the index of the last element after the pop.', 'Starting at the units digit would round to a whole number instead.', 'Adding one to the right end of a digit list.'),
      N(8, 'Decides whether to round up: carry is 1 if the third decimal is 5 or more.', 'This is the half-up rule taught in school.', 'A comparison turned into 1 or 0.', 'Using >= 5 rounds exact halves up; > 5 would round them down.', 'The rounding decision for any fixed number of places.'),
      N(9, 'Keeps adding the carry while there is one and digits are left.', 'Adding one to a 9 makes 0 and pushes the one to the next digit on the left.', 'Stops as soon as a digit absorbs the carry or the digits run out.', 'Converting to a number and adding 0.01 brings back binary rounding errors.', 'Adding one to a number stored as digits.'),
      N(10, 'Checks whether this digit is a 9.', 'A 9 plus one cannot stay a single digit.', 'Compares digits[i] with 9.', 'Computing (d + 1) % 10 and (d + 1) / 10 handles both cases in one formula.', 'The carry rule of written addition.'),
      N(11, 'Turns the 9 into 0.', '9 + 1 = 10: the 0 stays here and the 1 moves left.', 'Writes 0 at index i.', 'Nothing simpler expresses the carry.', 'Written addition with a carry.'),
      N(12, 'Moves one digit to the left, still carrying one.', 'The carry must be added to the next digit on the left.', 'i shrinks by one.', 'Recursion on the remaining digits would do the same with more machinery.', 'Propagating a carry.'),
      N(14, 'Adds the one to this digit.', 'It is below 9, so the result is still a single digit.', 'digits[i] grows by one.', 'Nothing simpler adds one.', 'Finishing written addition.'),
      N(15, 'Clears the carry: the one has been absorbed.', 'No more digits change, so the loop must stop.', 'carry becomes 0, which ends the while loop.', 'A break would also leave the loop.', 'Ending a carry chain.'),
      N(18, 'Checks whether a carry ran off the left end, as in 99.995.', 'Every digit was a 9, so the number gains a new leading digit.', 'carry is still 1 only when all digits turned into 0.', 'Starting with an extra 0 in front would avoid this check but leave a zero to strip.', 'Overflow of a digit list into a new place.'),
      N(19, 'Puts a 1 in front: 99.99 rounds up to 100.00.', 'The carry becomes a new digit on the left.', 'unshift inserts at the front of the list.', 'Prepending a 0 earlier and stripping it later works too.', 'Growing a number by one digit.'),
      N(21, 'Finds where the point goes: two digits from the end.', 'Exactly two decimals are always printed.', 'k is the index where the decimal digits start.', 'Inserting the point by counting from the left needs the whole part\'s length.', 'Placing a decimal point in a digit list.'),
      N(22, 'Writes the digits with the point in place.', 'Every whole digit, a point, then exactly two decimals: 7.4 becomes 7.40.', 'Joins the whole digits, adds ".", then joins the two decimals.', 'Template text gives the same result.', 'Printing a number with fixed decimals.'),
      N(23, 'Returns the printed text.', 'It is what the screen shows, two decimals always.', 'printed is returned unchanged.', 'Returning a number would lose trailing zeros like the 0 in 7.40.', 'The end of every fixed-precision print.'),
    ],
    complexity: { time: 'O(d)', space: 'O(d)', reason: 'd is the number of typed digits; each is copied once and the carry walks over each at most once.' },
  },
  optimal: {
    name: 'Round in whole hundredths',
    idea: 'Count in exact whole numbers instead of decimals: N × 10000 is a whole number of ten-thousandths. Adding 50 and dividing by 100 (dropping the remainder) rounds it half up to whole hundredths, which split into units and two decimals.',
    watch: ['tenThousandths', 'cents', 'units', 'rest', 'printed'],
    listing: `function solve({ N }) {
  const tenThousandths = Math.round(Number(N) * 10000);
  const cents = Math.floor((tenThousandths + 50) / 100);
  const units = Math.floor(cents / 100);
  const rest = cents % 100;
  const printed = units + '.' + String(rest).padStart(2, '0');
  return printed;
}`,
    notes: [
      header,
      N(2, 'Turns N into a whole number of ten-thousandths.', 'With at most four decimals, N × 10000 is a whole number, and whole numbers are stored exactly.', 'Math.round removes the tiny binary error the multiplication can leave (4.2938 × 10000 may come out as 42937.99...).', 'Rounding N × 100 directly is wrong for halves: 1.005 × 100 is stored just below 100.5.', 'Moving money or measurements into exact integer units.'),
      N(3, 'Rounds to whole hundredths, half up.', 'Adding half a hundredth (50 ten-thousandths) before dropping the remainder rounds 5 and above up.', 'Math.floor of (x + 50) / 100 is x / 100 rounded half up for non-negative x.', 'Math.round(x / 100) does the same here; the + 50 form shows the rule.', 'Integer rounding to a coarser unit.'),
      N(4, 'Takes the whole units from the hundredths.', 'Everything before the point is the number of full hundreds of hundredths.', 'Math.floor(cents / 100) drops the two decimals.', 'Truncating with | 0 also works for these small values.', 'Splitting an integer amount into units and cents.'),
      N(5, 'Takes the two decimals as a number from 0 to 99.', 'These are the digits after the point.', 'The remainder of dividing by 100.', 'Subtracting units × 100 gives the same remainder.', 'Splitting an integer amount into units and cents.'),
      N(6, 'Writes units, a point and exactly two decimal digits.', 'A remainder like 5 must print as 05, so 7.05 does not come out as 7.5.', 'padStart adds a leading zero when the remainder has one digit.', 'toFixed(2) also prints two decimals but rounds the binary value, so 1.005 gives 1.00.', 'Printing amounts with a fixed number of decimals.'),
      N(7, 'Returns the printed text.', 'It is what printf("%.2f") is meant to show.', 'printed is returned unchanged.', 'Returning a number would lose trailing zeros like the 0 in 7.40.', 'The end of every fixed-precision print.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A fixed number of arithmetic steps on numbers of bounded size, whatever N is.' },
  },
  teaching: {
    statement: 'Given a number N between 0 and 100, print it with exactly two digits after the decimal point, rounding the usual school way: look at the third decimal, and round up if it is 5 or more. Whole numbers and one-decimal numbers are padded with zeros.',
    inputFormat: 'N: a number from 0 to 100 with at most four digits after the decimal point.',
    outputFormat: 'N rounded to two decimals, always printed with two digits after the point.',
    intuition: 'Rounding to two places only looks at the third decimal. The tricky parts are the carry (9.996 becomes 10.00) and always printing two digits (7.4 becomes 7.40).',
    bruteForce: 'Round the digit string by hand: keep two decimals, look at the third, add one with carries if needed, then print with the point. O(d) for d digits.',
    optimal: 'Work in exact integers: N × 10000 rounded is a whole count of ten-thousandths; (x + 50) / 100 rounded down gives hundredths; split into units and a two-digit remainder. O(1). In C++ or Java, printf("%.2f", N) prints two decimals directly.',
    edgeCases: ['N = 0 prints 0.00.', 'A whole number such as 5 prints 5.00.', 'A carry across the point: 9.996 prints 10.00, and 99.995 prints 100.00.', 'Exactly half, such as 2.675: school rounding gives 2.68, but a float stores 2.675 as slightly less, so printf may print 2.67.'],
    mistakes: ['Printing N as it is, so 7.4 shows as 7.4 instead of 7.40.', 'Cutting off the extra digits (4.2999 → 4.29) instead of rounding (4.30).', 'Rounding N × 100 with floating-point numbers, which turns some halves the wrong way.'],
    hints: ['Which decimal digit alone decides whether to round up?', 'How can you make sure two digits are always printed, even for 5?'],
    interview: 'Name the format call of your language (printf with %.2f, String.format, f"{N:.2f}") and mention that it rounds the stored binary value, so exact halves can surprise you; money code uses whole cents for that reason.',
  },
  examples: [
    { name: 'Round down', raw: { N: '4.2938' }, why: 'The third decimal is 3, so the two decimals stay: 4.29.' },
    { name: 'Round up', raw: { N: '6.7598' }, why: 'The third decimal is 9, so 6.75 goes up to 6.76.' },
    { name: 'Pad with a zero', raw: { N: '7.4' }, why: 'Only one decimal was typed: it prints as 7.40.' },
    { name: 'Carry all the way', raw: { N: '99.995' }, why: 'Every kept digit is a 9: the carry creates a new digit, 100.00.' },
    { name: 'Zero', raw: { N: '0' }, why: 'The smallest N: 0.00.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.15) return { N: S(randInt(rand, 0, 100)) };
    const w = randInt(rand, 0, 99);
    const places = randInt(rand, 1, 4);
    let f = '';
    for (let k = 0; k < places; k++) f += S(rand() < 0.3 ? 9 : randInt(rand, 0, 9));
    return { N: `${S(w)}.${f}` };
  },
});
