import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly A: string;
  readonly B: string;
}

const NUMBER = /^-?\d{1,3}(\.\d{1,2})?$/;

const header = solveNote(
  'adds A and B, giving a whole-number sum when both are whole and a two-decimal sum otherwise',
  'A and B, each kept as the text it was written as',
  'The text is kept so the code can tell 5 from 5.0, the difference that picks the kind of sum.',
  'Overloaded arithmetic helpers: one name, an int version and a floating-point version.',
);

function cellText(x: unknown): string {
  if (typeof x === 'number' || typeof x === 'boolean') return S(x);
  if (typeof x === 'string') return `"${x}"`;
  return '';
}

/** The inputs and every computed value, one row each. */
function table(v: Readonly<Record<string, unknown>>, input: In, names: ReadonlyArray<string>): Viz {
  const rows = [[`"${input.A}"`], [`"${input.B}"`], ...names.map((n) => [cellText(v[n])])];
  return gridViz(rows, {
    rowLabels: ['A', 'B', ...names],
    colLabels: ['value'],
    tones: rows.map((r, k) => [k < 2 ? ('plain' as const) : r[0] === '' ? ('muted' as const) : ('on' as const)]),
    depsLabel: 'A and B are the inputs as written; the other rows are computed as the listing runs',
  });
}

function parseOne(raw: string | undefined, field: string): Parsed<string> {
  const t = (raw ?? '').trim();
  if (t === '') return err(field, `${field} is empty: enter a number such as 7 or -2.5.`);
  if (!NUMBER.test(t)) return err(field, `${field} must be a number like 12, -3 or 4.75 (at most two digits after the point).`);
  const x = Number(t);
  if (x < -100 || x > 100) return err(field, `${field} is ${t}, outside -100 to 100.`);
  return { ok: true, input: t };
}

/** Exact hundredths from the text, by splitting on the decimal point. */
function hundredthsOf(t: string): number {
  const neg = t.startsWith('-');
  const body = neg ? t.slice(1) : t;
  const [whole = '0', frac = ''] = body.split('.');
  const h = parseInt(whole, 10) * 100 + parseInt((frac + '00').slice(0, 2), 10);
  return neg ? -h : h;
}

export const smartSum = problem<In, string>({
  id: 'smart-sum',
  title: 'Smart Sum',
  source: restCredit(1220, 'Smart Sum', [tufPage('polymorphism-2', 'Smart Sum')]),
  family: 'math',
  catalogueIds: ['t1220'],
  fields: [
    { name: 'A', label: 'A', hint: 'A number from -100 to 100: whole (7) or with up to two decimals (7.25).' },
    { name: 'B', label: 'B', hint: 'A number from -100 to 100: whole (-3) or with up to two decimals (-3.5).' },
  ],
  limits: 'A and B are from -100 to 100, as in the original. Odyssey\'s own rules (the source does not fix them): a number written with a decimal point counts as decimal, decimals have at most two digits after the point, a decimal sum is printed with exactly two decimals, and a whole number mixed with a decimal is added as decimals.',
  parse(raw): Parsed<In> {
    const a = parseOne(raw['A'], 'A');
    if (!a.ok) return a;
    const b = parseOne(raw['B'], 'B');
    if (!b.ok) return b;
    return { ok: true, input: { A: a.input, B: b.input } };
  },
  oracle({ A, B }) {
    if (/\./.test(A + B)) {
      const cents = hundredthsOf(A) + hundredthsOf(B);
      return (cents / 100).toFixed(2);
    }
    return S(parseInt(A, 10) + parseInt(B, 10));
  },
  format: (o) => o,
  pic(v, input) {
    return table(v, input, ['x', 'y', 'cents', 'sign', 'abs']);
  },
  brute: {
    name: 'Add as floating point, then choose how to print',
    idea: 'Turn both texts into ordinary floating-point numbers and add them. Then look at the texts: if neither had a decimal point print the sum as a whole number, otherwise print it to two decimals. It works here because toFixed hides the tiny binary error, but the sum itself is inexact (0.1 + 0.2 is not exactly 0.3).',
    watch: ['total', 'isDecimal'],
    pic(v, input) {
      return table(v, input, ['total', 'isDecimal']);
    },
    listing: `function solve({ A, B }) {
  const total = Number(A) + Number(B);
  const isDecimal = A.includes('.') || B.includes('.');
  if (!isDecimal) {
    return String(total);
  }
  return total.toFixed(2);
}`,
    notes: [
      header,
      N(2, 'Converts both texts to numbers and adds them as floating point.', 'One addition serves both cases; the kind of sum only changes how it is printed.', 'Number("2.5") is 2.5; the sum is a double, which may carry a tiny binary error.', 'This ignores the types until the end, which the optimal version does not.', 'A quick first attempt when the inputs are small and exactness is loose.'),
      N(3, 'Decides whether the sum is decimal: either text has a decimal point.', 'Whole numbers print as whole numbers; any decimal input makes it a decimal sum.', 'includes(\'.\') looks for the decimal point in each text.', 'Checking Number.isInteger(total) would call 2.5 + 2.5 whole, which is wrong.', 'Picking behaviour from how a value was written, not just its value.'),
      N(4, 'Checks whether both inputs were whole numbers.', 'Whole inputs need a whole-number sum with no decimal places.', 'isDecimal is false only when neither text has a point.', 'Testing the whole case first keeps the decimal case as the fall-through.', 'Branching on the kind of value.'),
      N(5, 'Returns the sum as a whole number.', 'Adding two whole numbers below 100 is exact even in floating point.', 'String(total) prints 7 rather than 7.00.', 'toFixed(0) would also work but reads as a rounding step.', 'Printing an integer result.'),
      N(7, 'Returns the sum with exactly two decimals.', 'A decimal sum is shown to two places, the precision of the inputs.', 'toFixed(2) rounds the double to two places, hiding any tiny error.', 'Printing total directly could show 0.30000000000000004.', 'Formatting a floating-point result for display.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One addition, one check of two short texts and one formatting call, whatever the inputs.' },
  },
  optimal: {
    name: 'Two overloads: an integer sum and an exact decimal sum',
    idea: 'Keep one function per kind, as C++ overloading would. Whole inputs go to sumInts, a plain integer addition. Decimal inputs go to sumDecimals, which counts in hundredths so the addition is exact, then writes the result with two decimals by hand.',
    watch: ['x', 'y', 'cents', 'sign', 'abs'],
    listing: `function solve({ A, B }) {
  function sumInts(x, y) {
    return x + y;
  }
  function sumDecimals(x, y) {
    const cents = Math.round(x * 100) + Math.round(y * 100);
    const sign = cents < 0 ? '-' : '';
    const abs = Math.abs(cents);
    return sign + Math.floor(abs / 100) + '.' + String(abs % 100).padStart(2, '0');
  }
  if (A.includes('.') || B.includes('.')) {
    return sumDecimals(Number(A), Number(B));
  }
  return String(sumInts(Number(A), Number(B)));
}`,
    notes: [
      header,
      N(2, 'Enters sumInts, the version for two whole numbers.', 'Whole numbers need nothing more than plain integer addition.', 'x and y arrive as whole numbers converted from the texts.', 'In C++ this would be int sumValues(int x, int y).', 'The integer overload of an overloaded function.'),
      N(3, 'Returns the integer sum.', 'The sum of two whole numbers is whole, with no decimals to print.', 'A plain + on two whole numbers is exact.', 'No rounding or formatting is needed in this version.', 'The simplest overload: one operation.'),
      N(5, 'Enters sumDecimals, the version for decimal inputs.', 'Decimal sums must be exact and printed with two places.', 'x and y arrive as numbers with up to two decimals.', 'In C++ this would be double sumValues(double x, double y).', 'The floating-point overload of an overloaded function.'),
      N(6, 'Adds the two values as whole numbers of hundredths.', 'Binary fractions cannot hold 0.1 exactly; whole hundredths have no such error.', 'Math.round(x * 100) turns 2.35 into 235 even if x * 100 is 234.99999.', 'Adding x + y first would add the binary errors of both values.', 'Money and other fixed-precision sums: count cents, not dollars.'),
      N(7, 'Remembers the sign of the sum.', 'The digits are written from the size of the number; the sign goes in front.', 'A ternary picks "-" for a negative sum and nothing otherwise.', 'Dividing a negative number directly would round the whole part the wrong way.', 'Formatting signed numbers by handling the sign separately.'),
      N(8, 'Takes the size of the sum, without its sign.', 'Whole part and hundredths are easiest to split from a non-negative number.', 'Math.abs drops the sign; the sign is already saved.', 'Working with -5 % 100 in JavaScript would give -5, which pads badly.', 'Splitting digits from a non-negative value.'),
      N(9, 'Writes the sum as sign, whole part, a point and two hundredths digits.', 'A decimal sum is shown with exactly two decimals.', 'abs / 100 floored is the whole part; abs % 100 padded to two digits is the rest.', 'toFixed would do it too, but building it shows the result is exact by design.', 'Printing a fixed-point number without floating-point rounding.'),
      N(11, 'Checks whether either input was written as a decimal.', 'A decimal point in either text means the decimal overload is the right one.', 'includes(\'.\') looks for the point in A and then in B.', 'C++ picks the overload from the declared types; here the text plays that role.', 'Choosing an overload by the kind of the arguments.'),
      N(12, 'Returns the exact two-decimal sum from sumDecimals.', 'Decimal inputs need the decimal version of the sum.', 'Number converts each text to its value before the call.', 'Passing the texts would need sumDecimals to parse them itself.', 'Dispatching to the overload that matches the inputs.'),
      N(14, 'Returns the integer sum from sumInts as text.', 'Both inputs were whole, so the integer version applies.', 'Number converts the texts; String prints the whole-number result.', 'Calling sumDecimals here would print 7.00 instead of 7.', 'The fall-through case after the decimal check.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One check of two short texts, one addition and a fixed amount of formatting.' },
  },
  teaching: {
    statement: 'Write one function name, sumValues, that adds two numbers A and B in the way their kind demands. If both are whole numbers the result is their whole-number sum. If they are decimals the result is their sum as a decimal, shown with exactly two digits after the point. Given A and B, show the result.',
    inputFormat: 'A and B: numbers from -100 to 100. A number with a decimal point (with one or two digits after it) is a decimal; without one it is a whole number.',
    outputFormat: 'One line: the whole-number sum (such as 7) when both are whole, otherwise the sum with exactly two decimals (such as 7.50).',
    intuition: 'The same operation, adding, needs two versions: an integer one and a decimal one. That is function overloading. The decimal version has one trap: binary floating point cannot store most decimals exactly, so counting in hundredths keeps the sum exact.',
    bruteForce: 'Convert both to floating point, add, and choose the print format from whether a decimal point appeared. Correct for these sizes only because the final rounding to two places hides the binary error.',
    optimal: 'Dispatch to sumInts or sumDecimals. sumInts adds whole numbers. sumDecimals converts each value to whole hundredths, adds exactly, and writes sign, whole part and two hundredths digits. Constant time.',
    edgeCases: ['Negative values, such as -2.5 + 1: the sum is -1.50 with its sign in front.', 'A small negative decimal sum such as -0.05, whose whole part is 0 but still needs the minus sign.', 'Two whole numbers that add to 0 print 0, not 0.00.', 'A whole number with a decimal, such as 3 + 0.5, is added as decimals in this version.'],
    mistakes: ['Printing the raw floating-point sum, which can show 0.30000000000000004.', 'Deciding the kind from the value (2.5 + 2.5 = 5) rather than from the inputs, printing 5 instead of 5.00.', 'Formatting a negative fixed-point number by splitting the signed value, which loses or misplaces the minus sign.'],
    hints: ['How can the code tell that 5 and 5.0 are different kinds of input?', 'Why might adding 0.1 and 0.2 not give exactly 0.3 on a computer?', 'If you count in hundredths, which part of the number is the whole part?'],
    interview: 'Name overloading as compile-time polymorphism: the compiler picks int sumValues(int, int) or double sumValues(double, double) from the argument types. Then mention floating-point representation and fixed-point (cents) arithmetic when exact decimals matter.',
  },
  examples: [
    { name: 'Two whole numbers', raw: { A: '12', B: '-5' }, why: 'Both are whole, so the integer version runs and prints 7.' },
    { name: 'Two decimals', raw: { A: '2.75', B: '1.5' }, why: 'Both are decimals, so the exact hundredths sum 4.25 is printed with two places.' },
    { name: 'Negative decimal sum', raw: { A: '-0.1', B: '0.05' }, why: 'The edge case of negative values: the sum -0.05 needs its minus sign written by hand.' },
    { name: 'A trap for floating point', raw: { A: '0.1', B: '0.2' }, why: 'In binary floating point these add to slightly more than 0.3; both methods still print 0.30.' },
  ],
  generate(rand) {
    const one = (decimal: boolean): string => {
      if (!decimal) return S(randInt(rand, -100, 100));
      const h = randInt(rand, -10000, 10000);
      const t = (Math.abs(h) / 100).toFixed(rand() < 0.3 ? 1 : 2);
      const v = Number(t) === 0 ? t : `${h < 0 ? '-' : ''}${t}`;
      return Number(v) > 100 || Number(v) < -100 ? '1.5' : v;
    };
    const kind = rand();
    if (kind < 0.4) return { A: one(false), B: one(false) };
    if (kind < 0.85) return { A: one(true), B: one(true) };
    return rand() < 0.5 ? { A: one(true), B: one(false) } : { A: one(false), B: one(true) };
  },
});
