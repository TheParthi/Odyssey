import { err, intList, intValue } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import {
  BUILD,
  BUILD_BRACE,
  N,
  TREE_HINT,
  type Level,
  type Look,
  type TNode,
  type TreeIn,
  type TreeNode,
  TreeWorld,
  buildNotes,
  credit,
  fnNote,
  levelArray,
  parseTree,
  randInt,
  randomTree,
  rootOf,
  solveFn,
  traceBuild,
  treeText,
} from './kit.js';

/**
 * The Odyssey Sheet's binary-tree positions 336–342: flattening a tree into a right-leaning
 * chain, which traversal pairs pin down a unique tree, building a tree from preorder or postorder
 * plus inorder, serialising and reading back a tree, and the two Morris traversals.
 *
 * Problems whose answer is a tree (336, 338, 339, 340) return that tree written level by level,
 * the same way the input is typed; the listing ends with the nine LEVEL lines that read the tree
 * back out breadth-first, so whatever the code built is exactly what is printed.
 */

const S = String;

const treeInput = (min: number, original: string) => ({
  fields: [{ name: 'tree', label: 'Tree, level by level', hint: TREE_HINT }],
  limits: `${S(min)}–15 nodes, each from -99 to 99. (${original})`,
  parse(raw: Readonly<Record<string, string>>): Parsed<TreeIn> {
    const tree = parseTree(raw, { min });
    return tree.ok ? { ok: true as const, input: { tree: tree.input } } : tree;
  },
  generate: (rand: () => number) => ({ tree: randomTree(rand, min, 15) }),
});

/** A node of the run's world that must exist. */
function nodeOf(w: TreeWorld, id: number): TNode {
  const n = w.get(id);
  if (n === undefined) throw new Error(`node ${S(id)} is missing`);
  return n;
}

/**
 * The tree picture of a world whose links may briefly share a subtree (while a tree is being
 * relinked, two pointers can lead to the same node for a step or two). Each node is drawn under
 * the first parent a left-first walk from the root reaches it by; a second link to it is left
 * out of the picture, so the drawing is always a tree.
 */
function cleanViz(w: TreeWorld, look: Look = {}): Viz {
  const copy = new Map(w.nodes.map((n) => [n.id, { id: n.id, value: n.value, left: null as number | null, right: null as number | null }]));
  const seen = new Set<number>();
  const walk = (id: number) => {
    seen.add(id);
    const src = w.get(id);
    const dst = copy.get(id);
    if (src === undefined || dst === undefined) return;
    for (const side of ['left', 'right'] as const) {
      const child = src[side];
      if (child !== null && !seen.has(child)) {
        dst[side] = child;
        walk(child);
      }
    }
  };
  if (w.root !== null) walk(w.root);
  return {
    kind: 'tree',
    nodes: [...copy.values()].filter((n) => seen.has(n.id)),
    root: w.root,
    current: look.current ?? null,
    visited: [...(look.visited ?? [])],
    queue: [...(look.waiting ?? [])],
    output: (look.output ?? []).map((o) => [...o]),
  };
}

/** A level array printed with brackets, for step text: `[4, null, 7]`. */
const bracket = (o: ReadonlyArray<number | null>) => `[${o.map((v) => (v === null ? 'null' : S(v))).join(', ')}]`;

// ───────────────────────────── LEVEL: read a tree back out ─────────────────────────────

/** Writes the tree under `from` level by level (9 lines; the seventh is a brace). */
const LEVEL = (from: string) => `  const out = [];
  const queue = [${from}];
  while (queue.length > 0) {
    const node = queue.shift();
    out.push(node === null ? null : node.val);
    if (node !== null) queue.push(node.left, node.right);
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out;`;

/** The brace of LEVEL starting on line `at`. */
const levelBrace = (at: number) => at + 6;

function levelNotes(at: number, what: string): LineNote[] {
  return [
    N(at, `Starts the answer: ${what}, written level by level.`, 'Writing the result the same way the input is typed lets you compare the two directly.', 'An array that will hold one entry per slot: a value, or null for a missing child.', 'Reading the real nodes back out, instead of trusting the steps above, checks every link.', 'Printing any tree in the format judges and LeetCode use.'),
    N(at + 1, 'The queue starts with the root (or null for an empty tree).', 'Level order means first in, first out: a node’s children wait behind everything already queued.', 'Children, including missing ones, are appended at the back and taken from the front.', 'Queueing null children too is what puts the null gaps in the right places.', 'Any breadth-first walk of a tree.'),
    N(at + 2, 'Keeps going while some slot is waiting to be written.', 'Every node and every missing child gets exactly one slot.', 'The loop ends when the last leaf’s two null children have been written.', 'A plain while loop; the queue decides the order.', 'The main loop of breadth-first search.'),
    N(at + 3, 'Takes the slot at the front of the queue.', 'The front is the earliest slot not yet written, which is the next one in level order.', 'shift removes and returns the first element; it can be a node or null.', 'shift is O(n) on an array, harmless for 15 nodes; a moving index avoids it on big trees.', 'Reading a queue in a breadth-first walk.'),
    N(at + 4, 'Writes the slot: the node’s value, or null for a gap.', 'A gap must be written so that later values land under the right parent.', 'The conditional picks null for a missing node and node.val otherwise.', 'Writing null explicitly is the convention the input uses too.', 'Encoding a tree with null markers.'),
    N(at + 5, 'Queues both children of a real node, even missing ones.', 'Each real node owns exactly two slots on the next level; a gap owns none.', 'Two pushes in one call, left first, to keep left-to-right order.', 'Pushing nulls costs one slot each and keeps the gaps visible in the output.', 'Breadth-first walks that must record the shape, not only the values.'),
    N(at + 7, 'Drops the null gaps at the very end of the list.', 'The last leaves’ missing children say nothing and are left out by convention.', 'Pops while the last entry is null; an empty tree ends as [].', 'Trimming once at the end is simpler than deciding during the walk.', 'Making level-order text match the usual short form.'),
    N(at + 8, 'Returns the tree, level by level.', 'This is the answer printed under the playground.', 'The same format as the typed input, so an unchanged tree prints exactly as typed.', 'Returning plain values keeps the output easy to check against the oracle.', 'Ending any function whose answer is a tree.'),
  ];
}

/** LEVEL's steps for the tree under `top` in `w`. Returns the level array. */
function traceLevel(t: Tracer, w: TreeWorld, top: number | null, at: number): Level {
  const out: Level = [];
  const queue: Array<number | null> = [top];
  const written: number[] = [];
  const pic = (current: number | null) => cleanViz(w, { current, visited: written, waiting: queue.filter((id): id is number => id !== null), output: [out.filter((v): v is number => v !== null)] });
  t.emit('out', at, 'out starts empty; it will hold one entry per slot, null for each gap.', pic(null), [['out', '[]']]);
  t.emit('queue', at + 1, top === null ? 'The queue starts as [null]: the tree is empty.' : `The queue starts with the root, ${w.label(top)}. The waiting row shows the queue, front first (gaps are not drawn).`, pic(null), [['queue', queue.length]]);
  for (;;) {
    t.emit('loop', at + 2, queue.length > 0 ? `${S(queue.length)} slot(s) wait in the queue, so write the next one.` : 'The queue is empty: every slot has been written.', pic(null), [['queue', queue.length]]);
    if (queue.length === 0) break;
    const id = queue.shift() ?? null;
    t.emit('take', at + 3, id === null ? 'Take the front slot: it is a gap (null).' : `Take the front slot: ${w.label(id)}.`, pic(id));
    out.push(id === null ? null : w.val(id));
    if (id !== null) written.push(id);
    t.emit('write', at + 4, `Write ${id === null ? 'null' : S(w.val(id))}; out is now ${bracket(out)}.`, pic(id), [['out', bracket(out)]]);
    if (id !== null) queue.push(w.left(id), w.right(id));
    t.emit('kids', at + 5, id === null ? 'A gap has no children, so nothing joins the queue.' : `Queue ${w.label(id)}’s children: ${w.label(w.left(id))} on the left, ${w.label(w.right(id))} on the right.`, pic(id), [['queue', queue.length]]);
  }
  let dropped = 0;
  while (out.length > 0 && out[out.length - 1] === null) {
    out.pop();
    dropped++;
  }
  t.emit('trim', at + 7, out.length === 0 ? `Drop the trailing null(s); out is [] because the tree is empty.` : `Drop ${S(dropped)} trailing null(s); out is ${bracket(out)}.`, pic(null), [['out', bracket(out)]]);
  t.emit('return', at + 8, `Return ${bracket(out)}: the tree, level by level.`, pic(null), [['answer', bracket(out)]]);
  return out;
}

/** The preorder values of a node tree (oracles). */
function preorderOf(root: TreeNode | null): number[] {
  return root === null ? [] : [root.val, ...preorderOf(root.left), ...preorderOf(root.right)];
}

// ───────────────────────────── 336 Flatten a binary tree into a chain ─────────────────────────────

const flattenExamples = [
  { name: 'Mixed shape', raw: { tree: '8, 3, 11, 1, 6, null, 14' }, why: 'Both subtrees of the root have children, so whole subtrees must be moved and re-hung.' },
  { name: 'Right child with a left child', raw: { tree: '5, null, 9, 4' }, why: 'The root has no left side to move, but node 9 does: the move happens one level down.' },
  { name: 'Leaning left', raw: { tree: '2, 1, null, 0' }, why: 'A pure left chain: every link has to swing from left to right.' },
  { name: 'Single node', raw: { tree: '-7' }, why: 'Nothing to move; the answer is the node alone.' },
  { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes at all: the answer is an empty tree.' },
];

const flattenBrute: Approach<TreeIn, Level> = {
  key: 'brute',
  name: 'Preorder list, then relink',
  idea: 'Collect the nodes in preorder into an array, then walk the array and point each node’s right at the next one and its left at null. Simple and linear, but it keeps a second copy of every node reference, O(n) extra space.',
  listing: solveFn(
    'tree',
    BUILD,
    `  const order = [];
  function pre(node) {
    if (node === null) return;
    order.push(node);
    pre(node.left);
    pre(node.right);
  }
  pre(root);
  for (let i = 0; i < order.length; i++) {
    order[i].left = null;
    order[i].right = order[i + 1] ?? null;
  }`,
    LEVEL('root'),
  ),
  syntaxLines: [BUILD_BRACE, 16, 21, levelBrace(22), 31],
  notes: [
    fnNote('flattens the tree into a right-leaning chain in preorder, then prints it'),
    ...buildNotes(2),
    N(10, 'Starts the list that will hold every node in preorder.', 'The chain must follow preorder, so writing that order down first makes the relinking trivial.', 'The array holds the node objects themselves, not copies of their values.', 'Storing nodes, not values, lets the same nodes be relinked in place.', 'Turning a tree walk into a list you can index.'),
    N(11, 'Defines pre, which lists one subtree in preorder.', 'Preorder of a tree is the node, then preorder of its left part, then of its right part.', 'pre sees the enclosing order array and appends to it.', 'Recursion states the rule directly; a stack would do the same work.', 'Any preorder walk.'),
    N(12, 'Stops at a missing child.', 'An empty subtree adds nothing to the order.', 'Returns at once, ending this branch of the recursion.', 'The single base case keeps the leaf handling out of the other lines.', 'The base case of a recursive tree walk.'),
    N(13, 'Appends the node before either subtree.', 'In preorder a node comes before everything below it.', 'push adds the node object to the end of order.', 'Recording on the way down is what makes this preorder.', 'The visit step of preorder.'),
    N(14, 'Lists the whole left subtree next.', 'Left comes before right in preorder, so it lands earlier in the chain.', 'The call returns once every node under node.left is in the list.', 'The call stack remembers where to continue afterwards.', 'Descending into the first subtree.'),
    N(15, 'Lists the right subtree last.', 'Everything on the right follows the left subtree in the chain.', 'The call returns once every node under node.right is in the list.', 'The same call as line 14 with the other child.', 'Descending into the second subtree.'),
    N(17, 'Runs the preorder walk from the root.', 'After this call, order holds every node exactly once, in chain order.', 'An empty tree calls pre(null), which returns at once and leaves order empty.', 'No special case is needed for an empty tree.', 'Starting a recursive helper.'),
    N(18, 'Walks the list from front to back.', 'Each node needs to be linked to the one after it.', 'i runs over every index; the last node has nobody after it.', 'A plain index loop, because each step needs the next element too.', 'Relinking a sequence of nodes.'),
    N(19, 'Cuts the node’s left link.', 'A flattened tree must have no left children at all.', 'Sets left to null; the node is still reachable through the chain.', 'Clearing left here, not in pre, keeps the walk from losing nodes it has not reached yet.', 'Turning a tree node into a list node.'),
    N(20, 'Points the node’s right link at the next node in preorder.', 'The right pointers become the chain’s next pointers.', 'order[i + 1] is undefined for the last node, and ?? null turns that into null.', 'Linking forward from the list avoids any searching in the tree.', 'Building a singly linked list from an array of nodes.'),
    ...levelNotes(22, 'the flattened tree'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One preorder walk and one pass over the list, each touching every node once. The list of n node references is the extra space, on top of the O(h) call stack.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const order: number[] = [];
    const frames: number[] = [];
    const pic = (current: number | null) => cleanViz(w, { current, visited: order, waiting: [...frames].reverse(), output: [order.map((id) => w.val(id))] });
    t.emit('init', 10, 'order starts empty; it will hold the nodes in preorder.', pic(null), [['order', '[]']]);
    t.emit('define', 11, 'pre(node) is defined: it appends one subtree’s nodes in preorder.', pic(null));
    t.emit('call', 17, `Call pre on the root, ${w.label(w.root)}. The waiting row shows the call stack, innermost first.`, pic(w.root));
    const pre = (id: number | null) => {
      if (id === null) {
        t.emit('base', 12, 'pre(null): an empty subtree adds nothing, so this call returns.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('enter', 12, `pre(${w.label(id)}): a real node, so it goes into the list.`, pic(id));
      order.push(id);
      t.emit('push', 13, `Append ${w.label(id)}; order is now [${order.map((k) => S(w.val(k))).join(', ')}].`, pic(id), [['order', order.length]]);
      t.emit('left', 14, `From ${w.label(id)}, list the left subtree: pre(${w.label(w.left(id))}).`, pic(id));
      pre(w.left(id));
      t.emit('right', 15, `From ${w.label(id)}, list the right subtree: pre(${w.label(w.right(id))}).`, pic(id));
      pre(w.right(id));
      frames.pop();
    };
    pre(w.root);
    for (let i = 0; ; i++) {
      t.emit('loop', 18, i < order.length ? `i = ${S(i)}: relink ${w.label(order[i] ?? null)}.` : `i = ${S(i)} reaches the end of the list: every node is relinked.`, pic(order[i] ?? null), [['i', i]]);
      if (i >= order.length) break;
      const n = nodeOf(w, order[i] ?? 0);
      n.left = null;
      t.emit('cut', 19, `${w.label(n.id)}.left = null.`, pic(n.id));
      n.right = order[i + 1] ?? null;
      t.emit('link', 20, n.right === null ? `${w.label(n.id)} is the last node: its right becomes null.` : `${w.label(n.id)}.right = ${w.label(n.right)}, the next node in preorder.`, pic(n.id));
    }
    return traceLevel(t, w, w.root, 22);
  },
};

const flattenBetter: Approach<TreeIn, Level> = {
  key: 'better',
  name: 'Reverse postorder with a prev pointer',
  idea: 'Visit nodes in the exact reverse of preorder (right subtree, left subtree, then the node) and link each node to the one handled just before it. No list is kept, but the recursion still uses O(h) stack.',
  listing: solveFn(
    'tree',
    BUILD,
    `  let prev = null;
  function flat(node) {
    if (node === null) return;
    flat(node.right);
    flat(node.left);
    node.right = prev;
    node.left = null;
    prev = node;
  }
  flat(root);`,
    LEVEL('root'),
  ),
  syntaxLines: [BUILD_BRACE, 18, levelBrace(20), 29],
  notes: [
    fnNote('flattens the tree into a right-leaning chain in preorder, then prints it'),
    ...buildNotes(2),
    N(10, 'prev holds the head of the chain built so far; it starts empty.', 'Building the chain from its far end means each new node simply points at the current head.', 'prev is null until the first (last-in-preorder) node is linked.', 'One pointer replaces the whole list the brute force kept.', 'Building a linked list backwards, from tail to head.'),
    N(11, 'Defines flat, which flattens one subtree onto the front of the chain.', 'Reverse preorder is right subtree, left subtree, node: the node goes on last so it ends up first.', 'flat reads and updates the shared prev.', 'Recursion gives the reverse order without any extra list.', 'Problems that build output from the end backwards.'),
    N(12, 'Stops at a missing child.', 'An empty subtree adds nothing to the chain.', 'Returns at once, leaving prev unchanged.', 'The one base case covers leaves’ missing children.', 'The base case of a recursive tree walk.'),
    N(13, 'Flattens the right subtree first.', 'Its nodes come last in preorder, so they must be at the far end of the chain.', 'After this call, prev is the first node of the right subtree’s chain.', 'Right before left is exactly reversed preorder.', 'Reverse traversals.'),
    N(14, 'Then flattens the left subtree in front of it.', 'The left subtree comes before the right one in preorder.', 'Its chain is linked to the right subtree’s chain through prev.', 'The left child is still read from node.left, which has not been changed yet.', 'Continuing a reverse traversal.'),
    N(15, 'Points the node’s right at the head of the chain built so far.', 'In preorder the node comes just before everything already in the chain.', 'prev is the node’s left child if it had one, otherwise its right child, otherwise the next node from an ancestor.', 'Changing right only now is safe: both subtrees are already handled.', 'Prepending to a linked list.'),
    N(16, 'Clears the node’s left link.', 'A flattened tree has no left children.', 'The left subtree is already reachable through the chain.', 'Clearing it after the recursion keeps the left subtree reachable while it was needed.', 'Turning a tree node into a list node.'),
    N(17, 'The node is now the head of the chain.', 'The next node handled, its parent or an earlier node, must point at it.', 'prev moves to node.', 'Updating one pointer is all the bookkeeping this approach needs.', 'Moving the head of a list being built backwards.'),
    N(19, 'Flattens the whole tree from the root.', 'The root is handled last, so it ends up first in the chain.', 'An empty tree calls flat(null) and nothing changes.', 'No separate case for an empty tree.', 'Starting a recursive helper.'),
    ...levelNotes(20, 'the flattened tree'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited once and relinked once. No list is stored; the only extra space is the call stack, one frame per level of the current path, up to the height h.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    let prev: number | null = null;
    const frames: number[] = [];
    const done: number[] = [];
    const pic = (current: number | null) => cleanViz(w, { current, visited: done, waiting: [...frames].reverse() });
    t.emit('init', 10, 'prev = null: the chain is still empty.', pic(null), [['prev', null]]);
    t.emit('define', 11, 'flat(node) is defined: it puts one subtree, in preorder, in front of the chain.', pic(null));
    t.emit('call', 19, `Call flat on the root, ${w.label(w.root)}. The waiting row shows the call stack, innermost first.`, pic(w.root));
    const flat = (id: number | null) => {
      if (id === null) {
        t.emit('base', 12, 'flat(null): nothing to add, so this call returns.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('enter', 12, `flat(${w.label(id)}): a real node, so its subtrees go first.`, pic(id));
      const n = nodeOf(w, id);
      t.emit('right', 13, `Flatten the right subtree of ${w.label(id)} first: flat(${w.label(n.right)}).`, pic(id));
      flat(n.right);
      t.emit('left', 14, `Now the left subtree of ${w.label(id)}: flat(${w.label(n.left)}).`, pic(id));
      flat(n.left);
      n.right = prev;
      t.emit('link', 15, prev === null ? `${w.label(id)}.right = null: it is the last node of the chain.` : `${w.label(id)}.right = ${w.label(prev)}, the current head of the chain.`, pic(id), [['prev', prev === null ? null : w.val(prev)]]);
      n.left = null;
      t.emit('cut', 16, `${w.label(id)}.left = null.`, pic(id));
      prev = id;
      done.push(id);
      t.emit('head', 17, `prev = ${w.label(id)}: it is the new head of the chain.`, pic(id), [['prev', w.val(id)]]);
      frames.pop();
    };
    flat(w.root);
    return traceLevel(t, w, w.root, 20);
  },
};

export const treeFlatten: AlgorithmDef<TreeIn, Level> = {
  id: 'tree-flatten',
  title: 'Flatten a binary tree into a linked list',
  source: credit(234, 'Flatten Binary Tree to Linked List', 336, 'flatten-binary-tree-to-linked-list'),
  family: 'tree',
  catalogueIds: ['t0234'],
  optimalName: 'Re-hang left subtrees in place (Morris-style)',
  approaches: [flattenBrute, flattenBetter],
  ...treeInput(0, 'The original allows up to 2000 nodes, values -100 to 100, and an empty tree.'),
  listing: solveFn(
    'tree',
    BUILD,
    `  let cur = root;
  while (cur !== null) {
    if (cur.left !== null) {
      let last = cur.left;
      while (last.right !== null) last = last.right;
      last.right = cur.right;
      cur.right = cur.left;
      cur.left = null;
    }
    cur = cur.right;
  }`,
    LEVEL('root'),
  ),
  syntaxLines: [BUILD_BRACE, 18, 20, levelBrace(21), 30],
  notes: [
    fnNote('flattens the tree into a right-leaning chain in preorder without extra memory, then prints it'),
    ...buildNotes(2),
    N(10, 'cur walks down the chain as it is being built; it starts at the root.', 'Everything above cur is already flat; cur is the first node that may still have a left side.', 'cur only ever moves right, along links that are already final.', 'A single pointer, no stack and no list: that is where the O(1) space comes from.', 'In-place tree rewiring, as in Morris traversal.'),
    N(11, 'Keeps going until the walk runs off the end of the chain.', 'When cur is null, every node has been passed and none has a left child.', 'An empty tree fails the test at once.', 'Checking cur alone is enough: there is nothing to come back to.', 'Walking a list while building it.'),
    N(12, 'Checks whether cur still has a left subtree to move.', 'In preorder the left subtree comes right after cur, so it must become cur’s right side.', 'A node without a left child is already in place.', 'Doing the move only when needed keeps already-flat stretches cheap.', 'Deciding whether a node needs rewiring.'),
    N(13, 'last starts at the root of the left subtree.', 'The left subtree’s last node in preorder is where the old right subtree must be hung.', 'last will slide down right links from here.', 'The left child is the entry point to that subtree.', 'Finding the end of a subtree’s preorder.'),
    N(14, 'Slides last down right links to the subtree’s rightmost node.', 'The rightmost node of a subtree is the last one preorder visits there.', 'Follows right while it exists; the loop stops on the node with no right child.', 'This is the same "find the predecessor" walk Morris traversal uses.', 'Finding the in-order predecessor or the end of a preorder.'),
    N(15, 'Hangs cur’s right subtree under last.', 'In preorder the right subtree follows the whole left subtree, which ends at last.', 'last.right was null, so nothing is lost.', 'Hanging it first, before cur.right changes, keeps the subtree from being dropped.', 'Splicing one chain after another.'),
    N(16, 'Moves the left subtree to cur’s right side.', 'The left subtree is what follows cur in preorder.', 'cur.right now points at the old left child, which carries the old right subtree at its end.', 'Reusing the existing nodes means no copying.', 'Rotating a subtree from one side to the other.'),
    N(17, 'Clears cur’s left link.', 'A flattened tree has no left children.', 'The subtree is now reachable through cur.right, so nothing is lost.', 'Clearing it last keeps a pointer to the subtree until it has been moved.', 'Finishing a node of the chain.'),
    N(19, 'Steps to the next node of the chain.', 'cur is final now; the next node may still have a left subtree to move.', 'cur.right is the old left child when one was moved, otherwise the old right child.', 'Moving right after every node means each node is visited as cur exactly once.', 'Advancing along a linked list.'),
    ...levelNotes(21, 'the flattened tree'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'cur visits each node once, and the right-slides of line 14 cover each right edge of every left subtree only once overall, so the work is linear. Only two pointers are used: no list, no stack, no recursion.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    let cur: number | null = w.root;
    const done: number[] = [];
    const pic = (extra: number[] = []) => cleanViz(w, { current: cur, visited: done, waiting: extra });
    t.emit('start', 10, `cur starts at the root, ${w.label(cur)}.`, pic(), [['cur', cur === null ? null : w.val(cur)]]);
    for (;;) {
      t.emit('loop', 11, cur === null ? 'cur is null: the walk has passed the last node, so the tree is flat.' : `cur is ${w.label(cur)}: make sure its left side is moved.`, pic());
      if (cur === null) break;
      const n = nodeOf(w, cur);
      t.emit('test', 12, n.left !== null ? `${w.label(cur)} has a left child, ${w.label(n.left)}: that subtree must move to the right side.` : `${w.label(cur)} has no left child: it is already in place.`, pic());
      if (n.left !== null) {
        let last: number = n.left;
        t.emit('last', 13, `last starts at the left child, ${w.label(last)}. (The waiting row marks last.)`, pic([last]), [['last', w.val(last)]]);
        for (;;) {
          const r = w.right(last);
          t.emit('slide', 14, r !== null ? `${w.label(last)} has a right child, so last moves on to ${w.label(r)}.` : `${w.label(last)} has no right child: it ends the left subtree in preorder.`, pic([last]), [['last', w.val(last)]]);
          if (r === null) break;
          last = r;
        }
        nodeOf(w, last).right = n.right;
        t.emit('hang', 15, n.right === null ? `${w.label(cur)} has no right subtree, so ${w.label(last)}.right stays null.` : `Hang the right subtree (${w.label(n.right)}) under ${w.label(last)}.`, pic([last]));
        n.right = n.left;
        t.emit('move', 16, `${w.label(cur)}.right now points at the old left child, ${w.label(n.right)}.`, pic([last]));
        n.left = null;
        t.emit('clear', 17, `${w.label(cur)}.left = null: it has only a right link now.`, pic());
      }
      done.push(cur);
      cur = n.right;
      t.emit('next', 19, `Move along the chain to ${w.label(cur)}.`, pic(), [['cur', cur === null ? null : w.val(cur)]]);
    }
    return traceLevel(t, w, w.root, 21);
  },
  oracle: ({ tree }) => {
    const pre = preorderOf(rootOf(tree));
    return pre.flatMap((v, i): Level => (i === pre.length - 1 ? [v] : [v, null]));
  },
  format: treeText,
  teaching: {
    statement: 'Rewire a binary tree in place so it becomes a chain: every node’s left link is null and its right link points at the node that follows it in preorder. Print the result level by level.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 8, 3, 11, null, 6. Write null alone for an empty tree.',
    outputFormat: 'The flattened tree written level by level: the preorder values with a null between each pair (each node’s missing left child), e.g. 8, null, 3, null, 6. An empty tree prints null.',
    intuition: 'Right after a node, preorder visits its left subtree and only then its right subtree. So the right subtree belongs after the last node of the left subtree, which is that subtree’s rightmost node. Hang it there, swing the left subtree over to the right, and move on.',
    bruteForce: 'Collect the nodes in preorder into an array, then set each one’s left to null and right to the next node. O(n) time, O(n) extra space for the array.',
    optimal: 'Walk cur down the right links. Whenever cur has a left subtree, find its rightmost node, hang cur.right there, move the left subtree to cur.right and clear cur.left. O(n) time, O(1) extra space.',
    edgeCases: ['An empty tree stays empty and prints null.', 'A single node is already flat.', 'A left-leaning chain swings every link from left to right.', 'A node whose left subtree has no right links hangs the right subtree directly under its left child.'],
    mistakes: ['Setting cur.right = cur.left before saving the old right subtree, which loses it.', 'Forgetting to set left to null, so the chain still has stray left links (the level-by-level output shows them).', 'Following the inorder predecessor idea but splicing in inorder rather than preorder order.'],
    hints: ['Which node does preorder visit right after a node with a left child?', 'Where in the left subtree does preorder finish?', 'Can you do the move node by node, walking only along right links?'],
    interview: 'Start with the preorder-list version, then the reverse-postorder prev-pointer recursion, then the in-place O(1) walk. Point out that line 14 is the same predecessor search as Morris traversal and argue why the total work stays linear.',
  },
  examples: flattenExamples,
};

// ───────────────────────────── 337 Which traversal pairs pin down one tree ─────────────────────────────

interface PairIn {
  readonly a: number;
  readonly b: number;
}

const KIND: Record<number, string> = { 1: 'preorder', 2: 'inorder', 3: 'postorder' };
const kindName = (k: number) => KIND[k] ?? `kind ${S(k)}`;

const pairInput = {
  fields: [
    { name: 'a', label: 'First traversal (1 = preorder, 2 = inorder, 3 = postorder)', hint: 'One whole number: 1, 2 or 3.' },
    { name: 'b', label: 'Second traversal (1 = preorder, 2 = inorder, 3 = postorder)', hint: 'One whole number: 1, 2 or 3.' },
  ],
  limits: 'a and b are each 1, 2 or 3 (1 = preorder, 2 = inorder, 3 = postorder), as in the original. The tree’s values are assumed distinct.',
  parse(raw: Readonly<Record<string, string>>): Parsed<PairIn> {
    const a = intValue(raw['a'], 'a', 1, 3);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', 1, 3);
    if (!b.ok) return b;
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  generate: (rand: () => number) => ({ a: S(randInt(rand, 1, 3)), b: S(randInt(rand, 1, 3)) }),
};

const pairBrute: Approach<PairIn, boolean> = {
  key: 'brute',
  name: 'Look for two small trees that clash',
  idea: 'Build every tree with two nodes (values 1 and 2, either value on top, the other on either side) and compute its two traversals. If two different trees give the same pair of lists, the pair cannot tell them apart, so the answer is false. Finding no clash on these four trees is not a proof on its own; it agrees with the rule because of the theorem the optimal approach uses, and it is far more work than that one test.',
  listing: `function solve({ a, b }) {
  function walk(node, kind, out) {
    if (node === null) return out;
    if (kind === 1) out.push(node.val);
    walk(node.left, kind, out);
    if (kind === 2) out.push(node.val);
    walk(node.right, kind, out);
    if (kind === 3) out.push(node.val);
    return out;
  }
  const seen = new Set();
  for (const top of [1, 2]) {
    for (const side of ['left', 'right']) {
      const root = { val: top, left: null, right: null };
      root[side] = { val: 3 - top, left: null, right: null };
      const key = walk(root, a, []).join(',') + ' / ' + walk(root, b, []).join(',');
      if (seen.has(key)) return false;
      seen.add(key);
    }
  }
  return true;
}`,
  syntaxLines: [10, 19, 20, 22],
  notes: [
    N(1, 'Declares solve, which tests a pair of traversal kinds on every two-node tree.', 'The playground and the tests call solve with the two numbers a and b.', 'The input object is destructured into a and b, each 1, 2 or 3.', 'Testing small trees makes the question concrete before the rule is known.', 'Checking a claim about all trees by trying the smallest interesting ones.'),
    N(2, 'Defines walk, which lists a tree in the order named by kind.', 'One function covers all three orders; only where the value is recorded changes.', 'out is passed down and returned, so walk(root, kind, []) gives the whole list.', 'Three if lines are clearer here than three separate functions.', 'Writing preorder, inorder and postorder side by side.'),
    N(3, 'Stops at a missing child and hands the list back unchanged.', 'An empty subtree adds no values in any order.', 'Returns out at once, so the caller can keep using it.', 'Returning out (not nothing) lets the top call be used as an expression.', 'The base case of a recursive traversal.'),
    N(4, 'In preorder (kind 1), records the node before its subtrees.', 'Preorder puts each node ahead of everything below it.', 'The test is false for the other kinds, which skip this push.', 'Keeping all three pushes in one walk shows they differ only in position.', 'The visit step of preorder.'),
    N(5, 'Lists the left subtree.', 'Every order handles the left subtree before the right one.', 'The same out array is passed on, so values are appended in place.', 'Recursion keeps the way back up for free.', 'Descending into the first subtree.'),
    N(6, 'In inorder (kind 2), records the node between its subtrees.', 'Inorder puts the node after its left subtree and before its right one.', 'The test is false for the other kinds.', 'The middle position is what lets inorder split a tree into left and right.', 'The visit step of inorder.'),
    N(7, 'Lists the right subtree.', 'The right subtree is handled after the left one in every order.', 'The same out array again.', 'The same call as line 5, with the other child.', 'Descending into the second subtree.'),
    N(8, 'In postorder (kind 3), records the node after both subtrees.', 'Postorder puts each node after everything below it.', 'The test is false for the other kinds.', 'The last position mirrors preorder’s first position.', 'The visit step of postorder.'),
    N(9, 'Returns the list with this subtree’s values added.', 'The caller continues appending to the same list.', 'At the top call this is the whole traversal.', 'Returning out keeps walk usable inside an expression on line 16.', 'Ending a recursive helper that fills a list.'),
    N(11, 'Starts the set of traversal pairs already produced.', 'If a pair shows up twice, two different trees share it.', 'A Set of strings answers "seen before?" in one step.', 'Joining both lists into one string makes the pair easy to store and compare.', 'Detecting a repeat among generated results.'),
    N(12, 'Tries each value on top: 1, then 2.', 'With two distinct values, either can be the root.', 'top is the root’s value; the other node holds 3 − top.', 'Labels matter: inorder alone cannot tell 1-over-2 from 2-over-1 when the sides differ.', 'Enumerating small labelled trees.'),
    N(13, 'Tries the child on the left, then on the right.', 'Preorder and postorder alone cannot see which side a single child is on.', 'side is the property name used on line 15.', 'Two sides times two roots covers every two-node tree.', 'Enumerating tree shapes.'),
    N(14, 'Makes the root node.', 'Each candidate tree is built fresh so the walks see only it.', 'A plain object with no children yet.', 'Small literal objects keep the test trees visible in the code.', 'Building test data by hand.'),
    N(15, 'Hangs the other value on the chosen side.', 'This finishes one of the four two-node trees.', 'root[side] sets either root.left or root.right.', 'Using the side name as a key avoids an if/else.', 'Choosing a property by name.'),
    N(16, 'Computes this tree’s two traversals and joins them into one key.', 'The key is everything someone holding the two lists would know.', 'walk(root, a, []) gives the first list, walk(root, b, []) the second; " / " separates them.', 'One string per tree turns "same pair of lists" into "same key".', 'Fingerprinting a result so it can be compared.'),
    N(17, 'Answers false as soon as two trees give the same pair.', 'The two lists then cannot say which of those trees they came from.', 'Returns at once; no more trees need checking.', 'One clash is enough to show the pair is not always enough.', 'Proving "not unique" with a counterexample.'),
    N(18, 'Remembers this tree’s pair.', 'Later trees are compared with it.', 'add puts the key into the set.', 'Adding after the check means a tree never clashes with itself.', 'The record step of duplicate detection.'),
    N(21, 'No clash among the two-node trees: answers true.', 'Every two-node tree gave a different pair of lists.', 'Reached only for preorder + inorder and postorder + inorder.', 'The theorem behind the optimal approach is what makes this true for every size.', 'Concluding after an exhaustive small search.'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'Exactly four two-node trees and two walks of each: a fixed amount of work. It is still many more steps than the one-line rule, and it gathers evidence rather than proving anything.' },
  run({ a, b }, t) {
    const w = new TreeWorld();
    const lists: number[][] = [[], []];
    const frames: number[] = [];
    const pic = (current: number | null) => w.viz({ current, waiting: [...frames].reverse(), output: lists });
    t.emit('define', 2, `walk(node, kind, out) is defined; here a = ${S(a)} (${kindName(a)}) and b = ${S(b)} (${kindName(b)}).`, pic(null));
    const walk = (id: number | null, kind: number, out: number[]): number[] => {
      if (id === null) {
        t.emit('base', 3, 'walk(null): an empty subtree adds nothing, so the list comes back as it was.', pic(frames[frames.length - 1] ?? null));
        return out;
      }
      frames.push(id);
      t.emit('enter', 3, `walk(${w.label(id)}): a real node, so its values get listed (${kindName(kind)}).`, pic(id));
      if (kind === 1) out.push(w.val(id));
      t.emit('pre', 4, kind === 1 ? `Preorder: record ${S(w.val(id))} before its subtrees; the list is [${out.join(', ')}].` : `Not preorder, so ${w.label(id)} is not recorded yet.`, pic(id));
      t.emit('left', 5, `List the left subtree of ${w.label(id)}: walk(${w.label(w.left(id))}).`, pic(id));
      walk(w.left(id), kind, out);
      if (kind === 2) out.push(w.val(id));
      t.emit('in', 6, kind === 2 ? `Inorder: record ${S(w.val(id))} between its subtrees; the list is [${out.join(', ')}].` : `Not inorder, so nothing is recorded between the subtrees.`, pic(id));
      t.emit('right', 7, `List the right subtree of ${w.label(id)}: walk(${w.label(w.right(id))}).`, pic(id));
      walk(w.right(id), kind, out);
      if (kind === 3) out.push(w.val(id));
      t.emit('post', 8, kind === 3 ? `Postorder: record ${S(w.val(id))} after its subtrees; the list is [${out.join(', ')}].` : `Not postorder, so nothing is recorded after the subtrees.`, pic(id));
      t.emit('back', 9, `walk(${w.label(id)}) returns [${out.join(', ')}].`, pic(id));
      frames.pop();
      return out;
    };
    const seen = new Set<string>();
    t.emit('seen', 11, 'seen starts empty: no traversal pair has been produced yet.', pic(null), [['seen', 0]]);
    for (const top of [1, 2]) {
      t.emit('top', 12, `Try ${S(top)} as the root value; the other node holds ${S(3 - top)}.`, pic(null), [['top', top]]);
      for (const side of ['left', 'right'] as const) {
        t.emit('side', 13, `Put the other node on the ${side}.`, pic(null), [['side', side]]);
        w.nodes.length = 0;
        w.nodes.push({ id: 0, value: top, left: null, right: null });
        w.root = 0;
        const la: number[] = [];
        const lb: number[] = [];
        lists.splice(0, 2, la, lb);
        t.emit('root', 14, `A fresh root holding ${S(top)}.`, pic(0));
        w.nodes.push({ id: 1, value: 3 - top, left: null, right: null });
        nodeOf(w, 0)[side] = 1;
        t.emit('child', 15, `Node ${S(3 - top)} becomes the ${side} child: this is one of the four two-node trees.`, pic(1));
        walk(0, a, la);
        walk(0, b, lb);
        const key = `${la.join(',')} / ${lb.join(',')}`;
        t.emit('key', 16, `${kindName(a)} [${la.join(', ')}] and ${kindName(b)} [${lb.join(', ')}] give the key "${key}". (The output row shows both lists.)`, pic(null), [['key', key]]);
        const clash = seen.has(key);
        t.emit('check', 17, clash ? `"${key}" was already produced by an earlier tree: two trees share this pair, so return false.` : `"${key}" is new: no earlier tree gave this pair.`, pic(null));
        if (clash) return false;
        seen.add(key);
        t.emit('add', 18, `Remember "${key}"; seen now holds ${S(seen.size)} pair(s).`, pic(null), [['seen', seen.size]]);
      }
    }
    t.emit('return', 21, 'All four two-node trees gave different pairs: return true.', pic(null), [['answer', true]]);
    return true;
  },
};

export const treeUniqueRequirements: AlgorithmDef<PairIn, boolean> = {
  id: 'unique-bt-requirements',
  title: 'Which two traversals pin down a unique binary tree',
  source: credit(885, 'Requirements needed to construct a unique BT', 337, 'requirements-needed-to-construct-a-unique-bt'),
  family: 'tree',
  catalogueIds: ['t0885'],
  optimalName: 'The inorder rule',
  approaches: [pairBrute],
  ...pairInput,
  listing: `function solve({ a, b }) {
  if (a === b) return false;
  return a === 2 || b === 2;
}`,
  syntaxLines: [4],
  notes: [
    N(1, 'Declares solve, which decides whether the two traversal kinds always fix one tree.', 'The playground and the tests call solve with the parsed numbers a and b.', 'The input object is destructured into a and b, each 1 (pre), 2 (in) or 3 (post).', 'A plain function with two tests states the whole rule.', 'Questions whose answer is a known rule rather than a computation.'),
    N(2, 'The same traversal twice is never enough.', 'The second list repeats the first, so it adds no information, and no single order fixes a tree.', 'Equal kinds return false straight away.', 'Testing equality first keeps "inorder twice" from passing the inorder test on line 3.', 'Ruling out a degenerate pair before the main rule.'),
    N(3, 'Two different kinds work exactly when one of them is inorder.', 'Preorder or postorder names the root; inorder then splits the rest into left and right subtrees, and the same step repeats inside each part.', 'True for pre + in and post + in; false for pre + post, which cannot tell a lone child’s side.', 'Checking for 2 on either side covers both orders of the inputs.', 'Deciding whether tree construction from two traversals is possible.'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two comparisons, whatever the input. The work of understanding why moves into the reasoning: the root-finding order plus the splitting order.' },
  run({ a, b }, t) {
    const pic = (highlight: number[]) => arrayViz([a, b], { marks: { a: 0, b: 1 }, highlight });
    const same = a === b;
    t.emit('same', 2, same ? `a and b are both ${S(a)} (${kindName(a)}): the second list repeats the first, so return false.` : `a = ${S(a)} (${kindName(a)}) and b = ${S(b)} (${kindName(b)}) are different kinds.`, pic(same ? [0, 1] : []), [['a', a], ['b', b]]);
    if (same) return false;
    const yes = a === 2 || b === 2;
    t.emit('rule', 3, yes ? `One of them is inorder (2): the other names each root and inorder splits each subtree, so return true.` : 'Neither is inorder: preorder and postorder together cannot tell whether a lone child hangs left or right, so return false.', pic(a === 2 ? [0] : b === 2 ? [1] : []), [['answer', yes]]);
    return yes;
  },
  oracle: ({ a, b }) => new Set(['1-2', '2-1', '2-3', '3-2']).has(`${S(a)}-${S(b)}`),
  format: (o) => S(o),
  teaching: {
    statement: 'Number the three depth-first orders: 1 = preorder, 2 = inorder, 3 = postorder. Given two of these numbers, a and b, say whether knowing a tree’s traversal of kind a and its traversal of kind b is always enough to rebuild exactly one tree (all values distinct). Print true or false.',
    inputFormat: 'Two whole numbers a and b, each 1, 2 or 3.',
    outputFormat: 'true if the two traversals always determine a unique binary tree, otherwise false.',
    intuition: 'Building a tree needs two things over and over: which value is the root, and which values go left and which go right. Preorder (first value) or postorder (last value) answers the first question; only inorder answers the second, because the root sits between its left and right parts.',
    bruteForce: 'Try small trees: build all four two-node trees, compute both traversals of each, and look for two trees with the same pair. A clash proves the answer is false; finding none matches the true cases but proves nothing by itself.',
    optimal: 'Answer true exactly when the two kinds differ and one of them is inorder (2). O(1).',
    edgeCases: ['The same kind twice (for example inorder and inorder) is false: the second list adds nothing.', 'Preorder with postorder is false: a root with one child gives the same two lists whether the child is on the left or on the right.', 'The order of a and b does not matter: 2 and 3 is as good as 3 and 2.'],
    mistakes: ['Answering true for preorder + postorder; it only works for full binary trees, where every node has zero or two children.', 'Answering true for inorder + inorder because the inorder test passes.', 'Forgetting that the rule assumes distinct values; with repeats even preorder + inorder can be ambiguous.'],
    hints: ['Which traversal tells you where the root is?', 'Which traversal tells you which values are in the left subtree?', 'Draw a root with one child: which pair of lists cannot tell left from right?'],
    interview: 'State the rule, then justify it with the construction: pre (or post) gives the root, inorder splits the subtrees, recurse. Give the two-node counterexample for preorder + postorder and mention the full-binary-tree exception.',
  },
  examples: [
    { name: 'Preorder and inorder', raw: { a: '1', b: '2' }, why: 'The classic buildable pair: the answer is true, and no two-node trees clash.' },
    { name: 'Postorder and preorder', raw: { a: '3', b: '1' }, why: 'Two root-finding orders but no splitting order: a lone child’s side is lost, so false.' },
    { name: 'Inorder twice', raw: { a: '2', b: '2' }, why: 'The same list twice adds nothing: false, even though it is inorder.' },
    { name: 'Inorder and postorder', raw: { a: '2', b: '3' }, why: 'Inorder first this time: the order of a and b does not matter, so true.' },
  ],
};

// ───────────────────────────── 338 / 339 Build a tree from two traversals ─────────────────────────────

type Kind = 'pre' | 'post';

interface PreIn {
  readonly preorder: number[];
  readonly inorder: number[];
}

interface PostIn {
  readonly inorder: number[];
  readonly postorder: number[];
}

const SEQ: Record<Kind, string> = { pre: 'preorder', post: 'postorder' };

/** Independent rebuild for the oracles: insert values root-first, ordered by their inorder index. */
function fromOrders(rootFirst: ReadonlyArray<number>, inorder: ReadonlyArray<number>): TreeNode | null {
  const pos = new Map(inorder.map((v, i) => [v, i]));
  let root: TreeNode | null = null;
  for (const v of rootFirst) {
    const node: TreeNode = { val: v, left: null, right: null };
    if (root === null) {
      root = node;
      continue;
    }
    let at: TreeNode = root;
    for (;;) {
      const side = (pos.get(v) ?? 0) < (pos.get(at.val) ?? 0) ? 'left' : 'right';
      const next: TreeNode | null = at[side];
      if (next === null) {
        at[side] = node;
        break;
      }
      at = next;
    }
  }
  return root;
}

const orderOf = (root: TreeNode | null, kind: Kind | 'in'): number[] => {
  if (root === null) return [];
  const l = orderOf(root.left, kind);
  const r = orderOf(root.right, kind);
  return kind === 'pre' ? [root.val, ...l, ...r] : kind === 'in' ? [...l, root.val, ...r] : [...l, ...r, root.val];
};

/** The tree the two lists describe, or null when they describe none. */
function treeFromLists(kind: Kind, seq: ReadonlyArray<number>, inorder: ReadonlyArray<number>): TreeNode | null {
  return fromOrders(kind === 'pre' ? seq : [...seq].reverse(), inorder);
}

/** Parses the two lists and checks they are the traversals of one tree with distinct values. */
function parseOrders(raw: Readonly<Record<string, string>>, kind: Kind): Parsed<{ seq: number[]; inorder: number[] }> {
  const name = SEQ[kind];
  const opts = { min: 1, max: 15, lo: -99, hi: 99 };
  const first = kind === 'pre' ? intList(raw[name], name, opts) : intList(raw['inorder'], 'inorder', opts);
  if (!first.ok) return first;
  const second = kind === 'pre' ? intList(raw['inorder'], 'inorder', opts) : intList(raw[name], name, opts);
  if (!second.ok) return second;
  const seq = kind === 'pre' ? first.input : second.input;
  const inorder = kind === 'pre' ? second.input : first.input;
  if (new Set(inorder).size !== inorder.length) return err('inorder', 'The values must all be different (the original guarantees distinct values).');
  if (seq.length !== inorder.length) return err(name, `The ${name} and the inorder must have the same number of values.`);
  if (seq.some((v) => !inorder.includes(v))) return err(name, `Every ${name} value must also appear in the inorder.`);
  const root = treeFromLists(kind, seq, inorder);
  if (orderOf(root, kind).join(',') !== seq.join(',') || orderOf(root, 'in').join(',') !== inorder.join(','))
    return err(name, `These two lists are not the ${name} and inorder of the same tree.`);
  return { ok: true, input: { seq, inorder } };
}

/** A random tree with distinct values; returns its traversals as text. */
function randomOrders(rand: () => number): { pre: string; in: string; post: string } {
  const p = parseTree({ tree: randomTree(rand, 1, 15) });
  const root = rootOf(p.ok ? p.input : [1]);
  const small = rand() < 0.3;
  const used = new Set<number>();
  const relabel = (n: TreeNode | null) => {
    if (n === null) return;
    let v = randInt(rand, small ? -20 : -99, small ? 20 : 99);
    while (used.has(v)) v = randInt(rand, -99, 99);
    used.add(v);
    n.val = v;
    relabel(n.left);
    relabel(n.right);
  };
  relabel(root);
  const txt = (k: Kind | 'in') => orderOf(root, k).join(', ');
  return { pre: txt('pre'), in: txt('in'), post: txt('post') };
}

/** Listing body (after line 1) of the two builders. */
function constructBody(kind: Kind, lookup: 'map' | 'scan'): string {
  const seq = SEQ[kind];
  const take = kind === 'pre' ? `    const val = ${seq}[next++];` : `    const val = ${seq}[next--];`;
  const kids = kind === 'pre'
    ? ['    node.left = build(lo, mid - 1);', '    node.right = build(mid + 1, hi);']
    : ['    node.right = build(mid + 1, hi);', '    node.left = build(lo, mid - 1);'];
  const find = lookup === 'map' ? ['    const mid = where.get(val);'] : ['    let mid = lo;', '    while (inorder[mid] !== val) mid++;'];
  const head = lookup === 'map' ? ['  const where = new Map();', '  inorder.forEach((v, i) => where.set(v, i));'] : [];
  return [
    ...head,
    kind === 'pre' ? '  let next = 0;' : `  let next = ${seq}.length - 1;`,
    '  function build(lo, hi) {',
    '    if (lo > hi) return null;',
    take,
    '    const node = { val, left: null, right: null };',
    ...find,
    ...kids,
    '    return node;',
    '  }',
    '  const root = build(0, inorder.length - 1);',
  ].join('\n');
}

/** Notes for constructBody; `o` is 2 with the map (two extra lines first), 0 without. */
function constructNotes(kind: Kind, lookup: 'map' | 'scan'): LineNote[] {
  const seq = SEQ[kind];
  const o = lookup === 'map' ? 2 : 0;
  const f = lookup === 'map' ? 1 : 2;
  const first = kind === 'pre' ? 'left' : 'right';
  const second = kind === 'pre' ? 'right' : 'left';
  const params = kind === 'pre' ? 'preorder, inorder' : 'inorder, postorder';
  const notes: LineNote[] = [
    N(1, `Declares solve, which rebuilds the tree from its ${seq} and inorder and prints it level by level.`, 'The playground and the tests call solve with the two parsed lists.', `The input object is destructured into ${params}; all values are distinct.`, 'Returning the tree level by level makes the rebuilt shape easy to compare with the oracle.', 'Every "construct a tree from traversals" exercise.'),
  ];
  if (lookup === 'map')
    notes.push(
      N(2, 'Starts a map from each value to its position in the inorder.', 'Every call needs to find its root in the inorder; a map answers that in one step.', 'Keys are values, entries are indices; values are distinct, so each key is unique.', 'Building the map once costs O(n) and saves a scan in every call.', 'Replacing repeated searches with a lookup table.'),
      N(3, 'Fills the map: value → inorder index.', 'After this line, any value’s place in the inorder is known at once.', 'forEach gives each value with its index i.', 'One pass over the inorder, before any building starts.', 'Indexing an array by its values.'),
    );
  notes.push(
    N(o + 2, kind === 'pre' ? 'next points at the next unused preorder value; it starts at the first.' : 'next points at the next unused postorder value; it starts at the last.', kind === 'pre' ? 'Preorder lists every root before its subtrees, so reading it from the front meets each root just in time.' : 'Postorder lists every root after its subtrees, so reading it from the back meets each root first.', kind === 'pre' ? 'next only moves forward, one value per node built.' : 'next only moves backward, one value per node built.', 'A shared counter replaces slicing the list, which would copy values in every call.', 'Consuming a traversal while rebuilding a tree.'),
    N(o + 3, 'Defines build, which makes the subtree whose inorder is inorder[lo..hi].', 'A subtree occupies one unbroken stretch of the inorder, so two indices describe it.', 'build returns the root of that subtree, or null for an empty stretch.', 'Passing indices instead of sliced arrays keeps each call cheap.', 'Divide-and-conquer on an index range.'),
    N(o + 4, 'An empty stretch means an empty subtree.', 'When lo passes hi there are no values left for this side.', 'Returns null, which becomes a missing child.', 'The single base case handles leaves and lone children alike.', 'The base case of range recursion.'),
    N(o + 5, `Takes the next ${seq} value: the root of this stretch.`, kind === 'pre' ? 'Preorder gives a root before anything inside its subtrees, and calls run in the same order, so the next value is always this subtree’s root.' : 'Read from the back, postorder gives a root, then its right subtree, then its left one, so the next value is always this subtree’s root.', kind === 'pre' ? 'next++ reads the value, then moves next forward.' : 'next-- reads the value, then moves next back.', 'Consuming one value per node guarantees each value is used exactly once.', 'Picking the root of a subtree during construction.'),
    N(o + 6, 'Makes the node for that root.', 'Each value becomes exactly one node.', 'Its children are filled in by the two calls below.', 'Creating the node before its children lets the calls hang them straight on it.', 'Building a tree top-down.'),
  );
  if (lookup === 'map') notes.push(N(o + 7, 'Looks up where the root sits in the inorder.', 'Values left of that index form the left subtree, values right of it form the right subtree.', 'A map read, O(1).', 'This lookup is the only difference from the brute force’s scan.', 'Splitting a range at a known value.'));
  else
    notes.push(
      N(o + 7, 'Starts the scan for the root at the start of the stretch.', 'The root must be somewhere in inorder[lo..hi].', 'mid begins at lo and only moves right.', 'Scanning needs no extra memory, at the cost of time.', 'Linear search inside a range.'),
      N(o + 8, 'Steps mid right until it reaches the root’s value.', 'Values before mid in the stretch belong to the left subtree, values after it to the right.', 'Stops on the match; it always exists because the lists describe one tree.', 'This scan, repeated in every call, is what makes the brute force O(n²) on a chain.', 'Finding a value’s index without a map.'),
    );
  notes.push(
    N(o + 6 + f + 1, `Builds the ${first} subtree first.`, kind === 'pre' ? 'Preorder lists the left subtree right after the root, so it must consume the next values.' : 'Postorder read backwards gives the right subtree right after the root, so it must consume the next values.', first === 'left' ? 'Its stretch is lo..mid − 1.' : 'Its stretch is mid + 1..hi.', `Building the ${second} side first would hand it the wrong values.`, 'Recursing in the order the traversal lists the parts.'),
    N(o + 6 + f + 2, `Then builds the ${second} subtree.`, `Its values come right after the whole ${first} subtree in the ${seq} as it is being read.`, second === 'left' ? 'Its stretch is lo..mid − 1.' : 'Its stretch is mid + 1..hi.', 'By now next points exactly at this subtree’s root.', 'The second half of divide and conquer.'),
    N(o + 6 + f + 3, 'Returns the finished subtree.', 'The caller hangs it on its own node.', 'At the top call this is the root of the whole tree.', 'Returning nodes keeps the build free of parent pointers.', 'Ending a recursive builder.'),
    N(o + 6 + f + 5, 'Builds the whole tree from the full inorder stretch.', 'The whole tree covers inorder[0..n − 1].', 'build(0, n − 1) returns the root.', 'One call starts the recursion; no special cases.', 'Starting a range recursion.'),
  );
  return notes;
}

function constructRun(kind: Kind, lookup: 'map' | 'scan', seq: ReadonlyArray<number>, inorder: ReadonlyArray<number>, t: Tracer): Level {
  const name = SEQ[kind];
  const o = lookup === 'map' ? 2 : 0;
  const f = lookup === 'map' ? 1 : 2;
  const w = new TreeWorld();
  const frames: number[] = [];
  const built: number[] = [];
  let range: number[] = [];
  const pic = (current: number | null) => cleanViz(w, { current, visited: built, waiting: [...frames].reverse(), output: [range] });
  if (lookup === 'map') {
    t.emit('map', 2, 'where starts as an empty map.', pic(null));
    t.emit('fill', 3, `where maps each inorder value to its index: ${inorder.map((v, i) => `${S(v)}→${S(i)}`).join(', ')}.`, pic(null), [['where', inorder.length]]);
  }
  let next = kind === 'pre' ? 0 : seq.length - 1;
  t.emit('next', o + 2, `next = ${S(next)}: the ${name} is read from the ${kind === 'pre' ? 'front' : 'back'}.`, pic(null), [['next', next]]);
  t.emit('define', o + 3, 'build(lo, hi) is defined: it makes the subtree whose inorder is inorder[lo..hi]. The output row shows that stretch.', pic(null));
  const build = (lo: number, hi: number, parent: number | null, side: 'left' | 'right' | null): number | null => {
    range = inorder.slice(lo, hi + 1);
    if (lo > hi) {
      t.emit('empty', o + 4, `build(${S(lo)}, ${S(hi)}): the stretch is empty, so this side gets null.`, pic(parent));
      return null;
    }
    t.emit('range', o + 4, `build(${S(lo)}, ${S(hi)}): the stretch [${range.join(', ')}] is not empty.`, pic(parent), [['lo', lo], ['hi', hi]]);
    const id = next;
    const val = seq[next] ?? 0;
    next += kind === 'pre' ? 1 : -1;
    t.emit('take', o + 5, `The next ${name} value is ${S(val)}: the root of this stretch. next moves to ${S(next)}.`, pic(parent), [['val', val], ['next', next]]);
    w.nodes.push({ id, value: val, left: null, right: null });
    if (parent === null || side === null) w.root = id;
    else nodeOf(w, parent)[side] = id;
    frames.push(id);
    built.push(id);
    t.emit('node', o + 6, parent === null ? `Make node ${S(val)}: it is the root of the whole tree. The waiting row shows the nodes still being built.` : `Make node ${S(val)}. It is drawn in place already; ${w.label(parent)}.${side ?? 'left'} is set when this call returns.`, pic(id));
    let mid = lo;
    if (lookup === 'map') {
      mid = inorder.indexOf(val);
      t.emit('mid', o + 7, `where.get(${S(val)}) = ${S(mid)}: left part [${inorder.slice(lo, mid).join(', ')}], right part [${inorder.slice(mid + 1, hi + 1).join(', ')}].`, pic(id), [['mid', mid]]);
    } else {
      t.emit('mid', o + 7, `mid starts at ${S(lo)} to search the stretch for ${S(val)}.`, pic(id), [['mid', mid]]);
      for (;;) {
        const hit = inorder[mid] === val;
        t.emit('scan', o + 8, hit ? `inorder[${S(mid)}] is ${S(val)}: found. Left part [${inorder.slice(lo, mid).join(', ')}], right part [${inorder.slice(mid + 1, hi + 1).join(', ')}].` : `inorder[${S(mid)}] is ${S(inorder[mid] ?? 0)}, not ${S(val)}: move mid on.`, pic(id), [['mid', mid]]);
        if (hit) break;
        mid++;
      }
    }
    const parts: Array<['left' | 'right', number, number]> = kind === 'pre' ? [['left', lo, mid - 1], ['right', mid + 1, hi]] : [['right', mid + 1, hi], ['left', lo, mid - 1]];
    parts.forEach(([s, a, b], k) => {
      const line = o + 6 + f + 1 + k;
      range = inorder.slice(a, b + 1);
      t.emit('call', line, `Build the ${s} subtree of node ${S(val)} from inorder[${S(a)}..${S(b)}] = [${range.join(', ')}].`, pic(id));
      const child = build(a, b, id, s);
      range = inorder.slice(lo, hi + 1);
      t.emit('link', line, `node ${S(val)}.${s} = ${w.label(child)}.`, pic(id));
    });
    frames.pop();
    t.emit('return', o + 6 + f + 3, `The subtree rooted at ${S(val)} is finished; return it.`, pic(id));
    return id;
  };
  t.emit('start', o + 6 + f + 5, `Call build(0, ${S(inorder.length - 1)}) for the whole inorder.`, pic(null));
  const root = build(0, inorder.length - 1, null, null);
  range = [];
  return traceLevel(t, w, root, o + 6 + f + 6);
}

function constructApproach<I>(kind: Kind, lists: (input: I) => { seq: number[]; inorder: number[] }): Approach<I, Level> {
  const params = kind === 'pre' ? 'preorder, inorder' : 'inorder, postorder';
  return {
    key: 'brute',
    name: 'Scan the inorder for every root',
    idea: `The same recursion, but each call finds its root by walking the inorder stretch from the left. On a one-sided chain every scan is long, so the total is O(n²) instead of O(n).`,
    listing: `function solve({ ${params} }) {\n${constructBody(kind, 'scan')}\n${LEVEL('root')}\n}`,
    syntaxLines: [12, levelBrace(14), 23],
    notes: [...constructNotes(kind, 'scan'), ...levelNotes(14, 'the rebuilt tree')],
    complexity: { time: 'O(n²)', space: 'O(h)', reason: 'Each of the n calls may scan its whole stretch to find its root; on a chain the stretches have n, n − 1, … values. The call stack holds one frame per level, up to the height h.' },
    run: (input, t) => constructRun(kind, 'scan', lists(input).seq, lists(input).inorder, t),
  };
}

const constructTeaching = (kind: Kind) => {
  const seq = SEQ[kind];
  const end = kind === 'pre' ? 'first' : 'last';
  return {
    statement: `You are given the ${seq} and the inorder of a binary tree whose values are all different. Rebuild the tree and print it level by level.`,
    inputFormat: `Two lists of whole numbers of the same length, 1 to 15 values each, -99 to 99, all different: the ${seq} and the inorder of one tree.`,
    outputFormat: 'The rebuilt tree written level by level, with null for each missing child (trailing nulls dropped), e.g. 10, 4, 15, 2, 7, 12.',
    intuition: `The ${end} value of the ${seq} is the root. Find it in the inorder: everything to its left is the left subtree, everything to its right is the right subtree. Each part is again a ${seq} plus an inorder, so repeat.`,
    bruteForce: 'Recurse on inorder stretches and find each root by scanning its stretch from the left. Correct, but a one-sided tree makes the scans add up to O(n²).',
    optimal: `Store every inorder value’s index in a map once, then recurse on index stretches, taking roots from the ${seq} with a single moving counter. O(n) time and O(n) space for the map plus O(h) stack.`,
    edgeCases: ['A single value is a one-node tree.', 'A one-sided chain makes every split put all remaining values on one side.', 'Negative values work like any other; only their positions matter.', 'Lists that do not come from one tree are rejected when typed.'],
    mistakes: [kind === 'pre' ? 'Building the right subtree before the left, which hands preorder values to the wrong side.' : 'Building the left subtree before the right while reading postorder from the back, which hands values to the wrong side.', 'Slicing new arrays in every call, which works but copies O(n) values per level.', 'Using value positions from the original list after slicing, so the indices no longer match.'],
    hints: [`Where in the ${seq} is the root?`, 'What does the root’s position in the inorder tell you about the two subtrees?', `In what order does the ${seq} list the two subtrees after (or before) the root?`],
    interview: `Explain the split with a small drawing, then code the index-map version and mention the O(n²) scan version it replaces. Be ready for the follow-up: ${kind === 'pre' ? 'postorder plus inorder' : 'preorder plus inorder'} works the same way, but preorder plus postorder does not fix a unique tree.`,
  };
};

export const treeFromPreIn: AlgorithmDef<PreIn, Level> = {
  id: 'tree-from-pre-in',
  title: 'Build a binary tree from preorder and inorder',
  source: credit(45, 'Construct a BT from Preorder and Inorder', 338, 'construct-a-bt-from-preorder-and-inorder'),
  family: 'tree',
  catalogueIds: ['t0045'],
  optimalName: 'Index map of the inorder',
  approaches: [constructApproach<PreIn>('pre', (i) => ({ seq: i.preorder, inorder: i.inorder }))],
  fields: [
    { name: 'preorder', label: 'Preorder', hint: 'The values in preorder, e.g. 10, 4, 2, 7, 15, 12. 1–15 distinct values, -99 to 99.' },
    { name: 'inorder', label: 'Inorder', hint: 'The same values in inorder, e.g. 2, 4, 7, 10, 12, 15.' },
  ],
  limits: '1–15 distinct values, each -99 to 99, and the two lists must come from one tree. (The original allows up to 10,000 nodes with values up to 10,000 in size.)',
  parse(raw) {
    const p = parseOrders(raw, 'pre');
    return p.ok ? { ok: true, input: { preorder: p.input.seq, inorder: p.input.inorder } } : p;
  },
  generate(rand) {
    const r = randomOrders(rand);
    return { preorder: r.pre, inorder: r.in };
  },
  listing: `function solve({ preorder, inorder }) {\n${constructBody('pre', 'map')}\n${LEVEL('root')}\n}`,
  syntaxLines: [13, levelBrace(15), 24],
  notes: [...constructNotes('pre', 'map'), ...levelNotes(15, 'the rebuilt tree')],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The map is built in one pass, and each of the n calls does O(1) work besides its recursive calls. The map takes O(n) space and the call stack O(h).' },
  run: ({ preorder, inorder }, t) => constructRun('pre', 'map', preorder, inorder, t),
  oracle: ({ preorder, inorder }) => levelArray(fromOrders(preorder, inorder)),
  format: treeText,
  teaching: constructTeaching('pre'),
  examples: [
    { name: 'Two full levels', raw: { preorder: '10, 4, 2, 7, 15, 12', inorder: '2, 4, 7, 10, 12, 15' }, why: 'The root 10 splits the inorder into three values on each side, and node 15 has only a left child.' },
    { name: 'Zigzag', raw: { preorder: '-5, 8, 1', inorder: '-5, 1, 8' }, why: 'The root is first in the inorder, so its left side is empty; then the path bends left.' },
    { name: 'Leaning left', raw: { preorder: '9, 6, 3', inorder: '3, 6, 9' }, why: 'Every root sits at the end of its stretch: the slowest case for the scanning version.' },
    { name: 'Single node', raw: { preorder: '-3', inorder: '-3' }, why: 'One value is the whole tree.' },
  ],
};

export const treeFromPostIn: AlgorithmDef<PostIn, Level> = {
  id: 'tree-from-post-in',
  title: 'Build a binary tree from postorder and inorder',
  source: credit(221, 'Construct a BT from Postorder and Inorder', 339, 'construct-a-bt-from-postorder-and-inorder'),
  family: 'tree',
  catalogueIds: ['t0221'],
  optimalName: 'Index map of the inorder',
  approaches: [constructApproach<PostIn>('post', (i) => ({ seq: i.postorder, inorder: i.inorder }))],
  fields: [
    { name: 'inorder', label: 'Inorder', hint: 'The values in inorder, e.g. 2, 4, 7, 10, 12, 15. 1–15 distinct values, -99 to 99.' },
    { name: 'postorder', label: 'Postorder', hint: 'The same values in postorder, e.g. 2, 7, 4, 12, 15, 10.' },
  ],
  limits: '1–15 distinct values, each -99 to 99, and the two lists must come from one tree. (The original allows up to 3000 nodes with values up to 10,000 in size.)',
  parse(raw) {
    const p = parseOrders(raw, 'post');
    return p.ok ? { ok: true, input: { inorder: p.input.inorder, postorder: p.input.seq } } : p;
  },
  generate(rand) {
    const r = randomOrders(rand);
    return { inorder: r.in, postorder: r.post };
  },
  listing: `function solve({ inorder, postorder }) {\n${constructBody('post', 'map')}\n${LEVEL('root')}\n}`,
  syntaxLines: [13, levelBrace(15), 24],
  notes: [...constructNotes('post', 'map'), ...levelNotes(15, 'the rebuilt tree')],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The map is built in one pass, and each of the n calls does O(1) work besides its recursive calls. The map takes O(n) space and the call stack O(h).' },
  run: ({ inorder, postorder }, t) => constructRun('post', 'map', postorder, inorder, t),
  oracle: ({ inorder, postorder }) => levelArray(fromOrders([...postorder].reverse(), inorder)),
  format: treeText,
  teaching: constructTeaching('post'),
  examples: [
    { name: 'Two full levels', raw: { inorder: '2, 4, 7, 10, 12, 15', postorder: '2, 7, 4, 12, 15, 10' }, why: 'The last value, 10, is the root; reading backwards meets the right subtree (15, 12) before the left one.' },
    { name: 'Zigzag', raw: { inorder: '-5, 1, 8', postorder: '1, 8, -5' }, why: 'The root is first in the inorder, so everything else is on its right.' },
    { name: 'Leaning left', raw: { inorder: '8, 14, 20', postorder: '8, 14, 20' }, why: 'Both lists read the same, yet the shape is a left chain: every root sits at the end of its stretch, the slowest case for the scanning version.' },
    { name: 'Single node', raw: { inorder: '-3', postorder: '-3' }, why: 'One value is the whole tree.' },
  ],
};

// ───────────────────────────── 340 Serialise and read back a binary tree ─────────────────────────────

const serialExamples = [
  { name: 'Gaps in the middle', raw: { tree: '12, 5, 30, null, 9, 18' }, why: 'Missing children in the middle of a level must be written, or 9 would land under the wrong parent.' },
  { name: 'Zero and negatives', raw: { tree: '0, -4, null, -8' }, why: 'A zero and minus signs must survive the trip through text unchanged.' },
  { name: 'Leaning right', raw: { tree: '3, null, 6, null, 9' }, why: 'A chain: every level has one real node and one gap.' },
  { name: 'Single node', raw: { tree: '42' }, why: 'One value and its two missing children.' },
  { name: 'Empty tree', raw: { tree: 'null' }, why: 'The whole string is one marker, and reading it back gives an empty tree.' },
];

/** Picture of the tree being read back: the rebuilt world, the nodes waiting, the values read. */
const readPic = (back: TreeWorld, current: number | null, waiting: ReadonlyArray<number>) =>
  cleanViz(back, { current, visited: back.nodes.map((n) => n.id), waiting: [...waiting], output: [back.nodes.map((n) => n.value)] });

const serialBrute: Approach<TreeIn, Level> = {
  key: 'brute',
  name: 'Preorder with markers, by recursion',
  idea: 'Write the tree in preorder with # for every missing child, and read it back with the mirror-image recursion. Also linear, but both halves recurse as deep as the tree is tall, so a long chain risks overflowing the call stack; the level-order version uses no recursion and writes the tree the way it is typed.',
  listing: solveFn(
    'tree',
    BUILD,
    `  const parts = [];
  function write(node) {
    if (node === null) { parts.push('#'); return; }
    parts.push(String(node.val));
    write(node.left);
    write(node.right);
  }
  write(root);
  const data = parts.join(',');
  const items = data.split(',');
  let next = 0;
  function read() {
    const item = items[next++];
    if (item === '#') return null;
    const node = { val: Number(item), left: null, right: null };
    node.left = read();
    node.right = read();
    return node;
  }
  const top = read();`,
    LEVEL('top'),
  ),
  syntaxLines: [BUILD_BRACE, 16, 28, levelBrace(30), 39],
  notes: [
    fnNote('turns the tree into a string and back again, then prints the tree it read back'),
    ...buildNotes(2),
    N(10, 'Starts the list of pieces the string will be made of.', 'Each node and each missing child becomes one piece.', 'Pieces are joined with commas at the end, on line 18.', 'Collecting pieces and joining once is cheaper than growing a string piece by piece.', 'Building any delimited text.'),
    N(11, 'Defines write, which writes one subtree in preorder.', 'Preorder puts each node before its subtrees, so a reader meets every parent before its children.', 'write appends to the shared parts list.', 'Recursion mirrors the reading function exactly, which makes the pair easy to trust.', 'Encoding recursive structures.'),
    N(12, 'Writes # for a missing child and stops.', 'Without a marker the reader could not tell where a subtree ends.', 'The braces keep the push and the return on one line.', 'One character per gap keeps the text short.', 'Null markers in any tree encoding.'),
    N(13, 'Writes the node’s value.', 'The value comes first, before either subtree.', 'String turns the number into text, keeping a minus sign.', 'Plain decimal text is readable and unambiguous with comma separators.', 'The visit step of preorder.'),
    N(14, 'Writes the whole left subtree.', 'The reader will rebuild the left side first, so it must come first.', 'A recursive call; it ends with that subtree’s markers.', 'Left before right, the same order read uses.', 'Descending into the first subtree.'),
    N(15, 'Writes the right subtree.', 'Its pieces follow the left subtree’s pieces exactly.', 'A recursive call on the other child.', 'The same call as line 14.', 'Descending into the second subtree.'),
    N(17, 'Writes the whole tree.', 'After this call parts holds every value and every gap.', 'An empty tree writes a single #.', 'No special case for an empty tree.', 'Starting a recursive encoder.'),
    N(18, 'Joins the pieces into the serialised string.', 'This string is the whole point: it can be saved or sent and later turned back into the tree.', 'join(",") puts one comma between neighbouring pieces.', 'Commas cannot appear inside a number, so they separate pieces safely.', 'Producing the final encoded text.'),
    N(19, 'Splits the string back into pieces.', 'Reading starts from nothing but the string.', 'split(",") undoes join(",").', 'Splitting once is simpler than scanning characters by hand.', 'The first step of any decoder.'),
    N(20, 'next points at the next piece to read.', 'The reader consumes pieces in the same order they were written.', 'next only moves forward; it is not the k of the build lines.', 'A shared counter avoids copying the rest of the list in every call.', 'Consuming a token stream.'),
    N(21, 'Defines read, which rebuilds one subtree from the pieces.', 'Each subtree was written as value, left subtree, right subtree, so it is read back the same way.', 'read returns the subtree’s root, or null for a marker.', 'The mirror image of write.', 'Decoding recursive structures.'),
    N(22, 'Takes the next piece.', 'Every call uses exactly one piece for its own node or marker.', 'next++ reads, then moves next on.', 'Reading by position keeps decoding linear.', 'Consuming one token.'),
    N(23, 'A marker means this child is missing.', 'That is exactly what write recorded for a null child.', 'Returns null without reading further.', 'Checking the marker first keeps Number("#") from producing NaN.', 'The base case of a recursive decoder.'),
    N(24, 'Makes the node from the piece.', 'A non-marker piece is always a value in this format.', 'Number turns the text back into the same number.', 'Building the node before its children lets the calls hang them on it.', 'Turning text back into objects.'),
    N(25, 'Reads the left subtree.', 'It was written right after the node.', 'A recursive call consumes all of its pieces.', 'Left first, as write did.', 'Rebuilding the first subtree.'),
    N(26, 'Reads the right subtree.', 'Its pieces follow the left subtree’s.', 'Another recursive call.', 'The same as line 25 with the other child.', 'Rebuilding the second subtree.'),
    N(27, 'Returns the rebuilt subtree.', 'The caller hangs it on its node.', 'At the top call this is the whole tree.', 'Returning nodes keeps read free of parent pointers.', 'Ending a recursive builder.'),
    N(29, 'Reads the whole tree back.', 'top is the root of the tree rebuilt from the string alone.', 'For the string "#" it is null.', 'If this tree equals the original, the encoding works.', 'Checking a round trip.'),
    ...levelNotes(30, 'the tree read back from the string'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node and each of the n + 1 gaps is written once and read once, and the string holds 2n + 1 pieces. Both recursions add O(h) call stack, which on a chain is O(n) deep.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const parts: string[] = [];
    const frames: number[] = [];
    const written: number[] = [];
    const pic = (current: number | null) => cleanViz(w, { current, visited: written, waiting: [...frames].reverse() });
    t.emit('parts', 10, 'parts starts empty; each node and each gap will add one piece.', pic(null), [['parts', '']]);
    t.emit('define', 11, 'write(node) is defined: it writes one subtree in preorder. The waiting row shows the call stack, innermost first.', pic(null));
    t.emit('call', 17, `Call write on the root, ${w.label(w.root)}.`, pic(w.root));
    const write = (id: number | null) => {
      if (id === null) {
        parts.push('#');
        t.emit('gap', 12, `A missing child: write #. parts: ${parts.join(',')}`, pic(frames[frames.length - 1] ?? null), [['parts', parts.join(',')]]);
        return;
      }
      frames.push(id);
      t.emit('enter', 12, `write(${w.label(id)}): a real node, not a gap.`, pic(id));
      parts.push(S(w.val(id)));
      written.push(id);
      t.emit('value', 13, `Write ${S(w.val(id))}. parts: ${parts.join(',')}`, pic(id), [['parts', parts.join(',')]]);
      t.emit('left', 14, `Write the left subtree of ${w.label(id)}: write(${w.label(w.left(id))}).`, pic(id));
      write(w.left(id));
      t.emit('right', 15, `Write the right subtree of ${w.label(id)}: write(${w.label(w.right(id))}).`, pic(id));
      write(w.right(id));
      frames.pop();
    };
    write(w.root);
    const data = parts.join(',');
    t.emit('data', 18, `The serialised string is "${data}" (${S(data.length)} characters).`, pic(null), [['data', data]]);
    const items = data.split(',');
    const back = new TreeWorld();
    const calls: number[] = [];
    t.emit('split', 19, `Reading back starts from the string alone: ${S(items.length)} piece(s). The picture now shows the tree being rebuilt; the output row lists the values read so far.`, readPic(back, null, []), [['items', items.length]]);
    let next = 0;
    t.emit('k', 20, 'next = 0: the first piece is read first.', readPic(back, null, []), [['next', next]]);
    t.emit('defread', 21, 'read() is defined: it rebuilds one subtree, consuming its pieces.', readPic(back, null, []));
    t.emit('callread', 29, 'Call read() for the whole tree.', readPic(back, null, []));
    const read = (parent: number | null, side: 'left' | 'right' | null): number | null => {
      const at = next;
      const item = items[next++] ?? '#';
      t.emit('item', 22, `Piece ${S(at)} is "${item}"; next moves to ${S(next)}.`, readPic(back, parent, [...calls].reverse()), [['next', next]]);
      t.emit('marker', 23, item === '#' ? 'It is a marker: this child is missing, return null.' : `"${item}" is a value, not a marker.`, readPic(back, parent, [...calls].reverse()));
      if (item === '#') return null;
      back.nodes.push({ id: at, value: Number(item), left: null, right: null });
      if (parent === null || side === null) back.root = at;
      else nodeOf(back, parent)[side] = at;
      calls.push(at);
      t.emit('node', 24, parent === null ? `Make node ${item}: the root of the tree read back.` : `Make node ${item}; it is drawn in place, and becomes ${back.label(parent)}.${side ?? 'left'} when this call returns.`, readPic(back, at, [...calls].reverse()));
      t.emit('readl', 25, `Read the left subtree of node ${item}.`, readPic(back, at, [...calls].reverse()));
      read(at, 'left');
      t.emit('readr', 26, `Read the right subtree of node ${item}.`, readPic(back, at, [...calls].reverse()));
      read(at, 'right');
      calls.pop();
      t.emit('ret', 27, `Node ${item} and both its subtrees are read; return it.`, readPic(back, at, [...calls].reverse()));
      return at;
    };
    const top = read(null, null);
    return traceLevel(t, back, top, 30);
  },
};

export const treeSerialize: AlgorithmDef<TreeIn, Level> = {
  id: 'tree-serialize',
  title: 'Serialise and read back a binary tree',
  source: credit(69, 'Serialize and De-serialize BT', 340, 'serialize-and-de-serialize-bt'),
  family: 'tree',
  catalogueIds: ['t0069'],
  optimalName: 'Level order with # markers',
  approaches: [serialBrute],
  ...treeInput(0, 'The original allows up to 10,000 nodes with values 0 to 10,000 and at least one node; negatives and an empty tree are accepted here too.'),
  listing: solveFn(
    'tree',
    BUILD,
    `  const parts = [];
  const todo = [root];
  while (todo.length > 0) {
    const node = todo.shift();
    if (node === null) {
      parts.push('#');
    } else {
      parts.push(String(node.val));
      todo.push(node.left, node.right);
    }
  }
  const data = parts.join(',');
  const items = data.split(',');
  const top = items[0] === '#' ? null : { val: Number(items[0]), left: null, right: null };
  const wait = top === null ? [] : [top];
  let next = 1;
  while (wait.length > 0) {
    const node = wait.shift();
    for (const side of ['left', 'right']) {
      const item = items[next++];
      if (item === '#') continue;
      node[side] = { val: Number(item), left: null, right: null };
      wait.push(node[side]);
    }
  }`,
    LEVEL('top'),
  ),
  syntaxLines: [BUILD_BRACE, 16, 19, 20, 33, 34, levelBrace(35), 44],
  notes: [
    fnNote('turns the tree into a string level by level and back again, then prints the tree it read back'),
    ...buildNotes(2),
    N(10, 'Starts the list of pieces the string will be made of.', 'Each node and each missing child becomes one piece.', 'Pieces are joined with commas on line 21.', 'Collecting pieces and joining once avoids rebuilding a growing string.', 'Building any delimited text.'),
    N(11, 'The queue of slots to write starts with the root.', 'Level order writes the tree top to bottom, left to right: first in, first out.', 'A null root still goes in, so an empty tree is written as #.', 'Using a queue, not recursion, keeps the depth of the tree from mattering.', 'Breadth-first encoding.'),
    N(12, 'Keeps writing while slots are waiting.', 'Every node and every missing child gets exactly one piece.', 'The loop ends after the last leaf’s two gaps.', 'A plain while loop; the queue decides the order.', 'The main loop of breadth-first search.'),
    N(13, 'Takes the next slot from the front.', 'The front is the earliest slot not yet written.', 'shift removes and returns the first element, a node or null.', 'shift is fine for 15 nodes; a moving index avoids its O(n) cost on big trees.', 'Reading a queue.'),
    N(14, 'Checks whether the slot is a gap.', 'Gaps and nodes are written differently.', 'null means a missing child.', 'Testing for null first keeps .val from being read on null.', 'Branching on a missing node.'),
    N(15, 'Writes # for a gap.', 'The reader must know which slots are empty to attach later values to the right parents.', 'One character per gap.', '# cannot be mistaken for a number.', 'Null markers in any tree encoding.'),
    N(17, 'Writes the node’s value.', 'The value lets the reader rebuild the node.', 'String keeps a minus sign and writes 0 as "0".', 'Plain decimal text is short and easy to check by eye.', 'Encoding a value.'),
    N(18, 'Queues both children, gaps included.', 'Each real node owns two slots on the next level.', 'Left then right, so the order matches the reader.', 'Queueing nulls is what makes the gaps appear in the string.', 'Breadth-first walks that record shape.'),
    N(21, 'Joins the pieces into the serialised string.', 'This string can be saved or sent and later turned back into the same tree.', 'One comma between neighbouring pieces.', 'Commas never appear inside a number, so the pieces separate cleanly.', 'Producing encoded text.'),
    N(22, 'Splits the string back into pieces.', 'From here on, only the string is used: the original nodes are never touched again.', 'split(",") undoes join(",").', 'Splitting once keeps the reading loop simple.', 'The first step of a decoder.'),
    N(23, 'Rebuilds the root from the first piece, or null for #.', 'The first piece written was the root’s slot.', 'Number turns the text back into the value.', 'Handling the root before the loop lets the loop always attach children to an existing node.', 'Starting a breadth-first decoder.'),
    N(24, 'The queue of rebuilt nodes still waiting for their children.', 'Children were written in the same order their parents were, so parents are served first in, first out.', 'An empty tree starts with an empty queue, and the loop is skipped.', 'Only real nodes go in: a gap has no children to read.', 'Breadth-first decoding.'),
    N(25, 'next points at the next piece to read; piece 0 was the root.', 'Every later piece is somebody’s child.', 'next only moves forward, one piece per child slot.', 'A counter instead of a second queue of strings.', 'Consuming a token stream.'),
    N(26, 'Keeps going while some node still needs its children.', 'Each node in the queue owns the next two pieces.', 'The loop ends when the last node’s two child pieces are used.', 'The queue empties exactly when every piece has been read.', 'The main loop of a breadth-first decoder.'),
    N(27, 'Takes the parent whose children come next.', 'Its two child pieces are the next two in the string.', 'shift returns the oldest waiting node.', 'First in, first out matches the order the writer used.', 'Pairing parents with their child slots.'),
    N(28, 'Handles the left slot, then the right slot.', 'The writer queued left before right.', 'side is the property name to set, used on line 31.', 'A two-item loop avoids writing the same three lines twice.', 'Treating both children the same way.'),
    N(29, 'Takes the piece for this child slot.', 'Pieces arrive exactly in slot order.', 'next++ reads the piece, then moves next on.', 'Reading by position keeps the decoder linear.', 'Consuming one token.'),
    N(30, 'A # leaves the child missing.', 'That slot was a gap when the tree was written.', 'continue skips to the next side; the child stays null.', 'Skipping is enough because new nodes start with null children.', 'Handling null markers.'),
    N(31, 'Makes the child node from the piece.', 'A non-marker piece is always a value.', 'Number turns the text back into the value, and the node is attached at once.', 'Attaching immediately means no separate linking pass.', 'Turning text back into objects.'),
    N(32, 'Queues the new child to receive its own children later.', 'Its child pieces come after those of every node already waiting.', 'push adds it at the back.', 'The same first-in, first-out order the writer used.', 'Breadth-first building.'),
    ...levelNotes(35, 'the tree read back from the string'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n nodes and n + 1 gaps is written once and read once; the string holds 2n + 1 pieces and each queue at most about one level of the tree. No recursion, so a deep chain is no problem.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const parts: string[] = [];
    const todo: Array<number | null> = [w.root];
    const written: number[] = [];
    const pic = (current: number | null) => cleanViz(w, { current, visited: written, waiting: todo.filter((id): id is number => id !== null) });
    t.emit('parts', 10, 'parts starts empty; each node and each gap will add one piece.', pic(null), [['parts', '']]);
    t.emit('todo', 11, `The queue starts with ${w.label(w.root)}. The waiting row shows it, front first (gaps are not drawn).`, pic(null), [['todo', todo.length]]);
    for (;;) {
      t.emit('loop', 12, todo.length > 0 ? `${S(todo.length)} slot(s) wait to be written.` : 'The queue is empty: every slot is written.', pic(null), [['todo', todo.length]]);
      if (todo.length === 0) break;
      const id = todo.shift() ?? null;
      t.emit('take', 13, `Take the front slot: ${id === null ? 'a gap' : w.label(id)}.`, pic(id));
      t.emit('test', 14, id === null ? 'It is a gap (null).' : `It is a real node, ${w.label(id)}.`, pic(id));
      if (id === null) {
        parts.push('#');
        t.emit('gap', 15, `Write #. parts: ${parts.join(',')}`, pic(null), [['parts', parts.join(',')]]);
      } else {
        parts.push(S(w.val(id)));
        written.push(id);
        t.emit('value', 17, `Write ${S(w.val(id))}. parts: ${parts.join(',')}`, pic(id), [['parts', parts.join(',')]]);
        todo.push(w.left(id), w.right(id));
        t.emit('kids', 18, `Queue ${w.label(w.left(id))} and ${w.label(w.right(id))}, the two child slots of ${w.label(id)}.`, pic(id), [['todo', todo.length]]);
      }
    }
    const data = parts.join(',');
    t.emit('data', 21, `The serialised string is "${data}" (${S(data.length)} characters).`, pic(null), [['data', data]]);
    const items = data.split(',');
    const back = new TreeWorld();
    t.emit('split', 22, `Reading back starts from the string alone: ${S(items.length)} piece(s). The picture now shows the tree being rebuilt; the output row lists the values read so far.`, readPic(back, null, []), [['items', items.length]]);
    const first = items[0] ?? '#';
    if (first !== '#') {
      back.nodes.push({ id: 0, value: Number(first), left: null, right: null });
      back.root = 0;
    }
    t.emit('top', 23, first === '#' ? 'Piece 0 is #: the tree read back is empty.' : `Piece 0 is "${first}": make the root node ${first}.`, readPic(back, back.root, []));
    const wait: number[] = back.root === null ? [] : [back.root];
    t.emit('wait', 24, wait.length === 0 ? 'No root, so no node waits for children.' : 'The root waits for its two child pieces. The waiting row shows this queue.', readPic(back, null, wait), [['wait', wait.length]]);
    let next = 1;
    t.emit('k', 25, 'next = 1: the next piece belongs to the root’s left slot.', readPic(back, null, wait), [['next', next]]);
    for (;;) {
      t.emit('loop2', 26, wait.length > 0 ? `${S(wait.length)} node(s) still wait for their children.` : 'No node waits any more: every piece has been read.', readPic(back, null, wait), [['wait', wait.length]]);
      if (wait.length === 0) break;
      const p = wait.shift() ?? 0;
      t.emit('parent', 27, `Take ${back.label(p)}: its children are the next two pieces.`, readPic(back, p, wait));
      for (const side of ['left', 'right'] as const) {
        t.emit('side', 28, `Now the ${side} slot of ${back.label(p)}.`, readPic(back, p, wait), [['side', side]]);
        const at = next;
        const item = items[next++] ?? '#';
        t.emit('item', 29, `Piece ${S(at)} is "${item}"; next moves to ${S(next)}.`, readPic(back, p, wait), [['next', next]]);
        t.emit('marker', 30, item === '#' ? `A marker: ${back.label(p)}.${side} stays null; skip to the next slot.` : `"${item}" is a value, not a marker.`, readPic(back, p, wait));
        if (item === '#') continue;
        back.nodes.push({ id: at, value: Number(item), left: null, right: null });
        nodeOf(back, p)[side] = at;
        t.emit('child', 31, `${back.label(p)}.${side} = node ${item}.`, readPic(back, at, wait));
        wait.push(at);
        t.emit('queue', 32, `node ${item} joins the back of the queue to receive its own children.`, readPic(back, at, wait), [['wait', wait.length]]);
      }
    }
    return traceLevel(t, back, back.root, 35);
  },
  oracle: ({ tree }) => [...tree],
  format: treeText,
  teaching: {
    statement: 'Design a pair of functions: one turns a binary tree into a string, the other turns that string back into the same tree. Here both run in one program, which prints the tree it read back; it must match the tree you typed. Odyssey’s format: the slots in level order, separated by commas, with # for each missing child.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 12, 5, 30, null, 9. Write null alone for an empty tree.',
    outputFormat: 'The tree read back from the string, written level by level (it should equal the input). The string itself, for example "7,2,#,#,#" for a root 7 with a left child 2, is shown in the steps.',
    intuition: 'A list of values alone loses the shape. Writing a marker for every missing child restores it: in level order, each real node is followed in the stream by exactly two child slots, so a reader with a queue can hand every piece to the right parent.',
    bruteForce: 'Preorder with # markers: write(node) = value, write(left), write(right); read() mirrors it. Linear, but both halves recurse as deep as the tree, which can overflow the call stack on a long chain.',
    optimal: 'Level order with # markers, using a queue to write and a queue of rebuilt nodes to read. O(n) time and space, no recursion.',
    edgeCases: ['An empty tree is the string "#" and reads back as empty.', 'A single node is "v,#,#".', 'Zero and negative values must come back unchanged, so use Number, not a parser that drops signs.', 'Gaps in the middle of a level must be written, or later values attach to the wrong parent.'],
    mistakes: ['Writing only the values, without markers, which cannot be read back uniquely.', 'Reading a marker with Number("#"), which gives NaN instead of a missing child.', 'Queueing gaps while reading, which shifts every later piece to the wrong parent.'],
    hints: ['What extra information does the shape need, beyond the values?', 'In level order, how many pieces belong to each real node?', 'When reading, which parent should the next piece go to?'],
    interview: 'State your format first and why it is unambiguous. Mention that trailing # markers can be trimmed for a shorter string (as the level-by-level input does), and compare the preorder and level-order versions on recursion depth.',
  },
  examples: serialExamples,
};

// ───────────────────────────── 341 / 342 Morris traversals ─────────────────────────────

type MOrder = 'in' | 'pre';
const MNAME: Record<MOrder, string> = { in: 'inorder', pre: 'preorder' };
const MRULE: Record<MOrder, string> = { in: 'left subtree, then node, then right subtree', pre: 'node, then left subtree, then right subtree' };

const morrisExamples = [
  { name: 'Mixed shape', raw: { tree: '20, 8, 30, 4, 12, null, 35, null, null, 10' }, why: 'Node 20’s predecessor, 12, is two right-steps down its left subtree, so threads are made, followed and removed at several depths.' },
  { name: 'Leaning left', raw: { tree: '-1, -6, null, -9' }, why: 'Every node has a left child, so every node gets a thread back to it before anything is recorded.' },
  { name: 'Leaning right', raw: { tree: '5, null, 7, null, 2' }, why: 'No node has a left child: no thread is ever made and the walk just moves right.' },
  { name: 'Single node', raw: { tree: '0' }, why: 'One value, the zero, and no children.' },
  { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes at all: the answer is an empty list.' },
];

function morrisRecursive(order: MOrder): Approach<TreeIn, number[]> {
  const name = MNAME[order];
  const body = order === 'pre' ? ['    out.push(node.val);', '    visit(node.left);', '    visit(node.right);'] : ['    visit(node.left);', '    out.push(node.val);', '    visit(node.right);'];
  const at = (line: string) => 13 + body.indexOf(line);
  const push = at('    out.push(node.val);');
  const left = at('    visit(node.left);');
  const right = at('    visit(node.right);');
  return {
    key: 'brute',
    name: 'Recursion',
    idea: `Write ${name} straight from its rule, ${MRULE[order]}, with a function that calls itself. Linear time, but the call stack holds every unfinished node on the current path: O(h) extra space, n on a chain.`,
    listing: solveFn('tree', BUILD, '  const out = [];', '  function visit(node) {', '    if (node === null) return;', ...body, '  }', '  visit(root);', '  return out;'),
    syntaxLines: [BUILD_BRACE, 16, 19],
    notes: [
      fnNote(`lists the tree’s values in ${name} by recursion`),
      ...buildNotes(2),
      N(10, 'Starts the answer list, empty.', `Values are appended in exactly the order ${name} reaches them.`, 'One shared array that every call appends to.', 'Returning and concatenating lists from each call would copy values again and again.', 'Collecting the output of a recursive walk.'),
      N(11, 'Defines visit, which lists one subtree.', `${name} of a tree is built from ${name} of its two subtrees.`, 'visit sees the enclosing out list.', 'The recursive form is the shortest correct one and the baseline Morris improves on.', 'Any problem that splits a tree into root and subtrees.'),
      N(12, 'Stops at a missing child.', 'An empty subtree has nothing to list.', 'Returns at once; this ends each branch of the recursion.', 'One base case covers every leaf’s two missing children.', 'The base case of a recursive traversal.'),
      N(push, 'Records this node’s value.', `This is where ${name} places the node: ${MRULE[order]}.`, 'push appends to out.', 'Moving this line is the only difference between the orders.', 'The visit step of a depth-first walk.'),
      N(left, 'Lists the left subtree.', 'Both orders handle the left subtree before the right one.', 'The call returns after every node under node.left is listed.', 'The call stack remembers where to come back to: that is the O(h) space Morris removes.', 'Descending into the first subtree.'),
      N(right, 'Lists the right subtree.', 'The right subtree is the last part of this node’s turn.', 'The call returns after every node under node.right is listed.', 'The same call as for the left side, with the other child.', 'Descending into the second subtree.'),
      N(17, 'Starts the walk at the root.', 'The whole tree is the subtree under the root.', 'An empty tree passes null and visit returns at once.', 'No special case needed, thanks to the base case.', 'Kicking off a recursive helper.'),
      N(18, 'Returns the collected values.', `Every call has returned, so every node is recorded in ${name}.`, 'An empty tree gives [].', 'Returning the shared array avoids building a new one.', 'Ending a recursive traversal.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited once and each missing child costs one quick call. The call stack holds one frame per level of the current path, up to the height h (n for a chain).' },
    run({ tree }, t) {
      const w = traceBuild(t, tree);
      const out: number[] = [];
      const frames: number[] = [];
      const done: number[] = [];
      const pic = (current: number | null) => w.viz({ current, visited: done, waiting: [...frames].reverse(), output: [out] });
      t.emit('init', 10, `out starts empty; values will be added in ${name}.`, pic(null), [['out', '[]']]);
      t.emit('define', 11, `visit(node) is defined: it lists one subtree in ${name}. The waiting row shows the call stack, innermost first.`, pic(null));
      t.emit('call', 17, `Call visit on the root, ${w.label(w.root)}.`, pic(w.root));
      const visit = (id: number | null) => {
        if (id === null) {
          t.emit('base', 12, 'visit(null): an empty subtree has nothing to list, so this call returns.', pic(frames[frames.length - 1] ?? null));
          return;
        }
        frames.push(id);
        t.emit('enter', 12, `visit(${w.label(id)}): a real node, so its subtree gets listed.`, pic(id));
        for (const line of [13, 14, 15]) {
          if (line === push) {
            out.push(w.val(id));
            done.push(id);
            t.emit('record', line, `Record ${S(w.val(id))}; out is now [${out.join(', ')}].`, pic(id), [['out', `[${out.join(', ')}]`]]);
          } else {
            const child = line === left ? w.left(id) : w.right(id);
            t.emit('recurse', line, `From ${w.label(id)}, list the ${line === left ? 'left' : 'right'} subtree: visit(${w.label(child)}).`, pic(id));
            visit(child);
          }
        }
        frames.pop();
      };
      visit(w.root);
      t.emit('return', 18, out.length === 0 ? 'Return [] because the tree has no nodes.' : `Return [${out.join(', ')}], the ${name} of the tree.`, pic(null), [['answer', `[${out.join(', ')}]`]]);
      return out;
    },
  };
}

function morrisListing(order: MOrder): string {
  const thread = order === 'pre' ? ['        pred.right = cur;', '        out.push(cur.val);', '        cur = cur.left;'] : ['        pred.right = cur;', '        cur = cur.left;'];
  const unthread = order === 'pre' ? ['        pred.right = null;', '        cur = cur.right;'] : ['        pred.right = null;', '        out.push(cur.val);', '        cur = cur.right;'];
  return solveFn(
    'tree',
    BUILD,
    [
      '  const out = [];',
      '  let cur = root;',
      '  while (cur !== null) {',
      '    if (cur.left === null) {',
      '      out.push(cur.val);',
      '      cur = cur.right;',
      '    } else {',
      '      let pred = cur.left;',
      '      while (pred.right !== null && pred.right !== cur) pred = pred.right;',
      '      if (pred.right === null) {',
      ...thread,
      '      } else {',
      ...unthread,
      '      }',
      '    }',
      '  }',
      '  return out;',
    ].join('\n'),
  );
}

function morrisNotes(order: MOrder): LineNote[] {
  const name = MNAME[order];
  const pre = order === 'pre';
  const L = pre ? { thread: 20, push1: 21, down: 22, unthread: 24, push2: 0, up: 25 } : { thread: 20, push1: 0, down: 21, unthread: 23, push2: 24, up: 25 };
  const notes: LineNote[] = [
    fnNote(`lists the tree’s values in ${name} with O(1) extra space (Morris traversal)`),
    ...buildNotes(2),
    N(10, 'Starts the answer list, empty.', `Values are appended in ${name} as the walk reaches them.`, 'The answer itself is not counted as extra space.', 'The same list every traversal fills.', 'Collecting the output of a traversal.'),
    N(11, 'cur is where the walk stands; it starts at the root.', 'Morris needs no stack: the way back up is stored in the tree itself, as temporary threads.', 'cur moves down left links, along right links, and back up along threads.', 'One pointer plus the threads replaces the whole call stack.', 'Constant-space tree walks.'),
    N(12, 'Keeps walking until cur falls off the end.', 'The last node in inorder has no right link and no thread, so cur becomes null only when everything is done.', 'An empty tree fails at once.', 'No stack to test: cur alone says whether work remains.', 'The main loop of Morris traversal.'),
    N(13, 'Checks whether cur has a left subtree.', 'With nothing on the left, the node can be handled now and the walk moves right.', 'Two cases: no left child (simple), or a left subtree to deal with first.', 'Handling the simple case first keeps the thread logic in one branch.', 'Deciding whether a node must wait for its left side.'),
    N(14, 'Records cur: it has no left subtree.', pre ? 'In preorder a node comes first anyway.' : 'In inorder the node comes after its (empty) left subtree, so right now.', 'push appends to out.', 'Both orders agree here; they differ only for nodes with a left child.', 'The visit step for a node without a left child.'),
    N(15, 'Moves right: to the right child, or back up along a thread.', 'After a node, the walk continues with its right subtree, or returns to the node a thread points at.', 'If cur.right is a thread, this is the step that climbs back up.', 'Following a thread looks like any right move; line 18 tells the two apart later.', 'Advancing in a threaded tree.'),
    N(17, 'pred starts at cur’s left child, to find cur’s inorder predecessor.', 'The predecessor (rightmost node of the left subtree) is the last node visited before coming back to cur.', 'pred will slide down right links from here.', 'Its right link is always empty or a thread, so it is free to borrow.', 'Finding the inorder predecessor.'),
    N(18, 'Slides pred right until the right link is empty or already points back at cur.', 'An empty link means the left side is not started yet; a link to cur means it is finished.', 'Stops on the rightmost node of the left subtree.', 'Checking for cur is what lets the walk tell a thread from a real right child.', 'Detecting a thread in Morris traversal.'),
    N(19, 'Asks whether this is the first visit to cur.', 'An empty pred.right means the left subtree has not been walked yet.', 'The else branch is the second visit, coming back up the thread.', 'The same test, read two ways, replaces a visited flag.', 'Telling the first and second visits apart.'),
    N(L.thread, 'Makes a thread from pred back to cur.', 'When the walk finishes the left subtree at pred, the thread leads it straight back to cur.', 'pred.right was null, so nothing is lost; the thread is removed later.', 'Borrowing an empty pointer is what saves the stack.', 'Threaded binary trees.'),
  ];
  if (pre) notes.push(N(L.push1, 'Records cur on its first visit.', 'In preorder a node comes before its left subtree, so record it before going down.', 'push appends to out.', 'This is the one line that moves compared with Morris inorder.', 'The visit step of Morris preorder.'));
  notes.push(
    N(L.down, 'Goes down into the left subtree.', 'The left subtree must be walked before cur’s right side.', 'cur becomes its left child; the thread will bring the walk back.', 'No stack push: the thread does that job.', 'Descending in a Morris walk.'),
    N(L.unthread, 'Removes the thread: the walk has come back to cur.', 'The left subtree is finished, and the tree must be left exactly as it was found.', 'pred.right goes back to null.', 'Removing threads on the way keeps the tree intact without a separate repair pass.', 'Cleaning up a temporary link.'),
  );
  if (!pre) notes.push(N(L.push2, 'Records cur on its second visit.', 'In inorder a node comes right after its left subtree, which has just been finished.', 'push appends to out.', 'This is the one line that moves compared with Morris preorder.', 'The visit step of Morris inorder.'));
  notes.push(
    N(L.up, 'Moves on to cur’s right subtree.', 'cur and its left side are done; the right side is next.', 'cur.right is a real child or another thread leading further up.', 'The same right move as line 15.', 'Continuing a Morris walk.'),
    N(29, `Returns the values in ${name}.`, 'cur fell off the last node, so every node is recorded and every thread is removed.', 'An empty tree gives [].', 'The tree is back to its original shape.', 'Ending a traversal.'),
  );
  return notes;
}

function morrisRun(order: MOrder, tree: Level, t: Tracer): number[] {
  const pre = order === 'pre';
  const w = traceBuild(t, tree);
  const out: number[] = [];
  const done: number[] = [];
  const threads = new Map<number, number>();
  let cur: number | null = w.root;
  const rightOf = (id: number) => w.right(id) ?? threads.get(id) ?? null;
  const tl = () => [...threads].map(([a, b]) => `${S(w.val(a))}→${S(w.val(b))}`).join(', ') || 'none';
  const pic = () => w.viz({ current: cur, visited: done, waiting: [...threads.keys()], output: [out] });
  const record = (line: number, why: string) => {
    if (cur === null) return;
    out.push(w.val(cur));
    done.push(cur);
    t.emit('record', line, `Record ${S(w.val(cur))} (${why}); out is [${out.join(', ')}].`, pic(), [['out', `[${out.join(', ')}]`]]);
  };
  t.emit('init', 10, `out starts empty. Threads are drawn as text: the waiting row lists the nodes whose right link is a temporary thread.`, pic(), [['out', '[]']]);
  t.emit('start', 11, `cur starts at the root, ${w.label(cur)}.`, pic(), [['cur', cur === null ? null : w.val(cur)]]);
  for (;;) {
    t.emit('loop', 12, cur === null ? 'cur is null: the walk is complete.' : `cur is ${w.label(cur)}; threads: ${tl()}.`, pic(), [['threads', tl()]]);
    if (cur === null) break;
    const c: number = cur;
    const left = w.left(c);
    t.emit('test', 13, left === null ? `${w.label(c)} has no left child.` : `${w.label(c)} has a left child, ${w.label(left)}.`, pic());
    if (left === null) {
      record(14, 'it has no left subtree');
      const viaThread = threads.has(c);
      cur = rightOf(c);
      t.emit('right', 15, viaThread ? `Follow the thread from ${w.label(c)} back up to ${w.label(cur)}.` : `Move right from ${w.label(c)} to ${w.label(cur)}.`, pic(), [['cur', cur === null ? null : w.val(cur)]]);
      continue;
    }
    let pred: number = left;
    t.emit('pred', 17, `pred starts at ${w.label(pred)} to find the predecessor of ${w.label(c)}.`, pic(), [['pred', w.val(pred)]]);
    for (;;) {
      const r = rightOf(pred);
      const slide = r !== null && r !== c;
      t.emit('slide', 18, slide ? `${w.label(pred)}.right is ${w.label(r)}: slide on.` : r === null ? `${w.label(pred)}.right is empty: ${w.label(pred)} is the predecessor, not yet threaded.` : `${w.label(pred)}.right is a thread back to ${w.label(c)}: the left subtree is finished.`, pic(), [['pred', w.val(pred)]]);
      if (!slide || r === null) break;
      pred = r;
    }
    const first = !threads.has(pred);
    t.emit('first', 19, first ? `First visit to ${w.label(c)}: make the thread and go left.` : `Second visit to ${w.label(c)}: remove the thread and go right.`, pic());
    if (first) {
      threads.set(pred, c);
      t.emit('thread', 20, `Thread ${w.label(pred)}.right → ${w.label(c)}. Threads: ${tl()}.`, pic(), [['threads', tl()]]);
      if (pre) record(21, 'preorder records a node on its first visit');
      cur = left;
      t.emit('down', pre ? 22 : 21, `Go down to the left child, ${w.label(cur)}.`, pic(), [['cur', w.val(cur)]]);
    } else {
      threads.delete(pred);
      t.emit('unthread', pre ? 24 : 23, `Remove the thread ${w.label(pred)} → ${w.label(c)}; the tree is as it was there. Threads: ${tl()}.`, pic(), [['threads', tl()]]);
      if (!pre) record(24, 'inorder records a node once its left subtree is done');
      cur = rightOf(c);
      t.emit('up', 25, `Move on from ${w.label(c)} to ${threads.has(c) ? 'the thread target ' : ''}${w.label(cur)}.`, pic(), [['cur', cur === null ? null : w.val(cur)]]);
    }
  }
  t.emit('return', 29, out.length === 0 ? 'Return [] because the tree has no nodes.' : `Return [${out.join(', ')}]; no threads are left.`, pic(), [['answer', `[${out.join(', ')}]`]]);
  return out;
}

function morrisDef(order: MOrder): Omit<AlgorithmDef<TreeIn, number[]>, 'id' | 'title' | 'source' | 'catalogueIds' | 'teaching'> {
  return {
    family: 'tree',
    optimalName: 'Morris threading',
    approaches: [morrisRecursive(order)],
    ...treeInput(0, 'The original allows up to 100 nodes, values -100 to 100, and at least one node; an empty tree is accepted here too.'),
    listing: morrisListing(order),
    syntaxLines: [BUILD_BRACE, 16, order === 'pre' ? 23 : 22, 26, 27, 28, 30],
    notes: morrisNotes(order),
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each edge is walked at most a few times: the predecessor searches of line 18 cover every left subtree’s right spine twice (once to make the thread, once to remove it), which adds up to O(n). Only cur and pred are stored; the threads reuse empty pointers.' },
    run: ({ tree }, t) => morrisRun(order, tree, t),
    oracle: ({ tree }) => orderOf(rootOf(tree), order),
    format: (o) => `[${o.join(', ')}]`,
    examples: morrisExamples,
  };
}

export const treeMorrisInorder: AlgorithmDef<TreeIn, number[]> = {
  id: 'tree-morris-inorder',
  title: 'Morris inorder traversal',
  source: credit(171, 'Morris Inorder Traversal', 341, 'morris-inorder-traversal-'),
  catalogueIds: ['t0171'],
  ...morrisDef('in'),
  teaching: {
    statement: 'List a binary tree’s values in inorder (left subtree, node, right subtree) using only a constant amount of extra memory: no stack and no recursion. The tree may be changed during the walk but must be restored by the end.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 20, 8, 30, 4, 12. Write null alone for an empty tree.',
    outputFormat: 'The values in inorder, as one list. An empty tree gives [].',
    intuition: 'A stack is needed only to get back from a left subtree to its parent. The last node inorder visits in that subtree, the predecessor, always has an empty right link: point it at the parent (a thread), walk the subtree, follow the thread back, and remove it.',
    bruteForce: 'Recursion (or an explicit stack): visit(left), record, visit(right). O(n) time but O(h) extra space for the stack.',
    optimal: 'Morris: if cur has no left child, record it and go right. Otherwise find its predecessor; if the predecessor has no thread, make one and go left; if it already threads to cur, remove it, record cur and go right. O(n) time, O(1) space.',
    edgeCases: ['An empty tree gives [].', 'A right-leaning chain never makes a thread.', 'A left-leaning chain threads every node before recording anything.', 'The tree must have no threads left at the end.'],
    mistakes: ['Stopping the predecessor search only at null, so it follows the thread back to cur and loops for ever.', 'Forgetting to remove the thread, leaving the tree changed (or cycling).', 'Recording cur on the first visit, which gives preorder instead of inorder.'],
    hints: ['After finishing a left subtree, which node does inorder visit last there?', 'What is that node’s right pointer, and can you borrow it?', 'When you reach a predecessor whose right already points at cur, what does that tell you?'],
    interview: 'Explain why the stack is only needed for the climb back up, then show the thread trick. Argue the O(n) time from the predecessor walks covering each edge a constant number of times, and stress that the tree is restored.',
  },
};

export const treeMorrisPreorder: AlgorithmDef<TreeIn, number[]> = {
  id: 'tree-morris-preorder',
  title: 'Morris preorder traversal',
  source: credit(130, 'Morris Preorder Traversal', 342, 'morris-preorder-traversal-'),
  catalogueIds: ['t0130'],
  ...morrisDef('pre'),
  teaching: {
    statement: 'List a binary tree’s values in preorder (node, left subtree, right subtree) using only a constant amount of extra memory: no stack and no recursion. The tree may be changed during the walk but must be restored by the end.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 20, 8, 30, 4, 12. Write null alone for an empty tree.',
    outputFormat: 'The values in preorder, as one list. An empty tree gives [].',
    intuition: 'Use the same threads as Morris inorder to climb back up without a stack. The only change: a node is recorded the first time the walk reaches it (when the thread is made), not when it comes back.',
    bruteForce: 'Recursion (or an explicit stack): record, visit(left), visit(right). O(n) time but O(h) extra space.',
    optimal: 'Morris walk: no left child → record and go right. Otherwise find the predecessor; first visit → make the thread, record cur, go left; second visit → remove the thread and go right. O(n) time, O(1) space.',
    edgeCases: ['An empty tree gives [].', 'A right-leaning chain never makes a thread and is recorded top to bottom.', 'A left-leaning chain records each node as its thread is made.', 'The tree must have no threads left at the end.'],
    mistakes: ['Recording cur again on the second visit, which lists nodes with a left child twice.', 'Recording on the second visit only, which gives inorder.', 'Forgetting to remove the thread, so the tree is left changed.'],
    hints: ['In preorder, when should a node with a left child be recorded?', 'Which pointer can lead you back from the end of a left subtree?', 'Compare with Morris inorder: which single line moves?'],
    interview: 'Present it as Morris inorder with the record moved to the first visit. Mention the O(1) space, the O(n) time argument, and that the tree is restored.',
  },
};
