import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly P: number;
  readonly R: number;
  readonly Y: number;
}

const header = solveNote(
  'returns the simple interest earned on P at R percent a year for Y years, written with two decimals',
  'P (the principal), R (the yearly rate in percent) and Y (the number of years)',
  'A plain function is enough: the answer is one formula, or one short loop over the years.',
  'Loan and deposit calculators, fee estimates, any money amount shown to two decimals.',
);

/** The inputs, the working values the code has set, and the answer once known. */
function picture(v: Vars, input: In, answer: string): Viz {
  const names = ['year', 'cents', 'whole', 'rest', 'total', 'interest'];
  const used = names.filter((name) => v[name] !== undefined);
  return gridViz([[S(input.P), S(input.R), S(input.Y), ...used.map((name) => S(v[name])), answer]], {
    rowLabels: ['value'],
    colLabels: ['P', 'R', 'Y', ...used, 'answer'],
    tones: [['plain', 'plain', 'plain', ...used.map(() => 'on' as const), answer === '?' ? 'muted' : 'done']],
    depsLabel: 'the inputs and the amounts the code has worked out',
  });
}

export const simpleInterestCalculator = problem<In, string>({
  id: 'simple-interest-calculator',
  title: 'Simple Interest Calculator',
  source: restCredit(1388, 'Simple Interest Calculator', [tufPage('simple-interest-calculator', 'Simple Interest Calculator')]),
  family: 'math',
  catalogueIds: ['t1388'],
  fields: [
    { name: 'P', label: 'Principal P', hint: 'A whole number from 0 to 1000000.' },
    { name: 'R', label: 'Rate R (percent a year)', hint: 'A whole number from 0 to 100.' },
    { name: 'Y', label: 'Years Y', hint: 'A whole number from 0 to 100.' },
  ],
  limits: 'P from 0 to 1000000, R from 0 to 100, Y from 0 to 100: the same as the original limits.',
  parse(raw): Parsed<In> {
    const p = intValue(raw['P'], 'P', 0, 1_000_000);
    if (!p.ok) return p;
    const r = intValue(raw['R'], 'R', 0, 100);
    if (!r.ok) return r;
    const y = intValue(raw['Y'], 'Y', 0, 100);
    if (!y.ok) return y;
    return { ok: true, input: { P: p.input, R: r.input, Y: y.input } };
  },
  oracle({ P, R, Y }) {
    const digits = String(P * R * Y).padStart(3, '0');
    return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
  },
  format: (o) => o,
  pic: (v, input) => picture(v, input, '?'),
  brute: {
    name: 'Add one year of interest at a time',
    idea: 'Simple interest pays the same amount every year: R percent of P. Add that yearly amount Y times, counting in hundredths (cents) so no fractions appear, then split the total into whole units and cents for the two-decimal answer.',
    watch: ['cents', 'year', 'whole', 'rest'],
    pic: (v, input, line) => picture(v, input, line === 8 ? 'ready' : '?'),
    listing: `function solve({ P, R, Y }) {
  let cents = 0;
  for (let year = 1; year <= Y; year++) {
    cents += P * R;
  }
  const whole = Math.floor(cents / 100);
  const rest = cents % 100;
  return String(whole) + '.' + String(rest).padStart(2, '0');
}`,
    notes: [
      header,
      N(2, 'Starts the interest total at zero hundredths.', 'Counting in hundredths keeps every amount a whole number, so nothing is lost to rounding.', 'One year of interest is P × R / 100 units, which is exactly P × R hundredths.', 'Adding P * R / 100 as a decimal each year would bring floating-point error into the total.', 'Money sums kept in the smallest unit (cents, paise) as whole numbers.'),
      N(3, 'Runs once for every year the money is lent.', 'Simple interest adds the same yearly amount, so Y years means Y additions.', 'year counts 1, 2, …, Y; when Y is 0 the body never runs.', 'Multiplying by Y once does all these additions in one step; that is the optimal approach.', 'Building a total by repeated addition before learning the shortcut.'),
      N(4, 'Adds one year of interest, P × R hundredths, to the total.', 'Interest is always worked out on the original P, never on interest already earned.', 'P * R is at most 100000000, and the running total stays far below the safe-integer limit.', 'Adding to P itself here would turn this into compound interest, a different problem.', 'Accumulating a fixed amount per period.'),
      N(6, 'Takes the whole-unit part of the total.', 'The answer is written as units, a dot, then two digits of hundredths.', 'Math.floor of cents / 100 drops the hundredths; cents is never negative here.', 'Using toFixed on cents / 100 would also work but hides the split.', 'Splitting an amount in the smallest unit back into larger units.'),
      N(7, 'Takes the hundredths left over after the whole units.', 'These become the two digits after the decimal point.', 'The remainder after dividing by 100 is a whole number from 0 to 99.', 'Subtracting whole * 100 from cents gives the same value.', 'Reading the minor unit (cents) of an amount.'),
      N(8, 'Writes the answer as units, a dot and exactly two digits.', 'The task asks for two decimal places, so 5 hundredths must show as .05, not .5.', 'padStart(2, "0") adds a leading zero when the remainder has only one digit.', 'Number formatting helpers would also work but add locale questions such as commas.', 'Printing money amounts with a fixed number of decimals.'),
    ],
    complexity: { time: 'O(Y)', space: 'O(1)', reason: 'The loop adds one year at a time, Y passes in all; only a few whole numbers are kept.' },
  },
  optimal: {
    name: 'The formula P × R × Y / 100',
    idea: 'Every year adds the same R percent of P, so Y years add P × R × Y / 100 in one multiplication. Format the result with two decimal places. Because P × R × Y is a whole number, dividing by 100 leaves at most two decimals and toFixed(2) shows them exactly.',
    watch: ['total', 'interest'],
    pic: (v, input, line) => picture(v, input, line === 4 ? 'ready' : '?'),
    listing: `function solve({ P, R, Y }) {
  const total = P * R * Y;
  const interest = total / 100;
  return interest.toFixed(2);
}`,
    notes: [
      header,
      N(2, 'Multiplies principal, rate and years together.', 'Simple interest grows by the same amount each year, so Y years is Y times one year.', 'The largest product is 1000000 × 100 × 100 = 10000000000, well inside the safe whole-number range.', 'Dividing before multiplying (P / 100 * R * Y) risks a fraction too early, which the task warns about.', 'Any rate × quantity × time formula.'),
      N(3, 'Divides by 100 to turn the percent into a fraction of P.', 'R is a percentage, so R percent of P is P × R / 100.', 'total is a whole number, so the result has at most two decimal places.', 'Keeping the value in hundredths and splitting it by hand is the brute-force way.', 'Converting a percentage into a multiplier.'),
      N(4, 'Returns the interest written with exactly two decimals.', 'The task asks for the amount rounded to two decimal places, even when it is whole.', 'toFixed(2) gives a string such as "100.00" or "431.90" with trailing zeros kept.', 'Returning the number itself would print 100 or 431.9 and fail an exact match.', 'Formatting money for display.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two arithmetic steps and one formatting call, whatever the inputs; nothing is stored.' },
  },
  teaching: {
    statement: 'Money P is lent at R percent a year for Y years. Simple interest means each year earns R percent of the original P, never interest on earlier interest. Report the total interest with exactly two decimal places.',
    inputFormat: 'P: a whole number from 0 to 1000000. R: a whole number from 0 to 100. Y: a whole number from 0 to 100.',
    outputFormat: 'The interest as text with exactly two digits after the decimal point, such as 300.00 or 431.90.',
    intuition: 'One year earns P × R / 100. Simple interest earns that same amount every year, so Y years earn Y times as much.',
    bruteForce: 'Add one year of interest (P × R hundredths) Y times, then split the total into units and hundredths: O(Y).',
    optimal: 'Compute P × R × Y / 100 once and format it with two decimals: O(1).',
    edgeCases: ['P = 0: nothing is lent, so the interest is 0.00.', 'R = 0: no rate, so the interest is 0.00 however long the loan runs.', 'Y = 0: no time has passed, so the interest is 0.00.', 'Results such as 0.05 need the leading zero in the hundredths.'],
    mistakes: ['Integer division in C++ or Java (P * R * Y / 100 with int types) cuts off the decimals.', 'Printing 100 or 431.9 instead of 100.00 and 431.90.', 'Adding interest to the principal each year, which computes compound interest instead.'],
    hints: ['How much interest does one year earn, and does that amount change from year to year?', 'What type must the value be before dividing by 100 if you want the decimals kept?'],
    interview: 'A warm-up about formulas and output formatting: mention keeping money in whole hundredths, the integer-division trap, and that the product fits easily in 64 bits.',
  },
  examples: [
    { name: 'A small loan', raw: { P: '2500', R: '4', Y: '3' }, why: '2500 × 4 × 3 / 100 = 300, printed as 300.00.' },
    { name: 'Hundredths in the answer', raw: { P: '1234', R: '7', Y: '5' }, why: '1234 × 7 × 5 = 43190 hundredths, so the answer is 431.90 with its trailing zero.' },
    { name: 'Rate of zero', raw: { P: '50000', R: '0', Y: '4' }, why: 'With no rate every year adds nothing: 0.00.' },
    { name: 'Zero years', raw: { P: '900', R: '12', Y: '0' }, why: 'The year loop never runs and the answer is 0.00.' },
    { name: 'One hundredth', raw: { P: '1', R: '1', Y: '1' }, why: 'The answer 0.01 needs a leading zero both before and after the decimal point.' },
  ],
  generate(rand) {
    const small = randInt(rand, 0, 2) === 0;
    return {
      P: S(small ? randInt(rand, 0, 20) : randInt(rand, 0, 1_000_000)),
      R: S(randInt(rand, 0, small ? 5 : 100)),
      Y: S(randInt(rand, 0, small ? 4 : 30)),
    };
  },
});
