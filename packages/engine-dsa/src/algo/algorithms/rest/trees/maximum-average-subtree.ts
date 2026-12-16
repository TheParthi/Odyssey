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

/** The tree with the current node lit and the nodes of its subtree marked. */
function picture(input: In, current: unknown, best: unknown): Viz {
  const id = typeof current === 'number' ? (input.shape.find((s) => s.value === current)?.id ?? null) : null;
  const under: number[] = [];
  const stack = id === null ? [] : [id];
  while (stack.length > 0) {
    const k = stack.pop();
    const s = k === undefined ? undefined : input.shape[k];
    if (s === undefined) break;
    if (s.id !== id) under.push(s.id);
    if (s.left !== null) stack.push(s.left);
    if (s.right !== null) stack.push(s.right);
  }
  return { kind: 'tree', nodes: input.shape.map((s) => ({ id: s.id, value: s.value, left: s.left, right: s.right })), root: 0, current: id, visited: under, queue: [], output: typeof best === 'number' ? [[Math.round(best * 100) / 100]] : [] };
}

/** A random tree with distinct values from 0 to 99, as text. */
function randomTree(rand: () => number, n: number): string {
  const hi = rand() < 0.5 ? 20 : 99;
  const pool: number[] = [];
  for (let x = 0; x <= hi; x++) pool.push(x);
  const take = (): number => pool.splice(randInt(rand, 0, pool.length - 1), 1)[0] ?? 0;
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
  'returns the largest average value of any subtree (a node together with everything below it)',
  'root (the root node of a tree with at least one node)',
  'A plain function is enough: the tree is only read.',
  'Finding the best-performing team in a hierarchy, where each manager\'s team includes everyone below them.',
);

export const maximumAverageSubtree = problem<In, number>({
  id: 'maximum-average-subtree',
  title: 'Maximum Average Subtree',
  source: restCredit(774, 'Maximum Average Subtree', [
    tufPage('Maximum-average-subtree', 'Maximum Average Subtree'),
    doocs(1120, 'Maximum Average Subtree'),
    leetcode('maximum-average-subtree', 1120, 'Maximum Average Subtree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0774'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null (or #) for a missing child: 5, 9, 2, 4, 6. 1 to ${S(MAX_NODES)} nodes with different values from 0 to 99.` },
  ],
  limits: `1–${S(MAX_NODES)} nodes with different values from 0 to 99. (The original allows up to 10⁴ nodes with values up to 10⁵ and repeats; distinct values let the picture name each node.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const seen = new Set<number>();
    for (const v of t.input) {
      if (v === null) continue;
      if (v < 0) return err('tree', `${S(v)} is negative; every value must be from 0 to 99.`);
      if (seen.has(v)) return err('tree', `${S(v)} appears twice; every node needs its own value here.`);
      seen.add(v);
    }
    const root = rootOf(t.input);
    if (root === null) return err('tree', 'The tree needs at least one node.');
    return { ok: true, input: { root, shape: shapeOf(root) } };
  },
  oracle({ shape }) {
    let best = -1;
    for (const top of shape) {
      const ids = [top.id];
      for (let i = 0; i < ids.length; i++) {
        const s = shape[ids[i] ?? 0];
        if (s !== undefined && s.left !== null) ids.push(s.left);
        if (s !== undefined && s.right !== null) ids.push(s.right);
      }
      const values = ids.map((k) => shape[k]?.value ?? 0);
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      if (avg > best) best = avg;
    }
    return best;
  },
  format: (o) => o.toFixed(5),
  pic: (v, input) => picture(input, v['node.val'], v['best']),
  brute: {
    name: 'Measure every subtree from scratch',
    idea: 'Visit every node and, for each one, walk its whole subtree twice: once to add up the values and once to count the nodes. Divide and keep the largest average. Nodes near the top are walked again for every node above them, so a chain-shaped tree costs about n²/2 visits.',
    watch: ['node.val', 'avg', 'best'],
    listing: `function solve({ root }) {
  function sumOf(node) {
    if (node === null) {
      return 0;
    }
    return node.val + sumOf(node.left) + sumOf(node.right);
  }
  function sizeOf(node) {
    if (node === null) {
      return 0;
    }
    return 1 + sizeOf(node.left) + sizeOf(node.right);
  }
  let best = 0;
  let avg = 0;
  let node = null;
  const stack = [root];
  while (stack.length > 0) {
    node = stack.pop();
    avg = sumOf(node) / sizeOf(node);
    if (avg > best) {
      best = avg;
    }
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Declares sumOf(node): the total of all values in node\'s subtree.', 'The average needs the subtree\'s sum.', 'Adds the node\'s value to the sums of both child subtrees.', 'Returning sum and size together from one walk is what the optimal approach does.', 'Recursive totals over a tree.'),
      N(3, 'Checks for an empty spot below a leaf.', 'An empty subtree adds nothing.', 'Compares node with null.', 'Checking the children before each call needs two tests.', 'The base case of a tree recursion.'),
      N(4, 'Returns 0 for an empty subtree.', 'Zero leaves the parent\'s sum unchanged.', 'A plain return of 0.', 'Returning null would need checks in the caller.', 'The neutral value of a sum.'),
      N(6, 'Returns this value plus the sums of both subtrees.', 'A subtree\'s total is its root plus everything below on each side.', 'Two recursive calls added to node.val.', 'An explicit stack would avoid recursion with the same result.', 'Combining a node with its children\'s answers.'),
      N(8, 'Declares sizeOf(node): how many nodes node\'s subtree has.', 'The average divides the sum by this count.', 'Counts the node plus the sizes of both child subtrees.', 'Folding the count into sumOf would halve the walks.', 'Recursive counting over a tree.'),
      N(9, 'Checks for an empty spot below a leaf.', 'An empty subtree has no nodes.', 'Compares node with null.', 'The same guard as in sumOf.', 'The base case of a tree recursion.'),
      N(10, 'Returns 0 nodes for an empty subtree.', 'Zero leaves the parent\'s count unchanged.', 'A plain return of 0.', 'Returning null would need checks in the caller.', 'The neutral value of a count.'),
      N(12, 'Returns one for this node plus the sizes of both subtrees.', 'A subtree\'s size is its root plus everything below.', 'Two recursive calls added to 1.', 'Storing sizes in a map would stop repeated counting.', 'Combining a node with its children\'s answers.'),
      N(14, 'Starts the best average at 0.', 'Values are never negative, so every average is at least 0.', 'The first subtree with a positive average replaces it.', 'Starting at -Infinity is safer if negatives were allowed.', 'A running maximum with a safe starting value.'),
      N(15, 'Declares avg, the average of the subtree being measured.', 'The panel shows each subtree\'s average as it is found.', 'Set once per node.', 'Computing it inside the comparison would hide it.', 'Naming an intermediate result.'),
      N(16, 'Declares node, the subtree root being measured.', 'Every node is the root of exactly one subtree to check.', 'Starts as null before the first pop.', 'A const inside the loop would hide it between passes.', 'Holding the current item of a traversal.'),
      N(17, 'Puts the root on a stack of nodes still to measure.', 'Every node must be tried as the top of a subtree.', 'An array used with push and pop is a stack.', 'A recursive visit of all nodes works as well.', 'Iterative traversal of every node.'),
      N(18, 'Keeps going while some node has not been measured.', 'An empty stack means every subtree was checked.', 'Reads only the stack length.', 'A queue would visit in another order with the same result.', 'The main loop of an iterative traversal.'),
      N(19, 'Takes the next node to measure.', 'Each node is popped exactly once.', 'pop removes the most recently pushed node.', 'shift would visit level by level instead.', 'Popping the next item of a traversal.'),
      N(20, 'Works out the average of this node\'s subtree.', 'It is one candidate for the answer.', 'Divides the subtree\'s sum by its size; the size is at least 1.', 'Two separate walks are the waste the optimal approach removes.', 'Scoring one candidate in a brute force.'),
      N(21, 'Checks whether this average beats the best so far.', 'Only a larger average changes the answer.', 'Compares avg with best.', 'Math.max does the same in one line.', 'Updating a running maximum.'),
      N(22, 'Records the new best average.', 'It is the largest found so far.', 'A plain assignment.', 'Storing the node too would tell which subtree won.', 'Updating a running maximum.'),
      N(24, 'Checks whether there is a left child to measure later.', 'Its subtree is another candidate.', 'Compares node.left with null.', 'Pushing null and skipping it after the pop also works.', 'Guarding a child before visiting it.'),
      N(25, 'Adds the left child to the nodes still to measure.', 'It will be popped and measured in a later pass.', 'push adds it to the top of the stack.', 'Recursing into it directly would need a separate helper.', 'Expanding a node in an iterative traversal.'),
      N(27, 'Checks whether there is a right child to measure later.', 'Its subtree is another candidate too.', 'Compares node.right with null.', 'The same guard as for the left child.', 'Guarding a child before visiting it.'),
      N(28, 'Adds the right child to the nodes still to measure.', 'Without it, subtrees on the right side would be missed.', 'push adds it to the top of the stack.', 'The order of the two pushes only changes the visiting order.', 'Expanding a node in an iterative traversal.'),
      N(31, 'Returns the largest average found.', 'Every subtree has been measured.', 'best holds the maximum as a decimal number.', 'Rounding here would lose precision the caller may want.', 'Reporting the result of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each node starts two walks over its own subtree; in a chain those subtrees have sizes n, n - 1, …, 1, about n²/2 visits. The stack and the recursion hold up to n entries.' },
  },
  optimal: {
    name: 'One post-order walk returning sum and count',
    idea: 'Let each call return two numbers for its subtree: the sum of the values and the number of nodes. A node gets both from its children, adds itself, and has its own subtree\'s average at once; keep the largest. Each node is visited once.',
    watch: ['node.val', 'sum', 'count', 'best'],
    listing: `function solve({ root }) {
  let best = 0;
  function dfs(node) {
    if (node === null) {
      return [0, 0];
    }
    const left = dfs(node.left);
    const right = dfs(node.right);
    const sum = left[0] + right[0] + node.val;
    const count = left[1] + right[1] + 1;
    best = Math.max(best, sum / count);
    return [sum, count];
  }
  dfs(root);
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best average at 0.', 'Values are never negative, so no average is below 0.', 'A variable of solve that every dfs call may raise.', 'Returning the best from each call too would avoid the shared variable.', 'A shared running maximum during a traversal.'),
      N(3, 'Declares dfs(node): returns [sum, count] for node\'s subtree.', 'Sum and count are both needed for an average, and both combine simply from the children.', 'Children are finished before their parent: a post-order walk.', 'Returning only the average would not work: averages of children cannot be combined.', 'Bottom-up recursion that returns several facts at once.'),
      N(4, 'Checks for an empty spot below a leaf.', 'An empty subtree has no values and no nodes.', 'Compares node with null.', 'Checking children before calling needs two tests per node.', 'The base case of a tree recursion.'),
      N(5, 'Returns sum 0 and count 0 for an empty subtree.', 'These add nothing to the parent\'s totals.', 'A two-entry array [sum, count].', 'An object { sum, count } reads more clearly but is longer.', 'The neutral value of a combined result.'),
      N(7, 'Gets the left subtree\'s sum and count.', 'The parent needs its children\'s totals first.', 'A recursive call; left[0] is the sum and left[1] the count.', 'Visiting right first gives the same totals.', 'Post-order: children before the parent.'),
      N(8, 'Gets the right subtree\'s sum and count.', 'The other half of the parent\'s totals.', 'A recursive call on the right child.', 'Skipping it would leave the right side out of every average.', 'Post-order: children before the parent.'),
      N(9, 'Adds up this subtree\'s values.', 'The subtree is the node plus both child subtrees.', 'left[0] + right[0] + node.val.', 'Calling a separate sum walk here is the brute force.', 'Combining children\'s totals with the node.'),
      N(10, 'Counts this subtree\'s nodes.', 'The average divides by the number of nodes.', 'left[1] + right[1] + 1 for the node itself.', 'Calling a separate size walk here is the brute force.', 'Combining children\'s counts with the node.'),
      N(11, 'Keeps the larger of the best so far and this subtree\'s average.', 'Every node is the root of one subtree, so each is a candidate.', 'Math.max with sum / count; count is at least 1 here.', 'Comparing sum1 * count2 with sum2 * count1 avoids decimals altogether.', 'Updating a running maximum.'),
      N(12, 'Returns this subtree\'s sum and count to the parent.', 'The parent builds its own totals from them.', 'A two-entry array.', 'Returning the average instead would lose what the parent needs.', 'Passing results up a tree.'),
      N(14, 'Starts the walk at the root.', 'Every subtree is visited as the walk goes down and comes back up.', 'The returned totals of the whole tree are not needed.', 'Its average is already counted in best.', 'Running a post-order walk for its side effects.'),
      N(15, 'Returns the largest subtree average.', 'Every node has been visited once.', 'best holds a decimal number; Odyssey shows five places.', 'Returning the winning node would need it stored as well.', 'Reporting a running maximum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once with constant work. The only extra memory is the call stack, as deep as the tree: up to n for a chain.' },
  },
  teaching: {
    statement: 'You get a binary tree whose values are whole numbers of 0 or more. A subtree here means a node together with all of its descendants. For every subtree, its average is the sum of its values divided by its number of nodes. Return the largest of these averages.',
    inputFormat: 'tree: the node values level by level, null (or #) for a missing child.',
    outputFormat: 'One decimal number: the largest subtree average, shown with five digits after the point.',
    intuition: 'An average needs a sum and a count, and both build up from the bottom: a node\'s totals are its children\'s totals plus itself. So a walk that finishes the children first can hand each parent everything it needs, and every node checks its own average on the way back up.',
    bruteForce: 'For every node, walk its subtree once to add the values and once to count the nodes, then divide: O(n²) time on a chain-shaped tree.',
    optimal: 'One post-order walk returning [sum, count] from each call and keeping the largest sum / count: O(n) time and O(h) call stack.',
    edgeCases: [
      'A single node: its own value is the answer, even when it is 0.',
      'A leaf often wins, because one large value is not diluted by others.',
      'An inner node can still win when its whole subtree is large.',
      'A skewed chain: the subtrees are the suffixes of the chain.',
    ],
    mistakes: [
      'Returning averages from the children and averaging them, which weights small subtrees wrongly.',
      'Using whole-number division, which drops the fraction.',
      'Counting only the children and forgetting the node itself.',
    ],
    hints: [
      'Can you work out a subtree\'s average from the two child subtrees\' averages? What extra facts do you need?',
      'Which order of visiting gives a node its children\'s results before it is processed?',
    ],
    interview: 'Point out that averages do not combine, but sums and counts do. Return both from a post-order walk. Mention that the answer is checked to about five decimal places, and that comparing cross products avoids decimals if exact answers matter.',
  },
  examples: [
    { name: 'Inner node beats every leaf', raw: { tree: '5, 9, 2, 4, 6' }, why: 'The subtree 9, 4, 6 averages 19 / 3 = 6.33333, more than the best leaf, 6.' },
    { name: 'A leaf wins', raw: { tree: '10, 1, 3, 50' }, why: 'The leaf 50 is diluted in every larger subtree, so the answer is 50 on its own.' },
    { name: 'Single zero', raw: { tree: '0' }, why: 'The smallest tree, and the smallest value: the answer is 0.' },
    { name: 'Skewed chain', raw: { tree: '3, null, 8, null, 1' }, why: 'The subtrees are 1, then 8 and 1 (4.5), then 3, 8 and 1 (4); 4.5 is the largest.' },
  ],
  generate(rand) {
    return { tree: randomTree(rand, randInt(rand, 1, MAX_NODES)) };
  },
});
