import type { Parsed, Viz } from '../../../types.js';
import { err, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, intValue, leetcode, nums, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: TreeNode;
  readonly u: number;
  /** The tree in level order, for the picture and the oracle. */
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;

const header = solveNote(
  'returns the value of the node directly to the right of u on the same level, or null when u is the rightmost node of its level',
  'root and u',
  'A plain function holding small shared state keeps the search easy to follow.',
  'Questions about neighbours on the same level of a tree, such as the next seat in a row of an org chart.',
);

/** Level-order layout of the tree. */
function shapeOf(root: TreeNode): Shape[] {
  const order: TreeNode[] = [];
  const queue: TreeNode[] = [root];
  while (queue.length > 0) {
    const n = queue.shift();
    if (n === undefined) break;
    order.push(n);
    if (n.left !== null) queue.push(n.left);
    if (n.right !== null) queue.push(n.right);
  }
  const ids = new Map(order.map((n, i) => [n, i] as const));
  return order.map((n, i) => ({
    id: i,
    value: n.val,
    left: n.left === null ? null : (ids.get(n.left) ?? null),
    right: n.right === null ? null : (ids.get(n.right) ?? null),
  }));
}

function picture(v: Vars, input: In): Viz {
  const idOf = (x: unknown): number | undefined => (typeof x === 'number' ? input.shape.find((s) => s.value === x)?.id : undefined);
  const current = idOf(v['node.val']) ?? null;
  const marked = [input.u, v['answer'], ...nums(v['row'])].map(idOf).filter((x): x is number => x !== undefined);
  const output: number[][] = [];
  const levels = v['levels'];
  if (Array.isArray(levels)) for (const r of levels) output.push(nums(r));
  const answer = v['answer'];
  if (typeof answer === 'number') output.push([answer]);
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current, visited: [...new Set(marked)], queue: [], output };
}

export const findNearestRightNodeInBinaryTree = problem<In, number | null>({
  id: 'find-nearest-right-node-in-binary-tree',
  title: 'Find Nearest Right Node in Binary Tree',
  source: restCredit(595, 'Find Nearest Right Node in Binary Tree', [
    tufPage('find-nearest-right-node-in-binary-tree', 'Find Nearest Right Node in Binary Tree'),
    doocs(1602, 'Find Nearest Right Node in Binary Tree'),
    leetcode('find-nearest-right-node-in-binary-tree', 1602, 'Find Nearest Right Node in Binary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0595'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 30, 12, 45, 5, 20, null, 60. 1 to ${S(MAX_NODES)} distinct values from 1 to 99.` },
    { name: 'u', label: 'Node value u', hint: 'The value of a node that is in the tree.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values 1–99; u is one of them. (The original allows up to 10⁵ nodes and passes u as a node; nine nodes named by their distinct values keep every step readable.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: 1, hi: 99 });
    if (!t.ok) return t;
    if (t.input === null) return err('tree', 'The tree needs at least one node.');
    const shape = shapeOf(t.input);
    const seen = new Set<number>();
    for (const s of shape) {
      if (seen.has(s.value)) return err('tree', `${S(s.value)} appears twice; every node needs its own value.`);
      seen.add(s.value);
    }
    const u = intValue(raw['u'], 'u', 1, 99);
    if (!u.ok) return u;
    if (!seen.has(u.input)) return err('u', `${S(u.input)} is not a value in the tree; u must name one of its nodes.`);
    return { ok: true, input: { root: t.input, u: u.input, shape } };
  },
  oracle({ shape, u }) {
    const depth = new Map<number, number>([[0, 0]]);
    for (const s of shape) {
      if (s.left !== null) depth.set(s.left, (depth.get(s.id) ?? 0) + 1);
      if (s.right !== null) depth.set(s.right, (depth.get(s.id) ?? 0) + 1);
    }
    const at = shape.findIndex((s) => s.value === u);
    const after = shape[at + 1];
    if (after === undefined) return null;
    return depth.get(after.id) === depth.get(at) ? after.value : null;
  },
  format: (o) => (o === null ? 'null' : S(o)),
  pic: picture,
  brute: {
    name: 'Write out every level, then look beside u',
    idea: 'Do a full breadth-first pass that records the values of each level as a row, left to right. Then find the row that contains u: the value just after it in that row is the answer, and if u is last in its row there is none.',
    watch: ['levels', 'queue.length', 'next.length', 'node.val', 'row', 'at'],
    listing: `function solve({ root, u }) {
  const levels = [];
  let queue = [root];
  while (queue.length > 0) {
    levels.push(queue.map((n) => n.val));
    const next = [];
    for (const node of queue) {
      if (node.left !== null) {
        next.push(node.left);
      }
      if (node.right !== null) {
        next.push(node.right);
      }
    }
    queue = next;
  }
  for (const row of levels) {
    const at = row.indexOf(u);
    if (at !== -1) {
      return at + 1 < row.length ? row[at + 1] : null;
    }
  }
}`,
    notes: [
      header,
      N(2, 'Creates the list of rows, one per level.', 'The answer is read off the row that holds u.', 'Each entry will be an array of values from left to right.', 'Storing only the row with u needs to know its depth first.', 'Recording a level-order traversal row by row.'),
      N(3, 'Makes the root the first level.', 'Breadth-first search starts from the top and works down.', 'queue holds the nodes of the current level, left to right.', 'A single queue with a level counter is the other common layout.', 'Starting a breadth-first search.'),
      N(4, 'Repeats while the current level has nodes.', 'Each pass handles one level and builds the one below it.', 'An empty level means the tree has been fully read.', 'A recursive walk that passes depth down would also fill the rows.', 'The outer loop of a level-by-level search.'),
      N(5, 'Saves the values of this level as a row.', 'This row is what the second phase searches for u.', 'map turns each node into its value, keeping the left-to-right order.', 'Pushing values one by one inside the loop gives the same row.', 'Turning a frontier into a printable row.'),
      N(6, 'Starts the level below as empty.', 'Children of this level are gathered here in order.', 'A fresh array for every level.', 'Reusing one queue needs to remember where each level ends.', 'Building the next frontier.'),
      N(7, 'Takes each node of the current level, left to right.', 'Visiting in this order keeps the next level left to right too.', 'node is a tree node from queue.', 'Taking them right to left would reverse every row.', 'Expanding a frontier in order.'),
      N(8, 'Checks whether this node has a left child.', 'Only real children belong in the next level.', 'A comparison with null.', 'Pushing null and filtering later would waste space.', 'Skipping missing children.'),
      N(9, 'Adds the left child to the next level.', 'Left children come before right children in a row.', 'push keeps the order of arrival.', 'Adding both children and sorting later would be slower.', 'Growing the next frontier.'),
      N(11, 'Checks whether this node has a right child.', 'Only real children belong in the next level.', 'A comparison with null.', 'Pushing null and filtering later would waste space.', 'Skipping missing children.'),
      N(12, 'Adds the right child to the next level.', 'It sits just right of its sibling, if any, in the row.', 'push keeps the order of arrival.', 'Adding it before the left child would reverse rows.', 'Growing the next frontier.'),
      N(15, 'Moves down one level.', 'The current level is done and recorded.', 'queue now points at the gathered children.', 'Copying them one by one is not needed.', 'Advancing a level-by-level search.'),
      N(17, 'Takes each recorded row from the top down.', 'Exactly one row contains u.', 'row is an array of values.', 'Remembering u\'s row index during the first pass would skip this search.', 'Searching a list of lists.'),
      N(18, 'Finds u\'s position in this row.', 'The answer, if any, is the next position.', 'indexOf returns -1 when u is not in this row.', 'A manual loop over the row does the same.', 'Locating an item in an array.'),
      N(19, 'Checks whether u is in this row.', 'Only u\'s own row can hold its right neighbour.', 'A position of -1 means not here.', 'Using includes first and then indexOf would scan twice.', 'Testing the result of a search.'),
      N(20, 'Returns the value right after u, or null when u is last.', 'The next value in the row is the closest node to the right on that level.', 'A conditional expression checks that the next position exists.', 'Reading row[at + 1] and turning undefined into null works too.', 'Reading a neighbour in a sequence.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every node joins exactly one level and one row, so the pass is linear; the rows together hold all n values even though only one row is needed.' },
  },
  optimal: {
    name: 'Left-first walk that remembers u\'s depth',
    idea: 'A depth-first walk that always goes left before right meets the nodes of any one level in left-to-right order. So once it reaches u and notes u\'s depth, the very next node it meets at that same depth is u\'s right neighbour. If the walk ends without meeting one, u was last on its level.',
    watch: ['node.val', 'depth', 'goal', 'answer', 'done'],
    listing: `function solve({ root, u }) {
  let goal = -1;
  let answer = null;
  let done = false;
  function visit(node, depth) {
    if (node === null || done) {
      return;
    }
    if (depth === goal) {
      answer = node.val;
      done = true;
      return;
    }
    if (node.val === u) {
      goal = depth;
    }
    visit(node.left, depth + 1);
    visit(node.right, depth + 1);
  }
  visit(root, 0);
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the depth of u as -1, meaning not met yet.', 'No real depth is -1, so no node matches until u has been found.', 'Depths count edges from the root, starting at 0.', 'A separate found flag plus a depth would say the same in two variables.', 'A sentinel value for "not known yet".'),
      N(3, 'Starts the answer as null.', 'If no node follows u on its level, null is the required answer.', 'visit sets it at most once.', 'Returning the answer through the recursion would need extra checks at every level.', 'A shared result filled during a traversal.'),
      N(4, 'Starts the stop flag as false.', 'Once the neighbour is found, the rest of the tree need not be visited.', 'Every call checks it first.', 'Throwing to leave the recursion is possible but less clear.', 'Stopping a recursive search early.'),
      N(5, 'Declares visit, which walks node and its subtree at the given depth.', 'A left-first, node-first walk meets each level\'s nodes from left to right.', 'depth is the number of edges from the root to node.', 'An explicit stack would avoid recursion with the same order.', 'Pre-order traversal carrying the depth.'),
      N(6, 'Checks for an empty spot or a finished search.', 'Neither case has anything left to do.', 'Two tests joined by ||.', 'Checking done only at the top-level call would keep walking needlessly.', 'The base case plus an early-stop check.'),
      N(7, 'Leaves this call without doing anything.', 'Either there is no node here or the answer is already known.', 'A bare return to the caller.', 'Returning a value would be ignored anyway.', 'Ending a recursion branch early.'),
      N(9, 'Checks whether this node is on u\'s level, after u.', 'In left-first order, the first node met on that level after u is its right neighbour.', 'goal is -1 until u is found, so no node matches before that.', 'Collecting the whole level and searching it is the brute-force way.', 'Recognising the first later node at a remembered depth.'),
      N(10, 'Records this node as the answer.', 'It is the nearest node to the right of u on the same level.', 'Stores the node\'s value, which names it because values are distinct.', 'Storing the node object would also work, as the original asks.', 'Saving a result found during a traversal.'),
      N(11, 'Sets the stop flag.', 'Every later call will now return at once.', 'A boolean read by line 6.', 'Leaving it out would let a farther node overwrite the answer.', 'Ending a search after the first match.'),
      N(12, 'Leaves this call now that the answer is known.', 'Its children are deeper and cannot be the answer.', 'A bare return to the caller.', 'Falling through would visit the children for nothing.', 'Returning after a successful match.'),
      N(14, 'Checks whether this node is u.', 'From here on, the walk is looking for the next node at u\'s depth.', 'Values are distinct, so comparing values identifies u.', 'Comparing node objects would work if u were given as a node.', 'Spotting the target during a traversal.'),
      N(15, 'Remembers u\'s depth.', 'Line 9 compares later nodes against it.', 'goal takes the current depth.', 'Finding u\'s depth in a separate first pass would walk the tree twice.', 'Recording a property of a found node.'),
      N(17, 'Walks the left subtree one level deeper.', 'Left before right keeps each level in left-to-right order.', 'A recursive call with depth + 1.', 'Swapping the two calls would find the left neighbour instead.', 'Pre-order traversal: node, left, right.'),
      N(18, 'Walks the right subtree one level deeper.', 'The right neighbour may sit in this subtree or in one further right.', 'A recursive call with depth + 1; it returns at once if done is set.', 'Skipping it when done is true is already handled by line 6.', 'Pre-order traversal: node, left, right.'),
      N(20, 'Starts the walk at the root, depth 0.', 'The root is at depth 0 by definition.', 'One call covers the whole tree.', 'Starting depth at 1 would also work if goal used the same count.', 'Starting a traversal from the root.'),
      N(21, 'Returns the neighbour found, or null.', 'answer stays null when u is the last node of its level.', 'A plain return of the shared variable.', 'Throwing an error for no neighbour would not match the problem.', 'Reporting a result from a shared variable.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited at most once and the walk stops as soon as the neighbour is found. Only the call stack is used, as deep as the tree height h (n for a line-shaped tree).' },
  },
  teaching: {
    statement: 'You are given a binary tree whose node values are all different and the value u of one of its nodes. Return the node that is closest to u on its right side among the nodes at the same depth. If u is the rightmost node at its depth, return null.',
    inputFormat: 'tree: the node values written level by level, null for a missing child. u: the value of a node in the tree.',
    outputFormat: 'The value of the nearest node to the right of u on the same level, or the word null when there is none.',
    intuition: 'Nodes at the same depth form a row. A breadth-first search writes those rows out directly; a left-first depth-first walk also meets them left to right, just interleaved with other levels. Either way, the node met right after u at u\'s depth is the answer.',
    bruteForce: 'Breadth-first search that stores every level as a row, then find u in its row and read the next value. O(n) time and O(n) memory for all the rows.',
    optimal: 'A left-first pre-order walk that records u\'s depth when it meets u, and stops at the next node with that depth. O(n) time and O(h) memory.',
    edgeCases: [
      'u is the root: the root is alone on its level, so the answer is null.',
      'u is the last node on its level: null.',
      'The neighbour is under a different parent, possibly far across the tree.',
      'A single-node tree: null.',
    ],
    mistakes: [
      'Returning u\'s right sibling only, which misses neighbours that have a different parent.',
      'Returning a node from the next level when u is last on its own level.',
      'Walking right before left, which meets each level in the wrong order.',
    ],
    hints: ['Which traversal naturally lists all nodes of one depth from left to right?', 'If a depth-first walk goes left before right, in what order does it meet the nodes of one level?'],
    interview: 'Start with the level-order idea since it matches the question directly, then mention that a left-first depth-first walk finds the same node with only O(h) memory and can stop early.',
  },
  examples: [
    { name: 'Neighbour under another parent', raw: { tree: '30, 12, 45, 5, 20, null, 60', u: '20' }, why: '20 is the right child of 12; on its level the next node is 60, under 45, so the answer is 60.' },
    { name: 'Last on its level', raw: { tree: '30, 12, 45, 5, 20, null, 60', u: '60' }, why: '60 is the rightmost node of the bottom level, so the answer is null.' },
    { name: 'A gap in the level', raw: { tree: '30, 12, 45, 5, 20, 40, 60, null, null, 8', u: '5' }, why: 'The next node after 5 at depth 2 is 20; the walk then skips the rest of the tree.' },
    { name: 'u is the root', raw: { tree: '30, 12, 45', u: '30' }, why: 'The root is alone on level 0, so there is nothing to its right.' },
    { name: 'Single node', raw: { tree: '8', u: '8' }, why: 'The smallest tree: no other node exists, so null.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const pool = Array.from({ length: 60 }, (_, i) => i + 1);
    const take = (): number => {
      const at = randInt(rand, 0, pool.length - 1);
      const x = pool[at] ?? 1;
      pool.splice(at, 1);
      return x;
    };
    const root: TreeNode = { val: take(), left: null, right: null };
    const all: TreeNode[] = [root];
    const line = rand() < 0.2;
    for (let i = 1; i < n; i++) {
      const node: TreeNode = { val: take(), left: null, right: null };
      const open = line ? all.slice(-1) : all.filter((x) => x.left === null || x.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    const u = all[randInt(rand, 0, all.length - 1)]?.val ?? root.val;
    return { tree: writeLevelTree(root), u: S(u) };
  },
});
