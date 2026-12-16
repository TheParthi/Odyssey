import type { Parsed, Viz } from '../../../types.js';
import { writeLevelTree, type TreeNode } from '../../../inputs.js';
import { parseTree, randomTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, gfg, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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

/** A random search tree, then (often) one value changed so only part of it stays a search tree. */
function nearlyBst(rand: () => number, n: number): string {
  if (n === 0) return 'null';
  const vals = new Set<number>();
  while (vals.size < n) vals.add(randInt(rand, -40, 40));
  let root: TreeNode | null = null;
  const all: TreeNode[] = [];
  for (const v of vals) {
    const fresh: TreeNode = { val: v, left: null, right: null };
    all.push(fresh);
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
  const spoil = randInt(rand, 0, 2);
  for (let s = 0; s < spoil; s++) {
    const pick = all[randInt(rand, 0, all.length - 1)];
    if (pick !== undefined) pick.val = randInt(rand, -40, 40);
  }
  return writeLevelTree(root);
}

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const best = v['best'];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: typeof best === 'number' ? [[best]] : [],
  };
}

const header = solveNote(
  'returns the number of nodes in the largest subtree that is a valid binary search tree',
  'root (the top of any binary tree, or null for an empty tree)',
  'A plain function with recursive helpers; the answer is one shared number updated as subtrees are judged.',
  'Finding the biggest part of a damaged index that is still correctly ordered and can be reused as is.',
);

export const largestBstSubtree = problem<In, number>({
  id: 'largest-bst-subtree',
  title: 'Largest BST Subtree',
  source: restCredit(619, 'Largest BST Subtree', [
    tufPage('largest-bst-subtree', 'Largest BST Subtree'),
    doocs(333, 'Largest BST Subtree'),
    gfg('largest-bst', 'Largest BST'),
    leetcode('largest-bst-subtree', 333, 'Largest BST Subtree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0619'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null (or #) for a missing child: 14, 6, 30, 2, 9, 25, 11. Write null for an empty tree. Up to ${S(MAX_NODES)} nodes, each from -99 to 99; repeats are allowed.`,
    },
  ],
  limits: `0–${S(MAX_NODES)} nodes, values -99 to 99. (The original allows 10⁴ nodes with values from -10⁴ to 10⁴.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 0, max: MAX_NODES });
    if (!t.ok) return t;
    return { ok: true, input: build(t.input) };
  },
  oracle({ shape }) {
    // For each node: list its subtree in order; it is a search tree when that list strictly increases.
    const inorder = (id: number | null): number[] => {
      if (id === null) return [];
      const s = shape[id];
      if (s === undefined) return [];
      return [...inorder(s.left), s.value, ...inorder(s.right)];
    };
    let best = 0;
    for (const s of shape) {
      const vals = inorder(s.id);
      if (vals.every((v, k) => k === 0 || (vals[k - 1] ?? 0) < v)) best = Math.max(best, vals.length);
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Test every subtree with bounds',
    idea: 'Visit every node and ask: is the subtree below it a search tree? A walk that passes down an allowed range (lo, hi) answers that, and a second walk counts its nodes. Keep the largest count. A tall tree re-reads each node once per ancestor, so the cost is O(n²) in the worst case.',
    watch: ['node.id', 'node.val', 'lo', 'hi', 'ok', 'best', 'stack.length'],
    listing: `function solve({ root }) {
  function valid(node, lo, hi) {
    if (node === null) {
      return true;
    }
    if (node.val <= lo || node.val >= hi) {
      return false;
    }
    return valid(node.left, lo, node.val) && valid(node.right, node.val, hi);
  }
  function size(node) {
    if (node === null) {
      return 0;
    }
    return 1 + size(node.left) + size(node.right);
  }
  let best = 0;
  let node = null;
  let ok = false;
  const stack = root === null ? [] : [root];
  while (stack.length > 0) {
    node = stack.pop();
    ok = valid(node, -1000, 1000);
    if (ok) {
      best = Math.max(best, size(node));
    }
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Declares valid, which checks that a subtree fits the open range (lo, hi).', 'A search tree needs every value inside the range its ancestors allow, not just ordered against its parent.', 'Each step down narrows the range: left children get hi = node.val, right children lo = node.val.', 'Comparing only parent and child misses a grandchild on the wrong side.', 'Validating a search tree.'),
      N(3, 'Checks for an empty subtree.', 'An empty subtree cannot break the order.', 'A strict comparison with null.', 'Checking children before each call adds two tests per node.', 'The base case of tree recursion.'),
      N(4, 'Reports an empty subtree as valid.', 'Nothing in it is out of range.', 'Returns true to the caller.', 'Returning false would reject every leaf.', 'The neutral answer of an "all" check.'),
      N(6, 'Checks whether this value falls outside the allowed range.', 'Equal values are not allowed either, so the bounds are strict.', 'Fails when node.val <= lo or node.val >= hi.', 'Allowing equality would count repeated values as a search tree.', 'Range checks in tree validation.'),
      N(7, 'Reports that this subtree is not a search tree.', 'One value out of range is enough to fail.', 'Returns false at once.', 'Carrying on would only waste work.', 'Early exit on failure.'),
      N(9, 'Checks the left side below this value and the right side above it.', 'Both sides must be valid with their narrowed ranges.', '&& skips the right side once the left fails.', 'Checking right first gives the same answer.', 'Passing bounds down a recursion.'),
      N(11, 'Declares size, which counts the nodes of a subtree.', 'The answer is a node count, so valid subtrees must be measured.', 'Recursive: one for this node plus both sides.', 'valid could count as it goes; keeping them apart is easier to read.', 'Counting nodes in a tree.'),
      N(12, 'Checks for an empty subtree.', 'An empty subtree has no nodes.', 'A strict comparison with null.', 'Checking children before calling repeats the test.', 'The base case of tree recursion.'),
      N(13, 'Counts an empty subtree as zero.', 'There is nothing to count.', 'Returns 0 to the caller.', 'Returning 1 would count missing children.', 'The neutral answer of a sum.'),
      N(15, 'Counts this node plus both sides.', 'A subtree\'s size is its root plus the sizes below it.', 'Two recursive calls and an addition.', 'A level-order walk with a counter also works.', 'Summing over a tree.'),
      N(17, 'Starts best at 0.', 'An empty tree has no search-tree subtree, so 0 is the floor.', 'Raised whenever a larger valid subtree is found.', 'Starting at 1 would be wrong for an empty tree.', 'Seeding a running maximum.'),
      N(18, 'Declares node, the top of the subtree being judged.', 'Declared before the loop so it stays visible in the panel.', 'Filled by every pop from the stack.', 'A const inside the loop would be out of view between passes.', 'Loop variables shown across passes.'),
      N(19, 'Declares ok, the result of the current check.', 'Storing the result keeps the if condition free of the recursive call.', 'Filled by valid on every pass.', 'Calling valid inside the if would run the check twice in a trace.', 'Saving a computed result before branching.'),
      N(20, 'Puts the root on the stack, unless the tree is empty.', 'Every node must be tried as the top of a subtree.', 'An empty tree starts with an empty stack, so the loop never runs.', 'An early return of 0 for an empty tree also works.', 'Starting an iterative walk.'),
      N(21, 'Keeps going while nodes are waiting.', 'Each node is tried once as a subtree top.', 'The stack shrinks by one and grows by the node\'s children.', 'Recursion would visit the same nodes.', 'The loop of an iterative walk.'),
      N(22, 'Takes the next node off the stack.', 'Its subtree is the one judged on this pass.', 'pop removes the last element.', 'Any visiting order works: each subtree is judged on its own.', 'Iterative depth-first search.'),
      N(23, 'Checks whether this subtree is a search tree.', 'Only valid subtrees may be counted.', 'Starts with a range wider than any value, -1000 to 1000.', 'Using -Infinity and Infinity works the same but prints badly in the panel.', 'Running a per-item test.'),
      N(24, 'Acts only on a valid subtree.', 'Invalid subtrees do not count, whatever their size.', 'ok is true or false.', 'Measuring every subtree first would waste work on invalid ones.', 'Branching on a test result.'),
      N(25, 'Measures the valid subtree and keeps the larger count.', 'The answer is the biggest valid subtree.', 'Math.max of best and size(node).', 'Stopping at the first valid subtree found from the top would also be right if visited in order of size, but this order is not.', 'Updating a running maximum.'),
      N(27, 'Checks for a left child.', 'Its subtree must be judged too.', 'A null test on node.left.', 'Pushing null and skipping it later adds passes.', 'Guarding child pushes.'),
      N(28, 'Pushes the left child.', 'It becomes the top of a subtree to judge later.', 'push onto the stack.', 'The order of the pushes does not change the answer.', 'Visiting every node.'),
      N(30, 'Checks for a right child.', 'Its subtree must be judged too.', 'A null test on node.right.', 'The same guard as for the left child.', 'Guarding child pushes.'),
      N(31, 'Pushes the right child.', 'It becomes the top of a subtree to judge later.', 'push onto the stack.', 'The order of the pushes does not change the answer.', 'Visiting every node.'),
      N(34, 'Returns the size of the largest valid subtree.', 'Every subtree has been judged.', 'best is 0 for an empty tree.', 'Returning the subtree\'s root would answer "which", not "how big".', 'Returning a running maximum.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n subtrees is checked and measured by walks that can cover most of the tree, so a chain costs about n²/2 visits; the stack and recursion hold up to n entries.' },
  },
  optimal: {
    name: 'One bottom-up walk that reports ok, size, min and max',
    idea: 'Let every subtree report four facts to its parent: whether it is a search tree, its size, and its smallest and largest values. A node forms a search tree exactly when both children do, the left side\'s largest value is below it and the right side\'s smallest is above it. Children first, so each node is decided in constant time: O(n) overall.',
    watch: ['node.id', 'node.val', 'left', 'right', 'size', 'best'],
    listing: `function solve({ root }) {
  let best = 0;
  function walk(node) {
    if (node === null) {
      return { ok: true, size: 0, min: 1000, max: -1000 };
    }
    const left = walk(node.left);
    const right = walk(node.right);
    if (left.ok && right.ok && left.max < node.val && node.val < right.min) {
      const size = left.size + right.size + 1;
      best = Math.max(best, size);
      return { ok: true, size, min: Math.min(left.min, node.val), max: Math.max(right.max, node.val) };
    }
    return { ok: false, size: 0, min: 0, max: 0 };
  }
  walk(root);
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0.', 'An empty tree has no search-tree subtree, so 0 is the floor.', 'Raised each time a larger valid subtree is confirmed.', 'Returning the best size up through walk avoids the shared variable, with more fields.', 'A shared running maximum for a recursion.'),
      N(3, 'Declares walk, which reports four facts about a subtree.', 'A parent can judge itself from its children\'s facts alone.', 'Postorder: both children first, then the node.', 'Checking every node top-down is the brute force.', 'Bottom-up recursion that combines child results.'),
      N(4, 'Checks for an empty subtree.', 'A missing child must not stop its parent from being a search tree.', 'A strict comparison with null.', 'Handling missing children inside the parent\'s test needs more cases.', 'The base case of tree recursion.'),
      N(5, 'Reports an empty subtree: valid, size 0, min above and max below every value.', 'With min 1000 and max -1000 the parent\'s range test always passes for a missing side.', 'Values are between -99 and 99, so these sentinels can never be reached.', 'Using Infinity works the same but prints badly in the panel.', 'Neutral sentinels for min and max.'),
      N(7, 'Gets the left subtree\'s facts.', 'Its largest value must be below this node.', 'A recursive call; it also updates best inside the left side.', 'Skipping it when the right side fails would miss valid subtrees on the left.', 'Postorder: children first.'),
      N(8, 'Gets the right subtree\'s facts.', 'Its smallest value must be above this node.', 'A recursive call, always made.', 'Short-circuiting would miss valid subtrees on the right.', 'Postorder: children first.'),
      N(9, 'Checks both sides are search trees and this value sits strictly between them.', 'That is exactly when the subtree under this node is a search tree.', 'left.max < node.val < right.min; strict, so repeated values fail.', 'Comparing only with the children\'s own values misses deeper violations.', 'Combining child summaries into a parent\'s answer.'),
      N(10, 'Counts the nodes of this valid subtree.', 'Its size is both sides plus this node.', 'Adds the sizes the children reported.', 'Walking the subtree again to count it is what makes the brute force slow.', 'Combining sizes bottom-up.'),
      N(11, 'Keeps the larger of best and this size.', 'This might be the largest valid subtree so far.', 'Math.max of the two.', 'Comparing only at the root would miss valid subtrees lower down.', 'Updating a running maximum.'),
      N(12, 'Reports this subtree as valid, with its size, smallest and largest values.', 'The parent needs these to judge itself.', 'min is the left side\'s min or the node itself; max is the right side\'s max or the node.', 'Reporting only ok and size would force the parent to search for the extremes.', 'Returning a summary from a postorder recursion.'),
      N(14, 'Reports this subtree as not a search tree.', 'No ancestor can be a search tree either, so the other numbers do not matter.', 'ok is false; size, min and max are placeholders.', 'Returning the real min and max is unnecessary once ok is false.', 'Propagating a failure upward.'),
      N(16, 'Runs the walk from the root.', 'Every subtree is judged during this one walk.', 'The root\'s own report is not needed; best is.', 'Calling walk once per node would repeat the brute force.', 'Starting a recursion for its side effects.'),
      N(17, 'Returns the size of the largest valid subtree.', 'The walk has judged every node.', 'best is 0 for an empty tree.', 'Returning the root\'s report would answer only for the whole tree.', 'Returning a running maximum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited once with constant work on its children\'s reports; the only extra memory is the recursion, as deep as the tree height h.' },
  },
  teaching: {
    statement: 'Given any binary tree, find its largest subtree that is a valid binary search tree and return how many nodes it has. A subtree means a node together with everything below it. A search tree here needs every value in a node\'s left side to be smaller than the node and every value in its right side larger, so repeated values are not allowed.',
    inputFormat: 'tree: the values level by level with null for a missing child, e.g. 14, 6, 30, 2, 9, 25, 11. Values may repeat. Write null for an empty tree.',
    outputFormat: 'One whole number: the node count of the largest subtree that is a valid search tree (0 for an empty tree).',
    intuition: 'Whether a node\'s subtree is a search tree depends only on its children\'s subtrees: both must be search trees, the left side\'s maximum must be below the node and the right side\'s minimum above it. So compute ok, size, min and max bottom-up and never re-read a subtree.',
    bruteForce: 'For every node, run a range-checking validation of its subtree and count it if valid: O(n²) in the worst case.',
    optimal: 'One postorder walk where each call returns (ok, size, min, max); combine them at each node and keep the largest valid size: O(n) time, O(h) memory.',
    edgeCases: [
      'An empty tree gives 0.',
      'A single node is a search tree of size 1.',
      'A whole tree that is already a search tree gives n.',
      'A deep violation (a grandchild on the wrong side of its grandparent) must be caught, not just parent-child order.',
      'Repeated values break the strict order, so 4 over 4 is not a search tree; negative values behave normally.',
    ],
    mistakes: [
      'Checking only that each child is on the correct side of its parent, which accepts 10 → 5 → 12.',
      'Counting the largest valid "part" of a subtree instead of a whole subtree (node plus everything below).',
      'Short-circuiting the right recursive call when the left side fails, so valid subtrees on the right are never counted.',
      'Using 0 as the empty-side minimum or maximum, which breaks for negative values.',
    ],
    hints: [
      'If you knew, for both children, whether they were search trees and their smallest and largest values, could you judge the parent in constant time?',
      'What should an empty subtree report as its min and max so that it never blocks its parent?',
    ],
    interview: 'Clarify that a subtree means a node with all its descendants and how duplicates are treated. Present the per-node validation first, then the bottom-up four-value return. Watch the sentinels for empty children, and mention that the recursion depth is the tree height.',
  },
  examples: [
    { name: 'Valid left side only', raw: { tree: '14, 6, 30, 2, 9, 25, 11' }, why: '11 sits right of 30 though it is smaller, so 30\'s side fails; 6 with 2 and 9 is the largest valid subtree: 3.' },
    { name: 'Whole tree valid', raw: { tree: '20, 10, 35, 5, 15, 28, 40' }, why: 'Every node is in range, so the answer is the whole tree: 7.' },
    { name: 'Grandchild on the wrong side', raw: { tree: '10, 5, 15, null, 12' }, why: '12 is right of 5 but inside 10\'s left side; the root fails and 5 → 12 is the largest: 2.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: 0.' },
    { name: 'Repeated values', raw: { tree: '4, 4, 4' }, why: 'Equal values break the strict order, so only single leaves count: 1.' },
    { name: 'Right chain with negatives', raw: { tree: '-5, null, -2, null, 3' }, why: 'A skewed tree that is a valid search tree all the way: 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, MAX_NODES);
    if (rand() < 0.6) return { tree: nearlyBst(rand, n) };
    return { tree: randomTree(rand, 0, MAX_NODES) };
  },
});
