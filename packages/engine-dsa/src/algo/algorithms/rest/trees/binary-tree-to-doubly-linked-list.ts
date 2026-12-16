import type { LineNote, Parsed, Viz } from '../../../types.js';
import { levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: TreeNode | null;
  /** The tree in level order, for the picture and the oracle. */
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 12;

/** The finished list read both ways: plain values, so the answer has no pointer cycles. */
interface Out {
  readonly forward: number[];
  readonly backward: number[];
}

/** Notes for the lines that read the finished list both ways: declarations from line `decl`, the walk from line `walk`. */
function walkNotes(decl: number, walk: number, start: string): LineNote[] {
  return [
    N(decl, 'Makes forward, the values read from head to tail at the end.', 'The answer is reported as plain values so the linked nodes are checked, not just returned.', 'An empty array filled by the forward walk at the end.', 'Returning the head node itself would hand back a structure full of two-way links.', 'Checking a linked structure by reading it out.'),
    N(decl + 1, 'Makes backward, the values read from tail to head at the end.', 'Reading back along the left links proves the previous pointers are right too.', 'An empty array filled by the backward walk at the end.', 'Checking only forward would miss a wrong left pointer.', 'Verifying both directions of a doubly linked list.'),
    N(decl + 2, 'Declares cur, the node the forward walk is on.', 'Declared up front so it exists, as null, at every step.', 'Stays null until the list is finished.', 'Declaring it just before the walk reads more naturally but costs the tracer at every earlier step.', 'Pointers used by a later traversal.'),
    N(decl + 3, 'Declares tail, which will end up on the last node.', 'The backward walk must start from the far end.', 'Stays null until the forward walk moves it.', 'Walking forward a second time to find the end would repeat work.', 'Remembering the last node of a list.'),
    N(walk, `Starts cur at ${start}, the head of the list.`, 'The forward walk begins at the first node.', 'cur stays null when the tree was empty, so the walk does nothing.', 'Walking from the root would start in the middle of the list.', 'Starting a linked-list walk.'),
    N(walk + 1, 'Walks forward while there is a node.', 'The last node\'s right pointer is null, which ends the walk.', 'Compares cur with null each pass.', 'A for loop over a counter would need the length first.', 'Traversing a singly or doubly linked list.'),
    N(walk + 2, 'Appends this node\'s value to forward.', 'The values come out in list order.', 'push adds cur.val at the end.', 'Collecting nodes instead of values would keep the cycles.', 'Reading a list into an array.'),
    N(walk + 3, 'Moves tail onto this node.', 'When the walk stops, tail is the last node.', 'A plain assignment before cur moves on.', 'Checking cur.right === null to find the end is the same thing.', 'Tracking the last item seen.'),
    N(walk + 4, 'Moves cur along the right (next) link.', 'right now means "next in the list".', 'Follows the pointer set while linking.', 'Following left here would walk backwards.', 'Advancing along a linked list.'),
    N(walk + 6, 'Walks backward from the tail while there is a node.', 'The first node\'s left pointer is null, which ends the walk.', 'Compares tail with null each pass.', 'Reversing forward would not test the left links at all.', 'Traversing a doubly linked list in reverse.'),
    N(walk + 7, 'Appends this node\'s value to backward.', 'The values come out from last to first.', 'push adds tail.val at the end.', 'unshift would build it in forward order but tests nothing new.', 'Reading a list into an array.'),
    N(walk + 8, 'Moves tail along the left (previous) link.', 'left now means "previous in the list".', 'Follows the pointer set while linking.', 'Following right here would walk forwards again.', 'Walking back along a doubly linked list.'),
    N(walk + 10, 'Returns both readings of the finished list.', 'Two plain arrays show the order and prove both link directions.', 'An object holding forward and backward.', 'Returning the head node would return a structure with two-way links.', 'Reporting a linked structure as plain data.'),
  ];
}

function shapeOf(root: TreeNode | null): Shape[] {
  if (root === null) return [];
  const order: TreeNode[] = [];
  const q: TreeNode[] = [root];
  while (q.length > 0) {
    const n = q.shift();
    if (n === undefined) break;
    order.push(n);
    if (n.left !== null) q.push(n.left);
    if (n.right !== null) q.push(n.right);
  }
  const ids = new Map(order.map((n, k) => [n, k] as const));
  return order.map((n, k) => ({
    id: k,
    value: n.val,
    left: n.left === null ? null : (ids.get(n.left) ?? null),
    right: n.right === null ? null : (ids.get(n.right) ?? null),
  }));
}

/** Node ids in left-root-right order, read from the shape (not from the listing's nodes). */
function inorderIds(shape: ReadonlyArray<Shape>): number[] {
  const out: number[] = [];
  const walk = (id: number | null): void => {
    if (id === null) return;
    const s = shape[id];
    if (s === undefined) return;
    walk(s.left);
    out.push(id);
    walk(s.right);
  };
  walk(shape.length > 0 ? 0 : null);
  return out;
}

/** The tree; the first `done` nodes in in-order are marked visited and listed as the list built so far. */
function picture(input: In, currentId: number | null, done: number): Viz {
  const order = inorderIds(input.shape);
  const taken = order.slice(0, Math.max(0, done));
  const valueOf = (id: number): number => input.shape[id]?.value ?? 0;
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length > 0 ? 0 : null,
    current: currentId,
    visited: taken,
    queue: [],
    output: taken.length > 0 ? [taken.map(valueOf)] : [],
  };
}

const idOfValue = (input: In, v: unknown): number | null => (typeof v === 'number' ? (input.shape.find((s) => s.value === v)?.id ?? null) : null);

const header = solveNote(
  'rewires the tree into a doubly linked list in left-root-right order, using left as "previous" and right as "next", and returns its first node',
  'root (the tree; its nodes are reused, no new nodes are made)',
  'A plain function with a recursive helper inside keeps the in-order walk and the shared pointers together.',
  'Flattening a tree for in-order iteration, or turning a search tree into a sorted list without extra nodes.',
);

export const binaryTreeToDoublyLinkedList = problem<In, Out>({
  id: 'binary-tree-to-doubly-linked-list',
  title: 'Binary Tree to Doubly Linked List',
  source: restCredit(254, 'Binary Tree to Doubly Linked List', [
    tufPage('binary-tree-to-doubly-linked-list', 'Binary Tree to Doubly Linked List'),
  ]),
  family: 'tree',
  catalogueIds: ['t0254'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null for a missing child: 10, 4, 17, null, 6. Up to ${S(MAX_NODES)} distinct whole numbers from -99 to 99. Write null for an empty tree.`,
    },
  ],
  limits: `0–${S(MAX_NODES)} nodes with distinct values from -99 to 99. (The original allows up to 10⁴ nodes; twelve keep every link readable.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: -99, hi: 99 });
    if (!t.ok) return t;
    const shape = shapeOf(t.input);
    const seen = new Set<number>();
    for (const s of shape) {
      if (seen.has(s.value)) return err('tree', `${S(s.value)} appears twice; node values must all be different.`);
      seen.add(s.value);
    }
    return { ok: true, input: { root: t.input, shape } };
  },
  oracle({ shape }) {
    const forward = inorderIds(shape).map((id) => shape[id]?.value ?? 0);
    return { forward, backward: [...forward].reverse() };
  },
  format(o) {
    if (o.forward.length === 0 && o.backward.length === 0) return 'empty list';
    return `forward: ${o.forward.map(S).join(' ⇄ ')}; backward: ${o.backward.map(S).join(' ⇄ ')}`;
  },
  pic(v, input) {
    const order = inorderIds(input.shape);
    const k = typeof v['k'] === 'number' ? v['k'] : null;
    const len = typeof v['order.length'] === 'number' ? v['order.length'] : 0;
    if (k !== null && k < order.length) return picture(input, order[k] ?? null, len);
    const walking = idOfValue(input, v['tail.val'] ?? v['cur.val']);
    return picture(input, walking ?? idOfValue(input, v['node.val']), len);
  },
  brute: {
    name: 'Collect the in-order list, then relink',
    idea: 'Walk the tree in order (left subtree, node, right subtree) and store every node in an array. The array is the list order, so a second loop points each node\'s left at the entry before it and its right at the entry after it. Simple, but the array costs O(n) extra memory.',
    watch: ['node.val', 'order.length', 'k', 'cur.val', 'tail.val', 'forward', 'backward'],
    listing: `function solve({ root }) {
  const order = [];
  const forward = [];
  const backward = [];
  let cur = null;
  let tail = null;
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
    return { forward: [], backward: [] };
  }
  let k = 0;
  for (k = 0; k < order.length; k++) {
    order[k].left = k > 0 ? order[k - 1] : null;
    order[k].right = k + 1 < order.length ? order[k + 1] : null;
  }
  cur = order[0];
  while (cur !== null) {
    forward.push(cur.val);
    tail = cur;
    cur = cur.right;
  }
  while (tail !== null) {
    backward.push(tail.val);
    tail = tail.left;
  }
  return { forward, backward };
}`,
    notes: [
      header,
      N(2, 'Makes order, the nodes in the order the list must have.', 'Collecting first keeps the relinking separate from the walk.', 'An empty array; the walk pushes nodes into it.', 'Linking during the walk removes this array; that is the optimal version.', 'Two-pass algorithms: gather, then rebuild.'),
      N(7, 'Declares inorder, the recursive left-node-right walk.', 'In-order is exactly the order the list must follow.', 'It visits the left subtree, the node, then the right subtree.', 'An explicit stack does the same walk without recursion.', 'Any in-order traversal.'),
      N(8, 'Checks for a missing child.', 'An empty subtree adds nothing.', 'Compares node with null.', 'Checking children before calling saves calls but repeats the test.', 'The base case of tree recursion.'),
      N(9, 'Returns without doing anything.', 'There is no node to record.', 'A bare return ends this call.', 'Returning a value is not needed: results go into order.', 'Ending a recursive call at a leaf\'s missing child.'),
      N(11, 'Walks the left subtree first.', 'Every value on the left comes before this node in the list.', 'Recursive call on node.left.', 'Pre-order would put the node before its left subtree, which is wrong here.', 'In-order traversal.'),
      N(12, 'Records this node in order.', 'Its left subtree is done, so this is its place in the list.', 'push adds the node object itself, not a copy.', 'Pushing only the value would force making new nodes.', 'Collecting nodes in traversal order.'),
      N(13, 'Walks the right subtree.', 'Every value on the right comes after this node.', 'Recursive call on node.right.', 'Same reason as the left call.', 'In-order traversal.'),
      N(15, 'Starts the walk at the root.', 'After it, order holds every node in list order.', 'Calls inorder(root).', 'Nothing simpler gives the order.', 'Kicking off a recursive traversal.'),
      N(16, 'Checks for an empty tree.', 'With no nodes there is no head to return.', 'Compares the length with 0.', 'Returning order[0] would give undefined instead of null.', 'Guarding the empty case.'),
      N(17, 'Returns two empty readings for the empty list.', 'An empty tree becomes an empty list.', 'Both arrays are empty; there is nothing to walk.', 'Throwing would be wrong: an empty tree is valid.', 'Early return for empty input.'),
      N(19, 'Declares k, the position in order being linked.', 'Declared outside the loop so the picture can show it.', 'Overwritten by the for loop.', 'for (let k ...) is the usual form.', 'Loops whose counter is watched.'),
      N(20, 'Visits each node in list order.', 'Every node needs both of its links set.', 'k runs from 0 to the last index.', 'Linking pairs (k, k + 1) sets each link once, at the same cost.', 'Rebuilding links from an array.'),
      N(21, 'Points the node\'s left at the previous node, or null for the first.', 'left now means "previous in the list".', 'A conditional expression handles the first node.', 'An if/else would do the same in more lines.', 'Building a doubly linked list from an array.'),
      N(22, 'Points the node\'s right at the next node, or null for the last.', 'right now means "next in the list".', 'A conditional expression handles the last node.', 'Same choice as for left.', 'Building a doubly linked list from an array.'),
      ...walkNotes(3, 24, 'order[0]'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once in the walk and once in the relink loop; the array holds all n nodes and the recursion uses up to h frames.' },
  },
  optimal: {
    name: 'In-order walk that links as it goes',
    idea: 'Walk the tree in order and keep prev, the node visited just before. When a node is visited, join it to prev in both directions (or make it the head if there is no prev), then make it the new prev. The tree pointers that are overwritten are never needed again by the walk, so no array is needed: only the recursion, O(h) deep.',
    watch: ['node.val', 'prev.val', 'head.val', 'cur.val', 'tail.val', 'forward', 'backward'],
    pic(v, input) {
      const order = inorderIds(input.shape);
      const p = idOfValue(input, v['prev.val']);
      const done = p === null ? 0 : order.indexOf(p) + 1;
      const walking = idOfValue(input, v['tail.val'] ?? v['cur.val']);
      return picture(input, walking ?? idOfValue(input, v['node.val']), done);
    },
    listing: `function solve({ root }) {
  let head = null;
  let prev = null;
  const forward = [];
  const backward = [];
  let cur = null;
  let tail = null;
  function convert(node) {
    if (node === null) {
      return;
    }
    convert(node.left);
    if (prev === null) {
      head = node;
    } else {
      prev.right = node;
      node.left = prev;
    }
    prev = node;
    convert(node.right);
  }
  convert(root);
  cur = head;
  while (cur !== null) {
    forward.push(cur.val);
    tail = cur;
    cur = cur.right;
  }
  while (tail !== null) {
    backward.push(tail.val);
    tail = tail.left;
  }
  return { forward, backward };
}`,
    notes: [
      header,
      N(2, 'Starts head at null; the first node visited will become it.', 'The list must be returned from its first node.', 'Set once, when prev is still null.', 'Walking left from the root at the end would also find the head.', 'Remembering the start of a list built on the fly.'),
      N(3, 'Starts prev at null: no node has been visited yet.', 'Each visited node is joined to the one before it.', 'Updated after every visit.', 'Passing prev through the recursion as a return value also works, with more plumbing.', 'Linking items as they stream past in order.'),
      N(8, 'Declares convert, the in-order walk that links nodes.', 'In-order visits nodes in exactly the list order.', 'Left subtree, then the node, then the right subtree.', 'An explicit stack or a Morris walk avoids the recursion.', 'In-order traversal with side effects.'),
      N(9, 'Checks for a missing child.', 'An empty subtree adds nothing.', 'Compares node with null.', 'Checking children before calling saves calls but repeats the test.', 'The base case of tree recursion.'),
      N(10, 'Returns without doing anything.', 'There is no node to link.', 'A bare return ends this call.', 'No value is needed: the shared head and prev carry the state.', 'Ending a recursive call at an empty subtree.'),
      N(12, 'Converts the left subtree first.', 'All of its nodes come before this one in the list.', 'Recursive call on node.left, read before node.left is overwritten.', 'Reading node.left after linking would follow the new "previous" link instead.', 'In-order traversal.'),
      N(13, 'Checks whether this is the first node visited.', 'The first node has nothing before it and becomes the head.', 'prev is null only before the first visit.', 'A separate "first" flag says the same thing.', 'Telling the first item of a stream from the rest.'),
      N(14, 'Makes this node the head of the list.', 'It is the leftmost node of the tree.', 'A plain assignment.', 'Finding it later by walking left also works.', 'Recording the start of a list.'),
      N(16, 'Points prev\'s right at this node.', 'prev comes just before this node, so its "next" is this node.', 'Overwrites prev.right; the walk no longer needs prev\'s old right pointer.', 'Linking both ways later would need a second pass.', 'Building a doubly linked list in place.'),
      N(17, 'Points this node\'s left back at prev.', 'left now means "previous in the list".', 'Overwrites node.left, which the walk has already finished with.', 'Doing this before the left call would lose the left subtree.', 'Building a doubly linked list in place.'),
      N(19, 'Makes this node the new prev.', 'The next node visited will be joined to it.', 'A plain assignment.', 'Nothing simpler remembers the last node.', 'Sliding the "last seen" pointer forward.'),
      N(20, 'Converts the right subtree.', 'All of its nodes come after this one.', 'Recursive call on node.right, which still holds the tree child: only prev.right was changed, and prev is not this node.', 'Saving node.right in a variable first makes that safety explicit.', 'In-order traversal.'),
      N(22, 'Starts the conversion at the root.', 'After it, every node is linked and head is the first one.', 'Calls convert(root).', 'Nothing simpler starts the walk.', 'Kicking off a recursive traversal.'),
      ...walkNotes(4, 23, 'head'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Every node is visited once; the only extra memory is the recursion, as deep as the tree height h (n for a chain, about log n when balanced).' },
  },
  teaching: {
    statement: 'Turn a binary tree into a doubly linked list without making new nodes. The list must follow in-order (left subtree, node, right subtree). Each node\'s left pointer becomes "previous" and its right pointer becomes "next"; the first node\'s previous and the last node\'s next are null. Return the first node.',
    inputFormat: 'tree: the node values level by level with null for a missing child (distinct values), or null for an empty tree.',
    outputFormat: 'The list read forward from the head along right pointers, then backward from the tail along left pointers, for example "forward: 1 ⇄ 4 ⇄ 9; backward: 9 ⇄ 4 ⇄ 1".',
    intuition: 'In-order already visits nodes in list order. If you remember the node visited just before, each new node only needs two pointer writes to join the list, and those writes touch pointers the walk has finished with.',
    bruteForce: 'Collect the nodes in in-order into an array, then set left/right from neighbours in the array: O(n) time, O(n) extra memory.',
    optimal: 'In-order recursion with a prev pointer, linking each node to prev as it is visited: O(n) time, O(h) memory for the recursion.',
    edgeCases: ['An empty tree gives an empty list (null).', 'A single node: its left and right both become null.', 'A tree that leans all one way, so the recursion is n deep.', 'Values are distinct, so every node can be named by its value.'],
    mistakes: ['Overwriting node.left before the left subtree has been walked, which loses it.', 'Returning the root instead of the head (the leftmost node).', 'Setting only the forward links and forgetting the backward ones.'],
    hints: ['Which traversal visits the nodes in the order the list needs?', 'When you visit a node, which node should its left pointer point to, and do you still need its old left pointer?'],
    interview: 'Confirm the order (in-order) and whether the list is circular in this version (here it is not). Start with the array version, then link on the fly with a prev pointer. Mention Morris traversal if asked for O(1) extra memory.',
  },
  examples: [
    { name: 'Mixed tree', raw: { tree: '10, 4, 17, -3, 6, null, 21, null, null, 5' }, why: 'Nodes on both sides, a missing child, and a node (5) whose predecessor in the list is an ancestor (4), not a child.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: the list is empty.' },
    { name: 'Right-leaning chain', raw: { tree: '1, null, 2, null, 3, null, 4' }, why: 'Every node has only a right child; the recursion is as deep as the tree.' },
    { name: 'Single node', raw: { tree: '-8' }, why: 'One node becomes a list of one, with both links null.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, MAX_NODES);
    if (n === 0) return { tree: 'null' };
    const vals = new Set<number>();
    while (vals.size < n) vals.add(randInt(rand, -99, 99));
    const list = [...vals];
    const root: TreeNode = { val: list[0] ?? 0, left: null, right: null };
    const all: TreeNode[] = [root];
    for (const v of list.slice(1)) {
      for (;;) {
        const p = all[randInt(rand, 0, all.length - 1)] ?? root;
        const side = rand() < 0.5 ? 'left' : 'right';
        if (p[side] === null) {
          const node: TreeNode = { val: v, left: null, right: null };
          p[side] = node;
          all.push(node);
          break;
        }
      }
    }
    return { tree: writeLevelTree(root) };
  },
});
