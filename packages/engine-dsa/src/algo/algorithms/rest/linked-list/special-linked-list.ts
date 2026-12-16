import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, intList, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly values: number[];
  readonly val: number;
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
  'builds the list, moves every node whose value is below val in front of the others (both groups keeping their order) and returns the values of the new list',
  'values (node i holds values[i], head first) and the threshold val',
  'Writing the ListNode class in the listing shows exactly what a node holds; solve plays the judge and builds the list first.',
  'Stable partitioning: splitting a queue or a log into "urgent" and "the rest" without reordering either part.',
);

const buildNotes: LineNote[] = [
  N(9, 'Starts with an empty list: head is null.', 'Nodes are added at the front, so the list is built from the last value back to the first.', 'null means "no node yet"; each new node will point at the old head.', 'Appending at the tail would need a tail pointer as well.', 'Building a singly linked list from an array.'),
  N(10, 'Walks the values from the last one back to the first.', 'Adding each node at the front reverses the order, so going backwards keeps the input order.', 'i runs from values.length - 1 down to 0.', 'Going forwards with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(11, 'Puts a new node holding values[i] in front of the current head.', 'The new node becomes the first node, linked to everything built so far.', 'new ListNode(value, i, head) runs the constructor; the id i only lets the picture tell nodes apart.', 'Setting next after creating the node takes two lines for the same effect.', 'Prepending to a singly linked list.'),
];

const classNotes = (at: number): LineNote[] => [
  N(at, 'Declares the ListNode class used by every node.', 'A node is a value plus a link to the next node; the id is only a label for the picture.', 'It is declared inside solve, before any node is made, and stores the fields; it has no other methods.', 'Plain objects { val, next } would work; a class names the shape.', 'Defining the node type of a singly linked list.'),
  N(at + 1, 'Starts building one node from a value, an id and a link.', 'Every node in the list, original or new, is made by this constructor.', 'Runs once for each new ListNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
  N(at + 2, 'Stores the node value as val.', 'val is what the partition compares with the threshold.', 'An assignment to this.val.', 'Any name works; val is the usual one in list problems.', 'Storing a node payload.'),
  N(at + 3, 'Stores the node label as id.', 'Copies of one node seen through different variables must be drawn as the same node.', 'An assignment to this.id: the input index, or 100 + k for nodes made later.', 'Real list code has no id; it is here only for the picture and never read by the algorithm.', 'Tagging objects so they can be told apart in a display.'),
  N(at + 4, 'Stores the link to the following node as next.', 'The link is what turns separate nodes into one list.', 'An assignment to this.next; null marks the last node.', 'undefined for "no next node" would break the null checks.', 'Storing a node link.'),
];

const readNotes = (at: number, from: string): LineNote[] => [
  N(at, 'Starts the output array that reports the final list.', 'The answer is shown as the list values in order, head first.', 'An empty array literal, filled by the walk below.', 'Returning the head node would make the answer harder to print and compare.', 'Reading a linked list back into an array.'),
  N(at + 1, `Walks the final list from ${from} until it runs out.`, 'Every node still linked from the start belongs to the answer.', 'p moves along next and the loop stops at null.', 'A while loop with p = p.next inside is the same walk.', 'Traversing a singly linked list.'),
  N(at + 2, 'Adds the value of the node under p to the output.', 'The output lists the nodes in their linked order.', 'push appends, so out matches the list from head to tail.', 'Nothing simpler records one value per node.', 'Collecting values while walking.'),
  N(at + 4, 'Returns the values of the rearranged list.', 'The walk reached null, so every node has been recorded.', 'out holds the values head first.', 'Returning the head itself is what a judge would take; values are easier to check here.', 'The end of a list exercise.'),
];

/** The answer by filtering the plain array twice: no nodes, no links. */
function partitioned(values: ReadonlyArray<number>, val: number): number[] {
  return [...values.filter((x) => x < val), ...values.filter((x) => x >= val)];
}

export const specialLinkedList = problem<In, number[]>({
  id: 'special-linked-list',
  title: 'Special Linked List',
  source: restCredit(789, 'Special Linked List', [tufPage('special-linked-list', 'Special Linked List')]),
  family: 'linked-list',
  catalogueIds: ['t0789'],
  fields: [
    { name: 'values', label: 'Node values (head first)', hint: 'Whole numbers from -10000 to 10000, separated by commas. 1 to 8 of them.' },
    { name: 'val', label: 'Threshold val', hint: 'A whole number from -10000 to 10000. Nodes below it move to the front.' },
  ],
  limits: '1–8 nodes, values -10000 to 10000; val from -10000 to 10000. (The original allows up to 100,000 nodes; eight keeps every link visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['values'], 'values', { min: 1, max: 8, lo: -10000, hi: 10000 });
    if (!a.ok) return a;
    const k = intValue(raw['val'], 'val', -10000, 10000);
    if (!k.ok) return k;
    return { ok: true, input: { values: a.input, val: k.input } };
  },
  oracle({ values, val }) {
    return partitioned(values, val);
  },
  format: fmtList,
  pic: (v) => nodesPic(v, ['head'], ['head', 'cur', 'low', 'high', 'p', 'new']),
  brute: {
    name: 'Copy into two arrays, then rebuild',
    idea: 'Walk the list once, copying each value into a "small" array (below val) or a "big" array (val or more). Join the two arrays and build a brand-new list from them. Easy to get right, but it copies every value and makes n new nodes.',
    watch: ['i', 'head', 'cur', 'small', 'big', 'order', 'fresh', 'p', 'out', 'this.val', 'this.id', 'this.next'],
    pic: (v) => nodesPic(v, ['fresh', 'head'], ['head', 'cur', 'fresh', 'p', 'new']),
    listing: `function solve({ values, val }) {
  class ListNode {
    constructor(value, id, next) {
      this.val = value;
      this.id = id;
      this.next = next;
    }
  }
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], i, head);
  }
  const small = [];
  const big = [];
  for (let cur = head; cur !== null; cur = cur.next) {
    if (cur.val < val) {
      small.push(cur.val);
    } else {
      big.push(cur.val);
    }
  }
  const order = small.concat(big);
  let fresh = null;
  for (let i = order.length - 1; i >= 0; i--) {
    fresh = new ListNode(order[i], 100 + i, fresh);
  }
  const out = [];
  for (let p = fresh; p !== null; p = p.next) {
    out.push(p.val);
  }
  return out;
}`,
    notes: [
      header,
      ...buildNotes,
      N(13, 'Starts an empty array for the values below val.', 'These values must come first in the answer, in the order they are met.', 'An array literal that grows with push.', 'Two arrays cost O(n) extra memory, which the pointer version avoids.', 'Splitting items into two groups by a test.'),
      N(14, 'Starts an empty array for the values at or above val.', 'These values come after all the small ones, also in their original order.', 'A second array literal.', 'Pushing everything into one array and sorting by a key would not keep the order as simply.', 'Splitting items into two groups by a test.'),
      N(15, 'Walks the list from head to the end.', 'Every node must be put into one of the two groups.', 'cur follows next and the loop stops at null.', 'A while loop is the same walk written differently.', 'Any full traversal of a linked list.'),
      N(16, 'Checks whether this node value is below val.', 'Strictly smaller values go first; a value equal to val stays in the second group.', 'One comparison with the threshold.', 'Using <= would move values equal to val to the front, which the task does not want.', 'Classifying an item by a threshold.'),
      N(17, 'Copies the value into the small group.', 'It belongs in front of every big value.', 'push keeps the small values in the order they were met.', 'unshift would reverse the group.', 'Stable grouping: order inside a group is kept.'),
      N(19, 'Copies the value into the big group.', 'It belongs after every small value.', 'push keeps the big values in the order they were met.', 'Dropping it would lose a node from the answer.', 'Stable grouping: order inside a group is kept.'),
      N(22, 'Joins the two groups: small values, then big values.', 'That is exactly the order the new list must have.', 'concat makes one new array from both.', 'Spread syntax [...small, ...big] does the same.', 'Concatenating groups after a split.'),
      N(23, 'Starts the new list as empty.', 'A brand-new list is built from the joined values.', 'fresh is null until the first new node exists.', 'Writing the values back into the old nodes would avoid new nodes; it is still O(n) memory for the arrays.', 'Rebuilding a list from an array.'),
      N(24, 'Walks the joined values from the last one back to the first.', 'Adding at the front reverses the order, so going backwards keeps it.', 'i runs from order.length - 1 down to 0.', 'Going forwards needs a tail pointer.', 'Prepending items to build a list in order.'),
      N(25, 'Puts a new node holding order[i] in front of fresh.', 'The new node becomes the first node of the rebuilt list.', 'Its id is 100 + i so the picture keeps it apart from the old nodes.', 'Reusing the old nodes is what the optimal method does instead.', 'Prepending to a singly linked list.'),
      ...readNotes(27, 'the new head fresh'),
      ...classNotes(2),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One walk to split the values, one join and one rebuild, each O(n); the two arrays and the n new nodes take O(n) memory.' },
  },
  optimal: {
    name: 'Two dummy heads, re-link in one pass',
    idea: 'Keep two growing lists behind dummy heads: one for nodes below val, one for the rest. Walk the original list once and hang each node after the tail of its group. Finally end the second group with null and hang it after the first. Only links change; no node is copied.',
    watch: ['i', 'head', 'lowDummy', 'highDummy', 'low', 'high', 'cur', 'p', 'out', 'this.val', 'this.id', 'this.next'],
    listing: `function solve({ values, val }) {
  class ListNode {
    constructor(value, id, next) {
      this.val = value;
      this.id = id;
      this.next = next;
    }
  }
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], i, head);
  }
  const lowDummy = new ListNode(0, -1, null);
  const highDummy = new ListNode(0, -2, null);
  let low = lowDummy;
  let high = highDummy;
  let cur = head;
  while (cur !== null) {
    if (cur.val < val) {
      low.next = cur;
      low = cur;
    } else {
      high.next = cur;
      high = cur;
    }
    cur = cur.next;
  }
  high.next = null;
  low.next = highDummy.next;
  head = lowDummy.next;
  const out = [];
  for (let p = head; p !== null; p = p.next) {
    out.push(p.val);
  }
  return out;
}`,
    notes: [
      header,
      ...buildNotes,
      N(13, 'Makes a dummy head for the group of values below val.', 'With a dummy in front, hanging the first small node needs no special "is the group empty?" case.', 'A throwaway node with id -1; its next will be the first small node.', 'Tracking a real head that starts as null needs an extra if on every append.', 'Building a list with a sentinel (dummy) head.'),
      N(14, 'Makes a dummy head for the group of values at or above val.', 'Same reason: the first big node is appended like every other one.', 'A second throwaway node with id -2.', 'One dummy plus an index of the split point would be harder to follow.', 'Building two lists at once with dummy heads.'),
      N(15, 'Points low, the tail of the small group, at its dummy.', 'The small group is empty, so its last node is the dummy itself.', 'low will always be the last node of the small group.', 'Walking to the end of the group on each append would cost O(n) per node.', 'Keeping a tail pointer for O(1) appends.'),
      N(16, 'Points high, the tail of the big group, at its dummy.', 'The big group also starts empty.', 'high will always be the last node of the big group.', 'Same trade-off as low: a tail pointer avoids walking.', 'Keeping a tail pointer for O(1) appends.'),
      N(17, 'Puts cur on the first node of the original list.', 'cur is the node being placed on each pass.', 'cur starts on the same node as head.','A for loop would hide that cur.next is read after cur is re-hung.', 'Starting a re-linking walk.'),
      N(18, 'Keeps going while there is a node left to place.', 'Every node must join exactly one of the two groups.', 'Stops when cur becomes null after the last node.', 'Counting n passes would ignore the links.', 'Traversing a list while changing links.'),
      N(19, 'Checks whether this node value is below val.', 'Strictly smaller values go to the front group; equal values stay in the back group.', 'One comparison with the threshold.', 'Using <= would move values equal to val to the front.', 'Classifying a node by a threshold.'),
      N(20, 'Hangs cur after the tail of the small group.', 'Appending at the tail keeps the small nodes in their original order.', 'The tail node link now points at cur.', 'Inserting after the dummy instead would reverse the group.', 'Appending to a singly linked list by its tail.'),
      N(21, 'Makes cur the new tail of the small group.', 'The next small node must go after this one.', 'low now refers to cur.', 'Forgetting this would hang every small node after the dummy, losing all but the last.', 'Advancing a tail pointer.'),
      N(23, 'Hangs cur after the tail of the big group.', 'Appending at the tail keeps the big nodes in their original order.', 'The tail node link now points at cur.', 'Inserting at the front would reverse the group.', 'Appending to a singly linked list by its tail.'),
      N(24, 'Makes cur the new tail of the big group.', 'The next big node must go after this one.', 'high now refers to cur.', 'Without it the big group would keep only its last node.', 'Advancing a tail pointer.'),
      N(26, 'Steps cur to the following node of the original list.', 'cur.next has not been changed yet: only the tail node link was set, never cur own link.', 'cur takes cur.next.', 'Saving cur.next first is the safe habit when cur own link might change.', 'Advancing a walk while re-linking.'),
      N(28, 'Ends the big group with null.', 'Its last node may still point at an old neighbour from the small group, which would make a loop.', 'The tail link of the big group is cleared.', 'Skipping this is the classic bug of this problem: a cycle in the output.', 'Terminating a list built by re-linking.'),
      N(29, 'Hangs the big group after the small group.', 'The answer is all small nodes, then all big nodes.', 'The small tail link gets the first real big node (null if that group is empty).', 'Linking to highDummy itself would put the dummy into the answer.', 'Joining two lists through their dummy heads.'),
      N(30, 'Makes the first real small node the new head.', 'The answer starts after the small dummy; if no node was small, this is already the first big node.', 'head takes lowDummy.next.', 'Returning lowDummy would include the dummy in the answer.', 'Unwrapping a dummy head.'),
      ...readNotes(31, 'the new head'),
      ...classNotes(2),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each node is visited and re-hung once; only two dummy nodes and a few pointers are added (the output array is just for display).' },
  },
  teaching: {
    statement: 'A singly linked list and a number val are given. Rearrange the nodes so that every node whose value is smaller than val comes before every node whose value is val or larger. Inside each of the two groups the nodes keep the order they had. Return the head of the rearranged list.',
    inputFormat: 'values: the node values from head to tail, as whole numbers separated by commas. val: the threshold, a whole number.',
    outputFormat: 'The values of the rearranged list from head to tail, written as "a → b → … → null".',
    intuition: 'The answer is two lists glued together: the "below val" nodes and the "the rest" nodes, each in its old order. Build both at once while walking, by appending each node to the tail of its own group, then glue the second after the first.',
    bruteForce: 'Copy the values into two arrays by the test, join them and build a fresh list: O(n) time, but O(n) extra memory and n new nodes.',
    optimal: 'Two dummy heads with a tail pointer each; hang every node after its group tail, end the second group with null, link the groups. O(n) time, O(1) extra memory.',
    edgeCases: ['A single node: the list is already arranged.', 'Every value below val, or none below val: the order does not change at all.', 'A value equal to val belongs to the second group, not the first.', 'Negative values and a negative val work the same way.'],
    mistakes: ['Forgetting to set the last big node next to null, which leaves a cycle.', 'Inserting at the front of a group, which reverses it and breaks the kept order.', 'Using <= so that values equal to val jump to the front.'],
    hints: ['What if you built two separate lists while walking and joined them at the end?', 'A dummy node at the start of each list removes the "first node" special case.', 'After the walk, what might the last node of the second list still point to?'],
    interview: 'Ask whether the order inside each group must be kept (here it must) and whether equal values go first or second. Start with the two-array copy, then show the two-dummy relink and point out the null terminator.',
  },
  examples: [
    { name: 'Mixed values with a repeat', raw: { values: '7, -3, 12, 4, -8, 9, 4', val: '5' }, why: 'Small and big nodes alternate, so both groups grow and their order must be kept: -3, 4, -8, 4 then 7, 12, 9.' },
    { name: 'Everything below val', raw: { values: '2, 1, 3', val: '10' }, why: 'Only the first group is used; the big group stays empty and the list comes back unchanged.' },
    { name: 'Equal to val counts as big', raw: { values: '6, 6, 8', val: '6' }, why: 'No value is strictly below 6, so nothing moves; this checks the strict comparison.' },
    { name: 'Single negative node', raw: { values: '-42', val: '-100' }, why: 'The smallest list, with negative numbers on both sides of the test.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const span = rand() < 0.5 ? 9 : 10000;
    const values = Array.from({ length: n }, () => randInt(rand, -span, span));
    const val = randInt(rand, -span, span);
    return { values: values.join(', '), val: S(val) };
  },
});
