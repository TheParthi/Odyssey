import type { Parsed, Viz } from '../../../types.js';
import { writeLevelTree, type TreeNode } from '../../../inputs.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node as the listing sees it: with a parent link. `id` is its level-order position, for the picture. */
interface Node {
  val: number;
  left: Node | null;
  right: Node | null;
  parent: Node | null;
  id: number;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  /** The given node. Its parent links lead back to the root; the listing never sees the root directly. */
  readonly node: Node;
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;

/** Real nodes (with parent links and level-order ids) and their shape from a level array. */
function build(level: Level): { nodes: Node[]; shape: Shape[] } {
  const slots = level.map((v): Node | null => (v === null ? null : { val: v, left: null, right: null, parent: null, id: 0 }));
  let k = 1;
  for (let i = 0; i < slots.length && k < slots.length; i++) {
    const n = slots[i];
    if (n === null || n === undefined) continue;
    n.left = slots[k] ?? null;
    n.right = slots[k + 1] ?? null;
    if (n.left !== null) n.left.parent = n;
    if (n.right !== null) n.right.parent = n;
    k += 2;
  }
  const nodes = slots.filter((n): n is Node => n !== null);
  nodes.forEach((n, i) => {
    n.id = i;
  });
  const shape = nodes.map((n) => ({ id: n.id, value: n.val, left: n.left === null ? null : n.left.id, right: n.right === null ? null : n.right.id }));
  return { nodes, shape };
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

/** A random search tree: distinct values inserted one by one; also returns the values. */
function randomBst(rand: () => number, n: number, lo: number, hi: number): { text: string; values: number[] } {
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
  return { text: writeLevelTree(root), values: [...vals] };
}

function picture(v: Vars, input: In): Viz {
  const id = v['cur.id'];
  const vals = v['vals'];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: [input.node.id],
    queue: [],
    output: Array.isArray(vals) && vals.length > 0 ? [vals.filter((x): x is number => typeof x === 'number')] : [],
  };
}

const header = solveNote(
  'returns the value that comes right after node in sorted order, or null when node holds the largest value',
  'node (one node of a search tree; each node knows its left child, right child and parent, and the root is not given)',
  'A plain function: the answer is found by following links from node, with no extra structure.',
  'Stepping to the next item in an ordered index (a database B-tree cursor or an ordered map iterator) from the item you are on.',
);

export const inorderSuccessorInBstIi = problem<In, number | null>({
  id: 'inorder-successor-in-bst-ii',
  title: 'Inorder Successor in BST II',
  source: restCredit(405, 'Inorder Successor in BST II', [
    tufPage('inorder-successor-in-bst-ii', 'Inorder Successor in BST II'),
    doocs(510, 'Inorder Successor in BST II'),
    leetcode('inorder-successor-in-bst-ii', 510, 'Inorder Successor in BST II'),
  ]),
  family: 'tree',
  catalogueIds: ['t0405'],
  fields: [
    {
      name: 'tree',
      label: 'Search tree, level by level',
      hint: `Values row by row, null for a missing child: 50, 21, 74, 8, 33. Smaller values go left, larger go right, no repeats. 1–${S(MAX_NODES)} nodes, each from -99 to 99. Parent links are added for you.`,
    },
    { name: 'node', label: 'Given node (its value)', hint: 'The value of the node you are handed, e.g. 33. It must be in the tree.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values from -99 to 99; the given node is named by its value. (The original allows 10⁴ nodes with values from -10⁵ to 10⁵.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const { nodes, shape } = build(t.input);
    const vals = inorderValues(shape);
    for (let k = 1; k < vals.length; k++) {
      if ((vals[k] ?? 0) <= (vals[k - 1] ?? 0)) return err('tree', 'This is not a search tree: every left value must be smaller and every right value larger, with no repeats.');
    }
    const v = intValue(raw['node'], 'node', -99, 99);
    if (!v.ok) return v;
    const node = nodes.find((n) => n.val === v.input);
    if (node === undefined) return err('node', `${S(v.input)} is not in the tree; pick one of ${vals.map(S).join(', ')}.`);
    return { ok: true, input: { node, shape } };
  },
  oracle({ node, shape }) {
    const vals = inorderValues(shape);
    const k = vals.indexOf(node.val);
    return vals[k + 1] ?? null;
  },
  format: (o) => (o === null ? 'null (no successor)' : S(o)),
  pic: picture,
  brute: {
    name: 'Climb to the root, list everything, look up the next value',
    idea: 'Follow parent links up to the root, read the whole tree in order with an explicit stack into a sorted list of values, then find the given value in the list and return the one after it. Correct and simple, but it reads all n nodes even when the answer is one step away.',
    watch: ['node.val', 'top.val', 'cur.id', 'cur.val', 'stack.length', 'vals', 'k'],
    listing: `function solve({ node }) {
  let top = node;
  while (top.parent !== null) {
    top = top.parent;
  }
  const vals = [];
  const stack = [];
  let cur = top;
  let k = -1;
  while (cur !== null || stack.length > 0) {
    while (cur !== null) {
      stack.push(cur);
      cur = cur.left;
    }
    cur = stack.pop();
    vals.push(cur.val);
    cur = cur.right;
  }
  k = vals.indexOf(node.val);
  if (k + 1 < vals.length) {
    return vals[k + 1];
  }
  return null;
}`,
    notes: [
      header,
      N(2, 'Starts top at the given node.', 'The root is not handed over, so it has to be found by climbing.', 'top will move up one parent at a time.', 'Keeping a separate root input would sidestep the point of the problem.', 'Finding the root of a tree from any node with parent links.'),
      N(3, 'Climbs while the current node has a parent.', 'Only the root has no parent, so the loop ends there.', 'Checks top.parent against null each pass.', 'A recursive climb does the same with one call per level.', 'Walking up parent links.'),
      N(4, 'Moves top up to its parent.', 'Each step is one level closer to the root.', 'A plain assignment along the parent link.', 'Counting the levels is not needed; only the root matters.', 'Walking up parent links.'),
      N(6, 'Makes vals, the values in sorted order.', 'The successor is simply the next entry of this sorted list.', 'An empty array filled by the in-order walk.', 'Stopping the walk as soon as the given value is passed saves time; the full list is easier to follow.', 'Turning a search tree into a sorted list.'),
      N(7, 'Makes stack, the nodes waiting for their turn.', 'An explicit stack replaces recursion for the in-order walk.', 'Nodes are pushed on the way down the left side and popped in sorted order.', 'A recursive walk is shorter but hides the order of visits.', 'Iterative in-order traversal.'),
      N(8, 'Starts cur at the root.', 'The walk begins at the top of the tree.', 'cur is the node about to be explored.', 'Starting at the given node would miss everything above it.', 'Iterative in-order traversal.'),
      N(9, 'Declares k, the given value\'s position in vals.', 'Declared up front so it shows in the panel from the start.', '-1 means "not looked up yet".', 'Declaring it later with const reads more naturally but costs the tracer at every earlier step.', 'Variables filled by a later step.'),
      N(10, 'Keeps walking while there is a node to explore or one waiting.', 'Both empty means every node has been visited.', 'Two conditions joined by ||.', 'A recursive walk needs no such test but uses the call stack instead.', 'The outer loop of iterative in-order traversal.'),
      N(11, 'Slides down the left side from cur.', 'Smaller values on the left must be visited first.', 'Each node passed is saved on the stack.', 'Pushing right children here would give pre-order instead.', 'Reaching the smallest unvisited value.'),
      N(12, 'Saves cur on the stack.', 'It is visited after its whole left subtree.', 'push adds it on top.', 'Pushing only its value would lose its right subtree.', 'Deferring a node until its left side is done.'),
      N(13, 'Moves cur to its left child.', 'The walk keeps going toward smaller values.', 'cur may become null, which ends the slide.', 'Moving right here would break the sorted order.', 'Descending to the leftmost node.'),
      N(15, 'Takes the most recently saved node.', 'It is the smallest value not yet visited.', 'pop removes the top of the stack.', 'shift would take the oldest node, the wrong order.', 'Visiting nodes in sorted order.'),
      N(16, 'Records its value.', 'Values come out in increasing order.', 'push appends cur.val to vals.', 'Recording nodes is not needed: the answer is a value.', 'Collecting values in traversal order.'),
      N(17, 'Moves to the right subtree.', 'Its values come right after this node.', 'cur becomes cur.right, possibly null.', 'Skipping it would lose every larger value below this node.', 'Iterative in-order traversal.'),
      N(19, 'Finds where the given value sits in the sorted list.', 'The successor is the entry right after it.', 'indexOf scans vals; values are distinct, so the match is unique.', 'Remembering the position during the walk would save this scan.', 'Looking up a position in a list.'),
      N(20, 'Checks whether a value comes after it.', 'The largest value has no successor.', 'Compares k + 1 with the list length.', 'Reading vals[k + 1] and testing for undefined is less clear.', 'Guarding an index before reading it.'),
      N(21, 'Returns the next value in sorted order.', 'That value is the in-order successor.', 'vals[k + 1] is a plain number.', 'Returning the node itself would carry parent links, which are not plain data.', 'Returning a neighbour in a sorted list.'),
      N(23, 'Returns null: the given node holds the largest value.', 'Nothing in the tree is larger.', 'null stands for "no successor".', 'Returning -1 could clash with a real value.', 'Signalling "none" from a lookup.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Climbing costs up to h steps and the walk visits all n nodes; vals holds n values and the stack up to h nodes.' },
  },
  optimal: {
    name: 'Two cases: down the right side, or up past right-child links',
    idea: 'If the node has a right subtree, the successor is the smallest value there: step right once, then go left as far as possible. Otherwise climb the parent links while the current node is a right child; the first parent reached from its left side is the successor, and running out of parents means there is none. Only one path is walked: O(h).',
    watch: ['node.val', 'cur.id', 'cur.val'],
    listing: `function solve({ node }) {
  let cur = node;
  if (cur.right !== null) {
    cur = cur.right;
    while (cur.left !== null) {
      cur = cur.left;
    }
    return cur.val;
  }
  while (cur.parent !== null && cur.parent.right === cur) {
    cur = cur.parent;
  }
  if (cur.parent === null) {
    return null;
  }
  return cur.parent.val;
}`,
    notes: [
      header,
      N(2, 'Starts cur at the given node.', 'Every move in both cases starts from here.', 'cur moves along child or parent links.', 'Changing node itself would lose the given node\'s value from the panel.', 'A walking pointer separate from the input.'),
      N(3, 'Checks whether the node has a right subtree.', 'If it does, every value just above node lives there.', 'Compares cur.right with null.', 'Looking upward first would skip the closer candidates below.', 'Case split for in-order successor.'),
      N(4, 'Steps into the right subtree.', 'All of its values are larger than node.', 'One move along the right link.', 'Climbing to a parent here would find a larger, wrong value.', 'Entering the subtree of larger values.'),
      N(5, 'Keeps going left while possible.', 'The smallest value of a subtree is its leftmost node.', 'Checks cur.left each pass.', 'Reading the whole subtree to find its minimum wastes time.', 'Finding the minimum of a search tree.'),
      N(6, 'Moves one step left.', 'Each step reaches a smaller value that is still larger than node.', 'A plain assignment along the left link.', 'Moving right would increase the value.', 'Descending to the leftmost node.'),
      N(8, 'Returns the leftmost value of the right subtree.', 'It is the smallest value larger than node.', 'cur.val is a plain number.', 'Returning the node object would carry parent links.', 'Answering case one.'),
      N(10, 'Climbs while cur is the right child of its parent.', 'Such a parent is smaller than cur, so it cannot be the successor.', 'Stops at the root or when cur is a left child.', 'Comparing values (parent.val < node.val) works too, but the link test needs no values.', 'Walking up until you arrive from the left.'),
      N(11, 'Moves up to the parent.', 'That parent and its left side are all smaller than node.', 'A plain assignment along the parent link.', 'Climbing all the way to the root and searching down again costs more.', 'Walking up parent links.'),
      N(13, 'Checks whether the climb ran out of parents.', 'Then node was on the right spine of the tree: it is the largest value.', 'Compares cur.parent with null.', 'Testing node against a stored maximum would need extra information.', 'Detecting "no successor".'),
      N(14, 'Returns null: there is no larger value.', 'Every ancestor of node is smaller than it.', 'null stands for "no successor".', 'Returning -1 could clash with a real value.', 'Signalling "none" from a lookup.'),
      N(16, 'Returns the parent reached from its left side.', 'node sits in that parent\'s left subtree, so the parent is the next larger value.', 'cur.parent.val is a plain number.', 'Returning the node object would carry parent links, which are not plain data.', 'Answering case two.'),
    ],
    complexity: { time: 'O(h)', space: 'O(1)', reason: 'Either case walks one path, down the right subtree or up the parent links, at most the height h; only cur is kept.' },
  },
  teaching: {
    statement: 'Every node of a binary search tree (smaller values left, larger right, no repeats) also has a link to its parent; the root\'s parent is null. You are handed one node, not the root. Return the value of its in-order successor, the next larger value in the tree, or null if the node holds the largest value.',
    inputFormat: 'tree: the values level by level with null for a missing child (parent links are added for you). node: the value of the node you are handed.',
    outputFormat: 'The successor\'s value as a whole number, or "null (no successor)" when the given node holds the largest value.',
    intuition: 'In sorted order, what comes after a node? If it has a right subtree, the smallest value there. If not, the walk that produced the node is finishing a left subtree somewhere above: climb until you arrive at a parent from its left side; that parent is next.',
    bruteForce: 'Climb to the root, read the whole tree in sorted order, find the node\'s value and return the following one: O(n) time and memory.',
    optimal: 'Case one: right subtree exists, so go right once then all the way left. Case two: climb while you are a right child; the next parent is the answer, or null at the top: O(h) time, O(1) memory.',
    edgeCases: [
      'A single-node tree: no successor, so null.',
      'The largest value: the climb passes only right-child links and runs out of parents.',
      'A node with a right subtree whose smallest value is deep down a left chain.',
      'Negative values behave like any other values; values are distinct.',
      'A skewed tree, where the climb or the descent is as long as the tree.',
    ],
    mistakes: [
      'Returning the right child itself instead of the leftmost node of the right subtree.',
      'Returning the first parent met, even when cur came up from that parent\'s right side.',
      'Comparing nodes by value when links are available, then mishandling equal-looking cases.',
    ],
    hints: [
      'Where is the smallest value of a subtree?',
      'With no right subtree, the successor is an ancestor. Which one: the first you reach from its left, or from its right?',
    ],
    interview: 'Clarify that only the node is given and that values are distinct. State the two cases before coding, and walk through the "largest value" case to show where null comes from. A follow-up asks for the predecessor: the mirror image with left and right swapped.',
  },
  examples: [
    { name: 'Right subtree, then left', raw: { tree: '50, 21, 74, 8, 33, 62, 90, null, null, 27', node: '21' }, why: '21 has a right subtree (33 → 27); the successor is its leftmost value, 27.' },
    { name: 'Climb past a right link', raw: { tree: '50, 21, 74, 8, 33, 62, 90, null, null, 27', node: '33' }, why: '33 has no right child; it is a right child of 21, so climb to 21, which is a left child of 50: the answer is 50.' },
    { name: 'Largest value', raw: { tree: '-15, -40, 6, null, null, null, 18', node: '18' }, why: '18 sits on the right spine: every climb is from a right child and the parents run out, so null.' },
    { name: 'Single node', raw: { tree: '4', node: '4' }, why: 'A lone node has no successor.' },
    { name: 'Leaf on the left', raw: { tree: '50, 21, 74, 8', node: '8' }, why: 'A left leaf: no climb past right links is needed, its parent 21 is next.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const t = randomBst(rand, n, rand() < 0.3 ? -15 : -99, rand() < 0.3 ? 15 : 99);
    return { tree: t.text, node: S(t.values[randInt(rand, 0, t.values.length - 1)] ?? 0) };
  },
});
