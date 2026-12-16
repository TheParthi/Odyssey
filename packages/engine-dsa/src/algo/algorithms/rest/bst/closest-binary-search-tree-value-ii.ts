import type { Parsed, Viz } from '../../../types.js';
import { writeLevelTree, type TreeNode } from '../../../inputs.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  readonly root: Node;
  readonly target: number;
  readonly k: number;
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
function sortedValues(shape: ReadonlyArray<Shape>): number[] {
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

/** A random search tree of n distinct values from 0 to hi; sometimes a chain. */
function randomBst(rand: () => number, n: number, hi: number): string {
  const set = new Set<number>();
  while (set.size < n) set.add(randInt(rand, 0, hi));
  const vals = [...set];
  if (rand() < 0.2) vals.sort((a, b) => a - b);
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

/** While the window shrinks: the sorted values with lo and hi. Before that: the tree being read. */
function picture(v: Vars, input: In): Viz {
  const vals = Array.isArray(v['vals']) ? (v['vals'] as number[]) : [];
  if (typeof v['lo'] === 'number' && typeof v['hi'] === 'number') {
    const lo = v['lo'];
    const hi = v['hi'];
    return arrayViz(vals, { marks: { lo, hi }, highlight: [lo, hi], range: [lo, hi] });
  }
  const pick = Array.isArray(v['pick']) ? (v['pick'] as number[]) : null;
  const id = v['node.id'];
  const seen = input.shape.filter((s) => vals.includes(s.value)).map((s) => s.id);
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: 0,
    current: typeof id === 'number' ? id : null,
    visited: seen,
    queue: [],
    output: [pick ?? vals],
  };
}

const header = solveNote(
  'returns the k tree values nearest to target, in increasing order; of two equally near values the smaller is preferred',
  'root (the top node of a search tree), target (a number, possibly with decimals) and k (how many values to return)',
  'A plain function: the tree is only read.',
  'Recommending the k stored options closest to a requested size, price or time.',
);

export const closestBinarySearchTreeValueIi = problem<In, number[]>({
  id: 'closest-binary-search-tree-value-ii',
  title: 'Closest Binary Search Tree Value II',
  source: restCredit(529, 'Closest Binary Search Tree Value II', [
    tufPage('closest-binary-search-tree-value-ii', 'Closest Binary Search Tree Value II'),
    doocs(272, 'Closest Binary Search Tree Value II'),
    leetcode('closest-binary-search-tree-value-ii', 272, 'Closest Binary Search Tree Value II'),
  ]),
  family: 'tree',
  catalogueIds: ['t0529'],
  fields: [
    {
      name: 'tree',
      label: 'Search tree, level by level',
      hint: `Values row by row, null for a missing child: 50, 30, 70, 20. Smaller values go left, larger go right, no repeats. 1–${S(MAX_NODES)} nodes, each from 0 to 99.`,
    },
    { name: 'target', label: 'Target', hint: 'A number from -999 to 999 with up to two decimals, e.g. 44.5 or -3.' },
    { name: 'k', label: 'How many values, k', hint: 'A whole number from 1 up to the number of nodes.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values from 0 to 99; target from -999 to 999 with at most two decimals; 1 ≤ k ≤ number of nodes. (The original allows 10⁴ nodes, values up to 10⁹ and targets from -10⁹ to 10⁹.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const { root, shape } = build(t.input);
    if (root === null) return err('tree', 'The tree needs at least one node.');
    if (shape.some((s) => s.value < 0)) return err('tree', 'Values must be from 0 to 99 here.');
    const vals = sortedValues(shape);
    for (let j = 1; j < vals.length; j++) {
      if ((vals[j] ?? 0) <= (vals[j - 1] ?? 0)) return err('tree', 'This is not a search tree: every left value must be smaller and every right value larger, with no repeats.');
    }
    const text = (raw['target'] ?? '').trim();
    if (!TARGET.test(text)) return err('target', text === '' ? 'Enter a target number, e.g. 44.5.' : `"${text}" is not a number from -999 to 999 with at most two decimals.`);
    const k = intValue(raw['k'], 'k', 1, shape.length);
    if (!k.ok) return k;
    return { ok: true, input: { root, target: Number(text), k: k.input, shape } };
  },
  oracle({ shape, target, k }) {
    const vals = shape.map((s) => s.value);
    const nearer = (a: number, b: number): boolean => Math.abs(a - target) < Math.abs(b - target) || (Math.abs(a - target) === Math.abs(b - target) && a < b);
    const kept = vals.filter((v) => vals.filter((w) => nearer(w, v)).length < k);
    return kept.sort((a, b) => a - b);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Collect every value and sort by distance',
    idea: 'Read every value of the tree into a list, ignoring the search-tree order. Sort the list by distance to the target (smaller value first on a tie), keep the first k, and sort those k back into increasing order. Sorting all n values costs O(n log n).',
    watch: ['node.id', 'node.val', 'vals', 'pick'],
    listing: `function solve({ root, target, k }) {
  const vals = [];
  const stack = [root];
  let node = null;
  while (stack.length > 0) {
    node = stack.pop();
    vals.push(node.val);
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  vals.sort((a, b) => Math.abs(a - target) - Math.abs(b - target) || a - b);
  const pick = vals.slice(0, k);
  pick.sort((a, b) => a - b);
  return pick;
}`,
    notes: [
      header,
      N(2, 'Starts vals, the list of every value in the tree.', 'All candidates must be in one place before they can be ranked.', 'An empty array filled during the walk below.', 'Ranking while walking would need a heap, which is another approach.', 'Flattening a tree into a list.'),
      N(3, 'Puts the root on a stack of nodes still to read.', 'Every node is a candidate, so every node must be read.', 'An array used with push and pop is a stack.', 'Recursion would read them just as well.', 'Iterative traversal of a tree.'),
      N(4, 'Declares node, the node being read.', 'Declaring it outside the loop keeps it visible in the panel.', 'Starts as null and is set by each pop.', 'A const inside the loop would hide it between passes.', 'Holding the current item of a traversal.'),
      N(5, 'Keeps going while nodes are waiting on the stack.', 'An empty stack means every value is in the list.', 'Reads only the stack length.', 'A queue would read level by level with the same result.', 'The main loop of an iterative traversal.'),
      N(6, 'Takes the next node off the stack.', 'Each node is popped exactly once.', 'pop removes the most recently pushed node.', 'shift would read them level by level instead.', 'Popping the next item of a traversal.'),
      N(7, 'Adds the node\'s value to the list.', 'It is one candidate for the answer.', 'push appends node.val.', 'Storing the node itself would make the list hold objects.', 'Collecting values for ranking.'),
      N(8, 'Checks for a left child to read later.', 'Its subtree has candidates too.', 'Compares node.left with null.', 'Pushing null and skipping it after the pop also works.', 'Guarding a child before visiting it.'),
      N(9, 'Pushes the left child.', 'It will be popped and read in a later pass.', 'push adds it to the top of the stack.', 'Recursing into it would need a helper function.', 'Expanding a node in an iterative traversal.'),
      N(11, 'Checks for a right child to read later.', 'The right subtree holds the larger candidates.', 'Compares node.right with null.', 'The same guard as for the left child.', 'Guarding a child before visiting it.'),
      N(12, 'Pushes the right child.', 'It will be popped and read in a later pass.', 'push adds it to the top of the stack.', 'The order of the two pushes only changes the reading order.', 'Expanding a node in an iterative traversal.'),
      N(15, 'Sorts the values nearest first, the smaller one first on a tie.', 'After this, the first k entries are exactly the answer set.', 'The comparator subtracts the two distances; when they are equal (0) the || falls through to a - b.', 'Without the tie rule, two equally near values could come out in either order.', 'Ranking candidates by a score with a tie-breaker.'),
      N(16, 'Keeps the first k values.', 'They are the k nearest under the tie rule.', 'slice(0, k) copies the first k entries.', 'splice would cut the original list, which is not needed afterwards anyway.', 'Taking the top k after a ranking sort.'),
      N(17, 'Sorts the chosen values into increasing order.', 'The answer is given in increasing order so it is the same every time.', 'A numeric comparator a - b.', 'The default sort would order numbers as text (10 before 9).', 'Putting a result into a fixed order.'),
      N(18, 'Returns the k nearest values in increasing order.', 'Every value was ranked, so the choice is complete.', 'pick holds plain numbers.', 'Returning them by distance would also be valid if the caller accepted any order.', 'Handing back a selection.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Reading the tree is O(n); sorting all n values by distance is O(n log n). The list and the stack hold up to n entries.' },
  },
  optimal: {
    name: 'In-order list, then shrink a window from both ends',
    idea: 'An in-order walk of a search tree gives the values sorted. The k nearest values of a sorted list sit next to each other, so start with the whole list as a window and, while it is longer than k, drop whichever end is farther from the target (the larger end on a tie). Each step drops one value: O(n) in all.',
    watch: ['node.id', 'node.val', 'vals', 'lo', 'hi'],
    listing: `function solve({ root, target, k }) {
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
  let lo = 0;
  let hi = vals.length - 1;
  while (hi - lo + 1 > k) {
    if (Math.abs(vals[lo] - target) > Math.abs(vals[hi] - target)) {
      lo++;
    } else {
      hi--;
    }
  }
  return vals.slice(lo, hi + 1);
}`,
    notes: [
      header,
      N(2, 'Starts vals, which will hold the values in increasing order.', 'The window trick needs the values sorted.', 'An empty array that the in-order walk fills.', 'Sorting an unordered copy would cost O(n log n) and ignore the tree\'s order.', 'Turning a search tree into a sorted list.'),
      N(3, 'Declares inorder(node): visits left subtree, node, right subtree.', 'In a search tree that order is exactly increasing order.', 'Recursion on the left child, then the node, then the right child.', 'An explicit stack can do the same walk without recursion.', 'In-order traversal of a search tree.'),
      N(4, 'Checks for an empty spot below a leaf.', 'An empty subtree adds no values.', 'Compares node with null.', 'Checking both children before each call needs two tests.', 'The base case of a tree recursion.'),
      N(5, 'Returns at once from an empty spot.', 'Nothing to add here.', 'A bare return goes back to the parent call.', 'Returning a list would mean joining lists at every node.', 'Stopping a recursion at a missing child.'),
      N(7, 'Walks the left subtree first.', 'Every value there is smaller and must come earlier in the list.', 'A recursive call on node.left.', 'Walking right first would give decreasing order.', 'Visiting the smaller half of a search tree first.'),
      N(8, 'Appends this node\'s value.', 'All smaller values are already in the list.', 'push keeps the list sorted because of the visiting order.', 'Inserting into a sorted spot would cost more per value.', 'Emitting a node in in-order position.'),
      N(9, 'Walks the right subtree last.', 'Its values are larger and belong after this node.', 'A recursive call on node.right.', 'Skipping it would lose every larger value.', 'Visiting the larger half of a search tree last.'),
      N(11, 'Runs the in-order walk from the root.', 'After this call vals holds every value, smallest first.', 'The call fills vals and returns nothing.', 'A two-stack walk could stop early after about k + h nodes; this version reads all n.', 'Running a traversal for its effect.'),
      N(12, 'Puts lo on the smallest value.', 'The window starts as the whole sorted list.', 'Index 0 of vals.', 'Binary searching the closest value and growing outward also works.', 'Opening a window from both ends.'),
      N(13, 'Puts hi on the largest value.', 'The window starts as the whole sorted list.', 'The last index of vals.', 'Starting narrow and growing outward needs a search for the start.', 'Opening a window from both ends.'),
      N(14, 'Keeps going while the window holds more than k values.', 'The window must end with exactly k values.', 'hi - lo + 1 is the window\'s length.', 'Counting dropped values instead would give the same number of passes.', 'Shrinking a window to a fixed size.'),
      N(15, 'Checks whether the left end is strictly farther from the target than the right end.', 'The farther end can never beat the values inside the window, so it is dropped.', 'Compares the two distances; on a tie the condition is false.', 'Using >= would drop the smaller value on a tie, breaking the tie rule.', 'Deciding which end of a sorted window to cut.'),
      N(16, 'Drops the left end.', 'It was farther than the right end, so it is not among the k nearest.', 'lo grows by one.', 'Removing it from the array would cost a shift of every value.', 'Moving the left edge of a window.'),
      N(18, 'Drops the right end.', 'It was at least as far as the left end; on a tie the larger value goes.', 'hi shrinks by one.', 'Dropping the left end on a tie would keep the larger value.', 'Moving the right edge of a window.'),
      N(21, 'Returns the window\'s k values.', 'They are the k nearest, already in increasing order.', 'slice(lo, hi + 1) copies the window; slice stops before its second index.', 'slice(lo, hi) would lose the last value.', 'Handing back a window of a sorted list.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The in-order walk reads n values once, and each pass of the window loop drops one value, at most n - k passes. The sorted list holds n values and the call stack is as deep as the tree.' },
  },
  teaching: {
    statement: 'You get a binary search tree with distinct whole-number values, a target number (it may have decimals) and a count k. Return the k values in the tree that lie nearest to the target. When two values are equally near, prefer the smaller one. Odyssey returns the chosen values in increasing order.',
    inputFormat: 'tree: the node values level by level, null for a missing child. target: a number with up to two decimals. k: a whole number from 1 to the number of nodes.',
    outputFormat: 'A list of k numbers in increasing order, written like [30, 40, 50].',
    intuition: 'Sorted, the k nearest values to any target form one unbroken stretch: if a value is among the nearest, so is everything between it and the target. A search tree gives the sorted order through an in-order walk, and then the two ends of the list compete: the farther end can always be thrown away.',
    bruteForce: 'Collect every value, sort all of them by distance to the target (smaller first on a tie), take the first k and sort them: O(n log n) time, O(n) memory.',
    optimal: 'In-order walk to a sorted list, then shrink a window from both ends, dropping the farther end until k values remain: O(n) time, O(n) memory. With two stacks (predecessors and successors) the walk can stop after O(h + k) nodes.',
    edgeCases: [
      'k equals the number of nodes: every value is returned.',
      'The target is below every value (even negative): the k smallest values win.',
      'A node value of 0 is a normal candidate.',
      'Two values equally near the target: the smaller one is kept.',
      'A single-node tree with k = 1, and skewed chains as deep as they are long.',
    ],
    mistakes: [
      'Dropping the smaller end on a tie, which keeps the larger of two equally near values.',
      'Taking only the nearest value and then its immediate neighbours in the tree, which are not always the next nearest.',
      'Using integer distances when the target has a fractional part.',
    ],
    hints: [
      'If the values were sorted, where would the k nearest values sit relative to each other?',
      'Of the smallest and largest values left, which one can certainly not be in the answer?',
    ],
    interview: 'Clarify the order of the output and how ties are broken. Give the in-order plus shrinking-window solution, then mention the follow-up: with predecessor and successor stacks the answer needs only O(h + k) work, which matters when the tree is large and balanced.',
  },
  examples: [
    { name: 'Both ends shrink', raw: { tree: '50, 30, 70, 20, 40, 60, 80', target: '44.5', k: '3' }, why: 'The window drops 80, 70, then 20, then 60: the answer is [30, 40, 50].' },
    { name: 'Tie goes to the smaller value', raw: { tree: '10, 5, 15', target: '10', k: '2' }, why: '5 and 15 are both 5 away from 10; the smaller, 5, is kept: [5, 10].' },
    { name: 'Single zero, negative target', raw: { tree: '0', target: '-3.25', k: '1' }, why: 'The smallest tree, a value of 0 and a target below zero: the only value is the answer.' },
    { name: 'k is every node', raw: { tree: '1, null, 4, null, 9, null, 16', target: '100', k: '4' }, why: 'A right-leaning chain where k = n: nothing is dropped.' },
    { name: 'Target below everything', raw: { tree: '25, 18, 33, 11', target: '5', k: '2' }, why: 'Only the large end is ever dropped, leaving the two smallest values.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const hi = rand() < 0.5 ? 20 : 99;
    const tree = randomBst(rand, n, hi);
    const r = rand();
    const target = r < 0.4 ? S(randInt(rand, -5, hi + 5)) : r < 0.7 ? `${S(randInt(rand, 0, hi))}.5` : (randInt(rand, -999, 999) + randInt(rand, 0, 99) / 100).toFixed(2);
    return { tree, target, k: S(randInt(rand, 1, n)) };
  },
});
