import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Name = 'push' | 'pop' | 'top' | 'peekMax' | 'popMax';
type Op = readonly [Name, number];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 10;
const LO = -100;
const HI = 100;
const NAMES: Readonly<Record<string, Name>> = { push: 'push', pop: 'pop', top: 'top', peekmax: 'peekMax', popmax: 'popMax' };

function parseOps(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one call, one per line: "push 4", "pop", "top", "peekMax" or "popMax".');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} calls is over the limit of ${S(MAX_OPS)}.`);
  const ops: Op[] = [];
  let size = 0;
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const at = `Call ${S(i + 1)} ("${line}")`;
    const name = NAMES[(parts[0] ?? '').toLowerCase()];
    if (name === undefined) return err('ops', `${at}: the call must be push, pop, top, peekMax or popMax.`);
    if (name === 'push') {
      const num = parts[1] ?? '';
      if (parts.length !== 2 || !/^-?\d+$/.test(num)) return err('ops', `${at}: push needs exactly one whole number, e.g. "push 7".`);
      const x = Number(num);
      if (x < LO || x > HI) return err('ops', `${at}: ${S(x)} is outside ${S(LO)} to ${S(HI)}.`);
      ops.push(['push', x]);
      size++;
      continue;
    }
    if (parts.length !== 1) return err('ops', `${at}: ${name} takes no number.`);
    if (size === 0) return err('ops', `${at}: the stack is empty here, and ${name} needs at least one value.`);
    if (name === 'pop' || name === 'popMax') size--;
    ops.push([name, 0]);
  }
  return { ok: true, input: { ops } };
}

/**
 * The live values (bottom first) after the calls solve has finished, for the steps drawn in solve,
 * where the object's fields are out of scope. On line 6 the push has run but its answer is not
 * recorded yet, so it counts one more call.
 */
function replay(v: Readonly<Record<string, unknown>>, input: In, line: number): number[] {
  const out = v['out'];
  const done = (Array.isArray(out) ? out.length : 0) + (line === 6 ? 1 : 0);
  const vals: number[] = [];
  for (const [op, x] of input.ops.slice(0, done)) {
    if (op === 'push') vals.push(x);
    else if (op === 'pop') vals.pop();
    else if (op === 'popMax' && vals.length > 0) vals.splice(vals.lastIndexOf(Math.max(...vals)), 1);
  }
  return vals;
}
const numArr = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

/** The calls as tokens (the current one marked), the stack bottom first, the answers so far. */
function draw(v: Readonly<Record<string, unknown>>, input: In, stack: ReadonlyArray<string>): Viz {
  const out = Array.isArray(v['out']) ? (v['out'] as unknown[]) : null;
  const n = input.ops.length;
  return {
    kind: 'stack',
    tokens: input.ops.map(([op, x]) => (op === 'push' ? `push ${S(x)}` : op)),
    at: out !== null && out.length < n ? out.length : null,
    stack,
    output: input.ops.map((_, k) => {
      if (out === null || k >= out.length) return '';
      const a = out[k];
      return typeof a === 'number' ? S(a) : '-';
    }),
  };
}

/** The value packed in a rank: rank = value * 100 + push number. */
const valueOf = (r: number): number => Math.floor(r / 100);

const header = solveNote(
  'builds one MaxStack, replays every call on it in order and returns one answer per call (null for push)',
  'ops, a list of [call name, number] pairs (the number only matters for push)',
  'solve plays the judge: it makes the object once and calls one method per line of input.',
  'Design questions where a class must answer several kinds of query quickly.',
);

const driver = [
  header,
  N(2, 'Creates the MaxStack object, ms.', 'Every call must reach the same object, which keeps the values between calls.', 'new runs the constructor once, before any call is replayed.', 'A loose array inside solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
  N(3, 'Starts the empty list out for the answers.', 'The judge compares one answer per call, including null for each push.', 'Each pass of the loop appends exactly one entry.', 'Printing answers as they come would leave nothing to compare.', 'Collecting the answers of a replayed sequence of calls.'),
  N(4, 'Takes the next call: its name op and its number x.', 'Calls must run in the order given; the stack depends on that order.', 'Array destructuring splits each [name, number] pair.', 'Reading op[0] and op[1] works but reads worse.', 'Replaying a script of method calls.'),
  N(5, 'Checks whether this call is a push.', 'push is the only call that takes a value and returns nothing.', 'A plain string comparison on the call name.', 'Giving every method the same signature would remove this branch but blur the API.', 'Dispatching on the kind of operation.'),
  N(6, 'Pushes x onto the stack object.', 'The value becomes the new top and may become the new maximum.', 'Calls the push method with the number from the input line.', 'Returning the new size from push would answer a question nobody asked.', 'Feeding a value into a data structure.'),
  N(7, 'Records null as push\'s answer.', 'push returns nothing, but out keeps one slot per call so answers line up with calls.', 'null stands for "no value"; the formatter prints it as null.', 'Skipping push in out would make the answers hard to match with their calls.', 'Keeping one answer per operation.'),
  N(9, 'Runs the named query method and records what it returns.', 'pop, top, peekMax and popMax all return one number.', 'ms[op] looks the method up by its name; the call runs it on ms.', 'A chain of if / else if on each name does the same in more lines.', 'Calling a method chosen at run time by name.'),
  N(12, 'Returns the answers, one per call.', 'Every call has been replayed in order.', 'out holds null for each push and a number for every other call.', 'Returning only the final stack would lose the query answers.', 'The end of a replayed sequence of calls.'),
  N(14, 'Declares the MaxStack class.', 'The problem asks for an object with five operations sharing one state.', 'The class body holds only methods; state is set in the constructor.', 'A closure over local variables would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
  N(15, 'Runs when a new MaxStack is created.', 'The stack must start empty before the first call.', 'It takes no arguments and only sets up fields.', 'Creating the fields lazily on first use adds a check to every call.', 'Setting up an object\'s state once.'),
];

export const maxStack = problem<In, Array<number | null>>({
  id: 'max-stack',
  title: 'Max Stack',
  source: restCredit(291, 'Max Stack', [tufPage('max-stack', 'Max Stack'), doocs(716, 'Max Stack'), leetcode('max-stack', 716, 'Max Stack')]),
  family: 'stack-queue',
  catalogueIds: ['t0291'],
  fields: [
    {
      name: 'ops',
      label: 'Calls',
      hint: `One call per line (or separated by ;): "push x", "pop", "top", "peekMax" or "popMax". x is a whole number from ${S(LO)} to ${S(HI)}. Only push may run on an empty stack. 1 to ${S(MAX_OPS)} calls.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_OPS)} calls; pushed values ${S(LO)} to ${S(HI)}; pop, top, peekMax and popMax only on a non-empty stack. (The original allows 10⁵ calls and values from -10⁷ to 10⁷.)`,
  parse: (raw) => parseOps(raw['ops']),
  oracle({ ops }) {
    const vals: number[] = [];
    return ops.map(([op, x]): number | null => {
      if (op === 'push') {
        vals.push(x);
        return null;
      }
      const big = Math.max(...vals);
      const last = vals.length - 1;
      const where = op === 'pop' || op === 'top' ? last : vals.lastIndexOf(big);
      const val = vals[where] ?? 0;
      if (op === 'pop' || op === 'popMax') vals.splice(where, 1);
      return val;
    });
  },
  format: (o) => o.map((a) => (a === null ? 'null' : S(a))).join(', '),
  pic(v, input, line) {
    const own = v['this.st'];
    if (!Array.isArray(own)) return draw(v, input, replay(v, input, line).map(S));
    const gone = v['this.gone'] instanceof Set ? (v['this.gone'] as Set<unknown>) : new Set<unknown>();
    return draw(v, input, numArr(own).map((r) => `${S(valueOf(r))} (#${S(r - valueOf(r) * 100)})${gone.has(r) ? ' stale' : ''}`));
  },
  brute: {
    name: 'One array, scan for the maximum',
    idea: 'Keep the values in a plain array used as a stack. push, pop and top touch only the end. peekMax scans the whole array, and popMax scans from the top down for the largest value (the topmost one on ties) and cuts it out. Simple, but the two max calls cost O(n) each.',
    watch: ['out', 'op', 'x', 'this.st', 'at', 'i'],
    pic(v, input, line) {
      const own = v['this.st'];
      return draw(v, input, Array.isArray(own) ? numArr(own).map(S) : replay(v, input, line).map(S));
    },
    listing: `function solve({ ops }) {
  const ms = new MaxStack();
  const out = [];
  for (const [op, x] of ops) {
    if (op === 'push') {
      ms.push(x);
      out.push(null);
    } else {
      out.push(ms[op]());
    }
  }
  return out;
}
class MaxStack {
  constructor() {
    this.st = [];
  }
  push(x) {
    this.st.push(x);
  }
  pop() {
    return this.st.pop();
  }
  top() {
    return this.st[this.st.length - 1];
  }
  peekMax() {
    return Math.max(...this.st);
  }
  popMax() {
    let at = this.st.length - 1;
    for (let i = this.st.length - 2; i >= 0; i--) {
      if (this.st[i] > this.st[at]) {
        at = i;
      }
    }
    return this.st.splice(at, 1)[0];
  }
}`,
    notes: [
      ...driver,
      N(16, 'Starts this.st as an empty array, the stack itself.', 'All five operations read or change this one array.', 'The end of the array is the top: push and pop work there in O(1).', 'A linked list would also do, but an array is simpler here.', 'Using an array as a stack.'),
      N(18, 'Defines push(x), which adds a value on top.', 'A new value always goes on top, whatever its size.', 'It receives the number and returns nothing.', 'Tracking the maximum here would speed up peekMax but not popMax.', 'The basic stack insert.'),
      N(19, 'Appends x to the end of the array.', 'The end of the array is the top of the stack.', 'Array push adds one entry in O(1) amortized time.', 'unshift would put the top at index 0 but costs O(n) per call.', 'Pushing onto an array-backed stack.'),
      N(21, 'Defines pop(), which removes the top value.', 'The problem\'s pop returns the value it removes.', 'It takes no arguments.', 'A pop that returns nothing would need a separate top call first.', 'The basic stack remove.'),
      N(22, 'Removes and returns the last entry.', 'The last entry is the most recently pushed value still present.', 'Array pop does both in O(1).', 'splice(-1, 1)[0] does the same but is slower to read.', 'Popping from an array-backed stack.'),
      N(24, 'Defines top(), which reads the top value.', 'The caller wants to see the top without removing it.', 'It takes no arguments and changes nothing.', 'Calling pop then push again would also work but changes state twice.', 'A read-only peek at a stack.'),
      N(25, 'Returns the last entry of the array.', 'That entry is the top of the stack.', 'Index length - 1 is the last position.', 'at(-1) does the same in newer JavaScript.', 'Peeking at an array-backed stack.'),
      N(27, 'Defines peekMax(), which reads the largest value.', 'The caller wants the maximum without removing it.', 'It takes no arguments and changes nothing.', 'Keeping a second stack of running maxima makes this O(1).', 'A max query on a collection.'),
      N(28, 'Returns the largest value in the array.', 'Without extra bookkeeping, every value has to be looked at.', 'Math.max with the spread array compares all n values.', 'A hand-written loop does the same O(n) scan.', 'A full scan for the maximum.'),
      N(30, 'Defines popMax(), which removes the largest value.', 'On ties the problem removes the copy nearest the top.', 'It takes no arguments and returns the removed value.', 'Popping into a buffer and pushing back is the two-stack variant of this scan.', 'Deleting the maximum from a stack.'),
      N(31, 'Starts at, the best index so far, at the top.', 'Scanning from the top means a later equal value never replaces it, so ties go to the top.', 'length - 1 is the top index.', 'Starting at 0 and using >= would also pick the topmost copy.', 'Seeding a running best with the first candidate.'),
      N(32, 'Walks i from just below the top down to the bottom.', 'Every value must be compared to find the maximum.', 'i starts at length - 2 and decreases to 0.', 'Walking upwards would need >= to keep the top copy on ties.', 'A downward scan of an array.'),
      N(33, 'Checks whether st[i] is strictly bigger than the best so far.', 'Only a strictly bigger value should move at; an equal one is lower down.', 'A single > comparison.', 'Using >= here would pick the lowest copy of the maximum instead of the top one.', 'Keeping the first best while scanning.'),
      N(34, 'Moves at to index i.', 'st[i] is the biggest value seen so far.', 'A plain assignment.', 'Storing the value too would save one lookup but adds a variable.', 'Updating the index of a running maximum.'),
      N(37, 'Cuts the value at index at out of the array and returns it.', 'popMax removes the chosen copy and keeps the order of the rest.', 'splice(at, 1) removes one entry and returns it inside an array; [0] takes it out.', 'Swapping with the top then popping would break the stack order.', 'Removing from the middle of an array.'),
    ],
    complexity: { time: 'O(n) per peekMax / popMax', space: 'O(n)', reason: 'push, pop and top are O(1), but each max call scans up to all n stored values and splice shifts the ones above.' },
  },
  optimal: {
    name: 'Stack + max-heap with lazy deletion',
    idea: 'Give every pushed value a rank = value * 100 + push number, so one comparison orders by value and then by recency. Keep the ranks in a stack and in a max-heap. Removing from one structure only marks the rank as gone; the other structure throws gone ranks away when they reach its top. Each rank is added and removed once per structure, so every call is O(log n) amortized.',
    watch: ['out', 'op', 'x', 'this.st', 'this.heap', 'this.gone', 'this.count', 'r', 'i', 'p', 'last', 'c'],
    listing: `function solve({ ops }) {
  const ms = new MaxStack();
  const out = [];
  for (const [op, x] of ops) {
    if (op === 'push') {
      ms.push(x);
      out.push(null);
    } else {
      out.push(ms[op]());
    }
  }
  return out;
}
class MaxStack {
  constructor() {
    this.st = [];
    this.heap = [];
    this.gone = new Set();
    this.count = 0;
  }
  push(x) {
    const r = x * 100 + this.count;
    this.count++;
    this.st.push(r);
    this.heap.push(r);
    let i = this.heap.length - 1;
    while (i > 0 && this.heap[(i - 1) >> 1] < this.heap[i]) {
      const p = (i - 1) >> 1;
      [this.heap[i], this.heap[p]] = [this.heap[p], this.heap[i]];
      i = p;
    }
  }
  pop() {
    this.cleanStack();
    const r = this.st.pop();
    this.gone.add(r);
    return Math.floor(r / 100);
  }
  top() {
    this.cleanStack();
    return Math.floor(this.st[this.st.length - 1] / 100);
  }
  peekMax() {
    this.cleanHeap();
    return Math.floor(this.heap[0] / 100);
  }
  popMax() {
    this.cleanHeap();
    const r = this.heap[0];
    this.removeHeapTop();
    this.gone.add(r);
    return Math.floor(r / 100);
  }
  cleanStack() {
    while (this.gone.has(this.st[this.st.length - 1])) {
      this.gone.delete(this.st.pop());
    }
  }
  cleanHeap() {
    while (this.gone.has(this.heap[0])) {
      this.gone.delete(this.heap[0]);
      this.removeHeapTop();
    }
  }
  removeHeapTop() {
    const last = this.heap.pop();
    if (this.heap.length === 0) {
      return;
    }
    this.heap[0] = last;
    let i = 0;
    while (2 * i + 1 < this.heap.length) {
      let c = 2 * i + 1;
      if (c + 1 < this.heap.length && this.heap[c + 1] > this.heap[c]) {
        c++;
      }
      if (this.heap[i] > this.heap[c]) {
        break;
      }
      [this.heap[i], this.heap[c]] = [this.heap[c], this.heap[i]];
      i = c;
    }
  }
}`,
    notes: [
      ...driver,
      N(16, 'Starts this.st, the stack of ranks.', 'pop and top need the push order, which a stack keeps.', 'An array whose end is the top; it holds ranks, not raw values.', 'Holding raw values would make equal values impossible to tell apart.', 'The order-keeping half of a two-structure design.'),
      N(17, 'Starts this.heap, a max-heap of the same ranks.', 'peekMax and popMax need the largest rank, which a heap keeps at index 0.', 'An array laid out as a binary tree: the children of i sit at 2i + 1 and 2i + 2.', 'A balanced search tree (TreeMap in Java) also works; JavaScript has none built in.', 'The priority half of a two-structure design.'),
      N(18, 'Starts this.gone, the set of ranks already removed through the other structure.', 'Removing from the middle of a stack or heap is slow, so removals are only noted here.', 'A Set gives O(1) add, has and delete.', 'Deleting eagerly from both structures costs O(n) per call.', 'Lazy deletion with a tombstone set.'),
      N(19, 'Starts this.count, the number of pushes so far.', 'Each push gets a different number, so every rank is unique.', 'It only ever grows.', 'Using Date.now() would not be unique within one millisecond.', 'Giving each item a unique id.'),
      N(21, 'Defines push(x), which adds a value to both structures.', 'The value must be findable both as the top and as the maximum.', 'It receives the number and returns nothing.', 'Pushing into only one structure would leave the other query blind to it.', 'Inserting into two indexes at once.'),
      N(22, 'Packs the value and its push number into one rank, r.', 'Comparing ranks orders by value first and, on equal values, the later push is larger, which is the topmost copy.', 'Push numbers stay below 100 here, so value * 100 + count keeps them apart; Math.floor(r / 100) gives the value back.', 'Storing [value, count] pairs needs a two-part comparison on every heap step.', 'Encoding a tie-breaker into a single sort key.'),
      N(23, 'Moves the push counter on by one.', 'The next push must get a different number.', 'count grows by one.', 'Using the stack length would repeat numbers after pops.', 'Issuing ids in increasing order.'),
      N(24, 'Pushes the rank onto the stack.', 'It is now the top for pop and top.', 'Array push at the end, O(1).', 'Pushing the raw value would lose the link to the heap entry.', 'The stack half of the insert.'),
      N(25, 'Adds the rank at the end of the heap array.', 'A new heap entry always starts in the first free slot.', 'Array push; the heap order may now be broken at the end.', 'Inserting at the right place directly would need a search the heap does not have.', 'The first half of a heap insert.'),
      N(26, 'Starts i at the new entry\'s index.', 'The entry will climb from there towards the root.', 'The last index of the array.', 'Recursion could climb too, at the cost of extra calls.', 'Sift-up starts at the inserted slot.'),
      N(27, 'Keeps climbing while i is not the root and its parent is smaller.', 'A max-heap needs every parent at least as large as its children.', 'The parent of i is (i - 1) >> 1, i.e. (i - 1) / 2 rounded down.', 'Comparing with >= would also work, since ranks are never equal.', 'The loop of a sift-up.'),
      N(28, 'Finds the parent index p.', 'The entry is about to swap with its parent.', 'Shifting right by one halves and rounds down.', 'Math.floor((i - 1) / 2) gives the same number.', 'Heap index arithmetic.'),
      N(29, 'Swaps the entry with its parent.', 'The bigger rank must sit above the smaller one.', 'Destructuring assignment swaps two array slots in one line.', 'A temporary variable does the same in three lines.', 'The swap step of sift-up.'),
      N(30, 'Moves i up to the parent\'s slot.', 'The entry now lives there and may need to climb again.', 'A plain assignment.', 'Stopping after one swap would leave the heap out of order.', 'Advancing a sift-up.'),
      N(33, 'Defines pop(), which removes the top value of the stack.', 'The answer is the most recent push that is still present.', 'It takes no arguments and returns a value.', 'Searching the heap for this rank would cost O(n).', 'The stack-side remove.'),
      N(34, 'Throws away stack entries that popMax already removed.', 'The real top is the first rank on the stack that is not gone.', 'cleanStack pops gone ranks off the top.', 'Cleaning on every popMax instead would need to reach into the middle of the stack.', 'Lazy deletion: clean only when the top is needed.'),
      N(35, 'Pops the live top rank, r.', 'After cleaning, the top rank is a value that is really there.', 'Array pop, O(1).', 'Peeking first and popping later adds a step for nothing.', 'Popping from an array-backed stack.'),
      N(36, 'Marks r as gone.', 'The same rank is still inside the heap; the mark tells the heap to skip it later.', 'Set add costs O(1) on average.', 'Removing it from the heap now would need an O(n) search.', 'Leaving a tombstone for the other structure.'),
      N(37, 'Returns the value packed in r.', 'The caller wants the value, not the rank.', 'Math.floor(r / 100) drops the push number, also for negative values.', 'Using Math.trunc would round negative ranks the wrong way.', 'Unpacking an encoded key.'),
      N(39, 'Defines top(), which reads the top value.', 'The caller wants the top without removing it.', 'It takes no arguments.', 'Keeping a separate "live top" field would need fixing after every popMax.', 'A read-only peek at a stack.'),
      N(40, 'Throws away stack entries that popMax already removed.', 'A gone rank on top is not a real value any more.', 'Same cleaning as in pop.', 'Skipping it could return a value popMax already took.', 'Lazy deletion before a read.'),
      N(41, 'Returns the value of the top rank.', 'After cleaning, the last rank is the live top.', 'Reads the last entry and unpacks it with Math.floor(r / 100).', 'at(-1) reads the last entry too in newer JavaScript.', 'Peeking at an array-backed stack.'),
      N(43, 'Defines peekMax(), which reads the largest value.', 'The heap keeps the largest rank at index 0.', 'It takes no arguments.', 'A full scan would cost O(n) instead.', 'A max query served by a heap.'),
      N(44, 'Throws away heap tops that pop already removed.', 'The heap\'s root may be a rank that is no longer on the stack.', 'cleanHeap removes gone roots one by one.', 'Searching the whole heap for gone ranks would waste work.', 'Lazy deletion before a heap read.'),
      N(45, 'Returns the value of the heap\'s root.', 'After cleaning, the root is the largest live rank.', 'heap[0] is the root; Math.floor(r / 100) unpacks it.', 'Returning the rank would show the push number too.', 'Reading the top of a max-heap.'),
      N(47, 'Defines popMax(), which removes the largest value.', 'On equal values the latest push wins, which the rank already encodes.', 'It takes no arguments and returns the value.', 'A scan of the stack would cost O(n).', 'Deleting the maximum through a heap.'),
      N(48, 'Throws away heap tops that pop already removed.', 'The root must be a live rank before it is taken.', 'Same cleaning as in peekMax.', 'Skipping it could return a value pop already took.', 'Lazy deletion before a heap removal.'),
      N(49, 'Reads the root rank, r.', 'This is the value to return and to mark as gone.', 'heap[0] holds the largest live rank.', 'Reading it after removal would need the removal to return it.', 'Saving the item before deleting it.'),
      N(50, 'Removes the root from the heap.', 'The heap must stay a valid heap for later calls.', 'removeHeapTop moves the last entry up and sifts it down, O(log n).', 'Re-sorting the whole array would cost O(n log n).', 'Deleting the top of a binary heap.'),
      N(51, 'Marks r as gone.', 'The same rank is still in the middle of the stack; the mark lets pop and top skip it.', 'Set add costs O(1) on average.', 'Splicing it out of the stack would cost O(n).', 'Leaving a tombstone for the other structure.'),
      N(52, 'Returns the value packed in r.', 'The caller wants the value, not the rank.', 'Math.floor(r / 100) drops the push number.', 'Returning r itself would expose the bookkeeping.', 'Unpacking an encoded key.'),
      N(54, 'Defines cleanStack(), which removes gone ranks from the top of the stack.', 'Only the top matters for pop and top, so only the top is cleaned.', 'It takes no arguments and returns nothing.', 'Cleaning the whole stack would cost O(n) each time.', 'The clean-up half of lazy deletion.'),
      N(55, 'Keeps going while the top rank is marked gone.', 'A gone rank on top hides the real top.', 'Set has on the last entry; a live value always lies below, because callers only ask a non-empty stack.', 'Checking the length first would also guard an empty stack.', 'Discarding tombstoned items lazily.'),
      N(56, 'Pops the gone rank and drops its mark.', 'The rank has now left both structures, so the mark is no longer needed.', 'pop returns the rank; delete removes it from the set.', 'Keeping the mark would make the set grow for ever.', 'Finishing a lazy delete.'),
      N(59, 'Defines cleanHeap(), which removes gone ranks from the root of the heap.', 'Only the root matters for peekMax and popMax.', 'It takes no arguments and returns nothing.', 'Rebuilding the heap without gone ranks would cost O(n).', 'The clean-up half of lazy deletion.'),
      N(60, 'Keeps going while the root rank is marked gone.', 'A gone root is not the real maximum any more.', 'Set has on heap[0].', 'A heap of [rank, alive] pairs would need updates in two places.', 'Discarding tombstoned items lazily.'),
      N(61, 'Drops the mark of the gone root.', 'The rank is about to leave the heap too, so the mark is no longer needed.', 'Set delete, O(1).', 'Keeping the mark would make the set grow for ever.', 'Finishing a lazy delete.'),
      N(62, 'Removes the gone root from the heap.', 'The next largest rank must come up to the root.', 'removeHeapTop moves the last entry up and sifts it down.', 'Leaving it would make peekMax answer with a removed value.', 'Deleting the top of a binary heap.'),
      N(65, 'Defines removeHeapTop(), which deletes the heap\'s root.', 'pop-style removal from a heap is the usual O(log n) operation.', 'It takes no arguments and returns nothing; the caller already read the root.', 'Array shift would break the tree layout.', 'The standard heap delete.'),
      N(66, 'Takes the last entry off the array, last.', 'The last leaf fills the root\'s hole, keeping the tree complete.', 'Array pop, O(1).', 'Removing index 0 directly would shift every entry.', 'The first half of a heap delete.'),
      N(67, 'Checks whether the heap is now empty.', 'If the root was the only entry, there is nothing to put back.', 'A length test after the pop.', 'Without it, last would be written back into an empty heap.', 'Guarding the one-entry heap.'),
      N(68, 'Stops: the heap is empty.', 'The only entry was the root and it is gone.', 'A bare return ends the method.', 'Continuing would recreate the removed entry.', 'Early exit for the trivial case.'),
      N(70, 'Puts last at the root.', 'The root\'s slot is empty; the last leaf fills it.', 'A plain assignment to index 0.', 'Promoting the bigger child repeatedly also works but needs more care.', 'The second half of a heap delete.'),
      N(71, 'Starts i at the root.', 'The new root may be too small and must sink.', 'Index 0 is the root.', 'Recursion could sink it too, with extra calls.', 'Sift-down starts at the root.'),
      N(72, 'Keeps sinking while i has at least one child.', 'A leaf has nothing below it to compare with.', 'The left child of i is 2i + 1; if it is past the end, i is a leaf.', 'A while (true) with an inner break does the same.', 'The loop of a sift-down.'),
      N(73, 'Starts c at the left child.', 'The entry must swap with its larger child, if either is larger.', 'The left child sits at 2i + 1.', 'Comparing with both children separately takes more lines.', 'Heap index arithmetic.'),
      N(74, 'Checks whether a right child exists and is larger.', 'Swapping with the smaller child would break the heap order.', 'The right child is at c + 1; both conditions must hold.', 'Math.max on the two children loses which index won.', 'Picking the larger child.'),
      N(75, 'Moves c to the right child.', 'It is the larger of the two children.', 'c grows by one, to index 2i + 2.', 'Keeping the left child would place a smaller rank above a larger one.', 'Choosing the swap target.'),
      N(77, 'Checks whether the entry is already larger than its larger child.', 'Then the heap order holds and the sinking is over.', 'A single comparison; ranks are never equal.', 'Using >= would behave the same, as ranks are unique.', 'The stop test of a sift-down.'),
      N(78, 'Stops sinking the entry.', 'The entry is in a valid place.', 'break leaves the while loop.', 'Continuing would make needless comparisons down the tree.', 'Early exit from a sift-down.'),
      N(80, 'Swaps the entry with its larger child.', 'The larger child must be the parent.', 'Destructuring assignment swaps the two slots.', 'A temporary variable does the same in three lines.', 'The swap step of sift-down.'),
      N(81, 'Moves i down to the child\'s slot.', 'The entry now lives there and may need to sink further.', 'A plain assignment.', 'Stopping after one swap would leave the heap out of order.', 'Advancing a sift-down.'),
    ],
    complexity: { time: 'O(log n) amortized per call', space: 'O(n)', reason: 'push and each removal do one heap sift of O(log n); every rank is cleaned out of each structure at most once, so the clean-up loops add O(log n) amortized. The stack, heap and set hold at most n ranks.' },
  },
  teaching: {
    statement: 'Build a stack that also knows its largest value. It supports push(x), pop() (remove and return the top), top() (return the top), peekMax() (return the largest value) and popMax() (remove and return the largest value; if it appears more than once, remove the copy closest to the top). Here the input is a list of calls and the output is one answer per call, null for push.',
    inputFormat: 'ops: one call per line — "push x", "pop", "top", "peekMax" or "popMax". Only push may run on an empty stack.',
    outputFormat: 'One answer per call, comma separated: null for each push, the returned number for every other call.',
    intuition: 'A stack answers "what came last?" and a heap answers "what is biggest?". Keep both. When one of them removes an item, the other cannot find it quickly, so just write the item on a "gone" list and let the other structure skip it when it rises to its top.',
    bruteForce: 'One array: push, pop and top at the end in O(1); peekMax and popMax scan all n values (and splice) in O(n).',
    optimal: 'A stack and a max-heap of unique ranks plus a set of gone ranks: O(log n) amortized per call, O(n) memory.',
    edgeCases: ['Negative values: the rank still orders correctly, and Math.floor recovers the value.', 'Equal maxima: popMax must take the one nearest the top, so a later push must rank higher.', 'popMax on the top value followed by top: the stack must skip the stale rank.', 'pop on the maximum followed by peekMax: the heap must skip the stale rank.'],
    mistakes: ['Removing the lowest copy of a repeated maximum instead of the topmost one.', 'Forgetting to clean stale ranks before top or peekMax, which returns a removed value.', 'Using Math.trunc to unpack ranks, which is wrong for negative values.'],
    hints: ['Which structure answers "largest value" quickly, and which answers "last pushed"?', 'If removing from one structure is easy and from the other is hard, can the hard removal wait?', 'How do you tell two equal values apart?'],
    interview: 'Start with the single array, then the classic two-stack version (O(1) peekMax, O(n) popMax). For O(log n), use a doubly linked list plus a sorted map in Java/C++, or a stack plus heap with lazy deletion. Be ready to explain why the amortized cost holds.',
  },
  examples: [
    { name: 'Mixed calls with a repeated maximum', raw: { ops: 'push 6\npush -3\npush 6\npush 2\npeekMax\npopMax\ntop\npop\npeekMax' }, why: 'popMax must take the upper 6; then the stack still has the lower 6 as its max after 2 is popped.' },
    { name: 'popMax hides the old top', raw: { ops: 'push 4\npush 9\npopMax\ntop\npush 1\npop\npeekMax' }, why: '9 is removed through the heap, so top must skip its stale stack entry; pop on 1 leaves a stale heap entry, and 4 is still the max.' },
    { name: 'pop hides the old maximum', raw: { ops: 'push 3\npush 8\npop\npeekMax\npopMax' }, why: 'pop removes 8 through the stack, so the heap must throw away its stale 8 before answering 3; popMax then empties the heap.' },
    { name: 'Larger heap, early stop while sinking', raw: { ops: 'push 10\npush 9\npush 8\npush 1\npush 2\npush 7\npopMax\npeekMax' }, why: 'After 10 leaves, 7 moves to the root, swaps once with 9 and then stops above 1 and 2: the sift-down ends early.' },
    { name: 'One push, one popMax', raw: { ops: 'push -5\npopMax' }, why: 'The smallest useful input, with a negative value: the heap becomes empty after the removal.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const lines: string[] = [];
    let size = 0;
    const others = ['pop', 'top', 'peekMax', 'popMax'] as const;
    for (let k = 0; k < n; k++) {
      if (size === 0 || rand() < 0.5) {
        const x = rand() < 0.5 ? randInt(rand, -5, 5) : randInt(rand, LO, HI);
        lines.push(`push ${S(x)}`);
        size++;
      } else {
        const op = others[randInt(rand, 0, others.length - 1)] ?? 'top';
        lines.push(op);
        if (op === 'pop' || op === 'popMax') size--;
      }
    }
    return { ops: lines.join('\n') };
  },
});
