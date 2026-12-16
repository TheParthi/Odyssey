import type { Parsed, Viz } from '../../../types.js';
import { parseTree, randomTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  readonly root: Node | null;
  readonly k: number;
  readonly shape: ReadonlyArray<Shape>;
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
  const count = v['count'];
  const keep = v['keep'];
  const row = Array.isArray(keep) ? keep.filter((x): x is number => typeof x === 'number') : [];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: typeof count === 'number' ? (row.length > 0 ? [[count], row] : [[count]]) : [],
  };
}

const header = solveNote(
  'counts the nodes whose subtree holds at least k values smaller than the node itself',
  'root (the top node of the tree) and k (how many smaller values a node needs)',
  'A plain function with a recursive helper inside, so the helper can read k and add to the count.',
  'Ranking checks in hierarchies, such as finding managers who outrank at least k people in their own team.',
);

export const countNodesThatAreGreatEnough = problem<In, number>({
  id: 'count-nodes-that-are-great-enough',
  title: 'Count Nodes That Are Great Enough',
  source: restCredit(822, 'Count Nodes That Are Great Enough', [
    tufPage('count-nodes-that-are-great-enough', 'Count Nodes That Are Great Enough'),
    doocs(2792, 'Count Nodes That Are Great Enough'),
    leetcode('count-nodes-that-are-great-enough', 2792, 'Count Nodes That Are Great Enough'),
  ]),
  family: 'tree',
  catalogueIds: ['t0822'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 6, 3, 9, 1, 4. 1 to ${S(MAX_NODES)} nodes, each from 1 to 99.` },
    { name: 'k', label: 'k', hint: 'How many smaller values a node needs below it, 1 to 10.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes, values 1 to 99, k from 1 to 10. (The original allows up to 10,000 nodes with values up to 10,000; nine keep every subtree visible.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    if (t.input.some((v) => v !== null && v < 1)) return err('tree', 'Every value must be at least 1.');
    const k = intValue(raw['k'], 'k', 1, 10);
    if (!k.ok) return k;
    const built = build(t.input);
    return { ok: true, input: { root: built.root, k: k.input, shape: built.shape } };
  },
  oracle({ shape, k }) {
    const values = (id: number | null): number[] => {
      if (id === null) return [];
      const s = shape[id];
      if (s === undefined) return [];
      return [s.value, ...values(s.left), ...values(s.right)];
    };
    return shape.filter((s) => values(s.id).filter((x) => x < s.value).length >= k).length;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Collect every subtree and count the smaller values',
    idea: 'Visit every node. For each one, gather all values of its subtree into a list, count how many are smaller than the node\'s own value, and count the node when that number reaches k. A deep node is gathered again for every ancestor, so this costs about n × h.',
    watch: ['node.id', 'node.val', 'values', 'smaller', 'count', 'stack.length'],
    listing: `function solve({ root, k }) {
  function collect(node, out) {
    if (node === null) {
      return out;
    }
    out.push(node.val);
    collect(node.left, out);
    collect(node.right, out);
    return out;
  }
  let count = 0;
  let node = null;
  let values = [];
  let smaller = 0;
  const stack = [root];
  while (stack.length > 0) {
    node = stack.pop();
    values = collect(node, []);
    smaller = values.filter((x) => x < node.val).length;
    if (smaller >= k) {
      count++;
    }
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Declares collect, which gathers every value of a subtree into out.', 'Each candidate node is compared with its whole subtree.', 'A preorder recursion that pushes into one shared list.', 'Returning new arrays and joining them would copy values at every level.', 'Flattening a subtree into a list.'),
      N(3, 'Checks for a missing child.', 'An empty subtree adds no values.', 'A strict comparison with null.', 'Testing children before each call adds checks at every node.', 'The base case of a tree recursion.'),
      N(4, 'Returns the list unchanged for an empty subtree.', 'There is nothing to add from here.', 'The same array goes back to the caller.', 'Returning nothing would also work, since the list is shared.', 'The neutral case of a gathering walk.'),
      N(6, 'Adds this node\'s value to the list.', 'The node itself belongs to its own subtree.', 'push appends at the end.', 'Leaving the node out would also work, because it is never smaller than itself.', 'Collecting values in preorder.'),
      N(7, 'Gathers the left subtree\'s values.', 'Smaller values may sit on either side.', 'A recursive call with the same list.', 'Only a BST could skip a side, and this is any binary tree.', 'Visiting every node below.'),
      N(8, 'Gathers the right subtree\'s values.', 'Smaller values may sit on either side.', 'A recursive call with the same list.', 'The order of the two calls does not change the count.', 'Visiting every node below.'),
      N(9, 'Returns the filled list.', 'The caller counts the smaller values in it.', 'The same array, now holding the whole subtree.', 'Counting inside collect would need the node value passed down.', 'Returning an accumulator.'),
      N(11, 'Starts the count of great-enough nodes at zero.', 'Nothing has been checked yet.', 'A plain counter.', 'Collecting the passing nodes would allow listing them, not needed here.', 'Counting items that pass a test.'),
      N(12, 'Declares node, the candidate being checked.', 'Declared before the loop so it stays visible in the panel.', 'Filled by every pop from the stack.', 'A const inside the loop would be out of view between passes.', 'Loop variables shown across passes.'),
      N(13, 'Declares values, the candidate\'s subtree as a list.', 'The count of smaller values is read from it.', 'Replaced by a fresh list on every pass.', 'Reusing one array and clearing it saves memory but hides the steps.', 'Holding an intermediate result.'),
      N(14, 'Declares smaller, how many subtree values are below the candidate.', 'The test compares this number with k.', 'Filled on every pass.', 'Counting in a loop instead of filter shows each comparison, with more steps.', 'Holding a computed count.'),
      N(15, 'Puts the root on the stack.', 'Every node must be tried as a candidate.', 'The tree has at least one node, so the root is real.', 'A recursive visit would try the same nodes.', 'Starting an iterative walk.'),
      N(16, 'Keeps going while candidates are waiting.', 'Each node is taken exactly once.', 'The stack shrinks by one and grows by the node\'s children.', 'A queue would visit the nodes in a different order with the same count.', 'The loop of an iterative walk.'),
      N(17, 'Takes the next candidate off the stack.', 'Its subtree is checked on this pass.', 'pop removes the last element.', 'Any visiting order works: each node is judged on its own.', 'Iterative depth-first search.'),
      N(18, 'Gathers the candidate\'s whole subtree.', 'The rule looks only at values below (and including) the node.', 'collect starts with a fresh empty list.', 'Passing one shared list across passes would mix subtrees.', 'Running a per-item gathering step.'),
      N(19, 'Counts the subtree values smaller than the candidate.', 'A node is great enough when at least k of them are smaller.', 'filter keeps the smaller values; length counts them.', 'Sorting and binary searching would be slower for one query.', 'Counting matches in a list.'),
      N(20, 'Checks whether at least k values are smaller.', 'That also means the subtree has at least k nodes, so both parts of the rule hold.', 'A plain comparison with k.', 'A separate size check would be redundant: smaller values are subtree nodes.', 'Branching on a computed count.'),
      N(21, 'Counts this node as great enough.', 'It beats at least k values in its own subtree.', 'count grows by one.', 'Recording the node id too would let the picture list them.', 'Counting passes.'),
      N(23, 'Checks for a left child.', 'It is a candidate too.', 'A null test on node.left.', 'Pushing null and skipping it later adds passes.', 'Guarding child pushes.'),
      N(24, 'Pushes the left child.', 'It will be checked on a later pass.', 'push puts it on top of the stack.', 'The order of the pushes does not change the count.', 'Visiting every node.'),
      N(26, 'Checks for a right child.', 'It is a candidate too.', 'A null test on node.right.', 'The same guard as for the left child.', 'Guarding child pushes.'),
      N(27, 'Pushes the right child.', 'It will be checked on a later pass.', 'push puts it on top of the stack.', 'The order of the pushes does not change the count.', 'Visiting every node.'),
      N(30, 'Returns the number of great-enough nodes.', 'Every node has been checked.', 'count is returned.', 'Returning the passing nodes would answer which, not how many.', 'Returning a count.'),
    ],
    complexity: { time: 'O(n · h)', space: 'O(n)', reason: 'Each node is gathered once for itself and once for every ancestor, up to h + 1 times (h is the height). The gathered list and the stack hold up to n values.' },
  },
  optimal: {
    name: 'Bottom-up: pass up only the k smallest values',
    idea: 'A node is great enough exactly when the k-th smallest value of its subtree is below its own value. So each subtree only needs to report its k smallest values. A node merges its children\'s two short lists with its own value, keeps the k smallest, checks the k-th one against itself, and passes the short list up. Larger values can never matter to any ancestor.',
    watch: ['node.id', 'node.val', 'left', 'right', 'keep', 'count'],
    listing: `function solve({ root, k }) {
  let count = 0;
  function smallest(node) {
    if (node === null) {
      return [];
    }
    const left = smallest(node.left);
    const right = smallest(node.right);
    const keep = [...left, ...right, node.val].sort((a, b) => a - b).slice(0, k);
    if (keep.length === k && keep[k - 1] < node.val) {
      count++;
    }
    return keep;
  }
  smallest(root);
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of great-enough nodes at zero.', 'Each node adds one when its own check passes.', 'A counter shared by every call of smallest.', 'Returning (list, count) pairs would avoid the shared counter, with more code.', 'A shared accumulator for a recursion.'),
      N(3, 'Declares smallest, which returns the k smallest values of a subtree in order.', 'An ancestor only ever needs that many of the smallest values to decide.', 'A postorder recursion: children first, then the node.', 'Returning the whole subtree is the brute force and costs n × h.', 'Bottom-up merging with a size cap.'),
      N(4, 'Checks for a missing child.', 'An empty subtree has no values to report.', 'A strict comparison with null.', 'Testing children before calling would add checks at every node.', 'The base case of a tree recursion.'),
      N(5, 'Returns an empty list for an empty subtree.', 'It adds nothing when merged into the parent\'s list.', 'A new empty array.', 'Returning null would force null checks in the merge.', 'The neutral value of a merge.'),
      N(7, 'Gets the k smallest values of the left subtree.', 'They are candidates for this node\'s k smallest.', 'A recursive call; it also counts nodes inside the left subtree.', 'Skipping it would miss great-enough nodes on the left.', 'Postorder: children first.'),
      N(8, 'Gets the k smallest values of the right subtree.', 'They are candidates for this node\'s k smallest too.', 'A recursive call; it also counts nodes inside the right subtree.', 'The order of the two calls does not change the result.', 'Postorder: children first.'),
      N(9, 'Merges both lists with this value and keeps the k smallest.', 'Any value beyond the k-th smallest here can never be among an ancestor\'s k smallest.', 'Sort numerically ((a, b) => a - b), then slice the first k; at most 2k + 1 values are sorted.', 'A two-pointer merge of the sorted lists avoids the sort, with more lines.', 'Keeping a bounded summary of a subtree.'),
      N(10, 'Checks whether at least k values exist and the k-th smallest is below this node.', 'If the k-th smallest is smaller, then k values are smaller (the node itself is never smaller than itself).', 'The list holds fewer than k values only when the subtree is smaller than k.', 'Counting values below node.val in keep gives the same answer.', 'Order statistics with a capped list.'),
      N(11, 'Counts this node as great enough.', 'At least k values in its subtree are smaller.', 'count grows by one.', 'Recording the node too would let the picture list them.', 'Counting passes.'),
      N(13, 'Passes the k smallest values up to the parent.', 'The parent decides with them without seeing the rest of this subtree.', 'Returns the capped, sorted list.', 'Returning the full merged list would bring back the brute-force cost.', 'Returning a bounded summary.'),
      N(15, 'Runs the walk from the root.', 'Every node is decided and counted during this one walk.', 'The root\'s list itself is not needed; the count is.', 'Calling it once per node would repeat work.', 'Starting a recursion for its side effects.'),
      N(16, 'Returns the number of great-enough nodes.', 'The walk has checked every node.', 'count is returned.', 'Returning the nodes would answer which, not how many.', 'Returning a count.'),
    ],
    complexity: { time: 'O(n · k log k)', space: 'O(h · k)', reason: 'Every node sorts at most 2k + 1 values once. Lists of up to k values are held along the current root-to-node path, which is at most h + 1 nodes long.' },
  },
  teaching: {
    statement: 'You get a binary tree of positive values and a number k. A node is great enough when its subtree (the node and everything below it) has at least k nodes and the node\'s value is strictly larger than at least k values in that subtree. Return how many nodes are great enough.',
    inputFormat: 'tree: the values level by level with null for a missing child, e.g. 6, 3, 9, 1, 4. k: a whole number from 1 to 10.',
    outputFormat: 'One whole number: how many nodes are larger than at least k values of their own subtree.',
    intuition: 'Comparing a node with its whole subtree is wasteful: only the k smallest values below it decide the answer. And the k smallest of a subtree come from the k smallest of each child plus the node itself, so a short sorted list can travel up the tree.',
    bruteForce: 'For every node gather its whole subtree and count the values smaller than it: O(n · h).',
    optimal: 'Postorder walk returning each subtree\'s k smallest values; a node passes when there are k of them and the k-th is below its value: O(n · k log k).',
    edgeCases: [
      'k = 1: a node passes when anything below it is smaller.',
      'A single node never passes: nothing in its subtree is smaller than itself.',
      'Equal values do not count: "larger" is strict.',
      'A skewed chain: the subtree sizes shrink by one going down.',
      'k larger than the tree: no node can pass.',
    ],
    mistakes: [
      'Counting the node itself as one of the k smaller values.',
      'Using <= instead of <, so equal values count as smaller.',
      'Sorting numbers with the default sort, which compares them as text (10 before 9).',
      'Passing up whole subtrees and recreating the brute-force cost.',
    ],
    hints: [
      'To know whether a node beats k values below it, which of those values do you actually need to see?',
      'If each child tells you its k smallest values, can you find the k smallest of the parent\'s subtree?',
    ],
    interview: 'Clarify that the subtree includes the node and that "larger" is strict. Present the gather-everything brute force, then the bounded bottom-up summary. Note that k is at most 10, which makes sorting tiny lists effectively constant work, so the pass is close to O(n).',
  },
  examples: [
    { name: 'Root beats two', raw: { tree: '6, 3, 9, 1, 4', k: '2' }, why: 'Only 6 has at least two smaller values below it (3, 1, 4); 3 beats just one: 1.' },
    { name: 'k is 1', raw: { tree: '5, 2, 8, null, null, 7', k: '1' }, why: '5 beats 2 and 7, 8 beats its left child 7, and the leaves beat nothing: 2 nodes.' },
    { name: 'Single node', raw: { tree: '4', k: '1' }, why: 'Nothing in its subtree is smaller than itself: 0.' },
    { name: 'Descending chain', raw: { tree: '9, 8, null, 7, null, 6', k: '2' }, why: 'A skewed tree: 9 and 8 each sit above two or more smaller values; 7 has only one below: 2.' },
    { name: 'Equal values', raw: { tree: '5, 5, 5', k: '1' }, why: 'Ties are not smaller, so no node passes: 0.' },
    { name: 'k too large', raw: { tree: '7, 2, 3, 1, 1, 2', k: '10' }, why: 'The tree has six nodes, so nobody can beat ten values: 0.' },
  ],
  generate(rand) {
    const shape = randomTree(rand, 1, MAX_NODES);
    const hi = rand() < 0.4 ? 5 : 99;
    const tree = shape.split(', ').map((t) => (t === 'null' ? t : S(randInt(rand, 1, hi)))).join(', ');
    return { tree, k: S(rand() < 0.8 ? randInt(rand, 1, 4) : randInt(rand, 5, 10)) };
  },
});
