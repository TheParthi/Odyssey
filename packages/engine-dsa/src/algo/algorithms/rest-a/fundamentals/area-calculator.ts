import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly r: number;
  readonly l: number;
  readonly b: number;
}

const header = solveNote(
  'returns the whole-number area of a circle of radius r (pi taken as 3.14) and of an l by b rectangle',
  'r, l and b',
  'One function name that does two jobs, chosen by how many measurements it is given.',
  'Overloaded helpers in C++ or Java: one name, different parameter lists, the compiler picks the version.',
);

function cellText(x: unknown): string {
  if (typeof x === 'number') return S(x);
  if (Array.isArray(x)) return x.map((y) => S(y)).join(', ');
  return '';
}

/** The inputs and the values computed so far, one row each. */
function table(v: Readonly<Record<string, unknown>>, input: In, names: ReadonlyArray<string>): Viz {
  const rows = [[S(input.r)], [S(input.l)], [S(input.b)], ...names.map((n) => [cellText(v[n])])];
  return gridViz(rows, {
    rowLabels: ['r', 'l', 'b', ...names],
    colLabels: ['value'],
    tones: rows.map((r, k) => [k < 3 ? ('plain' as const) : r[0] === '' ? ('muted' as const) : ('on' as const)]),
    depsLabel: 'the first three rows are the inputs; the rest are computed as the listing runs',
  });
}

export const areaCalculator = problem<In, number[]>({
  id: 'area-calculator',
  title: 'Area Calculator',
  source: restCredit(1219, 'Area Calculator', [tufPage('polymorphism-1', 'Area Calculator')]),
  family: 'math',
  catalogueIds: ['t1219'],
  fields: [
    { name: 'r', label: 'Radius r', hint: 'A whole number from 0 to 100.' },
    { name: 'l', label: 'Length l', hint: 'A whole number from 0 to 100.' },
    { name: 'b', label: 'Breadth b', hint: 'A whole number from 0 to 100.' },
  ],
  limits: 'r, l and b are whole numbers from 0 to 100, as in the original.',
  parse(raw): Parsed<In> {
    const r = intValue(raw['r'], 'r', 0, 100);
    if (!r.ok) return r;
    const l = intValue(raw['l'], 'l', 0, 100);
    if (!l.ok) return l;
    const b = intValue(raw['b'], 'b', 0, 100);
    if (!b.ok) return b;
    return { ok: true, input: { r: r.input, l: l.input, b: b.input } };
  },
  oracle({ r, l, b }) {
    const circle = Math.floor(3.14 * r * r + 1e-9);
    const rectangle = l * b;
    return [circle, rectangle];
  },
  format: (o) => `${S(o[0])}\n${S(o[1])}`,
  pic(v, input) {
    return table(v, input, ['sides', 'circle', 'rect']);
  },
  brute: {
    name: 'Build each area by repeated addition',
    idea: 'An area is a sum of strips. Add one strip of 3.14 times r for each of the r rows of the circle formula (counted in hundredths so no fraction appears), and add l once for each of the b columns of the rectangle. It is correct but takes r + b additions instead of two multiplications.',
    watch: ['hundredths', 'row', 'circle', 'rect', 'col'],
    pic(v, input) {
      return table(v, input, ['hundredths', 'row', 'circle', 'rect', 'col']);
    },
    listing: `function solve({ r, l, b }) {
  let hundredths = 0;
  for (let row = 0; row < r; row++) {
    hundredths += 314 * r;
  }
  const circle = Math.floor(hundredths / 100);
  let rect = 0;
  for (let col = 0; col < b; col++) {
    rect += l;
  }
  return [circle, rect];
}`,
    notes: [
      header,
      N(2, 'Starts the circle\'s area at zero, counted in hundredths of a unit.', 'Pi is 3.14, and counting hundredths keeps every partial sum a whole number.', 'One unit of area is 100 hundredths, so 3.14 becomes 314.', 'Adding 3.14 directly would pile up tiny floating-point errors.', 'Working in a smaller whole unit (cents, hundredths) to avoid fractions.'),
      N(3, 'Repeats once for each of the r rows of the circle formula.', 'pi times r times r is r copies of pi times r, so r additions build it.', 'row counts from 0 up to r - 1; with r = 0 the loop never runs.', 'A multiplication does the same in one step, which the optimal version uses.', 'Seeing multiplication as repeated addition, the slow but obvious way.'),
      N(4, 'Adds one strip of 314 times r hundredths.', 'Each strip is one copy of pi times r, measured in hundredths.', '314 * r is a whole number, so the running total stays exact.', 'Adding 314 alone r times per strip would need a second, nested loop.', 'Accumulating a sum in a loop.'),
      N(6, 'Turns the hundredths into whole units, dropping the fraction.', 'The answer is a whole number with the fractional part cut off, not rounded.', 'Dividing by 100 and taking Math.floor truncates, as the area is never negative.', 'Math.round would give a different answer whenever the fraction is .5 or more.', 'Converting a count of small units back to the main unit.'),
      N(7, 'Starts the rectangle\'s area at zero.', 'The rectangle is built by addition too, one column at a time.', 'A running total that the next loop grows.', 'Starting at l and looping b - 1 times would break when b is 0.', 'Setting up an accumulator before a loop.'),
      N(8, 'Repeats once for each of the b columns of the rectangle.', 'l times b is b copies of l, so b additions build the area.', 'col counts from 0 to b - 1; with b = 0 the area stays 0.', 'Looping over l and adding b gives the same total.', 'Repeated addition as a stand-in for a product.'),
      N(9, 'Adds one column of length l to the rectangle\'s area.', 'Each column of the rectangle contributes l unit squares.', 'rect grows by l on every pass of the loop.', 'Adding 1 for each unit square would need l times b steps.', 'Accumulating a total column by column.'),
      N(11, 'Returns the circle\'s area first, then the rectangle\'s.', 'The output lists the circle\'s result and then the rectangle\'s.', 'A two-element array keeps them in output order.', 'Returning an object with named fields would read just as well.', 'Returning two results from one function.'),
    ],
    complexity: { time: 'O(r + b)', space: 'O(1)', reason: 'One addition per row of the circle and one per column of the rectangle, with two running totals.' },
  },
  optimal: {
    name: 'One overloaded area function, picked by argument count',
    idea: 'Write one function named area. Given one measurement it is a radius and returns floor(3.14 times r squared); given two it is a rectangle and returns l times b. C++ does this with two overloads; JavaScript checks how many arguments arrived.',
    watch: ['sides', 'circle', 'rect'],
    listing: `function solve({ r, l, b }) {
  function area(...sides) {
    if (sides.length === 1) {
      return Math.floor(314 * sides[0] * sides[0] / 100);
    }
    return sides[0] * sides[1];
  }
  const circle = area(r);
  const rect = area(l, b);
  return [circle, rect];
}`,
    notes: [
      header,
      N(2, 'Enters area with all its arguments collected in the array sides.', 'One name has to serve both shapes, so it must see how many values it got.', 'The rest parameter ...sides gathers every argument into one array.', 'C++ would declare two functions, area(int r) and area(int l, int b).', 'Overloading by number of parameters, emulated in a dynamic language.'),
      N(3, 'Checks whether exactly one measurement was given.', 'One measurement means a radius, so the circle formula applies.', 'sides.length is the number of arguments the caller passed.', 'Checking the length is clearer than checking whether sides[1] is undefined.', 'Choosing behaviour by the shape of the call.'),
      N(4, 'Returns the circle\'s area: 314 times r squared, over 100, rounded down.', 'Pi is 3.14 and the fraction is dropped, so the result is a whole number.', 'Multiplying by 314 first keeps everything whole until the final division.', 'Math.floor(3.14 * r * r) also works but goes through floating-point numbers.', 'Exact arithmetic with a scaled constant.'),
      N(6, 'Returns the rectangle\'s area, length times breadth.', 'Two measurements mean a rectangle, whose area is their product.', 'sides[0] is l and sides[1] is b; both are whole numbers.', 'No rounding is needed because the product of whole numbers is whole.', 'The general branch after the special case has been handled.'),
      N(8, 'Calls area with one value, the radius, and keeps the circle\'s area.', 'This is the one-argument overload: the circle.', 'area(r) collects [r] into sides and takes the first branch.', 'Naming the result circle makes the output line easy to read.', 'Calling an overloaded function in its first form.'),
      N(9, 'Calls area with two values and keeps the rectangle\'s area.', 'This is the two-argument overload: the rectangle.', 'area(l, b) collects [l, b] into sides and skips the first branch.', 'The same name is reused; only the number of arguments changed.', 'Calling an overloaded function in its second form.'),
      N(10, 'Returns the circle\'s area first, then the rectangle\'s.', 'The output prints the circle\'s result before the rectangle\'s.', 'A two-element array keeps the results in output order.', 'Printing inside area would mix computing with output.', 'Keeping computation separate from printing.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Each area is one multiplication (and one division for the circle), whatever the measurements are.' },
  },
  teaching: {
    statement: 'Write a function named area that works for two shapes. Called with one whole number r it returns the area of a circle of radius r, using 3.14 for pi and dropping any fractional part. Called with two whole numbers l and b it returns the area of an l by b rectangle. Show the circle\'s area for the given r and then the rectangle\'s area for the given l and b.',
    inputFormat: 'r: the radius, a whole number from 0 to 100. l: the rectangle\'s length, 0 to 100. b: its breadth, 0 to 100.',
    outputFormat: 'Two lines: the circle\'s area (a whole number, fraction dropped), then the rectangle\'s area.',
    intuition: 'Both jobs are "area", so one name fits; the number of measurements tells which shape is meant. In C++ that is function overloading: the compiler picks the version whose parameter list matches the call.',
    bruteForce: 'Build each area by repeated addition: r strips of 3.14 times r for the circle and b columns of l for the rectangle. Correct, but it takes r + b steps.',
    optimal: 'area(r) returns floor(314 * r * r / 100) and area(l, b) returns l * b. Each call is a single formula, constant time.',
    edgeCases: ['r = 0: the circle\'s area is 0.', 'l or b = 0: the rectangle\'s area is 0.', 'A fractional circle area such as 3.14 for r = 1 is cut down to 3, not rounded.', 'The largest values, r = 100 and l = b = 100, give 31400 and 10000.'],
    mistakes: ['Rounding the circle\'s area instead of dropping the fraction: r = 3 gives 28.26, which must print 28.', 'Using a more precise pi (such as Math.PI) when 3.14 is required.', 'Overloading on return type alone in C++, which is not allowed: the parameter lists must differ.'],
    hints: ['How can one function name tell a circle call from a rectangle call?', 'What should happen to 0.26 of a unit in the circle\'s area?', 'Can you compute 3.14 times r squared without using a fraction at all?'],
    interview: 'This is a polymorphism warm-up: name compile-time polymorphism (overloading) and mention that it is resolved by the parameter list. Point out the truncation rule and the floating-point trap, and how scaling by 100 avoids it.',
  },
  examples: [
    { name: 'Small shapes', raw: { r: '3', l: '4', b: '5' }, why: 'The circle is 28.26, cut to 28; the rectangle is 20.' },
    { name: 'Zero radius and zero breadth', raw: { r: '0', l: '7', b: '0' }, why: 'The edge case of zero measurements: both areas are 0 and both loops of the brute force are skipped.' },
    { name: 'Unit circle', raw: { r: '1', l: '1', b: '9' }, why: 'The circle\'s area 3.14 becomes 3; the rectangle is 9.' },
    { name: 'Largest values', raw: { r: '100', l: '100', b: '100' }, why: 'The top of every range: 31400 and 10000.' },
  ],
  generate(rand) {
    const pick = (): number => (rand() < 0.2 ? 0 : rand() < 0.7 ? randInt(rand, 1, 12) : randInt(rand, 13, 100));
    return { r: S(pick()), l: S(pick()), b: S(pick()) };
  },
});
