import type { LineNote, Parsed, Viz } from '../../../types.js';
import { writeLevelTree, type TreeNode } from '../../../inputs.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node as the listing sees it; `id` is its level-order position, used only by the picture. */
interface Node {
  val: number;
  left: Node | null;
  right: Node | null;
  id: number;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: Node | null;
  readonly shape: ReadonlyArray<Shape>;
}

/** The finished ring read both ways: plain values, so the answer has no pointer cycles. */
interface Out {
  readonly forward: number[];
  readonly backward: number[];
}

const MAX_NODES = 9;

/** Real nodes (with level-order ids) and their shape from a level array. */
function build(level: Level): In {
  const slots = level.map((v): Node | null => (v === null ? null : { val: v, left: null, right: null, id: 0 }));
  let k = 1;
  for (let i = 0; i < slots.length && k < slots.length; i++) {
    const n = slots[i];
    if (n === null || n === undefined) continue;
    n.left = slots[k] ?? null;
    n.right = slots[k + 1] ?? null;
    k += 2;
  }
  const nodes = slots.filter((n): n is Node => n !== null);
  nodes.forEach((n, i) => {
    n.id = i;
  });
  const shape = nodes.map((n) => ({ id: n.id, value: n.val, left: n.left === null ? null : n.left.id, right: n.right === null ? null : n.right.id }));
  return { root: slots[0] ?? null, shape };
}

/** Values in left-root-right order, read from the shape. */
function inorderValues(shape: ReadonlyArray<Shape>): number[] {
  const out: number[] = [];
  const walk = (id: number | null): void => {
    if (id === null) return;
    const s = shape[id];
    if (s === undefined) return;
    walk(s.left);
    out.push(s.value);
    walk(s.right);
  };
  walk(shape.length > 0 ? 0 : null);
  return out;
}

/** A random search tree: distinct values inserted one by one. */
function randomBst(rand: () => number, n: number, lo: number, hi: number): string {
  if (n === 0) return 'null';
  const vals = new Set<number>();
  while (vals.size < n) vals.add(randInt(rand, lo, hi));
  let root: TreeNode | null = null;
  for (const v of vals) {
    const fresh: TreeNode = { val: v, left: null, right: null };
    if (root === null) {
      root = fresh;
      continue;
    }
    let at: TreeNode = root;
    for (;;) {
      const side = v < at.val ? 'left' : 'right';
      const next: TreeNode | null = at[side];
      if (next === null) {
        at[side] = fresh;
        break;
      }
      at = next;
    }
  }
  return writeLevelTree(root);
}

const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);

function picture(v: Vars, input: In): Viz {
  const cur = v['cur.id'];
  const node = v['node.id'];
  const prev = v['prev.id'];
  const at = typeof cur === 'number' ? cur : typeof node === 'number' ? node : null;
  const rows = [nums(v['forward']), nums(v['backward'])].filter((r) => r.length > 0);
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: at,
    visited: typeof prev === 'number' ? [prev] : [],
    queue: [],
    output: rows,
  };
}

/** Notes for the shared reading of the finished ring, which starts at line `w`. */
function walkNotes(w: number): LineNote[] {
  return [
    N(w, 'Puts cur on the head, the smallest value.', 'The forward reading starts at the front of the ring.', 'head was set when the ring was built.', 'Starting at the root would begin in the middle of the order.', 'Starting a walk around a circular list.'),
    N(w + 1, 'Records the head\'s value first.', 'In a ring the loop test "back at head" is true at the start, so the head is taken before the loop.', 'push adds cur.val to forward.', 'A do-while loop would do this, but the listing rules keep to plain while.', 'Walking a circular list once.'),
    N(w + 2, 'Moves cur to the next node.', 'right now means "next in the ring".', 'Follows the link just built.', 'Following left would walk backwards.', 'Advancing along a linked list.'),
    N(w + 3, 'Keeps going until cur comes back to the head.', 'A circular list has no null; returning to the start is the end.', 'Compares node identity with head.', 'Testing for null would loop forever on a ring.', 'Stopping condition for circular lists.'),
    N(w + 4, 'Records this node\'s value.', 'Values come out in increasing order if the links are right.', 'push adds cur.val to forward.', 'Collecting nodes instead of values would keep the cycles in the answer.', 'Reading a list into an array.'),
    N(w + 5, 'Moves cur to the next node.', 'The walk goes once round the ring.', 'Follows the right link.', 'A counter-based loop also works but does not prove the ring closes.', 'Advancing along a linked list.'),
    N(w + 7, 'Puts cur on the head\'s previous node.', 'In a correct ring that is the tail, the largest value.', 'Reads head.left, the link that closes the ring backwards.', 'Starting at the last forward node would not test head.left at all.', 'Reaching the tail of a circular list in one step.'),
    N(w + 8, 'Walks back once per value read forward.', 'The backward reading must have the same length.', 'k counts from 0 to forward.length - 1.', 'Walking back until reaching the tail again also works.', 'A counted walk around a ring.'),
    N(w + 9, 'Records this node\'s value.', 'Values should come out in decreasing order.', 'push adds cur.val to backward.', 'unshift would rebuild the forward order and test nothing new.', 'Reading a list into an array.'),
    N(w + 10, 'Moves cur to the previous node.', 'left now means "previous in the ring".', 'Follows the left link.', 'Following right would walk forwards again.', 'Walking a doubly linked list backwards.'),
    N(w + 12, 'Returns both readings of the ring.', 'Two plain arrays show the order and prove both link directions.', 'An object holding forward and backward.', 'Returning the head node would hand back a structure full of cycles.', 'Reporting a linked structure as plain data.'),
  ];
}

const header = solveNote(
  'rewires a search tree into a sorted circular doubly linked list (left = previous, right = next) and reports it read both ways',
  'root (the top of the search tree, or null; its nodes are reused, no new nodes are made)',
  'A plain function with a recursive helper; the ring is read out as plain values at the end because nodes in a ring point at each other.',
  'Turning an ordered tree into a ring you can step around in either direction, like a playlist on repeat.',
);

export const convertBinarySearchTreeToSortedDoublyLinkedList = problem<In, Out>({
  id: 'convert-binary-search-tree-to-sorted-doubly-linked-list',
  title: 'Convert Binary Search Tree to Sorted Doubly Linked List',
  source: restCredit(488, 'Convert Binary Search Tree to Sorted Doubly Linked List', [
    tufPage('convert-binary-search-tree-to-sorted-doubly-linked-list', 'Convert Binary Search Tree to Sorted Doubly Linked List'),
    doocs(426, 'Convert Binary Search Tree to Sorted Doubly Linked List'),
    leetcode('convert-binary-search-tree-to-sorted-doubly-linked-list', 426, 'Convert Binary Search Tree to Sorted Doubly Linked List'),
  ]),
  family: 'tree',
  catalogueIds: ['t0488'],
  fields: [
    {
      name: 'tree',
      label: 'Search tree, level by level',
      hint: `Values row by row, null for a missing child: 23, 11, 36, 4, 17. Smaller values go left, larger go right, no repeats. 0–${S(MAX_NODES)} nodes, each from -99 to 99. Write null for an empty tree.`,
    },
  ],
  limits: `0–${S(MAX_NODES)} nodes with distinct values from -99 to 99. (The original allows 2000 nodes with values from -1000 to 1000.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 0, max: MAX_NODES });
    if (!t.ok) return t;
    const input = build(t.input);
    const vals = inorderValues(input.shape);
    for (let k = 1; k < vals.length; k++) {
      if ((vals[k] ?? 0) <= (vals[k - 1] ?? 0)) return err('tree', 'This is not a search tree: every left value must be smaller and every right value larger, with no repeats.');
    }
    return { ok: true, input };
  },
  oracle({ shape }) {
    const forward = inorderValues(shape);
    return { forward, backward: [...forward].reverse() };
  },
  format(o) {
    if (o.forward.length === 0 && o.backward.length === 0) return 'empty list';
    return `forward: ${o.forward.map(S).join(' → ')} → (back to ${S(o.forward[0] ?? 0)}); backward: ${o.backward.map(S).join(' → ')} → (back to ${S(o.backward[0] ?? 0)})`;
  },
  pic: picture,
  brute: {
    name: 'Collect the nodes in order, then link them in a ring',
    idea: 'Walk the tree in order (left, node, right) and put every node in an array; in a search tree that is sorted order. Then link each node to its neighbours in the array, wrapping the last back to the first and the first back to the last. Simple, but the array costs O(n) extra memory.',
    watch: ['node.id', 'node.val', 'order.length', 'k', 'cur.id', 'cur.val', 'forward', 'backward'],
    listing: `function solve({ root }) {
  const order = [];
  const forward = [];
  const backward = [];
  let head = null;
  let cur = null;
  let k = 0;
  function inorder(node) {
    if (node === null) {
      return;
    }
    inorder(node.left);
    order.push(node);
    inorder(node.right);
  }
  inorder(root);
  if (order.length === 0) {
    return { forward, backward };
  }
  for (k = 0; k < order.length; k++) {
    order[k].right = order[(k + 1) % order.length];
    order[k].left = order[(k + order.length - 1) % order.length];
  }
  head = order[0];
  cur = head;
  forward.push(cur.val);
  cur = cur.right;
  while (cur !== head) {
    forward.push(cur.val);
    cur = cur.right;
  }
  cur = head.left;
  for (k = 0; k < forward.length; k++) {
    backward.push(cur.val);
    cur = cur.left;
  }
  return { forward, backward };
}`,
    notes: [
      header,
      N(2, 'Makes order, the nodes in sorted order.', 'Collecting first keeps the linking step simple and separate.', 'An empty array the in-order walk fills with node objects.', 'Linking during the walk removes this array; that is the optimal version.', 'Two-pass algorithms: gather, then rebuild.'),
      N(3, 'Makes forward, the values read from head around the ring.', 'The answer is reported as plain values because the nodes form a cycle.', 'Filled by the forward walk at the end.', 'Returning the head node would return a structure with cycles.', 'Checking a linked structure by reading it out.'),
      N(4, 'Makes backward, the values read from the tail going left.', 'Reading back proves the previous links are right too.', 'Filled by the backward walk at the end.', 'Checking only forward would miss a wrong left link.', 'Verifying both directions of a doubly linked list.'),
      N(5, 'Declares head, the node with the smallest value.', 'The ring is entered and read from its smallest value.', 'Set once the nodes are linked.', 'Reading order[0] everywhere also works but hides the meaning.', 'Naming the entry point of a list.'),
      N(6, 'Declares cur, the node the reading walks are on.', 'Declared up front so it exists, as null, at every step.', 'Stays null until the ring is finished.', 'Declaring it just before the walks costs the tracer at every earlier step.', 'Pointers used by a later traversal.'),
      N(7, 'Declares k, a position counter.', 'Used by the linking loop and by the backward walk.', 'Starts at 0; each for loop resets it.', 'Two separate let declarations inside the loops would hide it from the panel.', 'Loop counters shown across passes.'),
      N(8, 'Declares inorder, the left-node-right walk.', 'In a search tree that walk meets values in increasing order.', 'Recursive: the left subtree, the node, the right subtree.', 'An explicit stack does the same without recursion.', 'Reading a search tree in sorted order.'),
      N(9, 'Checks for a missing child.', 'An empty subtree adds nothing.', 'A strict comparison with null.', 'Checking children before each call adds two tests per node.', 'The base case of tree recursion.'),
      N(10, 'Returns from an empty subtree.', 'There is no node to record.', 'A bare return; results go into order.', 'Returning arrays and joining them would allocate far more.', 'Ending a recursive call early.'),
      N(12, 'Walks the left subtree first.', 'Every value there is smaller and must come earlier.', 'A recursive call on node.left.', 'Pre-order would put the node before smaller values.', 'In-order traversal.'),
      N(13, 'Records this node in order.', 'Its smaller values are already in, so this is its sorted place.', 'push stores the node object itself, so it can be relinked.', 'Pushing only values would force making new nodes.', 'Collecting nodes in traversal order.'),
      N(14, 'Walks the right subtree.', 'Every value there is larger and comes later.', 'A recursive call on node.right.', 'Same choice as for the left call.', 'In-order traversal.'),
      N(16, 'Runs the walk from the root.', 'After it, order holds every node, smallest first.', 'One call; an empty tree leaves order empty.', 'Nothing simpler starts the walk.', 'Starting a recursive traversal.'),
      N(17, 'Checks for an empty tree.', 'With no nodes there is no ring to build.', 'Compares the length with 0.', 'Letting the code run on would read order[0], which is undefined.', 'Guarding the empty case.'),
      N(18, 'Returns two empty readings.', 'An empty tree becomes an empty list.', 'Both arrays are still empty.', 'Throwing would be wrong: an empty tree is valid input.', 'Early return for empty input.'),
      N(20, 'Visits each node in sorted order to link it.', 'Every node needs both its next and previous links.', 'k runs over every index of order.', 'Linking pairs (k, k + 1) sets the same links in a different order.', 'Rebuilding links from an array.'),
      N(21, 'Points the node\'s right at the next node, wrapping at the end.', 'right means "next"; the last node\'s next is the first.', '% order.length turns the index past the end into 0.', 'An if for the last node does the same in more lines.', 'Circular indexing with the remainder operator.'),
      N(22, 'Points the node\'s left at the previous node, wrapping at the start.', 'left means "previous"; the first node\'s previous is the last.', 'Adding order.length before % keeps the index from going negative.', 'Writing (k - 1) % n gives -1 at k = 0 in JavaScript.', 'Circular indexing with the remainder operator.'),
      N(24, 'Makes the first node in order the head.', 'It holds the smallest value, where the sorted ring starts.', 'A plain assignment.', 'Any node could be called the head of a ring; the smallest is the agreed one.', 'Choosing the entry point of a ring.'),
      ...walkNotes(25),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once by the walk, once by the linking loop and once per reading; the array holds all n nodes.' },
  },
  optimal: {
    name: 'In-order walk that links as it goes, then closes the ring',
    idea: 'Walk the tree in order and keep prev, the node visited just before. Each visited node is joined to prev both ways (or becomes the head if there is no prev), then becomes prev. When the walk ends, prev is the largest node: join it to the head to close the ring. The overwritten tree links are never needed again, so the only extra memory is the recursion, O(h).',
    watch: ['node.id', 'node.val', 'prev.id', 'prev.val', 'head.val', 'cur.id', 'cur.val', 'forward', 'backward'],
    listing: `function solve({ root }) {
  let head = null;
  let prev = null;
  const forward = [];
  const backward = [];
  let cur = null;
  let k = 0;
  function link(node) {
    if (node === null) {
      return;
    }
    link(node.left);
    if (prev === null) {
      head = node;
    } else {
      prev.right = node;
      node.left = prev;
    }
    prev = node;
    link(node.right);
  }
  link(root);
  if (head === null) {
    return { forward, backward };
  }
  head.left = prev;
  prev.right = head;
  cur = head;
  forward.push(cur.val);
  cur = cur.right;
  while (cur !== head) {
    forward.push(cur.val);
    cur = cur.right;
  }
  cur = head.left;
  for (k = 0; k < forward.length; k++) {
    backward.push(cur.val);
    cur = cur.left;
  }
  return { forward, backward };
}`,
    notes: [
      header,
      N(2, 'Starts head at null; the first node visited will become it.', 'The ring is read from its smallest node, the first one in order.', 'Set once, when prev is still null.', 'Walking left from the root at the start would also find it.', 'Remembering the start of a list built on the fly.'),
      N(3, 'Starts prev at null: nothing has been visited yet.', 'Each visited node is joined to the one visited just before it.', 'Updated after every visit; at the end it is the largest node.', 'Returning prev up through the recursion also works with more plumbing.', 'Linking items as they stream past in order.'),
      N(4, 'Makes forward, the values read from head around the ring.', 'The answer is reported as plain values because the nodes form a cycle.', 'Filled by the forward walk at the end.', 'Returning the head node would return a structure with cycles.', 'Checking a linked structure by reading it out.'),
      N(5, 'Makes backward, the values read from the tail going left.', 'Reading back proves the previous links are right too.', 'Filled by the backward walk at the end.', 'Checking only forward would miss a wrong left link.', 'Verifying both directions of a doubly linked list.'),
      N(6, 'Declares cur, the node the reading walks are on.', 'Declared up front so it exists, as null, at every step.', 'Stays null until the ring is finished.', 'Declaring it just before the walks costs the tracer at every earlier step.', 'Pointers used by a later traversal.'),
      N(7, 'Declares k, the counter of the backward walk.', 'Declared up front so the panel can show it.', 'The for loop resets it to 0.', 'for (let k ...) is the usual form.', 'Loop counters shown across passes.'),
      N(8, 'Declares link, the in-order walk that joins nodes.', 'In-order meets the values in increasing order, the order of the ring.', 'Left subtree, then the node, then the right subtree.', 'An explicit stack or a Morris walk avoids the recursion.', 'In-order traversal with side effects.'),
      N(9, 'Checks for a missing child.', 'An empty subtree adds nothing to the ring.', 'A strict comparison with null.', 'Checking children before each call adds two tests per node.', 'The base case of tree recursion.'),
      N(10, 'Returns from an empty subtree.', 'There is no node to link.', 'A bare return; head and prev carry the state.', 'Returning a value is not needed here.', 'Ending a recursive call early.'),
      N(12, 'Links the left subtree first.', 'All of its values come before this node.', 'A recursive call on node.left, read before node.left is overwritten below.', 'Reading node.left after linking would follow the new "previous" link instead.', 'In-order traversal.'),
      N(13, 'Checks whether this is the first node visited.', 'The first node has nothing before it yet and becomes the head.', 'prev is null only before the first visit.', 'A separate "first" flag says the same thing.', 'Telling the first item of a stream from the rest.'),
      N(14, 'Makes this node the head.', 'It is the smallest value in the tree.', 'A plain assignment.', 'Finding it later by walking left also works.', 'Recording the start of a list.'),
      N(16, 'Points prev\'s right at this node.', 'prev is the next smaller value, so its "next" is this node.', 'Overwrites prev.right; the walk has already used or passed that link.', 'Linking in a second pass would need the nodes stored somewhere.', 'Building a doubly linked list in place.'),
      N(17, 'Points this node\'s left back at prev.', 'left now means "previous in the ring".', 'Overwrites node.left, whose subtree is already finished.', 'Doing this before the left call would lose the left subtree.', 'Building a doubly linked list in place.'),
      N(19, 'Makes this node the new prev.', 'The next node visited will be joined to it.', 'A plain assignment.', 'Nothing simpler remembers the last node.', 'Sliding the "last seen" pointer forward.'),
      N(20, 'Links the right subtree.', 'All of its values come after this node.', 'A recursive call on node.right, which this node\'s own visit never changed.', 'Saving node.right in a variable first makes that safety explicit.', 'In-order traversal.'),
      N(22, 'Runs the walk from the root.', 'After it, every node is linked in a straight line from head to prev.', 'One call; an empty tree leaves head null.', 'Nothing simpler starts the walk.', 'Starting a recursive traversal.'),
      N(23, 'Checks for an empty tree.', 'With no nodes there is no ring to close.', 'head is still null only when nothing was visited.', 'Testing root === null before the walk is equivalent.', 'Guarding the empty case.'),
      N(24, 'Returns two empty readings.', 'An empty tree becomes an empty list.', 'Both arrays are still empty.', 'Throwing would be wrong: an empty tree is valid input.', 'Early return for empty input.'),
      N(26, 'Points the head\'s left at the last node.', 'In a ring the smallest value\'s previous is the largest.', 'prev ended on the last node visited, the largest.', 'Walking right from head to find the tail would repeat work.', 'Closing a circular list.'),
      N(27, 'Points the last node\'s right back at the head.', 'In a ring the largest value\'s next is the smallest.', 'One assignment; with a single node both links point to itself.', 'Leaving it null gives a plain, non-circular list, which is a different problem.', 'Closing a circular list.'),
      ...walkNotes(28),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Every node is visited once by the walk and once per reading; the only extra memory besides the answer is the recursion, as deep as the tree height h.' },
  },
  teaching: {
    statement: 'Rearrange the links of a binary search tree so its nodes form a sorted circular doubly linked list, without creating new nodes. Each node\'s left link becomes "previous" and its right link becomes "next". The smallest node\'s previous is the largest node and the largest node\'s next is the smallest. Return the smallest node (here reported as the ring read forward from it and backward from its previous).',
    inputFormat: 'tree: the values level by level with null for a missing child (a valid search tree with distinct values), or null for an empty tree.',
    outputFormat: 'The ring read forward from the smallest value and backward from the largest, e.g. "forward: 4 → 11 → 23 → (back to 4); backward: 23 → 11 → 4 → (back to 23)", or "empty list".',
    intuition: 'An in-order walk of a search tree visits the values in sorted order, which is exactly the list order. Remember the node visited just before; joining each new node to it takes two pointer writes, and only the very first and very last nodes are left to join at the end.',
    bruteForce: 'Store the nodes in in-order in an array, then link each to its neighbours with wrap-around indices: O(n) time and O(n) extra memory.',
    optimal: 'In-order recursion with prev and head pointers, linking as it goes, then join head and the last node: O(n) time, O(h) extra memory.',
    edgeCases: [
      'An empty tree gives an empty list.',
      'A single node becomes a ring of one: its previous and next are both itself.',
      'A skewed tree makes the recursion as deep as the tree.',
      'Values are distinct and may be negative.',
    ],
    mistakes: [
      'Forgetting to close the ring, so the result is an ordinary list with null ends.',
      'Overwriting node.left before its left subtree has been walked, which loses that subtree.',
      'Returning the root instead of the smallest node.',
      'Reading the ring with a "while not null" loop, which never stops on a circular list.',
    ],
    hints: [
      'Which traversal of a search tree visits the values in sorted order?',
      'During that walk, which node should the current node\'s left link point to, and which two links are still missing when the walk ends?',
    ],
    interview: 'Confirm that the list must be circular and that no new nodes may be created. Start with the array version, then link on the fly with a prev pointer and close the ring at the end. Mention how you would test it: read forward and backward and check both orders.',
  },
  examples: [
    { name: 'Two-sided tree', raw: { tree: '23, 11, 36, 4, 17, 29' }, why: 'Nodes on both sides; 17\'s successor is its grandparent 23, linked across the tree.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: the list is empty.' },
    { name: 'Single node', raw: { tree: '-6' }, why: 'A ring of one: the forward loop stops at once because next is the head itself.' },
    { name: 'Left chain with negatives', raw: { tree: '12, -3, null, -40' }, why: 'A skewed tree: the recursion is as deep as the tree and the head is found at the bottom.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, MAX_NODES);
    return { tree: randomBst(rand, n, rand() < 0.3 ? -12 : -99, rand() < 0.3 ? 12 : 99) };
  },
});
