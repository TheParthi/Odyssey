import type { Parsed, Viz } from '../../../types.js';
import { err, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

/** A tree node with a level-order id, so the picture can point at it even when values repeat. */
interface Node {
  readonly id: number;
  readonly val: number;
  readonly left: Node | null;
  readonly right: Node | null;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: Node;
  /** The tree in level order, for the picture. */
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 10;

const header = solveNote(
  'returns the largest total of keys over all subtrees that are binary search trees, or 0 if every such total is negative (the empty tree counts)',
  'root',
  'A plain function with recursive helpers; one shared best value collects the answer as subtrees are checked.',
  'Finding the most valuable well-ordered part of a messy hierarchy, such as the largest correctly sorted index inside a damaged one.',
);

/** Gives every node its level-order id. */
function withIds(root: TreeNode): { root: Node; shape: Shape[] } {
  const order: TreeNode[] = [];
  const queue: TreeNode[] = [root];
  while (queue.length > 0) {
    const n = queue.shift();
    if (n === undefined) break;
    order.push(n);
    if (n.left !== null) queue.push(n.left);
    if (n.right !== null) queue.push(n.right);
  }
  const ids = new Map(order.map((n, k) => [n, k] as const));
  const shape = order.map((n, k) => ({
    id: k,
    value: n.val,
    left: n.left === null ? null : (ids.get(n.left) ?? null),
    right: n.right === null ? null : (ids.get(n.right) ?? null),
  }));
  const build = (t: TreeNode | null): Node | null => (t === null ? null : { id: ids.get(t) ?? 0, val: t.val, left: build(t.left), right: build(t.right) });
  return { root: build(root) ?? { id: 0, val: root.val, left: null, right: null }, shape };
}

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const current = typeof id === 'number' ? id : null;
  const output: number[][] = [];
  for (const k of ['s', 'sum', 'best']) {
    const x = v[k];
    if (typeof x === 'number') output.push([x]);
  }
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current, visited: current === null ? [] : [current], queue: [], output };
}

/** Oracle: a subtree is a BST exactly when its inorder listing is strictly increasing. */
function oracleBest(root: Node): number {
  const all: Node[] = [];
  const stack: Node[] = [root];
  while (stack.length > 0) {
    const n = stack.pop();
    if (n === undefined) break;
    all.push(n);
    if (n.left !== null) stack.push(n.left);
    if (n.right !== null) stack.push(n.right);
  }
  let best = 0;
  for (const top of all) {
    const seq: number[] = [];
    const inorder = (n: Node | null): void => {
      if (n === null) return;
      inorder(n.left);
      seq.push(n.val);
      inorder(n.right);
    };
    inorder(top);
    let increasing = true;
    for (let k = 1; k < seq.length; k++) if ((seq[k - 1] ?? 0) >= (seq[k] ?? 0)) increasing = false;
    if (increasing) best = Math.max(best, seq.reduce((a, b) => a + b, 0));
  }
  return best;
}

export const maximumSumBstInBinaryTree = problem<In, number>({
  id: 'maximum-sum-bst-in-binary-tree',
  title: 'Maximum Sum BST in Binary Tree',
  source: xCredit('x045', 'Maximum Sum BST in Binary Tree', [
    page('TakeUForward article: "Maximum Sum BST in Binary Tree"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/maximum-sum-bst-in-binary-tree'),
    doocs(1373, 'Maximum Sum BST in Binary Tree'),
    leetcode('maximum-sum-bst-in-binary-tree', 1373, 'Maximum Sum BST in Binary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['x045'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 5, 3, 8, 1, 4, 7, 2. 1 to ${S(MAX_NODES)} nodes, values from -99 to 99; repeats are allowed.` },
  ],
  limits: `1–${S(MAX_NODES)} nodes with values from -99 to 99, repeats allowed. (The original allows up to 4 × 10⁴ nodes with values from -4 × 10⁴ to 4 × 10⁴; ten nodes keep the tree readable and the brute force small.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: -99, hi: 99 });
    if (!t.ok) return t;
    if (t.input === null) return err('tree', 'The tree needs at least one node.');
    const { root, shape } = withIds(t.input);
    return { ok: true, input: { root, shape } };
  },
  oracle: ({ root }) => oracleBest(root),
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Check every subtree from scratch',
    idea: 'For every node, test whether its subtree is a BST by passing down the allowed range (lo, hi) of keys; if it is, add up its keys and keep the largest total. Easy to trust, but each node\'s subtree is re-walked for every ancestor, so a long chain costs O(n²).',
    watch: ['node.id', 'node.val', 'lo', 'hi', 'ok', 's', 'best'],
    listing: `function solve({ root }) {
  let best = 0;
  function isBst(node, lo, hi) {
    if (node === null) {
      return true;
    }
    if (node.val <= lo || node.val >= hi) {
      return false;
    }
    return isBst(node.left, lo, node.val) && isBst(node.right, node.val, hi);
  }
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
    const ok = isBst(node, -Infinity, Infinity);
    if (ok) {
      const s = total(node);
      best = Math.max(best, s);
    }
    visit(node.left);
    visit(node.right);
  }
  visit(root);
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0, the total of the empty tree.', 'An empty BST is allowed, so the answer is never below 0 even if every key is negative.', 'A variable of solve that every helper can update.', 'Starting at -Infinity would return a negative total, which the problem rules out.', 'A running maximum with a floor.'),
      N(3, 'Declares isBst(node, lo, hi): is this subtree a BST with every key strictly between lo and hi?', 'Comparing a node only with its children misses deeper violations; a range passed down catches them.', 'Each call narrows the range for its children: left gets (lo, node.val), right gets (node.val, hi).', 'Checking that an inorder listing is increasing also works; that is the oracle\'s method.', 'Validating a BST with bounds.'),
      N(4, 'Checks for an empty subtree.', 'Calls reach the null links below leaves.', 'node === null means there is nothing here.', 'Testing children before calling would spread the check over two places.', 'The base case of a tree recursion.'),
      N(5, 'Reports an empty subtree as a valid BST.', 'An empty tree breaks no ordering rule.', 'Returns true to the caller.', 'Returning false would make every leaf fail.', 'The neutral answer of an empty case.'),
      N(7, 'Checks whether this key falls outside the open range (lo, hi).', 'Keys must be strictly larger than everything on their left and strictly smaller than everything on their right; equal keys break the rule.', 'Two comparisons joined with ||; <= and >= make the bounds exclusive.', 'Using < and > instead would accept repeated keys, which a BST here does not allow.', 'Testing a key against inherited bounds.'),
      N(8, 'Reports that this subtree is not a BST.', 'One key out of range is enough to spoil the whole subtree.', 'Returns false at once.', 'Carrying on would waste work; the answer cannot change.', 'Failing fast in a validation.'),
      N(10, 'Checks both children with their narrowed ranges.', 'The left side must stay below node.val, the right side above it.', '&& skips the right call when the left side already failed.', 'Checking right first works equally well.', 'Recursing with tighter bounds.'),
      N(12, 'Declares total(node), the sum of all keys in a subtree.', 'A valid BST subtree\'s key total is a candidate answer.', 'Returns 0 for an empty subtree, else the node plus both sides.', 'Folding the sum into isBst would turn this into the optimal method.', 'Summing a tree recursively.'),
      N(13, 'Checks for an empty subtree.', 'Calls reach the null links below leaves.', 'node === null means there is nothing to add.', 'Testing children before calling would spread the check out.', 'The base case of a tree recursion.'),
      N(14, 'Returns 0 for an empty subtree.', 'An empty subtree adds nothing to a sum.', '0 is the neutral value for addition.', 'Returning undefined would break the additions above.', 'The neutral result of an empty case.'),
      N(16, 'Adds this key to the totals of both subtrees.', 'A subtree\'s total is its root plus its two sides.', 'Both calls run, left first, and the results are added.', 'An explicit stack avoids recursion at the cost of more lines.', 'Combining a node with its children\'s results.'),
      N(18, 'Declares visit(node), which tries node\'s subtree and then all subtrees below it.', 'Every node is the root of one subtree, and each must be considered.', 'A preorder walk: this node first, then left, then right.', 'Any order works; every node is tried exactly once.', 'Enumerating all subtrees of a tree.'),
      N(19, 'Checks for an empty subtree.', 'visit is called on null children too.', 'node === null means there is nothing to try.', 'Testing before each call would repeat the check.', 'The base case of a tree recursion.'),
      N(20, 'Returns at once from an empty subtree.', 'There is no subtree here to test.', 'A bare return goes back to the parent call.', 'Nothing else needs doing for a null link.', 'Leaving a recursion at an empty node.'),
      N(22, 'Tests from scratch whether node\'s subtree is a BST.', 'Only BST subtrees count; this is the expensive repeated check.', 'isBst starts with the widest range, (-Infinity, Infinity).', 'Reusing the children\'s answers instead is what makes the optimal method linear.', 'Running a full validation per candidate.'),
      N(23, 'Checks whether that test passed.', 'Only a BST subtree may update the answer.', 'ok holds the result of isBst.', 'Calling isBst inside the condition would run it twice here.', 'Filtering candidates.'),
      N(24, 'Adds up the keys of this BST subtree.', 'Its total is a candidate for the answer.', 'total walks the whole subtree again.', 'Summing during isBst would save this walk.', 'Scoring a candidate.'),
      N(25, 'Keeps the larger of best and this total.', 'The answer is the largest total of any BST subtree.', 'Math.max returns the bigger of the two.', 'An if (s > best) does the same.', 'Updating a running maximum.'),
      N(27, 'Tries every subtree inside the left child.', 'A BST may sit anywhere, not only at the root.', 'The call returns after the whole left side is done.', 'Skipping it when node\'s subtree is a BST would be wrong: with negative keys a smaller BST inside can have a larger total.', 'Recursing into a child.'),
      N(28, 'Tries every subtree inside the right child.', 'The right side may hold the best BST.', 'The call returns after the whole right side is done.', 'Nothing smaller covers the right side.', 'Recursing into a child.'),
      N(30, 'Starts the search at the root.', 'The root\'s subtree is the whole tree, so every subtree is reached from it.', 'visit(root) returns after all nodes are tried.', 'Starting anywhere else would miss part of the tree.', 'Kicking off a traversal.'),
      N(31, 'Returns the largest BST total found, at least 0.', 'Every subtree has been tested.', 'best holds the maximum, or 0 if all totals were negative.', 'Returning the subtree itself is a different question.', 'Reporting an accumulated result.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n subtrees is checked and summed by walking it again; for a chain that adds up to about n²/2 node visits. The call stack can be n deep.' },
  },
  optimal: {
    name: 'One postorder pass returning four facts per subtree',
    idea: 'Answer the question bottom-up. Each call reports for its subtree: is it a BST, its smallest key, its largest key, and its key total. A node forms a BST exactly when both children do and left max < node key < right min; its facts then follow in O(1). Every node is visited once, so the whole tree costs O(n).',
    watch: ['node.id', 'node.val', 'l.ok', 'l.min', 'l.max', 'l.sum', 'r.ok', 'r.min', 'r.max', 'r.sum', 'sum', 'best'],
    listing: `function solve({ root }) {
  let best = 0;
  function walk(node) {
    if (node === null) {
      return { ok: true, min: Infinity, max: -Infinity, sum: 0 };
    }
    const l = walk(node.left);
    const r = walk(node.right);
    if (l.ok && r.ok && l.max < node.val && node.val < r.min) {
      const sum = l.sum + r.sum + node.val;
      best = Math.max(best, sum);
      return { ok: true, min: Math.min(l.min, node.val), max: Math.max(r.max, node.val), sum };
    }
    return { ok: false, min: 0, max: 0, sum: 0 };
  }
  walk(root);
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0, the total of the empty tree.', 'An empty BST is allowed, so the answer is never below 0.', 'A variable of solve that walk can update.', 'Starting at -Infinity would allow a negative answer, which the problem rules out.', 'A running maximum with a floor.'),
      N(3, 'Declares walk(node), which reports four facts about node\'s subtree.', 'With those facts from both children, the parent decides about itself in constant time.', 'It returns { ok, min, max, sum }: BST or not, smallest key, largest key, key total.', 'Returning a small array [ok, min, max, sum] works too but reads less clearly.', 'Postorder recursion that returns a summary.'),
      N(4, 'Checks for an empty subtree.', 'Calls reach the null links below leaves.', 'node === null means there is nothing here.', 'Handling a missing child in the parent would need four cases.', 'The base case of a tree recursion.'),
      N(5, 'Reports an empty subtree: a BST with min Infinity, max -Infinity and total 0.', 'These values make any parent key pass the ordering test against an empty side.', 'Infinity is above every key and -Infinity below every key.', 'Using null and extra checks in the parent would work with more code.', 'Choosing neutral sentinels for an empty case.'),
      N(7, 'Gets the facts about the left subtree.', 'The parent cannot decide until both children have.', 'The recursive call returns { ok, min, max, sum } for node.left.', 'Calling it inside the condition would hide the result from the panel.', 'Visiting children first in postorder.'),
      N(8, 'Gets the facts about the right subtree.', 'The parent needs the right side\'s smallest key and its status.', 'The recursive call returns { ok, min, max, sum } for node.right.', 'Order does not matter here; left first is the usual habit.', 'Visiting children first in postorder.'),
      N(9, 'Checks whether this node and both subtrees together form a BST.', 'Both sides must be BSTs, and the node must sit strictly between the left side\'s largest key and the right side\'s smallest.', 'Four tests joined with &&; strict < rejects repeated keys.', 'Comparing only with the children\'s own keys misses deeper violations.', 'Combining child summaries to validate a parent.'),
      N(10, 'Adds the node key to both subtree totals.', 'This subtree is a BST, so its total is a candidate answer.', 'l.sum + r.sum + node.val, all known already.', 'Walking the subtree again would bring back the O(n²) cost.', 'Building a parent\'s total from its children.'),
      N(11, 'Keeps the larger of best and this total.', 'The answer is the largest total of any BST subtree.', 'Math.max returns the bigger of the two.', 'An if (sum > best) does the same.', 'Updating a running maximum.'),
      N(12, 'Reports this subtree as a BST with its smallest key, largest key and total.', 'The parent needs these to make its own decision.', 'min is the smaller of l.min and the key (the key itself when the left side is empty); max likewise on the right.', 'Writing min: l.min would give Infinity for a node with no left child.', 'Passing a summary up to the parent.'),
      N(14, 'Reports this subtree as not a BST.', 'Once a subtree fails, every subtree containing it fails too.', 'ok is false; the other numbers are never read.', 'Returning the real min and max would be wasted work.', 'Propagating a failure upward.'),
      N(16, 'Starts the postorder walk at the root.', 'Every subtree is reported on the way back up.', 'The root\'s own summary is not needed; best already holds the answer.', 'Returning best from walk would mix two meanings in one value.', 'Kicking off a tree recursion.'),
      N(17, 'Returns the largest BST total found, at least 0.', 'Every node has been considered as the root of a subtree.', 'best holds the maximum, or 0 if all totals were negative.', 'Returning the subtree itself is a different question.', 'Reporting an accumulated result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once and decided in constant time from its children\'s summaries; the call stack is as deep as the tree, n for a chain.' },
  },
  teaching: {
    statement: 'You are given the root of a binary tree. Among all its subtrees (a node together with everything below it) that are binary search trees — every key in the left part strictly smaller than the node, every key in the right part strictly larger, and the same holding at every node inside — find the largest possible total of keys. The empty tree counts as a BST with total 0, so the answer is never negative.',
    inputFormat: 'tree: the binary tree written level by level, null for a missing child.',
    outputFormat: 'One number: the largest key total of a BST subtree, or 0.',
    intuition: 'A subtree is a BST when both its children are BSTs and the node fits between them: bigger than the left side\'s maximum and smaller than the right side\'s minimum. So if each subtree tells its parent "am I a BST, my min, my max, my total", the parent decides instantly. That is one postorder pass.',
    bruteForce: 'For each node, validate its subtree with a range check and, if it passes, sum it: O(n²) time on a chain, O(n) stack.',
    optimal: 'Postorder recursion returning (isBST, min, max, sum) per subtree, updating the best total as it goes: O(n) time, O(n) stack.',
    edgeCases: ['A single node: it is a BST; the answer is its key, or 0 if the key is negative.', 'All keys negative: every BST total is negative, so the empty tree wins with 0.', 'A skewed tree (a chain) makes the recursion n deep and the brute force quadratic.', 'Repeated keys: a node equal to a key below it breaks the BST rule.', 'The best BST can sit deep inside a tree whose root is not a BST.'],
    mistakes: ['Comparing a node only with its direct children instead of the whole left and right sides.', 'Allowing equal keys with <= or >=.', 'Starting best below 0 and returning a negative answer.', 'Stopping the search at a non-BST node; subtrees below it may still be BSTs.'],
    hints: ['What do you need to know about the left and right sides to say whether a node\'s subtree is a BST?', 'Which traversal order gives you the children\'s answers before the parent\'s?'],
    interview: 'Clarify the strict BST rule and that the empty tree (0) is allowed. Present the O(n²) "validate every subtree" baseline, then the postorder summary (isBST, min, max, sum). Explain why the empty subtree reports min = +∞ and max = −∞.',
  },
  examples: [
    { name: 'Best BST is a lower subtree', raw: { tree: '10, 12, 15, -3, null, 13, 18' }, why: 'The root is not a BST (12 sits on its left), but the right subtree 15, 13, 18 is, with total 46.' },
    { name: 'All keys negative', raw: { tree: '-6, -1, -8' }, why: 'Every BST total is negative, so the empty tree wins: 0.' },
    { name: 'Single node', raw: { tree: '7' }, why: 'The smallest tree: a lone node is a BST with total 7.' },
    { name: 'Skewed chain, whole tree is a BST', raw: { tree: '5, 3, null, 2, null, 1' }, why: 'A chain to the left, depth equal to the node count; all of it is a BST: 11.' },
    { name: 'Repeated key breaks the rule', raw: { tree: '6, 6, 9' }, why: 'The left child equals its parent, so the root is not a BST; the best is the leaf 9.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const hi = rand() < 0.5 ? 9 : 99;
    const lo = rand() < 0.3 ? -hi : 0;
    let root: TreeNode | null = null;
    if (rand() < 0.5) {
      for (let k = 0; k < n; k++) {
        const x = randInt(rand, lo, hi);
        const node: TreeNode = { val: x, left: null, right: null };
        if (root === null) {
          root = node;
          continue;
        }
        let cur: TreeNode = root;
        for (;;) {
          if (x < cur.val) {
            if (cur.left === null) {
              cur.left = node;
              break;
            }
            cur = cur.left;
          } else {
            if (cur.right === null) {
              cur.right = node;
              break;
            }
            cur = cur.right;
          }
        }
      }
    } else {
      const nodes: TreeNode[] = [];
      for (let k = 0; k < n; k++) {
        const node: TreeNode = { val: randInt(rand, lo, hi), left: null, right: null };
        const open = nodes.filter((p) => p.left === null || p.right === null);
        const parent = open[randInt(rand, 0, Math.max(0, open.length - 1))];
        if (parent !== undefined) {
          if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
          else parent.right = node;
        }
        nodes.push(node);
      }
      root = nodes[0] ?? null;
    }
    return { tree: writeLevelTree(root) };
  },
});
