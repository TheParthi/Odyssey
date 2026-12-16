import type { Parsed, Viz } from '../../../types.js';
import { err, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { parseTree, rootOf, type Level } from '../../tree/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node as the listing sees it; `id` is its level-order position, used only by the picture. */
interface Node {
  val: number;
  left: Node | null;
  right: Node | null;
  id: number;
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
  readonly level: Level;
}

const MAX_NODES = 9;

/** Real nodes (with level-order ids) and their shape from a level array. */
function build(level: Level): { root: Node | null; shape: Shape[] } {
  const slots = level.map((v): Node | null => (v === null ? null : { val: v, left: null, right: null, id: 0 }));
  let k = 1;
  for (let i = 0; i < slots.length && k < slots.length; i++) {
    const n = slots[i];
    if (n === null || n === undefined) continue;
    n.left = slots[k] ?? null;
    n.right = slots[k + 1] ?? null;
    k += 2;
  }
  const nodes = slots.filter((n): n is Node => n !== null);
  nodes.forEach((n, i) => {
    n.id = i;
  });
  const shape = nodes.map((n) => ({ id: n.id, value: n.val, left: n.left === null ? null : n.left.id, right: n.right === null ? null : n.right.id }));
  return { root: slots[0] ?? null, shape };
}

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const sums = v['sums'];
  const done = Array.isArray(sums) ? sums.filter((x): x is number => typeof x === 'number') : [];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: done.length > 0 ? [done] : [],
  };
}

const header = solveNote(
  'says whether cutting one edge can split the tree into two parts with equal sums',
  'root (the tree\'s top node)',
  'A plain function; the nodes are plain objects with val, left and right, and they are not changed.',
  'Splitting a hierarchy into two balanced halves: workloads, network segments, budget trees.',
);

/** Sum of a subtree (used by the generator only). */
const subtotal = (t: TreeNode | null): number => (t === null ? 0 : t.val + subtotal(t.left) + subtotal(t.right));

export const equalTreePartition = problem<In, boolean>({
  id: 'equal-tree-partition',
  title: 'Equal Tree Partition',
  source: restCredit(541, 'Equal Tree Partition', [
    tufPage('equal-tree-partition', 'Equal Tree Partition'),
    doocs(663, 'Equal Tree Partition'),
    leetcode('equal-tree-partition', 663, 'Equal Tree Partition'),
  ]),
  family: 'tree',
  catalogueIds: ['t0541'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null for a missing child: 3, 4, 5, 1, 3. 1 to ${S(MAX_NODES)} nodes, values -99 to 99 (repeats allowed).`,
    },
  ],
  limits: `1–${S(MAX_NODES)} nodes with values from -99 to 99. (The original allows up to 10⁴ nodes with values up to ±10⁵.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const b = build(t.input);
    if (b.root === null) return err('tree', 'The tree needs at least one node.');
    return { ok: true, input: { root: b.root, shape: b.shape, level: t.input } };
  },
  oracle({ level }) {
    const root = rootOf(level);
    if (root === null) return false;
    const edges: Array<[TreeNode, 'left' | 'right']> = [];
    const stack: TreeNode[] = [root];
    while (stack.length > 0) {
      const n = stack.pop();
      if (n === undefined) break;
      if (n.left !== null) {
        edges.push([n, 'left']);
        stack.push(n.left);
      }
      if (n.right !== null) {
        edges.push([n, 'right']);
        stack.push(n.right);
      }
    }
    const add = (t: TreeNode | null): number => {
      let s = 0;
      const todo: TreeNode[] = t === null ? [] : [t];
      while (todo.length > 0) {
        const d = todo.pop();
        if (d === undefined) break;
        s += d.val;
        if (d.left !== null) todo.push(d.left);
        if (d.right !== null) todo.push(d.right);
      }
      return s;
    };
    for (const [parent, side] of edges) {
      const child = parent[side];
      parent[side] = null;
      const a = add(root);
      const b = add(child);
      parent[side] = child;
      if (a === b) return true;
    }
    return false;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every edge and sum the part it cuts off',
    idea: 'Cutting the edge above a node splits off exactly that node\'s subtree. So find the whole tree\'s sum once, then for every node except the root add up its subtree again and check whether it is half of the whole (twice the part equals the whole). The repeated subtree sums cost quadratic time on a skewed tree.',
    watch: ['node.val', 'part', 'whole', 'node.id'],
    listing: `function solve({ root }) {
  let whole = 0;
  let part = 0;
  function total(node) {
    if (node === null) {
      return 0;
    }
    return node.val + total(node.left) + total(node.right);
  }
  function tryCut(node) {
    if (node === null) {
      return false;
    }
    part = total(node);
    if (node !== root && 2 * part === whole) {
      return true;
    }
    return tryCut(node.left) || tryCut(node.right);
  }
  whole = total(root);
  return tryCut(root);
}`,
    notes: [
      header,
      N(2, 'Declares whole, the sum of the entire tree.', 'Each part is compared with it.', 'Starts at 0 and is filled once before any cut is tried.', 'Passing it as a parameter would work; a shared variable stays visible in the panel.', 'Keeping a global total for later comparisons.'),
      N(3, 'Declares part, the sum of the piece a cut would split off.', 'A cut is good when this piece is exactly half of the whole.', 'Starts at 0 and is overwritten at every node.', 'A local constant inside tryCut works the same.', 'Holding an intermediate result.'),
      N(4, 'Defines total, which adds up every value in a subtree.', 'Both the whole tree and each cut-off piece are subtree sums.', 'Returns the node\'s value plus the totals of its children.', 'An explicit stack would avoid recursion.', 'Recursive aggregation over a tree.'),
      N(5, 'Checks for an empty subtree.', 'An empty subtree adds nothing.', 'Compares node with null.', 'Checking children before each call would repeat the test.', 'The base case of a recursive sum.'),
      N(6, 'Returns 0 for an empty subtree.', 'Zero is the neutral value of a sum.', 'Returns the number 0.', 'Returning null would turn the sum into NaN.', 'The base value of a sum.'),
      N(8, 'Adds this value to the totals of both subtrees.', 'A subtree\'s total is its root plus everything below.', 'Two recursive calls and two additions.', 'Remembering each total would avoid repeats; that is the optimal idea.', 'Recursive sum of a tree.'),
      N(10, 'Defines tryCut, which tests the edge above every node.', 'Cutting the edge above a node separates exactly that node\'s subtree.', 'Returns true as soon as one good cut is found.', 'Listing the edges first and testing them in a loop is the same work.', 'Trying every candidate of a search.'),
      N(11, 'Checks for a missing node.', 'A gap has no edge above it to cut.', 'Compares node with null.', 'Checking children before each call would repeat the test.', 'The base case of a recursive search.'),
      N(12, 'Reports that no cut was found here.', 'An empty branch offers no edge.', 'Returns false to the caller.', 'Returning undefined would also be falsy, but less clear.', 'A failed branch of a search.'),
      N(14, 'Sums the subtree that cutting above this node would split off.', 'That piece and the rest must both equal half of the whole.', 'Calls total on this node.', 'Computing all sums once in post-order is the optimal approach.', 'Computing a candidate\'s value on demand.'),
      N(15, 'Checks for a good cut: not the root, and the piece is exactly half.', 'The root has no edge above it, and the two parts are equal only when the piece is half of the whole.', 'Compares 2 × part with whole, which avoids halves of odd numbers.', 'Testing part === whole / 2 also works but involves fractions for odd sums.', 'Checking a split for balance.'),
      N(16, 'Reports a good cut.', 'One good edge is enough for the answer.', 'Returns true; the || on the way up stops further searching.', 'Counting all good edges would answer a different question.', 'Stopping a search at the first success.'),
      N(18, 'Tries the edges in the left subtree, then the right.', 'A good edge may be anywhere below.', '|| stops after the left side if it already found one.', 'Trying the right side first gives the same answer.', 'Depth-first search with early exit.'),
      N(20, 'Sums the whole tree once.', 'Every candidate piece is compared with this total.', 'whole becomes total(root).', 'Summing it again for every node would be wasteful.', 'Computing a fixed reference value before a search.'),
      N(21, 'Searches all edges and returns the result.', 'The answer is whether any edge gives a good cut.', 'Starts tryCut at the root; the root itself is skipped inside.', 'Starting at the children would skip the root check entirely.', 'Starting a recursive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(h)', reason: 'For each of the n nodes the subtree is summed again, so a node is added once per ancestor; a skewed tree needs about n²/2 additions. Only the recursion stack of height h is used.' },
  },
  optimal: {
    name: 'Record every subtree sum in one post-order walk',
    idea: 'One post-order walk computes every subtree sum and writes it down; the root\'s sum comes last and is the whole. Remove that last entry, since the root has no edge above it. A cut exists exactly when the whole is even and half of it appears among the remaining sums. Dropping only the root\'s own entry (not every entry equal to the whole) keeps the case of a total of 0 correct.',
    watch: ['node.val', 's', 'sums', 'whole', 'node.id'],
    listing: `function solve({ root }) {
  const sums = [];
  let whole = 0;
  let s = 0;
  function sum(node) {
    if (node === null) {
      return 0;
    }
    s = node.val + sum(node.left) + sum(node.right);
    sums.push(s);
    return s;
  }
  whole = sum(root);
  sums.pop();
  if (whole % 2 !== 0) {
    return false;
  }
  return sums.includes(whole / 2);
}`,
    notes: [
      header,
      N(2, 'Creates sums, the list of every subtree\'s sum.', 'Each entry is the size of the piece a cut above that node would split off.', 'An empty array; post-order puts the root\'s sum last.', 'A Set loses repeated sums, and then removing the root\'s entry can remove a real piece too.', 'Recording every candidate value in one pass.'),
      N(3, 'Declares whole, the sum of the entire tree.', 'A good piece is exactly half of it.', 'Starts at 0 and is set when the walk returns.', 'Summing the tree separately first would cost a second walk.', 'Keeping a total for a final check.'),
      N(4, 'Declares s, the sum of the subtree just finished.', 'It is recorded and returned right after it is computed.', 'Starts at 0 and is overwritten at every node.', 'A local constant inside sum is the more usual style; here it stays visible in the panel.', 'Holding an intermediate result.'),
      N(5, 'Defines sum, which returns a subtree\'s total and records it.', 'Children must be finished before their parent\'s total is known.', 'Post-order: both children first, then the node.', 'Pre-order cannot work, because a node needs its children\'s totals.', 'Bottom-up aggregation over a tree.'),
      N(6, 'Checks for an empty subtree.', 'An empty subtree is not a piece and adds nothing.', 'Compares node with null.', 'Checking children before each call would repeat the test.', 'The base case of a recursive sum.'),
      N(7, 'Returns 0 without recording anything.', 'There is no edge above a missing child, so no piece to record.', 'Returns the number 0.', 'Recording 0 here would invent cuts that do not exist.', 'The base value of a sum.'),
      N(9, 'Computes this subtree\'s total from the children\'s totals.', 'Each child reports its whole subtree, so nothing is summed twice.', 'Two recursive calls plus this value; s is set after both return.', 'Calling a separate total for every node is the quadratic brute force.', 'Combining children\'s answers in post-order.'),
      N(10, 'Records this subtree\'s total.', 'It is the piece split off by cutting the edge above this node.', 'push adds s to sums.', 'Checking against half of the whole here is impossible: the whole is not known yet.', 'Collecting candidates for a later check.'),
      N(11, 'Hands the total up to the parent.', 'The parent needs it for its own total.', 'Returns s, the subtree total.', 'Returning sums would mix up the two jobs of the walk.', 'Returning an aggregate from a post-order walk.'),
      N(13, 'Walks the whole tree and keeps the root\'s total.', 'The root\'s total is the whole tree\'s sum.', 'whole becomes the value sum returns for the root.', 'Reading the last entry of sums gives the same value.', 'Starting a recursive aggregation.'),
      N(14, 'Removes the root\'s own entry from the list.', 'The root has no edge above it, so its sum is not a valid piece.', 'pop removes the last entry, which post-order makes the root\'s.', 'Filtering out every entry equal to whole would wrongly drop a real piece of sum 0 when the whole is 0.', 'Excluding a special candidate.'),
      N(15, 'Checks whether the whole is odd.', 'An odd total cannot be split into two equal whole-number halves.', 'whole % 2 is 1 or -1 for odd numbers, so !== 0 catches negatives too.', 'Testing === 1 would miss negative odd totals.', 'A parity shortcut before a search.'),
      N(16, 'Reports that no equal split exists.', 'Two equal integer parts always add up to an even number.', 'Returns false at once.', 'Searching anyway would compare with a fraction and also return false, just later.', 'Rejecting early.'),
      N(18, 'Says whether some piece is exactly half of the whole.', 'Cutting above that node leaves two parts of whole / 2 each.', 'includes scans the recorded sums.', 'A Set or a count map gives O(1) lookups; one scan here is still O(n).', 'Looking up a target among recorded values.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One walk visits each node once and records one sum per node; the final scan is also O(n). The list holds n sums and the stack is at most the height.' },
  },
  teaching: {
    statement: 'Given a binary tree of integers, decide whether you can delete exactly one edge so that the tree falls into two trees whose values add up to the same total.',
    inputFormat: 'tree: values row by row, null for a missing child, 1 to 9 nodes with values from -99 to 99; values may repeat. The listing receives the root node.',
    outputFormat: 'true if some single edge splits the tree into two parts with equal sums, false if none does.',
    intuition: 'Removing the edge above a node splits off exactly that node\'s subtree, and the rest is everything else. Both parts are equal precisely when that subtree sums to half of the whole tree. So the question becomes: does any subtree other than the whole tree sum to half the total?',
    bruteForce: 'Compute the total, then for each non-root node sum its subtree again and compare twice that with the total: O(n²) time.',
    optimal: 'One post-order walk records every subtree sum; drop the root\'s own sum, then check that the total is even and its half is among the rest. O(n) time and memory.',
    edgeCases: [
      'A single node → there is no edge to cut, so the answer is false.',
      'A total of 0 → the whole tree also sums to 0, so the root\'s own entry must be excluded; a real subtree summing to 0 still counts.',
      'An odd total → false straight away, negative odd totals included.',
      'Negative values: a piece can be larger than the whole, so no pruning by size is possible.',
    ],
    mistakes: [
      'Counting the whole tree (the root\'s sum) as a piece, which makes a total of 0 always look splittable.',
      'Using a set and deleting the whole from it, which also deletes a genuine subtree with the same sum.',
      'Testing whole % 2 === 1, which misses negative odd totals.',
      'Comparing with whole / 2 without the parity check, which can match nothing but hides the reason.',
    ],
    hints: [
      'If you cut the edge above some node, what exactly ends up in the piece that falls away?',
      'Which subtree sum must never be used as a candidate piece, and why does it matter most when the total is 0?',
    ],
    interview: 'Turn the edge question into a subtree-sum question first. Then give the one-pass post-order collection, and point out the total-zero trap with the root\'s own sum; interviewers often probe exactly that case.',
  },
  examples: [
    { name: 'Left subtree is half', raw: { tree: '3, 4, 5, 1, 3' }, why: 'The total is 16 and the left subtree 4 + 1 + 3 = 8: cutting the root\'s left edge gives 8 and 8, so true.' },
    { name: 'Odd total', raw: { tree: '1, 2, 4' }, why: 'The total 7 is odd, so no split can be equal: false at the parity check.' },
    { name: 'Even total, no match', raw: { tree: '2, 3, -1' }, why: 'Half of 4 is 2, but the pieces sum to 3 and -1: false, with a negative value.' },
    { name: 'Total zero with a zero piece', raw: { tree: '1, -1, 0' }, why: 'The total is 0; the right leaf 0 is a real piece of sum 0, so cutting it gives 0 and 0: true.' },
    { name: 'Single zero', raw: { tree: '0' }, why: 'The whole tree sums to 0 but has no edge to cut; dropping the root\'s own sum gives false.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const hi = rand() < 0.5 ? 5 : 40;
    const val = (): number => randInt(rand, -hi, hi);
    const root: TreeNode = { val: val(), left: null, right: null };
    const all: TreeNode[] = [root];
    const chain = rand() < 0.2;
    for (let k = 1; k < n; k++) {
      const node: TreeNode = { val: val(), left: null, right: null };
      const open = chain ? [all[all.length - 1] ?? root] : all.filter((t) => t.left === null || t.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    const pick = all[randInt(rand, 1, all.length - 1)];
    if (all.length > 1 && pick !== undefined && rand() < 0.5) {
      const rest = subtotal(root) - root.val;
      const want = 2 * subtotal(pick) - rest;
      if (want >= -99 && want <= 99) root.val = want;
    }
    return { tree: writeLevelTree(root) };
  },
});
