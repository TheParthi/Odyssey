import type { Parsed, Viz } from '../../../types.js';
import { err, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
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
  readonly root: Node;
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 8;

const header = solveNote(
  'returns the largest total that can be taken from houses on a tree when no two directly linked houses are both taken',
  'root, the top house of the tree',
  'A plain function with a recursive helper fits: the answer for a house depends only on the answers below it.',
  'Choosing the most valuable set of items with no parent-child pair chosen together, such as staffing a company tree without a manager and a direct report both on call.',
);

/** Level-order ids for every node, and the flat shape used by the picture and the oracle. */
function build(root: TreeNode): In {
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
  const top = make(root) ?? { id: 0, val: root.val, left: null, right: null };
  return { root: top, shape };
}

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const current = typeof id === 'number' ? id : null;
  const output: number[][] = [];
  for (const k of ['take', 'skip', 'best', 'robbed', 'spared']) {
    const x = v[k];
    if (typeof x === 'number') output.push([x]);
  }
  for (const k of ['left', 'right', 'top']) {
    const x = v[k];
    if (Array.isArray(x)) output.push(x.filter((y): y is number => typeof y === 'number'));
  }
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current, visited: current === null ? [] : [current], queue: [], output };
}

export const houseRobberIii = problem<In, number>({
  id: 'house-robber-iii',
  title: 'House Robber III',
  source: xCredit('x065', 'House Robber III', [
    page('TakeUForward article: "House Robber III"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/house-robber-iii'),
    doocs(337, 'House Robber III'),
    leetcode('house-robber-iii', 337, 'House Robber III'),
  ]),
  family: 'tree',
  catalogueIds: ['x065'],
  fields: [
    { name: 'tree', label: 'Houses, level by level', hint: `Amounts row by row, null for a missing child: 6, 2, 9, null, 7, 1, 4. 1 to ${S(MAX_NODES)} houses, each 0 to 99.` },
  ],
  limits: `1–${S(MAX_NODES)} houses, each holding 0 to 99. (The original allows up to 10,000 houses holding up to 10,000 each; eight keeps the plain recursion's repeated calls readable.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: 0, hi: 99 });
    if (!t.ok) return t;
    if (t.input === null) return err('tree', 'The tree needs at least one house.');
    return { ok: true, input: build(t.input) };
  },
  oracle({ shape }) {
    const n = shape.length;
    let best = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      let sum = 0;
      let clash = false;
      for (const s of shape) {
        if (((mask >> s.id) & 1) === 0) continue;
        sum += s.value;
        for (const c of [s.left, s.right]) if (c !== null && ((mask >> c) & 1) === 1) clash = true;
      }
      if (!clash) best = Math.max(best, sum);
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Plain recursion: take the house or skip it',
    idea: 'For every house there are two choices. Take it, and its children are off limits, so add the best of its four grandchildren\'s subtrees. Skip it, and add the best of its two children\'s subtrees. The recursion asks the same subtree again and again from different callers, so the work grows exponentially.',
    watch: ['node.id', 'node.val', 'take', 'skip', 'best'],
    listing: `function solve({ root }) {
  function rob(node) {
    if (node === null) {
      return 0;
    }
    let take = node.val;
    if (node.left !== null) {
      take += rob(node.left.left) + rob(node.left.right);
    }
    if (node.right !== null) {
      take += rob(node.right.left) + rob(node.right.right);
    }
    const skip = rob(node.left) + rob(node.right);
    const best = Math.max(take, skip);
    return best;
  }
  return rob(root);
}`,
    notes: [
      header,
      N(2, 'Declares rob(node): the most that can be taken from the subtree that hangs from node.', 'The whole answer is rob(root), and every subtree is a smaller copy of the same question.', 'It returns one number and reads nothing but node and its descendants.', 'Passing a running total down instead would make the two choices harder to compare.', 'Recursion where each call solves the same problem on a subtree.'),
      N(3, 'Checks for an empty spot below a leaf.', 'Calls reach here through missing children and grandchildren.', 'A comparison with null.', 'Testing every child before each call would scatter null checks across six places.', 'The base case of a tree recursion.'),
      N(4, 'Returns 0 for an empty subtree.', 'There is no house there, so nothing can be taken.', 'A plain number, so callers can add it without special cases.', 'Returning null would force every caller to check before adding.', 'Neutral values for base cases.'),
      N(6, 'Starts the "take this house" total with the house\'s own amount.', 'Taking node gives its value, and then its children are not allowed.', 'take is a let because grandchildren are added below.', 'Computing the whole sum in one line would hide the two null checks.', 'Building up one option of a two-way choice.'),
      N(7, 'Checks whether there is a left child, whose children are grandchildren of node.', 'Only through an existing child can the grandchildren be reached.', 'A comparison with null before reading node.left.left.', 'Reading node.left.left on a null child would throw.', 'Guarding a two-step pointer read.'),
      N(8, 'Adds the best of the two subtrees under the left child.', 'Taking node rules out the left child itself, but its children are free again.', 'Two recursive calls, one per grandchild; each may be null and then returns 0.', 'Asking the left child for "best without yourself" would avoid these extra calls, which is the optimal idea.', 'Skipping one level in a take-or-skip recursion.'),
      N(10, 'Checks whether there is a right child.', 'Its children are the other two grandchildren of node.', 'A comparison with null before reading node.right.left.', 'Same guard as on the left side.', 'Guarding a two-step pointer read.'),
      N(11, 'Adds the best of the two subtrees under the right child.', 'Taking node rules out the right child but not its children.', 'Two more recursive calls on the grandchildren.', 'These calls repeat work the skip branch below also does.', 'Skipping one level in a take-or-skip recursion.'),
      N(13, 'Works out the "skip this house" total: the best of each child\'s subtree.', 'If node is left alone, each child is free to be taken or not, so each child\'s own best is right.', 'Two recursive calls added together.', 'This call re-solves the grandchildren that line 8 and 11 already solved: the repeated work.', 'The skip branch of a take-or-skip recursion.'),
      N(14, 'Keeps the better of the two choices.', 'The best plan for this subtree either takes node or does not; there is no third case.', 'Math.max of take and skip.', 'An if statement picking one does the same.', 'Choosing between two options.'),
      N(15, 'Returns the best total for this subtree.', 'The caller adds it into its own take or skip total.', 'best is never negative because amounts are at least 0.', 'Returning both options here leads to the optimal approach.', 'The return of a recursive measurement.'),
      N(17, 'Asks for the best total of the whole tree.', 'The root\'s subtree is the entire neighbourhood.', 'One call; the recursion does the rest.', 'Starting anywhere else would leave houses out.', 'Kicking off a recursion at the root.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Every call can start up to six more calls, and the same subtrees are solved again from their parent and their grandparent, so the count of calls grows exponentially. The call stack is as deep as the tree.' },
  },
  better: {
    name: 'The same recursion with a memo per house',
    idea: 'Keep the take-or-skip recursion but remember each house\'s answer in a map keyed by the house\'s id. The first time a subtree is asked for, it is worked out; every later ask is a single lookup, so each house is solved once.',
    watch: ['memo', 'node.id', 'node.val', 'take', 'skip', 'best'],
    listing: `function solve({ root }) {
  const memo = new Map();
  function rob(node) {
    if (node === null) {
      return 0;
    }
    if (memo.has(node.id)) {
      return memo.get(node.id);
    }
    let take = node.val;
    if (node.left !== null) {
      take += rob(node.left.left) + rob(node.left.right);
    }
    if (node.right !== null) {
      take += rob(node.right.left) + rob(node.right.right);
    }
    const skip = rob(node.left) + rob(node.right);
    const best = Math.max(take, skip);
    memo.set(node.id, best);
    return best;
  }
  return rob(root);
}`,
    notes: [
      header,
      N(2, 'Creates the memo: house id → best total of that house\'s subtree.', 'The plain recursion solves the same subtrees repeatedly; storing each answer stops that.', 'A Map, filled as subtrees are finished.', 'Keying by amount would wrongly merge different houses with equal amounts.', 'Memoisation of a recursion over tree nodes.'),
      N(3, 'Declares rob(node): the most that can be taken from node\'s subtree.', 'Same question as the brute force, now with a memory.', 'Returns one number; reads and writes the shared memo.', 'A bottom-up table needs an explicit node order; the memo keeps the natural recursion.', 'Top-down dynamic programming.'),
      N(4, 'Checks for an empty spot below a leaf.', 'Calls arrive here through missing children and grandchildren.', 'A comparison with null, before the memo is consulted.', 'Storing an entry for null is impossible here because it has no id.', 'The base case of a tree recursion.'),
      N(5, 'Returns 0 for an empty subtree.', 'There is nothing to take.', 'A plain number, safe to add.', 'Returning null would force checks in every caller.', 'Neutral values for base cases.'),
      N(7, 'Checks whether this house was already solved.', 'A house is asked for once by its parent and once by its grandparent.', 'Map.has on the house id.', 'Checking memo.get() !== undefined works too but mixes the test with the read.', 'The lookup half of memoisation.'),
      N(8, 'Returns the stored answer without recomputing.', 'This is where the exponential repeats are cut off.', 'Map.get returns the number saved on line 19.', 'Recomputing here would bring back the brute force.', 'Reusing a stored subproblem.'),
      N(10, 'Starts the "take this house" total with its own amount.', 'Taking node gives its value and forbids its children.', 'take grows as grandchildren are added.', 'One long expression would hide the null checks.', 'Building up one option of a two-way choice.'),
      N(11, 'Checks for a left child, the way down to two grandchildren.', 'Grandchildren can only be reached through an existing child.', 'A comparison with null.', 'Reading node.left.left on a null child would throw.', 'Guarding a two-step pointer read.'),
      N(12, 'Adds the best of the two subtrees under the left child.', 'With node taken, the left child is out but its children are free.', 'Two recursive calls; each answer is saved for later.', 'The pair approach gets the same number from the child without these calls.', 'Skipping one level in a take-or-skip recursion.'),
      N(14, 'Checks for a right child.', 'Its children are the other two grandchildren.', 'A comparison with null.', 'Same guard as on the left.', 'Guarding a two-step pointer read.'),
      N(15, 'Adds the best of the two subtrees under the right child.', 'With node taken, the right child is out but its children are free.', 'Two recursive calls, saved in the memo.', 'Without the memo these calls would be repeated by the skip branch.', 'Skipping one level in a take-or-skip recursion.'),
      N(17, 'Works out the "skip this house" total from the two children.', 'Skipping node leaves each child free, so each child\'s best is used.', 'Two recursive calls; the grandchildren inside them are now memo hits.', 'This is the line that caused repeats in the plain recursion.', 'The skip branch of a take-or-skip recursion.'),
      N(18, 'Keeps the better of the two choices.', 'Every plan for this subtree takes node or does not.', 'Math.max of take and skip.', 'An if statement picking one does the same.', 'Choosing between two options.'),
      N(19, 'Saves this house\'s answer in the memo.', 'Any later ask for this subtree becomes one lookup.', 'Map.set with the house id as the key.', 'Saving before the work is done would store a wrong value.', 'The store half of memoisation.'),
      N(20, 'Returns the best total for this subtree.', 'The caller adds it into its own totals.', 'best is the number just saved.', 'Returning memo.get(node.id) gives the same number with an extra lookup.', 'The return of a memoised recursion.'),
      N(22, 'Asks for the best total of the whole tree.', 'The root\'s subtree is every house.', 'One call; the memo fills as it runs.', 'Starting anywhere else would leave houses out.', 'Kicking off a recursion at the root.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each house is worked out once; every other ask is a constant-time memo lookup, and each house is asked at most three times. The memo holds n entries and the call stack is as deep as the tree.' },
  },
  optimal: {
    name: 'Return a pair from every house: robbed and spared',
    idea: 'Let each house report two numbers: the best total of its subtree if it is taken, and the best total if it is not. A taken house adds its children\'s "not taken" numbers; a spared house adds, for each child, the larger of that child\'s two numbers. One post-order walk fills every pair once.',
    watch: ['node.id', 'node.val', 'left', 'right', 'robbed', 'spared', 'top'],
    listing: `function solve({ root }) {
  function pair(node) {
    if (node === null) {
      return [0, 0];
    }
    const left = pair(node.left);
    const right = pair(node.right);
    const robbed = node.val + left[1] + right[1];
    const spared = Math.max(left[0], left[1]) + Math.max(right[0], right[1]);
    return [robbed, spared];
  }
  const top = pair(root);
  return Math.max(top[0], top[1]);
}`,
    notes: [
      header,
      N(2, 'Declares pair(node): [best if node is taken, best if node is spared] for its subtree.', 'With both numbers in hand, a parent can obey the "no linked pair" rule without asking a grandchild anything.', 'Returns a two-element array; nothing is shared between calls.', 'A memo of best values also works but costs O(n) extra memory and still makes grandchild calls.', 'Tree DP that returns one value per state.'),
      N(3, 'Checks for an empty spot below a leaf.', 'Missing children still need an answer for their parent to add.', 'A comparison with null.', 'Checking children before each call would need two tests per node.', 'The base case of a tree recursion.'),
      N(4, 'Returns [0, 0] for an empty subtree.', 'Taking or sparing nothing both give 0.', 'Both numbers are 0, so the parent\'s sums need no special case.', 'Returning [-Infinity, 0] would also work, but 0 is simpler and safe since amounts are not negative.', 'Neutral values for base cases.'),
      N(6, 'Gets the pair for the left subtree.', 'The parent\'s two totals are built from these numbers.', 'A recursive call, finished before node is worked on: a post-order walk.', 'A memo map would let the brute force reuse results, but the pair needs no map.', 'Post-order traversal: children first.'),
      N(7, 'Gets the pair for the right subtree.', 'Both children must report before node can decide.', 'Another recursive call.', 'Visiting right first changes nothing in the result.', 'Post-order traversal: children first.'),
      N(8, 'Works out the total if node is taken.', 'Taking node forbids both children, so only their "spared" totals may be added.', 'node.val plus left[1] plus right[1].', 'Adding grandchildren\'s totals directly is what the brute force did, with repeated calls.', 'Combining child states under a constraint.'),
      N(9, 'Works out the total if node is spared.', 'With node left alone, each child may be taken or spared, whichever is larger.', 'The larger of each child\'s pair, added together.', 'Using only the children\'s "taken" totals would miss cases where skipping two levels pays more.', 'Combining child states freely.'),
      N(10, 'Returns both totals to the parent.', 'The parent needs each of them for its own two choices.', 'A new two-element array.', 'Returning an object { robbed, spared } is the same with names.', 'Returning several DP states at once.'),
      N(12, 'Gets the pair for the whole tree.', 'The root has no parent, so it may be taken or spared freely.', 'One call fills every pair in a single walk.', 'Calling twice for the two choices would double the work.', 'Kicking off a post-order walk.'),
      N(13, 'Returns the larger of the root\'s two totals.', 'The best plan either takes the root or not; nothing limits the choice at the top.', 'Math.max of top[0] and top[1].', 'Returning top[0] alone would force the root into the plan.', 'Reading the answer from the root\'s states.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each house is visited once and does constant work with its two children\'s pairs. Only the call stack is kept, as deep as the tree height h (n for a chain).' },
  },
  teaching: {
    statement: 'Houses stand on the nodes of a binary tree; each holds an amount of money (0 or more). A thief may take from any set of houses, except that two houses joined directly by an edge (a parent and its child) may not both be taken. Return the largest total the thief can take.',
    inputFormat: 'tree: the amounts written level by level, with null for a missing child. The first value is the top house.',
    outputFormat: 'One whole number: the largest allowed total.',
    intuition: 'For any house the choice is binary: take it or not. If each subtree tells its parent both "my best if my top house is taken" and "my best if it is not", the parent can make its own choice at once: taken means use the children\'s "not taken" numbers, not taken means use each child\'s better number.',
    bruteForce: 'Recursion that, at every house, compares "take it plus the best of the four grandchild subtrees" with "skip it plus the best of the two child subtrees". Correct, but the same subtrees are solved again and again: exponential time.',
    optimal: 'Post-order DP returning the pair [taken, spared] for every house: O(n) time and O(h) stack, with no memo table. The middle step, memoising the plain recursion by node, is also O(n) time but uses a map of n entries.',
    edgeCases: [
      'A single house: take it.',
      'Houses holding 0: taking or skipping them makes no difference, and the answer may be 0.',
      'A chain (every house has one child): the best plan is not simply every other level, as 4 → 0 → 0 → 7 shows (4 + 7 = 11).',
      'A root worth little above rich children: skip the root and take the children.',
    ],
    mistakes: [
      'Summing alternate levels of the tree (all even depths or all odd depths); the best plan can skip two levels in a row.',
      'Forgetting that a skipped house lets each child choose freely, and forcing the children to be taken.',
      'Memoising by node value instead of by node identity, so two different houses with the same amount share an answer.',
    ],
    hints: [
      'What two numbers would a parent need from each child to decide whether to take itself?',
      'If a house is not taken, must its children be taken?',
      'The plain recursion asks the same subtree several times. Which order of visiting removes that?',
    ],
    interview: 'Show the take-or-skip recurrence first and point out the repeated grandchild calls. Then either memoise by node (O(n) time and memory) or, better, return the pair [taken, spared] from a post-order walk: O(n) time and only the call stack. Mention the recursion depth on a long chain; an explicit stack removes it if needed.',
  },
  examples: [
    { name: 'Root and grandchildren win', raw: { tree: '6, 2, 9, null, 7, 1, 4' }, why: 'Taking 6 with the grandchildren 7, 1 and 4 gives 18, which beats the two children 2 + 9 = 11 and every other mix.' },
    { name: 'Skewed chain, two levels skipped', raw: { tree: '4, null, 0, null, 0, null, 7' }, why: 'A chain 4 → 0 → 0 → 7: taking the top and the bottom gives 11, more than either set of alternate levels (4 or 7).' },
    { name: 'Single house', raw: { tree: '5' }, why: 'The smallest tree: the only house is taken.' },
    { name: 'Poor root, rich children', raw: { tree: '1, 8, 5, 0, 3' }, why: 'Skipping the root and taking 8 and 5 gives 13; the zero-valued leaf adds nothing either way.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 1 : randInt(rand, 2, MAX_NODES);
    const value = (): number => (rand() < 0.2 ? 0 : randInt(rand, 1, 30));
    const root: TreeNode = { val: value(), left: null, right: null };
    const all: TreeNode[] = [root];
    const line = rand() < 0.25;
    for (let k = 1; k < n; k++) {
      const open = line ? all.slice(-1) : all.filter((x) => x.left === null || x.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      const node: TreeNode = { val: value(), left: null, right: null };
      if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    return { tree: writeLevelTree(root) };
  },
});
