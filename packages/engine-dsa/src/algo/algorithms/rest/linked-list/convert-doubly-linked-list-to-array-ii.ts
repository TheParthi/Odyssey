import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly values: number[];
  readonly pos: number;
}

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => x !== null && typeof x === 'object' && !Array.isArray(x);
const idOf = (x: unknown): number | null => (isObj(x) && typeof x['id'] === 'number' ? x['id'] : null);

/**
 * Draws every node reachable from the watched node variables. Each node carries an `id` (its index
 * in the input, 100 + k for nodes made later, below 0 for dummy heads, which are not drawn), so
 * the separate copies that different variables hold of one node are recognised as one node.
 * `new` marks the node a constructor is filling in.
 */
function nodesPic(v: Vars, heads: ReadonlyArray<string>, marks: ReadonlyArray<string>): Viz {
  const nodes = new Map<number, { id: number; value: number; next: number | null }>();
  const add = (id: unknown, value: unknown, next: unknown): void => {
    if (typeof id === 'number' && id >= 0 && typeof value === 'number' && !nodes.has(id)) nodes.set(id, { id, value, next: idOf(next) });
  };
  const tid = v['this.id'];
  add(tid, v['this.val'], v['this.next']);
  for (const x of Object.values(v)) {
    let p: unknown = x;
    for (let k = 0; k < 40 && isObj(p); k++) {
      add(p['id'], p['val'], p['next']);
      p = p['next'];
    }
  }
  let head: number | null = null;
  for (const h of heads) {
    const x = v[h];
    if (!isObj(x)) continue;
    const id = idOf(x);
    head = id !== null && id < 0 ? idOf(x['next']) : id;
    break;
  }
  if (head === null && typeof tid === 'number' && tid >= 0) head = tid;
  const m: Record<string, number | null> = {};
  for (const k of marks) {
    const x = k === 'new' ? tid : v[k];
    if (x === null) m[k] = null;
    const id = typeof x === 'number' ? x : idOf(x);
    if (id !== null && nodes.has(id)) m[k] = id;
  }
  return { kind: 'list', nodes: [...nodes.values()].sort((a, b) => a.id - b.id), head, marks: m };
}

const fmtList = (o: ReadonlyArray<number>): string => (o.length === 0 ? 'empty list' : `${o.join(' → ')} → null`);

const header = solveNote(
  'builds a doubly linked list, takes the node at position pos as the only thing it is given, and returns every value of the list from head to tail',
  'values (node i holds values[i], head first) and pos, the 1-based position of the node handed over',
  'Writing the Node class in the listing shows exactly what a node holds; solve plays the judge, builds the list and picks the node.',
  'Recovering a whole sequence from a cursor into it: a playlist from the current song, a document from the current line.',
);

const setupNotes: LineNote[] = [
  N(2, 'Declares the Node class of a doubly linked list.', 'Each node knows both neighbours, which is what makes walking backwards possible.', 'It is declared inside solve, before any node is made, and stores the fields; it has no other methods.', 'Plain objects { val, next, prev } would work; a class names the shape.', 'Defining the node type of a doubly linked list.'),
  N(3, 'Starts building one node from a value, an id and a forward link.', 'Every node of the list is made by this constructor.', 'Runs once for each new Node(...).', 'Passing prev too would be possible; here it is filled in right after.', 'Creating a node of a linked structure.'),
  N(4, 'Stores the node value as val.', 'val is what ends up in the answer array.', 'An assignment to this.val.', 'Any name works; val is the usual one in list problems.', 'Storing a node payload.'),
  N(5, 'Stores the node label as id.', 'Copies of one node seen through different variables must be drawn as the same node.', 'An assignment to this.id: the input index of the node.', 'Real list code has no id; it is here only for the picture and never read by the algorithm.', 'Tagging objects so they can be told apart in a display.'),
  N(6, 'Stores the link to the following node as next.', 'Walking forwards follows next.', 'An assignment to this.next; null marks the tail.', 'undefined for "no next node" would break the null checks.', 'Storing a forward link.'),
  N(7, 'Starts the link to the previous node as null.', 'The node before it does not exist yet when building from the back; it is set once that node is made.', 'An assignment to this.prev; null marks the head.', 'Taking prev as a constructor argument would need the earlier node to exist first.', 'Storing a backward link.'),
  N(10, 'Starts with an empty list: head is null.', 'Nodes are added at the front, so the list is built from the last value back to the first.', 'null means "no node yet".', 'Appending at the tail would need a tail pointer as well.', 'Building a linked list from an array.'),
  N(11, 'Starts the given node as null until it is created.', 'The problem hands over one node somewhere in the list, not the head.', 'node will be set when the loop reaches position pos.', 'Building first and walking to position pos afterwards would also work.', 'Picking a cursor into a structure.'),
  N(12, 'Walks the values from the last one back to the first.', 'Adding each node at the front keeps the input order.', 'i runs from values.length - 1 down to 0.', 'Going forwards with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(13, 'Puts a new node holding values[i] in front of the current head.', 'The new node becomes the first node and links forward to the rest.', 'new Node(value, i, head) runs the constructor.', 'Setting next after creating the node takes two lines for the same effect.', 'Prepending to a linked list.'),
  N(14, 'Checks whether there is a node after the new head.', 'Only then is there a backward link to fill in.', 'head.next is null only for the very first node made (the tail).', 'Skipping the test would read prev of null and crash.', 'Guarding a link update at the edge of a list.'),
  N(15, 'Points the old head back at the new head.', 'In a doubly linked list each forward link has a matching backward link.', 'head.next.prev takes head.', 'Forgetting it leaves prev null, and the backward walk would stop too early.', 'Keeping both links of a doubly linked list in step.'),
  N(17, 'Checks whether this is the node at position pos.', 'This is the single node the problem hands over.', 'Positions count from 1, indices from 0, so position pos is index pos - 1.', 'Comparing i with pos would pick the wrong node.', 'Turning a 1-based position into a 0-based index.'),
  N(18, 'Remembers this node as the given node.', 'From here on the algorithm uses only node, never head.', 'node refers to the same object as head at this moment.', 'Keeping head would make the problem trivial; the point is to start from node.', 'Handing over a cursor.'),
];

export const convertDoublyLinkedListToArrayIi = problem<In, number[]>({
  id: 'convert-doubly-linked-list-to-array-ii',
  title: 'Convert Doubly Linked List to Array II',
  source: restCredit(849, 'Convert Doubly Linked List to Array II', [
    tufPage('convert-doubly-linked-list-to-array-ii', 'Convert Doubly Linked List to Array II'),
    doocs(3294, 'Convert Doubly Linked List to Array II'),
    leetcode('convert-doubly-linked-list-to-array-ii', 3294, 'Convert Doubly Linked List to Array II'),
  ]),
  family: 'linked-list',
  catalogueIds: ['t0849'],
  fields: [
    { name: 'values', label: 'Node values (head first)', hint: 'Different whole numbers from 1 to 1000, separated by commas. 1 to 8 of them.' },
    { name: 'pos', label: 'Position of the given node', hint: 'A whole number from 1 (the head) to the number of nodes.' },
  ],
  limits: '1–8 nodes, distinct values 1 to 1000; pos from 1 to the number of nodes. (The original allows up to 500 nodes; eight keeps every link visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['values'], 'values', { min: 1, max: 8, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    const seen = new Set<number>();
    for (const x of a.input) {
      if (seen.has(x)) return err('values', `${String(x)} appears twice; every node value must be different.`);
      seen.add(x);
    }
    const p = intValue(raw['pos'], 'pos', 1, a.input.length);
    if (!p.ok) return p;
    return { ok: true, input: { values: a.input, pos: p.input } };
  },
  oracle({ values }) {
    return values.slice();
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: (v) => nodesPic(v, ['head'], ['head', 'node', 'cur', 'new']),
  brute: {
    name: 'Grow the answer in both directions',
    idea: 'Start the answer with the given node value. Walk backwards along prev, adding each value at the front of the array, then walk forwards along next, adding each value at the back. It visits each node once, but adding at the front of an array shifts everything already in it, so the backward half costs O(n²). (The picture shows next links only.)',
    watch: ['i', 'head', 'node', 'out', 'p', 'q', 'this.val', 'this.id', 'this.next', 'this.prev'],
    pic: (v) => nodesPic(v, ['head'], ['head', 'node', 'p', 'q', 'new']),
    listing: `function solve({ values, pos }) {
  class Node {
    constructor(value, id, next) {
      this.val = value;
      this.id = id;
      this.next = next;
      this.prev = null;
    }
  }
  let head = null;
  let node = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new Node(values[i], i, head);
    if (head.next !== null) {
      head.next.prev = head;
    }
    if (i === pos - 1) {
      node = head;
    }
  }
  const out = [node.val];
  for (let p = node.prev; p !== null; p = p.prev) {
    out.unshift(p.val);
  }
  for (let q = node.next; q !== null; q = q.next) {
    out.push(q.val);
  }
  return out;
}`,
    notes: [
      header,
      ...setupNotes,
      N(21, 'Starts the answer with the given node value.', 'The given node is somewhere in the middle; everything else is added around it.', 'An array with one entry.', 'Starting empty and pushing node.val later works the same.', 'Growing a result from a known middle.'),
      N(22, 'Walks backwards from the node before the given one.', 'Every node before the given one must appear in front of it, nearest first.', 'p follows prev until null, which is the head side end.', 'Walking to the head first and then forwards avoids adding at the front.', 'Traversing a doubly linked list backwards.'),
      N(23, 'Adds this value at the front of the answer.', 'Going backwards meets the values in reverse order, so each goes in front.', 'unshift inserts at index 0 and moves every other entry one place right.', 'Collecting into a second array and reversing it once is O(n) instead.', 'Building a sequence from the back.'),
      N(25, 'Walks forwards from the node after the given one.', 'Every node after the given one comes after it in the answer.', 'q follows next until null, the tail.', 'Nothing simpler visits the tail side.', 'Traversing a linked list forwards.'),
      N(26, 'Adds this value at the back of the answer.', 'Going forwards meets the values in order.', 'push appends at the end in O(1).', 'unshift here would reverse the tail side.', 'Collecting values while walking.'),
      N(28, 'Returns every value of the list from head to tail.', 'Both walks have reached their ends.', 'out holds the values in list order.', 'Returning a joined string would be harder to compare.', 'The end of a list-to-array conversion.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each unshift moves every value already in the array, so the backward half costs up to 1 + 2 + … + n moves; the answer array holds n values.' },
  },
  optimal: {
    name: 'Walk back to the head, then read forwards',
    idea: 'The given node can reach every other node. Follow prev until there is no previous node: that is the head. Then walk forwards along next, pushing each value. Two straight walks, each value added at the back, no extra memory beyond the answer. (The picture shows next links only.)',
    watch: ['i', 'head', 'node', 'cur', 'out', 'this.val', 'this.id', 'this.next', 'this.prev'],
    listing: `function solve({ values, pos }) {
  class Node {
    constructor(value, id, next) {
      this.val = value;
      this.id = id;
      this.next = next;
      this.prev = null;
    }
  }
  let head = null;
  let node = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new Node(values[i], i, head);
    if (head.next !== null) {
      head.next.prev = head;
    }
    if (i === pos - 1) {
      node = head;
    }
  }
  let cur = node;
  while (cur.prev !== null) {
    cur = cur.prev;
  }
  const out = [];
  while (cur !== null) {
    out.push(cur.val);
    cur = cur.next;
  }
  return out;
}`,
    notes: [
      header,
      ...setupNotes,
      N(21, 'Puts cur on the given node.', 'cur will first travel to the head, then along the whole list.', 'cur refers to the same object as node.', 'Moving node itself would also work, but keeping it unchanged is clearer.', 'Starting a walk from a cursor.'),
      N(22, 'Keeps stepping back while there is a node before cur.', 'The head is the only node with no previous node.', 'The test reads one link; it stops at once when the given node is the head.', 'Counting steps back is not needed; the null link marks the end.', 'Finding the start of a doubly linked list.'),
      N(23, 'Steps cur to the previous node.', 'Each step brings cur one node closer to the head.', 'cur takes cur.prev.', 'Collecting values on the way back would need reversing them later.', 'Walking a doubly linked list backwards.'),
      N(25, 'Starts the empty answer array.', 'Values are added in head-to-tail order from here.', 'An array literal that grows with push.', 'Pre-sizing the array would need the length first, which takes another walk.', 'Converting a list to an array.'),
      N(26, 'Keeps going until cur walks off the tail.', 'Every node from the head to the tail must be read.', 'Stops when cur becomes null.', 'A for loop with cur = cur.next in its header is the same walk.', 'Traversing a linked list forwards.'),
      N(27, 'Adds the value of cur to the answer.', 'Going forwards from the head meets the values in list order.', 'push appends at the end in O(1).', 'unshift would cost O(n) per call.', 'Collecting values while walking.'),
      N(28, 'Steps cur to the next node.', 'The walk carries on towards the tail.', 'cur takes cur.next.', 'Nothing simpler continues the walk.', 'Advancing a walk.'),
      N(30, 'Returns every value of the list from head to tail.', 'The forward walk has reached null.', 'out holds the values in list order.', 'Returning a joined string would be harder to compare.', 'The end of a list-to-array conversion.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'At most n - 1 steps back and n steps forward, each O(1); apart from the answer array only one pointer is used.' },
  },
  teaching: {
    statement: 'You are handed one node of a doubly linked list, which may be anywhere in the list, not necessarily the head. Every node links to the node before it and the node after it, and all values are different. Return an array of all the values in the list, from the head to the tail.',
    inputFormat: 'values: the node values from head to tail, different whole numbers separated by commas. pos: the position (1 = head) of the node you are handed.',
    outputFormat: 'All node values from head to tail, as a list in square brackets like [a, b, c].',
    intuition: 'The prev links lead from any node back to the head, and the head is the one node with no prev. Once there, reading forwards is the ordinary list-to-array walk.',
    bruteForce: 'Start from the given value, walk back adding values at the front of the array, then walk forward adding at the back. Correct, but adding at the front shifts the array each time: O(n²).',
    optimal: 'Walk prev links to the head, then walk next links pushing values. O(n) time, O(1) extra memory besides the answer.',
    edgeCases: ['The given node is the head: the backward walk does not move.', 'The given node is the tail: the backward walk crosses the whole list.', 'A single node: the answer is just its value.'],
    mistakes: ['Reading only forwards from the given node and missing everything before it.', 'Walking back while collecting and forgetting to reverse that half.', 'Building the list without setting the prev links, so the walk back stops at once.'],
    hints: ['Which node of a doubly linked list has no previous node?', 'Can you find that node starting from any node?'],
    interview: 'Clarify that the given node may be anywhere. Then the answer is two walks: back to the head, forward to the tail. Mention that the unshift version looks linear but is quadratic.',
  },
  examples: [
    { name: 'Handed a middle node', raw: { values: '40, 7, 300, 12, 999', pos: '3' }, why: 'Two nodes lie before the given one and two after it, so both walks matter.' },
    { name: 'Handed the head', raw: { values: '5, 1, 8', pos: '1' }, why: 'No step back is needed; the answer is a plain forward walk.' },
    { name: 'Handed the tail', raw: { values: '600, 2, 75, 31', pos: '4' }, why: 'The walk back crosses the whole list and the forward walk after the given node is empty.' },
    { name: 'Single node', raw: { values: '1000', pos: '1' }, why: 'The smallest list: the answer is one value.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const pool = new Set<number>();
    while (pool.size < n) pool.add(randInt(rand, 1, rand() < 0.5 ? 20 : 1000));
    return { values: [...pool].join(', '), pos: S(randInt(rand, 1, n)) };
  },
});
