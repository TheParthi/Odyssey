import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage, type Pic, type Vars } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 12;

const header = solveNote(
  'prints the numbers 1 to n in increasing order using recursion only, collecting what it prints in out',
  'n',
  'A helper function inside solve can see out and n without passing them along; no class is needed.',
  'The first exercise in recursion: replacing a counting loop by a function that calls itself.',
);

/**
 * The call tree of a chain of calls. `first` is the argument of the outermost call, `step` is +1
 * (counting up) or -1 (counting down), `last` the argument of the base-case call.
 */
function chain(first: number, last: number, step: number): Pic<In> {
  return (v: Vars, input: In): Viz => {
    const out = Array.isArray(v['out']) ? (v['out'] as number[]) : [];
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const all: number[] = [];
    for (let j = first; step > 0 ? j <= last : j >= last; j += step) all.push(j);
    const finished = out.length === input.n;
    const depth = (j: number): number => (j - first) * step;
    const reachedBase = step < 0 ? out.length > 0 : finished;
    const made = all.filter((j) => (i === null ? finished : depth(j) <= depth(i) || reachedBase));
    const tree = made.map((j) => ({
      id: depth(j),
      parent: depth(j) === 0 ? null : depth(j) - 1,
      label: `show(${S(j)})`,
      note: j === last ? 'base case' : `prints ${S(j)}`,
      state: i !== null && depth(j) <= depth(i) ? ('active' as const) : ('returned' as const),
    }));
    const frames = i === null ? [] : all.filter((j) => depth(j) <= depth(i)).map((j) => `show(${S(j)})`);
    return { kind: 'calls', frames, tree, current: i === null ? null : depth(i), results: out.map(S) };
  };
}

export const print1ToNUsingRecursion = problem<In, number[]>({
  id: 'print-1-to-n-using-recursion',
  title: 'Print 1 to N using Recursion',
  source: restCredit(993, 'Print 1 to N using Recursion', [tufPage('print-1-to-n-using-recursion', 'Print 1 to N using Recursion')]),
  family: 'recursion',
  catalogueIds: ['t0993', 't1411'],
  fields: [{ name: 'n', label: 'n', hint: `A whole number from 1 to ${S(MAX_N)}. The numbers 1 to n are printed.` }],
  limits: `n from 1 to ${S(MAX_N)}. (The original allows n up to 100; twelve keeps the whole call chain on screen.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    return Array.from({ length: n }, (_, k) => k + 1);
  },
  format: (o) => o.join(' '),
  pic: chain(1, 1, 1),
  brute: {
    name: 'Count up: print, then call for the next number',
    idea: 'A helper show(i) prints i and then calls show(i + 1); it stops when i passes n. It needs to compare with n at every call, and the chain is n + 1 calls deep, which is the same cost as the loop it replaces.',
    watch: ['i', 'out'],
    pic(v, input) {
      return chain(1, input.n + 1, 1)(v, input, 0);
    },
    listing: `function solve({ n }) {
  const out = [];
  function show(i) {
    if (i > n) {
      return;
    }
    out.push(i);
    show(i + 1);
  }
  show(1);
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts out, the list of printed numbers, empty.', 'The original prints to the screen; collecting the prints lets them be checked.', 'Each print becomes a push onto out.', 'console.log would print, but nothing could be compared afterwards.', 'Capturing output of a void function for testing.'),
      N(3, 'Declares show(i), which prints i and everything after it up to n.', 'Recursion needs a function that can call itself with a smaller job.', 'show is a function declaration inside solve, so it sees out and n.', 'Passing n as a second argument works too; the closure saves typing.', 'Defining a recursive helper next to its data.'),
      N(4, 'Checks whether i has gone past n.', 'Without a stopping rule the calls would never end and the stack would overflow.', 'i > n is the first number that must not be printed.', 'Testing i === n and printing before returning also works but needs two lines.', 'The base case of any recursion.'),
      N(5, 'Ends this call without printing.', 'Everything up to n has already been printed by the outer calls.', 'A bare return hands control back to the caller.', 'Returning a value is not needed: the job is printing.', 'Leaving at the base case.'),
      N(7, 'Prints i by adding it to out.', 'Printing before the next call makes smaller numbers appear first.', 'push appends at the end of out.', 'Printing after the call would print the numbers in reverse (n down to 1).', 'Doing the work on the way down a recursion.'),
      N(8, 'Calls show for the next number, i + 1.', 'That call prints every number after i, which finishes the job.', 'The new call starts on top of this one and returns when its chain is done.', 'A loop would do the same without a call stack, but the task forbids loops.', 'Handing the rest of the job to a recursive call.'),
      N(10, 'Starts the chain at 1.', 'The first number to print is 1.', 'show(1) prints 1 and then calls show(2), and so on.', 'Starting at 0 would print an extra 0.', 'Kicking off a recursion from the outside.'),
      N(11, 'Returns the printed numbers.', 'The whole chain has returned, so out holds 1 to n.', 'out is the record of what was printed.', 'Returning nothing matches the original signature but hides the result.', 'Reporting the output of a recursion.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'There are n + 1 calls, each doing constant work; they are all on the call stack at the deepest point.' },
  },
  optimal: {
    name: 'Count down: call for n - 1 first, then print n',
    idea: 'show(i) first asks show(i - 1) to print 1 to i - 1, and only then prints i. The base case is simply i = 0, so the helper never needs to know n. This is the "backtracking" form: the work happens as the calls return.',
    watch: ['i', 'out'],
    pic(v, input) {
      return chain(input.n, 0, -1)(v, input, 0);
    },
    listing: `function solve({ n }) {
  const out = [];
  function show(i) {
    if (i === 0) {
      return;
    }
    show(i - 1);
    out.push(i);
  }
  show(n);
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts out, the list of printed numbers, empty.', 'The original prints to the screen; collecting the prints lets them be checked.', 'Each print becomes a push onto out.', 'console.log would print, but nothing could be compared afterwards.', 'Capturing output of a void function for testing.'),
      N(3, 'Declares show(i), which prints 1 to i in order.', 'Its job for i is defined in terms of its job for i - 1, the heart of recursion.', 'A function declaration inside solve; it only needs i.', 'The count-up version needs n in every call as well.', 'Defining a recursive helper by a smaller version of itself.'),
      N(4, 'Checks whether i has reached 0.', 'Printing 1 to 0 means printing nothing, so the calls stop here.', 'One comparison with 0.', 'Stopping at i === 1 and printing 1 works too but adds a case.', 'The base case of any recursion.'),
      N(5, 'Ends this call without printing.', 'There is nothing to print for i = 0.', 'A bare return hands control back to show(1).', 'Returning a value is not needed: the job is printing.', 'Leaving at the base case.'),
      N(7, 'Calls show(i - 1) to print 1 to i - 1 first.', 'Those smaller numbers must appear before i.', 'This call runs to completion, all the way down to 0 and back, before the next line.', 'Printing first and calling after would print n down to 1.', 'Solving the smaller problem before finishing the current one.'),
      N(8, 'Prints i by adding it to out.', 'Everything smaller is already printed, so i comes next.', 'push appends at the end of out.', 'There is no simpler place to print: this is what makes the order ascending.', 'Doing the work on the way back up a recursion.'),
      N(10, 'Starts the chain at n.', 'show(n) prints 1 to n, which is the whole task.', 'The calls go down to 0 and the prints happen as they return.', 'Starting at 1 would print only 1.', 'Kicking off a recursion from the outside.'),
      N(11, 'Returns the printed numbers.', 'Every call has returned, so out holds 1 to n.', 'out is the record of what was printed.', 'Returning nothing matches the original signature but hides the result.', 'Reporting the output of a recursion.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'There are n + 1 calls, each doing constant work; they all sit on the call stack before the first print happens.' },
  },
  teaching: {
    statement: 'Given a positive whole number n, print the numbers 1, 2, …, n in increasing order, one after another. You may not use any loop: the repetition must come from a function calling itself.',
    inputFormat: 'n: a positive whole number.',
    outputFormat: 'The printed numbers, separated by spaces.',
    intuition: 'Printing 1 to n is the same as printing 1 to n - 1 and then printing n. That sentence is already the recursive function; it only needs a stopping rule for n = 0, where there is nothing to print.',
    bruteForce: 'Count up: show(i) prints i, then calls show(i + 1), stopping once i > n. O(n) time and O(n) stack, and every call must know n.',
    optimal: 'Count down: show(i) calls show(i - 1) first and prints i afterwards, stopping at i = 0. Same O(n) time and O(n) stack, but the helper needs only one argument.',
    edgeCases: ['n = 1 → a single number is printed.', 'Very large n (far beyond 100) would overflow the call stack: recursion depth is n.', 'Printing after the call versus before it flips the order; both must be checked.'],
    mistakes: ['Forgetting the base case, so the calls never stop.', 'Printing before the recursive call in the count-down version, which prints n down to 1.', 'Using a loop inside the helper, which the task forbids.'],
    hints: ['If someone else printed 1 to n - 1 for you, what is left to do?', 'What should happen when there is nothing left to print?'],
    interview: 'State the base case first, then the recursive step. Point out that the stack depth is n, so the iterative loop is better in production, and contrast print-before-call (head of the chain) with print-after-call (as calls return).',
  },
  examples: [
    { name: 'A short chain', raw: { n: '5' }, why: 'Five prints, six calls including the base case: 1 2 3 4 5.' },
    { name: 'Smallest n', raw: { n: '1' }, why: 'One print and then the base case.' },
    { name: 'Longest chain allowed', raw: { n: '12' }, why: 'The deepest call stack the playground shows.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, MAX_N)) };
  },
});
