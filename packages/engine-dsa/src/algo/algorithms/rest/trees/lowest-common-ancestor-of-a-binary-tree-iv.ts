import type { Parsed, Viz } from '../../../types.js';
import { err, intList, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, leetcode, nums, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: TreeNode;
  readonly nodes: number[];
  /** The tree in level order, for the picture and the oracle. */
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;

const header = solveNote(
  'returns the value of the lowest node that has every listed node in its subtree',
  'root and nodes (the values of the nodes to cover)',
  'A plain function with a recursive helper is enough; a set of target values is the only extra structure.',
  'Finding the smallest shared folder of several files, or the closest manager shared by a whole group of people.',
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
  const ids = new Map(order.map((n, k) => [n, k] as const));
  return order.map((n, k) => ({
    id: k,
    value: n.val,
    left: n.left === null ? null : (ids.get(n.left) ?? null),
    right: n.right === null ? null : (ids.get(n.right) ?? null),
  }));
}

function picture(v: Vars, input: In): Viz {
  const idOf = (x: number): number | undefined => input.shape.find((s) => s.value === x)?.id;
  const val = v['node.val'];
  const current = typeof val === 'number' ? (idOf(val) ?? null) : null;
  const marked = input.nodes.map(idOf).filter((x): x is number => x !== undefined);
  const output: number[][] = [];
  if (Array.isArray(v['path'])) output.push(nums(v['path']));
  if (Array.isArray(v['common'])) output.push(nums(v['common']));
  for (const k of ['left', 'right']) {
    const x = v[k];
    if (typeof x === 'number') output.push([x]);
  }
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current, visited: marked, queue: [], output };
}

export const lowestCommonAncestorOfABinaryTreeIV = problem<In, number>({
  id: 'lowest-common-ancestor-of-a-binary-tree-iv',
  title: 'Lowest Common Ancestor of a Binary Tree IV',
  source: restCredit(417, 'Lowest Common Ancestor of a Binary Tree IV', [
    tufPage('lowest-common-ancestor-of-a-binary-tree-iv', 'Lowest Common Ancestor of a Binary Tree IV'),
    doocs(1676, 'Lowest Common Ancestor of a Binary Tree IV'),
    leetcode('lowest-common-ancestor-of-a-binary-tree-iv', 1676, 'Lowest Common Ancestor of a Binary Tree IV'),
  ]),
  family: 'tree',
  catalogueIds: ['t0417'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 20, 9, 31, 4, 12. 1 to ${S(MAX_NODES)} distinct values from 1 to 99.` },
    { name: 'nodes', label: 'Nodes to cover', hint: 'Values of nodes in the tree, separated by commas: 4, 12. At least one, no repeats, each must be in the tree.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values 1–99; 1 to ${S(MAX_NODES)} listed nodes, all different and all in the tree. (The original allows up to 10⁴ nodes with values up to ±10⁹; nodes are named by value here, which works because values are distinct.)`,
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
    const list = intList(raw['nodes'], 'nodes', { min: 1, max: MAX_NODES, lo: 1, hi: 99 });
    if (!list.ok) return list;
    const listed = new Set<number>();
    for (const x of list.input) {
      if (listed.has(x)) return err('nodes', `${S(x)} is listed twice; each node may be listed once.`);
      if (!seen.has(x)) return err('nodes', `${S(x)} is not a value in the tree; every listed node must exist.`);
      listed.add(x);
    }
    return { ok: true, input: { root: t.input, nodes: list.input, shape } };
  },
  oracle({ shape, nodes }) {
    const parent = new Map<number, number>();
    const depth = new Map<number, number>([[0, 0]]);
    for (const s of shape) {
      const d = depth.get(s.id) ?? 0;
      for (const c of [s.left, s.right]) {
        if (c === null) continue;
        parent.set(c, s.id);
        depth.set(c, d + 1);
      }
    }
    const ancestors = (id: number): Set<number> => {
      const out = new Set<number>();
      let x: number | undefined = id;
      while (x !== undefined) {
        out.add(x);
        x = parent.get(x);
      }
      return out;
    };
    const ids = nodes.map((v) => shape.find((s) => s.value === v)?.id ?? 0);
    let shared = ancestors(ids[0] ?? 0);
    for (const id of ids.slice(1)) {
      const mine = ancestors(id);
      shared = new Set([...shared].filter((x) => mine.has(x)));
    }
    let best = 0;
    for (const x of shared) if ((depth.get(x) ?? 0) > (depth.get(best) ?? 0)) best = x;
    return shape[best]?.value ?? 0;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Intersect the root paths one target at a time',
    idea: 'For each listed value, record the path of values from the root down to it. The lowest common ancestor is the last value that every path shares, so keep a running common prefix and shorten it against each new path. Each target needs its own full search of the tree.',
    watch: ['node.val', 'target', 'path', 'found', 'common', 'k'],
    listing: `function solve({ root, nodes }) {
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
  let common = null;
  for (const target of nodes) {
    const path = [];
    pathTo(root, target, path);
    if (common === null) {
      common = path;
    } else {
      let k = 0;
      while (k < common.length && k < path.length && common[k] === path[k]) {
        k++;
      }
      common = common.slice(0, k);
    }
  }
  return common[common.length - 1];
}`,
    notes: [
      header,
      N(2, 'Declares pathTo, which searches below node for target and fills path with the route to it.', 'Comparing root-to-target routes is how this approach finds shared ancestors.', 'It returns true when found, and path then lists the values from the root to target.', 'A parent map built once would give every route by walking upward instead.', 'Recording a route during a depth-first search.'),
      N(3, 'Checks whether the search stepped past a leaf.', 'An empty spot holds no target and has nothing below it.', 'A comparison with null.', 'Testing children for null before each call spreads the same check around.', 'The base case of a tree recursion.'),
      N(4, 'Reports that the target is not on this branch.', 'Nothing was pushed here, so nothing needs undoing.', 'Returns false to the caller.', 'Returning null would read less clearly as a yes or no.', 'Ending a failed branch of a search.'),
      N(6, 'Adds this node to the route being built.', 'If the target is here or below, this node lies on its route from the root.', 'push appends the value to path.', 'Building the route while returning would give it backwards.', 'Backtracking: add, explore, undo on failure.'),
      N(7, 'Checks whether this node is the target.', 'The search can stop as soon as it is found.', 'Values are distinct, so comparing values identifies the node.', 'Comparing node objects would work if targets were given as nodes, as in the original.', 'The success test of a search.'),
      N(8, 'Reports success with the route complete.', 'path now runs from the root to the target.', 'Returns true; callers above keep their values in path.', 'Throwing to stop the search is possible but harder to read.', 'Stopping a search at the first match.'),
      N(10, 'Searches the left side, and the right side only if the left failed.', 'The target sits in at most one of the two subtrees.', 'The || operator skips the right call once the left succeeds.', 'Two ifs in a row would do the same in more lines.', 'Trying alternatives until one works.'),
      N(11, 'Checks whether either side held the target.', 'On success this node must stay in the route.', 'found is the result of the line above.', 'Returning found right away would skip the pop that a failure needs.', 'Choosing between keeping and undoing a step.'),
      N(12, 'Passes the success up to the caller.', 'The route is finished and must not change on the way up.', 'Returns true without touching path.', 'Copying the route here would waste work.', 'Unwinding a successful search.'),
      N(14, 'Removes this node from the route.', 'The target is not at or below it, so it is not on the route.', 'pop drops the last value, which is this node\'s.', 'Copying path for every call avoids undoing but costs memory.', 'The undo step of backtracking.'),
      N(15, 'Reports that the target is not below this node.', 'The caller must try elsewhere.', 'Returns false after the undo.', 'Returning more detail would not help the caller.', 'Ending a failed branch of a search.'),
      N(17, 'Starts with no shared route yet.', 'The first target\'s route becomes the starting shared route.', 'null marks that no route has been seen.', 'Starting from the first target outside the loop avoids the null check.', 'Folding a list of values into one result.'),
      N(18, 'Takes each listed value in turn.', 'Every target must lie below the answer, so each route trims the shared part.', 'A for...of loop over the nodes array.', 'Searching once for all targets together is what the optimal approach does.', 'Processing a list one item at a time.'),
      N(19, 'Creates an empty route for this target.', 'pathTo fills it during the search.', 'A new array each pass, so routes do not mix.', 'Reusing one array would need clearing between targets.', 'Preparing an output parameter.'),
      N(20, 'Searches the tree for this target and records its route.', 'Every listed value exists, so the search always succeeds.', 'The returned true is not needed and is ignored.', 'Checking the result would matter only if targets could be missing.', 'Running a helper for its side effect.'),
      N(21, 'Checks whether this is the first route seen.', 'The first route is the shared part so far, with nothing to compare against.', 'A comparison with null.', 'Seeding common before the loop would remove this branch.', 'Handling the first item of a fold.'),
      N(22, 'Takes the first route as the shared route.', 'Everything on it is an ancestor of the first target, including the target itself.', 'A plain assignment of the array.', 'Copying the array is unnecessary because path is not reused.', 'Seeding a fold with its first value.'),
      N(24, 'Starts comparing the two routes at the root.', 'Both routes begin at the root, so they agree for at least one step.', 'k counts how many leading values agree.', 'Starting at 1 would skip a check that is always true.', 'Walking two sequences side by side.'),
      N(25, 'Keeps going while both routes continue and agree at position k.', 'The shared ancestors are exactly the values both routes have in common at the start.', 'Bounds are checked first so no read goes past an end.', 'A for loop with a break expresses the same scan.', 'Finding a common prefix of two lists.'),
      N(26, 'Moves to the next position on both routes.', 'They still agree at k, so that node is shared by every route so far.', 'k grows by one and the condition is checked again.', 'Recording the shared value each pass is also possible.', 'Advancing through a common prefix.'),
      N(28, 'Cuts the shared route down to the part this target also shares.', 'A node is a common ancestor only if it is on every route.', 'slice keeps the first k values.', 'Setting common.length = k would trim it in place.', 'Narrowing a running answer with each new item.'),
      N(31, 'Returns the deepest value on the shared route.', 'It is below every other common ancestor, so it is the lowest one.', 'The last element of common; the root is always on it, so it is never empty.', 'Tracking the deepest index during the loop gives the same result.', 'Reading the answer off a common prefix.'),
    ],
    complexity: { time: 'O(n × m)', space: 'O(n)', reason: 'Each of the m targets needs its own search of up to n nodes, plus a comparison as long as the tree height. The routes and the call stack hold up to n values.' },
  },
  optimal: {
    name: 'One walk with a set of targets',
    idea: 'Put the targets in a set. Walk the tree once: a call returns a value when its subtree holds at least one target. A target node returns itself straight away, since anything below it is covered by it. A node that hears back from both sides is where targets on the two sides meet, so it is the answer for that subtree.',
    watch: ['targets', 'node.val', 'left', 'right'],
    listing: `function solve({ root, nodes }) {
  const targets = new Set(nodes);
  function dfs(node) {
    if (node === null) {
      return null;
    }
    if (targets.has(node.val)) {
      return node.val;
    }
    const left = dfs(node.left);
    const right = dfs(node.right);
    if (left !== null && right !== null) {
      return node.val;
    }
    return left !== null ? left : right;
  }
  return dfs(root);
}`,
    notes: [
      header,
      N(2, 'Puts every listed value into a set.', 'Each visited node must be checked against the list quickly.', 'Set.has answers in constant time instead of scanning the list.', 'Scanning the list at every node would cost O(m) per node.', 'Turning a list into a lookup table before a traversal.'),
      N(3, 'Declares dfs(node), which returns the covering ancestor of the targets in node\'s subtree, or null if there are none.', 'Each subtree\'s answer is built from its two children\'s answers.', 'Values are returned, not nodes; values are distinct so they name nodes.', 'Counting targets per subtree, then searching for the lowest full count, is another way.', 'The classic lowest-common-ancestor recursion, widened to many targets.'),
      N(4, 'Checks for an empty spot below a leaf.', 'An empty subtree holds no targets.', 'A comparison with null.', 'Testing children before calling would need two checks per node.', 'The base case of a tree recursion.'),
      N(5, 'Reports no targets here.', 'The parent treats null as "nothing found on this side".', 'Returns null, which the parent reads as an empty side.', 'Returning 0 could clash with a real value in another version.', 'The neutral answer of a search.'),
      N(7, 'Checks whether this node is one of the targets.', 'Every target listed below it is already covered by this node, since a node is its own ancestor.', 'Set.has with the node\'s value.', 'Searching further below would find nothing that changes the answer for this subtree.', 'Stopping early when the current node settles the question.'),
      N(8, 'Returns this node as the answer for its subtree.', 'The lowest node covering all targets in this subtree is this node itself.', 'Returns node.val without visiting the children.', 'Visiting the children anyway would only waste time.', 'Early return in a tree search.'),
      N(10, 'Finds the covering node of the targets in the left subtree.', 'The parent needs both sides before deciding.', 'A recursive call; null means the left side has no targets.', 'The order of the two calls does not matter.', 'Post-order: children first.'),
      N(11, 'Finds the covering node of the targets in the right subtree.', 'Targets may lie on both sides of this node.', 'A recursive call on the right child.', 'Skipping it once the left has an answer would miss targets on the right.', 'Post-order: children first.'),
      N(12, 'Checks whether targets were found on both sides.', 'If so, this node is the lowest one above both groups.', 'Both answers must be non-null.', 'A count of targets per side would answer the same question.', 'Detecting the split point of two groups.'),
      N(13, 'Returns this node as the meeting point.', 'No lower node has targets on both sides of it.', 'Returns node.val.', 'Returning one of the children\'s answers would lose the other side.', 'Reporting a lowest common ancestor.'),
      N(15, 'Passes up whichever side found targets, or null if neither did.', 'All targets in this subtree are on one side, so that side\'s answer covers them.', 'A conditional expression picks left if it is not null, otherwise right.', 'left ?? right reads the same but is shorter.', 'Forwarding a single child\'s result upward.'),
      N(17, 'Runs the walk from the root and returns its answer.', 'Every listed value is in the tree, so the root\'s answer covers them all.', 'dfs(root) is never null because the list is not empty.', 'Checking for null would matter only if targets could be missing.', 'Starting a recursion and returning its result.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Building the set costs O(m); the walk visits each node at most once with a constant-time set lookup. The set holds m values and the call stack up to n frames.' },
  },
  teaching: {
    statement: 'You are given a binary tree with all node values different, and a list of values naming some of its nodes (all present, none repeated). Return the lowest node that has every listed node in its subtree, where a node counts as being in its own subtree.',
    inputFormat: 'tree: the node values written level by level, null for a missing child. nodes: the values of the nodes to cover, separated by commas.',
    outputFormat: 'One number: the value of the lowest node that has every listed node below it or is one of them.',
    intuition: 'The two-node trick still works with many targets. A target node answers for its whole subtree, because anything below it is covered by it. A node that hears targets from both its left and its right is where the groups meet; a node that hears from one side just passes that answer up.',
    bruteForce: 'Find the root path to every target and keep the longest prefix all paths share; its last value is the answer. O(n × m) time for the m searches, O(n) memory.',
    optimal: 'Load the targets into a set and run the classic lowest-common-ancestor recursion once, treating any target as a hit. O(n + m) time and memory.',
    edgeCases: [
      'Only one listed node: the answer is that node itself.',
      'One listed node is an ancestor of all the others: it is the answer.',
      'Every node of the tree is listed: the answer is the root.',
      'A single-node tree with that node listed: the answer is the root.',
    ],
    mistakes: [
      'Running a two-node lowest-common-ancestor search once per pair, which is slower and easy to combine wrongly.',
      'Scanning the list at every node instead of using a set, which turns O(n + m) into O(n × m).',
      'Continuing below a target node, which can return a deeper node than the answer when targets sit below other targets.',
    ],
    hints: ['If a node is itself one of the targets, does anything below it change the answer for its subtree?', 'How does the two-node recursion decide that a node is the meeting point, and does that rule care how many targets there are?'],
    interview: 'Confirm that every listed node exists, which allows the early return at a target. Start from the two-node recursion, swap the equality test for a set lookup, and state O(n + m). The path-intersection idea is a fine brute force to mention first.',
  },
  examples: [
    { name: 'Two leaves under one parent', raw: { tree: '20, 9, 31, 4, 12, 25, 40, null, null, 10, 15', nodes: '10, 15' }, why: '10 and 15 are the two children of 12, so 12 is the answer.' },
    { name: 'Three nodes across the root', raw: { tree: '20, 9, 31, 4, 12, 25, 40, null, null, 10, 15', nodes: '10, 40, 25' }, why: 'Targets sit on both sides of the root, so the answer is the root, 20.' },
    { name: 'A target above another', raw: { tree: '20, 9, 31, 4, 12, 25, 40, null, null, 10, 15', nodes: '9, 15' }, why: '9 is an ancestor of 15, so 9 covers both and is the answer.' },
    { name: 'One listed node', raw: { tree: '20, 9, 31, 4, 12', nodes: '31' }, why: 'A single target is its own lowest common ancestor.' },
    { name: 'Skewed tree', raw: { tree: '6, 5, null, 4, null, 3', nodes: '3, 5' }, why: 'A tree shaped like a line: 5 is above 3, so the answer is 5.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const pool = Array.from({ length: 40 }, (_, k) => k + 1);
    const take = (): number => {
      const at = randInt(rand, 0, pool.length - 1);
      const x = pool[at] ?? 1;
      pool.splice(at, 1);
      return x;
    };
    const root: TreeNode = { val: take(), left: null, right: null };
    const all: TreeNode[] = [root];
    const line = rand() < 0.2;
    for (let k = 1; k < n; k++) {
      const node: TreeNode = { val: take(), left: null, right: null };
      const open = line ? all.slice(-1) : all.filter((x) => x.left === null || x.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    const values = all.map((x) => x.val);
    const m = randInt(rand, 1, Math.min(4, n));
    const chosen: number[] = [];
    while (chosen.length < m) {
      const x = values[randInt(rand, 0, values.length - 1)] ?? 1;
      if (!chosen.includes(x)) chosen.push(x);
    }
    return { tree: writeLevelTree(root), nodes: chosen.join(', ') };
  },
});
