import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly A: number;
  readonly B: number;
}

const header = solveNote(
  'swaps two numbers through a helper that can change the caller\'s variables and returns the new pair',
  'A and B (their starting values)',
  'JavaScript passes numbers by value, so a reference is modelled as a small box object both sides share.',
  'Any helper that must update its caller\'s variables: swaps, counters, accumulators passed into a function.',
);

function cellText(x: unknown): string {
  if (typeof x === 'number') return S(x);
  if (Array.isArray(x)) return x.map((y) => S(y)).join(', ');
  if (x !== null && typeof x === 'object' && 'value' in x) return `box holding ${S((x as { value: unknown }).value)}`;
  return '';
}

/** The named variables as labelled rows. */
function boxes(v: Readonly<Record<string, unknown>>, names: ReadonlyArray<string>): Viz {
  const cells = names.map((n) => [cellText(v[n])]);
  return gridViz(cells, {
    rowLabels: [...names],
    colLabels: ['holds'],
    tones: cells.map((r) => [r[0] === '' ? ('muted' as const) : ('on' as const)]),
    depsLabel: 'each row is one variable; a box is shared by everyone who holds it',
  });
}

export const swapUsingReference = problem<In, number[]>({
  id: 'swap-using-reference',
  title: 'Swap Using Reference',
  source: restCredit(1218, 'Swap Using Reference', [tufPage('functions-call-cpp-2', 'Swap Using Reference')]),
  family: 'math',
  catalogueIds: ['t1218'],
  fields: [
    { name: 'A', label: 'A', hint: 'A whole number from -100 to 100.' },
    { name: 'B', label: 'B', hint: 'A whole number from -100 to 100.' },
  ],
  limits: 'A and B are whole numbers from -100 to 100, the same range as the original (a C++ exercise where swapValues takes int& parameters).',
  parse(raw): Parsed<In> {
    const a = intValue(raw['A'], 'A', -100, 100);
    if (!a.ok) return a;
    const b = intValue(raw['B'], 'B', -100, 100);
    if (!b.ok) return b;
    return { ok: true, input: { A: a.input, B: b.input } };
  },
  oracle({ A, B }) {
    let first = A;
    let second = B;
    [first, second] = [second, first];
    return [first, second];
  },
  format: (o) => `${S(o[0])}\n${S(o[1])}`,
  pic(v) {
    return boxes(v, ['a', 'b', 'first', 'second', 'temp']);
  },
  brute: {
    name: 'Swap copies, return them, and reassign in the caller',
    idea: 'Without references a function only sees copies, so it cannot change A and B. It can return the two values in swapped order, and the caller writes them back into A and B. Correct, but the caller has to do half the work every time.',
    watch: ['A', 'B', 'x', 'y', 'pair'],
    pic(v) {
      return boxes(v, ['A', 'B', 'x', 'y', 'pair']);
    },
    listing: `function solve({ A, B }) {
  function swapCopies(x, y) {
    return [y, x];
  }
  const pair = swapCopies(A, B);
  A = pair[0];
  B = pair[1];
  return [A, B];
}`,
    notes: [
      header,
      N(2, 'Enters swapCopies with x and y, copies of A and B.', 'Numbers are passed by value, so the function only ever sees copies.', 'x receives the value of A and y the value of B; A and B are not reachable.', 'A by-value helper cannot swap in place, so it hands the answer back instead.', 'Any language or signature where parameters are copies of the arguments.'),
      N(3, 'Returns the two copies in the opposite order.', 'Returning the swapped pair is the only way a by-value function can report a swap.', 'An array literal [y, x] puts the old B first and the old A second.', 'Assigning x = y inside would change only the copy and be lost at return.', 'Functions that compute new values for the caller to store.'),
      N(5, 'Calls swapCopies with A and B and keeps the returned pair.', 'The swapped values exist only in what the function returned.', 'The call copies A and B in, and the result array comes back out.', 'Ignoring the return value would leave A and B unchanged: the usual bug.', 'Collecting the result of a by-value helper.'),
      N(6, 'Writes the first returned value into A.', 'The caller has to update its own variable, because the function could not.', 'pair[0] is the old B, so A now holds what B held.', 'This extra step disappears when the function takes references.', 'Storing a helper\'s result back into the caller\'s variable.'),
      N(7, 'Writes the second returned value into B.', 'B must end up with the old value of A.', 'pair[1] is the old A, saved inside the returned array.', 'Writing B = A here would copy the new A, the old B, by mistake.', 'Finishing a swap from a returned pair.'),
      N(8, 'Returns the new A and B.', 'The output shows A then B after the swap.', 'A two-element array keeps the values in output order.', 'Returning an object with named fields would also be fine.', 'Reporting more than one value from a function.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One call, one two-element array and two assignments, whatever the numbers are.' },
  },
  optimal: {
    name: 'A swap function that takes two references and one temporary',
    idea: 'Give swapValues references to the caller\'s variables. Inside, save the first in temp, copy the second into the first, then copy temp into the second. Since the parameters are the caller\'s variables, the caller sees the swap with no extra work.',
    watch: ['a', 'b', 'first', 'second', 'temp'],
    listing: `function solve({ A, B }) {
  const a = { value: A };
  const b = { value: B };
  function swapValues(first, second) {
    const temp = first.value;
    first.value = second.value;
    second.value = temp;
  }
  swapValues(a, b);
  return [a.value, b.value];
}`,
    notes: [
      header,
      N(2, 'Puts A into a box object a that can be shared.', 'An object is passed by reference in JavaScript, which is what int& does in C++.', 'The box has one field, value, holding the number A.', 'A bare number would be copied into the function and the swap would be lost.', 'Modelling a reference in a language that copies numbers.'),
      N(3, 'Puts B into a second shared box b.', 'Both variables must be reachable from inside the function.', 'Another one-field object holding the number B.', 'An array of two cells would work too, but a box per variable reads like a reference.', 'Preparing a second variable a helper will change.'),
      N(4, 'Enters swapValues with first and second, references to the two boxes.', 'The parameters are other names for the caller\'s own variables, not copies.', 'first and second point at the same objects as a and b.', 'C++ writes this as void swapValues(int& first, int& second).', 'Writing a helper that edits its caller\'s variables, like std::swap.'),
      N(5, 'Saves the value of first in temp.', 'first is overwritten next, and its old value is still needed for second.', 'Reading first.value reads the caller\'s variable through the reference.', 'Only this one value needs saving; second is read before it changes.', 'The opening move of a temporary-variable swap.'),
      N(6, 'Copies the value of second into first.', 'The caller\'s first variable must end up with the other one\'s value.', 'The write goes into the shared box, so the caller\'s a changes too.', 'Rebinding first to a new object would not change the caller at all.', 'Writing through a reference to change the caller\'s variable.'),
      N(7, 'Copies the saved value from temp into second.', 'The caller\'s second variable must end up with the old first value.', 'temp kept the original, which first itself no longer holds.', 'Using first.value here would copy the new value back: a classic bug.', 'Completing a swap through references.'),
      N(9, 'Calls swapValues with the two shared boxes.', 'After this call the caller\'s a and b hold each other\'s old values.', 'The boxes are passed by reference, so the function edits them directly.', 'Unlike the brute force, nothing is returned and nothing is reassigned here.', 'Calling a helper whose effect is on its arguments.'),
      N(10, 'Returns the values now held in a and b.', 'The driver prints A and then B after the call.', 'Reading each box\'s value field gives the swapped numbers.', 'In C++ the function returns void and main reads A and B itself.', 'Checking a side effect from the caller\'s side.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One saved value and three reads or writes through references, independent of the numbers.' },
  },
  teaching: {
    statement: 'Two whole numbers A and B are stored in variables. Write a function swapValues that takes the two variables by reference and exchanges their values, so after the call A holds the old B and B holds the old A. The function prints nothing; the caller shows A and then B.',
    inputFormat: 'A: a whole number from -100 to 100. B: a whole number from -100 to 100.',
    outputFormat: 'Two lines: the value of A after the call, then the value of B after the call.',
    intuition: 'A reference is another name for an existing variable. A function whose parameters are references works on the caller\'s variables directly, so an ordinary three-step swap inside it changes the caller\'s A and B.',
    bruteForce: 'Pass by value and return the swapped pair; the caller writes the pair back into A and B. It works, but the function alone does not perform the swap.',
    optimal: 'swapValues(int& first, int& second): temp = first; first = second; second = temp. The call swapValues(A, B) swaps the caller\'s variables in constant time and space.',
    edgeCases: ['A and B are equal: the swap leaves them unchanged.', 'Negative values are moved with their sign.', 'Zero is swapped like any other value.'],
    mistakes: ['Leaving out the & in C++: the function swaps its own copies and the caller sees nothing.', 'Doing first = second; second = first; without a temporary, which leaves both equal.', 'Expecting a by-value function\'s changes to survive without returning them.'],
    hints: ['If a parameter is a copy, can changing it affect the caller?', 'What symbol turns a C++ parameter into another name for the caller\'s variable?', 'Which value has to be saved before the first assignment?'],
    interview: 'Contrast pass by value, by pointer and by reference: a reference cannot be null or reseated and needs no dereference syntax, so it is the usual C++ choice; std::swap does exactly this.',
  },
  examples: [
    { name: 'Two positives', raw: { A: '4', B: '9' }, why: 'The simplest swap: after the call A is 9 and B is 4.' },
    { name: 'Negative values', raw: { A: '-30', B: '45' }, why: 'The edge case of negative inputs: the sign travels with the number.' },
    { name: 'Equal values', raw: { A: '6', B: '6' }, why: 'Swapping equal values leaves both unchanged but every line still runs.' },
    { name: 'Range ends', raw: { A: '-100', B: '100' }, why: 'The smallest and largest allowed values trade places.' },
  ],
  generate(rand) {
    return { A: S(randInt(rand, -100, 100)), B: S(rand() < 0.15 ? 0 : randInt(rand, -100, 100)) };
  },
});
