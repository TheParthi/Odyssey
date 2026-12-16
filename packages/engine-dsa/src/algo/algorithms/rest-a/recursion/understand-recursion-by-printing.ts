import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the lines a recursive function prints when it announces each call on the way in and again on the way out',
  'n',
  'The recursion lives in a helper, so solve stays a plain entry point that hands back the printed lines.',
  'Learning how a call stack unwinds: the order of work before and after a recursive call.',
);

const MAX = 10;

/**
 * The calls f(n), f(n - 1), …, f(lowest). A call is active while it is in `active`; the others
 * have returned.
 */
function callsPic(name: string, n: number, lowest: number, active: (j: number) => boolean, current: number | null, results: ReadonlyArray<string>): Viz {
  const tree: Array<{ id: number; parent: number | null; label: string; note: string; state: 'active' | 'returned' }> = [];
  for (let j = n; j >= lowest; j--) {
    tree.push({ id: n - j, parent: j === n ? null : n - j - 1, label: `${name}(${S(j)})`, note: `k = ${S(j)}`, state: active(j) ? 'active' : 'returned' });
  }
  const frames = ['solve'];
  for (let j = n; j >= lowest; j--) if (active(j)) frames.push(`${name}(${S(j)})`);
  return { kind: 'calls', frames, tree, current: current === null ? null : n - current, results: [...results] };
}

export const understandRecursionByPrinting = problem<In, string[]>({
  id: 'understand-recursion-by-printing',
  title: 'Understand Recursion by Printing',
  source: restCredit(1047, 'Understand Recursion by Printing', [tufPage('understand-recursion-by-printing', 'Understand Recursion by Printing')]),
  family: 'recursion',
  catalogueIds: ['t1047'],
  fields: [{ name: 'n', label: 'Number n', hint: `A whole number from 0 to ${String(MAX)}.` }],
  limits: `n from 0 to ${String(MAX)}, as in the original. The printed lines ("enter k" on the way in, "exit k" on the way out) are returned as a list so they can be checked; the wording is Odyssey's own.`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 0, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const down = Array.from({ length: n + 1 }, (_, j) => `enter ${S(n - j)}`);
    const up = Array.from({ length: n + 1 }, (_, j) => `exit ${S(j)}`);
    return [...down, ...up];
  },
  format: (o) => o.join(', '),
  pic(v, input) {
    const out = Array.isArray(v['out']) ? (v['out'] as string[]) : [];
    const entered = out.filter((x) => x.startsWith('enter')).length;
    const exited = out.length - entered;
    const k = typeof v['k'] === 'number' ? v['k'] : null;
    return callsPic('visit', input.n, input.n - entered + 1, (j) => j >= exited, k, out);
  },
  brute: {
    name: 'Return a fresh list from every call',
    idea: 'trace(k) returns all the lines for k and everything below it: "enter k", then the lines of trace(k - 1), then "exit k". Correct, but every call copies the list it got back, so the copying adds up to about n² line moves.',
    watch: ['k', 'inner'],
    pic(v, input, line) {
      const k = typeof v['k'] === 'number' ? v['k'] : null;
      const inner = Array.isArray(v['inner']) ? (v['inner'] as string[]) : [];
      if (line === 1) return callsPic('trace', input.n, input.n + 1, () => false, null, []);
      if (k === null) return callsPic('trace', input.n, 0, () => false, null, []);
      const deeperReturned = line === 6 || line === 7;
      return callsPic('trace', input.n, deeperReturned ? 0 : k, (j) => j >= k, k, inner);
    },
    listing: `function solve({ n }) {
  function trace(k) {
    if (k === 0) {
      return ['enter 0', 'exit 0'];
    }
    const inner = trace(k - 1);
    return ['enter ' + k].concat(inner, ['exit ' + k]);
  }
  return trace(n);
}`,
    notes: [
      header,
      N(2, 'Enters trace(k), which returns every line printed for k and the calls below it.', 'Each call solves the same task one level smaller than its caller.', 'k is this frame\'s own copy; every call has its own frame on the stack.', 'Appending to one shared list avoids the copies; the optimal approach does that.', 'Recursion that builds its answer from the sub-answer.'),
      N(3, 'Checks for the base case k === 0.', 'The calls must stop somewhere, and 0 is the lowest level.', 'Level 0 still prints its own enter and exit lines.', 'Stopping below 0 (at k === -1) also works but adds a call that prints nothing.', 'The base case of a recursion.'),
      N(4, 'Returns the two lines of level 0: enter, then exit.', 'Nothing is called below 0, so its exit comes straight after its entry.', 'A two-element array literal that the caller extends.', 'Returning an empty list here would leave level 0 unprinted.', 'The base case value.'),
      N(6, 'Asks trace(k - 1) for every line below this level, as inner.', 'All of the deeper calls happen between this level\'s enter and exit.', 'This frame pauses here until the deeper calls have all returned.', 'Calling it after building the exit line would put the lines out of order.', 'The recursive call on a smaller input.'),
      N(7, 'Returns "enter k", then the deeper lines, then "exit k".', 'This is exactly the order the calls happen in: in, all the way down and back, out.', 'concat builds a new list, copying all of inner: that is the hidden cost.', 'Pushing into inner in place would still need the enter line at the front.', 'Wrapping a sub-answer with work before and after.'),
      N(9, 'Starts the recursion at n and returns its lines.', 'trace(n) covers every level from n down to 0.', 'The first call; the deepest call reached is trace(0).', 'A pair of loops could print the same lines without recursion, but the task is about the call stack.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'There are n + 1 calls, and the call for k copies about 2k lines, about n² moves in all; at most n + 1 frames and a few lists of up to 2n + 2 lines are alive at once.' },
  },
  optimal: {
    name: 'Print before and after the recursive call',
    idea: 'visit(k) records "enter k", calls visit(k - 1) when k is above 0, and then records "exit k". The work before the call happens on the way down, the work after it on the way back up, so the exits come out in reverse order. Nothing is copied.',
    watch: ['k', 'out'],
    listing: `function solve({ n }) {
  const out = [];
  function visit(k) {
    out.push('enter ' + k);
    if (k > 0) {
      visit(k - 1);
    }
    out.push('exit ' + k);
  }
  visit(n);
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates out, the list that stands in for printed output.', 'Every call appends to this one list, in the order the lines are printed.', 'An empty array shared by all calls through the closure.', 'console.log would print the lines but lose them for checking.', 'A shared accumulator for a recursion.'),
      N(3, 'Enters visit(k), which prints its own two lines around the calls below it.', 'Each level handles only itself and delegates the rest.', 'k is this frame\'s number; out is shared by every frame.', 'Passing out as a parameter is the same idea without a closure.', 'Recursion with a side effect per call.'),
      N(4, 'Prints "enter k" on the way in.', 'This line runs before any deeper call, so entries come out n, n - 1, …, 0.', 'push appends the line to out.', 'Moving it after the recursive call would print the entries in reverse.', 'Pre-order work: act, then recurse.'),
      N(5, 'Checks whether there is a lower level to visit.', 'Level 0 is the base case: it calls nothing.', 'When k is 0 the call is skipped and the exit line follows at once.', 'An early return at k === 0 would also skip the exit line, which must still be printed.', 'Guarding the recursive call instead of returning early.'),
      N(6, 'Calls visit(k - 1); this step shows the moment it has returned.', 'All deeper lines are printed between this level\'s entry and exit.', 'The frame waits here while the deeper calls run, then continues.', 'A tail call would leave nothing to do afterwards; here the exit line still waits.', 'The recursive call on a smaller input.'),
      N(8, 'Prints "exit k" on the way back out.', 'This runs only after every deeper call has finished, so exits come out 0, 1, …, n.', 'push appends the line to out.', 'Printing it before the call would mix exits in with entries.', 'Post-order work: recurse, then act.'),
      N(10, 'Starts the recursion at n.', 'One call from the top prints every level.', 'The deepest call reached is visit(0).', 'Starting at n - 1 would skip level n.', 'The entry call of a recursive helper.'),
      N(11, 'Returns the printed lines.', 'All calls have returned, so out holds 2(n + 1) lines.', 'The shared list, now complete.', 'Returning a copy is unnecessary since nothing changes it later.', 'Handing back an accumulator after recursion.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'n + 1 calls doing constant work each; the stack is n + 1 frames deep at its peak, and the output holds 2(n + 1) lines.' },
  },
  teaching: {
    statement: 'Write a recursive function of a whole number n that announces itself twice: once when it is entered, before it calls itself with n - 1, and once when it is about to leave, after that call has finished. At 0 it calls nothing but still announces both. Here the announcements are collected as lines like "enter 2" and "exit 2".',
    inputFormat: 'n: one whole number from 0 to 10.',
    outputFormat: 'The printed lines in order, separated by commas.',
    intuition: 'A call cannot finish until the call it made has finished. So the entries are printed going down (n first) and the exits coming back up (0 first): the call stack works like a stack of plates.',
    bruteForce: 'Have each call return its whole list of lines, built from the deeper call\'s list: correct, but O(n²) because of the copying.',
    optimal: 'Print the entry, recurse if k > 0, then print the exit into one shared list: O(n) time and O(n) stack depth.',
    edgeCases: ['n = 0 → just "enter 0, exit 0": the base case still prints both lines.', 'n = 10 → 22 lines; 11 nested calls are far below any stack limit.', 'Returning early at k = 0 would skip the exit line of level 0.'],
    mistakes: ['Putting both prints before the recursive call, which prints every exit straight after its entry.', 'Returning early in the base case and forgetting its exit line.', 'Recursing on k instead of k - 1, so the calls never stop.'],
    hints: ['Which line can a call print before it knows anything about the deeper calls?', 'When does a call get to run the code after its recursive call?'],
    interview: 'Draw the call stack: frames are pushed going down and popped coming back. Work before the recursive call runs top-down, work after it runs bottom-up; the stack depth is n + 1.',
  },
  examples: [
    { name: 'Three levels', raw: { n: '2' }, why: 'Entries 2, 1, 0 going down, then exits 0, 1, 2 coming back up.' },
    { name: 'n = 0', raw: { n: '0' }, why: 'The base case alone: it calls nothing but still prints both lines.' },
    { name: 'Five levels', raw: { n: '4' }, why: 'Deep enough to see the call stack grow to five frames and unwind.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 0, rand() < 0.3 ? 2 : MAX)) };
  },
});
