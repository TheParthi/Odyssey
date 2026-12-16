import type { LineNote, Parsed, Viz } from '../../../types.js';
import { writeLevelTree, type TreeNode } from '../../../inputs.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  /** The value this node ends with: its own value plus every larger one. */
  readonly after: number;
}

interface In {
  readonly root: Node;
  readonly shape: ReadonlyArray<Shape>;
}

type Out = Array<number | null>;

const MAX_NODES = 9;

/** Real nodes (with level-order ids) and their shape from a level array. */
function build(level: Level): { root: Node | null; nodes: Node[] } {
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
  return { root: slots[0] ?? null, nodes };
}

/** Values in left-root-right order. */
function inorder(root: Node | null): number[] {
  const out: number[] = [];
  const walk = (n: Node | null): void => {
    if (n === null) return;
    walk(n.left);
    out.push(n.val);
    walk(n.right);
  };
  walk(root);
  return out;
}

/** A random search tree of n distinct values; sometimes inserted in sorted order (a chain). */
function randomBst(rand: () => number, n: number): string {
  const hi = rand() < 0.5 ? 20 : 99;
  const set = new Set<number>();
  while (set.size < n) set.add(randInt(rand, 1, hi));
  const vals = [...set];
  const r = rand();
  if (r < 0.12) vals.sort((a, b) => a - b);
  else if (r < 0.24) vals.sort((a, b) => b - a);
  let root: TreeNode | null = null;
  for (const v of vals) {
    const fresh: TreeNode = { val: v, left: null, right: null };
    if (root === null) {
      root = fresh;
      continue;
    }
    let at: TreeNode = root;
    for (;;) {
      const side = v < at.val ? 'left' : 'right';
      const next: TreeNode | null = at[side];
      if (next === null) {
        at[side] = fresh;
        break;
      }
      at = next;
    }
  }
  return writeLevelTree(root);
}

const idOfValue = (input: In, value: unknown): number | null => (typeof value === 'number' ? (input.shape.find((s) => s.value === value)?.id ?? null) : null);

/**
 * The tree with finished nodes showing their new value. In the reverse in-order walk, `total` is
 * the new value of the last finished node, so every node whose new value is at most `total` is done.
 */
function picture(v: Vars, input: In): Viz {
  const total = typeof v['total'] === 'number' ? v['total'] : null;
  const vals = Array.isArray(v['vals']) ? (v['vals'] as number[]) : null;
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  const out = Array.isArray(v['out']) ? (v['out'] as Array<number | null>) : null;
  const done = new Set<number>();
  if (total !== null) for (const s of input.shape) if (s.after <= total) done.add(s.id);
  if (vals !== null && i !== null) {
    for (let k = 0; k < i && k < vals.length; k++) {
      const id = idOfValue(input, vals[k]);
      if (id !== null) done.add(id);
    }
  }
  if (out !== null) for (const s of input.shape) done.add(s.id);
  let current: number | null = null;
  if (typeof v['cur.id'] === 'number') current = v['cur.id'];
  else if (vals !== null && i !== null && i < vals.length) current = idOfValue(input, vals[i]);
  else if (typeof v['node.id'] === 'number') current = v['node.id'];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ id: s.id, value: done.has(s.id) ? s.after : s.value, left: s.left, right: s.right })),
    root: 0,
    current,
    visited: [...done],
    queue: [],
    output: out !== null ? [out.filter((x): x is number => typeof x === 'number')] : total !== null ? [[total]] : [],
  };
}

const header = solveNote(
  'gives every node of a search tree its own value plus the sum of all larger values, and returns the tree level by level',
  'root (the top node of a search tree with distinct values)',
  'A plain function: the change is made on the nodes themselves, then read out.',
  'Running totals over ranked items, such as "points earned by this player and everyone ranked above".',
);

/** Notes for the level-order read-out that both listings end with; `at` is the line of `const out = [];`. */
function readOutNotes(at: number): LineNote[] {
  return [
    N(at, 'Starts out, the answer written level by level.', 'The result is the changed tree in the same level-order text as the input.', 'An empty array that the walk fills with values and nulls.', 'Returning the root node itself would hand back linked objects, not plain data.', 'Serialising a tree for output.'),
    N(at + 1, 'Puts the root in a queue of spots to write out.', 'A queue visits the tree row by row, left to right.', 'An array used with push at the back and shift at the front.', 'A stack would write the tree depth first, which is not the input format.', 'The start of a breadth-first walk.'),
    N(at + 2, 'Declares cur, the spot being written.', 'Declaring it once outside the loop keeps it visible between passes.', 'Starts as null and is set by each shift.', 'A const inside the loop would vanish between passes in the panel.', 'Holding the current item of a queue walk.'),
    N(at + 3, 'Keeps going while spots remain in the queue.', 'Every node and every empty child spot gets written once.', 'Reads only the queue length.', 'Counting nodes instead would miss the null markers between them.', 'The main loop of a breadth-first walk.'),
    N(at + 4, 'Takes the next spot from the front of the queue.', 'Front first keeps the row-by-row, left-to-right order.', 'shift removes and returns the first entry.', 'pop would take the newest spot and scramble the order.', 'Dequeuing in a breadth-first walk.'),
    N(at + 5, 'Checks whether this spot is empty.', 'An empty spot is written as null so the shape can be rebuilt.', 'Compares cur with null.', 'Skipping empty spots would lose where the children sit.', 'Handling missing children in level-order text.'),
    N(at + 6, 'Writes null for an empty spot.', 'It keeps later values in their right positions.', 'push adds null to the end of out.', 'Writing nothing would shift every later value one place left.', 'Marking a gap in level-order text.'),
    N(at + 8, 'Writes this node\'s new value.', 'The value has already been replaced by its greater sum.', 'push adds cur.val to the end of out.', 'Writing the old value would undo the whole job.', 'Reading out a node in breadth-first order.'),
    N(at + 9, 'Queues both children, empty or not.', 'They are the next spots of the row below.', 'One push with two arguments adds left then right.', 'Queuing only real children would drop the null markers.', 'Expanding a node in a breadth-first walk.'),
    N(at + 12, 'Keeps going while out ends with a null.', 'Nulls at the very end carry no information.', 'Reads the last entry of out.', 'Leaving them in would make the text longer than the input format.', 'Trimming a serialised tree.'),
    N(at + 13, 'Drops one trailing null.', 'The loop repeats until a real value is last.', 'pop removes the last entry.', 'A filter would also remove nulls in the middle, which are needed.', 'Trimming the end of a list.'),
    N(at + 15, 'Returns the changed tree, level by level.', 'Every node now holds its value plus all larger values.', 'out holds numbers and nulls only: plain data.', 'Returning the root would return node objects.', 'Handing back a transformed tree.'),
  ];
}

const READ_OUT = `  const out = [];
  const queue = [root];
  let cur = null;
  while (queue.length > 0) {
    cur = queue.shift();
    if (cur === null) {
      out.push(null);
    } else {
      out.push(cur.val);
      queue.push(cur.left, cur.right);
    }
  }
  while (out[out.length - 1] === null) {
    out.pop();
  }
  return out;
}`;

export const greatTree = problem<In, Out>({
  id: 'great-tree',
  title: 'Great Tree',
  source: restCredit(876, 'Great Tree', [tufPage('great-tree', 'Great Tree')]),
  family: 'tree',
  catalogueIds: ['t0876'],
  fields: [
    {
      name: 'tree',
      label: 'Search tree, level by level',
      hint: `Values row by row, null for a missing child: 40, 20, 60, null, 30. Smaller values go left, larger go right, no repeats. 1–${S(MAX_NODES)} nodes, each from 1 to 99.`,
    },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values from 1 to 99. (The original allows up to 100 nodes with values up to 10⁴; nine keeps every step readable.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const { root, nodes } = build(t.input);
    if (root === null) return err('tree', 'The tree needs at least one node.');
    if (nodes.some((n) => n.val < 1)) return err('tree', 'Values must be from 1 to 99 here.');
    const vals = inorder(root);
    for (let k = 1; k < vals.length; k++) {
      if ((vals[k] ?? 0) <= (vals[k - 1] ?? 0)) return err('tree', 'This is not a search tree: every left value must be smaller and every right value larger, with no repeats.');
    }
    const shape = nodes.map((n) => ({
      id: n.id,
      value: n.val,
      left: n.left === null ? null : n.left.id,
      right: n.right === null ? null : n.right.id,
      after: vals.filter((x) => x >= n.val).reduce((a, b) => a + b, 0),
    }));
    return { ok: true, input: { root, shape } };
  },
  oracle({ shape }) {
    const sorted = shape.map((s) => s.value).sort((a, b) => b - a);
    const sums = new Map<number, number>();
    let run = 0;
    for (const x of sorted) {
      run += x;
      sums.set(x, run);
    }
    const out: Out = [];
    const q: Array<number | null> = [0];
    for (let h = 0; h < q.length; h++) {
      const id = q[h];
      const s = id === null || id === undefined ? undefined : shape[id];
      if (s === undefined) {
        out.push(null);
        continue;
      }
      out.push(sums.get(s.value) ?? 0);
      q.push(s.left, s.right);
    }
    while (out.length > 0 && out[out.length - 1] === null) out.pop();
    return out;
  },
  format: (o) => o.map((x) => (x === null ? 'null' : S(x))).join(', '),
  pic: picture,
  brute: {
    name: 'Add up the larger values for each node separately',
    idea: 'Copy every original value into a list first, so later changes cannot disturb the sums. Then, for each node, scan the whole list and add every value that is at least as large as the node\'s own. With n nodes that is n scans of n values: about n² additions and comparisons.',
    watch: ['node.id', 'vals', 'i', 'j', 's', 'cur.id', 'cur.val', 'out'],
    listing: `function solve({ root }) {
  const nodes = [];
  const vals = [];
  const stack = [root];
  let node = null;
  while (stack.length > 0) {
    node = stack.pop();
    nodes.push(node);
    vals.push(node.val);
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  let i = 0;
  let j = 0;
  let s = 0;
  for (i = 0; i < nodes.length; i++) {
    s = 0;
    for (j = 0; j < vals.length; j++) {
      if (vals[j] >= vals[i]) {
        s += vals[j];
      }
    }
    nodes[i].val = s;
  }
${READ_OUT}`,
    notes: [
      header,
      N(2, 'Starts nodes, a list of every node in the tree.', 'Each node will be visited again later to receive its new value.', 'An empty array filled during the walk below.', 'Walking the tree again for every node would cost more code and time.', 'Flattening a tree into a list.'),
      N(3, 'Starts vals, a copy of every original value.', 'The sums must use the original values, even after some nodes change.', 'vals[k] is the value nodes[k] had before any change.', 'Reading node.val later would pick up values that were already replaced.', 'Snapshotting data before changing it in place.'),
      N(4, 'Puts the root on a stack of nodes still to collect.', 'Every node must be listed once.', 'An array used with push and pop is a stack.', 'Recursion would collect them just as well.', 'Iterative traversal of a tree.'),
      N(5, 'Declares node, the node being collected.', 'Declaring it outside the loop keeps it visible in the panel.', 'Starts as null and is set by each pop.', 'A const inside the loop would hide it between passes.', 'Holding the current item of a traversal.'),
      N(6, 'Keeps going while nodes are waiting on the stack.', 'An empty stack means every node is in the list.', 'Reads only the stack length.', 'A queue would collect them in another order with the same result.', 'The main loop of an iterative traversal.'),
      N(7, 'Takes the next node off the stack.', 'Each node is popped exactly once.', 'pop removes the most recently pushed node.', 'shift would collect them level by level instead.', 'Popping the next item of a traversal.'),
      N(8, 'Adds the node to the list of nodes.', 'Its new value will be written in the second phase.', 'push appends the node object.', 'Storing only ids would need a lookup to reach the node again.', 'Collecting items for a later pass.'),
      N(9, 'Copies the node\'s original value into vals.', 'This frozen copy is what every sum reads.', 'push appends node.val at the same position as the node.', 'Sorting vals now would break the match with nodes.', 'Keeping parallel lists in step.'),
      N(10, 'Checks for a left child to collect later.', 'Its subtree has nodes that need listing too.', 'Compares node.left with null.', 'Pushing null and skipping it after the pop also works.', 'Guarding a child before visiting it.'),
      N(11, 'Pushes the left child.', 'It will be popped and collected in a later pass.', 'push adds it to the top of the stack.', 'Recursing into it would need a helper function.', 'Expanding a node in an iterative traversal.'),
      N(13, 'Checks for a right child to collect later.', 'Without it the larger values would be missed.', 'Compares node.right with null.', 'The same guard as for the left child.', 'Guarding a child before visiting it.'),
      N(14, 'Pushes the right child.', 'It will be popped and collected in a later pass.', 'push adds it to the top of the stack.', 'The order of the two pushes only changes the listing order.', 'Expanding a node in an iterative traversal.'),
      N(17, 'Declares i, the node whose sum is being built.', 'Declared once, it stays visible across the whole loop.', 'Set to 0 here and moved by the for loop.', 'A let inside the for header would hide it from the panel outside.', 'Naming a loop counter up front.'),
      N(18, 'Declares j, the value being compared with node i.', 'The inner scan reads every value once for each node.', 'Set to 0 here and moved by the inner loop.', 'Declaring it in the inner for header works the same.', 'Naming a loop counter up front.'),
      N(19, 'Declares s, the running sum for node i.', 'It collects node i\'s value plus every larger one.', 'Reset to 0 before each node\'s scan.', 'Summing with filter and reduce does the same without showing each step.', 'Naming an accumulator.'),
      N(20, 'Goes through the nodes one by one.', 'Every node needs its own new value.', 'i runs from 0 to the last index of nodes.', 'Visiting them in sorted order would allow one running sum, which is the optimal idea.', 'The outer loop of a quadratic scan.'),
      N(21, 'Clears the sum for this node.', 'The previous node\'s sum must not leak into this one.', 'A plain assignment of 0.', 'Forgetting it would keep adding across nodes.', 'Resetting an accumulator per item.'),
      N(22, 'Scans every original value.', 'Any of them may be at least as large as node i\'s value.', 'j runs over every index of vals.', 'Without the order of a search tree, there is no shortcut here.', 'The inner loop of a quadratic scan.'),
      N(23, 'Checks whether value j is at least node i\'s value.', 'The new value counts the node itself and every larger value.', 'Compares two original values from the frozen copy.', 'Using > alone would leave out the node\'s own value.', 'Filtering the items to add.'),
      N(24, 'Adds value j to the sum.', 'It is the node itself or a larger value.', 's grows by vals[j].', 'Collecting them in a list first would use more memory.', 'Accumulating a filtered sum.'),
      N(27, 'Writes the sum into node i.', 'This is the node\'s new value.', 'Assigns s to nodes[i].val; vals keeps the old value for the other sums.', 'Writing into vals instead would spoil later sums.', 'Changing nodes in place after computing from a snapshot.'),
      ...readOutNotes(29),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For each of the n nodes the inner loop reads all n stored values. The node list, the value copy and the queue each hold up to n entries.' },
  },
  optimal: {
    name: 'Reverse in-order walk with one running total',
    idea: 'In a search tree, visiting right subtree, node, left subtree meets the values from largest to smallest. Keep a running total of the values met so far: when a node is reached, add its value and the total is exactly its new value. Each node is visited once.',
    watch: ['node.id', 'node.val', 'total', 'cur.id', 'cur.val', 'out'],
    listing: `function solve({ root }) {
  let total = 0;
  function walk(node) {
    if (node === null) {
      return;
    }
    walk(node.right);
    total += node.val;
    node.val = total;
    walk(node.left);
  }
  walk(root);
${READ_OUT}`,
    notes: [
      header,
      N(2, 'Starts total, the sum of every value met so far.', 'The walk meets values from largest down, so total is always "this value and everything larger".', 'A variable of solve that every call of walk can change.', 'Passing the total in and out of each call also works but is harder to follow.', 'A running sum shared by a recursive walk.'),
      N(3, 'Declares walk(node): visits the subtree from its largest value to its smallest.', 'In a search tree, right side, node, left side is descending order.', 'Recursion on the right child, then the node, then the left child.', 'An explicit stack can do the same walk without recursion.', 'Reverse in-order traversal of a search tree.'),
      N(4, 'Checks for an empty spot below a leaf.', 'An empty subtree has no values to add.', 'Compares node with null.', 'Checking both children before each call needs two tests.', 'The base case of a tree recursion.'),
      N(5, 'Returns at once from an empty spot.', 'Nothing to add and nothing to change here.', 'A bare return goes back to the parent call.', 'Returning a number is not needed: total is shared.', 'Stopping a recursion at a leaf\'s missing child.'),
      N(7, 'Walks the right subtree first.', 'Every value there is larger, so it must be added to total before this node.', 'A recursive call on node.right.', 'Walking left first would add smaller values instead.', 'Visiting the larger half of a search tree first.'),
      N(8, 'Adds this node\'s original value to total.', 'All larger values are already in total; now this one joins them.', 'node.val still holds the original value at this moment.', 'Reading it after the next line would add the new value twice.', 'Extending a running sum.'),
      N(9, 'Gives the node its new value.', 'total is now this value plus every larger value.', 'Assigns total to node.val.', 'Storing it elsewhere would need another pass to write it back.', 'Writing a running sum into each item.'),
      N(10, 'Walks the left subtree last.', 'Its values are smaller, so each of them must also include this node.', 'A recursive call on node.left; total already includes this node.', 'Walking left earlier would miss this node in their sums.', 'Visiting the smaller half of a search tree last.'),
      N(12, 'Starts the walk at the root.', 'Every node is reached once, largest value first.', 'The call changes the nodes in place and returns nothing.', 'A loop with an explicit stack is the non-recursive version.', 'Running a traversal for its effect.'),
      ...readOutNotes(13),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once by the walk and once by the read-out. The call stack is as deep as the tree (up to n for a chain) and the read-out queue holds up to n spots.' },
  },
  teaching: {
    statement: 'You get a binary search tree whose values are distinct positive whole numbers. Change every node so that it holds its own original value plus the sum of all original values in the tree that are larger than it. The shape of the tree stays the same. Return the changed tree written level by level.',
    inputFormat: 'tree: the node values level by level, null for a missing child. Smaller values sit to the left, larger to the right, no repeats.',
    outputFormat: 'The changed tree in the same level-by-level text, with null for missing children and no trailing nulls.',
    intuition: 'The new value of a node is "its value plus everything bigger". If you could meet the values from largest to smallest, a single running total would be exactly that at every node. A search tree hands you that order for free: right subtree, node, left subtree.',
    bruteForce: 'Copy all original values, then for each node add up every copied value that is at least its own: O(n²) time, O(n) extra memory.',
    optimal: 'Walk right, node, left (descending order) with one running total, writing the total into each node as it is reached: O(n) time, O(h) call stack.',
    edgeCases: [
      'A single node keeps its own value: nothing is larger.',
      'The largest value never changes; the smallest becomes the sum of the whole tree.',
      'A chain leaning right (values inserted in increasing order) has depth n, so the recursion is n calls deep.',
      'A chain leaning left: the walk goes all the way down the right side first, which is empty at every step.',
    ],
    mistakes: [
      'Adding the already-changed values of other nodes instead of their original values.',
      'Walking left, node, right, which meets values in increasing order and sums the smaller ones.',
      'Forgetting to include the node\'s own value in its new value.',
    ],
    hints: [
      'In which order would you like to meet the values so that one running sum is enough?',
      'Which in-order variant of a search tree gives the values from largest to smallest?',
    ],
    interview: 'Say first that the new value is a suffix sum of the sorted values, then that a reverse in-order walk produces the sorted order without sorting. Mention the O(h) recursion depth and that a Morris traversal can make the extra memory O(1) if asked.',
  },
  examples: [
    { name: 'Full tree of seven', raw: { tree: '40, 20, 60, 10, 30, 50, 70' }, why: 'Every node has a different number of larger values; 10 becomes 280, the sum of the whole tree.' },
    { name: 'Single node', raw: { tree: '7' }, why: 'The smallest tree: nothing is larger, so 7 stays 7.' },
    { name: 'Chain leaning right', raw: { tree: '3, null, 8, null, 12' }, why: 'A skewed tree as deep as it is long: 3 → 23, 8 → 20, 12 stays 12.' },
    { name: 'Chain leaning left', raw: { tree: '9, 6, null, 2' }, why: 'The walk reaches the root first, then goes down the left side: 9, 15, 17.' },
  ],
  generate(rand) {
    return { tree: randomBst(rand, randInt(rand, 1, 7)) };
  },
});
