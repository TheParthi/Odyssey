import type { LineNote, Parsed, Viz } from '../../../types.js';
import { err, intValue, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { levelArray, parseTree, rootOf, type Level } from '../../tree/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node as the listing sees it. One node's right pointer has been bent to a node on its own row. */
interface Node {
  val: number;
  left: Node | null;
  right: Node | null;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: Node;
  readonly shape: ReadonlyArray<Shape>;
  readonly level: Level;
  readonly from: number;
  readonly to: number;
}

type Out = Array<number | null>;

const MAX_NODES = 9;

/** Nodes in level order, their depths and the (healthy) shape. */
function build(level: Level): { nodes: Node[]; depth: number[]; shape: Shape[] } {
  const slots = level.map((v): Node | null => (v === null ? null : { val: v, left: null, right: null }));
  let k = 1;
  for (let i = 0; i < slots.length && k < slots.length; i++) {
    const n = slots[i];
    if (n === null || n === undefined) continue;
    n.left = slots[k] ?? null;
    n.right = slots[k + 1] ?? null;
    k += 2;
  }
  const nodes = slots.filter((n): n is Node => n !== null);
  const index = new Map(nodes.map((n, i) => [n, i] as const));
  const at = (n: Node | null): number | null => (n === null ? null : (index.get(n) ?? null));
  const depth = nodes.map(() => 0);
  nodes.forEach((n, i) => {
    const d = depth[i] ?? 0;
    const l = at(n.left);
    const r = at(n.right);
    if (l !== null) depth[l] = d + 1;
    if (r !== null) depth[r] = d + 1;
  });
  const shape = nodes.map((n, i) => ({ id: i, value: n.val, left: at(n.left), right: at(n.right) }));
  return { nodes, depth, shape };
}

function picture(v: Vars, input: In): Viz {
  const x = v['node.val'];
  const id = typeof x === 'number' ? (input.shape.find((s) => s.value === x)?.id ?? null) : null;
  const out = v['out'];
  const done = Array.isArray(out) ? out.filter((y): y is number => typeof y === 'number') : [];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: 0,
    current: id,
    visited: [],
    queue: [],
    output: done.length > 0 ? [done] : [],
  };
}

/** The level-order writer both listings end with. */
const tail = `  queue.push(fixed);
  while (queue.length > 0) {
    node = queue.shift();
    if (node === null) {
      out.push(null);
      continue;
    }
    out.push(node.val);
    queue.push(node.left, node.right);
  }
  while (out.length > 0 && out[out.length - 1] === null) {
    out.pop();
  }
  return out;
}`;

/** Notes for the three declarations at the top of both listings (lines 2–4). */
const topNotes: LineNote[] = [
  N(2, 'Creates out, the level-order list that will be returned.', 'Odyssey prints the corrected tree as values row by row, with null for a missing child.', 'An empty array, filled at the end.', 'Returning the root node is what the original asks; a list is easier to compare and print.', 'Preparing the output of a tree-to-list conversion.'),
  N(3, 'Creates queue for the final level-order walk.', 'A queue visits slots row by row, which is exactly level order.', 'An empty array used first-in, first-out.', 'Declaring it here, not at the end, keeps it visible in the panel all along.', 'Breadth-first walks of a tree.'),
  N(4, 'Declares node, the cursor of the final walk.', 'The walk at the end needs a variable for the slot it is looking at.', 'Starts as null; the helper functions have their own parameter of the same name.', 'A different name for the cursor would work just as well.', 'Preparing a cursor before a loop.'),
];

function tailNotes(at: number): LineNote[] {
  return [
    N(at, 'Puts the corrected root in the queue.', 'The level-order walk starts from the root.', 'push adds fixed; the root is never the bad node, so it is real.', 'Starting from root gives the same node, since the root is never removed.', 'Seeding a breadth-first walk.'),
    N(at + 1, 'Keeps going while slots are waiting in the queue.', 'Every node and every missing child must be written once.', 'Checks the queue length before each pass.', 'Counting nodes first would miss the null slots.', 'The standard loop of a breadth-first walk.'),
    N(at + 2, 'Takes the front slot out of the queue.', 'The front slot is the next one in level order.', 'shift removes and returns the first element.', 'An index pointer instead of shift is faster for big trees; nine nodes do not need it.', 'Reading the next item of a queue.'),
    N(at + 3, 'Checks whether this slot is a missing child.', 'A missing child is written as null and has no children of its own.', 'Compares the slot with null.', 'Skipping nulls entirely would lose the shape of the tree.', 'Writing gaps in a level-order list.'),
    N(at + 4, 'Writes null for the missing child.', 'The reader of the list needs the gap to know where later nodes hang.', 'push adds null at the end of out.', 'Writing a marker like # is the same idea; null matches the input format.', 'Keeping a tree\'s shape in a flat list.'),
    N(at + 5, 'Moves on to the next slot without queueing children.', 'A missing child has no left or right to add.', 'continue jumps back to the loop test.', 'An else block would work the same with deeper nesting.', 'Skipping the rest of a pass for a special case.'),
    N(at + 7, 'Writes the value of this real node.', 'The node belongs at this position of the level order.', 'push adds node.val at the end of out.', 'Writing the node object would print badly and compare by identity.', 'Recording a visit in a breadth-first walk.'),
    N(at + 8, 'Queues both children, missing ones included.', 'Their slots come later in level order, after everything already queued.', 'push adds node.left then node.right; either may be null.', 'Queueing only real children would drop the null gaps from the output.', 'Expanding a node in a breadth-first walk.'),
    N(at + 10, 'Loops while the list ends with a null.', 'Trailing nulls carry no information, and the inputs leave them out.', 'Looks at the last element each time round.', 'Trimming during the walk would need lookahead; trimming afterwards is simpler.', 'Normalising a level-order list.'),
    N(at + 11, 'Drops one trailing null.', 'Removes gaps after the last real node so equal trees print the same.', 'pop removes the last element of out.', 'Slicing at the last non-null index does the same in one step.', 'Cleaning the end of a list.'),
    N(at + 13, 'Returns the corrected tree as a level-order list.', 'This is the answer Odyssey prints and the tests compare.', 'out holds values and nulls, row by row, with no trailing nulls.', 'Returning the root node is the original\'s choice; the list shows the same tree.', 'Handing back a tree in a printable form.'),
  ];
}

const header = solveNote(
  'removes the one node whose right pointer wrongly leads to a node on its own row, with everything below it',
  'root (the top node of the damaged tree)',
  'A plain function; the nodes are plain objects with val, left and right, cut in place.',
  'Repairing linked structures with one bad pointer, and any search for an edge that breaks a level rule.',
);

/** A random tree with distinct values. */
function randomDistinctTree(rand: () => number, n: number): TreeNode {
  const pool: number[] = [];
  for (let x = -40; x <= 40; x++) pool.push(x);
  const take = (): number => pool.splice(randInt(rand, 0, pool.length - 1), 1)[0] ?? 0;
  const root: TreeNode = { val: take(), left: null, right: null };
  const all: TreeNode[] = [root];
  for (let k = 1; k < n; k++) {
    const node: TreeNode = { val: take(), left: null, right: null };
    const open = all.filter((t) => t.left === null || t.right === null);
    const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
    if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
    else parent.right = node;
    all.push(node);
  }
  return root;
}

export const correctABinaryTree = problem<In, Out>({
  id: 'correct-a-binary-tree',
  title: 'Correct a Binary Tree',
  source: restCredit(507, 'Correct a Binary Tree', [
    tufPage('correct-a-binary-tree', 'Correct a Binary Tree'),
    doocs(1660, 'Correct a Binary Tree'),
    leetcode('correct-a-binary-tree', 1660, 'Correct a Binary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0507'],
  fields: [
    {
      name: 'tree',
      label: 'Healthy tree, level by level',
      hint: `Values row by row, null for a missing child: 6, 2, 9, 4, null, null, 7. 3 to ${S(MAX_NODES)} nodes with different values from -99 to 99.`,
    },
    { name: 'from', label: 'Value of the bad node', hint: 'Its right child must be empty; its right pointer will be bent to the node "to".' },
    { name: 'to', label: 'Value of the node it wrongly points to', hint: 'A node on the same row, somewhere to the right of "from".' },
  ],
  limits: `3–${S(MAX_NODES)} nodes with different values from -99 to 99; "from" and "to" are on the same row, "to" to the right, and "from" has no right child. (The original allows up to 10⁴ nodes with values up to ±10⁹.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 3, max: MAX_NODES });
    if (!t.ok) return t;
    const { nodes, depth, shape } = build(t.input);
    const seen = new Set<number>();
    for (const n of nodes) {
      if (seen.has(n.val)) return err('tree', `${S(n.val)} appears twice; every node needs its own value.`);
      seen.add(n.val);
    }
    const fv = intValue(raw['from'], 'from', -99, 99);
    if (!fv.ok) return fv;
    const tv = intValue(raw['to'], 'to', -99, 99);
    if (!tv.ok) return tv;
    const fi = nodes.findIndex((n) => n.val === fv.input);
    if (fi < 0) return err('from', `${S(fv.input)} is not a value in the tree.`);
    const ti = nodes.findIndex((n) => n.val === tv.input);
    if (ti < 0) return err('to', `${S(tv.input)} is not a value in the tree.`);
    if (fi === ti) return err('to', '"to" must be a different node from "from".');
    if (depth[fi] !== depth[ti]) return err('to', `${S(tv.input)} is not on the same row as ${S(fv.input)}.`);
    if (ti < fi) return err('to', `${S(tv.input)} is to the left of ${S(fv.input)}; it must be to the right.`);
    const bad = nodes[fi];
    if (bad === undefined) return err('from', 'The bad node could not be found.');
    if (bad.right !== null) return err('from', `${S(fv.input)} already has a right child; the bad node's right side must be empty.`);
    bad.right = nodes[ti] ?? null;
    const root = nodes[0];
    if (root === undefined) return err('tree', 'The tree needs a root.');
    return { ok: true, input: { root, shape, level: t.input, from: fv.input, to: tv.input } };
  },
  oracle({ level, from }) {
    const root = rootOf(level);
    const stack: TreeNode[] = root === null ? [] : [root];
    while (stack.length > 0) {
      const n = stack.pop();
      if (n === undefined) break;
      if (n.left !== null && n.left.val === from) n.left = null;
      if (n.right !== null && n.right.val === from) n.right = null;
      if (n.left !== null) stack.push(n.left);
      if (n.right !== null) stack.push(n.right);
    }
    return levelArray(root);
  },
  format: (o) => `[${o.map((x) => (x === null ? 'null' : S(x))).join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Measure depths: a right child on its parent\'s own row is the bad link',
    idea: 'A healthy right child is always one row below its parent; the bad pointer leads to a node on the same row. So walk the tree and, at every node with a right child, measure both depths with a fresh row-by-row search from the root. The node where the two depths are equal is the bad one: cut it away. Each depth search costs a walk of the tree, so the total is quadratic.',
    watch: ['node.val', 'gap', 'depth', 'level.length', 'queue.length', 'out'],
    listing: `function solve({ root }) {
  const out = [];
  const queue = [];
  let node = null;
  let level = [];
  let depth = 0;
  let gap = -1;
  function depthOf(node) {
    level = [root];
    depth = 0;
    while (!level.includes(node)) {
      level = level.flatMap((n) => [n.left, n.right]).filter((n) => n !== null);
      depth += 1;
    }
    return depth;
  }
  function cut(node) {
    if (node === null) {
      return null;
    }
    gap = node.right === null ? -1 : depthOf(node.right) - depthOf(node);
    if (gap === 0) {
      return null;
    }
    node.left = cut(node.left);
    node.right = cut(node.right);
    return node;
  }
  const fixed = cut(root);
${tail}`,
    notes: [
      header,
      ...topNotes,
      N(5, 'Declares level, the row being looked at by a depth search.', 'Each depth search walks the tree one row at a time from the root.', 'Starts as an empty list; depthOf refills it.', 'Declaring it inside depthOf works too; here it stays visible in the panel.', 'A frontier for a row-by-row search.'),
      N(6, 'Declares depth, the row number found by the last search.', 'The bad node is recognised by comparing two depths.', 'Starts at 0, the root\'s row.', 'Storing every node\'s depth in a map at once is what a faster method would do.', 'A counter for a breadth-first search.'),
      N(7, 'Declares gap, the depth of a right child minus the depth of its parent.', 'A healthy right child gives 1; the bad pointer gives 0.', 'Starts at -1, meaning "no right child".', 'A boolean would do, but the number shows why the test passes or fails.', 'Turning a rule into a number that can be checked.'),
      N(8, 'Defines depthOf, which finds the row of a node by searching from the root.', 'Depth is not stored in the nodes, so it has to be measured.', 'Searches row by row and returns the first row that contains the node.', 'Passing depths down a recursion would avoid the searches; that is how the faster idea starts.', 'Measuring distance from the root with breadth-first search.'),
      N(9, 'Starts the search at the root\'s row.', 'The root is the only node on row 0.', 'level becomes a list holding the root.', 'Starting anywhere else would measure from the wrong place.', 'Seeding a breadth-first search.'),
      N(10, 'Resets the row counter.', 'Each search measures from scratch.', 'depth becomes 0.', 'Forgetting the reset would add the previous search\'s depth.', 'Resetting shared state before reuse.'),
      N(11, 'Keeps moving down while the node is not on this row.', 'The first row that contains the node is its true depth.', 'includes checks the row list for the node object.', 'A queue with depth pairs is the textbook form; whole rows are easier to read.', 'Breadth-first search by rows.'),
      N(12, 'Replaces level with the next row down.', 'The node was not on this row, so the search goes one row deeper.', 'flatMap collects all children, then filter drops the missing ones.', 'A loop with push does the same in several lines.', 'Building the next frontier of a breadth-first search.'),
      N(13, 'Counts one more row.', 'depth must match the row now held in level.', 'Adds 1 to depth.', 'Counting rows from the list length would not work; rows differ in size.', 'Counting levels in a breadth-first search.'),
      N(15, 'Returns the row where the node was found.', 'The first row that contains it is its shallowest, true depth.', 'Returns depth to the caller.', 'Returning the row list would also be possible but is not needed.', 'Reporting the distance found by a search.'),
      N(17, 'Defines cut, which walks the tree and drops the bad node.', 'Returning the (possibly removed) subtree lets each parent replace its child pointer.', 'Takes a node, returns the node or null when it must go.', 'Finding the bad node first and its parent second would need two walks.', 'Recursive pruning of a tree.'),
      N(18, 'Checks for a missing node.', 'There is nothing to check or cut below a gap.', 'Compares node with null.', 'Checking children before each call would repeat the test.', 'The base case of a recursive walk.'),
      N(19, 'Returns null for the missing node.', 'The parent keeps the gap as it was.', 'Returns null to the caller.', 'Returning undefined would break the comparison with null later.', 'Ending a branch of the recursion.'),
      N(21, 'Measures how far below this node its right child sits.', 'A healthy right child is one row lower; the bad pointer stays on the same row.', 'Two depth searches, subtracted; -1 when there is no right child.', 'Comparing with the left child does not work: the bad node may have no left child.', 'Checking a structural rule with measured values.'),
      N(22, 'Checks whether this node points sideways.', 'A gap of 0 means the right child is on this node\'s own row: this is the bad node.', 'Compares gap with 0.', 'Checking gap !== 1 would also treat a missing child (-1) as bad, which is wrong.', 'Recognising the target of a repair.'),
      N(23, 'Removes the bad node and everything below it.', 'The task says to delete the bad node with its subtree, but not the node it points to.', 'Returning null makes the parent drop its pointer to this node.', 'Setting node.right to null would keep the bad node, which must go.', 'Pruning a subtree during a recursive walk.'),
      N(25, 'Repairs the left subtree and reattaches what is left.', 'The bad node may be anywhere below.', 'node.left becomes the result of cut on it.', 'Searching the right side first works the same for this approach.', 'Recursive pruning.'),
      N(26, 'Repairs the right subtree and reattaches what is left.', 'The bad node may be on the right side too.', 'node.right becomes the result of cut on it.', 'Leaving out this call would miss a bad node on the right.', 'Recursive pruning.'),
      N(27, 'Keeps this node.', 'It passed the check, so its parent keeps pointing at it.', 'Returns node itself.', 'Returning a copy would break the in-place repair.', 'Returning a kept node from a pruning walk.'),
      N(29, 'Repairs the whole tree from the root.', 'The root is never the bad node, because it has no row-mates.', 'fixed is the root of the corrected tree.', 'Calling cut on the children only would also work, as the root is safe.', 'Starting a recursive repair.'),
      ...tailNotes(30),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each node with a right child starts two depth searches, and each search may scan the whole tree. The row lists, the recursion and the output take O(n) memory.' },
  },
  optimal: {
    name: 'Right-first walk with a set of visited nodes',
    idea: 'Walk the tree depth first, but always go right before left. On any row, a node further right is then visited before a node further left. The bad pointer leads to a node on its own row to the right, so by the time the walk reaches the bad node, its right target has already been visited. The first node whose right child is already in the visited set is the bad one: drop it with its subtree. One walk, one set.',
    watch: ['node.val', 'seen.size', 'queue.length', 'out'],
    listing: `function solve({ root }) {
  const out = [];
  const queue = [];
  let node = null;
  const seen = new Set();
  function fix(node) {
    if (node === null) {
      return null;
    }
    if (node.right !== null && seen.has(node.right)) {
      return null;
    }
    seen.add(node);
    node.right = fix(node.right);
    node.left = fix(node.left);
    return node;
  }
  const fixed = fix(root);
${tail}`,
    notes: [
      header,
      ...topNotes,
      N(5, 'Creates seen, the set of nodes the walk has already visited.', 'The bad node is the one whose right child was visited earlier in a right-first walk.', 'A Set of node objects; lookups take constant time on average.', 'A row-by-row walk from right to left with a set per row works too.', 'Detecting a second route to a node, as in cycle or duplicate checks.'),
      N(6, 'Defines fix, which walks right first and drops the bad node.', 'Returning the (possibly removed) subtree lets each parent replace its child pointer.', 'Takes a node, returns the node or null when it must go.', 'An explicit stack would avoid recursion for very deep trees.', 'Recursive pruning of a tree.'),
      N(7, 'Checks for a missing node.', 'There is nothing to check or cut below a gap.', 'Compares node with null.', 'Checking children before each call would repeat the test.', 'The base case of a recursive walk.'),
      N(8, 'Returns null for the missing node.', 'The parent keeps the gap as it was.', 'Returns null to the caller.', 'Returning undefined would break the comparison with null later.', 'Ending a branch of the recursion.'),
      N(10, 'Checks whether this node\'s right child was already visited.', 'Going right first, every node to the right on this row is visited before this one, so only the bad pointer can lead to a visited node.', 'seen.has looks the right child up; a missing right child is skipped first.', 'Checking the left child instead would never fire: the bad pointer is always a right pointer.', 'Spotting a link that reaches an already-visited node.'),
      N(11, 'Removes the bad node and everything below it.', 'The task deletes the bad node with its subtree, but not the node it points to.', 'Returning null makes the parent drop its pointer to this node.', 'Setting node.right to null would keep the bad node, which must go.', 'Pruning a subtree during a recursive walk.'),
      N(13, 'Marks this node as visited.', 'A bad node further left on this row may point to it later.', 'add puts the node object in the set.', 'Marking values works too here, since values are distinct.', 'Recording visits in a depth-first walk.'),
      N(14, 'Repairs the right subtree first and reattaches it.', 'Going right first is what makes the visited test correct.', 'node.right becomes the result of fix on it.', 'Going left first would reach the bad node before its target and miss it.', 'Choosing the traversal order to suit the check.'),
      N(15, 'Repairs the left subtree and reattaches it.', 'The bad node may be anywhere on the left side.', 'node.left becomes the result of fix on it.', 'Skipping it would miss a bad node on the left.', 'Recursive pruning.'),
      N(16, 'Keeps this node.', 'It passed the check, so its parent keeps pointing at it.', 'Returns node itself.', 'Returning a copy would break the in-place repair.', 'Returning a kept node from a pruning walk.'),
      N(18, 'Repairs the whole tree from the root.', 'The root is never the bad node, because it has no row-mates.', 'fixed is the root of the corrected tree.', 'A right-to-left breadth-first walk is the other O(n) answer.', 'Starting a recursive repair.'),
      ...tailNotes(19),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every node is visited once with one set lookup and one insertion. The set holds up to n nodes, and the recursion and the output take O(n) at most.' },
  },
  teaching: {
    statement: 'A binary tree has exactly one defect: one node\'s right pointer, which should be empty, was bent to point at another node on the same row, somewhere to its right. Remove the defective node together with every node under it (through its real left subtree), but keep the node it wrongly points to, which still belongs to its own parent. Return the corrected tree.',
    inputFormat: 'tree: the healthy tree, values row by row with null for a missing child, 3 to 9 different values from -99 to 99. from: the value of the defective node (its right child must be empty). to: the value of the node on the same row, further right, that it wrongly points to. The listing receives the damaged root.',
    outputFormat: 'The corrected tree as a level-order list in square brackets, null for a missing child, trailing nulls left out.',
    intuition: 'In a healthy tree every right child is one row below its parent. The bad pointer breaks that rule, and it always points to the right. A walk that visits right before left meets the target before the bad node, so the bad node is the first one whose right child has already been seen.',
    bruteForce: 'At every node with a right child, measure the depth of the node and of its right child with separate searches from the root; equal depths reveal the bad node. O(n²) time.',
    optimal: 'A right-first depth-first walk with a set of visited nodes: the first node whose right child is in the set is the bad one. O(n) time and O(n) memory. A right-to-left row-by-row walk works the same way.',
    edgeCases: [
      'The bad node and its target are siblings → the parent simply loses its left child.',
      'The target has children of its own → they stay, because only the bad node\'s own subtree is removed.',
      'The bad node has a left subtree → that subtree goes with it.',
      'Negative values are fine; values are distinct, so a value names one node.',
    ],
    mistakes: [
      'Removing the target node instead of the bad node.',
      'Walking left first with the visited set, which reaches the bad node before its target and misses the defect.',
      'Setting only the bad pointer to null, which keeps the bad node in the tree.',
      'Walking the bad pointer in a plain traversal and counting the target\'s subtree twice.',
    ],
    hints: [
      'In a healthy tree, how far below its parent is a right child? What is different about the bad pointer?',
      'If you visit every row from right to left, which of the two nodes involved do you meet first?',
    ],
    interview: 'Clarify that the bad node and its subtree are removed but the target is kept. Offer the right-to-left level-order walk or the right-first DFS with a visited set, both O(n), and explain why the order of the walk is what makes the visited check work.',
  },
  examples: [
    { name: 'Cousins', raw: { tree: '6, 2, 9, 4, null, null, 7', from: '4', to: '7' }, why: '4 is 2\'s child and 7 is 9\'s child on the same row; 4 is removed and 7 stays: [6, 2, 9, null, null, null, 7].' },
    { name: 'Bad node with a subtree, negative values', raw: { tree: '10, -4, 12, -7, null, 3, 8, 0', from: '-7', to: '3' }, why: 'The bad node -7 has a left child 0, which is removed with it; negative values throughout.' },
    { name: 'Siblings', raw: { tree: '5, 3, 8', from: '3', to: '8' }, why: 'The smallest case: the bad node points to its own sibling, so the root loses its left child: [5, null, 8].' },
    { name: 'Target with children', raw: { tree: '2, 1, 9, null, null, 6', from: '1', to: '9' }, why: 'The target 9 has a child 6; both stay, only 1 goes: [2, null, 9, 6].' },
  ],
  generate(rand) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const root = randomDistinctTree(rand, randInt(rand, 3, MAX_NODES));
      const rows: TreeNode[][] = [];
      let row: TreeNode[] = [root];
      while (row.length > 0) {
        rows.push(row);
        row = row.flatMap((n) => [n.left, n.right]).filter((n): n is TreeNode => n !== null);
      }
      const pairs: Array<[number, number]> = [];
      for (const r of rows) {
        for (let a = 0; a < r.length; a++) {
          for (let b = a + 1; b < r.length; b++) {
            const x = r[a];
            const y = r[b];
            if (x !== undefined && y !== undefined && x.right === null) pairs.push([x.val, y.val]);
          }
        }
      }
      if (pairs.length === 0) continue;
      const [from, to] = pairs[randInt(rand, 0, pairs.length - 1)] ?? [0, 0];
      return { tree: writeLevelTree(root), from: S(from), to: S(to) };
    }
    return { tree: '6, 2, 9, 4, null, null, 7', from: '4', to: '7' };
  },
});
