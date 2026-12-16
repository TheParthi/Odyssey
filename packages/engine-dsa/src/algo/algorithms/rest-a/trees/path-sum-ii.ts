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

type Out = number[][];

const MAX_NODES = 10;

const header = solveNote(
  'lists every root-to-leaf path whose values add up to exactly targetSum, leftmost leaf first',
  'root (the top node, or null for an empty tree) and targetSum',
  'A plain function with a recursive helper fits: the route to the current node is all the state needed.',
  'Listing every complete plan in a decision tree that meets an exact total, such as every way down an org chart whose costs match a budget.',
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

const lists = (x: unknown): number[][] => (Array.isArray(x) ? x.filter((p): p is unknown[] => Array.isArray(p)).map((p) => p.filter((y): y is number => typeof y === 'number')) : []);

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const current = typeof id === 'number' ? id : null;
  const output: number[][] = [...lists(v['found'])];
  const path = v['path'];
  if (Array.isArray(path) && path.length > 0) output.push(path.filter((y): y is number => typeof y === 'number'));
  for (const k of ['remain', 'sum']) {
    const x = v[k];
    if (typeof x === 'number') output.push([x]);
  }
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: input.shape.length > 0 ? 0 : null, current, visited: current === null ? [] : [current], queue: [], output };
}

const fmt = (o: Out): string => `[${o.map((p) => `[${p.join(', ')}]`).join(', ')}]`;

export const pathSumIi = problem<In, Out>({
  id: 'path-sum-ii',
  title: 'Path Sum II',
  source: xCredit('x071', 'Path Sum II', [
    page('TakeUForward article: "Path Sum II"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/path-sum-ii'),
    doocs(113, 'Path Sum II'),
    leetcode('path-sum-ii', 113, 'Path Sum II'),
  ]),
  family: 'tree',
  catalogueIds: ['x071'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 5, 2, 8, 6, -1, null, 3. Write null for an empty tree. 0 to ${S(MAX_NODES)} nodes, each -99 to 99.` },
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
    const out: number[][] = [];
    if (shape.length === 0) return out;
    const stack: Array<[number, number[]]> = [[0, [shape[0]?.value ?? 0]]];
    while (stack.length > 0) {
      const top = stack.pop();
      if (top === undefined) break;
      const [id, route] = top;
      const s = shape[id];
      if (s === undefined) continue;
      if (s.left === null && s.right === null) {
        if (route.reduce((a, b) => a + b, 0) === targetSum) out.push(route);
        continue;
      }
      for (const c of [s.right, s.left]) if (c !== null) stack.push([c, [...route, shape[c]?.value ?? 0]]);
    }
    return out;
  },
  format: fmt,
  pic: picture,
  brute: {
    name: 'Save every root-to-leaf path, then keep the ones that match',
    idea: 'Walk the tree once and save a copy of the route at every leaf, whatever its total. Then add up each saved route and keep those equal to the target. Every route is copied and summed even when it cannot match.',
    watch: ['all', 'path', 'node.id', 'node.val', 'found', 'p', 'sum', 'x'],
    listing: `function solve({ root, targetSum }) {
  const all = [];
  const path = [];
  function walk(node) {
    if (node === null) {
      return;
    }
    path.push(node.val);
    if (node.left === null && node.right === null) {
      all.push(path.slice());
    }
    walk(node.left);
    walk(node.right);
    path.pop();
  }
  walk(root);
  const found = [];
  for (const p of all) {
    let sum = 0;
    for (const x of p) {
      sum += x;
    }
    if (sum === targetSum) {
      found.push(p);
    }
  }
  return found;
}`,
    notes: [
      header,
      N(2, 'Creates all, the list of every finished root-to-leaf route.', 'The brute force gathers every route first and filters afterwards.', 'Each leaf adds one copied list of values.', 'Filtering during the walk is the optimal approach.', 'Generate-then-filter searches.'),
      N(3, 'Creates path, the values from the root to the node being visited.', 'At a leaf, path is one complete route.', 'Pushed on the way down, popped on the way back up.', 'One shared list avoids building a new list at every node.', 'Depth-first search that tracks its route.'),
      N(4, 'Declares walk(node), a depth-first visit of one subtree.', 'Depth first follows one route at a time from the root to a leaf.', 'walk reads and changes all and path from the enclosing function.', 'An explicit stack would also work; recursion keeps the way back for free.', 'Depth-first traversal of a tree.'),
      N(5, 'Checks for an empty spot below a node.', 'A missing child adds nothing to any route.', 'A comparison with null at the top of every call.', 'Checking both children before each call needs more tests.', 'The base case of a recursive tree walk.'),
      N(6, 'Leaves the empty spot at once.', 'There is no value here and no route ends here.', 'A bare return goes back to the caller.', 'walk returns nothing: it only fills the shared lists.', 'Ending a branch of a recursion.'),
      N(8, 'Adds this node\'s value to the current route.', 'Every node on the way down belongs to the routes below it.', 'push appends; line 14 pops it again.', 'Pushing before the children keeps top-to-bottom order.', 'Extending a route while descending.'),
      N(9, 'Checks whether this node is a leaf.', 'Only a leaf ends a root-to-leaf route.', 'Both child links must be null.', 'A node with one child must not end a route.', 'Spotting the end of a route in a tree.'),
      N(10, 'Saves a copy of the finished route, matching or not.', 'The brute force keeps every route for the filter phase.', 'slice copies the list, because path keeps changing.', 'Saving path itself would leave every entry pointing at one emptied list.', 'Recording a finished route in backtracking.'),
      N(12, 'Walks into the left subtree.', 'Routes through the left child come first in the answer.', 'Returns when every route under the left child is saved.', 'Visiting right first would reverse the answer\'s order.', 'The first branch of a depth-first walk.'),
      N(13, 'Walks into the right subtree.', 'Routes through the right child come next.', 'path still holds the route to this node.', 'Same call as on the left, on the other child.', 'The second branch of a depth-first walk.'),
      N(14, 'Removes this node\'s value on the way back up.', 'Both subtrees are done, so this node leaves the current route.', 'pop removes the value pushed on line 8.', 'Undoing the push lets one list serve every route.', 'The undo step of a backtracking walk.'),
      N(16, 'Starts the walk at the root.', 'Every route begins at the root; an empty tree gives no routes.', 'walk(null) returns at once, leaving all empty.', 'No special case is needed for an empty tree.', 'Kicking off a recursive helper.'),
      N(17, 'Creates found, the routes that match the target.', 'This is the answer the function returns.', 'Routes are added in the order they were saved: leftmost leaf first.', 'Using all.filter would do the same in one call.', 'Collecting the survivors of a filter.'),
      N(18, 'Takes the saved routes one at a time.', 'Each route is a candidate that may add up to the target.', 'p is one list of values from root to leaf.', 'Every route must be checked: several may match.', 'Filtering a list of candidates.'),
      N(19, 'Starts this route\'s total at 0.', 'Each route is added up from scratch.', 'A fresh let for each candidate.', 'Carrying the total down the walk is what the optimal does.', 'Summing a list from zero.'),
      N(20, 'Takes the values of the route one by one.', 'Every value on the route counts toward its total.', 'x is one node value, top to bottom.', 'p.reduce would do the same in one call.', 'Summing the elements of a list.'),
      N(21, 'Adds this value to the route\'s total.', 'The total must include every node from root to leaf.', 'sum grows by x, which may be negative.', 'Stopping early when sum passes the target fails with negatives.', 'Accumulating a total.'),
      N(23, 'Checks whether this route adds up to the target.', 'Only matching routes belong in the answer.', 'A strict equality between whole numbers.', 'Checking before the route is fully summed would be wrong.', 'Testing a candidate against the goal.'),
      N(24, 'Keeps this route in the answer.', 'It starts at the root, ends at a leaf and has the right total.', 'p is already a private copy, so it can be stored as it is.', 'Copying p again would waste work.', 'Keeping a filtered candidate.'),
      N(27, 'Returns the matching routes.', 'Every saved route has been checked.', 'The list is empty when no route matches or the tree is empty.', 'Returning null for "none" would force callers to check.', 'The end of a generate-then-filter search.'),
    ],
    complexity: { time: 'O(n + P)', space: 'O(h + P)', reason: 'The walk visits each of the n nodes once; P is the total length of all root-to-leaf routes, each copied once and then summed once. All P values are stored before filtering; the call stack is h deep.' },
  },
  optimal: {
    name: 'Backtrack with the remaining amount, copy only matches',
    idea: 'Walk depth first with one shared route and the amount still needed. Each node subtracts its value; at a leaf, a copy is saved only if nothing remains. Non-matching routes are never copied or summed again.',
    watch: ['found', 'path', 'node.id', 'node.val', 'remain'],
    listing: `function solve({ root, targetSum }) {
  const found = [];
  const path = [];
  function walk(node, need) {
    if (node === null) {
      return;
    }
    path.push(node.val);
    const remain = need - node.val;
    if (node.left === null && node.right === null && remain === 0) {
      found.push(path.slice());
    }
    walk(node.left, remain);
    walk(node.right, remain);
    path.pop();
  }
  walk(root, targetSum);
  return found;
}`,
    notes: [
      header,
      N(2, 'Creates found, the matching routes.', 'Matches are saved the moment a leaf proves them.', 'Each match is a copied list, leftmost leaf first.', 'Saving every route and filtering later is the brute force.', 'Collecting answers during a backtracking search.'),
      N(3, 'Creates path, the values from the root to the node being visited.', 'At a matching leaf, path is exactly the answer to save.', 'Pushed on the way down, popped on the way back.', 'Passing a new list to each call would copy at every node.', 'Depth-first search that tracks its route.'),
      N(4, 'Declares walk(node, need): explore node\'s subtree when need is still to be covered.', 'Carrying need means no route is ever added up again.', 'need shrinks by each node\'s value.', 'Carrying the running sum instead works the same, compared with targetSum at a leaf.', 'Recursion that hands a reduced goal to each call.'),
      N(5, 'Checks for an empty spot below a node.', 'A missing child ends no route.', 'A comparison with null.', 'Testing remain at a null child would accept routes ending at one-child nodes.', 'The base case of a recursive tree walk.'),
      N(6, 'Leaves the empty spot at once.', 'Nothing to add and nothing to save here.', 'A bare return goes back to the caller.', 'walk only fills found, so it returns nothing.', 'Ending a branch of a recursion.'),
      N(8, 'Adds this node\'s value to the current route.', 'Every node on the way down is part of the routes below it.', 'push appends; line 15 pops it again.', 'Pushing first keeps top-to-bottom order.', 'Extending a route while descending.'),
      N(9, 'Works out how much is still needed below this node.', 'This node\'s value counts toward every route through it.', 'need minus node.val; may become negative.', 'Pruning when remain is negative is wrong because values may be negative too.', 'Spending part of a goal before handing it on.'),
      N(10, 'Checks for a leaf whose route used up the target exactly.', 'Only then is the current route an answer.', 'Three conditions joined with &&: no left child, no right child, nothing remaining.', 'Splitting the leaf test and the sum test into two ifs reads the same.', 'Deciding a candidate at the end of its route.'),
      N(11, 'Saves a copy of the matching route.', 'path keeps changing after this, so the answer needs its own copy.', 'slice copies the current values.', 'Pushing path itself would leave every answer the same emptied list.', 'Recording a solution in backtracking.'),
      N(13, 'Explores the left subtree with what is still needed.', 'Left-side matches come first in the answer.', 'remain is passed down as the new need.', 'Visiting right first would reverse the answer\'s order.', 'The first branch of a backtracking search.'),
      N(14, 'Explores the right subtree with the same remaining amount.', 'Both children start from this node\'s remaining amount.', 'remain is a const of this call, untouched by the left call.', 'Same call as on the left, on the other child.', 'The second branch of a backtracking search.'),
      N(15, 'Removes this node\'s value on the way back up.', 'This node is no longer on the route once both sides are done.', 'pop removes the value pushed on line 8.', 'Forgetting it would leak values into later routes.', 'The undo step of backtracking.'),
      N(17, 'Starts the search at the root with the whole target needed.', 'Every route starts at the root.', 'An empty tree returns at once and found stays empty.', 'No special case for an empty tree is needed.', 'Kicking off a recursive helper.'),
      N(18, 'Returns the matching routes, leftmost leaf first.', 'Every route has been tried exactly once.', 'Empty when nothing matched.', 'Returning a count instead answers a different question.', 'The end of a backtracking search.'),
    ],
    complexity: { time: 'O(n + K)', space: 'O(h)', reason: 'Each of the n nodes is visited once with constant work; only matching routes are copied, costing K in total (the size of the answer). Apart from the answer, the shared route and the call stack hold at most h entries.' },
  },
  teaching: {
    statement: 'You are given a binary tree (possibly empty) and a whole number targetSum. List every route that starts at the root, goes down through children, ends at a leaf (a node with no children), and whose values add up to exactly targetSum. Give each route as its values from top to bottom, and list the routes from the leftmost leaf to the rightmost.',
    inputFormat: 'tree: values level by level with null for a missing child, or just null for an empty tree. targetSum: one whole number.',
    outputFormat: 'A list of routes, each a list of values from the root to a leaf, e.g. [[5, 2, 6], [5, 8, 3]]. [] when there are none.',
    intuition: 'Carry two things down the tree: the route so far and the amount still needed. At a leaf with nothing left over, the route in hand is an answer; copy it. On the way back up, drop the last value so the route fits the next branch.',
    bruteForce: 'Save every root-to-leaf route with one walk, then add up each one and keep the matches: O(n + P) time and memory, where P is the total length of all routes.',
    optimal: 'One backtracking walk with a shared route and the remaining amount; copy a route only when a leaf matches: O(n + K) time with K the size of the answer, O(h) extra memory.',
    edgeCases: [
      'An empty tree gives [] even when targetSum is 0.',
      'Negative values: a route may pass the target and come back, so no branch can be cut early.',
      'A negative targetSum can be met by negative values.',
      'A single node gives [[value]] when its value is the target, else [].',
      'Two different routes may hold the same values; both are listed.',
    ],
    mistakes: [
      'Saving path itself instead of a copy, so every saved route ends up as the same emptied list.',
      'Forgetting to pop on the way back up, so values from finished branches leak into later routes.',
      'Stopping at a node with one child because the remaining amount is 0 there.',
    ],
    hints: [
      'What do you need to carry down so that a leaf can decide on its own?',
      'When must a route be copied, and why?',
      'Why can you not stop exploring when the running total goes past the target?',
    ],
    interview: 'Present it as Path Sum plus backtracking: push before the recursive calls, pop after. Point out the copy at the leaf. A follow-up allows routes that start and end anywhere going downward (Path Sum III), solved with prefix sums over the current route.',
  },
  examples: [
    { name: 'Two matches on different sides', raw: { tree: '5, 2, 8, 6, -1, null, 0, null, null, 9', targetSum: '13' }, why: '5 + 2 + 6 = 13 and 5 + 8 + 0 = 13 both match; 5 + 2 - 1 + 9 = 15 does not.' },
    { name: 'No match', raw: { tree: '5, 2, 8, 6, -1, null, 0, null, null, 9', targetSum: '4' }, why: 'No route adds up to 4, so the answer is [].' },
    { name: 'Empty tree, target 0', raw: { tree: 'null', targetSum: '0' }, why: 'There are no routes, so the answer is [] even though the target is 0.' },
    { name: 'Single node, negative target', raw: { tree: '-7', targetSum: '-7' }, why: 'The root is a leaf and its value is the target: [[-7]].' },
    { name: 'Equal values, two routes', raw: { tree: '1, 2, 2, -3, null, null, -3', targetSum: '0' }, why: 'Two different routes with the same values both add up to 0, and both are listed.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.08 ? 0 : r < 0.2 ? 1 : randInt(rand, 2, MAX_NODES);
    const value = (): number => randInt(rand, -6, 9);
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
    const target = rand() < 0.6 ? (sums[randInt(rand, 0, sums.length - 1)] ?? 0) : randInt(rand, -20, 30);
    return { tree: writeLevelTree(root), targetSum: S(target) };
  },
});
