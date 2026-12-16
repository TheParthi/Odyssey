import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, nums, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

/** ['push', v], ['pop'], ['top'] or ['empty']. */
type Op = ReadonlyArray<string | number>;
type Answer = number | boolean | null;

interface In {
  readonly ops: Op[];
}

const header = solveNote(
  'creates one priority queue, runs every operation in order and returns what each call gave back (null for push and pop)',
  'ops',
  'solve plays the judge: it builds the object once and calls one method per operation line.',
  'Design questions where a class must serve the largest item on demand.',
);

function parseOps(raw: string | undefined): Parsed<Op[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation: "push v", "pop", "top" or "empty", one per line.');
  if (lines.length > 12) return err('ops', `${S(lines.length)} operations is too many here; use at most 12.`);
  const out: Op[] = [];
  let size = 0;
  for (const [k, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const word = (parts[0] ?? '').toLowerCase();
    if (word === 'push') {
      const v = parts[1] ?? '';
      if (parts.length !== 2 || !/^\d+$/.test(v) || Number(v) > 1000) return err('ops', `Operation ${S(k + 1)} ("${line}"): push needs one whole number from 0 to 1000.`);
      out.push(['push', Number(v)]);
      size++;
      continue;
    }
    if (word !== 'pop' && word !== 'top' && word !== 'empty') return err('ops', `Operation ${S(k + 1)} ("${line}") should be push v, pop, top or empty.`);
    if (parts.length !== 1) return err('ops', `Operation ${S(k + 1)} ("${line}"): ${word} takes no number.`);
    if (word !== 'empty' && size === 0) return err('ops', `Operation ${S(k + 1)}: ${word} on an empty queue is not allowed; push something first.`);
    if (word === 'pop') size--;
    out.push([word]);
  }
  return { ok: true, input: out };
}

/** The queue's contents, seen from solve (the object pq) or from inside a method (this.<field>). */
function field(v: Vars, name: string): unknown {
  const own = v[`this.${name}`];
  if (Array.isArray(own)) return own;
  const pq = v['pq'];
  return pq !== null && typeof pq === 'object' ? (pq as Record<string, unknown>)[name] : undefined;
}

function answers(v: Vars): number[] {
  return nums(v['out']);
}

function heapPic(v: Vars): Viz {
  const heap = nums(field(v, 'heap'));
  const highlight: number[] = [];
  for (const key of ['i', 'p', 'j', 'c']) {
    const at = v[key];
    if (typeof at === 'number' && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  return {
    kind: 'heap',
    values: heap,
    highlight,
    pending: typeof v['op'] === 'string' ? [`operation: ${S(v['op'])}${typeof v['val'] === 'number' ? ` ${S(v['val'])}` : ''}`] : [],
    output: answers(v),
  };
}

const driver = `function solve({ ops }) {
  const pq = new PriorityQueue();
  const out = [];
  for (const [op, val] of ops) {
    if (op === 'push') {
      pq.push(val);
      out.push(null);
    } else if (op === 'pop') {
      pq.pop();
      out.push(null);
    } else if (op === 'top') {
      out.push(pq.top());
    } else {
      out.push(pq.empty());
    }
  }
  return out;
}`;

const driverNotes = [
  header,
  N(2, 'Creates the one priority queue every operation will use.', 'The queue must keep its contents between calls, as the judge\'s object would.', 'new PriorityQueue() runs the constructor written below.', 'A bare array inside solve would hide the design half of the task.', 'Driving a design class from a list of operation lines.'),
  N(3, 'Creates out, the list of what each call returned.', 'The caller checks every call\'s result, nulls included.', 'An empty array that grows by one per operation.', 'Leaving out the nulls would lose which call produced which answer.', 'Collecting the outputs of a sequence of calls.'),
  N(4, 'Takes the next operation and its value, if any.', 'Operations must run strictly in the given order.', 'Each line is destructured; only push lines carry a value.', 'An index loop over ops would behave the same.', 'Replaying a script of operations.'),
  N(5, 'Checks whether this line is a push.', 'Each operation name is sent to its own method.', 'A string comparison on the first word.', 'A table of handlers keyed by name avoids the if chain.', 'Dispatching an operation by its name.'),
  N(6, 'Adds val to the queue.', 'The value must be available to later top and pop calls.', 'Calls the push method on the shared queue.', 'Sorting the whole store on every push would cost more.', 'Forwarding an insert to the data structure.'),
  N(7, 'Records null for the push.', 'push returns nothing, and the expected output marks that with null.', 'Pushes null onto out.', 'Skipping it would shift every later answer.', 'Recording a void call.'),
  N(8, 'Takes the branch for a pop line.', 'Removing the largest value is the second kind of update.', 'Reached only when the word was not push.', 'Separate ifs would test every word each time.', 'Dispatching an operation by its name.'),
  N(9, 'Removes the largest value from the queue.', 'Later calls must no longer see it.', 'Calls the pop method; input lines never pop an empty queue.', 'Returning the removed value is a common variant, but this interface returns nothing.', 'Forwarding a removal to the data structure.'),
  N(10, 'Records null for the pop.', 'pop returns nothing in this interface.', 'Pushes null onto out.', 'Recording the removed value would answer a different interface.', 'Recording a void call.'),
  N(11, 'Takes the branch for a top line.', 'Peeking is the first kind of query.', 'Reached only for the word top.', 'A lookup table would route it the same way.', 'Dispatching an operation by its name.'),
  N(12, 'Records the largest value without removing it.', 'top is a pure read; the queue stays the same.', 'The value returned by pq.top() goes onto out.', 'Calling pop and push back would change the order of equal values for no reason.', 'Recording the answer of a query.'),
  N(14, 'Records whether the queue is empty.', 'empty is the only remaining operation.', 'The true or false from pq.empty() goes onto out.', 'Reading a size field directly would leak the inside of the class.', 'Recording the answer of a query.'),
  N(17, 'Returns every call\'s result, in order.', 'The caller compares the whole list.', 'out has one entry per operation line.', 'Returning only the query answers would hide their positions.', 'Finishing a replay of operations.'),
];

function oracleRun({ ops }: In): Answer[] {
  const store: number[] = [];
  const out: Answer[] = [];
  for (const op of ops) {
    if (op[0] === 'push') {
      store.push(Number(op[1]));
      store.sort((a, b) => b - a);
      out.push(null);
    } else if (op[0] === 'pop') {
      store.shift();
      out.push(null);
    } else if (op[0] === 'top') out.push(store[0] ?? null);
    else out.push(store.length === 0);
  }
  return out;
}

export const implementPqUsingHeaps = problem<In, Answer[]>({
  id: 'implement-pq-using-heaps',
  title: 'Implement PQ using Heaps',
  source: restCredit(917, 'Implement PQ using Heaps', [page('TakeUForward practice page: "Implement PQ using Heaps"', 'https://takeuforward.org/practice/dsa/implement-pq-using-heaps')]),
  family: 'heap',
  catalogueIds: ['t0917'],
  fields: [{ name: 'ops', label: 'Operations', hint: 'One per line: "push v" (v from 0 to 1000), "pop", "top" or "empty". pop and top only when the queue holds something. 1 to 12 lines.', multiline: true }],
  limits: '1–12 operations; pushed values from 0 to 1000; pop and top never on an empty queue. (The original allows 10^5 operations; twelve keeps every sift on screen.)',
  parse(raw): Parsed<In> {
    const o = parseOps(raw['ops']);
    if (!o.ok) return o;
    return { ok: true, input: { ops: o.input } };
  },
  oracle: oracleRun,
  format: (o) => `[${o.map((x) => S(x)).join(', ')}]`,
  pic(v) {
    const items = nums(field(v, 'items'));
    const marks: Record<string, number> = {};
    if (typeof v['k'] === 'number' && v['k'] < items.length) marks['k'] = v['k'];
    if (typeof v['at'] === 'number' && v['at'] < items.length) marks['best'] = v['at'];
    return arrayViz(items, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Unsorted list, scan for the largest',
    idea: 'Keep the values in a plain list in arrival order. push appends in O(1); top and pop scan the whole list for the largest value, which costs O(n) each time.',
    watch: ['op', 'val', 'out', 'pq', 'this.items', 'at', 'k'],
    listing: `${driver}
class PriorityQueue {
  constructor() {
    this.items = [];
  }
  push(val) {
    this.items.push(val);
  }
  best() {
    let at = 0;
    for (let k = 1; k < this.items.length; k++) {
      if (this.items[k] > this.items[at]) at = k;
    }
    return at;
  }
  pop() {
    this.items.splice(this.best(), 1);
  }
  top() {
    return this.items[this.best()];
  }
  empty() {
    return this.items.length === 0;
  }
}`,
    notes: [
      ...driverNotes,
      N(19, 'Declares the PriorityQueue class with a plain list inside.', 'The task asks for an object with push, pop, top and empty.', 'A constructor, the four operations and one helper, best.', 'A closure over an array would work, but a class matches the stated interface.', 'Design problems whose state lives across calls.'),
      N(20, 'Starts the constructor.', 'The store must exist before the first operation.', 'Runs once, when solve calls new PriorityQueue().', 'Creating the list on the first push would add a check to every call.', 'Setting up an object\'s state.'),
      N(21, 'Creates the empty list of values.', 'Values are kept in the order they arrived; nothing is sorted.', 'A plain array stored as this.items.', 'Keeping it sorted makes top O(1) but push O(n).', 'Choosing the simplest store first.'),
      N(23, 'Starts push with the value val.', 'Adding is the first kind of update.', 'The value arrives from solve.', 'Inserting in sorted order is the other simple design.', 'An insert method on a design class.'),
      N(24, 'Appends val at the end of the list.', 'Arrival order is fine because top and pop search anyway.', 'Array push costs O(1).', 'A sorted insert would move later values one slot right.', 'Cheap inserts, expensive queries.'),
      N(26, 'Starts best, which finds the slot of the largest value.', 'Both top and pop need that slot, so the search lives in one place.', 'Returns an index into this.items.', 'Repeating the loop in both methods would duplicate code.', 'Sharing a search between methods.'),
      N(27, 'Starts with the first slot as the largest so far.', 'Some slot must be the starting guess; the queue is never empty here.', 'at = 0 is the first slot.', 'Starting at -1 would need a special first comparison.', 'Starting an argmax scan.'),
      N(28, 'Walks the remaining slots.', 'Every value must be compared to be sure of the largest.', 'k runs from 1 to the end of the list.', 'Math.max finds the value but not its slot.', 'A linear argmax scan.'),
      N(29, 'Moves at to slot k if its value is larger.', 'Only a strictly larger value takes over, so the first of equal values stays.', 'A comparison and an assignment on one line.', 'Using >= would pick the last of equal values; both are correct here.', 'Updating an argmax.'),
      N(31, 'Returns the slot of the largest value.', 'The caller either reads it (top) or removes it (pop).', 'at after the full scan.', 'Returning the value would force pop to search again.', 'Finishing an argmax search.'),
      N(33, 'Starts the pop method.', 'The largest value must leave the queue.', 'Uses best to find it.', 'Swapping it with the last slot first would make removal O(1) after the scan.', 'A removal method on a design class.'),
      N(34, 'Removes the largest value from the list.', 'Later calls must no longer see it.', 'splice deletes one slot and closes the gap.', 'Marking it deleted would leave holes to skip later.', 'Deleting by index.'),
      N(36, 'Starts the top method.', 'The caller wants the largest value without removing it.', 'Uses best to find it.', 'Caching the largest would need updating after every pop.', 'A query method on a design class.'),
      N(37, 'Returns the value in the largest slot.', 'top is a read only; the list is unchanged.', 'Reads this.items at the slot best returns.', 'Returning the slot would leak the inside of the class.', 'Answering a peek query.'),
      N(39, 'Starts the empty method.', 'The caller may ask whether anything is left.', 'Reads only the list length.', 'Keeping a separate counter would duplicate the length.', 'A query method on a design class.'),
      N(40, 'Returns true when the list holds nothing.', 'An empty list means an empty queue.', 'Compares the length with 0.', 'Returning the length itself would answer a different question.', 'Answering an emptiness query.'),
    ],
    complexity: { time: 'O(1) push, O(n) top and pop', space: 'O(n)', reason: 'push only appends; top and pop scan all n stored values for the largest. The list stores every value.' },
  },
  optimal: {
    name: 'Array-backed binary max-heap',
    idea: 'Store the values as a binary max-heap in an array: every parent is at least as large as its children, so the largest value is always in slot 0. push appends and lifts the value; pop moves the last value to the root and sinks it. Both cost O(log n); top and empty are O(1).',
    watch: ['op', 'val', 'out', 'pq', 'this.heap', 'i', 'p', 'j', 'c'],
    pic: heapPic,
    listing: `${driver}
class PriorityQueue {
  constructor() {
    this.heap = [];
  }
  push(val) {
    const h = this.heap;
    h.push(val);
    let i = h.length - 1;
    while (i > 0 && h[(i - 1) >> 1] < h[i]) {
      const p = (i - 1) >> 1;
      [h[i], h[p]] = [h[p], h[i]];
      i = p;
    }
  }
  pop() {
    const h = this.heap;
    h[0] = h[h.length - 1];
    h.pop();
    let j = 0;
    while (2 * j + 1 < h.length) {
      let c = 2 * j + 1;
      if (c + 1 < h.length && h[c + 1] > h[c]) c++;
      if (h[j] >= h[c]) break;
      [h[j], h[c]] = [h[c], h[j]];
      j = c;
    }
  }
  top() {
    return this.heap[0];
  }
  empty() {
    return this.heap.length === 0;
  }
}`,
    notes: [
      ...driverNotes,
      N(19, 'Declares the PriorityQueue class backed by a heap.', 'The task asks for push, pop, top and empty on one object.', 'A constructor and the four operations; the heap rules live inside push and pop.', 'A balanced search tree would also give O(log n), with more code.', 'Design problems whose state lives across calls.'),
      N(20, 'Starts the constructor.', 'The heap must exist before the first operation.', 'Runs once, when solve calls new PriorityQueue().', 'Creating it lazily would add a check to every call.', 'Setting up an object\'s state.'),
      N(21, 'Creates the empty heap array.', 'A complete binary tree fits in an array with no pointers.', 'The parent of slot s is (s - 1) >> 1; its children are 2s + 1 and 2s + 2.', 'Tree nodes with left and right links would cost more memory and code.', 'Storing a heap in an array.'),
      N(23, 'Starts push with the value val.', 'A new value must land where the parent rule still holds.', 'Appends, then lifts.', 'Re-heapifying the whole array would cost O(n).', 'The insert half of a binary heap.'),
      N(24, 'Names the heap array h for short.', 'The lift reads the heap several times.', 'h is the same array as this.heap; nothing is copied.', 'Writing this.heap each time is equivalent.', 'Aliasing a field inside a method.'),
      N(25, 'Appends val in the last slot.', 'Growing at the end keeps the tree complete.', 'Array push adds one slot.', 'Inserting at the front would shift every value.', 'First step of a heap insert.'),
      N(26, 'Points i at the new value\'s slot.', 'The lift starts where the value landed.', 'The last index of h.', 'A recursive lift would carry i as an argument.', 'Starting a sift-up.'),
      N(27, 'Lifts while the parent is smaller than this value.', 'A max-heap needs every parent at least as large as its children.', 'Stops at the root or once the parent is big enough.', 'Using <= would swap equal values for nothing.', 'The loop of a max-heap sift-up.'),
      N(28, 'Finds the parent slot of i.', 'The value is compared with and swapped toward its parent.', 'A right shift of i - 1 halves it, rounding down.', 'Math.floor((i - 1) / 2) gives the same index.', 'Navigating an array-shaped heap.'),
      N(29, 'Swaps the value with its parent.', 'The larger value rises toward the root.', 'Array destructuring swaps two slots at once.', 'A temporary variable does the same in three lines.', 'One step of sift-up.'),
      N(30, 'Moves i up to the parent slot.', 'The value now sits there and may rise again.', 'i takes the parent index p.', 'Recursing on p would do the same.', 'Advancing a sift-up.'),
      N(33, 'Starts the pop method.', 'The root, the largest value, must leave while the heap stays valid.', 'Moves the last value to the root and sinks it.', 'Removing slot 0 with shift would scramble the parent rule.', 'The remove half of a binary heap.'),
      N(34, 'Names the heap array h for short.', 'The sink reads the heap several times.', 'h is the same array as this.heap.', 'Writing this.heap each time is equivalent.', 'Aliasing a field inside a method.'),
      N(35, 'Copies the last value into the root slot.', 'The root is being removed and the hole must be filled.', 'h[0] takes the value of the last slot.', 'Shifting every value left would cost O(n).', 'First step of a heap pop.'),
      N(36, 'Drops the last slot, now a duplicate.', 'Its value already sits at the root (or the heap is now empty).', 'Array pop removes the final element.', 'splice at 0 would renumber every slot.', 'Second step of a heap pop.'),
      N(37, 'Starts sinking from the root.', 'The moved value may be smaller than its children.', 'j is the slot being repaired.', 'A recursive sift-down works the same.', 'Starting a sift-down.'),
      N(38, 'Keeps going while slot j has a left child.', 'A slot without children cannot break the order.', 'The left child of j is 2j + 1.', 'Testing only the right child misses heaps of even size.', 'The loop of a heap sift-down.'),
      N(39, 'Takes the left child as the larger one for now.', 'The value must swap with its larger child.', 'c starts at 2j + 1.', 'Starting from the right child needs the same test mirrored.', 'Choosing a child in sift-down.'),
      N(40, 'Switches to the right child if it exists and is larger.', 'Swapping with the smaller child would put it above a larger sibling.', 'Checks the right child is inside the heap first.', 'Skipping the bounds check compares with undefined.', 'Picking the larger child in a max-heap.'),
      N(41, 'Stops if the value is at least as large as that child.', 'The heap order then holds below this slot.', 'break leaves the sift-down loop.', 'Continuing would swap equal values for nothing.', 'The stopping test of sift-down.'),
      N(42, 'Swaps the value with its larger child.', 'The larger value rises, restoring the parent rule here.', 'Array destructuring swaps two slots.', 'A temporary variable works the same way.', 'One step of sift-down.'),
      N(43, 'Moves j down to the child slot.', 'The value now sits there and may sink further.', 'j takes the child index c.', 'Recursing on c would do the same.', 'Advancing a sift-down.'),
      N(46, 'Starts the top method.', 'The caller wants the largest value without removing it.', 'Only slot 0 is read.', 'Scanning the array is what the brute force does.', 'A query method on a design class.'),
      N(47, 'Returns the root, the largest value.', 'The parent rule puts the maximum at slot 0.', 'A single array read, O(1).', 'Returning a copy of the heap would leak its layout.', 'Answering a peek query.'),
      N(49, 'Starts the empty method.', 'The caller may ask whether anything is left.', 'Reads only the heap length.', 'A separate counter would duplicate the length.', 'A query method on a design class.'),
      N(50, 'Returns true when the heap holds nothing.', 'An empty array means an empty queue.', 'Compares the length with 0.', 'Returning the length would answer a different question.', 'Answering an emptiness query.'),
    ],
    complexity: { time: 'O(log n) push and pop, O(1) top and empty', space: 'O(n)', reason: 'A lift or a sink moves along one root-to-leaf path of a complete tree, about log n slots; top and empty read one field. The array stores every value once.' },
  },
  teaching: {
    statement: 'Build a priority queue of whole numbers that always serves the largest value first. It supports push(v) to add a value, pop() to remove the largest, top() to read the largest without removing it, and empty() to ask whether it holds nothing. pop and top are only called when the queue is not empty.',
    inputFormat: 'ops: one operation per line — "push v", "pop", "top" or "empty" — run in order on one queue.',
    outputFormat: 'A list with one entry per operation: null for push and pop, the value for top, and true or false for empty.',
    intuition: 'A sorted list makes top cheap but push expensive; an unsorted list does the opposite. A heap sits between them: it only promises that each parent beats its children, which is just enough to keep the largest value at the root while each change touches only one path of about log n slots.',
    bruteForce: 'Keep an unsorted list: push appends in O(1), while top and pop scan all values for the largest in O(n).',
    optimal: 'An array-backed binary max-heap: push lifts the new value, pop moves the last value to the root and sinks it, both O(log n); top and empty are O(1).',
    edgeCases: ['A single operation: "empty" on a new queue answers true.', 'Pushing the value 0, the smallest allowed.', 'Equal values: pop removes one copy and top still shows the other.', 'Popping the only value leaves an empty heap; the sink loop must not run.'],
    mistakes: ['Building a min-heap when the queue must serve the largest value.', 'Comparing a child that does not exist (2j + 2 past the end) during the sink.', 'Removing slot 0 with shift, which breaks the parent rule for the rest of the array.', 'Swapping with the smaller child in a max-heap sink.'],
    hints: ['Which value must always be quick to reach, and where can a heap keep it?', 'After a push at the end, which single path can the new value break?', 'To remove the root, which value is cheapest to move into its place?'],
    interview: 'Clarify max- or min-priority and the behaviour on an empty queue. Present the array layout (parent (i - 1) >> 1, children 2i + 1 and 2i + 2), then sift-up and sift-down, with their O(log n) cost. Mention building a heap from n values in O(n) as a follow-up.',
  },
  examples: [
    { name: 'Mixed calls', raw: { ops: 'push 40\npush 75\npush 12\ntop\npush 90\npop\ntop\nempty' }, why: '75 rises above 40; 90 rises to the root; popping 90 moves 40 to the root, where it sinks below 75, and top then shows 75.' },
    { name: 'Draining the queue', raw: { ops: 'push 3\npush 8\npush 5\npush 1\npop\npop\ntop\npop\npop\nempty' }, why: 'Each pop sinks a small value through the tree until the heap is empty and empty answers true.' },
    { name: 'One operation', raw: { ops: 'empty' }, why: 'The smallest input: a new queue is empty.' },
    { name: 'Zero and repeats', raw: { ops: 'push 0\npush 6\npush 6\npop\ntop\nempty' }, why: 'The smallest allowed value and a repeated value: popping one 6 leaves the other on top.' },
  ],
  generate(rand) {
    const k = randInt(rand, 1, 9);
    const lines: string[] = [];
    let size = 0;
    const hi = rand() < 0.5 ? 9 : 1000;
    for (let t = 0; t < k; t++) {
      const r = rand();
      if (size === 0 ? r < 0.8 : r < 0.45) {
        lines.push(`push ${S(randInt(rand, 0, hi))}`);
        size++;
      } else if (size === 0) lines.push('empty');
      else if (r < 0.7) {
        lines.push('pop');
        size--;
      } else lines.push(r < 0.85 ? 'top' : 'empty');
    }
    return { ops: lines.join('\n') };
  },
});
