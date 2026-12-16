import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly a: number;
  readonly b: number;
}

const header = solveNote(
  'calls an add function with A and B and returns the value add hands back',
  'a and b, the two numbers to add',
  'A function that returns its answer, so the caller decides what to do with it.',
  'Any helper whose result is used by other code: computed once, returned, then printed or reused.',
);

/** A, B and the value built so far (or returned), as three boxes. */
function picture(v: Vars, input: In): Viz {
  const cur = typeof v['result'] === 'number' ? v['result'] : typeof v['total'] === 'number' ? v['total'] : null;
  return arrayViz(cur === null ? [input.a, input.b] : [input.a, input.b, cur], { highlight: cur === null ? [] : [2], marks: cur === null ? {} : { sum: 2 } });
}

export const sumUsingReturnValue = problem<In, number>({
  id: 'sum-using-return-value',
  title: 'Sum using Return Value',
  source: restCredit(1213, 'Sum using Return Value', [tufPage('functions-2', 'Sum using Return Value')]),
  family: 'math',
  catalogueIds: ['t1213'],
  fields: [
    { name: 'a', label: 'A', hint: 'A whole number from -100 to 100.' },
    { name: 'b', label: 'B', hint: 'A whole number from -100 to 100.' },
  ],
  limits: 'A and B from -100 to 100, the same as the original limits.',
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', -100, 100);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', -100, 100);
    if (!b.ok) return b;
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle({ a, b }) {
    return [a, b].reduce((s, x) => s - -x, 0);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'add counts from A towards the sum, one unit at a time',
    idea: 'Inside add, start at x and take |y| unit steps: up when y is positive, down when it is negative. After the last step the running value is x + y, and add returns it to the caller, which returns it in turn.',
    watch: ['total', 'step', 'k', 'result'],
    listing: `function solve({ a, b }) {
  function add(x, y) {
    let total = x;
    const step = y < 0 ? -1 : 1;
    for (let k = 0; k < Math.abs(y); k++) {
      total += step;
    }
    return total;
  }
  const result = add(a, b);
  return result;
}`,
    notes: [
      header,
      N(2, 'Enters add with x = A and y = B.', 'The task is to compute the sum inside a function and hand it back.', 'The arguments are copied into the parameters x and y.', 'The same function could be written as an arrow function.', 'Packaging a calculation so it can be reused.'),
      N(3, 'Starts the running value at x.', 'Counting starts from the first number.', 'total is a local variable of add, invisible to the caller.', 'Starting from y and stepping x times gives the same sum.', 'Addition as counting on from a starting point.'),
      N(4, 'Chooses the direction: down for a negative y, up otherwise.', 'Adding a negative number moves the total down.', 'A conditional expression picks -1 or 1.', 'Two separate loops, one per sign, would also work.', 'Handling both signs with one loop.'),
      N(5, 'Repeats once per unit of y.', 'Adding y means moving |y| steps.', 'Math.abs(y) is the number of steps; with y = 0 the loop never runs.', 'One + replaces the whole loop, as the optimal approach shows.', 'Spelling out addition as repeated counting.'),
      N(6, 'Takes one step up or down.', 'After |y| steps the total is x + y.', 'step is +1 or -1.', 'total += y would finish in one step.', 'Accumulating a total in a loop.'),
      N(8, 'Hands the finished total back to the caller.', 'add must return the sum, not print it.', 'return ends add and its value replaces the call add(a, b).', 'Printing inside add would leave the caller with nothing.', 'Returning a function\'s result.'),
      N(10, 'Calls add and stores the value it returns.', 'The returned value is what the program needs.', 'result receives whatever add returned.', 'return add(a, b); does it without a name.', 'Using a function\'s return value.'),
      N(11, 'Returns the sum.', 'It is the answer the checker compares.', 'result is the value add returned.', 'A console program would print it here.', 'Passing a computed value on.'),
    ],
    complexity: { time: 'O(|B|)', space: 'O(1)', reason: 'add takes one unit step per unit of B, at most 100; it keeps only a few numbers.' },
  },
  optimal: {
    name: 'add returns x + y',
    idea: 'add takes the two numbers and returns their sum in a single expression. The caller stores the returned value and passes it on; nothing is printed inside add.',
    watch: ['result'],
    listing: `function solve({ a, b }) {
  function add(x, y) {
    return x + y;
  }
  const result = add(a, b);
  return result;
}`,
    notes: [
      header,
      N(2, 'Enters add with x = A and y = B.', 'The task is to compute the sum inside a function and hand it back.', 'The arguments are copied into the parameters x and y.', 'The same function could be written as an arrow function.', 'Packaging a calculation so it can be reused.'),
      N(3, 'Returns the sum of the two parameters.', 'The result must come back as a value, not be printed.', 'x + y is evaluated and return hands it to the caller.', 'Storing it in a local first and returning that is equivalent.', 'Returning a function\'s result.'),
      N(5, 'Calls add and stores the value it returns.', 'The returned value is what the program needs.', 'result receives whatever add returned.', 'return add(a, b); does it without a name.', 'Using a function\'s return value.'),
      N(6, 'Returns the sum.', 'It is the answer the checker compares.', 'result is the value add returned.', 'A console program would print it here.', 'Passing a computed value on.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One addition and one return, whatever the values of A and B.' },
  },
  teaching: {
    statement: 'Write a function named add that takes two whole numbers A and B and returns their sum. It must return the value rather than print it; the calling code prints whatever add returns.',
    inputFormat: 'a and b: two whole numbers from -100 to 100, passed to add.',
    outputFormat: 'One whole number: the value add returns, A + B.',
    intuition: 'A return value is how a function answers. add computes A + B and hands it back; the caller can then print it, store it or feed it to another function.',
    bruteForce: 'Count from A one unit at a time, |B| steps, up or down by the sign of B, then return: O(|B|).',
    optimal: 'return A + B: one operation, O(1).',
    edgeCases: ['A negative B, such as A = 6 and B = -9, gives a smaller number: -3.', 'Both negative: -100 + -100 = -200, below either input range.', 'B = 0 returns A unchanged.', 'Opposite numbers such as 37 and -37 give 0.'],
    mistakes: ['Printing the sum inside add and returning nothing, so the caller prints nothing useful.', 'Declaring add with a void return type, so the value cannot be returned.', 'Assuming the sum stays within -100 to 100; it can reach -200 or 200.'],
    hints: ['Which keyword sends a value back from a function?', 'What type should add return when it adds two ints?'],
    interview: 'A warm-up on function signatures: name the parameters and the return type, return instead of print, and note that the sum of two values in [-100, 100] lies in [-200, 200].',
  },
  examples: [
    { name: 'Positive plus negative', raw: { a: '6', b: '-9' }, why: 'B is negative, so add counts down and returns -3.' },
    { name: 'Both positive', raw: { a: '12', b: '30' }, why: 'An ordinary sum: add counts up 30 times in the brute force and returns 42.' },
    { name: 'B is zero', raw: { a: '-45', b: '0' }, why: 'No steps are taken; A is returned unchanged.' },
    { name: 'Both at the lower limit', raw: { a: '-100', b: '-100' }, why: 'The sum, -200, lies outside the input range, which the return type must allow.' },
  ],
  generate(rand) {
    const b = rand() < 0.7 ? randInt(rand, -12, 12) : randInt(rand, -100, 100);
    return { a: S(randInt(rand, -100, 100)), b: S(b) };
  },
});
