import type { Parsed, Viz } from '../../../types.js';
import { err, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly root: TreeNode;
  readonly low: number;
  readonly high: number;
}

const MAX_NODES = 12;

const header = solveNote(
  'returns the sum of the values in the binary search tree that lie between low and high, both included',
  'root, low and high',
  'A recursive helper fits a tree naturally: each call handles one node and hands its children to further calls.',
  'Range totals over ordered data: sales between two prices, readings between two thresholds.',
);

/** Nodes in level order, numbered from 0, for the picture. */
function layout(root: TreeNode): { nodes: Array<{ id: number; value: number; left: number | null; right: number | null }>; byValue: Map<number, number> } {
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
  const nodes = order.map((n, k) => ({
    id: k,
    value: n.val,
    left: n.left === null ? null : (ids.get(n.left) ?? null),
    right: n.right === null ? null : (ids.get(n.right) ?? null),
  }));
  return { nodes, byValue: new Map(order.map((n, k) => [n.val, k] as const)) };
}

function picture(v: Vars, input: In): Viz {
  const { nodes, byValue } = layout(input.root);
  const val = v['node.val'];
  const current = typeof val === 'number' ? (byValue.get(val) ?? null) : null;
  const inRange = nodes.filter((n) => n.value >= input.low && n.value <= input.high).map((n) => n.id);
  const output: number[][] = typeof v['total'] === 'number' ? [[v['total']]] : [];
  return { kind: 'tree', nodes, root: 0, current, visited: inRange, queue: [], output };
}

function inorder(root: TreeNode): number[] {
  const out: number[] = [];
  const stack: TreeNode[] = [];
  let cur: TreeNode | null = root;
  while (cur !== null || stack.length > 0) {
    while (cur !== null) {
      stack.push(cur);
      cur = cur.left;
    }
    const top = stack.pop();
    if (top === undefined) break;
    out.push(top.val);
    cur = top.right;
  }
  return out;
}

function insert(root: TreeNode | null, x: number): TreeNode {
  const node: TreeNode = { val: x, left: null, right: null };
  if (root === null) return node;
  let cur = root;
  for (;;) {
    if (x < cur.val) {
      if (cur.left === null) {
        cur.left = node;
        return root;
      }
      cur = cur.left;
    } else {
      if (cur.right === null) {
        cur.right = node;
        return root;
      }
      cur = cur.right;
    }
  }
}

export const rangeSumInBst = problem<In, number>({
  id: 'range-sum-in-bst',
  title: 'Range Sum in BST',
  source: restCredit(992, 'Range Sum in BST', [tufPage('range-sum-in-bst', 'Range Sum in BST')]),
  family: 'tree',
  catalogueIds: ['t0992'],
  fields: [
    { name: 'tree', label: 'BST, level by level', hint: `Values row by row, null for a missing child: 10, 5, 15, 3, 7, null, 18. 1 to ${S(MAX_NODES)} distinct values from 1 to 99, forming a binary search tree.` },
    { name: 'low', label: 'low', hint: 'A whole number from 1 to 99: the smallest value that counts.' },
    { name: 'high', label: 'high', hint: 'A whole number from 1 to 99, at least low: the largest value that counts.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values 1–99 forming a BST; 1 ≤ low ≤ high ≤ 99. (The original allows up to 10⁴ nodes with values up to 10⁵; twelve nodes keep the tree readable.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: 1, hi: 99 });
    if (!t.ok) return t;
    if (t.input === null) return err('tree', 'The tree needs at least one node.');
    const vals = inorder(t.input);
    for (let k = 1; k < vals.length; k++) {
      const a = vals[k - 1] ?? 0;
      const b = vals[k] ?? 0;
      if (a === b) return err('tree', `${S(a)} appears twice; a binary search tree here holds distinct values.`);
      if (a > b) return err('tree', `This is not a binary search tree: reading left to right, ${S(a)} comes before ${S(b)}. Every left subtree must hold smaller values and every right subtree larger ones.`);
    }
    const low = intValue(raw['low'], 'low', 1, 99);
    if (!low.ok) return low;
    const high = intValue(raw['high'], 'high', 1, 99);
    if (!high.ok) return high;
    if (high.input < low.input) return err('high', `high (${S(high.input)}) must be at least low (${S(low.input)}).`);
    return { ok: true, input: { root: t.input, low: low.input, high: high.input } };
  },
  oracle({ root, low, high }) {
    let s = 0;
    const stack: TreeNode[] = [root];
    while (stack.length > 0) {
      const n = stack.pop();
      if (n === undefined) break;
      if (n.val >= low && n.val <= high) s += n.val;
      if (n.left !== null) stack.push(n.left);
      if (n.right !== null) stack.push(n.right);
    }
    return s;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Visit every node',
    idea: 'Walk the whole tree depth first, as if it were any binary tree, and add each value that lies between low and high. It ignores the ordering of a BST, so it always visits all n nodes.',
    watch: ['node.val', 'total'],
    listing: `function solve({ root, low, high }) {
  let total = 0;
  function visit(node) {
    if (node === null) {
      return;
    }
    if (node.val >= low && node.val <= high) {
      total += node.val;
    }
    visit(node.left);
    visit(node.right);
  }
  visit(root);
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the running total at 0.', 'Values in range are added to it as they are found.', 'A variable of solve, so every visit call can add to it.', 'Returning sums from each call works too; that is the optimal version.', 'Accumulating a result during a traversal.'),
      N(3, 'Declares visit(node), which looks at node and everything below it.', 'A tree is made of smaller trees, so one call per node covers all of it.', 'visit is declared inside solve, so it can see total, low and high.', 'An explicit stack would avoid recursion at the cost of more lines.', 'Depth-first traversal of a binary tree.'),
      N(4, 'Checks for a missing child.', 'Calls are made on both children even when one is absent.', 'A null node has nothing to add or visit.', 'Checking before each call instead puts the test in two places.', 'The base case of a tree recursion.'),
      N(5, 'Returns at once from an empty subtree.', 'There is nothing below a null link.', 'A bare return goes back to the parent call.', 'Returning 0 matters only when calls return sums.', 'Leaving a recursion at an empty node.'),
      N(7, 'Checks whether this node\'s value is inside [low, high].', 'Only values within the range, ends included, count.', 'Two comparisons joined with &&.', 'Writing low <= node.val reads the same; the order is style.', 'Filtering items by an inclusive range.'),
      N(8, 'Adds the value to the total.', 'It lies in the range, so it belongs in the sum.', 'total grows by node.val.', 'Collecting values in a list and summing later costs memory.', 'Accumulating a filtered sum.'),
      N(10, 'Visits the left subtree.', 'This version does not use the BST order, so it always looks left.', 'The call returns once the whole left subtree is done.', 'Skipping it when node.val < low is the optimisation of the optimal version.', 'Recursing into a child.'),
      N(11, 'Visits the right subtree.', 'Every node must be seen, so the right side is visited too.', 'The call returns once the whole right subtree is done.', 'Skipping it when node.val > high is the optimisation of the optimal version.', 'Recursing into a child.'),
      N(13, 'Starts the walk at the root.', 'The root\'s subtree is the whole tree.', 'visit(root) returns only after every node has been seen.', 'Starting anywhere else would miss part of the tree.', 'Kicking off a traversal.'),
      N(14, 'Returns the total of the values in range.', 'Every node has been checked.', 'total holds the sum of the qualifying values.', 'Returning a count of them is a different question.', 'Reporting an accumulated result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each of the n nodes is visited once; the call stack is as deep as the tree height h (n for a skewed tree).' },
  },
  optimal: {
    name: 'Skip subtrees the BST order rules out',
    idea: 'In a BST everything left of a node is smaller and everything right is larger. So if a node is below low, its whole left subtree is too: only go right. If it is above high, only go left. Otherwise count it and go both ways.',
    watch: ['node.val'],
    listing: `function solve({ root, low, high }) {
  function sum(node) {
    if (node === null) {
      return 0;
    }
    if (node.val < low) {
      return sum(node.right);
    }
    if (node.val > high) {
      return sum(node.left);
    }
    return node.val + sum(node.left) + sum(node.right);
  }
  return sum(root);
}`,
    notes: [
      header,
      N(2, 'Declares sum(node), the total of in-range values in node\'s subtree.', 'Returning the sum from each call removes the need for a shared total.', 'Each call combines its own value with its children\'s sums.', 'A shared variable, as in the brute force, works too.', 'Tree recursion that returns a value.'),
      N(3, 'Checks for an empty subtree.', 'Calls reach null links below leaves.', 'node === null means there is nothing here.', 'Testing children before calling would spread the check out.', 'The base case of a tree recursion.'),
      N(4, 'Returns 0 for an empty subtree.', 'An empty subtree adds nothing to the sum.', '0 is the neutral value for addition.', 'Returning undefined would break the additions above.', 'The neutral result of an empty case.'),
      N(6, 'Checks whether this value is below low.', 'Then the node and its whole left subtree, which is even smaller, are out of range.', 'One comparison decides to skip a whole side.', 'Checking every node, as the brute force does, gives the same sum more slowly.', 'Pruning a BST search by its order.'),
      N(7, 'Returns only the right subtree\'s sum.', 'Only larger values, on the right, can still be in range.', 'The left subtree is never visited.', 'Visiting the left side would only add zeros.', 'Descending to the one side that can matter.'),
      N(9, 'Checks whether this value is above high.', 'Then the node and its whole right subtree, which is even larger, are out of range.', 'One comparison decides to skip a whole side.', 'Checking every node gives the same sum more slowly.', 'Pruning a BST search by its order.'),
      N(10, 'Returns only the left subtree\'s sum.', 'Only smaller values, on the left, can still be in range.', 'The right subtree is never visited.', 'Visiting the right side would only add zeros.', 'Descending to the one side that can matter.'),
      N(12, 'Adds this value to the sums of both subtrees.', 'The value is in range, and either side may hold more in-range values.', 'Both calls run, left first, and their results are added.', 'Visiting both sides is unavoidable here: in-range values may sit on both.', 'Combining a node with its children\'s results.'),
      N(14, 'Returns the sum for the whole tree.', 'The root\'s subtree is the whole tree.', 'sum(root) returns after the needed parts are visited.', 'Starting at the smallest in-range node needs a search first.', 'Kicking off a tree recursion and reporting its result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'In the worst case (every value in range) all n nodes are visited; often far fewer. The call stack is as deep as the height h.' },
  },
  teaching: {
    statement: 'You are given the root of a binary search tree (every left subtree holds smaller values and every right subtree larger ones) and two numbers low ≤ high. Return the sum of all node values v with low ≤ v ≤ high.',
    inputFormat: 'tree: the BST written level by level, null for a missing child. low, high: the inclusive range.',
    outputFormat: 'One number: the sum of the values in range (0 if none is).',
    intuition: 'Any traversal can sum the matching values. The BST order adds a shortcut: a node below low has a left subtree that is smaller still, so that subtree cannot contribute and need not be visited; symmetrically above high.',
    bruteForce: 'Visit every node and add the ones in range: O(n) time, O(h) stack.',
    optimal: 'Recurse, but go only right from a node below low and only left from a node above high: still O(n) in the worst case, O(h) stack, and it skips whole subtrees in practice.',
    edgeCases: ['A single node → its value if it is in range, else 0.', 'A skewed tree (all nodes in one line) makes the recursion n deep.', 'low and high equal → at most one value counts.', 'No value in range → the answer is 0.'],
    mistakes: ['Stopping at a node below low instead of continuing to its right subtree, which may hold in-range values.', 'Using < and > where the range is inclusive, losing values equal to low or high.', 'Pruning both sides at an in-range node.'],
    hints: ['If a node is smaller than low, what do you know about everything in its left subtree?', 'At a node inside the range, which of its subtrees can still hold answers?'],
    interview: 'Start with the plain traversal, then use the BST property to prune. Mention that the worst case stays O(n) when everything is in range, and that an iterative stack avoids deep recursion on skewed trees.',
  },
  examples: [
    { name: 'Pruning on both sides', raw: { tree: '10, 5, 15, 3, 7, null, 18', low: '7', high: '15' }, why: '3 is below low and 18 above high, so their sides are skipped: 7 + 10 + 15 = 32.' },
    { name: 'Single node', raw: { tree: '1', low: '1', high: '1' }, why: 'The smallest tree, with the smallest value, exactly on both ends of the range: 1.' },
    { name: 'Skewed tree, nothing in range', raw: { tree: '50, 40, null, 30, null, 20', low: '60', high: '90' }, why: 'Every value is below low, so the walk only goes right and finds nothing: 0.' },
    { name: 'High cut-off', raw: { tree: '8, 4, 12, 2, 6, 10, 14', low: '1', high: '5' }, why: '8 and 12 are above high, so only left subtrees are explored: 4 + 2 = 6.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const pool = Array.from({ length: 99 }, (_, k) => k + 1);
    const vals: number[] = [];
    for (let k = 0; k < n; k++) {
      const at = randInt(rand, 0, pool.length - 1);
      vals.push(pool[at] ?? 1);
      pool.splice(at, 1);
    }
    if (rand() < 0.2) vals.sort((a, b) => a - b);
    let root: TreeNode | null = null;
    for (const x of vals) root = insert(root, x);
    const a = randInt(rand, 1, 99);
    const b = randInt(rand, 1, 99);
    return { tree: writeLevelTree(root), low: S(Math.min(a, b)), high: S(Math.max(a, b)) };
  },
});
