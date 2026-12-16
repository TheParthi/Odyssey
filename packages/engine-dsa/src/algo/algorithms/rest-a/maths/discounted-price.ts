import type { Parsed } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly P: number;
  readonly D: number;
}

const header = solveNote(
  'returns the price left after taking D percent off P, as a number with at most two decimals',
  'P, the original price, and D, the discount percentage',
  'A plain function: two numbers in, one number out, and nothing to remember between calls.',
  'Any money calculation that must come out exact to the cent.',
);

export const discountedPrice = problem<In, number>({
  id: 'discounted-price',
  title: 'Discounted Price',
  source: restCredit(1394, 'Discounted Price', [tufPage('discounted-price', 'Discounted Price')]),
  family: 'math',
  catalogueIds: ['t1394'],
  fields: [
    { name: 'P', label: 'Price P', hint: 'A whole number from 0 to 1,000,000.' },
    { name: 'D', label: 'Discount D (percent)', hint: 'A whole number from 0 to 100.' },
  ],
  limits: 'P from 0 to 1,000,000 and D from 0 to 100, both whole numbers (the same limits as the original). The answer is shown with exactly two decimals.',
  parse(raw): Parsed<In> {
    const P = intValue(raw['P'], 'P', 0, 1000000);
    if (!P.ok) return P;
    const D = intValue(raw['D'], 'D', 0, 100);
    if (!D.ok) return D;
    return { ok: true, input: { P: P.input, D: D.input } };
  },
  oracle({ P, D }) {
    const digits = (BigInt(P) * BigInt(100 - D)).toString().padStart(3, '0');
    return Number(`${digits.slice(0, -2)}.${digits.slice(-2)}`);
  },
  format: (o) => o.toFixed(2),
  pic(v, input) {
    const show = (k: string): string => (typeof v[k] === 'number' ? S(v[k]) : '');
    const rows = [
      ['P (price)', S(input.P)],
      ['D (percent off)', S(input.D)],
      ['percents counted', show('k')],
      ['discount in cents', show('off')],
      ['percent kept', show('keep')],
      ['price left in cents', show('pay') || show('cents')],
    ];
    return gridViz(rows.map((row) => [row[1] ?? '']), { rowLabels: rows.map((row) => row[0] ?? ''), colLabels: ['value'], depsLabel: 'used' });
  },
  brute: {
    name: 'Count the discount one percent at a time',
    idea: 'One percent of P is P cents. Adding P to a running total D times gives the discount in cents; take that from the full price in cents (100 × P) and divide by 100. Exact, but it loops D times.',
    watch: ['off', 'k', 'pay'],
    listing: `function solve({ P, D }) {
  let off = 0;
  for (let k = 0; k < D; k++) {
    off += P;
  }
  const pay = 100 * P - off;
  return pay / 100;
}`,
    notes: [
      header,
      N(2, 'Starts the discount, counted in cents, at zero.', 'Each percent of P will be added to it, one at a time.', 'A running total that starts empty.', 'P * D would give it in one step; the loop shows what the product means.', 'Building a product by repeated addition.'),
      N(3, 'Repeats once for every percent of discount.', 'D percent off means D slices, each worth one percent of P.', 'k counts 0, 1, …, D - 1; when D is 0 the body never runs.', 'A single multiplication makes this loop unnecessary.', 'A loop that runs a count known in advance.'),
      N(4, 'Adds one percent of P, which is P cents.', 'One percent of P rupees is P / 100 rupees, which is exactly P cents.', 'off grows by P on each pass, so it stays a whole number.', 'Adding P / 100 instead would bring in decimal fractions and rounding error.', 'Working in the smallest unit (cents) to keep money exact.'),
      N(6, 'Takes the discount from the full price, both in cents.', 'The full price P is 100 × P cents, so the difference is what is left to pay, in cents.', 'One multiplication and one subtraction on whole numbers.', 'Subtracting decimals (P - P * D / 100) also works but may carry tiny binary errors.', 'Subtracting a part from a whole in a common unit.'),
      N(7, 'Turns cents back into the price and returns it.', 'Dividing by 100 places the decimal point two digits from the right.', 'pay is a whole number of cents, so the result has at most two decimals.', 'Returning text would need toFixed(2); the formatter does that for display.', 'Converting from a small stored unit back to the main one.'),
    ],
    complexity: { time: 'O(D)', space: 'O(1)', reason: 'The loop adds P once per percent, so it runs D times; only off, k and pay are stored.' },
  },
  optimal: {
    name: 'Price times the percent kept',
    idea: 'Paying after D percent off is the same as paying (100 - D) percent of P. P × (100 - D) is the price in cents as a whole number, so one division by 100 gives the exact answer.',
    watch: ['keep', 'cents'],
    listing: `function solve({ P, D }) {
  const keep = 100 - D;
  const cents = P * keep;
  return cents / 100;
}`,
    notes: [
      header,
      N(2, 'Works out what percentage of the price is still paid.', 'Taking D percent off leaves 100 - D percent.', 'One subtraction; keep is between 0 and 100.', 'Computing the discount first and subtracting it takes two steps instead of one.', 'Turning "take away a part" into "keep the rest".'),
      N(3, 'Finds the price left, counted in cents.', 'keep percent of P rupees is P × keep / 100 rupees, which is P × keep cents.', 'A whole-number product, at most 100,000,000, so it is exact in a double.', 'Multiplying by keep / 100 first would create a decimal like 0.07 that binary cannot hold exactly.', 'Delaying a division so all earlier steps stay whole numbers.'),
      N(4, 'Converts cents to the price and returns it.', 'Dividing a whole number of cents by 100 gives a value with at most two decimals.', 'A single division; the formatter prints it with two decimals.', 'Math.round is not needed because nothing was rounded earlier.', 'Converting from the stored unit back to the display unit.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One subtraction, one multiplication and one division whatever P and D are; only two numbers are stored.' },
  },
  teaching: {
    statement: 'A shop item costs P (a whole number). It is sold at D percent off, where D is a whole number from 0 to 100. Return the price the buyer pays after the discount, shown with exactly two decimal places.',
    inputFormat: 'P: the original price, a whole number. D: the discount in percent, a whole number from 0 to 100.',
    outputFormat: 'One number shown with two decimals, such as 42.50.',
    intuition: 'D percent off means the buyer still pays 100 - D percent. Because P and D are whole numbers, P × (100 - D) is a whole number of cents, so the answer is exact once divided by 100.',
    bruteForce: 'Add one percent of P (P cents) D times to get the discount, subtract it from the full price in cents: O(D) time.',
    optimal: 'Multiply P by the percentage kept, 100 - D, and divide by 100: O(1) time, exact.',
    edgeCases: ['P = 0: anything off nothing is still 0.00.', 'D = 0: no discount, so P is shown as P.00.', 'D = 100: the item is free, 0.00.', 'A price that does not split evenly, such as 7 at 15 percent off, gives 5.95.'],
    mistakes: ['Writing P * (D / 100) with integer division in C++ or Java, which turns D / 100 into 0.', 'Printing 42.5 instead of 42.50: the two decimals are part of the answer.', 'Subtracting D from P directly instead of D percent of P.'],
    hints: ['What fraction of the price does the buyer still pay?', 'Can you keep every step in whole cents and divide only at the end?'],
    interview: 'Ask whether D can be 0 or 100 and how the answer must be printed. Mention that money is best kept in whole cents and that dividing too early can lose precision in integer or floating-point arithmetic.',
  },
  examples: [
    { name: 'Uneven discount', raw: { P: '7', D: '15' }, why: '15 percent of 7 is 1.05, so 5.95 is left; the cents are not a round number.' },
    { name: 'No discount', raw: { P: '250', D: '0' }, why: 'D = 0 skips the loop entirely and the price stays 250.00.' },
    { name: 'Free item', raw: { P: '80', D: '100' }, why: 'A full discount leaves 0.00 to pay.' },
    { name: 'Zero price', raw: { P: '0', D: '30' }, why: 'Thirty percent of nothing is nothing: 0.00.' },
    { name: 'Half price', raw: { P: '999', D: '50' }, why: 'Half of an odd price ends in .50, so the trailing zero must still be printed: 499.50.' },
  ],
  generate(rand) {
    const P = rand() < 0.15 ? 0 : rand() < 0.5 ? randInt(rand, 1, 100) : randInt(rand, 1, 1000000);
    const D = rand() < 0.15 ? (rand() < 0.5 ? 0 : 100) : randInt(rand, 0, rand() < 0.6 ? 30 : 100);
    return { P: S(P), D: S(D) };
  },
});
