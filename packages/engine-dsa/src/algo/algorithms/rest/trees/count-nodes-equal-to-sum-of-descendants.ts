import type { Parsed, Viz } from '../../../types.js';
import { err, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { parseTree, rootOf, type Level } from '../../tree/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  readonly root: Node;
  readonly shape: ReadonlyArray<Shape>;
  readonly level: Level;
}

const MAX_NODES = 9;

/** Real nodes (with level-order ids) and their shape from a level array. */
function build(level: Level): { root: Node | null; shape: Shape[] } {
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

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: [],
  };
}

const header = solveNote(
  'counts the nodes whose value equals the sum of all the values below them',
  'root (the tree\'s top node)',
  'A plain function; the nodes are plain objects with val, left and right.',
  'Any check that compares a node with a total of its whole subtree: budgets, folder sizes, org charts.',
);

export const countNodesEqualToSumOfDescendants = problem<In, number>({
  id: 'count-nodes-equal-to-sum-of-descendants',
  title: 'Count Nodes Equal to Sum of Descendants',
  source: restCredit(523, 'Count Nodes Equal to Sum of Descendants', [
    tufPage('count-nodes-equal-to-sum-of-descendants', 'Count Nodes Equal to Sum of Descendants'),
    doocs(1973, 'Count Nodes Equal to Sum of Descendants'),
    leetcode('count-nodes-equal-to-sum-of-descendants', 1973, 'Count Nodes Equal to Sum of Descendants'),
  ]),
  family: 'tree',
  catalogueIds: ['t0523'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null for a missing child: 13, 5, 3, 2, 3, null, 0. 1 to ${S(MAX_NODES)} nodes, values 0 to 99 (repeats allowed).`,
    },
  ],
  limits: `1–${S(MAX_NODES)} nodes with values from 0 to 99. (The original allows up to 10⁵ nodes with values up to 10⁵.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    for (const v of t.input) {
      if (v !== null && v < 0) return err('tree', `${S(v)} is negative; values run from 0 to 99.`);
    }
    const b = build(t.input);
    if (b.root === null) return err('tree', 'The tree needs at least one node.');
    return { ok: true, input: { root: b.root, shape: b.shape, level: t.input } };
  },
  oracle({ level }) {
    const root = rootOf(level);
    const all: TreeNode[] = [];
    const stack: TreeNode[] = root === null ? [] : [root];
    while (stack.length > 0) {
      const n = stack.pop();
      if (n === undefined) break;
      all.push(n);
      if (n.left !== null) stack.push(n.left);
      if (n.right !== null) stack.push(n.right);
    }
    let hits = 0;
    for (const n of all) {
      let below = 0;
      const todo: TreeNode[] = [n.left, n.right].filter((x): x is TreeNode => x !== null);
      while (todo.length > 0) {
        const d = todo.pop();
        if (d === undefined) break;
        below += d.val;
        if (d.left !== null) todo.push(d.left);
        if (d.right !== null) todo.push(d.right);
      }
      if (below === n.val) hits++;
    }
    return hits;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'For every node, add up its descendants with a fresh walk',
    idea: 'Visit every node. At each one, run a separate walk over its left and right subtrees to add up all the values below it, and compare that total with the node\'s value. The same nodes are summed again and again, once for every ancestor they have, so a skewed tree costs quadratic time.',
    watch: ['node.val', 'below', 'count', 'node.id'],
    listing: `function solve({ root }) {
  let count = 0;
  let below = 0;
  function total(node) {
    if (node === null) {
      return 0;
    }
    return node.val + total(node.left) + total(node.right);
  }
  function visit(node) {
    if (node === null) {
      return;
    }
    below = total(node.left) + total(node.right);
    if (below === node.val) {
      count += 1;
    }
    visit(node.left);
    visit(node.right);
  }
  visit(root);
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of matching nodes at zero.', 'Each node whose value equals its descendants\' sum adds one.', 'A plain number that only grows.', 'Returning counts from the recursion works too; a shared counter is simpler to read.', 'Counting things found during a walk.'),
      N(3, 'Declares below, the sum of the current node\'s descendants.', 'It is compared with the node\'s value right after it is computed.', 'Starts at 0 and is overwritten at every node.', 'A local constant inside visit works the same; here it stays visible in the panel.', 'Holding an intermediate result.'),
      N(4, 'Defines total, which adds up every value in a subtree.', 'The descendants of a node are exactly its two subtrees.', 'Returns the value of the node plus the totals of its children.', 'Summing with an explicit stack also works.', 'Recursive aggregation over a tree.'),
      N(5, 'Checks for an empty subtree.', 'An empty subtree adds nothing.', 'Compares node with null.', 'Checking children before each call would repeat the test.', 'The base case of a recursive sum.'),
      N(6, 'Returns 0 for an empty subtree.', 'Zero is the neutral value of a sum.', 'Returns the number 0.', 'Returning null would turn the sum into a string or NaN.', 'The base value of a sum.'),
      N(8, 'Adds this value to the totals of both subtrees.', 'A subtree\'s total is its root plus everything below.', 'Two recursive calls and two additions.', 'Caching totals would avoid repeats; that is the optimal idea.', 'Recursive sum of a tree.'),
      N(10, 'Defines visit, which checks every node once.', 'Every node is a candidate.', 'A preorder walk: check the node, then its children.', 'Any traversal order gives the same count.', 'Visiting every node of a tree.'),
      N(11, 'Checks for a missing node.', 'There is nothing to check below a gap.', 'Compares node with null.', 'Checking children before each call would repeat the test.', 'The base case of a recursive walk.'),
      N(12, 'Returns from an empty branch.', 'Nothing to count here.', 'A bare return with no value.', 'Returning 0 and adding counts up would also work.', 'Ending a branch of the recursion.'),
      N(14, 'Adds up all the values below this node.', 'The descendants are everything in the left and right subtrees.', 'Calls total on both children and adds the results.', 'Using total(node) - node.val is the same with one call.', 'Computing a subtree aggregate on demand.'),
      N(15, 'Checks whether the node equals the sum of its descendants.', 'That is the condition being counted.', 'Compares below with node.val.', 'A leaf has descendants summing to 0, so a leaf with value 0 counts.', 'Testing a condition at each node.'),
      N(16, 'Counts this node.', 'It meets the condition.', 'Adds 1 to count.', 'Collecting the nodes in a list would allow printing them too.', 'Incrementing a counter.'),
      N(18, 'Checks the left subtree.', 'Every node must be checked.', 'Recursive call on node.left.', 'An explicit stack would avoid recursion.', 'Walking a whole tree.'),
      N(19, 'Checks the right subtree.', 'Every node must be checked.', 'Recursive call on node.right.', 'An explicit stack would avoid recursion.', 'Walking a whole tree.'),
      N(21, 'Starts the walk at the root.', 'The root is checked first, then everything below it.', 'Calls visit with the root.', 'Starting below the root would skip it.', 'Starting a recursive walk.'),
      N(22, 'Returns the number of matching nodes.', 'This is the answer.', 'count after the whole walk.', 'Returning the list of nodes would answer a different question.', 'Returning the result of a count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(h)', reason: 'Each node starts a walk over its whole subtree, so a node is summed once for every ancestor; in a skewed tree that is about n²/2 additions. Only the recursion stack of height h is used.' },
  },
  optimal: {
    name: 'One post-order walk that returns subtree sums',
    idea: 'Let the walk return the sum of each subtree. A node first asks its two children for their sums; their total is exactly the sum of its descendants, which is compared with its value right there. The node then hands its own subtree sum (descendants plus itself) up to its parent. Every node is added once.',
    watch: ['node.val', 'below', 'count', 'node.id'],
    listing: `function solve({ root }) {
  let count = 0;
  let below = 0;
  function sum(node) {
    if (node === null) {
      return 0;
    }
    below = sum(node.left) + sum(node.right);
    if (below === node.val) {
      count += 1;
    }
    return below + node.val;
  }
  sum(root);
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of matching nodes at zero.', 'Each node whose value equals its descendants\' sum adds one.', 'A plain number that only grows.', 'Returning a pair (sum, count) from the recursion avoids the shared counter.', 'Counting things found during a walk.'),
      N(3, 'Declares below, the descendants\' sum of the node being finished.', 'It is set after both children are done and used at once, before any other call can change it.', 'Starts at 0 and is overwritten at every node.', 'A local constant inside sum is the more usual style; here it stays visible in the panel.', 'Holding an intermediate result.'),
      N(4, 'Defines sum, which returns the total of a subtree and counts matches on the way.', 'One walk can both answer the question at each node and pass the information up.', 'Post-order: children first, then the node.', 'Pre-order cannot work: a node\'s check needs its children\'s totals first.', 'Bottom-up aggregation, the core of most tree DP.'),
      N(5, 'Checks for an empty subtree.', 'An empty subtree has total 0 and nothing to count.', 'Compares node with null.', 'Checking children before each call would repeat the test.', 'The base case of a recursive sum.'),
      N(6, 'Returns 0 for an empty subtree.', 'Zero is the neutral value of a sum.', 'Returns the number 0.', 'Returning null would turn the sum into NaN.', 'The base value of a sum.'),
      N(8, 'Adds up the sums of both subtrees: the node\'s descendants.', 'The children report their whole subtree totals, so nothing is summed twice.', 'Two recursive calls; their results are added and stored in below.', 'Calling total separately for each node is the quadratic brute force.', 'Combining children\'s answers in post-order.'),
      N(9, 'Checks whether the node equals the sum of its descendants.', 'That is the condition being counted.', 'Compares below with node.val.', 'A leaf has descendants summing to 0, so a leaf with value 0 counts.', 'Testing a condition at each node.'),
      N(10, 'Counts this node.', 'It meets the condition.', 'Adds 1 to count.', 'Collecting the nodes in a list would allow printing them too.', 'Incrementing a counter.'),
      N(12, 'Hands this subtree\'s total up to the parent.', 'The parent needs everything below it, which includes this node.', 'Returns the descendants\' sum plus this value.', 'Returning only below would leave this node out of its parent\'s sum.', 'Returning an aggregate from a post-order walk.'),
      N(14, 'Runs the walk from the root.', 'Every node is reached from the root.', 'The returned total of the whole tree is not needed.', 'Storing it would allow other checks, such as the whole-tree sum.', 'Starting a recursive walk.'),
      N(15, 'Returns the number of matching nodes.', 'This is the answer.', 'count after the whole walk.', 'Returning the list of nodes would answer a different question.', 'Returning the result of a count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is entered once and does a constant amount of work after its children report back. The recursion stack is as deep as the tree\'s height h.' },
  },
  teaching: {
    statement: 'Given a binary tree of non-negative values, count the nodes whose value is equal to the sum of the values of all their descendants (every node below them, not just the children). A node with no descendants has a descendants\' sum of 0.',
    inputFormat: 'tree: values row by row, null for a missing child, 1 to 9 nodes with values from 0 to 99; values may repeat. The listing receives the root node.',
    outputFormat: 'One number: how many nodes equal the sum of their descendants.',
    intuition: 'The sum of a node\'s descendants is the sum of its left subtree plus the sum of its right subtree. If every call returns its subtree\'s sum, the parent gets its descendants\' sum for free from its two children.',
    bruteForce: 'For each node, walk both subtrees again to add up the descendants: O(n²) time in a skewed tree.',
    optimal: 'A post-order walk that returns subtree sums; each node compares the sum of its children\'s results with its own value and passes total plus value upward. O(n) time, O(h) stack.',
    edgeCases: [
      'A leaf with value 0 counts, because its descendants sum to 0.',
      'A single node counts only if its value is 0.',
      'A skewed chain → recursion as deep as the number of nodes, and the brute force does about n²/2 additions.',
      'Repeated values are fine; nodes are compared with their own descendants only.',
    ],
    mistakes: [
      'Comparing with the children\'s values only, instead of the whole subtrees below.',
      'Returning below instead of below + value, so parents miss the node itself.',
      'Forgetting that a leaf with value 0 matches.',
      'With large values in the original limits, sums can overflow a 32-bit integer; use a 64-bit type there.',
    ],
    hints: [
      'What is the relation between a node\'s descendants\' sum and the sums of its two subtrees?',
      'If your recursive function returns something, what should it return so the parent can do its own check?',
    ],
    interview: 'Say up front that this is a post-order problem: each node needs its children\'s totals. Give the O(n) version straight away, mention that it is the same pattern as subtree-sum or tilt problems, and note overflow for the original value range.',
  },
  examples: [
    { name: 'Three matches', raw: { tree: '13, 5, 3, 2, 3, null, 0' }, why: '13 = 5 + 3 + 2 + 3 + 0, 5 = 2 + 3, and the leaf 0 has nothing below it: 3 matches.' },
    { name: 'Single zero', raw: { tree: '0' }, why: 'One node with value 0 and no descendants: 0 equals the empty sum, so the count is 1.' },
    { name: 'Skewed chain', raw: { tree: '6, 3, null, 2, null, 1' }, why: 'A left chain: 6 = 3 + 2 + 1 and 3 = 2 + 1, but 2 ≠ 1 and the leaf 1 ≠ 0: count 2.' },
    { name: 'No matches', raw: { tree: '4, 9, 1' }, why: 'The root\'s descendants sum to 10 and both leaves are non-zero, so nothing matches.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const small = rand() < 0.6;
    const val = (): number => (small ? randInt(rand, 0, 5) : randInt(rand, 0, 99));
    const root: TreeNode = { val: val(), left: null, right: null };
    const all: TreeNode[] = [root];
    const chain = rand() < 0.2;
    for (let k = 1; k < n; k++) {
      const node: TreeNode = { val: val(), left: null, right: null };
      const open = chain ? [all[all.length - 1] ?? root] : all.filter((t) => t.left === null || t.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    const fixUp = (t: TreeNode | null): number => {
      if (t === null) return 0;
      const below = fixUp(t.left) + fixUp(t.right);
      if (below <= 99 && rand() < 0.4) t.val = below;
      return below + t.val;
    };
    fixUp(root);
    return { tree: writeLevelTree(root) };
  },
});
