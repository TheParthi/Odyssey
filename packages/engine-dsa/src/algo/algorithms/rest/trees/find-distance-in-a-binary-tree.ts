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
  readonly p: number;
  readonly q: number;
  /** The tree in level order, for the picture and the oracle. */
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;

const header = solveNote(
  'returns the number of edges on the path between the node with value p and the node with value q',
  'root, p and q',
  'A plain function with a recursive helper keeps the shared answer in one visible variable.',
  'Measuring how far apart two members of a hierarchy are, such as two people in a family tree.',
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
  const marked = [input.p, input.q, ...nums(v['pathP']), ...nums(v['pathQ'])].map(idOf).filter((x): x is number => x !== undefined);
  const output: number[][] = [];
  if (Array.isArray(v['pathP'])) output.push(nums(v['pathP']));
  if (Array.isArray(v['pathQ'])) output.push(nums(v['pathQ']));
  const answer = v['answer'];
  if (typeof answer === 'number' && answer >= 0) output.push([answer]);
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current, visited: [...new Set(marked)], queue: [], output };
}

export const findDistanceInABinaryTree = problem<In, number>({
  id: 'find-distance-in-a-binary-tree',
  title: 'Find Distance In a Binary Tree',
  source: restCredit(614, 'Find Distance In a Binary Tree', [
    tufPage('find-distance-in-a-binary-tree', 'Find Distance In a Binary Tree'),
    doocs(1740, 'Find Distance in a Binary Tree'),
    leetcode('find-distance-in-a-binary-tree', 1740, 'Find Distance in a Binary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0614'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 20, 8, 31, 3, 11. 1 to ${S(MAX_NODES)} distinct values from 0 to 99.` },
    { name: 'p', label: 'First value p', hint: 'The value of a node in the tree.' },
    { name: 'q', label: 'Second value q', hint: 'The value of a node in the tree; it may equal p.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values 0–99; p and q are values in the tree and may be equal. (The original allows up to 10⁴ nodes with values up to 10⁹; nine keep every step readable.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: 0, hi: 99 });
    if (!t.ok) return t;
    if (t.input === null) return err('tree', 'The tree needs at least one node.');
    const shape = shapeOf(t.input);
    const seen = new Set<number>();
    for (const s of shape) {
      if (seen.has(s.value)) return err('tree', `${S(s.value)} appears twice; every node needs its own value.`);
      seen.add(s.value);
    }
    const p = intValue(raw['p'], 'p', 0, 99);
    if (!p.ok) return p;
    if (!seen.has(p.input)) return err('p', `${S(p.input)} is not a value in the tree; p must name one of its nodes.`);
    const q = intValue(raw['q'], 'q', 0, 99);
    if (!q.ok) return q;
    if (!seen.has(q.input)) return err('q', `${S(q.input)} is not a value in the tree; q must name one of its nodes.`);
    return { ok: true, input: { root: t.input, p: p.input, q: q.input, shape } };
  },
  oracle({ shape, p, q }) {
    const parent = new Map<number, number>();
    const depth = new Map<number, number>([[0, 0]]);
    for (const s of shape) {
      for (const c of [s.left, s.right]) {
        if (c === null) continue;
        parent.set(c, s.id);
        depth.set(c, (depth.get(s.id) ?? 0) + 1);
      }
    }
    let a = shape.find((s) => s.value === p)?.id ?? 0;
    let b = shape.find((s) => s.value === q)?.id ?? 0;
    let steps = 0;
    while (a !== b) {
      if ((depth.get(a) ?? 0) >= (depth.get(b) ?? 0)) a = parent.get(a) ?? 0;
      else b = parent.get(b) ?? 0;
      steps++;
    }
    return steps;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Two root paths and their shared start',
    idea: 'Find the route from the root to p and the route from the root to q. They agree from the root down to the lowest common ancestor and then split. Every value after the shared start is one edge of the path between p and q, so the distance is the two lengths minus twice the shared length.',
    watch: ['node.val', 'target', 'path', 'found', 'pathP', 'pathQ', 'shared'],
    listing: `function solve({ root, p, q }) {
  function pathTo(node, target, path) {
    if (node === null) {
      return false;
    }
    path.push(node.val);
    if (node.val === target) {
      return true;
    }
    const found = pathTo(node.left, target, path) || pathTo(node.right, target, path);
    if (found) {
      return true;
    }
    path.pop();
    return false;
  }
  const pathP = [];
  const pathQ = [];
  pathTo(root, p, pathP);
  pathTo(root, q, pathQ);
  let shared = 0;
  while (shared < pathP.length && shared < pathQ.length && pathP[shared] === pathQ[shared]) {
    shared++;
  }
  return pathP.length + pathQ.length - 2 * shared;
}`,
    notes: [
      header,
      N(2, 'Declares pathTo, which fills path with the values from node down to target.', 'Both routes come from the same search, run once for p and once for q.', 'It returns true when target is in this subtree, leaving the route in path.', 'Building a parent map once would let both routes be read by walking up.', 'Recording a root-to-node route with backtracking.'),
      N(3, 'Checks whether the search stepped past a leaf.', 'An empty spot cannot be the target.', 'A comparison of node with null.', 'Checking children before each call would need two tests.', 'The base case of a tree recursion.'),
      N(4, 'Reports that the target is not here.', 'Nothing was added for an empty spot, so nothing needs undoing.', 'Returns false to the caller.', 'Returning null would read less clearly as a yes/no answer.', 'Ending a failed branch of a search.'),
      N(6, 'Adds this node to the route.', 'If the target is here or below, this node lies on the route.', 'push appends the value to path.', 'Adding values only on the way back up would give the route reversed.', 'Backtracking: choose, explore, undo on failure.'),
      N(7, 'Checks whether this node is the target.', 'The route is complete once the target is reached.', 'Values are distinct, so the value names the node.', 'Comparing node objects would work if targets were nodes.', 'The success test of a search.'),
      N(8, 'Reports success with the route in place.', 'Callers above must keep their values on the route too.', 'Returns true; no caller pops after a success.', 'Copying the route here is not needed.', 'Stopping a search on the first match.'),
      N(10, 'Searches the left side, then the right side only if needed.', 'The target lies in at most one of the two subtrees.', '|| skips the right call once the left call succeeds.', 'Two separate ifs do the same in more lines.', 'Trying alternatives in order.'),
      N(11, 'Checks whether a subtree held the target.', 'On success, this node must stay on the route.', 'found is true or false from the line above.', 'Returning found directly would skip the undo below on failure.', 'Deciding whether to keep or undo a choice.'),
      N(12, 'Passes the success upward.', 'The route is finished and must not be touched.', 'Returns true without popping.', 'Returning the route length here would mix two jobs.', 'Unwinding a successful search.'),
      N(14, 'Takes this node back off the route.', 'The target is not at or below this node.', 'pop removes the last value, which is this node\'s.', 'Giving each call its own copy of path avoids undoing but copies more.', 'The undo step of backtracking.'),
      N(15, 'Reports that the target is not below this node.', 'The caller will try its other side.', 'Returns false after the undo.', 'Returning a depth instead gives no extra help here.', 'Ending a failed branch of a search.'),
      N(17, 'Creates an empty route for p.', 'pathTo fills it with values from the root down to p.', 'An array passed in and filled by the helper.', 'Returning a fresh array from the helper also works.', 'An output parameter for a recursive helper.'),
      N(18, 'Creates an empty route for q.', 'The second route is compared with the first.', 'A separate array from pathP.', 'Reusing pathP would mix the two routes.', 'An output parameter for a recursive helper.'),
      N(19, 'Fills the route to p.', 'p is guaranteed to be in the tree, so the search always succeeds.', 'The returned true is not needed.', 'Checking the result would matter only if p could be missing.', 'Running a path search.'),
      N(20, 'Fills the route to q.', 'q is guaranteed to be in the tree as well.', 'A second full search from the root.', 'Searching for both in one walk is what the faster approach does.', 'Running a path search.'),
      N(21, 'Starts the count of shared values at zero.', 'The routes agree from the root down to the lowest common ancestor.', 'shared counts how many leading values match.', 'Counting from the ends fails because routes differ in length.', 'Measuring a common prefix.'),
      N(22, 'Keeps going while both routes still agree at position shared.', 'The first disagreement marks where p and q branch apart.', 'Length checks come first so no read goes past an end.', 'A for loop with a break does the same.', 'Finding the longest common prefix of two lists.'),
      N(23, 'Counts one more shared value.', 'Both routes pass through this node.', 'shared grows by one.', 'Remembering the shared value itself is not needed.', 'Advancing through a common prefix.'),
      N(25, 'Returns the number of edges between p and q.', 'Each route value after the shared part is one edge up from p or down to q.', 'Total values minus twice the shared count gives exactly those edges.', 'Adding the two depths minus twice the ancestor\'s depth is the same formula.', 'Tree distance from two root paths.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each search visits every node at most once and the comparison walks at most the tree height. The two routes and the call stack each hold up to n values on a line-shaped tree.' },
  },
  optimal: {
    name: 'One bottom-up walk reporting the distance to a target',
    idea: 'Each call reports how far below it the nearest of p or q is (0 if the node is one of them, -1 if neither is below). The node where both sides report a target is where the two paths meet, and the answer is the two depths plus the two edges into it; if a target itself has the other one below, the answer is that depth plus one.',
    watch: ['node.val', 'left', 'right', 'here', 'below', 'answer'],
    listing: `function solve({ root, p, q }) {
  if (p === q) {
    return 0;
  }
  let answer = -1;
  function reach(node) {
    if (node === null) {
      return -1;
    }
    const left = reach(node.left);
    const right = reach(node.right);
    const here = node.val === p || node.val === q;
    const below = Math.max(left, right);
    if (left >= 0 && right >= 0) {
      answer = left + right + 2;
    } else if (here && below >= 0) {
      answer = below + 1;
    } else if (here) {
      return 0;
    } else if (below >= 0) {
      return below + 1;
    }
    return -1;
  }
  reach(root);
  return answer;
}`,
    notes: [
      header,
      N(2, 'Checks whether p and q are the same node.', 'A node is zero edges from itself, and the walk below assumes two different targets.', 'A plain comparison of the two values.', 'Letting the walk handle it would need an extra case inside it.', 'Handling a trivial input before the main work.'),
      N(3, 'Returns 0 for the same node.', 'No edges separate a node from itself.', 'An early return skips the walk entirely.', 'Returning after the walk would give the same 0 but waste work.', 'Early exit on a trivial case.'),
      N(5, 'Starts the answer as -1, meaning not found yet.', 'The walk sets it once, at the node where the two paths join.', 'Distances are never negative, so -1 cannot be a real answer.', 'Returning the answer through the recursion needs a pair of values.', 'A shared result filled during a traversal.'),
      N(6, 'Declares reach, which returns how many edges below node the nearest target is, or -1.', 'A parent can turn its children\'s distances into its own by adding one.', 'The value is 0 when node itself is p or q.', 'Returning the depth of the target from the root would need the parent\'s depth too.', 'Post-order aggregation: children first, then the parent.'),
      N(7, 'Checks for an empty spot below a leaf.', 'Nothing is below an empty spot.', 'A comparison with null.', 'Checking children before each call would need two tests.', 'The base case of a tree recursion.'),
      N(8, 'Reports that no target is here.', '-1 means "none below", distinct from 0, which means "this node".', 'Returns -1 to the parent.', 'Returning Infinity also works but makes the sums awkward.', 'A sentinel for "not found".'),
      N(10, 'Asks the left subtree for its distance to a target.', 'The parent needs both sides before it can judge itself.', 'A recursive call that finishes the whole left subtree first.', 'Stopping early once the answer is set would save a little time.', 'Post-order: children before the node.'),
      N(11, 'Asks the right subtree for its distance to a target.', 'A target may be on either side, or one on each.', 'A recursive call on the right child.', 'The order of the two calls does not change the result.', 'Post-order: children before the node.'),
      N(12, 'Checks whether this node is p or q.', 'A target that has the other target below it is where the path turns.', 'A boolean from two comparisons.', 'A bitmask would also say which of the two it is.', 'Turning a membership test into a flag.'),
      N(13, 'Takes the distance from whichever side found a target.', 'At most one side has a target unless both do, which the next line handles.', 'Math.max skips the -1 of an empty side.', 'An if/else on left and right does the same in more lines.', 'Merging two optional results.'),
      N(14, 'Checks whether both sides found a target.', 'Then this node is where the paths from p and q meet.', 'Both distances must be 0 or more.', 'Comparing node values with an LCA found separately is the two-pass way.', 'Detecting the meeting point bottom up.'),
      N(15, 'Records the distance as left + right + 2.', 'Each side needs its own depth plus the one edge up into this node.', 'Adds the two reported distances and the two connecting edges.', 'Computing depths from the root and subtracting also works.', 'Combining two branch lengths at a join.'),
      N(16, 'Checks whether this node is a target with the other target below it.', 'Then the path runs straight down from here.', 'Taken only when the first branch was not.', 'Treating it like the both-sides case would miscount by one edge.', 'Handling an ancestor-descendant pair.'),
      N(17, 'Records the distance as the depth below plus one.', 'The other target is below + 1 edges under this node.', 'below is the child\'s report; +1 covers the edge to the child.', 'Returning it up instead of storing it would need a flag.', 'Measuring a straight vertical path.'),
      N(18, 'Checks whether this node is a target with nothing below it.', 'Its parent then sees a target at distance 0 on this side.', 'Taken only when no earlier branch was.', 'Merging this with line 16 would hide the different returns.', 'Reporting a found target upward.'),
      N(19, 'Reports that a target is right here.', 'The parent adds one edge to reach it.', 'Returns 0, the distance from a node to itself.', 'Returning 1 would shift every later count.', 'The leaf case of a distance report.'),
      N(20, 'Checks whether a target is somewhere below.', 'The distance must be passed on to the parent.', 'below is -1 when neither side found anything.', 'Testing left and right separately repeats the same idea.', 'Forwarding a result upward.'),
      N(21, 'Reports the target one edge further away.', 'From the parent\'s view the target is one more edge down.', 'Returns below + 1.', 'Storing depths in a map would also work but uses more memory.', 'Growing a distance on the way up.'),
      N(23, 'Reports that no target is below, or that the answer is already set.', 'Once the answer is recorded, ancestors must not combine it again.', 'Returns -1, the "nothing below" report.', 'Returning the distance again would let an ancestor count it twice.', 'Stopping a result from spreading further.'),
      N(25, 'Runs the walk over the whole tree.', 'The walk sets answer at the node where the two paths meet.', 'The returned value is not needed.', 'Using the returned value alone cannot tell both targets were seen.', 'Starting a traversal from the root.'),
      N(26, 'Returns the distance found.', 'Both values are in the tree, so the walk always sets it.', 'A plain return of the shared variable.', 'Returning the walk\'s result directly would give -1.', 'Reporting a result from a shared variable.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Every node is visited once with constant work. Only the call stack is used, as deep as the tree height h, which is n for a line-shaped tree.' },
  },
  teaching: {
    statement: 'You are given a binary tree whose node values are all different, and two values p and q that both belong to nodes of the tree. Return the distance between those two nodes: the number of edges on the path that joins them. p and q may be the same value, in which case the distance is 0.',
    inputFormat: 'tree: the node values written level by level, null for a missing child. p and q: values of nodes in the tree.',
    outputFormat: 'One whole number: the count of edges on the path between the two nodes.',
    intuition: 'The path between two nodes goes up from one of them to the lowest common ancestor and down to the other. So the distance is depth(p) + depth(q) − 2 × depth(ancestor). A bottom-up walk can measure both legs at the ancestor itself, without knowing any depths from the root.',
    bruteForce: 'Record the root route to p and to q, count how many values they share from the root, and return the two lengths minus twice that count. O(n) time and memory, with two searches.',
    optimal: 'One post-order walk in which each call returns the distance down to the nearest target. The node where both sides report one, or a target with the other below it, sets the answer. O(n) time and O(h) memory.',
    edgeCases: [
      'p equals q: the answer is 0.',
      'p is an ancestor of q: the path is a straight line down.',
      'A node value of 0 is allowed, so 0 must not be treated as "missing".',
      'A line-shaped tree: the recursion goes n levels deep.',
    ],
    mistakes: [
      'Adding the two branch distances without the two edges into the meeting node, which is off by two.',
      'Forgetting the case where one target is above the other.',
      'Letting an ancestor reuse the found distance, so the answer is counted again higher up.',
    ],
    hints: ['Where does the path between two nodes change from going up to going down?', 'If each subtree told its parent how far down the nearest target is, what would the meeting node see?'],
    interview: 'Say that the distance is the two depths minus twice the depth of the lowest common ancestor. Offer the two-route version, then the single walk that returns distances, and mention the p equals q case up front.',
  },
  examples: [
    { name: 'Paths meet at the root', raw: { tree: '20, 8, 31, 3, 11, 27, 40, null, null, 9', p: '9', q: '27' }, why: '9 is three edges below 20 and 27 is two, on opposite sides, so the distance is 5.' },
    { name: 'One above the other', raw: { tree: '20, 8, 31, 3, 11, 27, 40, null, null, 9', p: '8', q: '9' }, why: '9 is two edges straight below 8, so the distance is 2.' },
    { name: 'Same node', raw: { tree: '20, 8, 31, 3, 11', p: '11', q: '11' }, why: 'A node is zero edges from itself.' },
    { name: 'Value zero', raw: { tree: '0, 6, 14', p: '6', q: '14' }, why: 'The root holds 0, which is a real value; 6 and 14 are its children, two edges apart.' },
    { name: 'Line-shaped tree', raw: { tree: '1, 2, null, 3, null, 4', p: '4', q: '1' }, why: 'The root is a target and the other is three edges straight below, so the distance is 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const pool = Array.from({ length: 60 }, (_, i) => i);
    const take = (): number => {
      const at = randInt(rand, 0, pool.length - 1);
      const x = pool[at] ?? 0;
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
    const pick = (): number => all[randInt(rand, 0, all.length - 1)]?.val ?? root.val;
    const p = pick();
    const q = rand() < 0.1 ? p : pick();
    return { tree: writeLevelTree(root), p: S(p), q: S(q) };
  },
});
