import type { LineNote, Parsed, Viz } from '../../../types.js';
import { err, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { levelArray, parseTree, rootOf, type Level } from '../../tree/kit.js';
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
  readonly root: Node | null;
  readonly shape: ReadonlyArray<Shape>;
  readonly level: Level;
}

type Out = Array<number | null>;

const MAX_NODES = 9;

/** Real nodes (with level-order ids) and their shape from a level array. */
function build(level: Level): { root: Node | null; nodes: Node[]; shape: Shape[] } {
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
  return { root: slots[0] ?? null, nodes, shape };
}

/** The id of the node holding the first of these watched values (values are distinct). */
const firstId = (v: Vars, input: In, names: ReadonlyArray<string>): number | null => {
  for (const n of names) {
    const x = v[n];
    if (typeof x === 'number') return input.shape.find((s) => s.value === x)?.id ?? null;
  }
  return null;
};

function picture(v: Vars, input: In): Viz {
  const out = v['out'];
  const done = Array.isArray(out) ? out.filter((x): x is number => typeof x === 'number') : [];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length > 0 ? 0 : null,
    current: firstId(v, input, ['node.val', 'parent.val', 'cur.val']),
    visited: [],
    queue: [],
    output: done.length > 0 ? [done] : [],
  };
}

/** A watched node (or its value) as words for the step text. */
const valText = (x: unknown): string => {
  if (typeof x === 'number') return S(x);
  if (x !== null && typeof x === 'object' && 'val' in x && typeof x.val === 'number') return S(x.val);
  return 'nothing (null)';
};

/** The level-order writer both listings end with; `root` names the new top node. */
const tail = (root: string, c: string): string => `  const out = [];
  const queue = [${root}];
  while (queue.length > 0) {
    ${c} = queue.shift();
    if (${c} === null) {
      out.push(null);
      continue;
    }
    out.push(${c}.val);
    queue.push(${c}.left, ${c}.right);
  }
  while (out.length > 0 && out[out.length - 1] === null) {
    out.pop();
  }
  return out;
}`;

function tailNotes(at: number, root: string, c: string): LineNote[] {
  return [
    N(at, 'Creates out, the level-order list that will be returned.', 'Odyssey prints the new tree as values row by row, with null for a missing child.', 'An empty array that grows by one entry per slot visited.', 'Returning the root node itself is what the original asks; a list is easier to compare and print.', 'Turning any tree into the level-order text the inputs use.'),
    N(at + 1, `Starts a queue holding ${root}, the top of the flipped tree.`, 'A queue visits nodes row by row, which is exactly level order.', `The array starts with ${root}; null is allowed and means an empty tree.`, 'A recursive walk would visit depth first and need extra work to sort rows.', 'Breadth-first walks of a tree.'),
    N(at + 2, 'Keeps going while slots are waiting in the queue.', 'Every node and every missing child must be written once.', 'Checks the queue length before each pass.', 'Counting nodes first and looping that many times would miss the null slots.', 'The standard loop of a breadth-first walk.'),
    N(at + 3, 'Takes the front slot out of the queue.', 'The front slot is the next one in level order.', 'shift removes and returns the first element.', 'An index pointer instead of shift is faster for big trees; nine nodes do not need it.', 'Reading the next item of a queue.'),
    N(at + 4, 'Checks whether this slot is a missing child.', 'A missing child is written as null and has no children of its own.', 'Compares the slot with null.', 'Skipping nulls entirely would lose the shape of the tree.', 'Writing gaps in a level-order list.'),
    N(at + 5, 'Writes null for the missing child.', 'The reader of the list needs the gap to know where later nodes hang.', 'push adds null at the end of out.', 'Writing a marker like # is the same idea; null matches the input format.', 'Keeping a tree\'s shape in a flat list.'),
    N(at + 6, 'Moves on to the next slot without queueing children.', 'A missing child has no left or right to add.', 'continue jumps back to the loop test.', 'An else block would work the same with deeper nesting.', 'Skipping the rest of a pass for a special case.'),
    N(at + 8, 'Writes the value of this real node.', 'The node belongs at this position of the level order.', `push adds ${c}.val at the end of out.`, 'Writing the node object would print badly and compare by identity.', 'Recording a visit in a breadth-first walk.'),
    N(at + 9, 'Queues both children, missing ones included.', 'Their slots come later in level order, after everything already queued.', `push adds ${c}.left then ${c}.right; either may be null.`, 'Queueing only real children would drop the null gaps from the output.', 'Expanding a node in a breadth-first walk.'),
    N(at + 11, 'Loops while the list ends with a null.', 'Trailing nulls carry no information, and the inputs leave them out.', 'Looks at the last element each time round.', 'Trimming during the walk would need lookahead; trimming afterwards is simpler.', 'Normalising a level-order list.'),
    N(at + 12, 'Drops one trailing null.', 'Removes gaps after the last real node so equal trees print the same.', 'pop removes the last element of out.', 'Slicing at the last non-null index does the same in one step.', 'Cleaning the end of a list.'),
    N(at + 14, 'Returns the flipped tree as a level-order list.', 'This is the answer Odyssey prints and the tests compare.', 'out holds values and nulls, row by row, with no trailing nulls.', 'Returning the root node is the original\'s choice; the list shows the same tree.', 'Handing back a tree in a printable form.'),
  ];
}

const header = solveNote(
  'turns the tree upside down along its left edge and returns the new tree row by row',
  'root (the top node of the tree, or null)',
  'A plain function: the nodes are plain objects with val, left and right, rewired in place.',
  'Re-rooting a tree at a leaf, and any rewiring of pointers along one path.',
);

export const binaryTreeUpsideDown = problem<In, Out>({
  id: 'binary-tree-upside-down',
  title: 'Binary Tree Upside Down',
  source: restCredit(473, 'Binary Tree Upside Down', [
    tufPage('binary-tree-upside-down', 'Binary Tree Upside Down'),
    doocs(156, 'Binary Tree Upside Down'),
    leetcode('binary-tree-upside-down', 156, 'Binary Tree Upside Down'),
  ]),
  family: 'tree',
  catalogueIds: ['t0473'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null for a missing child: 4, 7, 2, 9, 5. Up to ${S(MAX_NODES)} nodes, different values from 0 to 10. Every right child needs a left sibling and must be a leaf. Write null for an empty tree.`,
    },
  ],
  limits: `0–${S(MAX_NODES)} nodes with different values from 0 to 10; every right child has a left sibling and no children of its own. (The original allows up to 10 nodes and repeated values; distinct values let the picture name each node.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 0, max: MAX_NODES });
    if (!t.ok) return t;
    for (const v of t.input) {
      if (v !== null && (v < 0 || v > 10)) return err('tree', `${S(v)} is outside 0 to 10.`);
    }
    const b = build(t.input);
    const seen = new Set<number>();
    for (const n of b.nodes) {
      if (seen.has(n.val)) return err('tree', `${S(n.val)} appears twice; give every node its own value so the picture can name it.`);
      seen.add(n.val);
    }
    for (const n of b.nodes) {
      if (n.right === null) continue;
      if (n.left === null) return err('tree', `The right child ${S(n.right.val)} of ${S(n.val)} has no left sibling; every right child needs one.`);
      if (n.right.left !== null || n.right.right !== null) return err('tree', `The right child ${S(n.right.val)} of ${S(n.val)} has children; every right child must be a leaf.`);
    }
    return { ok: true, input: { root: b.root, shape: b.shape, level: t.input } };
  },
  oracle({ level }) {
    const spine: TreeNode[] = [];
    for (let n = rootOf(level); n !== null; n = n.left) spine.push(n);
    if (spine.length === 0) return [];
    const made = spine.map((n): TreeNode => ({ val: n.val, left: null, right: null }));
    for (let j = made.length - 1; j >= 1; j--) {
      const up = spine[j - 1];
      const me = made[j];
      if (up === undefined || me === undefined) continue;
      me.left = up.right === null ? null : { val: up.right.val, left: null, right: null };
      me.right = made[j - 1] ?? null;
    }
    return levelArray(made[made.length - 1] ?? null);
  },
  format: (o) => `[${o.map((x) => (x === null ? 'null' : S(x))).join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Store the left edge in an array, then rewire it from the bottom',
    idea: 'Walk down the left edge and keep every node of it in an array. Then go back up the array: each node takes its parent\'s old right child as its new left child and its parent as its new right child, and the parent\'s old links are cleared. The bottom node of the edge becomes the new root. The array costs memory as long as the left edge.',
    watch: ['node.val', 'spine.length', 'i', 'parent.val', 'top.val', 'queue.length', 'out'],
    say: {
      12: (v) => `The node one below ${S(v['parent.val'])} on the left edge takes ${S(v['parent.val'])}'s old right child as its new left child.`,
      13: (v) => `${S(v['parent.val'])} becomes the right child of the node that used to be its left child.`,
    },
    listing: `function solve({ root }) {
  const spine = [];
  let node = root;
  while (node !== null) {
    spine.push(node);
    node = node.left;
  }
  let parent = null;
  let i = spine.length - 1;
  while (i > 0) {
    parent = spine[i - 1];
    spine[i].left = parent.right;
    spine[i].right = parent;
    parent.left = null;
    parent.right = null;
    i -= 1;
  }
  const top = spine.length > 0 ? spine[spine.length - 1] : null;
${tail('top', 'node')}`,
    notes: [
      header,
      N(2, 'Creates spine, the list of nodes on the left edge.', 'The rewiring runs from the bottom up, so the edge must be remembered first.', 'An empty array; it will hold the nodes from the root downward.', 'Recursion would keep the same nodes on the call stack instead of an array.', 'Saving a path so it can be walked backwards.'),
      N(3, 'Starts node at the root.', 'The left edge begins at the root.', 'node is a cursor that follows left links.', 'Starting below the root would leave the root out of the edge.', 'Walking a chain of pointers.'),
      N(4, 'Walks down while there is a node.', 'The left edge ends where a node has no left child.', 'Stops when node becomes null.', 'Following right links would give the wrong edge; only left children become roots.', 'Following one side of a tree to its end.'),
      N(5, 'Adds this node to the spine list.', 'Every node on the left edge changes its links later.', 'push puts the node at the end, so the deepest node ends last.', 'Storing values only would lose the nodes that must be rewired.', 'Remembering the nodes of a path.'),
      N(6, 'Moves node to its left child.', 'Only the left edge flips; right children are leaves that just move.', 'node becomes node.left, null after the last one.', 'There is no other way down the edge.', 'Stepping along a pointer chain.'),
      N(8, 'Declares parent, the edge node just above the one being rewired.', 'Each rewiring step reads and clears the links of the node above.', 'Starts as null; the loop fills it.', 'Declaring it inside the loop would hide it from the panel between passes.', 'A cursor reused across passes.'),
      N(9, 'Starts i at the deepest node of the spine.', 'The rewiring runs from the bottom of the old left edge upward.', 'i is the last index of spine, or -1 for an empty tree.', 'Starting at the top would overwrite links before they are read.', 'Walking a saved path in reverse.'),
      N(10, 'Repeats while spine[i] still has a node above it.', 'Each node except the old root receives two new links from the node above.', 'Stops when i reaches 0, the old root.', 'A for loop counting down does the same; a while loop keeps i visible afterwards.', 'Processing a saved path in reverse.'),
      N(11, 'Picks the node above spine[i] on the old left edge.', 'Its old right child and the node itself are what spine[i] receives.', 'Reads spine[i - 1].', 'Walking a parent pointer would need parents, which the nodes do not have.', 'Pairing each item with its predecessor.'),
      N(12, 'Gives spine[i] its new left child: the parent\'s old right child.', 'In the flipped tree the old right sibling hangs on the left.', 'Copies parent.right, which may be null.', 'Moving the value instead of the node would create new nodes needlessly.', 'Rewiring a pointer in place.'),
      N(13, 'Makes the parent the new right child of spine[i].', 'The tree is turned upside down: the old parent now hangs below.', 'Assigns the parent node to spine[i].right.', 'Putting the parent on the left would mirror the expected result.', 'Reversing a link along a path.'),
      N(14, 'Clears the parent\'s old left link.', 'Otherwise the parent would still point down to spine[i], making a loop.', 'Sets parent.left to null; the next pass may give it a new one.', 'Leaving it for the next pass to overwrite fails for the old root, which has no next pass.', 'Breaking an old link after reversing it.'),
      N(15, 'Clears the parent\'s old right link.', 'Its old right child has already moved to spine[i].left.', 'Sets parent.right to null; the next pass may give it a new one.', 'Keeping it would leave the same leaf in two places.', 'Breaking an old link after moving it.'),
      N(16, 'Moves i one step up the spine.', 'The node above is rewired in the next pass.', 'Subtracts 1 from i; the loop ends at the old root.', 'Skipping nodes would leave links of the old shape behind.', 'Stepping backwards through a list.'),
      N(18, 'Picks the deepest node of the left edge as the new root.', 'After the flip, the bottom of the old left edge sits on top.', 'The last element of spine, or null when the tree is empty.', 'Writing spine.at(-1) gives the same; the explicit form shows the empty case.', 'Choosing the new root after re-rooting.'),
      ...tailNotes(19, 'top', 'node'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is pushed and rewired once and written once. The spine array holds up to n nodes for a one-sided tree, and the output list and queue are O(n) too.' },
  },
  optimal: {
    name: 'Flip the left edge in one pass with three pointers',
    idea: 'Walk down the left edge once, like reversing a linked list. Keep the node just flipped (prev) and the right child it had (prevRight). At each node, remember its left and right, then point its left at prevRight and its right at prev. When the walk falls off the edge, prev is the new root. Apart from writing the answer, no memory grows with the tree.',
    watch: ['cur.val', 'prev.val', 'next', 'keep', 'prevRight', 'queue.length', 'out'],
    say: {
      10: (v) => `${S(v['cur.val'])} takes ${valText(v['prevRight'])} as its new left child.`,
      11: (v) => `${S(v['cur.val'])} takes ${valText(v['prev.val'])} as its new right child.`,
    },
    listing: `function solve({ root }) {
  let cur = root;
  let prev = null;
  let prevRight = null;
  let next = null;
  let keep = null;
  while (cur !== null) {
    next = cur.left;
    keep = cur.right;
    cur.left = prevRight;
    cur.right = prev;
    prevRight = keep;
    prev = cur;
    cur = next;
  }
${tail('prev', 'cur')}`,
    notes: [
      header,
      N(2, 'Starts cur at the root, the first node to flip.', 'The flip runs down the left edge from the top.', 'cur is the node whose links change in this pass.', 'Starting at the bottom would need the edge stored first, as in the first approach.', 'Reversing a chain in one forward pass.'),
      N(3, 'Declares prev, the node flipped in the previous pass.', 'It becomes the right child of the current node.', 'Starts as null: the old root ends with no right child.', 'Any other start would hang a stray node under the old root.', 'The "previous" pointer of a list reversal.'),
      N(4, 'Declares prevRight, the old right child of prev.', 'It becomes the left child of the current node.', 'Starts as null: the old root ends with no left child.', 'Reading prev.right later fails, because prev\'s right was already overwritten.', 'Carrying a value from one pass to the next.'),
      N(5, 'Declares next, the node to visit after cur.', 'cur.left is overwritten in the pass, so it must be saved first.', 'Starts as null; each pass sets it before any link changes.', 'Declaring it inside the loop would hide it from the panel.', 'Saving a pointer before rewiring.'),
      N(6, 'Declares keep, cur\'s old right child.', 'cur.right is overwritten in the pass, but the next node needs it as its left child.', 'Starts as null; each pass sets it before any link changes.', 'Writing straight into prevRight here would lose the value the current node needs.', 'A temporary for a three-way swap.'),
      N(7, 'Repeats while there is a node left on the edge.', 'Every node of the left edge is flipped once.', 'Stops when cur falls off the bottom of the edge.', 'A recursive version also works but uses stack memory as deep as the edge.', 'The loop of an in-place list reversal.'),
      N(8, 'Saves cur\'s left child as the next node to visit.', 'The next line of rewiring overwrites cur.left.', 'next becomes cur.left.', 'Reading it after the rewiring would give prevRight instead.', 'Saving the way forward before changing it.'),
      N(9, 'Saves cur\'s right child.', 'It must become the left child of the next node flipped.', 'keep becomes cur.right, which is a leaf or null.', 'Reading it after the rewiring would give prev instead.', 'Saving a value about to be overwritten.'),
      N(10, 'Sets cur\'s new left child to the previous node\'s old right child.', 'In the flipped tree the old right sibling of a node hangs to the left of its old parent.', 'Assigns prevRight, null on the first pass.', 'Using keep here would attach cur\'s own right child, which is wrong.', 'Rewiring one pointer in place.'),
      N(11, 'Sets cur\'s new right child to the previous node.', 'The old parent now hangs below its old left child.', 'Assigns prev, null on the first pass.', 'Putting prev on the left would give the mirror image of the answer.', 'Reversing a link along a path.'),
      N(12, 'Hands cur\'s old right child on to the next pass.', 'The next node down needs it as its new left child.', 'prevRight becomes keep.', 'Skipping this would give every node the same left child.', 'Shifting the carried values forward.'),
      N(13, 'Records cur as the node just flipped.', 'The next node down hangs cur on its right.', 'prev becomes cur.', 'Doing this before line 11 would make cur its own child.', 'Advancing the "previous" pointer.'),
      N(14, 'Moves cur down to the saved left child.', 'That is the next node on the left edge.', 'cur becomes next, null after the bottom node.', 'Using cur.left here would follow the new link back up.', 'Advancing along a chain whose links were just changed.'),
      ...tailNotes(16, 'prev', 'cur'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'The flip touches each node of the left edge once with five pointers, so it needs O(1) extra memory. Writing the level-order answer is O(n) time and memory on its own.' },
  },
  teaching: {
    statement: 'You are given a binary tree in which every right child has a left sibling and is itself a leaf, so the tree is a left edge with single leaves hanging to the right. Turn it upside down: the bottom node of the left edge becomes the new root; each node of the edge takes its old parent as its right child and its old parent\'s right child as its left child. Return the new tree.',
    inputFormat: 'tree: values row by row, null for a missing child, up to 9 nodes with different values from 0 to 10. Write null for an empty tree. The listing receives the root node.',
    outputFormat: 'The new tree as a level-order list in square brackets, null for a missing child, trailing nulls left out; [] for an empty tree.',
    intuition: 'Only the left edge matters: it behaves like a linked list running through left pointers. Turning the tree upside down is reversing that list, while each node also hands its right leaf down to become the left child of the node below it.',
    bruteForce: 'Store the left edge in an array, then go back up it and rewire each node from the one above: O(n) time and O(n) extra memory for the array.',
    optimal: 'Walk the edge once with prev, prevRight, next and keep, exactly like reversing a linked list: O(n) time and O(1) extra memory for the flip.',
    edgeCases: [
      'Empty tree → the answer is the empty list [].',
      'A single node → it stays as it is, the root of the new tree.',
      'A left chain with no right children → the chain is reversed and every link moves to the right side.',
      'Values may be 0; only the shape is moved, values are never compared (Odyssey keeps them distinct only for the picture).',
    ],
    mistakes: [
      'Forgetting to clear the old root\'s left and right links, which leaves a loop between the top two nodes.',
      'Overwriting cur.left before saving it, so the walk loses its way down the edge.',
      'Swapping the roles: the old parent goes to the right and the old right sibling goes to the left, not the other way round.',
      'Treating right children as part of the edge; they are leaves and only move.',
    ],
    hints: [
      'Ignore the right leaves for a moment. What does the left edge look like, and which classic list operation turns it around?',
      'When you flip a node, which two pieces of information from the node above do you need, and when are they overwritten?',
    ],
    interview: 'State the shape guarantee first (right children are leaves with left siblings), because the whole trick depends on it. Then compare it to reversing a linked list, give the recursive version if asked, and point out the iterative one needs O(1) extra memory.',
  },
  examples: [
    { name: 'Edge with two right leaves', raw: { tree: '4, 7, 2, 9, 5' }, why: 'The left edge is 4 → 7 → 9 and the leaves 2 and 5 hang right; 9 becomes the root: [9, 5, 7, null, null, 2, 4].' },
    { name: 'Single node', raw: { tree: '6' }, why: 'Nothing to flip: the one node is its own upside-down tree.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No root at all: both walks stop at once and the answer is [].' },
    { name: 'Left chain with a zero', raw: { tree: '3, 1, null, 0' }, why: 'A skewed tree with no right leaves: the chain is reversed onto right links and 0 becomes the root.' },
  ],
  generate(rand) {
    if (rand() < 0.08) return { tree: 'null' };
    const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const val = (): TreeNode => ({ val: pool.splice(randInt(rand, 0, pool.length - 1), 1)[0] ?? 0, left: null, right: null });
    const root = val();
    let count = 1;
    let at = root;
    const depth = randInt(rand, 0, 4);
    for (let d = 0; d < depth && count < MAX_NODES; d++) {
      at.left = val();
      count++;
      if (count < MAX_NODES && rand() < 0.5) {
        at.right = val();
        count++;
      }
      at = at.left;
    }
    return { tree: writeLevelTree(root) };
  },
});
