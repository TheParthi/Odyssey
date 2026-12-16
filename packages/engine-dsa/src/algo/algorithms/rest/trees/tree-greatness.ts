import type { Parsed, Viz } from '../../../types.js';
import { parseTree, randomTree, type Level } from '../../tree/kit.js';
import { N, S, problem, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  const best = v['best'];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: typeof best === 'number' && Number.isFinite(best) ? [[best]] : [],
  };
}

const header = solveNote(
  'returns the largest greatness of any node, where a node\'s greatness weighs its own value by 1, its parent\'s by 2, its grandparent\'s by 3 and so on up to the root',
  'root (the tree\'s top node; the tree has at least one node)',
  'A plain function; the brute force uses explicit stacks, the optimal one a recursive helper.',
  'Scoring items in a hierarchy where higher levels weigh more, such as rolling up a weighted chain of command.',
);

const bruteApproach = {
  name: 'Recompute every node from its whole path',
  idea: 'Walk the tree with a stack, carrying for each node the list of values on the path from the root down to it. At each node, add up the path from the bottom: its own value times 1, the parent\'s times 2, and so on. Keep the largest total. Each node re-reads its whole path, so a tall tree costs about n × h.',
  watch: ['node.id', 'node.val', 'path', 'k', 'score', 'best', 'nodeStack.length', 'pathStack'],
  listing: `function solve({ root }) {
  let best = -Infinity;
  let node = root;
  let path = [];
  let score = 0;
  let k = 0;
  const nodeStack = [root];
  const pathStack = [[root.val]];
  while (nodeStack.length > 0) {
    node = nodeStack.pop();
    path = pathStack.pop();
    score = 0;
    for (k = 0; k < path.length; k++) {
      score += (k + 1) * path[path.length - 1 - k];
    }
    if (score > best) {
      best = score;
    }
    if (node.left !== null) {
      nodeStack.push(node.left);
      pathStack.push([...path, node.left.val]);
    }
    if (node.right !== null) {
      nodeStack.push(node.right);
      pathStack.push([...path, node.right.val]);
    }
  }
  return best;
}`,
  notes: [
    header,
    N(2, 'Starts the best greatness below every possible score.', 'Values can be negative, so 0 would be a wrong starting point.', '-Infinity loses to any real score on the first comparison.', 'Starting from the root\'s value also works, since the root\'s greatness is its own value.', 'Taking a maximum over values that may all be negative.'),
    N(3, 'Declares node, the node being scored.', 'Declared before the loop so the panel keeps showing it.', 'Filled by every pop from the node stack.', 'A const inside the loop would vanish from view between passes.', 'Loop variables shown across passes.'),
    N(4, 'Declares path, the values from the root down to node.', 'The score of a node needs every value on that path.', 'Filled by every pop from the path stack.', 'Following parent links upwards would need a parent map first.', 'Carrying the root path along a depth-first walk.'),
    N(5, 'Declares score, the greatness of the current node.', 'It is built up term by term in the inner loop.', 'Reset to 0 for every node.', 'Using reduce on one line would hide the individual terms.', 'An accumulator recomputed per item.'),
    N(6, 'Declares k, the distance from the current node going up.', 'The weight of a value is its distance plus one.', 'The inner loop moves it from 0 to the path length.', 'A let inside the for header would hide it from the panel.', 'Loop counters that stay visible.'),
    N(7, 'Puts the root on the node stack.', 'Every node must be visited and scored.', 'The tree always has at least one node, so the root is real.', 'A queue would visit in level order with the same result.', 'Starting an iterative depth-first walk.'),
    N(8, 'Puts the root\'s path, just its own value, on the path stack.', 'Each stacked node needs its own path to be scored later.', 'The two stacks are pushed and popped together, so entries line up.', 'One stack of [node, path] pairs would do the same in fewer stacks.', 'Carrying extra state alongside a traversal.'),
    N(9, 'Keeps going while nodes are waiting.', 'Each node is taken once and scored.', 'The stacks shrink by one and grow by the node\'s children.', 'A recursive walk would visit the same nodes.', 'The loop of an iterative walk.'),
    N(10, 'Takes the next node off the stack.', 'This is the node scored on this pass.', 'pop removes the last element.', 'Any visiting order works: every node is scored on its own.', 'Iterative depth-first search.'),
    N(11, 'Takes the matching path off the path stack.', 'It lists the values from the root down to this node.', 'Popped together with the node, so they belong to each other.', 'Rebuilding the path by climbing would need parent links.', 'Keeping parallel stacks in step.'),
    N(12, 'Resets the score for this node.', 'Each node\'s greatness is computed from scratch.', 'A plain assignment of 0.', 'Reusing the parent\'s score is the optimal idea, not used here.', 'Restarting an accumulator per item.'),
    N(13, 'Walks the path from the node upwards.', 'Each value is weighted by how far above the node it sits, plus one.', 'k = 0 is the node itself (the last path entry), k = 1 its parent, and so on.', 'Walking from the root down would need the weights counted backwards.', 'Weighted sums over a sequence.'),
    N(14, 'Adds one weighted value to the score.', 'The value k steps above the node counts k + 1 times.', 'path.length - 1 - k reads the path from its bottom end.', 'Reversing the path first would cost an extra copy per node.', 'Positional weights in a sum.'),
    N(16, 'Checks whether this node beats the best so far.', 'The answer is the largest greatness of all nodes.', 'A strict comparison; a tie changes nothing.', 'Math.max on one line would hide the comparison step.', 'Running maximum.'),
    N(17, 'Records the new best greatness.', 'This node scored higher than every node before it.', 'A plain assignment.', 'Storing the node too would let it be shown, not needed here.', 'Updating a running maximum.'),
    N(19, 'Checks for a left child.', 'Its score must be computed too.', 'A null test on node.left.', 'Pushing null and skipping later would add passes.', 'Guarding child pushes.'),
    N(20, 'Pushes the left child to be scored later.', 'Every node gets its turn.', 'push onto the node stack.', 'The order of the pushes does not change the maximum.', 'Visiting every node.'),
    N(21, 'Pushes the left child\'s path: this path plus its value.', 'The child\'s root path is the parent\'s path with one more value.', 'A spread copy, so the parent\'s path is not changed.', 'Sharing one array and popping after the visit is the recursive alternative.', 'Copying state for a branch.'),
    N(23, 'Checks for a right child.', 'Its score must be computed too.', 'A null test on node.right.', 'The same guard as for the left child.', 'Guarding child pushes.'),
    N(24, 'Pushes the right child to be scored later.', 'Every node gets its turn.', 'push onto the node stack.', 'The order of the pushes does not change the maximum.', 'Visiting every node.'),
    N(25, 'Pushes the right child\'s path: this path plus its value.', 'The child needs its own root path.', 'A fresh copy with one value added at the end.', 'Pushing the same array for both children would let them overwrite each other.', 'Copying state for a branch.'),
    N(28, 'Returns the largest greatness found.', 'Every node has been scored.', 'best is a real score because the tree has at least one node.', 'Returning the node with the best score would answer a different question.', 'Returning a running maximum.'),
  ],
  complexity: { time: 'O(n · h)', space: 'O(n · h)', reason: 'Each of the n nodes re-adds its whole root path, up to h + 1 values (h is the height). The stacked paths are copies, up to h + 1 values each.' },
};

export const treeGreatness = problem<In, number>({
  id: 'tree-greatness',
  title: 'Tree Greatness',
  source: restCredit(871, 'Tree Greatness', [tufPage('tree-greatness', 'Tree Greatness')]),
  family: 'tree',
  catalogueIds: ['t0871'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null (or #) for a missing child: 3, -2, 4, 1, null, null, 5. 1 to ${S(MAX_NODES)} nodes, each from -99 to 99.`,
    },
  ],
  limits: `1–${S(MAX_NODES)} nodes, values -99 to 99. (The original allows up to 100,000 nodes with values -100,000 to 100,000; nine keep every weighted sum visible.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    return { ok: true, input: build(t.input) };
  },
  oracle({ shape }) {
    const up = new Map<number, number>();
    for (const s of shape) {
      if (s.left !== null) up.set(s.left, s.id);
      if (s.right !== null) up.set(s.right, s.id);
    }
    let best = Number.NEGATIVE_INFINITY;
    for (const s of shape) {
      let total = 0;
      let weight = 1;
      let at: number | undefined = s.id;
      while (at !== undefined) {
        total += weight * (shape[at]?.value ?? 0);
        weight++;
        at = up.get(at);
      }
      best = Math.max(best, total);
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: bruteApproach,
  optimal: {
    name: 'Pass two running totals down the tree',
    idea: 'Moving from a node to its child adds 1 to the weight of every value on the path, and the child itself joins with weight 1. Adding 1 to every weight adds the plain path sum once. So with S = sum of the values from the root to the node and G = its greatness, the child gets S\' = S + child and G\' = G + S + child. One walk from the root computes every greatness in constant time per node.',
    watch: ['node.id', 'node.val', 'pathSum', 'great', 'best'],
    listing: `function solve({ root }) {
  let best = root.val;
  function walk(node, pathSum, great) {
    if (great > best) {
      best = great;
    }
    if (node.left !== null) {
      walk(node.left, pathSum + node.left.val, great + pathSum + node.left.val);
    }
    if (node.right !== null) {
      walk(node.right, pathSum + node.right.val, great + pathSum + node.right.val);
    }
  }
  walk(root, root.val, root.val);
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best greatness at the root\'s own value.', 'The root has no ancestors, so its greatness is just its value times 1.', 'A real score to start from; negative values are handled.', '-Infinity also works but the root is a real candidate anyway.', 'Seeding a maximum with a known candidate.'),
      N(3, 'Declares walk, which visits a node knowing its path sum and its greatness.', 'Both totals for a child follow from the parent\'s two totals in one step.', 'A preorder recursion: score the node, then pass updated totals to each child.', 'Recomputing from the whole path is the brute force.', 'Top-down recursion that carries running state.'),
      N(4, 'Checks whether this node beats the best so far.', 'Every node is a candidate for the answer.', 'great already holds this node\'s greatness, passed in by the caller.', 'Comparing after the children would give the same answer, later.', 'Running maximum inside a traversal.'),
      N(5, 'Records the new best greatness.', 'This node scored higher than every node before it.', 'A plain assignment to the shared variable.', 'Returning the maximum from each call avoids the shared variable, with more code.', 'Updating a shared maximum from a recursion.'),
      N(7, 'Checks for a left child.', 'Only real children get scored.', 'A null test on node.left.', 'Calling walk on null and checking inside would add a base case.', 'Guarding recursive calls.'),
      N(8, 'Visits the left child with its two totals.', 'Path sum grows by the child; greatness grows by the old path sum plus the child.', 'pathSum + v for the sum, great + pathSum + v for the greatness, v being the child\'s value.', 'Passing the whole path and re-adding it would be the brute force again.', 'Updating weighted prefix sums by one step.'),
      N(10, 'Checks for a right child.', 'Only real children get scored.', 'A null test on node.right.', 'The same guard as for the left child.', 'Guarding recursive calls.'),
      N(11, 'Visits the right child with its two totals.', 'The same update as the left side, using the right child\'s value.', 'Both totals are fresh numbers, so the two branches do not interfere.', 'Mutating shared totals would need undoing after the call.', 'Updating weighted prefix sums by one step.'),
      N(14, 'Starts the walk at the root.', 'At the root both the path sum and the greatness equal its value.', 'walk(root, v, v) with v the root\'s value.', 'Starting with 0, 0 would need an extra step above the root.', 'Seeding a top-down recursion.'),
      N(15, 'Returns the largest greatness found.', 'The walk has scored every node.', 'best is returned as a whole number.', 'Returning the node instead would answer "which", not "how much".', 'Returning a shared maximum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited once with constant work. The only extra memory is the recursion, as deep as the tree height h (up to n for a chain).' },
  },
  teaching: {
    statement: 'Each node of a binary tree holds a whole number. The greatness of a node is found by walking from it up to the root: its own value counts once, its parent\'s value twice, its grandparent\'s three times, and so on, with the weight rising by one per level up. Return the largest greatness of any node in the tree.',
    inputFormat: 'tree: the values level by level, with null for a missing child, e.g. 3, -2, 4, 1, null, null, 5. At least one node. (The original gives node numbers and a separate value list; here each node carries its value directly.)',
    outputFormat: 'One whole number: the largest greatness among all nodes, which may be negative.',
    intuition: 'Going one level down shifts every weight on the path up by one, which adds the plain path sum once, and the new node joins with weight 1. So two running totals — the path sum and the greatness — are enough to get the child\'s greatness from the parent\'s in one step.',
    bruteForce: 'For every node, add its whole root path again with weights 1, 2, 3 …: about n × h work.',
    optimal: 'One walk from the root passing S (path sum) and G (greatness): the child gets S + v and G + S + v. Keep the maximum: O(n) time, O(h) space.',
    edgeCases: [
      'A single node → its own value.',
      'All values negative → the answer may be the root alone, since deeper nodes add more negative terms.',
      'A skewed chain: the deepest node has weights up to n.',
      'Mixed signs: a deep node can win even if its own value is small, because the ancestors are weighted up.',
    ],
    mistakes: [
      'Weighting from the root down (root × 1) instead of from the node up (node × 1).',
      'Starting the maximum at 0, which is wrong when every greatness is negative.',
      'Updating greatness as G + v only, forgetting that every ancestor\'s weight also grows by one.',
      'Only scoring leaves: an inner node can have the largest greatness when deeper values are negative.',
    ],
    hints: [
      'Write the greatness of a child next to the greatness of its parent. Which terms change?',
      'Every ancestor\'s weight grows by exactly one. What total does that add?',
      'Keep the plain sum of the path alongside the greatness as you go down.',
    ],
    interview: 'Confirm the weight direction (the node itself has weight 1) and that negative values are allowed. Derive G(child) = G(parent) + S(parent) + child and S(child) = S(parent) + child, then one DFS gives O(n). Mention the recursion depth on a chain and an iterative stack if needed.',
  },
  examples: [
    { name: 'Deep node wins', raw: { tree: '3, -2, 4, 1, null, null, 5' }, why: 'The bottom-right 5 scores 5 + 2·4 + 3·3 = 22, more than any other node.' },
    { name: 'All negative', raw: { tree: '-4, -1, -6' }, why: 'Deeper nodes only add negative terms, so the root alone wins with -4.' },
    { name: 'Single node', raw: { tree: '7' }, why: 'The smallest tree: the greatness is the value itself.' },
    { name: 'Right chain', raw: { tree: '1, null, 2, null, 3' }, why: 'A skewed tree: the last node scores 3 + 2·2 + 3·1 = 10.' },
  ],
  generate(rand) {
    return { tree: randomTree(rand, 1, MAX_NODES) };
  },
});
