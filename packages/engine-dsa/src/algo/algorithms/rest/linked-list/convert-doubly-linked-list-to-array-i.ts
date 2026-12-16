import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly values: number[];
}

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => x !== null && typeof x === 'object' && !Array.isArray(x);

/** How many nodes are reached from `node` by following `next` (stops on a repeat or after 64). */
function lengthFrom(node: unknown): number {
  const seen = new Set<Obj>();
  let p: unknown = node;
  while (isObj(p) && !seen.has(p) && seen.size < 64) {
    seen.add(p);
    p = p['next'];
  }
  return seen.size;
}

/** The list as given (drawn by its next links), with `cur` placed by how many nodes follow it. */
function listPic(values: ReadonlyArray<number>, marks: Readonly<Record<string, unknown>>): Viz {
  const n = values.length;
  const m: Record<string, number | null> = {};
  for (const [k, x] of Object.entries(marks)) {
    if (x === null) m[k] = null;
    else if (isObj(x)) {
      const pos = n - lengthFrom(x);
      if (pos >= 0 && pos < n) m[k] = pos;
    }
  }
  return { kind: 'list', nodes: values.map((value, id) => ({ id, value, next: id + 1 < n ? id + 1 : null })), head: n > 0 ? 0 : null, marks: m };
}

const header = solveNote(
  'builds a doubly linked list from the values and returns its values from head to tail as an array',
  'values (node i holds values[i]; the listing links them both ways)',
  'Writing the Node class in the listing shows that each node has two links, prev and next; only next is needed here.',
  'Turning a linked structure into an array for sorting, printing, sending or testing.',
);

const build = [
  N(2, 'Starts with an empty list: head is null.', 'Nodes are put in front, so the list is built from the last value back to the first.', 'null means no node yet.', 'Appending at the tail with a tail pointer gives the same list.', 'Building a doubly linked list from an array.'),
  N(3, 'Walks the values from the last one back to the first.', 'Putting each node in front reverses the order, so going backwards keeps the original order.', 'i runs from values.length - 1 down to 0.', 'A forward loop with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(4, 'Puts a new node holding values[i] in front of the current head.', 'The new node\'s next link points at the old head.', 'new Node(value, null, head); the new node has no previous node yet.', 'Setting next after creating the node takes two lines for the same effect.', 'Prepending to a doubly linked list.'),
  N(5, 'Checks whether there was an old head behind the new node.', 'Only then does a backward link need to be set.', 'head.next is null for the very first node built (the tail).', 'Skipping the check would crash on the tail, which has no next node.', 'Guarding a link update at the end of a list.'),
  N(6, 'Points the old head\'s prev link back at the new node.', 'A doubly linked list needs both directions to agree.', 'head.next.prev = head.', 'Leaving prev as null would make backward walks stop early.', 'Keeping both links of a doubly linked list in step.'),
];

const classNotes = (at: number): ReturnType<typeof N>[] => [
  N(at, 'Declares the Node class of a doubly linked list.', 'Each node holds a value and links in both directions.', 'A constructor that stores three fields; no other methods.', 'Plain objects { val, prev, next } would work; a class names the shape.', 'Defining the node type of a doubly linked list.'),
  N(at + 1, 'Starts building one node.', 'Every node of the list is made here once, during setup.', 'Runs once for each new Node(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
  N(at + 2, 'Stores the node\'s value.', 'This is what ends up in the array.', 'An assignment to this.val.', 'A longer name such as value reads fine too.', 'Storing a node\'s payload.'),
  N(at + 3, 'Stores the link to the previous node.', 'Doubly linked lists can be walked backwards through prev.', 'An assignment to this.prev; null for the head.', 'A singly linked list would leave this out.', 'Storing a backward link.'),
  N(at + 4, 'Stores the link to the next node.', 'The conversion walks forwards along these links.', 'An assignment to this.next; null for the tail.', 'undefined for "no next" would break the null checks.', 'Storing a forward link.'),
];

export const convertDoublyLinkedListToArrayI = problem<In, number[]>({
  id: 'convert-doubly-linked-list-to-array-i',
  title: 'Convert Doubly Linked List to Array I',
  source: restCredit(727, 'Convert Doubly Linked List to Array I', [
    tufPage('convert-doubly-linked-list-to-array-i', 'Convert Doubly Linked List to Array I'),
    doocs(3263, 'Convert Doubly Linked List to Array I'),
    leetcode('convert-doubly-linked-list-to-array-i', 3263, 'Convert Doubly Linked List to Array I'),
  ]),
  family: 'linked-list',
  catalogueIds: ['t0727'],
  fields: [{ name: 'values', label: 'Node values (head first)', hint: 'Whole numbers from 1 to 50, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 nodes, values 1 to 50. (The original allows up to 50 nodes; ten keeps every link visible.)',
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 1, max: 10, lo: 1, hi: 50 });
    if (!v.ok) return v;
    return { ok: true, input: { values: v.input } };
  },
  oracle({ values }) {
    return values.map((x) => x);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    return listPic(input.values, { head: v['head'], cur: v['cur'] });
  },
  brute: {
    name: 'Count first, then fill a sized array',
    idea: 'Walk the list once just to count the nodes, make an array of exactly that size, then walk again and write each value into the next slot. It is what fixed-size arrays force in C or Java; here it costs a second walk for nothing.',
    watch: ['i', 'head', 'n', 'cur', 'arr', 'k'],
    listing: `function solve({ values }) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new Node(values[i], null, head);
    if (head.next !== null) {
      head.next.prev = head;
    }
  }
  let n = 0;
  let cur = head;
  while (cur !== null) {
    n++;
    cur = cur.next;
  }
  const arr = new Array(n);
  let k = 0;
  cur = head;
  while (cur !== null) {
    arr[k] = cur.val;
    k++;
    cur = cur.next;
  }
  return arr;
}
class Node {
  constructor(val, prev, next) {
    this.val = val;
    this.prev = prev;
    this.next = next;
  }
}`,
    notes: [
      header,
      ...build,
      N(9, 'Starts the node count at 0.', 'The array is made at its final size, so the size must be known first.', 'n grows by one per node in the first walk.', 'A growing array (push) makes this count unnecessary.', 'Measuring a list before allocating.'),
      N(10, 'Puts cur on the head for the counting walk.', 'Counting starts at the first node.', 'cur is a reference; nothing is copied.', 'A for loop would hide the step that moves it.', 'Starting a list traversal.'),
      N(11, 'Keeps counting while cur is on a node.', 'Every node adds one to the size.', 'Stops at null after the tail.', 'Following prev from the tail would count the same nodes.', 'Traversing a linked list.'),
      N(12, 'Adds one to the count.', 'One more node has been seen.', 'n grows by one for this node.', 'Nothing simpler counts.', 'Counting during a traversal.'),
      N(13, 'Moves cur on to the next node.', 'The count needs every node.', 'cur takes the value of cur.next.', 'Leaving this out loops forever.', 'Advancing a list pointer.'),
      N(15, 'Makes an array with exactly n empty slots.', 'Each node\'s value has a slot waiting for it.', 'new Array(n) creates n empty slots.', 'Starting with [] and pushing needs no count at all.', 'Allocating output of a known size.'),
      N(16, 'Starts the write position at slot 0.', 'The head\'s value goes in the first slot.', 'k is the next slot to fill.', 'Using arr.length would not work: the array already has n slots.', 'Keeping a write index.'),
      N(17, 'Puts cur back on the head for the second walk.', 'The values are copied in order from the first node.', 'cur = head again.', 'Keeping the values from the first walk would mean storing them somewhere, which is the array itself.', 'Restarting a traversal.'),
      N(18, 'Keeps copying while cur is on a node.', 'Every value has to land in its slot.', 'Stops at null after the tail.', 'Counting k up to n works too, since the length is known.', 'Traversing a linked list.'),
      N(19, 'Writes this node\'s value into slot k.', 'Slots fill in list order.', 'arr[k] = cur.val.', 'push would ignore the prepared slots and append after them.', 'Filling a preallocated array.'),
      N(20, 'Moves the write position to the next slot.', 'The next value goes in the next slot.', 'k grows by one after each write.', 'Nothing simpler moves the index.', 'Advancing a write index.'),
      N(21, 'Moves cur on to the next node.', 'The copy must reach the tail.', 'cur takes the value of cur.next.', 'Leaving this out loops forever.', 'Advancing a list pointer.'),
      N(23, 'Returns the filled array.', 'It holds the values from head to tail.', 'Every slot was written in the second walk.', 'Returning n alongside it is not needed; the array knows its length.', 'The end of a two-pass conversion.'),
      ...classNotes(25),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two walks over the n nodes; apart from the n-slot answer array, only a counter, an index and a pointer are kept.' },
  },
  optimal: {
    name: 'One walk, push each value',
    idea: 'Start with an empty array and walk the list once along next, appending each node\'s value. A growable array removes the need to know the length first, so one pass is enough. The prev links are not needed at all.',
    watch: ['i', 'head', 'cur', 'arr'],
    listing: `function solve({ values }) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new Node(values[i], null, head);
    if (head.next !== null) {
      head.next.prev = head;
    }
  }
  const arr = [];
  let cur = head;
  while (cur !== null) {
    arr.push(cur.val);
    cur = cur.next;
  }
  return arr;
}
class Node {
  constructor(val, prev, next) {
    this.val = val;
    this.prev = prev;
    this.next = next;
  }
}`,
    notes: [
      header,
      ...build,
      N(9, 'Starts with an empty answer array.', 'Values are appended as the walk meets them.', 'A JavaScript array grows on push, so no size is needed.', 'Preallocating needs the length first: an extra walk.', 'Collecting values into a growable array.'),
      N(10, 'Puts cur on the head.', 'The answer runs from head to tail.', 'cur is a reference; nothing is copied.', 'Starting at the tail and following prev gives the reverse order.', 'Starting a list traversal.'),
      N(11, 'Keeps going while cur is on a node.', 'Every value must be copied.', 'Stops at null after the tail.', 'Recursion would also work, using stack space.', 'Traversing a linked list.'),
      N(12, 'Appends this node\'s value to the answer.', 'Values come out in list order.', 'push adds cur.val at the end.', 'unshift would reverse the order and cost O(n) each.', 'Collecting values during a traversal.'),
      N(13, 'Moves cur on to the next node.', 'The walk must reach the tail.', 'cur takes the value of cur.next; prev is never used.', 'Leaving this out loops forever.', 'Advancing a list pointer.'),
      N(15, 'Returns the array of values.', 'It holds the list from head to tail.', 'arr was filled in one walk.', 'Returning a copy is unnecessary; arr is new.', 'The end of a one-pass conversion.'),
      ...classNotes(17),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One walk over the n nodes; apart from the answer array itself, only one pointer is kept.' },
  },
  teaching: {
    statement: 'You get the head of a doubly linked list: every node has a value, a link to the next node and a link to the previous one. Return an array holding the node values in order from the head to the tail.',
    inputFormat: 'values: the node values from head to tail, whole numbers separated by commas.',
    outputFormat: 'The values from head to tail as an array in brackets, for example [4, 18, 2].',
    intuition: 'An array in list order is just what a forward walk sees. Follow next from the head and write down each value; the backward links are a distraction for this task.',
    bruteForce: 'Walk once to count the nodes, allocate an array of that size, then walk again and fill it slot by slot: O(n) time with two passes.',
    optimal: 'Walk once along next, pushing each value into a growable array: O(n) time, one pass, O(1) extra memory besides the answer.',
    edgeCases: ['A single node: the answer has one value.', 'Repeated values: each node contributes its own entry.', 'The tail\'s next is null, which ends the walk; the head\'s prev is null and is never used.'],
    mistakes: ['Following prev instead of next, which gives the values reversed (or stops at once from the head).', 'Forgetting to advance the pointer, so the loop never ends.', 'Writing to arr[k] on an empty array without tracking k correctly.'],
    hints: ['Which of the two links leads from the head toward the tail?', 'Do you need to know the length before you start, if your array can grow?'],
    interview: 'A warm-up: confirm the order (head to tail) and that the list is not circular. One pass along next with a growable array; mention that a fixed-size array needs a counting pass first.',
  },
  examples: [
    { name: 'Several nodes', raw: { values: '4, 18, 2, 33, 9' }, why: 'A plain walk from head to tail gives 4, 18, 2, 33, 9.' },
    { name: 'Single node', raw: { values: '27' }, why: 'The smallest list: the head is also the tail.' },
    { name: 'Repeated values', raw: { values: '6, 6, 1, 6' }, why: 'Equal values are separate nodes and each appears in the array.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 6 : 50;
    const values = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { values: values.map(S).join(', ') };
  },
});
