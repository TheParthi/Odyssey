import type { Parsed, Viz } from '../../../types.js';
import { intValue, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

/** A tree node with a level-order id, so the picture can light the node being worked on. */
interface Node {
  readonly id: number;
  readonly val: number;
  readonly left: Node | null;
  readonly right: Node | null;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: Node | null;
  readonly targetSum: number;
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 10;

const header = solveNote(
  'answers whether some path from the root down to a leaf adds up to exactly targetSum',
  'root (the top node, or null for an empty tree) and targetSum',
  'A plain function with a recursive helper fits: each subtree asks the same question with a smaller target.',
  'Checking whether any complete route through a decision tree reaches an exact total, such as a budget spent to the last coin.',
);

/** Level-order ids for every node, and the flat shape used by the picture and the oracle. */
function build(root: TreeNode | null, targetSum: number): In {
  if (root === null) return { root: null, targetSum, shape: [] };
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
  return { root: make(root), targetSum, shape };
}

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const current = typeof id === 'number' ? id : null;
  const output: number[][] = [];
  const ps = v['paths'];
  if (Array.isArray(ps)) for (const p of ps) if (Array.isArray(p)) output.push(p.filter((y): y is number => typeof y === 'number'));
  const path = v['path'];
  if (Array.isArray(path) && path.length > 0) output.push(path.filter((y): y is number => typeof y === 'number'));
  for (const k of ['remain', 'rest', 'sum']) {
    const x = v[k];
    if (typeof x === 'number') output.push([x]);
  }
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: input.shape.length > 0 ? 0 : null, current, visited: current === null ? [] : [current], queue: [], output };
}

export const pathSum = problem<In, boolean>({
  id: 'path-sum',
  title: 'Path Sum',
  source: xCredit('x070', 'Path Sum', [
    page('TakeUForward article: "Path Sum"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/path-sum'),
    doocs(112, 'Path Sum'),
    leetcode('path-sum', 112, 'Path Sum'),
  ]),
  family: 'tree',
  catalogueIds: ['x070'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 7, 3, -2, null, 4, 6. Write null for an empty tree. 0 to ${S(MAX_NODES)} nodes, each -99 to 99.` },
    { name: 'targetSum', label: 'Target sum', hint: 'A whole number from -1000 to 1000.' },
  ],
  limits: `0–${S(MAX_NODES)} nodes, each from -99 to 99; targetSum from -1000 to 1000. (The original allows up to 5,000 nodes with values from -1,000 to 1,000; ten keeps every path readable.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: -99, hi: 99 });
    if (!t.ok) return t;
    const k = intValue(raw['targetSum'], 'targetSum', -1000, 1000);
    if (!k.ok) return k;
    return { ok: true, input: build(t.input, k.input) };
  },
  oracle({ shape, targetSum }) {
    if (shape.length === 0) return false;
    const totals: number[] = [];
    const queue: Array<[number, number]> = [[0, shape[0]?.value ?? 0]];
    while (queue.length > 0) {
      const top = queue.shift();
      if (top === undefined) break;
      const [id, total] = top;
      const s = shape[id];
      if (s === undefined) continue;
      if (s.left === null && s.right === null) totals.push(total);
      for (const c of [s.left, s.right]) if (c !== null) queue.push([c, total + (shape[c]?.value ?? 0)]);
    }
    return totals.includes(targetSum);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'List every root-to-leaf path, then add each one up',
    idea: 'Walk the tree once and save a copy of the route at every leaf. Afterwards add up each saved route and compare it with the target. It is easy to trust, but every route is copied and summed in full, so the work is the number of nodes times the height.',
    watch: ['paths', 'path', 'node.id', 'node.val', 'p', 'sum', 'x'],
    listing: `function solve({ root, targetSum }) {
  const paths = [];
  const path = [];
  function walk(node) {
    if (node === null) {
      return;
    }
    path.push(node.val);
    if (node.left === null && node.right === null) {
      paths.push(path.slice());
    }
    walk(node.left);
    walk(node.right);
    path.pop();
  }
  walk(root);
  for (const p of paths) {
    let sum = 0;
    for (const x of p) {
      sum += x;
    }
    if (sum === targetSum) {
      return true;
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Creates paths, the list of every finished root-to-leaf route.', 'The brute force first gathers all routes, then checks them one by one.', 'Each leaf adds one copied list of values to it.', 'Checking each route as soon as it is found would already be the smarter idea.', 'Collect-then-check searches over all candidates.'),
      N(3, 'Creates path, the values from the root down to the node being visited.', 'At a leaf, path is exactly one complete route.', 'A value is pushed on the way down and popped on the way back.', 'One shared list (backtracking) avoids a new list at every node.', 'Any depth-first search that needs its current route.'),
      N(4, 'Declares walk(node), a depth-first visit of one subtree.', 'Going deep first follows one route at a time from the root to a leaf.', 'walk reads and changes paths and path from the enclosing function.', 'An explicit stack would work too; recursion keeps the way back for free.', 'Depth-first traversal of a tree.'),
      N(5, 'Checks for an empty spot below a node.', 'A missing child adds nothing to any route.', 'A comparison with null at the top of every call.', 'Testing both children before each call would need two checks per node.', 'The base case of a recursive tree walk.'),
      N(6, 'Leaves the empty spot at once.', 'There is no value to add and no route ends at a missing child.', 'A bare return goes back to the caller.', 'Returning a value is not needed: walk only fills paths.', 'Ending a branch of a recursion.'),
      N(8, 'Adds this node\'s value to the end of the route.', 'Every node on the way down belongs to the routes below it.', 'push appends; the pop on line 14 removes it again.', 'Pushing before visiting the children keeps the route in top-to-bottom order.', 'Extending a route while descending.'),
      N(9, 'Checks whether this node is a leaf: no left and no right child.', 'Only a leaf ends a root-to-leaf route; a node with one child does not.', 'Both child links must be null.', 'Checking only one child would end routes too early.', 'Spotting the end of a route in a tree.'),
      N(10, 'Saves a copy of the finished route.', 'The route is complete here and must be kept for the checking phase.', 'slice copies the list, because path keeps changing afterwards.', 'Saving path itself would leave every entry pointing at one list that ends empty.', 'Recording a finished route in backtracking.'),
      N(12, 'Walks into the left subtree.', 'Routes through the left child come first.', 'The call returns once every route under the left child is saved.', 'Visiting right first would only change the order of saved routes.', 'The first branch of a depth-first walk.'),
      N(13, 'Walks into the right subtree.', 'Routes through the right child are needed as well.', 'path still holds the route to this node, ready for the right side.', 'The same call as for the left, on the other child.', 'The second branch of a depth-first walk.'),
      N(14, 'Removes this node\'s value on the way back up.', 'Both subtrees are done, so this node is no longer on the current route.', 'pop removes the last value, the one pushed on line 8.', 'Undoing the push lets one shared list serve every route.', 'The undo step of a backtracking walk.'),
      N(16, 'Starts the walk at the root.', 'Every route begins at the root; an empty tree saves no route.', 'walk(null) returns at once, leaving paths empty.', 'No special case is needed for an empty tree.', 'Kicking off a recursive helper.'),
      N(17, 'Takes the saved routes one at a time.', 'Each route is a candidate whose total may equal the target.', 'p is one list of values from root to leaf.', 'Stopping at the first match saves the rest of the work.', 'Checking candidates gathered earlier.'),
      N(18, 'Starts this route\'s total at 0.', 'The total is rebuilt from scratch for every route.', 'A fresh let for each pass of the outer loop.', 'Keeping a running total during the walk is what the optimal does.', 'Summing a list from zero.'),
      N(19, 'Takes the values of the route one by one.', 'Every value on the route counts toward its total.', 'x is one node value, top to bottom.', 'p.reduce would do the same in one call.', 'Summing the elements of a list.'),
      N(20, 'Adds this value to the route\'s total.', 'The total must include every node from root to leaf.', 'sum grows by x, which may be negative.', 'Negative values mean no early stop is possible when sum passes the target.', 'Accumulating a total.'),
      N(22, 'Checks whether this route adds up to the target.', 'One matching route is enough for the answer to be true.', 'A strict equality between two whole numbers.', 'Comparing before the route is fully summed would be wrong with negatives.', 'Testing a candidate against the goal.'),
      N(23, 'Returns true: a matching route exists.', 'The question is only whether one exists, so the search can stop.', 'The rest of the saved routes are never summed.', 'Counting matches would need the loop to go on.', 'Early exit from a search.'),
      N(26, 'Returns false: no route matched.', 'Every route has been added up and none hit the target.', 'An empty tree reaches here at once, with no routes at all.', 'Returning targetSum === 0 for an empty tree would be a common bug.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n × h)', space: 'O(n × h)', reason: 'The walk visits each of the n nodes once, but each leaf copies a route of up to h values and the checking phase adds each copied value again. The saved routes hold up to (number of leaves) × h values; the call stack is h deep.' },
  },
  optimal: {
    name: 'Carry the remaining amount down one walk',
    idea: 'Pass the amount still needed down the tree. Each node subtracts its own value; a leaf succeeds when nothing is left. The two children are asked with || so the search stops as soon as one route works.',
    watch: ['node.id', 'node.val', 'remain', 'rest'],
    listing: `function solve({ root, targetSum }) {
  function has(node, remain) {
    if (node === null) {
      return false;
    }
    const rest = remain - node.val;
    if (node.left === null && node.right === null) {
      return rest === 0;
    }
    return has(node.left, rest) || has(node.right, rest);
  }
  return has(root, targetSum);
}`,
    notes: [
      header,
      N(2, 'Declares has(node, remain): does some route from node down to a leaf add up to remain?', 'The whole question is has(root, targetSum), and each child asks the same with less remaining.', 'remain shrinks by each node\'s value on the way down.', 'Passing the running sum and comparing at the leaf works equally well.', 'Recursion that hands a reduced goal to each subproblem.'),
      N(3, 'Checks for an empty spot.', 'A missing child is not a leaf, so no route may end there.', 'A comparison with null.', 'Returning remain === 0 here would wrongly accept routes that stop at a one-child node.', 'The base case of a tree recursion.'),
      N(4, 'Returns false for an empty spot.', 'No route ends at a missing node, and an empty tree has no routes at all.', 'A plain boolean the caller can combine with ||.', 'Returning true when remain is 0 is the classic bug for empty trees.', 'Neutral values for base cases.'),
      N(6, 'Works out how much is still needed below this node.', 'This node\'s value is part of every route through it.', 'remain minus node.val; values and the target may be negative.', 'Adding up a running sum instead needs the target compared at the leaf.', 'Spending part of a goal before handing it on.'),
      N(7, 'Checks whether this node is a leaf.', 'Only at a leaf has a complete route been formed.', 'Both child links must be null.', 'Checking one child only would end routes too early.', 'Spotting the end of a route in a tree.'),
      N(8, 'Returns whether this route used up the target exactly.', 'At a leaf the route is complete; it matches only if nothing remains.', 'A strict comparison of rest with 0.', 'Stopping early when rest drops below 0 is wrong, because later values may be negative.', 'Deciding a candidate at the end of its route.'),
      N(10, 'Asks the left subtree, and the right one only if the left failed.', 'One matching route is enough, so the second call is skipped when the first succeeds.', '|| stops at the first true; a missing child answers false.', 'Calling both and combining after would do useless work.', 'Short-circuit search over two branches.'),
      N(12, 'Asks the question for the whole tree.', 'Every route starts at the root with the full target still needed.', 'One call; the recursion visits only as far as it must.', 'Starting anywhere else would miss routes.', 'Kicking off a recursion at the root.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited at most once and does constant work; nothing is copied. The call stack is as deep as the tree height h (n for a chain).' },
  },
  teaching: {
    statement: 'You are given a binary tree (possibly empty) and a whole number targetSum. Decide whether there is a route that starts at the root, goes down through children, ends at a leaf (a node with no children), and whose values add up to exactly targetSum.',
    inputFormat: 'tree: values level by level with null for a missing child, or just null for an empty tree. targetSum: one whole number.',
    outputFormat: 'true if such a route exists, otherwise false.',
    intuition: 'Standing at a node, the question for its subtree is the same question with the target reduced by this node\'s value. At a leaf the question becomes trivial: is nothing left over?',
    bruteForce: 'Collect every root-to-leaf route with one walk, then add up each saved route and compare with the target: O(n × h) time because each route is copied and summed in full.',
    optimal: 'Pass the remaining amount down a single depth-first walk; a leaf answers remain - val === 0, and || stops at the first success: O(n) time and O(h) stack.',
    edgeCases: [
      'An empty tree has no routes, so the answer is false even when targetSum is 0.',
      'Negative values: a route can overshoot the target and still come back, so no early stop is safe.',
      'A negative targetSum is allowed and can be met by negative values.',
      'A single node is its own leaf: the answer is whether its value equals the target.',
      'A node with one child is not a leaf; a route may not stop there.',
    ],
    mistakes: [
      'Returning true for an empty tree when targetSum is 0.',
      'Accepting a route that stops at a node with one child, by checking remain at a null child.',
      'Cutting off a branch when the running total passes the target, which breaks with negative values.',
    ],
    hints: [
      'If the root has value v, what must the rest of the route below it add up to?',
      'What exactly does a leaf need to check?',
      'Why is a missing child not the end of a route?',
    ],
    interview: 'State that a route must end at a leaf and that values may be negative, then give the subtract-as-you-go recursion. Follow-ups: return the routes themselves (Path Sum II), or count routes that may start anywhere (prefix sums over the current route).',
  },
  examples: [
    { name: 'A deep route matches', raw: { tree: '7, 3, -2, null, 4, 6, 1', targetSum: '14' }, why: '7 + 3 + 4 = 14 matches on the left; the brute force still saves every route before checking.' },
    { name: 'No route matches', raw: { tree: '7, 3, -2, null, 4, 6, 1', targetSum: '10' }, why: 'The routes add up to 14, 11 and 6, so every leaf answers false and the result is false.' },
    { name: 'Empty tree, target 0', raw: { tree: 'null', targetSum: '0' }, why: 'There is no route at all, so the answer is false even though the target is 0.' },
    { name: 'Single node, negative target', raw: { tree: '-5', targetSum: '-5' }, why: 'The root is a leaf and its value is the target.' },
    { name: 'One-child node is not an end', raw: { tree: '2, 3, null, -4', targetSum: '2' }, why: 'Stopping at 2 would give 2, but 2 has a child; the only route 2 + 3 - 4 = 1 does not match.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.08 ? 0 : r < 0.2 ? 1 : randInt(rand, 2, MAX_NODES);
    const value = (): number => randInt(rand, -9, 12);
    if (n === 0) return { tree: 'null', targetSum: S(randInt(rand, -3, 3)) };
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
    const sums: number[] = [];
    const collect = (t: TreeNode, acc: number): void => {
      const s = acc + t.val;
      if (t.left === null && t.right === null) sums.push(s);
      if (t.left !== null) collect(t.left, s);
      if (t.right !== null) collect(t.right, s);
    };
    collect(root, 0);
    const target = rand() < 0.5 ? (sums[randInt(rand, 0, sums.length - 1)] ?? 0) : randInt(rand, -30, 40);
    return { tree: writeLevelTree(root), targetSum: S(target) };
  },
});
