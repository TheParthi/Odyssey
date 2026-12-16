import type { Parsed, Viz } from '../../../types.js';
import { N, S, gfg, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  /** Bottom first: the last entry is the top of the stack. */
  readonly stack: number[];
}

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

/**
 * The stack picture. `shown` is the stack drawn in the middle (bottom first); `tokens` are the
 * cells on the left; the output row fills in only when solve returns the sorted stack.
 */
function stackPic(tokens: ReadonlyArray<number>, at: number | null, shown: ReadonlyArray<number>, done: ReadonlyArray<number> | null, size: number): Viz {
  const output = done === null ? Array.from({ length: size }, () => '') : done.map(S);
  return { kind: 'stack', tokens: tokens.map(S), at, stack: shown.map(S), output };
}

const header = solveNote(
  'sorts the stack so the smallest value is at the bottom and the largest on top, and returns it bottom first',
  'stack (an array used as a stack: push and pop work on its last entry, the top)',
  'An array with push and pop is JavaScript\'s natural stack; only its top is ever touched.',
  'Ordering work that can only be reached from one end: trays, plates, undo histories.',
);

const copyNote = N(2, 'Copies the input into st, the stack that will be sorted.', 'The problem sorts the stack in place; copying keeps the caller\'s array unchanged for the playground.', 'slice makes a new array with the same entries, bottom first.', 'Sorting stack itself would also be correct for the problem as stated.', 'Working on a copy of input data.');

export const sortAStack = problem<In, number[]>({
  id: 'sort-a-stack',
  title: 'Sort a Stack',
  source: restCredit(176, 'Sort a Stack', [tufPage('sort-a-stack', 'Sort a Stack'), gfg('sort-a-stack', 'Sort a Stack', 'related')]),
  family: 'stack-queue',
  catalogueIds: ['t0176'],
  fields: [{ name: 'stack', label: 'Stack (bottom first)', hint: 'Whole numbers from -100 to 100, separated by commas, bottom first: the last one is the top. 1 to 10 of them.' }],
  limits: '1–10 values, each -100 to 100. (The original allows up to 100 values; ten keep every push and pop readable.)',
  parse(raw): Parsed<In> {
    const s = intList(raw['stack'], 'stack', { min: 1, max: 10, lo: -100, hi: 100 });
    if (!s.ok) return s;
    return { ok: true, input: { stack: s.input } };
  },
  oracle({ stack }) {
    return [...stack].sort((a, b) => a - b);
  },
  format: (o) => `bottom [${o.join(', ')}] top`,
  pic(v, input, line) {
    const st = nums(v['st']);
    return stackPic(st, st.length > 0 ? st.length - 1 : null, nums(v['tmp']), line === 14 ? st : null, input.stack.length);
  },
  brute: {
    name: 'Recursion: pop, sort the rest, insert back',
    idea: 'Pop the top value, sort the smaller stack that is left by the same method, then insert the popped value back into its place. Inserting is recursive too: while the top is bigger than the value, pop the top, insert deeper, and push the top back. Only push and pop are used, but the call stack holds up to n values: O(n²) time, O(n) stack memory.',
    watch: ['st', 'x', 'top'],
    pic(v, input, line) {
      return stackPic(input.stack, null, nums(v['st']), line === 4 ? nums(v['st']) : null, input.stack.length);
    },
    listing: `function solve({ stack }) {
  const st = stack.slice();
  sortStack(st);
  return st;
}
function sortStack(st) {
  if (st.length === 0) {
    return;
  }
  const x = st.pop();
  sortStack(st);
  insert(st, x);
}
function insert(st, x) {
  if (st.length === 0 || st[st.length - 1] <= x) {
    st.push(x);
    return;
  }
  const top = st.pop();
  insert(st, x);
  st.push(top);
}`,
    notes: [
      header,
      copyNote,
      N(3, 'Sorts st by recursion.', 'sortStack rearranges st itself, using only push and pop.', 'The call returns when st is sorted, smallest at the bottom.', 'Draining into an array and calling sort would break the "stack operations only" rule.', 'Handing the work to a recursive helper.'),
      N(4, 'Returns the sorted stack, bottom first.', 'st now runs from the smallest value at the bottom to the largest on top.', 'The same array, changed in place by the calls above.', 'Returning nothing (the in-place form) works when the caller keeps the array.', 'Reporting an in-place result.'),
      N(6, 'Starts sorting the stack st.', 'Each call sorts the whole stack it is given, by sorting a smaller one first.', 'The stack shrinks by one value per level of calls.', 'Passing a size instead of popping would need indexing, which a stack does not offer.', 'Recursion that shrinks its input by one.'),
      N(7, 'Checks whether the stack is empty.', 'An empty stack is already sorted: this is where the calls stop.', 'st.length === 0 after every value has been popped on the way down.', 'Stopping at one value works too and saves a call per level.', 'The base case of a recursion.'),
      N(8, 'Returns at once: nothing to sort.', 'The deepest call has no values left.', 'A bare return ends this call; its caller carries on.', 'Returning st would be unused, since st is changed in place.', 'Ending a base case.'),
      N(10, 'Pops the top value and keeps it in x.', 'x is set aside while the rest of the stack gets sorted.', 'pop removes and returns the last entry, the top.', 'Holding x in a variable is what makes the call stack the hidden helper storage.', 'Taking one item out before recursing on the rest.'),
      N(11, 'Sorts the smaller stack that is left.', 'Once the rest is sorted, x only has to be slotted into place.', 'The same function on a stack one value shorter.', 'A loop cannot do this without an explicit second stack.', 'Solving the smaller problem first.'),
      N(12, 'Inserts x back into the sorted stack, in order.', 'Putting x in its place keeps the whole stack sorted.', 'insert pushes x above every value that is not larger than it.', 'Pushing x straight on top would break the order when x is small.', 'Insertion sort, done with stack operations.'),
      N(14, 'Starts inserting x into the sorted stack st.', 'st is sorted (largest on top); x must end up between the right neighbours.', 'Each call either places x or moves one larger value out of the way.', 'Scanning the stack by index would need random access.', 'Recursive insertion into a sorted stack.'),
      N(15, 'Checks whether x can go right on top.', 'If the stack is empty or its top is not larger than x, x belongs above it.', 'st[st.length - 1] is the top; || stops before reading it on an empty stack.', 'Using < instead of <= also sorts, but moves equal values for nothing.', 'Finding the insertion point in a sorted stack.'),
      N(16, 'Pushes x on top: it is in its sorted place.', 'Everything below x is not larger than it.', 'push adds x as the new top.', 'Nothing simpler places a value on a stack.', 'Placing an item at its insertion point.'),
      N(17, 'Ends this insertion: x has been placed.', 'The callers only need to put back the values they lifted.', 'A bare return to the waiting caller.', 'An else block around the lines below would do the same.', 'Ending a recursive placement.'),
      N(19, 'Lifts the top value, which is larger than x, out of the way.', 'x must go below it, so it is held in top while x goes deeper.', 'pop removes and returns the top.', 'An explicit second stack would hold these values instead of the call frames.', 'Uncovering the insertion point.'),
      N(20, 'Inserts x into the stack below.', 'The insertion point is somewhere under the lifted value.', 'The same function on a stack one value shorter.', 'A loop with a helper stack does this without recursion.', 'Recursing towards the insertion point.'),
      N(21, 'Puts the lifted value back on top.', 'It is larger than x and than everything below, so it belongs above them.', 'push restores it as the top.', 'Forgetting this line would lose values.', 'Restoring what was lifted.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n values may sink past up to n values when inserted, so O(n²) pops and pushes; the call stack is up to about n frames deep at once.' },
  },
  optimal: {
    name: 'Helper stack, no recursion',
    idea: 'Keep a second stack, tmp, sorted with the smallest value on top. Pop x from st; while tmp\'s top is smaller than x, move it back onto st; then push x onto tmp. When st is empty, pour tmp back into st. It is still insertion sort, O(n²) in the worst case like the recursion, but the waiting values sit on an explicit stack instead of the call stack, so there is no recursion depth to run out of.',
    watch: ['st', 'tmp', 'x'],
    listing: `function solve({ stack }) {
  const st = stack.slice();
  const tmp = [];
  while (st.length > 0) {
    const x = st.pop();
    while (tmp.length > 0 && tmp[tmp.length - 1] < x) {
      st.push(tmp.pop());
    }
    tmp.push(x);
  }
  while (tmp.length > 0) {
    st.push(tmp.pop());
  }
  return st;
}`,
    notes: [
      header,
      copyNote,
      N(3, 'Starts the helper stack tmp, empty.', 'tmp collects the values in order: largest at the bottom, smallest on top.', 'An empty array used as a second stack.', 'The recursion keeps the same values in its call frames instead.', 'Sorting with two stacks.'),
      N(4, 'Keeps going while st still has values to place.', 'Every value must pass through tmp once (and maybe come back a few times).', 'Stops when st is empty; then tmp holds everything in order.', 'A for loop over a count fails: values moved back onto st are counted again.', 'Draining one stack into another.'),
      N(5, 'Pops the top of st into x, the value to place.', 'x has to find its spot in tmp.', 'pop removes and returns the top.', 'Peeking first and popping later adds a step for nothing.', 'Taking the next item to insert.'),
      N(6, 'Checks whether tmp\'s top is smaller than x.', 'tmp keeps its smallest value on top, so smaller values must move off before x can go down.', 'tmp[tmp.length - 1] is the top; the && test stops on an empty tmp.', 'Using <= also sorts but moves equal values back and forth.', 'Finding the insertion point in a sorted stack.'),
      N(7, 'Moves tmp\'s top back onto st.', 'It is smaller than x, so it must sit above x in tmp; it waits on st meanwhile.', 'tmp.pop() returns the top and st.push puts it on st.', 'A third stack would also hold it, at the cost of more memory and code.', 'Shuffling items between two stacks.'),
      N(9, 'Pushes x onto tmp, in its sorted place.', 'Every value left in tmp under x is not smaller than x.', 'push adds x as the new top of tmp.', 'Pushing onto st would undo the sort.', 'Placing an item at its insertion point.'),
      N(11, 'Pours tmp back into st while tmp has values.', 'tmp has its smallest value on top; popping it first puts the smallest at st\'s bottom.', 'Stops when tmp is empty.', 'Returning tmp reversed gives the same order without the pour.', 'Reversing a stack by moving it.'),
      N(12, 'Moves tmp\'s top onto st.', 'Values arrive in increasing order, so st ends with the largest on top.', 'tmp.pop() returns the top and st.push adds it to st.', 'Nothing simpler moves one value between stacks.', 'Transferring between stacks.'),
      N(14, 'Returns the sorted stack, bottom first.', 'st now runs from the smallest at the bottom to the largest on top.', 'The same array, refilled in order.', 'Returning nothing (the in-place form) works when the caller keeps the array.', 'Reporting an in-place result.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'In the worst case each value makes up to n values move back to st before it settles: O(n²) moves. tmp holds up to n values on the heap; no recursion is used.' },
  },
  teaching: {
    statement: 'You are given a stack of whole numbers. Sort it so that the largest value is on top and the smallest at the bottom, using only stack operations: push, pop, peek at the top and test for empty. You may not index into it or copy it into an array to sort. The stack is changed in place.',
    inputFormat: 'stack: whole numbers separated by commas, listed from the bottom of the stack to the top.',
    outputFormat: 'The sorted stack, listed from bottom to top: smallest first, largest last (on top).',
    intuition: 'A stack can only be reached from the top, so sorting it is insertion sort: take a value off, make the rest sorted, then slide the value down to its place. Something has to hold the values lifted on the way — either the call stack (recursion) or a second stack.',
    bruteForce: 'Recursion, as the problem asks: pop x, sort the rest recursively, then insert x with a second recursion that lifts larger values out of the way. O(n²) time, O(n) call-stack memory.',
    optimal: 'The same insertion sort with an explicit helper stack instead of recursion: O(n²) time in the worst case and O(n) memory, but no deep recursion. (Without the stack-only rule, draining into an array and sorting would take O(n log n).)',
    edgeCases: [
      'One value: already sorted, returned as it is.',
      'Already sorted (largest on top): every value goes straight back, so the work is about linear.',
      'Sorted the wrong way (smallest on top): the worst case, with the most lifting.',
      'Repeated values stay together; the <= test means equal values are not lifted.',
    ],
    mistakes: [
      'Forgetting to push the lifted value back after inserting deeper, which loses values.',
      'Peeking at the top of an empty stack in the insert test.',
      'Getting the direction backwards: the largest must end on top.',
    ],
    hints: [
      'If the stack below the top value were already sorted, how would you put that top value in its place?',
      'When a value has to go deeper, where can the values above its spot wait?',
    ],
    interview: 'Ask which end should hold the largest value and whether a helper stack is allowed. Write the two-function recursion (sortStack, insert), then say it is insertion sort with O(n²) time and O(n) stack depth; offer the two-stack loop when recursion depth is a concern.',
  },
  examples: [
    { name: 'Mixed values with a repeat', raw: { stack: '7, -3, 12, 5, -3, 0' }, why: 'Several values must sink past larger ones; the two -3s end up together at the bottom.' },
    { name: 'Smallest on top (worst case)', raw: { stack: '9, 6, 4, 1' }, why: 'Every insert has to lift all values above its spot.' },
    { name: 'Already sorted', raw: { stack: '-20, 15, 30' }, why: 'Every value goes straight back where it was.' },
    { name: 'Single value', raw: { stack: '42' }, why: 'The smallest stack: nothing to compare.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 5 : 100;
    return { stack: Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(', ') };
  },
});
