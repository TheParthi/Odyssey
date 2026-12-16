import type { Parsed, Viz } from '../../../types.js';
import { parseTree, randomTree, type Level } from '../../tree/kit.js';
import { N, S, problem, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node as the listing sees it; `id` is its level-order position (also used to break ties). */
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

type Out = [number, number];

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
  const bestVal = v['bestVal'];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: typeof best === 'number' && Number.isFinite(best) && typeof bestVal === 'number' ? [[bestVal, best]] : [],
  };
}

const header = solveNote(
  'finds the subtree with the largest total and returns [its top value, that total]',
  'root (the top node of the tree; every node also carries its level-order position id)',
  'A plain function with a recursive helper inside, so the helper can update the shared best.',
  'Finding the most profitable branch of an organisation or the heaviest folder in a directory tree.',
);

export const maximumSubtreeSum = problem<In, Out>({
  id: 'maximum-subtree-sum',
  title: 'Maximum subtree sum',
  source: restCredit(906, 'Maximum subtree sum', [tufPage('maximum-subtree-sum', 'Maximum subtree sum')]),
  family: 'tree',
  catalogueIds: ['t0906'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null for a missing child: 4, -9, 6, 2, -3. 1 to ${S(MAX_NODES)} nodes, each from -99 to 99.`,
    },
  ],
  limits: `1–${S(MAX_NODES)} nodes, values -99 to 99. (The original allows values from -100,000 to 100,000 and much larger trees; nine nodes keep every sum visible.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    return { ok: true, input: build(t.input) };
  },
  oracle({ shape }) {
    const sums = shape.map(() => 0);
    for (let id = shape.length - 1; id >= 0; id--) {
      const s = shape[id];
      if (s === undefined) continue;
      sums[id] = s.value + (s.left === null ? 0 : (sums[s.left] ?? 0)) + (s.right === null ? 0 : (sums[s.right] ?? 0));
    }
    let at = 0;
    sums.forEach((x, id) => {
      if (x > (sums[at] ?? -Infinity)) at = id;
    });
    return [shape[at]?.value ?? 0, sums[at] ?? 0];
  },
  format: (o) => `[${S(o[0])}, ${S(o[1])}]`,
  pic: picture,
  brute: {
    name: 'Add up every subtree from scratch',
    idea: 'Visit the nodes in level order. For each one, walk its whole subtree and add the values. Keep the largest total and the value of the node on top of it; a strictly larger total replaces it, so ties go to the node met first in level order. Deep nodes are added again for every ancestor, so this costs about n × h.',
    watch: ['node.id', 'node.val', 'head', 'sum', 'best', 'bestVal'],
    listing: `function solve({ root }) {
  function total(node) {
    if (node === null) {
      return 0;
    }
    return node.val + total(node.left) + total(node.right);
  }
  let best = -Infinity;
  let bestVal = 0;
  let node = null;
  let sum = 0;
  let head = 0;
  const queue = [root];
  while (head < queue.length) {
    node = queue[head];
    head++;
    sum = total(node);
    if (sum > best) {
      best = sum;
      bestVal = node.val;
    }
    if (node.left !== null) {
      queue.push(node.left);
    }
    if (node.right !== null) {
      queue.push(node.right);
    }
  }
  return [bestVal, best];
}`,
    notes: [
      header,
      N(2, 'Declares total, which adds every value in a subtree.', 'Each candidate subtree needs its own sum.', 'A recursion: this value plus both child sums.', 'An explicit stack would add the same values without recursion.', 'Summing all values of a tree.'),
      N(3, 'Checks for a missing child.', 'An empty subtree adds nothing to a sum.', 'A strict comparison with null.', 'Testing children before each call adds checks at every node.', 'The base case of a tree recursion.'),
      N(4, 'Returns 0 for an empty subtree.', 'Zero leaves a sum unchanged.', 'A bare 0 goes back up.', 'Returning -Infinity would break every parent\'s sum.', 'The neutral value of addition.'),
      N(6, 'Returns this value plus the sums of both subtrees.', 'A subtree\'s total is its top value and everything below it.', 'Two recursive calls inside one expression.', 'Storing the sums would turn this into the optimal walk.', 'Combining child results.'),
      N(8, 'Starts the best total at -Infinity.', 'Every subtree total is larger, even when all values are negative.', '-Infinity loses every > comparison.', 'Starting at 0 would be wrong when every value is negative.', 'A running maximum.'),
      N(9, 'Declares bestVal, the value on top of the best subtree.', 'The answer reports which subtree won, not only its total.', 'Updated together with best.', 'Keeping the node itself would also work, but values are easier to print.', 'Remembering where a maximum came from.'),
      N(10, 'Declares node, the candidate being checked.', 'Declared before the loop so the panel can show it.', 'Filled from the queue on every pass.', 'A const inside the loop would be out of view between passes.', 'Loop variables shown across passes.'),
      N(11, 'Declares sum, the total of the candidate\'s subtree.', 'Stored so the comparison below has no side effects.', 'Filled by total on every pass.', 'Calling total inside the if would run it twice in the trace.', 'Saving a computed result before branching.'),
      N(12, 'Declares head, the front of the queue.', 'Reading by position avoids shifting the array.', 'It moves forward one slot per pass.', 'queue.shift() also works but moves every element.', 'An array used as a queue.'),
      N(13, 'Puts the root in the queue.', 'Level order makes ties go to the node nearest the top and then the left.', 'The tree has at least one node, so the root is real.', 'A stack would visit nodes in another order and break ties differently.', 'Starting a breadth-first walk.'),
      N(14, 'Keeps going while nodes are waiting.', 'Every node must be tried as the top of a subtree.', 'head catches up with the queue length when all are done.', 'A for loop over a prepared node list would work too.', 'The loop of a breadth-first walk.'),
      N(15, 'Takes the next candidate in level order.', 'Its subtree is summed on this pass.', 'Reads the slot at head.', 'shift() would remove it, at a higher cost.', 'Reading the front of a queue.'),
      N(16, 'Moves the queue front forward.', 'The next pass reads the next node.', 'head grows by one.', 'Forgetting this would loop forever on one node.', 'Advancing a queue pointer.'),
      N(17, 'Adds up the candidate\'s whole subtree.', 'This total is compared with the best so far.', 'total walks every node below.', 'Reusing children\'s totals would avoid repeated work, as the optimal walk does.', 'Running a per-item computation.'),
      N(18, 'Checks for a strictly larger total.', 'Strict > keeps the earlier node when totals tie.', 'A plain comparison with best.', '>= would let later nodes win ties.', 'Keeping a running maximum.'),
      N(19, 'Records the new best total.', 'This subtree beats every one before it.', 'Plain assignment.', 'Recording only the node would need another sum to report the total.', 'Updating a running maximum.'),
      N(20, 'Records the value on top of the best subtree.', 'The answer names the winning subtree by its top value.', 'Plain assignment.', 'Recording the node id would name it by position instead.', 'Remembering where a maximum came from.'),
      N(22, 'Checks for a left child.', 'Its subtree is a candidate too.', 'A null test on node.left.', 'Queueing null and skipping it later adds passes.', 'Guarding child pushes.'),
      N(23, 'Queues the left child.', 'It will be tried after the nodes already waiting.', 'push adds it to the back of the queue.', 'Queueing left before right keeps level order.', 'Breadth-first visiting.'),
      N(25, 'Checks for a right child.', 'Its subtree is a candidate too.', 'A null test on node.right.', 'The same guard as for the left child.', 'Guarding child pushes.'),
      N(26, 'Queues the right child.', 'It will be tried after its left sibling.', 'push adds it to the back of the queue.', 'Queueing it before the left child would change how ties break.', 'Breadth-first visiting.'),
      N(29, 'Returns the winning top value and its total.', 'Every subtree has been summed.', 'A two-element array [value, total].', 'Returning only the total would not say which subtree won.', 'Returning a pair.'),
    ],
    complexity: { time: 'O(n · h)', space: 'O(n)', reason: 'Each node is added once for itself and once for every ancestor, up to h + 1 times (h is the height). The queue holds up to n nodes and the recursion up to h.' },
  },
  optimal: {
    name: 'One postorder walk that returns each subtree\'s sum',
    idea: 'A subtree\'s sum is its top value plus its two child subtrees\' sums. Computing children first, every node gets its sum in constant time from the sums its children return, and is compared with the best so far on the spot. Ties go to the smaller level-order position, matching the brute force.',
    watch: ['node.id', 'node.val', 'left', 'right', 'here', 'best', 'bestId', 'bestVal'],
    listing: `function solve({ root }) {
  let best = -Infinity;
  let bestId = -1;
  let bestVal = 0;
  function sum(node) {
    if (node === null) {
      return 0;
    }
    const left = sum(node.left);
    const right = sum(node.right);
    const here = node.val + left + right;
    if (here > best || (here === best && node.id < bestId)) {
      best = here;
      bestId = node.id;
      bestVal = node.val;
    }
    return here;
  }
  sum(root);
  return [bestVal, best];
}`,
    notes: [
      header,
      N(2, 'Starts the best total at -Infinity.', 'Every subtree total is larger, even when all values are negative.', '-Infinity loses every > comparison.', 'Starting at 0 would be wrong when every value is negative.', 'A running maximum shared by a recursion.'),
      N(3, 'Starts the position of the best subtree at -1, meaning none yet.', 'Ties are broken by the smaller level-order position.', 'Updated together with best.', 'Visiting in level order instead would make ties settle themselves, but postorder is needed for sums.', 'A tie-breaker kept beside a maximum.'),
      N(4, 'Declares bestVal, the value on top of the best subtree.', 'The answer names the winning subtree by its top value.', 'Updated together with best.', 'Keeping the node object would also work.', 'Remembering where a maximum came from.'),
      N(5, 'Declares sum, which returns a subtree\'s total and checks it against the best.', 'Every node\'s total is built from its children\'s totals.', 'A postorder recursion: children first, then the node.', 'Summing each subtree separately is the brute force.', 'Bottom-up recursion that combines child results.'),
      N(6, 'Checks for a missing child.', 'An empty subtree adds nothing.', 'A strict comparison with null.', 'Testing children before calling would add checks at every node.', 'The base case of a tree recursion.'),
      N(7, 'Returns 0 for an empty subtree.', 'Zero leaves the parent\'s sum unchanged; empty subtrees are not candidates.', 'A bare 0 goes back up.', 'Returning -Infinity would break every parent\'s sum.', 'The neutral value of addition.'),
      N(9, 'Gets the left subtree\'s total.', 'It is part of this node\'s total, and its own nodes are checked during the call.', 'A recursive call.', 'Reading a stored sum is not possible yet: nothing is stored.', 'Postorder: children first.'),
      N(10, 'Gets the right subtree\'s total.', 'The other part of this node\'s total.', 'A recursive call.', 'The order of the two calls does not change any sum.', 'Postorder: children first.'),
      N(11, 'Adds up this subtree: its value plus both child totals.', 'This is the candidate total for the subtree rooted here.', 'Plain addition; missing children add 0.', 'Walking the subtree again would repeat the brute force.', 'Combining child results in constant time.'),
      N(12, 'Checks for a larger total, or an equal one higher up in level order.', 'Ties must go to the same node as in the brute force, so the answer is deterministic.', 'Strictly larger wins; equal wins only with a smaller id.', 'Ignoring ties would let the visiting order decide.', 'A maximum with a tie-breaker.'),
      N(13, 'Records the new best total.', 'This subtree now leads.', 'Plain assignment.', 'Recording only the id would need the total recomputed later.', 'Updating a running maximum.'),
      N(14, 'Records the position of the leading subtree.', 'Later ties are compared against it.', 'Plain assignment of node.id.', 'Comparing values instead of positions would not break ties between equal values.', 'Updating a tie-breaker.'),
      N(15, 'Records the value on top of the leading subtree.', 'The answer reports it.', 'Plain assignment of node.val.', 'Looking it up from bestId at the end would need a node list.', 'Remembering where a maximum came from.'),
      N(17, 'Returns this subtree\'s total to the parent.', 'The parent needs it for its own total.', 'Returns the number here to the caller.', 'Returning the best instead would mix two different numbers.', 'Returning a result from a postorder recursion.'),
      N(19, 'Runs the walk from the root.', 'Every subtree is summed and compared during this one walk.', 'The root\'s total itself is not needed afterwards.', 'Calling it once per node would repeat the brute force.', 'Starting a recursion for its side effects.'),
      N(20, 'Returns the winning top value and its total.', 'The walk has compared every subtree.', 'A two-element array [value, total].', 'Returning only the total would not say which subtree won.', 'Returning a pair.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited once and does constant work. The only extra memory is the recursion, as deep as the tree height h (up to n for a chain).' },
  },
  teaching: {
    statement: 'A subtree is a node together with everything below it. Given a binary tree whose values may be negative, find the subtree whose values add up to the largest total. Report the value of the node on top of that subtree and the total. When several subtrees share the largest total, report the one whose top node comes first in level order (top to bottom, left to right).',
    inputFormat: 'tree: the values level by level with null for a missing child, e.g. 4, -9, 6, 2, -3. At least one node.',
    outputFormat: 'Two numbers in brackets: [value of the top node of the best subtree, its total], e.g. [6, 6].',
    intuition: 'Every subtree total is the node\'s value plus its children\'s totals. Computing totals bottom-up gives every subtree\'s sum in one pass, and the best can be tracked as each one appears.',
    bruteForce: 'For every node, walk its whole subtree to add the values, keeping the largest: O(n · h).',
    optimal: 'One postorder walk that returns each subtree\'s total and updates the best (with a level-order tie-break): O(n) time, O(h) space.',
    edgeCases: [
      'Every value negative: the answer is negative too, never the 0 of an empty subtree.',
      'A single node: its own value is the answer.',
      'Two subtrees with the same total: the one nearer the top (then further left) wins.',
      'A skewed chain: the subtrees are its suffixes.',
    ],
    mistakes: [
      'Starting the best at 0, which reports a total that no subtree has when all values are negative.',
      'Counting an empty subtree (total 0) as a candidate.',
      'Leaving ties to the visiting order, so different correct-looking codes give different answers.',
      'Recomputing each subtree\'s sum from scratch inside the walk, which brings back O(n · h).',
    ],
    hints: [
      'If you knew the totals of the two child subtrees, how fast could you get this node\'s total?',
      'Make the recursive function return a subtree\'s total, and update the best on the side.',
    ],
    interview: 'Clarify whether empty subtrees count (here they do not), how ties are broken and what to return. This is a simplified form of the TakeUForward problem: there each node stores an index into a separate nums array; here nodes hold their values directly. Show the n × h brute force, then the single postorder pass.',
  },
  examples: [
    { name: 'Right branch wins', raw: { tree: '4, -9, 6, 2, -3' }, why: 'The whole tree sums to 0 and the left branch to -10, while the subtree under 6 sums to 6: [6, 6].' },
    { name: 'All negative', raw: { tree: '-5, -2, -8' }, why: 'Adding anything only lowers a total, so the best is the leaf -2 alone: [-2, -2].' },
    { name: 'Single node', raw: { tree: '7' }, why: 'The only subtree is the node itself: [7, 7].' },
    { name: 'Tie goes up', raw: { tree: '0, 5' }, why: 'The leaf 5 and the whole tree both total 5; the root comes first in level order, so it wins the tie: [0, 5].' },
    { name: 'Equal totals', raw: { tree: '-7, 5, 2, null, null, 3' }, why: 'The left leaf totals 5 and the right subtree 2 + 3 = 5 too; the left leaf comes first in level order: [5, 5].' },
    { name: 'Skewed chain', raw: { tree: '1, null, -6, null, 8' }, why: 'A chain to the right: the subtrees total 3, 2 and 8, so the bottom node wins: [8, 8].' },
  ],
  generate(rand) {
    return { tree: randomTree(rand, 1, MAX_NODES) };
  },
});
