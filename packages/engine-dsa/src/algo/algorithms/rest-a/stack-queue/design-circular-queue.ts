import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

type Op = [string, number];
type Answer = boolean | number;

interface In {
  readonly k: number;
  readonly ops: Op[];
}

const MAX_K = 6;
const MAX_OPS = 12;
const MAX_VALUE = 99;
const NAMES = ['enqueue', 'dequeue', 'front', 'rear', 'empty', 'full'];

const header = solveNote(
  'replays the calls on one MyCircularQueue of capacity k and returns the answer of every call',
  'k (the capacity) and ops (each call as [name, x]; x is the value for enqueue and 0 otherwise)',
  'The class is what is being designed; solve is only a small driver that replays the calls in order.',
  'Testing a data-structure design: replay a script of calls and compare the answers.',
);

/** Driver lines 2–19, the same in both listings. */
const driver: LineNote[] = [
  N(2, 'Creates one empty queue that can hold k values.', 'Every call works on this one queue, so its contents carry over.', 'new runs the constructor with the capacity k.', 'A queue per call would forget everything between calls.', 'Setting up the object under test before replaying a script.'),
  N(3, 'Starts an empty list for the answers.', 'Every call answers something: true/false, a value or -1.', 'An empty array; one answer is pushed per call.', 'Printing each answer instead would make the run hard to compare.', 'Collecting the outputs of a scripted run.'),
  N(4, 'Takes the calls one at a time, in the given order.', 'A queue\'s answers depend on everything done before.', 'for...of with destructuring into name and x.', 'An index loop over ops reads the same calls in the same order.', 'Replaying a list of operations.'),
  N(5, 'Checks whether this call is an enqueue.', 'Six kinds of call go to six different methods.', 'Compares the call name with the text "enqueue".', 'A lookup table from names to methods is shorter for many names.', 'Dispatching a named command to a method.'),
  N(6, 'Adds x at the back and records whether it fitted.', 'enQueue answers false when the queue is already full.', 'The returned boolean goes straight into out.', 'Throwing on a full queue would break the expected false.', 'Recording the answer of an update call.'),
  N(7, 'Otherwise checks whether this call is a dequeue.', 'deQueue removes from the front and answers true or false.', 'Compares the call name with the text "dequeue".', 'The branch order does not matter; each name matches one branch.', 'Dispatching a named command to a method.'),
  N(8, 'Removes the front value and records whether there was one.', 'deQueue answers false on an empty queue.', 'The returned boolean goes straight into out.', 'Returning the removed value is a different interface.', 'Recording the answer of a delete call.'),
  N(9, 'Otherwise checks whether this call asks for the front.', 'Front reads the oldest value without removing it.', 'Compares the call name with the text "front".', 'The branch order does not matter; each name matches one branch.', 'Dispatching a named command to a method.'),
  N(10, 'Records the value at the front, or -1 if empty.', 'This is the next value deQueue would remove.', 'Front returns a number.', 'Returning null for empty is another convention; -1 is this problem\'s.', 'Recording a peek.'),
  N(11, 'Otherwise checks whether this call asks for the rear.', 'Rear reads the newest value.', 'Compares the call name with the text "rear".', 'The branch order does not matter; each name matches one branch.', 'Dispatching a named command to a method.'),
  N(12, 'Records the value at the back, or -1 if empty.', 'This is the value enqueued most recently and still waiting.', 'Rear returns a number.', 'Returning null for empty is another convention; -1 is this problem\'s.', 'Recording a peek at the back.'),
  N(13, 'Otherwise checks whether this call asks if the queue is empty.', 'isEmpty answers true or false.', 'Compares the call name with the text "empty".', 'The branch order does not matter; each name matches one branch.', 'Dispatching a named command to a method.'),
  N(14, 'Records whether the queue holds no values.', 'Callers check this before reading the front.', 'isEmpty returns a boolean.', 'Comparing Front() with -1 fails when -1 could be a stored value.', 'Recording a state query.'),
  N(16, 'Records whether the queue holds k values.', 'parse allows six names, so the last branch is isFull.', 'isFull returns a boolean.', 'Trying an enqueue to find out would change the queue.', 'Recording a state query.'),
  N(19, 'Returns the answers of all calls, in order.', 'The caller compares this list with the expected answers.', 'out holds one answer per call.', 'Returning only the last answer would hide mistakes in earlier calls.', 'The end of a scripted run.'),
];

const DRIVER = `function solve({ k, ops }) {
  const q = new MyCircularQueue(k);
  const out = [];
  for (const [name, x] of ops) {
    if (name === 'enqueue') {
      out.push(q.enQueue(x));
    } else if (name === 'dequeue') {
      out.push(q.deQueue());
    } else if (name === 'front') {
      out.push(q.Front());
    } else if (name === 'rear') {
      out.push(q.Rear());
    } else if (name === 'empty') {
      out.push(q.isEmpty());
    } else {
      out.push(q.isFull());
    }
  }
  return out;
}`;

const pick = (v: Readonly<Record<string, unknown>>, field: string): unknown => (v[`this.${field}`] !== undefined ? v[`this.${field}`] : v[`q.${field}`]);

function shiftPic(v: Readonly<Record<string, unknown>>): Viz {
  const raw = pick(v, 'items');
  const items = Array.isArray(raw) ? raw.filter((x): x is number => typeof x === 'number') : [];
  const marks: Record<string, number> = {};
  if (items.length > 0) {
    marks['front'] = 0;
    marks['rear'] = items.length - 1;
  }
  if (typeof v['i'] === 'number' && v['i'] < items.length) marks['i'] = v['i'];
  return arrayViz(items, { marks, highlight: typeof v['i'] === 'number' && v['i'] < items.length ? [v['i']] : [] });
}

function ringPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const raw = pick(v, 'slots');
  const slots = Array.isArray(raw) ? raw.filter((x): x is number => typeof x === 'number') : new Array<number>(input.k).fill(0);
  const head = typeof pick(v, 'head') === 'number' ? (pick(v, 'head') as number) : 0;
  const count = typeof pick(v, 'count') === 'number' ? (pick(v, 'count') as number) : 0;
  const cap = slots.length;
  const used: number[] = [];
  for (let j = 0; j < count && cap > 0; j++) used.push((head + j) % cap);
  const marks: Record<string, number> = {};
  if (cap > 0) marks['head'] = head;
  if (count > 0 && cap > 0) marks['rear'] = (head + count - 1) % cap;
  return arrayViz(slots, { marks, highlight: Object.values(marks), settled: used });
}

export const designCircularQueue = problem<In, Answer[]>({
  id: 'design-circular-queue',
  title: 'Design Circular Queue',
  source: xCredit('x024', 'Design Circular Queue', [
    page('TakeUForward article: "Design Circular Queue"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/design-circular-queue'),
    doocs(622, 'Design Circular Queue'),
    leetcode('design-circular-queue', 622, 'Design Circular Queue'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['x024'],
  fields: [
    { name: 'k', label: 'Capacity k', hint: `A whole number from 1 to ${S(MAX_K)}: how many values the queue can hold.` },
    { name: 'ops', label: 'Calls', hint: `One call per line: "enqueue x", "dequeue", "front", "rear", "empty" or "full". 1 to ${S(MAX_OPS)} calls; values 0–${S(MAX_VALUE)}.`, multiline: true },
  ],
  limits: `Capacity 1–${S(MAX_K)}; 1–${S(MAX_OPS)} calls; values from 0 to ${S(MAX_VALUE)}. (The original allows capacity and values up to 1000 and up to 3000 calls.)`,
  parse(raw): Parsed<In> {
    const k = intValue(raw['k'], 'k', 1, MAX_K);
    if (!k.ok) return k;
    const lines = (raw['ops'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('ops', 'Enter at least one call, one per line: "enqueue x", "dequeue", "front", "rear", "empty" or "full".');
    if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} calls is over the limit of ${S(MAX_OPS)}.`);
    const ops: Op[] = [];
    for (const [i, line] of lines.entries()) {
      const where = `Line ${S(i + 1)}`;
      const enq = /^enqueue\s+(\d+)$/.exec(line);
      if (enq !== null) {
        const x = Number(enq[1]);
        if (x > MAX_VALUE) return err('ops', `${where}: value ${S(x)} is over the limit of ${S(MAX_VALUE)}.`);
        ops.push(['enqueue', x]);
      } else if (NAMES.includes(line) && line !== 'enqueue') {
        ops.push([line, 0]);
      } else {
        return err('ops', `${where} ("${line}") should be "enqueue x" with a whole number, or one of "dequeue", "front", "rear", "empty", "full".`);
      }
    }
    return { ok: true, input: { k: k.input, ops } };
  },
  oracle({ k, ops }) {
    const store: Record<number, number> = {};
    let first = 0;
    let next = 0;
    const said: Answer[] = [];
    for (const [name, x] of ops) {
      const size = next - first;
      if (name === 'enqueue') {
        if (size < k) {
          store[next] = x;
          next += 1;
        }
        said.push(size < k);
      } else if (name === 'dequeue') {
        if (size > 0) first += 1;
        said.push(size > 0);
      } else if (name === 'front') said.push(size > 0 ? (store[first] ?? -1) : -1);
      else if (name === 'rear') said.push(size > 0 ? (store[next - 1] ?? -1) : -1);
      else if (name === 'empty') said.push(size === 0);
      else said.push(size === k);
    }
    return said;
  },
  format: (o) => `[${o.map((x) => S(x)).join(', ')}]`,
  pic: ringPic,
  brute: {
    name: 'Plain array, shift on every dequeue',
    idea: 'Keep the waiting values in an ordinary array, oldest at index 0. enQueue appends at the end if there is room. deQueue copies every value one slot to the left and drops the last slot, so the front is always index 0. Correct and easy, but each dequeue costs O(k).',
    watch: ['out', 'name', 'x', 'q.items', 'this.cap', 'this.items', 'i'],
    pic: shiftPic,
    listing: `${DRIVER}
class MyCircularQueue {
  constructor(k) {
    this.cap = k;
    this.items = [];
  }
  enQueue(value) {
    if (this.items.length === this.cap) return false;
    this.items.push(value);
    return true;
  }
  deQueue() {
    if (this.items.length === 0) return false;
    for (let i = 0; i + 1 < this.items.length; i++) {
      this.items[i] = this.items[i + 1];
    }
    this.items.pop();
    return true;
  }
  Front() {
    if (this.items.length === 0) return -1;
    return this.items[0];
  }
  Rear() {
    if (this.items.length === 0) return -1;
    return this.items[this.items.length - 1];
  }
  isEmpty() {
    return this.items.length === 0;
  }
  isFull() {
    return this.items.length === this.cap;
  }
}`,
    notes: [
      header,
      ...driver,
      N(21, 'Declares the MyCircularQueue class, here as a plain array.', 'The problem asks for a bounded queue with six methods.', 'A JavaScript class; its fields are set in the constructor.', 'The ring buffer is the real design; this is the simple baseline.', 'Designing a bounded queue.'),
      N(22, 'Runs once, with the capacity k.', 'The queue may never hold more than k values.', 'Receives k from the driver.', 'Growing without a limit would make isFull meaningless.', 'Initialising a bounded container.'),
      N(23, 'Stores the capacity in this.cap.', 'enQueue and isFull compare against it.', 'A plain number field.', 'Reading k from outside the class would break encapsulation.', 'Remembering a size limit.'),
      N(24, 'Starts the array of waiting values, empty.', 'Index 0 will always be the front (the oldest value).', 'An empty array that grows up to cap items.', 'A fixed array with moving indices avoids all shifting.', 'Storing a queue in a plain array.'),
      N(26, 'Runs for enQueue(value).', 'It must add value at the back, unless the queue is full.', 'Receives the value; returns true or false.', 'Overwriting the oldest value when full is a different (ring log) design.', 'An insert into a bounded queue.'),
      N(27, 'Returns false at once if the queue already holds cap values.', 'A full queue refuses new values.', 'Compares the array length with the capacity.', 'Letting push run would exceed the limit.', 'Guarding against overflow.'),
      N(28, 'Appends value at the back of the array.', 'New values wait behind the older ones.', 'push adds one item at the end, O(1).', 'Adding at the front would need a shift and reverse the order.', 'Adding to the back of a queue.'),
      N(29, 'Returns true: the value was added.', 'enQueue reports success with true.', 'Reached only when the full check did not return.', 'Returning the new size would not match the required answer.', 'Reporting success of an update.'),
      N(31, 'Runs for deQueue().', 'It must remove the oldest value, unless the queue is empty.', 'Takes no arguments; returns true or false.', 'Returning the removed value is a different interface.', 'A delete from a queue.'),
      N(32, 'Returns false at once if the queue is empty.', 'There is nothing to remove.', 'Compares the array length with 0.', 'Letting the code below run would pop nothing and still return true.', 'Guarding against underflow.'),
      N(33, 'Walks every slot except the last.', 'Every value must move one slot left to fill the front\'s place.', 'i runs while i + 1 is still a valid index.', 'Array shift() does the same move inside the engine, still O(k).', 'Shifting an array left by one.'),
      N(34, 'Copies the value at i + 1 into slot i.', 'The front value is overwritten and the rest close up.', 'One assignment per slot, from left to right.', 'Going right to left would copy the same value into every slot.', 'Moving items to close a gap.'),
      N(36, 'Drops the last slot, which is now a duplicate.', 'After the shift, the last two slots held the same value.', 'pop removes the final item.', 'Setting length = length - 1 does the same.', 'Shrinking an array from the end.'),
      N(37, 'Returns true: the front value was removed.', 'deQueue reports success with true.', 'Reached after the shift and the pop.', 'Returning the removed value would not match the required answer.', 'Reporting success of a delete.'),
      N(39, 'Runs for Front().', 'It reads the oldest value without removing it.', 'Takes no arguments; returns a number.', 'Removing the value here would make Front a second deQueue.', 'A peek at the front.'),
      N(40, 'Returns -1 if the queue is empty.', 'An empty queue has no front value.', 'Checks the array length before reading.', 'Reading items[0] on an empty array gives undefined, not -1.', 'Guarding a peek.'),
      N(41, 'Returns the value at index 0.', 'Index 0 is always the oldest waiting value here.', 'One array read at a known index.', 'Keeping a head index would avoid the shifting in deQueue.', 'Reading the front of a queue.'),
      N(43, 'Runs for Rear().', 'It reads the newest value without removing it.', 'Takes no arguments; returns a number.', 'Tracking a tail index is needed only in the ring version.', 'A peek at the back.'),
      N(44, 'Returns -1 if the queue is empty.', 'An empty queue has no rear value.', 'Checks the array length before reading.', 'Reading the last index of an empty array gives undefined, not -1.', 'Guarding a peek.'),
      N(45, 'Returns the value at the last index.', 'The last index holds the newest value.', 'length - 1 is the last valid index.', 'Array at(-1) reads the same slot.', 'Reading the back of a queue.'),
      N(47, 'Runs for isEmpty().', 'Callers ask before reading or removing.', 'Takes no arguments; returns a boolean.', 'Storing a separate empty flag would need updating everywhere.', 'A state query on a container.'),
      N(48, 'Returns whether the array has no items.', 'No items means an empty queue.', 'length === 0 is true or false.', 'Checking Front() === -1 fails if -1 were a stored value.', 'Answering emptiness from the size.'),
      N(50, 'Runs for isFull().', 'Callers ask before adding.', 'Takes no arguments; returns a boolean.', 'Storing a separate full flag would need updating everywhere.', 'A state query on a container.'),
      N(51, 'Returns whether the array holds cap items.', 'cap items means no room for another.', 'length === cap is true or false.', 'Trying an enqueue to find out would change the queue.', 'Answering fullness from the size.'),
    ],
    complexity: { time: 'O(k) per deQueue, O(1) for the rest', space: 'O(k)', reason: 'deQueue shifts up to k - 1 values left; the other calls touch one slot or the length. The array never holds more than k values.' },
  },
  optimal: {
    name: 'Ring buffer with head and count',
    idea: 'Allocate k slots once and treat them as a circle. head is the slot of the front value and count is how many values wait. enQueue writes at (head + count) % k; deQueue just moves head one step round the circle. Nothing is ever shifted, so every call is O(1).',
    watch: ['out', 'name', 'x', 'q.slots', 'q.head', 'q.count', 'this.cap', 'this.slots', 'this.head', 'this.count'],
    listing: `${DRIVER}
class MyCircularQueue {
  constructor(k) {
    this.cap = k;
    this.slots = new Array(k).fill(0);
    this.head = 0;
    this.count = 0;
  }
  enQueue(value) {
    if (this.count === this.cap) return false;
    this.slots[(this.head + this.count) % this.cap] = value;
    this.count++;
    return true;
  }
  deQueue() {
    if (this.count === 0) return false;
    this.head = (this.head + 1) % this.cap;
    this.count--;
    return true;
  }
  Front() {
    if (this.count === 0) return -1;
    return this.slots[this.head];
  }
  Rear() {
    if (this.count === 0) return -1;
    return this.slots[(this.head + this.count - 1) % this.cap];
  }
  isEmpty() {
    return this.count === 0;
  }
  isFull() {
    return this.count === this.cap;
  }
}`,
    notes: [
      header,
      ...driver,
      N(21, 'Declares the MyCircularQueue class, as a ring buffer.', 'The problem asks for a bounded queue with six methods, each O(1).', 'A JavaScript class; its fields are set in the constructor.', 'A plain array with shifting is the slow baseline.', 'Designing a ring buffer.'),
      N(22, 'Runs once, with the capacity k.', 'The slots are allocated once and never resized.', 'Receives k from the driver.', 'Growing on demand would make isFull meaningless.', 'Initialising a bounded container.'),
      N(23, 'Stores the capacity in this.cap.', 'The wrap-around % and the full check both use it.', 'A plain number field.', 'Using slots.length everywhere works too.', 'Remembering a size limit.'),
      N(24, 'Allocates k slots, all 0.', 'The queue lives inside these slots and the array never changes size.', 'new Array(k).fill(0) makes k slots at once.', 'A growing array hides the capacity; fixed slots are how ring buffers work.', 'Fixed memory for a bounded queue.'),
      N(25, 'Puts head, the slot of the front value, at 0.', 'Front and deQueue read from head.', 'head moves forward on deQueue and wraps back to 0.', 'Keeping the front fixed at 0 forces shifting (the brute force).', 'The read pointer of a ring buffer.'),
      N(26, 'Sets count, the number of waiting values, to 0.', 'With head and count every other position can be computed.', 'The rear is at (head + count - 1) % cap.', 'A separate tail index works too, but then full and empty look alike without a count.', 'Telling a full ring from an empty one.'),
      N(28, 'Runs for enQueue(value).', 'It must add value at the back, unless the queue is full.', 'Receives the value; returns true or false.', 'Overwriting the oldest value when full is a different (ring log) design.', 'An insert into a ring buffer.'),
      N(29, 'Returns false at once if all cap slots are in use.', 'A full queue refuses new values.', 'count === cap means no free slot.', 'Comparing head and tail alone cannot tell full from empty.', 'Guarding against overflow.'),
      N(30, 'Writes value into the first free slot after the rear, wrapping round.', 'The new value joins the back of the line.', '(head + count) % cap counts count slots on from head, going back to 0 after the last.', 'Without % the index would run past the end while slots at the start are free.', 'Circular indexing.'),
      N(31, 'Adds one to count.', 'The queue now holds one more value.', 'head does not move: only the back grows.', 'Moving a separate tail index is equivalent.', 'Keeping a running size.'),
      N(32, 'Returns true: the value was added.', 'enQueue reports success with true.', 'Reached only when the full check did not return.', 'Returning the new size would not match the required answer.', 'Reporting success of an update.'),
      N(34, 'Runs for deQueue().', 'It must remove the oldest value, unless the queue is empty.', 'Takes no arguments; returns true or false.', 'Returning the removed value is a different interface.', 'A delete from a ring buffer.'),
      N(35, 'Returns false at once if the queue is empty.', 'There is nothing to remove.', 'count === 0 means no waiting values.', 'Moving head on an empty queue would corrupt it.', 'Guarding against underflow.'),
      N(36, 'Moves head one slot forward, wrapping to 0 after the last slot.', 'The next oldest value sits in the next slot round the circle.', 'The old value is not erased; it is simply outside the queue now.', 'Shifting every value left instead costs O(k).', 'Advancing the read pointer.'),
      N(37, 'Takes one off count.', 'The queue holds one value fewer.', 'Together with the head move this is all a deQueue changes.', 'Recomputing the size from two indices is possible but error-prone.', 'Keeping a running size.'),
      N(38, 'Returns true: the front value was removed.', 'deQueue reports success with true.', 'Reached after head and count are updated.', 'Returning the removed value would not match the required answer.', 'Reporting success of a delete.'),
      N(40, 'Runs for Front().', 'It reads the oldest value without removing it.', 'Takes no arguments; returns a number.', 'Removing the value here would make Front a second deQueue.', 'A peek at the front.'),
      N(41, 'Returns -1 if the queue is empty.', 'An empty queue has no front value; the slot may hold an old, removed value.', 'count === 0 is checked before reading.', 'Reading slots[head] anyway could return a stale value.', 'Guarding a peek.'),
      N(42, 'Returns the value in the head slot.', 'head always points at the oldest waiting value.', 'One array read at a known index.', 'Nothing cheaper exists: one read is already O(1).', 'Reading the front of a ring buffer.'),
      N(44, 'Runs for Rear().', 'It reads the newest value without removing it.', 'Takes no arguments; returns a number.', 'Keeping a tail index is the other common way.', 'A peek at the back.'),
      N(45, 'Returns -1 if the queue is empty.', 'An empty queue has no rear value.', 'count === 0 is checked before reading.', 'Reading anyway could return a stale value.', 'Guarding a peek.'),
      N(46, 'Returns the value in the slot just before the next free one.', 'That slot holds the most recently added waiting value.', '(head + count - 1) % cap wraps round like enQueue\'s index.', 'Forgetting the % reads past the end once the queue has wrapped.', 'Circular indexing for the last item.'),
      N(48, 'Runs for isEmpty().', 'Callers ask before reading or removing.', 'Takes no arguments; returns a boolean.', 'Storing a separate empty flag would need updating everywhere.', 'A state query on a container.'),
      N(49, 'Returns whether count is 0.', 'No waiting values means an empty queue.', 'count === 0 is true or false.', 'Comparing head with a tail index alone is ambiguous.', 'Answering emptiness from the size.'),
      N(51, 'Runs for isFull().', 'Callers ask before adding.', 'Takes no arguments; returns a boolean.', 'Storing a separate full flag would need updating everywhere.', 'A state query on a container.'),
      N(52, 'Returns whether count equals the capacity.', 'All slots in use means no room for another.', 'count === cap is true or false.', 'Keeping one slot always empty is the other classic way to tell full from empty.', 'Answering fullness from the size.'),
    ],
    complexity: { time: 'O(1) per call', space: 'O(k)', reason: 'Every method reads or writes one slot and updates head or count with one % step; nothing is shifted. The k slots are allocated once.' },
  },
  teaching: {
    statement: 'Design a queue of fixed capacity k that reuses its storage in a circle, so the slot freed at the front can later hold a value added at the back. Write a class MyCircularQueue(k) with: enQueue(value) adds value at the back and returns true, or returns false if the queue is full; deQueue() removes the front value and returns true, or returns false if the queue is empty; Front() and Rear() return the front and back values, or -1 if the queue is empty; isEmpty() and isFull() return true or false. Here the calls come as a script and the output is every call\'s answer, in order.',
    inputFormat: 'k: the capacity. ops: one call per line: "enqueue x", "dequeue", "front", "rear", "empty" or "full".',
    outputFormat: 'One answer per call, in order: true/false for enqueue, dequeue, empty and full; a value or -1 for front and rear.',
    intuition: 'Shifting every value left on each removal wastes work. Instead, let the front move: remember which slot holds the front (head) and how many values wait (count). The back is then head + count, and when an index runs off the end it wraps to 0 with %, so the freed slots at the start get reused.',
    bruteForce: 'A plain array with the front at index 0: deQueue shifts every value left, O(k) per removal.',
    optimal: 'A ring buffer of k slots with a head index and a count, using % to wrap: every call O(1), O(k) memory.',
    edgeCases: ['Capacity 1: the queue is full after one enqueue and empty after one dequeue.', 'enqueue on a full queue returns false and changes nothing.', 'dequeue, front and rear on an empty queue return false, -1 and -1.', 'The back wraps past the last slot to slot 0 after some dequeues.', 'Value 0 is a real value, not "missing".'],
    mistakes: ['Using only head and tail indices, so a full queue and an empty one look the same.', 'Forgetting % in Rear, reading past the end after the queue has wrapped.', 'Reading the head slot of an empty queue, which returns a stale old value instead of -1.'],
    hints: ['Removing from the front of an array is slow. What if the front were allowed to move instead?', 'If you know the front slot and how many values wait, where is the back?', 'What should happen to an index that reaches the end of the slots?'],
    interview: 'Explain why shifting is wasteful, then introduce head + count with % k. Be explicit about telling full from empty (a count, or one slot kept empty). Follow-ups: a circular deque (add and remove at both ends), thread safety for a producer and consumer, or overwriting the oldest value when full, as logging buffers do.',
  },
  examples: [
    { name: 'Fill, refuse, wrap round', raw: { k: '3', ops: 'enqueue 1\nenqueue 2\nenqueue 3\nenqueue 4\nfull\nrear\ndequeue\nenqueue 4\nrear\nfront\nempty' }, why: 'The fourth value is refused while the queue is full; after one dequeue, 4 wraps into slot 0, so Rear reads slot 0 and Front reads slot 1.' },
    { name: 'Capacity 1, empty calls', raw: { k: '1', ops: 'empty\nfront\nrear\ndequeue\nenqueue 0\nfull\ndequeue\nempty' }, why: 'Every read of an empty queue answers -1 or false; value 0 is stored and removed like any other.' },
    { name: 'Head moves past values', raw: { k: '2', ops: 'enqueue 5\ndequeue\nenqueue 6\nenqueue 7\ndequeue\nfront\nrear\nfull' }, why: 'Head moves round the two slots; after the second dequeue only 7 waits, so Front and Rear both read it.' },
  ],
  generate(rand) {
    const k = randInt(rand, 1, rand() < 0.5 ? 3 : MAX_K);
    const count = randInt(rand, 1, MAX_OPS);
    const lines: string[] = [];
    for (let i = 0; i < count; i++) {
      const roll = rand();
      if (roll < 0.45) lines.push(`enqueue ${S(randInt(rand, 0, MAX_VALUE))}`);
      else if (roll < 0.7) lines.push('dequeue');
      else lines.push(NAMES[randInt(rand, 2, NAMES.length - 1)] ?? 'front');
    }
    return { k: S(k), ops: lines.join('\n') };
  },
});
