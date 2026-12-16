import type { Parsed, Viz } from '../../../types.js';
import { writeLevelTree, type TreeNode } from '../../../inputs.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  readonly target: number;
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;
const TARGET = /^-?\d{1,3}(\.\d{1,2})?$/;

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

/** Values in left-root-right order, read from the shape. */
function inorderValues(shape: ReadonlyArray<Shape>): number[] {
  const out: number[] = [];
  const walk = (id: number | null): void => {
    if (id === null) return;
    const s = shape[id];
    if (s === undefined) return;
    walk(s.left);
    out.push(s.value);
    walk(s.right);
  };
  walk(shape.length > 0 ? 0 : null);
  return out;
}

/** A random search tree: distinct values inserted one by one. */
function randomBst(rand: () => number, n: number, lo: number, hi: number): string {
  const vals = new Set<number>();
  while (vals.size < n) vals.add(randInt(rand, lo, hi));
  let root: TreeNode | null = null;
  for (const v of vals) {
    const fresh: TreeNode = { val: v, left: null, right: null };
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
  'returns the tree value nearest to target, the smaller one on a tie',
  'root (the top node of a search tree) and target (a number that may have a fractional part)',
  'A plain function; the only state is the best value so far and where the walk is.',
  'Snapping a measured reading to the nearest stored setting, such as the nearest price tier.',
);

export const closestBinarySearchTreeValue = problem<In, number>({
  id: 'closest-binary-search-tree-value',
  title: 'Closest Binary Search Tree Value',
  source: restCredit(315, 'Closest Binary Search Tree Value', [
    tufPage('closest-binary-search-tree-value', 'Closest Binary Search Tree Value'),
    doocs(270, 'Closest Binary Search Tree Value'),
    leetcode('closest-binary-search-tree-value', 270, 'Closest Binary Search Tree Value'),
  ]),
  family: 'tree',
  catalogueIds: ['t0315'],
  fields: [
    {
      name: 'tree',
      label: 'Search tree, level by level',
      hint: `Values row by row, null for a missing child: 30, 12, 47, null, 20. Smaller values go left, larger go right, no repeats. 1–${S(MAX_NODES)} nodes, each from 0 to 99.`,
    },
    { name: 'target', label: 'Target', hint: 'A number from -999 to 999 with up to two decimals, e.g. 18.4 or 25.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values from 0 to 99; target from -999 to 999 with at most two decimals. (The original allows 10⁴ nodes, values up to 10⁹ and any real target.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const { root, shape } = build(t.input);
    if (shape.some((s) => s.value < 0)) return err('tree', 'Values must be from 0 to 99 here.');
    const vals = inorderValues(shape);
    for (let k = 1; k < vals.length; k++) {
      if ((vals[k] ?? 0) <= (vals[k - 1] ?? 0)) return err('tree', 'This is not a search tree: every left value must be smaller and every right value larger, with no repeats.');
    }
    const text = (raw['target'] ?? '').trim();
    if (!TARGET.test(text)) return err('target', text === '' ? 'Enter a target number, e.g. 18.4.' : `"${text}" is not a number with at most two decimals.`);
    return { ok: true, input: { root, target: Number(text), shape } };
  },
  oracle({ shape, target }) {
    const vals = inorderValues(shape);
    let best = vals[0] ?? 0;
    for (const v of vals) {
      const d = Math.abs(v - target);
      const bd = Math.abs(best - target);
      if (d < bd || (d === bd && v < best)) best = v;
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'List every value, then scan',
    idea: 'Read the whole tree in order into a sorted array, then walk the array keeping the value with the smallest distance to the target. The search-tree order is used only to make ties easy (the first of two equally close values is the smaller one); every node is read.',
    watch: ['node.id', 'node.val', 'vals', 'i', 'best'],
    listing: `function solve({ root, target }) {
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
  let best = vals[0];
  let i = 0;
  for (i = 1; i < vals.length; i++) {
    if (Math.abs(vals[i] - target) < Math.abs(best - target)) {
      best = vals[i];
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes vals, the tree values in sorted order.', 'A flat sorted list is easy to scan for the nearest value.', 'An empty array that the in-order walk fills.', 'Comparing during the walk saves the array; the optimal version goes further and skips most nodes.', 'Turning a tree into a list before a simple scan.'),
      N(3, 'Declares inorder, the left-node-right walk.', 'In a search tree that walk visits values from smallest to largest.', 'Recursive: the left subtree, then the node, then the right subtree.', 'Any traversal would find the answer, but in-order keeps vals sorted for the tie rule.', 'Reading a search tree in sorted order.'),
      N(4, 'Checks for a missing child.', 'An empty subtree holds no values.', 'A strict comparison with null.', 'Checking the children before each call adds two tests per node.', 'The base case of tree recursion.'),
      N(5, 'Returns from an empty subtree.', 'There is nothing to record here.', 'A bare return; results go into vals.', 'Returning a list and joining lists would allocate far more.', 'Ending a recursive call early.'),
      N(7, 'Walks the left subtree first.', 'Every value there is smaller than this node.', 'A recursive call on node.left.', 'Visiting the node first would break the sorted order.', 'In-order traversal.'),
      N(8, 'Records this node\'s value.', 'Its smaller values are already in vals, so this is its sorted place.', 'push appends node.val.', 'Storing nodes instead of values is not needed for a value answer.', 'Collecting values in traversal order.'),
      N(9, 'Walks the right subtree.', 'Every value there is larger than this node.', 'A recursive call on node.right.', 'Same choice as for the left call.', 'In-order traversal.'),
      N(11, 'Runs the walk from the root.', 'After it, vals holds every value in increasing order.', 'One call; the tree has at least one node.', 'An explicit stack would avoid recursion with more lines.', 'Starting a recursive traversal.'),
      N(12, 'Starts best at the smallest value.', 'Some value must be the answer, and the first one is a fair start.', 'vals[0] always exists because the tree is not empty.', 'Starting at Infinity needs a special case for the first comparison.', 'Seeding a running minimum with the first element.'),
      N(13, 'Declares i, the position being compared.', 'Declared outside the loop so the panel can show it throughout.', 'The for loop sets it to 1 straight away.', 'for (let i ...) is the usual form.', 'Loop counters shown across passes.'),
      N(14, 'Visits every other value in increasing order.', 'Each one might be closer than the best so far.', 'i runs from 1 to the last index.', 'Stopping once values move away from target would be the binary-search idea.', 'A linear scan for a minimum.'),
      N(15, 'Checks whether this value is strictly closer than best.', 'Only a strictly closer value should replace best.', 'Math.abs gives the distance on the number line; strict < keeps the smaller value on a tie because smaller values come first.', 'Using <= would swap to the larger value on a tie.', 'Comparing by distance to a target.'),
      N(16, 'Makes this value the new best.', 'It is the nearest value seen so far.', 'A plain assignment.', 'Storing the distance too would save recomputing it, at the cost of another variable.', 'Updating a running best.'),
      N(19, 'Returns the nearest value.', 'Every value has been compared.', 'best is a whole number from the tree.', 'Returning the distance would answer a different question.', 'Returning the result of a scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every node is read once by the walk and once by the scan; vals holds all n values and the recursion is h frames deep.' },
  },
  optimal: {
    name: 'One walk down the search path',
    idea: 'Walk from the root like a search for target: go left when target is smaller than the node, right otherwise. The nearest value always lies on this path, because leaving the path only leads to values that are further away on the same side. Compare each node on the way and keep the best, breaking ties toward the smaller value.',
    watch: ['node.id', 'node.val', 'd', 'best'],
    listing: `function solve({ root, target }) {
  let best = root.val;
  let node = root;
  let d = 0;
  while (node !== null) {
    d = Math.abs(node.val - target);
    if (d < Math.abs(best - target) || (d === Math.abs(best - target) && node.val < best)) {
      best = node.val;
    }
    if (target < node.val) {
      node = node.left;
    } else {
      node = node.right;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at the root\'s value.', 'The root is the first value on the path, so it is a fair start.', 'The tree has at least one node, so root.val exists.', 'Starting with Infinity needs care with distances and the tie rule.', 'Seeding a running best with the first candidate.'),
      N(3, 'Puts node on the root.', 'The walk follows one path from the top.', 'node moves down one level per pass.', 'Recursion would do the same with a call per level.', 'Iterative search in a tree.'),
      N(4, 'Declares d, the distance of the current node to target.', 'Naming it keeps the comparison readable and shows it in the panel.', 'Recomputed at every node.', 'Repeating Math.abs inline is shorter but harder to follow.', 'Holding a computed value before comparing it.'),
      N(5, 'Walks down until the path runs out.', 'Below a leaf there is nothing nearer to check.', 'Stops when node becomes null.', 'Stopping early when d is 0 saves a few steps; the answer is the same.', 'Following one root-to-leaf path.'),
      N(6, 'Measures how far this node\'s value is from target.', 'The answer is the value with the smallest such distance.', 'The absolute difference; target may have a fractional part.', 'Squared differences order the same way but read worse.', 'Nearest-value questions.'),
      N(7, 'Checks if this node is closer, or equally close and smaller.', 'The answer must be the smaller value when two are equally near.', 'Compares d with the best value\'s distance, then breaks a tie by value.', 'Ignoring ties would return whichever came first on the path, which may be the larger one.', 'Keeping a best with a tie-breaking rule.'),
      N(8, 'Makes this node\'s value the new best.', 'It is the nearest (or the smaller of two equally near) seen so far.', 'A plain assignment.', 'Keeping the node instead of the value is not needed here.', 'Updating a running best.'),
      N(10, 'Checks whether target lies to the left of this node.', 'Values on the left are smaller, so a smaller target can only get closer there.', 'Compares target with node.val.', 'Using <= changes only which side an exact match goes; the match is already best.', 'Choosing a branch in a search tree.'),
      N(11, 'Moves to the left child.', 'Every value on the right is even further from a smaller target.', 'node becomes node.left, possibly null.', 'Searching both sides would be the brute force.', 'Descending a search tree.'),
      N(13, 'Moves to the right child.', 'Target is at least this value, so the left side is no closer.', 'node becomes node.right, possibly null.', 'Same reasoning as the left move, mirrored.', 'Descending a search tree.'),
      N(16, 'Returns the nearest value on the path.', 'No value off this path can be nearer.', 'best is a value from the tree.', 'Returning the node would need converting to a value anyway.', 'Returning the result of a search.'),
    ],
    complexity: { time: 'O(h)', space: 'O(1)', reason: 'One step per level of the path, so at most the height h (n for a chain, about log n when balanced); only three variables are kept.' },
  },
  teaching: {
    statement: 'You are given a binary search tree (smaller values to the left of each node, larger to the right, no repeats) and a target number that may have a fractional part. Return the value stored in the tree that is nearest to the target. If two values are equally near, return the smaller of the two.',
    inputFormat: 'tree: the values level by level with null for a missing child (a valid search tree, at least one node). target: a number such as 18.4, -3 or 25.',
    outputFormat: 'One whole number: the tree value with the smallest distance to the target, the smaller one on a tie.',
    intuition: 'Searching for the target in a search tree walks one path. Any value off that path sits beyond a node on the path, on the far side from the target, so it is further away than that node. The nearest value is therefore on the search path.',
    bruteForce: 'Collect every value (in sorted order) and scan them all for the smallest distance: O(n) time and O(n) memory.',
    optimal: 'Walk the search path from the root, comparing each node with the best so far and breaking ties toward the smaller value: O(h) time, O(1) memory.',
    edgeCases: [
      'A single-node tree: that value is the answer whatever the target.',
      'A target exactly halfway between two values, such as 47.5 between 40 and 55: the smaller one wins.',
      'A target below the smallest or above the largest value: the answer is that end value.',
      'A skewed tree (a chain) makes the path as long as the tree.',
    ],
    mistakes: [
      'Returning the last node visited instead of the best one seen on the way.',
      'Forgetting the tie rule, so 47.5 returns 55 instead of 40.',
      'Rounding the target to a whole number first, which changes which value is nearer.',
    ],
    hints: [
      'If target is smaller than a node, can anything in that node\'s right subtree be nearer than the node itself?',
      'Keep the best value while you walk down, as if you were searching for target.',
    ],
    interview: 'Ask how ties are broken and whether the tree can be empty. Mention the full scan first, then argue why only the search path matters, which gives O(h). A follow-up asks for the k nearest values: an in-order walk with a sliding window of size k.',
  },
  examples: [
    { name: 'Between two nodes', raw: { tree: '30, 12, 47, 5, 20, null, 60', target: '22.6' }, why: 'The walk passes 30 and 12 before reaching 20, which is the nearest at distance 2.6.' },
    { name: 'Tie keeps the smaller (root)', raw: { tree: '40, 25, 55', target: '47.5' }, why: '40 and 55 are both 7.5 away; 40 is found first and 55 does not replace it.' },
    { name: 'Tie moves to the smaller child', raw: { tree: '16, 9', target: '12.5' }, why: '16 and 9 are both 3.5 away; the tie rule switches best to the smaller 9.' },
    { name: 'Single node, far target', raw: { tree: '7', target: '-120' }, why: 'With one node its value is the answer however far away the target is.' },
    { name: 'Right chain, target above all', raw: { tree: '3, null, 8, null, 14, null, 21', target: '100' }, why: 'A skewed tree: the path runs the whole chain and ends at the largest value.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const tree = randomBst(rand, n, 0, rand() < 0.4 ? 20 : 99);
    const whole = randInt(rand, -10, 110);
    const kind = randInt(rand, 0, 3);
    const target = kind === 0 ? S(whole) : kind === 1 ? `${S(whole)}.5` : `${S(whole)}.${S(randInt(rand, 0, 9))}${S(randInt(rand, 1, 9))}`;
    return { tree, target };
  },
});
