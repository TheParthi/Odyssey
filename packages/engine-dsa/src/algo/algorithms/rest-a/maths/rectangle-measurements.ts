import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly length: number;
  readonly width: number;
}

const header = solveNote(
  'returns the area and the perimeter of a rectangle, in that order',
  'length and width, the two side lengths',
  'A plain function on two numbers; a Rectangle object would only wrap the same two values.',
  'Any geometry formula where decimal inputs must give a result printed to a fixed precision.',
);

function parseSide(raw: string | undefined, field: string): Parsed<number> {
  const s = (raw ?? '').trim();
  if (s.length === 0) return err(field, `Type ${field} as a number above 0 and up to 10000, with at most three digits after the point, such as 4 or 2.75.`);
  if (!/^\d{1,5}(\.\d{1,3})?$/.test(s)) return err(field, `"${s}" is not a number like 4, 2.5 or 0.125 (digits, then an optional point and 1 to 3 digits).`);
  const x = Number(s);
  if (x <= 0) return err(field, `${field} must be greater than 0.`);
  if (x > 10000) return err(field, `${s} is above 10000.`);
  return { ok: true, input: x };
}

function pointFrom(digits: bigint, places: number): number {
  const s = digits.toString().padStart(places + 1, '0');
  return Number(`${s.slice(0, -places)}.${s.slice(-places)}`);
}

export const rectangleMeasurements = problem<In, number[]>({
  id: 'rectangle-measurements',
  title: 'Rectangle Measurements',
  source: restCredit(1395, 'Rectangle Measurements', [tufPage('rectangle-measurements', 'Rectangle Measurements')]),
  family: 'math',
  catalogueIds: ['t1395', 't1458'],
  fields: [
    { name: 'length', label: 'Length', hint: 'A number above 0 and up to 10000, at most three digits after the point.' },
    { name: 'width', label: 'Width', hint: 'A number above 0 and up to 10000, at most three digits after the point.' },
  ],
  limits: 'length and width above 0 and up to 10⁴, as in the original. The original allows six digits after the point; here at most three, so the area has at most six decimals and the six-decimal answer is exact with no rounding question.',
  parse(raw): Parsed<In> {
    const length = parseSide(raw['length'], 'length');
    if (!length.ok) return length;
    const width = parseSide(raw['width'], 'width');
    if (!width.ok) return width;
    return { ok: true, input: { length: length.input, width: width.input } };
  },
  oracle({ length, width }) {
    const l = BigInt(length.toFixed(3).replace('.', ''));
    const w = BigInt(width.toFixed(3).replace('.', ''));
    return [pointFrom(l * w, 6), pointFrom(2n * (l + w), 3)];
  },
  format: (o) => `${(o[0] ?? 0).toFixed(6)} ${(o[1] ?? 0).toFixed(6)}`,
  pic(v, input) {
    const show = (k: string): string => (typeof v[k] === 'number' ? S(v[k]) : Array.isArray(v[k]) ? (v[k] as unknown[]).map(S).join(', ') : '');
    const rows = [
      ['length', S(input.length)],
      ['width', S(input.width)],
      ['sides walked', show('sides')],
      ['current side', show('side')],
      ['perimeter so far', show('perimeter')],
      ['area', show('area')],
      ['length in thousandths', show('a')],
      ['width in thousandths', show('b')],
      ['area in millionths', show('areaMillionths')],
      ['perimeter in thousandths', show('perimeterThousandths')],
    ];
    return gridViz(rows.map((row) => [row[1] ?? '']), { rowLabels: rows.map((row) => row[0] ?? ''), colLabels: ['value'], depsLabel: 'used' });
  },
  brute: {
    name: 'Walk the four sides, multiply in floating point',
    idea: 'Follow the definition literally: the perimeter is the four sides added one after another, and the area is length times width. It works, but decimal sides such as 0.1 are not exact in binary, so the raw results can carry tiny errors that only the six-decimal printing hides.',
    watch: ['sides', 'perimeter', 'side', 'area'],
    listing: `function solve({ length, width }) {
  const sides = [length, width, length, width];
  let perimeter = 0;
  for (const side of sides) {
    perimeter += side;
  }
  const area = length * width;
  return [area, perimeter];
}`,
    notes: [
      header,
      N(2, 'Lists the four sides in the order a walk around the rectangle meets them.', 'Opposite sides of a rectangle are equal, so two lengths and two widths make the full border.', 'An array of four numbers built from the two inputs.', '2 × (length + width) gives the same total without the array.', 'Turning a definition into data before computing with it.'),
      N(3, 'Starts the perimeter at zero.', 'Each side will be added to it in turn.', 'A running total that starts empty.', 'No other starting value makes sense for a sum.', 'Accumulating a total over a list.'),
      N(4, 'Visits each side once.', 'The perimeter is the length of the whole border, side by side.', 'A for…of loop over the four entries of sides.', 'A loop over exactly four values is still constant work, but it is longer to read than the formula.', 'Summing the items of a short list.'),
      N(5, 'Adds the current side to the perimeter.', 'After the fourth pass the total is the full border.', 'Floating-point addition; 0.1 + 0.2 style errors can appear in the last bits.', 'Adding whole thousandths instead keeps the sum exact.', 'Running sums of measured values.'),
      N(7, 'Multiplies length by width to get the area.', 'A rectangle holds length rows of width unit squares (fractions included).', 'One floating-point multiplication; the result may be off by a tiny amount such as 0.030000000000000002.', 'Scaling to whole thousandths first would make the product exact.', 'Area of any rectangle or grid of cells.'),
      N(8, 'Returns area first, then perimeter.', 'The required output order is area, then perimeter.', 'A two-element array; the formatter prints each with six decimals.', 'An object with named fields reads well but the output is just the two numbers in order.', 'Returning several results from one function.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'The loop always runs exactly four times and the array always has four entries, whatever the side lengths.' },
  },
  optimal: {
    name: 'Exact whole-number thousandths',
    idea: 'Each side has at most three decimals, so it is a whole number of thousandths. Multiplying two such whole numbers gives the area in millionths and doubling their sum gives the perimeter in thousandths, both exact; one division places the decimal point.',
    watch: ['a', 'b', 'areaMillionths', 'perimeterThousandths'],
    listing: `function solve({ length, width }) {
  const a = Math.round(length * 1000);
  const b = Math.round(width * 1000);
  const areaMillionths = a * b;
  const perimeterThousandths = 2 * (a + b);
  return [areaMillionths / 1000000, perimeterThousandths / 1000];
}`,
    notes: [
      header,
      N(2, 'Converts the length to a whole number of thousandths.', 'Whole numbers are exact in a double, so every later step is exact too.', 'length × 1000 is within a hair of a whole number; Math.round removes the hair.', 'Using length directly keeps the binary error of values such as 0.1.', 'Scaling money or measurements to the smallest unit.'),
      N(3, 'Converts the width to whole thousandths the same way.', 'Both sides must use the same unit before they are combined.', 'Same scaling and rounding as the line above.', 'A helper function would save one line but hide the step from the trace.', 'Bringing two values to a common unit.'),
      N(4, 'Multiplies the two scaled sides to get the area in millionths.', 'Thousandths times thousandths are millionths of a square unit.', 'At most 10⁷ × 10⁷ = 10¹⁴, below 2⁵³, so the product is exact.', 'Multiplying the decimals gives the same value only up to rounding error.', 'Exact products of fixed-point numbers.'),
      N(5, 'Doubles the sum of the scaled sides to get the perimeter in thousandths.', 'Opposite sides are equal, so the border is two lengths plus two widths.', 'One addition and one doubling, all on whole numbers.', 'Walking the four sides gives the same total with more steps.', 'Using symmetry to shorten a sum.'),
      N(6, 'Divides back to the original units and returns area, then perimeter.', 'Dividing by 10⁶ and 10³ places the decimal point in each result.', 'Two divisions of exact whole numbers; the formatter prints six decimals.', 'Returning the scaled numbers would show 6000000 instead of 6.000000.', 'Converting from a stored unit back to the display unit.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two roundings, one multiplication, one addition and two divisions, whatever the side lengths.' },
  },
  teaching: {
    statement: 'A rectangle is given by its length and its width, both positive decimal numbers. Return its area and its perimeter, in that order, each shown with six digits after the decimal point.',
    inputFormat: 'length and width: positive numbers up to 10000, each with at most three digits after the point here.',
    outputFormat: 'Two numbers separated by a space, area first, each with six decimals, such as 7.500000 11.000000.',
    intuition: 'The area is length × width and the perimeter is 2 × (length + width). The only care needed is in the decimals: counting in whole thousandths keeps every step exact.',
    bruteForce: 'Add the four sides one by one for the perimeter and multiply the decimals for the area: O(1), but with floating-point noise.',
    optimal: 'Scale both sides to whole thousandths, multiply and add whole numbers, then divide back: O(1) and exact.',
    edgeCases: ['A square (equal sides) still gives perimeter 4 × side.', 'Very small sides such as 0.001 give an area of 0.000001, the smallest value six decimals can show.', 'The largest sides, 10000 × 10000, give an area of 100000000.000000.', 'Whole-number sides must still print six zeros after the point.'],
    mistakes: ['Printing the perimeter before the area.', 'Using length + width as the perimeter (that is only half of it).', 'Printing without fixed precision, which shows 0.030000000000000002 or drops the trailing zeros.'],
    hints: ['How many unit squares fit in the rectangle? How long is its border?', 'Can every number here be written as a whole count of thousandths?'],
    interview: 'Confirm the output order and precision. Mention that floating-point products of decimals carry small errors and that fixed-point (scaled integer) arithmetic avoids them when the number of decimals is bounded.',
  },
  examples: [
    { name: 'Whole sides', raw: { length: '5', width: '3' }, why: 'Area 15 and perimeter 16, still printed with six decimals.' },
    { name: 'Binary-unfriendly decimals', raw: { length: '0.1', width: '0.3' }, why: 'The float product is 0.030000000000000002; the thousandths method gives exactly 0.03.' },
    { name: 'Square', raw: { length: '2.5', width: '2.5' }, why: 'Equal sides: area 6.25 and perimeter 10.' },
    { name: 'Smallest sides', raw: { length: '0.001', width: '0.001' }, why: 'The area is one millionth, the last digit six decimals can show.' },
    { name: 'Largest sides', raw: { length: '10000', width: '10000' }, why: 'The area reaches 10⁸ and the scaled product 10¹⁴, still exact.' },
  ],
  generate(rand) {
    const side = (): string => {
      const whole = rand() < 0.2 ? 0 : rand() < 0.6 ? randInt(rand, 1, 20) : randInt(rand, 1, 9999);
      const places = randInt(rand, 0, 3);
      const frac = places === 0 ? '' : `.${S(randInt(rand, 0, 10 ** places - 1)).padStart(places, '0')}`;
      const text = `${S(whole)}${frac}`;
      return Number(text) > 0 ? text : '0.5';
    };
    return { length: side(), width: side() };
  },
});
