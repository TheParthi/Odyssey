import { err, intValue } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed } from '../../types.js';
import {
  BUILD,
  BUILD_BRACE,
  N,
  TREE_HINT,
  type Level,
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
} from './kit.js';
import { tufCredit, tufPage } from '../sources.js';
import { xArticle } from '../rest-a/x-articles.js';

/**
 * The Odyssey Sheet's first binary-search-tree problems (positions 344–350): search, floor and
 * ceil, minimum and maximum, insert, delete, k-th smallest and largest, and the BST check. Every
 * listing builds its tree with the kit's BUILD lines 2–9. Except for the BST check (which takes
 * any binary tree), the input must already be a binary search tree with distinct values: `parse`
 * refuses anything else, as the original's constraints promise.
 *
 * Problems whose answer is a tree (search, insert, delete) return it written level by level with
 * the WRITE snippet below, so the code on screen produces exactly what is printed.
 */

const S = String;
const nonNull = (ids: ReadonlyArray<number | null>): number[] => ids.filter((v): v is number => v !== null);

// ───────────────────────────── text ─────────────────────────────

const BST_HINT = 'A binary search tree, level by level, null (or #) for a missing child: 20, 9, 31, 4, 14. Left side smaller, right side larger, no repeats. Up to 15 nodes, -99 to 99.';

/** A level array printed with brackets: `[9, 4, 14, null, null, 11]`, `[]` when empty. */
const fmtLevel = (o: ReadonlyArray<number | null>): string => `[${o.map((v) => (v === null ? 'null' : S(v))).join(', ')}]`;

/** Inorder values of a node tree (oracle helper). */
function inorderOf(root: TreeNode | null): number[] {
  return root === null ? [] : [...inorderOf(root.left), root.val, ...inorderOf(root.right)];
}

/** True when the level array is a binary search tree with distinct values (inorder strictly rises). */
function isBstLevel(tree: ReadonlyArray<number | null>): boolean {
  const vals = inorderOf(rootOf(tree));
  return vals.every((v, i) => i === 0 || (vals[i - 1] ?? v) < v);
}

/** The `tree` field, which must be a BST with distinct values. */
function parseBst(raw: Readonly<Record<string, string>>, min = 1, max = 15): Parsed<Level> {
  const tree = parseTree(raw, { min, max });
  if (!tree.ok) return tree;
  if (!isBstLevel(tree.input)) return err('tree', 'That is not a binary search tree with distinct values: everything in a node’s left subtree must be smaller than it, everything in its right subtree larger, and no value may repeat.');
  return tree;
}

/** A random BST built by inserting distinct values as leaves; sometimes sorted input, which makes a chain. */
function randomBst(rand: () => number, min = 1, max = 15, positive = false): { text: string; values: number[] } {
  const n = randInt(rand, min, max);
  const small = rand() < 0.5;
  const lo = small || positive ? 1 : -99;
  const hi = small ? 40 : 99;
  const values: number[] = [];
  while (values.length < n) {
    const v = randInt(rand, lo, hi);
    if (!values.includes(v)) values.push(v);
  }
  const shape = rand();
  const order = shape < 0.12 ? [...values].sort((a, b) => a - b) : shape < 0.24 ? [...values].sort((a, b) => b - a) : values;
  let root: TreeNode | null = null;
  for (const v of order) {
    const node: TreeNode = { val: v, left: null, right: null };
    if (root === null) {
      root = node;
      continue;
    }
    let cur: TreeNode = root;
    for (;;) {
      const side = v < cur.val ? 'left' : 'right';
      const next: TreeNode | null = cur[side];
      if (next === null) {
        cur[side] = node;
        break;
      }
      cur = next;
    }
  }
  const level = levelArray(root);
  return { text: level.length === 0 ? 'null' : level.map((v) => (v === null ? 'null' : S(v))).join(', '), values };
}

/** A whole-number field from -99 to 99. */
function valueField(raw: Readonly<Record<string, string>>, field: string): Parsed<number> {
  return intValue(raw[field], field, -99, 99);
}

/** A value for a generated query: usually one in the tree, sometimes any number. */
function pickQuery(rand: () => number, values: ReadonlyArray<number>): number {
  return rand() < 0.6 && values.length > 0 ? (values[randInt(rand, 0, values.length - 1)] ?? 0) : randInt(rand, -99, 99);
}

// ───────────────────────────── the WRITE snippet ─────────────────────────────

/** Writes the tree under `start` level by level and returns it (9 lines; the seventh is a brace). */
function writeLines(start: string): string {
  return `  const out = [];
  const queue = ${start} === null ? [] : [${start}];
  while (queue.length > 0) {
    const n = queue.shift();
    out.push(n === null ? null : n.val);
    if (n !== null) queue.push(n.left, n.right);
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out;`;
}

/** The listing line WRITE's closing brace lands on, when WRITE starts on line `at`. */
const writeBrace = (at: number): number => at + 6;

function writeNotes(at: number, start: string): LineNote[] {
  return [
    N(at, 'Starts the answer: the tree written level by level.', 'The answer is a tree, and a tree is printed the same way it was typed in: level by level.', 'out will hold one entry per slot, a value or null for a missing child.', 'Writing the result as a flat list makes it easy to print and to compare.', 'Returning any tree from a function whose output must be shown as text.'),
    N(at + 1, `Starts a queue holding ${start}, or nothing when ${start} is null.`, 'A queue hands out nodes in the order they were added, which is exactly level order.', `An empty queue means an empty answer: [] is printed for a null ${start}.`, 'A queue gives breadth-first order with no extra bookkeeping.', 'Every level-order walk of a tree.'),
    N(at + 2, 'Keeps writing while some slot is waiting.', 'Every node adds its two child slots, so the queue empties only after the last level.', 'Each pass writes exactly one slot.', 'One flat loop is enough; the levels need not be separated here.', 'Breadth-first traversal.'),
    N(at + 3, 'Takes the next slot from the front of the queue.', 'The front is the earliest slot not yet written, keeping level order.', 'shift removes and returns the first element; it may be null.', 'Nulls are kept in the queue so the gaps appear in the text in the right place.', 'Serialising a tree with its missing children.'),
    N(at + 4, 'Writes the slot: the node’s value, or null for a gap.', 'The text must show where children are missing, or the shape would be lost.', 'push appends to out in the order slots come off the queue.', 'Writing null for gaps is the same convention the input uses.', 'Writing a tree as a level-order list.'),
    N(at + 5, 'Queues both children of a real node, even missing ones.', 'Each real node owns exactly two slots on the next level.', 'A null slot adds nothing, so the queue shrinks once the leaves are reached.', 'Queueing nulls too is simpler than special-casing a missing left child.', 'Level-order output with explicit gaps.'),
    N(at + 7, 'Drops the nulls at the end of the list.', 'The last level’s missing children say nothing and the input format leaves them out.', 'pop removes the last element while it is null.', 'Trimming once at the end is simpler than avoiding the trailing nulls while writing.', 'Canonical level-order text, as judges print trees.'),
    N(at + 8, 'Returns the tree as its level-order list.', 'This list is the printed answer.', 'An empty tree gives [].', 'Returning the list keeps the output plain data, easy to check.', 'The end of every function that returns a tree here.'),
  ];
}

/** WRITE's steps for the subtree under `start`; returns the level array. */
function traceWrite(t: Tracer, w: TreeWorld, start: number | null, at: number): Level {
  const out: Level = [];
  const queue: Array<number | null> = start === null ? [] : [start];
  const seen: number[] = [];
  let cur: number | null = null;
  const pic = () => w.viz({ current: cur, visited: seen, waiting: nonNull(queue), output: [nonNull(out)] });
  t.emit('write', at, start === null ? 'The answer tree is empty; out starts as an empty list.' : `Write the answer level by level, starting from ${w.label(start)}; out starts empty.`, pic(), [['out', []]]);
  t.emit('queue', at + 1, start === null ? 'Nothing to write: the queue starts empty.' : `The queue starts with ${w.label(start)}.`, pic(), [['queue', nonNull(queue).map((id) => w.val(id))]]);
  for (;;) {
    t.emit('loop', at + 2, queue.length > 0 ? `${S(queue.length)} slot(s) wait in the queue, so keep writing.` : 'The queue is empty: every slot has been written.', pic());
    if (queue.length === 0) break;
    cur = queue.shift() ?? null;
    t.emit('take', at + 3, cur === null ? 'Take an empty slot (a missing child) from the front of the queue.' : `Take ${w.label(cur)} from the front of the queue.`, pic());
    out.push(cur === null ? null : w.val(cur));
    if (cur !== null) seen.push(cur);
    t.emit('put', at + 4, `Write ${cur === null ? 'null' : S(w.val(cur))}; out is now ${fmtLevel(out)}.`, pic(), [['out', [...out]]]);
    if (cur !== null) queue.push(w.left(cur), w.right(cur));
    t.emit('kids', at + 5, cur === null ? 'An empty slot has no children, so nothing is queued.' : `Queue both child slots of ${w.label(cur)}: ${w.label(w.left(cur))} and ${w.label(w.right(cur))}.`, pic());
  }
  cur = null;
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  t.emit('trim', at + 7, `Drop the trailing nulls; out is ${fmtLevel(out)}.`, pic(), [['out', [...out]]]);
  t.emit('return', at + 8, out.length === 0 ? 'Return [] — the answer is an empty tree.' : `Return ${fmtLevel(out)}.`, pic(), [['answer', [...out]]]);
  return out;
}

// ───────────────────────────── the INORDER snippet ─────────────────────────────

/**
 * Collects the values in inorder into `vals` (8 lines; the seventh is a brace). `push` is the
 * fifth line, so a problem can filter what it keeps (delete leaves the key out).
 */
function inorderLines(push = '    vals.push(node.val);'): string {
  return `  const vals = [];
  function walk(node) {
    if (node === null) return;
    walk(node.left);
${push}
    walk(node.right);
  }
  walk(root);`;
}

const inorderBrace = (at: number): number => at + 6;

function inorderNotes(at: number, push: { what: string; why: string; how: string } = { what: 'Records the node’s value, between its two subtrees.', why: 'Everything on the left is smaller and everything on the right larger, so this is the value’s sorted place.', how: 'push appends to vals; after the walk, vals is in increasing order.' }): LineNote[] {
  return [
    N(at, 'Starts the list of values, empty.', 'The inorder of a BST lists its values from smallest to largest.', 'The walk below appends one value per node.', 'A sorted array is easy to scan, at the price of O(n) extra space.', 'Turning a BST into a sorted list.'),
    N(at + 1, 'Defines walk, an inorder traversal of one subtree.', 'Left subtree, node, right subtree is exactly increasing order in a BST.', 'walk sees vals from the enclosing function and appends to it.', 'Recursion is the shortest correct inorder; the stack version only makes the call stack visible.', 'Any problem that needs the values of a BST in order.'),
    N(at + 2, 'Stops at an empty subtree.', 'A missing child has no values, and this base case ends the recursion.', 'Returns at once for null.', 'Testing null once here is simpler than testing each child before calling.', 'The base case of a recursive traversal.'),
    N(at + 3, 'Walks the left subtree first.', 'Every value there is smaller than this node, so it must be listed first.', 'The call returns once the whole left subtree is in vals.', 'Left before node is the rule that makes the list sorted.', 'The first part of inorder.'),
    N(at + 4, push.what, push.why, push.how, 'Doing the work between the two calls is what makes this inorder rather than pre- or postorder.', 'The visit step of inorder.'),
    N(at + 5, 'Walks the right subtree last.', 'Every value there is larger than this node, so it comes after it.', 'The call returns once the right subtree is listed too.', 'The same call as on the left; only the child differs.', 'The last part of inorder.'),
    N(at + 7, 'Runs the walk over the whole tree.', 'After this call vals holds every value of the tree in sorted order.', 'The root is the subtree that contains everything.', 'One call; an empty tree would simply leave vals empty.', 'Kicking off a recursive helper.'),
  ];
}

/** INORDER's steps; returns the kept values in order. */
function traceInorder(t: Tracer, w: TreeWorld, at: number, keep: (v: number) => boolean = () => true, skipText = ''): number[] {
  const vals: number[] = [];
  const frames: number[] = [];
  const seen: number[] = [];
  const pic = (current: number | null) => w.viz({ current, visited: seen, waiting: [...frames].reverse(), output: [[...vals]] });
  t.emit('init', at, 'vals starts empty; it will receive the values in increasing order.', pic(null), [['vals', []]]);
  t.emit('define', at + 1, 'walk(node) is defined: an inorder traversal. The waiting row shows the call stack.', pic(null));
  t.emit('call', at + 7, `Call walk on the root, ${w.label(w.root)}.`, pic(w.root));
  const walk = (id: number | null) => {
    if (id === null) {
      t.emit('base', at + 2, 'walk(null): an empty subtree has no values; return.', pic(frames[frames.length - 1] ?? null));
      return;
    }
    frames.push(id);
    t.emit('enter', at + 2, `walk(${w.label(id)}): not null, so list its subtree.`, pic(id), [['node', w.val(id)]]);
    t.emit('left', at + 3, `First the smaller values: walk(${w.label(w.left(id))}).`, pic(id));
    walk(w.left(id));
    const v = w.val(id);
    const kept = keep(v);
    if (kept) vals.push(v);
    seen.push(id);
    t.emit('push', at + 4, kept ? `Record ${S(v)}; vals is now [${vals.join(', ')}].` : skipText, pic(id), [['vals', [...vals]]]);
    t.emit('right', at + 5, `Then the larger values: walk(${w.label(w.right(id))}).`, pic(id));
    walk(w.right(id));
    frames.pop();
  };
  walk(w.root);
  return vals;
}

/** The subtree whose root holds `val`, found by plain recursion on node objects (oracle helper). */
function findNode(root: TreeNode | null, val: number): TreeNode | null {
  if (root === null) return null;
  if (root.val === val) return root;
  return findNode(root.left, val) ?? findNode(root.right, val);
}

// ───────────────────────────── 344 Search in BST ─────────────────────────────

interface SearchIn {
  readonly tree: Level;
  readonly val: number;
}

const searchBrute: Approach<SearchIn, Level> = {
  key: 'brute',
  name: 'Search every node',
  idea: 'Ignore the ordering and look at every node with a depth-first search until one holds the value. Correct for any binary tree, but it may visit all n nodes when the ordering would have pointed straight to the answer.',
  listing: solveFn(
    'tree, val',
    BUILD,
    `  function find(node) {
    if (node === null) return null;
    if (node.val === val) return node;
    const left = find(node.left);
    if (left !== null) return left;
    return find(node.right);
  }
  const node = find(root);`,
    writeLines('node'),
  ),
  syntaxLines: [BUILD_BRACE, 16, writeBrace(18), 27],
  notes: [
    fnNote('finds the node holding val by checking every node, then returns its subtree', 'tree and val'),
    ...buildNotes(2),
    N(10, 'Defines find, which looks for val anywhere in one subtree.', 'Without using the ordering, the only way to be sure is to look everywhere.', 'find returns the matching node, or null when the subtree does not contain val.', 'A recursive search is the shortest way to visit every node.', 'Searching any binary tree, ordered or not.'),
    N(11, 'An empty subtree cannot contain val.', 'This is the base case that stops the recursion at missing children.', 'Returns null, meaning "not here".', 'Checking null first keeps the next line from reading .val of null.', 'The base case of every recursive tree search.'),
    N(12, 'Returns this node when it holds val.', 'The answer is the node itself, because its whole subtree is printed.', 'A strict equality check on the value.', 'Checking the node before its children finds a match near the top sooner.', 'Preorder search: test a node before its children.'),
    N(13, 'Searches the whole left subtree.', 'Without the ordering, val could be on either side.', 'The call returns a node or null.', 'Left first is arbitrary; the BST rule is what would let us skip a side.', 'Exhaustive depth-first search.'),
    N(14, 'Stops as soon as the left side found it.', 'Values are distinct, so there is only one node to find.', 'Passes the found node straight back up.', 'Returning early avoids searching the right side for nothing.', 'Short-circuiting a recursive search.'),
    N(15, 'Otherwise searches the right subtree and returns what it finds.', 'If val is anywhere in this subtree and not on the left or here, it is on the right.', 'The result, a node or null, is returned unchanged.', 'A tail call keeps the function to three tests.', 'The last branch of a recursive search.'),
    N(17, 'Runs the search from the root.', 'The whole tree is the subtree under the root.', 'node becomes the matching node, or null if val is absent.', 'One call, no special case for an empty answer.', 'Kicking off a recursive helper.'),
    ...writeNotes(18, 'node'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'In the worst case every node is checked once (val missing, or in the last place searched). The call stack holds one frame per level of the current path, at most the height h.' },
  run({ tree, val }, t) {
    const w = traceBuild(t, tree);
    const frames: number[] = [];
    const seen: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: seen, waiting: [...frames].reverse() });
    t.emit('define', 10, `find(node) is defined: it looks for ${S(val)} anywhere under node. The waiting row shows the call stack.`, pic(null));
    const find = (id: number | null): number | null => {
      if (id === null) {
        t.emit('base', 11, `find(null): an empty subtree cannot hold ${S(val)}; return null.`, pic(frames[frames.length - 1] ?? null));
        return null;
      }
      frames.push(id);
      seen.push(id);
      t.emit('enter', 11, `find(${w.label(id)}): not null, so look here and below.`, pic(id), [['node', w.val(id)]]);
      const hit = w.val(id) === val;
      t.emit('test', 12, hit ? `${w.label(id)} holds ${S(val)}: return it.` : `${S(w.val(id))} is not ${S(val)}; search both children.`, pic(id));
      if (hit) {
        frames.pop();
        return id;
      }
      t.emit('left', 13, `Search the left subtree of ${w.label(id)}: call find(${w.label(w.left(id))}).`, pic(id));
      const left = find(w.left(id));
      t.emit('back', 14, left !== null ? `The left side found ${w.label(left)}; pass it up.` : `${S(val)} is not on the left of ${w.label(id)}.`, pic(id));
      if (left !== null) {
        frames.pop();
        return left;
      }
      t.emit('right', 15, `Search the right subtree of ${w.label(id)}: call find(${w.label(w.right(id))}) and return its answer.`, pic(id));
      const right = find(w.right(id));
      frames.pop();
      return right;
    };
    t.emit('call', 17, `Call find on the root, ${w.label(w.root)}.`, pic(w.root));
    const node = find(w.root);
    t.emit('found', 17, node === null ? `find returned null: ${S(val)} is not in the tree.` : `find returned ${w.label(node)}.`, pic(node), [['node', node === null ? null : w.val(node)]]);
    return traceWrite(t, w, node, 18);
  },
};

export const bstSearch: AlgorithmDef<SearchIn, Level> = {
  id: 'bst-search',
  title: 'Search in a binary search tree',
  source: tufCredit(13, 'Search in BST', 344, [tufPage('search-in-bst', 'Search in BST'), xArticle('x034')]),
  family: 'tree',
  catalogueIds: ['t0013', 'x034'],
  optimalName: 'Walk by comparison',
  approaches: [searchBrute],
  fields: [
    { name: 'tree', label: 'Binary search tree, level by level', hint: BST_HINT },
    { name: 'val', label: 'Value to find', hint: 'One whole number from -99 to 99.' },
  ],
  limits: '1–15 nodes, distinct values from -99 to 99, and the tree must be a valid BST; val from -99 to 99. (The original allows up to 5000 nodes with values up to 10^7.)',
  parse(raw) {
    const tree = parseBst(raw);
    if (!tree.ok) return tree;
    const val = valueField(raw, 'val');
    if (!val.ok) return val;
    return { ok: true, input: { tree: tree.input, val: val.input } };
  },
  generate(rand) {
    const { text, values } = randomBst(rand);
    return { tree: text, val: S(pickQuery(rand, values)) };
  },
  listing: solveFn(
    'tree, val',
    BUILD,
    `  let node = root;
  while (node !== null && node.val !== val) {
    node = val < node.val ? node.left : node.right;
  }`,
    writeLines('node'),
  ),
  syntaxLines: [BUILD_BRACE, 13, writeBrace(14), 23],
  notes: [
    fnNote('walks down the BST to the node holding val and returns its subtree', 'tree and val'),
    ...buildNotes(2),
    N(10, 'node is where the search stands; it starts at the root.', 'Every search in a BST starts at the top and only ever moves down.', 'A plain pointer that will move one level per pass.', 'A loop with a pointer needs no call stack, unlike the recursive form.', 'Any top-down walk in a binary search tree.'),
    N(11, 'Keeps walking while there is a node and it is not the one wanted.', 'The walk ends either on the matching node or by falling off the tree.', 'Both outcomes leave node as the answer: the match, or null.', 'Folding both stop conditions into the loop test keeps the body to one line.', 'Searching down a sorted structure.'),
    N(12, 'Goes left when val is smaller, right when it is larger.', 'In a BST everything smaller than a node is on its left and everything larger on its right, so the other side cannot hold val.', 'One comparison picks the only subtree that can contain val.', 'Throwing away a whole side each step is what makes this O(h) instead of O(n).', 'Binary search on a tree.'),
    ...writeNotes(14, 'node'),
  ],
  complexity: { time: 'O(h)', space: 'O(1)', reason: 'Each pass moves one level down, so at most h + 1 nodes are looked at (h is the height: about log n when balanced, n for a chain). Only one pointer is kept; writing out the answer subtree costs time proportional to its size.' },
  run({ tree, val }, t) {
    const w = traceBuild(t, tree);
    let node: number | null = w.root;
    const path: number[] = [];
    const pic = () => w.viz({ current: node, visited: path });
    t.emit('start', 10, `node starts at the root, ${w.label(node)}.`, pic(), [['node', node === null ? null : w.val(node)]]);
    for (;;) {
      const go = node !== null && w.val(node) !== val;
      t.emit('check', 11, node === null ? `node is null: ${S(val)} is not in the tree.` : go ? `${S(w.val(node))} is not ${S(val)}, so keep walking.` : `${w.label(node)} holds ${S(val)}: found it.`, pic());
      if (!go || node === null) break;
      path.push(node);
      const from: number = node;
      const goLeft = val < w.val(from);
      node = goLeft ? w.left(from) : w.right(from);
      t.emit('step', 12, `${S(val)} ${goLeft ? '<' : '>'} ${S(w.val(from))}, so only the ${goLeft ? 'left' : 'right'} side can hold it: move to ${w.label(node)}.`, pic(), [['node', node === null ? null : w.val(node)]]);
    }
    return traceWrite(t, w, node, 14);
  },
  oracle: ({ tree, val }) => levelArray(findNode(rootOf(tree), val)),
  format: fmtLevel,
  teaching: {
    statement: 'You are given a binary search tree with distinct values and a number val. Find the node whose value is val and return the subtree rooted there; if no node holds val, return an empty tree.',
    inputFormat: 'The BST written level by level (null or # for a missing child), then val on its own field.',
    outputFormat: 'The subtree rooted at the matching node, written level by level, e.g. [9, 4, 14]. If val is not in the tree, [].',
    intuition: 'At any node, val is either right here, or smaller (so it can only be on the left), or larger (so it can only be on the right). One comparison per level is enough.',
    bruteForce: 'Search every node with a depth-first search, as you would in an unordered tree. O(n) time and O(h) stack.',
    optimal: 'Start at the root and step left or right by comparing with val until you land on it or fall off the tree. O(h) time, O(1) extra space.',
    edgeCases: ['val is not in the tree: the walk falls off the bottom and the answer is [].', 'val is at the root: the whole tree is returned.', 'val is a leaf: the answer is a single value.', 'A tree that is one long chain: the walk may pass every node, so h equals n.'],
    mistakes: ['Returning just the value instead of the subtree rooted at the found node.', 'Searching both sides anyway, which throws away the BST ordering.', 'Comparing in the wrong direction (going right when val is smaller).'],
    hints: ['Compare val with the root. Which side could still hold it?', 'Can you ever need to come back up the tree?', 'What should the loop do when the current node is null?'],
    interview: 'State that the search is O(h), which is O(log n) only for a balanced tree and O(n) for a skewed one; write the iterative version, since it needs no stack at all.',
  },
  examples: [
    { name: 'Found inside', raw: { tree: '20, 9, 31, 4, 14, 25, 40, null, null, 11', val: '9' }, why: 'The walk turns left once and stops on 9; its subtree, with the gap under 4, is the answer.' },
    { name: 'Not in the tree', raw: { tree: '20, 9, 31, 4, 14, 25, 40, null, null, 11', val: '26' }, why: 'The walk goes right, left, right and falls off the tree, so the answer is [].' },
    { name: 'Found at the root', raw: { tree: '-3, -18, 6, null, -7', val: '-3' }, why: 'No walking at all: the root matches and the whole tree comes back. Negative values work the same way.' },
    { name: 'Deep in a chain', raw: { tree: '2, null, 8, null, 15, null, 33', val: '33' }, why: 'A skewed tree: the walk passes every node, so h equals n here.' },
    { name: 'Single node', raw: { tree: '50', val: '50' }, why: 'The smallest tree; the answer is just [50].' },
  ],
};

// ───────────────────────────── 345 Floor and ceil ─────────────────────────────

interface KeyIn {
  readonly tree: Level;
  readonly key: number;
}
type Pair = [number, number];

const fmtPair = (o: ReadonlyArray<number>): string => `[${o.join(', ')}]`;

/** Positive values only, as in the original, so that -1 can mean "missing" without clashing. */
function parsePositiveBst(raw: Readonly<Record<string, string>>): Parsed<Level> {
  const tree = parseBst(raw);
  if (!tree.ok) return tree;
  if (tree.input.some((v) => v !== null && v < 1)) return err('tree', 'Here every value must be from 1 to 99, so that -1 can stand for "no such value".');
  return tree;
}

const floorBrute: Approach<KeyIn, Pair> = {
  key: 'brute',
  name: 'Sorted list, then scan',
  idea: 'List the values in sorted order with an inorder walk, then scan the list: the last value ≤ key is the floor and the first value ≥ key is the ceil. Simple, but it always visits all n nodes and stores them.',
  listing: solveFn(
    'tree, key',
    BUILD,
    inorderLines(),
    `  let floor = -1;
  let ceil = -1;
  for (const v of vals) {
    if (v <= key) floor = v;
    if (v >= key && ceil === -1) ceil = v;
  }
  return [floor, ceil];`,
  ),
  syntaxLines: [BUILD_BRACE, inorderBrace(10), 23, 25],
  notes: [
    fnNote('finds the floor and ceil of key from the sorted list of the BST’s values', 'tree and key'),
    ...buildNotes(2),
    ...inorderNotes(10),
    N(18, 'floor starts as -1, meaning "no value ≤ key seen yet".', 'If every value is larger than key, there is no floor and -1 is the answer.', 'Values are 1 or more, so -1 can never be confused with a real value.', 'Starting from the "missing" answer avoids a separate check at the end.', 'Searches whose answer may not exist.'),
    N(19, 'ceil starts as -1, meaning "no value ≥ key seen yet".', 'If every value is smaller than key, there is no ceil.', 'It is set once, by the first value that reaches key.', 'The same sentinel as floor keeps the output rule uniform.', 'A first-match search with a default.'),
    N(20, 'Scans the values from smallest to largest.', 'In sorted order, the floor is the last value ≤ key and the ceil the first value ≥ key.', 'for...of reads each value once.', 'Scanning everything is simple; a binary search over vals would also work but the walk already cost O(n).', 'Finding neighbours of a key in a sorted list.'),
    N(21, 'Keeps the latest value that is not above key.', 'Values rise, so the last one that passes is the largest value ≤ key.', 'floor is overwritten every time the test passes.', 'Overwriting is simpler than breaking out at the right moment.', 'Tracking the last element that satisfies a condition.'),
    N(22, 'Takes the first value that is not below key, once.', 'The first value ≥ key in increasing order is the smallest such value.', 'ceil === -1 makes sure only the first match is kept.', 'The guard replaces a break, so the floor scan can carry on in the same loop.', 'Tracking the first element that satisfies a condition.'),
    N(24, 'Returns floor and ceil, -1 for the missing one.', 'The answer pair is in the order the problem asks: floor first.', 'If key is in the tree, both are key itself.', 'A two-element array is the plain way to return two numbers.', 'Returning a pair of results.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The inorder walk visits every node and stores every value; the scan reads the list once more. The call stack adds O(h).' },
  run({ tree, key }, t) {
    const w = traceBuild(t, tree);
    const vals = traceInorder(t, w, 10);
    let floor = -1;
    let ceil = -1;
    const pic = () => w.viz({ output: [[...vals]] });
    t.emit('floor', 18, 'floor = -1: no value ≤ key seen yet.', pic(), [['floor', floor]]);
    t.emit('ceil', 19, 'ceil = -1: no value ≥ key seen yet.', pic(), [['ceil', ceil]]);
    for (const v of vals) {
      t.emit('next', 20, `Next value in sorted order: ${S(v)}.`, pic(), [['v', v]]);
      if (v <= key) floor = v;
      t.emit('lo', 21, v <= key ? `${S(v)} ≤ ${S(key)}: floor = ${S(v)}.` : `${S(v)} > ${S(key)}: floor stays ${S(floor)}.`, pic(), [['floor', floor]]);
      const take = v >= key && ceil === -1;
      if (take) ceil = v;
      t.emit('hi', 22, take ? `${S(v)} is the first value ≥ ${S(key)}: ceil = ${S(v)}.` : v >= key ? `ceil is already ${S(ceil)}; ${S(v)} is larger, so it stays.` : `${S(v)} < ${S(key)}: not a ceil.`, pic(), [['ceil', ceil]]);
    }
    t.emit('return', 24, `Return [${S(floor)}, ${S(ceil)}].`, pic(), [['answer', [floor, ceil]]]);
    return [floor, ceil];
  },
};

export const bstFloorCeil: AlgorithmDef<KeyIn, Pair> = {
  id: 'bst-floor-ceil',
  title: 'Floor and ceil in a binary search tree',
  source: credit(206, 'Floor and Ceil in a BST', 345, 'floor-and-ceil-in-a-bst'),
  family: 'tree',
  catalogueIds: ['t0206'],
  optimalName: 'One walk down',
  approaches: [floorBrute],
  fields: [
    { name: 'tree', label: 'Binary search tree, level by level', hint: 'A binary search tree, level by level, null (or #) for a missing child: 30, 12, 45. Left smaller, right larger, no repeats. Up to 15 nodes, 1 to 99.' },
    { name: 'key', label: 'Key', hint: 'One whole number from 1 to 99.' },
  ],
  limits: '1–15 nodes, distinct values from 1 to 99, and the tree must be a valid BST; key from 1 to 99. (The original allows up to 5000 nodes with values up to 10^7.)',
  parse(raw) {
    const tree = parsePositiveBst(raw);
    if (!tree.ok) return tree;
    const key = intValue(raw['key'], 'key', 1, 99);
    if (!key.ok) return key;
    return { ok: true, input: { tree: tree.input, key: key.input } };
  },
  generate(rand) {
    const { text, values } = randomBst(rand, 1, 15, true);
    const key = rand() < 0.4 && values.length > 0 ? (values[randInt(rand, 0, values.length - 1)] ?? 1) : randInt(rand, 1, 99);
    return { tree: text, key: S(key) };
  },
  listing: solveFn(
    'tree, key',
    BUILD,
    `  let floor = -1;
  let ceil = -1;
  let node = root;
  while (node !== null) {
    if (node.val === key) return [key, key];
    if (node.val < key) {
      floor = node.val;
      node = node.right;
    } else {
      ceil = node.val;
      node = node.left;
    }
  }
  return [floor, ceil];`,
  ),
  syntaxLines: [BUILD_BRACE, 18, 21, 22, 24],
  notes: [
    fnNote('finds the largest value ≤ key and the smallest value ≥ key in one walk down the BST', 'tree and key'),
    ...buildNotes(2),
    N(10, 'floor starts as -1: no value ≤ key found yet.', 'If the walk never meets a value below key, there is no floor.', 'Values are at least 1, so -1 cannot be a real answer.', 'The "missing" answer as the starting value needs no check at the end.', 'Best-so-far searches with a default.'),
    N(11, 'ceil starts as -1: no value ≥ key found yet.', 'If the walk never meets a value above key, there is no ceil.', 'It is replaced each time a closer candidate above key appears.', 'Same sentinel, same reason as floor.', 'Best-so-far searches with a default.'),
    N(12, 'node starts at the root.', 'Floor and ceil lie on the search path for key, which starts at the top.', 'A plain pointer moving one level per pass.', 'A loop needs no call stack.', 'Top-down walks in a BST.'),
    N(13, 'Walks until it falls off the tree.', 'Every node on key’s search path is a candidate for floor or ceil; nodes off the path never are.', 'Each pass handles one node and moves one level down.', 'The loop ends early only on an exact match.', 'Searching for a key and its neighbours.'),
    N(14, 'Stops at an exact match: key is both its own floor and ceil.', 'A value equal to key is ≤ key and ≥ key at once, and nothing can be closer.', 'Returns the pair straight away.', 'Returning early skips the rest of the walk.', 'Inclusive floor and ceil.'),
    N(15, 'Checks whether this node is below key.', 'A smaller value is a floor candidate, and anything closer to key must be to its right.', 'Two branches: below key, or above it.', 'Equality was handled on the line before, so one comparison splits the rest.', 'Binary search decisions.'),
    N(16, 'Records this value as the floor so far.', 'It is ≤ key, and every later candidate on the path is closer, so overwriting is right.', 'floor only ever grows along the walk.', 'No max() is needed: each new candidate is larger than the old one.', 'Narrowing a bound from below.'),
    N(17, 'Moves right, towards values closer to key.', 'Everything on the left is even smaller, so it cannot beat this floor.', 'node may become null, which ends the loop.', 'Throwing away the left side is what makes the walk O(h).', 'Binary search on a tree.'),
    N(19, 'Records this value as the ceil so far.', 'It is above key, and later candidates on the path are closer.', 'ceil only ever shrinks along the walk.', 'No min() is needed, for the same reason as floor.', 'Narrowing a bound from above.'),
    N(20, 'Moves left, towards values closer to key.', 'Everything on the right is even larger, so it cannot beat this ceil.', 'node may become null, which ends the loop.', 'One step per level, like a normal search.', 'Binary search on a tree.'),
    N(23, 'Returns floor and ceil, -1 for the missing one.', 'The walk has passed every node that could be the answer.', 'floor first, then ceil.', 'Both answers came out of the same walk.', 'Returning a pair of results.'),
  ],
  complexity: { time: 'O(h)', space: 'O(1)', reason: 'Each pass moves one level down, so at most h + 1 nodes are seen (about log n if balanced, n for a chain). Only three variables are kept. (Two separate walks, one for floor and one for ceil, cost the same O(h).)' },
  run({ tree, key }, t) {
    const w = traceBuild(t, tree);
    let floor = -1;
    let ceil = -1;
    let node: number | null = w.root;
    const path: number[] = [];
    const pic = () => w.viz({ current: node, visited: path });
    t.emit('floor', 10, 'floor = -1: nothing ≤ key found yet.', pic(), [['floor', floor]]);
    t.emit('ceil', 11, 'ceil = -1: nothing ≥ key found yet.', pic(), [['ceil', ceil]]);
    t.emit('start', 12, `node starts at the root, ${w.label(node)}.`, pic());
    while (node !== null) {
      const at: number = node;
      const v = w.val(at);
      t.emit('loop', 13, `Standing on ${w.label(at)}.`, pic(), [['node', v]]);
      path.push(at);
      t.emit('match', 14, v === key ? `${S(v)} equals the key: floor and ceil are both ${S(key)}.` : `${S(v)} is not ${S(key)} itself.`, pic());
      if (v === key) return [key, key];
      t.emit('test', 15, v < key ? `${S(v)} < ${S(key)}: a floor candidate.` : `${S(v)} > ${S(key)}: a ceil candidate.`, pic());
      if (v < key) {
        floor = v;
        t.emit('lo', 16, `floor = ${S(v)}, the closest value below ${S(key)} so far.`, pic(), [['floor', floor]]);
        node = w.right(at);
        t.emit('right', 17, `Anything closer is to the right: move to ${w.label(node)}.`, pic());
      } else {
        ceil = v;
        t.emit('hi', 19, `ceil = ${S(v)}, the closest value above ${S(key)} so far.`, pic(), [['ceil', ceil]]);
        node = w.left(at);
        t.emit('left', 20, `Anything closer is to the left: move to ${w.label(node)}.`, pic());
      }
    }
    t.emit('loop', 13, 'node is null: the walk has left the tree.', pic());
    t.emit('return', 23, `Return [${S(floor)}, ${S(ceil)}]${floor === -1 || ceil === -1 ? '; -1 marks the one that does not exist' : ''}.`, pic(), [['answer', [floor, ceil]]]);
    return [floor, ceil];
  },
  oracle({ tree, key }) {
    const vals = inorderOf(rootOf(tree));
    const lower = vals.filter((v) => v <= key);
    const upper = vals.filter((v) => v >= key);
    return [lower.length > 0 ? Math.max(...lower) : -1, upper.length > 0 ? Math.min(...upper) : -1];
  },
  format: fmtPair,
  teaching: {
    statement: 'Given a binary search tree with positive, distinct values and a number key, find the floor (the largest value in the tree that is ≤ key) and the ceil (the smallest value that is ≥ key). Use -1 for one that does not exist.',
    inputFormat: 'The BST written level by level (null or # for a missing child), then key.',
    outputFormat: 'Two numbers, [floor, ceil]. If key is in the tree, both equal key. A missing floor or ceil is written as -1.',
    intuition: 'Search for key as usual. Every time you step right you just passed a value below key, a better floor than any before; every time you step left you passed a value above key, a better ceil.',
    bruteForce: 'List the values in sorted order with an inorder walk and scan for the last value ≤ key and the first value ≥ key. O(n) time and space.',
    optimal: 'One walk from the root: on a smaller value record floor and go right, on a larger value record ceil and go left, stop on an exact match. O(h) time, O(1) space.',
    edgeCases: ['key is in the tree: both answers are key.', 'key is below every value: the floor is -1.', 'key is above every value: the ceil is -1.', 'A single node: one of the two is -1 unless key equals it.'],
    mistakes: ['Using strict comparisons, which misses the case where key itself is in the tree.', 'Taking max or min over the whole path but forgetting to move in the right direction afterwards.', 'Swapping the order of the output pair.'],
    hints: ['If the current value is below key, could anything on its left be a better floor?', 'Which nodes can the floor and ceil be on, relative to key’s search path?', 'What answer do you start with when nothing has been found yet?'],
    interview: 'Say that the floor and ceil always lie on key’s search path, which is why one O(h) walk suffices; mention that two separate walks (one per answer) are just as good and sometimes clearer.',
  },
  examples: [
    { name: 'Between two values', raw: { tree: '30, 12, 45, 5, 19, 38, 60, null, 8, 16', key: '17' }, why: 'The walk zigzags left, right, left, right; the floor 16 and ceil 19 are found at different depths.' },
    { name: 'Key in the tree', raw: { tree: '30, 12, 45, 5, 19, 38, 60, null, 8, 16', key: '38' }, why: 'An exact match stops the walk early: both answers are 38.' },
    { name: 'Above every value', raw: { tree: '30, 12, 45, 5, 19, 38, 60, null, 8, 16', key: '70' }, why: 'The walk only goes right; there is no ceil, so it is -1.' },
    { name: 'Below every value', raw: { tree: '30, 12, 45, 5, 19, 38, 60, null, 8, 16', key: '2' }, why: 'The walk only goes left; there is no floor, so it is -1.' },
    { name: 'Single node', raw: { tree: '9', key: '11' }, why: 'The smallest tree: 9 is the floor and there is no ceil.' },
  ],
};

// ───────────────────────────── 346 Minimum and maximum ─────────────────────────────

interface BstIn {
  readonly tree: Level;
}

const minMaxBrute: Approach<BstIn, Pair> = {
  key: 'brute',
  name: 'Visit every node',
  idea: 'Treat it as any binary tree: visit every node with a stack and keep the smallest and largest value seen. Correct, but it reads all n nodes when the ordering already says where the extremes are.',
  listing: solveFn(
    'tree',
    BUILD,
    `  let min = root.val;
  let max = root.val;
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (node.val < min) min = node.val;
    if (node.val > max) max = node.val;
    if (node.left !== null) stack.push(node.left);
    if (node.right !== null) stack.push(node.right);
  }
  return [min, max];`,
  ),
  syntaxLines: [BUILD_BRACE, 19, 21],
  notes: [
    fnNote('finds the smallest and largest value by looking at every node'),
    ...buildNotes(2),
    N(10, 'min starts as the root’s value.', 'The tree has at least one node, so the root is a real candidate to start from.', 'Every later value is compared with it.', 'Starting from a real value avoids picking a "very large" sentinel.', 'Running minimum over a collection.'),
    N(11, 'max starts as the root’s value too.', 'Same reason: a real value is a safe starting point.', 'It only grows during the walk.', 'One start value for both keeps the two symmetric.', 'Running maximum over a collection.'),
    N(12, 'Starts a stack holding the root.', 'The stack holds nodes still to be looked at.', 'pop takes the most recently pushed node.', 'Any traversal order works here; a stack is the simplest without recursion.', 'Iterative depth-first search.'),
    N(13, 'Keeps going while nodes are waiting.', 'Every node must be checked, because this method does not use the ordering.', 'Each pass handles one node.', 'The loop ends exactly when all nodes have been seen.', 'Visiting every node of a tree.'),
    N(14, 'Takes the next node off the stack.', 'Each node is checked once, in whatever order the stack gives.', 'pop removes the top.', 'Popping from the end of an array is O(1).', 'Stack-based traversal.'),
    N(15, 'Lowers min if this value is smaller.', 'The minimum is the smallest value anywhere, so every node must be compared.', 'A plain comparison and assignment.', 'Updating in place needs no list of values.', 'Running minimum.'),
    N(16, 'Raises max if this value is larger.', 'Same for the maximum.', 'A plain comparison and assignment.', 'Both extremes come out of the same single pass.', 'Running maximum.'),
    N(17, 'Saves the left child, if any, for later.', 'Its subtree still has to be checked.', 'A null child is not pushed.', 'Skipping nulls keeps the loop body free of null checks.', 'Expanding a node in DFS.'),
    N(18, 'Saves the right child, if any, for later.', 'Its subtree has to be checked as well.', 'A null child is not pushed.', 'Push order does not matter for min and max.', 'Expanding a node in DFS.'),
    N(20, 'Returns the smallest and largest values.', 'Every node has been compared with both.', 'min first, then max.', 'A two-element array returns both at once.', 'Returning a pair of results.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every node is pushed, popped and compared once. The stack can hold up to about half the nodes at once in a wide tree.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const root = w.root ?? 0;
    let min = w.val(root);
    let max = w.val(root);
    const stack: number[] = [root];
    const seen: number[] = [];
    let cur: number | null = null;
    const pic = () => w.viz({ current: cur, visited: seen, waiting: [...stack].reverse(), output: [[min, max]] });
    t.emit('min', 10, `min starts at the root’s value, ${S(min)}.`, pic(), [['min', min]]);
    t.emit('max', 11, `max starts at the root’s value, ${S(max)}.`, pic(), [['max', max]]);
    t.emit('stack', 12, `The stack starts as [${S(w.val(root))}]; the waiting row shows it, top first.`, pic());
    for (;;) {
      t.emit('loop', 13, stack.length > 0 ? `${S(stack.length)} node(s) still to check.` : 'The stack is empty: every node has been checked.', pic());
      if (stack.length === 0) break;
      cur = stack.pop() ?? null;
      const v = w.val(cur);
      if (cur !== null) seen.push(cur);
      t.emit('pop', 14, `Check ${w.label(cur)}.`, pic(), [['node', v]]);
      const lower = v < min;
      if (lower) min = v;
      t.emit('lo', 15, lower ? `${S(v)} is smaller: min = ${S(min)}.` : `${S(v)} is not below min ${S(min)}.`, pic(), [['min', min]]);
      const higher = v > max;
      if (higher) max = v;
      t.emit('hi', 16, higher ? `${S(v)} is larger: max = ${S(max)}.` : `${S(v)} is not above max ${S(max)}.`, pic(), [['max', max]]);
      const l = w.left(cur);
      if (l !== null) stack.push(l);
      t.emit('left', 17, l !== null ? `Save the left child, ${w.label(l)}.` : `${w.label(cur)} has no left child.`, pic());
      const r = w.right(cur);
      if (r !== null) stack.push(r);
      t.emit('right', 18, r !== null ? `Save the right child, ${w.label(r)}.` : `${w.label(cur)} has no right child.`, pic());
    }
    cur = null;
    t.emit('return', 20, `Return [${S(min)}, ${S(max)}].`, pic(), [['answer', [min, max]]]);
    return [min, max];
  },
};

export const bstMinMax: AlgorithmDef<BstIn, Pair> = {
  id: 'bst-min-max',
  title: 'Minimum and maximum in a binary search tree',
  source: credit(1384, 'Minimum and Maximum in BST', 346, 'minimum-and-maximum-in-bst'),
  family: 'tree',
  catalogueIds: ['t1384'],
  optimalName: 'Leftmost and rightmost walk',
  approaches: [minMaxBrute],
  fields: [{ name: 'tree', label: 'Binary search tree, level by level', hint: BST_HINT }],
  limits: '1–15 nodes, distinct values from -99 to 99, and the tree must be a valid BST. (The original allows up to 10^5 nodes with values up to ±10^9.)',
  parse(raw) {
    const tree = parseBst(raw);
    return tree.ok ? { ok: true, input: { tree: tree.input } } : tree;
  },
  generate: (rand) => ({ tree: randomBst(rand).text }),
  listing: solveFn(
    'tree',
    BUILD,
    `  let lo = root;
  while (lo.left !== null) lo = lo.left;
  let hi = root;
  while (hi.right !== null) hi = hi.right;
  return [lo.val, hi.val];`,
  ),
  syntaxLines: [BUILD_BRACE, 15],
  notes: [
    fnNote('finds the smallest and largest value by walking to the leftmost and rightmost node'),
    ...buildNotes(2),
    N(10, 'lo starts at the root.', 'The minimum is found by walking down from the top.', 'A pointer that will slide left.', 'No recursion and no stack are needed for a single path.', 'Finding an extreme in a BST.'),
    N(11, 'Slides left until there is no left child.', 'Every left step reaches a smaller value; a node with no left child has nothing smaller below it or above it on this path.', 'The loop stops on the leftmost node, the minimum.', 'Only one path is followed, so the right subtrees are never opened.', 'The minimum of a BST, and the inorder successor search.'),
    N(12, 'hi starts at the root.', 'The maximum is found the same way, on the other side.', 'A pointer that will slide right.', 'A second walk keeps the two answers independent and easy to read.', 'Finding an extreme in a BST.'),
    N(13, 'Slides right until there is no right child.', 'Every right step reaches a larger value; the rightmost node is the largest.', 'The loop stops on the rightmost node, the maximum.', 'Mirror image of the minimum walk.', 'The maximum of a BST, and the inorder predecessor search.'),
    N(14, 'Returns the two values.', 'lo and hi now stand on the minimum and the maximum.', 'min first, then max, as the problem asks.', 'Reading .val at the end keeps the walks about nodes, not numbers.', 'Returning a pair of results.'),
  ],
  complexity: { time: 'O(h)', space: 'O(1)', reason: 'Each walk follows one path from the root, at most h steps each (about log n balanced, n for a chain). Two pointers are the only extra memory.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const root = w.root ?? 0;
    let lo = root;
    const path: number[] = [root];
    const pic = (current: number) => w.viz({ current, visited: path });
    t.emit('lo', 10, `lo starts at the root, ${w.label(lo)}.`, pic(lo), [['lo', w.val(lo)]]);
    for (;;) {
      const next = w.left(lo);
      if (next === null) {
        t.emit('stop', 11, `${w.label(lo)} has no left child: it is the minimum.`, pic(lo), [['lo', w.val(lo)]]);
        break;
      }
      t.emit('step', 11, `${w.label(lo)} has a smaller left child, ${w.label(next)}: move there.`, pic(next), [['lo', w.val(next)]]);
      lo = next;
      path.push(lo);
    }
    let hi = root;
    t.emit('hi', 12, `hi starts at the root, ${w.label(hi)}.`, pic(hi), [['hi', w.val(hi)]]);
    for (;;) {
      const next = w.right(hi);
      if (next === null) {
        t.emit('stop', 13, `${w.label(hi)} has no right child: it is the maximum.`, pic(hi), [['hi', w.val(hi)]]);
        break;
      }
      t.emit('step', 13, `${w.label(hi)} has a larger right child, ${w.label(next)}: move there.`, pic(next), [['hi', w.val(next)]]);
      hi = next;
      path.push(hi);
    }
    const out: Pair = [w.val(lo), w.val(hi)];
    t.emit('return', 14, `Return [${S(out[0])}, ${S(out[1])}].`, w.viz({ visited: path, output: [[...out]] }), [['answer', [...out]]]);
    return out;
  },
  oracle({ tree }) {
    const vals = tree.filter((v): v is number => v !== null);
    return [Math.min(...vals), Math.max(...vals)];
  },
  format: fmtPair,
  teaching: {
    statement: 'Given a non-empty binary search tree with distinct values, return its smallest and its largest value.',
    inputFormat: 'The BST written level by level, with null (or #) for a missing child.',
    outputFormat: 'Two numbers, [minimum, maximum]. For a single node both are the same value.',
    intuition: 'Smaller values always live to the left. Keep stepping left until you cannot: that node is the minimum. The maximum is the same walk to the right.',
    bruteForce: 'Visit every node with a stack (or any traversal) and keep a running minimum and maximum. O(n) time.',
    optimal: 'Walk left from the root until there is no left child, then walk right from the root until there is no right child. O(h) time, O(1) space.',
    edgeCases: ['A single node: it is both the minimum and the maximum.', 'The root has no left child: the root itself is the minimum.', 'A chain leaning one way: one walk takes h = n steps and the other none.', 'Negative values work exactly like positive ones.'],
    mistakes: ['Stopping at the first leaf on the left instead of the node with no left child (the minimum may have a right child).', 'Assuming the minimum is always a leaf.', 'Visiting the whole tree, which ignores the BST ordering.'],
    hints: ['Where are all values smaller than the root?', 'When can the walk stop going left?', 'Does the minimum have to be a leaf?'],
    interview: 'Point out that the leftmost and rightmost walks are building blocks: the same walk finds the inorder successor (leftmost of the right subtree) used when deleting from a BST.',
  },
  examples: [
    { name: 'Balanced tree', raw: { tree: '13, 6, 27, 2, 9, 21, 35' }, why: 'Two short walks: 13 → 6 → 2 for the minimum and 13 → 27 → 35 for the maximum.' },
    { name: 'Minimum is not a leaf', raw: { tree: '-4, -40, 18, null, -21, 7' }, why: 'The minimum -40 has a right child; the walk stops because it has no left child, not because it is a leaf.' },
    { name: 'Root is the minimum', raw: { tree: '5, null, 22, null, 64' }, why: 'The root has no left child, so the first walk stops at once; the second walks the whole chain.' },
    { name: 'Single node', raw: { tree: '0' }, why: 'One node, value 0: it is both answers.' },
  ],
};

// ───────────────────────────── 347 Insert ─────────────────────────────

/** The id the traced run gives a node it creates (level slots never reach it). */
const FRESH = 100;

/** Adds the new node to the world, unlinked, and returns its id. */
function addFresh(w: TreeWorld, val: number): number {
  w.nodes.push({ id: FRESH, value: val, left: null, right: null });
  return FRESH;
}

const insertParse = {
  fields: [
    { name: 'tree', label: 'Binary search tree, level by level', hint: 'A binary search tree, level by level, null (or #) for a missing child: 20, 9, 31. Left smaller, right larger, no repeats. Up to 14 nodes, -99 to 99; null for an empty tree.' },
    { name: 'val', label: 'Value to insert', hint: 'One whole number from -99 to 99 that is not already in the tree.' },
  ],
  limits: '0–14 nodes, distinct values from -99 to 99, and the tree must be a valid BST; val from -99 to 99 and not already in the tree. (The original allows up to 10^4 nodes with values up to ±10^8 and guarantees at least one node; an empty tree is accepted here too.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<SearchIn> {
    const tree = parseBst(raw, 0, 14);
    if (!tree.ok) return tree;
    const val = valueField(raw, 'val');
    if (!val.ok) return val;
    if (tree.input.includes(val.input)) return err('val', `${S(val.input)} is already in the tree; the value to insert must be new, as the original guarantees.`);
    return { ok: true, input: { tree: tree.input, val: val.input } };
  },
  generate(rand: () => number) {
    const { text, values } = randomBst(rand, 0, 14);
    let val = randInt(rand, -99, 99);
    while (values.includes(val)) val = randInt(rand, -99, 99);
    return { tree: text, val: S(val) };
  },
};

const insertBrute: Approach<SearchIn, Level> = {
  key: 'brute',
  name: 'Recursive insert',
  idea: 'Let a function insert val into a subtree and return the subtree’s root; on an empty subtree it returns the new node, and each caller re-links its child. Same path and same result as the loop, but it keeps one call frame per level, O(h) extra space.',
  listing: solveFn(
    'tree, val',
    BUILD,
    `  function insert(node) {
    if (node === null) return { val, left: null, right: null };
    if (val < node.val) node.left = insert(node.left);
    else node.right = insert(node.right);
    return node;
  }
  const top = insert(root);`,
    writeLines('top'),
  ),
  syntaxLines: [BUILD_BRACE, 15, writeBrace(17), 26],
  notes: [
    fnNote('inserts val as a new leaf with a recursive helper and returns the new tree', 'tree and val'),
    ...buildNotes(2),
    N(10, 'Defines insert, which puts val into one subtree and returns that subtree’s root.', 'Inserting into a tree is inserting into the correct one of its two subtrees.', 'The returned root is linked back by the caller, so an empty subtree can become a new node.', 'Returning the root avoids special-casing the empty tree and the parent link.', 'Recursive tree updates that may change a child pointer.'),
    N(11, 'Reaching an empty spot: the new node goes here.', 'The search path for val ends at the null child where val belongs, so placing it there keeps the order.', 'Creates the node and hands it back to the caller.', 'Inserting as a leaf never moves an existing node.', 'The base case of BST insertion.'),
    N(12, 'Smaller values go into the left subtree.', 'Everything left of a node must be smaller than it.', 'The recursive result is stored back into node.left; it only changes when node.left was null.', 'Re-assigning on the way back is what attaches the new leaf.', 'Recursing down one side of a BST.'),
    N(13, 'Larger values go into the right subtree.', 'Everything right of a node must be larger, and val is not equal to any value.', 'Same re-linking as the left side.', 'An else is enough: the values are distinct.', 'Recursing down one side of a BST.'),
    N(14, 'Returns this subtree’s root, unchanged.', 'Only a null child is ever replaced; existing nodes keep their place.', 'The caller assigns it back to the same pointer.', 'Returning node keeps the code uniform for every level.', 'The recursive "return the updated root" pattern.'),
    N(16, 'Inserts into the whole tree.', 'For an empty tree the new node becomes the root.', 'top is the root after the insertion.', 'No separate empty-tree branch is needed.', 'Kicking off a recursive helper.'),
    ...writeNotes(17, 'top'),
  ],
  complexity: { time: 'O(h)', space: 'O(h)', reason: 'One call per level on val’s search path, h + 1 calls at most (about log n balanced, n for a chain); each call waits on the stack, so the extra space is O(h) too. Writing the answer tree costs O(n).' },
  run({ tree, val }, t) {
    const w = traceBuild(t, tree);
    const frames: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: [...frames], waiting: [...frames].reverse() });
    t.emit('define', 10, `insert(node) is defined: it puts ${S(val)} into node’s subtree and returns the subtree’s root. The waiting row shows the call stack.`, pic(null));
    t.emit('call', 16, `Call insert on the root, ${w.label(w.root)}.`, pic(w.root));
    const insert = (id: number | null): number => {
      if (id === null) {
        const made = addFresh(w, val);
        t.emit('make', 11, `insert(null): this empty spot is where ${S(val)} belongs. Make the node and return it.`, pic(made));
        return made;
      }
      frames.push(id);
      t.emit('enter', 11, `insert(${w.label(id)}): not null, so ${S(val)} goes somewhere below.`, pic(id));
      const n = w.get(id);
      if (val < w.val(id)) {
        t.emit('left', 12, `${S(val)} < ${S(w.val(id))}: insert into the left subtree, insert(${w.label(w.left(id))}).`, pic(id));
        const c = insert(w.left(id));
        const was = w.left(id);
        if (n !== undefined) n.left = c;
        t.emit('link', 12, was === c ? `${w.label(id)}.left stays ${w.label(c)}.` : `${w.label(id)}.left = the new ${w.label(c)}.`, pic(id));
      } else {
        t.emit('right', 13, `${S(val)} > ${S(w.val(id))}: insert into the right subtree, insert(${w.label(w.right(id))}).`, pic(id));
        const c = insert(w.right(id));
        const was = w.right(id);
        if (n !== undefined) n.right = c;
        t.emit('link', 13, was === c ? `${w.label(id)}.right stays ${w.label(c)}.` : `${w.label(id)}.right = the new ${w.label(c)}.`, pic(id));
      }
      t.emit('return', 14, `Return ${w.label(id)} to its caller, unchanged.`, pic(id));
      frames.pop();
      return id;
    };
    const top = insert(w.root);
    w.root = top;
    t.emit('top', 16, `top is ${w.label(top)}, the root of the tree with ${S(val)} in it.`, pic(top));
    return traceWrite(t, w, top, 17);
  },
};

export const bstInsert: AlgorithmDef<SearchIn, Level> = {
  id: 'bst-insert',
  title: 'Insert a value into a binary search tree',
  source: tufCredit(361, 'Insert a given node in BST', 347, [tufPage('insert-a-given-node-in-bst', 'Insert a given node in BST'), xArticle('x040')]),
  family: 'tree',
  catalogueIds: ['t0361', 'x040'],
  optimalName: 'Walk down and attach a leaf',
  approaches: [insertBrute],
  ...insertParse,
  listing: solveFn(
    'tree, val',
    BUILD,
    `  const fresh = { val, left: null, right: null };
  const top = root === null ? fresh : root;
  let node = root;
  while (node !== null) {
    if (val < node.val) {
      if (node.left === null) {
        node.left = fresh;
        break;
      }
      node = node.left;
    } else {
      if (node.right === null) {
        node.right = fresh;
        break;
      }
      node = node.right;
    }
  }`,
    writeLines('top'),
  ),
  syntaxLines: [BUILD_BRACE, 18, 20, 24, 26, 27, writeBrace(28), 37],
  notes: [
    fnNote('inserts val as a new leaf by walking down the BST, and returns the new tree', 'tree and val'),
    ...buildNotes(2),
    N(10, 'Makes the new node, with no children.', 'Inserted as a leaf, it needs no children of its own.', 'The object is created once and linked in below.', 'Creating it up front keeps the loop to pointer moves.', 'Adding a node to any linked structure.'),
    N(11, 'Decides the root of the answer: the new node if the tree was empty.', 'An empty tree has nowhere to walk, so the new node is the whole tree.', 'Otherwise the root does not change: insertion only adds a leaf.', 'Handling the empty case once, here, keeps the loop free of it.', 'The empty-structure case of an insert.'),
    N(12, 'node starts at the root.', 'The new value’s place is found by searching for it from the top.', 'A pointer moving one level per pass.', 'A loop needs no call stack, unlike the recursive version.', 'Top-down walks in a BST.'),
    N(13, 'Walks while there is a node to compare with.', 'The loop ends by break once the new node is attached (or at once for an empty tree).', 'Each pass compares with one node and either attaches or moves down.', 'Breaking out after attaching is clearer than a flag.', 'Searching for an insertion point.'),
    N(14, 'Smaller values belong on the left.', 'Everything left of a node must be smaller than it.', 'One comparison picks the side.', 'Values are distinct, so there is no tie to decide.', 'Binary search decisions.'),
    N(15, 'Checks whether the left spot is free.', 'A free spot on the correct side is exactly where val keeps the order.', 'A null child means the search for val would end here.', 'Attaching at the first free spot gives the standard leaf insertion.', 'Finding an empty child pointer.'),
    N(16, 'Attaches the new node as the left child.', 'It is smaller than this node and on the correct side of every ancestor.', 'One pointer assignment; no other node moves.', 'Linking a leaf changes nothing else in the tree.', 'Inserting into a BST.'),
    N(17, 'Stops the walk: the value is in.', 'There is nothing left to do once the node is attached.', 'break leaves the while loop.', 'Without it the loop would walk on into the new node.', 'Ending a loop when its job is done.'),
    N(19, 'Moves to the left child and repeats.', 'The left spot is taken, so the place for val is somewhere below it.', 'node goes one level down.', 'Each step discards the other side, so the walk is O(h).', 'Binary search on a tree.'),
    N(21, 'Checks whether the right spot is free.', 'val is larger than this node, so it belongs on the right.', 'A null child means this is the insertion point.', 'Mirror image of the left side.', 'Finding an empty child pointer.'),
    N(22, 'Attaches the new node as the right child.', 'It is larger than this node and on the correct side of every ancestor.', 'One pointer assignment; no other node moves.', 'Same leaf insertion as on the left.', 'Inserting into a BST.'),
    N(23, 'Stops the walk: the value is in.', 'The node is attached, so the search is over.', 'break leaves the while loop.', 'Same reason as on the left side.', 'Ending a loop when its job is done.'),
    N(25, 'Moves to the right child and repeats.', 'The right spot is taken, so val’s place is further down.', 'node goes one level down.', 'One level per pass, as in a search.', 'Binary search on a tree.'),
    ...writeNotes(28, 'top'),
  ],
  complexity: { time: 'O(h)', space: 'O(1)', reason: 'The walk follows one path, at most h + 1 nodes (about log n balanced, n for a chain), with one pointer. Writing the answer tree out costs O(n) on top, as for any function that prints a tree.' },
  run({ tree, val }, t) {
    const w = traceBuild(t, tree);
    const fresh = addFresh(w, val);
    const path: number[] = [];
    let node: number | null = w.root;
    const pic = () => w.viz({ current: node, visited: path });
    t.emit('fresh', 10, `Make the new node ${S(val)}, not linked yet.`, pic());
    const top = w.root === null ? fresh : w.root;
    t.emit('top', 11, w.root === null ? `The tree is empty, so the new node ${S(val)} is the whole tree.` : `The root stays ${w.label(top)}; only a leaf will be added.`, pic());
    w.root = top;
    t.emit('start', 12, `node starts at the root, ${w.label(node)}.`, pic());
    while (node !== null) {
      const at: number = node;
      const n = w.get(at);
      t.emit('loop', 13, `Compare ${S(val)} with ${w.label(at)}.`, pic());
      path.push(at);
      const goLeft = val < w.val(at);
      t.emit('test', 14, goLeft ? `${S(val)} < ${S(w.val(at))}: it belongs on the left.` : `${S(val)} > ${S(w.val(at))}: it belongs on the right.`, pic());
      if (goLeft) {
        const free = w.left(at) === null;
        t.emit('free', 15, free ? `${w.label(at)} has no left child: this is the spot.` : `The left spot is taken by ${w.label(w.left(at))}.`, pic());
        if (free) {
          if (n !== undefined) n.left = fresh;
          t.emit('attach', 16, `${w.label(at)}.left = new node ${S(val)}.`, pic());
          t.emit('stop', 17, 'The value is in place: leave the loop.', pic());
          break;
        }
        node = w.left(at);
        t.emit('down', 19, `Move down to ${w.label(node)}.`, pic());
      } else {
        const free = w.right(at) === null;
        t.emit('free', 21, free ? `${w.label(at)} has no right child: this is the spot.` : `The right spot is taken by ${w.label(w.right(at))}.`, pic());
        if (free) {
          if (n !== undefined) n.right = fresh;
          t.emit('attach', 22, `${w.label(at)}.right = new node ${S(val)}.`, pic());
          t.emit('stop', 23, 'The value is in place: leave the loop.', pic());
          break;
        }
        node = w.right(at);
        t.emit('down', 25, `Move down to ${w.label(node)}.`, pic());
      }
    }
    if (node === null) t.emit('loop', 13, 'node is null: an empty tree has nothing to walk.', pic());
    return traceWrite(t, w, top, 28);
  },
  oracle({ tree, val }) {
    const root = rootOf(tree);
    const add = (n: TreeNode | null): TreeNode => {
      if (n === null) return { val, left: null, right: null };
      if (val < n.val) n.left = add(n.left);
      else n.right = add(n.right);
      return n;
    };
    return levelArray(add(root));
  },
  format: fmtLevel,
  teaching: {
    statement: 'Given a binary search tree with distinct values and a value val that is not in it, insert val so the tree is still a binary search tree, and return the root. Insert it as a new leaf, at the spot where a search for val ends.',
    inputFormat: 'The BST written level by level (null or # for a missing child, null alone for an empty tree), then val.',
    outputFormat: 'The new tree written level by level, e.g. [20, 9, 31, null, 14]. (The original also accepts other valid BSTs with the same values; inserting as a leaf is the standard answer and the one printed here.)',
    intuition: 'Search for val as if it were there. The search falls off the tree at a null child, and that empty spot is exactly where val keeps every node’s left-smaller, right-larger rule.',
    bruteForce: 'A recursive insert that returns the subtree root and re-links each child on the way back. The same O(h) time, but O(h) stack space.',
    optimal: 'Walk down from the root comparing with val; at the first missing child on the correct side, attach the new node. O(h) time, O(1) extra space.',
    edgeCases: ['An empty tree: the new node becomes the root.', 'val is smaller than everything: it becomes the left child of the minimum.', 'val is larger than everything: it becomes the right child of the maximum.', 'A one-sided chain: the walk passes every node.'],
    mistakes: ['Walking until node is null and then having no parent left to attach to.', 'Forgetting the empty tree, where there is no node to attach under.', 'Rebuilding or rebalancing the tree, which changes its shape for no reason.'],
    hints: ['Where would a search for val end if val were already in the tree?', 'You need the parent when you find the empty spot. How do you keep it?', 'What is the answer for an empty tree?'],
    interview: 'Give the iterative leaf insertion (O(h) time, O(1) space) and mention that heights can degrade to n; self-balancing trees (AVL, red-black) add rotations after this same insertion.',
  },
  examples: [
    { name: 'Into the middle', raw: { tree: '20, 9, 31, 4, 14, 25, 40', val: '17' }, why: 'The walk goes left, right, right and attaches 17 under 14.' },
    { name: 'New minimum', raw: { tree: '20, 9, 31, 4, 14, 25, 40', val: '-5' }, why: 'The walk only goes left; -5 becomes the left child of the old minimum 4.' },
    { name: 'Empty tree', raw: { tree: 'null', val: '8' }, why: 'Nothing to walk: the new node is the whole tree.' },
    { name: 'Zigzag on a chain', raw: { tree: '50, 35, null, 20', val: '27' }, why: 'A left-leaning chain; 27 ends up as the right child of 20.' },
    { name: 'Single node', raw: { tree: '10', val: '12' }, why: 'The smallest real tree: 12 becomes the root’s right child.' },
  ],
};

// ───────────────────────────── 348 Delete ─────────────────────────────

/**
 * Checker-style answer for "any valid BST holding the remaining values is correct" (the original's
 * judge accepts every correct shape). Two different correct trees print the same line.
 */
function bstVerdict(o: ReadonlyArray<number | null>): string {
  if (o.length === 0) return 'An empty tree: no values are left.';
  if (!isBstLevel(o)) return `Not a valid BST: ${fmtLevel(o)}.`;
  const vals = inorderOf(rootOf(o));
  return `A valid BST holding ${S(vals.length)} value(s), ascending: ${vals.join(', ')}.`;
}

/** Takes a node that is no longer linked out of the picture. */
function dropNode(w: TreeWorld, id: number): void {
  const at = w.nodes.findIndex((n) => n.id === id);
  if (at >= 0) w.nodes.splice(at, 1);
}

const deleteBrute: Approach<KeyIn, Level> = {
  key: 'brute',
  name: 'Sorted values, rebuild',
  idea: 'List the values in sorted order without the key, then build a fresh balanced BST from that list by always taking the middle value as the root. Easy to get right, but it touches all n nodes and allocates a whole new tree, where the in-place deletion only follows one path.',
  listing: solveFn(
    'tree, key',
    BUILD,
    inorderLines('    if (node.val !== key) vals.push(node.val);'),
    `  function build(lo, hi) {
    if (lo > hi) return null;
    const mid = Math.floor((lo + hi) / 2);
    const node = { val: vals[mid], left: null, right: null };
    node.left = build(lo, mid - 1);
    node.right = build(mid + 1, hi);
    return node;
  }
  const top = build(0, vals.length - 1);`,
    writeLines('top'),
  ),
  syntaxLines: [BUILD_BRACE, inorderBrace(10), 25, writeBrace(27), 36],
  notes: [
    fnNote('deletes key by listing the other values in order and building a new BST from them', 'tree and key'),
    ...buildNotes(2),
    ...inorderNotes(10, { what: 'Records the node’s value unless it is the key.', why: 'The key is the value being deleted; every other value must survive, in sorted order.', how: 'The test skips exactly one node (values are distinct); if key is absent nothing is skipped.' }),
    N(18, 'Defines build, which makes a BST from vals[lo..hi].', 'A sorted list turns into a BST by picking a root and building each side from the values around it.', 'build returns the root of the new subtree, or null for an empty range.', 'Taking the middle as the root keeps the new tree balanced.', 'Building a balanced BST from sorted data.'),
    N(19, 'An empty range gives an empty subtree.', 'This base case ends the recursion below the leaves.', 'lo > hi means no values are left in this range.', 'Returning null lets the caller link it as a missing child directly.', 'The base case of divide-and-conquer on a range.'),
    N(20, 'Picks the middle position of the range.', 'Half the values go left and half go right, so the depth stays about log n.', 'Integer division rounds down when the range has an even length.', 'Any position would give a valid BST; the middle gives the shortest one.', 'Binary splitting of a sorted range.'),
    N(21, 'Makes the node for the middle value.', 'Everything before mid is smaller and everything after it larger, exactly the BST rule.', 'A new object; the old tree’s nodes are not reused.', 'Fresh nodes keep this method simple at the cost of extra memory.', 'Constructing tree nodes from data.'),
    N(22, 'Builds the left subtree from the smaller values.', 'All values left of mid are smaller than this node.', 'The recursive call returns that subtree’s root.', 'Recursion on the left half mirrors the definition of a BST.', 'Divide and conquer.'),
    N(23, 'Builds the right subtree from the larger values.', 'All values right of mid are larger than this node.', 'Same call on the other half.', 'Both halves are built the same way.', 'Divide and conquer.'),
    N(24, 'Returns the finished subtree.', 'The caller links it as its child, or it becomes the whole tree.', 'node now has both children set.', 'Returning the root is the usual contract for tree builders.', 'The end of a recursive builder.'),
    N(26, 'Builds the whole new tree from every remaining value.', 'This is the answer: a BST holding all values but the key.', 'An empty list gives null, an empty tree.', 'The old tree is simply discarded.', 'Kicking off a recursive builder.'),
    ...writeNotes(27, 'top'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The inorder walk reads all n nodes, the build makes n − 1 new nodes, and vals holds every value. The tree changes shape everywhere, which the original’s checker accepts because it is still a valid BST.' },
  run({ tree, key }, t) {
    const w = traceBuild(t, tree);
    const vals = traceInorder(t, w, 10, (v) => v !== key, `Skip ${S(key)}: it is the value being deleted.`);
    const nw = new TreeWorld();
    const frames: number[] = [];
    const pic = (current: number | null) => nw.viz({ current, waiting: [...frames].reverse(), output: [[...vals]] });
    t.emit('define', 18, `build(lo, hi) is defined: it turns vals[lo..hi] into a balanced BST. vals is [${vals.join(', ')}].`, pic(null));
    t.emit('call', 26, `Call build(0, ${S(vals.length - 1)}) for all ${S(vals.length)} remaining value(s).`, pic(null));
    const build = (lo: number, hi: number): number | null => {
      if (lo > hi) {
        t.emit('base', 19, `build(${S(lo)}, ${S(hi)}): an empty range gives null.`, pic(frames[frames.length - 1] ?? null));
        return null;
      }
      t.emit('range', 19, `build(${S(lo)}, ${S(hi)}): ${S(hi - lo + 1)} value(s) to place.`, pic(frames[frames.length - 1] ?? null));
      const mid = Math.floor((lo + hi) / 2);
      t.emit('mid', 20, `The middle position is ${S(mid)}, value ${S(vals[mid] ?? 0)}.`, pic(frames[frames.length - 1] ?? null), [['mid', mid]]);
      const id = 200 + mid;
      nw.nodes.push({ id, value: vals[mid] ?? 0, left: null, right: null });
      if (nw.root === null) nw.root = id;
      frames.push(id);
      t.emit('node', 21, `Make node ${S(vals[mid] ?? 0)}; its children come from the values on each side.`, pic(id));
      const n = nw.get(id);
      t.emit('left', 22, `Left subtree from positions ${S(lo)}..${S(mid - 1)}.`, pic(id));
      const l = build(lo, mid - 1);
      if (n !== undefined) n.left = l;
      t.emit('right', 23, `node ${S(vals[mid] ?? 0)}.left is ${nw.label(l)}; now the right subtree from positions ${S(mid + 1)}..${S(hi)}.`, pic(id));
      const r = build(mid + 1, hi);
      if (n !== undefined) n.right = r;
      t.emit('return', 24, `node ${S(vals[mid] ?? 0)}.right is ${nw.label(r)}; return node ${S(vals[mid] ?? 0)}.`, pic(id));
      frames.pop();
      return id;
    };
    const top = build(0, vals.length - 1);
    t.emit('top', 26, top === null ? 'No values remain: the new tree is empty.' : `top is ${nw.label(top)}, the root of the rebuilt tree.`, pic(top));
    return traceWrite(t, nw, top, 27);
  },
};

export const bstDelete: AlgorithmDef<KeyIn, Level> = {
  id: 'bst-delete',
  title: 'Delete a value from a binary search tree',
  source: credit(103, 'Delete a node in BST', 348, 'delete-a-node-in-bst'),
  family: 'tree',
  catalogueIds: ['t0103'],
  optimalName: 'Find it, splice out or swap with the successor',
  approaches: [deleteBrute],
  fields: [
    { name: 'tree', label: 'Binary search tree, level by level', hint: BST_HINT },
    { name: 'key', label: 'Value to delete', hint: 'One whole number from -99 to 99. It may be missing from the tree.' },
  ],
  limits: '1–15 nodes, distinct values from -99 to 99, and the tree must be a valid BST; key from -99 to 99. (The original allows up to 10^4 nodes with values up to ±10^8.)',
  parse(raw) {
    const tree = parseBst(raw);
    if (!tree.ok) return tree;
    const key = valueField(raw, 'key');
    if (!key.ok) return key;
    return { ok: true, input: { tree: tree.input, key: key.input } };
  },
  generate(rand) {
    const { text, values } = randomBst(rand);
    return { tree: text, key: S(pickQuery(rand, values)) };
  },
  listing: solveFn(
    'tree, key',
    BUILD,
    `  let parent = null;
  let node = root;
  while (node !== null && node.val !== key) {
    parent = node;
    node = key < node.val ? node.left : node.right;
  }
  let top = root;
  if (node !== null) {
    if (node.left !== null && node.right !== null) {
      parent = node;
      let s = node.right;
      while (s.left !== null) {
        parent = s;
        s = s.left;
      }
      node.val = s.val;
      node = s;
    }
    const child = node.left !== null ? node.left : node.right;
    if (parent === null) top = child;
    else if (parent.left === node) parent.left = child;
    else parent.right = child;
  }`,
    writeLines('top'),
  ),
  syntaxLines: [BUILD_BRACE, 15, 24, 27, 32, writeBrace(33), 42],
  notes: [
    fnNote('removes key from the BST in place and returns the root of the result', 'tree and key'),
    ...buildNotes(2),
    N(10, 'parent will trail one step behind node.', 'Removing a node means changing its parent’s pointer, so the parent must be known.', 'null means node is the root, which has no parent.', 'Keeping the parent during the walk avoids a second search for it.', 'Deleting from any linked structure.'),
    N(11, 'node starts at the root.', 'The node to delete is found by an ordinary BST search.', 'A pointer moving one level per pass.', 'A loop needs no call stack.', 'Top-down walks in a BST.'),
    N(12, 'Searches until it finds key or falls off the tree.', 'Only the path towards key can contain it.', 'Both stop conditions are in the loop test; node is the match or null.', 'The same loop as a plain search, with parent tracking added.', 'Searching a BST.'),
    N(13, 'Remembers the current node as the parent.', 'If the next step finds key, this is the pointer to change.', 'parent is set before node moves down.', 'Updating parent first keeps the two exactly one level apart.', 'Trailing-pointer technique.'),
    N(14, 'Moves left or right by comparing with key.', 'The other side cannot hold key in a BST.', 'One comparison picks the side.', 'Discarding a side each step makes the search O(h).', 'Binary search on a tree.'),
    N(16, 'top is the root of the answer; it changes only if the root is removed.', 'Deleting any other node leaves the root where it was.', 'It may be replaced on line 29.', 'Keeping the answer root in a variable handles the root case without special code elsewhere.', 'Deletions that may remove the head of a structure.'),
    N(17, 'Does the deletion only if key was found.', 'If key is not in the tree, the tree is returned unchanged.', 'node is null exactly when the search fell off the tree.', 'Wrapping the work in one if keeps the "not found" case free.', 'Guarding a removal.'),
    N(18, 'Checks for the hard case: two children.', 'A node with two children cannot simply be cut out; something must take its place.', 'Both child pointers must be non-null.', 'The usual fix is to move in the next larger value and delete that node instead.', 'BST deletion with two children.'),
    N(19, 'The successor search starts below node, so node becomes the parent.', 'The successor’s parent is needed to unlink it; at first that parent is node itself.', 'parent is reset from node’s parent to node.', 'Reusing parent lets the common splice code below remove the successor.', 'Finding a node together with its parent.'),
    N(20, 's starts at the right child.', 'The next larger value than node’s is the smallest value in its right subtree.', 's will slide left from here.', 'The successor keeps the BST rule: it is larger than everything on the left and smaller than the rest on the right.', 'Inorder successor of a node with a right subtree.'),
    N(21, 'Slides left while there is a left child.', 'The smallest value of a subtree is its leftmost node.', 'The loop stops on a node with no left child.', 'This is the same walk as finding a BST’s minimum.', 'Finding the leftmost node.'),
    N(22, 'Keeps parent one step behind s.', 'The successor will be unlinked from this parent.', 'Set before s moves.', 'The same trailing pointer as in the search.', 'Trailing-pointer technique.'),
    N(23, 'Moves s one step left.', 'A smaller value is still in the right subtree.', 's goes one level down.', 'One step per pass, at most h in total.', 'Finding the leftmost node.'),
    N(25, 'Copies the successor’s value into node.', 'node now holds the next larger value, which keeps the order on both sides of it; the old value is gone.', 'Only the value moves; node keeps its place and both children.', 'Moving a value is simpler than moving the node with all its links.', 'Two-children deletion by value swap.'),
    N(26, 'Now the successor node is the one to remove.', 'Its value lives on in node, and it has no left child, so it is easy to cut out.', 'node points at s; parent is s’s parent.', 'Turning the hard case into the easy one lets one piece of code finish both.', 'Reducing a case to a simpler one.'),
    N(28, 'Picks node’s only child, or null if it has none.', 'A node with at most one child is removed by letting that child take its place.', 'At this point node has no more than one child.', 'Choosing the child in one line covers the leaf case too (child is null).', 'Splicing a node out of a tree.'),
    N(29, 'If node is the root, the child becomes the new root.', 'The root has no parent pointer to change, so the answer root changes instead.', 'parent is null only when key was at the root and was spliced directly.', 'Handling it through top keeps the return value correct.', 'Deleting the head of a linked structure.'),
    N(30, 'If node is its parent’s left child, the child replaces it there.', 'The child’s whole subtree was already on that side of the parent, so the order holds.', 'Compares node objects, not values.', 'Comparing references works even after the value copy on line 25.', 'Re-linking around a removed node.'),
    N(31, 'Otherwise node is the right child: the child replaces it there.', 'Same reasoning on the right side.', 'One pointer assignment finishes the removal.', 'No other node needs to move.', 'Re-linking around a removed node.'),
    ...writeNotes(33, 'top'),
  ],
  complexity: { time: 'O(h)', space: 'O(1)', reason: 'The search and the successor walk each follow one downward path, together at most about h + 1 nodes (log n balanced, n for a chain). Only a few pointers are kept. Writing the answer tree out costs O(n).' },
  run({ tree, key }, t) {
    const w = traceBuild(t, tree);
    let parent: number | null = null;
    let node: number | null = w.root;
    const path: number[] = [];
    const pic = () => w.viz({ current: node, visited: path });
    t.emit('parent', 10, 'parent = null: the root has no parent.', pic(), [['parent', null]]);
    t.emit('start', 11, `node starts at the root, ${w.label(node)}.`, pic());
    for (;;) {
      const go = node !== null && w.val(node) !== key;
      t.emit('check', 12, node === null ? `node is null: ${S(key)} is not in the tree.` : go ? `${S(w.val(node))} is not ${S(key)}: keep searching.` : `${w.label(node)} holds ${S(key)}: found the node to delete.`, pic());
      if (!go || node === null) break;
      const at: number = node;
      parent = at;
      path.push(at);
      t.emit('trail', 13, `parent = ${w.label(at)}.`, pic(), [['parent', w.val(at)]]);
      const goLeft = key < w.val(at);
      node = goLeft ? w.left(at) : w.right(at);
      t.emit('step', 14, `${S(key)} ${goLeft ? '<' : '>'} ${S(w.val(at))}: move ${goLeft ? 'left' : 'right'} to ${w.label(node)}.`, pic());
    }
    let top = w.root;
    t.emit('top', 16, `top = ${w.label(top)}; it changes only if the root itself is removed.`, pic());
    t.emit('found', 17, node === null ? `${S(key)} was not found: the tree stays as it is.` : `${S(key)} was found, so remove ${w.label(node)}.`, pic());
    if (node !== null) {
      let target: number = node;
      const two = w.left(target) !== null && w.right(target) !== null;
      t.emit('two', 18, two ? `${w.label(target)} has two children: bring in its successor’s value instead.` : `${w.label(target)} has at most one child: it can be cut out directly.`, pic());
      if (two) {
        parent = target;
        t.emit('reset', 19, `parent = ${w.label(target)}: the successor lies in its right subtree.`, pic(), [['parent', w.val(target)]]);
        let s: number = w.right(target) ?? target;
        node = s;
        t.emit('succ', 20, `s starts at the right child, ${w.label(s)}.`, pic(), [['s', w.val(s)]]);
        for (;;) {
          const l = w.left(s);
          t.emit('slide', 21, l !== null ? `${w.label(s)} has a smaller left child: keep sliding left.` : `${w.label(s)} has no left child: it is the successor.`, pic());
          if (l === null) break;
          parent = s;
          path.push(s);
          t.emit('trail', 22, `parent = ${w.label(s)}.`, pic(), [['parent', w.val(s)]]);
          s = l;
          node = s;
          t.emit('down', 23, `s moves left to ${w.label(s)}.`, pic(), [['s', w.val(s)]]);
        }
        const old = w.val(target);
        const tn = w.get(target);
        if (tn !== undefined) tn.value = w.val(s);
        node = target;
        t.emit('copy', 25, `Copy ${S(w.val(s))} into the node that held ${S(old)}: ${S(old)} is gone, and the order still holds.`, pic());
        target = s;
        node = s;
        t.emit('switch', 26, `Now remove the successor’s old node (${S(w.val(s))}); it has no left child.`, pic());
      }
      const child = w.left(target) ?? w.right(target);
      t.emit('child', 28, child === null ? `${w.label(target)} has no children: it is replaced by null.` : `${w.label(target)}’s only child is ${w.label(child)}; it takes its place.`, pic());
      if (parent === null) {
        top = child;
        w.root = child;
        dropNode(w, target);
        node = null;
        t.emit('root', 29, `The removed node was the root, so top = ${w.label(child)}.`, pic());
      } else {
        t.emit('root', 29, `parent is ${w.label(parent)}, so the root stays.`, pic());
        const pn = w.get(parent);
        const isLeft = w.left(parent) === target;
        if (isLeft && pn !== undefined) pn.left = child;
        if (isLeft) {
          dropNode(w, target);
          node = null;
          t.emit('relink', 30, `${w.label(parent)}.left = ${w.label(child)}; the old node is unlinked.`, pic());
        } else {
          t.emit('relink', 30, `It is not the left child of ${w.label(parent)}, so it must be the right one.`, pic());
          if (pn !== undefined) pn.right = child;
          dropNode(w, target);
          node = null;
          t.emit('relink', 31, `${w.label(parent)}.right = ${w.label(child)}; the old node is unlinked.`, pic());
        }
      }
    }
    return traceWrite(t, w, top, 33);
  },
  oracle({ tree, key }) {
    // Any valid BST with the remaining values is correct: a chain leaning right is the simplest one.
    const vals = tree.filter((v): v is number => v !== null && v !== key).sort((a, b) => a - b);
    const out: Level = [];
    vals.forEach((v, i) => {
      if (i > 0) out.push(null);
      out.push(v);
    });
    return out;
  },
  format: bstVerdict,
  teaching: {
    statement: 'Given a binary search tree with distinct values and a value key, remove the node holding key (if there is one) so that what remains is still a binary search tree, and return its root.',
    inputFormat: 'The BST written level by level (null or # for a missing child), then key.',
    outputFormat: 'The tree after the deletion. Many shapes are correct, so Odyssey checks it the way the original’s judge does: it must be a valid BST holding exactly the remaining values. The answer line reports that check and the values in order.',
    intuition: 'Find the node. With no children it just disappears; with one child, that child moves up into its place. With two children, copy in the next larger value (the leftmost node of its right subtree) and delete that node instead, which has at most one child.',
    bruteForce: 'Collect the values in sorted order, leave out key, and build a new balanced BST from the list. O(n) time and space, and the whole tree changes shape.',
    optimal: 'Search for key while remembering the parent; splice out a node with at most one child, or replace a two-child node’s value with its inorder successor and splice the successor out. O(h) time, O(1) extra space.',
    edgeCases: ['key is not in the tree: the tree is returned unchanged.', 'key is at the root: the root pointer itself changes.', 'The only node is deleted: the answer is an empty tree.', 'The successor is the right child itself (it has no left child), so the successor walk takes no steps.'],
    mistakes: ['Cutting out a two-child node and losing one of its subtrees.', 'Forgetting that the root has no parent, so its deletion must change the returned root.', 'Taking the successor from the left subtree (that is the predecessor; it works too, but mixing the two breaks the order).'],
    hints: ['Which cases are easy: a leaf, or a node with one child?', 'Which value could replace a two-child node without breaking the order?', 'Where is the smallest value of the right subtree?'],
    interview: 'Name the three cases (leaf, one child, two children) before coding, and say that either the inorder successor or predecessor may replace a two-child node; both keep O(h) time.',
  },
  examples: [
    { name: 'Two children, deep successor', raw: { tree: '41, 18, 63, 7, 26, 52, 80, null, null, 22, 33, null, 57', key: '18' }, why: 'The successor of 18 is 22, two steps down; 22 moves up and its old leaf is removed.' },
    { name: 'Successor is the right child', raw: { tree: '41, 18, 63, 7, 26, 52, 80, null, null, 22, 33, null, 57', key: '63' }, why: '63’s right child 80 has no left child, so it is the successor at once; it is unlinked from the right.' },
    { name: 'One child', raw: { tree: '41, 18, 63, 7, 26, 52, 80, null, null, 22, 33, null, 57', key: '52' }, why: '52 has only a right child, 57, which moves up into its place as 63’s left child.' },
    { name: 'Root with one child', raw: { tree: '12, null, 30, 25', key: '12' }, why: 'The root has no parent pointer to change, so the answer’s root becomes 30.' },
    { name: 'Not in the tree', raw: { tree: '41, 18, 63, 7, 26, 52, 80, null, null, 22, 33, null, 57', key: '40' }, why: 'The search falls off the tree; nothing changes.' },
    { name: 'Only node', raw: { tree: '-6', key: '-6' }, why: 'Deleting the only node leaves an empty tree.' },
  ],
};

// ───────────────────────────── 349 K-th smallest and largest ─────────────────────────────

interface KthIn {
  readonly tree: Level;
  readonly k: number;
}

const kthBrute: Approach<KthIn, Pair> = {
  key: 'brute',
  name: 'Sorted list',
  idea: 'List every value in sorted order with an inorder walk, then read position k − 1 from the front and position k from the back. Simple, but it always walks all n nodes and stores all n values, even when k is 1.',
  listing: solveFn('tree, k: K', BUILD, inorderLines(), '  return [vals[K - 1], vals[vals.length - K]];'),
  syntaxLines: [BUILD_BRACE, inorderBrace(10), 19],
  notes: [
    fnNote('reads the k-th smallest and k-th largest value off the sorted list of the BST’s values', 'tree and k, renamed K because the building lines already use a k'),
    ...buildNotes(2),
    ...inorderNotes(10),
    N(18, 'Returns the k-th value from each end of the sorted list.', 'In increasing order, the k-th smallest sits at index k − 1 and the k-th largest at index n − k.', 'k is 1-based, so both indices shift by one from k.', 'Once the list exists, each answer is one array read.', 'Order statistics on sorted data.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The inorder walk visits all n nodes and stores all n values, whatever k is; the call stack adds O(h).' },
  run({ tree, k }, t) {
    const w = traceBuild(t, tree);
    const vals = traceInorder(t, w, 10);
    const out: Pair = [vals[k - 1] ?? 0, vals[vals.length - k] ?? 0];
    t.emit('return', 18, `vals has ${S(vals.length)} values. The ${S(k)}-th smallest is vals[${S(k - 1)}] = ${S(out[0])}, the ${S(k)}-th largest is vals[${S(vals.length - k)}] = ${S(out[1])}.`, w.viz({ output: [[...vals]] }), [['answer', [...out]]]);
    return out;
  },
};

export const bstKth: AlgorithmDef<KthIn, Pair> = {
  id: 'bst-kth',
  title: 'K-th smallest and largest in a binary search tree',
  source: credit(33, 'Kth Smallest and Largest element in BST', 349, 'kth-smallest-and-largest-element-in-bst'),
  family: 'tree',
  catalogueIds: ['t0033'],
  optimalName: 'Inorder with a counter, stopping early',
  approaches: [kthBrute],
  fields: [
    { name: 'tree', label: 'Binary search tree, level by level', hint: BST_HINT },
    { name: 'k', label: 'k', hint: 'A whole number from 1 to the number of nodes.' },
  ],
  limits: '1–15 nodes, distinct values from -99 to 99, and the tree must be a valid BST; 1 ≤ k ≤ number of nodes. (The original allows up to 10^4 nodes with values from 0 to 10^5.)',
  parse(raw) {
    const tree = parseBst(raw);
    if (!tree.ok) return tree;
    const n = tree.input.filter((v) => v !== null).length;
    const k = intValue(raw['k'], 'k', 1, n);
    if (!k.ok) return k;
    return { ok: true, input: { tree: tree.input, k: k.input } };
  },
  generate(rand) {
    const { text, values } = randomBst(rand);
    return { tree: text, k: S(randInt(rand, 1, values.length)) };
  },
  listing: solveFn(
    'tree, k: K',
    BUILD,
    `  function kth(first, second) {
    const stack = [];
    let node = root;
    let count = 0;
    while (node !== null || stack.length > 0) {
      if (node !== null) {
        stack.push(node);
        node = node[first];
      } else {
        node = stack.pop();
        count++;
        if (count === K) return node.val;
        node = node[second];
      }
    }
  }
  return [kth('left', 'right'), kth('right', 'left')];`,
  ),
  syntaxLines: [BUILD_BRACE, 18, 23, 24, 25, 27],
  notes: [
    fnNote('finds the k-th smallest and k-th largest value with an inorder walk that stops at the k-th node', 'tree and k, renamed K because the building lines already use a k'),
    ...buildNotes(2),
    N(10, 'Defines kth: an inorder walk that goes `first` side, node, `second` side.', 'With first = left it lists values smallest first; with first = right it lists them largest first.', 'The side names are used as property keys, node[first] and node[second].', 'One function serves both answers instead of two mirror-image copies.', 'Order statistics in a BST from either end.'),
    N(11, 'Starts an empty stack of nodes whose first side is still being explored.', 'After finishing that side the walk must return to the node; the stack remembers the way back.', 'push puts a node on top, pop takes back the most recent one.', 'An explicit stack lets the walk stop the moment the k-th value appears.', 'Iterative inorder traversal.'),
    N(12, 'node starts at the root.', 'The walk begins at the top and slides towards the smallest (or largest) value.', 'node becomes null each time the walk falls off the tree.', 'A separate current pointer means the stack only holds unfinished nodes.', 'Pointer-walking a tree.'),
    N(13, 'count is how many values have been visited in order so far.', 'The answer is the value visited when count reaches k.', 'It goes up by one per popped node.', 'Counting replaces storing the whole sorted list.', 'Stopping a traversal at the k-th item.'),
    N(14, 'Keeps going while there is a node to stand on or one to return to.', 'The k-th value is always reached before the walk ends, because k ≤ n.', 'The return inside the loop ends it early.', 'Testing both conditions handles every shape without a special case.', 'The main loop of iterative inorder.'),
    N(15, 'Checks whether the walk stands on a real node.', 'A real node may have more values on its first side; null means that side is finished.', 'Two branches: go further, or come back up.', 'One loop with a branch is the compact iterative inorder.', 'Deciding between descending and returning.'),
    N(16, 'Saves the node before going further to its first side.', 'Its value must wait until every value on that side has been counted.', 'The node stays on the stack until the walk returns.', 'Saving the node, not the value, keeps the way to its second side.', 'Remembering a node to revisit later.'),
    N(17, 'Moves to the first side (left for smallest, right for largest).', 'The next value in this order is deeper on that side.', 'node may become null, which sends the next pass to the else branch.', 'node[first] reads .left or .right depending on the call.', 'Finding the leftmost (or rightmost) node of a subtree.'),
    N(19, 'Comes back to the most recently saved node.', 'Everything on its first side has been counted, so it is the next value in order.', 'pop returns the top of the stack.', 'The stack gives exactly the node recursion would return to.', 'Returning from a subtree without recursion.'),
    N(20, 'Counts this value.', 'It is the next value in sorted (or reverse sorted) order.', 'count++ adds one.', 'Counting on the way back up is what makes the order inorder.', 'The visit step of inorder.'),
    N(21, 'Stops as soon as the k-th value is reached.', 'Nothing after it can change the answer.', 'Returns the value straight out of the walk.', 'Stopping early is the whole gain over listing every value.', 'Early exit from a traversal.'),
    N(22, 'Moves on to the second side.', 'Values there come after this node in the current order.', 'If there is none, node is null and the next pass pops again.', 'The node itself is finished, so it is not pushed again.', 'Continuing an inorder walk.'),
    N(26, 'Runs the walk forwards for the k-th smallest, then mirrored for the k-th largest.', 'Swapping the sides reverses the order, so the k-th visited becomes the k-th largest.', 'The two calls are independent; each builds its own stack.', 'Reverse inorder avoids counting n first to compute n − k + 1.', 'Getting both ends with one helper.'),
  ],
  complexity: { time: 'O(h + k)', space: 'O(h)', reason: 'Each walk goes down at most h levels and then visits only k values before stopping; the stack holds at most the nodes on one root-to-leaf path. With k near n this is O(n), but small k is much cheaper than listing everything.' },
  run({ tree, k }, t) {
    const w = traceBuild(t, tree);
    t.emit('define', 10, `kth(first, second) is defined: an inorder walk in the chosen direction that stops at the ${S(k)}-th value.`, w.viz());
    const kth = (first: 'left' | 'right', second: 'left' | 'right'): number => {
      const word = first === 'left' ? 'smallest' : 'largest';
      const stack: number[] = [];
      const seen: number[] = [];
      let node: number | null = w.root;
      let count = 0;
      const pic = () => w.viz({ current: node, visited: seen, waiting: [...stack].reverse(), output: [seen.map((id) => w.val(id))] });
      const side = (id: number | null, s: 'left' | 'right') => (s === 'left' ? w.left(id) : w.right(id));
      t.emit('stack', 11, `Looking for the ${S(k)}-th ${word}: the stack starts empty (waiting row, top first).`, pic());
      t.emit('start', 12, `node starts at the root, ${w.label(node)}.`, pic());
      t.emit('count', 13, 'count = 0: no values visited yet.', pic(), [['count', 0]]);
      for (;;) {
        t.emit('loop', 14, node !== null ? `Standing on ${w.label(node)}, so keep going.` : `node is null but ${S(stack.length)} node(s) wait on the stack.`, pic());
        t.emit('test', 15, node !== null ? `${w.label(node)} is real: save it and go ${first}.` : `The ${first} side is finished: come back up.`, pic());
        if (node !== null) {
          stack.push(node);
          t.emit('push', 16, `Push ${w.label(node)}.`, pic());
          const from: number = node;
          node = side(from, first);
          t.emit('down', 17, `Move ${first} from ${w.label(from)} to ${w.label(node)}.`, pic());
        } else {
          node = stack.pop() ?? null;
          t.emit('pop', 19, `Pop ${w.label(node)}: everything ${first === 'left' ? 'smaller' : 'larger'} than it is counted.`, pic());
          count++;
          if (node !== null) seen.push(node);
          t.emit('count', 20, `count = ${S(count)}: ${S(w.val(node))} is the ${S(count)}-th ${word}.`, pic(), [['count', count]]);
          const hit = count === k;
          t.emit('hit', 21, hit ? `count reached k = ${S(k)}: return ${S(w.val(node))}.` : `count ${S(count)} is not yet k = ${S(k)}.`, pic());
          if (hit) return w.val(node);
          const from: number | null = node;
          node = side(from, second);
          t.emit('turn', 22, `Move ${second} from ${w.label(from)} to ${w.label(node)}.`, pic());
        }
      }
    };
    t.emit('call', 26, `First call kth('left', 'right') for the ${S(k)}-th smallest.`, w.viz());
    const small = kth('left', 'right');
    t.emit('call', 26, `The ${S(k)}-th smallest is ${S(small)}. Now call kth('right', 'left') for the ${S(k)}-th largest.`, w.viz());
    const large = kth('right', 'left');
    t.emit('return', 26, `Return [${S(small)}, ${S(large)}].`, w.viz({ output: [[small, large]] }), [['answer', [small, large]]]);
    return [small, large];
  },
  oracle({ tree, k }) {
    const vals = tree.filter((v): v is number => v !== null).sort((a, b) => a - b);
    return [vals[k - 1] ?? 0, vals[vals.length - k] ?? 0];
  },
  format: fmtPair,
  teaching: {
    statement: 'Given a binary search tree with distinct values and a number k (1-based, at most the number of nodes), return the k-th smallest and the k-th largest value in the tree.',
    inputFormat: 'The BST written level by level (null or # for a missing child), then k.',
    outputFormat: 'Two numbers, [k-th smallest, k-th largest].',
    intuition: 'Inorder lists a BST’s values smallest first, so the k-th smallest is simply the k-th node inorder visits. Walking the mirror order (right, node, left) lists them largest first.',
    bruteForce: 'Collect all values with an inorder walk into a sorted list and read index k − 1 and index n − k. O(n) time and space.',
    optimal: 'An iterative inorder walk that counts visited nodes and stops at the k-th; the same walk with left and right swapped gives the k-th largest. O(h + k) time, O(h) space.',
    edgeCases: ['k = 1: the minimum and the maximum.', 'k = n: the k-th smallest is the maximum and the k-th largest is the minimum.', 'A single node with k = 1: both answers are that value.', 'An odd n with k in the middle: both answers are the same median value.'],
    mistakes: ['Using a 0-based k, which is off by one.', 'Computing the k-th largest as the (n − k)-th smallest instead of the (n − k + 1)-th.', 'Counting nodes on the way down (preorder) instead of on the way back up.'],
    hints: ['In which traversal order do a BST’s values come out sorted?', 'Do you need the whole sorted list, or only a count?', 'How do you get the values largest first?'],
    interview: 'Explain the O(h + k) early stop, then mention the follow-up: if the tree changes often and k-th queries are frequent, store subtree sizes in each node to answer in O(h).',
  },
  examples: [
    { name: 'Middle k', raw: { tree: '24, 11, 37, 6, 15, 30, 45, 2, null, 13', k: '3' }, why: 'The sorted values are 2, 6, 11, 13, 15, 24, 30, 37, 45: the 3rd smallest is 11 and the 3rd largest is 30.' },
    { name: 'k = 1', raw: { tree: '24, 11, 37, 6, 15, 30, 45, 2, null, 13', k: '1' }, why: 'The minimum and the maximum; each walk stops at the first value it pops.' },
    { name: 'k = n', raw: { tree: '24, 11, 37, 6, 15, 30, 45, 2, null, 13', k: '9' }, why: 'The 9th smallest is the maximum and the 9th largest the minimum; both walks visit every node.' },
    { name: 'Chain with zero', raw: { tree: '0, null, 5, null, 9', k: '2' }, why: 'A right-leaning chain of three: the 2nd smallest and the 2nd largest are both 5.' },
    { name: 'Single node', raw: { tree: '7', k: '1' }, why: 'One node: both answers are 7.' },
  ],
};

// ───────────────────────────── 350 Is it a BST? ─────────────────────────────

const showBound = (b: number): string => (b === Infinity ? '∞' : b === -Infinity ? '-∞' : S(b));

const isBstBrute: Approach<BstIn, boolean> = {
  key: 'brute',
  name: 'Compare each node with its whole subtrees',
  idea: 'Apply the definition literally: for every node, check that every value in its left subtree is smaller and every value in its right subtree larger, then do the same for both children. Correct, but each node’s subtrees are re-read for every ancestor, O(n²) on a long chain.',
  listing: solveFn(
    'tree',
    BUILD,
    `  function all(node, test) {
    if (node === null) return true;
    return test(node.val) && all(node.left, test) && all(node.right, test);
  }
  function check(node) {
    if (node === null) return true;
    if (!all(node.left, (v) => v < node.val)) return false;
    if (!all(node.right, (v) => v > node.val)) return false;
    return check(node.left) && check(node.right);
  }
  return check(root);`,
  ),
  syntaxLines: [BUILD_BRACE, 13, 19, 21],
  notes: [
    fnNote('decides whether the tree is a BST by comparing every node with all values below it'),
    ...buildNotes(2),
    N(10, 'Defines all: does every value in a subtree pass a test?', 'The BST rule is about whole subtrees, not just children, so whole subtrees must be checked.', 'test is a small function such as v < 9; all applies it to every node below.', 'Passing the test as a function lets one helper serve both sides.', 'Checking a property over every node of a subtree.'),
    N(11, 'An empty subtree passes any test.', 'There is no value in it that could break the rule.', 'Returns true for null.', 'This base case ends the recursion at missing children.', 'The base case of an "every element" check.'),
    N(12, 'This value must pass, and so must everything on both sides below it.', 'One failing value anywhere makes the whole subtree fail.', '&& stops at the first false, so a failure ends the search early.', 'Short-circuiting saves work but the worst case still reads the whole subtree.', 'Recursive "for all" over a tree.'),
    N(14, 'Defines check: is this subtree a BST?', 'A tree is a BST when its root is in order with both whole subtrees and both subtrees are BSTs.', 'check returns true or false.', 'Following the definition word for word is easy to trust, though slow.', 'Recursive validation of a tree property.'),
    N(15, 'An empty subtree is a BST.', 'There is nothing in it to be out of order.', 'Returns true for null.', 'The usual base case, so leaves need no special code.', 'The base case of tree validation.'),
    N(16, 'Every value on the left must be smaller than this node.', 'This is the BST rule for the left side; checking only the left child would miss deeper values.', 'all walks the whole left subtree with the test v < node.val.', 'Strictly smaller: an equal value breaks the rule, so repeats are not allowed.', 'Checking a node against a whole subtree.'),
    N(17, 'Every value on the right must be larger than this node.', 'The same rule for the right side.', 'all walks the whole right subtree with the test v > node.val.', 'Strictly larger, for the same reason as the left side.', 'Checking a node against a whole subtree.'),
    N(18, 'Then both subtrees must themselves be BSTs.', 'The root being in order says nothing about the order inside each subtree.', '&& skips the right side if the left already failed.', 'The same function applied one level down.', 'Recursive validation.'),
    N(20, 'Checks the whole tree from the root.', 'The answer is whether the entire tree is a BST.', 'Returns the result of check.', 'One call starts everything.', 'Kicking off a recursive helper.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(h)', reason: 'Every node is re-read once for each of its ancestors, which is O(n·h): O(n log n) for a balanced tree but O(n²) for a chain. The recursion is at most about 2h frames deep.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const frames: number[] = [];
    const seen: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: seen, waiting: [...frames].reverse() });
    t.emit('define', 10, 'all(node, test) is defined: does every value in a subtree pass the test?', pic(null));
    t.emit('define', 14, 'check(node) is defined: is this subtree a BST? The waiting row shows the check calls, innermost first.', pic(null));
    const all = (id: number | null, pivot: number, smaller: boolean): boolean => {
      const rule = `${smaller ? '<' : '>'} ${S(pivot)}`;
      if (id === null) {
        t.emit('none', 11, `all(null): an empty subtree cannot break "${rule}".`, pic(frames[frames.length - 1] ?? null));
        return true;
      }
      const v = w.val(id);
      const pass = smaller ? v < pivot : v > pivot;
      t.emit('test', 12, pass ? `${S(v)} ${rule}: fine; check its children too.` : `${S(v)} is not ${rule}: the rule is broken.`, pic(id));
      if (!pass) return false;
      return all(w.left(id), pivot, smaller) && all(w.right(id), pivot, smaller);
    };
    const check = (id: number | null): boolean => {
      if (id === null) {
        t.emit('base', 15, 'check(null): an empty subtree is a BST.', pic(frames[frames.length - 1] ?? null));
        return true;
      }
      frames.push(id);
      seen.push(id);
      const v = w.val(id);
      t.emit('enter', 15, `check(${w.label(id)}): not null, so test it against its subtrees.`, pic(id));
      t.emit('left', 16, `Every value in the left subtree of ${w.label(id)} must be < ${S(v)}.`, pic(id));
      if (!all(w.left(id), v, true)) {
        t.emit('fail', 16, `The left subtree of ${w.label(id)} has a value that is not smaller: return false.`, pic(id));
        frames.pop();
        return false;
      }
      t.emit('right', 17, `Left side fine. Every value in the right subtree of ${w.label(id)} must be > ${S(v)}.`, pic(id));
      if (!all(w.right(id), v, false)) {
        t.emit('fail', 17, `The right subtree of ${w.label(id)} has a value that is not larger: return false.`, pic(id));
        frames.pop();
        return false;
      }
      t.emit('down', 18, `${w.label(id)} is in order with both subtrees; now each subtree must be a BST itself.`, pic(id));
      const ok = check(w.left(id)) && check(w.right(id));
      frames.pop();
      return ok;
    };
    t.emit('call', 20, `Call check on the root, ${w.label(w.root)}.`, pic(w.root));
    const ans = check(w.root);
    t.emit('return', 20, ans ? 'Every node is in order with all values below it: return true.' : 'Some node is out of order with a value below it: return false.', pic(null), [['answer', ans]]);
    return ans;
  },
};

export const isBst: AlgorithmDef<BstIn, boolean> = {
  id: 'is-bst',
  title: 'Check if a binary tree is a BST',
  source: tufCredit(75, 'Check if a tree is a BST or not', 350, [tufPage('check-if-a-tree-is-a-bst-or-not', 'Check if a tree is a BST or not'), xArticle('x035')]),
  family: 'tree',
  catalogueIds: ['t0075', 'x035'],
  optimalName: 'Allowed range per node',
  approaches: [isBstBrute],
  fields: [{ name: 'tree', label: 'Binary tree, level by level', hint: TREE_HINT }],
  limits: '1–15 nodes, each from -99 to 99; any binary tree, repeats allowed. (The original allows up to 10^4 nodes with any 32-bit values.)',
  parse(raw) {
    const tree = parseTree(raw, { min: 1 });
    return tree.ok ? { ok: true, input: { tree: tree.input } } : tree;
  },
  generate(rand) {
    const r = rand();
    if (r < 0.25) return { tree: randomTree(rand, 1, 15) };
    const { text } = randomBst(rand);
    if (r < 0.55) return { tree: text };
    // A BST with one value changed: sometimes still valid, often broken deep down.
    const parts = text.split(', ');
    const slots = parts.map((p, i) => (p === 'null' ? -1 : i)).filter((i) => i >= 0);
    const at = slots[randInt(rand, 0, slots.length - 1)] ?? 0;
    parts[at] = S(randInt(rand, -99, 99));
    return { tree: parts.join(', ') };
  },
  listing: solveFn(
    'tree',
    BUILD,
    `  function ok(node, lo, hi) {
    if (node === null) return true;
    if (node.val <= lo || node.val >= hi) return false;
    return ok(node.left, lo, node.val) && ok(node.right, node.val, hi);
  }
  return ok(root, -Infinity, Infinity);`,
  ),
  syntaxLines: [BUILD_BRACE, 14, 16],
  notes: [
    fnNote('decides whether the tree is a BST by giving every node the open range its value must lie in'),
    ...buildNotes(2),
    N(10, 'Defines ok: is this subtree a BST whose values all lie strictly between lo and hi?', 'Every ancestor limits a node from one side, and those limits add up to one open range.', 'lo and hi are passed down; each call narrows one of them.', 'Carrying the range down replaces re-reading whole subtrees for each ancestor.', 'Validating ordered trees, and any constraint inherited from ancestors.'),
    N(11, 'An empty subtree is fine.', 'It has no value that could fall outside the range.', 'Returns true for null.', 'The base case that ends the recursion.', 'The base case of tree validation.'),
    N(12, 'Fails if the value is not strictly inside (lo, hi).', 'A value at or beyond a bound is out of order with some ancestor; equal values break the strict rule too.', 'Two comparisons against the bounds.', 'Strict comparisons make repeated values invalid, as the BST definition here requires.', 'Range checks against inherited bounds.'),
    N(13, 'Left children get the upper bound node.val; right children get the lower bound node.val.', 'Everything on the left must be below this node, everything on the right above it, on top of the older limits.', 'The left call keeps lo, the right call keeps hi; && stops at the first failure.', 'Each node is visited once, so the whole check is O(n).', 'Passing narrowing bounds down a recursion.'),
    N(15, 'Starts from the root with no limits at all.', 'The root may hold any value.', '-Infinity and Infinity compare correctly with every number.', 'Infinite bounds avoid special values that might collide with real data.', 'Open-ended starting bounds.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited once with two comparisons. The recursion holds one frame per level of the current path, at most the height h.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const frames: number[] = [];
    const seen: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: seen, waiting: [...frames].reverse() });
    t.emit('define', 10, 'ok(node, lo, hi) is defined: every value under node must lie strictly between lo and hi. The waiting row shows the call stack.', pic(null));
    const ok = (id: number | null, lo: number, hi: number): boolean => {
      const range = `(${showBound(lo)}, ${showBound(hi)})`;
      if (id === null) {
        t.emit('base', 11, `ok(null, ${range}): an empty subtree is fine.`, pic(frames[frames.length - 1] ?? null));
        return true;
      }
      frames.push(id);
      seen.push(id);
      const v = w.val(id);
      t.emit('enter', 11, `ok(${w.label(id)}): its value must lie in ${range}.`, pic(id), [['lo', showBound(lo)], ['hi', showBound(hi)]]);
      const out = v <= lo || v >= hi;
      t.emit('range', 12, out ? `${S(v)} is outside ${range}: it is out of order with an ancestor, so return false.` : `${S(v)} lies inside ${range}.`, pic(id));
      if (out) {
        frames.pop();
        return false;
      }
      t.emit('down', 13, `Left of ${S(v)} the range becomes (${showBound(lo)}, ${S(v)}); right of it (${S(v)}, ${showBound(hi)}).`, pic(id));
      const res = ok(w.left(id), lo, v) && ok(w.right(id), v, hi);
      frames.pop();
      return res;
    };
    t.emit('call', 15, `Call ok on the root, ${w.label(w.root)}, with the range (-∞, ∞).`, pic(w.root));
    const ans = ok(w.root, -Infinity, Infinity);
    t.emit('return', 15, ans ? 'Every node lies inside its range: return true.' : 'A node fell outside its range: return false.', pic(null), [['answer', ans]]);
    return ans;
  },
  oracle: ({ tree }) => isBstLevel(tree),
  format: (o) => (o ? 'true' : 'false'),
  teaching: {
    statement: 'Given a binary tree, decide whether it is a binary search tree: for every node, every value in its left subtree is strictly smaller and every value in its right subtree strictly larger. Repeated values therefore make it not a BST.',
    inputFormat: 'Any binary tree written level by level, with null (or #) for a missing child.',
    outputFormat: 'true if the tree is a binary search tree, otherwise false.',
    intuition: 'Checking each node against its two children is not enough: a value deep in the left subtree can still be larger than the root. Instead, pass down the range every node must lie in; each step left lowers the ceiling, each step right raises the floor.',
    bruteForce: 'For each node, scan its whole left subtree for a value ≥ it and its whole right subtree for a value ≤ it, then recurse. O(n²) in the worst case.',
    optimal: 'Recurse with an open range (lo, hi), starting from (-∞, ∞): a node must lie strictly inside, its left child gets (lo, node), its right child gets (node, hi). O(n) time, O(h) space. (An inorder walk that checks the values strictly rise works too.)',
    edgeCases: ['A single node is always a BST.', 'A value deep in a subtree that breaks the rule with a grandparent, while every parent-child pair looks fine.', 'Two equal values: not a BST under the strict rule.', 'Values at the extremes: infinite starting bounds avoid any clash.'],
    mistakes: ['Comparing each node only with its own children.', 'Allowing equal values with ≤ or ≥.', 'Starting with bounds such as the smallest 32-bit integer, which breaks when a node holds exactly that value.'],
    hints: ['Find a tree where every parent-child pair is in order but the tree is not a BST.', 'What range of values may a node take, given all its ancestors?', 'How does the range change when you step left? When you step right?'],
    interview: 'Show the counterexample to the parent-child check first, then give the range recursion; mention the inorder alternative (values must strictly increase) and the overflow trap with integer sentinels.',
  },
  examples: [
    { name: 'A valid BST', raw: { tree: '17, 8, 29, 3, 12, 21, 35' }, why: 'Every node lies inside its range, so the answer is true.' },
    { name: 'Broken deep down', raw: { tree: '17, 8, 29, 3, 19, 21, 35' }, why: '19 is a fine right child of 8, but it sits in the left subtree of 17 and is larger than 17: false.' },
    { name: 'Repeated value', raw: { tree: '10, 4, 10' }, why: 'The right child equals the root; the strict rule says false.' },
    { name: 'Right-leaning chain', raw: { tree: '-9, null, -2, null, 14' }, why: 'Each step right raises the floor, and the values keep rising: true.' },
    { name: 'Single node', raw: { tree: '-42' }, why: 'One node is always a BST.' },
  ],
};
