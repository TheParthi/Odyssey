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
  'returns the value of the lowest node that has both p and q below it (or is one of them), or null when p or q is not in the tree',
  'root, p and q',
  'A plain function with a recursive helper inside keeps the shared answer visible without passing it around.',
  'Ancestor questions where the two names you are given may not both exist, such as two employees in an org chart that may have left.',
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
  const marked = [input.p, input.q, ...nums(v['path']), ...nums(v['pathP']), ...nums(v['pathQ'])]
    .map(idOf)
    .filter((x): x is number => x !== undefined);
  const output: number[][] = [];
  if (Array.isArray(v['pathP'])) output.push(nums(v['pathP']));
  if (Array.isArray(v['pathQ'])) output.push(nums(v['pathQ']));
  if (typeof v['answer'] === 'number') output.push([v['answer']]);
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current, visited: [...new Set(marked)], queue: [], output };
}

export const lowestCommonAncestorOfABinaryTreeII = problem<In, number | null>({
  id: 'lowest-common-ancestor-of-a-binary-tree-ii',
  title: 'Lowest Common Ancestor of a Binary Tree II',
  source: restCredit(383, 'Lowest Common Ancestor of a Binary Tree II', [
    tufPage('lowest-common-ancestor-of-a-binary-tree-ii', 'Lowest Common Ancestor of a Binary Tree II'),
    doocs(1644, 'Lowest Common Ancestor of a Binary Tree II'),
    leetcode('lowest-common-ancestor-of-a-binary-tree-ii', 1644, 'Lowest Common Ancestor of a Binary Tree II'),
  ]),
  family: 'tree',
  catalogueIds: ['t0383'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 8, 3, 11, null, 6. 1 to ${S(MAX_NODES)} distinct values from 1 to 99.` },
    { name: 'p', label: 'First value p', hint: 'A whole number from 1 to 99. It does not have to be in the tree.' },
    { name: 'q', label: 'Second value q', hint: 'A whole number from 1 to 99, different from p. It does not have to be in the tree either.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values 1–99; p and q are 1–99 and differ. (The original allows up to 10⁴ nodes with values up to ±10⁹; nine keep every path readable. Nodes are named by value, which works because values are distinct.)`,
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
    const p = intValue(raw['p'], 'p', 1, 99);
    if (!p.ok) return p;
    const q = intValue(raw['q'], 'q', 1, 99);
    if (!q.ok) return q;
    if (p.input === q.input) return err('q', 'q must be different from p.');
    return { ok: true, input: { root: t.input, p: p.input, q: q.input, shape } };
  },
  oracle({ shape, p, q }) {
    const parent = new Map<number, number | null>([[0, null]]);
    for (const s of shape) {
      if (s.left !== null) parent.set(s.left, s.id);
      if (s.right !== null) parent.set(s.right, s.id);
    }
    const a = shape.find((s) => s.value === p);
    const b = shape.find((s) => s.value === q);
    if (a === undefined || b === undefined) return null;
    const above = new Set<number>();
    for (let x: number | null = a.id; x !== null; x = parent.get(x) ?? null) above.add(x);
    let y: number | null = b.id;
    while (y !== null && !above.has(y)) y = parent.get(y) ?? null;
    return y === null ? null : (shape[y]?.value ?? null);
  },
  format: (o) => (o === null ? 'null' : S(o)),
  pic: picture,
  brute: {
    name: 'Record both root paths, then compare them',
    idea: 'Search the tree once for p and once for q, keeping the values on the way down from the root. If either search fails, the answer is null. Otherwise the two paths agree for a while and then split; the last value they share is the lowest common ancestor.',
    watch: ['node.val', 'target', 'path', 'found', 'pathP', 'pathQ', 'foundP', 'foundQ', 'i'],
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
  const foundP = pathTo(root, p, pathP);
  const foundQ = pathTo(root, q, pathQ);
  if (!foundP || !foundQ) {
    return null;
  }
  let i = 0;
  while (i + 1 < pathP.length && i + 1 < pathQ.length && pathP[i + 1] === pathQ[i + 1]) {
    i++;
  }
  return pathP[i];
}`,
    notes: [
      header,
      N(2, 'Declares pathTo, which looks for target below node and fills path with the route to it.', 'The answer comes from comparing two root-to-node routes, so a helper that records one route is needed.', 'It returns true when found; path then holds every value from the root down to target.', 'A parent map built in one pass would also give the routes, walking upward instead of searching down.', 'Recording the route to a node during a depth-first search.'),
      N(3, 'Checks whether the search has stepped past a leaf.', 'An empty spot cannot hold the target and has no children to search.', 'A comparison of node with null.', 'Checking both children for null before each call spreads the same test over two places.', 'The base case of nearly every tree recursion.'),
      N(4, 'Reports that the target is not here.', 'Nothing was pushed for an empty spot, so there is nothing to undo.', 'Returns false to the caller, which then tries its other side.', 'Returning null instead of false would work but reads less clearly as a yes/no answer.', 'Ending a failed branch of a search.'),
      N(6, 'Adds this node to the route being built.', 'If the target is here or below, this node is part of the route from the root.', 'push puts the value at the end of the path array.', 'Building the route only on success, while returning, would give it in reverse order.', 'Backtracking: add a choice, explore, then remove it if it failed.'),
      N(7, 'Checks whether this node is the target.', 'The search stops as soon as the target is reached.', 'Values are distinct, so comparing values identifies the node.', 'Comparing node objects would work if the target were given as a node.', 'The success test of a search.'),
      N(8, 'Reports success, leaving the route in path.', 'The route from the root to the target is now complete.', 'Returns true; every caller above also returns true without popping.', 'Throwing to stop the search early is possible but harder to follow.', 'Stopping a search on the first match.'),
      N(10, 'Searches the left subtree, and the right one only if the left failed.', 'The target can be in at most one of the two subtrees.', 'The || operator skips the right call when the left already found it.', 'Two separate if statements would do the same in more lines.', 'Trying alternatives in order until one works.'),
      N(11, 'Checks whether either subtree held the target.', 'On success this node must stay in the route.', 'found is the boolean from the line above.', 'Returning found directly would skip the pop below, so the test is needed.', 'Deciding whether to keep or undo a choice.'),
      N(12, 'Passes the success up to the caller.', 'The route is complete and must not be changed on the way back up.', 'Returns true without touching path.', 'Copying path here would waste work; it is already correct.', 'Unwinding a successful search.'),
      N(14, 'Removes this node from the route.', 'The target is not at or below this node, so it is not part of the route.', 'pop removes the last value, which is this node\'s.', 'Using a fresh copy of path for each call avoids undoing but copies a lot.', 'The undo step of backtracking.'),
      N(15, 'Reports that the target is not below this node.', 'The caller must try its other child or give up too.', 'Returns false after the undo above.', 'Returning the depth of failure gives no extra help here.', 'Ending a failed branch of a search.'),
      N(17, 'Creates an empty route for p.', 'pathTo fills it with the values from the root down to p.', 'An empty array that the helper pushes to.', 'Returning a new array from the helper would also work but copies more.', 'Preparing an output parameter for a recursive helper.'),
      N(18, 'Creates an empty route for q.', 'The second search needs its own route to compare with the first.', 'A second empty array.', 'Reusing pathP would mix the two routes together.', 'Preparing an output parameter for a recursive helper.'),
      N(19, 'Searches for p and records whether it exists.', 'Unlike the classic version, p may be missing from the tree.', 'foundP is true only when the search reached a node with value p.', 'Assuming p exists, as the classic problem does, would give a wrong answer here.', 'Checking that an input really occurs before using it.'),
      N(20, 'Searches for q and records whether it exists.', 'q may be missing too, and both must exist for an answer.', 'foundQ is true only when the search reached q.', 'Stopping early when foundP is false would save one search.', 'Checking that an input really occurs before using it.'),
      N(21, 'Checks whether either value is missing.', 'The problem asks for null unless both p and q are in the tree.', 'Either boolean being false makes the condition true.', 'Checking each separately with two ifs gives the same result.', 'Validating preconditions before the main work.'),
      N(22, 'Returns null because a value is missing.', 'Without both nodes there is no common ancestor to report.', 'Returns null straight away.', 'Returning the node that was found would be the classic version\'s mistake.', 'An early exit on a failed precondition.'),
      N(24, 'Starts at index 0, the root, which both routes share.', 'Both routes start at the root, so index 0 always matches.', 'i marks the deepest index known to be shared.', 'Starting at -1 would need an extra check before reading the arrays.', 'Walking two sequences in step.'),
      N(25, 'Keeps going while both routes continue and still agree one step deeper.', 'The routes agree from the root down to the split; the last shared value is the answer.', 'The bounds checks come first so the array reads never go past an end.', 'A for loop with a break would do the same.', 'Finding the longest common prefix of two lists.'),
      N(26, 'Moves one level deeper on both routes.', 'They still agree at index i + 1, so that node is a deeper common ancestor.', 'i grows by one, so the next pass compares one level lower.', 'Storing the shared value each time would also work.', 'Advancing through a common prefix.'),
      N(28, 'Returns the deepest value the two routes share.', 'That node is above both p and q and no deeper node is.', 'pathP[i] equals pathQ[i] by the loop\'s rule.', 'Returning pathQ[i] gives the same value.', 'Reading the answer off a common prefix.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each search visits every node at most once and the comparison walks at most the tree height. The two routes and the call stack each hold up to n values on a tree shaped like a line.' },
  },
  optimal: {
    name: 'One post-order count of targets',
    idea: 'Walk the tree once, bottom up. Each call returns how many of p and q lie in its subtree (0, 1 or 2). The first node whose count reaches 2 is the lowest one holding both; if the count never reaches 2, one of them is missing and the answer stays null.',
    watch: ['node.val', 'left', 'right', 'here', 'total', 'answer'],
    listing: `function solve({ root, p, q }) {
  let answer = null;
  function count(node) {
    if (node === null) {
      return 0;
    }
    const left = count(node.left);
    const right = count(node.right);
    const here = node.val === p || node.val === q ? 1 : 0;
    const total = left + right + here;
    if (total === 2 && answer === null) {
      answer = node.val;
    }
    return total;
  }
  count(root);
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the answer as null, meaning not found yet.', 'If p or q is missing, no node ever sees both, and null is the required answer.', 'Any count call may set it once.', 'Returning the answer from the helper as a pair is possible but bulkier.', 'A shared result variable filled during a traversal.'),
      N(3, 'Declares count, which returns how many of p and q are in node\'s subtree.', 'A subtree holding both is a common ancestor; the lowest one is the first found bottom up.', 'Each call answers 0, 1 or 2 from its children\'s answers plus itself.', 'The classic version returns a node instead of a count, but then cannot tell that one target is missing.', 'Post-order aggregation: children first, then the parent.'),
      N(4, 'Checks for an empty spot below a leaf.', 'An empty subtree holds no targets.', 'A comparison with null.', 'Skipping calls on null children would need two extra checks.', 'The base case of a tree recursion.'),
      N(5, 'Returns 0 targets for an empty subtree.', 'Nothing is stored there, so nothing is counted.', 'The number 0 is added by the parent.', 'Returning null would force the parent to convert it.', 'The neutral value of a sum.'),
      N(7, 'Counts the targets in the left subtree.', 'The parent needs the totals of both sides before judging itself.', 'A recursive call that finishes the whole left subtree first.', 'Stopping early once the answer is set would save a little time.', 'Post-order: visit children before the node.'),
      N(8, 'Counts the targets in the right subtree.', 'Both sides together say how many targets lie below this node.', 'A recursive call on the right child.', 'The order of the two calls does not change the result.', 'Post-order: visit children before the node.'),
      N(9, 'Counts 1 if this node is p or q, otherwise 0.', 'A node can be its own ancestor, so it counts towards its own total.', 'A conditional expression; values are distinct so at most one test is true.', 'Two separate ifs adding 1 each would also work.', 'Turning a yes/no test into a number.'),
      N(10, 'Adds up the targets found here and below.', 'A total of 2 means both p and q are inside this subtree.', 'A plain sum of three small numbers.', 'A bitmask (1 for p, 2 for q) would tell which one was found.', 'Combining child results in a post-order walk.'),
      N(11, 'Checks whether this is the first node holding both targets.', 'Post-order reaches the lowest such node first; every ancestor above also has total 2 and must not overwrite it.', 'Both conditions must be true; answer is still null only for the first one.', 'Returning a special marker upward instead of a count is another way to stop overwrites.', 'Keeping only the first match in a bottom-up scan.'),
      N(12, 'Records this node as the lowest common ancestor.', 'It is the deepest node whose subtree holds both values.', 'Stores the node\'s value, which names it because values are distinct.', 'Storing the node object would also work and is what the original asks for.', 'Saving a result found during a traversal.'),
      N(14, 'Passes the target count up to the parent.', 'The parent needs it to compute its own total.', 'Returns 0, 1 or 2.', 'Returning only a boolean would lose the difference between one and two targets.', 'The return of a post-order aggregation.'),
      N(16, 'Runs the count over the whole tree.', 'This single walk visits every node and sets answer when both targets exist.', 'The returned total is not needed; answer already says everything.', 'Checking the returned total equals 2 would be a second way to detect a missing value.', 'Starting a traversal from the root.'),
      N(17, 'Returns the answer, or null if p or q never appeared.', 'answer is set only when some subtree held both values.', 'null stays when the total at the root was below 2.', 'Throwing an error for a missing value would not match the problem.', 'Reporting a result from a shared variable.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every node is visited exactly once with constant work. The call stack is as deep as the tree, which is n for a tree shaped like a line.' },
  },
  teaching: {
    statement: 'You are given a binary tree whose node values are all different, and two different values p and q. Find the lowest node that has both p and q in its subtree, where a node counts as being in its own subtree. Unlike the classic version, p or q might not appear in the tree at all; in that case return null.',
    inputFormat: 'tree: the node values written level by level, null for a missing child. p and q: two different whole numbers.',
    outputFormat: 'The value of the lowest common ancestor, or the word null when p or q is not in the tree.',
    intuition: 'The classic trick returns as soon as it meets p or q, so it never checks whether the other value exists. Counting instead fixes that: a subtree holding both values has a count of 2, and the first such subtree met bottom up is rooted at the answer. If the count never reaches 2, one value is missing.',
    bruteForce: 'Find the route from the root to p and the route to q; if either search fails return null, otherwise return the last value the two routes share. O(n) time, O(n) memory for the routes, two passes.',
    optimal: 'A single post-order walk where each call returns how many of p and q are below it; the first node with a count of 2 is the answer. O(n) time, O(h) call stack.',
    edgeCases: [
      'A single-node tree whose value is p, with q absent: the answer is null, not the root.',
      'p is an ancestor of q: p itself is the answer, because a node is in its own subtree.',
      'Neither value is in the tree: null.',
      'A tree shaped like a line: the recursion goes n levels deep.',
    ],
    mistakes: [
      'Reusing the classic early-return solution, which returns p when q is missing instead of null.',
      'Letting an ancestor overwrite the answer: every node above the lowest common ancestor also sees both values.',
      'Forgetting that a node can be its own ancestor, which breaks the case where p is above q.',
    ],
    hints: ['What does the classic solution return when only p is in the tree, and why is that wrong here?', 'If each call reported how many of the two values it found below, which node would see the number 2 first?'],
    interview: 'Ask whether p and q are guaranteed to exist; here they are not, so say why the classic early return fails. Offer the two-path version first, then the single counting walk, and mention the O(h) recursion depth.',
  },
  examples: [
    { name: 'Two leaves under one parent', raw: { tree: '8, 3, 11, 1, 6, null, 14, null, null, 4, 7', p: '4', q: '7' }, why: 'Both routes run 8 → 3 → 6 and then split, so the answer is 6, two levels below the root.' },
    { name: 'One value missing', raw: { tree: '8, 3, 11, 1, 6, null, 14, null, null, 4, 7', p: '4', q: '50' }, why: '50 is not in the tree, so the answer is null even though 4 is found.' },
    { name: 'p is above q', raw: { tree: '8, 3, 11, 1, 6, null, 14', p: '3', q: '6' }, why: '3 is the parent of 6, and a node counts as its own ancestor, so the answer is 3.' },
    { name: 'Single node', raw: { tree: '5', p: '5', q: '9' }, why: 'The smallest tree: 5 exists but 9 does not, so null.' },
    { name: 'Opposite sides of the root', raw: { tree: '20, 10, 30, null, 15, 25', p: '15', q: '25' }, why: 'The routes share only the root, so the answer is 20.' },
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
    const pick = (): number => values[randInt(rand, 0, values.length - 1)] ?? 1;
    const p = rand() < 0.85 ? pick() : take();
    let q = rand() < 0.75 ? pick() : take();
    if (q === p) q = take();
    return { tree: writeLevelTree(root), p: S(p), q: S(q) };
  },
});
