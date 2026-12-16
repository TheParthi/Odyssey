import type { LineNote, Parsed, Viz } from '../../../types.js';
import { fmtList } from '../../linked-list/kit.js';
import { N, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly values: number[];
  readonly m: number;
  readonly n: number;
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

/**
 * Draws every node reachable from `head` or from one of the marks. Nodes carry an `id` (their
 * label, standing in for a memory address), so a node cut out of the list keeps its identity and
 * is drawn detached while a mark still holds it.
 */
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

const header = solveNote(
  'builds the list, keeps m nodes, cuts the next n, repeats to the end, and returns the surviving values head first',
  'values (node i holds values[i]), m (nodes to keep) and n (nodes to cut)',
  'Writing the ListNode class in the listing shows what a node is: a value, a label and a link.',
  'Thinning a stream on a fixed pattern: keep every few samples, drop the next few.',
);

const build: LineNote[] = [
  N(2, 'Starts with an empty list: head is null.', 'Nodes are added at the front, so the list is built from the last value back to the first.', 'null means "no node yet"; each new node will point at the old head.', 'Appending at the tail would need a tail pointer as well.', 'Building a singly linked list from an array.'),
  N(3, 'Walks the values from the last one back to the first.', 'Adding each node at the front reverses the order, so going backwards keeps the values in order.', 'i runs from values.length - 1 down to 0.', 'Going forwards with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(4, 'Puts a new node holding values[i] in front of the current head.', 'The new node becomes the first node, linked to everything built so far.', 'new ListNode(value, i, head) runs the constructor; i becomes the node\'s label.', 'Setting next after creating the node takes two lines for the same effect.', 'Prepending to a singly linked list.'),
];

const nodeClass = (at: number): LineNote[] => [
  N(at, 'Declares the ListNode class used by every node.', 'A node is a value, a label and a link to the next node; nothing else is needed.', 'A constructor that stores the three fields; the class has no other methods.', 'Plain objects { val, id, next } would work; a class names the shape.', 'Defining the node type of a singly linked list.'),
  N(at + 1, 'Starts building one node from a value, a label and a link.', 'Every node in the list is made by this constructor.', 'Runs once for each new ListNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
  N(at + 2, 'Stores the node\'s value as val.', 'The value is what the answer reports for every surviving node.', 'An assignment to this.val.', 'A longer name would read well but val is the usual one.', 'Storing a node\'s payload.'),
  N(at + 3, 'Stores the node\'s label as id.', 'The label stands in for the node\'s memory address, so the picture can tell nodes with equal values apart.', 'An assignment to this.id; the original nodes get 0, 1, 2, ….', 'Real code would not need it: the object\'s identity already is its address.', 'Naming objects so a drawing can track them.'),
  N(at + 4, 'Stores the link to the following node as next.', 'The link is what joins separate nodes into one list, and what the cut rewires.', 'An assignment to this.next; null marks the last node.', 'undefined for "no next node" would make the null checks fail.', 'Storing a node\'s link.'),
];

const read = (at: number): LineNote[] => [
  N(at, 'Starts the output array that reports the final list.', 'The answer is given as the surviving values in order, head first.', 'An empty array literal, filled by the walk below.', 'Returning head itself would leave the reading to the caller.', 'Printing or checking any linked list.'),
  N(at + 1, 'Walks the final list from head until it runs out.', 'Every node still linked from head belongs to the answer.', 'p moves along next and stops at null.', 'A while loop with p = p.next inside does the same walk.', 'Any traversal of a singly linked list.'),
  N(at + 2, 'Adds the current node\'s value to the output.', 'The output must list the nodes in their linked order.', 'push appends, so out matches the list from head to tail.', 'Nothing simpler records one value per node.', 'Collecting values while walking.'),
  N(at + 4, 'Returns the values of the final list.', 'The walk reached null, so every surviving node has been recorded.', 'At least the first node always survives, because m is at least 1.', 'Returning head would be the linked-list form of the same answer.', 'The end of a list exercise.'),
];

export const deleteNNodesAfterMNodesOfALinkedList = problem<In, number[]>({
  id: 'delete-n-nodes-after-m-nodes-of-a-linked-list',
  title: 'Delete N Nodes After M Nodes of a Linked List',
  source: restCredit(519, 'Delete N Nodes After M Nodes of a Linked List', [
    tufPage('delete-n-nodes-after-m-nodes-of-a-linked-list', 'Delete N Nodes After M Nodes of a Linked List'),
    doocs(1474, 'Delete N Nodes After M Nodes of a Linked List'),
    leetcode('delete-n-nodes-after-m-nodes-of-a-linked-list', 1474, 'Delete N Nodes After M Nodes of a Linked List'),
  ]),
  family: 'linked-list',
  catalogueIds: ['t0519'],
  fields: [
    { name: 'values', label: 'Node values (head first)', hint: 'Whole numbers from 1 to 1000000, separated by commas. 1 to 12 of them.' },
    { name: 'm', label: 'Keep m', hint: 'A whole number from 1 to 12: how many nodes to keep in each round.' },
    { name: 'n', label: 'Cut n', hint: 'A whole number from 1 to 12: how many nodes to remove after the kept ones.' },
  ],
  limits: '1–12 nodes, values 1 to 1000000; m and n from 1 to 12. (The original allows up to 10,000 nodes and m, n up to 1000; twelve nodes keep every link visible.)',
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 1, max: 12, lo: 1, hi: 1000000 });
    if (!v.ok) return v;
    const m = intValue(raw['m'], 'm', 1, 12);
    if (!m.ok) return m;
    const n = intValue(raw['n'], 'n', 1, 12);
    if (!n.ok) return n;
    return { ok: true, input: { values: v.input, m: m.input, n: n.input } };
  },
  oracle({ values, m, n }) {
    return values.filter((_, i) => i % (m + n) < m);
  },
  format: (o) => fmtList(o),
  pic(v) {
    return listViz(v, ['cur', 'gone', 'p']);
  },
  brute: {
    name: 'Copy the survivors, build a fresh list',
    idea: 'Walk the list with a position counter. Position pos survives when pos % (m + n) < m, so copy those values into an array, then build a brand-new list from the array. Easy to check, but it spends O(n) extra memory and new nodes on a job that only needs a few links changed.',
    watch: ['i', 'head', 'kept', 'pos', 'cur', 'out', 'p', 'this.val', 'this.id', 'this.next'],
    pic(v) {
      return listViz(v, ['cur', 'p']);
    },
    listing: `function solve({ values, m, n }) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], i, head);
  }
  const kept = [];
  let pos = 0;
  for (let cur = head; cur !== null; cur = cur.next) {
    if (pos % (m + n) < m) {
      kept.push(cur.val);
    }
    pos++;
  }
  head = null;
  for (let i = kept.length - 1; i >= 0; i--) {
    head = new ListNode(kept[i], values.length + i, head);
  }
  const out = [];
  for (let p = head; p !== null; p = p.next) {
    out.push(p.val);
  }
  return out;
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
      N(6, 'Starts an empty array for the values that survive.', 'The brute force decides node by node and keeps a copy of each survivor.', 'An array literal that grows during the walk.', 'This array is the O(n) memory the in-place version avoids.', 'Filtering a list into a new container.'),
      N(7, 'Starts the position counter at 0 for the head.', 'Whether a node survives depends only on its position in the pattern.', 'pos grows by one per node.', 'Counting from 1 would need the test written as (pos - 1) % (m + n) < m.', 'Numbering nodes while walking a list.'),
      N(8, 'Walks the original list from head to the end.', 'Every node must be judged once.', 'cur follows next and stops at null.', 'A while loop is the same walk written differently.', 'Any full traversal of a linked list.'),
      N(9, 'Checks whether this position falls in a "keep" stretch.', 'The pattern repeats every m + n nodes, and the first m of each block survive.', 'pos % (m + n) is the place inside the current block, 0-based.', 'Two counters (kept so far, cut so far) give the same test without the remainder.', 'Repeating patterns: a remainder picks the place inside a cycle.'),
      N(10, 'Copies the surviving value into kept.', 'The survivors, in order, are exactly the answer.', 'push appends, so the order of the list is kept.', 'Keeping the nodes themselves would let them be re-linked instead of copied.', 'Collecting the items that pass a filter.'),
      N(12, 'Moves the position counter on to the next node.', 'The next node has the next position.', 'pos grows by one whether the node was kept or not.', 'Incrementing only inside the if would break the pattern.', 'Keeping a counter in step with a traversal.'),
      N(14, 'Drops the old list so a fresh one can be built.', 'The answer list is rebuilt from the copied survivors.', 'head becomes null; the old nodes are no longer used.', 'Reusing the old nodes is what the optimal approach does.', 'Array round-trips on linked data.'),
      N(15, 'Walks the survivors from the last one back to the first.', 'Each new node goes in front, so going backwards keeps the original order.', 'i runs from kept.length - 1 down to 0.', 'Building forwards would need a tail pointer.', 'Turning an array into a linked list.'),
      N(16, 'Creates a fresh node for kept[i] in front of the new head.', 'Each new node points at the part already rebuilt behind it.', 'The label values.length + i keeps new nodes apart from the old ones in the picture.', 'Linking the old surviving nodes would save these allocations.', 'Prepending to a singly linked list.'),
      ...read(18),
      ...nodeClass(24),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'One walk over the L nodes, one rebuild and one read-back; the copied survivors and the new nodes take O(L) extra memory.' },
  },
  optimal: {
    name: 'Skip m, cut n, in place',
    idea: 'Walk with one pointer. Step it m - 1 times so it rests on the last node to keep; send a second pointer n nodes further to find the first node after the cut; link the two and carry on from there. Only links change: no copies, O(1) extra memory.',
    watch: ['i', 'head', 'cur', 'k', 'gone', 'out', 'p', 'this.val', 'this.id', 'this.next'],
    listing: `function solve({ values, m, n }) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], i, head);
  }
  let cur = head;
  while (cur !== null) {
    for (let k = 1; k < m && cur !== null; k++) {
      cur = cur.next;
    }
    if (cur === null) {
      break;
    }
    let gone = cur.next;
    for (let k = 0; k < n && gone !== null; k++) {
      gone = gone.next;
    }
    cur.next = gone;
    cur = gone;
  }
  const out = [];
  for (let p = head; p !== null; p = p.next) {
    out.push(p.val);
  }
  return out;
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
      N(6, 'Puts cur on the head, the first node of the first "keep" stretch.', 'cur always sits at the start of a block of m nodes to keep.', 'cur refers to the same node as head.', 'A dummy node in front is not needed: the head itself is always kept, since m ≥ 1.', 'Starting a walk that rewires links.'),
      N(7, 'Keeps going while there is a block left to process.', 'Each pass handles one keep-then-cut block of m + n nodes.', 'Stops when cur runs off the end, either after a cut or inside a keep stretch.', 'A for loop over block numbers would need the list length first.', 'Processing a list in fixed-size blocks.'),
      N(8, 'Steps cur forward until it rests on the last node to keep.', 'The first node of the block is already under cur, so m - 1 more steps reach the last kept one.', 'k counts 1 … m - 1; the loop also stops if the list ends first.', 'Counting from 0 to m would overshoot onto the first node to cut.', 'Advancing a pointer a fixed number of steps.'),
      N(9, 'Moves cur to the next node.', 'This node is kept too, so cur just walks over it.', 'cur takes the value of cur.next.', 'Nothing simpler advances along a list.', 'One step along a singly linked list.'),
      N(11, 'Checks whether the list ended inside the keep stretch.', 'If it did, there is nothing left to cut and the work is done.', 'cur is null only when the list had fewer than m nodes left.', 'Skipping this check would crash on cur.next below.', 'Guarding a pointer before reading through it.'),
      N(12, 'Leaves the main loop: no nodes remain to cut.', 'Every remaining node was part of a keep stretch.', 'break jumps past the while loop to the read-back.', 'Setting a flag and testing it in the while would do the same with more code.', 'Stopping early when a walk runs out.'),
      N(14, 'Puts gone on the first node after the kept stretch.', 'This is the first node to be cut; gone will travel past all n of them.', 'gone starts at cur.next, which may be null.', 'Moving cur itself would lose the last kept node, whose link must change.', 'Using a second pointer to scout ahead.'),
      N(15, 'Moves gone past the n nodes to cut.', 'After n steps gone is the first node after the cut (or null).', 'k counts 0 … n - 1; the loop stops early if the list ends.', 'Unlinking each node one by one gives the same result with more writes.', 'Skipping a fixed number of nodes.'),
      N(16, 'Steps gone over one node that is being removed.', 'Each step passes one node that will no longer be linked.', 'gone takes the value of gone.next.', 'Nothing simpler advances a pointer.', 'One step along a singly linked list.'),
      N(18, 'Links the last kept node straight to the node after the cut.', 'This single link removes all n cut nodes from the list at once.', 'cur.next is overwritten with gone (null if the cut ran to the end).', 'In languages without garbage collection the cut nodes would be freed here.', 'Splicing a run of nodes out of a list.'),
      N(19, 'Moves cur to the start of the next block.', 'The node after the cut begins the next keep stretch.', 'cur takes gone; if gone is null the while loop ends.', 'Walking from cur again would revisit kept nodes.', 'Continuing a block-by-block walk.'),
      ...read(21),
      ...nodeClass(27),
    ],
    complexity: { time: 'O(L)', space: 'O(1)', reason: 'Every node is stepped over once by cur or by gone, so L nodes cost O(L) time; only two pointers and two counters are kept (the output array is only for display).' },
  },
  teaching: {
    statement: 'A singly linked list and two positive whole numbers m and n are given. Starting at the head, keep the first m nodes, remove the n nodes after them, keep the next m, remove the next n, and so on until the list ends. Return the head of the shortened list.',
    inputFormat: 'values: the node values from head to tail, separated by commas. m: how many nodes to keep each round. n: how many to remove after them.',
    outputFormat: 'The values of the shortened list from head to tail, written as a chain ending in null.',
    intuition: 'The list is a row of blocks, each m + n nodes long. In each block only one link matters: the one leaving the last kept node. Point it past the n cut nodes and the whole run disappears at once.',
    bruteForce: 'Copy the values whose position satisfies pos % (m + n) < m, then build a new list from them: O(L) time and O(L) extra memory for L nodes.',
    optimal: 'Walk m - 1 steps to the last kept node, scout n nodes further with a second pointer, link across, repeat: O(L) time, O(1) extra memory.',
    edgeCases: [
      'A single-node list: the head is always kept because m ≥ 1, so the answer is that node.',
      'The list ends inside a keep stretch: nothing is left to cut, so stop.',
      'The list ends inside a cut stretch: the last kept node must point to null.',
      'n larger than what is left: everything after the kept nodes goes.',
    ],
    mistakes: [
      'Stepping cur m times instead of m - 1, which lands on the first node that should be cut.',
      'Reading cur.next after cur has become null, when the list ends inside a keep stretch.',
      'Forgetting to set the last kept node\'s link to null when the cut reaches the end.',
    ],
    hints: [
      'In one block of m + n nodes, which single link has to change?',
      'Where should a pointer stop so it can change that link: on the last kept node, or the first cut one?',
    ],
    interview: 'Ask whether m and n are at least 1 (so the head always survives) and whether the list may be shorter than one block. Start from the position-remainder idea, then show the two-pointer splice with O(1) memory and walk through the "list ends while keeping" and "list ends while cutting" cases.',
  },
  examples: [
    { name: 'Keep 2, cut 1, three times', raw: { values: '7, 3, 9, 4, 8, 2, 6, 5, 1', m: '2', n: '1' }, why: 'Three full blocks: 9, 2 and 1 are cut, leaving 7 → 3 → 4 → 8 → 6 → 5.' },
    { name: 'Cut runs past the end', raw: { values: '12, 15, 11', m: '1', n: '4' }, why: 'Only the head survives; the cut asks for four nodes but just two remain.' },
    { name: 'Single node', raw: { values: '42', m: '2', n: '3' }, why: 'The list ends inside the first keep stretch, so the loop stops before any cut.' },
    { name: 'Ends while keeping', raw: { values: '5, 10, 15, 20, 25', m: '3', n: '1' }, why: '20 is cut; 25 starts a new keep stretch that runs out before m nodes.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, 12);
    const hi = rand() < 0.5 ? 9 : 1000000;
    const values = Array.from({ length: len }, () => randInt(rand, 1, hi));
    return { values: values.join(', '), m: String(randInt(rand, 1, rand() < 0.7 ? 4 : 12)), n: String(randInt(rand, 1, rand() < 0.7 ? 4 : 12)) };
  },
});
