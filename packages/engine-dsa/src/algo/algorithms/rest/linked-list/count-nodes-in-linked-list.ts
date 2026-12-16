import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly values: number[];
}

interface Seen {
  readonly id: number;
  readonly val: number;
  readonly next: unknown;
}

/** A watched node (a structured clone of a ListNode), or null for anything else. */
function asNode(x: unknown): Seen | null {
  if (x === null || typeof x !== 'object' || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const id = o['id'];
  const val = o['val'];
  return typeof id === 'number' && typeof val === 'number' ? { id, val, next: o['next'] } : null;
}

/** Draws the nodes reachable from `head` (or from a mark), with the marks placed by node label. */
function listViz(v: Vars, marks: ReadonlyArray<string>): Viz {
  const nodes = new Map<number, { id: number; value: number; next: number | null }>();
  const walk = (start: unknown): void => {
    let p = asNode(start);
    while (p !== null && !nodes.has(p.id) && nodes.size < 64) {
      const nx = asNode(p.next);
      nodes.set(p.id, { id: p.id, value: p.val, next: nx === null ? null : nx.id });
      p = nx;
    }
  };
  walk(v['head']);
  for (const k of marks) walk(v[k]);
  const m: Record<string, number | null> = {};
  for (const k of marks) {
    const x = v[k];
    if (x === undefined) continue;
    const node = asNode(x);
    m[k] = node === null ? null : node.id;
  }
  const h = asNode(v['head']);
  return { kind: 'list', nodes: [...nodes.values()].sort((a, b) => a.id - b.id), head: h === null ? null : h.id, marks: m };
}

/** Before solve builds the list (or inside the helper, where head is out of sight) the finished list is drawn. */
function countPic(v: Vars, values: ReadonlyArray<number>, marks: ReadonlyArray<string>): Viz {
  if (v['head'] !== undefined) return listViz(v, marks);
  const full = listViz({ ...v, head: null }, marks);
  const nodes = values.map((value, id) => ({ id, value, next: id + 1 < values.length ? id + 1 : null }));
  return { kind: 'list', nodes, head: values.length > 0 ? 0 : null, marks: full.kind === 'list' ? full.marks : {} };
}

const header = solveNote(
  'builds the list from the values and returns how many nodes it has',
  'values (node i holds values[i]; index 0 is the head)',
  'Writing the ListNode class in the listing shows what a node is: a value, a label and a link.',
  'Any time a list\'s size is not stored: before splitting it, finding its middle or checking a position.',
);

const build: LineNote[] = [
  N(2, 'Starts with an empty list: head is null.', 'Nodes are added at the front, so the list is built from the last value back to the first.', 'null means "no node yet"; each new node will point at the old head.', 'Appending at the tail would need a tail pointer as well.', 'Building a singly linked list from an array.'),
  N(3, 'Walks the values from the last one back to the first.', 'Adding each node at the front reverses the order, so going backwards keeps the values in order.', 'i runs from values.length - 1 down to 0.', 'Going forwards with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(4, 'Puts a new node holding values[i] in front of the current head.', 'The new node becomes the first node, linked to everything built so far.', 'new ListNode(value, i, head) runs the constructor; i becomes the node\'s label.', 'Setting next after creating the node takes two lines for the same effect.', 'Prepending to a singly linked list.'),
];

const nodeClass = (at: number): LineNote[] => [
  N(at, 'Declares the ListNode class used by every node.', 'A node is a value, a label and a link to the next node; nothing else is needed.', 'A constructor that stores the three fields; the class has no other methods.', 'Plain objects { val, id, next } would work; a class names the shape.', 'Defining the node type of a singly linked list.'),
  N(at + 1, 'Starts building one node from a value, a label and a link.', 'Every node in the list is made by this constructor.', 'Runs once for each new ListNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
  N(at + 2, 'Stores the node\'s value as val.', 'The value is part of the node even though counting never reads it.', 'An assignment to this.val.', 'A longer name would read well but val is the usual one.', 'Storing a node\'s payload.'),
  N(at + 3, 'Stores the node\'s label as id.', 'The label stands in for the node\'s memory address, so the picture can place the pointer.', 'An assignment to this.id; the nodes get 0, 1, 2, … from the head.', 'Real code would not need it: the object\'s identity already is its address.', 'Naming objects so a drawing can track them.'),
  N(at + 4, 'Stores the link to the following node as next.', 'The links are the only thing counting follows.', 'An assignment to this.next; null marks the last node.', 'undefined for "no next node" would make the null checks fail.', 'Storing a node\'s link.'),
];

export const countNodesInLinkedList = problem<In, number>({
  id: 'count-nodes-in-linked-list',
  title: 'Count Nodes in Linked List',
  source: restCredit(854, 'Count Nodes in Linked List', [tufPage('count-nodes-in-linked-list', 'Count Nodes in Linked List')]),
  family: 'linked-list',
  catalogueIds: ['t0854'],
  fields: [{ name: 'values', label: 'Node values (head first)', hint: 'Whole numbers from -1000 to 1000, separated by commas. 1 to 12 of them.' }],
  limits: '1–12 nodes, values -1000 to 1000. (The original allows up to 100,000 nodes with any integer values; twelve keep every node visible.)',
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 1, max: 12, lo: -1000, hi: 1000 });
    if (!v.ok) return v;
    return { ok: true, input: { values: v.input } };
  },
  oracle({ values }) {
    return values.length;
  },
  format: (o) => String(o),
  pic(v, input) {
    return countPic(v, input.values, ['p']);
  },
  brute: {
    name: 'Count recursively',
    idea: 'The size of a list is 0 if it is empty, otherwise 1 for the first node plus the size of the rest. Short and clear, but every node adds a call frame, so a long list uses O(n) stack memory and can overflow the call stack near 100,000 nodes.',
    watch: ['i', 'head', 'node', 'this.val', 'this.id', 'this.next'],
    pic(v, input) {
      return countPic(v, input.values, ['node']);
    },
    listing: `function solve({ values }) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], i, head);
  }
  return countFrom(head);
}
function countFrom(node) {
  if (node === null) {
    return 0;
  }
  return 1 + countFrom(node.next);
}
class ListNode {
  constructor(val, id, next) {
    this.val = val;
    this.id = id;
    this.next = next;
  }
}`,
    notes: [
      header,
      ...build,
      N(6, 'Returns the size worked out by countFrom on the whole list.', 'Counting from the head covers every node.', 'countFrom(head) runs the recursion below and its result is returned as is.', 'Inlining the recursion is impossible: solve itself does not take a node.', 'Handing a job to a recursive helper.'),
      N(8, 'Starts counting the list that begins at node.', 'Each call answers "how many nodes from here to the end?".', 'node is one node, or null for an empty rest.', 'Passing a running count down as a second argument gives the tail-recursive form.', 'Recursion on the rest of a list.'),
      N(9, 'Checks whether the rest of the list is empty.', 'An empty list has size 0: this is where the calls stop.', 'node === null only after the last node.', 'Stopping at the last node instead (node.next === null) would fail on an empty list.', 'The base case of list recursion.'),
      N(10, 'Returns 0 for the empty rest.', 'Nothing lies beyond the last node.', 'The deepest call returns first, then each caller adds its 1.', 'Returning 1 here would count a node that does not exist.', 'The base value of a recursive count.'),
      N(12, 'Returns 1 for this node plus the count of everything after it.', 'That is the definition of the size of a non-empty list.', 'countFrom(node.next) runs first; its answer plus 1 goes back to the caller.', 'A loop with a counter does the same in O(1) memory.', 'Combining a node with the answer for the rest.'),
      ...nodeClass(14),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One call per node, n + 1 calls in all, each doing O(1) work; up to n + 1 call frames are alive at once on the stack.' },
  },
  optimal: {
    name: 'Walk and count',
    idea: 'Walk from the head to the end, adding one to a counter at each node. One pass, one number: O(n) time and O(1) extra memory, with no risk of a deep call stack.',
    watch: ['i', 'head', 'count', 'p', 'this.val', 'this.id', 'this.next'],
    listing: `function solve({ values }) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], i, head);
  }
  let count = 0;
  for (let p = head; p !== null; p = p.next) {
    count++;
  }
  return count;
}
class ListNode {
  constructor(val, id, next) {
    this.val = val;
    this.id = id;
    this.next = next;
  }
}`,
    notes: [
      header,
      ...build,
      N(6, 'Starts the counter at 0.', 'No node has been counted yet; an empty list would stay at 0.', 'A plain number that grows by one per node.', 'Starting at 1 would assume the list is not empty.', 'Counting the items of a sequence.'),
      N(7, 'Walks p from the head until it falls off the end.', 'Every node has to be passed once to be counted; nothing stores the size.', 'p follows next and stops at null.', 'A while loop with p = p.next inside is the same walk.', 'Any full traversal of a linked list.'),
      N(8, 'Counts the node under p.', 'p is a real node here, so it adds one to the size.', 'count grows by one.', 'Collecting the nodes into an array and reading its length costs O(n) memory.', 'Counting during a traversal.'),
      N(10, 'Returns the number of nodes.', 'The walk reached null, so every node has been counted.', 'count holds the size of the list.', 'Caching it in the list would make later counts O(1), at the cost of keeping it up to date.', 'The end of a counting walk.'),
      ...nodeClass(12),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'The walk passes each of the n nodes once; only the counter and one pointer are kept.' },
  },
  teaching: {
    statement: 'You are given the head of a singly linked list whose nodes hold whole numbers. Return how many nodes the list contains. The list does not store its own length, so you have to find it by following the links.',
    inputFormat: 'values: the node values from head to tail, separated by commas (at least one).',
    outputFormat: 'One whole number: how many nodes the list has.',
    intuition: 'A linked list only knows its first node and each node only knows the next one. The size is the number of steps it takes to walk from the head to null.',
    bruteForce: 'Recursion: size(node) = 0 for null, else 1 + size(node.next). O(n) time but O(n) call-stack memory.',
    optimal: 'A loop with a counter from head to null: O(n) time, O(1) extra memory.',
    edgeCases: [
      'One node, the smallest case: the answer is 1.',
      'Values (zero, negative, repeated) never matter: only links are counted.',
      'Up to 100,000 nodes: one linear walk is fine, but anything quadratic (re-walking for each node) is too slow, and deep recursion can overflow the stack.',
    ],
    mistakes: [
      'Stopping when p.next is null and forgetting to count the last node.',
      'Starting the count at 1 and also counting the head in the loop.',
      'Using recursion on a very long list and running out of stack.',
    ],
    hints: [
      'What tells you the walk has passed the last node?',
      'Does the recursive version use any memory the loop version does not?',
    ],
    interview: 'This is a warm-up. Write the loop, state O(n) time and O(1) memory, and mention that the recursive one-liner costs O(n) stack. If asked how to make it O(1), suggest storing a size field that every insert and delete keeps up to date.',
  },
  examples: [
    { name: 'Five nodes with repeats', raw: { values: '6, -2, 6, 0, 13' }, why: 'Repeated, zero and negative values are all counted the same: 5.' },
    { name: 'Single node', raw: { values: '-7' }, why: 'The smallest list: the walk counts one node and stops.' },
    { name: 'Twelve nodes', raw: { values: '3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8' }, why: 'The largest list here; the recursion reaches thirteen calls deep.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const hi = rand() < 0.5 ? 9 : 1000;
    return { values: Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(', ') };
  },
});
