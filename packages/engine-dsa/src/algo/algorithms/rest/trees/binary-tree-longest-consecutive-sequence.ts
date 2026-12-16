import type { Parsed, Viz } from '../../../types.js';
import { err, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: TreeNode;
  /** The tree in level order, for the picture and the oracle. */
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;

const header = solveNote(
  'returns the number of nodes on the longest downward path whose values go up by exactly 1 at each step',
  'root',
  'A plain function with a recursive helper is enough; the helper updates one shared best value.',
  'Finding the longest run of steady growth along parent-to-child links, such as version numbers handed down a family of builds.',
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
  const val = v['node.val'];
  const current = typeof val === 'number' ? (input.shape.find((s) => s.value === val)?.id ?? null) : null;
  const output: number[][] = [];
  for (const k of ['run', 'length', 'best', 'answer']) {
    const x = v[k];
    if (typeof x === 'number') output.push([x]);
  }
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current, visited: current === null ? [] : [current], queue: [], output };
}

export const binaryTreeLongestConsecutiveSequence = problem<In, number>({
  id: 'binary-tree-longest-consecutive-sequence',
  title: 'Binary Tree Longest Consecutive Sequence',
  source: restCredit(399, 'Binary Tree Longest Consecutive Sequence', [
    tufPage('binary-tree-longest-consecutive-sequence', 'Binary Tree Longest Consecutive Sequence'),
    doocs(298, 'Binary Tree Longest Consecutive Sequence'),
    leetcode('binary-tree-longest-consecutive-sequence', 298, 'Binary Tree Longest Consecutive Sequence'),
  ]),
  family: 'tree',
  catalogueIds: ['t0399'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 4, 5, 2, 6, null, 3. 1 to ${S(MAX_NODES)} distinct values from -99 to 99.` },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values from -99 to 99. (The original allows up to 3 × 10⁴ nodes with values from -3 × 10⁴ to 3 × 10⁴, repeats allowed; here values are distinct so the picture can name each node by its value.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: -99, hi: 99 });
    if (!t.ok) return t;
    if (t.input === null) return err('tree', 'The tree needs at least one node.');
    const shape = shapeOf(t.input);
    const seen = new Set<number>();
    for (const s of shape) {
      if (seen.has(s.value)) return err('tree', `${S(s.value)} appears twice; every node needs its own value here.`);
      seen.add(s.value);
    }
    return { ok: true, input: { root: t.input, shape } };
  },
  oracle({ shape }) {
    const run = new Map<number, number>([[0, 1]]);
    let best = 0;
    for (const s of shape) {
      const r = run.get(s.id) ?? 1;
      best = Math.max(best, r);
      for (const c of [s.left, s.right]) {
        if (c === null) continue;
        const child = shape[c];
        run.set(c, child !== undefined && child.value === s.value + 1 ? r + 1 : 1);
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Start a fresh chain at every node',
    idea: 'Visit every node and, from each one, measure the longest chain going down where each child is exactly one more than its parent. Keep the longest chain found. Chains are measured again from every starting point, so a long line of consecutive values is walked many times over.',
    watch: ['node.val', 'best', 'length', 'answer', 'stack.length'],
    listing: `function solve({ root }) {
  function chainFrom(node) {
    let best = 1;
    if (node.left !== null && node.left.val === node.val + 1) {
      best = Math.max(best, 1 + chainFrom(node.left));
    }
    if (node.right !== null && node.right.val === node.val + 1) {
      best = Math.max(best, 1 + chainFrom(node.right));
    }
    return best;
  }
  let answer = 0;
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    const length = chainFrom(node);
    answer = Math.max(answer, length);
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Declares chainFrom, the length of the longest consecutive chain that starts at node and goes down.', 'The brute force asks this question once for every node in the tree.', 'It follows only children whose value is exactly one more than the current node.', 'Passing the length down instead of returning it up is what the optimal approach does.', 'Measuring the best path that starts at a fixed node.'),
      N(3, 'Starts with a chain of length 1: the node by itself.', 'A single node is always a valid chain, so no answer is ever below 1.', 'best is a local running maximum for this call.', 'Starting at 0 and adding 1 at the end gives the same result.', 'A running maximum with a safe starting value.'),
      N(4, 'Checks whether the left child continues the chain.', 'A chain may step down to a child only when that child is exactly one larger.', 'The null test comes first so node.left.val is read only when the child exists.', 'Calling chainFrom on every child and checking inside would mix two questions together.', 'Following an edge only when it meets a rule.'),
      N(5, 'Extends the chain through the left child if that gives a longer one.', 'The chain through the left child is that child\'s own best chain plus this node.', 'A recursive call returns the child\'s chain length; Math.max keeps the longer.', 'Storing each node\'s result in a map would stop the same chain being measured again.', 'Combining a child\'s answer with the current node.'),
      N(7, 'Checks whether the right child continues the chain.', 'The longest chain may go down either side.', 'Same test as on the left: child exists and is one larger.', 'Checking only one side would miss chains on the other.', 'Following an edge only when it meets a rule.'),
      N(8, 'Extends the chain through the right child if that is longer.', 'Only the longer of the two sides can be part of one downward path.', 'Math.max compares with whatever the left side gave.', 'Adding both sides would describe a bent path, which this problem does not allow.', 'Choosing the better of two branches.'),
      N(10, 'Returns the longest chain starting at node.', 'The caller adds this node in front of it, or compares it with the overall best.', 'best is at least 1.', 'Returning the whole chain as an array would cost extra memory.', 'The return of a recursive measurement.'),
      N(12, 'Starts the overall answer at 0.', 'The tree has at least one node, so the first chain measured replaces it.', 'A running maximum over all starting nodes.', 'Starting at 1 also works because the tree is never empty.', 'Keeping a best value across many trials.'),
      N(13, 'Puts the root on a stack of nodes still to try as starting points.', 'Every node must be tried as the start of a chain.', 'An array used with push and pop is a stack.', 'A recursive visit of all nodes would work as well.', 'Iterative traversal of every node.'),
      N(14, 'Keeps going while some node has not been tried yet.', 'An empty stack means every node was a starting point once.', 'The test reads only the stack length.', 'A queue gives a different order with the same result.', 'The main loop of an iterative traversal.'),
      N(15, 'Takes the next node to try as a starting point.', 'Each node is popped exactly once.', 'pop removes the most recently pushed node.', 'shift would visit level by level instead.', 'Popping the next item of a traversal.'),
      N(16, 'Measures the longest consecutive chain that starts here.', 'The answer is the best of these lengths over all nodes.', 'chainFrom walks down as far as the values keep going up by one.', 'Remembering lengths already measured would make this the optimal approach in disguise.', 'Trying one candidate start in a brute force.'),
      N(17, 'Keeps the longest chain found so far.', 'The answer is the maximum over every starting node.', 'Math.max with the old answer.', 'An if statement with an assignment does the same.', 'Updating a running maximum.'),
      N(18, 'Checks whether there is a left child to try later.', 'Every node in the tree must become a starting point.', 'A comparison with null.', 'Pushing null and skipping it after the pop moves the check elsewhere.', 'Guarding a child before visiting it.'),
      N(19, 'Adds the left child to the nodes still to try.', 'It will be popped and measured in a later pass.', 'push adds it to the top of the stack.', 'Recursing straight into it would need a separate helper.', 'Expanding a node in an iterative traversal.'),
      N(21, 'Checks whether there is a right child to try later.', 'The right subtree also holds possible starting points.', 'A comparison with null.', 'The same guard as for the left child.', 'Guarding a child before visiting it.'),
      N(22, 'Adds the right child to the nodes still to try.', 'Without it, chains starting on the right side would be missed.', 'push adds it to the top of the stack.', 'The order of the two pushes only changes the visiting order.', 'Expanding a node in an iterative traversal.'),
      N(25, 'Returns the longest chain found from any start.', 'Every node has been tried as a starting point.', 'answer holds the maximum length.', 'Returning the chain\'s values would need them recorded too.', 'Reporting the result of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each node starts a chain walk that can go as deep as the tree, so a line of consecutive values costs about n²/2 visits. The stack and the recursion each hold up to n entries.' },
  },
  optimal: {
    name: 'Carry the running chain length downward',
    idea: 'Walk the tree once from the root and hand each child the length of the chain that ends at its parent. If the child is exactly one larger, its chain is that length plus one; otherwise a new chain of length 1 starts at the child. The longest length handed out anywhere is the answer.',
    watch: ['node.val', 'parentVal', 'length', 'run', 'answer'],
    listing: `function solve({ root }) {
  let answer = 0;
  function dfs(node, parentVal, length) {
    if (node === null) {
      return;
    }
    const run = node.val === parentVal + 1 ? length + 1 : 1;
    answer = Math.max(answer, run);
    dfs(node.left, node.val, run);
    dfs(node.right, node.val, run);
  }
  dfs(root, root.val, 0);
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the overall answer at 0.', 'Every node sets a run of at least 1, so the first visit replaces it.', 'A variable of solve that every dfs call may raise.', 'Returning the best from each call and combining them also works.', 'A shared running maximum during a traversal.'),
      N(3, 'Declares dfs(node, parentVal, length): visit node knowing its parent\'s value and the chain ending at the parent.', 'That is all a node needs to know how long the chain ending at itself is.', 'Information flows down through the arguments, so nothing is measured twice.', 'Returning lengths upward, as the brute force does, works too but needs care to avoid repeats.', 'Top-down recursion that carries state to the children.'),
      N(4, 'Checks for an empty spot below a leaf.', 'There is no node here to extend any chain.', 'A comparison with null.', 'Checking children before calling would need two tests per node.', 'The base case of a tree recursion.'),
      N(5, 'Stops this branch.', 'Nothing lies below an empty spot.', 'A bare return goes back to the parent call.', 'Returning a value is unnecessary because answer is shared.', 'Ending a branch of a recursion.'),
      N(7, 'Works out the length of the chain that ends at this node.', 'If the node is one more than its parent, it extends the parent\'s chain; otherwise a new chain starts here.', 'A conditional expression: length + 1 or 1.', 'An if/else with two assignments is equivalent.', 'Extending or restarting a run, the core of every longest-run question.'),
      N(8, 'Keeps the longest chain seen so far.', 'The best chain may end at any node, not only at a leaf.', 'Math.max with the shared answer.', 'Updating only at leaves would miss chains that stop in the middle.', 'Updating a running maximum.'),
      N(9, 'Visits the left child, telling it this node\'s value and chain length.', 'The left child decides from these whether it extends the chain.', 'A recursive call with node.val and run as the new parent data.', 'An explicit stack of (node, parent value, length) entries avoids recursion.', 'Passing state down a tree.'),
      N(10, 'Visits the right child with the same information.', 'Both children may continue the chain independently.', 'Another recursive call with the same parent data.', 'Visiting right first gives the same answer.', 'Passing state down a tree.'),
      N(12, 'Starts at the root as if its parent had the same value and an empty chain.', 'The root cannot extend anything, so its run must come out as 1.', 'root.val is never root.val + 1, so the rule above gives 1.', 'A special case for the root inside dfs would work but adds a branch.', 'Choosing starting arguments that make the first call behave.'),
      N(13, 'Returns the longest chain found.', 'Every node has been visited once.', 'answer holds the largest run.', 'Returning the run at the last node visited would be wrong.', 'Reporting a running maximum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once with constant work. The only memory is the call stack, as deep as the tree: up to n for a tree shaped like a line.' },
  },
  teaching: {
    statement: 'You are given a binary tree. A consecutive path goes from a node down to one of its descendants, one parent-to-child step at a time, and each step must increase the value by exactly 1. Return the number of nodes on the longest such path. A single node on its own is a path of length 1.',
    inputFormat: 'tree: the node values written level by level, with null for a missing child.',
    outputFormat: 'One whole number: how many nodes the longest consecutive downward path contains.',
    intuition: 'Whether a node extends a chain depends only on its parent\'s value and the length of the chain ending at the parent. So walk down from the root and hand those two facts to each child; each node then knows its own chain length at once.',
    bruteForce: 'From every node, measure the longest consecutive chain going down, and keep the best. O(n²) time on a line of consecutive values, O(n) memory.',
    optimal: 'One depth-first walk that carries the parent value and the current chain length down to each child, restarting at 1 whenever the step is not +1. O(n) time, O(h) call stack.',
    edgeCases: [
      'A single node: the answer is 1.',
      'Values that go down by 1 (5 → 4 → 3) do not count; only increases do, so the answer is 1.',
      'Negative values work the same: -3 → -2 → -1 is a chain of 3.',
      'A tree shaped like a line of consecutive values: the whole tree is the answer.',
    ],
    mistakes: [
      'Counting edges instead of nodes, which gives one less than the answer.',
      'Allowing a step of -1 as well as +1; that is the next problem in the series, not this one.',
      'Updating the answer only at leaves, which misses a chain that ends at an inner node.',
    ],
    hints: ['What does a node need to know from its parent to tell how long the chain ending at itself is?', 'When the step from parent to child is not +1, what length should the child\'s chain start again from?'],
    interview: 'Confirm that the path must go downward and that only +1 steps count. Mention the per-node brute force, then the single top-down walk carrying the run length; the bottom-up version returning lengths is an equally good answer.',
  },
  examples: [
    { name: 'Chain along the left edge', raw: { tree: '4, 5, 2, 6, null, 3, null, null, 7' }, why: '4 → 5 → 6 → 7 runs down the left side for 4 nodes; 2 → 3 on the right only reaches 2.' },
    { name: 'Negative values, chain bends right', raw: { tree: '-3, -2, 0, null, -1, 1' }, why: '-3 → -2 → -1 uses a left step then a right step and is 3 long; 0 → 1 is a second, shorter chain.' },
    { name: 'Single node', raw: { tree: '7' }, why: 'The smallest tree: one node is a chain of 1.' },
    { name: 'Values going down do not count', raw: { tree: '5, 4, null, 3, null, 2' }, why: 'A skewed tree of decreasing values: every step is -1, so the longest chain is a single node.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const used = new Set<number>();
    const take = (parent: number | null): number => {
      if (parent !== null && parent < 99 && !used.has(parent + 1) && rand() < 0.6) {
        used.add(parent + 1);
        return parent + 1;
      }
      let x = randInt(rand, -20, 20);
      while (used.has(x)) x = randInt(rand, -20, 20);
      used.add(x);
      return x;
    };
    const root: TreeNode = { val: take(null), left: null, right: null };
    const all: TreeNode[] = [root];
    const line = rand() < 0.2;
    for (let k = 1; k < n; k++) {
      const open = line ? all.slice(-1) : all.filter((x) => x.left === null || x.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      const node: TreeNode = { val: take(parent.val), left: null, right: null };
      if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    return { tree: writeLevelTree(root) };
  },
});
