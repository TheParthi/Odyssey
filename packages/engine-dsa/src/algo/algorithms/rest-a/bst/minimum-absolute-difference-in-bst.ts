import type { Parsed, Viz } from '../../../types.js';
import { err, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, leetcode, page, problem, randInt, solveNote, type Say, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly root: TreeNode;
}

const MAX_NODES = 12;

const header = solveNote(
  'returns the smallest difference between the values of any two different nodes of the binary search tree',
  'root, the root node of the binary search tree',
  'A plain function is enough: the tree is only read and one number comes back.',
  'Finding the closest pair in sorted data: two prices, timestamps or sensor readings that are nearest to each other.',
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

/** Values of the nodes on the explicit stack, bottom first. */
function stackVals(v: Vars): number[] {
  const s = v['stack'];
  if (!Array.isArray(s)) return [];
  const out: number[] = [];
  for (const x of s as unknown[]) {
    if (x !== null && typeof x === 'object' && typeof (x as { val?: unknown }).val === 'number') out.push((x as { val: number }).val);
  }
  return out;
}

function picture(v: Vars, input: In): Viz {
  const { nodes, byValue } = layout(input.root);
  const val = v['node.val'];
  const current = typeof val === 'number' ? (byValue.get(val) ?? null) : null;
  let seen: number[] = [];
  if (Array.isArray(v['vals'])) seen = (v['vals'] as unknown[]).filter((x): x is number => typeof x === 'number');
  else {
    const prev: number | null = typeof v['prev'] === 'number' ? v['prev'] : null;
    if (prev !== null) seen = nodes.map((n): number => n.value).filter((x) => x <= prev);
  }
  const visited = seen.map((x) => byValue.get(x)).filter((x): x is number => x !== undefined);
  const queue = stackVals(v).map((x) => byValue.get(x)).filter((x): x is number => x !== undefined);
  const best = v['best'];
  const output: number[][] = typeof best === 'number' && Number.isFinite(best) ? [[best]] : [];
  return { kind: 'tree', nodes, root: 0, current, visited, queue, output };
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

const showStack = (v: Vars): string => `[${stackVals(v).map(S).join(', ')}]`;
const showNode = (v: Vars): string => (typeof v['node.val'] === 'number' ? `the node ${S(v['node.val'])}` : 'null (no node)');

const optimalSay: Readonly<Record<number, Say<In>>> = {
  6: (_v, _i, c) => `Checks whether there is still work: a node to walk down from, or a node waiting on the stack. It is ${c === true ? 'true, so the loop goes on' : 'false: every node has been visited'}.`,
  7: (v, _i, c) => `Checks whether node is a real node. node is ${showNode(v)}, so this is ${c === true ? 'true: keep walking left' : 'false: the left edge is finished'}.`,
  8: (v) => `Pushes the node ${S(v['node.val'])} so it can be visited after everything to its left. The stack is now ${showStack(v)}.`,
  9: (v) => `Moves to the left child. node is now ${showNode(v)}.`,
  11: (v) => `Pops the most recent node: ${showNode(v)}. Nothing smaller is left unvisited, so it is the next value in sorted order. The stack is now ${showStack(v)}.`,
  16: (v) => `Moves to the right child, where the next larger values live. node is now ${showNode(v)}.`,
};

export const minimumAbsoluteDifferenceInBst = problem<In, number>({
  id: 'minimum-absolute-difference-in-bst',
  title: 'Minimum Absolute Difference in BST',
  source: xCredit('x042', 'Minimum Absolute Difference in BST', [
    page('TakeUForward article: "Minimum Absolute Difference in BST"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-absolute-difference-in-bst'),
    doocs(530, 'Minimum Absolute Difference in BST'),
    leetcode('minimum-absolute-difference-in-bst', 530, 'Minimum Absolute Difference in BST'),
  ]),
  family: 'tree',
  catalogueIds: ['x042'],
  fields: [
    { name: 'tree', label: 'BST, level by level', hint: `Values row by row, null for a missing child: 40, 20, 60, 10, 30. 2 to ${S(MAX_NODES)} distinct values from 0 to 99, forming a binary search tree.` },
  ],
  limits: `2–${S(MAX_NODES)} nodes with distinct values 0–99 forming a BST. (The original allows up to 10⁴ nodes with values from 0 to 10⁵; twelve nodes keep the tree readable. Distinct values are required here so the left/right rule is unambiguous.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: 0, hi: 99 });
    if (!t.ok) return t;
    if (t.input === null) return err('tree', 'The tree needs at least two nodes, so that there is a pair to compare.');
    const vals = inorder(t.input);
    if (vals.length < 2) return err('tree', 'The tree needs at least two nodes, so that there is a pair to compare.');
    for (let k = 1; k < vals.length; k++) {
      const a = vals[k - 1] ?? 0;
      const b = vals[k] ?? 0;
      if (a === b) return err('tree', `${S(a)} appears twice; a binary search tree here holds distinct values.`);
      if (a > b) return err('tree', `This is not a binary search tree: reading left to right, ${S(a)} comes before ${S(b)}. Every left subtree must hold smaller values and every right subtree larger ones.`);
    }
    return { ok: true, input: { root: t.input } };
  },
  oracle({ root }) {
    const all: number[] = [];
    const queue: TreeNode[] = [root];
    while (queue.length > 0) {
      const n = queue.shift();
      if (n === undefined) break;
      all.push(n.val);
      if (n.left !== null) queue.push(n.left);
      if (n.right !== null) queue.push(n.right);
    }
    let best = Number.MAX_SAFE_INTEGER;
    for (let x = 0; x < all.length; x++) {
      for (let y = x + 1; y < all.length; y++) best = Math.min(best, Math.abs((all[x] ?? 0) - (all[y] ?? 0)));
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Write the values out in order, then compare neighbours',
    idea: 'An inorder walk (left subtree, node, right subtree) of a BST lists its values in increasing order. Collect that list, then the closest pair must be two neighbours in it, so one pass over adjacent differences finds the answer. It needs a whole extra array of n values.',
    watch: ['node.val', 'vals', 'best', 'i'],
    listing: `function solve({ root }) {
  const vals = [];
  function inorder(node) {
    if (node === null) {
      return;
    }
    inorder(node.left);
    vals.push(node.val);
    inorder(node.right);
  }
  inorder(root);
  let best = Infinity;
  for (let i = 1; i < vals.length; i++) {
    best = Math.min(best, vals[i] - vals[i - 1]);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates an empty list for the values in sorted order.', 'Neighbours in sorted order are the only pairs worth comparing.', 'The inorder walk appends to it one value at a time.', 'Sorting the values after any traversal also works but costs O(n log n).', 'Flattening a tree into an array before scanning it.'),
      N(3, 'Declares inorder(node), which lists node\'s subtree from smallest to largest.', 'In a BST, left values are smaller and right values larger than the node.', 'Left subtree first, then the node itself, then the right subtree.', 'Preorder or level order would give an unsorted list.', 'Inorder traversal of a binary search tree.'),
      N(4, 'Checks whether this link is empty.', 'Calls are made on both children even when they are missing.', 'node === null means there is no subtree here.', 'Testing each child before calling would repeat the check.', 'The base case of a tree recursion.'),
      N(5, 'Returns at once from an empty subtree.', 'An empty subtree has no values to list.', 'A bare return goes back to the parent call.', 'Returning a value is not needed; results go into vals.', 'Ending a recursion at a null link.'),
      N(7, 'Lists the left subtree first.', 'Every value on the left is smaller than node, so it must come earlier.', 'The call returns only after the whole left subtree is in vals.', 'Visiting the node first would break the sorted order.', 'The first step of an inorder walk.'),
      N(8, 'Appends this node\'s value to the list.', 'All smaller values are already in vals, so this is its sorted position.', 'push adds it to the end.', 'Comparing to the last value right here is what the optimal approach does.', 'Recording a value during a traversal.'),
      N(9, 'Lists the right subtree last.', 'Every value on the right is larger than node, so it must come later.', 'The call returns once the right subtree has been appended.', 'Skipping it would miss the larger values.', 'The last step of an inorder walk.'),
      N(11, 'Starts the walk at the root.', 'The root\'s subtree is the whole tree.', 'After this call vals holds every value in increasing order.', 'Starting anywhere else would miss part of the tree.', 'Kicking off a recursive traversal.'),
      N(12, 'Starts the best difference at Infinity.', 'Any real difference will be smaller and replace it.', 'Infinity is larger than every number.', 'Starting at 0 would never be replaced by a positive gap.', 'Initialising a running minimum.'),
      N(13, 'Loops over each pair of neighbours in the sorted list.', 'In sorted order the closest pair always sits side by side.', 'i runs from 1 so vals[i - 1] always exists.', 'Comparing every pair is O(n²) and finds the same answer.', 'Scanning adjacent pairs of a sorted array.'),
      N(14, 'Keeps the smaller of best and this neighbour gap.', 'The answer is the smallest gap of all.', 'vals[i] - vals[i - 1] is positive because the list increases.', 'Math.abs is unnecessary here: sorted order fixes the sign.', 'Updating a running minimum.'),
      N(16, 'Returns the smallest gap found.', 'Every neighbour pair has been checked.', 'best now holds the minimum difference.', 'Returning the pair itself would be a different question.', 'Reporting a running minimum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The walk visits each of the n nodes once and the scan reads n - 1 gaps; the list itself holds all n values, plus the call stack of height h.' },
  },
  optimal: {
    name: 'Inorder with an explicit stack, comparing to the previous value',
    idea: 'Walk the tree in sorted order with a stack instead of recursion, and remember only the previous value seen. Each new value is compared with that one, so no list of all values is needed: extra memory is just the stack, as deep as the tree is tall.',
    watch: ['node.val', 'stack', 'prev', 'best'],
    say: optimalSay,
    listing: `function solve({ root }) {
  const stack = [];
  let node = root;
  let prev = null;
  let best = Infinity;
  while (node !== null || stack.length > 0) {
    while (node !== null) {
      stack.push(node);
      node = node.left;
    }
    node = stack.pop();
    if (prev !== null) {
      best = Math.min(best, node.val - prev);
    }
    prev = node.val;
    node = node.right;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates the stack of nodes waiting to be visited.', 'It replaces the call stack of the recursive walk.', 'Nodes are pushed on the way down and popped in sorted order.', 'Recursion is shorter to write but can overflow on a very deep tree.', 'Iterative inorder traversal.'),
      N(3, 'Starts the walk at the root.', 'Every value lies in the root\'s subtree.', 'node is the place the walk will go down from next.', 'Pushing the root first and then looping also works with more care.', 'Setting the cursor of a tree walk.'),
      N(4, 'Remembers that no value has been seen yet.', 'The first value has no earlier neighbour to compare with.', 'null marks "nothing yet", since 0 can be a real value.', 'Using -1 as a marker would work for these values but is easy to break.', 'A sentinel for "no previous item".'),
      N(5, 'Starts the best difference at Infinity.', 'Any real gap will be smaller and replace it.', 'Infinity is larger than every number.', 'Starting at 0 would never be replaced.', 'Initialising a running minimum.'),
      N(6, 'Loops while a node is pending or the stack is not empty.', 'Either one means some value has not been visited yet.', 'The condition is read again before every round.', 'Checking only the stack would stop before the right subtrees are walked.', 'The outer loop of an iterative inorder walk.'),
      N(7, 'Walks down the left edge from node.', 'Smaller values on the left must be visited before node.', 'Each node passed on the way is saved on the stack.', 'Recursion would hold these nodes in its call frames instead.', 'Diving to the leftmost node.'),
      N(8, 'Saves this node on the stack.', 'It is visited only after its whole left subtree.', 'push puts it on top.', 'Saving only values would lose the link to the right child.', 'Deferring a node until later.'),
      N(9, 'Steps to the left child.', 'The left child holds the next smaller values.', 'node becomes null once the left edge ends.', 'Stepping right here would skip smaller values.', 'Moving a cursor down a tree.'),
      N(11, 'Takes the most recently saved node.', 'Its left subtree is fully done, so it is next in sorted order.', 'pop removes the top of the stack.', 'Taking the bottom of the stack would visit in the wrong order.', 'Visiting a node in an iterative inorder walk.'),
      N(12, 'Checks whether a previous value exists.', 'The first value in sorted order has no left neighbour.', 'prev stays null only until the first visit.', 'Skipping the check would compute node.val - null, which is just node.val.', 'Guarding the first element of a scan.'),
      N(13, 'Keeps the smaller of best and the gap to the previous value.', 'Sorted neighbours are the only pairs that can be closest.', 'node.val - prev is positive because values arrive increasing.', 'Storing all values first is the brute approach.', 'Updating a running minimum during a traversal.'),
      N(15, 'Records this value as the previous one.', 'The next visited value will be compared with it.', 'Only one number is kept, not the whole list.', 'Keeping the whole list is what costs O(n) in the brute.', 'Remembering the last item of a stream.'),
      N(16, 'Moves to the right subtree.', 'The next larger values are there.', 'If it is empty, node becomes null and the stack supplies the next node.', 'Forgetting this step would skip every right subtree.', 'Continuing an iterative inorder walk.'),
      N(18, 'Returns the smallest gap found.', 'Every value has been visited and compared with its predecessor.', 'best holds the minimum difference.', 'Returning prev would give the largest value instead.', 'Reporting a running minimum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Every node is pushed and popped exactly once; the stack never holds more than one root-to-leaf path, so it is as deep as the height h (n for a skewed tree).' },
  },
  teaching: {
    statement: 'You are given the root of a binary search tree with at least two nodes: every value in a node\'s left subtree is smaller than the node and every value in its right subtree is larger. Return the smallest absolute difference between the values of any two different nodes.',
    inputFormat: 'tree: the BST written level by level, null for a missing child.',
    outputFormat: 'One number: the minimum of |a - b| over all pairs of different nodes.',
    intuition: 'If the values were in a sorted list, the closest two would be next to each other: anything further apart in the list is at least as far apart in value. An inorder walk of a BST produces exactly that sorted list, so compare each value with the one visited just before it.',
    bruteForce: 'Comparing every pair of nodes works in O(n²). Better: collect the inorder list (O(n) time, O(n) space) and scan neighbour gaps.',
    optimal: 'Walk inorder with an explicit stack and keep only the previous value: O(n) time and O(h) extra space for the stack.',
    edgeCases: ['Two nodes → their difference is the answer.', 'A value of 0 is allowed and must not be mistaken for "no previous value".', 'A skewed tree (every node on one side) makes the stack, or the recursion, n deep.', 'The closest pair may be a node and a far-off descendant, such as the root and the largest value of its left subtree.'],
    mistakes: ['Comparing each node only with its own children: the closest value is often deeper in the tree.', 'Using 0 as the "no previous value" marker, which breaks when 0 is a real value.', 'Forgetting to walk the right subtree after a pop in the iterative version.'],
    hints: ['In what traversal order do the values of a BST come out sorted?', 'In a sorted list, where must the closest pair be?', 'Do you need the whole list, or only the last value you saw?'],
    interview: 'State the key fact first: inorder of a BST is sorted, so the answer is the minimum adjacent gap. Code the list version, then drop the list by tracking the previous value. Mention that the iterative stack avoids deep recursion, and that Morris traversal would bring the extra space to O(1).',
  },
  examples: [
    { name: 'Gap deep in the tree', raw: { tree: '40, 20, 60, 10, 30, 50, 75, null, null, null, 38' }, why: 'Sorted: 10, 20, 30, 38, 40, 50, 60, 75. The closest pair is 38 and 40, a root and a node two levels down: 2.' },
    { name: 'Two nodes with a zero', raw: { tree: '0, null, 7' }, why: 'The smallest tree, with the value 0 that must not be confused with "no previous value": 7.' },
    { name: 'Skewed tree', raw: { tree: '90, 70, null, 55, null, 52, null, 30' }, why: 'Every node is a left child, so the stack grows to the full height before the first pop: the closest pair is 52 and 55, gap 3.' },
    { name: 'Neighbours one apart', raw: { tree: '5, 3, 8, 2, 4, 7, 9' }, why: 'A full tree where several neighbour pairs differ by 1: 1.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 2 : randInt(rand, 2, MAX_NODES);
    const pool: number[] = Array.from({ length: 100 }, (_, k): number => k);
    const vals: number[] = [];
    for (let k = 0; k < n; k++) {
      const at = randInt(rand, 0, pool.length - 1);
      vals.push(pool[at] ?? 0);
      pool.splice(at, 1);
    }
    const skew = rand();
    if (skew < 0.1) vals.sort((a, b) => a - b);
    else if (skew < 0.2) vals.sort((a, b) => b - a);
    let root: TreeNode | null = null;
    for (const x of vals) root = insert(root, x);
    return { tree: writeLevelTree(root) };
  },
});
