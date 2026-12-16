import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, Viz } from '../../types.js';
import {
  BUILD,
  BUILD_BRACE,
  N,
  TREE_HINT,
  type TreeIn,
  type TreeNode,
  type TreeWorld,
  buildNotes,
  credit,
  fmtList,
  fnNote,
  parseTree,
  randomTree,
  rootOf,
  solveFn,
  traceBuild,
} from './kit.js';

/**
 * The Odyssey Sheet's binary-tree views and orders (positions 324–329): zigzag level order,
 * boundary traversal, vertical order, top view, bottom view and right view. Every listing builds
 * its tree with the kit's BUILD lines 2–9, so the work starts on line 10.
 */

const S = String;
type Levels = number[][];
type Flat = number[];

/** The tree field, with a limits line that says what the original allows. */
function treeInput(original: string) {
  return {
    fields: [{ name: 'tree', label: 'Tree, level by level', hint: TREE_HINT }],
    limits: `0–15 nodes, each from -99 to 99. (${original} An empty tree is accepted here too and gives [].)`,
    parse(raw: Readonly<Record<string, string>>) {
      const tree = parseTree(raw);
      return tree.ok ? { ok: true as const, input: { tree: tree.input } } : tree;
    },
    generate: (rand: () => number) => ({ tree: randomTree(rand, 0, 15) }),
  };
}

/** A list of lists printed: `[[4], [7, 5]]`. */
const fmtLevels = (o: ReadonlyArray<ReadonlyArray<number>>): string => `[${o.map((l) => fmtList(l)).join(', ')}]`;

/** The values of some node ids, for step text and variables. */
const valsOf = (w: TreeWorld, ids: ReadonlyArray<number>): number[] => ids.map((id) => w.val(id));

/** A node's value, or null for no node. */
const valOr = (w: TreeWorld, id: number | null): number | null => (id === null ? null : w.val(id));

/** Ids on a stack, top first (the picture's waiting row). */
const topFirst = (stack: ReadonlyArray<number>): number[] => [...stack].reverse();

// ───────────────────────────── 324 Zigzag level order ─────────────────────────────

const zigzagBrute: Approach<TreeIn, Levels> = {
  key: 'brute',
  name: 'Level order, then reverse every other level',
  idea: 'Do an ordinary level-order walk that lists every level left to right, then go back over the finished answer and reverse levels 1, 3, 5, … in place. Still O(n), but it writes each odd level twice and needs a second pass over the answer.',
  listing: solveFn(
    'tree',
    BUILD,
    `  const levels = [];
  if (root === null) return levels;
  const queue = [root];
  while (queue.length > 0) {
    const size = queue.length;
    const level = [];
    for (let k = 0; k < size; k++) {
      const node = queue.shift();
      level.push(node.val);
      if (node.left !== null) queue.push(node.left);
      if (node.right !== null) queue.push(node.right);
    }
    levels.push(level);
  }
  for (let d = 1; d < levels.length; d += 2) {
    levels[d].reverse();
  }
  return levels;`,
  ),
  syntaxLines: [BUILD_BRACE, 21, 23, 26, 28],
  notes: [
    fnNote('lists the tree level by level, the direction switching on every level'),
    ...buildNotes(2),
    N(10, 'Starts the list of levels, empty.', 'The answer is one inner list per depth, top level first.', 'Each finished level is appended as its own array.', 'Building plain levels first and fixing the direction later keeps the walk itself ordinary.', 'Any answer grouped by distance from the root.'),
    N(11, 'Returns [] at once for an empty tree.', 'With no root there is nothing to put in the queue and no level to list.', 'The early return hands back the empty levels list.', 'Checking here keeps a null out of the queue below.', 'The guard at the top of every breadth-first walk.'),
    N(12, 'Starts the queue with the root alone.', 'Level 0 is just the root, so the queue holds exactly level 0.', 'Nodes join at the back with push and leave from the front with shift.', 'A queue hands nodes out in the order they were found, which is level order.', 'Every breadth-first search starts from one node in a queue.'),
    N(13, 'Keeps going while some level still waits in the queue.', 'An empty queue means every node has been listed.', 'The loop body handles one whole level per pass.', 'Testing the queue length is the natural stop for breadth-first search.', 'The main loop of a level-by-level walk.'),
    N(14, 'Counts the nodes of the current level.', 'At the start of a pass the queue holds this level and nothing else.', 'Saving the length before the loop fixes how many nodes belong to the level.', 'Reading the length later would include children already queued for the next level.', 'Splitting a breadth-first walk into levels.'),
    N(15, 'Starts an empty list for this level.', 'This level’s values are gathered here, always left to right in this version.', 'A fresh array per pass, so earlier levels stay untouched.', 'Collecting left to right now and reversing later is the whole idea of this approach.', 'Grouping output per level.'),
    N(16, 'Takes exactly size nodes, the whole current level.', 'Children pushed during this loop belong to the next level and must wait.', 'k counts from 0 to size − 1.', 'A counted loop is the simplest way to stop at the level’s edge.', 'Processing one level of a queue.'),
    N(17, 'Takes the next node from the front of the queue.', 'Front-first order gives each level from left to right.', 'shift removes and returns the first element.', 'shift is fine for small trees; a head index would avoid moving the array.', 'Dequeuing in breadth-first search.'),
    N(18, 'Adds the node’s value to the level.', 'Every level is first written left to right; the direction is fixed afterwards.', 'push appends at the end of the level.', 'Appending is the plain level-order step, with no direction logic yet.', 'Recording a visited node.'),
    N(19, 'Queues the left child, if there is one.', 'It belongs to the next level, left of its sibling.', 'A null child is skipped so the queue holds only real nodes.', 'Left before right keeps the next level in left-to-right order.', 'Expanding a node in breadth-first search.'),
    N(20, 'Queues the right child, if there is one.', 'It is the next node of the next level, after the left child.', 'Same test as the left child.', 'Right after left keeps the order of the next level.', 'Expanding the second child.'),
    N(22, 'Adds the finished level to the answer.', 'All size nodes of this level have been listed.', 'The level array is appended as one element.', 'One push per level, after its loop.', 'Closing a group in a level-by-level walk.'),
    N(24, 'Visits the odd levels: 1, 3, 5 and so on.', 'Zigzag reads level 0 left to right, level 1 right to left, and keeps alternating.', 'd starts at 1 and jumps by 2, so even levels are never touched.', 'A second pass is simple and clearly correct, at the cost of touching those values again.', 'Fixing up every other group after the fact.'),
    N(25, 'Reverses that level in place.', 'An odd level was collected left to right but must read right to left.', 'reverse swaps the ends inward and changes the array itself.', 'In-place reverse needs no extra array.', 'Flipping the order of one list.'),
    N(27, 'Returns the levels in zigzag order.', 'Every level is listed and every odd level is flipped.', 'An empty tree already returned [] on line 11.', 'The same answer shape as plain level order.', 'The end of a level-by-level listing.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is queued, dequeued and written once; reversing the odd levels touches each of their values once more. The queue holds up to one level (about n/2 nodes) and the answer holds all n values.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const levels: number[][] = [];
    const visited: number[] = [];
    const queue: number[] = [];
    let level: number[] = [];
    const pic = (current: number | null): Viz => w.viz({ current, visited, waiting: queue, output: [...levels, ...(level.length > 0 ? [level] : [])] });
    t.emit('init', 10, 'levels starts empty; each finished level will be added to it.', pic(null), [['levels', []]]);
    t.emit('empty', 11, w.root === null ? 'root is null: the tree is empty, so return [].' : `root is ${w.label(w.root)}: there is at least one level.`, pic(w.root));
    if (w.root === null) return levels;
    queue.push(w.root);
    t.emit('queue', 12, `The queue starts with the root, ${w.label(w.root)}. The waiting row shows it, front first.`, pic(null), [['queue', valsOf(w, queue)]]);
    for (;;) {
      const go = queue.length > 0;
      t.emit('check', 13, go ? `The queue holds ${S(queue.length)} node(s): list the next level.` : 'The queue is empty: every level has been listed.', pic(null), [['queue', valsOf(w, queue)]]);
      if (!go) break;
      const size = queue.length;
      t.emit('size', 14, `size = ${S(size)}: exactly this level’s nodes are in the queue right now.`, pic(null), [['size', size]]);
      level = [];
      t.emit('level', 15, `Start level ${S(levels.length)}, empty for now.`, pic(null), [['level', []]]);
      for (let k = 0; ; k++) {
        t.emit('loop', 16, k < size ? `k = ${S(k)}: take node ${S(k + 1)} of ${S(size)} on this level.` : `k = ${S(k)} reaches size ${S(size)}: level ${S(levels.length)} is collected.`, pic(null), [['k', k]]);
        if (k >= size) break;
        const node = queue.shift() as number;
        visited.push(node);
        t.emit('take', 17, `Take ${w.label(node)} from the front of the queue.`, pic(node), [['node', w.val(node)]]);
        level.push(w.val(node));
        t.emit('record', 18, `Add ${S(w.val(node))}; this level reads [${level.join(', ')}] so far.`, pic(node), [['level', [...level]]]);
        const l = w.left(node);
        if (l !== null) queue.push(l);
        t.emit('left', 19, l === null ? `${w.label(node)} has no left child: nothing to queue.` : `Queue the left child, ${w.label(l)}, for the next level.`, pic(node), [['queue', valsOf(w, queue)]]);
        const r = w.right(node);
        if (r !== null) queue.push(r);
        t.emit('right', 20, r === null ? `${w.label(node)} has no right child: nothing to queue.` : `Queue the right child, ${w.label(r)}, for the next level.`, pic(node), [['queue', valsOf(w, queue)]]);
      }
      levels.push(level);
      level = [];
      t.emit('push', 22, `Level ${S(levels.length - 1)} is done, left to right: ${fmtList(levels[levels.length - 1] ?? [])}.`, pic(null), [['levels', levels.length]]);
    }
    for (let d = 1; ; d += 2) {
      t.emit('odd', 24, d < levels.length ? `d = ${S(d)}: level ${S(d)} must read right to left.` : `d = ${S(d)} is past the last level: every odd level is flipped.`, pic(null), [['d', d]]);
      if (d >= levels.length) break;
      const lv = levels[d] ?? [];
      lv.reverse();
      t.emit('reverse', 25, `Reverse level ${S(d)}: it now reads ${fmtList(lv)}.`, pic(null), [['level', [...lv]]]);
    }
    t.emit('return', 27, `Return ${S(levels.length)} level(s) in zigzag order.`, pic(null), [['answer', levels]]);
    return levels;
  },
};

export const treeZigzag: AlgorithmDef<TreeIn, Levels> = {
  id: 'tree-zigzag',
  title: 'Zigzag (spiral) level order',
  source: credit(204, 'Zig Zag or Spiral Traversal', 324, 'zig-zag-or-spiral-traversal'),
  family: 'tree',
  catalogueIds: ['t0204'],
  optimalName: 'Level order, filling each level from the right end',
  approaches: [zigzagBrute],
  ...treeInput('The original allows up to 10^4 nodes from -1000 to 1000 and guarantees at least one.'),
  listing: solveFn(
    'tree',
    BUILD,
    `  const levels = [];
  if (root === null) return levels;
  const queue = [root];
  let leftToRight = true;
  while (queue.length > 0) {
    const size = queue.length;
    const level = new Array(size);
    for (let k = 0; k < size; k++) {
      const node = queue.shift();
      const at = leftToRight ? k : size - 1 - k;
      level[at] = node.val;
      if (node.left !== null) queue.push(node.left);
      if (node.right !== null) queue.push(node.right);
    }
    levels.push(level);
    leftToRight = !leftToRight;
  }
  return levels;`,
  ),
  syntaxLines: [BUILD_BRACE, 23, 26, 28],
  notes: [
    fnNote('lists the tree level by level, the direction switching on every level'),
    ...buildNotes(2),
    N(10, 'Starts the list of levels, empty.', 'The answer is one inner list per depth, top level first.', 'Each finished level is appended as its own array.', 'Each level is written in its final order straight away, so nothing is fixed later.', 'Any answer grouped by distance from the root.'),
    N(11, 'Returns [] at once for an empty tree.', 'With no root there is nothing to put in the queue and no level to list.', 'The early return hands back the empty levels list.', 'Checking here keeps a null out of the queue below.', 'The guard at the top of every breadth-first walk.'),
    N(12, 'Starts the queue with the root alone.', 'Level 0 is just the root, so the queue holds exactly level 0.', 'Nodes join at the back with push and leave from the front with shift.', 'The queue still runs in plain left-to-right order; only the writing position changes.', 'Every breadth-first search starts from one node in a queue.'),
    N(13, 'Remembers which way the current level reads.', 'Zigzag starts left to right at the root and alternates on every level.', 'A boolean that is flipped once per level on line 25.', 'One flag is cheaper than reversing lists afterwards.', 'Alternating behaviour between rounds of a loop.'),
    N(14, 'Keeps going while some level still waits in the queue.', 'An empty queue means every node has been placed.', 'The loop body handles one whole level per pass.', 'Testing the queue length is the natural stop for breadth-first search.', 'The main loop of a level-by-level walk.'),
    N(15, 'Counts the nodes of the current level.', 'At the start of a pass the queue holds this level and nothing else.', 'Saving the length fixes both the loop count and the size of the level array.', 'Knowing the size up front is what lets us write from either end.', 'Splitting a breadth-first walk into levels.'),
    N(16, 'Makes a level array with exactly size empty slots.', 'Each value can then be written straight into its final slot, from whichever end.', 'new Array(size) has the right length; every slot is filled before the level is pushed.', 'A pre-sized array replaces a deque: index k from the left, or size − 1 − k from the right.', 'Filling a fixed-size result out of order.'),
    N(17, 'Takes exactly size nodes, the whole current level.', 'Children pushed during this loop belong to the next level and must wait.', 'k counts from 0 to size − 1: the node’s position from the left.', 'A counted loop stops exactly at the level’s edge.', 'Processing one level of a queue.'),
    N(18, 'Takes the next node from the front of the queue.', 'The queue gives each level from left to right, whatever the reading direction.', 'shift removes and returns the first element.', 'shift is fine for small trees; a head index would avoid moving the array.', 'Dequeuing in breadth-first search.'),
    N(19, 'Works out where this value belongs in the level.', 'Left to right it goes in slot k; right to left the k-th node from the left goes k places from the right end.', 'A ternary picks k or size − 1 − k from the direction flag.', 'Computing the slot avoids both a second pass and a double-ended queue.', 'Writing a sequence backwards without reversing it.'),
    N(20, 'Writes the value into its slot.', 'This slot is where the node sits in the zigzag reading of the level.', 'Plain index assignment; each slot is written exactly once.', 'Direct writes keep the whole method to a single pass.', 'Placing an item at a computed position.'),
    N(21, 'Queues the left child, if there is one.', 'It belongs to the next level, left of its sibling.', 'A null child is skipped so the queue holds only real nodes.', 'Children always go in left then right; the direction is handled by the slot, not the queue.', 'Expanding a node in breadth-first search.'),
    N(22, 'Queues the right child, if there is one.', 'It is the next node of the next level, after the left child.', 'Same test as the left child.', 'Keeping the queue in natural order is what makes the slot formula correct.', 'Expanding the second child.'),
    N(24, 'Adds the finished level to the answer.', 'Every slot of this level is now filled, in zigzag order.', 'The level array is appended as one element.', 'One push per level, after its loop.', 'Closing a group in a level-by-level walk.'),
    N(25, 'Flips the direction for the next level.', 'Zigzag alternates: left to right, right to left, and so on.', 'The not operator turns true into false and back.', 'Flipping once per level keeps the flag in step with the depth.', 'Alternating between two modes.'),
    N(27, 'Returns the levels in zigzag order.', 'Every node has been placed in the right slot of its level.', 'An empty tree already returned [] on line 11.', 'Nothing is left to fix, unlike the reverse-afterwards version.', 'The end of a level-by-level listing.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is queued, dequeued and written into its slot exactly once, in a single pass. The queue holds up to one level (about n/2 nodes) and the answer holds all n values.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const levels: number[][] = [];
    const visited: number[] = [];
    const queue: number[] = [];
    let level: Array<number | undefined> = [];
    const filled = (): number[] => level.filter((v): v is number => v !== undefined);
    const pic = (current: number | null): Viz => w.viz({ current, visited, waiting: queue, output: [...levels, ...(filled().length > 0 ? [filled()] : [])] });
    t.emit('init', 10, 'levels starts empty; each finished level will be added to it.', pic(null), [['levels', []]]);
    t.emit('empty', 11, w.root === null ? 'root is null: the tree is empty, so return [].' : `root is ${w.label(w.root)}: there is at least one level.`, pic(w.root));
    if (w.root === null) return levels;
    queue.push(w.root);
    t.emit('queue', 12, `The queue starts with the root, ${w.label(w.root)}. The waiting row shows it, front first.`, pic(null), [['queue', valsOf(w, queue)]]);
    let leftToRight = true;
    t.emit('dir', 13, 'leftToRight = true: the top level reads left to right.', pic(null), [['leftToRight', true]]);
    for (;;) {
      const go = queue.length > 0;
      t.emit('check', 14, go ? `The queue holds ${S(queue.length)} node(s): place the next level.` : 'The queue is empty: every level has been placed.', pic(null), [['queue', valsOf(w, queue)]]);
      if (!go) break;
      const size = queue.length;
      t.emit('size', 15, `size = ${S(size)}: exactly this level’s nodes are in the queue right now.`, pic(null), [['size', size]]);
      level = new Array<number | undefined>(size).fill(undefined);
      t.emit('level', 16, `Make level ${S(levels.length)} with ${S(size)} empty slot(s); it reads ${leftToRight ? 'left to right' : 'right to left'}.`, pic(null), [['leftToRight', leftToRight]]);
      for (let k = 0; ; k++) {
        t.emit('loop', 17, k < size ? `k = ${S(k)}: take node ${S(k + 1)} of ${S(size)}, counting from the left.` : `k = ${S(k)} reaches size ${S(size)}: every slot of this level is filled.`, pic(null), [['k', k]]);
        if (k >= size) break;
        const node = queue.shift() as number;
        visited.push(node);
        t.emit('take', 18, `Take ${w.label(node)} from the front of the queue.`, pic(node), [['node', w.val(node)]]);
        const at = leftToRight ? k : size - 1 - k;
        t.emit('slot', 19, leftToRight ? `Left to right, so the slot is k = ${S(at)}.` : `Right to left, so the slot is size − 1 − k = ${S(size)} − 1 − ${S(k)} = ${S(at)}.`, pic(node), [['at', at]]);
        level[at] = w.val(node);
        t.emit('place', 20, `Write ${S(w.val(node))} into slot ${S(at)}.`, pic(node), [['level', level.map((v) => (v === undefined ? '_' : S(v))).join(' ')]]);
        const l = w.left(node);
        if (l !== null) queue.push(l);
        t.emit('left', 21, l === null ? `${w.label(node)} has no left child: nothing to queue.` : `Queue the left child, ${w.label(l)}, for the next level.`, pic(node), [['queue', valsOf(w, queue)]]);
        const r = w.right(node);
        if (r !== null) queue.push(r);
        t.emit('right', 22, r === null ? `${w.label(node)} has no right child: nothing to queue.` : `Queue the right child, ${w.label(r)}, for the next level.`, pic(node), [['queue', valsOf(w, queue)]]);
      }
      levels.push(filled());
      level = [];
      t.emit('push', 24, `Level ${S(levels.length - 1)} is done: ${fmtList(levels[levels.length - 1] ?? [])}.`, pic(null), [['levels', levels.length]]);
      leftToRight = !leftToRight;
      t.emit('flip', 25, `Flip the direction: the next level reads ${leftToRight ? 'left to right' : 'right to left'}.`, pic(null), [['leftToRight', leftToRight]]);
    }
    t.emit('return', 27, `Return ${S(levels.length)} level(s) in zigzag order.`, pic(null), [['answer', levels]]);
    return levels;
  },
  oracle: ({ tree }) => {
    // Independent check: group values by depth with a recursive walk, then flip the odd depths.
    const byDepth: number[][] = [];
    const walk = (n: TreeNode | null, d: number): void => {
      if (n === null) return;
      (byDepth[d] ??= []).push(n.val);
      walk(n.left, d + 1);
      walk(n.right, d + 1);
    };
    walk(rootOf(tree), 0);
    return byDepth.map((lv, d) => (d % 2 === 1 ? [...lv].reverse() : lv));
  },
  format: fmtLevels,
  teaching: {
    statement: 'Given a binary tree, list its values level by level, but switch direction on every level: the root level left to right, the next level right to left, the one after left to right again, and so on.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 5, 9, 2, 7, null, 4, 1. Write null alone for an empty tree.',
    outputFormat: 'A list of lists, one inner list per level from the top, each in its zigzag direction. An empty tree gives [].',
    intuition: 'The levels themselves are found exactly as in plain level order. Only the reading direction changes, and you know each level’s size before you place anything, so you can write each value straight into its slot from the correct end.',
    bruteForce: 'Run ordinary level order, then reverse levels 1, 3, 5, … afterwards. O(n) time and O(n) space, but odd levels are written twice and a second pass is needed.',
    optimal: 'Level order with a direction flag. For the k-th node of a level of size s, write it at slot k when reading left to right, or at slot s − 1 − k when reading right to left. One pass, O(n) time, O(n) space.',
    edgeCases: ['An empty tree gives [] (the original guarantees at least one node).', 'A single node gives one level with one value.', 'A one-sided chain has one node per level, so the direction changes nothing that can be seen.', 'Negative and repeated values are placed by position, never compared.'],
    mistakes: ['Changing the order children are queued in instead of the writing slot, which scrambles deeper levels.', 'Reading the queue length inside the loop, so children of this level leak into it.', 'Starting the root level right to left; zigzag starts left to right.'],
    hints: ['How would you list the levels if direction did not matter?', 'Once you know a level has s nodes, where should the k-th node from the left go when reading right to left?', 'Do you ever need to change the order children enter the queue?'],
    interview: 'State plain level order first, then show that only the write position changes: slot k or s − 1 − k. Mention the two-stack and deque versions as alternatives with the same O(n) cost.',
  },
  examples: [
    { name: 'Three full levels', raw: { tree: '5, 9, 2, 7, null, 4, 1' }, why: 'Level 1 reads 2 then 9; level 2 is back to left to right: [[5], [2, 9], [7, 4, 1]].' },
    { name: 'Four levels with gaps', raw: { tree: '-3, 8, 6, null, 1, 0, null, 2, 7' }, why: 'Levels 1 and 3 are flipped: [[-3], [6, 8], [1, 0], [7, 2]].' },
    { name: 'Single node', raw: { tree: '42' }, why: 'The smallest real tree: one level with one value.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: the answer is [].' },
    { name: 'Repeated chain', raw: { tree: '2, null, 2, null, 2' }, why: 'One node per level, all equal: flipping a one-value level changes nothing.' },
  ],
};

// ───────────────────────────── 325 Boundary traversal ─────────────────────────────

/** True when the node has no children. */
const isLeafIn = (w: TreeWorld, id: number): boolean => w.left(id) === null && w.right(id) === null;

const boundaryBrute: Approach<TreeIn, Flat> = {
  key: 'brute',
  name: 'Collect every part whole, then drop repeated nodes',
  idea: 'Gather the left edge, every leaf and the right edge without worrying about overlaps (an edge ends in a leaf, and a lone root is a leaf too), join them as root + left edge + leaves + reversed right edge, and keep each node only the first time it appears. Still O(n) time, but it needs O(n) extra memory for the joined list and the set of seen nodes.',
  listing: solveFn(
    'tree',
    BUILD,
    `  if (root === null) return [];
  const isLeaf = (n) => n.left === null && n.right === null;
  const leftEdge = [];
  for (let cur = root.left; cur !== null; cur = cur.left !== null ? cur.left : cur.right) {
    leftEdge.push(cur);
  }
  const leafList = [];
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (isLeaf(node)) leafList.push(node);
    if (node.right !== null) stack.push(node.right);
    if (node.left !== null) stack.push(node.left);
  }
  const rightEdge = [];
  for (let cur = root.right; cur !== null; cur = cur.right !== null ? cur.right : cur.left) {
    rightEdge.push(cur);
  }
  const all = [root, ...leftEdge, ...leafList, ...rightEdge.reverse()];
  const seen = new Set();
  const out = [];
  for (const node of all) {
    if (seen.has(node)) continue;
    seen.add(node);
    out.push(node.val);
  }
  return out;`,
  ),
  syntaxLines: [BUILD_BRACE, 15, 23, 27, 35, 37],
  notes: [
    fnNote('lists the boundary of the tree anticlockwise from the root'),
    ...buildNotes(2),
    N(10, 'Returns [] at once for an empty tree.', 'With no root there is no boundary to walk.', 'The early return gives an empty list.', 'Checking first means root can be used freely below.', 'The guard at the top of any tree walk.'),
    N(11, 'Defines isLeaf: true when a node has no children.', 'Leaves form the bottom of the boundary, so they must be recognised.', 'Both child links are compared with null.', 'A tiny arrow function keeps the test readable where it is used.', 'Any tree problem that treats leaves differently.'),
    N(12, 'Starts the list of left-edge nodes.', 'The left edge is the path down the left side of the tree, below the root.', 'Node objects are stored, not values, so repeats can be detected by identity later.', 'Storing nodes is what makes the final clean-up exact even with repeated values.', 'Collecting a path before processing it.'),
    N(13, 'Walks down the left edge: left when possible, otherwise right.', 'The outermost node on the left at each depth is the left child, or the right child when there is no left one.', 'The loop starts at root.left and stops when it walks off the tree.', 'This version keeps the leaf at the bottom of the edge; the clean-up removes the repeat.', 'Following one edge of a tree to the bottom.'),
    N(14, 'Adds the current node to the left edge.', 'Every node on this path is on the boundary.', 'push appends the node object.', 'No leaf test here: simpler, at the price of a repeat to remove later.', 'Recording a path.'),
    N(16, 'Starts the list of leaves.', 'All leaves, left to right, form the bottom of the boundary.', 'Leaf nodes are appended as the walk finds them.', 'A separate full walk is the plain way to find every leaf.', 'Collecting nodes that pass a test.'),
    N(17, 'Starts a stack with the root.', 'A depth-first walk with a stack visits the tree left to right when the left child is pushed last.', 'push adds to the top, pop takes from the top.', 'An explicit stack avoids recursion; either finds the leaves in the same order.', 'Iterative depth-first search.'),
    N(18, 'Keeps walking while nodes wait on the stack.', 'Every node must be checked once to find all leaves.', 'The walk ends when the stack is empty.', 'Testing the stack size is the natural stop for depth-first search.', 'The main loop of an iterative walk.'),
    N(19, 'Takes the node on top of the stack.', 'The most recently pushed node is the next one in left-to-right depth-first order.', 'pop removes and returns the last element.', 'Using pop gives preorder, which meets the leaves left to right.', 'Visiting nodes in depth-first order.'),
    N(20, 'Adds the node to leafList if it is a leaf.', 'Leaves are the bottom part of the boundary, met here from left to right.', 'isLeaf checks both children.', 'The root is included when it is a leaf; the clean-up handles it.', 'Filtering nodes during a walk.'),
    N(21, 'Pushes the right child first, if there is one.', 'It must come off the stack after the left subtree, so it goes in first.', 'A null child is skipped.', 'Right before left is what makes pop visit left subtrees first.', 'Ordering children on a stack.'),
    N(22, 'Pushes the left child last, if there is one.', 'The left subtree is visited next, keeping leaves in left-to-right order.', 'It sits on top of the stack now.', 'Last in, first out puts the left side first.', 'Ordering children on a stack.'),
    N(24, 'Starts the list of right-edge nodes.', 'The right edge is the path down the right side, below the root.', 'Node objects again, for the identity check at the end.', 'Collected top-down here and reversed when joining.', 'Collecting a second path.'),
    N(25, 'Walks down the right edge: right when possible, otherwise left.', 'The outermost node on the right at each depth is the right child, or the left one when there is no right child.', 'The loop starts at root.right and stops when it walks off the tree.', 'The mirror image of the left-edge loop.', 'Following the other edge of a tree.'),
    N(26, 'Adds the current node to the right edge.', 'Every node on this path is on the boundary.', 'push appends the node object.', 'Again no leaf test: the repeat is removed later.', 'Recording a path.'),
    N(28, 'Joins all the parts in anticlockwise order.', 'Anticlockwise means root, down the left, along the bottom, then up the right.', 'Spreading copies each list into one array; reverse makes the right edge run upward.', 'Joining first and cleaning up after keeps every collecting step simple.', 'Concatenating partial results.'),
    N(29, 'Creates the set of nodes already written.', 'Edge leaves (and a lone root) appear twice in the joined list.', 'A Set of node objects compares by identity, not by value.', 'Identity, not value: two different nodes may hold the same number.', 'Removing duplicates while keeping order.'),
    N(30, 'Starts the answer list.', 'Values are written here in the joined order, each node once.', 'An array that grows with push.', 'A separate list keeps the joined node list intact.', 'Building a cleaned-up copy.'),
    N(31, 'Goes through the joined list in order.', 'Order matters: the first appearance of each node is in the right place.', 'for…of walks the array front to back.', 'A single pass is enough to drop repeats.', 'Scanning a list once.'),
    N(32, 'Skips a node that was already written.', 'A repeat means it was listed earlier, in the correct position.', 'continue moves straight on to the next node.', 'Keeping the first copy works because each repeat is right next to its first copy.', 'Skipping duplicates.'),
    N(33, 'Marks the node as written.', 'Any later copy of it must be skipped.', 'add stores the node object in the set.', 'Marking before writing keeps the two steps in step.', 'Recording what has been seen.'),
    N(34, 'Writes the node’s value to the answer.', 'This is the node’s first and only place on the boundary.', 'push appends the value.', 'Values, not nodes, are what the answer lists.', 'Producing the output of a scan.'),
    N(36, 'Returns the boundary values.', 'Every boundary node is listed once, anticlockwise from the root.', 'A single node gives just its value.', 'The same answer as the three-walk method.', 'The end of a list-building procedure.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The leaf walk visits every node once and the two edges are at most the height long. The joined list, the stack and the seen set can each hold O(n) nodes, which is the extra memory the three-walk method avoids.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const leftEdge: number[] = [];
    const leafList: number[] = [];
    const rightEdge: number[] = [];
    const out: number[] = [];
    const visited: number[] = [];
    let stack: number[] = [];
    let joined = false;
    const pic = (current: number | null): Viz => w.viz({ current, visited, waiting: topFirst(stack), output: joined ? [out] : [valsOf(w, leftEdge), valsOf(w, leafList), valsOf(w, rightEdge)] });
    t.emit('empty', 10, w.root === null ? 'root is null: the tree is empty, so return [].' : `root is ${w.label(w.root)}; the output rows will show the left edge, the leaves and the right edge.`, pic(w.root));
    if (w.root === null) return out;
    const r = w.root;
    t.emit('define', 11, 'isLeaf(n) is defined: true when n has no left and no right child.', pic(null));
    t.emit('left-init', 12, 'leftEdge starts empty; it will hold every node on the left edge, its leaf included.', pic(null), [['leftEdge', []]]);
    const walkEdge = (line: number, pushLine: number, first: number | null, side: 'left' | 'right', list: number[]) => {
      const other = side === 'left' ? 'right' : 'left';
      let cur = first;
      t.emit('edge', line, cur === null ? `The root has no ${side} child: the ${side} edge is empty.` : `cur starts at the root’s ${side} child, ${w.label(cur)}.`, pic(cur), [['cur', valOr(w, cur)]]);
      while (cur !== null) {
        list.push(cur);
        if (!visited.includes(cur)) visited.push(cur);
        t.emit('edge-add', pushLine, `Add ${w.label(cur)} to the ${side} edge (a leaf is kept too; repeats are removed at the end).`, pic(cur), [[`${side}Edge`, valsOf(w, list)]]);
        const prev: number = cur;
        const main = side === 'left' ? w.left(prev) : w.right(prev);
        cur = main !== null ? main : side === 'left' ? w.right(prev) : w.left(prev);
        t.emit('edge', line, cur === null ? `${w.label(prev)} has no children: the ${side} edge is complete.` : `Step ${main !== null ? side : `${other} (no ${side} child)`} from ${w.label(prev)} to ${w.label(cur)}.`, pic(cur), [['cur', valOr(w, cur)]]);
      }
    };
    walkEdge(13, 14, w.left(r), 'left', leftEdge);
    t.emit('leaf-init', 16, 'leafList starts empty; a full walk will add every leaf, left to right.', pic(null), [['leafList', []]]);
    stack = [r];
    t.emit('stack', 17, `The stack starts with the root, ${w.label(r)}. The waiting row shows it, top first.`, pic(null), [['stack', valsOf(w, stack)]]);
    for (;;) {
      const go = stack.length > 0;
      t.emit('check', 18, go ? `${S(stack.length)} node(s) wait on the stack: keep walking.` : 'The stack is empty: every node has been checked for being a leaf.', pic(null), [['stack', valsOf(w, topFirst(stack))]]);
      if (!go) break;
      const node = stack.pop() as number;
      t.emit('pop', 19, `Pop ${w.label(node)} from the top of the stack.`, pic(node), [['node', w.val(node)]]);
      const leaf = isLeafIn(w, node);
      if (leaf) {
        leafList.push(node);
        if (!visited.includes(node)) visited.push(node);
      }
      t.emit('leaf', 20, leaf ? `${w.label(node)} has no children: add it to leafList.` : `${w.label(node)} has a child, so it is not a leaf.`, pic(node), [['leafList', valsOf(w, leafList)]]);
      const rc = w.right(node);
      if (rc !== null) stack.push(rc);
      t.emit('push-right', 21, rc === null ? `${w.label(node)} has no right child to push.` : `Push the right child, ${w.label(rc)}, so it waits under the left side.`, pic(node), [['stack', valsOf(w, topFirst(stack))]]);
      const lc = w.left(node);
      if (lc !== null) stack.push(lc);
      t.emit('push-left', 22, lc === null ? `${w.label(node)} has no left child to push.` : `Push the left child, ${w.label(lc)}, on top: it is visited next.`, pic(node), [['stack', valsOf(w, topFirst(stack))]]);
    }
    t.emit('right-init', 24, 'rightEdge starts empty; it will hold every node on the right edge, top-down.', pic(null), [['rightEdge', []]]);
    walkEdge(25, 26, w.right(r), 'right', rightEdge);
    const all = [r, ...leftEdge, ...leafList, ...[...rightEdge].reverse()];
    t.emit('join', 28, `Join root, left edge, leaves and the right edge reversed: [${valsOf(w, all).join(', ')}].`, pic(null), [['all', valsOf(w, all)]]);
    const seen = new Set<number>();
    t.emit('seen', 29, 'seen starts empty; it remembers node objects, not values.', pic(null), [['seen', []]]);
    joined = true;
    t.emit('out', 30, 'out starts empty; the output row now shows it.', pic(null), [['out', []]]);
    for (let i = 0; ; i++) {
      const node = all[i];
      t.emit('next', 31, node === undefined ? 'Every node of the joined list has been checked.' : `Item ${S(i + 1)} of ${S(all.length)}: ${w.label(node)}.`, pic(node ?? null));
      if (node === undefined) break;
      const dup = seen.has(node);
      t.emit('dup', 32, dup ? `This exact ${w.label(node)} was already written: skip the repeat.` : `${w.label(node)} has not been written yet.`, pic(node));
      if (dup) continue;
      seen.add(node);
      t.emit('mark', 33, `Mark this ${w.label(node)} as written.`, pic(node), [['seen', seen.size]]);
      out.push(w.val(node));
      t.emit('write', 34, `Write ${S(w.val(node))}; out is now ${fmtList(out)}.`, pic(node), [['out', [...out]]]);
    }
    t.emit('return', 36, `Return ${fmtList(out)}, the boundary anticlockwise from the root.`, pic(null), [['answer', [...out]]]);
    return out;
  },
};

export const treeBoundary: AlgorithmDef<TreeIn, Flat> = {
  id: 'tree-boundary',
  title: 'Boundary traversal',
  source: credit(216, 'Boundary Traversal', 325, 'boundary-traversal'),
  family: 'tree',
  catalogueIds: ['t0216'],
  optimalName: 'Three walks: left edge, leaves, right edge',
  approaches: [boundaryBrute],
  ...treeInput('The original allows 0 to 10^4 nodes from -1000 to 1000.'),
  listing: solveFn(
    'tree',
    BUILD,
    `  const out = [];
  if (root === null) return out;
  const isLeaf = (n) => n.left === null && n.right === null;
  if (!isLeaf(root)) out.push(root.val);
  let cur = root.left;
  while (cur !== null) {
    if (!isLeaf(cur)) out.push(cur.val);
    cur = cur.left !== null ? cur.left : cur.right;
  }
  function leaves(node) {
    if (node === null) return;
    if (isLeaf(node)) out.push(node.val);
    leaves(node.left);
    leaves(node.right);
  }
  leaves(root);
  const right = [];
  cur = root.right;
  while (cur !== null) {
    if (!isLeaf(cur)) right.push(cur.val);
    cur = cur.right !== null ? cur.right : cur.left;
  }
  for (let i = right.length - 1; i >= 0; i--) out.push(right[i]);
  return out;`,
  ),
  syntaxLines: [BUILD_BRACE, 18, 24, 31, 34],
  notes: [
    fnNote('lists the boundary of the tree anticlockwise from the root'),
    ...buildNotes(2),
    N(10, 'Starts the answer list, empty.', 'The three walks append to it in anticlockwise order, so no joining is needed.', 'An array that grows with push.', 'Writing straight into one list avoids the joined copy of the brute force.', 'Collecting the output of several walks.'),
    N(11, 'Returns [] at once for an empty tree.', 'With no root there is no boundary to walk.', 'The early return hands back the empty out.', 'Checking first means root can be used freely below.', 'The guard at the top of any tree walk.'),
    N(12, 'Defines isLeaf: true when a node has no children.', 'Leaves are listed only by the leaf walk, so the edge walks must recognise and skip them.', 'Both child links are compared with null.', 'One small helper used in four places keeps the rule identical everywhere.', 'Any tree problem that treats leaves differently.'),
    N(13, 'Writes the root first, unless it is a leaf.', 'The boundary starts at the root; a lone root is a leaf and the leaf walk will write it.', 'The negated test skips the push for a single-node tree.', 'Skipping it here, rather than removing a repeat later, is what saves the extra memory.', 'Avoiding double counting at the source.'),
    N(14, 'Starts the left-edge walk at the root’s left child.', 'The left boundary hangs below the root on the left; with no left child it is empty.', 'cur may be null right away, and then the loop does nothing.', 'Reusing one cur variable for both edges keeps the code short.', 'Starting a walk down one side of a tree.'),
    N(15, 'Keeps walking until the left edge runs off the tree.', 'The edge ends at a leaf; one more step reaches null.', 'The test is checked before every step.', 'A while loop fits a path of unknown length.', 'Following a path to its end.'),
    N(16, 'Writes the edge node, unless it is a leaf.', 'The leaf at the bottom of the edge belongs to the leaf walk, which writes it in its proper place.', 'isLeaf decides; non-leaves are pushed straight to out.', 'Skipping the leaf here means no repeats ever need removing.', 'Writing a path while leaving out its last node.'),
    N(17, 'Steps down: left when possible, otherwise right.', 'The outermost node on the left at the next depth is the left child, or the right one when there is no left.', 'A ternary picks the child; a leaf gives null and ends the loop.', 'Going right only when forced keeps the walk on the outside.', 'Hugging one side of a tree.'),
    N(19, 'Defines leaves, which writes every leaf of a subtree, left to right.', 'The bottom of the boundary is all the leaves, read from left to right.', 'A recursive preorder walk meets leaves in left-to-right order.', 'Recursion keeps the walk to four short lines; a stack would work too.', 'Collecting the leaves of a tree.'),
    N(20, 'Stops at an empty subtree.', 'A missing child has no leaves.', 'Returning at once ends this branch of the walk.', 'Checking here keeps the two calls below unconditional.', 'The base case of a recursive walk.'),
    N(21, 'Writes the node if it is a leaf.', 'Each leaf is written exactly once, here, including a lone root and the bottoms of both edges.', 'isLeaf decides; the push goes straight to out.', 'Doing the test before the calls keeps leaves in preorder position, left to right.', 'Filtering nodes during a walk.'),
    N(22, 'Looks for leaves in the left subtree.', 'Leaves on the left come first in the boundary’s bottom row.', 'The call returns once that whole subtree is done.', 'Left before right is what orders the leaves.', 'Walking into the first child.'),
    N(23, 'Looks for leaves in the right subtree.', 'Its leaves come after all the leaves on the left.', 'For a leaf both calls reach null and return at once.', 'The same call as for the left side; only the child differs.', 'Walking into the second child.'),
    N(25, 'Runs the leaf walk over the whole tree.', 'Every leaf in the tree is on the boundary, wherever it sits.', 'Starting at the root covers every subtree.', 'One full walk is unavoidable: any node could be a leaf.', 'Kicking off a recursive helper.'),
    N(26, 'Starts a list for the right edge.', 'The right edge is met top-down but must be written bottom-up, so it waits here first.', 'Values are appended while walking down.', 'A small list the height of the tree, instead of a list of every node.', 'Buffering values to write them in reverse.'),
    N(27, 'Moves cur to the root’s right child.', 'The right boundary hangs below the root on the right; with no right child it is empty.', 'cur is reused from the left-edge walk.', 'Reusing the variable keeps the two edge walks parallel.', 'Starting a walk down the other side.'),
    N(28, 'Keeps walking until the right edge runs off the tree.', 'The edge ends at a leaf; one more step reaches null.', 'The test is checked before every step.', 'The mirror image of the left-edge loop.', 'Following a path to its end.'),
    N(29, 'Saves the edge node, unless it is a leaf.', 'The leaf at the bottom was already written by the leaf walk.', 'Non-leaves go to right, not yet to out.', 'Saving first lets the next line write them in reverse.', 'Writing a path while leaving out its last node.'),
    N(30, 'Steps down: right when possible, otherwise left.', 'The outermost node on the right at the next depth is the right child, or the left one when there is no right.', 'A ternary picks the child; a leaf gives null and ends the loop.', 'Going left only when forced keeps the walk on the outside.', 'Hugging the other side of a tree.'),
    N(32, 'Writes the right edge from the bottom up.', 'Anticlockwise means climbing back up the right side to the root.', 'i runs from the last saved value down to the first.', 'Reading the list backwards needs no reversed copy.', 'Writing a list in reverse order.'),
    N(33, 'Returns the boundary values.', 'Root, left edge, leaves and the right edge are all written, each node once.', 'A single node gives just its value; an empty tree returned [] on line 11.', 'Nothing to clean up: no node was ever written twice.', 'The end of a list-building procedure.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'The leaf walk visits every node once; the edge walks are at most the height h long. The recursion and the saved right edge are both at most h deep, so apart from the answer the extra memory is O(h).' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const out: number[] = [];
    const right: number[] = [];
    const visited: number[] = [];
    const frames: number[] = [];
    const pic = (current: number | null): Viz => w.viz({ current, visited, waiting: topFirst(frames), output: right.length > 0 ? [out, right] : [out] });
    const see = (id: number) => {
      if (!visited.includes(id)) visited.push(id);
    };
    t.emit('init', 10, 'out starts empty; boundary values are written in anticlockwise order.', pic(null), [['out', []]]);
    t.emit('empty', 11, w.root === null ? 'root is null: the tree is empty, so return [].' : `root is ${w.label(w.root)}: there is a boundary to walk.`, pic(w.root));
    if (w.root === null) return out;
    const r = w.root;
    t.emit('define', 12, 'isLeaf(n) is defined: true when n has no left and no right child.', pic(null));
    const rootLeaf = isLeafIn(w, r);
    if (!rootLeaf) {
      out.push(w.val(r));
      see(r);
    }
    t.emit('root', 13, rootLeaf ? `The root, ${w.label(r)}, is also a leaf: the leaf walk will write it, so skip it here.` : `The root, ${w.label(r)}, starts the boundary; out = ${fmtList(out)}.`, pic(r), [['out', [...out]]]);
    const edge = (side: 'left' | 'right', lines: readonly [number, number, number, number]) => {
      const [startLine, testLine, writeLine, stepLine] = lines;
      let cur = side === 'left' ? w.left(r) : w.right(r);
      t.emit('edge', startLine, cur === null ? `The root has no ${side} child: the ${side} boundary is empty.` : `cur = ${w.label(cur)}, the top of the ${side} boundary.`, pic(cur), [['cur', valOr(w, cur)]]);
      for (;;) {
        t.emit('edge-test', testLine, cur !== null ? `cur is ${w.label(cur)}: still on the ${side} edge.` : `cur is null: the ${side} edge is finished.`, pic(cur));
        if (cur === null) break;
        const leaf = isLeafIn(w, cur);
        if (!leaf) {
          (side === 'left' ? out : right).push(w.val(cur));
          see(cur);
        }
        t.emit('edge-write', writeLine, leaf ? `${w.label(cur)} is a leaf: the leaf walk writes it, so skip it here.` : side === 'left' ? `${w.label(cur)} is on the left edge: write it; out = ${fmtList(out)}.` : `${w.label(cur)} is on the right edge: save it for later; right = ${fmtList(right)}.`, pic(cur), side === 'left' ? [['out', [...out]]] : [['right', [...right]]]);
        const prev: number = cur;
        const main = side === 'left' ? w.left(prev) : w.right(prev);
        cur = main !== null ? main : side === 'left' ? w.right(prev) : w.left(prev);
        t.emit('edge-step', stepLine, cur === null ? `${w.label(prev)} has no children, so the walk steps off the tree.` : `Step ${main !== null ? side : `${side === 'left' ? 'right' : 'left'} (no ${side} child)`} from ${w.label(prev)} to ${w.label(cur)}.`, pic(cur), [['cur', valOr(w, cur)]]);
      }
    };
    edge('left', [14, 15, 16, 17]);
    t.emit('define', 19, 'leaves(node) is defined: it writes every leaf under node, left to right.', pic(null));
    t.emit('call', 25, `Run the leaf walk from the root, ${w.label(r)}. The waiting row is the call stack, innermost first.`, pic(r));
    const leaves = (id: number | null): void => {
      if (id === null) {
        t.emit('base', 20, 'leaves(null): an empty subtree has no leaves, so return.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('enter', 20, `leaves(${w.label(id)}): a real node, so look at it.`, pic(id), [['node', w.val(id)]]);
      const leaf = isLeafIn(w, id);
      if (leaf) {
        out.push(w.val(id));
        see(id);
      }
      t.emit('leaf', 21, leaf ? `${w.label(id)} has no children: it is a leaf, so write it; out = ${fmtList(out)}.` : `${w.label(id)} has a child, so it is not a leaf.`, pic(id), [['out', [...out]]]);
      t.emit('recurse', 22, `Look for leaves in the left subtree of ${w.label(id)}: leaves(${w.label(w.left(id))}).`, pic(id));
      leaves(w.left(id));
      t.emit('recurse', 23, `Now the right subtree of ${w.label(id)}: leaves(${w.label(w.right(id))}).`, pic(id));
      leaves(w.right(id));
      frames.pop();
    };
    leaves(r);
    t.emit('right-init', 26, 'right starts empty; the right edge is saved top-down and written bottom-up.', pic(null), [['right', []]]);
    edge('right', [27, 28, 29, 30]);
    for (let i = right.length - 1; ; i--) {
      const v = right[i];
      if (v !== undefined) out.push(v);
      t.emit('reverse', 32, v !== undefined ? `i = ${S(i)}: write ${S(v)}, climbing the right edge; out = ${fmtList(out)}.` : right.length === 0 ? 'right is empty: nothing to write from the right edge.' : 'i = -1: the whole right edge has been written, bottom to top.', pic(null), [['i', i], ['out', [...out]]]);
      if (v === undefined) break;
    }
    t.emit('return', 33, `Return ${fmtList(out)}, the boundary anticlockwise from the root.`, pic(null), [['answer', [...out]]]);
    return out;
  },
  oracle: ({ tree }) => {
    // Independent check: each part written as its own small recursive definition.
    const root = rootOf(tree);
    if (root === null) return [];
    const leaf = (n: TreeNode): boolean => n.left === null && n.right === null;
    if (leaf(root)) return [root.val];
    const down = (n: TreeNode | null, first: 'left' | 'right'): number[] => {
      if (n === null || leaf(n)) return [];
      const second = first === 'left' ? 'right' : 'left';
      return [n.val, ...down(n[first] ?? n[second], first)];
    };
    const allLeaves = (n: TreeNode | null): number[] => (n === null ? [] : leaf(n) ? [n.val] : [...allLeaves(n.left), ...allLeaves(n.right)]);
    return [root.val, ...down(root.left, 'left'), ...allLeaves(root), ...down(root.right, 'right').reverse()];
  },
  format: fmtList,
  teaching: {
    statement: 'Given a binary tree, list the values on its outline, going anticlockwise from the root: the root, then down the left boundary, then every leaf from left to right, then up the right boundary. Each node appears once.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 3, null, 7, 3, 7. Write null alone for an empty tree.',
    outputFormat: 'One list of values in anticlockwise boundary order. An empty tree gives []; a single node gives just its value.',
    intuition: 'The outline splits into three parts that never overlap if you leave leaves out of the edges: the left edge without its leaf, all leaves left to right, and the right edge without its leaf, read bottom-up. The left edge is "go left if you can, else right"; the right edge is its mirror.',
    bruteForce: 'Collect the full left edge, every leaf, and the full right edge, join them as root + left + leaves + reversed right, then drop any node already written (comparing node objects, not values). O(n) time but O(n) extra memory for the joined list and the seen set.',
    optimal: 'Write the root (unless it is a leaf), walk the left edge writing non-leaves, run a left-to-right leaf walk, then walk the right edge saving non-leaves and write them in reverse. O(n) time, O(h) extra memory.',
    edgeCases: ['An empty tree gives [].', 'A single node is a leaf and the root at once: it is written exactly once.', 'A root with no left child has an empty left boundary; the walk goes straight to the leaves.', 'An edge that must turn (no left child on the left edge) continues through the other child.', 'Repeated values must all be kept: duplicates are about nodes, not numbers.'],
    mistakes: ['Writing the bottom leaf of an edge in the edge walk and again in the leaf walk.', 'Removing repeats by value, which deletes real nodes that happen to share a number.', 'Writing the right edge top-down instead of bottom-up.', 'Stopping the left edge when there is no left child instead of stepping right.'],
    hints: ['Split the outline into three parts. Which nodes could end up in two parts?', 'On the left edge, where do you go when a node has no left child?', 'In what order must the right edge be written to go anticlockwise?'],
    interview: 'Name the three parts and the leaf rule first, then code three short walks. Call out the lone-root case and the empty-left-subtree case, and mention O(n) time with O(h) extra space.',
  },
  examples: [
    { name: 'Both edges turn', raw: { tree: '10, 4, 17, 2, 6, null, 20, -1, null, 5, 8, 19' }, why: 'The right edge must step left from 20 to reach leaf 19: [10, 4, 2, -1, 5, 8, 19, 20, 17].' },
    { name: 'No left child, repeated values', raw: { tree: '3, null, 7, 3, 7' }, why: 'The left boundary is empty, and two nodes repeat the values 3 and 7: [3, 3, 7, 7].' },
    { name: 'Left edge bends right', raw: { tree: '6, 2, null, null, 5, 4' }, why: 'Node 2 has no left child, so the left edge continues through 5 down to leaf 4: [6, 2, 5, 4].' },
    { name: 'Single node', raw: { tree: '-8' }, why: 'The root is also the only leaf, and it is written once: [-8].' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: the boundary is [].' },
  ],
};

// ───────────────────────────── 326 Vertical order traversal ─────────────────────────────

/** A (column, row, value) record as step text: (−1, 2, 7). */
const cellText = (c: ReadonlyArray<number>): string => `(${c.join(', ')})`;

/** Shared walk for the record-everything brute forces of 326–328: walk(node, col, row) on lines 11–17. */
function traceRecordWalk(t: Tracer, w: TreeWorld, record: (id: number, col: number, row: number) => string, pic: (current: number | null, frames: ReadonlyArray<number>) => Viz): void {
  const frames: number[] = [];
  const p = (current: number | null) => pic(current, topFirst(frames));
  t.emit('define', 11, 'walk(node, col, row) is defined: it records every node with its column and row.', p(null));
  t.emit('call', 17, `Start the walk at the root, ${w.label(w.root)}, in column 0, row 0. The waiting row is the call stack, innermost first.`, p(w.root));
  const walk = (id: number | null, col: number, row: number): void => {
    if (id === null) {
      t.emit('base', 12, 'walk(null): an empty subtree has nothing to record, so return.', p(frames[frames.length - 1] ?? null));
      return;
    }
    frames.push(id);
    t.emit('enter', 12, `walk(${w.label(id)}, column ${S(col)}, row ${S(row)}): a real node.`, p(id), [['col', col], ['row', row]]);
    t.emit('record', 13, record(id, col, row), p(id));
    t.emit('recurse', 14, `Go left from ${w.label(id)}: column ${S(col - 1)}, row ${S(row + 1)}.`, p(id));
    walk(w.left(id), col - 1, row + 1);
    t.emit('recurse', 15, `Go right from ${w.label(id)}: column ${S(col + 1)}, row ${S(row + 1)}.`, p(id));
    walk(w.right(id), col + 1, row + 1);
    frames.pop();
  };
  walk(w.root, 0, 0);
}

const verticalBrute: Approach<TreeIn, Levels> = {
  key: 'brute',
  name: 'Record every node, sort all records, group by column',
  idea: 'Walk the whole tree once and write down (column, row, value) for every node. Sort all n records by column, then row, then value, and cut the sorted list wherever the column changes. Simple and clearly correct; the full sort costs O(n log n).',
  listing: solveFn(
    'tree',
    BUILD,
    `  const cells = [];
  function walk(node, col, row) {
    if (node === null) return;
    cells.push([col, row, node.val]);
    walk(node.left, col - 1, row + 1);
    walk(node.right, col + 1, row + 1);
  }
  walk(root, 0, 0);
  cells.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  const out = [];
  for (let i = 0; i < cells.length; i++) {
    if (i === 0 || cells[i][0] !== cells[i - 1][0]) out.push([]);
    out[out.length - 1].push(cells[i][2]);
  }
  return out;`,
  ),
  syntaxLines: [BUILD_BRACE, 16, 23, 25],
  notes: [
    fnNote('lists the tree column by column, left to right, each column top to bottom'),
    ...buildNotes(2),
    N(10, 'Starts the list of records, one per node.', 'Every node must be placed by column, row and value before anything can be ordered.', 'Each record is a small array [col, row, value].', 'Plain arrays sort easily with one compare function.', 'Gathering facts first, ordering them later.'),
    N(11, 'Defines walk, which records a node and everything below it.', 'Each node’s column and row follow from its parent’s: one step down, one step left or right.', 'col goes down by 1 to the left and up by 1 to the right; row goes up by 1 either way.', 'Any traversal works because the sort fixes the order afterwards.', 'Labelling every node with a coordinate.'),
    N(12, 'Stops at an empty subtree.', 'A missing child has nothing to record.', 'Returning at once ends this branch of the walk.', 'Checking here keeps the two calls below unconditional.', 'The base case of a recursive walk.'),
    N(13, 'Records this node’s column, row and value.', 'These three numbers decide exactly where the value goes in the answer.', 'push appends [col, row, node.val].', 'Keeping the value in the record lets the sort break ties by value.', 'Turning a tree into a list of facts.'),
    N(14, 'Walks into the left subtree, one column left and one row down.', 'A left child sits just left of its parent and one level lower.', 'col − 1 and row + 1 are passed down.', 'Passing the coordinates as arguments needs no extra map.', 'Carrying position information down a tree.'),
    N(15, 'Walks into the right subtree, one column right and one row down.', 'A right child sits just right of its parent and one level lower.', 'col + 1 and row + 1 are passed down.', 'The mirror of the left call.', 'Carrying position information down a tree.'),
    N(17, 'Starts the walk at the root, column 0, row 0.', 'Columns and rows are measured from the root.', 'An empty tree passes null and records nothing.', 'Starting at 0 lets columns go negative to the left, which the sort handles.', 'Kicking off a recursive helper.'),
    N(18, 'Sorts every record by column, then row, then value.', 'That is exactly the answer’s order: columns left to right, top to bottom, ties by value.', 'The compare function falls through to the next key with || when a difference is 0.', 'One sort over all n records is the simple, costly part: O(n log n).', 'Ordering by several keys at once.'),
    N(19, 'Starts the answer, one list per column.', 'The sorted records only need cutting into columns.', 'A new inner list is opened at each column change.', 'Grouping after sorting needs no map.', 'Grouping a sorted list.'),
    N(20, 'Goes through the sorted records in order.', 'Each record’s value lands in its column’s list.', 'i runs from 0 to the last record.', 'A plain index lets the loop look back one record.', 'Scanning a sorted list.'),
    N(21, 'Opens a new column list when the column changes.', 'Sorted records of one column sit together, so a change marks a new column.', 'The first record always opens one; after that compare with the previous column.', 'Comparing neighbours is enough once the list is sorted.', 'Splitting a sorted list into runs.'),
    N(22, 'Adds the value to the current (last) column list.', 'Within a column the records are already top to bottom, ties by value.', 'out[out.length − 1] is the column opened most recently.', 'Appending to the last list keeps the sorted order.', 'Filling the current group.'),
    N(24, 'Returns the columns, left to right.', 'Every record has been placed in its column list.', 'An empty tree has no records and gives [].', 'The same answer as the breadth-first version.', 'The end of a sort-and-group procedure.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The walk is O(n) and records n cells; sorting them all is O(n log n) and dominates. The records and the answer take O(n) space, the recursion O(h).' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const cells: number[][] = [];
    const visited: number[] = [];
    let out: number[][] | null = null;
    const pic = (current: number | null, waiting: ReadonlyArray<number> = []): Viz => w.viz({ current, visited, waiting, output: out ?? [cells.map((c) => c[2] ?? 0)] });
    t.emit('init', 10, 'cells starts empty; the output row lists the recorded values in the order they are found.', pic(null), [['cells', []]]);
    traceRecordWalk(t, w, (id, col, row) => {
      cells.push([col, row, w.val(id)]);
      visited.push(id);
      return `Record ${cellText([col, row, w.val(id)])} for ${w.label(id)}.`;
    }, pic);
    cells.sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0) || (a[1] ?? 0) - (b[1] ?? 0) || (a[2] ?? 0) - (b[2] ?? 0));
    t.emit('sort', 18, cells.length === 0 ? 'No records to sort: the tree is empty.' : `Sort by column, then row, then value: ${cells.map(cellText).join(' ')}.`, pic(null), [['cells', cells.map(cellText).join(' ')]]);
    const res: number[][] = [];
    out = res;
    t.emit('out', 19, 'out starts empty; the output rows now show its columns.', pic(null), [['out', []]]);
    for (let i = 0; ; i++) {
      const c = cells[i];
      t.emit('loop', 20, c === undefined ? `i = ${S(i)}: every record has been placed.` : `i = ${S(i)}: record ${cellText(c)}.`, pic(null), [['i', i]]);
      if (c === undefined) break;
      const prev = cells[i - 1];
      const fresh = prev === undefined || prev[0] !== c[0];
      if (fresh) res.push([]);
      t.emit('group', 21, prev === undefined ? `The first record opens column ${S(c[0] ?? 0)}.` : fresh ? `Column changes from ${S(prev[0] ?? 0)} to ${S(c[0] ?? 0)}: open a new list.` : `Still column ${S(c[0] ?? 0)}: keep adding to the same list.`, pic(null), [['columns', res.length]]);
      res[res.length - 1]?.push(c[2] ?? 0);
      t.emit('add', 22, `Add ${S(c[2] ?? 0)} to column ${S(c[0] ?? 0)}: ${fmtList(res[res.length - 1] ?? [])}.`, pic(null), [['out', fmtLevels(res)]]);
    }
    t.emit('return', 24, `Return ${fmtLevels(res)}, the columns from left to right.`, pic(null), [['answer', fmtLevels(res)]]);
    return res;
  },
};

export const treeVerticalOrder: AlgorithmDef<TreeIn, Levels> = {
  id: 'tree-vertical-order',
  title: 'Vertical order traversal',
  source: credit(193, 'Vertical Order Traversal', 326, 'vertical-order-traversal'),
  family: 'tree',
  catalogueIds: ['t0193'],
  optimalName: 'Breadth-first rows with a column map',
  approaches: [verticalBrute],
  ...treeInput('The original allows up to 10^4 nodes from -1000 to 1000 and guarantees at least one.'),
  listing: solveFn(
    'tree',
    BUILD,
    `  const out = [];
  if (root === null) return out;
  const cols = new Map();
  let minCol = 0, maxCol = 0;
  let queue = [[root, 0]];
  while (queue.length > 0) {
    const rowCells = new Map();
    const next = [];
    for (const [node, col] of queue) {
      if (!rowCells.has(col)) rowCells.set(col, []);
      rowCells.get(col).push(node.val);
      minCol = Math.min(minCol, col);
      maxCol = Math.max(maxCol, col);
      if (node.left !== null) next.push([node.left, col - 1]);
      if (node.right !== null) next.push([node.right, col + 1]);
    }
    for (const [col, vals] of rowCells) {
      vals.sort((a, b) => a - b);
      if (!cols.has(col)) cols.set(col, []);
      cols.get(col).push(...vals);
    }
    queue = next;
  }
  for (let c = minCol; c <= maxCol; c++) out.push(cols.get(c));
  return out;`,
  ),
  syntaxLines: [BUILD_BRACE, 25, 30, 32, 35],
  notes: [
    fnNote('lists the tree column by column, left to right, each column top to bottom'),
    ...buildNotes(2),
    N(10, 'Starts the answer, one list per column.', 'The columns are read out of the map at the very end, left to right.', 'An array of arrays, filled on line 33.', 'Keeping the answer separate from the map makes the final order explicit.', 'Producing grouped output.'),
    N(11, 'Returns [] at once for an empty tree.', 'With no root there are no columns.', 'The early return hands back the empty out.', 'Checking first keeps a null out of the queue.', 'The guard at the top of every breadth-first walk.'),
    N(12, 'Creates the map from column number to that column’s values.', 'Values arrive row by row, and each must join the list of its column.', 'A Map accepts negative keys such as -2 directly.', 'A map grows only for columns that exist, with no sorting of keys needed later.', 'Grouping items by a computed key.'),
    N(13, 'Tracks the leftmost and rightmost column seen.', 'Columns are consecutive whole numbers, so knowing both ends lists them in order.', 'Both start at 0, the root’s column, and widen as nodes are met.', 'Two numbers replace sorting the map’s keys.', 'Keeping a running range.'),
    N(14, 'Starts the queue with the root in column 0.', 'Breadth-first order hands out nodes row by row, top to bottom, for free.', 'Each entry is a pair [node, column].', 'Carrying the column in the queue means no separate lookup is needed.', 'Breadth-first search that carries extra data per node.'),
    N(15, 'Keeps going while a row of nodes is waiting.', 'An empty queue means every row has been placed.', 'One pass of the loop handles exactly one row.', 'Working row by row is what keeps the column lists top to bottom.', 'The main loop of a level-by-level walk.'),
    N(16, 'Starts a small map for this row only: column to values.', 'Nodes on the same row and column must be ordered by value; only they can tie.', 'Each row gets a fresh map, filled by the loop below.', 'Sorting within a row is far less work than sorting everything.', 'Grouping a batch before merging it.'),
    N(17, 'Starts the list of nodes for the next row.', 'Children found now belong one row lower.', 'Pairs [child, column] are appended to it.', 'Swapping in a fresh list per row avoids counting the queue size.', 'Building the next level while reading this one.'),
    N(18, 'Goes through every node of the current row.', 'Each node joins its column on this row.', 'for…of with destructuring gives the node and its column.', 'Reading the whole row array is simpler than shifting a queue.', 'Processing one level at a time.'),
    N(19, 'Opens an entry for this column on this row if needed.', 'The first node of a column on a row has no list to join yet.', 'has checks, set stores a new empty list.', 'Checking before writing keeps one list per column per row.', 'Lazily creating map entries.'),
    N(20, 'Adds the node’s value under its column for this row.', 'Several nodes can share a row and a column; they collect here.', 'get returns the list, push appends.', 'Collect now, order the ties on line 27.', 'Grouping by key.'),
    N(21, 'Widens the range to the left if needed.', 'A node further left than any seen so far moves the left end.', 'Math.min keeps the smaller column.', 'One comparison per node keeps the range exact.', 'Tracking a minimum while scanning.'),
    N(22, 'Widens the range to the right if needed.', 'A node further right than any seen so far moves the right end.', 'Math.max keeps the larger column.', 'The mirror of the line above.', 'Tracking a maximum while scanning.'),
    N(23, 'Queues the left child one column to the left.', 'A left child sits one column left and one row down.', 'col − 1 travels with the child.', 'A null child is skipped so the next row holds only real nodes.', 'Expanding a node with position data.'),
    N(24, 'Queues the right child one column to the right.', 'A right child sits one column right and one row down.', 'col + 1 travels with the child.', 'Left before right keeps the next row in left-to-right order.', 'Expanding the second child.'),
    N(26, 'Goes through each column that has values on this row.', 'Each group must be ordered and then appended to its column.', 'for…of over a Map yields [key, value] pairs.', 'Only columns present on this row are visited.', 'Merging a batch into running totals.'),
    N(27, 'Sorts this row’s values in the column, smallest first.', 'Nodes on the same row and column are ordered by value, not by position.', 'A numeric compare (a − b); a group of one is already sorted.', 'Only ties are sorted, and most groups hold one value.', 'Breaking ties by value.'),
    N(28, 'Opens the column’s list if this is its first row.', 'A column appears the first time a node lands in it.', 'has checks, set stores a new empty list.', 'Lazily creating it avoids guessing the columns in advance.', 'Lazily creating map entries.'),
    N(29, 'Appends this row’s sorted values to the column.', 'Rows are handled top to bottom, so appending keeps each column top to bottom.', 'Spreading pushes every value of the group in order.', 'Appending in row order is why no full sort is needed.', 'Building lists in a known order.'),
    N(31, 'Moves on to the next row.', 'Every node of this row is placed; their children form the next row.', 'queue is replaced by next.', 'Swapping lists avoids shifting one long queue.', 'Advancing a level-by-level walk.'),
    N(33, 'Reads the columns out from leftmost to rightmost.', 'The answer lists columns left to right, and every column between the ends exists.', 'c runs from minCol to maxCol; each get returns that column’s list.', 'Walking the known range avoids sorting the map’s keys.', 'Turning a map with a known key range into an ordered list.'),
    N(34, 'Returns the columns.', 'Each column holds its values top to bottom, ties by value.', 'An empty tree already returned [] on line 11.', 'The same answer as sorting every record, with much less sorting.', 'The end of a grouping procedure.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each node is queued and placed once. Only nodes sharing a row and a column are sorted, which is usually tiny, but a wide tree can pile many nodes into one cell, so the honest worst case is still O(n log n), the same bound as the brute force. The map, the queue and the answer take O(n).' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const out: number[][] = [];
    const visited: number[] = [];
    const cols = new Map<number, number[]>();
    let waiting: number[] = [];
    const colRows = (): number[][] => [...cols.keys()].sort((a, b) => a - b).map((c) => cols.get(c) ?? []);
    const pic = (current: number | null): Viz => w.viz({ current, visited, waiting, output: out.length > 0 ? out : colRows() });
    const mapText = (m: Map<number, number[]>): string => [...m.entries()].map(([c, v]) => `${S(c)}: ${fmtList(v)}`).join('; ');
    t.emit('init', 10, 'out starts empty; until the end the output rows show the column map, leftmost first.', pic(null), [['out', []]]);
    t.emit('empty', 11, w.root === null ? 'root is null: the tree is empty, so return [].' : `root is ${w.label(w.root)}: there is at least one column.`, pic(w.root));
    if (w.root === null) return out;
    t.emit('map', 12, 'cols starts as an empty map from column number to values.', pic(null), [['cols', '{}']]);
    let minCol = 0;
    let maxCol = 0;
    t.emit('range', 13, 'minCol = maxCol = 0: so far only the root’s column is known.', pic(null), [['minCol', 0], ['maxCol', 0]]);
    let queue: Array<[number, number]> = [[w.root, 0]];
    waiting = [w.root];
    t.emit('queue', 14, `The queue starts with [${w.label(w.root)}, column 0]. The waiting row shows it, front first.`, pic(null), [['queue', `[${S(w.val(w.root))}, 0]`]]);
    for (let row = 0; ; row++) {
      t.emit('check', 15, queue.length > 0 ? `Row ${S(row)} has ${S(queue.length)} node(s) waiting.` : 'The queue is empty: every row has been placed.', pic(null));
      if (queue.length === 0) break;
      const rowCells = new Map<number, number[]>();
      t.emit('row', 16, `rowCells starts empty for row ${S(row)}.`, pic(null), [['rowCells', '{}']]);
      const next: Array<[number, number]> = [];
      t.emit('next', 17, `next starts empty; it collects row ${S(row + 1)}.`, pic(null), [['next', []]]);
      for (let i = 0; ; i++) {
        const item = queue[i];
        waiting = [...queue.slice(i + 1).map(([id]) => id), ...next.map(([id]) => id)];
        t.emit('item', 18, item === undefined ? `Every node of row ${S(row)} has been placed.` : `Next on row ${S(row)}: ${w.label(item[0])} in column ${S(item[1])}.`, pic(item?.[0] ?? null));
        if (item === undefined) break;
        const [node, col] = item;
        visited.push(node);
        const fresh = !rowCells.has(col);
        if (fresh) rowCells.set(col, []);
        t.emit('cell', 19, fresh ? `Column ${S(col)} has nothing on this row yet: open an entry.` : `Column ${S(col)} already has a value on this row: ${w.label(node)} shares the cell.`, pic(node));
        rowCells.get(col)?.push(w.val(node));
        t.emit('add', 20, `rowCells now holds ${mapText(rowCells)}.`, pic(node), [['rowCells', mapText(rowCells)]]);
        const lo = Math.min(minCol, col);
        t.emit('min', 21, `minCol = min(${S(minCol)}, ${S(col)}) = ${S(lo)}.`, pic(node), [['minCol', lo]]);
        minCol = lo;
        const hi = Math.max(maxCol, col);
        t.emit('max', 22, `maxCol = max(${S(maxCol)}, ${S(col)}) = ${S(hi)}.`, pic(node), [['maxCol', hi]]);
        maxCol = hi;
        const l = w.left(node);
        if (l !== null) next.push([l, col - 1]);
        waiting = [...queue.slice(i + 1).map(([id]) => id), ...next.map(([id]) => id)];
        t.emit('left', 23, l === null ? `${w.label(node)} has no left child.` : `Queue ${w.label(l)} for the next row, in column ${S(col - 1)}.`, pic(node));
        const r = w.right(node);
        if (r !== null) next.push([r, col + 1]);
        waiting = [...queue.slice(i + 1).map(([id]) => id), ...next.map(([id]) => id)];
        t.emit('right', 24, r === null ? `${w.label(node)} has no right child.` : `Queue ${w.label(r)} for the next row, in column ${S(col + 1)}.`, pic(node));
      }
      const groups = [...rowCells.entries()];
      for (let g = 0; ; g++) {
        const entry = groups[g];
        t.emit('group', 26, entry === undefined ? `Every column of row ${S(row)} has been merged into cols.` : `Column ${S(entry[0])} on row ${S(row)} holds ${fmtList(entry[1])}.`, pic(null));
        if (entry === undefined) break;
        const [col, vals] = entry;
        vals.sort((a, b) => a - b);
        t.emit('sort', 27, vals.length > 1 ? `Tie: ${S(vals.length)} nodes share row ${S(row)} and column ${S(col)}, so order them by value: ${fmtList(vals)}.` : `Only one value here, so sorting ${fmtList(vals)} changes nothing.`, pic(null), [['vals', [...vals]]]);
        const fresh = !cols.has(col);
        if (fresh) cols.set(col, []);
        t.emit('open', 28, fresh ? `Column ${S(col)} is new: give it an empty list in cols.` : `Column ${S(col)} already has a list from a higher row.`, pic(null));
        cols.get(col)?.push(...vals);
        t.emit('merge', 29, `Column ${S(col)} is now ${fmtList(cols.get(col) ?? [])}.`, pic(null), [['cols', mapText(cols)]]);
      }
      queue = next;
      waiting = next.map(([id]) => id);
      t.emit('advance', 31, queue.length > 0 ? `Row ${S(row)} is done: the ${S(queue.length)} queued child(ren) form row ${S(row + 1)}.` : `Row ${S(row)} is done and has no children: next is empty.`, pic(null));
    }
    for (let c = minCol; ; c++) {
      const vals = cols.get(c);
      if (c <= maxCol && vals !== undefined) out.push(vals);
      t.emit('read', 33, c <= maxCol ? `c = ${S(c)}: append column ${S(c)}, ${fmtList(vals ?? [])}.` : `c = ${S(c)} is past maxCol = ${S(maxCol)}: every column is in out.`, pic(null), [['c', c]]);
      if (c > maxCol) break;
    }
    t.emit('return', 34, `Return ${fmtLevels(out)}, the columns from left to right.`, pic(null), [['answer', fmtLevels(out)]]);
    return out;
  },
  oracle: ({ tree }) => {
    // Independent check: every node with its coordinates via an explicit stack, then each column sorted by (row, value).
    const byCol = new Map<number, Array<[number, number]>>();
    const root = rootOf(tree);
    const todo: Array<[TreeNode, number, number]> = root === null ? [] : [[root, 0, 0]];
    for (let top = todo.pop(); top !== undefined; top = todo.pop()) {
      const [n, c, r] = top;
      byCol.set(c, [...(byCol.get(c) ?? []), [r, n.val]]);
      if (n.left !== null) todo.push([n.left, c - 1, r + 1]);
      if (n.right !== null) todo.push([n.right, c + 1, r + 1]);
    }
    return [...byCol.keys()].sort((a, b) => a - b).map((c) => (byCol.get(c) ?? []).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((p) => p[1]));
  },
  format: fmtLevels,
  teaching: {
    statement: 'Give every node a column (the root is column 0, a left child is one column left of its parent, a right child one column right) and a row (its depth). List the columns from leftmost to rightmost; inside a column list values top to bottom, and when two nodes share both row and column, the smaller value first.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 7, 3, 8, 2, 9, 4, 1. Write null alone for an empty tree.',
    outputFormat: 'A list of lists, one per column from left to right. An empty tree gives [].',
    intuition: 'A breadth-first walk already hands out nodes top to bottom, so if each node carries its column, appending to that column’s list keeps it in row order. The only thing left to fix is nodes on the same row and column, which must be ordered by value.',
    bruteForce: 'Record (column, row, value) for every node with any walk, sort all records by those three keys, and cut the sorted list at each column change. O(n log n) time for the full sort, O(n) space.',
    optimal: 'Breadth-first, one row at a time: group the row’s values by column, sort each small group, append it to that column’s list, and track the leftmost and rightmost column so the columns can be read out in order. Worst case still O(n log n), but only real ties are sorted.',
    edgeCases: ['An empty tree gives [] (the original guarantees at least one node).', 'A single node gives [[value]].', 'Two nodes on the same row and column are ordered by value, even if the larger one is further left in the tree.', 'Columns can be negative; the leftmost column comes first.', 'A deeper node can land in the same column as a higher one and comes after it.'],
    mistakes: ['Ordering ties by level-order position instead of by value.', 'Using a depth-first walk and appending directly, which puts deeper nodes before higher ones.', 'Forgetting negative columns when reading the map out (for example starting at 0).', 'Sorting a whole column by value, which breaks the top-to-bottom order.'],
    hints: ['If the root is column 0, what are the columns of its two children?', 'Which traversal gives nodes in top-to-bottom order without any sorting?', 'Which nodes can actually need a tie-break, and by what rule?'],
    interview: 'Define the coordinates first, then the exact ordering rule, including the value tie-break. Offer sort-everything as the simple answer, then the row-by-row map, and be honest that both are O(n log n) in the worst case.',
  },
  examples: [
    { name: 'A tie broken by value', raw: { tree: '7, 3, 8, 2, 9, 4, 1' }, why: 'Nodes 9 and 4 share row 2 and column 0; 4 is smaller so it comes first: [[2], [3], [7, 4, 9], [8], [1]].' },
    { name: 'Deeper ties on the left', raw: { tree: '20, 15, 25, 10, 18, 22, 30, null, 12, 16' }, why: 'Column -1 gets 15 from row 1, then 12 and 16 tied on row 3: [[10], [15, 12, 16], [20, 18, 22], [25], [30]].' },
    { name: 'Zigzag with negatives', raw: { tree: '-5, 6, null, null, 0, 11' }, why: 'The path bends back and forth, so two columns each hold two values: [[6, 11], [-5, 0]].' },
    { name: 'Single node', raw: { tree: '13' }, why: 'One node, one column: [[13]].' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: the answer is [].' },
  ],
};

// ───────────────────────────── 327–328 Top view and bottom view (shared builders) ─────────────────────────────

type ViewKind = 'top' | 'bottom';

/** Brute force of a column view: record every node, sort, keep the first (top) or last (bottom) of each column. */
function viewBrute(kind: ViewKind): Approach<TreeIn, Flat> {
  const top = kind === 'top';
  const pickLine = top
    ? '    if (i === 0 || cells[i][0] !== cells[i - 1][0]) out.push(cells[i][3]);'
    : '    if (i === cells.length - 1 || cells[i][0] !== cells[i + 1][0]) out.push(cells[i][3]);';
  return {
    key: 'brute',
    name: 'Record every node, sort, pick one per column',
    idea: `Walk the tree once and write down (column, row, visit order, value) for every node. Sort all records by column, then row, then visit order, and keep the ${top ? 'first' : 'last'} record of each column: the ${top ? 'highest node, leftmost on a tie' : 'lowest node, rightmost on a tie'}. Clearly correct, but the full sort costs O(n log n).`,
    listing: solveFn(
      'tree',
      BUILD,
      `  const cells = [];
  function walk(node, col, row) {
    if (node === null) return;
    cells.push([col, row, cells.length, node.val]);
    walk(node.left, col - 1, row + 1);
    walk(node.right, col + 1, row + 1);
  }
  walk(root, 0, 0);
  cells.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  const out = [];
  for (let i = 0; i < cells.length; i++) {
${pickLine}
  }
  return out;`,
    ),
    syntaxLines: [BUILD_BRACE, 16, 22, 24],
    notes: [
      fnNote(`lists the ${kind} view of the tree, one value per column from left to right`),
      ...buildNotes(2),
      N(10, 'Starts the list of records, one per node.', `Every node must be placed by column and row before the ${kind} of each column can be found.`, 'Each record is [col, row, visit order, value].', 'Plain arrays sort easily with one compare function.', 'Gathering facts first, choosing later.'),
      N(11, 'Defines walk, which records a node and everything below it.', 'Each node’s column and row follow from its parent’s: one step down, one step left or right.', 'col goes down by 1 to the left and up by 1 to the right; row goes up by 1 either way.', 'A left-first walk also numbers nodes so that, within one row, smaller numbers are further left.', 'Labelling every node with a coordinate.'),
      N(12, 'Stops at an empty subtree.', 'A missing child has nothing to record.', 'Returning at once ends this branch of the walk.', 'Checking here keeps the two calls below unconditional.', 'The base case of a recursive walk.'),
      N(13, 'Records column, row, visit order and value.', `The order number breaks ties between nodes in the same row and column: in a left-first walk it grows from left to right, just as level order does.`, 'cells.length before the push is this node’s visit number.', 'Storing the order explicitly makes the tie rule visible in the sort.', 'Keeping a stable tie-breaker.'),
      N(14, 'Walks into the left subtree, one column left and one row down.', 'A left child sits just left of its parent and one level lower.', 'col − 1 and row + 1 are passed down.', 'Left first is what makes the visit numbers grow left to right within a row.', 'Carrying position information down a tree.'),
      N(15, 'Walks into the right subtree, one column right and one row down.', 'A right child sits just right of its parent and one level lower.', 'col + 1 and row + 1 are passed down.', 'The mirror of the left call.', 'Carrying position information down a tree.'),
      N(17, 'Starts the walk at the root, column 0, row 0.', 'Columns and rows are measured from the root.', 'An empty tree passes null and records nothing.', 'Starting at 0 lets columns go negative to the left, which the sort handles.', 'Kicking off a recursive helper.'),
      N(18, 'Sorts the records by column, then row, then visit order.', `Inside each column the ${top ? 'first' : 'last'} record is then exactly the node seen from the ${kind}.`, 'The compare function falls through to the next key with || when a difference is 0.', 'Sorting all n records is the simple but costly part: O(n log n).', 'Ordering by several keys at once.'),
      N(19, 'Starts the answer list.', 'One value per column will be added, left to right.', 'An array that grows with push.', 'Columns come out in order because the records are sorted by column first.', 'Collecting chosen items.'),
      N(20, 'Goes through the sorted records in order.', `Each column’s ${top ? 'first' : 'last'} record must be spotted.`, 'i runs from 0 to the last record.', 'A plain index lets the test look at a neighbour.', 'Scanning a sorted list.'),
      N(21, top ? 'Keeps a record that starts a new column.' : 'Keeps a record that ends its column.', top ? 'The first record of a column is its highest node (leftmost on a tie), the one seen from above.' : 'The last record of a column is its lowest node (rightmost on a tie), the one seen from below.', top ? 'True for the first record, or when the column differs from the previous record’s.' : 'True for the last record, or when the column differs from the next record’s.', 'Comparing neighbours is enough once the list is sorted.', 'Picking one item per run of a sorted list.'),
      N(23, `Returns the ${kind} view.`, 'Exactly one value per column was kept, left to right.', 'An empty tree has no records and gives [].', 'The same answer as the breadth-first version.', 'The end of a sort-and-pick procedure.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The walk is O(n) and records n cells; sorting them all is O(n log n) and dominates. The records take O(n) space and the recursion O(h).' },
    run({ tree }, t) {
      const w = traceBuild(t, tree);
      const cells: number[][] = [];
      const visited: number[] = [];
      const out: number[] = [];
      let scanning = false;
      const pic = (current: number | null, waiting: ReadonlyArray<number> = []): Viz => w.viz({ current, visited, waiting, output: [scanning ? out : cells.map((c) => c[3] ?? 0)] });
      t.emit('init', 10, 'cells starts empty; the output row lists the recorded values in visiting order.', pic(null), [['cells', []]]);
      traceRecordWalk(t, w, (id, col, row) => {
        const rec = [col, row, cells.length, w.val(id)];
        cells.push(rec);
        visited.push(id);
        return `Record ${cellText(rec)} for ${w.label(id)}: column, row, visit number, value.`;
      }, pic);
      cells.sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0) || (a[1] ?? 0) - (b[1] ?? 0) || (a[2] ?? 0) - (b[2] ?? 0));
      t.emit('sort', 18, cells.length === 0 ? 'No records to sort: the tree is empty.' : `Sort by column, then row, then visit number: ${cells.map(cellText).join(' ')}.`, pic(null), [['cells', cells.map(cellText).join(' ')]]);
      scanning = true;
      t.emit('out', 19, 'out starts empty; the output row now shows it.', pic(null), [['out', []]]);
      for (let i = 0; ; i++) {
        const c = cells[i];
        t.emit('loop', 20, c === undefined ? `i = ${S(i)}: every record has been looked at.` : `i = ${S(i)}: record ${cellText(c)}.`, pic(null), [['i', i]]);
        if (c === undefined) break;
        const nb = top ? cells[i - 1] : cells[i + 1];
        const keep = nb === undefined || nb[0] !== c[0];
        if (keep) out.push(c[3] ?? 0);
        const where = top ? 'first' : 'last';
        t.emit('pick', 21, keep ? `${cellText(c)} is the ${where} record of column ${S(c[0] ?? 0)}: keep ${S(c[3] ?? 0)}; out = ${fmtList(out)}.` : `${cellText(c)} is not the ${where} record of column ${S(c[0] ?? 0)}: it is hidden from the ${kind}.`, pic(null), [['out', [...out]]]);
      }
      t.emit('return', 23, `Return ${fmtList(out)}, the ${kind} view from left to right.`, pic(null), [['answer', [...out]]]);
      return out;
    },
  };
}

/** The optimal parts of a column view: breadth-first with a column map (and a head index as the queue front). */
function viewOptimal(kind: ViewKind): Pick<AlgorithmDef<TreeIn, Flat>, 'listing' | 'syntaxLines' | 'notes' | 'complexity' | 'run'> {
  const top = kind === 'top';
  const setLine = top ? '    if (!view.has(col)) view.set(col, node.val);' : '    view.set(col, node.val);';
  return {
    listing: solveFn(
      'tree',
      BUILD,
      `  const out = [];
  if (root === null) return out;
  const view = new Map();
  let minCol = 0, maxCol = 0;
  const queue = [[root, 0]];
  for (let head = 0; head < queue.length; head++) {
    const [node, col] = queue[head];
${setLine}
    minCol = Math.min(minCol, col);
    maxCol = Math.max(maxCol, col);
    if (node.left !== null) queue.push([node.left, col - 1]);
    if (node.right !== null) queue.push([node.right, col + 1]);
  }
  for (let c = minCol; c <= maxCol; c++) out.push(view.get(c));
  return out;`,
    ),
    syntaxLines: [BUILD_BRACE, 22, 25],
    notes: [
      fnNote(`lists the ${kind} view of the tree, one value per column from left to right`),
      ...buildNotes(2),
      N(10, 'Starts the answer list.', 'One value per column will be added at the end, left to right.', 'Filled on line 23 from the column map.', 'Keeping the answer separate from the map makes the final order explicit.', 'Producing ordered output from a map.'),
      N(11, 'Returns [] at once for an empty tree.', 'With no root there are no columns to look down on.', 'The early return hands back the empty out.', 'Checking first keeps a null out of the queue.', 'The guard at the top of every breadth-first walk.'),
      N(12, `Creates the map from column number to the node seen from the ${kind}.`, 'Each column contributes exactly one value to the answer.', 'A Map accepts negative keys such as -2 directly.', 'One entry per column, updated in place, with no sorting.', 'Keeping one winner per group.'),
      N(13, 'Tracks the leftmost and rightmost column seen.', 'Columns are consecutive whole numbers, so knowing both ends lists them in order.', 'Both start at 0, the root’s column, and widen as nodes are met.', 'Two numbers replace sorting the map’s keys.', 'Keeping a running range.'),
      N(14, 'Starts the queue with the root in column 0.', `Breadth-first order meets nodes top to bottom and, within a row, left to right: exactly the order that decides the ${kind} view.`, 'Each entry is a pair [node, column].', 'Carrying the column in the queue means no separate lookup is needed.', 'Breadth-first search that carries extra data per node.'),
      N(15, 'Walks the queue with a moving front index.', 'Each node is taken once, in the order it was queued.', 'head only moves forward; new children are pushed at the back, so the loop runs until head passes the end.', 'A head index takes the front in O(1), unlike shift, which moves the whole array.', 'A queue on a plain array.'),
      N(16, 'Takes the node at the front with its column.', 'Nodes come out in level order.', 'Destructuring splits the pair into node and col.', 'Reading by index leaves the array untouched, which is all a queue needs here.', 'Dequeuing in breadth-first search.'),
      N(17, top ? 'Keeps the node only if its column has none yet.' : 'Makes this node the column’s current answer.', top ? 'The first node met in a column is the highest one (leftmost on a tie), so it hides the rest.' : 'Every later node in a column is lower, or further right on the same row, so the last one met is seen from below.', top ? 'has checks for an earlier node; set stores the value only for a new column.' : 'set overwrites any earlier value for this column.', top ? 'First-wins needs only the has test; no row numbers are stored.' : 'Last-wins needs no test at all; level order already gives the right final winner.', top ? 'Keeping the first item of each group.' : 'Keeping the last item of each group.'),
      N(18, 'Widens the range to the left if needed.', 'A node further left than any seen so far moves the left end.', 'Math.min keeps the smaller column.', 'One comparison per node keeps the range exact.', 'Tracking a minimum while scanning.'),
      N(19, 'Widens the range to the right if needed.', 'A node further right than any seen so far moves the right end.', 'Math.max keeps the larger column.', 'The mirror of the line above.', 'Tracking a maximum while scanning.'),
      N(20, 'Queues the left child one column to the left.', 'A left child sits one column left and one row down.', 'col − 1 travels with the child.', 'Left before right keeps each row in left-to-right order.', 'Expanding a node with position data.'),
      N(21, 'Queues the right child one column to the right.', 'A right child sits one column right and one row down.', 'col + 1 travels with the child.', 'A null child is skipped so the queue holds only real nodes.', 'Expanding the second child.'),
      N(23, 'Reads the columns out from leftmost to rightmost.', 'The answer lists one value per column, left to right, and every column between the ends exists.', 'c runs from minCol to maxCol; each get returns that column’s value.', 'Walking the known range avoids sorting the map’s keys.', 'Turning a map with a known key range into an ordered list.'),
      N(24, `Returns the ${kind} view.`, 'One value per column, left to right.', 'An empty tree already returned [] on line 11.', 'No sorting was needed anywhere, so the whole method is linear.', 'The end of a breadth-first procedure.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is queued and read once, and each column is read out once; no sorting is needed because level order already decides the winner. The queue and the map take O(n) space.' },
    run({ tree }, t) {
      const w = traceBuild(t, tree);
      const out: number[] = [];
      const visited: number[] = [];
      const view = new Map<number, number>();
      const queue: Array<[number, number]> = [];
      let head = 0;
      let reading = false;
      const viewRow = (): number[] => [...view.keys()].sort((a, b) => a - b).map((c) => view.get(c) ?? 0);
      const pic = (current: number | null): Viz => w.viz({ current, visited, waiting: queue.slice(head + (current === null ? 0 : 1)).map(([id]) => id), output: [reading ? out : viewRow()] });
      const mapText = (): string => [...view.keys()].sort((a, b) => a - b).map((c) => `${S(c)}: ${S(view.get(c) ?? 0)}`).join('; ');
      t.emit('init', 10, 'out starts empty; until the end the output row shows the column map, leftmost first.', pic(null), [['out', []]]);
      t.emit('empty', 11, w.root === null ? 'root is null: the tree is empty, so return [].' : `root is ${w.label(w.root)}: there is at least one column.`, pic(w.root));
      if (w.root === null) return out;
      t.emit('map', 12, `view starts as an empty map from column to the node seen from the ${kind}.`, pic(null), [['view', '{}']]);
      let minCol = 0;
      let maxCol = 0;
      t.emit('range', 13, 'minCol = maxCol = 0: so far only the root’s column is known.', pic(null), [['minCol', 0], ['maxCol', 0]]);
      queue.push([w.root, 0]);
      t.emit('queue', 14, `The queue starts with [${w.label(w.root)}, column 0]. The waiting row shows it, front first.`, pic(null));
      for (;;) {
        const go = head < queue.length;
        t.emit('check', 15, go ? `head = ${S(head)}: ${S(queue.length - head)} node(s) still waiting.` : `head = ${S(head)} has passed the last queued node: the walk is over.`, pic(null), [['head', head]]);
        if (!go) break;
        const [node, col]: [number, number] = queue[head] ?? [0, 0];
        visited.push(node);
        t.emit('take', 16, `Take ${w.label(node)} in column ${S(col)}.`, pic(node), [['node', w.val(node)], ['col', col]]);
        const before = view.get(col);
        if (!top || before === undefined) view.set(col, w.val(node));
        const said = before === undefined
          ? `Column ${S(col)} has no node yet: ${w.label(node)} is its ${top ? 'top' : 'lowest so far'}.`
          : top
            ? `Column ${S(col)} already shows ${S(before)} from above: ${w.label(node)} is hidden under it.`
            : `${w.label(node)} comes later in level order than ${S(before)}, so it replaces it as column ${S(col)}’s bottom.`;
        t.emit('set', 17, said, pic(node), [['view', mapText()]]);
        const lo = Math.min(minCol, col);
        t.emit('min', 18, `minCol = min(${S(minCol)}, ${S(col)}) = ${S(lo)}.`, pic(node), [['minCol', lo]]);
        minCol = lo;
        const hi = Math.max(maxCol, col);
        t.emit('max', 19, `maxCol = max(${S(maxCol)}, ${S(col)}) = ${S(hi)}.`, pic(node), [['maxCol', hi]]);
        maxCol = hi;
        const l = w.left(node);
        if (l !== null) queue.push([l, col - 1]);
        t.emit('left', 20, l === null ? `${w.label(node)} has no left child.` : `Queue ${w.label(l)} in column ${S(col - 1)}.`, pic(node));
        const r = w.right(node);
        if (r !== null) queue.push([r, col + 1]);
        t.emit('right', 21, r === null ? `${w.label(node)} has no right child.` : `Queue ${w.label(r)} in column ${S(col + 1)}.`, pic(node));
        head++;
      }
      reading = true;
      for (let c = minCol; ; c++) {
        const v = view.get(c);
        if (c <= maxCol && v !== undefined) out.push(v);
        t.emit('read', 23, c <= maxCol ? `c = ${S(c)}: column ${S(c)} shows ${S(v ?? 0)}; out = ${fmtList(out)}.` : `c = ${S(c)} is past maxCol = ${S(maxCol)}: every column is in out.`, pic(null), [['c', c]]);
        if (c > maxCol) break;
      }
      t.emit('return', 24, `Return ${fmtList(out)}, the ${kind} view from left to right.`, pic(null), [['answer', [...out]]]);
      return out;
    },
  };
}

/** Independent check for both views: plain level order with a [row, value] best per column. */
function viewOracle(tree: ReadonlyArray<number | null>, kind: ViewKind): Flat {
  const best = new Map<number, number>();
  let level: Array<[TreeNode, number]> = [];
  const root = rootOf(tree);
  if (root !== null) level = [[root, 0]];
  while (level.length > 0) {
    for (const [n, c] of level) if (kind === 'bottom' || !best.has(c)) best.set(c, n.val);
    level = level.flatMap(([n, c]): Array<[TreeNode, number]> => [...(n.left === null ? [] : [[n.left, c - 1] as [TreeNode, number]]), ...(n.right === null ? [] : [[n.right, c + 1] as [TreeNode, number]])]);
  }
  return [...best.keys()].sort((a, b) => a - b).map((c) => best.get(c) ?? 0);
}

// ───────────────────────────── 327 Top view ─────────────────────────────

export const treeTopView: AlgorithmDef<TreeIn, Flat> = {
  id: 'tree-top-view',
  title: 'Top view of a binary tree',
  source: credit(180, 'Top View of BT', 327, 'top-view-of-bt'),
  family: 'tree',
  catalogueIds: ['t0180'],
  optimalName: 'Breadth-first with a column map (first node wins)',
  approaches: [viewBrute('top')],
  ...treeInput('The original allows up to 10^4 nodes from -1000 to 1000 and guarantees at least one.'),
  ...viewOptimal('top'),
  oracle: ({ tree }) => viewOracle(tree, 'top'),
  format: fmtList,
  teaching: {
    statement: 'Picture the tree from above. Give the root column 0, a left child one column left of its parent and a right child one column right. In each column only the highest node can be seen (if two share the highest row, the one further left). List the visible values from the leftmost column to the rightmost.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 12, 5, 9, null, 7, null, 15. Write null alone for an empty tree.',
    outputFormat: 'One list: the value seen from above in each column, leftmost column first. An empty tree gives [].',
    intuition: 'Level order meets every column’s highest node before any lower node in that column, and within a row it goes left to right. So the first node a breadth-first walk meets in a column is exactly the one seen from above.',
    bruteForce: 'Record (column, row, visit order, value) for every node, sort the records, and keep the first record of each column. O(n log n) time because of the sort, O(n) space.',
    optimal: 'Breadth-first with each node carrying its column; store a value only the first time a column appears, and track the leftmost and rightmost columns to read them out in order. O(n) time, O(n) space.',
    edgeCases: ['An empty tree gives [] (the original guarantees at least one node).', 'A single node is the whole view.', 'A deep node can still be seen if it is the first node in its column, however far down it is.', 'Columns can be negative; the leftmost one comes first.'],
    mistakes: ['Using a depth-first walk and keeping the first node met, which can pick a deeper node over a higher one.', 'Overwriting the column on every node, which gives the bottom view instead.', 'Printing the map in insertion order instead of column order.'],
    hints: ['Number the columns. What column does each child get?', 'Which traversal reaches the highest node of every column first?', 'How do you list the columns left to right without sorting?'],
    interview: 'Define columns, say the tie rule, then give breadth-first with first-wins in a map plus the min/max column range: O(n). Mention that a depth-first version must also store each node’s row to compare heights.',
  },
  examples: [
    { name: 'Lower nodes hidden', raw: { tree: '12, 5, 9, null, 7, null, 15, 1, 6, 11' }, why: 'Node 7 is under 12, and 1, 6 and 11 are under 5 and 9: [5, 12, 9, 15].' },
    { name: 'Deep but visible', raw: { tree: '3, 1, null, null, 2, null, 5, null, 8' }, why: 'Nodes 5 and 8 are deep, but nothing sits above them in their columns: [1, 3, 5, 8].' },
    { name: 'Negative values', raw: { tree: '4, -2, 6, -7, 0, null, null, null, -1' }, why: 'Node -1 lies under -2 and node 0 under 4: [-7, -2, 4, 6].' },
    { name: 'Single node', raw: { tree: '0' }, why: 'One node is the whole view: [0].' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: the view is [].' },
  ],
};

// ───────────────────────────── 328 Bottom view ─────────────────────────────

export const treeBottomView: AlgorithmDef<TreeIn, Flat> = {
  id: 'tree-bottom-view',
  title: 'Bottom view of a binary tree',
  source: credit(113, 'Bottom view of BT', 328, 'bottom-view-of-bt'),
  family: 'tree',
  catalogueIds: ['t0113'],
  optimalName: 'Breadth-first with a column map (last node wins)',
  approaches: [viewBrute('bottom')],
  ...treeInput('The original allows up to 10^4 nodes from -1000 to 1000 and guarantees at least one.'),
  ...viewOptimal('bottom'),
  oracle: ({ tree }) => viewOracle(tree, 'bottom'),
  format: fmtList,
  teaching: {
    statement: 'Picture the tree from below. Give the root column 0, a left child one column left of its parent and a right child one column right. In each column only the lowest node can be seen; if two nodes share the lowest row, the one that comes later in level order (further right) is seen. List the visible values from the leftmost column to the rightmost.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 12, 5, 9, null, 7, null, 15. Write null alone for an empty tree.',
    outputFormat: 'One list: the value seen from below in each column, leftmost column first. An empty tree gives [].',
    intuition: 'Level order meets the nodes of a column from top to bottom, and within a row from left to right. So the last node a breadth-first walk meets in a column is the lowest one, and on a tie the later one: exactly the node seen from below.',
    bruteForce: 'Record (column, row, visit order, value) for every node, sort the records, and keep the last record of each column. O(n log n) time because of the sort, O(n) space.',
    optimal: 'Breadth-first with each node carrying its column; overwrite the column’s value on every node, so the last one met stays. Track the leftmost and rightmost columns to read them out in order. O(n) time, O(n) space.',
    edgeCases: ['An empty tree gives [] (the original guarantees at least one node).', 'A single node is the whole view.', 'Two nodes on the same lowest row and column: the later one in level order is kept.', 'A column holding only a high node still shows that node from below.'],
    mistakes: ['Keeping the first node of a column, which gives the top view.', 'Using a depth-first walk and overwriting, which can let a shallow right-side node replace a deeper left-side one.', 'Breaking a same-row tie in favour of the earlier node.'],
    hints: ['Number the columns. What column does each child get?', 'In level order, which node of a column is met last?', 'Why does a plain overwrite already handle the tie rule?'],
    interview: 'Define columns and the tie rule, then give breadth-first with last-wins in a map plus the min/max column range: O(n). Contrast with the top view (first-wins) and explain why depth-first needs stored rows.',
  },
  examples: [
    { name: 'A tie on the lowest row', raw: { tree: '12, 5, 9, null, 7, null, 15, 1, 6, 11' }, why: 'Nodes 6 and 11 share column 1 on the lowest row; 11 comes later in level order: [1, 7, 11, 15].' },
    { name: 'Deep chain', raw: { tree: '3, 1, null, null, 2, null, 5, null, 8' }, why: 'Node 2 sits below 3 in column 0, while 5 and 8 have columns to themselves: [1, 2, 5, 8].' },
    { name: 'Negative values', raw: { tree: '4, -2, 6, -7, 0, null, null, null, -1' }, why: 'Node -1 hides -2 and node 0 hides 4 from below: [-7, -1, 0, 6].' },
    { name: 'Single node', raw: { tree: '0' }, why: 'One node is the whole view: [0].' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: the view is [].' },
  ],
};

// ───────────────────────────── 329 Right view ─────────────────────────────

const rightViewBrute: Approach<TreeIn, Flat> = {
  key: 'brute',
  name: 'Record every node’s depth, keep the last per depth',
  idea: 'Walk the tree left first and write down (depth, value) for every node. In that order the nodes of one depth appear from left to right, so scanning the records and overwriting out[depth] leaves the rightmost node of each depth. O(n) time, but it stores a record for every node: O(n) extra space.',
  listing: solveFn(
    'tree',
    BUILD,
    `  const seen = [];
  function walk(node, depth) {
    if (node === null) return;
    seen.push([depth, node.val]);
    walk(node.left, depth + 1);
    walk(node.right, depth + 1);
  }
  walk(root, 0);
  const out = [];
  for (const [depth, val] of seen) {
    out[depth] = val;
  }
  return out;`,
  ),
  syntaxLines: [BUILD_BRACE, 16, 21, 23],
  notes: [
    fnNote('lists the values seen from the right side of the tree, top to bottom'),
    ...buildNotes(2),
    N(10, 'Starts the list of (depth, value) records.', 'Every node is recorded first; the visible ones are chosen afterwards.', 'Each record is a pair [depth, value].', 'Recording everything is simple but costs memory for every node.', 'Gathering facts first, choosing later.'),
    N(11, 'Defines walk, which records a node and everything below it.', 'Each node’s depth is one more than its parent’s.', 'depth is passed down and grows by one per step.', 'Left first means nodes of the same depth are recorded from left to right.', 'Labelling every node with its depth.'),
    N(12, 'Stops at an empty subtree.', 'A missing child has nothing to record.', 'Returning at once ends this branch of the walk.', 'Checking here keeps the two calls below unconditional.', 'The base case of a recursive walk.'),
    N(13, 'Records this node’s depth and value.', 'The scan below needs every node’s depth to find the rightmost one per depth.', 'push appends [depth, node.val].', 'Keeping the value with the depth makes the scan a single loop.', 'Turning a tree into a list of facts.'),
    N(14, 'Walks into the left subtree, one level deeper.', 'Left nodes of a depth must be recorded before right ones.', 'depth + 1 is passed down.', 'Left before right is what makes "last record per depth" mean "rightmost".', 'Visiting children in a fixed order.'),
    N(15, 'Walks into the right subtree, one level deeper.', 'Its nodes are recorded after everything to their left at the same depth.', 'depth + 1 is passed down.', 'The second call, so right-side nodes come later.', 'Visiting children in a fixed order.'),
    N(17, 'Starts the walk at the root, depth 0.', 'Depths are counted from the root.', 'An empty tree passes null and records nothing.', 'Depth 0 lines up with index 0 of the answer.', 'Kicking off a recursive helper.'),
    N(18, 'Starts the answer: one slot per depth.', 'Slot d will hold the value seen from the right at depth d.', 'Slots are filled by index below.', 'Depths run 0, 1, 2, … with no gaps, so the array ends up dense.', 'Indexing results by a small whole number.'),
    N(19, 'Goes through the records in the order they were made.', 'Within a depth that order is left to right.', 'for…of with destructuring gives depth and value.', 'One pass over n records.', 'Scanning a list once.'),
    N(20, 'Writes the value into its depth’s slot, overwriting any earlier one.', 'The last record of a depth is its rightmost node, the one seen from the right.', 'Assignment by index replaces the previous value.', 'Overwriting needs no comparison: order does the work.', 'Keeping the last item of each group.'),
    N(22, 'Returns the right view.', 'Each depth now holds its rightmost value, top to bottom.', 'An empty tree has no records and gives [].', 'The same answer as the right-first walk.', 'The end of a record-and-scan procedure.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The walk and the scan each touch every node once. The records hold all n nodes, which is the extra space the right-first walk avoids; the recursion adds O(h).' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const seen: Array<[number, number]> = [];
    const out: number[] = [];
    const visited: number[] = [];
    const frames: number[] = [];
    let scanning = false;
    const pic = (current: number | null): Viz => w.viz({ current, visited, waiting: topFirst(frames), output: [scanning ? out : seen.map((s) => s[1])] });
    const recText = (): string => seen.map((s) => `(${s.join(', ')})`).join(' ');
    t.emit('init', 10, 'seen starts empty; the output row lists recorded values in visiting order.', pic(null), [['seen', []]]);
    t.emit('define', 11, 'walk(node, depth) is defined: it records every node with its depth, left side first.', pic(null));
    t.emit('call', 17, `Start the walk at the root, ${w.label(w.root)}, depth 0. The waiting row is the call stack, innermost first.`, pic(w.root));
    const walk = (id: number | null, depth: number): void => {
      if (id === null) {
        t.emit('base', 12, 'walk(null): an empty subtree has nothing to record, so return.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('enter', 12, `walk(${w.label(id)}, depth ${S(depth)}): a real node.`, pic(id), [['depth', depth]]);
      seen.push([depth, w.val(id)]);
      visited.push(id);
      t.emit('record', 13, `Record (${S(depth)}, ${S(w.val(id))}) for ${w.label(id)}.`, pic(id), [['seen', recText()]]);
      t.emit('recurse', 14, `Go left from ${w.label(id)} to depth ${S(depth + 1)}.`, pic(id));
      walk(w.left(id), depth + 1);
      t.emit('recurse', 15, `Go right from ${w.label(id)} to depth ${S(depth + 1)}.`, pic(id));
      walk(w.right(id), depth + 1);
      frames.pop();
    };
    walk(w.root, 0);
    scanning = true;
    t.emit('out', 18, 'out starts empty; the output row now shows it.', pic(null), [['out', []]]);
    for (let i = 0; ; i++) {
      const rec = seen[i];
      t.emit('loop', 19, rec === undefined ? 'Every record has been scanned.' : `Record ${S(i + 1)} of ${S(seen.length)}: depth ${S(rec[0])}, value ${S(rec[1])}.`, pic(null));
      if (rec === undefined) break;
      const before = out[rec[0]];
      out[rec[0]] = rec[1];
      t.emit('write', 20, before === undefined ? `Depth ${S(rec[0])} is empty: write ${S(rec[1])}; out = ${fmtList(out)}.` : `Overwrite depth ${S(rec[0])}: ${S(before)} is to the left of ${S(rec[1])}; out = ${fmtList(out)}.`, pic(null), [['out', [...out]]]);
    }
    t.emit('return', 22, `Return ${fmtList(out)}, the right view from top to bottom.`, pic(null), [['answer', [...out]]]);
    return out;
  },
};

export const treeRightView: AlgorithmDef<TreeIn, Flat> = {
  id: 'tree-right-view',
  title: 'Right view of a binary tree',
  source: credit(56, 'Right/Left View of BT', 329, 'right-left-view-of-bt'),
  family: 'tree',
  catalogueIds: ['t0056'],
  optimalName: 'Right-first depth-first walk, first node per depth',
  approaches: [rightViewBrute],
  ...treeInput('The original allows up to 10^4 nodes from -1000 to 1000 and guarantees at least one.'),
  listing: solveFn(
    'tree',
    BUILD,
    `  const out = [];
  function walk(node, depth) {
    if (node === null) return;
    if (depth === out.length) out.push(node.val);
    walk(node.right, depth + 1);
    walk(node.left, depth + 1);
  }
  walk(root, 0);
  return out;`,
  ),
  syntaxLines: [BUILD_BRACE, 16, 19],
  notes: [
    fnNote('lists the values seen from the right side of the tree, top to bottom'),
    ...buildNotes(2),
    N(10, 'Starts the answer: one value per depth, top first.', 'Its length also tells the walk how many depths already have their value.', 'out[d] will hold the node seen from the right at depth d.', 'Using the answer’s length as the "done" marker needs no extra set or map.', 'Letting the output double as bookkeeping.'),
    N(11, 'Defines walk, which visits a node and everything below it.', 'Each node’s depth is one more than its parent’s.', 'depth is passed down and grows by one per step.', 'A right-first walk reaches the rightmost node of every depth before any other node of that depth.', 'Depth-first search with a depth counter.'),
    N(12, 'Stops at an empty subtree.', 'A missing child has nothing to show.', 'Returning at once ends this branch of the walk.', 'Checking here keeps the two calls below unconditional.', 'The base case of a recursive walk.'),
    N(13, 'Adds the node if it is the first one reached at its depth.', 'Going right first, the first node reached at any depth is the rightmost one there.', 'out.length equals the number of depths already filled; a match means this depth is new.', 'One comparison replaces storing and scanning every node.', 'The first-visit trick for tree views.'),
    N(14, 'Walks into the right subtree first, one level deeper.', 'Right-side nodes must claim each depth before anything to their left.', 'depth + 1 is passed down.', 'Swapping the usual left-then-right order is the whole trick.', 'Visiting children in a chosen order.'),
    N(15, 'Then walks into the left subtree, one level deeper.', 'The left side can still be seen at depths the right side never reaches.', 'depth + 1 is passed down; line 13 skips depths already filled.', 'Visiting the left side is still needed: it may go deeper.', 'Visiting the second child.'),
    N(17, 'Starts the walk at the root, depth 0.', 'The root is always the first node seen from the right.', 'An empty tree passes null and out stays [].', 'Depth 0 lines up with index 0 of the answer.', 'Kicking off a recursive helper.'),
    N(18, 'Returns the right view.', 'Each depth got exactly one value, the first one reached going right first.', 'An empty tree gives [].', 'No scan or clean-up is needed afterwards.', 'The end of a recursive collection.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Every node is visited once with one comparison. Apart from the answer (one value per depth), the only memory is the call stack, at most the height h. A level-order version is also O(n) but its queue can hold a whole level, O(w).' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const out: number[] = [];
    const visited: number[] = [];
    const frames: number[] = [];
    const pic = (current: number | null): Viz => w.viz({ current, visited, waiting: topFirst(frames), output: [out] });
    t.emit('init', 10, 'out starts empty; its length counts the depths that already have a value.', pic(null), [['out', []]]);
    t.emit('define', 11, 'walk(node, depth) is defined: it visits the right side before the left.', pic(null));
    t.emit('call', 17, `Start the walk at the root, ${w.label(w.root)}, depth 0. The waiting row is the call stack, innermost first.`, pic(w.root));
    const walk = (id: number | null, depth: number): void => {
      if (id === null) {
        t.emit('base', 12, 'walk(null): an empty subtree shows nothing, so return.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('enter', 12, `walk(${w.label(id)}, depth ${S(depth)}): a real node.`, pic(id), [['depth', depth], ['out.length', out.length]]);
      const first = depth === out.length;
      if (first) {
        out.push(w.val(id));
        visited.push(id);
      }
      t.emit('check', 13, first ? `depth ${S(depth)} equals out.length: ${w.label(id)} is the first node reached at this depth, so it is seen. out = ${fmtList(out)}.` : `depth ${S(depth)} already shows ${S(out[depth] ?? 0)}: ${w.label(id)} is hidden behind it.`, pic(id), [['out', [...out]]]);
      t.emit('recurse', 14, `Go right first from ${w.label(id)} to depth ${S(depth + 1)}.`, pic(id));
      walk(w.right(id), depth + 1);
      t.emit('recurse', 15, `Now go left from ${w.label(id)} to depth ${S(depth + 1)}.`, pic(id));
      walk(w.left(id), depth + 1);
      frames.pop();
    };
    walk(w.root, 0);
    t.emit('return', 18, `Return ${fmtList(out)}, the right view from top to bottom.`, pic(null), [['answer', [...out]]]);
    return out;
  },
  oracle: ({ tree }) => {
    // Independent check: plain level order, keeping the last value of every level.
    const out: number[] = [];
    const root = rootOf(tree);
    let level: TreeNode[] = root === null ? [] : [root];
    while (level.length > 0) {
      out.push(level[level.length - 1]?.val ?? 0);
      level = level.flatMap((n) => [n.left, n.right].filter((c): c is TreeNode => c !== null));
    }
    return out;
  },
  format: fmtList,
  teaching: {
    statement: 'Stand to the right of a binary tree and look at it. At every depth you can see only the rightmost node. List the values you see, from the root’s level down to the deepest level.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 9, 4, 6, -3, 8, null, null, 5. Write null alone for an empty tree.',
    outputFormat: 'One list with one value per depth, top to bottom. An empty tree gives [].',
    intuition: 'If you always go right before left, the first node you reach at any depth is the rightmost one at that depth. The answer list’s length tells you whether a depth has been reached before.',
    bruteForce: 'Record (depth, value) for every node in a left-first walk, then scan the records and overwrite out[depth] each time, so the last (rightmost) node of each depth stays. O(n) time, O(n) extra space for the records.',
    optimal: 'A right-first depth-first walk that adds a node exactly when its depth equals the answer’s current length. O(n) time, O(h) extra space for the call stack.',
    edgeCases: ['An empty tree gives [] (the original guarantees at least one node).', 'A single node gives just its value.', 'A left-leaning tree is fully visible from the right: every node is the only one at its depth.', 'The left subtree can still show nodes at depths the right subtree never reaches.'],
    mistakes: ['Only following right children, which misses deeper nodes on the left side.', 'Going left first with the first-visit rule, which gives the left view instead.', 'Recording a node when depth > out.length instead of equal, or checking against a stale depth.'],
    hints: ['How many values does the answer have compared with the height of the tree?', 'In which order should children be visited so the rightmost node of a depth is met first?', 'How can the answer itself tell you whether a depth already has its value?'],
    interview: 'The title on the sheet says right/left, but the problem asks for the right view only. Give the right-first walk with the length check (O(n), O(h)), mention the level-order version (last node of each level), and note that swapping the two calls gives the left view.',
  },
  examples: [
    { name: 'Left side shows through', raw: { tree: '9, 4, 6, -3, 8, null, null, 5' }, why: 'The right subtree is short, so depths 2 and 3 are seen from the left subtree: [9, 6, 8, 5].' },
    { name: 'Full tree', raw: { tree: '7, 1, 2, 3, 4, 5, 6' }, why: 'Every depth is complete, so the right edge is the whole view: [7, 2, 6].' },
    { name: 'Left chain, repeated values', raw: { tree: '-4, -4, null, 0' }, why: 'Each depth has one node, so all of them are seen, repeats included: [-4, -4, 0].' },
    { name: 'Single node', raw: { tree: '5' }, why: 'One node, one depth: [5].' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: the view is [].' },
  ],
};
