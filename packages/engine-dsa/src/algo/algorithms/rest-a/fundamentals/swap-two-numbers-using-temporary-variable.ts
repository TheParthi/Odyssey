import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly A: number;
  readonly B: number;
}

const header = solveNote(
  'exchanges the values held by A and B with the help of a temporary variable and returns the new pair',
  'A and B',
  'A plain function is enough: two values go in and the same two come out in the other order.',
  'Any routine that reorders two values: the swap step inside sorting, reversing or shuffling.',
);

function cellText(x: unknown): string {
  return typeof x === 'number' ? S(x) : '';
}

/** The variables as labelled boxes: A, B and any helper that holds a copy. */
function boxes(v: Readonly<Record<string, unknown>>, names: ReadonlyArray<string>): Viz {
  const cells = names.map((n) => [cellText(v[n])]);
  return gridViz(cells, {
    rowLabels: [...names],
    colLabels: ['value'],
    tones: names.map((n) => [typeof v[n] === 'number' ? ('on' as const) : ('muted' as const)]),
    depsLabel: 'each box is one variable; an empty box has not been set yet',
  });
}

export const swapTwoNumbersUsingTemporaryVariable = problem<In, number[]>({
  id: 'swap-two-numbers-using-temporary-variable',
  title: 'Swap Two Numbers using Temporary Variable',
  source: restCredit(1175, 'Swap Two Numbers using Temporary Variable', [tufPage('variable-exchange-1', 'Swap Two Numbers using Temporary Variable')]),
  family: 'math',
  catalogueIds: ['t1175'],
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
    const pair: number[] = [A, B];
    pair.reverse();
    return pair;
  },
  format: (o) => `${S(o[0])}\n${S(o[1])}`,
  pic(v) {
    return boxes(v, ['A', 'B', 'temp']);
  },
  brute: {
    name: 'Copy both values out, then write them back crossed',
    idea: 'Save A in one helper and B in a second helper, then write the second helper into A and the first into B. It always works, but it keeps two extra copies when one is enough.',
    watch: ['A', 'B', 'copyA', 'copyB'],
    pic(v) {
      return boxes(v, ['A', 'B', 'copyA', 'copyB']);
    },
    listing: `function solve({ A, B }) {
  const copyA = A;
  const copyB = B;
  A = copyB;
  B = copyA;
  return [A, B];
}`,
    notes: [
      header,
      N(2, 'Copies the value of A into the helper copyA.', 'A is about to be overwritten, so its value must be kept somewhere first.', 'A plain assignment copies the number; changing A later does not change copyA.', 'This copy alone would be enough, which is what the optimal version uses.', 'Saving a value before the variable holding it is reused.'),
      N(3, 'Copies the value of B into the helper copyB.', 'The brute force keeps both originals so nothing can be lost by accident.', 'A second plain assignment of a number into its own helper box.', 'B is never overwritten before it is read, so this copy is not really needed.', 'A cautious first attempt that saves every input before changing anything.'),
      N(4, 'Writes the saved value of B into A.', 'After the swap A must hold what B held at the start.', 'copyB still holds the original B, so A receives the old B.', 'Writing B directly would give the same value, because B is unchanged yet.', 'Writing the first half of an exchange.'),
      N(5, 'Writes the saved value of A into B.', 'After the swap B must hold what A held at the start.', 'copyA kept the old A, which A itself no longer holds.', 'Writing A here would be the classic bug: A already holds the old B.', 'Finishing an exchange from a saved copy.'),
      N(6, 'Returns the pair in its new order, A first and then B.', 'The caller prints the new A on one line and the new B on the next.', 'An array of two numbers holds both results in their output order.', 'Returning an object with named fields would also work.', 'Handing back several results from one function.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Four assignments whatever the numbers are, and two helper variables of fixed size.' },
  },
  optimal: {
    name: 'One temporary variable',
    idea: 'Only the value overwritten first needs saving. Put A in temp, copy B into A, then copy temp into B: three assignments and one helper.',
    watch: ['A', 'B', 'temp'],
    listing: `function solve({ A, B }) {
  const temp = A;
  A = B;
  B = temp;
  return [A, B];
}`,
    notes: [
      header,
      N(2, 'Saves the value of A in the helper temp.', 'The next line overwrites A, and its old value is still needed for B.', 'A plain assignment stores a copy of the number in temp.', 'Saving B instead works too if B is the variable overwritten first.', 'The first move of every temporary-variable swap.'),
      N(3, 'Copies B into A.', 'A must end up holding the original value of B.', 'B is untouched so far, so it still holds its original value.', 'Using a second helper for B is unnecessary, as this line shows.', 'Overwriting a variable whose old value is already saved.'),
      N(4, 'Copies the saved old A from temp into B.', 'B must end up holding the original value of A.', 'temp kept the old A; A itself now holds the old B.', 'Writing B = A here would copy the old B back, losing the old A.', 'Completing a swap from the saved copy.'),
      N(5, 'Returns the swapped pair, new A first and new B second.', 'The output prints the new A and then the new B on separate lines.', 'An array of two numbers keeps them in output order.', 'In C++ the values would be swapped in place through references instead.', 'Returning more than one value from a function.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three assignments and a single helper variable, no matter what the two numbers are.' },
  },
  teaching: {
    statement: 'You are given two whole numbers, A and B. Exchange their values so that A holds the number B had and B holds the number A had, using one temporary variable. Report the new A and then the new B.',
    inputFormat: 'A: a whole number from -100 to 100. B: a whole number from -100 to 100.',
    outputFormat: 'Two lines: the new value of A, then the new value of B.',
    intuition: 'A variable holds one value at a time. Writing into A destroys what A held, so before overwriting it, put a copy of its value somewhere safe. That safe place is the temporary variable.',
    bruteForce: 'Copy both A and B into two helpers, then write them back crossed over. Correct, but it uses two helpers when the value of B is never at risk.',
    optimal: 'Save only A in temp, copy B into A, then copy temp into B. Three assignments and one helper, constant time and space.',
    edgeCases: ['A and B are equal: the swap leaves both unchanged and still works.', 'Negative numbers: the swap only moves values, so signs are kept.', 'Zero in either variable is moved like any other value.'],
    mistakes: ['Writing A = B; B = A; without a helper: both end up holding the old B.', 'Saving the wrong variable: if B is overwritten first, B is the one to save.', 'Swapping copies inside a helper function in a language that passes numbers by value, so the caller sees no change.'],
    hints: ['What happens to the old value of A the moment you write A = B?', 'Which single value needs to be remembered so it can be written later?'],
    interview: 'This is a warm-up; say why the helper is needed and mention that in C++ you would take the two numbers by reference (or use std::swap), and in JavaScript or Python a destructuring swap does the same thing.',
  },
  examples: [
    { name: 'Positive and negative', raw: { A: '3', B: '-7' }, why: 'Different signs: after the swap A is -7 and B is 3.' },
    { name: 'Equal values', raw: { A: '42', B: '42' }, why: 'Both hold 42, so the swap changes nothing visible but still runs every line.' },
    { name: 'Range ends', raw: { A: '-100', B: '100' }, why: 'The smallest and largest allowed values trade places.' },
    { name: 'Zero', raw: { A: '0', B: '15' }, why: 'Zero moves into B like any other number.' },
  ],
  generate(rand) {
    return { A: S(randInt(rand, -100, 100)), B: S(rand() < 0.15 ? 0 : randInt(rand, -100, 100)) };
  },
});
