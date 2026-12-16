import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number;
  readonly b: number;
  readonly c: number;
}

const LIM = 100;

const header = solveNote(
  'returns the two roots of a·x² + b·x + c = 0 as text with two decimals, real roots smallest first, complex roots as re+i·im then re-i·im',
  'the coefficients a, b and c',
  'A plain function: a fixed formula with one branch, no state to keep.',
  'Any closed-form answer that must be printed with a fixed number of decimals.',
);

/** Two decimals, with "-0.00" written as "0.00". */
function two(x: number): string {
  const t = x.toFixed(2);
  return t === '-0.00' ? '0.00' : t;
}

export const findRootsOfAQuadraticEquation = problem<In, string[]>({
  id: 'find-roots-of-a-quadratic-equation',
  title: 'Find Roots of a Quadratic Equation',
  source: restCredit(1034, 'Find Roots of a Quadratic Equation', [tufPage('find-roots-of-a-quadratic-equation', 'Find Roots of a Quadratic Equation')]),
  family: 'math',
  catalogueIds: ['t1034'],
  fields: [
    { name: 'a', label: 'a (x² coefficient)', hint: `A whole number from -${String(LIM)} to ${String(LIM)}, not 0.` },
    { name: 'b', label: 'b (x coefficient)', hint: `A whole number from -${String(LIM)} to ${String(LIM)}.` },
    { name: 'c', label: 'c (constant)', hint: `A whole number from -${String(LIM)} to ${String(LIM)}.` },
  ],
  limits: `a, b, c whole numbers from -${String(LIM)} to ${String(LIM)}, a ≠ 0. (The original takes decimals from -1000 to 1000; whole numbers keep the discriminant exact. Each part is rounded to two decimals and "-0.00" is written "0.00".)`,
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', -LIM, LIM);
    if (!a.ok) return a;
    if (a.input === 0) return err('a', 'a must not be 0, or the equation is not quadratic.');
    const b = intValue(raw['b'], 'b', -LIM, LIM);
    if (!b.ok) return b;
    const c = intValue(raw['c'], 'c', -LIM, LIM);
    if (!c.ok) return c;
    return { ok: true, input: { a: a.input, b: b.input, c: c.input } };
  },
  oracle({ a, b, c }) {
    const disc = b * b - 4 * a * c;
    if (disc < 0) {
      const re = two(-b / (2 * a));
      const im = two(Math.sqrt(-disc) / (2 * Math.abs(a)));
      return [`${re}+i${im}`, `${re}-i${im}`];
    }
    const r1 = (-b - Math.sqrt(disc)) / (2 * a);
    const r2 = (-b + Math.sqrt(disc)) / (2 * a);
    return (r1 <= r2 ? [r1, r2] : [r2, r1]).map(two);
  },
  format: (o) => o.join(', '),
  pic(v, input) {
    const show = (x: unknown): string => (x === undefined ? '' : typeof x === 'number' ? (Number.isInteger(x) ? S(x) : x.toFixed(4)) : Array.isArray(x) ? x.map((y) => (typeof y === 'number' ? y.toFixed(4) : S(y))).join(', ') : S(x));
    const rows: Array<[string, string]> = [
      ['a', S(input.a)],
      ['b', S(input.b)],
      ['c', S(input.c)],
    ];
    for (const k of ['d', 's', 'sign', 'roots', 'r', 'small', 'large', 're', 'im', 'reText', 'out']) {
      if (v[k] !== undefined && typeof v[k] !== 'function') rows.push([k === 'd' ? 'd = b² - 4ac' : k, show(v[k])]);
    }
    return gridViz(rows.map((r) => [r[1]]), { rowLabels: rows.map((r) => r[0]), colLabels: ['value'], depsLabel: 'worked out so far' });
  },
  brute: {
    name: 'Compute both roots, sort them, then tidy the text',
    idea: 'Find the discriminant. If it is not negative, apply the formula once with + and once with − the square root, sort the two values so the smaller comes first, and print each with two decimals. Otherwise print the real and imaginary parts.',
    watch: ['d', 'roots', 'sign', 'r', 't', 'out', 're', 'im', 'reText'],
    listing: `function solve({ a, b, c }) {
  const d = b * b - 4 * a * c;
  const out = [];
  if (d >= 0) {
    const roots = [];
    for (const sign of [1, -1]) {
      roots.push((-b + sign * Math.sqrt(d)) / (2 * a));
    }
    roots.sort((x, y) => x - y);
    for (const r of roots) {
      const t = r.toFixed(2);
      out.push(t === '-0.00' ? '0.00' : t);
    }
  } else {
    const re = (-b / (2 * a)).toFixed(2);
    const im = (Math.sqrt(-d) / (2 * Math.abs(a))).toFixed(2);
    const reText = re === '-0.00' ? '0.00' : re;
    out.push(reText + '+i' + im);
    out.push(reText + '-i' + im);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Computes the discriminant d = b² - 4ac.', 'Its sign decides whether the roots are real (d ≥ 0) or complex (d < 0).', 'Whole-number arithmetic, so d is exact.', 'Computing the square root first would fail for negative d.', 'The first step of every quadratic formula solution.'),
      N(3, 'Creates the list of answer texts.', 'Both branches below fill it with two texts.', 'An empty array that ends up holding exactly two texts.', 'Returning straight from each branch avoids it; the optimal version does.', 'Collecting output before returning it.'),
      N(4, 'Checks whether the roots are real.', 'A non-negative discriminant has a real square root.', 'Tests d >= 0; d = 0 means one repeated root.', 'Testing d > 0 would push d = 0 into the complex branch by mistake.', 'Splitting real and complex cases.'),
      N(5, 'Creates a list for the two numeric roots.', 'They are sorted before being written as text.', 'An empty array for the two numeric root values.', 'Two named variables would avoid the list but need a compare-and-swap.', 'Gathering values to sort.'),
      N(6, 'Tries the plus sign, then the minus sign.', 'The formula gives one root with + and the other with − the square root.', 'A for...of loop over the two signs 1 and -1.', 'Writing the formula out twice does the same.', 'Applying a ± formula.'),
      N(7, 'Computes one root and stores it.', 'This is the quadratic formula (-b ± √d) / 2a.', 'sign × √d picks the + or − version.', 'Some solvers use a cancellation-free form for accuracy; at this size it changes nothing.', 'Evaluating a closed-form solution.'),
      N(9, 'Sorts the two roots, smallest first.', 'When a is negative the + version gives the smaller root, so the order is not fixed.', 'A numeric compare x - y.', 'Choosing the order from the sign of a avoids the sort; the optimal version does.', 'Putting results into a defined order.'),
      N(10, 'Visits each root in order.', 'Each one is written as text with two decimals.', 'A for...of loop over the sorted list.', 'roots.map would do it in one line.', 'Formatting a list of results.'),
      N(11, 'Writes the root with two decimals.', 'The answer is wanted to two decimal places.', 'toFixed(2) rounds and returns text.', 'Math.round(r * 100) / 100 rounds but loses trailing zeros.', 'Fixed-decimal output.'),
      N(12, 'Stores the text, writing "-0.00" as "0.00".', 'A tiny negative value rounds to "-0.00", which should read as zero.', 'A conditional expression swaps the one bad text.', 'Adding 0 first fixes -0 but not -0.001.', 'Cleaning up rounded output.'),
      N(15, 'Computes the real part, -b / 2a, as text.', 'Both complex roots share this real part.', 'toFixed(2) gives two decimals.', 'Computing it as a number first and formatting later is the same.', 'Complex roots of a real quadratic.'),
      N(16, 'Computes the imaginary part, √(-d) / 2|a|, as text.', 'The roots are re ± i·im; using |a| keeps im positive so the signs below are right.', '-d is positive here, so the square root exists.', 'Dividing by 2a and taking the absolute value afterwards is the same.', 'Splitting a complex number into parts.'),
      N(17, 'Writes the real part "-0.00" as "0.00".', 'When b is 0 the real part is zero and may carry a minus sign.', 'A conditional expression.', 'The imaginary part is always positive, so it needs no fix.', 'Cleaning up rounded output.'),
      N(18, 'Stores the root with the plus sign.', 'The root with positive imaginary part comes first.', 'Text concatenation: real part, "+i", imaginary part.', 'A template string gives the same text.', 'Printing a complex number.'),
      N(19, 'Stores the root with the minus sign.', 'Complex roots of a real equation come in such a pair.', 'Same text with "-i".', 'Nothing simpler writes the conjugate.', 'Printing a conjugate pair.'),
      N(21, 'Returns the two texts.', 'Both branches put exactly two texts in out.', 'out holds the roots in the agreed order.', 'Returning numbers would lose the fixed two decimals.', 'The end of a formula-based answer.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A fixed number of arithmetic steps, one square root and a sort of two values, whatever the coefficients.' },
  },
  optimal: {
    name: 'Pick the order from the sign of a',
    idea: 'With s = √d, the root (-b - s) / 2a is the smaller one when a is positive and the larger when a is negative. Choosing the order from the sign of a removes the sort; a one-line formatter handles the two decimals and the "-0.00" case.',
    watch: ['d', 're', 'im', 's', 'small', 'large'],
    listing: `function solve({ a, b, c }) {
  const d = b * b - 4 * a * c;
  const show = (x) => (x.toFixed(2) === '-0.00' ? '0.00' : x.toFixed(2));
  if (d < 0) {
    const re = show(-b / (2 * a));
    const im = show(Math.sqrt(-d) / (2 * Math.abs(a)));
    return [re + '+i' + im, re + '-i' + im];
  }
  const s = Math.sqrt(d);
  const small = a > 0 ? (-b - s) / (2 * a) : (-b + s) / (2 * a);
  const large = a > 0 ? (-b + s) / (2 * a) : (-b - s) / (2 * a);
  return [show(small), show(large)];
}`,
    notes: [
      header,
      N(2, 'Computes the discriminant d = b² - 4ac.', 'Its sign says whether the roots are real or complex.', 'Exact whole-number arithmetic.', 'Nothing cheaper tells the two cases apart.', 'The first step of the quadratic formula.'),
      N(3, 'Defines a formatter for two decimals.', 'Every number in the answer is written the same way, including the "-0.00" fix.', 'An arrow function calling toFixed(2) and swapping "-0.00" for "0.00".', 'Repeating the toFixed logic at each use would be longer and easier to get wrong.', 'Keeping one output rule in one place.'),
      N(4, 'Checks whether the roots are complex.', 'A negative discriminant has no real square root.', 'Tests d < 0; d = 0 falls through to the real case.', 'Handling the real case first is equally valid.', 'Branching on the discriminant.'),
      N(5, 'Computes the shared real part, -b / 2a.', 'Both complex roots have this real part.', 'show formats it with two decimals.', 'Computing it without show would leave "-0.00" possible.', 'Complex roots of a real quadratic.'),
      N(6, 'Computes the imaginary part, √(-d) / 2|a|.', 'Dividing by |a| keeps it positive, so the + root really has the positive imaginary part.', '-d is positive here.', 'Dividing by 2a could flip the sign and swap the two texts.', 'Complex roots of a real quadratic.'),
      N(7, 'Returns the conjugate pair, positive imaginary part first.', 'That is the agreed order for complex roots.', 'Two concatenated texts.', 'Template strings give the same text.', 'Printing complex roots.'),
      N(9, 'Takes the square root of the discriminant once.', 'Both real roots use it.', 'Math.sqrt of a non-negative whole number.', 'Calling Math.sqrt in each formula repeats the work.', 'Reusing a shared sub-result.'),
      N(10, 'Picks the smaller root from the sign of a.', 'Dividing by a positive 2a keeps the order of -b - s and -b + s; a negative 2a reverses it.', 'A conditional expression chooses the matching formula.', 'Sorting the two roots also works; the brute version does.', 'Using a sign to know an order without comparing.'),
      N(11, 'Picks the larger root the same way.', 'It is the other formula of the pair.', 'The mirror image of the line above.', 'Math.max of the two roots is another option.', 'Using a sign to know an order without comparing.'),
      N(12, 'Returns both real roots as text, smallest first.', 'show gives each two decimals.', 'An array of two texts; equal roots give the same text twice.', 'Returning numbers would lose the fixed decimals.', 'The end of a formula-based answer.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A few multiplications, one square root and one division per root, whatever the coefficients.' },
  },
  teaching: {
    statement: 'Given the coefficients a, b and c of a·x² + b·x + c = 0 (a not zero), return its two roots as text with two decimals. Real roots come smallest first. If the roots are complex, write them as re+i·im and re-i·im, the one with the plus sign first.',
    inputFormat: 'a, b, c: whole numbers, with a ≠ 0.',
    outputFormat: 'Two texts, such as "-1.00" and "2.50", or "0.50+i1.25" and "0.50-i1.25".',
    intuition: 'The quadratic formula gives x = (-b ± √d) / 2a with d = b² - 4ac. If d is negative, √d is imaginary: the roots share the real part -b/2a and have imaginary parts ±√(-d)/2|a|.',
    bruteForce: 'Compute both roots with the formula, sort them, then format: O(1).',
    optimal: 'Compute both roots and choose their order from the sign of a, with one formatter: O(1).',
    edgeCases: ['d = 0: one repeated root, written twice.', 'Negative a, b or c: with a < 0, the + formula gives the smaller root.', 'b = 0 with complex roots: the real part is zero and must print as 0.00, not -0.00.', 'c = 0: one root is exactly 0.'],
    mistakes: ['Dividing by 2 and then multiplying by a (writing / 2 * a) instead of dividing by 2a.', 'Taking Math.sqrt of a negative discriminant, which gives NaN.', 'Assuming the - formula always gives the smaller root, which fails when a < 0.'],
    hints: ['What does the sign of b² - 4ac tell you?', 'If you divide two numbers by a negative value, what happens to their order?'],
    interview: 'Confirm the output format (decimals, order, how complex roots are written). Mention the discriminant cases and, for big values, the cancellation-free form x₁ = (-b - sign(b)·√d) / 2a, x₂ = c / (a·x₁).',
  },
  examples: [
    { name: 'Two whole-number roots', raw: { a: '1', b: '-1', c: '-12' }, why: 'd = 49, so the roots are -3 and 4, smallest first.' },
    { name: 'Negative a', raw: { a: '-1', b: '2', c: '8' }, why: 'd = 36; with a < 0 the + formula gives the smaller root: -2.00, then 4.00.' },
    { name: 'Repeated root', raw: { a: '1', b: '-6', c: '9' }, why: 'd = 0, so 3.00 is written twice.' },
    { name: 'Complex roots', raw: { a: '2', b: '2', c: '5' }, why: 'd = -36: real part -0.50, imaginary part 1.50.' },
    { name: 'Complex, zero real part', raw: { a: '1', b: '0', c: '4' }, why: 'Roots ±2i; the real part prints as 0.00.' },
    { name: 'Roots that are not whole', raw: { a: '3', b: '1', c: '-1' }, why: 'd = 13, an irrational square root, rounded to two decimals.' },
  ],
  generate(rand) {
    const r = rand() < 0.5 ? 10 : LIM;
    let a = randInt(rand, -r, r);
    if (a === 0) a = 1;
    return { a: S(a), b: S(randInt(rand, -r, r)), c: S(randInt(rand, -r, r)) };
  },
});
