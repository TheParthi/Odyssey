import { writeLevelTree, type TreeNode } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, err, intValue, nums, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  readonly level: number;
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;
const MAX_LEVEL = 12;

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

/** True when the inorder walk of the shape is strictly increasing. */
function isBst(shape: ReadonlyArray<Shape>): boolean {
  const seq: number[] = [];
  const walk = (id: number | null): void => {
    if (id === null) return;
    const s = shape[id];
    if (s === undefined) return;
    walk(s.left);
    seq.push(s.value);
    walk(s.right);
  };
  walk(shape.length === 0 ? null : 0);
  return seq.every((x, i) => i === 0 || (seq[i - 1] ?? x) < x);
}

/** Ids of the nodes at depth d, left to right. */
function idsAt(shape: ReadonlyArray<Shape>, d: number): number[] {
  let row: number[] = shape.length === 0 ? [] : [0];
  for (let k = 0; k < d && row.length > 0; k++) {
    row = row.flatMap((id) => [shape[id]?.left ?? null, shape[id]?.right ?? null]).filter((x): x is number => x !== null);
  }
  return row;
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

/** The tree; the node being handled is current, and the nodes of the row reached so far wait in the queue row. */
function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const depth = v['depth'];
  const found = nums(v['found']);
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: typeof depth === 'number' && v['found'] === undefined ? idsAt(input.shape, depth) : [],
    output: found.length > 0 ? [found] : [],
  };
}

const header = solveNote(
  'returns the upper median of the values on one level of a BST, or -1 when that level has no nodes',
  'root (the BST\'s top node) and level (0 is the root\'s level)',
  'A plain function; nothing here needs a class.',
  'Summarising one layer of a hierarchy, such as the middle salary at one management level.',
);

const bruteApproach = {
  name: 'Collect the level by depth-first search, then sort',
  idea: 'Walk the whole tree depth first, carrying each node\'s depth, and collect the values whose depth equals level. Sort them and take the element at index ⌊count / 2⌋, which is the upper median. It visits every node, even those far below the level, and pays for a sort.',
  watch: ['node.id', 'node.val', 'depth', 'found'],
  listing: `function solve({ root, level }) {
  const found = [];
  function walk(node, depth) {
    if (node === null) {
      return;
    }
    if (depth === level) {
      found.push(node.val);
    }
    walk(node.left, depth + 1);
    walk(node.right, depth + 1);
  }
  walk(root, 0);
  if (found.length === 0) {
    return -1;
  }
  found.sort((a, b) => a - b);
  return found[Math.floor(found.length / 2)];
}`,
  notes: [
    header,
    N(2, 'Starts the empty list found for the level\'s values.', 'The median is taken over exactly these values.', 'An array filled by the walk below.', 'Counting only would not give the middle value.', 'Collecting a subset before summarising it.'),
    N(3, 'Declares walk, which visits node and everything below it, knowing the depth.', 'A node\'s level is its distance from the root.', 'The depth goes down the recursion as an argument.', 'A breadth-first walk would find the level row by row instead.', 'Depth-first traversal with a depth counter.'),
    N(4, 'Checks for a missing node.', 'An empty spot is on no level.', 'A strict comparison with null.', 'Checking children before each call would repeat the test.', 'The base case of a tree recursion.'),
    N(5, 'Ends this call for a missing node.', 'There is nothing below an empty spot.', 'A bare return with no value.', 'Returning a value would need combining results.', 'Ending a recursive branch.'),
    N(7, 'Checks whether this node sits on the asked level.', 'Only those values count.', 'Compares the carried depth with level.', 'Stopping the walk at this depth would save work; this version does not.', 'Filtering nodes by depth.'),
    N(8, 'Adds the value to found.', 'It is one of the values on the level.', 'push appends to found.', 'Keeping a running median would need two heaps.', 'Collecting a match.'),
    N(10, 'Walks the left subtree one level deeper.', 'Its nodes are one step further from the root.', 'A recursive call with depth + 1.', 'Using a shared counter would need undoing on the way back.', 'Depth-first traversal.'),
    N(11, 'Walks the right subtree one level deeper.', 'Its nodes are one step further from the root too.', 'A recursive call with depth + 1.', 'The order of the two calls does not matter, since found is sorted.', 'Depth-first traversal.'),
    N(13, 'Starts the walk at the root, on level 0.', 'The root is level 0 by definition.', 'One call fills found.', 'Starting at depth 1 would shift every level by one.', 'Starting a recursion.'),
    N(14, 'Checks whether the level has no nodes.', 'The tree may be shallower than the asked level.', 'An empty found list means no node was there.', 'Reading found[0] of an empty list gives undefined, not -1.', 'Handling a missing answer.'),
    N(15, 'Returns -1 for a level with no nodes.', 'The problem asks for -1 in that case.', 'A fixed answer, no further work.', 'Throwing an error would not match the expected output.', 'A sentinel for "no answer".'),
    N(17, 'Sorts the level\'s values in increasing order.', 'The median is defined on sorted values.', 'sort with a - b orders numbers by value.', 'The default sort compares as text, putting 10 before 9.', 'Sorting before picking a rank.'),
    N(18, 'Returns the value at index ⌊count / 2⌋.', 'For an odd count that is the middle; for an even count it is the larger of the two middles.', 'Math.floor turns the half into an index.', 'Averaging the two middles would answer a different definition.', 'Picking an upper median.'),
  ],
  complexity: { time: 'O(n + k log k)', space: 'O(n)', reason: 'The walk visits all n nodes and the k values on the level are sorted; found and the recursion take up to n memory.' },
};

export const medianOfABinarySearchTreeLevel = problem<In, number>({
  id: 'median-of-a-binary-search-tree-level',
  title: 'Median of a Binary Search Tree Level',
  source: restCredit(804, 'Median of a Binary Search Tree Level', [tufPage('median-of-a-binary-search-tree-level', 'Median of a Binary Search Tree Level')]),
  family: 'tree',
  catalogueIds: ['t0804'],
  fields: [
    { name: 'tree', label: 'BST, level by level', hint: `Values row by row, null for a missing child: 50, 30, 70. A BST with distinct values 1 to 99, 1 to ${S(MAX_NODES)} nodes.` },
    { name: 'level', label: 'Level', hint: `A whole number from 0 to ${S(MAX_LEVEL)}; the root is level 0.` },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values 1 to 99 forming a BST; level 0 to ${S(MAX_LEVEL)}. (The original allows 2 × 10^5 nodes, values up to 10^6 and levels up to 2 × 10^5; nine nodes keep every row visible.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const off = t.input.find((v) => v !== null && v < 1);
    if (off !== undefined && off !== null) return err('tree', `${S(off)} is below 1; every value must be 1 to 99.`);
    const { root, shape } = build(t.input);
    if (!isBst(shape)) return err('tree', 'This tree is not a BST with distinct values: an inorder walk must give strictly increasing values.');
    const level = intValue(raw['level'], 'level', 0, MAX_LEVEL);
    if (!level.ok) return level;
    return { ok: true, input: { root, level: level.input, shape } };
  },
  oracle({ shape, level }) {
    const depth = new Map<number, number>([[0, 0]]);
    const vals: number[] = [];
    for (const s of shape) {
      const d = depth.get(s.id) ?? 0;
      if (s.left !== null) depth.set(s.left, d + 1);
      if (s.right !== null) depth.set(s.right, d + 1);
      if (d === level) vals.push(s.value);
    }
    vals.sort((a, b) => b - a);
    return vals.length === 0 ? -1 : (vals[Math.ceil(vals.length / 2) - 1] ?? -1);
  },
  format: (o) => S(o),
  pic: picture,
  brute: bruteApproach,
  optimal: {
    name: 'Walk down row by row; a BST row is already sorted',
    idea: 'Go down one row at a time, building each row from the children of the one above, and stop as soon as the asked level is reached. In a BST any two nodes on the same row are split by their common ancestor, so the left one is always smaller: the row, read left to right, is already sorted. The median is just the element at index ⌊count / 2⌋, with no sort and no visit below the level.',
    watch: ['depth', 'row.length', 'below.length', 'node.id', 'node.val'],
    listing: `function solve({ root, level }) {
  let row = [root];
  let depth = 0;
  while (depth < level && row.length > 0) {
    const below = [];
    for (const node of row) {
      if (node.left !== null) {
        below.push(node.left);
      }
      if (node.right !== null) {
        below.push(node.right);
      }
    }
    row = below;
    depth++;
  }
  if (row.length === 0) {
    return -1;
  }
  return row[Math.floor(row.length / 2)].val;
}`,
    notes: [
      header,
      N(2, 'Starts row with the root alone.', 'Level 0 holds only the root.', 'An array of nodes, read left to right.', 'A single shared queue would mix rows unless each row\'s size is counted.', 'Starting a row-by-row walk.'),
      N(3, 'Starts depth at 0, the level row belongs to.', 'The walk stops when depth reaches level.', 'A plain counter.', 'Tracking depth per node would need pairs in the row.', 'Counting levels in a breadth-first walk.'),
      N(4, 'Keeps going down while the asked level is deeper and the row is not empty.', 'Below the asked level nothing matters; an empty row means the tree ended.', 'Two tests joined by &&.', 'Walking the whole tree, as the brute force does, wastes the rows below.', 'The loop of a level-by-level walk.'),
      N(5, 'Starts below, the next row down.', 'It is built from the children of the current row.', 'An empty array filled in left-to-right order.', 'Appending to row while reading it would mix two rows.', 'Building the next row of a breadth-first walk.'),
      N(6, 'Takes each node of the current row, left to right, as node.', 'Children must be added in left-to-right order to keep the row sorted.', 'for...of walks the row once.', 'Reading right to left would give a reversed row.', 'Expanding one row of a tree.'),
      N(7, 'Checks for a left child.', 'Only real children belong to the next row.', 'A null test on node.left.', 'Adding null and filtering later costs an extra pass.', 'Guarding a push.'),
      N(8, 'Adds the left child to the next row.', 'It comes before its right sibling, which keeps the row sorted.', 'push at the end of below.', 'Adding the right child first would break the order.', 'Building the next row.'),
      N(10, 'Checks for a right child.', 'Only real children belong to the next row.', 'A null test on node.right.', 'The same guard as for the left child.', 'Guarding a push.'),
      N(11, 'Adds the right child to the next row.', 'It is larger than everything this row has added so far.', 'push at the end of below.', 'Inserting by value would cost a search per child.', 'Building the next row.'),
      N(14, 'Moves down: the new row replaces the old one.', 'Only the newest row is needed.', 'row now points at below.', 'Keeping every row would cost memory for nothing.', 'Advancing a level-by-level walk.'),
      N(15, 'Counts the new row\'s level.', 'depth must match the row it describes.', 'depth grows by one.', 'Computing the level from row sizes is not possible.', 'Counting levels in a breadth-first walk.'),
      N(17, 'Checks whether the asked level has no nodes.', 'The tree may end before the asked level.', 'An empty row means the loop ran out of nodes.', 'Reading row[0] of an empty row would crash on .val.', 'Handling a missing answer.'),
      N(18, 'Returns -1 for a level with no nodes.', 'The problem asks for -1 in that case.', 'A fixed answer, no further work.', 'Throwing an error would not match the expected output.', 'A sentinel for "no answer".'),
      N(20, 'Returns the value at index ⌊count / 2⌋ of the row.', 'The row is already sorted, so this is the upper median.', 'Math.floor turns the half into an index; .val reads the node\'s value.', 'Sorting the row first would be correct but unnecessary in a BST.', 'Picking an upper median from sorted data.'),
    ],
    complexity: { time: 'O(n)', space: 'O(w)', reason: 'Only the nodes above and on the asked level are visited, at most n, with no sort. Two rows are held at a time, at most the tree\'s width w.' },
  },
  teaching: {
    statement: 'You are given a binary search tree with distinct values and a level number; the root is on level 0, its children on level 1, and so on. Take the values of all nodes on that level, put them in increasing order and return the median. When there is an even number of them, return the larger of the two middle values. If the tree has no node on that level, return -1.',
    inputFormat: 'tree: the BST level by level, null for a missing child, distinct values 1 to 99, at least one node. level: a whole number 0 to 12.',
    outputFormat: 'One whole number: the upper median of the level\'s values, or -1 when the level is empty.',
    intuition: 'Two nodes on the same row have a lowest common ancestor; the left one lies in its left subtree and the right one in its right subtree, so left is smaller. A BST row read left to right is sorted already, and the median is simply its middle element.',
    bruteForce: 'Depth-first walk of the whole tree collecting values at the right depth, then sort and pick index ⌊k / 2⌋: O(n + k log k).',
    optimal: 'Breadth-first, row by row, stopping at the asked level; the row is sorted, so pick the middle: O(n) time at worst, O(width) memory, and nothing below the level is visited.',
    edgeCases: [
      'Level 0 → the root\'s value, whatever the tree looks like.',
      'A level deeper than the tree → -1.',
      'An even number of nodes on the level → the larger of the two middle values, not their average.',
      'A skewed tree (a chain) has exactly one node on each level down to its end.',
    ],
    mistakes: [
      'Returning the lower middle (index k/2 - 1) or the average for an even count.',
      'Counting levels from 1, so every answer is one row off.',
      'Sorting the row in a BST, which is correct but wasted work, or not sorting in a plain binary tree, which is wrong.',
      'Reading row[0] when the row is empty instead of returning -1.',
    ],
    hints: [
      'Take two nodes on the same row of a BST. Which one is smaller, and why?',
      'With the row in sorted order already, which index holds the upper median?',
    ],
    interview: 'Confirm that levels start at 0, which middle to return for an even count and what to return for a missing level. Present the breadth-first walk that stops at the level, and justify the "rows are sorted in a BST" fact via the lowest common ancestor.',
  },
  examples: [
    { name: 'Even row: the larger middle', raw: { tree: '50, 30, 70, 20, 40, 60, 80', level: '2' }, why: 'Row 2 is 20, 40, 60, 80; the two middles are 40 and 60, and the larger one, 60, is the answer.' },
    { name: 'Odd row with a gap', raw: { tree: '20, 10, 30, 5, 15, 25', level: '2' }, why: 'Row 2 is 5, 15, 25 (30 has no right child); the middle is 15.' },
    { name: 'Level below the tree', raw: { tree: '8, 4, 12', level: '5' }, why: 'The tree has only two rows, so the walk runs out of nodes and the answer is -1.' },
    { name: 'Single node, level 0', raw: { tree: '1', level: '0' }, why: 'The smallest case: the root alone is level 0, and its value is the median.' },
  ],
  generate(rand) {
    const tree = randomBst(rand, 1, MAX_NODES, 1, rand() < 0.3 ? 15 : 99);
    return { tree, level: S(rand() < 0.8 ? randInt(rand, 0, 4) : randInt(rand, 0, MAX_LEVEL)) };
  },
});
