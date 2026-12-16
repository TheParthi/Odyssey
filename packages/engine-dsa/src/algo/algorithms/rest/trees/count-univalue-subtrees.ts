import type { Parsed, Viz } from '../../../types.js';
import { parseTree, randomTree, type Level } from '../../tree/kit.js';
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

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const count = v['count'];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: typeof count === 'number' ? [[count]] : [],
  };
}

const header = solveNote(
  'returns how many subtrees hold one single value in every node',
  'root (the tree\'s top node, or null for an empty tree)',
  'A plain function with a recursive helper inside; the helper can add to the shared count directly.',
  'Finding uniform regions in a hierarchy, such as folders whose files all share one owner.',
);

export const countUnivalueSubtrees = problem<In, number>({
  id: 'count-univalue-subtrees',
  title: 'Count Univalue Subtrees',
  source: restCredit(363, 'Count Univalue Subtrees', [
    tufPage('count-univalue-subtrees', 'Count Univalue Subtrees'),
    doocs(250, 'Count Univalue Subtrees'),
    leetcode('count-univalue-subtrees', 250, 'Count Univalue Subtrees'),
  ]),
  family: 'tree',
  catalogueIds: ['t0363'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null (or #) for a missing child: 5, 1, 5, 5, 5. Write null for an empty tree. Up to ${S(MAX_NODES)} nodes, each from -99 to 99.`,
    },
  ],
  limits: `0–${S(MAX_NODES)} nodes, values -99 to 99. (The original allows up to 1000 nodes with values -1000 to 1000; nine keep every subtree check visible.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 0, max: MAX_NODES });
    if (!t.ok) return t;
    return { ok: true, input: build(t.input) };
  },
  oracle({ shape }) {
    const values = (id: number | null): number[] => {
      if (id === null) return [];
      const s = shape[id];
      if (s === undefined) return [];
      return [s.value, ...values(s.left), ...values(s.right)];
    };
    return shape.filter((s) => new Set(values(s.id)).size === 1).length;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Check every subtree on its own',
    idea: 'Visit every node, and for each one walk its whole subtree to see whether every value equals the node\'s own value. Count the nodes that pass. Simple, but a node deep in the tree is re-read once for every ancestor, so a tall tree costs about n × h.',
    watch: ['node.id', 'node.val', 'v', 'ok', 'count', 'stack.length'],
    listing: `function solve({ root }) {
  function same(node, v) {
    if (node === null) {
      return true;
    }
    return node.val === v && same(node.left, v) && same(node.right, v);
  }
  let count = 0;
  let node = null;
  let ok = false;
  const stack = root === null ? [] : [root];
  while (stack.length > 0) {
    node = stack.pop();
    ok = same(node, node.val);
    if (ok) {
      count++;
    }
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Declares same, which tells whether every value in a subtree equals v.', 'Each candidate subtree is checked against its top node\'s value.', 'A recursive walk that stops at the first different value.', 'Collecting the subtree\'s values in a set and checking its size also works, with more memory.', 'Checking a property of a whole subtree.'),
      N(3, 'Checks for an empty subtree.', 'An empty subtree has no value that could differ.', 'A strict comparison with null.', 'Testing children before the calls would add checks at every node.', 'The base case of a tree recursion.'),
      N(4, 'Returns true for an empty subtree.', 'Nothing in it breaks the rule, so it passes.', 'A bare true goes back up.', 'Returning false would make every leaf fail.', 'The neutral answer of an "all" check.'),
      N(6, 'Checks this node, then both subtrees, against v.', 'All three must hold for the whole subtree to be uniform.', '&& stops at the first false, so a mismatch ends the walk early.', 'Checking children first would walk deeper before noticing a mismatch at the top.', 'Short-circuit "all" checks in recursion.'),
      N(8, 'Starts the count of uniform subtrees at zero.', 'Nothing has been checked yet.', 'A plain counter.', 'Collecting the passing nodes would allow listing them, not needed here.', 'Counting items that pass a test.'),
      N(9, 'Declares node, the top of the subtree being checked.', 'Declared before the loop so it stays visible in the panel.', 'Filled by every pop from the stack.', 'A const inside the loop would be out of view between passes.', 'Loop variables shown across passes.'),
      N(10, 'Declares ok, the result of the current check.', 'Storing the result keeps the if condition free of the recursive call.', 'Filled by same on every pass.', 'Calling same inside the if would run the check twice in a trace.', 'Saving a computed result before branching.'),
      N(11, 'Puts the root on the stack, unless the tree is empty.', 'Every node must be tried as the top of a subtree.', 'An empty tree starts with an empty stack, so the loop never runs.', 'An early return 0 for an empty tree would also work.', 'Starting an iterative walk.'),
      N(12, 'Keeps going while nodes are waiting.', 'Each node is taken once, as the top of its own subtree.', 'The stack shrinks by one and grows by the node\'s children.', 'Recursion would visit the same nodes.', 'The loop of an iterative walk.'),
      N(13, 'Takes the next node off the stack.', 'Its subtree is the one checked on this pass.', 'pop removes the last element.', 'Any order works here: each node is checked on its own.', 'Iterative depth-first search.'),
      N(14, 'Checks whether this node\'s subtree is all one value.', 'The value to match is the node\'s own value.', 'same walks the subtree and stops at the first mismatch.', 'Comparing with the parent\'s value would answer a different question.', 'Running a per-item test.'),
      N(15, 'Checks the result of the subtree test.', 'Only uniform subtrees are counted.', 'ok is true or false.', 'count += ok would count without the branch, less clearly.', 'Branching on a test result.'),
      N(16, 'Counts this subtree.', 'Every value in it equals the top node\'s value.', 'count grows by one.', 'Recording the node too would let the subtrees be shown.', 'Counting passes.'),
      N(18, 'Checks for a left child.', 'Its subtree must be tried too.', 'A null test on node.left.', 'Pushing null and skipping it later adds passes.', 'Guarding child pushes.'),
      N(19, 'Pushes the left child.', 'It becomes the top of a subtree to check later.', 'push onto the stack.', 'The order of the pushes does not change the count.', 'Visiting every node.'),
      N(21, 'Checks for a right child.', 'Its subtree must be tried too.', 'A null test on node.right.', 'The same guard as for the left child.', 'Guarding child pushes.'),
      N(22, 'Pushes the right child.', 'It becomes the top of a subtree to check later.', 'push onto the stack.', 'The order of the pushes does not change the count.', 'Visiting every node.'),
      N(25, 'Returns the number of uniform subtrees.', 'Every node has been tried as a subtree top.', 'count is returned; 0 for an empty tree.', 'Returning the list of passing nodes would answer "which", not "how many".', 'Returning a count.'),
    ],
    complexity: { time: 'O(n · h)', space: 'O(n)', reason: 'Each node is re-read once for itself and once for every ancestor, up to h + 1 times (h is the height). The stack and the recursion hold up to n entries.' },
  },
  optimal: {
    name: 'One bottom-up walk that reports "uniform or not"',
    idea: 'Let each subtree tell its parent whether it is uniform. A node\'s subtree is uniform exactly when both child subtrees are uniform (an empty one counts) and each existing child holds the same value as the node. Walking children first, every node is decided from its children\'s answers in constant time, and each "yes" adds one to the count.',
    watch: ['node.id', 'node.val', 'left', 'right', 'count'],
    listing: `function solve({ root }) {
  let count = 0;
  function uni(node) {
    if (node === null) {
      return true;
    }
    const left = uni(node.left);
    const right = uni(node.right);
    if (!left || !right) {
      return false;
    }
    if (node.left !== null && node.left.val !== node.val) {
      return false;
    }
    if (node.right !== null && node.right.val !== node.val) {
      return false;
    }
    count++;
    return true;
  }
  uni(root);
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of uniform subtrees at zero.', 'Each uniform subtree adds one as it is confirmed.', 'A counter shared by every call of uni.', 'Returning pairs (uniform, count) from uni avoids the shared counter, with more code.', 'A shared accumulator for a recursion.'),
      N(3, 'Declares uni, which says whether a subtree is uniform and counts it if so.', 'Every node\'s answer depends only on its children\'s answers and values.', 'A postorder recursion: children first, then the node.', 'A top-down check per node is the brute force.', 'Bottom-up recursion that combines child results.'),
      N(4, 'Checks for a missing child (or an empty tree).', 'An empty subtree cannot break uniformity.', 'A strict comparison with null.', 'Testing children before calling would add checks at every node.', 'The base case of a tree recursion.'),
      N(5, 'Returns true for an empty subtree, without counting it.', 'Only real subtrees are counted, but an empty child must not spoil its parent.', 'A bare true goes back up.', 'Returning false would make every leaf fail.', 'The neutral answer of an "all" check.'),
      N(7, 'Asks the left subtree whether it is uniform.', 'Its answer, and the count it adds, come before this node is judged.', 'A recursive call; it also counts the left side\'s uniform subtrees.', 'Short-circuiting with && would skip counting inside the right subtree.', 'Postorder: children first.'),
      N(8, 'Asks the right subtree whether it is uniform.', 'Both answers are needed, and the right side must be counted even if the left failed.', 'A recursive call, always made.', 'Skipping it when left is false would miss uniform subtrees on the right.', 'Postorder: children first.'),
      N(9, 'Checks whether either child subtree is mixed.', 'A mixed child makes this subtree mixed too.', 'Fails if left or right is false.', 'Checking values first works as well; order does not matter here.', 'Propagating a failure upward.'),
      N(10, 'Reports "mixed" to the parent.', 'This subtree contains two different values somewhere below.', 'Returns false without counting.', 'Counting here would count a mixed subtree.', 'Early exit on failure.'),
      N(12, 'Checks whether the left child holds a different value.', 'Uniform children are not enough: their value must match this node\'s.', 'Only an existing left child is compared.', 'Comparing with a value passed down from the parent would answer a different question.', 'Joining two uniform parts.'),
      N(13, 'Reports "mixed": the left side holds another value.', 'This node and its left child differ.', 'Returns false without counting.', 'There is nothing to repair: the subtree is simply not uniform.', 'Early exit on failure.'),
      N(15, 'Checks whether the right child holds a different value.', 'The right side must match this node too.', 'Only an existing right child is compared.', 'Leaving this out counts subtrees like 2 → 2, 3.', 'Joining two uniform parts.'),
      N(16, 'Reports "mixed": the right side holds another value.', 'This node and its right child differ.', 'Returns false without counting.', 'There is nothing to repair: the subtree is simply not uniform.', 'Early exit on failure.'),
      N(18, 'Counts this subtree as uniform.', 'Both sides are uniform and hold this node\'s value (or are empty).', 'count grows by one.', 'Counting before the checks would count mixed subtrees.', 'Counting confirmed items.'),
      N(19, 'Reports "uniform" to the parent.', 'The parent needs this to decide about its own subtree.', 'Returns true up to the caller.', 'Returning the value too is unnecessary: the parent reads its child\'s val directly.', 'Returning a result from a postorder recursion.'),
      N(21, 'Runs the walk from the root.', 'Every node is decided and counted during this one walk.', 'The root\'s own answer is not needed; the count is.', 'Calling it once per node would repeat the brute force.', 'Starting a recursion for its side effects.'),
      N(22, 'Returns the number of uniform subtrees.', 'The walk has decided every node.', 'count is returned; 0 for an empty tree.', 'Returning the root\'s yes/no would answer a different question.', 'Returning a count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited once with constant work. The only extra memory is the recursion, as deep as the tree height h (up to n for a chain).' },
  },
  teaching: {
    statement: 'A subtree is a node together with everything below it. Call a subtree uniform when every node in it holds the same value. Count the uniform subtrees of a binary tree. Every leaf is a uniform subtree on its own, and an empty tree has none.',
    inputFormat: 'tree: the values level by level, with null for a missing child, e.g. 5, 1, 5, 5, 5. Write null for an empty tree. Each node also carries its position number (id) for the picture.',
    outputFormat: 'One whole number: how many subtrees have a single value throughout.',
    intuition: 'Whether a subtree is uniform depends only on its two child subtrees and its own value: both children uniform, and their values equal to this node\'s. So answer the question bottom-up and pass each answer to the parent instead of re-reading the subtree.',
    bruteForce: 'For every node, walk its whole subtree to check every value against it: about n × h work.',
    optimal: 'One postorder walk where each call returns "uniform or not"; a node is uniform when both children are and each existing child holds the same value. Count each yes: O(n) time.',
    edgeCases: [
      'Empty tree → 0.',
      'A single node → 1, since a leaf is uniform.',
      'All values equal → every one of the n subtrees counts.',
      'A node whose children are uniform but hold a different value is not uniform.',
      'Negative values behave like any other values.',
    ],
    mistakes: [
      'Short-circuiting the right call when the left side failed, so uniform subtrees on the right are never counted.',
      'Checking only that the children match the node, not that the children\'s subtrees are uniform.',
      'Counting empty subtrees as uniform subtrees.',
      'Comparing a child with a value passed down from the root instead of with its own parent.',
    ],
    hints: [
      'If you already knew whether the left and right subtrees were uniform, what else would you need to decide about the node above them?',
      'Make your recursive function return a yes/no answer and keep the count on the side.',
    ],
    interview: 'Define "subtree" (a node and all its descendants) and whether an empty tree counts. Mention the O(n × h) check-every-node approach, then the single postorder walk. Watch for the classic bug of && short-circuiting the second recursive call.',
  },
  examples: [
    { name: 'Mixed tree', raw: { tree: '5, 1, 5, 5, 5, null, 5' }, why: 'Three leaves and the right-hand 5 → 5 pair are uniform; the 1 and the root are not: 4.' },
    { name: 'Right child differs', raw: { tree: '2, 2, 3' }, why: 'Both leaves count, but the root fails because its right child holds 3: 2.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes means no subtrees: 0.' },
    { name: 'Single negative node', raw: { tree: '-8' }, why: 'A lone leaf is uniform: 1.' },
    { name: 'Equal chain', raw: { tree: '7, 7, null, 7' }, why: 'A skewed tree where every value matches: all 3 subtrees count.' },
  ],
  generate(rand) {
    const shape = randomTree(rand, 0, MAX_NODES);
    const lo = randInt(rand, -3, 3);
    const hi = lo + randInt(rand, 0, 2);
    return { tree: shape === 'null' ? shape : shape.split(', ').map((t) => (t === 'null' ? t : S(randInt(rand, lo, hi)))).join(', ') };
  },
});
