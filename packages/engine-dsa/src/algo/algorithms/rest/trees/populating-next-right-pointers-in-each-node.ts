import type { Parsed, Viz } from '../../../types.js';
import { levelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

/** A tree node with the extra pointer this problem fills in. */
interface LNode {
  val: number;
  left: LNode | null;
  right: LNode | null;
  next: LNode | null;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
  readonly level: number;
}

interface In {
  readonly root: LNode | null;
  /** The tree in level order, for the picture (values are distinct, so a value names a node). */
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 15;

function toLinked(t: TreeNode | null): LNode | null {
  if (t === null) return null;
  return { val: t.val, left: toLinked(t.left), right: toLinked(t.right), next: null };
}

function shapeOf(root: LNode | null): Shape[] {
  if (root === null) return [];
  const order: Array<{ n: LNode; level: number }> = [];
  const q: Array<{ n: LNode; level: number }> = [{ n: root, level: 0 }];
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

/** The tree; `upto` level-order positions are shown as linked rows in the output panel. */
function picture(input: In, currentVal: unknown, linkedUpTo: number, visitedVals: ReadonlyArray<unknown>): Viz {
  const idOf = (v: unknown): number | null => (typeof v === 'number' ? (input.shape.find((s) => s.value === v)?.id ?? null) : null);
  const rows: number[][] = [];
  for (const s of input.shape) {
    if (s.id >= linkedUpTo) break;
    const row = rows[s.level] ?? [];
    row.push(s.value);
    rows[s.level] = row;
  }
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ id: s.id, value: s.value, left: s.left, right: s.right })),
    root: input.shape.length > 0 ? 0 : null,
    current: idOf(currentVal),
    visited: visitedVals.map(idOf).filter((x): x is number => x !== null),
    queue: [],
    output: rows,
  };
}

const header = solveNote(
  'sets every node\'s next pointer to the node on its right in the same level (null for the last one) and returns the root',
  'root (a perfect binary tree whose next pointers all start as null)',
  'A plain function is enough: the tree is changed in place and the same root comes back.',
  'Level-by-level walks without a queue, such as threading a tree or linking siblings for fast traversal.',
);

export const populatingNextRightPointersInEachNode = problem<In, LNode | null>({
  id: 'populating-next-right-pointers-in-each-node',
  title: 'Populating Next Right Pointers in Each Node',
  source: restCredit(247, 'Populating Next Right Pointers in Each Node', [
    tufPage('populating-next-right-pointers-in-each-node', 'Populating Next Right Pointers in Each Node'),
    doocs(116, 'Populating Next Right Pointers in Each Node'),
    leetcode('populating-next-right-pointers-in-each-node', 116, 'Populating Next Right Pointers in Each Node'),
  ]),
  family: 'tree',
  catalogueIds: ['t0247'],
  fields: [
    {
      name: 'tree',
      label: 'Perfect tree, level by level',
      hint: `Values row by row with no gaps: 1, 3, or 7 or ${S(MAX_NODES)} distinct whole numbers from -99 to 99 (every level full). Write null for an empty tree.`,
    },
  ],
  limits: `A perfect binary tree of 0, 1, 3, 7 or ${S(MAX_NODES)} nodes, values -99 to 99 and all different. (The original allows up to 4095 nodes with values -1000 to 1000; distinct values let the picture name each node.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: -99, hi: 99 });
    if (!t.ok) return t;
    const root = toLinked(t.input);
    const shape = shapeOf(root);
    const n = shape.length;
    if (![0, 1, 3, 7, 15].includes(n)) return err('tree', `${S(n)} nodes cannot make a perfect tree; use 1, 3, 7 or 15 nodes with every level full.`);
    for (const s of shape) {
      const inner = s.id < (n - 1) / 2;
      if (inner && (s.left === null || s.right === null)) return err('tree', `Node ${S(s.value)} is missing a child; every level must be full.`);
    }
    const seen = new Set<number>();
    for (const s of shape) {
      if (seen.has(s.value)) return err('tree', `${S(s.value)} appears twice; every node needs its own value here.`);
      seen.add(s.value);
    }
    return { ok: true, input: { root, shape } };
  },
  oracle({ shape }) {
    const made: LNode[] = shape.map((s) => ({ val: s.value, left: null, right: null, next: null }));
    shape.forEach((s, k) => {
      const me = made[k];
      if (me === undefined) return;
      me.left = s.left === null ? null : (made[s.left] ?? null);
      me.right = s.right === null ? null : (made[s.right] ?? null);
      const after = shape[k + 1];
      me.next = after !== undefined && after.level === s.level ? (made[k + 1] ?? null) : null;
    });
    return made[0] ?? null;
  },
  format(o) {
    if (o === null) return 'empty tree';
    const levels: string[] = [];
    let first: LNode | null = o;
    while (first !== null && levels.length < 10) {
      const row: string[] = [];
      let cur: LNode | null = first;
      while (cur !== null && row.length < 20) {
        row.push(S(cur.val));
        cur = cur.next;
      }
      levels.push(`${row.join(' → ')} → null`);
      first = first.left;
    }
    return levels.join('; ');
  },
  pic(v, input) {
    const at = input.shape.find((s) => s.value === v['node.val'])?.id;
    return picture(input, v['node.val'], at === undefined ? 0 : at + 1, [v['prev.val']]);
  },
  brute: {
    name: 'Breadth-first search with a queue',
    idea: 'Visit the nodes level by level with a queue. Within one level, remember the node taken just before and point its next at the node taken now. The queue holds up to a whole level, about n/2 nodes, so this uses O(n) extra memory.',
    watch: ['size', 'k', 'node.val', 'prev.val'],
    listing: `function solve({ root }) {
  if (root === null) {
    return root;
  }
  const queue = [root];
  let size = 0;
  let k = 0;
  let prev = null;
  let node = null;
  while (queue.length > 0) {
    size = queue.length;
    prev = null;
    for (k = 0; k < size; k++) {
      node = queue.shift();
      if (prev !== null) {
        prev.next = node;
      }
      prev = node;
      if (node.left !== null) {
        queue.push(node.left);
        queue.push(node.right);
      }
    }
  }
  return root;
}`,
    notes: [
      header,
      N(2, 'Checks for an empty tree.', 'With no nodes there is nothing to link.', 'Compares root with null.', 'Letting the queue start empty would need a different first line.', 'Guarding tree functions against the empty case.'),
      N(3, 'Returns the empty tree unchanged.', 'null is the right answer for no nodes.', 'Returns root, which is null.', 'Returning a new empty value would also be null.', 'Early return for empty input.'),
      N(5, 'Puts the root in the queue.', 'Breadth-first search starts from the root.', 'An array with one entry; shift takes from the front, push adds to the back.', 'A linked-list queue avoids the cost of shift on long arrays.', 'Starting a level-order traversal.'),
      N(6, 'Declares size, the number of nodes on the current level.', 'The queue holds exactly one level at the start of each pass.', 'Set from queue.length each pass.', 'Tagging each queue entry with its level also works.', 'Level-by-level breadth-first search.'),
      N(7, 'Declares k, the position within the level.', 'Declared outside the loop so the picture can show it.', 'Overwritten by the for loop.', 'for (let k ...) is the usual form.', 'Loops whose counter is watched.'),
      N(8, 'Declares prev, the node taken just before on this level.', 'Its next pointer is the one to fill.', 'Starts as null before any node is taken.', 'Peeking at the queue front instead would need the level size check too.', 'Linking items as they stream past.'),
      N(9, 'Declares node, the node being taken from the queue.', 'Each node is linked from prev and adds its children.', 'Starts as null before any node is taken.', 'A const inside the loop would hide it from the picture.', 'Holding the current item of a traversal.'),
      N(10, 'Keeps going while some level remains.', 'Each pass handles one whole level.', 'Stops when the queue is empty after the leaves.', 'Recursion by level would need a list per level.', 'The outer loop of level-order traversal.'),
      N(11, 'Records how many nodes this level has.', 'Children pushed during the pass belong to the next level and must not be counted now.', 'size = queue.length before any shift.', 'Counting with 2^level only works for perfect trees.', 'Separating levels in a breadth-first search.'),
      N(12, 'Clears prev at the start of the level.', 'The first node of a level has no left neighbour to link from.', 'Sets prev to null.', 'Linking across levels would be wrong: the last node\'s next must stay null.', 'Resetting per-level state.'),
      N(13, 'Takes the nodes of this level one by one.', 'Exactly size nodes belong to the level.', 'k counts from 0 to size - 1.', 'A while loop on a counter does the same.', 'Processing one level of a breadth-first search.'),
      N(14, 'Takes the front node out of the queue.', 'Nodes come out left to right within a level.', 'shift removes and returns the first entry.', 'An index into the array avoids the shift cost.', 'Dequeuing in breadth-first search.'),
      N(15, 'Checks whether there is a left neighbour on this level.', 'Only then is there a next pointer to set.', 'Compares prev with null.', 'Linking from node to the queue front would need a look-ahead instead.', 'Linking consecutive items.'),
      N(16, 'Points prev\'s next at this node.', 'node is directly to the right of prev on the same level.', 'Assigns the next field.', 'Collecting the level in an array and linking afterwards also works.', 'Building a linked list from a stream.'),
      N(18, 'Makes this node the new prev.', 'The next node on the level will be linked from it.', 'A plain assignment.', 'Nothing simpler keeps the left neighbour.', 'Sliding a two-item window along a stream.'),
      N(19, 'Checks whether this node has children.', 'In a perfect tree a node has both children or none.', 'Tests the left child only.', 'Testing both would be needed in a general tree.', 'Expanding a node in breadth-first search.'),
      N(20, 'Adds the left child to the back of the queue.', 'It belongs to the next level, left of its sibling.', 'push appends it.', 'Adding right first would reverse each level.', 'Enqueuing children in order.'),
      N(21, 'Adds the right child to the back of the queue.', 'It comes right after its sibling on the next level.', 'push appends it.', 'In a general tree this would need its own null check.', 'Enqueuing children in order.'),
      N(25, 'Returns the root, now with every next pointer set.', 'The tree was changed in place.', 'Returns the same root object.', 'Returning a copy would cost O(n) more memory.', 'Returning a structure modified in place.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node enters and leaves the queue once; the queue holds the widest level, about n/2 nodes.' },
  },
  optimal: {
    name: 'Walk each level through the next pointers already set',
    idea: 'Once a level is linked, it can be walked from left to right like a linked list with no queue. While walking level L, link level L + 1: a node\'s left child points to its right child, and its right child points to the left child of the node\'s next. Then drop to the leftmost node of the next level. Only two pointers of extra memory.',
    watch: ['leftmost.val', 'cur.val'],
    pic(v, input) {
      const lm = input.shape.find((s) => s.value === v['leftmost.val']);
      const linked = lm === undefined ? 0 : 2 ** (lm.level + 1) - 1;
      return picture(input, v['cur.val'], linked, [v['leftmost.val']]);
    },
    listing: `function solve({ root }) {
  let leftmost = root;
  let cur = null;
  while (leftmost !== null && leftmost.left !== null) {
    cur = leftmost;
    while (cur !== null) {
      cur.left.next = cur.right;
      if (cur.next !== null) {
        cur.right.next = cur.next.left;
      }
      cur = cur.next;
    }
    leftmost = leftmost.left;
  }
  return root;
}`,
    notes: [
      header,
      N(2, 'Sets leftmost to the root, the first node of level 0.', 'Each pass starts at the left end of a level.', 'Level 0 has a single node, so it is already "linked".', 'A queue would be needed without this trick.', 'Level walks that reuse pointers instead of a queue.'),
      N(3, 'Declares cur, the node being walked on the current level.', 'It moves left to right along next pointers.', 'Starts as null until a level is walked.', 'Recursion on each pair of nodes is another O(1)-extra-pointer way, but uses the call stack.', 'Walking a linked list.'),
      N(4, 'Keeps going while the current level has a level below it.', 'Leaves have no children to link, so the walk stops at the last level.', 'Checks leftmost exists and has a left child (perfect tree: then it has both).', 'Checking only leftmost !== null would try to link children of leaves.', 'Stopping a level walk at the bottom.'),
      N(5, 'Starts cur at the left end of this level.', 'The level is walked from its first node.', 'A plain assignment.', 'Starting anywhere else would miss nodes.', 'Beginning a linked-list walk.'),
      N(6, 'Walks the level until the end of its next chain.', 'The last node on a level has next = null.', 'Compares cur with null.', 'Counting nodes per level would need 2^level arithmetic.', 'Walking a linked list.'),
      N(7, 'Links cur\'s left child to its right child.', 'Two children of one parent are neighbours on the next level.', 'Assigns next on the left child.', 'Nothing simpler: they are always adjacent in a perfect tree.', 'Linking siblings.'),
      N(8, 'Checks whether cur has a right neighbour.', 'Only then does cur\'s right child have a neighbour on the next level.', 'Compares cur.next with null.', 'Leaving the check out would read left of null at the level end.', 'Handling the end of a level.'),
      N(9, 'Links cur\'s right child to the left child of cur\'s neighbour.', 'Those two cousins sit side by side on the next level.', 'Follows cur.next, then its left child.', 'Finding the cousin without next would need a queue or a search from the root.', 'Linking across subtrees using the level above.'),
      N(11, 'Moves cur to its right neighbour.', 'The next pair of children is linked from there.', 'Follows the next pointer set in the previous pass.', 'This is why the level above must be linked first.', 'Advancing along a linked list.'),
      N(13, 'Drops leftmost to the first node of the next level.', 'That level is now fully linked and can be walked.', 'The leftmost node\'s left child starts the next level.', 'Taking the right child would skip the left half.', 'Descending one level in a perfect tree.'),
      N(15, 'Returns the root, now with every next pointer set.', 'The tree was changed in place.', 'Returns the same root object.', 'Returning a copy would cost O(n) memory.', 'Returning a structure modified in place.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Every node is visited once as cur (the leaves are reached only as children); just two pointers are kept besides the tree.' },
  },
  teaching: {
    statement: 'You get a perfect binary tree: every inner node has two children and all leaves are on the same level. Each node also has a next pointer, starting as null. Point every node\'s next at the node directly to its right on the same level; the rightmost node of each level keeps next = null. Return the root.',
    inputFormat: 'tree: the node values level by level, every level full (1, 3, 7 or 15 values here), or null for an empty tree.',
    outputFormat: 'Each level read by following next pointers from its leftmost node, levels separated by ";", for example "5 → null; 2 → 9 → null".',
    intuition: 'A level whose next pointers are set is a linked list, and a linked list can be walked without a queue. Walking level L is enough to link level L + 1: siblings link directly, and cousins link through the parent\'s next.',
    bruteForce: 'Level-order traversal with a queue, linking each node to the one taken before it on the same level: O(n) time and O(n) memory.',
    optimal: 'Walk each linked level with a pointer and link the level below, then move down: O(n) time and O(1) extra memory.',
    edgeCases: ['An empty tree: return null.', 'A single node: its next stays null.', 'Negative values are ordinary values.', 'The last node of each level must keep next = null, never point to the next level.'],
    mistakes: ['Linking the last node of a level to the first node of the next one.', 'Forgetting the cousin link (right child to the neighbour\'s left child).', 'Moving down before the current level is fully walked.'],
    hints: ['Once a level is linked, how can you visit it from left to right without a queue?', 'Which node is right of a right child? Look at its parent\'s next.'],
    interview: 'Start with the queue solution, then point out the follow-up of constant extra memory. Explain why the perfect shape makes the two links (sibling and cousin) enough; the general tree version (problem II) needs a dummy head per level.',
  },
  examples: [
    { name: 'Three full levels', raw: { tree: '8, 3, 14, -6, 5, 11, 20' }, why: 'Both kinds of link appear: siblings (3 → 14) and cousins (5 → 11), with a negative value in the tree.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: the answer is the empty tree.' },
    { name: 'Single node', raw: { tree: '42' }, why: 'One node, already the end of its level.' },
    { name: 'Four levels', raw: { tree: '50, 25, 75, 12, 37, 62, 88, 6, 18, 31, 43, 56, 68, 81, 94' }, why: 'Fifteen nodes: cousins meet across the root at every level.' },
  ],
  generate(rand) {
    const h = randInt(rand, 0, 4);
    const n = 2 ** h - 1;
    if (n === 0) return { tree: 'null' };
    const pool = Array.from({ length: 199 }, (_, k) => k - 99);
    for (let k = pool.length - 1; k > 0; k--) {
      const r = randInt(rand, 0, k);
      const a = pool[k] ?? 0;
      pool[k] = pool[r] ?? 0;
      pool[r] = a;
    }
    return { tree: pool.slice(0, n).map(S).join(', ') };
  },
});
