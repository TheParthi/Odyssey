import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the numbers n, n - 1, …, 1 in that order, produced by a recursive helper instead of a loop',
  'n',
  'The recursion lives in a helper, down(k), so solve itself stays a plain entry point.',
  'First recursion exercises: countdowns, and the pattern "do the work, then recurse on a smaller case".',
);

const MAX = 20;

type Phase = 'before' | 'live' | 'after';

/**
 * The call stack for down(n) … down(k). `deeperReturned` marks the calls below k as already
 * finished (the step is on the way back up).
 */
function callsPic(n: number, k: unknown, phase: Phase, deeperReturned: boolean, results: ReadonlyArray<number>): Viz {
  const live = phase === 'live' && typeof k === 'number' ? k : null;
  const lowest = phase === 'before' ? n + 1 : live === null || deeperReturned ? 0 : live;
  const tree: Array<{ id: number; parent: number | null; label: string; note: string; state: 'active' | 'returned' }> = [];
  for (let j = n; j >= lowest; j--) {
    tree.push({ id: n - j, parent: j === n ? null : n - j - 1, label: `down(${S(j)})`, note: `k = ${S(j)}`, state: live !== null && j >= live ? 'active' : 'returned' });
  }
  const frames = ['solve'];
  if (live !== null) for (let j = n; j >= live; j--) frames.push(`down(${S(j)})`);
  return { kind: 'calls', frames, tree, current: live === null ? null : n - live, results: results.map(S) };
}

export const printNTo1UsingRecursion = problem<In, number[]>({
  id: 'print-n-to-1-using-recursion',
  title: 'Print N to 1 using Recursion',
  source: restCredit(1007, 'Print N to 1 using Recursion', [tufPage('print-n-to-1-using-recursion', 'Print N to 1 using Recursion')]),
  family: 'recursion',
  catalogueIds: ['t1007', 't1391', 't1413'],
  fields: [{ name: 'n', label: 'Number n', hint: `A whole number from 1 to ${String(MAX)}.` }],
  limits: `n from 1 to ${String(MAX)}. (The original allows up to 100; ${String(MAX)} keeps the call tree readable.) The printed numbers are returned as a list so they can be checked.`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    return Array.from({ length: n }, (_, k) => n - k);
  },
  format: (o) => o.join(' '),
  pic(v, input, line) {
    const phase: Phase = line <= 2 ? 'before' : line >= 10 ? 'after' : 'live';
    const out = Array.isArray(v['out']) ? (v['out'] as number[]) : [];
    return callsPic(input.n, v['k'], phase, line === 5 || line === 8, out);
  },
  brute: {
    name: 'Return a fresh list from every call',
    idea: 'down(k) returns the whole countdown from k: it asks down(k - 1) for the countdown below k and puts k in front of it. Correct, but each call copies the list it got back, so the copying adds up to about n²/2 element moves.',
    watch: ['k', 'rest'],
    pic(v, input, line) {
      const phase: Phase = line === 1 ? 'before' : line === 9 ? 'after' : 'live';
      const rest = Array.isArray(v['rest']) ? (v['rest'] as number[]) : [];
      const results = phase === 'after' ? Array.from({ length: input.n }, (_, k) => input.n - k) : rest;
      return callsPic(input.n, v['k'], phase, line === 4 || line === 6 || line === 7, results);
    },
    listing: `function solve({ n }) {
  function down(k) {
    if (k === 0) {
      return [];
    }
    const rest = down(k - 1);
    return [k].concat(rest);
  }
  return down(n);
}`,
    notes: [
      header,
      N(2, 'Enters down(k), which returns the countdown k, k - 1, …, 1 as a new list.', 'Each call solves a problem one smaller than its caller\'s.', 'k is this call\'s own copy of the number; every call has its own frame.', 'Passing a shared list instead of returning one avoids the copies; the optimal version does that.', 'Recursion that builds its answer from the sub-answer.'),
      N(3, 'Checks for the base case k === 0.', 'Without a stopping point the calls would never end.', 'Zero numbers remain to print, so the countdown is empty.', 'Stopping at k === 1 with [1] also works but needs n >= 1 guaranteed.', 'The base case of every recursion.'),
      N(4, 'Returns the empty countdown.', 'Nothing is printed below 1.', 'An empty array literal, which the caller extends.', 'Returning null would force every caller to check for it.', 'The base case value.'),
      N(6, 'Asks down(k - 1) for the countdown below k and keeps it as rest.', 'The smaller problem is solved by the same function: this is the recursive step.', 'This call pauses here until the deeper calls all return.', 'Calling first and printing after is what makes the order matter; see line 7.', 'The recursive call on a smaller input.'),
      N(7, 'Returns k followed by the countdown below it.', 'k is larger than everything in rest, so it goes in front.', '[k].concat(rest) builds a new list, copying all of rest: that is the hidden cost.', 'rest.unshift(k) avoids a second list but still shifts every element.', 'Combining a sub-answer with the current item.'),
      N(9, 'Starts the recursion at n and returns its countdown.', 'down(n) is the whole answer.', 'The first call; the deepest call reached is down(0).', 'A loop from n down to 1 needs no recursion, but the task asks for it.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n + 1 calls, and the call for k copies a list of k - 1 numbers, about n²/2 moves in all; at any moment there are at most n + 1 frames and two lists of up to n numbers alive.' },
  },
  optimal: {
    name: 'Print first, then recurse on k - 1',
    idea: 'down(k) records k straight into a shared output list, then calls down(k - 1). Because the recording happens before the recursive call, the numbers come out in descending order, and nothing is ever copied.',
    watch: ['k', 'out'],
    listing: `function solve({ n }) {
  const out = [];
  function down(k) {
    if (k === 0) {
      return;
    }
    out.push(k);
    down(k - 1);
  }
  down(n);
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates out, the list that stands in for printed output.', 'Every call appends to this one list, so nothing is passed back up.', 'An empty array shared by all the calls through the closure.', 'Printing with console.log would lose the result for checking.', 'A shared accumulator for a recursion.'),
      N(3, 'Enters down(k), which prints k and everything below it.', 'Each call handles one number and delegates the rest.', 'k is this frame\'s own number; out is shared.', 'Passing out as a second parameter is the same idea without a closure.', 'Recursion with a side effect per call.'),
      N(4, 'Checks for the base case k === 0.', 'There is nothing left to print once k reaches 0.', 'The guard is tested before anything is printed.', 'Testing k < 1 is equivalent for valid input and safer for bad input.', 'The stopping condition of a recursion.'),
      N(5, 'Returns without printing anything.', 'This ends the chain of calls; each waiting call then finishes in turn.', 'A bare return with no value.', 'An if (k > 0) { … } wrapper instead of an early return says the same.', 'Leaving a base case.'),
      N(7, 'Prints k by appending it to out.', 'Printing before the recursive call makes k come out before the smaller numbers.', 'push adds k at the end of the shared list.', 'Moving this line after the recursive call would print 1 to n instead.', 'Pre-order work: act, then recurse.'),
      N(8, 'Calls down(k - 1) to print the rest of the countdown.', 'The rest of the job is the same problem, one smaller.', 'This frame waits here; when the call returns there is nothing left for it to do.', 'Because nothing follows it, this is a tail call and could be a loop.', 'The recursive step on a smaller input.'),
      N(10, 'Starts the countdown from n.', 'One call from the top prints every number.', 'The deepest call reached is down(0), the base case.', 'Calling down(n - 1) after pushing n by hand would special-case the first number.', 'The entry call of a recursive helper.'),
      N(11, 'Returns the printed numbers.', 'All calls have finished, so out holds n down to 1.', 'The shared list, now complete.', 'Returning out.slice() would protect it from later changes, not needed here.', 'Handing back an accumulator after recursion.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'n + 1 calls doing constant work each; the call stack is n + 1 frames deep at its peak, and the output holds n numbers.' },
  },
  teaching: {
    statement: 'Given a positive whole number n, print the numbers from n down to 1, one per step, using recursion rather than a loop. Here the printed numbers are collected in a list so the answer can be checked.',
    inputFormat: 'n: one whole number, at least 1.',
    outputFormat: 'The numbers n, n - 1, …, 1, separated by spaces.',
    intuition: 'Printing n to 1 is "print n, then print n - 1 to 1". The second part is the same task, smaller, so a function can call itself for it and stop when nothing is left (k = 0).',
    bruteForce: 'Have each call return a new list made of k followed by its sub-call\'s list. Correct, but every call copies the list below it: O(n²) moves.',
    optimal: 'Print k into a shared output, then recurse on k - 1, stopping at 0. O(n) time and O(n) stack depth.',
    edgeCases: ['n = 1 → just "1"; down(1) prints and then down(0) stops at once.', 'The largest original n (100) gives 101 nested calls, far below any stack limit.', 'Putting the print after the recursive call reverses the order to 1 … n.'],
    mistakes: ['Forgetting the base case, so the calls never stop (stack overflow).', 'Printing after the recursive call, which prints 1 to n.', 'Recursing on n instead of n - 1, which never gets closer to the base case.'],
    hints: ['If someone else could print n - 1 down to 1 for you, what would you do before asking them?', 'When should the calls stop?'],
    interview: 'Say the base case first, then the recursive step, and point out that the work before the call fixes the order. Mention the O(n) stack depth, and that this is a tail call a loop could replace.',
  },
  examples: [
    { name: 'Countdown from 5', raw: { n: '5' }, why: 'Five calls print 5 4 3 2 1; the sixth, down(0), is the base case.' },
    { name: 'Smallest n', raw: { n: '1' }, why: 'One print and an immediate base case.' },
    { name: 'Countdown from 3', raw: { n: '3' }, why: 'Short enough to follow every call going down and every return coming back up.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, rand() < 0.3 ? 3 : MAX)) };
  },
});
