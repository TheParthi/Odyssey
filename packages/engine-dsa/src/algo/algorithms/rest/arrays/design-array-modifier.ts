import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Kind = 'begin' | 'end' | 'at';
type Op = [Kind, number, number];

interface In {
  readonly nums: number[];
  readonly ops: Op[];
}

const MAX_START = 6;
const MAX_OPS = 6;
const INT = /^\d+$/;

const header = solveNote(
  'builds one ArrayModifier from nums, runs every insert in order and returns the array after each insert',
  'nums (the starting values) and ops (a list of [kind, value, position] triples)',
  'solve stands in for the judge: it creates the object once and calls one method per operation line.',
  'Design questions, where a class wraps a list and the judge checks the list after each method call.',
);

function parseOps(raw: string | undefined, start: number): Parsed<Op[]> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation: "begin v", "end v" or "at v pos", one per line.');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const out: Op[] = [];
  let size = start;
  for (const [i, line] of lines.entries()) {
    const t = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const kind = (t[0] ?? '').toLowerCase();
    const at = `Operation ${S(i + 1)} ("${line}")`;
    if (kind !== 'begin' && kind !== 'end' && kind !== 'at') return err('ops', `${at} must start with begin, end or at.`);
    const want = kind === 'at' ? 3 : 2;
    if (t.length !== want) return err('ops', `${at} needs ${kind === 'at' ? 'a value and a position' : 'exactly one value'}.`);
    const vs = t[1] ?? '';
    if (!INT.test(vs) || Number(vs) < 1 || Number(vs) > 99) return err('ops', `${at}: the value must be a whole number from 1 to 99.`);
    let pos = 0;
    if (kind === 'at') {
      const ps = t[2] ?? '';
      if (!INT.test(ps) || Number(ps) < 1 || Number(ps) > size + 1) return err('ops', `${at}: the position must be from 1 to ${S(size + 1)} (the array has ${S(size)} values then).`);
      pos = Number(ps);
    }
    out.push([kind as Kind, Number(vs), pos]);
    size++;
  }
  return { ok: true, input: out };
}

/** The array being worked on at this step, with the copy index k and the target slot marked. */
function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const box = v['box'];
  const boxArr = box !== null && typeof box === 'object' && Array.isArray((box as { arr?: unknown }).arr) ? ((box as { arr: number[] }).arr) : null;
  const out = Array.isArray(v['out']) ? (v['out'] as number[][]) : [];
  const values = Array.isArray(v['next']) ? (v['next'] as number[]) : Array.isArray(v['this.arr']) ? (v['this.arr'] as number[]) : boxArr ?? out[out.length - 1] ?? input.nums;
  const marks: Record<string, number> = {};
  if (typeof v['k'] === 'number' && v['k'] >= 0 && v['k'] < values.length) marks['k'] = v['k'];
  if (typeof v['pos'] === 'number' && v['pos'] >= 1 && v['pos'] <= values.length) marks['pos'] = v['pos'] - 1;
  return arrayViz(values, { marks, highlight: Object.values(marks) });
}

const sharedNotes = [
  header,
  N(2, 'Creates the ArrayModifier object, box, from the starting numbers.', 'Every later operation is a method call on this one object.', 'new runs the constructor, which keeps its own copy of nums.', 'Calling plain functions on a bare array would hide the class the problem asks for.', 'The first call of any design problem: build the object.'),
  N(3, 'Starts an empty list, out, for the array after each insert.', 'The answer is one snapshot of the array per operation.', 'Each pass of the loop pushes one copy onto it.', 'Printing inside the loop would leave nothing to compare at the end.', 'Collecting the answers of a sequence of calls.'),
  N(4, 'Takes the next operation: its kind, value and position.', 'Operations must run in the order they were given.', 'Array destructuring splits each [kind, value, position] triple.', 'Indexing op[0], op[1] and op[2] works but reads worse.', 'Replaying a script of method calls one call at a time.'),
  N(5, 'Checks whether this operation inserts at the beginning.', 'Each kind of operation maps to a different method.', 'The kind is compared with the word begin.', 'A lookup table from kind to method name would also dispatch the call.', 'Routing a command to the method that handles it.'),
  N(6, 'Calls insertAtBeginning with the value.', 'The operation asks for the value to become the first element.', 'The method call changes the object\'s array in place.', 'Calling insertAtPosition(val, 1) directly would do the same thing.', 'Running one method of the class for one command.'),
  N(7, 'Takes the branch for an insert at the end.', 'The kind was not begin, so it may be end.', 'The kind is compared with the word end.', 'A separate if (not else if) would test end even after a begin ran.', 'The second arm of a command dispatch.'),
  N(8, 'Calls insertAtEnd with the value.', 'The operation asks for the value to become the last element.', 'The method call changes the object\'s array in place.', 'insertAtPosition with size + 1 gives the same result.', 'Running one method of the class for one command.'),
  N(10, 'Calls insertAtPosition with the value and the 1-based position.', 'Neither begin nor end, so this is the positional insert.', 'pos counts from 1, so pos 1 means the very front.', 'Converting pos to 0-based here would spread the conversion into two places.', 'The last arm of a command dispatch.'),
  N(12, 'Saves a copy of the current array into out.', 'The judge checks the array after every insert, not only at the end.', 'getArray returns a fresh copy, so later inserts do not change saved rows.', 'Pushing the object\'s own array would make every row show the final state.', 'Snapshotting state after each call.'),
  N(14, 'Returns the array after each insert, in order.', 'All operations have run and every snapshot is saved.', 'out holds one array per operation.', 'Returning only the final array would drop the earlier answers.', 'The end of a replayed sequence of calls.'),
  N(16, 'Declares the ArrayModifier class.', 'The problem asks for a class that owns the array and its insert methods.', 'The class body holds only methods; the array is set in the constructor.', 'A closure returning an object of functions would also work in JavaScript.', 'Design questions that wrap data behind methods.'),
  N(17, 'Runs when a new ArrayModifier is created.', 'The object must start with the given numbers.', 'It receives nums from the new expression in solve.', 'Taking the numbers through a separate init method is a common but clumsier design.', 'Setting up an object\'s state once.'),
  N(18, 'Stores a copy of nums as this.arr.', 'Later inserts must not change the caller\'s array.', 'slice with no arguments copies the whole array.', 'Keeping nums itself would let inserts leak back into the input.', 'Defensive copying in a constructor.'),
  N(20, 'Defines insertAtBeginning(val).', 'Putting a value at the front is one of the required operations.', 'It receives the value to insert.', 'A separate shifting loop here would repeat insertAtPosition\'s work.', 'A convenience method built on a general one.'),
  N(21, 'Inserts at position 1, the front.', 'The front is just the first position, so the general method covers it.', 'It calls insertAtPosition on the same object with pos = 1.', 'Using unshift is shorter but hides the shifting cost.', 'Reusing one general method for a special case.'),
  N(23, 'Defines insertAtEnd(val).', 'Adding a value after the last one is a required operation.', 'It receives the value to insert.', 'The judge could call insertAtPosition with size + 1, but the class must offer this.', 'A method for the most common kind of insert.'),
];

const tailNotes = [
  N(33, 'Defines getArray().', 'The judge reads the array through this method after each insert.', 'It takes no arguments and returns a list.', 'Exposing arr directly would let callers change the object\'s state.', 'A read-only view of an object\'s data.'),
  N(34, 'Returns a copy of the current array.', 'A copy keeps the saved snapshot apart from later inserts.', 'slice copies every element into a new array.', 'Returning this.arr itself would make all snapshots alias one array.', 'Handing out data without giving away control of it.'),
];

export const designArrayModifier = problem<In, number[][]>({
  id: 'design-array-modifier',
  title: 'Design Array Modifier',
  source: restCredit(866, 'Design Array Modifier', [tufPage('design-array-modifier', 'Design Array Modifier')]),
  family: 'array',
  catalogueIds: ['t0866'],
  fields: [
    { name: 'nums', label: 'Starting numbers', hint: 'Up to 6 whole numbers from 1 to 99, separated by commas. May be left empty.' },
    { name: 'ops', label: 'Operations', hint: 'One per line: "begin v", "end v" or "at v pos" (pos counts from 1 and may be one past the end). Values 1 to 99, 1 to 6 operations.', multiline: true },
  ],
  limits: '0–6 starting numbers (1–99); 1–6 operations with values 1–99 and positions from 1 to size + 1. (The original allows 10⁴ starting numbers and values up to 10⁶; six keeps each shift visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 0, max: MAX_START, lo: 1, hi: 99 });
    if (!a.ok) return a;
    const ops = parseOps(raw['ops'], a.input.length);
    if (!ops.ok) return ops;
    return { ok: true, input: { nums: a.input, ops: ops.input } };
  },
  oracle({ nums, ops }) {
    const arr = [...nums];
    return ops.map(([kind, val, pos]) => {
      const at = kind === 'begin' ? 0 : kind === 'end' ? arr.length : pos - 1;
      arr.splice(at, 0, val);
      return [...arr];
    });
  },
  format: (o) => o.map((a) => `[${a.join(', ')}]`).join('\n'),
  pic,
  brute: {
    name: 'Build a fresh array on every insert',
    idea: 'Every insert, even one at the end, copies the old array into a new one, dropping the value in when the copy reaches the target slot. Easy to get right, but each insert costs O(n) time and O(n) extra memory.',
    watch: ['box', 'kind', 'val', 'pos', 'k', 'next', 'this.arr', 'out'],
    listing: `function solve({ nums, ops }) {
  const box = new ArrayModifier(nums);
  const out = [];
  for (const [kind, val, pos] of ops) {
    if (kind === 'begin') {
      box.insertAtBeginning(val);
    } else if (kind === 'end') {
      box.insertAtEnd(val);
    } else {
      box.insertAtPosition(val, pos);
    }
    out.push(box.getArray());
  }
  return out;
}
class ArrayModifier {
  constructor(nums) {
    this.arr = nums.slice();
  }
  insertAtBeginning(val) {
    this.insertAtPosition(val, 1);
  }
  insertAtEnd(val) {
    this.insertAtPosition(val, this.arr.length + 1);
  }
  insertAtPosition(val, pos) {
    const next = [];
    for (let k = 0; k < this.arr.length; k++) {
      if (k === pos - 1) next.push(val);
      next.push(this.arr[k]);
    }
    if (pos === this.arr.length + 1) next.push(val);
    this.arr = next;
  }
  getArray() {
    return this.arr.slice();
  }
}`,
    notes: [
      ...sharedNotes,
      N(24, 'Inserts at position size + 1, just past the last value.', 'The end is the slot after the last element, so the general method covers it.', 'this.arr.length + 1 is that slot in 1-based counting.', 'push would do it in O(1); this version copies everything instead.', 'Reusing one general method for a special case.'),
      N(26, 'Defines insertAtPosition(val, pos).', 'This is the one method that does the real work for all three inserts.', 'pos counts from 1, so slot pos - 1 in 0-based terms gets the value.', 'Accepting a 0-based index would not match the problem\'s 1-based positions.', 'The general operation that special cases reuse.'),
      N(27, 'Starts an empty array, next, for the new contents.', 'The new array is built element by element, with val placed on the way.', 'It grows to one more element than the old array.', 'Shifting in place avoids the copy; that is the optimal approach.', 'Rebuilding a list instead of editing it.'),
      N(28, 'Walks the old array from the first element, index k.', 'Every old value must be copied across to the new array.', 'k runs from 0 to the last index of this.arr.', 'Copying with slice and concat would hide the loop but do the same work.', 'A copying pass over a list.'),
      N(29, 'Drops val in first when k reaches the target slot.', 'The new value must sit just before the old value that was at that slot.', 'Slot pos - 1 in 0-based counting is where val belongs.', 'Comparing k with pos (without - 1) would put val one place too late.', 'Inserting during a copy at a chosen index.'),
      N(30, 'Copies the old value at k into next.', 'Every old value keeps its order, shifted right after the insert point.', 'push appends it to the end of next.', 'Writing next[k] directly would need a separate offset after the insert.', 'Copying elements one at a time.'),
      N(32, 'Appends val when the target is just past the old end.', 'The copy loop never reaches slot size, so this case needs its own push.', 'pos equals old length + 1 only for an insert at the end.', 'Running the loop one step further would need extra bounds checks inside it.', 'Handling the end slot of an insert-while-copying loop.'),
      N(33, 'Replaces the old array with the new one.', 'The object now holds the array with val inserted.', 'A plain assignment; the old array is dropped.', 'Copying next back into arr element by element would cost the same again.', 'Swapping in a rebuilt structure.'),
      ...tailNotes.map((n) => ({ ...n, line: n.line + 2 })),
    ],
    complexity: { time: 'O(n) per insert', space: 'O(n) per insert', reason: 'Every insert, even at the end, copies all n values into a new array, so each costs O(n) time and O(n) extra memory; getArray adds an O(n) copy.' },
  },
  optimal: {
    name: 'Shift in place',
    idea: 'Keep one array. An insert at the end is a push. Any other insert pushes to make room, then walks from the back moving each value one slot right until it reaches the target slot, and writes the value there: only the values after the slot move, and no second array is built.',
    watch: ['box', 'kind', 'val', 'pos', 'k', 'this.arr', 'out'],
    listing: `function solve({ nums, ops }) {
  const box = new ArrayModifier(nums);
  const out = [];
  for (const [kind, val, pos] of ops) {
    if (kind === 'begin') {
      box.insertAtBeginning(val);
    } else if (kind === 'end') {
      box.insertAtEnd(val);
    } else {
      box.insertAtPosition(val, pos);
    }
    out.push(box.getArray());
  }
  return out;
}
class ArrayModifier {
  constructor(nums) {
    this.arr = nums.slice();
  }
  insertAtBeginning(val) {
    this.insertAtPosition(val, 1);
  }
  insertAtEnd(val) {
    this.arr.push(val);
  }
  insertAtPosition(val, pos) {
    this.arr.push(val);
    for (let k = this.arr.length - 1; k > pos - 1; k--) {
      this.arr[k] = this.arr[k - 1];
    }
    this.arr[pos - 1] = val;
  }
  getArray() {
    return this.arr.slice();
  }
}`,
    notes: [
      ...sharedNotes,
      N(24, 'Appends val to the end of the array.', 'Nothing has to move for an insert at the end.', 'push writes into the next free slot, O(1) amortized.', 'Going through insertAtPosition would also work but read the length twice.', 'Appending to a dynamic array.'),
      N(26, 'Defines insertAtPosition(val, pos).', 'Inserts anywhere but the end need values moved to open a gap.', 'pos counts from 1, so the gap opens at index pos - 1.', 'splice does the same shifting inside the runtime, out of sight.', 'Inserting into the middle of an array.'),
      N(27, 'Pushes val to grow the array by one slot.', 'The shift needs one extra slot at the end to move values into.', 'The pushed value is overwritten by the shift unless pos is the end.', 'Pushing a placeholder like 0 would work the same way.', 'Making room before shifting right.'),
      N(28, 'Walks k from the last slot down to just after the target.', 'Moving from the back never overwrites a value before it is copied.', 'k starts at the new last index and stops when it reaches pos - 1.', 'Walking forwards would copy one value over all the others.', 'Shifting elements right inside one array.'),
      N(29, 'Moves the value from slot k - 1 into slot k.', 'Each value after the target moves one place right to open the gap.', 'A single assignment inside the array.', 'Swapping neighbours would move val along instead, with more writes.', 'Opening a gap by shifting.'),
      N(31, 'Writes val into the opened slot pos - 1.', 'The gap is now at the target, so the value goes there.', 'pos - 1 turns the 1-based position into an index.', 'Writing at pos would leave the gap one slot too early.', 'Closing an insert after shifting.'),
      ...tailNotes,
    ],
    complexity: { time: 'O(n) per insert', space: 'O(1) extra per insert', reason: 'An insert at the end is an O(1) amortized push; any other insert moves only the values after the target, O(n - pos), and builds no second array. getArray still copies O(n) for the snapshot.' },
  },
  teaching: {
    statement: 'Write a class ArrayModifier that holds a list of numbers. It is created from a starting list (which may be empty) and offers insertAtBeginning(val), insertAtEnd(val), insertAtPosition(val, pos) and getArray(). Positions count from 1, and pos may be one past the last value, which means "at the end". Here solve runs the given operations in order and returns the array after each one.',
    inputFormat: 'nums: the starting numbers (may be empty). ops: one operation per line — "begin v", "end v" or "at v pos".',
    outputFormat: 'The array after each operation, one array per line.',
    intuition: 'An array keeps its values side by side, so putting a value in the middle means every later value has to step one place right. The front is position 1 and the end is position size + 1, so all three inserts are the same operation with different positions — only the end needs no shifting at all.',
    bruteForce: 'Rebuild a new array on every insert, dropping the value in during the copy: O(n) time and O(n) extra memory per insert, even at the end.',
    optimal: 'Shift in place: push to grow by one, move the values after the target one slot right from the back, write the value. O(1) amortized at the end, O(n - pos) elsewhere, no extra array.',
    edgeCases: ['The starting array is empty; the first insert of any kind makes it [val].', 'pos = size + 1 is allowed and means the end.', 'pos = 1 is the same as insertAtBeginning.', 'Equal values are separate elements; nothing is deduplicated.'],
    mistakes: ['Treating pos as 0-based and inserting one place too late.', 'Shifting from the front, which copies one value over all the later ones.', 'Saving the object\'s own array as the snapshot, so later inserts change earlier answers.'],
    hints: ['Can insertAtBeginning and insertAtEnd both be written as insertAtPosition with a special pos?', 'When you shift values right to open a gap, which end must you start from so no value is overwritten too early?'],
    interview: 'Clarify that pos counts from 1 and may equal size + 1. Point out that inserts at the front are O(n) for an array; if the interviewer wants fast front inserts, mention a deque or a linked list and what they cost for positional inserts.',
  },
  examples: [
    { name: 'All three inserts', raw: { nums: '1, 2, 3, 4, 5', ops: 'begin 6\nend 7\nat 8 4' }, why: 'Front, end and middle: after the middle insert the array is [6, 1, 2, 8, 3, 4, 5, 7].' },
    { name: 'Start from nothing', raw: { nums: '', ops: 'end 10\nbegin 5\nat 7 2' }, why: 'The starting array is empty; the inserts build [5, 7, 10].' },
    { name: 'Position one past the end', raw: { nums: '3, 4', ops: 'at 9 3\nat 2 1' }, why: 'pos = size + 1 appends; pos = 1 puts the value in front: [2, 3, 4, 9].' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, MAX_START);
    const nums = Array.from({ length: n }, () => randInt(rand, 1, 99));
    const m = randInt(rand, 1, MAX_OPS);
    let size = n;
    const ops: string[] = [];
    for (let i = 0; i < m; i++) {
      const v = randInt(rand, 1, 99);
      const r = rand();
      if (r < 0.25) ops.push(`begin ${S(v)}`);
      else if (r < 0.5) ops.push(`end ${S(v)}`);
      else ops.push(`at ${S(v)} ${S(randInt(rand, 1, size + 1))}`);
      size++;
    }
    return { nums: nums.join(', '), ops: ops.join('\n') };
  },
});
