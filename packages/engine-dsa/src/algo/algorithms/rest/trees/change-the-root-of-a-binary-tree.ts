import type { LineNote, Parsed, Viz } from '../../../types.js';
import { err, intValue, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node as the listing sees it: value, children and a pointer up to its parent. */
interface PNode {
  val: number;
  left: PNode | null;
  right: PNode | null;
  parent: PNode | null;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

/** One node of the result, level by level from the new root: value, left, right, parent (null = none). */
type Row = [number, number | null, number | null, number | null];

interface In {
  readonly root: PNode;
  readonly leaf: PNode;
  /** The original tree in level order, for the picture and the oracle (values are distinct). */
  readonly shape: ReadonlyArray<Shape>;
  readonly leafId: number;
}

const MAX_NODES = 9;

/** Nodes with parent pointers, in level order, from a level array. */
function build(level: Level): PNode[] {
  const slots = level.map((v): PNode | null => (v === null ? null : { val: v, left: null, right: null, parent: null }));
  let k = 1;
  for (let i = 0; i < slots.length && k < slots.length; i++) {
    const n = slots[i];
    if (n === null || n === undefined) continue;
    const l = slots[k] ?? null;
    const r = slots[k + 1] ?? null;
    n.left = l;
    n.right = r;
    if (l !== null) l.parent = n;
    if (r !== null) r.parent = n;
    k += 2;
  }
  return slots.filter((n): n is PNode => n !== null);
}

/** Parent id of every node id in the original shape. */
function parentsOf(shape: ReadonlyArray<Shape>): Map<number, number> {
  const up = new Map<number, number>();
  for (const s of shape) {
    if (s.left !== null) up.set(s.left, s.id);
    if (s.right !== null) up.set(s.right, s.id);
  }
  return up;
}

/** Ids from the leaf up to the root in the original tree. */
function pathIds(input: In): number[] {
  const up = parentsOf(input.shape);
  const out = [input.leafId];
  let cur = up.get(input.leafId);
  while (cur !== undefined && out.length <= input.shape.length) {
    out.push(cur);
    cur = up.get(cur);
  }
  return out;
}

/** The original tree, the node being rewired highlighted and the path nodes below it marked as done. */
function picture(v: Vars, input: In, key: string): Viz {
  if (typeof v['n.val'] === 'number') {
    const rows = Array.isArray(v['out']) ? (v['out'] as unknown[]) : [];
    const done = rows.map((r) => (Array.isArray(r) ? (r[0] as unknown) : null)).map((x) => input.shape.find((s) => s.value === x)?.id ?? -1).filter((x) => x >= 0);
    const cur = input.shape.find((s) => s.value === v['n.val'])?.id ?? null;
    return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current: cur, visited: done, queue: [], output: [] };
  }
  const id = typeof v[key] === 'number' ? (input.shape.find((s) => s.value === v[key])?.id ?? null) : null;
  const path = pathIds(input);
  const at = id === null ? -1 : path.indexOf(id);
  const visited = at < 0 ? [] : path.slice(0, at);
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current: id, visited, queue: at < 0 ? [] : path.slice(at + 1), output: [path.map((p) => input.shape[p]?.value ?? 0)] };
}

/** The rows of a node tree, level by level (used by the oracle on its own rebuilt tree). */
function describe(root: PNode | null): Row[] {
  const out: Row[] = [];
  const queue: PNode[] = root === null ? [] : [root];
  const seen = new Set<PNode>();
  while (queue.length > 0) {
    const n = queue.shift();
    if (n === undefined || seen.has(n)) break;
    seen.add(n);
    out.push([n.val, n.left?.val ?? null, n.right?.val ?? null, n.parent?.val ?? null]);
    if (n.left !== null) queue.push(n.left);
    if (n.right !== null) queue.push(n.right);
  }
  return out;
}

/** Notes for the read-out lines that start at `at`. */
function readNotes(at: number): LineNote[] {
  return [
    N(at, 'Creates the list of result rows, one per node.', 'The answer is shown as plain data: each node with its left, right and parent values.', 'Rows are added level by level from the new root.', 'Returning the node itself would hand back a structure full of loops through parent links.', 'Turning a linked structure into plain data for checking.'),
    N(at + 1, 'Starts a queue holding the new root, the old leaf.', 'Reading level by level shows the new shape from the top down.', 'An array used with push at the back and shift at the front.', 'A depth-first read would list the same rows in another order.', 'Starting a breadth-first walk.'),
    N(at + 2, 'Declares n, the node being read out.', 'Declared outside the loop so the panel can show it on every pass.', 'Starts as null until the first node leaves the queue.', 'A const inside the loop would hide it between passes.', 'Holding the current item of a traversal.'),
    N(at + 3, 'Keeps reading while nodes are waiting.', 'An empty queue means every node of the new tree has been listed.', 'Checks the queue length before each pass.', 'Counting the nodes first and looping that many times also works.', 'The main loop of a breadth-first walk.'),
    N(at + 4, 'Takes the next node from the front of the queue.', 'Nodes come out level by level, left to right.', 'shift removes and returns the first entry.', 'An index into the array would avoid the cost of shift.', 'Dequeuing in a breadth-first walk.'),
    N(at + 5, 'Writes this node\'s row: its value, left child, right child and parent.', 'The parent value shows that the parent links were rewired too, not only the children.', 'Each missing neighbour is written as null.', 'Printing only the child values would hide a wrong parent pointer.', 'Recording a node together with its links.'),
    N(at + 6, 'Checks whether n has a left child to read later.', 'Every node below the new root must get its own row.', 'Compares n.left with null.', 'Pushing null and skipping it later moves the check elsewhere.', 'Guarding a child before queueing it.'),
    N(at + 7, 'Puts the left child at the back of the queue.', 'It belongs to the next level and is read after this level.', 'push appends it.', 'Pushing right first would list each level from the right.', 'Enqueuing children in order.'),
    N(at + 9, 'Checks whether n has a right child to read later.', 'The right side also holds nodes of the new tree.', 'Compares n.right with null.', 'The same guard as for the left child.', 'Guarding a child before queueing it.'),
    N(at + 10, 'Puts the right child at the back of the queue.', 'It is read after its left sibling.', 'push appends it.', 'Skipping it would drop a whole subtree from the answer.', 'Enqueuing children in order.'),
    N(at + 13, 'Returns the rows of the rerooted tree.', 'They describe every node\'s new children and new parent.', 'out holds one row per node, level by level.', 'Returning the leaf node is what the original asks; Odyssey shows its links as plain rows.', 'Returning a plain description of a changed structure.'),
  ];
}

/** A random tree with distinct values, as text, and the values of its leaves. */
function randomTreeWithLeaves(rand: () => number, n: number): { text: string; leaves: number[] } {
  const span = rand() < 0.5 ? 20 : 99;
  const pool: number[] = [];
  for (let x = -span; x <= span; x++) pool.push(x);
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
  return { text: writeLevelTree(root), leaves: all.filter((t) => t.left === null && t.right === null).map((t) => t.val) };
}

const header = solveNote(
  'turns the given leaf into the new root by reversing the path from that leaf up to the old root, and returns the new root',
  'root (the old root) and leaf (the node to lift; every node knows its parent)',
  'A plain function is enough: the nodes are rewired in place and no new node is made.',
  'Re-hanging a tree from another node, as when a file tree or an org chart is viewed from a different starting point.',
);

export const changeTheRootOfABinaryTree = problem<In, Row[]>({
  id: 'change-the-root-of-a-binary-tree',
  title: 'Change the Root of a Binary Tree',
  source: restCredit(697, 'Change the Root of a Binary Tree', [
    tufPage('change-the-root-of-a-binary-tree', 'Change the Root of a Binary Tree'),
    doocs(1666, 'Change the Root of a Binary Tree'),
    leetcode('change-the-root-of-a-binary-tree', 1666, 'Change the Root of a Binary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0697'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null (or #) for a missing child: 6, 2, 9, null, 4. 2 to ${S(MAX_NODES)} nodes with different values from -99 to 99. Parent pointers are added for you.`,
    },
    { name: 'leaf', label: 'Value of the leaf', hint: 'The value of a node with no children; it becomes the new root.' },
  ],
  limits: `2–${S(MAX_NODES)} nodes with different values from -99 to 99; leaf is a node with no children. (The original allows up to 100 nodes with values up to ±10⁹; nine keep every rewiring step visible.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 2, max: MAX_NODES });
    if (!t.ok) return t;
    const nodes = build(t.input);
    const seen = new Set<number>();
    for (const n of nodes) {
      if (seen.has(n.val)) return err('tree', `${S(n.val)} appears twice; every node needs its own value.`);
      seen.add(n.val);
    }
    const lv = intValue(raw['leaf'], 'leaf', -99, 99);
    if (!lv.ok) return lv;
    const leaf = nodes.find((n) => n.val === lv.input);
    if (leaf === undefined) return err('leaf', `${S(lv.input)} is not a value in the tree.`);
    if (leaf.left !== null || leaf.right !== null) return err('leaf', `${S(lv.input)} has children, so it is not a leaf; pick a node at the bottom of the tree.`);
    const root = nodes[0];
    if (root === undefined) return err('tree', 'The tree needs at least 2 nodes.');
    const index = new Map(nodes.map((n, i) => [n, i] as const));
    const shape = nodes.map((n, i) => ({ id: i, value: n.val, left: n.left === null ? null : (index.get(n.left) ?? null), right: n.right === null ? null : (index.get(n.right) ?? null) }));
    return { ok: true, input: { root, leaf, shape, leafId: index.get(leaf) ?? 0 } };
  },
  oracle(input) {
    const { shape } = input;
    const path = pathIds(input);
    const made: PNode[] = shape.map((s) => ({ val: s.value, left: null, right: null, parent: null }));
    const get = (id: number | null): PNode | null => (id === null ? null : (made[id] ?? null));
    for (const s of shape) {
      const k = path.indexOf(s.id);
      const me = made[s.id];
      if (me === undefined) continue;
      if (k < 0) {
        me.left = get(s.left);
        me.right = get(s.right);
        continue;
      }
      const below = k === 0 ? null : (path[k - 1] ?? null);
      const above = path[k + 1] ?? null;
      if (above === null) {
        me.left = s.left === below ? null : get(s.left);
        me.right = s.right === below ? null : get(s.right);
      } else {
        me.left = get(above);
        me.right = s.left !== null && s.left !== below ? get(s.left) : s.right !== below ? get(s.right) : null;
      }
    }
    const top = made[input.leafId] ?? null;
    const stack: PNode[] = top === null ? [] : [top];
    while (stack.length > 0) {
      const n = stack.pop();
      if (n === undefined) break;
      for (const c of [n.left, n.right]) {
        if (c !== null) {
          c.parent = n;
          stack.push(c);
        }
      }
    }
    return describe(top);
  },
  format: (o) => o.map(([v, l, r, p]) => `${S(v)} (left ${l === null ? '-' : S(l)}, right ${r === null ? '-' : S(r)}, parent ${p === null ? '-' : S(p)})`).join('; '),
  pic: (v, input) => picture(v, input, 'node.val'),
  brute: {
    name: 'Record the whole path first, then rewire it',
    idea: 'Climb from the leaf to the root and store every node on the way in an array. With the path laid out, each node can look up both its old parent (the next entry) and the node that will become its parent (the previous entry), so the rewiring loop is simple index work. The array costs O(h) extra memory.',
    watch: ['path.length', 'node.val', 'k', 'n.val', 'out'],
    listing: `function solve({ root, leaf }) {
  const path = [];
  let node = leaf;
  while (node !== null) {
    path.push(node);
    node = node.parent;
  }
  let k = 0;
  for (k = 0; k + 1 < path.length; k++) {
    node = path[k];
    if (path[k + 1].left === node) {
      path[k + 1].left = null;
    } else {
      path[k + 1].right = null;
    }
    if (node.left !== null) {
      node.right = node.left;
    }
    node.left = path[k + 1];
    node.parent = k === 0 ? null : path[k - 1];
  }
  root.parent = path[path.length - 2];
  const out = [];
  const queue = [leaf];
  let n = null;
  while (queue.length > 0) {
    n = queue.shift();
    out.push([n.val, n.left === null ? null : n.left.val, n.right === null ? null : n.right.val, n.parent === null ? null : n.parent.val]);
    if (n.left !== null) {
      queue.push(n.left);
    }
    if (n.right !== null) {
      queue.push(n.right);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates the empty array that will hold the path.', 'Every node from the leaf up to the root changes, so all of them are kept in order.', 'path[0] will be the leaf and the last entry the old root.', 'Walking the parent pointers again in the second loop is what the optimal approach does instead.', 'Laying out a chain in an array so neighbours can be reached by index.'),
      N(3, 'Starts a climbing pointer, node, at the leaf.', 'The path is collected from the bottom upward.', 'node will follow parent pointers until it falls off the root.', 'Starting at the root would need a search to find the leaf.', 'Beginning a climb along parent pointers.'),
      N(4, 'Keeps climbing until node passes the old root.', 'The root\'s parent is null, so the loop stops right after the root is stored.', 'Compares node with null before each pass.', 'Stopping at node === root would need one extra push after the loop.', 'Walking a parent chain to its end.'),
      N(5, 'Adds this node to the end of the path.', 'The path must contain every node between the leaf and the root, both ends included.', 'push appends, so the order is leaf first, root last.', 'unshift would store root first but costs more per call.', 'Recording the items of a walk.'),
      N(6, 'Moves node up to its parent.', 'The next node of the path is the parent of this one.', 'node becomes node.parent, which is null above the root.', 'Nothing else moves upward without a parent pointer.', 'Climbing a tree with parent pointers.'),
      N(8, 'Declares the path position k.', 'Declared outside the loop so the panel can show it between passes.', 'The for loop below sets it again before the first pass.', 'for (let k = 0; …) is the usual form.', 'Loop counters that the picture needs to read.'),
      N(9, 'Visits every path node except the old root, from the leaf upward.', 'Each of them gets new children and a new parent; the root only loses a child.', 'k + 1 < path.length stops one short of the last entry.', 'Going from the root downward would clear pointers that the lower nodes still need to read.', 'Processing a chain pair by pair.'),
      N(10, 'Picks the node being rewired in this pass.', 'path[k] is the node whose links change now.', 'A plain read from the array.', 'Using path[k] everywhere would make the lines longer.', 'Naming the item of the current pass.'),
      N(11, 'Checks whether node hangs on the left of its old parent.', 'The old parent must forget node, and it has to know which side to clear.', 'Compares the old parent\'s left child with node by identity.', 'Comparing values works too here, since values are distinct.', 'Cutting a child from its parent.'),
      N(12, 'Clears the old parent\'s left link to node.', 'node is moving above its parent, so the downward link must disappear.', 'Sets the left field to null.', 'Leaving it would make a loop: node points to the parent and the parent to node.', 'Removing an edge before reversing it.'),
      N(14, 'Clears the old parent\'s right link to node.', 'node was the right child, so that side is the one to empty.', 'Sets the right field to null.', 'Clearing both sides blindly would lose the parent\'s other child.', 'Removing an edge before reversing it.'),
      N(16, 'Checks whether node still has a left child.', 'The rule says an existing left child moves to the right, freeing the left for the old parent.', 'Compares node.left with null; the link to the path child below is already cleared.', 'Moving the child to the right only when right is empty is the same here, because one side was just emptied.', 'Making room in a node before giving it a new child.'),
      N(17, 'Moves the left child over to the right side.', 'The left side is about to hold the old parent.', 'Copies the left reference into right; the next line overwrites left.', 'Swapping the two sides would be wrong when the right still held a child.', 'Shifting a child to the other side.'),
      N(19, 'Makes the old parent node\'s new left child.', 'Reversing the edge: the parent now hangs below node.', 'path[k + 1] is the old parent.', 'Putting it on the right would break the problem\'s rule.', 'Reversing one edge of a path.'),
      N(20, 'Sets node\'s parent to the node below it on the path, or null for the leaf.', 'After the flip, the path node below is the one above node; the leaf becomes the root.', 'A conditional expression reads path[k - 1] except at k = 0.', 'Fixing all parents in a separate pass would also work.', 'Keeping parent pointers consistent with child links.'),
      N(22, 'Gives the old root its new parent, the last path node below it.', 'The loop stopped before the root, so its parent is still null.', 'path[path.length - 2] is the node just below the root on the path.', 'Running the loop one more time would wrongly give the root a new left child.', 'Finishing the last link of a reversed chain.'),
      ...readNotes(23),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The climb and the rewiring loop each touch the h + 1 nodes on the path once (h is the leaf\'s depth), and the path array holds them. Reading the new tree out level by level visits all n nodes with a queue of up to n.' },
  },
  optimal: {
    name: 'Flip the path while climbing, with three pointers',
    idea: 'Climb from the leaf once and rewire as you go. Keep three pointers: cur (the node being flipped), up (its old parent, saved before any link changes) and below (the node flipped just before, which becomes cur\'s new parent). No array is needed, so the extra memory is constant.',
    watch: ['cur.val', 'up.val', 'below.val', 'n.val', 'out'],
    pic: (v, input) => picture(v, input, 'cur.val'),
    listing: `function solve({ root, leaf }) {
  let cur = leaf;
  let below = null;
  let up = null;
  while (cur !== root) {
    up = cur.parent;
    if (up.left === cur) {
      up.left = null;
    } else {
      up.right = null;
    }
    if (cur.left !== null) {
      cur.right = cur.left;
    }
    cur.left = up;
    cur.parent = below;
    below = cur;
    cur = up;
  }
  root.parent = below;
  const out = [];
  const queue = [leaf];
  let n = null;
  while (queue.length > 0) {
    n = queue.shift();
    out.push([n.val, n.left === null ? null : n.left.val, n.right === null ? null : n.right.val, n.parent === null ? null : n.parent.val]);
    if (n.left !== null) {
      queue.push(n.left);
    }
    if (n.right !== null) {
      queue.push(n.right);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts cur at the leaf, the first node to flip.', 'The path is reversed from the bottom up, one edge per pass.', 'cur will climb by the parent pointer saved in up.', 'Starting at the root would need the path found first, as the brute force does.', 'Reversing a chain from one end.'),
      N(3, 'Starts below at null: nothing has been flipped yet.', 'The leaf becomes the new root, so its new parent is null.', 'below always holds the node flipped in the previous pass.', 'Reading the previous node from an array costs O(h) memory.', 'The "previous" pointer of an in-place reversal.'),
      N(4, 'Declares up, the old parent of cur.', 'cur.parent is overwritten during the pass, so the old value must be saved first.', 'Set at the top of each pass.', 'Reading cur.parent after the change would give the wrong node.', 'The "next" pointer saved before links change.'),
      N(5, 'Keeps flipping until cur reaches the old root.', 'The root has no parent, so it is not flipped; it only loses one child.', 'Compares node objects by identity.', 'Checking cur.parent !== null is the same test.', 'Walking a chain to its last item.'),
      N(6, 'Saves cur\'s old parent in up.', 'It is needed for three things: cutting its link, becoming cur\'s left child, and being the next cur.', 'Reads the parent field before anything changes it.', 'Skipping this save loses the way up once cur.parent is reassigned.', 'Saving the next item before rewiring, as in linked-list reversal.'),
      N(7, 'Checks whether cur is the left child of up.', 'up must forget cur, and the side to clear depends on where cur hangs.', 'Compares up.left with cur by identity.', 'Comparing values works too here, as values are distinct.', 'Cutting a child from its parent.'),
      N(8, 'Clears up\'s left link to cur.', 'cur is moving above up, so the old downward edge has to go.', 'Sets up.left to null.', 'Keeping it would create a loop between cur and up.', 'Removing an edge before reversing it.'),
      N(10, 'Clears up\'s right link to cur.', 'cur was the right child, so that side is emptied.', 'Sets up.right to null.', 'Clearing both sides would lose up\'s other child.', 'Removing an edge before reversing it.'),
      N(12, 'Checks whether cur still has a left child.', 'By the rule, an existing left child moves to the right so the old parent can take the left.', 'Compares cur.left with null; the edge to the path node below was cut in the previous pass.', 'Testing the right side first is not needed: one side is always empty here.', 'Making room in a node before adding a child.'),
      N(13, 'Moves cur\'s left child over to the right side.', 'The left slot is about to receive up.', 'Copies the reference; the next line replaces left.', 'A swap would misplace a child still sitting on the right.', 'Shifting a child to the other side.'),
      N(15, 'Hangs the old parent as cur\'s left child.', 'This reverses the edge between cur and up.', 'Assigns up to cur.left.', 'Putting it on the right would break the stated rule.', 'Reversing one edge of a path.'),
      N(16, 'Sets cur\'s parent to below, the node flipped just before.', 'After the flip, that node is directly above cur; for the leaf it is null.', 'Assigns below to cur.parent.', 'A second pass to repair parents would also work, at the cost of another walk.', 'Keeping parent pointers consistent with child links.'),
      N(17, 'Moves below up to cur.', 'cur will be the parent of the node flipped in the next pass.', 'A plain assignment.', 'Doing this before the line above would make cur its own parent.', 'Advancing the "previous" pointer.'),
      N(18, 'Moves cur up to its old parent.', 'That node is the next one on the path to flip.', 'Uses the saved up, since cur.parent was just changed.', 'Using cur.parent here would walk back down.', 'Advancing along a chain with a saved pointer.'),
      N(20, 'Points the old root\'s parent at the last flipped node.', 'The loop stops at the root, so its parent is still null.', 'below is the path node right under the root after the flip.', 'Leaving it null would leave a broken parent pointer.', 'Finishing the last link of a reversal.'),
      ...readNotes(21),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The rewiring is one climb with constant work per path node and only three pointers: O(h) time, O(1) memory (h is the leaf\'s depth). Reading the result out level by level costs O(n) time and an O(n) queue.' },
  },
  teaching: {
    statement: 'Every node of a binary tree has a value, two child links and a link to its parent. You are given the root and one leaf. Make the leaf the new root by walking from the leaf up to the old root, and for every node cur on that walk except the old root: first, if cur has a left child, move it to be cur\'s right child; then make cur\'s old parent its left child. The old parent stops pointing at cur. Parent links must match the new shape. Return the new root.',
    inputFormat: 'tree: values level by level (null for a missing child), all different. leaf: the value of a node with no children. The listing receives the two nodes themselves, already linked to their parents.',
    outputFormat: 'Every node of the new tree, level by level from the new root, as "value (left …, right …, parent …)" with - for none.',
    intuition: 'Only the nodes on the path from the leaf to the root change. Reversing that path is like reversing a linked list made of parent pointers: save the next node, flip the link, and step forward. The left-to-right move is just how each node frees its left slot for the old parent.',
    bruteForce: 'Climb once to store the path in an array, then rewire each pair of neighbours by index: O(h) time and O(h) extra memory.',
    optimal: 'Climb once while rewiring, keeping cur, its saved old parent up and the previous node below: O(h) time and O(1) extra memory.',
    edgeCases: [
      'Two nodes: the child becomes the root and the old root its left child.',
      'A skewed chain: every node is on the path, so every node is flipped.',
      'The leaf is a right child whose sibling is a left child: the sibling moves to the right side.',
      'Negative values are ordinary values; values are all different, so a value names one node.',
    ],
    mistakes: [
      'Forgetting to cut the old parent\'s link to cur, which leaves a loop.',
      'Reading cur.parent after overwriting it, so the climb goes the wrong way.',
      'Not updating parent pointers, or forgetting the old root\'s new parent.',
      'Moving the left child to the right before cutting the edge to the path node below.',
    ],
    hints: [
      'Which nodes change at all? Does anything off the path from the leaf to the root move?',
      'This is a linked-list reversal along parent pointers. What do you need to save before changing a link?',
    ],
    interview: 'Restate the two rewiring rules and confirm that parent pointers must be fixed too. Point out that only the leaf-to-root path changes, then reverse it in place with saved pointers, as in linked-list reversal. Mention the O(h) path-array version as the easier first step.',
  },
  examples: [
    { name: 'Sibling moves to the right', raw: { tree: '15, 8, 20, 5, 10', leaf: '10' }, why: '10 is a right child, so 8 moves its left child 5 to the right before taking 15 on its left; 15 keeps 20.' },
    { name: 'Path turns left, right, left', raw: { tree: '6, 2, 9, null, 4, 7, 11, 3', leaf: '3' }, why: 'The path 3 → 4 → 2 → 6 hangs on both sides, so both cutting lines run; 6 keeps its right subtree.' },
    { name: 'Two nodes', raw: { tree: '1, 2', leaf: '2' }, why: 'The smallest tree: one flip makes 2 the root with 1 on its left.' },
    { name: 'Skewed chain with negatives', raw: { tree: '-4, null, 7, null, -1', leaf: '-1' }, why: 'Every node is on the path, so the whole chain is reversed into a left-leaning one.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_NODES);
    const { text, leaves } = randomTreeWithLeaves(rand, n);
    return { tree: text, leaf: S(leaves[randInt(rand, 0, leaves.length - 1)] ?? 0) };
  },
});
