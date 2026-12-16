import type { Parsed, Viz } from '../../../types.js';
import { levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

/** A tree node with a level-order id, so the picture can light the node being worked on. */
interface Node {
  id: number;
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
  readonly root: Node | null;
  readonly shape: ReadonlyArray<Shape>;
}

type Out = Node | null;

const MAX_NODES = 10;

const header = solveNote(
  'turns the tree into its mirror image, swapping the left and right child of every node, and returns its root',
  'root, the top node (or null for an empty tree)',
  'A plain function with a recursive helper fits: mirroring a tree is mirroring its two subtrees and swapping them.',
  'Flipping a layout or hierarchy left-to-right, such as showing a right-to-left version of a family tree or menu tree.',
);

/** Level-order ids for every node, and the flat shape used by the picture and the oracle. */
function build(root: TreeNode | null): In {
  if (root === null) return { root: null, shape: [] };
  const order: TreeNode[] = [];
  const queue: TreeNode[] = [root];
  while (queue.length > 0) {
    const t = queue.shift();
    if (t === undefined) break;
    order.push(t);
    if (t.left !== null) queue.push(t.left);
    if (t.right !== null) queue.push(t.right);
  }
  const ids = new Map(order.map((t, k) => [t, k] as const));
  const shape: Shape[] = order.map((t, k) => ({
    id: k,
    value: t.val,
    left: t.left === null ? null : (ids.get(t.left) ?? null),
    right: t.right === null ? null : (ids.get(t.right) ?? null),
  }));
  const make = (t: TreeNode | null): Node | null => (t === null ? null : { id: ids.get(t) ?? 0, val: t.val, left: make(t.left), right: make(t.right) });
  return { root: make(root), shape };
}

/** The shape of a watched tree (a structured copy of the listing's nodes). Mid-swap both links can point at one child; it is drawn once. */
function shapeOf(t: unknown, out: Shape[]): number | null {
  if (t === null || typeof t !== 'object') return null;
  const n = t as Record<string, unknown>;
  const id = typeof n['id'] === 'number' ? n['id'] : -1;
  const value = typeof n['val'] === 'number' ? n['val'] : 0;
  if (out.some((s) => s.id === id)) return id;
  const slot = out.length;
  out.push({ id, value, left: null, right: null });
  const left = shapeOf(n['left'], out);
  const right = shapeOf(n['right'], out);
  out[slot] = { id, value, left, right };
  return id;
}

const nodeId = (v: Vars): number | null => (typeof v['node.id'] === 'number' ? v['node.id'] : null);

/** Brute force: the original tree, with the node being copied lit up. */
function picture(v: Vars, input: In): Viz {
  const current = nodeId(v);
  const row: number[] = [];
  for (const k of ['left.val', 'copy.val', 'right.val']) {
    const x = v[k];
    if (typeof x === 'number') row.push(x);
  }
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: input.shape.length > 0 ? 0 : null, current, visited: current === null ? [] : [current], queue: [], output: row.length > 0 ? [row] : [] };
}

/** Optimal: the live tree as the listing has rearranged it so far. */
function livePicture(v: Vars, input: In): Viz {
  const nodes: Shape[] = [];
  const top = v['root'] === undefined ? (input.shape.length > 0 ? 0 : null) : shapeOf(v['root'], nodes);
  const current = nodeId(v);
  return { kind: 'tree', nodes: v['root'] === undefined ? input.shape.map((s) => ({ ...s })) : nodes, root: top, current, visited: current === null ? [] : [current], queue: [], output: [] };
}

/** A watched value as words for the step text. */
const said = (x: unknown): string => (typeof x === 'number' ? S(x) : 'nothing (null)');

export const invertBinaryTree = problem<In, Out>({
  id: 'invert-binary-tree',
  title: 'Invert Binary Tree',
  source: xCredit('x073', 'Invert Binary Tree', [
    page('TakeUForward article: "Invert Binary Tree"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/invert-binary-tree'),
    doocs(226, 'Invert Binary Tree'),
    leetcode('invert-binary-tree', 226, 'Invert Binary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['x073'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 6, 2, 9, 1, 4, 7, 12. Write null for an empty tree. 0 to ${S(MAX_NODES)} nodes, each -100 to 100.` },
  ],
  limits: `0–${S(MAX_NODES)} nodes, each from -100 to 100. (The original allows up to 100 nodes; ten keeps every swap visible.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: -100, hi: 100 });
    if (!t.ok) return t;
    return { ok: true, input: build(t.input) };
  },
  oracle({ shape }) {
    const made: Array<Node | undefined> = [];
    for (let i = shape.length - 1; i >= 0; i--) {
      const s = shape[i];
      if (s === undefined) continue;
      made[i] = { id: s.id, val: s.value, left: s.right === null ? null : (made[s.right] ?? null), right: s.left === null ? null : (made[s.left] ?? null) };
    }
    return made[0] ?? null;
  },
  format: (o) => writeLevelTree(o),
  pic: picture,
  brute: {
    name: 'Build a mirrored copy',
    idea: 'Leave the input alone and build a brand-new tree: the copy of a node gets, as its left child, the mirrored copy of the original right subtree, and as its right child the mirrored copy of the original left subtree. Simple and safe, but it allocates a second tree of n nodes.',
    watch: ['node.id', 'node.val', 'left.val', 'right.val', 'copy.val'],
    say: {
      1: () => 'solve is called with the tree. The original will not be changed; a mirrored copy is built.',
      2: (v) => (nodeId(v) === null ? 'mirror is called on an empty spot.' : `mirror is called on the node holding ${said(v['node.val'])}.`),
      3: (_v, _i, c) => (c === true ? 'node is null: an empty subtree mirrors to an empty subtree.' : 'node is a real node, so it must be copied.'),
      4: () => 'Return null: the mirror of nothing is nothing.',
      6: (v) => `The mirrored copy of the ORIGINAL RIGHT subtree is ready (top value ${said(v['left.val'])}); it becomes the new left side.`,
      7: (v) => `The mirrored copy of the ORIGINAL LEFT subtree is ready (top value ${said(v['right.val'])}); it becomes the new right side.`,
      8: (v) => `A new node with value ${said(v['copy.val'])} is made, left = ${said(v['left.val'])}, right = ${said(v['right.val'])}.`,
      9: (v) => `Return the new node holding ${said(v['copy.val'])} to the caller.`,
      11: (_v, _i, c) => (c === null || c === undefined ? 'Return null: the tree was empty.' : 'Return the root of the mirrored copy.'),
    },
    listing: `function solve({ root }) {
  function mirror(node) {
    if (node === null) {
      return null;
    }
    const left = mirror(node.right);
    const right = mirror(node.left);
    const copy = { id: node.id, val: node.val, left, right };
    return copy;
  }
  return mirror(root);
}`,
    notes: [
      header,
      N(2, 'Declares mirror(node): a new tree that is the mirror image of node\'s subtree.', 'A mirror of a tree is its root over the mirrored right side (now on the left) and the mirrored left side (now on the right).', 'Returns a fresh node, or null for an empty subtree; the input is only read.', 'Swapping in place saves the second tree; this version keeps the input intact.', 'Building a transformed copy of a recursive structure.'),
      N(3, 'Checks for an empty subtree.', 'Below every leaf there are empty spots, and an empty tree is allowed as input.', 'A comparison with null.', 'Checking children before each call would need extra tests.', 'The base case of a tree recursion.'),
      N(4, 'Returns null: the mirror of nothing is nothing.', 'The caller places it as a missing child in the copy.', 'null is exactly how a missing child is written.', 'Returning an empty object would invent a node that does not exist.', 'Neutral values for base cases.'),
      N(6, 'Mirrors the original right subtree, to become the new left child.', 'In the mirror, what was on the right appears on the left.', 'A recursive call that returns a finished copy.', 'Mirroring left first and assigning it to the right gives the same tree.', 'Combining child results in swapped positions.'),
      N(7, 'Mirrors the original left subtree, to become the new right child.', 'What was on the left appears on the right in the mirror.', 'Another recursive call returning a finished copy.', 'Same work as line 6, on the other side.', 'Combining child results in swapped positions.'),
      N(8, 'Makes the new node with the same value and the two mirrored sides.', 'The node keeps its value; only its children trade places.', 'An object literal; id is kept so the picture can match nodes.', 'Reusing the original node object would change the input.', 'Allocating a node of a new tree.'),
      N(9, 'Returns the new node to the caller.', 'The parent\'s copy needs it as one of its children.', 'copy is a complete mirrored subtree.', 'Returning the original node would lose the copy.', 'The return of a tree-building recursion.'),
      N(11, 'Returns the root of the mirrored copy.', 'The mirror of the whole tree is the mirror of the root\'s subtree.', 'null when the input tree is empty.', 'Returning the original root would show no change.', 'Kicking off and returning a tree-building recursion.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n nodes is copied once with constant work. The new tree takes n nodes of memory, plus a call stack as deep as the height.' },
  },
  optimal: {
    name: 'Swap the children of every node in place',
    idea: 'At each node swap its two child links, then do the same inside both children. Every node is touched once and no new node is made; only the call stack, as deep as the tree, is used.',
    watch: ['root', 'node.id', 'node.val', 'keep.val', 'node.left.val', 'node.right.val'],
    pic: livePicture,
    say: {
      1: () => 'solve is called with the tree; the picture shows the tree as it is rearranged.',
      2: (v) => (nodeId(v) === null ? 'invert is called on an empty spot.' : `invert is called on the node holding ${said(v['node.val'])}: left ${said(v['node.left.val'])}, right ${said(v['node.right.val'])}.`),
      3: (_v, _i, c) => (c === true ? 'node is null: nothing to swap here.' : 'node is a real node, so its children will be swapped.'),
      4: () => 'Return null: an empty subtree stays empty.',
      6: (v) => `keep holds the left child (${said(v['keep.val'])}) so it is not lost when the left link is overwritten.`,
      7: (v) => `The left link now points at the old right child (${said(v['node.left.val'])}).`,
      8: (v) => `The right link now points at the old left child (${said(v['node.right.val'])}). The children of ${said(v['node.val'])} are swapped.`,
      9: (v) => `The new left subtree of ${said(v['node.val'])} is now fully mirrored.`,
      10: (v) => `The new right subtree of ${said(v['node.val'])} is now fully mirrored.`,
      11: (v) => `Return the node holding ${said(v['node.val'])}: its whole subtree is mirrored.`,
      13: (_v, _i, c) => (c === null || c === undefined ? 'Return null: the tree was empty.' : 'Return the same root, now the top of the mirrored tree.'),
    },
    listing: `function solve({ root }) {
  function invert(node) {
    if (node === null) {
      return null;
    }
    const keep = node.left;
    node.left = node.right;
    node.right = keep;
    invert(node.left);
    invert(node.right);
    return node;
  }
  return invert(root);
}`,
    notes: [
      header,
      N(2, 'Declares invert(node): mirror node\'s subtree in place and return node.', 'Swapping the children of every node, top to bottom, produces the mirror.', 'Changes the links of the existing nodes; makes no new node.', 'Building a mirrored copy keeps the input but costs n new nodes.', 'In-place recursion over a tree.'),
      N(3, 'Checks for an empty subtree.', 'Below every leaf there are empty spots, and the tree itself may be empty.', 'A comparison with null.', 'Checking the children before each call would need more tests.', 'The base case of a tree recursion.'),
      N(4, 'Returns null: an empty subtree stays empty.', 'There is nothing to swap.', 'null is returned so callers may use the result if they want.', 'A bare return would work too, since the swap does not use it.', 'Neutral values for base cases.'),
      N(6, 'Saves the left child in keep.', 'The next line overwrites the left link; without keep the left subtree would be lost.', 'keep is a second reference to the same subtree, not a copy.', 'A destructuring swap [a, b] = [b, a] hides the temporary.', 'The three-step swap with a temporary.'),
      N(7, 'Points the left link at the old right child.', 'In the mirror the right subtree moves to the left.', 'A plain assignment of a link.', 'Doing this before saving keep would lose the left subtree.', 'The middle step of a swap.'),
      N(8, 'Points the right link at the old left child, saved in keep.', 'In the mirror the left subtree moves to the right.', 'A plain assignment from keep.', 'Assigning node.left here would point both links at one child.', 'The last step of a swap.'),
      N(9, 'Mirrors the new left subtree.', 'Swapping only at the top leaves the inside of each subtree unmirrored.', 'A recursive call; node.left is the old right child.', 'Recursing before the swap (post-order) works equally well.', 'Applying the same change to every node.'),
      N(10, 'Mirrors the new right subtree.', 'The other side needs the same treatment.', 'A recursive call on what used to be the left child.', 'Any order of visiting gives the same mirror.', 'Applying the same change to every node.'),
      N(11, 'Returns this node, now the top of a mirrored subtree.', 'The caller can use it, and the root\'s return is the answer.', 'The same object that came in, with its links rearranged.', 'Returning nothing would need solve to return root itself.', 'The return of an in-place recursion.'),
      N(13, 'Mirrors the whole tree and returns its root.', 'The root stays the root; only everything below it is flipped.', 'null for an empty tree.', 'A queue-based level-by-level swap avoids recursion with the same O(n) time.', 'Kicking off an in-place recursion.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each of the n nodes is swapped once with constant work, and no node is created. The call stack is as deep as the height h (n for a chain).' },
  },
  teaching: {
    statement: 'Given a binary tree (possibly empty), turn it into its mirror image: for every node, its left subtree and right subtree trade places, all the way down. Return the root of the result.',
    inputFormat: 'tree: values level by level with null for a missing child, or just null for an empty tree.',
    outputFormat: 'The mirrored tree, written level by level with null for a missing child (trailing nulls dropped), or null if it is empty.',
    intuition: 'Hold the tree up to a mirror: the root stays put, the whole right side appears on the left and vice versa, and inside each side the same thing happens again. So: swap the two children of a node, then mirror each child.',
    bruteForce: 'Build a new tree: each copied node takes the mirrored copy of the original right subtree as its left child and the mirrored copy of the original left subtree as its right child. O(n) time but O(n) extra memory for the new nodes.',
    optimal: 'Swap the two child links of every node in place, recursing into both children: O(n) time and O(h) stack, no new nodes. A queue that swaps level by level does the same without recursion.',
    edgeCases: [
      'An empty tree stays empty (null).',
      'A single node is its own mirror.',
      'A chain going left becomes a chain going right, and the reverse.',
      'Values (including negative ones) never change; only positions do.',
    ],
    mistakes: [
      'Overwriting node.left before saving it, so both links end up on the same child.',
      'Swapping only the root\'s children and forgetting to recurse, which leaves the insides unmirrored.',
      'Mirroring the right subtree into the right side again (forgetting to swap the results in the copy approach).',
    ],
    hints: [
      'What does the mirror of a single node with two leaf children look like?',
      'If both subtrees were already mirrored, what is left to do at the root?',
      'Why is a temporary variable needed for the swap?',
    ],
    interview: 'State that the change is in place unless the caller needs the original. Give the recursive swap, then the iterative queue version for very deep trees. Related: checking whether a tree is symmetric compares a tree with its own mirror.',
  },
  examples: [
    { name: 'Full tree', raw: { tree: '6, 2, 9, 1, 4, 7, 12' }, why: 'Every level reverses: the result is 6, 9, 2, 12, 7, 4, 1.' },
    { name: 'Uneven shape', raw: { tree: '5, -3, 8, null, 4' }, why: '-3 has only a right child 4; after mirroring, -3 sits on the right with 4 as its left child.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'Nothing to mirror: the answer is null.' },
    { name: 'Single node', raw: { tree: '-7' }, why: 'A lone node is its own mirror.' },
    { name: 'Left chain becomes a right chain', raw: { tree: '3, 1, null, -8' }, why: 'A skewed tree: each node\'s only child moves from the left to the right.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.08 ? 0 : r < 0.18 ? 1 : randInt(rand, 2, MAX_NODES);
    if (n === 0) return { tree: 'null' };
    const value = (): number => randInt(rand, -100, 100);
    const root: TreeNode = { val: value(), left: null, right: null };
    const all: TreeNode[] = [root];
    const line = rand() < 0.2;
    for (let k = 1; k < n; k++) {
      const open = line ? all.slice(-1) : all.filter((x) => x.left === null || x.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      const node: TreeNode = { val: value(), left: null, right: null };
      if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    return { tree: writeLevelTree(root) };
  },
});
