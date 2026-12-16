import { writeLevelTree, type TreeNode } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, err, gfg, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  readonly p: number;
  readonly shape: ReadonlyArray<Shape>;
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

/** Values in left-root-right order. */
function inorderOf(shape: ReadonlyArray<Shape>, id: number | null): number[] {
  if (id === null) return [];
  const s = shape[id];
  if (s === undefined) return [];
  return [...inorderOf(shape, s.left), s.value, ...inorderOf(shape, s.right)];
}

/** A random BST of distinct values built by leaf insertion, with a query value taken from it. */
function randomBst(rand: () => number): { tree: string; p: number } {
  const n = randInt(rand, 1, MAX_NODES);
  const values: number[] = [];
  while (values.length < n) {
    const v = randInt(rand, -60, 60);
    if (!values.includes(v)) values.push(v);
  }
  if (rand() < 0.15) values.sort((a, b) => a - b);
  let root: TreeNode | null = null;
  for (const v of values) {
    const fresh: TreeNode = { val: v, left: null, right: null };
    if (root === null) {
      root = fresh;
      continue;
    }
    let cur: TreeNode = root;
    for (;;) {
      const next: TreeNode | null = v < cur.val ? cur.left : cur.right;
      if (next === null) {
        if (v < cur.val) cur.left = fresh;
        else cur.right = fresh;
        break;
      }
      cur = next;
    }
  }
  return { tree: writeLevelTree(root), p: values[randInt(rand, 0, values.length - 1)] ?? 0 };
}

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const succ = v['succ'];
  const order = v['order'];
  const row = Array.isArray(order) ? order.filter((x): x is number => typeof x === 'number') : [];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: typeof succ === 'number' ? [[succ]] : row.length > 0 ? [row] : [],
  };
}

const header = solveNote(
  'returns the next larger value after p in the binary search tree, or null when p is the largest',
  'root (the top node of the BST) and p (a value that is in the tree)',
  'A plain function; the tree is read, never changed.',
  'Finding the next key in an ordered index, as databases and sorted maps do for "next item" queries.',
);

export const inorderSuccessorInBst = problem<In, number | null>({
  id: 'inorder-successor-in-bst',
  title: 'Inorder Successor in BST',
  source: restCredit(251, 'Inorder Successor in BST', [
    tufPage('inorder-successor-in-bst', 'Inorder Successor in BST'),
    doocs(285, 'Inorder Successor in BST'),
    gfg('inorder-successor-in-bst', 'Inorder Successor in BST'),
    leetcode('inorder-successor-in-bst', 285, 'Inorder Successor in BST'),
  ]),
  family: 'tree',
  catalogueIds: ['t0251'],
  fields: [
    {
      name: 'tree',
      label: 'BST, level by level',
      hint: `A binary search tree, row by row, null for a missing child: 40, 22, 57, 11, 30. Left side smaller, right side larger, no repeats. 1 to ${S(MAX_NODES)} nodes, -99 to 99.`,
    },
    { name: 'p', label: 'p', hint: 'A value that is in the tree; its successor is wanted.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes, values -99 to 99, all different. (The original allows up to 10,000 nodes with values from -100,000 to 100,000; nine keep the path readable.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const built = build(t.input);
    const order = inorderOf(built.shape, 0);
    if (!order.every((v, i) => i === 0 || (order[i - 1] ?? v) < v)) {
      return err('tree', 'That is not a binary search tree with distinct values: a node\'s left subtree must hold only smaller values and its right subtree only larger ones.');
    }
    const p = intValue(raw['p'], 'p', -99, 99);
    if (!p.ok) return p;
    if (!order.includes(p.input)) return err('p', `${S(p.input)} is not in the tree; p must be one of its values.`);
    return { ok: true, input: { root: built.root, p: p.input, shape: built.shape } };
  },
  oracle({ shape, p }) {
    const bigger = inorderOf(shape, 0).filter((v) => v > p);
    return bigger.length === 0 ? null : Math.min(...bigger);
  },
  format: (o) => (o === null ? 'null' : S(o)),
  pic: picture,
  brute: {
    name: 'Write out the inorder sequence, then look one step past p',
    idea: 'An inorder walk (left, node, right) of a BST lists its values in increasing order. Write the whole list, find p in it, and the value right after it is the successor; if p is last, there is none. This reads every node even though only one path matters.',
    watch: ['node.id', 'node.val', 'order', 'i'],
    listing: `function solve({ root, p }) {
  const order = [];
  function inorder(node) {
    if (node === null) {
      return;
    }
    inorder(node.left);
    order.push(node.val);
    inorder(node.right);
  }
  inorder(root);
  let i = 0;
  for (i = 0; i < order.length; i++) {
    if (order[i] === p) {
      break;
    }
  }
  return i + 1 < order.length ? order[i + 1] : null;
}`,
    notes: [
      header,
      N(2, 'Creates the list that will hold the values in sorted order.', 'The successor is the value just after p in sorted order.', 'An empty array; the inorder walk fills it.', 'Copying the values and sorting them would ignore the BST order and cost n log n.', 'Flattening a BST into a sorted list.'),
      N(3, 'Declares inorder, which visits left subtree, node, right subtree.', 'In a BST that order is increasing order.', 'A recursion that pushes each value between its two subtrees.', 'An explicit stack gives the same order without recursion.', 'Inorder traversal.'),
      N(4, 'Checks for a missing child.', 'An empty subtree adds nothing to the list.', 'A strict comparison with null.', 'Testing children before each call adds checks at every node.', 'The base case of a tree recursion.'),
      N(5, 'Stops this branch of the walk.', 'There is nothing below a missing child.', 'A bare return hands control back.', 'Returning a value is not needed: the walk fills order.', 'Ending a recursion at an empty subtree.'),
      N(7, 'Visits the left subtree first.', 'Everything on the left is smaller and must come earlier.', 'A recursive call on node.left.', 'Visiting the right side first would give decreasing order.', 'Inorder: left before node.'),
      N(8, 'Writes this node\'s value.', 'All smaller values are already written.', 'push appends at the end.', 'Writing before the left call would be preorder, not sorted.', 'Inorder: node between its subtrees.'),
      N(9, 'Visits the right subtree last.', 'Everything on the right is larger and must come later.', 'A recursive call on node.right.', 'Skipping it would lose the larger values.', 'Inorder: right after node.'),
      N(11, 'Writes the whole tree in sorted order.', 'The search below needs the full list.', 'One call from the root fills order.', 'Stopping the walk right after p would save work, with more code.', 'Preparing a sorted list.'),
      N(12, 'Declares i, the position being checked.', 'Declared before the loop so it is still known after the break.', 'The loop sets it to 0.', 'indexOf(p) would find the position in one call.', 'Loop variables used after the loop.'),
      N(13, 'Scans the sorted list from the start.', 'p must be found before its neighbour can be read.', 'i runs over every position.', 'A binary search would find p faster in the sorted list.', 'A linear search.'),
      N(14, 'Checks whether this position holds p.', 'The successor sits right after p.', 'A strict comparison; values are distinct, so there is one match.', 'Comparing with > p would find the successor directly.', 'Finding a value in a list.'),
      N(15, 'Stops the scan at p.', 'i now points at p.', 'break leaves the loop with i unchanged.', 'Returning here would work too, with the check repeated.', 'Leaving a loop early on a match.'),
      N(18, 'Returns the value after p, or null if p is the last value.', 'The next value in sorted order is the next larger one.', 'A ternary checks that position i + 1 exists.', 'Reading order[i + 1] without the check gives undefined for the largest value.', 'Reading a neighbour safely.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The inorder walk reads every node and the list holds all n values; the scan is at most n more steps.' },
  },
  optimal: {
    name: 'One downward walk, remembering the last left turn',
    idea: 'Start at the root and search for p. Whenever p is smaller than the current node, that node is larger than p and is a candidate successor, so remember it and go left to look for a smaller candidate. Otherwise go right, because the node and its left side are all at most p. The last candidate remembered is the smallest value above p.',
    watch: ['node.id', 'node.val', 'succ'],
    listing: `function solve({ root, p }) {
  let succ = null;
  let node = root;
  while (node !== null) {
    if (p < node.val) {
      succ = node.val;
      node = node.left;
    } else {
      node = node.right;
    }
  }
  return succ;
}`,
    notes: [
      header,
      N(2, 'Starts with no successor found.', 'If no node larger than p is passed, p is the largest value.', 'null stands for "no successor".', 'Using Infinity would need converting back to null at the end.', 'A running best candidate.'),
      N(3, 'Starts the walk at the root.', 'Every search in a BST begins at the top.', 'node moves down one level per pass.', 'Finding p first and then looking at its right subtree is the textbook two-case version.', 'Walking down a BST.'),
      N(4, 'Keeps walking until it falls off the tree.', 'The smallest value above p lies somewhere on this search path.', 'Stops when node becomes null.', 'Stopping at p would need extra work for its right subtree.', 'The loop of a BST search.'),
      N(5, 'Checks whether this node is larger than p.', 'A larger node is a possible successor; a smaller or equal one is not.', 'A plain comparison of p with node.val.', 'Comparing with <= would treat p itself as its own successor.', 'Choosing a side in a BST.'),
      N(6, 'Remembers this node as the best successor so far.', 'It is larger than p, and every later candidate on the left will be smaller than it.', 'Plain assignment of the value.', 'Keeping the node instead of its value would also work.', 'Updating a candidate during a search.'),
      N(7, 'Goes left to look for a smaller value still above p.', 'Everything on the left is smaller than this node.', 'node becomes node.left.', 'Going right would only find larger values, which cannot beat this one.', 'Narrowing a BST search.'),
      N(9, 'Goes right, past values that are not above p.', 'This node and its whole left side are at most p.', 'node becomes node.right.', 'Recording this node would be wrong: it is not larger than p.', 'Narrowing a BST search.'),
      N(12, 'Returns the smallest value larger than p, or null.', 'The last remembered candidate is the closest one above p.', 'succ is a value or null.', 'Returning the node would also be fine if the caller needs it.', 'Returning the result of a search.'),
    ],
    complexity: { time: 'O(h)', space: 'O(1)', reason: 'The walk follows one root-to-leaf path, at most h + 1 nodes (log n for a balanced tree, n for a chain), and keeps only two variables.' },
  },
  teaching: {
    statement: 'You get a binary search tree with distinct values and a value p that is in it. Return the inorder successor of p: the smallest value in the tree that is larger than p. If p is the largest value, return null.',
    inputFormat: 'tree: the BST level by level with null for a missing child, e.g. 40, 22, 57, 11, 30. p: one of the tree\'s values.',
    outputFormat: 'The successor\'s value as a number, or the word null when p is the largest value in the tree.',
    intuition: 'The successor is the smallest value above p. Searching down for p, every node where you turn left is larger than p, and each later left turn finds a smaller such node. So the last left turn on the path is the answer.',
    bruteForce: 'Write the inorder (sorted) sequence of the whole tree, find p, and return the next value: O(n) time and space.',
    optimal: 'Walk down from the root: when p < node, remember node and go left; otherwise go right. The last remembered node is the successor: O(h) time, O(1) space.',
    edgeCases: [
      'p is the largest value: no successor, return null.',
      'p has a right subtree: the successor is the leftmost node of that subtree.',
      'p has no right subtree: the successor is the nearest ancestor reached by a left turn.',
      'A single node: no successor.',
      'Negative values behave like any others.',
    ],
    mistakes: [
      'Only looking in p\'s right subtree, which misses ancestors when p has no right child.',
      'Using <= instead of <, so p is reported as its own successor.',
      'Returning the parent of p instead of the nearest ancestor reached by a left turn.',
      'Sorting all values instead of using the BST order.',
    ],
    hints: [
      'Which nodes on the search path to p are larger than p?',
      'Among those larger nodes on the path, which one is the smallest — the first or the last one you meet?',
    ],
    interview: 'Clarify what to return when there is no successor and whether nodes have parent links (here they do not). Start with the inorder list idea, then give the O(h) walk; mention that a two-case version (leftmost of the right subtree, else nearest left-turn ancestor) gives the same answer.',
  },
  examples: [
    { name: 'Successor is an ancestor', raw: { tree: '40, 22, 57, 11, 30, null, 68, null, 15', p: '30' }, why: '30 has no right subtree; the nearest ancestor reached by a left turn is 40.' },
    { name: 'Successor two levels up', raw: { tree: '40, 22, 57, 11, 30, null, 68, null, 15', p: '15' }, why: 'Values above 15 are 22, 30, 40 and so on; the smallest is 22, its grandparent.' },
    { name: 'Successor in the right subtree', raw: { tree: '40, 22, 57, 11, 30, null, 68, null, 15', p: '22' }, why: '22 has a right subtree; its smallest value, 30, is the successor.' },
    { name: 'Largest value', raw: { tree: '40, 22, 57, 11, 30, null, 68, null, 15', p: '68' }, why: 'Nothing is larger than 68, so the answer is null.' },
    { name: 'Single node', raw: { tree: '-6', p: '-6' }, why: 'A lone node has no successor: null.' },
    { name: 'Negative values', raw: { tree: '-3, -10, 5', p: '-10' }, why: 'Turning left at -3 makes it the candidate; -10 has nothing larger below it: -3.' },
    { name: 'Right chain', raw: { tree: '1, null, 2, null, 3', p: '1' }, why: 'A skewed tree: p sits at the root and its successor is its right child 2.' },
  ],
  generate(rand) {
    const g = randomBst(rand);
    return { tree: g.tree, p: S(g.p) };
  },
});
