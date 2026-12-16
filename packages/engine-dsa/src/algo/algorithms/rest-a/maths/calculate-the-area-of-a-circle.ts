import type { Parsed } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly r: number;
}

const header = solveNote(
  'returns 3.14 × r × r rounded to one decimal place',
  'r, the radius',
  'A plain function: one formula, no state.',
  'Any formula whose answer must be shown with a fixed number of decimals.',
);

export const calculateTheAreaOfACircle = problem<In, number>({
  id: 'calculate-the-area-of-a-circle',
  title: 'Calculate the Area of a Circle',
  source: restCredit(988, 'Calculate the Area of a Circle', [tufPage('calculate-the-area-of-a-circle', 'Calculate the Area of a Circle')]),
  family: 'math',
  catalogueIds: ['t0988'],
  fields: [{ name: 'r', label: 'Radius r', hint: 'A whole number from 1 to 1000.' }],
  limits: 'r from 1 to 1000. (The original allows r up to 10⁴; 1000 keeps the repeated-addition version inside the step budget. π is taken as 3.14 and the answer is rounded to one decimal.)',
  parse(raw): Parsed<In> {
    const r = intValue(raw['r'], 'r', 1, 1000);
    if (!r.ok) return r;
    return { ok: true, input: { r: r.input } };
  },
  oracle({ r }) {
    return Number((3.14 * r * r).toFixed(1));
  },
  format: (o) => o.toFixed(1),
  pic(v, input) {
    const show = (k: string): string => (typeof v[k] === 'number' ? S(v[k]) : '');
    const rows = [
      ['r', S(input.r)],
      ['r × r so far', show('square')],
      ['area × 100 (exact)', show('hundredths')],
      ['area × 10, rounded', show('tenths')],
      ['area (unrounded)', show('area')],
    ];
    return gridViz(rows.map((row) => [row[1] ?? '']), { rowLabels: rows.map((row) => row[0] ?? ''), colLabels: ['value'], depsLabel: 'used' });
  },
  brute: {
    name: 'Square by repeated addition, then round the decimal',
    idea: 'Build r × r by adding r to itself r times, multiply by 3.14 as a decimal and round to one place. It works, but the loop runs r times and the decimal arithmetic is only approximate.',
    watch: ['square', 'k', 'area'],
    listing: `function solve({ r }) {
  let square = 0;
  for (let k = 0; k < r; k++) {
    square += r;
  }
  const area = 3.14 * square;
  return Math.round(area * 10) / 10;
}`,
    notes: [
      header,
      N(2, 'Starts the square at 0.', 'r is added to it r times.', 'A running sum that starts empty.','r * r gives it in one step; this version shows what the multiplication means.', 'Multiplication as repeated addition.'),
      N(3, 'Repeats r times.', 'r copies of r make r × r.', 'k counts from 0 to r - 1.', 'A single multiplication makes this loop unnecessary.', 'A loop that runs a known number of times.'),
      N(4, 'Adds one more r.', 'After the loop, square equals r × r.', 'square grows by r.', 'Nothing simpler inside the loop.', 'Accumulating a sum.'),
      N(6, 'Multiplies by 3.14 to get the area.', 'The problem fixes π at 3.14.', 'A floating-point multiplication; the result can be off by a tiny amount, such as 78.50000000000001.', 'Using Math.PI would give a different answer from the one asked for.', 'Applying a formula with a fixed constant.'),
      N(7, 'Rounds to one decimal and returns it.', 'The answer is wanted with one decimal place.', 'Multiply by 10, round to a whole number, divide by 10.', 'toFixed(1) returns text, not a number.', 'Rounding to a fixed number of decimals.'),
    ],
    complexity: { time: 'O(r)', space: 'O(1)', reason: 'The addition loop runs r times; only the running square and the counter are stored.' },
  },
  optimal: {
    name: 'Exact whole-number hundredths',
    idea: 'Since 3.14 = 314 / 100, the area in hundredths is the whole number 314 × r × r. Dividing by 10 and rounding gives the answer in tenths without any decimal error.',
    watch: ['hundredths', 'tenths'],
    listing: `function solve({ r }) {
  const hundredths = 314 * r * r;
  const tenths = Math.round(hundredths / 10);
  return tenths / 10;
}`,
    notes: [
      header,
      N(2, 'Computes the area in hundredths, a whole number.', 'Whole-number arithmetic is exact, so no rounding error creeps in.', '314 × r × r; for r up to 10⁴ this stays far below 2⁵³.', 'Multiplying by 3.14 directly works but carries a tiny binary error.', 'Working in the smallest unit (cents, hundredths) to stay exact.'),
      N(3, 'Converts to tenths, rounded.', 'One decimal place means a whole number of tenths.', 'hundredths / 10 always ends in .0, .2, .4, .6 or .8 because 314 × r² is even, so it is never a tie.', 'Math.floor((hundredths + 5) / 10) is the same rounding in pure whole numbers.', 'Rounding from one unit to a coarser one.'),
      N(4, 'Returns the area with one decimal.', 'Dividing tenths by 10 places the decimal point.', 'A single division.', 'Returning the text form would need toFixed(1).', 'Converting back from the stored unit.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two multiplications, one division and one rounding, whatever the radius; only two numbers are stored.' },
  },
  teaching: {
    statement: 'Given a whole-number radius r, return the area of a circle with that radius, using 3.14 for π and rounding the result to one decimal place.',
    inputFormat: 'r: a positive whole number.',
    outputFormat: 'One number with one decimal place, such as 28.3.',
    intuition: 'The area is π × r². With π fixed at 3.14, the exact area has at most two decimals, so it can be held exactly as a whole number of hundredths and then rounded to tenths.',
    bruteForce: 'Build r² by repeated addition and multiply by the decimal 3.14: O(r), with tiny floating-point error.',
    optimal: 'Compute 314 × r² in whole numbers, divide by 10 and round: O(1), exact.',
    edgeCases: ['r = 1 gives 3.14, shown as 3.1.', 'A whole-number area such as r = 10 (314) is shown as 314.0.', 'Rounding never meets a tie: 314 × r² is even, so its last digit is never 5.', 'Large r (10⁴) gives 314,000,000.0, still exact in a double.'],
    mistakes: ['Using Math.PI instead of 3.14, which changes the rounded answer.', 'Printing without the decimal (314 instead of 314.0).', 'Squaring with ^, which is bitwise XOR in JavaScript, Java and C.'],
    hints: ['How many decimal places can 3.14 × r × r have at most?', 'Can you keep the whole calculation in whole numbers?'],
    interview: 'Confirm the value of π and the rounding rule. Mention floating-point error and how scaling to whole hundredths avoids it.',
  },
  examples: [
    { name: 'Rounds up', raw: { r: '3' }, why: '3.14 × 9 = 28.26, which rounds to 28.3.' },
    { name: 'Smallest radius', raw: { r: '1' }, why: 'The area 3.14 drops its second decimal: 3.1.' },
    { name: 'Whole-number area', raw: { r: '10' }, why: '314 exactly, still shown with one decimal: 314.0.' },
    { name: 'Rounds down', raw: { r: '6' }, why: '3.14 × 36 = 113.04, which rounds down to 113.0.' },
  ],
  generate(rand) {
    const r = rand() < 0.5 ? randInt(rand, 1, 20) : randInt(rand, 1, 1000);
    return { r: S(r) };
  },
});
