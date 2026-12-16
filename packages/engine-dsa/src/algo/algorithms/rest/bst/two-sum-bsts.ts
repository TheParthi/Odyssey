import { writeLevelTree, type TreeNode } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, nums, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node as the listing sees it; `id` is its position (tree 2 starts at 100), used only by the picture. */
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
  readonly root1: Node | null;
  readonly root2: Node | null;
  readonly target: number;
  readonly shape1: ReadonlyArray<Shape>;
  readonly shape2: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;
const SECOND = 100;

/** Real nodes (ids = level-order position + offset) and their shape from a level array. */
function build(level: Level, offset: number): { root: Node | null; shape: Shape[] } {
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
    n.id = i + offset;
  });
  const shape = nodes.map((n) => ({ id: n.id, value: n.val, left: n.left === null ? null : n.left.id, right: n.right === null ? null : n.right.id }));
  return { root: slots[0] ?? null, shape };
}

/** True when the inorder walk of the shape is strictly increasing. */
function isBst(shape: ReadonlyArray<Shape>, offset: number): boolean {
  const seq: number[] = [];
  const walk = (id: number | null): void => {
    if (id === null) return;
    const s = shape[id - offset];
    if (s === undefined) return;
    walk(s.left);
    seq.push(s.value);
    walk(s.right);
  };
  walk(shape.length === 0 ? null : offset);
  return seq.every((x, i) => i === 0 || (seq[i - 1] ?? x) < x);
}

/** A random BST of distinct values lo..hi as level-order text; sometimes a sorted insertion order (a chain). */
function randomBst(rand: () => number, min: number, max: number, lo: number, hi: number): string {
  const n = randInt(rand, min, max);
  const pool = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const vals: number[] = [];
  for (let k = 0; k < n && pool.length > 0; k++) vals.push(pool.splice(randInt(rand, 0, pool.length - 1), 1)[0] ?? 0);
  if (rand() < 0.2) vals.sort((a, b) => a - b);
  let root: TreeNode | null = null;
  for (const v of vals) {
    const node: TreeNode = { val: v, left: null, right: null };
    if (root === null) {
      root = node;
      continue;
    }
    let cur: TreeNode = root;
    for (;;) {
      const side = v < cur.val ? 'left' : 'right';
      const next: TreeNode | null = cur[side];
      if (next === null) {
        cur[side] = node;
        break;
      }
      cur = next;
    }
  }
  return writeLevelTree(root);
}

/** While a tree is walked, that tree; once both lists exist, a then b side by side with i and j on them. */
function picture(v: Vars, input: In): Viz {
  const a = nums(v['a']);
  const b = nums(v['b']);
  const i = v['i'];
  const j = v['j'];
  if (typeof i === 'number' && typeof j === 'number') {
    const marks: Record<string, number> = {};
    if (i < a.length) marks['i'] = i;
    if (j >= 0 && j < b.length) marks['j'] = a.length + j;
    return arrayViz([...a, ...b], { marks, highlight: Object.values(marks), range: a.length > 0 ? [0, a.length - 1] : null });
  }
  const id = v['node.id'];
  const second = typeof id === 'number' ? id >= SECOND : a.length > 0 && input.shape1.length === a.length;
  const shape = second ? input.shape2 : input.shape1;
  return {
    kind: 'tree',
    nodes: shape.map((s) => ({ ...s })),
    root: shape.length === 0 ? null : second ? SECOND : 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: [second ? b : a],
  };
}

const header = solveNote(
  'says whether some value of the first BST plus some value of the second BST equals target',
  'root1, root2 (the two trees\' top nodes) and target',
  'A plain function; a small helper inside walks each tree.',
  'Matching across two sorted sources, such as pairing a buyer\'s offer with a seller\'s price.',
);

const listNotes = [
  N(10, 'Starts the empty list a for the first tree\'s values.', 'The pair search works on plain lists, not on nodes.', 'An array filled by the walk below.', 'Searching the trees directly would need two cursors on trees.', 'Flattening a tree before a search.'),
  N(11, 'Starts the empty list b for the second tree\'s values.', 'The second half of every pair comes from here.', 'An array filled by the walk below.', 'A set would also do for lookups, at the cost of hashing.', 'Flattening a tree before a search.'),
  N(12, 'Walks the first tree into a.', 'Every value of tree one must be available.', 'One call from root1; the helper appends to a.', 'Walking both trees in one helper call would mix the lists.', 'Collecting a tree\'s values.'),
  N(13, 'Walks the second tree into b.', 'Every value of tree two must be available.', 'One call from root2; the helper appends to b.', 'The same helper serves both trees.', 'Collecting a tree\'s values.'),
];

const bruteApproach = {
  name: 'Collect both trees, try every pair',
  idea: 'Copy the values of each tree into a list, in any order, then test every value of the first list against every value of the second. It ignores the BST order completely, so m values against n values cost m × n checks.',
  watch: ['node.id', 'node.val', 'out', 'a', 'b', 'i', 'j'],
  listing: `function solve({ root1, root2, target }) {
  function collect(node, out) {
    if (node === null) {
      return;
    }
    out.push(node.val);
    collect(node.left, out);
    collect(node.right, out);
  }
  const a = [];
  const b = [];
  collect(root1, a);
  collect(root2, b);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      if (a[i] + b[j] === target) {
        return true;
      }
    }
  }
  return false;
}`,
  notes: [
    header,
    N(2, 'Declares collect, which appends every value under node to out.', 'Both trees need their values in a list.', 'A preorder recursion: the node, then its left side, then its right side.', 'Any traversal order works here because every pair is tried.', 'Copying a tree into an array.'),
    N(3, 'Checks for a missing node.', 'An empty spot has no value to add.', 'A strict comparison with null.', 'Checking children before each call would repeat the test.', 'The base case of a tree recursion.'),
    N(4, 'Ends this call for a missing node.', 'There is nothing below an empty spot.', 'A bare return with no value.', 'Returning a list from each call would need joining lists.', 'Ending a recursive branch.'),
    N(6, 'Adds this node\'s value to the list.', 'Every value is a possible half of the pair.', 'push appends to out, which is a or b.', 'Adding after the children would also be fine here.', 'Preorder traversal.'),
    N(7, 'Collects the left subtree.', 'Its values must be listed too.', 'A recursive call with the same list.', 'An explicit stack would avoid recursion.', 'Depth-first traversal.'),
    N(8, 'Collects the right subtree.', 'Its values must be listed too.', 'A recursive call with the same list.', 'The order of the two calls does not matter for all pairs.', 'Depth-first traversal.'),
    ...listNotes,
    N(14, 'Picks each value of the first list, by index i.', 'Every value of tree one may be in the pair.', 'i runs over every index of a.', 'Sorting first would let a smarter scan skip pairs.', 'The outer loop of an all-pairs search.'),
    N(15, 'Picks each value of the second list, by index j.', 'It is paired with a[i].', 'j runs over every index of b.', 'A lookup set for b would replace this loop.', 'The inner loop of an all-pairs search.'),
    N(16, 'Checks whether this pair adds up to target.', 'That is exactly what the question asks.', 'One addition and one comparison.', 'Testing target - a[i] against b[j] is the same test.', 'Testing a candidate pair.'),
    N(17, 'Reports that a pair exists.', 'One pair is enough; the search can stop.', 'return true leaves both loops at once.', 'Collecting all pairs would answer a different question.', 'Early exit from a search.'),
    N(21, 'Reports that no pair exists.', 'Every pair has been tried without a match.', 'return false after both loops end.', 'Returning -1 would not fit a yes/no question.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(m·n)', space: 'O(m + n)', reason: 'Every one of the m values is tried with every one of the n values; the two lists and the recursion hold up to m + n entries.' },
};

export const twoSumBsts = problem<In, boolean>({
  id: 'two-sum-bsts',
  title: 'Two Sum BSTs',
  source: restCredit(696, 'Two Sum BSTs', [tufPage('two-sum-bsts', 'Two Sum BSTs'), doocs(1214, 'Two Sum BSTs'), leetcode('two-sum-bsts', 1214, 'Two Sum BSTs')]),
  family: 'tree',
  catalogueIds: ['t0696'],
  fields: [
    { name: 'tree1', label: 'First BST, level by level', hint: `Values row by row, null for a missing child: 6, 2, 9. A BST with distinct values -99 to 99, 1 to ${S(MAX_NODES)} nodes.` },
    { name: 'tree2', label: 'Second BST, level by level', hint: `Same rules as the first tree: a BST with distinct values -99 to 99, 1 to ${S(MAX_NODES)} nodes.` },
    { name: 'target', label: 'Target', hint: 'A whole number from -200 to 200: the sum to look for.' },
  ],
  limits: `Each tree 1–${S(MAX_NODES)} nodes with distinct values -99 to 99 forming a BST; target -200 to 200. (The original allows 5,000 nodes per tree and values up to ±10^9; nine keep every pair visible.)`,
  parse(raw): Parsed<In> {
    const t1 = parseTree(raw, { min: 1, max: MAX_NODES }, 'tree1');
    if (!t1.ok) return t1;
    const one = build(t1.input, 0);
    if (!isBst(one.shape, 0)) return err('tree1', 'The first tree is not a BST with distinct values: an inorder walk must give strictly increasing values.');
    const t2 = parseTree(raw, { min: 1, max: MAX_NODES }, 'tree2');
    if (!t2.ok) return t2;
    const two = build(t2.input, SECOND);
    if (!isBst(two.shape, SECOND)) return err('tree2', 'The second tree is not a BST with distinct values: an inorder walk must give strictly increasing values.');
    const target = intValue(raw['target'], 'target', -200, 200);
    if (!target.ok) return target;
    return { ok: true, input: { root1: one.root, root2: two.root, target: target.input, shape1: one.shape, shape2: two.shape } };
  },
  oracle({ shape1, shape2, target }) {
    const seen = new Set(shape2.map((s) => s.value));
    return shape1.some((s) => seen.has(target - s.value));
  },
  format: (o) => S(o),
  pic: picture,
  brute: bruteApproach,
  optimal: {
    name: 'Inorder both trees, then two pointers',
    idea: 'An inorder walk of a BST lists its values in increasing order. With both sorted lists in hand, start i at the smallest value of the first list and j at the largest of the second. A sum that is too small can only grow by moving i right; a sum that is too big can only shrink by moving j left. Each step rules out one value, so the scan is m + n steps.',
    watch: ['node.id', 'node.val', 'out', 'a', 'b', 'i', 'j', 'sum'],
    listing: `function solve({ root1, root2, target }) {
  function inorder(node, out) {
    if (node === null) {
      return;
    }
    inorder(node.left, out);
    out.push(node.val);
    inorder(node.right, out);
  }
  const a = [];
  const b = [];
  inorder(root1, a);
  inorder(root2, b);
  let i = 0;
  let j = b.length - 1;
  while (i < a.length && j >= 0) {
    const sum = a[i] + b[j];
    if (sum === target) {
      return true;
    }
    if (sum < target) {
      i++;
    } else {
      j--;
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Declares inorder, which appends the values under node to out in increasing order.', 'In a BST, left subtree < node < right subtree, so this order is sorted.', 'Recurse left, record the node, recurse right.', 'Collecting in any order and sorting costs an extra O(n log n).', 'Reading a BST in sorted order.'),
      N(3, 'Checks for a missing node.', 'An empty spot has no value to add.', 'A strict comparison with null.', 'Checking children before each call would repeat the test.', 'The base case of a tree recursion.'),
      N(4, 'Ends this call for a missing node.', 'There is nothing below an empty spot.', 'A bare return with no value.', 'Returning a list from each call would need joining lists.', 'Ending a recursive branch.'),
      N(6, 'Lists the left subtree first.', 'All of its values are smaller than node.', 'A recursive call with the same list.', 'Visiting the node first would break the sorted order.', 'Inorder traversal.'),
      N(7, 'Adds this node\'s value after everything smaller.', 'This keeps the list sorted.', 'push appends to out, which is a or b.', 'Inserting into a sorted spot would cost more per value.', 'Inorder traversal.'),
      N(8, 'Lists the right subtree last.', 'All of its values are larger than node.', 'A recursive call with the same list.', 'An explicit stack (an iterator) would avoid storing the whole list.', 'Inorder traversal.'),
      ...listNotes,
      N(14, 'Puts i on the smallest value of a.', 'i is the first tree\'s half of the pair being tried.', 'Index 0 of the sorted list.', 'Starting both pointers small would give no rule for moving them.', 'Opening a two-pointer scan.'),
      N(15, 'Puts j on the largest value of b.', 'Smallest plus largest lets each comparison rule out one value.', 'The last index of the sorted list b.', 'Binary searching b for each a[i] works too, at O(m log n).', 'Opening a two-pointer scan.'),
      N(16, 'Keeps going while both pointers are inside their lists.', 'Once one list runs out, no untested pair remains.', 'Each pass moves one pointer, so at most m + n passes.', 'Looping over i with an inner search costs more.', 'The loop of a two-pointer scan.'),
      N(17, 'Adds the values under the two pointers.', 'This pair is the current candidate.', 'a[i] + b[j] from the sorted lists.', 'Nothing simpler scores the pair.', 'Scoring the current pair.'),
      N(18, 'Checks whether the pair hits target.', 'That answers the question at once.', 'One equality comparison of two numbers.', 'Checking the inequalities first would delay the exit.', 'Testing a candidate pair.'),
      N(19, 'Reports that a pair exists.', 'One pair is enough.', 'return true ends the scan.', 'Counting all pairs would answer a different question.', 'Early exit from a search.'),
      N(21, 'Checks whether the sum is too small.', 'The answer decides which pointer moves.', 'A single comparison with target.', 'Comparing the other way round needs the branches swapped.', 'The branch of a two-pointer scan.'),
      N(22, 'Moves i to a larger value of a.', 'a[i] with the largest b still left was too small, so a[i] fits no remaining partner.', 'i grows by one position.', 'Moving j would only make the sum smaller.', 'Advancing the left pointer.'),
      N(24, 'Moves j to a smaller value of b.', 'b[j] with the smallest a still left was too big, so b[j] fits no remaining partner.', 'j shrinks by one.', 'Moving i would only make the sum bigger.', 'Advancing the right pointer.'),
      N(27, 'Reports that no pair exists.', 'One list ran out, and every value dropped was proven useless.', 'return false after the loop ends.', 'Returning -1 would not fit a yes/no question.', 'The end of a two-pointer scan.'),
    ],
    complexity: { time: 'O(m + n)', space: 'O(m + n)', reason: 'Each tree is walked once, and every pass of the scan moves one pointer, at most m + n passes; the two sorted lists hold m + n values.' },
  },
  teaching: {
    statement: 'You are given two binary search trees and a number target. Decide whether you can take one value from the first tree and one value from the second tree so that the two add up to exactly target.',
    inputFormat: 'tree1, tree2: each BST level by level, null for a missing child, distinct values -99 to 99, at least one node. target: a whole number -200 to 200.',
    outputFormat: 'true when such a pair of values exists, otherwise false.',
    intuition: 'Both trees can be read in sorted order. With two sorted lists, put a pointer at the small end of one and the big end of the other: a sum below target means the small value is useless, a sum above means the big value is useless. Every step throws one value away.',
    bruteForce: 'List both trees and try all m × n pairs: O(m·n) time.',
    optimal: 'Inorder each tree into a sorted list, then a two-pointer scan from opposite ends: O(m + n) time and O(m + n) memory.',
    edgeCases: [
      'Negative values and a negative target work the same way.',
      'Each tree can be a single node: one pair to test.',
      'A skewed tree (a chain) is still listed in sorted order by the inorder walk.',
      'With values up to ±10^9 in the original, a sum can pass the 32-bit range in languages with fixed-size ints.',
    ],
    mistakes: [
      'Starting both pointers at the small end, so there is no safe rule for which to move.',
      'Taking both values from the same tree.',
      'Forgetting that one list may run out first, and reading past its end.',
    ],
    hints: [
      'In what order does an inorder walk list a BST\'s values?',
      'With the smallest of one list and the largest of the other, what does a too-small sum tell you about the small value?',
    ],
    interview: 'Clarify that one value must come from each tree. Present inorder + two pointers in O(m + n); mention the hash-set version (walk tree two into a set, look up target - x for each x of tree one) and the O(h) memory variant that uses two BST iterators, one forward and one backward.',
  },
  examples: [
    { name: 'A pair exists', raw: { tree1: '6, 2, 9', tree2: '14, 8, 20, 3', target: '17' }, why: '9 from the first tree plus 8 from the second makes 17; the scan moves both pointers before finding it.' },
    { name: 'Negative values, no pair', raw: { tree1: '-5, -8, 4', tree2: '10, 7', target: '30' }, why: 'The largest possible sum is 4 + 10 = 14, so the first list runs out: false.' },
    { name: 'Every sum too big', raw: { tree1: '50', tree2: '60, 40', target: '10' }, why: 'Every pair is above 10, so j walks off the second list: false.' },
    { name: 'Single nodes', raw: { tree1: '3', tree2: '4', target: '7' }, why: 'The smallest trees: the only pair, 3 + 4, is the answer.' },
  ],
  generate(rand) {
    const hi = rand() < 0.4 ? 15 : 99;
    const tree1 = randomBst(rand, 1, MAX_NODES, -hi, hi);
    const tree2 = randomBst(rand, 1, MAX_NODES, -hi, hi);
    const v1 = tree1.split(', ').filter((x) => x !== 'null').map(Number);
    const v2 = tree2.split(', ').filter((x) => x !== 'null').map(Number);
    const target = rand() < 0.5 ? (v1[randInt(rand, 0, v1.length - 1)] ?? 0) + (v2[randInt(rand, 0, v2.length - 1)] ?? 0) : randInt(rand, -2 * hi, 2 * hi);
    return { tree1, tree2, target: S(target) };
  },
});
