import type { Parsed, Viz } from '../../../types.js';
import { err, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { parseTree, rootOf } from '../../tree/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
  readonly level: number;
}

interface In {
  readonly root: TreeNode;
  /** The tree in level order, for the picture (values are distinct, so a value names a node). */
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;

function shapeOf(root: TreeNode): Shape[] {
  const order: Array<{ n: TreeNode; level: number }> = [];
  const q: Array<{ n: TreeNode; level: number }> = [{ n: root, level: 0 }];
  while (q.length > 0) {
    const e = q.shift();
    if (e === undefined) break;
    order.push(e);
    if (e.n.left !== null) q.push({ n: e.n.left, level: e.level + 1 });
    if (e.n.right !== null) q.push({ n: e.n.right, level: e.level + 1 });
  }
  const ids = new Map(order.map((e, k) => [e.n, k] as const));
  return order.map((e, k) => ({
    id: k,
    value: e.n.val,
    left: e.n.left === null ? null : (ids.get(e.n.left) ?? null),
    right: e.n.right === null ? null : (ids.get(e.n.right) ?? null),
    level: e.level,
  }));
}

/** The tree with the current node lit; the output rows are the levels finished so far (level `done` included). */
function picture(input: In, current: unknown, done: number): Viz {
  const id = typeof current === 'number' ? (input.shape.find((s) => s.value === current)?.id ?? null) : null;
  const rows: number[][] = [];
  for (const s of input.shape) {
    if (s.level >= done) continue;
    const row = rows[s.level] ?? [];
    row.push(s.value);
    rows[s.level] = row;
  }
  const visited = input.shape.filter((s) => s.level < done).map((s) => s.id);
  return { kind: 'tree', nodes: input.shape.map((s) => ({ id: s.id, value: s.value, left: s.left, right: s.right })), root: 0, current: id, visited, queue: [], output: rows };
}

/** A random tree with distinct values from 1 to 99, as text. */
function randomTree(rand: () => number, n: number): string {
  const hi = rand() < 0.5 ? 20 : 99;
  const pool: number[] = [];
  for (let x = 1; x <= hi; x++) pool.push(x);
  const take = (): number => pool.splice(randInt(rand, 0, pool.length - 1), 1)[0] ?? 1;
  const root: TreeNode = { val: take(), left: null, right: null };
  const all: TreeNode[] = [root];
  const chain = rand() < 0.2;
  for (let k = 1; k < n; k++) {
    const node: TreeNode = { val: take(), left: null, right: null };
    const open = chain ? [all[all.length - 1] ?? root] : all.filter((t) => t.left === null || t.right === null);
    const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
    if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
    else parent.right = node;
    all.push(node);
  }
  return writeLevelTree(root);
}

const header = solveNote(
  'returns the number of the level (the root is level 1) whose values add up to the least, the smallest such number on a tie',
  'root (the root node of a tree with at least one node)',
  'A plain function is enough: the tree is only read.',
  'Finding the lightest layer of any hierarchy, such as the least-loaded tier of an organisation chart.',
);

export const findTheLevelOfTreeWithMinimumSum = problem<In, number>({
  id: 'find-the-level-of-tree-with-minimum-sum',
  title: 'Find the Level of Tree with Minimum Sum',
  source: restCredit(755, 'Find the Level of Tree with Minimum Sum', [
    tufPage('find-the-level-of-tree-with-minimum-sum', 'Find the Level of Tree with Minimum Sum'),
    doocs(3157, 'Find the Level of Tree with Minimum Sum'),
    leetcode('find-the-level-of-tree-with-minimum-sum', 3157, 'Find the Level of Tree with Minimum Sum'),
  ]),
  family: 'tree',
  catalogueIds: ['t0755'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null (or #) for a missing child: 20, 3, 9, 1, 15. 1 to ${S(MAX_NODES)} nodes with different values from 1 to 99.` },
  ],
  limits: `1–${S(MAX_NODES)} nodes with different values from 1 to 99. (The original allows up to 10⁵ nodes with values up to 10⁹ and repeats; distinct values let the picture name each node.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const seen = new Set<number>();
    for (const v of t.input) {
      if (v === null) continue;
      if (v < 1) return err('tree', `${S(v)} is below 1; every value must be from 1 to 99.`);
      if (seen.has(v)) return err('tree', `${S(v)} appears twice; every node needs its own value here.`);
      seen.add(v);
    }
    const root = rootOf(t.input);
    if (root === null) return err('tree', 'The tree needs at least one node.');
    return { ok: true, input: { root, shape: shapeOf(root) } };
  },
  oracle({ root }) {
    const sums: number[] = [];
    const visit = (n: TreeNode | null, depth: number): void => {
      if (n === null) return;
      sums[depth] = (sums[depth] ?? 0) + n.val;
      visit(n.left, depth + 1);
      visit(n.right, depth + 1);
    };
    visit(root, 0);
    let best = 0;
    sums.forEach((s, i) => {
      if (s < (sums[best] ?? Infinity)) best = i;
    });
    return best + 1;
  },
  format: (o) => S(o),
  pic: (v, input) => picture(input, v['node.val'], typeof v['level'] === 'number' ? v['level'] - 1 : 0),
  brute: {
    name: 'Add up one level at a time from the root',
    idea: 'For level 1, 2, 3 and so on, walk down from the root to that depth and add up the values found there. Since every value is at least 1, a sum of 0 means the level is empty and the tree is over. Every level starts a new walk from the root, so the top of the tree is walked again and again: O(n · h).',
    watch: ['node.val', 'depth', 'd', 's', 'best', 'bestSum'],
    pic: (v, input) => picture(input, v['node.val'], typeof v['d'] === 'number' ? v['d'] - 1 : 0),
    listing: `function solve({ root }) {
  function sumAt(node, depth) {
    if (node === null) {
      return 0;
    }
    if (depth === 1) {
      return node.val;
    }
    return sumAt(node.left, depth - 1) + sumAt(node.right, depth - 1);
  }
  let best = 0;
  let bestSum = Infinity;
  let d = 1;
  let s = sumAt(root, 1);
  while (s > 0) {
    if (s < bestSum) {
      bestSum = s;
      best = d;
    }
    d++;
    s = sumAt(root, d);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Declares sumAt(node, depth): the sum of the values depth levels down from node.', 'Asking it with depth = d from the root gives the sum of level d.', 'depth counts down by one at each step towards the children.', 'One walk that fills a sum per level is what the optimal approach does instead.', 'Recursion that targets one depth of a tree.'),
      N(3, 'Checks for an empty spot.', 'A missing child adds nothing to any level.', 'Compares node with null.', 'Checking children before each call would need two tests.', 'The base case of a tree recursion.'),
      N(4, 'Returns 0 for the empty spot.', 'Zero leaves the sum unchanged.', 'A plain return of 0.', 'Returning null would need a check in the caller.', 'The neutral value of a sum.'),
      N(6, 'Checks whether this node is on the wanted level.', 'Once depth reaches 1, the node sits exactly on the level being summed.', 'Compares depth with 1.', 'Passing the current depth upward and comparing with a target works the same.', 'Stopping a descent at a chosen depth.'),
      N(7, 'Returns this node\'s value.', 'Nodes below it are on deeper levels and must not be added.', 'Returns node.val without looking at the children.', 'Continuing down would add deeper levels by mistake.', 'Returning the contribution of one node.'),
      N(9, 'Adds the level\'s sums from both subtrees, one level deeper.', 'The wanted level splits between the left and right subtrees.', 'Two recursive calls with depth - 1, added together.', 'An explicit stack of (node, depth) pairs avoids recursion.', 'Combining the answers of two subtrees.'),
      N(11, 'Starts the best level at 0, meaning none yet.', 'Level 1 always exists, so it replaces this at once.', 'best is the answer being built.', 'Starting at 1 with bestSum = the root value also works.', 'A running minimum with its position.'),
      N(12, 'Starts the smallest sum at Infinity.', 'Any real level sum is smaller, so the first one is kept.', 'Infinity is larger than every number.', 'Number.MAX_SAFE_INTEGER would work just as well here.', 'A running minimum with a sentinel.'),
      N(13, 'Starts with level d = 1, the root.', 'Levels are numbered from 1 in this problem.', 'A plain counter.', 'Counting from 0 would need + 1 at the return.', 'Numbering levels from the top.'),
      N(14, 'Adds up level 1, which is just the root.', 'The loop needs the first sum before it starts.', 'sumAt(root, 1) returns root.val.', 'Using root.val directly would hide the pattern of the loop.', 'Priming a loop with its first value.'),
      N(15, 'Keeps going while the level has nodes.', 'All values are at least 1, so an empty level is the only way to get 0.', 'Compares s with 0.', 'Measuring the height first and looping that many times also works.', 'Stopping at the first empty level.'),
      N(16, 'Checks whether this level is lighter than the best so far.', 'Only a strictly smaller sum replaces the answer, so ties keep the lower level.', 'Compares s with bestSum using <.', 'Using <= would wrongly pick the deeper level on a tie.', 'Keeping the first of equal minimums.'),
      N(17, 'Records the new smallest sum.', 'Later levels must beat this value.', 'A plain assignment.', 'Storing every sum in a list and scanning it later also works.', 'Updating a running minimum.'),
      N(18, 'Records which level it was.', 'The answer is the level number, not the sum.', 'best takes the current level number d.', 'Returning bestSum would answer a different question.', 'Remembering where the minimum was found.'),
      N(20, 'Moves to the next level.', 'Every level must be checked.', 'd grows by one, to the level below.', 'Nothing simpler moves one level deeper.', 'Advancing a level counter.'),
      N(21, 'Adds up the next level, walking down from the root again.', 'The new sum is tested by the loop condition and the check above.', 'sumAt(root, d) walks the top d levels once more.', 'Keeping the nodes of the last level, as a queue does, avoids walking the top again.', 'Recomputing from scratch in a brute force.'),
      N(23, 'Returns the number of the lightest level.', 'All levels have been compared.', 'best holds the smallest level number with the minimum sum.', 'Returning bestSum would give the sum instead of the level.', 'Reporting the position of a minimum.'),
    ],
    complexity: { time: 'O(n · h)', space: 'O(h)', reason: 'Each of the h levels (plus one empty check) starts a walk over the top of the tree, up to n nodes each. The recursion goes h deep.' },
  },
  optimal: {
    name: 'Breadth-first search, one level per pass',
    idea: 'Walk the tree level by level with a queue. At the start of a pass the queue holds exactly one level, so take that many nodes, add their values, and queue their children for the next pass. Compare each level\'s sum with the smallest so far, keeping the earlier level on a tie. Every node is visited once.',
    watch: ['level', 'size', 'k', 'node.val', 'sum', 'best', 'bestSum'],
    listing: `function solve({ root }) {
  const queue = [root];
  let level = 0;
  let best = 0;
  let bestSum = Infinity;
  let sum = 0;
  let size = 0;
  let k = 0;
  let node = null;
  while (queue.length > 0) {
    level++;
    size = queue.length;
    sum = 0;
    for (k = 0; k < size; k++) {
      node = queue.shift();
      sum += node.val;
      if (node.left !== null) {
        queue.push(node.left);
      }
      if (node.right !== null) {
        queue.push(node.right);
      }
    }
    if (sum < bestSum) {
      bestSum = sum;
      best = level;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Puts the root in the queue.', 'Breadth-first search starts from the top level.', 'An array used with push at the back and shift at the front.', 'A depth-first walk with a sum per depth is the other O(n) way.', 'Starting a level-order traversal.'),
      N(3, 'Starts the level counter at 0.', 'It becomes 1 at the start of the first pass, matching the root\'s level number.', 'Levels are numbered from 1.', 'Starting at 1 and adding 1 at the end of a pass also works.', 'Numbering levels during a traversal.'),
      N(4, 'Starts the best level at 0, meaning none yet.', 'The first level always replaces it.', 'best is the answer being built.', 'Collecting all sums and picking the minimum afterwards also works.', 'A running minimum with its position.'),
      N(5, 'Starts the smallest sum at Infinity.', 'Any real level sum is smaller, so level 1 is kept first.', 'Infinity is larger than every number.', 'Number.MAX_SAFE_INTEGER would work too.', 'A running minimum with a sentinel.'),
      N(6, 'Declares sum, the total of the current level.', 'Each level is added up separately.', 'Reset to 0 at the start of every pass.', 'Keeping an array of sums by level costs O(h) memory.', 'An accumulator per group.'),
      N(7, 'Declares size, the number of nodes on the current level.', 'Children pushed during the pass belong to the next level and must not be counted now.', 'Set from queue.length at the start of each pass.', 'Tagging each queue entry with its level also separates levels.', 'Level-by-level breadth-first search.'),
      N(8, 'Declares k, the position within the level.', 'Declared outside the loop so the panel can show it.', 'Overwritten by the for loop.', 'for (let k …) is the usual form.', 'Loop counters the picture reads.'),
      N(9, 'Declares node, the node being taken from the queue.', 'Its value is added and its children queued.', 'Starts as null before the first node is taken.', 'A const inside the loop would hide it from the picture.', 'Holding the current item of a traversal.'),
      N(10, 'Keeps going while some level remains.', 'Each pass handles one whole level.', 'Stops when the queue is empty after the deepest level.', 'Recursion by level would need a list per level.', 'The outer loop of level-order traversal.'),
      N(11, 'Moves the level number on by one.', 'This pass handles the next level down.', 'level grows by one.', 'Computing it from the node count is not possible for uneven trees.', 'Counting levels.'),
      N(12, 'Records how many nodes this level has.', 'Only these nodes are added into this level\'s sum.', 'size = queue.length before any shift.', 'Counting with 2^level only works for full trees.', 'Separating levels in a breadth-first search.'),
      N(13, 'Resets the sum for the new level.', 'Each level is compared on its own total.', 'Sets sum back to 0 before any node is added.', 'Forgetting this would carry earlier levels into the total.', 'Resetting per-group state.'),
      N(14, 'Takes the nodes of this level one by one.', 'Exactly size nodes belong to the level.', 'k counts from 0 to size - 1.', 'A while loop on a counter does the same.', 'Processing one level of a breadth-first search.'),
      N(15, 'Takes the front node out of the queue.', 'Nodes of a level come out before any node of the next one.', 'shift removes and returns the first entry.', 'An index into the array avoids the cost of shift.', 'Dequeuing in breadth-first search.'),
      N(16, 'Adds this node\'s value to the level\'s sum.', 'The level sum is the total of its nodes.', 'sum grows by node.val.', 'Values could reach 10⁹ each in the original, so other languages need 64-bit sums.', 'Accumulating a group total.'),
      N(17, 'Checks whether the node has a left child.', 'It belongs to the next level.', 'Compares node.left with null.', 'Pushing null and skipping it later moves the check.', 'Expanding a node in breadth-first search.'),
      N(18, 'Puts the left child at the back of the queue.', 'It will be summed with the next level.', 'push appends it.', 'The order of the two children does not change the sums.', 'Enqueuing children.'),
      N(20, 'Checks whether the node has a right child.', 'It also belongs to the next level.', 'Compares node.right with null.', 'The same guard as for the left child.', 'Expanding a node in breadth-first search.'),
      N(21, 'Puts the right child at the back of the queue.', 'It will be summed with the next level.', 'push appends it.', 'Skipping it would leave out a whole subtree.', 'Enqueuing children.'),
      N(24, 'Checks whether this level is lighter than the best so far.', 'Only a strictly smaller sum wins, so on a tie the earlier, smaller level number stays.', 'Compares sum with bestSum using <.', 'Using <= would return the deepest of the tied levels.', 'Keeping the first of equal minimums.'),
      N(25, 'Records the new smallest sum.', 'Later levels must beat this value.', 'A plain assignment.', 'Keeping all sums in a list would also allow ties to be reported.', 'Updating a running minimum.'),
      N(26, 'Records the level number that has it.', 'The answer is the level, not its sum.', 'best takes level.', 'Returning bestSum would answer another question.', 'Remembering where the minimum was found.'),
      N(29, 'Returns the number of the lightest level.', 'Every level has been summed and compared.', 'best is between 1 and the tree\'s height.', 'Returning level would give the deepest level instead.', 'Reporting the position of a minimum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every node enters and leaves the queue once with constant work. The queue holds at most one full level, up to about n/2 nodes.' },
  },
  teaching: {
    statement: 'You get a binary tree whose node values are positive. Number the levels from the top: the root is on level 1, its children on level 2, and so on. Add up the values on each level and return the number of the level with the smallest total. If several levels share the smallest total, return the smallest of their numbers.',
    inputFormat: 'tree: the node values level by level, null (or #) for a missing child.',
    outputFormat: 'One whole number: the level (1 for the root) whose values add up to the least.',
    intuition: 'The question is about levels, so visit the tree one level at a time. A queue does that naturally: at the start of each pass it holds exactly one level. Sum it, compare, move on.',
    bruteForce: 'For each depth, walk down from the root to that depth and add the values found there: O(n · h) time, because the top of the tree is walked once per level.',
    optimal: 'One breadth-first pass, summing one level per pass and keeping the first smallest sum: O(n) time and O(n) memory for the queue.',
    edgeCases: [
      'A single node: the only level is 1.',
      'A skewed tree: each level holds one node, so the answer is the level of the smallest value.',
      'Several levels share the smallest sum: the earliest one wins.',
      'Deeper levels are not always heavier: a wide level of small values can be the lightest.',
    ],
    mistakes: [
      'Counting levels from 0 instead of 1.',
      'Using <= when comparing, which returns the deepest tied level.',
      'Reading queue.length inside the level loop, which mixes in the next level\'s nodes.',
      'Using a 32-bit integer for sums in other languages, when values can be up to 10⁹ each.',
    ],
    hints: [
      'Which traversal visits the nodes one level at a time?',
      'How can you tell, inside the loop, where one level ends and the next begins?',
    ],
    interview: 'Ask how ties are broken and whether levels start at 1. Give the breadth-first solution; mention the depth-first alternative that adds each value into sums[depth], and the 64-bit overflow concern for large values.',
  },
  examples: [
    { name: 'Middle level is lightest', raw: { tree: '20, 3, 9, 1, 15, 8' }, why: 'Level sums are 20, 12 and 24, so level 2 wins even though level 3 has the smallest single value.' },
    { name: 'Three-way tie', raw: { tree: '5, 2, 3, 4, null, 1' }, why: 'Every level adds up to 5, so the earliest level, 1, is the answer.' },
    { name: 'Single node', raw: { tree: '7' }, why: 'The smallest tree: level 1 is the only level.' },
    { name: 'Skewed chain', raw: { tree: '9, 8, null, 7, null, 1' }, why: 'One node per level, so the deepest node with value 1 makes level 4 the lightest.' },
  ],
  generate(rand) {
    return { tree: randomTree(rand, randInt(rand, 1, MAX_NODES)) };
  },
});
