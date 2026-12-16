import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly arity: number;
  readonly groups: number[][];
}

interface Out {
  readonly counts: number[];
  readonly result: number;
}

const header = solveNote(
  'feeds the argument groups to a curried sum one call at a time and reports when it fires and what it returns',
  'arity (how many parameters the wrapped function declares) and groups (the arguments of each call)',
  'A plain function simulates the curried wrapper so every step can be shown as data.',
  'Partial application in JavaScript: building a function up argument by argument, as in curry(fn)(a)(b, c).',
);

export const curry = problem<In, Out>({
  id: 'curry',
  title: 'Curry',
  source: restCredit(861, 'Curry', [
    page('TakeUForward practice page: "Curry"', 'https://takeuforward.org/practice/dsa/curry'),
    doocs(2632, 'Curry'),
    leetcode('curry', 2632, 'Curry'),
  ]),
  family: 'array',
  catalogueIds: ['t0861'],
  fields: [
    { name: 'arity', label: 'Arity (fn.length)', hint: 'A whole number from 0 to 10: how many parameters the wrapped sum function declares.' },
    { name: 'groups', label: 'Argument groups', hint: 'One group per call, separated by |, numbers 0 to 99 inside a group. Example: 4 | 1, 7 | | 2. An empty group is a call with no arguments.' },
  ],
  limits: 'Arity 0–10; 1–8 calls; values 0–99; the groups hold exactly arity values in total, and the last call is not empty unless arity is 0 (then there is exactly one empty call). (The original allows up to 1000 calls and parameters and values up to 100,000.)',
  parse(raw): Parsed<In> {
    const arity = intValue(raw['arity'], 'arity', 0, 10);
    if (!arity.ok) return arity;
    const text = (raw['groups'] ?? '').trim();
    const pieces = text.split('|').map((p) => p.trim());
    if (pieces.length > 8) return err('groups', `${S(pieces.length)} calls is too many; use at most 8 groups.`);
    const groups: number[][] = [];
    for (const piece of pieces) {
      if (piece === '') {
        groups.push([]);
        continue;
      }
      const g = intList(piece, 'groups', { min: 1, max: 10, lo: 0, hi: 99 });
      if (!g.ok) return g;
      groups.push(g.input);
    }
    const total = groups.reduce((s, g) => s + g.length, 0);
    if (total !== arity.input) return err('groups', `The groups hold ${S(total)} values in total, but arity is ${S(arity.input)}; they must be equal.`);
    if (arity.input === 0 && groups.length !== 1) return err('groups', 'With arity 0 the function fires on the first call: give exactly one empty group (leave the field empty).');
    if (arity.input > 0 && (groups[groups.length - 1] ?? []).length === 0) return err('groups', 'The last call must pass at least one value; otherwise the function would already have fired earlier.');
    return { ok: true, input: { arity: arity.input, groups } };
  },
  oracle({ groups }) {
    let running = 0;
    const counts = groups.map((g) => (running += g.length));
    return { counts, result: groups.flat().reduce((s, x) => s + x, 0) };
  },
  format: (o) => `held after each call: [${o.counts.join(', ')}]; fires on call ${S(o.counts.length)}; sum = ${S(o.result)}`,
  pic(v) {
    const shown = Array.isArray(v['next']) ? (v['next'] as number[]) : Array.isArray(v['held']) ? (v['held'] as number[]) : [];
    const marks: Record<string, number> = {};
    if (typeof v['k'] === 'number' && v['k'] < shown.length) marks['k'] = v['k'];
    return arrayViz(shown, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Copy the collected arguments on every call',
    idea: 'This is what the short recursive curry does: each call builds a brand-new argument list from the old one plus the new arguments, and fires once the list is long enough. Simple and immutable, but every call copies everything collected so far.',
    watch: ['c', 'held', 'next', 'k', 'counts', 'sum'],
    listing: `function solve({ arity, groups }) {
  let held = [];
  const counts = [];
  for (let c = 0; c < groups.length; c++) {
    const next = [];
    for (let k = 0; k < held.length; k++) {
      next.push(held[k]);
    }
    for (let k = 0; k < groups[c].length; k++) {
      next.push(groups[c][k]);
    }
    held = next;
    counts.push(held.length);
    if (held.length >= arity) {
      let sum = 0;
      for (let k = 0; k < arity; k++) {
        sum += held[k];
      }
      return { counts, result: sum };
    }
  }
}`,
    notes: [
      header,
      N(2, 'Starts with no arguments collected.', 'curry(fn) itself receives none of fn\'s arguments; they arrive in later calls.', 'held is an empty list that each call replaces with a longer copy.', 'A const list changed in place is the other design (the optimal one).', 'The starting state of partial application.'),
      N(3, 'Starts the record of how many arguments are held after each call.', 'The output shows how the wrapper fills up and when it fires.', 'One number is pushed per call.', 'Recording only the final call would hide the waiting calls.', 'Logging the state after each event.'),
      N(4, 'Makes the calls one after another, c = 0, 1, 2, …', 'Each group is the argument list of one call of the curried function.', 'c runs over the groups in order.', 'Real code chains the calls like f(4)(1, 7)(); a loop does the same for data.', 'Replaying a sequence of calls.'),
      N(5, 'Starts a fresh argument list for this call.', 'The recursive curry passes a new list (...args, ...more) to the next level.', 'next begins empty and is filled by copying.', 'Pushing into held directly avoids the copy; that is the optimal version.', 'Immutable updates: build a new value instead of changing the old one.'),
      N(6, 'Walks over every argument collected so far.', 'All of them must be copied into the new list.', 'k runs over held from first to last.', 'Spread syntax [...held] hides this loop but does the same work.', 'Copying an array element by element.'),
      N(7, 'Copies one old argument into the new list.', 'The new list must start with everything already collected.', 'push appends held[k] to next.', 'held.slice() copies in one call at the same cost.', 'The cost centre of copy-on-write.'),
      N(9, 'Walks over the arguments of this call.', 'They come after the ones already held.', 'k runs over the current group.', 'concat would join both lists in one call.', 'Appending a batch of values.'),
      N(10, 'Adds one new argument to the new list.', 'Arguments keep their order across calls: earlier calls first.', 'push appends groups[c][k].', 'unshift would reverse the order and break fn\'s parameters.', 'Appending in arrival order.'),
      N(12, 'Replaces the held list with the new copy.', 'The next call builds on this longer list.', 'held now points to next; the old list is garbage.', 'Keeping both lists would waste memory.', 'Swapping in a rebuilt value.'),
      N(13, 'Records how many arguments are held after this call.', 'It shows how close the wrapper is to firing.', 'held.length after the call.', 'Recording the remaining count (arity - length) says the same thing.', 'Logging progress.'),
      N(14, 'Checks whether enough arguments have arrived.', 'curry calls fn as soon as it has fn.length arguments; before that it returns another function.', 'held.length is compared with arity.', 'Checking === would also work here, but >= is how curry is usually written.', 'The firing test of a curried function.'),
      N(15, 'Starts the sum at 0.', 'The wrapped function adds up its parameters.', 'A running total.', 'reduce would hide the loop that fn performs.', 'Calling the wrapped function, here a sum.'),
      N(16, 'Walks over the first arity arguments.', 'fn only reads its declared parameters.', 'k runs from 0 to arity - 1.', 'Summing all of held gives the same total under these rules.', 'Passing exactly fn.length arguments.'),
      N(17, 'Adds one argument to the sum.', 'This is the body of the wrapped sum function.', 'sum grows by held[k].', 'A product or any other operation could stand here; the sum is fixed for this exercise.', 'Applying the wrapped function.'),
      N(19, 'Returns the per-call counts and fn\'s result.', 'The wrapper has fired; this call returns fn\'s value, not another function.', 'An object with counts and result.', 'Returning only the sum would hide when it fired.', 'Reporting the outcome of a call chain.'),
    ],
    complexity: { time: 'O(c · n)', space: 'O(n)', reason: 'Each of the c calls copies up to n held arguments into a new list, so the copying adds up to O(c · n); one list of n values is alive at a time.' },
  },
  optimal: {
    name: 'One shared buffer, appended in place',
    idea: 'Keep a single argument list for the whole chain and push each call\'s arguments onto it. Nothing is copied: each argument is stored once, and the function fires as soon as the list reaches the arity.',
    watch: ['c', 'x', 'held', 'counts', 'sum'],
    listing: `function solve({ arity, groups }) {
  const held = [];
  const counts = [];
  for (let c = 0; c < groups.length; c++) {
    for (const x of groups[c]) {
      held.push(x);
    }
    counts.push(held.length);
    if (held.length >= arity) {
      let sum = 0;
      for (const x of held) {
        sum += x;
      }
      return { counts, result: sum };
    }
  }
}`,
    notes: [
      header,
      N(2, 'Creates the one shared argument buffer.', 'Every call adds to the same list, so nothing is ever copied.', 'const: the list object stays the same, only its contents grow.', 'A new list per call is the copying version (the brute force).', 'Accumulating arguments in a closure variable.'),
      N(3, 'Starts the record of how many arguments are held after each call.', 'The output shows how the wrapper fills up and when it fires.', 'One number is pushed per call.', 'Recording only the final call would hide the waiting calls.', 'Logging the state after each event.'),
      N(4, 'Makes the calls one after another, c = 0, 1, 2, …', 'Each group is the argument list of one call of the curried function.', 'c runs over the groups in order.', 'Real code chains the calls like f(4)(1, 7)(); a loop does the same for data.', 'Replaying a sequence of calls.'),
      N(5, 'Takes each argument of this call in order.', 'Arguments keep their order: earlier calls first, left to right within a call.', 'for…of walks the values of the group.', 'held.push(...groups[c]) does the same in one line.', 'Appending a batch of values.'),
      N(6, 'Appends the argument to the shared buffer.', 'Each argument is stored exactly once.', 'push adds x at the end in O(1).', 'Writing to held[held.length] is the same thing.', 'Growing a buffer in place.'),
      N(8, 'Records how many arguments are held after this call.', 'It shows how close the wrapper is to firing.', 'held.length after the call.', 'Recording the remaining count (arity - length) says the same thing.', 'Logging progress.'),
      N(9, 'Checks whether enough arguments have arrived.', 'curry calls fn as soon as it has fn.length arguments; before that it returns another function.', 'held.length is compared with arity; arity 0 fires on the first call.', 'Checking === would also work here, but >= is how curry is usually written.', 'The firing test of a curried function.'),
      N(10, 'Starts the sum at 0.', 'The wrapped function adds up its parameters.', 'A running total.', 'Keeping a running sum while pushing would skip this loop, but a real curry cannot know what fn does.', 'Calling the wrapped function, here a sum.'),
      N(11, 'Takes each held argument.', 'fn receives all collected arguments; under these rules there are exactly arity of them.', 'for…of walks the buffer.', 'fn(...held) is what real code writes.', 'Spreading collected arguments into a call.'),
      N(12, 'Adds one argument to the sum.', 'This is the body of the wrapped sum function.', 'sum grows by the value x.', 'A product or any other operation could stand here; the sum is fixed for this exercise.', 'Applying the wrapped function.'),
      N(14, 'Returns the per-call counts and fn\'s result.', 'The wrapper has fired; this call returns fn\'s value, not another function.', 'An object with counts and result.', 'Returning only the sum would hide when it fired.', 'Reporting the outcome of a call chain.'),
    ],
    complexity: { time: 'O(n + c)', space: 'O(n)', reason: 'Every argument is pushed once and summed once, and each of the c calls does O(1) extra work; the buffer holds the n arguments.' },
  },
  teaching: {
    statement: 'In JavaScript, curry(fn) returns a wrapper that collects arguments over any number of calls and calls fn once it has as many as fn declares (fn.length); until then each call returns the wrapper again. Here fn is a sum of its parameters and is modelled as data: you are given the arity (fn.length) and the argument groups of the successive calls. Report how many arguments are held after each call and the value fn returns when it fires.',
    inputFormat: 'arity: a whole number 0–10 (fn.length). groups: one group per call, separated by |, each group holding 0 or more whole numbers; together they hold exactly arity values.',
    outputFormat: 'The number of arguments held after each call (the last call is the one that fires) and the sum fn returns.',
    intuition: 'A curried function is just a counter with a bag of arguments: every call drops its arguments into the bag, and the moment the bag holds fn.length of them, fn runs on the whole bag. The only design question is whether each call copies the bag or adds to a shared one.',
    bruteForce: 'Rebuild the argument list on every call, as the recursive curried(...args, ...more) one-liner does: O(c · n) copying for c calls and n arguments.',
    optimal: 'Push every call\'s arguments onto one shared buffer and fire when it is full: O(n + c) time, O(n) memory.',
    edgeCases: ['Arity 0: there is nothing to wait for, so the first (empty) call fires at once and returns 0.', 'A single call with every argument: it fires on call 1.', 'Empty calls in the middle: the count stays the same and the wrapper keeps waiting.'],
    mistakes: ['Firing on the number of calls instead of the number of arguments collected.', 'Sharing one buffer between two separate chains started from the same curried function, so their arguments mix (real code must start a fresh buffer per chain).', 'Using arguments.length or a rest parameter in fn, which makes fn.length 0 and fires immediately.'],
    hints: ['What decides whether a call returns a function or a value: the number of calls or the number of arguments?', 'Does each call need its own copy of the arguments collected so far?'],
    interview: 'Clarify that fn.length is the trigger and that calls may pass several or zero arguments. Write the recursive version first, then point out that it copies on every call and that a closure-held buffer avoids it, at the price of not reusing a partially applied function twice.',
  },
  examples: [
    { name: 'Mixed calls with an empty one', raw: { arity: '5', groups: '4 | 1, 7 | | 2, 6' }, why: 'One, two, zero and two arguments: held goes 1, 3, 3, 5 and fires on the fourth call with 20.' },
    { name: 'All at once', raw: { arity: '3', groups: '9, 0, 5' }, why: 'Every argument in the first call: it fires immediately with 14.' },
    { name: 'Arity 0', raw: { arity: '0', groups: '' }, why: 'The smallest case: fn takes no parameters, so the single empty call fires and returns 0.' },
    { name: 'One argument per call', raw: { arity: '4', groups: '3 | 3 | 8 | 1' }, why: 'The classic f(a)(b)(c)(d) chain: the wrapper waits three times, then returns 15.' },
  ],
  generate(rand) {
    const arity = rand() < 0.1 ? 0 : randInt(rand, 1, 10);
    if (arity === 0) return { arity: '0', groups: '' };
    const values = Array.from({ length: arity }, () => randInt(rand, 0, 99));
    const calls = randInt(rand, 1, Math.min(8, arity + 2));
    const sizes = new Array<number>(calls).fill(0);
    sizes[calls - 1] = 1;
    for (let k = 1; k < arity; k++) {
      const slot = randInt(rand, 0, calls - 1);
      sizes[slot] = (sizes[slot] ?? 0) + 1;
    }
    const groups: string[] = [];
    let at = 0;
    for (const size of sizes) {
      groups.push(values.slice(at, at + size).join(', '));
      at += size;
    }
    return { arity: S(arity), groups: groups.join(' | ') };
  },
});
