import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly v1: number[];
  readonly v2: number[];
}

const LO = -2147483648;
const HI = 2147483647;
const MAX = 6;

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

/** Token index (v1's values first, then v2's) of each value in the order the iterator hands them out. */
function order(input: In): number[] {
  const seq: number[] = [];
  const len = Math.max(input.v1.length, input.v2.length);
  for (let k = 0; k < len; k++) {
    if (k < input.v1.length) seq.push(k);
    if (k < input.v2.length) seq.push(input.v1.length + k);
  }
  return seq;
}

/** Both lists as tokens; the slot under each says when it was handed out; the stack shows what still waits. */
function draw(input: In, given: number, waiting: ReadonlyArray<string>): Viz {
  const seq = order(input);
  const tokens = [...input.v1.map((x) => `v1: ${S(x)}`), ...input.v2.map((x) => `v2: ${S(x)}`)];
  const output = tokens.map(() => '');
  seq.slice(0, given).forEach((t, p) => {
    output[t] = `#${S(p + 1)}`;
  });
  const next = seq[given];
  return { kind: 'stack', tokens, at: next === undefined ? null : next, stack: [...waiting], output };
}

const header = solveNote(
  'builds one ZigzagIterator over v1 and v2, keeps calling next while hasNext says yes, and returns the values in the order they came out',
  'v1 and v2, the two lists',
  'solve stands in for the judge: it creates the iterator once and drains it with hasNext/next.',
  'Iterator design questions, where values must be produced one at a time on request.',
);

const driver = [
  N(2, 'Creates the iterator, it, over the two lists.', 'Every later call must reach the same object, which remembers where it is.', 'new runs the constructor once, before any call.', 'A generator function would also work in JavaScript, but the problem asks for a class.', 'The first step of any design problem: build the object.'),
  N(3, 'Starts the empty list out for the values handed out.', 'The judge compares the whole sequence of next() results.', 'Each pass of the loop pushes one value.', 'Printing the values one by one would leave nothing to compare.', 'Collecting the answers of a sequence of calls.'),
  N(4, 'Asks the iterator whether any value is left, into more.', 'The loop must not call next when nothing is left.', 'hasNext is called once here and once after each next.', 'Calling hasNext inside the loop condition would hide a method call in a test.', 'The standard "while it has a next one" drain of an iterator.'),
  N(5, 'Keeps going while the iterator still has values.', 'Each pass hands out exactly one value.', 'more was set by the last hasNext call.', 'A for loop over the total count works but ignores the iterator protocol.', 'Draining an iterator.'),
  N(6, 'Takes the next value from the iterator and records it.', 'This is the call whose order the problem is about.', 'next returns one number, which push appends to out.', 'Peeking without advancing would need a separate method.', 'Consuming one item from an iterator.'),
  N(7, 'Asks again whether a value is left, into more.', 'The value just taken may have been the last one.', 'Updating more decides whether the loop runs again.', 'Counting down a total instead would duplicate the iterator\'s own knowledge.', 'Re-checking an iterator after each step.'),
  N(9, 'Returns every value in the order the iterator gave them.', 'The iterator is now empty, so the sequence is complete.', 'out holds one number per call to next.', 'Returning only the count would lose the order being tested.', 'The end of draining an iterator.'),
  N(11, 'Declares the ZigzagIterator class.', 'The problem asks for an object with next and hasNext that remembers its place.', 'The class body holds only methods; the state is set in the constructor.', 'A closure returning two functions would be an equivalent design.', 'Design questions that wrap state behind methods.'),
];

export const zigzagIterator = problem<In, number[]>({
  id: 'zigzag-iterator',
  title: 'Zigzag Iterator',
  source: restCredit(442, 'Zigzag Iterator', [tufPage('zigzag-iterator', 'Zigzag Iterator'), doocs(281, 'Zigzag Iterator'), leetcode('zigzag-iterator', 281, 'Zigzag Iterator')]),
  family: 'stack-queue',
  catalogueIds: ['t0442'],
  fields: [
    { name: 'v1', label: 'First list v1', hint: `Whole numbers separated by commas, 0 to ${S(MAX)} of them; may be left empty.` },
    { name: 'v2', label: 'Second list v2', hint: `Whole numbers separated by commas, 0 to ${S(MAX)} of them; may be left empty, but not both lists.` },
  ],
  limits: `Each list holds 0–${S(MAX)} whole numbers in the 32-bit range, and together at least one. (The original allows up to 1000 per list; six keep every hand-out visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['v1'], 'v1', { min: 0, max: MAX, lo: LO, hi: HI });
    if (!a.ok) return a;
    const b = intList(raw['v2'], 'v2', { min: 0, max: MAX, lo: LO, hi: HI });
    if (!b.ok) return b;
    if (a.input.length + b.input.length === 0) return err('v1', 'Enter at least one number in v1 or v2; both lists are empty.');
    return { ok: true, input: { v1: a.input, v2: b.input } };
  },
  oracle({ v1, v2 }) {
    return Array.from({ length: Math.max(v1.length, v2.length) }, (_, k) => [v1[k], v2[k]])
      .flat()
      .filter((x): x is number => x !== undefined);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input, line) {
    const q = Array.isArray(v['this.q']) ? (v['this.q'] as unknown[]) : null;
    const lists = [input.v1, input.v2];
    const total = input.v1.length + input.v2.length;
    if (q !== null) {
      const cursors = q.flatMap((c) => {
        const p = nums(c);
        const w = p[0];
        const pos = p[1];
        return w === undefined || pos === undefined ? [] : [[w, pos] as const];
      });
      const left = cursors.reduce((s, [w, pos]) => s + ((lists[w] ?? []).length - pos), 0);
      const given = line >= 12 && line <= 16 ? 0 : total - left;
      return draw(input, given, cursors.map(([w, pos]) => `v${S(w + 1)} from [${S(pos)}]`));
    }
    return draw(input, nums(v['out']).length, []);
  },
  brute: {
    name: 'Interleave everything up front',
    idea: 'The constructor copies both lists into one array in zigzag order; next just walks that array with an index. Each call is O(1), but the whole copy is built before the first value is asked for and takes O(n + m) extra memory.',
    watch: ['more', 'out', 'this.all', 'this.at', 'k', 'x'],
    pic(v, input) {
      const all = nums(v['this.all']);
      const at = typeof v['this.at'] === 'number' ? v['this.at'] : null;
      if (at !== null) return draw(input, at, all.slice(at).map(S));
      return draw(input, nums(v['out']).length, []);
    },
    listing: `function solve({ v1, v2 }) {
  const it = new ZigzagIterator(v1, v2);
  const out = [];
  let more = it.hasNext();
  while (more) {
    out.push(it.next());
    more = it.hasNext();
  }
  return out;
}
class ZigzagIterator {
  constructor(v1, v2) {
    this.all = [];
    this.at = 0;
    for (let k = 0; k < Math.max(v1.length, v2.length); k++) {
      if (k < v1.length) this.all.push(v1[k]);
      if (k < v2.length) this.all.push(v2[k]);
    }
  }
  hasNext() {
    return this.at < this.all.length;
  }
  next() {
    const x = this.all[this.at];
    this.at++;
    return x;
  }
}`,
    notes: [
      header,
      ...driver,
      N(12, 'Runs once when the iterator is created, with both lists.', 'All the interleaving work of this version happens here.', 'It receives v1 and v2 and fills this.all.', 'Doing the work lazily in next is what the optimal version does.', 'Preparing an object\'s state at construction time.'),
      N(13, 'Starts this.all, the merged list in zigzag order.', 'next will simply read from it, one position at a time.', 'An empty array that the loop below fills.', 'Keeping references to v1 and v2 instead avoids the copy.', 'Precomputing an answer list.'),
      N(14, 'Starts this.at at 0, the position of the next value to hand out.', 'The iterator must remember how far it has got between calls.', 'A plain index into this.all.', 'Removing values from the front of this.all would cost O(n) per call.', 'An index-based cursor over an array.'),
      N(15, 'Walks the positions k from 0 up to the end of the longer list.', 'The zigzag order takes position k from v1, then position k from v2.', 'The bound is the larger length, so neither list is cut short.', 'Looping over the shorter length and appending the leftovers also works.', 'Merging lists by position.'),
      N(16, 'Adds v1[k] if v1 still has a value at position k.', 'v1 goes first at every position.', 'The check skips v1 once it has run out.', 'Without the check, undefined would be pushed for the shorter list.', 'Guarding reads past the end of a shorter list.'),
      N(17, 'Adds v2[k] if v2 still has a value at position k.', 'v2 follows v1 at every position.', 'The same guard, for the second list.', 'Swapping lines 16 and 17 would start the zigzag with v2.', 'Guarding reads past the end of a shorter list.'),
      N(20, 'Defines hasNext: is any value left?', 'The caller must know when to stop calling next.', 'It returns a boolean and changes nothing.', 'Returning the count left would be a different interface.', 'The query half of an iterator.'),
      N(21, 'Answers whether the cursor is still inside the merged list.', 'Values remain exactly when this.at has not reached the end.', 'A single comparison with the merged length.', 'Comparing with v1.length + v2.length gives the same number.', 'Checking a cursor against the end.'),
      N(23, 'Defines next: hand out one value and move on.', 'This is the call that produces the zigzag sequence.', 'It returns the value at the cursor.', 'Throwing when empty is common, but hasNext guards every call here.', 'The advancing half of an iterator.'),
      N(24, 'Reads the value x at the cursor.', 'It is the next value in zigzag order, already placed by the constructor.', 'A plain array read.', 'Reading and advancing in one expression (this.all[this.at++]) is shorter but harder to follow.', 'Reading the current item of a cursor.'),
      N(25, 'Moves the cursor one place forward.', 'The value just read must not be handed out again.', 'this.at grows by one.', 'Forgetting this line makes next return the same value forever.', 'Advancing a cursor.'),
      N(26, 'Returns the value that was read.', 'The caller gets one value per call.', 'x was saved before the cursor moved.', 'Returning this.all[this.at] now would give the next value instead.', 'Handing out the current item.'),
    ],
    complexity: { time: 'O(n + m) to build, O(1) per call', space: 'O(n + m)', reason: 'The constructor copies every value of both lists once; afterwards each call is one read and one increment, but the copy holds all n + m values.' },
  },
  optimal: {
    name: 'A queue of cursors, taken in turn',
    idea: 'Keep a queue of cursors, one per list that still has values: [which list, next position]. next takes the cursor at the front, reads its value, and puts the cursor back at the end only if its list has more. Nothing is copied, and the same code works for any number of lists.',
    watch: ['more', 'out', 'this.q', 'w', 'pos', 'list'],
    listing: `function solve({ v1, v2 }) {
  const it = new ZigzagIterator(v1, v2);
  const out = [];
  let more = it.hasNext();
  while (more) {
    out.push(it.next());
    more = it.hasNext();
  }
  return out;
}
class ZigzagIterator {
  constructor(v1, v2) {
    this.lists = [v1, v2];
    this.q = [];
    if (v1.length > 0) this.q.push([0, 0]);
    if (v2.length > 0) this.q.push([1, 0]);
  }
  hasNext() {
    return this.q.length > 0;
  }
  next() {
    const [w, pos] = this.q.shift();
    const list = this.lists[w];
    if (pos + 1 < list.length) this.q.push([w, pos + 1]);
    return list[pos];
  }
}`,
    notes: [
      header,
      ...driver,
      N(12, 'Runs once when the iterator is created, with both lists.', 'It only sets up cursors; no value is copied.', 'It receives v1 and v2 and fills this.lists and this.q.', 'Copying everything here is what the brute force does.', 'Lazy iterators that do work only when asked.'),
      N(13, 'Keeps references to both lists in this.lists.', 'A cursor names a list by its number, 0 or 1, and next needs to find it.', 'An array of the two lists; nothing is copied.', 'Storing the list itself inside each cursor also works.', 'Holding the sources a lazy iterator reads from.'),
      N(14, 'Starts this.q, the queue of cursors waiting for their turn.', 'The front cursor is the list whose turn it is.', 'A plain array: shift takes from the front, push adds at the back.', 'Two indices and a turn flag also work for exactly two lists.', 'Round-robin scheduling with a queue.'),
      N(15, 'Adds a cursor at position 0 of v1, if v1 has any value.', 'v1 goes first, so its cursor is queued first.', 'Empty lists never get a cursor, so they are skipped for free.', 'Queuing empty lists would need a skip check inside next.', 'Seeding a round-robin queue.'),
      N(16, 'Adds a cursor at position 0 of v2, if v2 has any value.', 'v2 takes its turn right after v1.', 'Same rule: only a list with values gets a cursor.', 'Pushing v2 first would start the zigzag with v2.', 'Seeding a round-robin queue.'),
      N(18, 'Defines hasNext: is any value left?', 'The caller must know when to stop calling next.', 'It returns a boolean and changes nothing.', 'Keeping a separate count of values left would also work.', 'The query half of an iterator.'),
      N(19, 'Answers whether any cursor is still queued.', 'A cursor is queued only while its list still has a value, so an empty queue means done.', 'A single length check.', 'Summing the values left in every list gives the same answer more slowly.', 'Emptiness of a work queue as the stop signal.'),
      N(21, 'Defines next: hand out one value and pass the turn on.', 'This is the call that produces the zigzag sequence.', 'It returns the value under the front cursor.', 'Throwing when empty is common, but hasNext guards every call here.', 'The advancing half of an iterator.'),
      N(22, 'Takes the front cursor off the queue: list number w at position pos.', 'It is this list\'s turn to give a value.', 'shift removes the first element; destructuring names its two parts.', 'shift is O(k) for k queued cursors; with two lists that is constant.', 'Taking the next job from a round-robin queue.'),
      N(23, 'Looks up the list this cursor points at.', 'The cursor holds only the list\'s number.', 'An index into this.lists.', 'Writing this.lists[w] each time works but repeats itself.', 'Resolving a handle to the data it names.'),
      N(24, 'Re-queues the cursor one step further on, if its list has more values.', 'The list gets another turn after the other list has had one.', 'push adds [w, pos + 1] at the back of the queue; a finished list is simply dropped.', 'Re-queuing every time and checking for exhaustion later adds work to every call.', 'Round-robin: back of the queue after each turn.'),
      N(25, 'Returns the value under the cursor.', 'This is the next value in zigzag order.', 'list[pos] is read once; the cursor already moved on in the queue.', 'Returning before re-queuing would lose the rest of the list.', 'Handing out the current item.'),
    ],
    complexity: { time: 'O(1) per call', space: 'O(1)', reason: 'Each call removes and re-adds at most one cursor, and at most two cursors (one per list) are ever stored; for k lists it would be O(k) memory.' },
  },
  teaching: {
    statement: 'Build an iterator over two lists of integers that hands their values out alternately: first value of v1, first of v2, second of v1, second of v2, and so on. When one list runs out, the rest of the other list follows in order. The iterator has next(), which returns the next value, and hasNext(), which says whether any value is left. Here the output is every value in the order next returns them.',
    inputFormat: 'v1 and v2: two lists of whole numbers; either may be empty, but not both.',
    outputFormat: 'The values in the order next() returns them, as a list such as [4, 7, -2].',
    intuition: 'Think of the lists as players taking turns. A queue holds whoever is next; after a turn a player goes to the back, unless they have nothing left to give, in which case they leave the game.',
    bruteForce: 'Merge both lists into one zigzag array in the constructor, then walk it with an index: O(1) per call, but O(n + m) memory and all the work done before the first call.',
    optimal: 'Keep a queue of cursors, one per non-empty list; next serves the front cursor and re-queues it if its list has more: O(1) per call and O(1) memory for two lists (O(k) for k lists).',
    edgeCases: ['One list is empty: the iterator simply returns the other list in order.', 'Only one value in total: one next call, then hasNext is false.', 'Lists of very different lengths: after the short one ends, the long one continues alone.', 'Negative numbers and values near the 32-bit limits are just handed out, never combined.'],
    mistakes: ['Alternating with a flag and calling next on a list that has already run out.', 'Starting a cursor for an empty list and returning undefined from it.', 'Calling next without checking hasNext, past the end of both lists.'],
    hints: ['After a list gives a value, where should it wait for its next turn?', 'What should happen to a list that has nothing left to give?'],
    interview: 'Ask whether the order must start with v1, and what next should do when nothing is left. Mention the eager merge, then the lazy queue of cursors; the expected follow-up is k lists, which the queue handles without change.',
  },
  examples: [
    { name: 'Second list longer', raw: { v1: '4, -2', v2: '7, 0, 9, 5' }, why: 'The two lists alternate for two rounds, then v2 continues alone: [4, 7, -2, 0, 9, 5].' },
    { name: 'First list empty, one value in all', raw: { v1: '', v2: '3' }, why: 'An empty list gets no cursor, and the smallest total of one value ends after a single call.' },
    { name: 'First list longer', raw: { v1: '1, 2, 3', v2: '8' }, why: 'After one round v2 is finished and v1 hands out its last two values: [1, 8, 2, 3].' },
    { name: 'Extreme values', raw: { v1: '-2147483648', v2: '2147483647, -6' }, why: 'Values at the 32-bit limits are passed through unchanged.' },
  ],
  generate(rand) {
    const a = randInt(rand, 0, MAX);
    const b = a === 0 ? randInt(rand, 1, MAX) : randInt(rand, 0, MAX);
    const val = (): string => S(rand() < 0.9 ? randInt(rand, -50, 50) : randInt(rand, LO, HI));
    return { v1: Array.from({ length: a }, val).join(', '), v2: Array.from({ length: b }, val).join(', ') };
  },
});
