import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly A: number;
  readonly B: number;
}

const header = solveNote(
  'exchanges the values of A and B and returns the new pair',
  'A and B',
  'A plain function is enough: only the two numbers and simple arithmetic are involved.',
  'Swapping in place when no spare register or variable is available, a classic interview trick.',
);

function cellText(x: unknown): string {
  return typeof x === 'number' ? S(x) : '';
}

/** The variables as labelled boxes; the optimal version has only A and B. */
function boxes(v: Readonly<Record<string, unknown>>, names: ReadonlyArray<string>): Viz {
  const cells = names.map((n) => [cellText(v[n])]);
  return gridViz(cells, {
    rowLabels: [...names],
    colLabels: ['value'],
    tones: names.map((n) => [typeof v[n] === 'number' ? ('on' as const) : ('muted' as const)]),
    depsLabel: 'each box is one variable; an empty box has not been set yet',
  });
}

export const swapTwoNumbersWithoutExtraSpace = problem<In, number[]>({
  id: 'swap-two-numbers-without-extra-space',
  title: 'Swap Two Numbers without Extra Space',
  source: restCredit(1177, 'Swap Two Numbers without Extra Space', [tufPage('variable-exchange-2', 'Swap Two Numbers without Extra Space')]),
  family: 'math',
  catalogueIds: ['t1177'],
  fields: [
    { name: 'A', label: 'A', hint: 'A whole number from -100 to 100.' },
    { name: 'B', label: 'B', hint: 'A whole number from -100 to 100.' },
  ],
  limits: 'A and B are whole numbers from -100 to 100, the same range as the original.',
  parse(raw): Parsed<In> {
    const a = intValue(raw['A'], 'A', -100, 100);
    if (!a.ok) return a;
    const b = intValue(raw['B'], 'B', -100, 100);
    if (!b.ok) return b;
    return { ok: true, input: { A: a.input, B: b.input } };
  },
  oracle({ A, B }) {
    const out: number[] = [];
    out.push(B);
    out.push(A);
    return out;
  },
  format: (o) => `${S(o[0])}\n${S(o[1])}`,
  pic(v) {
    return boxes(v, ['A', 'B']);
  },
  brute: {
    name: 'Temporary variable (the baseline the rule forbids)',
    idea: 'The everyday swap: save A in a helper, copy B into A, then copy the helper into B. Correct and clear, but it uses one extra variable, which is exactly what this problem asks you to avoid.',
    watch: ['A', 'B', 'temp'],
    pic(v) {
      return boxes(v, ['A', 'B', 'temp']);
    },
    listing: `function solve({ A, B }) {
  const temp = A;
  A = B;
  B = temp;
  return [A, B];
}`,
    notes: [
      header,
      N(2, 'Saves the old A in a helper called temp.', 'A is overwritten next and its value is needed afterwards for B.', 'A plain assignment copies the number into a new variable.', 'This helper is the extra space the optimal version removes.', 'The usual swap when memory is not a concern.'),
      N(3, 'Copies B into A.', 'A must end up holding the original value of B.', 'B is still untouched, so it holds its starting value.', 'Nothing simpler moves B into A.', 'Overwriting a variable whose value is safely saved.'),
      N(4, 'Copies the saved old A from temp into B.', 'B must end up holding the original value of A.', 'temp still has the old A even though A has changed.', 'Writing B = A here would lose the old A for good.', 'Finishing a swap from a saved copy.'),
      N(5, 'Returns the new A first and the new B second.', 'The output prints the two values on separate lines in that order.', 'An array of two numbers holds them in output order.', 'An object with fields A and B would also carry both.', 'Returning two results from one function.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three assignments and one helper; constant, but the helper is the extra variable the task rules out.' },
  },
  optimal: {
    name: 'Sum and difference',
    idea: 'Store the sum in A. Then the sum minus B is the old A, which goes into B; and the sum minus the new B is the old B, which goes into A. Three arithmetic steps, no helper at all.',
    watch: ['A', 'B'],
    listing: `function solve({ A, B }) {
  A = A + B;
  B = A - B;
  A = A - B;
  return [A, B];
}`,
    notes: [
      header,
      N(2, 'Replaces A with the sum of both numbers.', 'The sum keeps information about both values in a single variable.', 'With A = a and B = b, A now holds a + b while B still holds b.', 'XOR (A ^= B) is the bitwise version of the same trick for integers.', 'Packing two values into one when no spare variable exists.'),
      N(3, 'Sets B to the sum minus B, which is the old A.', 'Removing b from a + b leaves a, so B now holds the original A.', 'A - B computes (a + b) - b = a.', 'Using XOR, B ^= A would give the same old A.', 'Recovering one value from a packed sum.'),
      N(4, 'Sets A to the sum minus the new B, which is the old B.', 'B now holds a, so (a + b) - a = b lands in A.', 'A - B computes (a + b) - a = b; both variables are now swapped.', 'Writing A = B - A here would give a negated, wrong result.', 'Unpacking the second value once the first is known.'),
      N(5, 'Returns the swapped pair, new A then new B.', 'The answer is printed as the new A followed by the new B.', 'An array of two numbers keeps the output order.', 'In C++ the two references would simply hold the new values.', 'Returning more than one value from a function.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three additions or subtractions and no helper variable at all; only A and B are used.' },
  },
  teaching: {
    statement: 'You are given two whole numbers, A and B. Exchange their values without any temporary variable, using only arithmetic, so that A ends with B\'s original value and B ends with A\'s original value. Report the new A and then the new B.',
    inputFormat: 'A: a whole number from -100 to 100. B: a whole number from -100 to 100.',
    outputFormat: 'Two lines: the new value of A, then the new value of B.',
    intuition: 'A single variable can carry both numbers at once if it holds their sum. Knowing the sum and one of the numbers, the other is just the sum minus the known one.',
    bruteForce: 'Use a temporary variable: save A, copy B into A, restore the saved value into B. Simple, but it is the extra space the problem forbids, so it is only a baseline.',
    optimal: 'A = A + B; B = A - B; A = A - B. Each step undoes part of the sum, and no helper is needed. Constant time and space.',
    edgeCases: ['A and B can be negative: the sum and differences still work with signs.', 'A equals B: the sum is 2A and both subtractions give A back.', 'One of them is zero: the sum is just the other number, and the steps still swap them.'],
    mistakes: ['Getting the order of subtraction wrong, for example A = B - A, which flips the sign.', 'Using this trick with very large integers in a fixed-width language, where A + B can overflow (the XOR swap avoids that).', 'Using the XOR version when A and B are the same memory location: x ^= x makes it zero.'],
    hints: ['If one variable held A + B, how could you get A back once you know B?', 'Write a and b for the starting values and follow what each variable holds after every line.'],
    interview: 'Explain the sum-and-difference steps with symbols a and b. Mention the overflow risk for big fixed-size integers and the XOR alternative; then say that in real code a temporary variable or a built-in swap is clearer and just as fast.',
  },
  examples: [
    { name: 'Positive and negative', raw: { A: '12', B: '-30' }, why: 'The sum is -18; B becomes -18 - (-30) = 12 and A becomes -18 - 12 = -30.' },
    { name: 'Both negative', raw: { A: '-8', B: '-55' }, why: 'Negative values are a listed edge case; the arithmetic keeps their signs right.' },
    { name: 'Equal values', raw: { A: '7', B: '7' }, why: 'The sum is 14 and each subtraction gives 7 back, so nothing changes.' },
    { name: 'Range ends', raw: { A: '100', B: '-100' }, why: 'The sum is 0 here, and the steps still recover both values.' },
  ],
  generate(rand) {
    return { A: S(randInt(rand, -100, 100)), B: S(rand() < 0.15 ? 0 : randInt(rand, -100, 100)) };
  },
});
