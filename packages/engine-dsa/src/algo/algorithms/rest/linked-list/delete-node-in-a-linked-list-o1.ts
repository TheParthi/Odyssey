import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, intList, intValue, problem, randInt, restCredit, solveNote, tufPage, type Say, type Vars } from '../kit.js';

interface In {
  readonly values: number[];
  readonly pos: number;
}

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => x !== null && typeof x === 'object' && !Array.isArray(x);

/** The nodes reached from `start` by following `next` (stops on a repeat or after 64). */
function walk(start: unknown): Obj[] {
  const out: Obj[] = [];
  const seen = new Set<Obj>();
  let p: unknown = start;
  while (isObj(p) && !seen.has(p) && out.length < 64) {
    seen.add(p);
    out.push(p);
    p = p['next'];
  }
  return out;
}

const valOf = (n: Obj): number => (typeof n['val'] === 'number' ? n['val'] : 0);

/**
 * Draws the list from `head` (or, inside the constructor, from the node being built). Watched
 * nodes are separate copies, so each mark is placed by how many nodes follow it: in a list
 * without loops that number fixes its position. While the list is still being built from the
 * back, ids are shifted so each node keeps the position it will finally have.
 */
function listPic(v: Vars, input: In, line: number, detachedFrom: number, classLine: number): Viz {
  let base: unknown = v['head'];
  if (!isObj(base) && v['this.val'] !== undefined) base = { val: v['this.val'], next: v['this.next'] ?? null };
  const chain = walk(base);
  const len = chain.length;
  const total = input.values.length;
  const building = line <= 5 || line >= classLine;
  const shift = building && len <= total ? total - len : 0;
  const nodes: Array<{ id: number; value: number; next: number | null }> = chain.map((node, k) => ({ id: k + shift, value: valOf(node), next: k + 1 < len ? k + 1 + shift : null }));
  const marks: Record<string, number | null> = {};
  const place = (x: unknown): number | null => {
    if (!isObj(x)) return null;
    const at = len - walk(x).length;
    return at >= 0 ? at + shift : null;
  };
  const after = v['after'];
  if (line >= detachedFrom && line < classLine && isObj(after)) {
    const rest = after['next'];
    nodes.push({ id: 99, value: valOf(after), next: isObj(rest) ? place(rest) : null });
    marks['after'] = 99;
  } else if (isObj(after)) {
    marks['after'] = place(after);
  }
  for (const key of ['node', 'cur', 'p']) {
    const at = place(v[key]);
    if (at !== null) marks[key] = at;
  }
  return { kind: 'list', nodes, head: len > 0 ? shift : null, marks };
}

const header = solveNote(
  'builds the list, finds the node at position pos (the node the problem hands over), deletes it without touching the node before it, and returns the list\'s values',
  'values (node i holds values[i]) and pos (which node is handed over, counted from 0; never the last)',
  'Writing the ListNode class in the listing shows what a node is: a value and a link to the next node, and nothing that points back.',
  'Removing an item when all you hold is a reference to it: an entry in a singly linked free list, a task in a run queue.',
);

/** The setup every version shares: the class, building the list, and walking to the given node. */
const setupNotes: LineNote[] = [
  N(2, 'Starts an empty list: head is null.', 'The list is built from the back, so the first node made becomes the tail.', 'null means "no node"; each new node will point to the old head.', 'Building from the front needs a tail pointer as well.', 'Turning an array into a linked list.'),
  N(3, 'Goes through the values from last to first.', 'Prepending in reverse order leaves the nodes in the original order.', 'i runs from values.length - 1 down to 0.', 'A forward loop would build the list reversed.', 'Building a singly linked list by prepending.'),
  N(4, 'Makes a node for values[i] in front of the current head.', 'The new node becomes the head; its next is the list built so far.', 'new ListNode(value, head) runs the constructor below.', 'Setting next afterwards would take two lines.', 'Prepending to a linked list.'),
  N(6, 'Starts node at the head.', 'The problem hands over a node in the middle of the list; this walk only finds it.', 'node will move pos steps along next.', 'A real judge passes the node itself; here it is found by position.', 'Setting up the input of a pointer-only API.'),
  N(7, 'Repeats pos times, k from 0 to pos - 1.', 'Each step moves node one place along the list.', 'k counts the steps taken.', 'A while loop with a counter does the same.', 'Walking a fixed number of steps in a list.'),
  N(8, 'Moves node to the next node.', 'After pos moves, node is the one to delete.', 'node takes node.next.', 'Nothing simpler moves along a singly linked list.', 'Advancing a pointer in a linked list.'),
];

/** Reading the answer back and the node class, starting at line `at`. */
function tailNotes(at: number): LineNote[] {
  return [
    N(at, 'Starts out, the list of values to return.', 'The result is checked as the list\'s values, head first.', 'An empty array filled by the walk below.', 'Returning head itself would make the answer harder to print and compare.', 'Reading a linked list back into an array.'),
    N(at + 1, 'Walks the list from the head until null.', 'Every node still in the list is visited once.', 'p starts at head and follows next.', 'A while loop with p declared outside works too.', 'Traversing a singly linked list.'),
    N(at + 2, 'Adds p\'s value to out.', 'The values are collected in list order.', 'push appends p.val.', 'Building a string instead would make comparing harder.', 'Collecting values during a traversal.'),
    N(at + 4, 'Returns the values of the list after the deletion.', 'They show which value disappeared and that the order is kept.', 'out holds n - 1 values.', 'Returning nothing (as the original API does) would leave nothing to check.', 'Reporting a changed list.'),
    N(at + 6, 'Declares the ListNode class used by every node.', 'A node holds one value and one link forward, nothing that points back.', 'A constructor that stores the two fields; the class has no other methods.', 'Plain objects { val, next } would work; a class names the shape.', 'Defining the node type of a singly linked list.'),
    N(at + 7, 'Starts building one node from a value and a link.', 'Every node in the list is made by this constructor.', 'Runs once for each new ListNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
    N(at + 8, 'Stores the node\'s value in this.val.', 'The value is what the list holds and what the deletion copies.', 'A plain field assignment on the new object.', 'A different field name would work if used everywhere.', 'Setting a node\'s data.'),
    N(at + 9, 'Stores the link to the next node in this.next.', 'The link is what makes the nodes a list; null marks the tail.', 'A plain field assignment.', 'A doubly linked node would also keep a link back, which this problem lacks on purpose.', 'Setting a node\'s link.'),
  ];
}

const CLASS = `class ListNode {
  constructor(val, next) {
    this.val = val;
    this.next = next;
  }
}`;

const SETUP = `  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], head);
  }
  let node = head;
  for (let k = 0; k < pos; k++) {
    node = node.next;
  }`;

const READ = `  const out = [];
  for (let p = head; p !== null; p = p.next) {
    out.push(p.val);
  }
  return out;
}`;

/** Text for the constructor's link line: what the new node points to. */
function linkSay(at: number): Record<number, Say<In>> {
  return {
    [at]: (v) => {
      const next = v['this.next'];
      return isObj(next)
        ? `Stores the link to the next node in this.next: the new node ${S(v['this.val'])} now points to the node holding ${S(valOf(next))}.`
        : `Stores the link to the next node in this.next: the new node ${S(v['this.val'])} points to null, so it is the tail.`;
    },
  };
}

export const deleteNodeInALinkedListO1 = problem<In, number[]>({
  id: 'delete-node-in-a-linked-list-o1',
  title: 'Delete Node in a Linked List O(1)',
  source: restCredit(183, 'Delete Node in a Linked List O(1)', [tufPage('delete-node-in-a-linked-list-o1', 'Delete Node in a Linked List O(1)')]),
  family: 'linked-list',
  catalogueIds: ['t0183'],
  fields: [
    { name: 'values', label: 'Node values (head first)', hint: '2 to 10 whole numbers from -1000 to 1000, separated by commas.' },
    { name: 'pos', label: 'Position of the node to delete', hint: 'Counted from 0. It may not be the last node.' },
  ],
  limits: '2–10 nodes, values -1000 to 1000; pos from 0 to n - 2. (The original allows up to 1000 nodes; ten keeps every link visible.)',
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 2, max: 10, lo: -1000, hi: 1000 });
    if (!v.ok) return v;
    const p = intValue(raw['pos'], 'pos', 0, v.input.length - 2);
    if (!p.ok) return p;
    return { ok: true, input: { values: v.input, pos: p.input } };
  },
  oracle({ values, pos }) {
    return values.filter((_, i) => i !== pos);
  },
  format: (o) => `${o.join(' → ')} → null`,
  pic: (v, input, line) => listPic(v, input, line, 12, 19),
  brute: {
    name: 'Shift every later value one place left',
    idea: 'Without the node before it, the given node cannot be unlinked. Instead, copy each following value one node back (the value after node goes into node, and so on) and cut off the last node, which now holds a duplicate. It works, but it touches every node after the given one: O(n) in the worst case.',
    watch: ['head', 'i', 'node', 'k', 'cur', 'out', 'p', 'this.val', 'this.next'],
    pic: (v, input, line) => listPic(v, input, line, 99, 23),
    say: linkSay(26),
    listing: `function solve({ values, pos }) {
${SETUP}
  let cur = node;
  while (cur.next.next !== null) {
    cur.val = cur.next.val;
    cur = cur.next;
  }
  cur.val = cur.next.val;
  cur.next = null;
${READ}
${CLASS}`,
    notes: [
      header,
      ...setupNotes,
      N(10, 'Starts cur at the given node.', 'cur will carry each value one step back along the list.', 'cur is a second name for node.', 'Moving node itself would lose which node was given.', 'Starting a pointer walk at a known node.'),
      N(11, 'Keeps going while cur is at least two nodes from the end.', 'The last copy is done separately because it must also cut the tail off.', 'cur.next.next is null when cur.next is the tail.', 'Testing cur.next !== null would walk onto the tail and lose the node before it.', 'Stopping one node before the tail.'),
      N(12, 'Copies the next node\'s value into cur.', 'Every value after the deleted one moves one place toward the head.', 'cur.val takes cur.next.val.', 'Swapping the values would leave the deleted value in the list.', 'Shifting array-like data along a list.'),
      N(13, 'Moves cur to the next node.', 'That node\'s value has been copied; now it receives the one after it.', 'cur takes cur.next.', 'Nothing simpler moves a pointer forward.', 'Advancing a pointer in a linked list.'),
      N(15, 'Copies the tail\'s value into cur, the second-to-last node.', 'After this, the tail holds a value that already appears in cur.', 'The same copy as in the loop, done once more.', 'Running the loop one step further would lose the node before the tail.', 'Finishing a shift before trimming.'),
      N(16, 'Cuts the tail off: cur.next becomes null.', 'The tail\'s value is now in cur, so the tail is a duplicate and must go.', 'cur becomes the new last node.', 'Leaving it would keep n nodes with one value repeated.', 'Dropping the last node of a list.'),
      ...tailNotes(17),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Every node after the given one has its value copied once; only one extra pointer is used.' },
  },
  optimal: {
    name: 'Copy the next value in, then skip the next node',
    idea: 'The node before the given one is out of reach, so the given node cannot be unlinked. But its successor can: copy the successor\'s value into the given node, then point the given node past its successor. The list now reads as if the given node had been removed. Two assignments, O(1).',
    watch: ['head', 'i', 'node', 'k', 'after', 'out', 'p', 'this.val', 'this.next'],
    say: linkSay(22),
    listing: `function solve({ values, pos }) {
${SETUP}
  const after = node.next;
  node.val = after.val;
  node.next = after.next;
${READ}
${CLASS}`,
    notes: [
      header,
      ...setupNotes,
      N(10, 'Names the node after the given one: after.', 'That node is the one that will really leave the list; its value is kept by moving it into node.', 'after = node.next, which exists because node is never the tail.', 'Writing node.next.next twice below works but reads worse.', 'Saving a reference before changing links.'),
      N(11, 'Copies after\'s value into node.', 'node now shows the value that came next, so the given value is gone from the list.', 'node.val takes after.val.', 'Swapping the two values would leave the deleted value in after, which is about to be dropped anyway.', 'Overwriting a node\'s data to fake its removal.'),
      N(12, 'Links node past after.', 'after\'s value now lives in node, so after itself can be skipped.', 'node.next takes after.next (null when after was the tail).', 'In languages without garbage collection, after must also be freed here.', 'Unlinking the node that follows a known node.'),
      ...tailNotes(13),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One value copy and one link change, whatever the length of the list (the walk to the node is only test setup).' },
  },
  teaching: {
    statement: 'A singly linked list holds at least two nodes. You are handed one of its nodes, never the last one, but not the head, so you cannot reach the node before it. Delete the given node from the list: afterwards the list must read as before, without the given node\'s value, in the same order. Do it in constant time.',
    inputFormat: 'values: the node values from head to tail. pos: the position (from 0) of the node that is handed over; it is never the last node.',
    outputFormat: 'The list after the deletion, written head first as "a → b → … → null".',
    intuition: 'Normally deleting a node means changing the link of the node before it, which is out of reach here. But the node after it is reachable. Make the given node take over its successor\'s value, then drop the successor instead. From the outside, the given value has vanished.',
    bruteForce: 'Shift every later value one node back and cut off the last node: O(n) time, O(1) memory.',
    optimal: 'node.val = node.next.val; node.next = node.next.next. O(1) time and memory.',
    edgeCases: ['The given node is the second-to-last → after is the tail and node.next becomes null.', 'The given node is the head → the head keeps its place but now holds the second value.', 'Negative values and repeated values work the same; only positions matter.', 'A single-node list cannot occur: the given node is never the tail, so at least two nodes exist.'],
    mistakes: ['Trying to find the previous node by starting from the head, which is not given.', 'Setting node = node.next, which only moves a local name and changes nothing in the list.', 'Expecting this to work on the tail: there is no successor to copy from.'],
    hints: ['You cannot change the previous node\'s link. Whose link can you change?', 'If you cannot remove this node, can you make it look like another node was removed?'],
    interview: 'Say up front that this trick changes which node object holds which value, so it is wrong if other code keeps references to specific nodes, and it cannot delete the tail. Then give the two-line O(1) answer; mention freeing the skipped node in C or C++.',
  },
  examples: [
    { name: 'Delete from the middle', raw: { values: '7, -3, 12, 5', pos: '1' }, why: 'The node holding -3 takes the value 12 and skips the next node, leaving 7 → 12 → 5.' },
    { name: 'Two nodes, delete the head', raw: { values: '4, 9', pos: '0' }, why: 'The smallest list: the head takes the tail\'s value and the tail is dropped.' },
    { name: 'Second-to-last node', raw: { values: '15, 0, -8, 21, 6', pos: '3' }, why: 'after is the tail, so node.next becomes null; the shift loop does not run at all.' },
    { name: 'Repeated values', raw: { values: '2, 2, 2', pos: '1' }, why: 'Values may repeat; the list loses exactly one node and keeps two 2s.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 10);
    const hi = rand() < 0.4 ? 5 : 1000;
    const values = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { values: values.join(', '), pos: S(randInt(rand, 0, n - 2)) };
  },
});
