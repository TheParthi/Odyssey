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
  'builds the list, removes every node whose value equals val and returns the values of what is left',
  'values (node i holds values[i], head first) and the bad value val',
  'Writing the ListNode class in the listing shows exactly what a node holds; solve plays the judge and builds the list first.',
  'Filtering a linked structure in place: dropping cancelled orders from a queue, muted users from a feed.',
);

const classNotes: LineNote[] = [
  N(2, 'Declares the ListNode class used by every node.', 'A node is a value plus a link to the next node; the id is only a label for the picture.', 'It is declared inside solve, before any node is made, and stores the fields; it has no other methods.', 'Plain objects { val, next } would work; a class names the shape.', 'Defining the node type of a singly linked list.'),
  N(3, 'Starts building one node from a value, an id and a link.', 'Every node in the list, original or new, is made by this constructor.', 'Runs once for each new ListNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
  N(4, 'Stores the node value as val.', 'val is what gets compared with the bad value.', 'An assignment to this.val.', 'Any name works; val is the usual one in list problems.', 'Storing a node payload.'),
  N(5, 'Stores the node label as id.', 'Copies of one node seen through different variables must be drawn as the same node.', 'An assignment to this.id: the input index, 100 + k for rebuilt nodes, -1 for the dummy.', 'Real list code has no id; it is here only for the picture and never read by the algorithm.', 'Tagging objects so they can be told apart in a display.'),
  N(6, 'Stores the link to the following node as next.', 'The link is what turns separate nodes into one list.', 'An assignment to this.next; null marks the last node.', 'undefined for "no next node" would break the null checks.', 'Storing a node link.'),
];

const buildNotes: LineNote[] = [
  N(9, 'Starts with an empty list: head is null.', 'Nodes are added at the front, so the list is built from the last value back to the first.', 'null means "no node yet"; each new node will point at the old head.', 'Appending at the tail would need a tail pointer as well.', 'Building a singly linked list from an array.'),
  N(10, 'Walks the values from the last one back to the first.', 'Adding each node at the front reverses the order, so going backwards keeps the input order.', 'i runs from values.length - 1 down to 0.', 'Going forwards with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(11, 'Puts a new node holding values[i] in front of the current head.', 'The new node becomes the first node, linked to everything built so far.', 'new ListNode(value, i, head) runs the constructor; the id i only lets the picture tell nodes apart.', 'Setting next after creating the node takes two lines for the same effect.', 'Prepending to a singly linked list.'),
];

const readNotes = (from: string): LineNote[] => [
  N(23, 'Starts the output array that reports the final list.', 'The answer is shown as the list values in order, head first; an empty list gives an empty array.', 'An empty array literal, filled by the walk below.', 'Returning the head node would make the answer harder to print and compare.', 'Reading a linked list back into an array.'),
  N(24, `Walks the final list from ${from} until it runs out.`, 'Every node still linked from the start belongs to the answer.', 'p moves along next and the loop stops at null; if every node was bad it stops at once.', 'A while loop with p = p.next inside is the same walk.', 'Traversing a singly linked list.'),
  N(25, 'Adds the value of the node under p to the output.', 'The output lists the surviving nodes in their linked order.', 'push appends, so out matches the list from head to tail.', 'Nothing simpler records one value per node.', 'Collecting values while walking.'),
  N(27, 'Returns the values of the cleaned list.', 'The walk reached null, so every surviving node has been recorded.', 'out holds the values head first, or nothing at all.', 'Returning the head itself is what a judge would take; values are easier to check here.', 'The end of a list exercise.'),
];

export const removeBadElementsInLinkedList = problem<In, number[]>({
  id: 'remove-bad-elements-in-linked-list',
  title: 'Remove bad elements in Linked List',
  source: restCredit(791, 'Remove bad elements in Linked List', [tufPage('remove-bad-elements-in-linked-list', 'Remove bad elements in Linked List')]),
  family: 'linked-list',
  catalogueIds: ['t0791'],
  fields: [
    { name: 'values', label: 'Node values (head first)', hint: 'Whole numbers from -10000 to 10000, separated by commas. 1 to 8 of them.' },
    { name: 'val', label: 'Bad value val', hint: 'A whole number from -10000 to 10000. Every node holding it is removed.' },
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
    return values.filter((x) => x !== val);
  },
  format: fmtList,
  pic: (v) => nodesPic(v, ['dummy', 'head'], ['head', 'prev', 'p', 'new']),
  brute: {
    name: 'Copy the good values, then rebuild',
    idea: 'Walk the list and copy every value that is not val into an array. Then build a brand-new list from that array. Correct and linear, but it spends O(n) memory on the copy and makes new nodes instead of unlinking the bad ones.',
    watch: ['i', 'head', 'cur', 'kept', 'fresh', 'p', 'out', 'this.val', 'this.id', 'this.next'],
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
  const kept = [];
  for (let cur = head; cur !== null; cur = cur.next) {
    if (cur.val !== val) {
      kept.push(cur.val);
    }
  }
  let fresh = null;
  for (let i = kept.length - 1; i >= 0; i--) {
    fresh = new ListNode(kept[i], 100 + i, fresh);
  }
  const out = [];
  for (let p = fresh; p !== null; p = p.next) {
    out.push(p.val);
  }
  return out;
}`,
    notes: [
      header,
      ...classNotes,
      ...buildNotes,
      N(13, 'Starts an empty array for the values that survive.', 'Only values different from val belong in the answer.', 'An array literal that grows with push.', 'This array is the O(n) memory the pointer version avoids.', 'Filtering into a new collection.'),
      N(14, 'Walks the list from head to the end.', 'Every node must be judged good or bad once.', 'cur follows next and the loop stops at null.', 'A while loop is the same walk written differently.', 'Any full traversal of a linked list.'),
      N(15, 'Checks whether this node is good (its value is not val).', 'Bad nodes are simply not copied, which is how they disappear.', 'A strict !== comparison of two whole numbers.', 'Testing === val and skipping with continue reads the same.', 'Keeping items that pass a test.'),
      N(16, 'Copies the good value into kept.', 'It belongs in the answer, in its original position among the survivors.', 'push keeps the survivors in list order.', 'unshift would reverse them.', 'Stable filtering.'),
      N(19, 'Starts the new list as empty.', 'A brand-new list is built from the surviving values.', 'fresh stays null if nothing survived, which is the empty answer.', 'Writing the values into the first k old nodes would also work but needs cutting the rest.', 'Rebuilding a list from an array.'),
      N(20, 'Walks the kept values from the last one back to the first.', 'Adding at the front reverses the order, so going backwards keeps it.', 'i runs from kept.length - 1 down to 0; an empty kept skips the loop.', 'Going forwards needs a tail pointer.', 'Prepending items to build a list in order.'),
      N(21, 'Puts a new node holding kept[i] in front of fresh.', 'The new node becomes the first node of the rebuilt list.', 'Its id is 100 + i so the picture keeps it apart from the old nodes.', 'Unlinking the bad old nodes instead is the optimal method.', 'Prepending to a singly linked list.'),
      ...readNotes('the new head fresh'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One walk to filter and one rebuild, each O(n); the kept array and the new nodes take O(n) memory.' },
  },
  optimal: {
    name: 'Dummy head and a trailing pointer',
    idea: 'Put a dummy node in front of the head so the head is no longer special. Keep prev on the last node known to stay. If the node after prev is bad, skip it by linking prev past it; otherwise move prev forward. One pass, no copies, O(1) extra memory.',
    watch: ['i', 'head', 'dummy', 'prev', 'p', 'out', 'this.val', 'this.id', 'this.next'],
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
  const dummy = new ListNode(0, -1, head);
  let prev = dummy;
  while (prev.next !== null) {
    if (prev.next.val === val) {
      prev.next = prev.next.next;
    } else {
      prev = prev.next;
    }
  }
  head = dummy.next;
  const out = [];
  for (let p = head; p !== null; p = p.next) {
    out.push(p.val);
  }
  return out;
}`,
    notes: [
      header,
      ...classNotes,
      ...buildNotes,
      N(13, 'Makes a dummy node that points at the head.', 'If the head itself is bad it must be removed too; with a node in front of it, that is the same skip as any other node.', 'A throwaway node with id -1 whose next is head.', 'Without it, a separate loop must first drop bad nodes from the front.', 'Sentinel (dummy) heads for deletions.'),
      N(14, 'Puts prev on the dummy.', 'prev is always a node that stays; the node after it is the one being judged.', 'Starts on the dummy, which is never removed.', 'Judging cur directly would need a second pointer to unlink it.', 'The trailing pointer of a deletion walk.'),
      N(15, 'Keeps going while there is a node after prev to judge.', 'When prev.next is null every node has been judged.', 'The test reads one link and has no side effects.', 'Looping on a cur pointer needs both prev and cur updated together.', 'Deletion walks that look one node ahead.'),
      N(16, 'Checks whether the node after prev is bad.', 'A bad node must be unlinked; a good one becomes the new prev.', 'Compares prev.next.val with val.', 'Checking prev.val would judge a node that is already kept.', 'Looking one node ahead before deciding.'),
      N(17, 'Unlinks the bad node by linking prev to the node after it.', 'The bad node is no longer reachable from the list.', 'prev.next jumps over one node; prev stays, because the new next must be judged too.', 'Moving prev forward here would skip judging the node that just slid in, missing runs of bad values.', 'Deleting from a singly linked list.'),
      N(19, 'Moves prev onto the good node.', 'That node stays in the list, so the next judgement is about the node after it.', 'prev takes prev.next.', 'Moving prev also after a removal is the classic bug with two bad nodes in a row.', 'Advancing a trailing pointer.'),
      N(22, 'Takes the real head from the dummy.', 'The old head may have been bad; the dummy always points at the first survivor, or null.', 'head takes dummy.next.', 'Returning the old head would bring a removed node back.', 'Unwrapping a dummy head.'),
      ...readNotes('the new head'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each node is judged once and either skipped or passed; only one dummy node and a pointer are added (the output array is just for display).' },
  },
  teaching: {
    statement: 'A singly linked list and a value val are given. A node is bad when its value equals val. Remove every bad node, keep the other nodes in their order, and return the head of what remains (which may be an empty list).',
    inputFormat: 'values: the node values from head to tail, as whole numbers separated by commas. val: the bad value, a whole number.',
    outputFormat: 'The values of the remaining list from head to tail, written as "a → b → … → null", or "empty list".',
    intuition: 'Removing a node from a singly linked list means changing the link of the node before it. So walk with a pointer on the last node that stays and look one step ahead. A dummy node in front gives the head a "node before it" too.',
    bruteForce: 'Copy the values that are not val into an array and build a fresh list from it: O(n) time, O(n) extra memory.',
    optimal: 'Dummy head plus a trailing pointer prev: skip prev.next while it is bad, otherwise advance prev. O(n) time, O(1) extra memory.',
    edgeCases: ['The head is bad, maybe several times in a row: the answer starts later.', 'Every node is bad: the answer is the empty list.', 'No node is bad: the list comes back unchanged.', 'A single-node list, bad or good.', 'Negative values and a negative val.'],
    mistakes: ['Advancing prev right after removing a node, which misses the second of two bad nodes in a row.', 'Handling the head separately and forgetting that several bad nodes can lead the list.', 'Returning the old head after it was removed.'],
    hints: ['To unlink a node you need the node before it. What sits before the head?', 'After skipping a bad node, has the new prev.next been checked yet?'],
    interview: 'Point out the head case first, then reach for a dummy node to remove it. Mention that in languages without garbage collection the removed nodes must also be freed.',
  },
  examples: [
    { name: 'Bad head, bad run and bad tail', raw: { values: '5, 2, 5, 5, 8, 5', val: '5' }, why: 'The head is bad, two bad nodes sit side by side and the last node is bad: only 2 and 8 survive.' },
    { name: 'Nothing to remove', raw: { values: '4, -1, 6', val: '9' }, why: 'No node equals val, so the list is unchanged and only the "advance prev" branch runs.' },
    { name: 'Every node is bad', raw: { values: '-3, -3', val: '-3' }, why: 'All nodes go and the answer is the empty list; values and val are negative.' },
    { name: 'Single good node', raw: { values: '7', val: '0' }, why: 'The smallest list, where the only node stays.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const span = rand() < 0.6 ? 3 : 10000;
    const values = Array.from({ length: n }, () => randInt(rand, -span, span));
    const pick = values[randInt(rand, 0, n - 1)] ?? 0;
    const val = rand() < 0.7 ? pick : randInt(rand, -span, span);
    return { values: values.join(', '), val: S(val) };
  },
});
