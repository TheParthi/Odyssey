import type { Parsed, Viz } from '../../../types.js';
import { parseTree, randomTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, err, leetcode, nums, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;

/** Real nodes (with level-order ids) and their shape from a level array. */
function build(level: Level): In {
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
  const parent = v['parent.id'];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: typeof parent === 'number' ? [parent] : [],
    queue: [],
    output: [nums(v['lonely'])],
  };
}

const header = solveNote(
  'returns the values of all lonely nodes, a lonely node being the only child of its parent',
  'root (the tree\'s top node; the tree has at least one node)',
  'A plain function; the brute force uses a queue and a search helper, the optimal one a single recursion.',
  'Spotting single-child links in a hierarchy, such as managers with exactly one report.',
);

const bruteApproach = {
  name: 'Find each node\'s parent by searching from the root',
  idea: 'Visit every node in level order. For each one, search the whole tree from the root for its parent, then look at the parent: if the parent\'s other child slot is empty, the node is lonely. Correct, but every node triggers a fresh search of the tree, so the work grows like n × n.',
  watch: ['node.id', 'node.val', 'parent.id', 'lonely', 'queue.length'],
  listing: `function solve({ root }) {
  function findParent(cur, target) {
    if (cur === null) {
      return null;
    }
    if (cur.left === target || cur.right === target) {
      return cur;
    }
    return findParent(cur.left, target) ?? findParent(cur.right, target);
  }
  const lonely = [];
  const queue = [root];
  let node = null;
  let parent = null;
  while (queue.length > 0) {
    node = queue.shift();
    parent = findParent(root, node);
    if (parent !== null && (parent.left === null || parent.right === null)) {
      lonely.push(node.val);
    }
    if (node.left !== null) {
      queue.push(node.left);
    }
    if (node.right !== null) {
      queue.push(node.right);
    }
  }
  return lonely;
}`,
  notes: [
    header,
    N(2, 'Declares findParent, which searches below cur for the parent of target.', 'Nodes here have no parent links, so the parent must be found by searching.', 'A depth-first recursion comparing each node\'s children with target.', 'Building a parent map once would make each lookup instant; that is a step towards the optimal idea.', 'Searching a tree without parent pointers.'),
    N(3, 'Checks for a missing node.', 'An empty spot cannot be anyone\'s parent.', 'A strict comparison with null.', 'Checking children before each call would need the test twice.', 'The base case of a tree recursion.'),
    N(4, 'Reports "not found here".', 'The search must go on elsewhere.', 'null means no parent below this spot.', 'Returning undefined would also work with ??, but null is clearer.', 'A "nothing found" value in a search.'),
    N(6, 'Checks whether target is a child of cur.', 'That makes cur the parent being searched for.', 'Compares node objects by identity, not by value.', 'Comparing values would fail when two nodes share a value.', 'Identity checks between tree nodes.'),
    N(7, 'Returns cur as the parent.', 'The search is over for this branch.', 'The node object goes back up the recursion.', 'Returning its value would lose access to its other child.', 'Returning a found item.'),
    N(9, 'Searches the left side, and the right side only if the left found nothing.', 'The parent is in at most one place.', '?? moves on to the right search when the left returns null.', '|| would also work, since a found node is never falsy.', 'Short-circuit search over two branches.'),
    N(11, 'Creates the list of lonely values.', 'Each lonely node found is added here.', 'An empty array filled by push.', 'A set would drop repeated values, which must be kept.', 'Collecting results.'),
    N(12, 'Starts a queue with the root.', 'Every node must be checked once.', 'A plain array used with push and shift.', 'A stack would visit in another order; the format sorts the answer anyway.', 'Starting a breadth-first walk.'),
    N(13, 'Declares node, the node being checked.', 'Declared before the loop so the panel keeps it in view.', 'Filled by every shift from the queue.', 'A const inside the loop would vanish between passes.', 'Loop variables shown across passes.'),
    N(14, 'Declares parent, the parent of the node being checked.', 'Whether a node is lonely depends only on its parent.', 'Filled by findParent on every pass; null for the root.', 'Passing the parent along in the queue avoids the search, the better idea.', 'Storing a lookup result before branching.'),
    N(15, 'Keeps going while nodes are waiting.', 'Each node is taken once.', 'The queue shrinks by one and grows by the node\'s children.', 'Recursion would visit the same nodes.', 'The loop of a breadth-first walk.'),
    N(16, 'Takes the next node from the front of the queue.', 'This is the node checked on this pass.', 'shift removes the first element.', 'An index pointer would avoid shifting, not needed for nine nodes.', 'Breadth-first traversal.'),
    N(17, 'Searches the whole tree for this node\'s parent.', 'Loneliness is a fact about the parent\'s two child slots.', 'A full search from the root; null for the root itself.', 'This repeated search is what makes the brute force slow.', 'Recovering a parent without parent links.'),
    N(18, 'Checks whether the node has a parent with one empty child slot.', 'Then this node is that parent\'s only child.', 'The root has no parent; otherwise one of the parent\'s slots must be null.', 'Checking node\'s own children would answer a different question.', 'Testing a property of a node\'s parent.'),
    N(19, 'Records the lonely node\'s value.', 'The answer lists the values of the lonely nodes.', 'push onto lonely.', 'Recording the node object would show more than asked.', 'Collecting a match.'),
    N(21, 'Checks for a left child.', 'It must be checked too.', 'A null test on node.left.', 'Pushing null and skipping later would add passes.', 'Guarding child pushes.'),
    N(22, 'Queues the left child.', 'Every node gets its turn.', 'push at the back of the queue.', 'The order does not change the sorted answer.', 'Breadth-first traversal.'),
    N(24, 'Checks for a right child.', 'It must be checked too.', 'A null test on node.right.', 'The same guard as for the left child.', 'Guarding child pushes.'),
    N(25, 'Queues the right child.', 'Every node gets its turn.', 'push at the back of the queue.', 'The order does not change the sorted answer.', 'Breadth-first traversal.'),
    N(28, 'Returns the values of the lonely nodes.', 'Every node has been checked.', 'The list is shown in ascending order by the output format.', 'Returning a count would answer "how many", not "which".', 'Returning collected results.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n nodes runs a search that may visit the whole tree. The queue and the search recursion hold up to n entries.' },
};

export const findAllTheLonelyNodes = problem<In, number[]>({
  id: 'find-all-the-lonely-nodes',
  title: 'Find All The Lonely Nodes',
  source: restCredit(576, 'Find All The Lonely Nodes', [
    tufPage('find-all-the-lonely-nodes', 'Find All The Lonely Nodes'),
    doocs(1469, 'Find All The Lonely Nodes'),
    leetcode('find-all-the-lonely-nodes', 1469, 'Find All The Lonely Nodes'),
  ]),
  family: 'tree',
  catalogueIds: ['t0576'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null (or #) for a missing child: 6, 3, 9, null, 4, 8. 1 to ${S(MAX_NODES)} nodes, each from 1 to 99.`,
    },
  ],
  limits: `1–${S(MAX_NODES)} nodes, values 1 to 99. (The original allows up to 1,000 nodes with values up to 1,000,000; nine keep every parent search visible.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const off = t.input.find((v) => v !== null && v < 1);
    if (off !== undefined && off !== null) return err('tree', `${S(off)} is below 1; every node value must be 1 to 99.`);
    return { ok: true, input: build(t.input) };
  },
  oracle({ shape }) {
    const out: number[] = [];
    for (const s of shape) {
      const kids = [s.left, s.right].filter((c): c is number => c !== null);
      const only = kids.length === 1 ? kids[0] : undefined;
      if (only !== undefined) out.push(shape[only]?.value ?? 0);
    }
    return out;
  },
  format: (o) => `[${[...o].sort((a, b) => a - b).join(', ')}]`,
  pic: picture,
  brute: bruteApproach,
  optimal: {
    name: 'Let each parent report its only child',
    idea: 'Loneliness is decided by the parent, and the parent can see both of its child slots at once. So walk the tree once; at every node, if exactly one child slot is filled, that child is lonely and its value is recorded. No searching for parents is needed, and every node is looked at a single time.',
    watch: ['node.id', 'node.val', 'lonely'],
    listing: `function solve({ root }) {
  const lonely = [];
  function walk(node) {
    if (node === null) {
      return;
    }
    if (node.left !== null && node.right === null) {
      lonely.push(node.left.val);
    }
    if (node.right !== null && node.left === null) {
      lonely.push(node.right.val);
    }
    walk(node.left);
    walk(node.right);
  }
  walk(root);
  return lonely;
}`,
    notes: [
      header,
      N(2, 'Creates the list of lonely values.', 'Parents add their only child here as the walk finds them.', 'An empty array filled by push.', 'A set would drop repeated values, which must be kept.', 'Collecting results during a traversal.'),
      N(3, 'Declares walk, which checks a node\'s two child slots and moves on.', 'The parent is the one place where both slots are visible.', 'A preorder recursion over the whole tree.', 'Searching for each node\'s parent is the brute force.', 'Deciding a child\'s property at its parent.'),
      N(4, 'Checks for a missing node.', 'An empty spot has no children to look at.', 'A strict comparison with null.', 'Checking before each call would need the test twice.', 'The base case of a tree recursion.'),
      N(5, 'Ends this call for a missing node.', 'There is nothing to record or visit.', 'A bare return with no value.', 'Returning a list from each call would need joining lists.', 'Ending a recursive branch.'),
      N(7, 'Checks for a left child with no right sibling.', 'Then the left child is its parent\'s only child.', 'Both slots are tested in one condition.', 'Counting the filled slots first works too, with an extra variable.', 'Detecting a single-child node.'),
      N(8, 'Records the left child\'s value as lonely.', 'It has no sibling.', 'push onto lonely.', 'Recording the parent would answer a different question.', 'Collecting a match.'),
      N(10, 'Checks for a right child with no left sibling.', 'Then the right child is its parent\'s only child.', 'The mirror of the left-side test.', 'An else-if is not needed: both tests cannot be true together.', 'Detecting a single-child node.'),
      N(11, 'Records the right child\'s value as lonely.', 'It has no sibling.', 'push onto lonely.', 'Recording it again on its own visit would duplicate it.', 'Collecting a match.'),
      N(13, 'Walks the left subtree.', 'Lonely nodes can be anywhere below.', 'A recursive call; null returns at once.', 'The order of the two calls only changes the list order, which the format sorts.', 'Depth-first traversal.'),
      N(14, 'Walks the right subtree.', 'The right side must be checked too.', 'A recursive call; null returns at once.', 'An explicit stack would do the same without recursion.', 'Depth-first traversal.'),
      N(16, 'Runs the walk from the root.', 'The root itself is never lonely: it has no parent.', 'Every parent reports its only child during this walk.', 'Starting below the root would miss the root\'s children.', 'Starting a recursion for its side effects.'),
      N(17, 'Returns the values of the lonely nodes.', 'Every parent has been checked.', 'The list is shown in ascending order by the output format.', 'Sorting here would add O(k log k) work the question does not need.', 'Returning collected results.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once with constant work. The answer list and the recursion (as deep as the height, up to n for a chain) need up to n memory.' },
  },
  teaching: {
    statement: 'In a binary tree, call a node lonely when it is the only child of its parent: its parent has it and nothing in the other child slot. The root has no parent, so it is never lonely. Return the values of all lonely nodes. Since any order is allowed, the answer is shown sorted from smallest to largest.',
    inputFormat: 'tree: the values level by level, with null for a missing child, e.g. 6, 3, 9, null, 4, 8. At least one node; values from 1 to 99.',
    outputFormat: 'A list of whole numbers in square brackets, ascending: the values of the lonely nodes, or [] when there are none.',
    intuition: 'A node cannot see its own parent, but a parent sees both of its child slots. So let every node look at its two slots: exactly one filled means that child is lonely. One walk over the tree answers the question.',
    bruteForce: 'For every node, search the tree from the root for its parent and check the parent\'s other slot: O(n²).',
    optimal: 'One traversal; at each node with exactly one child, record that child: O(n) time.',
    edgeCases: [
      'A single node → [], since the root is never lonely.',
      'A full tree where every inner node has two children → [].',
      'A chain → every node except the root is lonely.',
      'Repeated values: two lonely nodes with the same value both appear.',
    ],
    mistakes: [
      'Counting the root as lonely because it has no sibling.',
      'Recording nodes that have one child instead of the child itself.',
      'Comparing nodes by value when searching for a parent, which breaks with repeated values.',
      'Using a set for the answer and losing repeated values.',
    ],
    hints: [
      'Who can tell whether a node has a sibling: the node itself or its parent?',
      'At each node, how many of its two child slots are filled?',
    ],
    interview: 'Confirm that the root is never lonely and that the order does not matter. Present the one-pass DFS (or BFS) that checks each node\'s two slots, O(n) time and O(h) stack plus the output. Mention the parent-search brute force only to show why deciding at the parent is better.',
  },
  examples: [
    { name: 'Two lonely nodes', raw: { tree: '6, 3, 9, null, 4, 8' }, why: '3 has only a right child 4 and 9 has only a left child 8: [4, 8].' },
    { name: 'Full tree', raw: { tree: '5, 2, 7' }, why: 'The root has both children, so nobody is lonely: [].' },
    { name: 'Single node', raw: { tree: '11' }, why: 'The root has no parent, so it is not lonely: [].' },
    { name: 'Chain', raw: { tree: '1, 2, null, 3' }, why: 'Every node below the root is an only child: [2, 3].' },
  ],
  generate(rand) {
    const text = randomTree(rand, 1, MAX_NODES);
    return { tree: text.split(', ').map((t) => (t === 'null' ? t : S(randInt(rand, 1, 30)))).join(', ') };
  },
});
