import { err, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { World } from '../linked-list/kit.js';
import { N, credit } from '../maths/kit.js';

/**
 * Odyssey Sheet positions 281–286: building a stack or a queue out of another structure
 * (an array, a queue, a stack, a linked list).
 *
 * These are design problems, so every one shares one shape:
 *
 * - **Input** is a list of operations, separated by commas or new lines: `push 7, pop, top,
 *   size, isEmpty` (`peek` instead of `top` for the queues). At most 12 operations, values 1–100.
 * - **Output** has one entry per operation, in order, the way TakeUForward's practice pages
 *   print it: `null` for `push` (it returns nothing), the value for `pop` / `top` / `peek`, the
 *   count for `size`, `true` / `false` for `isEmpty`.
 * - **Empty structure:** `pop`, `top` and `peek` on an empty stack or queue answer `-1` and change
 *   nothing. (TakeUForward's queue articles return -1; its stack article prints an underflow
 *   message. Odyssey uses -1 everywhere, which can never be a real value because values are 1–100.)
 * - **The listing** is `solve({ ops })`: it builds the structure inside the function and replays
 *   the operations, each `{ name, x }` (`x` is the pushed value, 0 for the other operations).
 */

const S = String;

export interface Op {
  readonly name: string;
  readonly x: number;
}
export interface Ops {
  readonly ops: Op[];
}
export interface CapOps {
  readonly ops: Op[];
  readonly cap: number;
}
type Res = number | boolean | null;
type Out = Res[];

const MAX_OPS = 12;

/** Parses "push 7, pop, top" into operations. `names` lists the accepted names (push first). */
function parseOps(raw: string | undefined, names: ReadonlyArray<string>): Parsed<Op[]> {
  const parts = (raw ?? '')
    .split(/[,\n]+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  if (parts.length === 0) return err('ops', `Enter at least one operation, e.g. "push 4, ${names[1] ?? 'pop'}".`);
  if (parts.length > MAX_OPS) return err('ops', `${S(parts.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const out: Op[] = [];
  for (const p of parts) {
    const words = p.split(/\s+/);
    const name = names.find((n) => n.toLowerCase() === (words[0] ?? '').toLowerCase());
    if (name === undefined) return err('ops', `"${p}" is not an operation. Use ${names.join(', ')}.`);
    if (name === 'push') {
      if (words.length !== 2) return err('ops', `"${p}": push needs one value, e.g. "push 7".`);
      const v = intValue(words[1], 'ops', 1, 100);
      if (!v.ok) return err('ops', `"${p}": the pushed value must be a whole number from 1 to 100.`);
      out.push({ name, x: v.input });
    } else {
      if (words.length !== 1) return err('ops', `"${p}": ${name} takes no value.`);
      out.push({ name, x: 0 });
    }
  }
  return { ok: true, input: out };
}

const STACK_NAMES = ['push', 'pop', 'top', 'size', 'isEmpty'] as const;
const QUEUE_NAMES = ['push', 'pop', 'peek', 'size', 'isEmpty'] as const;

const stackInput = {
  fields: [{ name: 'ops', label: 'Operations', hint: 'push x, pop, top, size, isEmpty — commas or new lines between. Up to 12; values 1 to 100.', multiline: true }],
  limits: '1–12 operations; pushed values 1–100. (The original allows up to 100 calls; twelve keep every step visible.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Ops> {
    const ops = parseOps(raw['ops'], STACK_NAMES);
    return ops.ok ? { ok: true, input: { ops: ops.input } } : ops;
  },
};

const queueInput = {
  fields: [{ name: 'ops', label: 'Operations', hint: 'push x, pop, peek, size, isEmpty — commas or new lines between. Up to 12; values 1 to 100.', multiline: true }],
  limits: '1–12 operations; pushed values 1–100. (The original allows up to 100 calls; twelve keep every step visible.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Ops> {
    const ops = parseOps(raw['ops'], QUEUE_NAMES);
    return ops.ok ? { ok: true, input: { ops: ops.input } } : ops;
  },
};

/** Random operations: mostly pushes, sometimes starting on an empty structure. */
function genOps(rand: () => number, names: ReadonlyArray<string>): string {
  const n = randInt(rand, 1, MAX_OPS);
  const parts: string[] = [];
  for (let k = 0; k < n; k++) {
    if (rand() < 0.45) parts.push(`push ${S(randInt(rand, 1, 100))}`);
    else parts.push(names[randInt(rand, 1, names.length - 1)] ?? 'pop');
  }
  return parts.join(', ');
}

const label = (o: Op): string => (o.name === 'push' ? `push ${S(o.x)}` : o.name);
const show = (v: Res): string => (v === null ? 'null' : S(v));
const fmt = (o: Out): string => o.map(show).join(', ');

/** Reference stack: a plain array whose end is the top. Independent of every listing. */
function stackOracle({ ops }: Ops): Out {
  const items: number[] = [];
  return ops.map((o): Res => {
    if (o.name === 'push') {
      items.push(o.x);
      return null;
    }
    if (o.name === 'pop') return items.pop() ?? -1;
    if (o.name === 'top') return items[items.length - 1] ?? -1;
    if (o.name === 'size') return items.length;
    return items.length === 0;
  });
}

/** Reference queue: a plain array read from the front; pushes past `cap` are ignored. */
function queueOracle(ops: ReadonlyArray<Op>, cap: number): Out {
  const items: number[] = [];
  return ops.map((o): Res => {
    if (o.name === 'push') {
      if (items.length < cap) items.push(o.x);
      return null;
    }
    if (o.name === 'pop') return items.shift() ?? -1;
    if (o.name === 'peek') return items[0] ?? -1;
    if (o.name === 'size') return items.length;
    return items.length === 0;
  });
}

/** The stack picture: the operations, the stack (bottom first) and one answer slot per operation. */
function stackPic(ops: ReadonlyArray<Op>, at: number | null, contents: ReadonlyArray<number>, out: Out): Viz {
  return {
    kind: 'stack',
    tokens: ops.map(label),
    at,
    stack: contents.map(S),
    output: ops.map((_, k) => (k < out.length ? show(out[k] ?? null) : '')),
  };
}

/** Explains the answer a pop / top / peek just recorded. */
const gave = (what: string, v: Res): string => (v === -1 ? `The ${what} is empty, so the answer is -1 and nothing changes.` : `The answer is ${show(v)}.`);

// ───────────────────────────── shared line notes ─────────────────────────────

const fnNote = (does: string): LineNote =>
  N(1, `Declares solve, which ${does}.`, 'The playground and the tests call solve with the parsed list of operations.', 'Each operation is an object { name, x }; x is the pushed value and 0 for the others.', 'A class with methods is how an interview asks for it; replaying a list in one function shows the same code running.', 'Design problems: build a structure, then answer a script of calls against it.');
const outNote = (line: number): LineNote =>
  N(line, 'Starts out, the list of answers: one entry per operation.', 'The result of the whole script is every operation\'s answer, in call order.', 'An empty array literal; each branch below appends exactly one entry.', 'Printing each answer as it happens would work, but a list can be compared and tested.', 'Any time a sequence of calls is replayed and checked against expected results.');
const loopNote = (line: number): LineNote =>
  N(line, 'Takes the operations one at a time, in the order they were called.', 'A stack or queue answers depend on everything done before, so the order matters.', 'for…of walks the array; the destructuring pulls name and x out of each operation.', 'An index loop works the same; for…of says only the order matters, not the index.', 'Replaying a log of commands against a data structure.');
const nullNote = (line: number): LineNote =>
  N(line, 'Records null as the answer of this push.', 'push returns nothing, but every operation needs a slot in the answer list.', 'out.push(null) appends one entry, keeping out aligned with the operations.', 'Skipping void calls would make the answers harder to line up with the calls.', 'Output formats that print one result per call, null for the void ones.');
const branchNote = (line: number, name: string, does: string): LineNote =>
  N(line, `Handles the ${name} operation.`, `A ${name} ${does}.`, `The name is compared with the string '${name}'; the first matching branch runs.`, 'A switch on the name reads the same; an if chain keeps every branch visible in order.', 'Dispatching a command to the code that handles it.');
const sizeNote = (line: number, expr: string, why: string): LineNote =>
  N(line, `Answers size with ${expr}.`, why, 'The count is read, never recomputed by visiting the items.', 'Walking the items and counting gives the same number in O(n) time.', 'Keeping a running count beside a container.');
const emptyNote = (line: number, expr: string): LineNote =>
  N(line, `Answers isEmpty with ${expr}.`, 'The only operation left in the chain is isEmpty, so the else branch handles it.', 'The comparison itself is the true or false answer, appended to out.', 'Comparing size() with 0 is the same test written another way.', 'Guarding a pop or peek before calling it on an empty structure.');
const returnNote = (line: number): LineNote =>
  N(line, 'Returns every answer, one per operation.', 'The caller compares the whole list with the expected results.', 'out already holds the answers in call order, so it is returned as it is.', 'Returning only the non-null answers would lose which call produced which.', 'The end of any replayed script of calls.');

// ───────────────────────────── 281 Stack using an array ─────────────────────────────

const stackArrayBrute: Approach<Ops, Out> = {
  key: 'brute',
  name: 'Copy the whole array on every change',
  idea: 'Treat the array as a value that is never changed: every push builds a new array with one more item, every pop builds a new one with one less. Always correct, but each change copies every item, so it costs O(n) instead of O(1).',
  listing: `function solve({ ops }) {
  let a = [];
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      a = [...a, x];
      out.push(null);
    } else if (name === 'pop') {
      out.push(a.length === 0 ? -1 : a[a.length - 1]);
      a = a.slice(0, -1);
    } else if (name === 'top') {
      out.push(a.length === 0 ? -1 : a[a.length - 1]);
    } else if (name === 'size') {
      out.push(a.length);
    } else {
      out.push(a.length === 0);
    }
  }
  return out;
}`,
  syntaxLines: [15, 17, 18, 20],
  notes: [
    fnNote('replays the operations on a stack kept as an array that is copied on every change'),
    N(2, 'Starts the stack as an empty array; its last item will be the top.', 'Everything pushed is kept in order, oldest at index 0 and newest at the end.', 'let, not const, because every change replaces the whole array with a new one.', 'Changing one array in place avoids the copies (the optimal approach).', 'Immutable state, as in React or Redux, where a change makes a new copy.'),
    outNote(3),
    loopNote(4),
    branchNote(5, 'push', 'puts a new value on top of the stack'),
    N(6, 'Builds a new array: every old item, then x at the end.', 'The end of the array is the top, so the new value must land there.', 'The spread [...a, x] copies all n items into a fresh array, then adds x.', 'a.push(x) adds x in place in O(1); the copy costs O(n) every time.', 'Updating state that other code must never see change.'),
    nullNote(7),
    branchNote(8, 'pop', 'removes the top value and returns it'),
    N(9, 'Records the top value (the last item), or -1 if the stack is empty.', 'pop answers with the value it removes; an empty stack has nothing to give.', 'a[a.length - 1] reads the last item; the length check comes first.', 'Calling a.pop() would read and remove at once, but in place, not by copying.', 'Reading the newest item of any last-in-first-out list.'),
    N(10, 'Builds a new array of every item except the last.', 'The top value has been answered, so it must leave the stack.', 'slice(0, -1) copies all items but the last; on an empty array it gives an empty one.', 'Moving a top index down by one does the same in O(1) without copying.', 'Undo stacks kept as immutable snapshots.'),
    branchNote(11, 'top', 'reads the top value without removing it'),
    N(12, 'Records the last item, or -1 if the stack is empty.', 'top only looks; the array is left as it is.', 'The same read as pop, without the slice after it.', 'Nothing cheaper exists: reading one slot is already O(1).', 'Peeking at the newest item, e.g. the current page in a back-history.'),
    branchNote(13, 'size', 'answers how many values the stack holds'),
    sizeNote(14, 'a.length', 'The array holds exactly the stack\'s items, so its length is the count.'),
    emptyNote(16, 'a.length === 0'),
    returnNote(19),
  ],
  complexity: { time: 'O(n) per push or pop, O(n²) for the script', space: 'O(n)', reason: 'Each push and pop copies the whole array of up to n items; the other operations read one value. Old copies are thrown away.' },
  run({ ops }, t) {
    let a: number[] = [];
    const out: Out = [];
    const pic = (at: number | null) => stackPic(ops, at, a, out);
    t.emit('init', 2, 'a is the stack: an empty array for now.', pic(null), [['a', []]]);
    t.emit('init', 3, 'out will collect one answer per operation.', pic(null), [['out', []]]);
    ops.forEach((o, i) => {
      t.emit('op', 4, `Operation ${S(i + 1)} of ${S(ops.length)}: ${label(o)}.`, pic(i), [['name', o.name]]);
      if (o.name === 'push') {
        t.emit('branch', 5, `It is a push of ${S(o.x)}.`, pic(i), [['x', o.x]]);
        a = [...a, o.x];
        t.emit('copy', 6, `Copy all ${S(a.length - 1)} old item(s) into a new array and add ${S(o.x)} at the end.`, pic(i), [['a', [...a]]]);
        out.push(null);
        t.emit('answer', 7, 'push returns nothing, so out records null.', pic(i), [['out', out.map(show)]]);
      } else if (o.name === 'pop') {
        t.emit('branch', 8, 'It is a pop: remove the top value and return it.', pic(i), []);
        const v = a.length === 0 ? -1 : (a[a.length - 1] ?? -1);
        out.push(v);
        t.emit('answer', 9, gave('stack', v), pic(i), [['out', out.map(show)]]);
        a = a.slice(0, -1);
        t.emit('copy', 10, `Copy the ${S(a.length)} item(s) below the top into a new array.`, pic(i), [['a', [...a]]]);
      } else if (o.name === 'top') {
        t.emit('branch', 11, 'It is a top: read the last item without removing it.', pic(i), []);
        const v = a.length === 0 ? -1 : (a[a.length - 1] ?? -1);
        out.push(v);
        t.emit('answer', 12, gave('stack', v), pic(i), [['out', out.map(show)]]);
      } else if (o.name === 'size') {
        t.emit('branch', 13, 'It is a size: count the items.', pic(i), []);
        out.push(a.length);
        t.emit('answer', 14, `The array holds ${S(a.length)} item(s).`, pic(i), [['out', out.map(show)]]);
      } else {
        out.push(a.length === 0);
        t.emit('answer', 16, `isEmpty: the stack is ${a.length === 0 ? 'empty, so true' : 'not empty, so false'}.`, pic(i), [['out', out.map(show)]]);
      }
    });
    t.emit('return', 19, `All ${S(ops.length)} answers: ${fmt(out)}.`, pic(null), [['answer', out.map(show)]]);
    return out;
  },
};

export const stackUsingArray: AlgorithmDef<Ops, Out> = {
  id: 'stack-using-array',
  title: 'Implement a stack using an array',
  source: credit(144, 'Implement Stack using Arrays', 281, 'implement-stack-using-arrays'),
  family: 'stack-queue',
  catalogueIds: ['t0144'],
  ...stackInput,
  optimalName: 'One array and a top index',
  approaches: [stackArrayBrute],
  listing: `function solve({ ops }) {
  const a = [];
  let top = -1;
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      top += 1;
      a[top] = x;
      out.push(null);
    } else if (name === 'pop') {
      out.push(top < 0 ? -1 : a[top]);
      if (top >= 0) top -= 1;
    } else if (name === 'top') {
      out.push(top < 0 ? -1 : a[top]);
    } else if (name === 'size') {
      out.push(top + 1);
    } else {
      out.push(top < 0);
    }
  }
  return out;
}`,
  syntaxLines: [17, 19, 20, 22],
  notes: [
    fnNote('replays the operations on a stack stored in one array with a top index'),
    N(2, 'Creates the one array that will hold the stack\'s values.', 'Slot 0 is the bottom of the stack; higher slots hold newer values.', 'const: the array itself is never replaced, only its slots are written.', 'A fixed-size array with a capacity is the classic version; a JS array simply grows.', 'Any stack in C, Java or a CPU: a block of memory plus a pointer.'),
    N(3, 'Sets top to -1, the index of the newest value, meaning "no value yet".', 'top alone says where the stack ends, so nothing ever has to be copied.', 'With top = -1 the stack is empty; it holds top + 1 values.', 'Keeping a count instead (top = count - 1) is equivalent.', 'The stack pointer register in a processor works exactly like this.'),
    outNote(4),
    loopNote(5),
    branchNote(6, 'push', 'puts a new value on top of the stack'),
    N(7, 'Moves top up one slot, to the first free slot.', 'The new value must sit just above the current top.', 'top += 1 is the whole cost of making room: O(1).', 'Checking against a capacity here is needed for a fixed-size array (overflow).', 'Advancing a write pointer in a buffer.'),
    N(8, 'Writes x into slot top.', 'That slot is now the top of the stack.', 'A single array write; nothing else moves.', 'Copying the array to add one value costs O(n) (the brute approach).', 'Writing into a preallocated buffer.'),
    nullNote(9),
    branchNote(10, 'pop', 'removes the top value and returns it'),
    N(11, 'Records a[top], or -1 when top is below 0 (the stack is empty).', 'pop answers with the value it removes; an empty stack has nothing to give.', 'The check top < 0 comes first, so a[-1] is never read.', 'Throwing an error on underflow is another convention; -1 is this problem\'s.', 'Underflow checks before reading from any stack.'),
    N(12, 'Moves top down one slot if the stack was not empty.', 'The old top value is no longer part of the stack.', 'The value stays in the array but is ignored; the next push overwrites it.', 'Erasing the slot is optional work that changes nothing the stack can see.', 'Freeing a stack frame: the pointer moves, the memory is reused later.'),
    branchNote(13, 'top', 'reads the top value without removing it'),
    N(14, 'Records a[top], or -1 when the stack is empty.', 'top only looks; neither the array nor the index changes.', 'The same read as pop, without moving the index after it.', 'Nothing cheaper exists: reading one slot is already O(1).', 'Peeking at the newest item, e.g. the current page in a back-history.'),
    branchNote(15, 'size', 'answers how many values the stack holds'),
    sizeNote(16, 'top + 1', 'Slots 0 to top are in use, which is top + 1 slots.'),
    emptyNote(18, 'top < 0'),
    returnNote(21),
  ],
  complexity: { time: 'O(1) per operation', space: 'O(n)', reason: 'Every operation moves the top index by at most one and reads or writes one slot; the array holds at most n values.' },
  run({ ops }, t) {
    const a: number[] = [];
    let top = -1;
    const out: Out = [];
    const pic = (at: number | null) => stackPic(ops, at, a.slice(0, top + 1), out);
    t.emit('init', 2, 'a will hold the stack; nothing is in it yet.', pic(null), [['a', []]]);
    t.emit('init', 3, 'top = -1: no slot is in use, so the stack is empty.', pic(null), [['top', -1]]);
    t.emit('init', 4, 'out will collect one answer per operation.', pic(null), [['out', []]]);
    ops.forEach((o, i) => {
      t.emit('op', 5, `Operation ${S(i + 1)} of ${S(ops.length)}: ${label(o)}.`, pic(i), [['name', o.name]]);
      if (o.name === 'push') {
        t.emit('branch', 6, `It is a push of ${S(o.x)}.`, pic(i), [['x', o.x]]);
        top += 1;
        t.emit('move', 7, `top moves up to slot ${S(top)}.`, pic(i), [['top', top]]);
        a[top] = o.x;
        t.emit('write', 8, `a[${S(top)}] = ${S(o.x)}: it is the new top.`, pic(i), [['a', a.slice(0, top + 1)]]);
        out.push(null);
        t.emit('answer', 9, 'push returns nothing, so out records null.', pic(i), [['out', out.map(show)]]);
      } else if (o.name === 'pop') {
        t.emit('branch', 10, 'It is a pop: remove the top value and return it.', pic(i), [['top', top]]);
        const v = top < 0 ? -1 : (a[top] ?? -1);
        out.push(v);
        t.emit('answer', 11, gave('stack', v), pic(i), [['out', out.map(show)]]);
        if (top >= 0) top -= 1;
        t.emit('move', 12, v === -1 ? 'top stays at -1: there was nothing to remove.' : `top moves down to ${S(top)}; the old value is left behind and ignored.`, pic(i), [['top', top]]);
      } else if (o.name === 'top') {
        t.emit('branch', 13, 'It is a top: read a[top] without removing it.', pic(i), [['top', top]]);
        const v = top < 0 ? -1 : (a[top] ?? -1);
        out.push(v);
        t.emit('answer', 14, gave('stack', v), pic(i), [['out', out.map(show)]]);
      } else if (o.name === 'size') {
        t.emit('branch', 15, 'It is a size: slots 0 to top are in use.', pic(i), [['top', top]]);
        out.push(top + 1);
        t.emit('answer', 16, `top + 1 = ${S(top + 1)} value(s) on the stack.`, pic(i), [['out', out.map(show)]]);
      } else {
        out.push(top < 0);
        t.emit('answer', 18, `isEmpty: top is ${S(top)}, so the answer is ${S(top < 0)}.`, pic(i), [['out', out.map(show)]]);
      }
    });
    t.emit('return', 21, `All ${S(ops.length)} answers: ${fmt(out)}.`, pic(null), [['answer', out.map(show)]]);
    return out;
  },
  oracle: stackOracle,
  format: fmt,
  teaching: {
    statement: 'Build a stack on top of a plain array. It must support push x (put x on top), pop (remove the top value and return it), top (return the top value without removing it), size (how many values it holds) and isEmpty. Replay a list of these operations and report each one\'s answer; pop and top on an empty stack answer -1.',
    inputFormat: '1 to 12 operations separated by commas or new lines: push x (x from 1 to 100), pop, top, size, isEmpty.',
    outputFormat: 'One answer per operation, comma-separated: null for push, the value (or -1) for pop and top, a count for size, true or false for isEmpty.',
    intuition: 'A stack only ever changes at one end. If the array\'s end is that end, an index that points at the newest value is all the bookkeeping needed: push moves it up, pop moves it down.',
    bruteForce: 'Rebuild the array on every change (copy it with one value more, or one less). Correct, but each push or pop costs O(n).',
    optimal: 'Keep one array and an index top. push writes at top + 1, pop reads a[top] and moves top down. Every operation is O(1).',
    edgeCases: ['pop or top on an empty stack answers -1 and leaves top at -1.', 'A pop followed by a push reuses the same slot: the old value is overwritten, never seen again.'],
    mistakes: ['Reading a[top] before checking that top is not -1, which reads a[-1] (undefined in JS, a crash in many languages).', 'Moving top down even when the stack is empty, which makes top -2 and breaks every later answer.'],
    hints: ['Which end of an array can grow and shrink without moving anything else?', 'What single number tells you where the stack currently ends?'],
    interview: 'Say which end is the top and why, handle underflow (and overflow, if the array has a fixed capacity) explicitly, and state O(1) per operation.',
  },
  examples: [
    { name: 'Push, read, pop', raw: { ops: 'push 8, push 21, push 4, top, pop, size, isEmpty' }, why: 'The newest value (4) is answered first; size drops after the pop.' },
    { name: 'Empty stack', raw: { ops: 'pop, top, isEmpty, size, push 11, isEmpty' }, why: 'pop and top on an empty stack answer -1; isEmpty flips once a value arrives.' },
    { name: 'Slot reused', raw: { ops: 'push 30, pop, push 45, top, pop, pop' }, why: 'The second push lands in the slot the first one left; the last pop finds the stack empty again.' },
  ],
  generate: (rand) => ({ ops: genOps(rand, STACK_NAMES) }),
};

// ───────────────────────────── 282 Queue using an array ─────────────────────────────

const capQueueInput = {
  fields: [
    { name: 'ops', label: 'Operations', hint: 'push x, pop, peek, size, isEmpty — commas or new lines between. Up to 12; values 1 to 100.', multiline: true },
    { name: 'cap', label: 'Capacity', hint: 'How many values the array can hold: 1 to 8. A push into a full queue is ignored.' },
  ],
  limits: '1–12 operations; pushed values 1–100; capacity 1–8. (The original allows up to 100 calls; twelve keep every step visible.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<CapOps> {
    const ops = parseOps(raw['ops'], QUEUE_NAMES);
    if (!ops.ok) return ops;
    const cap = intValue(raw['cap'], 'cap', 1, 8);
    return cap.ok ? { ok: true, input: { ops: ops.input, cap: cap.input } } : cap;
  },
};

/** The fixed array of `cap` slots: in-queue slots are shaded, free slots are drawn as they are. */
function bufPic(buf: ReadonlyArray<number>, used: ReadonlyArray<number>, marks: Record<string, number>, hot: number[] = []): Viz {
  return arrayViz(buf, { marks, settled: [...used], highlight: hot });
}

const queueArrayBrute: Approach<CapOps, Out> = {
  key: 'brute',
  name: 'Front fixed at index 0, shift on every pop',
  idea: 'Keep the front of the queue always at index 0. push appends at the end; pop takes a[0] and slides every other value one slot left to fill the gap. Simple, but each pop moves all the remaining values: O(n).',
  listing: `function solve({ ops, cap }) {
  const a = [];
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      if (a.length < cap) a.push(x);
      out.push(null);
    } else if (name === 'pop') {
      out.push(a.length === 0 ? -1 : a[0]);
      for (let i = 1; i < a.length; i++) {
        a[i - 1] = a[i];
      }
      if (a.length > 0) a.length -= 1;
    } else if (name === 'peek') {
      out.push(a.length === 0 ? -1 : a[0]);
    } else if (name === 'size') {
      out.push(a.length);
    } else {
      out.push(a.length === 0);
    }
  }
  return out;
}`,
  syntaxLines: [12, 18, 20, 21, 23],
  notes: [
    fnNote('replays the operations on a queue whose front always stays at index 0'),
    N(2, 'Starts the queue as an empty array: index 0 is the front, the end is the rear.', 'Keeping the front at a fixed place makes peek trivial: it is always a[0].', 'The array never holds more than cap values (checked on push).', 'Letting the front move instead avoids all shifting (the optimal approach).', 'The obvious first version of any queue: a list read from its start.'),
    outNote(3),
    loopNote(4),
    branchNote(5, 'push', 'adds a value at the rear of the queue'),
    N(6, 'Appends x at the rear, but only if the array is not full.', 'The array has room for cap values; a push into a full queue is ignored.', 'a.push(x) writes one slot at the end: O(1).', 'Reporting "overflow" or growing the array are other choices; this problem ignores it.', 'Bounded buffers that drop new input when full.'),
    nullNote(7),
    branchNote(8, 'pop', 'removes the front value and returns it'),
    N(9, 'Records a[0], the front, or -1 when the queue is empty.', 'pop answers with the value that has waited longest.', 'Index 0 is always the front in this version.', 'Throwing on underflow is another convention; -1 is this problem\'s.', 'Taking the oldest item from a waiting line.'),
    N(10, 'Visits every value after the front, from index 1 to the end.', 'Each one must move one slot left so the front is at index 0 again.', 'i runs from 1; when the queue has 0 or 1 values the loop does nothing.', 'Moving a front index instead makes this whole loop unnecessary.', 'Closing a gap in an array after removing its first item.'),
    N(11, 'Copies a[i] one slot to the left.', 'This is the cost of keeping the front fixed: every value moves.', 'Going left to right never overwrites a value before it is copied.', 'Array.shift() does the same loop inside JavaScript; it is still O(n).', 'Deleting from the start of an array in any language.'),
    N(13, 'Shortens the array by one if it was not empty.', 'After the shift the last slot holds a duplicate that is no longer in the queue.', 'Setting length drops the final slot.', 'a.pop() would drop it too; the length check avoids touching an empty array.', 'Trimming an array after moving its contents.'),
    branchNote(14, 'peek', 'reads the front value without removing it'),
    N(15, 'Records a[0], or -1 when the queue is empty.', 'peek only looks; nothing moves.', 'The same read as pop, without the shift after it.', 'Nothing cheaper exists: reading one slot is already O(1).', 'Looking at the next item to be served.'),
    branchNote(16, 'size', 'answers how many values are waiting'),
    sizeNote(17, 'a.length', 'The array holds exactly the waiting values, so its length is the count.'),
    emptyNote(19, 'a.length === 0'),
    returnNote(22),
  ],
  complexity: { time: 'O(n) per pop, O(1) for the others', space: 'O(cap)', reason: 'Every pop shifts all remaining values one slot left (up to cap - 1 moves); push, peek, size and isEmpty touch one slot or read the length.' },
  run({ ops, cap }, t) {
    const a: number[] = [];
    const out: Out = [];
    const pic = (hot: number[] = []) => {
      const buf = Array.from({ length: cap }, (_, k) => a[k] ?? 0);
      return bufPic(buf, a.map((_, k) => k), a.length > 0 ? { front: 0, rear: a.length - 1 } : {}, hot);
    };
    const outVar = (): [string, unknown] => ['out', out.map(show)];
    t.emit('init', 2, `a is the queue: empty, with room for ${S(cap)} value(s). Shaded slots are in the queue; 0 marks a free slot.`, pic(), [['a', []]]);
    t.emit('init', 3, 'out will collect one answer per operation.', pic(), [outVar()]);
    ops.forEach((o, i) => {
      t.emit('op', 4, `Operation ${S(i + 1)} of ${S(ops.length)}: ${label(o)}.`, pic(), [['name', o.name]]);
      if (o.name === 'push') {
        t.emit('branch', 5, `It is a push of ${S(o.x)}.`, pic(), [['x', o.x]]);
        const room = a.length < cap;
        if (room) a.push(o.x);
        t.emit('push', 6, room ? `There is room, so ${S(o.x)} goes to the rear at index ${S(a.length - 1)}.` : `The array is full (${S(cap)} values), so ${S(o.x)} is ignored.`, pic(room ? [a.length - 1] : []), [['a', [...a]]]);
        out.push(null);
        t.emit('answer', 7, 'push returns nothing, so out records null.', pic(), [outVar()]);
      } else if (o.name === 'pop') {
        t.emit('branch', 8, 'It is a pop: remove the front value and return it.', pic(), []);
        const v = a.length === 0 ? -1 : (a[0] ?? -1);
        out.push(v);
        t.emit('answer', 9, gave('queue', v), pic(a.length > 0 ? [0] : []), [outVar()]);
        for (let k = 1; ; k++) {
          t.emit('loop', 10, k < a.length ? `Slide index ${S(k)} (${S(a[k])}) left.` : 'No values left to slide; the gap is closed.', pic(k < a.length ? [k] : []), [['i', k]]);
          if (k >= a.length) break;
          a[k - 1] = a[k] ?? 0;
          t.emit('shift', 11, `a[${S(k - 1)}] = ${S(a[k])}: one more value moved.`, pic([k - 1]), [['a', [...a]]]);
        }
        if (a.length > 0) a.length -= 1;
        t.emit('trim', 13, v === -1 ? 'The queue was empty, so the length stays 0.' : `Drop the last slot; the queue now holds ${S(a.length)} value(s).`, pic(), [['a', [...a]]]);
      } else if (o.name === 'peek') {
        t.emit('branch', 14, 'It is a peek: read a[0] without removing it.', pic(), []);
        const v = a.length === 0 ? -1 : (a[0] ?? -1);
        out.push(v);
        t.emit('answer', 15, gave('queue', v), pic(a.length > 0 ? [0] : []), [outVar()]);
      } else if (o.name === 'size') {
        t.emit('branch', 16, 'It is a size: count the waiting values.', pic(), []);
        out.push(a.length);
        t.emit('answer', 17, `The queue holds ${S(a.length)} value(s).`, pic(), [outVar()]);
      } else {
        out.push(a.length === 0);
        t.emit('answer', 19, `isEmpty: the queue is ${a.length === 0 ? 'empty, so true' : 'not empty, so false'}.`, pic(), [outVar()]);
      }
    });
    t.emit('return', 22, `All ${S(ops.length)} answers: ${fmt(out)}.`, pic(), [['answer', out.map(show)]]);
    return out;
  },
};

export const queueUsingArray: AlgorithmDef<CapOps, Out> = {
  id: 'queue-using-array',
  title: 'Implement a queue using an array',
  source: credit(147, 'Implement Queue using Arrays', 282, 'implement-queue-using-arrays'),
  family: 'stack-queue',
  catalogueIds: ['t0147'],
  ...capQueueInput,
  optimalName: 'Circular buffer with a moving front',
  approaches: [queueArrayBrute],
  listing: `function solve({ ops, cap }) {
  const a = new Array(cap).fill(0);
  let front = 0;
  let count = 0;
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      if (count < cap) {
        a[(front + count) % cap] = x;
        count += 1;
      }
      out.push(null);
    } else if (name === 'pop') {
      out.push(count === 0 ? -1 : a[front]);
      if (count > 0) {
        front = (front + 1) % cap;
        count -= 1;
      }
    } else if (name === 'peek') {
      out.push(count === 0 ? -1 : a[front]);
    } else if (name === 'size') {
      out.push(count);
    } else {
      out.push(count === 0);
    }
  }
  return out;
}`,
  syntaxLines: [11, 18, 23, 25, 26, 28],
  notes: [
    fnNote('replays the operations on a queue kept in a fixed array used as a circle'),
    N(2, 'Creates the fixed array of cap slots, all 0 (free).', 'The queue lives inside these slots; the array never grows or shrinks.', 'new Array(cap).fill(0) makes cap slots at once.', 'A growing JS array hides the capacity; fixed slots are how real ring buffers work.', 'Ring buffers in audio, network cards and logging, where memory is fixed.'),
    N(3, 'Sets front = 0, the slot of the value that has waited longest.', 'pop and peek read from front, so it must always point at the oldest value.', 'front moves forward on every pop and wraps back to 0 at the end.', 'Keeping front at 0 forces a shift on every pop (the brute approach).', 'The read pointer of any circular buffer.'),
    N(4, 'Sets count = 0: how many values are in the queue.', 'With front and count, every other position can be computed.', 'The rear\'s next free slot is (front + count) % cap.', 'Keeping a rear index instead also works, but then full and empty look the same without a count.', 'Distinguishing a full ring buffer from an empty one.'),
    outNote(5),
    loopNote(6),
    branchNote(7, 'push', 'adds a value at the rear of the queue'),
    N(8, 'Checks that the array still has a free slot.', 'All cap slots may already hold waiting values; then the push is ignored.', 'count < cap is true while at least one slot is free.', 'Reporting overflow instead of ignoring it is another common choice.', 'Bounded queues that drop or refuse input when full.'),
    N(9, 'Writes x into the first free slot after the rear, wrapping round.', 'The new value joins the end of the line.', '(front + count) % cap counts count slots on from front, going back to 0 after the last slot.', 'Without the % the index would run off the end even though slots at the start are free.', 'Any circular index: clock arithmetic, round-robin turns.'),
    N(10, 'Adds one to count.', 'The queue now holds one more value.', 'front does not move: only the rear grows.', 'Moving a separate rear index is equivalent.', 'Keeping a running size beside a container.'),
    nullNote(12),
    branchNote(13, 'pop', 'removes the front value and returns it'),
    N(14, 'Records a[front], or -1 when count is 0.', 'pop answers with the value that has waited longest.', 'front always points at the oldest value, so one read is enough.', 'Throwing on underflow is another convention; -1 is this problem\'s.', 'Taking the oldest item from a waiting line.'),
    N(15, 'Only changes the queue if it was not empty.', 'Moving front on an empty queue would corrupt it.', 'count > 0 guards the two updates below.', 'Returning early on an empty queue is the same idea.', 'Underflow guards in any container.'),
    N(16, 'Moves front one slot forward, wrapping to 0 after the last slot.', 'The next oldest value sits in the next slot round the circle.', 'The old value is not erased; it is simply outside the queue now.', 'Shifting every value left instead costs O(n) per pop.', 'Advancing the read pointer of a ring buffer.'),
    N(17, 'Takes one off count.', 'The queue holds one value fewer.', 'Together with the front move this is all a pop changes.', 'Recomputing the count from indices is possible but error-prone.', 'Keeping a running size beside a container.'),
    branchNote(19, 'peek', 'reads the front value without removing it'),
    N(20, 'Records a[front], or -1 when count is 0.', 'peek only looks; front and count stay the same.', 'The same read as pop, without the updates after it.', 'Nothing cheaper exists: reading one slot is already O(1).', 'Looking at the next item to be served.'),
    branchNote(21, 'size', 'answers how many values are waiting'),
    sizeNote(22, 'count', 'count is kept up to date by every push and pop.'),
    emptyNote(24, 'count === 0'),
    returnNote(27),
  ],
  complexity: { time: 'O(1) per operation', space: 'O(cap)', reason: 'push writes one slot and pop moves front by one, both with % to wrap; nothing is ever shifted. The array is fixed at cap slots.' },
  run({ ops, cap }, t) {
    const a = new Array<number>(cap).fill(0);
    let front = 0;
    let count = 0;
    const out: Out = [];
    const used = () => Array.from({ length: count }, (_, k) => (front + k) % cap);
    const pic = (hot: number[] = []) => bufPic(a, used(), { front, next: (front + count) % cap }, hot);
    const outVar = (): [string, unknown] => ['out', out.map(show)];
    t.emit('init', 2, `a has ${S(cap)} fixed slot(s). Shaded slots are in the queue; the rest are free.`, pic(), [['a', [...a]]]);
    t.emit('init', 3, 'front = 0: the oldest value will sit in slot 0.', pic(), [['front', 0]]);
    t.emit('init', 4, 'count = 0: the queue starts empty. "next" marks where a push would write.', pic(), [['count', 0]]);
    t.emit('init', 5, 'out will collect one answer per operation.', pic(), [outVar()]);
    ops.forEach((o, i) => {
      t.emit('op', 6, `Operation ${S(i + 1)} of ${S(ops.length)}: ${label(o)}.`, pic(), [['name', o.name]]);
      if (o.name === 'push') {
        t.emit('branch', 7, `It is a push of ${S(o.x)}.`, pic(), [['x', o.x]]);
        const room = count < cap;
        t.emit('check', 8, room ? `count ${S(count)} < cap ${S(cap)}: there is a free slot.` : `count = cap = ${S(cap)}: the array is full, so ${S(o.x)} is ignored.`, pic(), [['count', count]]);
        if (room) {
          const at = (front + count) % cap;
          a[at] = o.x;
          t.emit('write', 9, `(${S(front)} + ${S(count)}) % ${S(cap)} = ${S(at)}: write ${S(o.x)} into slot ${S(at)}${front + count >= cap ? ', wrapping round' : ''}.`, pic([at]), [['a', [...a]]]);
          count += 1;
          t.emit('count', 10, `count is now ${S(count)}.`, pic(), [['count', count]]);
        }
        out.push(null);
        t.emit('answer', 12, 'push returns nothing, so out records null.', pic(), [outVar()]);
      } else if (o.name === 'pop') {
        t.emit('branch', 13, 'It is a pop: remove the front value and return it.', pic(), []);
        const v = count === 0 ? -1 : (a[front] ?? -1);
        out.push(v);
        t.emit('answer', 14, gave('queue', v), pic(count > 0 ? [front] : []), [outVar()]);
        t.emit('check', 15, count > 0 ? 'The queue was not empty, so front and count change.' : 'count is 0, so nothing changes.', pic(), [['count', count]]);
        if (count > 0) {
          front = (front + 1) % cap;
          t.emit('front', 16, `front moves to slot ${S(front)}; the old value stays in its slot but is no longer in the queue.`, pic(), [['front', front]]);
          count -= 1;
          t.emit('count', 17, `count is now ${S(count)}.`, pic(), [['count', count]]);
        }
      } else if (o.name === 'peek') {
        t.emit('branch', 19, 'It is a peek: read a[front] without removing it.', pic(), [['front', front]]);
        const v = count === 0 ? -1 : (a[front] ?? -1);
        out.push(v);
        t.emit('answer', 20, gave('queue', v), pic(count > 0 ? [front] : []), [outVar()]);
      } else if (o.name === 'size') {
        t.emit('branch', 21, 'It is a size: count already holds it.', pic(), []);
        out.push(count);
        t.emit('answer', 22, `count = ${S(count)} value(s) waiting.`, pic(), [outVar()]);
      } else {
        out.push(count === 0);
        t.emit('answer', 24, `isEmpty: count is ${S(count)}, so the answer is ${S(count === 0)}.`, pic(), [outVar()]);
      }
    });
    t.emit('return', 27, `All ${S(ops.length)} answers: ${fmt(out)}.`, pic(), [['answer', out.map(show)]]);
    return out;
  },
  oracle: ({ ops, cap }) => queueOracle(ops, cap),
  format: fmt,
  teaching: {
    statement: 'Build a first-in-first-out queue inside an array of fixed capacity. It must support push x (add x at the rear; ignored if the array is full), pop (remove the front value and return it), peek (return the front value), size and isEmpty. Replay a list of operations and report each answer; pop and peek on an empty queue answer -1.',
    inputFormat: '1 to 12 operations separated by commas or new lines (push x with x from 1 to 100, pop, peek, size, isEmpty), and a capacity from 1 to 8.',
    outputFormat: 'One answer per operation, comma-separated: null for push, the value (or -1) for pop and peek, a count for size, true or false for isEmpty.',
    intuition: 'A queue changes at both ends. Instead of moving the values towards the front, move the front towards the values, and when either end runs off the array, continue at slot 0: the array becomes a circle.',
    bruteForce: 'Keep the front at index 0 and slide every value left on each pop. Correct, but pop costs O(n).',
    optimal: 'Track front and count. push writes at (front + count) % cap; pop reads a[front] and advances front with % cap. Every operation is O(1).',
    edgeCases: ['A push into a full array is ignored: size stays at the capacity and the value never appears.', 'Pushes after a few pops wrap round to slot 0, which pops had freed.', 'pop and peek on an empty queue answer -1.'],
    mistakes: ['Forgetting % cap, so the rear runs past the last slot while slots at the start are free.', 'Using only front and rear indices without a count: front === rear then means both "empty" and "full".'],
    hints: ['What if the front of the queue did not have to stay at index 0?', 'After the last slot, which slot comes next if you think of the array as a ring?'],
    interview: 'Draw the ring, say how you tell full from empty (a count, or one slot kept free), and state O(1) per operation with O(cap) memory.',
  },
  examples: [
    { name: 'Full, then wrap round', raw: { ops: 'push 14, push 9, push 27, push 50, peek, pop, push 6, size, pop, pop, pop, isEmpty', cap: '3' }, why: '50 is ignored because the array is full; 6 then wraps into slot 0, freed by the first pop.' },
    { name: 'Empty queue', raw: { ops: 'pop, peek, size, isEmpty, push 77, peek', cap: '2' }, why: 'pop and peek on an empty queue answer -1 and change nothing.' },
    { name: 'Front not at 0', raw: { ops: 'push 5, push 63, pop, push 18, push 40, push 2, push 91, peek, size', cap: '4' }, why: 'After one pop the front sits at slot 1; the queue fills by wrapping, so 91 is ignored.' },
  ],
  generate: (rand) => ({ ops: genOps(rand, QUEUE_NAMES), cap: S(randInt(rand, 1, 8)) }),
};

// ───────────────────────────── 283 Stack using a queue ─────────────────────────────

/** A queue drawn front first; `extra` is a second queue drawn after it (the brute's helper). */
function queuePic(q: ReadonlyArray<number>, extra: ReadonlyArray<number> | null, hot: number[] = []): Viz {
  const marks: Record<string, number> = {};
  if (q.length > 0) {
    marks['front'] = 0;
    marks['rear'] = q.length - 1;
  }
  if (extra === null) return arrayViz(q, { marks, highlight: hot, range: q.length > 0 ? [0, q.length - 1] : null });
  if (extra.length > 0) marks['q2'] = q.length;
  return arrayViz([...q, ...extra], {
    marks,
    highlight: hot,
    range: q.length > 0 ? [0, q.length - 1] : null,
    best: extra.length > 0 ? [q.length, q.length + extra.length - 1] : null,
  });
}

const stackQueueBrute: Approach<Ops, Out> = {
  key: 'brute',
  name: 'Two queues, costly pop and top',
  idea: 'Push simply joins the queue, so the stack\'s top ends up at the rear, where a queue cannot reach it. To pop or read it, move every value but the last into a second queue, take the last, then swap the queues. pop and top both cost O(n).',
  listing: `function solve({ ops }) {
  let q = [];
  let q2 = [];
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      q.push(x);
      out.push(null);
    } else if (name === 'pop' || name === 'top') {
      if (q.length === 0) {
        out.push(-1);
        continue;
      }
      while (q.length > 1) {
        q2.push(q.shift());
      }
      const last = q.shift();
      out.push(last);
      if (name === 'top') q2.push(last);
      [q, q2] = [q2, q];
    } else if (name === 'size') {
      out.push(q.length);
    } else {
      out.push(q.length === 0);
    }
  }
  return out;
}`,
  syntaxLines: [13, 16, 23, 25, 26, 28],
  notes: [
    fnNote('replays the operations on a stack built from two queues'),
    N(2, 'Starts q, the queue that holds the stack: oldest value at the front, top at the rear.', 'Only queue moves are allowed: push at the rear, shift from the front, read the front.', 'A JS array used only with push, shift and [0] behaves as a queue.', 'Keeping the top at the front instead makes pop cheap (the optimal approach).', 'Simulating one abstract structure with another, a classic interview drill.'),
    N(3, 'Starts q2, an empty helper queue.', 'Values taken off q while digging for the top need somewhere to wait, in order.', 'q2 is empty between operations; the two names swap after every pop or top.', 'A single queue can rotate its values back into itself instead, without a helper.', 'Double buffering: fill one container while the other is read.'),
    outNote(4),
    loopNote(5),
    branchNote(6, 'push', 'puts a new value on top of the stack'),
    N(7, 'Adds x at the rear of q.', 'The newest value is the top of the stack, and here it lives at the rear.', 'q.push(x) is a plain enqueue: O(1).', 'Rotating right after the push would bring x to the front (the optimal approach).', 'Enqueueing into a waiting line.'),
    nullNote(8),
    branchNote(9, 'pop or top', 'needs the value at the rear of q'),
    N(10, 'Checks whether the stack is empty.', 'There is no top to dig for in an empty queue.', 'q.length === 0 means no values at all.', 'Letting the code below run would shift undefined out of q.', 'Underflow guards in any container.'),
    N(11, 'Records -1, the answer for an empty stack.', 'pop and top on an empty stack have nothing to return.', 'One entry, so out stays aligned with the operations.', 'Throwing an error is another convention; -1 is this problem\'s.', 'Returning a sentinel value instead of failing.'),
    N(12, 'Skips to the next operation.', 'Nothing else should happen for this pop or top.', 'continue jumps straight to the next turn of the for loop.', 'Wrapping the rest in an else works too, at one more level of nesting.', 'Early exits that keep the main path unindented.'),
    N(14, 'Repeats while more than one value is left in q.', 'The top is the last value in q; everything in front of it is in the way.', 'The loop stops when exactly that last value remains.', 'Reading q[q.length - 1] directly would break the queue-only rule.', 'Draining a queue down to its final element.'),
    N(15, 'Moves the front value of q to the rear of q2.', 'The values must be kept, in the same order, once the top is taken.', 'shift() dequeues from q and push() enqueues into q2.', 'Pushing back into q itself (a rotation) avoids a second queue.', 'Transferring work items from one queue to another.'),
    N(17, 'Takes the last value out of q: the top of the stack.', 'It is the most recently pushed value.', 'After the loop q held exactly one value, so shift() returns it.', 'Nothing cheaper is possible here: the n - 1 moves were the cost.', 'Removing the final item of a drained queue.'),
    N(18, 'Records that top value as the answer.', 'Both pop and top answer with the newest value.', 'One entry appended to out.', 'Answering after the swap would read from the wrong queue.', 'Returning the result of a dig through a queue.'),
    N(19, 'For top only, puts the value back at the rear of q2.', 'top must not remove anything, and the value belongs at the rear again.', 'q2 already holds the other values in order, so pushing it last restores the stack.', 'A pop simply skips this line, so the value is gone.', 'Peek implemented as remove-then-put-back.'),
    N(20, 'Swaps the two queues.', 'q2 now holds the stack and q is empty, so the names trade places.', 'Destructuring swaps the two references; no values are copied.', 'Copying q2 back into q value by value costs another O(n).', 'Double buffering: swap the front and back buffers.'),
    branchNote(21, 'size', 'answers how many values the stack holds'),
    sizeNote(22, 'q.length', 'Between operations every value of the stack is in q.'),
    emptyNote(24, 'q.length === 0'),
    returnNote(27),
  ],
  complexity: { time: 'O(n) per pop or top, O(1) per push', space: 'O(n)', reason: 'Each pop or top moves the n - 1 values above the bottom into the helper queue; push is a single enqueue. Both queues together hold n values.' },
  run({ ops }, t) {
    let q: number[] = [];
    let q2: number[] = [];
    const out: Out = [];
    const outVar = (): [string, unknown] => ['out', out.map(show)];
    const pic = (hot: number[] = []) => queuePic(q, q2, hot);
    t.emit('init', 2, 'q will hold the stack: front = oldest, rear = top. The first window is q.', pic(), [['q', []]]);
    t.emit('init', 3, 'q2 is the helper queue, drawn after q when it holds anything.', pic(), [['q2', []]]);
    t.emit('init', 4, 'out will collect one answer per operation.', pic(), [outVar()]);
    ops.forEach((o, i) => {
      t.emit('op', 5, `Operation ${S(i + 1)} of ${S(ops.length)}: ${label(o)}.`, pic(), [['name', o.name]]);
      if (o.name === 'push') {
        t.emit('branch', 6, `It is a push of ${S(o.x)}.`, pic(), [['x', o.x]]);
        q.push(o.x);
        t.emit('enqueue', 7, `${S(o.x)} joins the rear of q, which is the top of the stack.`, pic([q.length - 1]), [['q', [...q]]]);
        out.push(null);
        t.emit('answer', 8, 'push returns nothing, so out records null.', pic(), [outVar()]);
      } else if (o.name === 'pop' || o.name === 'top') {
        t.emit('branch', 9, `It is a ${o.name}: the top is at the rear of q.`, pic(), []);
        t.emit('check', 10, q.length === 0 ? 'q is empty: there is no top.' : `q holds ${S(q.length)} value(s), so there is a top.`, pic(), [['q', [...q]]]);
        if (q.length === 0) {
          out.push(-1);
          t.emit('answer', 11, 'The stack is empty, so the answer is -1.', pic(), [outVar()]);
          t.emit('skip', 12, 'Nothing else to do; go to the next operation.', pic(), []);
          return;
        }
        for (;;) {
          t.emit('loop', 14, q.length > 1 ? `${S(q.length)} values in q: the front one is in the way.` : 'Only the top is left in q.', pic(q.length > 1 ? [0] : []), [['q', [...q]]]);
          if (q.length <= 1) break;
          const v = q.shift() ?? 0;
          q2.push(v);
          t.emit('move', 15, `Move ${S(v)} from the front of q to the rear of q2.`, pic([q.length + q2.length - 1]), [['q', [...q]], ['q2', [...q2]]]);
        }
        const last = q.shift() ?? 0;
        t.emit('take', 17, `Take ${S(last)}, the last value in q: it is the top.`, pic(), [['last', last]]);
        out.push(last);
        t.emit('answer', 18, `The answer is ${S(last)}.`, pic(), [outVar()]);
        if (o.name === 'top') q2.push(last);
        t.emit('back', 19, o.name === 'top' ? `top must not remove it, so ${S(last)} goes back at the rear of q2.` : `pop removes it, so ${S(last)} is not put back.`, pic(), [['q2', [...q2]]]);
        [q, q2] = [q2, q];
        t.emit('swap', 20, 'Swap the queues: q holds the stack again and q2 is empty.', pic(), [['q', [...q]], ['q2', [...q2]]]);
      } else if (o.name === 'size') {
        t.emit('branch', 21, 'It is a size: every value is in q.', pic(), []);
        out.push(q.length);
        t.emit('answer', 22, `q holds ${S(q.length)} value(s).`, pic(), [outVar()]);
      } else {
        out.push(q.length === 0);
        t.emit('answer', 24, `isEmpty: q is ${q.length === 0 ? 'empty, so true' : 'not empty, so false'}.`, pic(), [outVar()]);
      }
    });
    t.emit('return', 27, `All ${S(ops.length)} answers: ${fmt(out)}.`, pic(), [['answer', out.map(show)]]);
    return out;
  },
};

export const stackUsingQueue: AlgorithmDef<Ops, Out> = {
  id: 'stack-using-queue',
  title: 'Implement a stack using a queue',
  source: credit(155, 'Implement Stack using Queue', 283, 'implement-stack-using-queue'),
  family: 'stack-queue',
  catalogueIds: ['t0155'],
  ...stackInput,
  optimalName: 'One queue, rotate after each push',
  approaches: [stackQueueBrute],
  listing: `function solve({ ops }) {
  const q = [];
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      q.push(x);
      for (let k = 1; k < q.length; k++) {
        q.push(q.shift());
      }
      out.push(null);
    } else if (name === 'pop') {
      out.push(q.length === 0 ? -1 : q.shift());
    } else if (name === 'top') {
      out.push(q.length === 0 ? -1 : q[0]);
    } else if (name === 'size') {
      out.push(q.length);
    } else {
      out.push(q.length === 0);
    }
  }
  return out;
}`,
  syntaxLines: [9, 17, 19, 20, 22],
  notes: [
    fnNote('replays the operations on a stack built from a single queue'),
    N(2, 'Starts q, the one queue, kept so that its front is always the top of the stack.', 'A queue can only read and remove at its front, so the top must live there.', 'A JS array used only with push, shift and [0] behaves as a queue.', 'Leaving the top at the rear forces every pop to dig for it (the brute approach).', 'Simulating one abstract structure with another, a classic interview drill.'),
    outNote(3),
    loopNote(4),
    branchNote(5, 'push', 'puts a new value on top of the stack'),
    N(6, 'Adds x at the rear of q.', 'A queue can only take new values at the rear.', 'q.push(x) is a plain enqueue.', 'Nothing else is allowed: there is no way to insert at the front of a queue.', 'Enqueueing into a waiting line.'),
    N(7, 'Repeats once for every value that was already in q.', 'Those older values are in front of x and must go behind it.', 'k runs from 1 to q.length - 1: that many rotations.', 'Doing the work at pop time instead is the two-queue brute approach.', 'Rotating a circular list by a fixed count.'),
    N(8, 'Moves the front value of q to its rear.', 'After all the rotations x is at the front and the rest keep their order behind it.', 'shift() dequeues and push() enqueues the same value again.', 'A second queue is not needed: the queue rotates into itself.', 'Round-robin scheduling: the served item goes to the back.'),
    nullNote(10),
    branchNote(11, 'pop', 'removes the top value and returns it'),
    N(12, 'Records the front of q, removing it, or -1 when q is empty.', 'The front is the top, so a single dequeue is the whole pop.', 'q.shift() removes and returns the front value; the check comes first.', 'Throwing on underflow is another convention; -1 is this problem\'s.', 'Taking the next item from a queue.'),
    branchNote(13, 'top', 'reads the top value without removing it'),
    N(14, 'Records q[0], the front, or -1 when q is empty.', 'The front is the top; reading it changes nothing.', 'q[0] is the queue\'s front, the one value a queue lets you look at.', 'Nothing cheaper exists: one read.', 'Peeking at the next item to be served.'),
    branchNote(15, 'size', 'answers how many values the stack holds'),
    sizeNote(16, 'q.length', 'Every value of the stack is in the one queue.'),
    emptyNote(18, 'q.length === 0'),
    returnNote(21),
  ],
  complexity: { time: 'O(n) per push, O(1) per pop and top', space: 'O(n)', reason: 'Each push rotates the n values already in the queue once; pop, top, size and isEmpty touch only the front or the length. One queue of n values.' },
  run({ ops }, t) {
    const q: number[] = [];
    const out: Out = [];
    const outVar = (): [string, unknown] => ['out', out.map(show)];
    const pic = (hot: number[] = []) => queuePic(q, null, hot);
    t.emit('init', 2, 'q will hold the stack with its top at the front.', pic(), [['q', []]]);
    t.emit('init', 3, 'out will collect one answer per operation.', pic(), [outVar()]);
    ops.forEach((o, i) => {
      t.emit('op', 4, `Operation ${S(i + 1)} of ${S(ops.length)}: ${label(o)}.`, pic(), [['name', o.name]]);
      if (o.name === 'push') {
        t.emit('branch', 5, `It is a push of ${S(o.x)}.`, pic(), [['x', o.x]]);
        q.push(o.x);
        t.emit('enqueue', 6, `${S(o.x)} joins the rear of q.`, pic([q.length - 1]), [['q', [...q]]]);
        for (let k = 1; ; k++) {
          t.emit('loop', 7, k < q.length ? `Rotation ${S(k)} of ${S(q.length - 1)}: an older value is in front of ${S(o.x)}.` : `${S(o.x)} is at the front now: it is the top.`, pic([0]), [['k', k]]);
          if (k >= q.length) break;
          const v = q.shift() ?? 0;
          q.push(v);
          t.emit('rotate', 8, `Move ${S(v)} from the front to the rear.`, pic([q.length - 1]), [['q', [...q]]]);
        }
        out.push(null);
        t.emit('answer', 10, 'push returns nothing, so out records null.', pic(), [outVar()]);
      } else if (o.name === 'pop') {
        t.emit('branch', 11, 'It is a pop: the top is the front of q.', pic(q.length > 0 ? [0] : []), []);
        const v = q.length === 0 ? -1 : (q.shift() ?? -1);
        out.push(v);
        t.emit('answer', 12, v === -1 ? 'q is empty, so the answer is -1 and nothing changes.' : `Dequeue ${S(v)}: the answer is ${S(v)}.`, pic(), [['q', [...q]], outVar()]);
      } else if (o.name === 'top') {
        t.emit('branch', 13, 'It is a top: read the front of q.', pic(q.length > 0 ? [0] : []), []);
        const v = q.length === 0 ? -1 : (q[0] ?? -1);
        out.push(v);
        t.emit('answer', 14, gave('stack', v), pic(q.length > 0 ? [0] : []), [outVar()]);
      } else if (o.name === 'size') {
        t.emit('branch', 15, 'It is a size: every value is in q.', pic(), []);
        out.push(q.length);
        t.emit('answer', 16, `q holds ${S(q.length)} value(s).`, pic(), [outVar()]);
      } else {
        out.push(q.length === 0);
        t.emit('answer', 18, `isEmpty: q is ${q.length === 0 ? 'empty, so true' : 'not empty, so false'}.`, pic(), [outVar()]);
      }
    });
    t.emit('return', 21, `All ${S(ops.length)} answers: ${fmt(out)}.`, pic(), [['answer', out.map(show)]]);
    return out;
  },
  oracle: stackOracle,
  format: fmt,
  teaching: {
    statement: 'Build a last-in-first-out stack using only queue moves: add at the rear, remove from the front, look at the front, read the size. Support push x, pop, top, size and isEmpty, replay a list of operations and report each answer; pop and top on an empty stack answer -1.',
    inputFormat: '1 to 12 operations separated by commas or new lines: push x (x from 1 to 100), pop, top, size, isEmpty.',
    outputFormat: 'One answer per operation, comma-separated: null for push, the value (or -1) for pop and top, a count for size, true or false for isEmpty.',
    intuition: 'A queue serves its oldest value; a stack serves its newest. Either pay when pushing, by rotating the new value round to the front, or pay when popping, by digging through to the rear. One of the two operations must cost O(n).',
    bruteForce: 'Two queues, push is a plain enqueue, and pop and top move n - 1 values into the helper queue to reach the newest one: O(n) for both pop and top.',
    optimal: 'One queue. After each push, rotate the older values behind the new one so the front is always the top: push is O(n), pop and top are O(1), and no helper queue is needed.',
    edgeCases: ['pop and top on an empty stack answer -1.', 'Pushing onto an empty queue needs no rotation at all.'],
    mistakes: ['Rotating q.length times instead of q.length - 1, which carries the new value to the rear again.', 'Reading q[q.length - 1] for top: that works on a JS array but breaks the rule that only the front of a queue may be read.'],
    hints: ['Where in a queue can you read a value without disturbing anything?', 'After pushing x, how many values are in front of it, and how do you move them behind it?'],
    interview: 'State which operation you make expensive and why (push-heavy or pop-heavy workloads), and mention that one queue suffices if it rotates into itself.',
  },
  examples: [
    { name: 'Newest first', raw: { ops: 'push 12, push 7, push 33, top, pop, pop, size, push 50, top, isEmpty' }, why: 'Values come back newest first even though a queue serves oldest first.' },
    { name: 'Empty stack', raw: { ops: 'pop, top, isEmpty, push 9, pop, isEmpty' }, why: 'pop and top on an empty stack answer -1; a push into an empty queue needs no rotation.' },
    { name: 'Four deep', raw: { ops: 'push 4, push 66, push 15, push 81, pop, top, size' }, why: 'Each push rotates more values; each pop in the two-queue version moves more values.' },
  ],
  generate: (rand) => ({ ops: genOps(rand, STACK_NAMES) }),
};

// ───────────────────────────── 284 Queue using stacks ─────────────────────────────

/** Two stacks side by side, each drawn bottom first: the first window is `a`, the second `b`. */
function twoStacksPic(a: ReadonlyArray<number>, b: ReadonlyArray<number>, nameA: string, nameB: string, hot: number[] = []): Viz {
  const marks: Record<string, number> = {};
  if (a.length > 0) marks[`${nameA} top`] = a.length - 1;
  if (b.length > 0) marks[`${nameB} top`] = a.length + b.length - 1;
  return arrayViz([...a, ...b], {
    marks,
    highlight: hot,
    range: a.length > 0 ? [0, a.length - 1] : null,
    best: b.length > 0 ? [a.length, a.length + b.length - 1] : null,
  });
}

const queueStackBrute: Approach<Ops, Out> = {
  key: 'brute',
  name: 'Two stacks, costly push',
  idea: 'Keep the queue in one stack with the front on top. To push, pour the whole stack into a helper, put the new value at the bottom, and pour everything back. pop and peek are then O(1), but every push moves all n values twice: O(n).',
  listing: `function solve({ ops }) {
  const s = [];
  const help = [];
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      while (s.length > 0) {
        help.push(s.pop());
      }
      s.push(x);
      while (help.length > 0) {
        s.push(help.pop());
      }
      out.push(null);
    } else if (name === 'pop') {
      out.push(s.length === 0 ? -1 : s.pop());
    } else if (name === 'peek') {
      out.push(s.length === 0 ? -1 : s[s.length - 1]);
    } else if (name === 'size') {
      out.push(s.length);
    } else {
      out.push(s.length === 0);
    }
  }
  return out;
}`,
  syntaxLines: [9, 13, 21, 23, 24, 26],
  notes: [
    fnNote('replays the operations on a queue kept in one stack, with a helper stack for pushes'),
    N(2, 'Starts s, the stack that holds the queue with its front (oldest value) on top.', 'A stack can only reach its top, and the queue\'s front is what pop needs.', 'A JS array used only with push, pop and [length - 1] behaves as a stack.', 'Letting values pile up in arrival order and reversing lazily is the optimal approach.', 'Simulating one abstract structure with another, a classic interview drill.'),
    N(3, 'Starts help, an empty helper stack.', 'The new value must go to the bottom of s, which a stack cannot reach directly.', 'help is empty between operations; it only holds values during a push.', 'Reversing only when needed avoids moving everything on each push.', 'Temporary storage while rearranging a stack.'),
    outNote(4),
    loopNote(5),
    branchNote(6, 'push', 'adds a value at the rear of the queue'),
    N(7, 'Repeats while s still has values.', 'Every value must be lifted off so the new one can reach the bottom.', 'The loop ends when s is empty.', 'This pouring is exactly the O(n) the optimal approach avoids.', 'Emptying a stack into another, which reverses its order.'),
    N(8, 'Moves the top of s onto help.', 'Lifted values are kept, in reverse order, until x is in place.', 'pop() from one stack, push() onto the other.', 'Nothing simpler with stack moves only.', 'Transferring between two stacks (towers, undo/redo).'),
    N(10, 'Puts x on the now empty s: it is at the bottom.', 'The newest value must be served last, so it belongs under everything else.', 's.push(x) on an empty stack.', 'Pushing onto the top would make it served first, like a stack.', 'Inserting at the bottom of a stack.'),
    N(11, 'Repeats while help still has values.', 'All the lifted values must go back on top of x.', 'The loop ends when help is empty again.', 'Leaving them in help would split the queue across two stacks.', 'Restoring a stack after working beneath it.'),
    N(12, 'Moves the top of help back onto s.', 'Pouring twice reverses twice, so the old order is restored above x.', 'pop() from help, push() onto s.', 'Nothing simpler with stack moves only.', 'Transferring between two stacks (towers, undo/redo).'),
    nullNote(14),
    branchNote(15, 'pop', 'removes the front value and returns it'),
    N(16, 'Pops the top of s, the front of the queue, or records -1 when s is empty.', 'The oldest value is on top, so a single pop serves it.', 's.pop() removes and returns the top; the check comes first.', 'Throwing on underflow is another convention; -1 is this problem\'s.', 'Taking the oldest item from a waiting line.'),
    branchNote(17, 'peek', 'reads the front value without removing it'),
    N(18, 'Records the top of s, or -1 when s is empty.', 'The front of the queue is the top of s; reading it changes nothing.', 's[s.length - 1] is the stack\'s top.', 'Nothing cheaper exists: one read.', 'Looking at the next item to be served.'),
    branchNote(19, 'size', 'answers how many values are waiting'),
    sizeNote(20, 's.length', 'Between operations every value is in s; help is empty.'),
    emptyNote(22, 's.length === 0'),
    returnNote(25),
  ],
  complexity: { time: 'O(n) per push, O(1) for the others', space: 'O(n)', reason: 'Each push pours all n values into help and back again (2n moves); pop, peek, size and isEmpty touch only the top or the length.' },
  run({ ops }, t) {
    const s: number[] = [];
    const help: number[] = [];
    const out: Out = [];
    const outVar = (): [string, unknown] => ['out', out.map(show)];
    const pic = (hot: number[] = []) => twoStacksPic(s, help, 's', 'help', hot);
    t.emit('init', 2, 's will hold the queue, front on top. The first window is s, bottom first.', pic(), [['s', []]]);
    t.emit('init', 3, 'help is the helper stack, drawn after s when it holds anything.', pic(), [['help', []]]);
    t.emit('init', 4, 'out will collect one answer per operation.', pic(), [outVar()]);
    ops.forEach((o, i) => {
      t.emit('op', 5, `Operation ${S(i + 1)} of ${S(ops.length)}: ${label(o)}.`, pic(), [['name', o.name]]);
      if (o.name === 'push') {
        t.emit('branch', 6, `It is a push of ${S(o.x)}: it must end up at the bottom of s.`, pic(), [['x', o.x]]);
        for (;;) {
          t.emit('loop', 7, s.length > 0 ? `s still holds ${S(s.length)} value(s); lift the top one.` : 's is empty: the bottom is free.', pic(), [['s', [...s]]]);
          if (s.length === 0) break;
          const v = s.pop() ?? 0;
          help.push(v);
          t.emit('move', 8, `Move ${S(v)} from s onto help.`, pic([s.length + help.length - 1]), [['help', [...help]]]);
        }
        s.push(o.x);
        t.emit('push', 10, `${S(o.x)} goes onto the empty s, at the bottom.`, pic([0]), [['s', [...s]]]);
        for (;;) {
          t.emit('loop', 11, help.length > 0 ? `help still holds ${S(help.length)} value(s); move the top one back.` : 'help is empty: s holds the whole queue again.', pic(), [['help', [...help]]]);
          if (help.length === 0) break;
          const v = help.pop() ?? 0;
          s.push(v);
          t.emit('move', 12, `Move ${S(v)} from help back onto s.`, pic([s.length - 1]), [['s', [...s]]]);
        }
        out.push(null);
        t.emit('answer', 14, 'push returns nothing, so out records null.', pic(), [outVar()]);
      } else if (o.name === 'pop') {
        t.emit('branch', 15, 'It is a pop: the front is the top of s.', pic(s.length > 0 ? [s.length - 1] : []), []);
        const v = s.length === 0 ? -1 : (s.pop() ?? -1);
        out.push(v);
        t.emit('answer', 16, v === -1 ? 's is empty, so the answer is -1 and nothing changes.' : `Pop ${S(v)} off s: the answer is ${S(v)}.`, pic(), [['s', [...s]], outVar()]);
      } else if (o.name === 'peek') {
        t.emit('branch', 17, 'It is a peek: read the top of s.', pic(s.length > 0 ? [s.length - 1] : []), []);
        const v = s.length === 0 ? -1 : (s[s.length - 1] ?? -1);
        out.push(v);
        t.emit('answer', 18, gave('queue', v), pic(s.length > 0 ? [s.length - 1] : []), [outVar()]);
      } else if (o.name === 'size') {
        t.emit('branch', 19, 'It is a size: every value is in s.', pic(), []);
        out.push(s.length);
        t.emit('answer', 20, `s holds ${S(s.length)} value(s).`, pic(), [outVar()]);
      } else {
        out.push(s.length === 0);
        t.emit('answer', 22, `isEmpty: s is ${s.length === 0 ? 'empty, so true' : 'not empty, so false'}.`, pic(), [outVar()]);
      }
    });
    t.emit('return', 25, `All ${S(ops.length)} answers: ${fmt(out)}.`, pic(), [['answer', out.map(show)]]);
    return out;
  },
};

export const queueUsingStack: AlgorithmDef<Ops, Out> = {
  id: 'queue-using-stack',
  title: 'Implement a queue using stacks',
  source: credit(68, 'Implement Queue using Stack', 284, 'implement-queue-using-stack'),
  family: 'stack-queue',
  catalogueIds: ['t0068'],
  ...queueInput,
  optimalName: 'In and out stacks, refill only when out is empty',
  approaches: [queueStackBrute],
  listing: `function solve({ ops }) {
  const inS = [];
  const outS = [];
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      inS.push(x);
      out.push(null);
    } else if (name === 'pop' || name === 'peek') {
      if (outS.length === 0) {
        while (inS.length > 0) {
          outS.push(inS.pop());
        }
      }
      if (outS.length === 0) {
        out.push(-1);
      } else {
        out.push(name === 'pop' ? outS.pop() : outS[outS.length - 1]);
      }
    } else if (name === 'size') {
      out.push(inS.length + outS.length);
    } else {
      out.push(inS.length + outS.length === 0);
    }
  }
  return out;
}`,
  syntaxLines: [13, 14, 17, 19, 22, 24, 25, 27],
  notes: [
    fnNote('replays the operations on a queue built from an in stack and an out stack'),
    N(2, 'Starts inS, where every pushed value lands, newest on top.', 'Pushing never has to move anything: new values simply pile up.', 'A JS array used only with push, pop and [length - 1] behaves as a stack.', 'Keeping one ordered stack makes every push O(n) (the brute approach).', 'Write buffers that collect input until someone reads it.'),
    N(3, 'Starts outS, from which values are served, oldest on top.', 'Pouring inS into outS reverses it, so the oldest value comes out on top.', 'outS is only refilled when it has run empty.', 'Refilling on every pop would undo the saving.', 'Read buffers that are refilled in batches.'),
    outNote(4),
    loopNote(5),
    branchNote(6, 'push', 'adds a value at the rear of the queue'),
    N(7, 'Pushes x onto inS.', 'inS holds the rear part of the queue, newest on top.', 'One stack push: O(1), nothing else moves.', 'Pouring both stacks around x on every push is the O(n) brute approach.', 'Appending to a write buffer.'),
    nullNote(8),
    branchNote(9, 'pop or peek', 'needs the front value of the queue'),
    N(10, 'Checks whether outS has run empty.', 'While outS holds values its top is the front; only an empty outS needs refilling.', 'outS.length === 0 means every value is in inS (or there are none).', 'Refilling even when outS has values would break the order.', 'Lazy refills: do the work only when the reader runs dry.'),
    N(11, 'Repeats while inS has values.', 'All of them must move, so the oldest ends up on top of outS.', 'The loop ends when inS is empty.', 'Moving only some of them would leave the oldest one buried.', 'Emptying a stack into another, which reverses its order.'),
    N(12, 'Moves the top of inS onto outS.', 'Each move reverses one step of the order; after all of them the oldest is on top.', 'pop() from inS, push() onto outS.', 'Nothing simpler with stack moves only.', 'Transferring between two stacks.'),
    N(15, 'Checks whether outS is still empty after the refill.', 'Then both stacks are empty: the queue has no front.', 'outS.length === 0 after pouring means inS was empty too.', 'Checking inS + outS before the refill is the same test.', 'Underflow guards in any container.'),
    N(16, 'Records -1, the answer for an empty queue.', 'pop and peek on an empty queue have nothing to return.', 'One entry, so out stays aligned with the operations.', 'Throwing an error is another convention; -1 is this problem\'s.', 'Returning a sentinel value instead of failing.'),
    N(18, 'Records the top of outS, popping it for pop and only reading it for peek.', 'The top of outS is the oldest value still waiting: the front.', 'A conditional expression picks pop() or a read of the last slot.', 'Two separate branches for pop and peek would repeat the refill code.', 'Serving from a read buffer.'),
    branchNote(20, 'size', 'answers how many values are waiting'),
    sizeNote(21, 'inS.length + outS.length', 'Every waiting value is in exactly one of the two stacks.'),
    emptyNote(23, 'inS.length + outS.length === 0'),
    returnNote(26),
  ],
  complexity: { time: 'O(1) amortised per operation (one pop can cost O(n))', space: 'O(n)', reason: 'A refill moves every value in inS, but each value is moved from inS to outS at most once in its life, so n operations do at most n moves in total.' },
  run({ ops }, t) {
    const inS: number[] = [];
    const outS: number[] = [];
    const out: Out = [];
    const outVar = (): [string, unknown] => ['out', out.map(show)];
    const pic = (hot: number[] = []) => twoStacksPic(outS, inS, 'out', 'in', hot);
    t.emit('init', 2, 'inS takes every push. It is the second window, bottom first.', pic(), [['inS', []]]);
    t.emit('init', 3, 'outS serves pops; its top is the front. It is the first window, bottom first.', pic(), [['outS', []]]);
    t.emit('init', 4, 'out will collect one answer per operation.', pic(), [outVar()]);
    ops.forEach((o, i) => {
      t.emit('op', 5, `Operation ${S(i + 1)} of ${S(ops.length)}: ${label(o)}.`, pic(), [['name', o.name]]);
      if (o.name === 'push') {
        t.emit('branch', 6, `It is a push of ${S(o.x)}.`, pic(), [['x', o.x]]);
        inS.push(o.x);
        t.emit('push', 7, `${S(o.x)} goes on top of inS; nothing else moves.`, pic([outS.length + inS.length - 1]), [['inS', [...inS]]]);
        out.push(null);
        t.emit('answer', 8, 'push returns nothing, so out records null.', pic(), [outVar()]);
      } else {
        if (o.name === 'pop' || o.name === 'peek') {
          t.emit('branch', 9, `It is a ${o.name}: the front is the top of outS.`, pic(), []);
          const dry = outS.length === 0;
          t.emit('check', 10, dry ? 'outS is empty, so refill it from inS.' : `outS still holds ${S(outS.length)} value(s): no refill needed.`, pic(), [['outS', [...outS]]]);
          if (dry) {
            for (;;) {
              t.emit('loop', 11, inS.length > 0 ? `inS still holds ${S(inS.length)} value(s); move its top.` : 'inS is empty: the refill is done.', pic(), [['inS', [...inS]]]);
              if (inS.length === 0) break;
              const v = inS.pop() ?? 0;
              outS.push(v);
              t.emit('move', 12, `Move ${S(v)} from inS onto outS.`, pic([outS.length - 1]), [['outS', [...outS]]]);
            }
          }
          const none = outS.length === 0;
          t.emit('check', 15, none ? 'Both stacks are empty: the queue has no front.' : `The front is ${S(outS[outS.length - 1])}, on top of outS.`, pic(none ? [] : [outS.length - 1]), []);
          if (none) {
            out.push(-1);
            t.emit('answer', 16, 'The queue is empty, so the answer is -1.', pic(), [outVar()]);
          } else {
            const v = o.name === 'pop' ? (outS.pop() ?? -1) : (outS[outS.length - 1] ?? -1);
            out.push(v);
            t.emit('answer', 18, o.name === 'pop' ? `Pop ${S(v)} off outS: the answer is ${S(v)}.` : `Read ${S(v)} on top of outS without removing it.`, pic(), [['outS', [...outS]], outVar()]);
          }
        } else if (o.name === 'size') {
          t.emit('branch', 20, 'It is a size: add up both stacks.', pic(), []);
          out.push(inS.length + outS.length);
          t.emit('answer', 21, `${S(inS.length)} + ${S(outS.length)} = ${S(inS.length + outS.length)} value(s) waiting.`, pic(), [outVar()]);
        } else {
          out.push(inS.length + outS.length === 0);
          t.emit('answer', 23, `isEmpty: ${S(inS.length + outS.length)} value(s) waiting, so the answer is ${S(inS.length + outS.length === 0)}.`, pic(), [outVar()]);
        }
      }
    });
    t.emit('return', 26, `All ${S(ops.length)} answers: ${fmt(out)}.`, pic(), [['answer', out.map(show)]]);
    return out;
  },
  oracle: ({ ops }) => queueOracle(ops, Infinity),
  format: fmt,
  teaching: {
    statement: 'Build a first-in-first-out queue using only stack moves: push on top, pop from the top, look at the top, read the size. Support push x, pop, peek, size and isEmpty, replay a list of operations and report each answer; pop and peek on an empty queue answer -1.',
    inputFormat: '1 to 12 operations separated by commas or new lines: push x (x from 1 to 100), pop, peek, size, isEmpty.',
    outputFormat: 'One answer per operation, comma-separated: null for push, the value (or -1) for pop and peek, a count for size, true or false for isEmpty.',
    intuition: 'Pouring one stack into another reverses it, and a reversed stack has its oldest value on top. Pour only when the serving stack is empty, and every value is poured at most once.',
    bruteForce: 'Keep one stack with the front on top; each push pours everything into a helper, drops the new value at the bottom and pours back. pop and peek are O(1), push is O(n).',
    optimal: 'Push onto an in stack; serve pop and peek from an out stack, refilling it from the in stack only when it is empty. O(1) amortised per operation.',
    edgeCases: ['pop and peek on an empty queue answer -1, even after a refill attempt.', 'Pushes that arrive while outS still holds values wait in inS and are not poured until outS runs dry.'],
    mistakes: ['Refilling outS on every pop even when it still has values, which puts newer values above older ones.', 'Answering size with only one stack\'s length.'],
    hints: ['What happens to the order of values when you pour one stack into another?', 'Do you need to pour every time, or only when the serving stack is empty?'],
    interview: 'Explain amortised O(1): each value is pushed onto inS once, moved once, and popped from outS once, so n operations cost O(n) in total even though one pop may be slow.',
  },
  examples: [
    { name: 'Refill once, serve many', raw: { ops: 'push 3, push 70, push 26, peek, pop, push 8, pop, pop, size, pop' }, why: 'The first peek pours all three values; 8 waits in inS until outS is empty again.' },
    { name: 'Empty queue', raw: { ops: 'peek, pop, isEmpty, push 19, isEmpty, size' }, why: 'peek and pop on an empty queue answer -1 even after trying to refill.' },
    { name: 'Interleaved', raw: { ops: 'push 55, push 2, pop, push 90, push 61, peek, pop, pop, isEmpty' }, why: 'Values arrive between pops, yet they still come out oldest first.' },
  ],
  generate: (rand) => ({ ops: genOps(rand, QUEUE_NAMES) }),
};

// ───────────────────────────── 285 Stack using a linked list ─────────────────────────────

/** Drops nodes nothing can reach any more (popped ones), so the picture shows only the list. */
function purge(w: World): void {
  const live = new Set<number>();
  for (let id = w.head; id !== null && !live.has(id); id = w.nextOf(id)) live.add(id);
  for (let k = w.nodes.length - 1; k >= 0; k--) if (!live.has(w.nodes[k]?.id ?? -1)) w.nodes.splice(k, 1);
}

/** The values from head to tail. */
const listVals = (w: World): number[] => w.values();

const stackListBrute: Approach<Ops, Out> = {
  key: 'brute',
  name: 'Top at the tail, walk there every time',
  idea: 'Append new values at the tail of the list and treat the tail as the top. A singly linked list only knows its head, so every operation first walks the whole list to find the last node (and the one before it, for pop): O(n) each time.',
  listing: `function solve({ ops }) {
  let head = null;
  const out = [];
  for (const { name, x } of ops) {
    let prev = null;
    let last = head;
    let n = head === null ? 0 : 1;
    while (last !== null && last.next !== null) {
      prev = last;
      last = last.next;
      n += 1;
    }
    if (name === 'push') {
      const node = { val: x, next: null };
      if (last === null) head = node;
      else last.next = node;
      out.push(null);
    } else if (name === 'pop') {
      out.push(last === null ? -1 : last.val);
      if (prev !== null) prev.next = null;
      else head = null;
    } else if (name === 'top') {
      out.push(last === null ? -1 : last.val);
    } else if (name === 'size') {
      out.push(n);
    } else {
      out.push(head === null);
    }
  }
  return out;
}`,
  syntaxLines: [12, 26, 28, 29, 31],
  notes: [
    fnNote('replays the operations on a stack whose top is the tail of a linked list'),
    N(2, 'Starts with an empty list: head is null.', 'The bottom of the stack will be the head; the top will be the tail.', 'Each node is an object { val, next }; next is null at the tail.', 'Making the head the top removes all the walking (the optimal approach).', 'Building a list by appending at the end, as a log grows.'),
    outNote(3),
    loopNote(4),
    N(5, 'Starts prev at null: the node before the last one.', 'pop must cut the last node off, which means changing the node before it.', 'prev trails one step behind last during the walk.', 'A doubly linked list would store this link in every node.', 'The trailing-pointer pattern for deleting from a singly linked list.'),
    N(6, 'Starts last at the head.', 'The walk below moves it forward until it is the final node.', 'last is null only when the list is empty.', 'Keeping a tail pointer would make this walk unnecessary for push and top.', 'Walking a list from its head.'),
    N(7, 'Starts the count at 1 if there is a head, else 0.', 'size has no stored count here, so the walk counts the nodes.', 'Each step of the walk below adds one.', 'Keeping a running size counter avoids recounting.', 'Counting nodes while walking.'),
    N(8, 'Walks while last exists and is not the final node.', 'Only the final node is the top of this stack.', 'The test stops on the node whose next is null.', 'This O(n) walk on every operation is the cost of putting the top at the tail.', 'Finding the tail of a singly linked list.'),
    N(9, 'Moves prev up to last before last moves on.', 'When the walk stops, prev must be the node just before the final one.', 'A plain assignment; prev stays one step behind.', 'Nothing simpler: a singly linked list cannot step backwards.', 'The trailing-pointer pattern.'),
    N(10, 'Moves last to the next node.', 'Each step gets one node closer to the tail.', 'last = last.next follows one link.', 'Nothing simpler for a singly linked list.', 'Walking a list node by node.'),
    N(11, 'Counts the node just reached.', 'n must equal the number of nodes by the end of the walk.', 'One more node seen, one more added.', 'A stored size would make this unnecessary.', 'Counting nodes while walking.'),
    branchNote(13, 'push', 'puts a new value on top of the stack'),
    N(14, 'Creates the new node, pointing at nothing.', 'It will be the new tail, and a tail\'s next is null.', 'An object literal { val: x, next: null }.', 'Making it the new head instead would need no walk at all.', 'Allocating a list node.'),
    N(15, 'If the list is empty, the new node becomes the head.', 'There is no last node to hang it from.', 'last === null only when head was null.', 'A dummy head node would remove this special case.', 'The empty-list special case of an append.'),
    N(16, 'Otherwise hangs the new node after the last one.', 'The new value is now the tail, the top of this stack.', 'last.next = node links it in.', 'Nothing simpler once the tail is known.', 'Appending to a singly linked list.'),
    nullNote(17),
    branchNote(18, 'pop', 'removes the top value and returns it'),
    N(19, 'Records the last node\'s value, or -1 when the list is empty.', 'The tail is the top of this stack.', 'last.val is read before anything is unlinked.', 'Throwing on underflow is another convention; -1 is this problem\'s.', 'Reading the tail of a list.'),
    N(20, 'If there is a node before the last, cuts the last one off.', 'Setting prev.next to null makes prev the new tail.', 'The removed node is no longer reachable and is freed by the garbage collector.', 'Without prev the only way is to walk the list again.', 'Deleting the tail of a singly linked list.'),
    N(21, 'Otherwise the list had one node (or none), so it becomes empty.', 'Removing the only node leaves nothing; head must become null.', 'prev is null exactly when last is the head or the list is empty.', 'A dummy head node would remove this special case.', 'The single-node special case of a deletion.'),
    branchNote(22, 'top', 'reads the top value without removing it'),
    N(23, 'Records the last node\'s value, or -1 when the list is empty.', 'top only looks; no link changes.', 'The walk already found the tail, so it is a single read.', 'A tail pointer would make this O(1) without the walk.', 'Peeking at the tail of a list.'),
    branchNote(24, 'size', 'answers how many values the stack holds'),
    N(25, 'Answers size with n, counted during the walk.', 'The walk visited every node exactly once.', 'n was started at 0 or 1 and incremented per step.', 'A running counter updated by push and pop is O(1).', 'Counting a list by walking it.'),
    emptyNote(27, 'head === null'),
    returnNote(30),
  ],
  complexity: { time: 'O(n) per operation', space: 'O(n)', reason: 'Every operation first walks from the head to the tail (n - 1 steps) because the top lives at the tail; there is one node per value.' },
  run({ ops }, t) {
    const w = new World();
    let nextId = 1;
    const out: Out = [];
    const outVar = (): [string, unknown] => ['out', out.map(show)];
    t.emit('init', 2, 'head = null: the list, and so the stack, is empty.', w.viz(), [['head', null]]);
    t.emit('init', 3, 'out will collect one answer per operation.', w.viz(), [outVar()]);
    ops.forEach((o, i) => {
      purge(w);
      t.emit('op', 4, `Operation ${S(i + 1)} of ${S(ops.length)}: ${label(o)}.`, w.viz(), [['name', o.name]]);
      let prev: number | null = null;
      let last: number | null = w.head;
      let n = w.head === null ? 0 : 1;
      t.emit('walk', 5, 'prev starts at null, before any node.', w.viz({ prev, last }), [['prev', null]]);
      t.emit('walk', 6, `last starts at the head: ${w.label(last)}.`, w.viz({ prev, last }), [['last', w.label(last)]]);
      t.emit('walk', 7, `n starts at ${S(n)}.`, w.viz({ prev, last }), [['n', n]]);
      for (;;) {
        const more = last !== null && w.nextOf(last) !== null;
        t.emit('loop', 8, last === null ? 'The list is empty: no walk needed.' : more ? `${w.label(last)} is not the tail yet; keep walking.` : `${w.label(last)} is the tail: the top of the stack.`, w.viz({ prev, last }), [['last', w.label(last)]]);
        if (!more) break;
        prev = last;
        t.emit('walk', 9, `prev = ${w.label(prev)}.`, w.viz({ prev, last }), [['prev', w.label(prev)]]);
        last = w.nextOf(last);
        t.emit('walk', 10, `last moves on to ${w.label(last)}.`, w.viz({ prev, last }), [['last', w.label(last)]]);
        n += 1;
        t.emit('count', 11, `n = ${S(n)} node(s) counted so far.`, w.viz({ prev, last }), [['n', n]]);
      }
      if (o.name === 'push') {
        t.emit('branch', 13, `It is a push of ${S(o.x)}: it goes after the tail.`, w.viz({ last }), [['x', o.x]]);
        const id = nextId++;
        w.add(id, o.x, null);
        t.emit('node', 14, `Create node ${S(o.x)} (#${S(id)}) with next = null.`, w.viz({ last, node: id }), [['node', w.label(id)]]);
        if (last === null) {
          w.head = id;
          t.emit('link', 15, `The list was empty, so node ${S(o.x)} becomes the head.`, w.viz({ node: id }), [['head', w.label(id)]]);
        } else {
          t.emit('link', 15, 'The list is not empty, so hang the node after the tail instead.', w.viz({ last, node: id }), []);
          const tail = w.get(last);
          if (tail !== undefined) tail.next = id;
          t.emit('link', 16, `${w.label(last)}.next = node ${S(o.x)}: it is the new top.`, w.viz({ last, node: id }), [['last.next', w.label(id)]]);
        }
        out.push(null);
        t.emit('answer', 17, 'push returns nothing, so out records null.', w.viz(), [outVar()]);
      } else if (o.name === 'pop') {
        t.emit('branch', 18, 'It is a pop: remove the tail and return its value.', w.viz({ prev, last }), []);
        const v = last === null ? -1 : w.val(last);
        out.push(v);
        t.emit('answer', 19, gave('stack', v), w.viz({ prev, last }), [outVar()]);
        if (prev !== null) {
          const p = w.get(prev);
          if (p !== undefined) p.next = null;
          t.emit('unlink', 20, `${w.label(prev)}.next = null: it is the new tail, and the old tail is cut off.`, w.viz({ prev, last }), [['prev.next', null]]);
        } else {
          t.emit('unlink', 20, 'There is no node before the tail, so the other branch runs.', w.viz({ prev, last }), []);
          w.head = null;
          t.emit('unlink', 21, v === -1 ? 'The list was already empty; head stays null.' : 'That was the only node: head = null, the stack is empty.', w.viz({ last }), [['head', null]]);
        }
      } else if (o.name === 'top') {
        t.emit('branch', 22, 'It is a top: read the tail\'s value.', w.viz({ last }), []);
        const v = last === null ? -1 : w.val(last);
        out.push(v);
        t.emit('answer', 23, gave('stack', v), w.viz({ last }), [outVar()]);
      } else if (o.name === 'size') {
        t.emit('branch', 24, 'It is a size: the walk counted the nodes.', w.viz(), []);
        out.push(n);
        t.emit('answer', 25, `n = ${S(n)} node(s).`, w.viz(), [outVar()]);
      } else {
        out.push(w.head === null);
        t.emit('answer', 27, `isEmpty: head is ${w.head === null ? 'null, so true' : 'a node, so false'}.`, w.viz(), [outVar()]);
      }
    });
    purge(w);
    t.emit('return', 30, `All ${S(ops.length)} answers: ${fmt(out)}.`, w.viz(), [['answer', out.map(show)], ['list', listVals(w)]]);
    return out;
  },
};

export const stackUsingList: AlgorithmDef<Ops, Out> = {
  id: 'stack-using-list',
  title: 'Implement a stack using a linked list',
  source: credit(919, 'Implement stack using Linkedlist', 285, 'implement-stack-using-linkedlist'),
  family: 'stack-queue',
  catalogueIds: ['t0919'],
  ...stackInput,
  optimalName: 'Top at the head, with a size counter',
  approaches: [stackListBrute],
  listing: `function solve({ ops }) {
  let head = null;
  let size = 0;
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      head = { val: x, next: head };
      size += 1;
      out.push(null);
    } else if (name === 'pop') {
      out.push(head === null ? -1 : head.val);
      if (head !== null) {
        head = head.next;
        size -= 1;
      }
    } else if (name === 'top') {
      out.push(head === null ? -1 : head.val);
    } else if (name === 'size') {
      out.push(size);
    } else {
      out.push(head === null);
    }
  }
  return out;
}`,
  syntaxLines: [15, 20, 22, 23, 25],
  notes: [
    fnNote('replays the operations on a stack whose top is the head of a linked list'),
    N(2, 'Starts with an empty list: head is null.', 'The head will always be the top of the stack, the only node a stack needs to reach.', 'Each node is an object { val, next }; next points one step towards the bottom.', 'Putting the top at the tail forces a walk on every operation (the brute approach).', 'Call stacks, undo histories and any LIFO list built from nodes.'),
    N(3, 'Starts size at 0.', 'Counting nodes by walking would cost O(n); a counter costs nothing.', 'push adds one, a successful pop takes one off.', 'Walking the list for size is correct but slow.', 'Keeping a running size beside a container.'),
    outNote(4),
    loopNote(5),
    branchNote(6, 'push', 'puts a new value on top of the stack'),
    N(7, 'Creates a node for x that points at the old head, and makes it the head.', 'The new value goes in front of everything else: it is the new top.', 'The right side is built first, using the old head, then head is replaced.', 'Appending at the tail needs a walk or a tail pointer, and pop would need the node before it.', 'Prepending to a singly linked list, the O(1) insertion.'),
    N(8, 'Adds one to size.', 'The stack holds one more value.', 'A plain increment.', 'Recounting the nodes would cost a full walk.', 'Keeping a running size beside a container.'),
    nullNote(9),
    branchNote(10, 'pop', 'removes the top value and returns it'),
    N(11, 'Records the head\'s value, or -1 when the list is empty.', 'The head is the top of the stack.', 'head.val is read before head moves.', 'Throwing on underflow is another convention; -1 is this problem\'s.', 'Reading the first node of a list.'),
    N(12, 'Only changes the list if it was not empty.', 'Moving head on an empty list would read null.next and crash.', 'head !== null guards the two updates below.', 'Returning early on an empty stack is the same idea.', 'Underflow guards in any container.'),
    N(13, 'Moves head to the next node, dropping the old top.', 'The node below the old top is now the top.', 'Nothing points at the old node any more, so the garbage collector frees it.', 'In C the old node would be freed by hand here.', 'Deleting the first node of a singly linked list.'),
    N(14, 'Takes one off size.', 'The stack holds one value fewer.', 'A plain decrement, only after a real removal.', 'Recounting the nodes would cost a full walk.', 'Keeping a running size beside a container.'),
    branchNote(16, 'top', 'reads the top value without removing it'),
    N(17, 'Records the head\'s value, or -1 when the list is empty.', 'top only looks; head stays where it is.', 'The same read as pop, without moving head.', 'Nothing cheaper exists: one read.', 'Peeking at the first node of a list.'),
    branchNote(18, 'size', 'answers how many values the stack holds'),
    sizeNote(19, 'size', 'size is kept up to date by every push and pop.'),
    emptyNote(21, 'head === null'),
    returnNote(24),
  ],
  complexity: { time: 'O(1) per operation', space: 'O(n)', reason: 'push, pop and top only touch the head node, and size is a stored counter; there is one node per value on the stack.' },
  run({ ops }, t) {
    const w = new World();
    let nextId = 1;
    let size = 0;
    const out: Out = [];
    const outVar = (): [string, unknown] => ['out', out.map(show)];
    const top = (): Record<string, number | null> => ({ top: w.head });
    t.emit('init', 2, 'head = null: the list, and so the stack, is empty.', w.viz(), [['head', null]]);
    t.emit('init', 3, 'size = 0: no values yet.', w.viz(), [['size', 0]]);
    t.emit('init', 4, 'out will collect one answer per operation.', w.viz(), [outVar()]);
    ops.forEach((o, i) => {
      purge(w);
      t.emit('op', 5, `Operation ${S(i + 1)} of ${S(ops.length)}: ${label(o)}.`, w.viz(top()), [['name', o.name]]);
      if (o.name === 'push') {
        t.emit('branch', 6, `It is a push of ${S(o.x)}.`, w.viz(top()), [['x', o.x]]);
        const id = nextId++;
        w.add(id, o.x, w.head);
        w.head = id;
        t.emit('node', 7, `New node ${S(o.x)} (#${S(id)}) points at the old head and becomes the head: the new top.`, w.viz(top()), [['head', w.label(id)]]);
        size += 1;
        t.emit('count', 8, `size is now ${S(size)}.`, w.viz(top()), [['size', size]]);
        out.push(null);
        t.emit('answer', 9, 'push returns nothing, so out records null.', w.viz(top()), [outVar()]);
      } else if (o.name === 'pop') {
        t.emit('branch', 10, 'It is a pop: remove the head and return its value.', w.viz(top()), []);
        const v = w.head === null ? -1 : w.val(w.head);
        out.push(v);
        t.emit('answer', 11, gave('stack', v), w.viz(top()), [outVar()]);
        t.emit('check', 12, w.head === null ? 'head is null, so nothing changes.' : 'The list has a head, so it can be removed.', w.viz(top()), [['head', w.label(w.head)]]);
        if (w.head !== null) {
          const old = w.head;
          w.head = w.nextOf(old);
          t.emit('unlink', 13, `head moves to ${w.label(w.head)}; node ${S(v)} is no longer in the list.`, w.viz({ ...top(), old }), [['head', w.label(w.head)]]);
          size -= 1;
          t.emit('count', 14, `size is now ${S(size)}.`, w.viz(top()), [['size', size]]);
        }
      } else if (o.name === 'top') {
        t.emit('branch', 16, 'It is a top: read the head\'s value.', w.viz(top()), []);
        const v = w.head === null ? -1 : w.val(w.head);
        out.push(v);
        t.emit('answer', 17, gave('stack', v), w.viz(top()), [outVar()]);
      } else if (o.name === 'size') {
        t.emit('branch', 18, 'It is a size: read the counter.', w.viz(top()), []);
        out.push(size);
        t.emit('answer', 19, `size = ${S(size)} node(s).`, w.viz(top()), [outVar()]);
      } else {
        out.push(w.head === null);
        t.emit('answer', 21, `isEmpty: head is ${w.head === null ? 'null, so true' : 'a node, so false'}.`, w.viz(top()), [outVar()]);
      }
    });
    purge(w);
    t.emit('return', 24, `All ${S(ops.length)} answers: ${fmt(out)}.`, w.viz(top()), [['answer', out.map(show)], ['list', listVals(w)]]);
    return out;
  },
  oracle: stackOracle,
  format: fmt,
  teaching: {
    statement: 'Build a stack out of singly linked list nodes, each holding a value and a link to the next node. Support push x, pop, top, size and isEmpty, replay a list of operations and report each answer; pop and top on an empty stack answer -1.',
    inputFormat: '1 to 12 operations separated by commas or new lines: push x (x from 1 to 100), pop, top, size, isEmpty.',
    outputFormat: 'One answer per operation, comma-separated: null for push, the value (or -1) for pop and top, a count for size, true or false for isEmpty.',
    intuition: 'A singly linked list is cheap to change only at its head: adding or removing there touches one link. A stack only changes at one end, so make that end the head.',
    bruteForce: 'Append at the tail and treat it as the top: every operation must walk the list to find the tail (and the node before it), O(n) each.',
    optimal: 'Make the head the top: push links a new node in front, pop moves head one step, and a counter answers size. O(1) per operation, with no fixed capacity.',
    edgeCases: ['pop and top on an empty stack answer -1; head stays null.', 'Popping the last node sets head back to null, so isEmpty is true again.'],
    mistakes: ['Writing head = { val: x, next: null }, which loses every node below the new one.', 'Reading head.val before checking that head is not null.'],
    hints: ['At which end of a singly linked list can you add and remove a node in O(1)?', 'How can size be O(1) without walking the list?'],
    interview: 'Compare with the array stack: no capacity and no resizing, but one extra link per value and poorer memory locality.',
  },
  examples: [
    { name: 'Push, read, pop', raw: { ops: 'push 17, push 42, push 5, top, pop, size, pop, top' }, why: 'The newest node is always the head; each pop moves the head one step down.' },
    { name: 'Empty stack', raw: { ops: 'top, pop, isEmpty, push 88, pop, isEmpty, size' }, why: 'pop and top on an empty list answer -1; popping the only node empties the list again.' },
    { name: 'Mixed', raw: { ops: 'push 61, push 3, pop, push 29, push 74, size, top, isEmpty' }, why: 'Pushes after a pop link onto whatever node is the head at that moment.' },
  ],
  generate: (rand) => ({ ops: genOps(rand, STACK_NAMES) }),
};

// ───────────────────────────── 286 Queue using a linked list ─────────────────────────────

const queueListBrute: Approach<Ops, Out> = {
  key: 'brute',
  name: 'Head only, walk to the tail on every push',
  idea: 'Serve from the head, which is O(1), but keep no pointer to the tail: every push walks the whole list to find the last node, and size walks it again to count. push and size cost O(n).',
  listing: `function solve({ ops }) {
  let head = null;
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      const node = { val: x, next: null };
      if (head === null) {
        head = node;
      } else {
        let cur = head;
        while (cur.next !== null) {
          cur = cur.next;
        }
        cur.next = node;
      }
      out.push(null);
    } else if (name === 'pop') {
      out.push(head === null ? -1 : head.val);
      if (head !== null) head = head.next;
    } else if (name === 'peek') {
      out.push(head === null ? -1 : head.val);
    } else if (name === 'size') {
      let n = 0;
      for (let cur = head; cur !== null; cur = cur.next) n += 1;
      out.push(n);
    } else {
      out.push(head === null);
    }
  }
  return out;
}`,
  syntaxLines: [9, 13, 15, 26, 28, 29, 31],
  notes: [
    fnNote('replays the operations on a queue kept in a linked list with only a head pointer'),
    N(2, 'Starts with an empty list: head is null.', 'The head will be the front of the queue, where values are served.', 'Each node is an object { val, next }; the tail\'s next is null.', 'Also keeping a tail pointer makes push O(1) (the optimal approach).', 'Simple singly linked lists that only remember their first node.'),
    outNote(3),
    loopNote(4),
    branchNote(5, 'push', 'adds a value at the rear of the queue'),
    N(6, 'Creates the new node, pointing at nothing.', 'It will be the new tail, and a tail\'s next is null.', 'An object literal { val: x, next: null }.', 'Nothing simpler: every value needs its own node.', 'Allocating a list node.'),
    N(7, 'Checks whether the list is empty.', 'An empty list has no last node to hang the new one from.', 'head === null means no nodes at all.', 'A dummy head node would remove this special case.', 'The empty-list special case of an append.'),
    N(8, 'Makes the new node the head.', 'It is the only value, so it is both the front and the rear.', 'A plain assignment of the reference.', 'Nothing simpler for the first node.', 'Starting a list from nothing.'),
    N(10, 'Starts a walk at the head to find the tail.', 'Without a tail pointer the only way to the end is through every node.', 'cur is a temporary pointer; head itself must not move.', 'Remembering the tail between pushes avoids this walk entirely.', 'Walking a list from its head.'),
    N(11, 'Keeps walking while cur is not the last node.', 'The new node must hang off the very last node.', 'The test stops on the node whose next is null.', 'This O(n) walk on every push is the cost of not keeping a tail.', 'Finding the tail of a singly linked list.'),
    N(12, 'Moves cur to the next node.', 'Each step gets one node closer to the tail.', 'cur = cur.next follows one link.', 'Nothing simpler for a singly linked list.', 'Walking a list node by node.'),
    N(14, 'Hangs the new node after the tail.', 'The new value joins the rear of the queue.', 'cur.next = node links it in; node.next is already null.', 'Nothing simpler once the tail is known.', 'Appending to a singly linked list.'),
    nullNote(16),
    branchNote(17, 'pop', 'removes the front value and returns it'),
    N(18, 'Records the head\'s value, or -1 when the list is empty.', 'The head is the front: the value that has waited longest.', 'head.val is read before head moves.', 'Throwing on underflow is another convention; -1 is this problem\'s.', 'Taking the oldest item from a waiting line.'),
    N(19, 'Moves head to the next node if there is one.', 'The old front has been served and leaves the queue.', 'The old node is no longer reachable and is freed by the garbage collector.', 'Nothing simpler: removing the head is already O(1).', 'Deleting the first node of a singly linked list.'),
    branchNote(20, 'peek', 'reads the front value without removing it'),
    N(21, 'Records the head\'s value, or -1 when the list is empty.', 'peek only looks; head stays where it is.', 'The same read as pop, without moving head.', 'Nothing cheaper exists: one read.', 'Looking at the next item to be served.'),
    branchNote(22, 'size', 'answers how many values are waiting'),
    N(23, 'Starts a count n at 0.', 'There is no stored count, so the nodes are counted now.', 'A local variable used only by this branch.', 'A running counter updated by push and pop is O(1).', 'Counting a list by walking it.'),
    N(24, 'Walks every node from the head, adding one per node.', 'Every node is one waiting value.', 'cur starts at head and follows next until it reaches null.', 'Walking the whole list for each size is O(n); a counter is O(1).', 'Measuring the length of a linked list.'),
    N(25, 'Answers size with n.', 'The walk visited every node exactly once.', 'n is appended to out.', 'A stored size would give the same number without the walk.', 'Counting a list by walking it.'),
    emptyNote(27, 'head === null'),
    returnNote(30),
  ],
  complexity: { time: 'O(n) per push and size, O(1) for the others', space: 'O(n)', reason: 'Each push walks from the head to the tail before linking, and size walks the whole list; pop and peek touch only the head.' },
  run({ ops }, t) {
    const w = new World();
    let nextId = 1;
    const out: Out = [];
    const outVar = (): [string, unknown] => ['out', out.map(show)];
    const fr = (): Record<string, number | null> => ({ front: w.head });
    t.emit('init', 2, 'head = null: the list, and so the queue, is empty.', w.viz(), [['head', null]]);
    t.emit('init', 3, 'out will collect one answer per operation.', w.viz(), [outVar()]);
    ops.forEach((o, i) => {
      purge(w);
      t.emit('op', 4, `Operation ${S(i + 1)} of ${S(ops.length)}: ${label(o)}.`, w.viz(fr()), [['name', o.name]]);
      if (o.name === 'push') {
        t.emit('branch', 5, `It is a push of ${S(o.x)}: it goes after the tail.`, w.viz(fr()), [['x', o.x]]);
        const id = nextId++;
        w.add(id, o.x, null);
        t.emit('node', 6, `Create node ${S(o.x)} (#${S(id)}) with next = null.`, w.viz({ ...fr(), node: id }), [['node', w.label(id)]]);
        t.emit('check', 7, w.head === null ? 'The list is empty.' : 'The list has nodes, so walk to the tail.', w.viz({ ...fr(), node: id }), [['head', w.label(w.head)]]);
        if (w.head === null) {
          w.head = id;
          t.emit('link', 8, `Node ${S(o.x)} becomes the head: it is the front and the rear.`, w.viz(fr()), [['head', w.label(id)]]);
        } else {
          let cur = w.head;
          t.emit('walk', 10, `cur starts at the head, ${w.label(cur)}.`, w.viz({ ...fr(), cur, node: id }), [['cur', w.label(cur)]]);
          for (;;) {
            const nx = w.nextOf(cur);
            t.emit('loop', 11, nx !== null ? `${w.label(cur)} is not the tail; keep walking.` : `${w.label(cur)} is the tail.`, w.viz({ ...fr(), cur, node: id }), [['cur', w.label(cur)]]);
            if (nx === null) break;
            cur = nx;
            t.emit('walk', 12, `cur moves on to ${w.label(cur)}.`, w.viz({ ...fr(), cur, node: id }), [['cur', w.label(cur)]]);
          }
          const c = w.get(cur);
          if (c !== undefined) c.next = id;
          t.emit('link', 14, `${w.label(cur)}.next = node ${S(o.x)}: it joins the rear.`, w.viz({ ...fr(), cur, node: id }), [['cur.next', w.label(id)]]);
        }
        out.push(null);
        t.emit('answer', 16, 'push returns nothing, so out records null.', w.viz(fr()), [outVar()]);
      } else if (o.name === 'pop') {
        t.emit('branch', 17, 'It is a pop: remove the head and return its value.', w.viz(fr()), []);
        const v = w.head === null ? -1 : w.val(w.head);
        out.push(v);
        t.emit('answer', 18, gave('queue', v), w.viz(fr()), [outVar()]);
        const old = w.head;
        if (old !== null) w.head = w.nextOf(old);
        t.emit('unlink', 19, old === null ? 'head is null, so nothing changes.' : `head moves to ${w.label(w.head)}; node ${S(v)} has left the queue.`, w.viz({ ...fr(), old }), [['head', w.label(w.head)]]);
      } else if (o.name === 'peek') {
        t.emit('branch', 20, 'It is a peek: read the head\'s value.', w.viz(fr()), []);
        const v = w.head === null ? -1 : w.val(w.head);
        out.push(v);
        t.emit('answer', 21, gave('queue', v), w.viz(fr()), [outVar()]);
      } else if (o.name === 'size') {
        t.emit('branch', 22, 'It is a size: no count is stored, so count the nodes.', w.viz(fr()), []);
        let n = 0;
        t.emit('count', 23, 'n starts at 0.', w.viz(fr()), [['n', 0]]);
        for (let cur = w.head; cur !== null; cur = w.nextOf(cur)) {
          n += 1;
          t.emit('count', 24, `Count ${w.label(cur)}: n = ${S(n)}.`, w.viz({ ...fr(), cur }), [['n', n]]);
        }
        out.push(n);
        t.emit('answer', 25, `The list has ${S(n)} node(s).`, w.viz(fr()), [outVar()]);
      } else {
        out.push(w.head === null);
        t.emit('answer', 27, `isEmpty: head is ${w.head === null ? 'null, so true' : 'a node, so false'}.`, w.viz(fr()), [outVar()]);
      }
    });
    purge(w);
    t.emit('return', 30, `All ${S(ops.length)} answers: ${fmt(out)}.`, w.viz(fr()), [['answer', out.map(show)], ['list', listVals(w)]]);
    return out;
  },
};

export const queueUsingList: AlgorithmDef<Ops, Out> = {
  id: 'queue-using-list',
  title: 'Implement a queue using a linked list',
  source: credit(894, 'Implement queue using Linkedlist', 286, 'implement-queue-using-linkedlist'),
  family: 'stack-queue',
  catalogueIds: ['t0894'],
  ...queueInput,
  optimalName: 'Head and tail pointers, with a size counter',
  approaches: [queueListBrute],
  listing: `function solve({ ops }) {
  let head = null;
  let tail = null;
  let size = 0;
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      const node = { val: x, next: null };
      if (tail === null) head = node;
      else tail.next = node;
      tail = node;
      size += 1;
      out.push(null);
    } else if (name === 'pop') {
      out.push(head === null ? -1 : head.val);
      if (head !== null) {
        head = head.next;
        size -= 1;
      }
      if (head === null) tail = null;
    } else if (name === 'peek') {
      out.push(head === null ? -1 : head.val);
    } else if (name === 'size') {
      out.push(size);
    } else {
      out.push(head === null);
    }
  }
  return out;
}`,
  syntaxLines: [19, 25, 27, 28, 30],
  notes: [
    fnNote('replays the operations on a queue kept in a linked list with head and tail pointers'),
    N(2, 'Starts head at null: the front of the queue, where values are served.', 'Removing at the head of a singly linked list is O(1).', 'Each node is an object { val, next }; next points towards the rear.', 'Serving from the tail would need the node before it, which a singly linked list cannot reach.', 'Job queues and message buffers built from nodes.'),
    N(3, 'Starts tail at null: the rear of the queue, where values join.', 'Remembering the last node means a push never has to walk the list.', 'tail is null exactly when the list is empty.', 'Without it every push walks from the head (the brute approach).', 'Keeping an end pointer for O(1) appends.'),
    N(4, 'Starts size at 0.', 'Counting nodes by walking would cost O(n); a counter costs nothing.', 'push adds one, a successful pop takes one off.', 'Walking the list for size is correct but slow.', 'Keeping a running size beside a container.'),
    outNote(5),
    loopNote(6),
    branchNote(7, 'push', 'adds a value at the rear of the queue'),
    N(8, 'Creates the new node, pointing at nothing.', 'It will be the new tail, and a tail\'s next is null.', 'An object literal { val: x, next: null }.', 'Nothing simpler: every value needs its own node.', 'Allocating a list node.'),
    N(9, 'If the queue is empty, the new node also becomes the head.', 'With no nodes it is both the front and the rear.', 'tail === null only when the list is empty.', 'A dummy head node would remove this special case.', 'The empty-list special case of an append.'),
    N(10, 'Otherwise hangs the new node after the current tail.', 'The new value joins the rear of the line.', 'tail.next = node links it in, with no walk.', 'Walking from the head to find the tail is the O(n) brute approach.', 'Appending to a list in O(1) with a tail pointer.'),
    N(11, 'Moves tail to the new node.', 'It is now the last node, where the next push must attach.', 'A plain assignment of the reference.', 'Forgetting this line makes the next push overwrite the link.', 'Keeping an end pointer up to date.'),
    N(12, 'Adds one to size.', 'The queue holds one more value.', 'A plain increment.', 'Recounting the nodes would cost a full walk.', 'Keeping a running size beside a container.'),
    nullNote(13),
    branchNote(14, 'pop', 'removes the front value and returns it'),
    N(15, 'Records the head\'s value, or -1 when the list is empty.', 'The head is the front: the value that has waited longest.', 'head.val is read before head moves.', 'Throwing on underflow is another convention; -1 is this problem\'s.', 'Taking the oldest item from a waiting line.'),
    N(16, 'Only changes the list if it was not empty.', 'Moving head on an empty list would read null.next and crash.', 'head !== null guards the two updates below.', 'Returning early on an empty queue is the same idea.', 'Underflow guards in any container.'),
    N(17, 'Moves head to the next node, dropping the old front.', 'The node behind the old front is now first in line.', 'Nothing points at the old node any more, so the garbage collector frees it.', 'In C the old node would be freed by hand here.', 'Deleting the first node of a singly linked list.'),
    N(18, 'Takes one off size.', 'The queue holds one value fewer.', 'A plain decrement, only after a real removal.', 'Recounting the nodes would cost a full walk.', 'Keeping a running size beside a container.'),
    N(20, 'If the queue is now empty, clears tail too.', 'Otherwise tail would still point at the removed node, and the next push would link onto it.', 'head === null after a pop means the last node just left.', 'Checking size === 0 is the same test.', 'Keeping two end pointers consistent.'),
    branchNote(21, 'peek', 'reads the front value without removing it'),
    N(22, 'Records the head\'s value, or -1 when the list is empty.', 'peek only looks; head and tail stay where they are.', 'The same read as pop, without moving head.', 'Nothing cheaper exists: one read.', 'Looking at the next item to be served.'),
    branchNote(23, 'size', 'answers how many values are waiting'),
    sizeNote(24, 'size', 'size is kept up to date by every push and pop.'),
    emptyNote(26, 'head === null'),
    returnNote(29),
  ],
  complexity: { time: 'O(1) per operation', space: 'O(n)', reason: 'push links after the remembered tail, pop moves the head, and size is a stored counter; there is one node per waiting value.' },
  run({ ops }, t) {
    const w = new World();
    let nextId = 1;
    let tail: number | null = null;
    let size = 0;
    const out: Out = [];
    const outVar = (): [string, unknown] => ['out', out.map(show)];
    const ends = (): Record<string, number | null> => ({ front: w.head, tail });
    t.emit('init', 2, 'head = null: there is no front yet.', w.viz(), [['head', null]]);
    t.emit('init', 3, 'tail = null: there is no rear yet.', w.viz(), [['tail', null]]);
    t.emit('init', 4, 'size = 0: the queue starts empty.', w.viz(), [['size', 0]]);
    t.emit('init', 5, 'out will collect one answer per operation.', w.viz(), [outVar()]);
    ops.forEach((o, i) => {
      purge(w);
      t.emit('op', 6, `Operation ${S(i + 1)} of ${S(ops.length)}: ${label(o)}.`, w.viz(ends()), [['name', o.name]]);
      if (o.name === 'push') {
        t.emit('branch', 7, `It is a push of ${S(o.x)}: it joins at the tail.`, w.viz(ends()), [['x', o.x]]);
        const id = nextId++;
        w.add(id, o.x, null);
        t.emit('node', 8, `Create node ${S(o.x)} (#${S(id)}) with next = null.`, w.viz({ ...ends(), node: id }), [['node', w.label(id)]]);
        if (tail === null) {
          w.head = id;
          t.emit('link', 9, `The queue was empty, so node ${S(o.x)} becomes the head as well.`, w.viz({ ...ends(), node: id }), [['head', w.label(id)]]);
        } else {
          t.emit('link', 9, 'The queue is not empty, so the head stays; link after the tail instead.', w.viz({ ...ends(), node: id }), []);
          const tl = w.get(tail);
          if (tl !== undefined) tl.next = id;
          t.emit('link', 10, `${w.label(tail)}.next = node ${S(o.x)}: no walk needed.`, w.viz({ ...ends(), node: id }), [['tail.next', w.label(id)]]);
        }
        tail = id;
        t.emit('tail', 11, `tail moves to node ${S(o.x)}, the new rear.`, w.viz(ends()), [['tail', w.label(tail)]]);
        size += 1;
        t.emit('count', 12, `size is now ${S(size)}.`, w.viz(ends()), [['size', size]]);
        out.push(null);
        t.emit('answer', 13, 'push returns nothing, so out records null.', w.viz(ends()), [outVar()]);
      } else if (o.name === 'pop') {
        t.emit('branch', 14, 'It is a pop: remove the head and return its value.', w.viz(ends()), []);
        const v = w.head === null ? -1 : w.val(w.head);
        out.push(v);
        t.emit('answer', 15, gave('queue', v), w.viz(ends()), [outVar()]);
        t.emit('check', 16, w.head === null ? 'head is null, so nothing is removed.' : 'The list has a head, so it can be removed.', w.viz(ends()), [['head', w.label(w.head)]]);
        if (w.head !== null) {
          const old = w.head;
          w.head = w.nextOf(old);
          t.emit('unlink', 17, `head moves to ${w.label(w.head)}; node ${S(v)} has left the queue.`, w.viz({ ...ends(), old }), [['head', w.label(w.head)]]);
          size -= 1;
          t.emit('count', 18, `size is now ${S(size)}.`, w.viz(ends()), [['size', size]]);
        }
        const emptied = w.head === null;
        if (emptied) tail = null;
        t.emit('tail', 20, emptied ? 'head is null, so tail is cleared too: the queue is empty.' : 'head is still a node, so tail stays where it is.', w.viz(ends()), [['tail', w.label(tail)]]);
      } else if (o.name === 'peek') {
        t.emit('branch', 21, 'It is a peek: read the head\'s value.', w.viz(ends()), []);
        const v = w.head === null ? -1 : w.val(w.head);
        out.push(v);
        t.emit('answer', 22, gave('queue', v), w.viz(ends()), [outVar()]);
      } else if (o.name === 'size') {
        t.emit('branch', 23, 'It is a size: read the counter.', w.viz(ends()), []);
        out.push(size);
        t.emit('answer', 24, `size = ${S(size)} node(s).`, w.viz(ends()), [outVar()]);
      } else {
        out.push(w.head === null);
        t.emit('answer', 26, `isEmpty: head is ${w.head === null ? 'null, so true' : 'a node, so false'}.`, w.viz(ends()), [outVar()]);
      }
    });
    purge(w);
    t.emit('return', 29, `All ${S(ops.length)} answers: ${fmt(out)}.`, w.viz(ends()), [['answer', out.map(show)], ['list', listVals(w)]]);
    return out;
  },
  oracle: ({ ops }) => queueOracle(ops, Infinity),
  format: fmt,
  teaching: {
    statement: 'Build a first-in-first-out queue out of singly linked list nodes. Support push x (join at the rear), pop (remove and return the front), peek (return the front), size and isEmpty, replay a list of operations and report each answer; pop and peek on an empty queue answer -1.',
    inputFormat: '1 to 12 operations separated by commas or new lines: push x (x from 1 to 100), pop, peek, size, isEmpty.',
    outputFormat: 'One answer per operation, comma-separated: null for push, the value (or -1) for pop and peek, a count for size, true or false for isEmpty.',
    intuition: 'A queue changes at both ends. In a singly linked list, removing is cheap at the head and adding is cheap at the tail if you remember where the tail is. So serve from the head and join at a remembered tail.',
    bruteForce: 'Keep only the head: pop and peek are O(1), but every push walks to the tail and every size walks the whole list, O(n) each.',
    optimal: 'Keep head, tail and a size counter. push links after tail and moves tail; pop moves head and clears tail when the queue empties. O(1) per operation.',
    edgeCases: ['Popping the last value must reset tail to null, or the next push links onto a removed node.', 'pop and peek on an empty queue answer -1.'],
    mistakes: ['Forgetting to update tail after linking a new node, so the next push overwrites the link.', 'Serving from the tail: removing the last node of a singly linked list needs the node before it, which costs a walk.'],
    hints: ['At which end of a singly linked list is removal cheap? At which end is adding cheap?', 'What extra pointer would save the walk on every push?'],
    interview: 'Point out the tail-reset when the queue empties; it is the bug interviewers look for. State O(1) per operation and no capacity limit.',
  },
  examples: [
    { name: 'Oldest first', raw: { ops: 'push 23, push 6, push 48, peek, pop, push 15, pop, size, peek' }, why: 'Values leave in the order they arrived; new pushes link straight after the tail.' },
    { name: 'Empty and refill', raw: { ops: 'pop, peek, isEmpty, push 36, pop, push 12, peek, size' }, why: 'Popping the only node clears both head and tail; the next push starts the list again.' },
    { name: 'Drain completely', raw: { ops: 'push 90, push 1, push 57, push 64, pop, pop, pop, pop, isEmpty' }, why: 'Four pushes walk further each time in the head-only version; four pops empty the queue.' },
  ],
  generate: (rand) => ({ ops: genOps(rand, QUEUE_NAMES) }),
};
