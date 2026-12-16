import type { Parsed, Viz } from '../../../types.js';
import { err, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, leetcode, nums, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  'returns the number of nodes on the longest path, bending at most once, whose values change by exactly 1 in the same direction at every step',
  'root',
  'A plain function with a recursive helper is enough; the helper hands two numbers up to its parent.',
  'Finding the longest steady run along any route through a hierarchy, not only straight down from a top node.',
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
  for (const k of ['left', 'right']) if (Array.isArray(v[k])) output.push(nums(v[k]));
  for (const k of ['up', 'down', 'inc', 'dec', 'best', 'answer']) {
    const x = v[k];
    if (typeof x === 'number') output.push([x]);
  }
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current, visited: current === null ? [] : [current], queue: [], output };
}

export const binaryTreeLongestConsecutiveSequenceII = problem<In, number>({
  id: 'binary-tree-longest-consecutive-sequence-ii',
  title: 'Binary Tree Longest Consecutive Sequence II',
  source: restCredit(436, 'Binary Tree Longest Consecutive Sequence II', [
    tufPage('binary-tree-longest-consecutive-sequence-ii', 'Binary Tree Longest Consecutive Sequence II'),
    doocs(549, 'Binary Tree Longest Consecutive Sequence II'),
    leetcode('binary-tree-longest-consecutive-sequence-ii', 549, 'Binary Tree Longest Consecutive Sequence II'),
  ]),
  family: 'tree',
  catalogueIds: ['t0436'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 5, 4, 6, 3. 1 to ${S(MAX_NODES)} distinct values from -99 to 99.` },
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
    const parent = new Map<number, number>();
    const depth = new Map<number, number>([[0, 0]]);
    for (const s of shape) {
      for (const c of [s.left, s.right]) {
        if (c === null) continue;
        parent.set(c, s.id);
        depth.set(c, (depth.get(s.id) ?? 0) + 1);
      }
    }
    const valueOf = (id: number): number => shape[id]?.value ?? 0;
    const route = (a: number, b: number): number[] => {
      const fromA: number[] = [];
      const fromB: number[] = [];
      let x = a;
      let y = b;
      while (x !== y) {
        if ((depth.get(x) ?? 0) >= (depth.get(y) ?? 0)) {
          fromA.push(x);
          x = parent.get(x) ?? 0;
        } else {
          fromB.push(y);
          y = parent.get(y) ?? 0;
        }
      }
      return [...fromA, x, ...fromB.reverse()].map(valueOf);
    };
    let best = 1;
    for (const a of shape) {
      for (const b of shape) {
        const r = route(a.id, b.id);
        const steps = r.slice(1).map((v, k) => v - (r[k] ?? 0));
        if (steps.every((d) => d === 1) || steps.every((d) => d === -1)) best = Math.max(best, r.length);
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every node as the bend',
    idea: 'Every path has one highest node where it bends (or ends). From that node, one arm goes down through values one larger each step and the other arm through values one smaller. So for every node, measure the longest rising chain and the longest falling chain going down from it, and join them. Chains are measured again from every node.',
    watch: ['node.val', 'step', 'best', 'up', 'down', 'answer', 'stack.length'],
    listing: `function solve({ root }) {
  function chain(node, step) {
    let best = 1;
    if (node.left !== null && node.left.val === node.val + step) {
      best = Math.max(best, 1 + chain(node.left, step));
    }
    if (node.right !== null && node.right.val === node.val + step) {
      best = Math.max(best, 1 + chain(node.right, step));
    }
    return best;
  }
  let answer = 0;
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    const up = chain(node, 1);
    const down = chain(node, -1);
    answer = Math.max(answer, up + down - 1);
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
      N(2, 'Declares chain(node, step), the longest downward chain from node where each child equals its parent plus step.', 'step = 1 measures a rising arm and step = -1 a falling arm; both are needed at every bend.', 'It follows only children that continue the pattern.', 'Writing two separate helpers for rising and falling would repeat the same code.', 'Measuring the best path from a fixed start under a rule.'),
      N(3, 'Starts the chain at length 1: the node alone.', 'A single node is always a valid chain.', 'best is a local running maximum.', 'Starting at 0 and adding 1 at the end is equivalent.', 'A running maximum with a safe starting value.'),
      N(4, 'Checks whether the left child continues the chain in the step direction.', 'A chain only moves to a child whose value is exactly node.val + step.', 'The null test runs first so node.left.val is never read on an empty spot.', 'Testing inside the recursive call would need the parent value passed down.', 'Following an edge only when it meets a rule.'),
      N(5, 'Extends the chain through the left child if that is longer.', 'The chain through the child is the child\'s own chain plus this node.', 'A recursive call, then Math.max with the current best.', 'Storing results per node would stop repeated measurement.', 'Combining a child\'s answer with the current node.'),
      N(7, 'Checks whether the right child continues the chain in the step direction.', 'The longest arm may lie on either side.', 'Same test as for the left child.', 'Checking only the left side would miss half the arms.', 'Following an edge only when it meets a rule.'),
      N(8, 'Extends the chain through the right child if that is longer.', 'One arm goes down one side only, so the longer side wins.', 'Math.max with whatever the left side gave.', 'Adding the two sides would make a bent arm, which is not one chain.', 'Choosing the better of two branches.'),
      N(10, 'Returns the longest chain from node in the step direction.', 'The caller joins it with the other arm or extends it further.', 'best is at least 1.', 'Returning the chain\'s values would cost extra memory.', 'The return of a recursive measurement.'),
      N(12, 'Starts the overall answer at 0.', 'Any node gives at least 1, so the first bend tried replaces it.', 'A running maximum over all bends.', 'Starting at 1 also works because the tree is never empty.', 'Keeping a best value across many trials.'),
      N(13, 'Puts the root on a stack of nodes to try as the bend.', 'Every node must be tried as the highest point of a path.', 'An array used with push and pop is a stack.', 'A recursive visit of all nodes would work too.', 'Iterative traversal of every node.'),
      N(14, 'Keeps going while some node has not been tried.', 'An empty stack means every node has been a bend once.', 'The test only reads the stack length.', 'A queue changes the order but not the answer.', 'The main loop of an iterative traversal.'),
      N(15, 'Takes the next node to try as the bend.', 'Each node is popped once.', 'pop removes the most recently pushed node.', 'shift would visit level by level instead.', 'Popping the next item of a traversal.'),
      N(16, 'Measures the longest rising arm below this node.', 'One side of the path climbs by 1 per step away from the bend.', 'chain with step 1.', 'Remembering arm lengths per node would turn this into the optimal approach.', 'Measuring one half of a bent path.'),
      N(17, 'Measures the longest falling arm below this node.', 'The other side of the path drops by 1 per step away from the bend.', 'chain with step -1.', 'The two arms always use different children, since a child cannot be both one more and one less.', 'Measuring the other half of a bent path.'),
      N(18, 'Joins the two arms and keeps the longest path seen.', 'Reading the falling arm upward, through the bend, then down the rising arm gives one consecutive path.', 'The bend is in both arms, so 1 is taken off the sum.', 'Taking max(up, down) alone would miss paths that bend.', 'Joining two halves of a path at their shared top.'),
      N(19, 'Checks whether there is a left child to try later.', 'Every node must become a bend candidate.', 'A comparison with null.', 'Pushing null and skipping it later moves the check elsewhere.', 'Guarding a child before visiting it.'),
      N(20, 'Adds the left child to the nodes to try.', 'It will be popped and tried as a bend later.', 'push puts it on top of the stack.', 'Recursing into it directly would need another helper.', 'Expanding a node in an iterative traversal.'),
      N(22, 'Checks whether there is a right child to try later.', 'The right side also holds bend candidates.', 'A comparison with null.', 'The same guard as for the left child.', 'Guarding a child before visiting it.'),
      N(23, 'Adds the right child to the nodes to try.', 'Without it, bends on the right side would be missed.', 'push puts it on top of the stack.', 'The order of the two pushes does not change the answer.', 'Expanding a node in an iterative traversal.'),
      N(26, 'Returns the longest path found at any bend.', 'Every node has been tried as the highest point.', 'answer holds the maximum.', 'Returning the path itself would need it recorded.', 'Reporting the result of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each node measures two arms that can each reach the bottom of the tree, so a line of consecutive values costs about n² visits. The stack and the recursion each hold up to n entries.' },
  },
  optimal: {
    name: 'Return rising and falling arm lengths bottom up',
    idea: 'Walk the tree once, children first. Each call returns two numbers for its node: the longest rising chain and the longest falling chain going down from it. A parent builds its own pair from its children\'s pairs in constant time, and its best path through itself is rising + falling - 1.',
    watch: ['node.val', 'left', 'right', 'inc', 'dec', 'answer'],
    listing: `function solve({ root }) {
  let answer = 0;
  function dfs(node) {
    if (node === null) {
      return [0, 0];
    }
    const left = dfs(node.left);
    const right = dfs(node.right);
    let inc = 1;
    let dec = 1;
    if (node.left !== null && node.left.val === node.val + 1) {
      inc = left[0] + 1;
    }
    if (node.left !== null && node.left.val === node.val - 1) {
      dec = left[1] + 1;
    }
    if (node.right !== null && node.right.val === node.val + 1) {
      inc = Math.max(inc, right[0] + 1);
    }
    if (node.right !== null && node.right.val === node.val - 1) {
      dec = Math.max(dec, right[1] + 1);
    }
    answer = Math.max(answer, inc + dec - 1);
    return [inc, dec];
  }
  dfs(root);
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the overall answer at 0.', 'Every node offers a path of at least 1, so the first one replaces it.', 'A variable of solve that every dfs call may raise.', 'Returning the best path as a third number from dfs would also work.', 'A shared running maximum during a traversal.'),
      N(3, 'Declares dfs(node), which returns [rising arm, falling arm] for node.', 'With both arm lengths of its children, a node knows its own arms and its best path at once.', 'Each pair counts nodes, including node itself.', 'Measuring arms again from every node is the brute force this replaces.', 'Post-order recursion that returns several facts at once.'),
      N(4, 'Checks for an empty spot below a leaf.', 'An empty subtree has no arms at all.', 'A comparison with null.', 'Testing children before calling needs two checks per node.', 'The base case of a tree recursion.'),
      N(5, 'Returns two zero-length arms.', 'The parent never uses them, because its value test fails for a missing child first.', 'A two-element array [0, 0].', 'Returning null would need an extra check at every use.', 'The neutral result of an aggregation.'),
      N(7, 'Gets the left child\'s rising and falling arm lengths.', 'The parent may extend one of them through itself.', 'A recursive call that finishes the left subtree first.', 'Calling only when the child continues the chain would skip paths found inside that subtree.', 'Post-order: children first.'),
      N(8, 'Gets the right child\'s rising and falling arm lengths.', 'The right side may give a longer arm in either direction.', 'A recursive call on the right child.', 'The order of the two calls does not change anything.', 'Post-order: children first.'),
      N(9, 'Starts this node\'s rising arm at 1: the node alone.', 'If no child is one larger, the rising arm is just this node.', 'A let, because a child may raise it.', 'Computing it in one long expression is possible but hard to read.', 'Setting a default before checking options.'),
      N(10, 'Starts this node\'s falling arm at 1: the node alone.', 'If no child is one smaller, the falling arm is just this node.', 'A let, because a child may raise it.', 'Same choice as for the rising arm.', 'Setting a default before checking options.'),
      N(11, 'Checks whether the left child is one larger.', 'Then the left child\'s rising arm continues upward through this node.', 'The null test guards the read of node.left.val.', 'Comparing differences with Math.abs would mix rising and falling arms.', 'Testing whether an edge continues a run.'),
      N(12, 'Makes the rising arm the left child\'s rising arm plus this node.', 'The left child\'s value is one more, so the run grows by one node.', 'left[0] is the child\'s rising arm.', 'Math.max is not needed yet because this is the first candidate.', 'Extending a child\'s run through its parent.'),
      N(14, 'Checks whether the left child is one smaller.', 'Then the left child\'s falling arm continues through this node.', 'The same null guard, the opposite step.', 'An else-if after the line 11 test would also work, since both cannot be true.', 'Testing whether an edge continues a run.'),
      N(15, 'Makes the falling arm the left child\'s falling arm plus this node.', 'The left child\'s value is one less, so the falling run grows by one.', 'left[1] is the child\'s falling arm.', 'Math.max is not needed because this is the first candidate.', 'Extending a child\'s run through its parent.'),
      N(17, 'Checks whether the right child is one larger.', 'The right side may give a longer rising arm than the left.', 'The null test guards the read of node.right.val.', 'Skipping this when the left already gave an arm would miss a longer right arm.', 'Testing whether an edge continues a run.'),
      N(18, 'Keeps the longer rising arm of the two sides.', 'Only one child can continue a single arm.', 'Math.max with what the left side gave.', 'An if comparing the two does the same.', 'Choosing the better of two branches.'),
      N(20, 'Checks whether the right child is one smaller.', 'The right side may give a longer falling arm.', 'The same null guard, the opposite step.', 'Leaving this out would miss falling arms on the right.', 'Testing whether an edge continues a run.'),
      N(21, 'Keeps the longer falling arm of the two sides.', 'Again only one child can continue the arm.', 'Math.max with what the left side gave.', 'An if comparing the two does the same.', 'Choosing the better of two branches.'),
      N(23, 'Joins the two arms at this node and keeps the longest path.', 'Up the falling arm, through this node, then down the rising arm is one consecutive path; the node is counted in both arms, so 1 is taken off.', 'Math.max with the shared answer.', 'Using only the longer arm would miss paths that bend here.', 'Combining two halves of a path at their highest node.'),
      N(24, 'Hands both arm lengths up to the parent.', 'The parent may extend either one through itself.', 'A two-element array [inc, dec].', 'Two global maps from node to length would also work but cost more memory.', 'Returning several results from one recursive call.'),
      N(26, 'Runs the walk over the whole tree.', 'Every node is visited once and answer is raised along the way.', 'The returned pair for the root is not needed here.', 'Using the root\'s pair alone would miss paths elsewhere in the tree.', 'Starting a traversal from the root.'),
      N(27, 'Returns the longest consecutive path found.', 'Every node has been considered as a bend.', 'answer holds the maximum.', 'Returning the root\'s inc + dec - 1 would be wrong for paths that skip the root.', 'Reporting a running maximum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once with constant work on its children\'s pairs. The call stack is as deep as the tree: up to n for a tree shaped like a line.' },
  },
  teaching: {
    statement: 'You are given a binary tree. A path may start and end at any nodes, going up through parents and down through children, and visits each node at most once. Call it consecutive if, read from one end to the other, every value is exactly 1 more than the one before (or, equally, read the other way, exactly 1 less). Return the number of nodes on the longest consecutive path.',
    inputFormat: 'tree: the node values written level by level, with null for a missing child.',
    outputFormat: 'One whole number: how many nodes the longest consecutive path contains (at least 1).',
    intuition: 'Every path has a highest node. Below it, one arm drops by 1 per step and the other rises by 1 per step (either arm may be empty). So if every node knew its longest rising and falling arms going down, the best path through it would be rising + falling - 1, and each node can get those arms from its children in constant time.',
    bruteForce: 'Treat every node as the highest point: measure its rising and falling arms from scratch and join them. O(n²) time on a long chain, O(n) memory.',
    optimal: 'One post-order walk returning [rising arm, falling arm] for each node; join them at every node to update the answer. O(n) time, O(h) call stack.',
    edgeCases: [
      'A single node: the answer is 1.',
      'A child that is one larger and a child that is one smaller: the path bends at their parent, e.g. 3 → 2 → 1 through a root of 2.',
      'Negative values work the same: 0 → -1 → -2 is a path of 3.',
      'A tree shaped like a line: the recursion goes n levels deep and the whole line may be the answer.',
    ],
    mistakes: [
      'Allowing a path to mix directions, such as 1 → 2 → 1; every step must change by 1 the same way.',
      'Adding inc and dec without subtracting 1, which counts the bend node twice.',
      'Keeping only one arm length per node, which cannot describe a path that rises on one side and falls on the other.',
    ],
    hints: ['Which node of a path is the highest, and what do the two halves of the path look like from it?', 'What two numbers would a node need from each child to find the best path through itself?'],
    interview: 'Ask whether the path may go up through a parent; here it may, which is what separates this from the first problem. Point out the highest-node view, then return two arm lengths per node from one post-order walk.',
  },
  examples: [
    { name: 'Path bends at the root', raw: { tree: '5, 4, 6, 3, null, null, 7' }, why: '3 → 4 → 5 → 6 → 7 goes up the left side, through the root and down the right: 5 nodes.' },
    { name: 'Rising on the left, falling on the right', raw: { tree: '2, 3, 1' }, why: 'Read 3 → 2 → 1 through the root: the left child continues a rising arm and the right child a falling one, length 3.' },
    { name: 'Single node', raw: { tree: '7' }, why: 'The smallest tree: one node is a path of 1.' },
    { name: 'Negative values, bend below the root', raw: { tree: '10, -1, 20, 0, -2' }, why: '0 → -1 → -2 bends at -1, not at the root; the root 10 joins nothing, so the answer is 3.' },
    { name: 'Skewed line with a gap', raw: { tree: '1, 2, null, 3, null, 5' }, why: 'A tree shaped like a line: 1 → 2 → 3 is consecutive but 3 → 5 is not, so the answer is 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const used = new Set<number>();
    const take = (parent: number | null): number => {
      if (parent !== null && rand() < 0.65) {
        const want = rand() < 0.5 ? parent + 1 : parent - 1;
        if (want >= -99 && want <= 99 && !used.has(want)) {
          used.add(want);
          return want;
        }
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
