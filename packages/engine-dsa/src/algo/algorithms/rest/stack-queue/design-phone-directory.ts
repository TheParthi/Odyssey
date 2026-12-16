import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Op = readonly [string, number];
type Answer = number | boolean | null;

interface In {
  readonly max: number;
  readonly ops: Op[];
}

const MAX_SLOTS = 8;
const MAX_OPS = 10;

const header = solveNote(
  'builds one PhoneDirectory with max numbers, replays every get / check / release line in order and returns one answer per line',
  'max (how many numbers exist) and ops, a list of [operation, number] pairs',
  'solve plays the judge: it makes the object once and calls one method per operation line.',
  'Design questions where an object hands out and takes back resources: ids, seats, ports, licences.',
);

function parseOps(raw: string | undefined, max: number): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim().toLowerCase())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation: "get", "check n" or "release n", one per line.');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const ops: Op[] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const at = `Operation ${S(i + 1)} ("${line}")`;
    const name = parts[0] ?? '';
    if (name === 'get') {
      if (parts.length !== 1) return err('ops', `${at}: get takes no number.`);
      ops.push(['get', -1]);
      continue;
    }
    if (name !== 'check' && name !== 'release') return err('ops', `${at}: the operation must be get, check or release.`);
    const n = parts[1];
    if (parts.length !== 2 || n === undefined || !/^\d+$/.test(n)) return err('ops', `${at}: ${name} needs exactly one whole number.`);
    if (Number(n) >= max) return err('ops', `${at}: the number must be from 0 to ${S(max - 1)}, because max is ${S(max)}.`);
    ops.push([name, Number(n)]);
  }
  return { ok: true, input: { max, ops } };
}

function boolList(v: unknown): boolean[] {
  return Array.isArray(v) ? v.map((x) => x === true) : [];
}

/** The numbers 0..max-1; numbers in use are drawn as settled, the one the step touched highlighted. */
function draw(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const all = Array.from({ length: input.max }, (_, k) => k);
  const num = typeof v['num'] === 'number' && v['num'] >= 0 && v['num'] < input.max ? v['num'] : null;
  const marks: Record<string, number> = {};
  if (num !== null) marks['num'] = num;
  if (Array.isArray(v['this.free'])) {
    const free = (v['this.free'] as unknown[]).filter((x): x is number => typeof x === 'number');
    return arrayViz(all, { marks, highlight: num === null ? [] : [num], settled: all.filter((k) => !free.includes(k)) });
  }
  const used = boolList(v['this.used']);
  return arrayViz(all, { marks, highlight: num === null ? [] : [num], settled: all.filter((k) => used[k] === true) });
}

function sharedNotes(store: string) {
  return [
    header,
    N(2, 'Creates the directory object, dir, holding max numbers.', `Every operation must reach the same object, which remembers ${store}.`, 'new runs the constructor once, before any operation is replayed.', 'Loose arrays inside solve would hide the class the problem asks for.', 'The first step of every design problem: build the object.'),
    N(3, 'Starts the empty list out for the answers.', 'The judge compares one answer per operation line, release included.', 'Each pass of the loop pushes exactly one value.', 'Printing as we go would leave nothing to compare at the end.', 'Collecting the results of a scripted sequence of calls.'),
    N(4, 'Takes the next operation: its name and its number.', 'Operations must run in the order they were given.', 'Destructuring splits each [name, num] pair; get carries -1, which is never used.', 'Indexing op[0] and op[1] works the same but reads worse.', 'Replaying a script of method calls.'),
    N(5, 'Checks whether this line is a get.', 'Each operation name maps to a different method.', 'A plain string comparison on the name.', 'A lookup table of functions would avoid the if-chain, but hides the calls.', 'Dispatching on an operation name.'),
    N(6, 'Asks for a free number and saves it (or -1).', 'get hands out a number that nobody holds, or -1 when all are taken.', 'The return value of dir.get() goes straight into out.', 'Ignoring the value would lose the answer the judge checks.', 'Running a query method and keeping its result.'),
    N(7, 'Takes the check branch when the name is check.', 'check is the only other operation that answers something.', 'The else-if is tested only when the line was not a get.', 'Testing release first would work equally; the order does not matter.', 'The middle arm of a three-way dispatch.'),
    N(8, 'Asks whether num is free and saves true or false.', 'check must not change anything; it only reports.', 'dir.check(num) returns a boolean that is appended to out.', 'Reading the directory\'s inside directly would break the class boundary.', 'Running a read-only query.'),
    N(10, 'Gives num back to the directory.', 'Released numbers may be handed out again by later gets.', 'dir.release(num) changes the directory and returns nothing.', 'Releasing a number that is already free must be harmless, and is.', 'Running a command method that only changes state.'),
    N(11, 'Records null as the answer for this release.', 'The judge expects one slot per line, and release has no value.', 'null fills the slot so answers stay lined up with operations.', 'Skipping the slot would shift every later answer by one.', 'Keeping outputs aligned with a script of calls.'),
    N(14, 'Returns the answers, one per operation.', 'Every operation has been replayed in order.', 'out holds numbers, booleans and nulls in input order.', 'Returning only the get results would hide the check answers.', 'The end of a replayed sequence of calls.'),
  ];
}

const SOLVE = `function solve({ max, ops }) {
  const dir = new PhoneDirectory(max);
  const out = [];
  for (const [name, num] of ops) {
    if (name === 'get') {
      out.push(dir.get());
    } else if (name === 'check') {
      out.push(dir.check(num));
    } else {
      dir.release(num);
      out.push(null);
    }
  }
  return out;
}`;

export const designPhoneDirectory = problem<In, Answer[]>({
  id: 'design-phone-directory',
  title: 'Design Phone Directory',
  source: restCredit(634, 'Design Phone Directory', [
    tufPage('design-phone-directory', 'Design Phone Directory'),
    doocs(379, 'Design Phone Directory'),
    leetcode('design-phone-directory', 379, 'Design Phone Directory'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0634'],
  fields: [
    { name: 'max', label: 'How many numbers (max)', hint: `A whole number from 1 to ${S(MAX_SLOTS)}. The directory owns the numbers 0 to max - 1.` },
    {
      name: 'ops',
      label: 'Operations',
      hint: `One per line (or separated by ;): "get", "check n" or "release n", with n from 0 to max - 1. 1 to ${S(MAX_OPS)} operations.`,
      multiline: true,
    },
  ],
  limits: `max from 1 to ${S(MAX_SLOTS)}; 1–${S(MAX_OPS)} operations; every number from 0 to max - 1. (The original allows max up to 10⁴ and 2 × 10⁴ calls.)`,
  parse(raw): Parsed<In> {
    const m = intValue(raw['max'], 'max', 1, MAX_SLOTS);
    if (!m.ok) return m;
    return parseOps(raw['ops'], m.input);
  },
  oracle({ max, ops }) {
    const freedAt = Array.from({ length: max }, (_, k) => k - max);
    const taken = Array.from({ length: max }, () => false);
    let clock = 0;
    const answers: Answer[] = [];
    for (const [name, num] of ops) {
      if (name === 'get') {
        let pick = -1;
        for (let k = 0; k < max; k++) {
          if (taken[k] === true) continue;
          if (pick === -1 || (freedAt[k] ?? 0) < (freedAt[pick] ?? 0)) pick = k;
        }
        if (pick !== -1) taken[pick] = true;
        answers.push(pick);
      } else if (name === 'check') {
        answers.push(taken[num] !== true);
      } else {
        if (taken[num] === true) {
          taken[num] = false;
          clock++;
          freedAt[num] = clock;
        }
        answers.push(null);
      }
    }
    return answers;
  },
  format: (o) => o.map((a) => (a === null ? 'null' : S(a))).join(', '),
  pic: (v, input) => draw(v, input),
  brute: {
    name: 'One free list, searched on every call',
    idea: 'Keep a plain array of the free numbers in the order they will be handed out. get removes the front with shift, check and release search the whole array with includes. Simple and correct, but shift and includes each walk up to n entries, so every call costs O(n).',
    watch: ['name', 'num', 'this.free', 'n', 'out'],
    listing: `${SOLVE}
class PhoneDirectory {
  constructor(max) {
    this.free = [];
    for (let n = 0; n < max; n++) {
      this.free.push(n);
    }
  }
  get() {
    if (this.free.length === 0) {
      return -1;
    }
    return this.free.shift();
  }
  check(num) {
    return this.free.includes(num);
  }
  release(num) {
    if (!this.free.includes(num)) {
      this.free.push(num);
    }
  }
}`,
    notes: [
      ...sharedNotes('which numbers are still free'),
      N(16, 'Declares the PhoneDirectory class.', 'The problem asks for an object whose state lives between calls.', 'The class body holds only methods; the state is set in the constructor.', 'A closure over an array would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(17, 'Runs once when the directory is created with max numbers.', 'At the start every number from 0 to max - 1 is free.', 'It receives max and fills the free list.', 'Filling lazily on the first get would add a check to every call.', 'Setting up an object\'s state once.'),
      N(18, 'Starts this.free as an empty list.', 'It will hold the free numbers in hand-out order.', 'A plain JavaScript array used as a queue.', 'A Set would make check fast but loses the hand-out order.', 'Keeping a pool of available items.'),
      N(19, 'Walks n over every number the directory owns.', 'Each of 0 … max - 1 must start in the free list.', 'n counts up from 0 to max - 1.', 'Array.from would build it in one call, but the loop shows each push.', 'Filling a pool at start-up.'),
      N(20, 'Adds n to the back of the free list.', 'Numbers are handed out from the front, so 0 goes out first.', 'push appends at the end.', 'Pushing in reverse would hand out the largest number first.', 'Building an ordered queue.'),
      N(23, 'Defines get(), which hands out a free number.', 'This is the allocate operation of the directory.', 'It takes nothing and returns a number or -1.', 'Throwing when nothing is free is another design, but the problem asks for -1.', 'An allocate call on a resource pool.'),
      N(24, 'Checks whether the free list is empty.', 'With no free number left, get must say so.', 'Compares the array length with 0.', 'Letting shift return undefined would leak a non-number answer.', 'Guarding an allocate call against an empty pool.'),
      N(25, 'Returns -1: every number is taken.', 'The problem fixes -1 as the "none left" answer.', 'Returns at once; nothing changes.', 'Returning null would be clearer in some languages, but -1 is asked for.', 'The empty-pool answer of an allocator.'),
      N(27, 'Removes and returns the front free number.', 'The front is the number that has waited longest.', 'shift takes element 0 and moves every other element down one place: O(n).', 'A head index instead of shift avoids moving the rest (the optimal version).', 'Dequeuing from a plain array.'),
      N(29, 'Defines check(num), which reports whether num is free.', 'Callers may ask about any number without taking it.', 'It receives the number and returns a boolean.', 'Returning the holder of the number would need more data than we keep.', 'A read-only query on a pool.'),
      N(30, 'Returns whether num appears in the free list.', 'Being in the free list is exactly what "available" means here.', 'includes scans from the front until it finds num: O(n).', 'A separate true/false array answers in O(1) (the optimal version).', 'Membership test by linear search.'),
      N(32, 'Defines release(num), which gives a number back.', 'Released numbers return to the pool for later gets.', 'It receives the number and returns nothing.', 'Returning true/false for "was it held" would be a different design.', 'A free call on a resource pool.'),
      N(33, 'Checks that num is not already in the free list.', 'Releasing a free number twice must not put it in the list twice.', 'includes scans the list; ! flips the answer.', 'Skipping this test would let one number be handed out twice later.', 'Guarding against double frees.'),
      N(34, 'Puts num at the back of the free list.', 'It now waits behind the numbers that were already free.', 'push appends at the end of the queue.', 'Putting it at the front would hand it straight back on the next get.', 'Enqueuing a returned item.'),
    ],
    complexity: { time: 'O(n) per call', space: 'O(n)', reason: 'shift and includes may each walk the whole free list of up to n numbers; the list itself holds at most n numbers.' },
  },
  optimal: {
    name: 'Ring-buffer queue plus a used flag per number',
    idea: 'Keep the free numbers in a fixed-size circular queue (head index plus count) and a true/false "used" flag per number. get dequeues in O(1), check reads one flag, release flips the flag back and enqueues the number at the tail. Every call is O(1) and memory stays at O(n).',
    watch: ['name', 'num', 'this.ring', 'this.head', 'this.count', 'this.used', 'n', 'out'],
    listing: `${SOLVE}
class PhoneDirectory {
  constructor(max) {
    this.size = max;
    this.ring = [];
    this.used = [];
    for (let n = 0; n < max; n++) {
      this.ring.push(n);
      this.used.push(false);
    }
    this.head = 0;
    this.count = max;
  }
  get() {
    if (this.count === 0) {
      return -1;
    }
    const num = this.ring[this.head];
    this.head = (this.head + 1) % this.size;
    this.count--;
    this.used[num] = true;
    return num;
  }
  check(num) {
    return !this.used[num];
  }
  release(num) {
    if (this.used[num]) {
      this.used[num] = false;
      this.ring[(this.head + this.count) % this.size] = num;
      this.count++;
    }
  }
}`,
    notes: [
      ...sharedNotes('the queue of free numbers and which numbers are in use'),
      N(16, 'Declares the PhoneDirectory class.', 'The problem asks for an object whose state lives between calls.', 'The class body holds only methods; the state is set in the constructor.', 'A closure over two arrays would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(17, 'Runs once when the directory is created with max numbers.', 'At the start every number is free and queued for hand-out.', 'It receives max and builds the ring and the flags.', 'Building lazily would add a branch to every call.', 'Setting up an object\'s state once.'),
      N(18, 'Remembers the ring size, this.size = max.', 'Index arithmetic wraps around at this size.', 'A plain number field.', 'Reading this.ring.length works too, but a named size reads better.', 'Fixed-capacity circular buffers.'),
      N(19, 'Starts this.ring, the circular queue of free numbers.', 'At most max numbers can be free, so max slots are enough forever.', 'An array that will hold exactly max slots.', 'A growing array with a head pointer also works but keeps dead slots.', 'Queues with a known maximum size.'),
      N(20, 'Starts this.used, one flag per number.', 'check and release need "is it taken?" in O(1).', 'Index k holds true while number k is handed out.', 'A Set of used numbers gives the same O(1) answer with hashing.', 'Direct-address tables for small integer keys.'),
      N(21, 'Walks n over every number the directory owns.', 'Each number needs a ring slot and a flag.', 'n counts up from 0 to max - 1.', 'Array.from could build both arrays, but the loop shows the start state.', 'Filling a pool at start-up.'),
      N(22, 'Queues n in the ring.', 'Every number starts free, in increasing order.', 'push appends at slot n.', 'A different start order would change which number get returns first.', 'Building the initial queue.'),
      N(23, 'Marks n as not used.', 'Nobody holds any number yet.', 'push appends false at index n.', 'Leaving it undefined would also read as falsy, but explicit false is clearer.', 'Initialising a flag table.'),
      N(25, 'Puts the head of the queue at slot 0.', 'The next get takes the number at the head.', 'head is an index into the ring.', 'Shifting the array instead would cost O(n) per get.', 'The front pointer of a circular queue.'),
      N(26, 'Sets the count of free numbers to max.', 'Every number is free at the start.', 'count is how many slots from head on hold queued numbers.', 'Keeping a tail index instead works, but count makes "empty" a single test.', 'Size tracking in a circular queue.'),
      N(28, 'Defines get(), which hands out a free number.', 'This is the allocate operation of the directory.', 'It takes nothing and returns a number or -1.', 'Throwing when nothing is free is another design, but the problem asks for -1.', 'An allocate call on a resource pool.'),
      N(29, 'Checks whether the queue is empty.', 'With no free number left, get must answer -1.', 'count is 0 exactly when every number is in use.', 'Comparing head with a tail index needs care when the ring is full.', 'Guarding a dequeue against an empty queue.'),
      N(30, 'Returns -1: every number is taken.', 'The problem fixes -1 as the "none left" answer.', 'Returns at once; nothing changes.', 'Returning null would read better but differs from the stated answer.', 'The empty-pool answer of an allocator.'),
      N(32, 'Reads the number at the head of the queue, num.', 'It is the number that has been free the longest.', 'A direct index into the ring: O(1).', 'shift on a plain array would move every other element.', 'Dequeuing from a circular buffer.'),
      N(33, 'Moves head one slot forward, wrapping at the end.', 'The slot just read is no longer part of the queue.', '% this.size sends the index back to 0 after the last slot.', 'An if (head === size) head = 0 does the same with a branch.', 'Advancing a circular index.'),
      N(34, 'Lowers the count of free numbers by one.', 'One number has just left the queue.', 'count-- updates the size in O(1).', 'Recomputing the size from head and tail would need a full/empty flag.', 'Size bookkeeping after a dequeue.'),
      N(35, 'Marks num as used.', 'check must now answer false, and release must accept it back.', 'Sets the flag at index num to true.', 'Without the flag, check would have to search the queue.', 'Keeping a fast membership table in step with a queue.'),
      N(36, 'Returns the handed-out number.', 'The caller now holds num until it is released.', 'num was read from the head slot.', 'Returning the slot index would leak the inner layout.', 'The success answer of an allocator.'),
      N(38, 'Defines check(num), which reports whether num is free.', 'Callers may ask about any number without taking it.', 'It receives the number and returns a boolean.', 'Searching the ring would be O(n); the flags make it O(1).', 'A read-only query on a pool.'),
      N(39, 'Returns true when num is not marked used.', 'Free and "not used" mean the same here.', '! flips the stored flag: one array read.', 'A Set lookup gives the same answer through hashing.', 'O(1) membership with a flag table.'),
      N(41, 'Defines release(num), which gives a number back.', 'Released numbers return to the pool for later gets.', 'It receives the number and returns nothing.', 'Returning whether anything changed would be a different design.', 'A free call on a resource pool.'),
      N(42, 'Checks that num is actually in use.', 'Releasing a free number must change nothing, or it would be queued twice.', 'Reads the flag in O(1).', 'Searching the ring for num would also work but costs O(n).', 'Guarding against double frees in O(1).'),
      N(43, 'Marks num as free again.', 'check must now answer true for it.', 'Sets the flag at index num to false.', 'Deleting from a Set would be the hashing version of this line.', 'Updating a membership table.'),
      N(44, 'Writes num into the slot just after the last queued number.', 'Released numbers wait behind those already free.', '(head + count) % size is the tail slot; it is always empty because at most size numbers are free.', 'Pushing onto a growing array would leak memory over many releases.', 'Enqueuing into a circular buffer.'),
      N(45, 'Raises the count of free numbers by one.', 'The queue has just grown by num.', 'count++ updates the size in O(1).', 'Moving a separate tail index would need wrap-around too.', 'Size bookkeeping after an enqueue.'),
    ],
    complexity: { time: 'O(1) per call', space: 'O(n)', reason: 'Each call touches one flag and at most one ring slot with a few index updates; the ring and the flag array each hold max entries.' },
  },
  teaching: {
    statement: 'Build a directory that owns the phone numbers 0 to max - 1. get() hands out a number nobody currently holds, or -1 if every number is taken. check(n) answers whether n is free right now. release(n) gives n back so a later get may hand it out again; releasing a number that is already free does nothing. In this version get always hands out the number that has been free the longest (at the start: the smallest), so every run has one exact answer.',
    inputFormat: 'max: how many numbers exist. ops: lines of "get", "check n" or "release n".',
    outputFormat: 'One answer per operation, separated by commas: the number (or -1) for get, true or false for check, and null for release.',
    intuition: 'Two different questions need two structures. "Which number next?" is a queue of free numbers. "Is n free?" is a flag per number. Keeping both in step makes every operation O(1).',
    bruteForce: 'One array of free numbers: get uses shift, check and release search it with includes. O(n) per call.',
    optimal: 'A circular queue of free numbers plus a used flag per number: O(1) per call and O(n) memory.',
    edgeCases: ['max = 1: one get takes the only number and the next get returns -1.', 'Releasing a number that is already free must not queue it twice.', 'Releasing the same number twice in a row: only the first release counts.', 'check on a number never handed out answers true.'],
    mistakes: ['Pushing a released number without checking it was in use, so it can be handed out to two callers.', 'Using shift on a plain array and calling it O(1).', 'Forgetting to update the used flag in get, so check keeps saying the number is free.'],
    hints: ['Which structure answers "give me any free one" quickly, and which answers "is this one free"?', 'Can one array of size max serve as the queue forever? How many numbers can ever be free at once?'],
    interview: 'Ask whether get may return any free number (the usual version allows that). Present the free-list queue plus a boolean array, or a Set of free numbers; mention that the ring buffer keeps memory at O(n) however many releases happen.',
  },
  examples: [
    { name: 'Run out, then free one', raw: { max: '2', ops: 'get\nget\nget\nrelease 1\ncheck 1\nget' }, why: 'The third get finds nothing (-1); after releasing 1 it is free again and the last get hands it back.' },
    { name: 'Releasing a free number is ignored', raw: { max: '3', ops: 'check 1\nrelease 2\nget\nrelease 0\ncheck 0\nget' }, why: 'release 2 does nothing because 2 is already free; 0 goes to the back of the queue, so the last get returns 1.' },
    { name: 'Single number, double release', raw: { max: '1', ops: 'get\ncheck 0\nrelease 0\nrelease 0\nget\nget' }, why: 'The smallest directory: the second release changes nothing, so 0 is handed out once more and then -1.' },
    { name: 'Wrap around the ring', raw: { max: '3', ops: 'get\nget\nrelease 0\nget\nget\ncheck 2\nrelease 1\nget' }, why: 'Released numbers are written past the end of the ring and wrap to the front slots.' },
  ],
  generate(rand) {
    const max = randInt(rand, 1, MAX_SLOTS);
    const n = randInt(rand, 1, MAX_OPS);
    const lines: string[] = [];
    for (let k = 0; k < n; k++) {
      const r = rand();
      if (r < 0.45) lines.push('get');
      else if (r < 0.7) lines.push(`check ${S(randInt(rand, 0, max - 1))}`);
      else lines.push(`release ${S(randInt(rand, 0, max - 1))}`);
    }
    return { max: S(max), ops: lines.join('\n') };
  },
});
