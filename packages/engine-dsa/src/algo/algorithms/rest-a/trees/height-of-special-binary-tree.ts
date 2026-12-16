import type { Parsed, Viz } from '../../../types.js';
import { err, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: TreeNode;
  /** The real tree edges, level order, for the picture and the oracle (the leaf ring is not in it). */
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 12;

const header = solveNote(
  'returns the height of a binary tree whose leaves are also joined into a ring through their left and right pointers',
  'root (the tree, leaf ring included)',
  'A plain function with a recursive helper inside is enough; the helper sees the shared answer without passing it around.',
  'Any structure that reuses pointers for a second purpose, such as threaded trees or rings of leaves, where a walk must tell real edges from extra links.',
);

/** Level-order layout of the real tree. */
function shapeOf(root: TreeNode): Shape[] {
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

/** Leaves left to right, then each leaf's right → next leaf and left → previous leaf, wrapping round. */
function linkLeaves(root: TreeNode): void {
  const leaves: TreeNode[] = [];
  const stack: TreeNode[] = [root];
  while (stack.length > 0) {
    const n = stack.pop();
    if (n === undefined) break;
    if (n.left === null && n.right === null) leaves.push(n);
    if (n.right !== null) stack.push(n.right);
    if (n.left !== null) stack.push(n.left);
  }
  const k = leaves.length;
  leaves.forEach((leaf, i) => {
    leaf.right = leaves[(i + 1) % k] ?? leaf;
    leaf.left = leaves[(i - 1 + k) % k] ?? leaf;
  });
}

function picture(v: Vars, input: In): Viz {
  const val = v['node.val'];
  const current = typeof val === 'number' ? (input.shape.find((s) => s.value === val)?.id ?? null) : null;
  const leaves = input.shape.filter((s) => s.left === null && s.right === null).map((s) => s.id);
  const output: number[][] = typeof v['height'] === 'number' ? [[v['height']]] : [];
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current, visited: leaves, queue: [], output };
}

export const heightOfSpecialBinaryTree = problem<In, number>({
  id: 'height-of-special-binary-tree',
  title: 'Height of Special Binary Tree',
  source: restCredit(1036, 'Height of Special Binary Tree', [
    tufPage('height-of-special-binary-tree', 'Height of Special Binary Tree'),
    doocs(2773, 'Height of Special Binary Tree'),
    leetcode('height-of-special-binary-tree', 2773, 'Height of Special Binary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t1036'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null for a missing child: 1, 2, 3, 4, 5. 2 to ${S(MAX_NODES)} distinct values from 1 to 99. The leaf ring is added for you, joining the leaves from left to right.`,
    },
  ],
  limits: `2–${S(MAX_NODES)} nodes with distinct values 1–99; the leaves are joined into a ring in left-to-right order. (The original allows up to 10⁴ nodes; twelve keep the tree and its ring readable.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: 1, hi: 99 });
    if (!t.ok) return t;
    if (t.input === null) return err('tree', 'The tree needs at least two nodes.');
    const shape = shapeOf(t.input);
    if (shape.length < 2) return err('tree', 'The tree needs at least two nodes: a root and one child.');
    const seen = new Set<number>();
    for (const s of shape) {
      if (seen.has(s.value)) return err('tree', `${S(s.value)} appears twice; every node needs its own value.`);
      seen.add(s.value);
    }
    linkLeaves(t.input);
    return { ok: true, input: { root: t.input, shape } };
  },
  oracle({ shape }) {
    let best = 0;
    const depth = new Map<number, number>([[0, 0]]);
    for (const s of shape) {
      const d = depth.get(s.id) ?? 0;
      best = Math.max(best, d);
      if (s.left !== null) depth.set(s.left, d + 1);
      if (s.right !== null) depth.set(s.right, d + 1);
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Find the leaves first, then walk without passing them',
    idea: 'First walk every pointer as if the tree were a general graph, with a seen set so the ring cannot loop forever, and mark each node whose neighbours point back at it as a leaf. Then walk down from the root, stopping at marked leaves, and keep the deepest depth. Two passes and two sets of size n.',
    watch: ['stack.length', 'node.val', 'seen.size', 'leaves.size', 'depth', 'height'],
    listing: `function solve({ root }) {
  const leaves = new Set();
  const seen = new Set();
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (seen.has(node)) {
      continue;
    }
    seen.add(node);
    if (node.left !== null && node.right !== null && node.left.right === node && node.right.left === node) {
      leaves.add(node);
    }
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  let height = 0;
  function walk(node, depth) {
    height = Math.max(height, depth);
    if (leaves.has(node)) {
      return;
    }
    if (node.left !== null) {
      walk(node.left, depth + 1);
    }
    if (node.right !== null) {
      walk(node.right, depth + 1);
    }
  }
  walk(root, 0);
  return height;
}`,
    notes: [
      header,
      N(2, 'Creates an empty set for the nodes found to be leaves.', 'The second walk must stop at leaves, so it needs to know which nodes they are.', 'A Set compares node objects by identity, so each node is stored once.', 'A flag written onto each node would also work but changes the input.', 'Remembering a property of nodes found in one pass for use in a later pass.'),
      N(3, 'Creates an empty set of nodes already visited in the first walk.', 'The leaf ring makes cycles, so without it the walk would go round the ring forever.', 'Every node is added the first time it is popped.', 'Counting visits per node is more than needed; seen or not is enough.', 'Any walk over a graph that may contain cycles.'),
      N(4, 'Starts the first walk with only the root on a stack.', 'An explicit stack visits everything reachable from the root without recursion.', 'An array used with push and pop is a last-in, first-out stack.', 'A queue would visit in a different order and find the same nodes.', 'Iterative depth-first search.'),
      N(5, 'Keeps walking while some node is waiting on the stack.', 'An empty stack means everything reachable has been taken off it.', 'The test reads only the stack\'s length, so it has no side effect.', 'A recursive helper would hide the stack inside the call stack.', 'The main loop of an iterative traversal.'),
      N(6, 'Takes the most recently pushed node off the stack.', 'This node is the one examined in this pass of the loop.', 'pop removes and returns the last element.', 'shift would take the oldest instead, turning the walk into breadth first.', 'Popping the next item of a depth-first search.'),
      N(7, 'Checks whether this node has already been handled.', 'Ring pointers and real edges both lead to leaves, so a node can be pushed several times.', 'Set.has looks the node up by identity in constant time.', 'Checking before pushing instead would also work, with the test moved.', 'Skipping repeats in a graph walk.'),
      N(8, 'Skips a node that was already handled.', 'Handling it again would repeat its work and push its neighbours again.', 'continue jumps straight to the loop test.', 'Wrapping the rest of the body in an else does the same with deeper nesting.', 'Ignoring duplicates found by a seen-set check.'),
      N(10, 'Marks the node as visited.', 'From now on the check above will skip it.', 'Set.add stores the node object.', 'Marking at push time would keep the stack shorter, at the same total cost.', 'Recording a first visit.'),
      N(11, 'Tests whether this node is a leaf of the ring.', 'A leaf\'s left neighbour points right back to it and its right neighbour points left back to it; a real parent is never pointed back at like that.', 'Both pointers must exist, then the two back-pointers are compared by identity.', 'Looking for null children does not work here: leaves have no null pointers any more.', 'Recognising a doubly linked ring by its back-pointers.'),
      N(12, 'Records the node as a leaf.', 'The second walk will stop here instead of following ring links.', 'Set.add stores the node.', 'Storing the node\'s value instead would also work because values are distinct.', 'Collecting nodes that pass a test.'),
      N(14, 'Checks whether the node has a left pointer.', 'Only an existing pointer can be followed.', 'A comparison with null.', 'Pushing null and skipping it after the pop would spread the check out.', 'Guarding a pointer before following it.'),
      N(15, 'Pushes whatever the left pointer leads to.', 'It may be a real child or a ring neighbour; the first walk must reach every node either way.', 'push adds it to the top of the stack.', 'Filtering out ring links here is exactly what the optimal approach does instead.', 'Expanding a node\'s neighbours in a graph walk.'),
      N(17, 'Checks whether the node has a right pointer.', 'Only an existing pointer can be followed.', 'A comparison with null.', 'Same choice as for the left pointer above.', 'Guarding a pointer before following it.'),
      N(18, 'Pushes whatever the right pointer leads to.', 'Every neighbour must be reached so that every leaf gets tested.', 'push adds it to the top of the stack.', 'The order of the two pushes only changes the visiting order.', 'Expanding a node\'s neighbours in a graph walk.'),
      N(21, 'Starts the answer, the deepest depth seen, at 0.', 'The root alone is at depth 0, so the height is at least 0.', 'A running maximum that the second walk raises.', 'Returning depths from the helper and taking a maximum there also works.', 'Keeping a best-so-far during a traversal.'),
      N(22, 'Declares walk(node, depth), which visits node and the real tree below it.', 'Depth is counted in edges from the root, so each step down adds one.', 'The helper is inside solve, so it can read leaves and update height.', 'A breadth-first walk level by level would count levels instead.', 'Depth-first search that carries the depth as an argument.'),
      N(23, 'Raises height if this node is deeper than any seen so far.', 'The height is the depth of the deepest node.', 'Math.max keeps the larger of the two numbers.', 'Updating only at leaves works too, since the deepest node is always a leaf.', 'Updating a running maximum.'),
      N(24, 'Checks whether this node is a leaf.', 'A leaf\'s pointers are ring links, not children, so the walk must not follow them.', 'Set.has looks it up among the leaves found in the first pass.', 'Testing back-pointers here directly would make the first pass unnecessary.', 'Stopping a tree walk at its leaves.'),
      N(25, 'Returns without going further from a leaf.', 'Nothing lies below a leaf; its pointers lead sideways round the ring.', 'A bare return goes back to the parent call.', 'Following the ring would count other leaves as deeper nodes and never end.', 'The base case of a tree recursion.'),
      N(27, 'Checks whether this inner node has a left child.', 'An inner node may have only one child, so the other pointer can be null.', 'A comparison with null.', 'Checking inside the call instead means an extra call for every missing child.', 'Guarding a child before recursing.'),
      N(28, 'Walks down into the left child, one level deeper.', 'Its subtree may hold the deepest node.', 'The call returns once that whole subtree has been visited.', 'An explicit stack of (node, depth) pairs would avoid recursion.', 'Recursing into a child with depth + 1.'),
      N(30, 'Checks whether this inner node has a right child.', 'The right side may be missing in a tree that leans left.', 'A comparison with null.', 'Same choice as for the left child.', 'Guarding a child before recursing.'),
      N(31, 'Walks down into the right child, one level deeper.', 'The deepest node may be on the right side.', 'The call returns once the right subtree has been visited.', 'The visiting order of the two children does not change the answer.', 'Recursing into a child with depth + 1.'),
      N(34, 'Starts the second walk at the root, at depth 0.', 'The root is the top of the tree, so every depth is measured from it.', 'walk(root, 0) returns once every real node has been visited.', 'Starting at depth 1 would count nodes instead of edges.', 'Kicking off a depth-first search.'),
      N(35, 'Returns the deepest depth found.', 'Every real node has been visited once.', 'height holds the largest depth seen.', 'Returning the number of levels would be height + 1.', 'Reporting a running maximum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The first walk handles each node once and each pointer once; the second visits each node once. Two sets of up to n nodes and a stack of up to about 2n entries are kept.' },
  },
  optimal: {
    name: 'One walk that refuses links pointing back',
    idea: 'Walk down from the root once. Before following node.left, ask whether that neighbour\'s right pointer comes straight back to node; if it does, it is a ring link between leaves, not a child. Do the same for node.right with its left pointer. Every real edge passes the test and every ring link fails it.',
    watch: ['node.val', 'depth', 'height'],
    listing: `function solve({ root }) {
  let height = 0;
  function dfs(node, depth) {
    height = Math.max(height, depth);
    if (node.left !== null && node.left.right !== node) {
      dfs(node.left, depth + 1);
    }
    if (node.right !== null && node.right.left !== node) {
      dfs(node.right, depth + 1);
    }
  }
  dfs(root, 0);
  return height;
}`,
    notes: [
      header,
      N(2, 'Starts the answer, the deepest depth seen, at 0.', 'The root alone has depth 0, so the height can never be below 0.', 'A variable of solve that every dfs call may raise.', 'Returning the depth from each call and taking maxima works equally well.', 'Keeping a running maximum during a traversal.'),
      N(3, 'Declares dfs(node, depth), which visits node and the real tree below it.', 'Each call handles one node and passes depth + 1 to its children.', 'The helper sees height from solve, so no extra argument is needed.', 'A breadth-first walk counting levels gives the same height.', 'Depth-first search carrying the depth.'),
      N(4, 'Raises height if this node is the deepest so far.', 'The height is the largest depth of any node.', 'Math.max keeps the larger number.', 'An if (depth > height) assignment does the same.', 'Updating a running maximum.'),
      N(5, 'Follows the left pointer only if it is a real child.', 'For a leaf, node.left is the previous leaf, whose right pointer leads straight back here; for a real child that never happens.', 'The null test runs first, so node.left.right is read only when node.left exists.', 'Collecting leaves in a separate pass first, as the brute force does, costs a second walk and two sets.', 'Telling real edges from extra links by a back-pointer test.'),
      N(6, 'Walks into the left child, one level deeper.', 'The deepest node may be in the left subtree.', 'The call returns after that subtree is finished.', 'An explicit stack of (node, depth) pairs avoids deep recursion.', 'Recursing into a child with depth + 1.'),
      N(8, 'Follows the right pointer only if it is a real child.', 'For a leaf, node.right is the next leaf, whose left pointer leads straight back here.', 'Again the null test guards the read of node.right.left.', 'Testing only one of the two pointers would let half of the ring links through.', 'The mirror image of the left-side test.'),
      N(9, 'Walks into the right child, one level deeper.', 'The deepest node may be in the right subtree.', 'The call returns after that subtree is finished.', 'Visiting right before left gives the same answer.', 'Recursing into a child with depth + 1.'),
      N(12, 'Starts the walk at the root, at depth 0.', 'Depths are counted in edges from the root.', 'dfs(root, 0) returns after every real node has been visited once.', 'Starting at 1 would count nodes on the path instead of edges.', 'Kicking off a depth-first search.'),
      N(13, 'Returns the deepest depth found.', 'Every node of the tree has been visited.', 'height holds the maximum depth.', 'The number of levels would be height + 1, a different convention.', 'Reporting a running maximum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once with two constant-time pointer tests. The only memory is the call stack, as deep as the tree: up to n for a tree shaped like a line.' },
  },
  teaching: {
    statement: 'A binary tree has been changed so that its leaves form a ring: taking the leaves from left to right, each leaf\'s right pointer now leads to the next leaf and its left pointer to the previous one, with the last leaf leading back to the first. Inner nodes keep their ordinary children. Return the height of the tree: the number of edges on the longest path from the root down to a node.',
    inputFormat: 'tree: the original tree written level by level, null for a missing child. The leaf ring is added when the input is read.',
    outputFormat: 'One number: the height, counted in edges (a root with one child has height 1).',
    intuition: 'A normal height walk stops at null children, but leaves have no null pointers any more, so a normal walk would run round the ring forever. The fix is to recognise ring links: a ring link from leaf A to leaf B is always answered by a link from B straight back to A, which a real parent-child edge never has.',
    bruteForce: 'Walk every pointer with a seen set to find all nodes, mark the nodes whose neighbours point back at them as leaves, then do an ordinary height walk that stops at marked leaves: O(n) time, O(n) memory, two passes.',
    optimal: 'One depth-first walk that follows node.left only if node.left.right is not node, and node.right only if node.right.left is not node: O(n) time, O(h) call stack.',
    edgeCases: [
      'A single leaf: it points to itself on both sides, and the back-pointer test still stops the walk there.',
      'A tree shaped like a line (every node has one child): one leaf, height = number of nodes - 1, and the recursion is n deep.',
      'Exactly two leaves: each is both the next and the previous leaf of the other.',
      'A root with one child has height 1, because height counts edges.',
    ],
    mistakes: [
      'Stopping only at null children: leaves have no nulls any more, so the walk loops round the ring.',
      'Counting nodes instead of edges, which gives one more than the answer.',
      'Testing only node.left.right and not node.right.left, so the walk escapes through the other ring direction.',
    ],
    hints: ['If you follow a ring link from one leaf to its neighbour, where does the neighbour\'s opposite pointer lead?', 'Can a real child ever point back to its parent through its own left or right pointer?'],
    interview: 'Clarify that height counts edges and how the ring is ordered. Point out that the usual null-based base case fails, then give the back-pointer test; note the recursion depth on a line-shaped tree and offer an explicit stack.',
  },
  examples: [
    { name: 'Uneven tree with three leaves', raw: { tree: '1, 2, 3, 4, 5, null, 6, null, null, 7' }, why: 'Leaves 4, 7 and 6 form the ring; node 3 has no left child and node 5 no right child. The deepest path 1 → 2 → 5 → 7 has 3 edges.' },
    { name: 'A line of nodes', raw: { tree: '1, 2, null, 3, null, 4' }, why: 'The skewed case: one leaf that points to itself both ways, and a height of 3.' },
    { name: 'Root and one right child', raw: { tree: '5, null, 9' }, why: 'The smallest allowed tree: the single leaf rings to itself and the height is 1.' },
    { name: 'Full tree of seven', raw: { tree: '1, 2, 3, 4, 5, 6, 7' }, why: 'Four leaves in the ring, every inner node has both children, height 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_NODES);
    const pool = Array.from({ length: 99 }, (_, k) => k + 1);
    const take = (): number => {
      const at = randInt(rand, 0, pool.length - 1);
      const x = pool[at] ?? 1;
      pool.splice(at, 1);
      return x;
    };
    const root: TreeNode = { val: take(), left: null, right: null };
    const all: TreeNode[] = [root];
    const line = rand() < 0.2;
    for (let k = 1; k < n; k++) {
      const node: TreeNode = { val: take(), left: null, right: null };
      const open = line ? all.slice(-1) : all.filter((x) => x.left === null || x.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    return { tree: writeLevelTree(root) };
  },
});
