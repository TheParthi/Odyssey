import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly exp: number;
}

const LIMIT = 10_000_000;

const header = solveNote(
  'returns N raised to EXP, letting the power function fall back to its default exponent 2 when EXP is -1',
  'n, the base, and exp, the exponent or -1 for "not given"',
  'A function with a default parameter, so a caller may leave the exponent out.',
  'APIs whose common case needs fewer arguments: a default value fills in what the caller skipped.',
);

/** The exponent actually used: -1 stands for "not given", which means the default 2. */
const used = (exp: number): number => (exp === -1 ? 2 : exp);

/** Base, exponent left and the result so far, as boxes. */
function picture(v: Vars, input: In): Viz {
  const result = typeof v['result'] === 'number' ? v['result'] : null;
  const b = typeof v['b'] === 'number' ? v['b'] : input.n;
  const left = typeof v['left'] === 'number' ? v['left'] : typeof v['k'] === 'number' ? used(input.exp) - v['k'] : used(input.exp);
  const values: number[] = result === null ? [b, left] : [b, left, result];
  return arrayViz(values, { marks: result === null ? { base: 0, exp: 1 } : { base: 0, exp: 1, result: 2 }, highlight: result === null ? [] : [2] });
}

export const defaultPower = problem<In, number>({
  id: 'default-power',
  title: 'Default Power',
  source: restCredit(1214, 'Default Power', [tufPage('functions-3', 'Default Power')]),
  family: 'math',
  catalogueIds: ['t1214'],
  fields: [
    { name: 'n', label: 'N', hint: 'The base: a whole number from 0 to 100.' },
    { name: 'exp', label: 'EXP', hint: 'The exponent, 0 to 10, or -1 to leave it out so the default 2 is used. N to that power must be at most 10000000.' },
  ],
  limits: 'N from 0 to 100; EXP from -1 to 10, where -1 means "not given" (use 2); N^EXP at most 10⁷. These are the original limits. 0 to the power 0 is taken as 1.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 0, 100);
    if (!n.ok) return n;
    const exp = intValue(raw['exp'], 'exp', -1, 10);
    if (!exp.ok) return exp;
    let value = 1;
    for (let k = 0; k < used(exp.input); k++) value *= n.input;
    if (value > LIMIT) return err('exp', `${S(n.input)} to the power ${S(used(exp.input))} is ${S(value)}, over the limit of 10000000.`);
    return { ok: true, input: { n: n.input, exp: exp.input } };
  },
  oracle({ n, exp }) {
    return Math.round(Math.pow(n, used(exp)));
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Multiply the base in, once per unit of the exponent',
    idea: 'power(base, e = 2) starts from 1 and multiplies by the base e times. When EXP is -1 the caller leaves the second argument out, so e takes its default value 2 and the function squares N.',
    watch: ['k', 'result'],
    listing: `function solve({ n, exp }) {
  function power(base, e = 2) {
    let result = 1;
    for (let k = 0; k < e; k++) {
      result *= base;
    }
    return result;
  }
  if (exp === -1) {
    return power(n);
  }
  return power(n, exp);
}`,
    notes: [
      header,
      N(2, 'Enters power; e is 2 unless the caller passed an exponent.', 'The task is to give the exponent a default value of 2.', 'In the parameter list, e = 2 is used only when the argument is missing.', 'Checking inside the body whether e was given is the older way.', 'Default parameters for optional settings.'),
      N(3, 'Starts the result at 1.', 'Any number to the power 0 is 1, so 1 is the empty product.', 'Each pass of the loop multiplies one more base in.', 'Starting at base and looping e - 1 times breaks when e is 0.', 'The neutral starting value of a product.'),
      N(4, 'Repeats e times.', 'base to the power e is e copies of base multiplied together.', 'k counts the factors already multiplied in.', 'Halving the exponent, as the optimal approach does, needs fewer passes.', 'Computing a power by repeated multiplication.'),
      N(5, 'Multiplies one more copy of the base in.', 'After k + 1 passes result is base to the power k + 1.', 'result *= base updates the product in place.', 'Math.pow or ** would do it in one call.', 'Accumulating a product in a loop.'),
      N(7, 'Returns the finished power.', 'The task wants the value returned, not printed.', 'result now holds base to the power e.', 'Printing here would leave the caller with nothing to use.', 'Returning a function\'s result.'),
      N(9, 'Checks whether the exponent was left out.', 'Here -1 is the sign for "no exponent given".', 'The sentinel is compared exactly; it is never used as a real exponent.', 'A language with optional arguments lets the caller just omit it.', 'Translating a sentinel value into a missing argument.'),
      N(10, 'Calls power with the base only and returns its value.', 'The exponent is missing, so the default 2 applies.', 'power(n) leaves e undefined, which makes the default kick in.', 'power(n, 2) gives the same number but skips the point of the task.', 'Relying on a default parameter.'),
      N(12, 'Calls power with both arguments and returns its value.', 'A given exponent overrides the default.', 'power(n, exp) sets e to exp, so the default is ignored.', 'One call with exp === -1 ? undefined : exp also works.', 'Overriding a default parameter.'),
    ],
    complexity: { time: 'O(EXP)', space: 'O(1)', reason: 'The loop multiplies once per unit of the exponent, at most 10 times; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Square and multiply (binary exponentiation)',
    idea: 'Read the exponent in binary. Keep b = base, base², base⁴, … by squaring; whenever the current lowest bit of the exponent is 1, multiply that b into the result. The default parameter works exactly as before.',
    watch: ['result', 'b', 'left'],
    listing: `function solve({ n, exp }) {
  function power(base, e = 2) {
    let result = 1;
    let b = base;
    let left = e;
    while (left > 0) {
      if (left % 2 === 1) {
        result *= b;
      }
      b *= b;
      left = Math.floor(left / 2);
    }
    return result;
  }
  if (exp === -1) {
    return power(n);
  }
  return power(n, exp);
}`,
    notes: [
      header,
      N(2, 'Enters power; e is 2 unless the caller passed an exponent.', 'The task is to give the exponent a default value of 2.', 'In the parameter list, e = 2 is used only when the argument is missing.', 'Checking inside the body whether e was given is the older way.', 'Default parameters for optional settings.'),
      N(3, 'Starts the result at 1.', 'Any number to the power 0 is 1, so 1 is the empty product.', 'Factors are multiplied in only for the 1 bits of the exponent.', 'Starting at base would count one factor too many.', 'The neutral starting value of a product.'),
      N(4, 'Sets b to the base: the factor for the lowest bit.', 'b will step through base, base², base⁴, … one per bit.', 'b is a copy, so base itself stays unchanged.', 'Recomputing each power of two from scratch is slower.', 'Repeated squaring.'),
      N(5, 'Copies the exponent into left, the bits still to read.', 'Each pass reads and removes the lowest bit of left.', 'left shrinks by half every pass until it reaches 0.', 'Using e itself also works but hides the original value.', 'Consuming a number bit by bit.'),
      N(6, 'Repeats while any bits of the exponent remain.', 'Each pass handles one binary digit of the exponent.', 'With e = 10 (binary 1010) the loop runs four times.', 'The plain loop of the brute force runs e times instead.', 'Loops that halve a number, giving O(log n) passes.'),
      N(7, 'Checks whether the lowest remaining bit is 1.', 'Only 1 bits contribute their power of the base.', 'left % 2 is the lowest bit of left.', 'left & 1 tests the same bit with a bitwise and.', 'Reading the binary digits of a number.'),
      N(8, 'Multiplies the current factor b into the result.', 'This bit stands for b in the product.', 'For e = 10 = 8 + 2, the factors base⁸ and base² are used.', 'Skipping 0 bits is what saves the multiplications.', 'Building a product from selected factors.'),
      N(10, 'Squares b for the next bit.', 'The next bit is worth twice as much, so its factor is b squared.', 'b goes from base^k to base^(2k).', 'Multiplying by base again would only move up by one.', 'Doubling an exponent by squaring.'),
      N(11, 'Drops the bit just read.', 'The next pass looks at the next binary digit.', 'Halving and rounding down shifts the bits right by one.', 'left >> 1 does the same for small whole numbers.', 'Consuming a number bit by bit.'),
      N(13, 'Returns the finished power.', 'The task wants the value returned, not printed.', 'result now holds base to the power e.', 'Printing here would leave the caller with nothing to use.', 'Returning a function\'s result.'),
      N(15, 'Checks whether the exponent was left out.', 'Here -1 is the sign for "no exponent given".', 'The sentinel is compared exactly; it is never used as a real exponent.', 'A language with optional arguments lets the caller just omit it.', 'Translating a sentinel value into a missing argument.'),
      N(16, 'Calls power with the base only and returns its value.', 'The exponent is missing, so the default 2 applies.', 'power(n) leaves e undefined, which makes the default kick in.', 'power(n, 2) gives the same number but skips the point of the task.', 'Relying on a default parameter.'),
      N(18, 'Calls power with both arguments and returns its value.', 'A given exponent overrides the default.', 'power(n, exp) sets e to exp, so the default is ignored.', 'One call with exp === -1 ? undefined : exp also works.', 'Overriding a default parameter.'),
    ],
    complexity: { time: 'O(log EXP)', space: 'O(1)', reason: 'Each pass halves the exponent, so there are about log₂ EXP passes; only a few numbers are kept.' },
  },
  teaching: {
    statement: 'Write a function power(N, EXP) that returns N raised to the power EXP, where EXP is optional and defaults to 2. The test data marks a missing exponent with EXP = -1: then power must be called without it, and it returns N squared.',
    inputFormat: 'n: the base, 0 to 100. exp: the exponent, 0 to 10, or -1 meaning "not given". N^EXP is at most 10⁷.',
    outputFormat: 'One whole number: N to the power EXP, or N squared when EXP is -1.',
    intuition: 'The default parameter is the lesson: declare the exponent as e = 2 and the language fills it in whenever the caller leaves it out. The power itself is repeated multiplication, which can be sped up by squaring.',
    bruteForce: 'Multiply 1 by N, EXP times (or twice for the default): O(EXP).',
    optimal: 'Binary exponentiation: square the base and multiply it in for each 1 bit of the exponent, O(log EXP). The default parameter is handled the same way.',
    edgeCases: ['EXP = -1 is not a negative power: it means "use the default", so 7 gives 49.', 'EXP = 0 gives 1 for any base, including 0 (0⁰ is taken as 1).', 'N = 0 with a positive exponent gives 0.', 'The largest allowed result, such as 10 to the power 7, is exactly 10⁷.'],
    mistakes: ['Treating -1 as a real exponent and returning 1/N.', 'Passing 2 explicitly instead of relying on the default parameter, which misses the point of the task.', 'Starting the product at N instead of 1, which is wrong for EXP = 0.'],
    hints: ['How do you give a parameter a default value in your language?', 'When EXP is -1, which call should be made: power(N) or power(N, EXP)?'],
    interview: 'Mention default parameters (and that in C++ they belong in the declaration), then the power itself: a loop is fine for EXP ≤ 10, and square-and-multiply makes it O(log EXP) when exponents are large.',
  },
  examples: [
    { name: 'Default exponent', raw: { n: '7', exp: '-1' }, why: 'EXP is -1, so power is called with the base only and squares it: 49.' },
    { name: 'Given exponent', raw: { n: '3', exp: '5' }, why: 'An explicit exponent overrides the default: 3⁵ = 243.' },
    { name: 'Exponent zero', raw: { n: '0', exp: '0' }, why: 'No factors are multiplied in, so the answer is the starting 1.' },
    { name: 'Largest exponent', raw: { n: '4', exp: '10' }, why: 'Ten factors in the brute force, four passes in square-and-multiply: 1048576.' },
  ],
  generate(rand) {
    const exp = rand() < 0.3 ? -1 : randInt(rand, 0, 10);
    const e = used(exp);
    let n = rand() < 0.15 ? 0 : randInt(rand, 1, 100);
    while (n > 1 && Math.pow(n, e) > LIMIT) n = Math.floor(n / 2);
    return { n: S(n), exp: S(exp) };
  },
});
