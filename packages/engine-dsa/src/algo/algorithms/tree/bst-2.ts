import { err, intList, intValue } from '../../inputs.js';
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
  treeText,
} from './kit.js';
import { tufCredit, tufPage } from '../sources.js';
import { xArticle } from '../rest-a/x-articles.js';

/**
 * The Odyssey Sheet's binary-search-tree problems at positions 351–357: lowest common ancestor,
 * building a BST from its preorder, inorder predecessor and successor, the BST iterator, two sum,
 * repairing two swapped values, and the largest BST inside any binary tree. Listings that take a
 * tree build it with the kit's BUILD lines 2–9; answers that are trees are written level by level
 * with the OUT snippet below, so the code on screen prints exactly what the run returns.
 */

const S = String;
const nonNull = (ids: ReadonlyArray<number | null>): number[] => ids.filter((v): v is number => v !== null);
const topFirst = (ids: ReadonlyArray<number>): number[] => [...ids].reverse();

// ───────────────────────────── shared helpers ─────────────────────────────

const SEARCH_TREE_HINT = 'A binary search tree, level by level, null (or #) for a missing child: 30, 14, 52, 7, 21. Smaller values on the left, larger on the right, no repeats. Up to 15 nodes, -99 to 99.';

/** A level array printed with brackets: `[30, 14, null, 7]`. */
const fmtLevel = (o: ReadonlyArray<number | null>): string => `[${o.map((v) => (v === null ? 'null' : S(v))).join(', ')}]`;

/** Inorder values of a node tree (oracle and parse helper). */
function inorderValues(root: TreeNode | null): number[] {
  const out: number[] = [];
  const walk = (n: TreeNode | null): void => {
    if (n === null) return;
    walk(n.left);
    out.push(n.val);
    walk(n.right);
  };
  walk(root);
  return out;
}

const rising = (vals: ReadonlyArray<number>): boolean => vals.every((v, i) => i === 0 || (vals[i - 1] ?? v) < v);

/** True when the level array is a BST with distinct values: its inorder strictly increases. */
function isSearchTree(tree: ReadonlyArray<number | null>): boolean {
  return rising(inorderValues(rootOf(tree)));
}

/** The `tree` field, which must be a BST with distinct values. */
function parseSearchTree(raw: Readonly<Record<string, string>>, min = 1, field = 'tree'): Parsed<Level> {
  const tree = parseTree(raw, { min }, field);
  if (!tree.ok) return tree;
  if (!isSearchTree(tree.input)) return err(field, 'That is not a binary search tree with distinct values: every value in a node’s left subtree must be smaller than it, every value in its right subtree larger, and no value may repeat.');
  return tree;
}

/** The node tree made by inserting `order` into an empty BST, as plain leaves. */
function insertAll(order: ReadonlyArray<number>): TreeNode | null {
  let root: TreeNode | null = null;
  for (const v of order) {
    const node: TreeNode = { val: v, left: null, right: null };
    if (root === null) {
      root = node;
      continue;
    }
    let cur: TreeNode = root;
    for (;;) {
      const next: TreeNode | null = v < cur.val ? cur.left : cur.right;
      if (next === null) break;
      cur = next;
    }
    if (v < cur.val) cur.left = node;
    else cur.right = node;
  }
  return root;
}

/** Distinct random values; sometimes sorted, which turns the BST into a chain. */
function randomValues(rand: () => number, min: number, max: number, lo: number, hi: number): number[] {
  const n = randInt(rand, min, max);
  const values: number[] = [];
  while (values.length < n) {
    const v = randInt(rand, lo, hi);
    if (!values.includes(v)) values.push(v);
  }
  const shape = rand();
  if (shape < 0.12) values.sort((a, b) => a - b);
  else if (shape < 0.24) values.sort((a, b) => b - a);
  return values;
}

/** A random BST (as text) and its values. */
function randomSearchTree(rand: () => number, min = 1, max = 15, positive = false): { text: string; values: number[]; tree: Level } {
  const small = rand() < 0.5;
  const values = randomValues(rand, min, max, small || positive ? 1 : -99, small ? 40 : 99);
  const tree = levelArray(insertAll(values));
  return { text: treeText(tree), values, tree };
}

/** A whole number that must be one of the tree's values. */
function valueInTree(raw: Readonly<Record<string, string>>, field: string, tree: Level): Parsed<number> {
  const v = intValue(raw[field], field, -99, 99);
  if (!v.ok) return v;
  if (!tree.includes(v.input)) return err(field, `${S(v.input)} is not a value in the tree; pick one of the tree’s values.`);
  return v;
}

const pick = (rand: () => number, values: ReadonlyArray<number>): number => values[randInt(rand, 0, values.length - 1)] ?? 0;

// ───────────────────────────── the OUT snippet ─────────────────────────────

/** Writes the tree under `start` (never null) level by level and returns it. 9 lines; the seventh is a brace. */
function outLines(start: string): string {
  return `  const out = [];
  const queue = [${start}];
  while (queue.length > 0) {
    const n = queue.shift();
    out.push(n === null ? null : n.val);
    if (n !== null) queue.push(n.left, n.right);
  }
  while (out[out.length - 1] === null) out.pop();
  return out;`;
}

const outBrace = (at: number): number => at + 6;

function outNotes(at: number, start: string): LineNote[] {
  return [
    N(at, 'Starts the answer list: the finished tree written level by level.', 'The answer is a whole tree, and the playground prints trees in the same level-by-level form they are typed in.', 'out will hold one entry per slot: a value, or null where a child is missing.', 'A flat list is plain data that is easy to print and to compare with the expected answer.', 'Returning a tree from any function whose result is shown as text.'),
    N(at + 1, `Starts a queue holding ${start}, the top of the answer tree.`, 'A first-in, first-out queue hands nodes back in exactly the order of the levels.', `${start} is never null here, because the tree always has at least one node.`, 'A queue gives breadth-first order without tracking depths by hand.', 'Every level-order walk of a tree.'),
    N(at + 2, 'Keeps writing while some slot is still waiting in the queue.', 'Each real node adds two child slots, so the queue only empties after the bottom level.', 'One pass of the loop writes exactly one slot.', 'One loop is enough; the levels never need to be told apart for this output.', 'Breadth-first traversal of a whole tree.'),
    N(at + 3, 'Takes the earliest waiting slot from the front of the queue.', 'The front slot is the leftmost one not yet written on the shallowest unfinished level.', 'shift removes and returns the first element, which may be null.', 'Keeping nulls in the queue puts the gaps in the right place in the text.', 'Serialising a tree together with its missing children.'),
    N(at + 4, 'Writes the slot: the node’s value, or null for a gap.', 'Without the gaps the shape of the tree could not be read back from the list.', 'push appends to out in the order the slots leave the queue.', 'Null for a gap is the same convention the input uses, so the output can be pasted back in.', 'Writing a tree as a level-order list.'),
    N(at + 5, 'Queues both child slots of a real node, missing ones included.', 'Every real node owns exactly two slots on the next level of the text.', 'A null slot adds nothing, so the queue drains once the leaves are passed.', 'Queueing null children too is simpler than special-casing a missing left child.', 'Level-order output with explicit gaps.'),
    N(at + 7, 'Drops the nulls at the end of the list.', 'The bottom level’s missing children add nothing, and the input format leaves them out too.', 'pop removes the last element while it is null; the root value at the front stops it.', 'Trimming once at the end is simpler than avoiding those nulls while writing.', 'Canonical level-order text, as judges print trees.'),
    N(at + 8, 'Returns the tree as its level-order list.', 'This list is exactly the answer that gets printed.', 'The list starts with the root’s value and has no trailing nulls.', 'Returning plain data keeps the answer easy to check against the oracle.', 'The end of every listing here whose answer is a tree.'),
  ];
}

/** OUT's steps for the tree under `start`; returns the level array. */
function traceOut(t: Tracer, w: TreeWorld, start: number, at: number): Level {
  const out: Level = [];
  const queue: Array<number | null> = [start];
  const seen: number[] = [];
  let cur: number | null = null;
  const pic = () => w.viz({ current: cur, visited: seen, waiting: nonNull(queue), output: [nonNull(out)] });
  t.emit('out', at, 'Write the answer tree level by level; out starts as an empty list.', pic(), [['out', []]]);
  t.emit('queue', at + 1, `The queue starts with the root of the answer, ${w.label(start)}.`, pic(), [['queue', [w.val(start)]]]);
  for (;;) {
    t.emit('loop', at + 2, queue.length > 0 ? `${S(queue.length)} slot(s) are waiting in the queue, so keep writing.` : 'The queue is empty: every slot has been written.', pic());
    if (queue.length === 0) break;
    cur = queue.shift() ?? null;
    t.emit('take', at + 3, cur === null ? 'Take an empty slot (a missing child) from the front of the queue.' : `Take ${w.label(cur)} from the front of the queue.`, pic());
    out.push(cur === null ? null : w.val(cur));
    if (cur !== null) seen.push(cur);
    t.emit('put', at + 4, `Write ${cur === null ? 'null' : S(w.val(cur))}; out is now ${fmtLevel(out)}.`, pic(), [['out', [...out]]]);
    if (cur !== null) queue.push(w.left(cur), w.right(cur));
    t.emit('kids', at + 5, cur === null ? 'An empty slot has no children, so nothing new is queued.' : `Queue both child slots of ${w.label(cur)}: ${w.label(w.left(cur))} and ${w.label(w.right(cur))}.`, pic());
  }
  cur = null;
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  t.emit('trim', at + 7, `Drop the trailing nulls; out is ${fmtLevel(out)}.`, pic(), [['out', [...out]]]);
  t.emit('return', at + 8, `Return ${fmtLevel(out)} as the answer tree.`, pic(), [['answer', [...out]]]);
  return out;
}

// ───────────────────────────── 351 LCA in BST ─────────────────────────────

interface LcaIn {
  readonly tree: Level;
  readonly p: number;
  readonly q: number;
}

const lcaBrute: Approach<LcaIn, number> = {
  key: 'brute',
  name: 'Compare the two root paths',
  idea: 'Treat the tree as an ordinary binary tree: find the path from the root to p and the path to q by depth-first search, then the last node the two paths share is the answer. Each search may visit every node, so this is O(n) and ignores the ordering.',
  listing: solveFn(
    'tree, p, q',
    BUILD,
    `  function pathTo(node, x, path) {
    if (node === null) return false;
    path.push(node);
    if (node.val === x) return true;
    if (pathTo(node.left, x, path) || pathTo(node.right, x, path)) return true;
    path.pop();
    return false;
  }
  const a = [];
  const b = [];
  pathTo(root, p, a);
  pathTo(root, q, b);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return a[i - 1].val;`,
  ),
  syntaxLines: [BUILD_BRACE, 17, 25],
  notes: [
    fnNote('finds the lowest common ancestor of p and q by comparing their paths from the root', 'tree, p and q'),
    ...buildNotes(2),
    N(10, 'Defines pathTo, which records the nodes from node down to the value x.', 'The ancestors of a node are exactly the nodes on its path from the root.', 'path is shared: nodes are pushed on the way down and popped when a branch fails.', 'One growing and shrinking array is cheaper than copying a path per call.', 'Finding the route to a node in any tree without parent links.'),
    N(11, 'An empty subtree cannot contain x.', 'This base case stops the search at every missing child.', 'Returns false, meaning "x is not down here".', 'Testing null first keeps the next lines from reading .val of null.', 'The base case of a recursive tree search.'),
    N(12, 'Puts this node on the path for now.', 'If x is in this subtree, this node is one of its ancestors (or x itself).', 'push adds the node at the end; it is removed again if the search fails below.', 'Pushing before searching means the path is ready the moment x is found.', 'Backtracking: choose, explore, undo.'),
    N(13, 'Stops with success when this node holds x.', 'The path now runs from the root to x, which is all that is needed.', 'A plain value comparison; values are distinct, so there is one match.', 'Checking the node before its children finds shallow targets sooner.', 'Preorder search for one node.'),
    N(14, 'Searches the left subtree, then the right, and reports success from either.', 'Without using the ordering, x could be on either side.', '|| skips the right search once the left one has found x.', 'Short-circuiting avoids a second search after the first succeeded.', 'Exhaustive depth-first search with early exit.'),
    N(15, 'Takes this node back off the path: x is not below it.', 'Only true ancestors of x may stay on the path.', 'pop removes the node pushed on line 12.', 'Undoing the push keeps a single path array correct for the whole search.', 'The undo step of backtracking.'),
    N(16, 'Reports that x was not found under this node.', 'The caller then tries its other child.', 'Returns false after the path has been restored.', 'A boolean result lets the caller stop as soon as one side succeeds.', 'Recursive search that also builds a result on the side.'),
    N(18, 'a will hold the path from the root to p.', 'Comparing two root paths finds where they split.', 'An empty array, filled by pathTo.', 'Storing whole paths costs O(h) space but makes the comparison trivial.', 'Answering ancestor questions in trees without parent pointers.'),
    N(19, 'b will hold the path from the root to q.', 'The second path is compared slot by slot with the first.', 'An empty array, filled by the next search.', 'Two separate arrays keep the two searches independent.', 'The same set-up as the line above, for the other value.'),
    N(20, 'Fills a with the root-to-p path.', 'p is guaranteed to be in the tree, so the search succeeds.', 'pathTo pushes the nodes from the root down to p.', 'Running the generic search ignores the fact that the tree is ordered.', 'Locating a node by value in any binary tree.'),
    N(21, 'Fills b with the root-to-q path.', 'q is guaranteed to be in the tree as well.', 'A second full search from the root.', 'Two searches double the work, but each is simple to read.', 'Locating a second node the same way.'),
    N(22, 'i counts how many leading nodes the two paths share.', 'Both paths start at the root, so they agree at least at slot 0.', 'i starts at 0 and only moves forward.', 'A single counter is enough to compare two arrays from the front.', 'Finding the longest common prefix of two lists.'),
    N(23, 'Moves i forward while both paths hold the same node.', 'Once the paths differ they never meet again: each node has one parent.', 'The loop also stops at the end of the shorter path.', 'Comparing node objects, not values, is exact even if values repeated.', 'Longest common prefix.'),
    N(24, 'Returns the value of the last shared node.', 'The deepest node on both paths is the lowest common ancestor.', 'a[i - 1] is the last slot where the paths agreed.', 'i is at least 1 because the root is always shared.', 'Reading the answer off a common prefix.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each pathTo call may visit every node before finding its value, so the two searches cost O(n). The paths and the call stack each hold at most h + 1 nodes, h being the height.' },
  run({ tree, p, q }, t) {
    const w = traceBuild(t, tree);
    const a: number[] = [];
    const b: number[] = [];
    const seen: number[] = [];
    const pic = (current: number | null, path: number[]) => w.viz({ current, visited: seen, waiting: topFirst(path), output: [a.map((id) => w.val(id)), b.map((id) => w.val(id))] });
    t.emit('define', 10, 'pathTo(node, x, path) is defined. The waiting row shows the path being built, deepest node first.', pic(null, []));
    const pathTo = (id: number | null, x: number, path: number[]): boolean => {
      if (id === null) {
        t.emit('base', 11, `pathTo(null): an empty subtree cannot hold ${S(x)}; return false.`, pic(path[path.length - 1] ?? null, path));
        return false;
      }
      seen.push(id);
      t.emit('enter', 11, `pathTo(${w.label(id)}): not null, so look here and below for ${S(x)}.`, pic(id, path));
      path.push(id);
      t.emit('push', 12, `Put ${S(w.val(id))} on the path for now: [${path.map((n) => w.val(n)).join(', ')}].`, pic(id, path), [['path', path.map((n) => w.val(n))]]);
      const hit = w.val(id) === x;
      t.emit('test', 13, hit ? `${w.label(id)} holds ${S(x)}: the path is complete, return true.` : `${S(w.val(id))} is not ${S(x)}; search below it.`, pic(id, path));
      if (hit) return true;
      t.emit('down', 14, `Search the left subtree of ${w.label(id)}, then the right one if needed.`, pic(id, path));
      if (pathTo(w.left(id), x, path) || pathTo(w.right(id), x, path)) return true;
      path.pop();
      t.emit('pop', 15, `${S(x)} is not under ${w.label(id)}: take ${S(w.val(id))} off the path.`, pic(id, path), [['path', path.map((n) => w.val(n))]]);
      t.emit('fail', 16, `Return false from ${w.label(id)}; the caller tries elsewhere.`, pic(id, path));
      return false;
    };
    t.emit('a', 18, 'a starts empty; it will hold the path from the root to p.', pic(null, []));
    t.emit('b', 19, 'b starts empty; it will hold the path from the root to q.', pic(null, []));
    t.emit('callp', 20, `Find the path to p = ${S(p)}.`, pic(w.root, []));
    pathTo(w.root, p, a);
    t.emit('gotp', 20, `Path to ${S(p)}: [${a.map((n) => w.val(n)).join(', ')}].`, pic(null, []), [['a', a.map((n) => w.val(n))]]);
    t.emit('callq', 21, `Find the path to q = ${S(q)}.`, pic(w.root, []));
    pathTo(w.root, q, b);
    t.emit('gotq', 21, `Path to ${S(q)}: [${b.map((n) => w.val(n)).join(', ')}].`, pic(null, []), [['b', b.map((n) => w.val(n))]]);
    let i = 0;
    t.emit('i', 22, 'i = 0: compare the two paths from the root down.', pic(null, []), [['i', i]]);
    for (;;) {
      const same = i < a.length && i < b.length && a[i] === b[i];
      t.emit('cmp', 23, same ? `Both paths pass through ${w.label(a[i] ?? null)} at slot ${S(i)}; move on.` : i >= a.length || i >= b.length ? `Slot ${S(i)} is past the end of a path: stop.` : `Slot ${S(i)} differs (${S(w.val(a[i] ?? null))} vs ${S(w.val(b[i] ?? null))}): the paths split here.`, pic(same ? (a[i] ?? null) : null, []), [['i', i]]);
      if (!same) break;
      i++;
    }
    const ans = a[i - 1] ?? null;
    t.emit('return', 24, `The last shared node is ${w.label(ans)}: return ${S(w.val(ans))}.`, pic(ans, []), [['answer', w.val(ans)]]);
    return w.val(ans);
  },
};

export const bstLca: AlgorithmDef<LcaIn, number> = {
  id: 'bst-lca',
  title: 'Lowest common ancestor in a BST',
  source: tufCredit(55, 'LCA in BST', 351, [tufPage('lca-in-bst', 'LCA in BST'), xArticle('x036')]),
  family: 'tree',
  catalogueIds: ['t0055', 'x036'],
  optimalName: 'Walk down until p and q split',
  approaches: [lcaBrute],
  fields: [
    { name: 'tree', label: 'Binary search tree, level by level', hint: SEARCH_TREE_HINT },
    { name: 'p', label: 'p (a value in the tree)', hint: 'One of the tree’s values, e.g. 17.' },
    { name: 'q', label: 'q (a value in the tree)', hint: 'Another (or the same) value of the tree, e.g. 25.' },
  ],
  limits: '1–15 nodes, distinct values from -99 to 99, and the tree must be a valid BST; p and q must both be values in the tree. (The original allows up to 10^4 nodes with values up to 10^5.)',
  parse(raw) {
    const tree = parseSearchTree(raw);
    if (!tree.ok) return tree;
    const p = valueInTree(raw, 'p', tree.input);
    if (!p.ok) return p;
    const q = valueInTree(raw, 'q', tree.input);
    if (!q.ok) return q;
    return { ok: true, input: { tree: tree.input, p: p.input, q: q.input } };
  },
  generate(rand) {
    const { text, values } = randomSearchTree(rand);
    return { tree: text, p: S(pick(rand, values)), q: S(pick(rand, values)) };
  },
  listing: solveFn(
    'tree, p, q',
    BUILD,
    `  let node = root;
  while ((p < node.val && q < node.val) || (p > node.val && q > node.val)) {
    node = p < node.val ? node.left : node.right;
  }
  return node.val;`,
  ),
  syntaxLines: [BUILD_BRACE, 13, 15],
  notes: [
    fnNote('walks down the BST to the first node where p and q fall on different sides', 'tree, p and q'),
    ...buildNotes(2),
    N(10, 'node is where the walk stands; it starts at the root.', 'The root is an ancestor of every node, so it is a common ancestor to begin with.', 'A single pointer that moves one level down per pass.', 'A loop with one pointer needs no stack and no stored paths.', 'Any top-down walk in a binary search tree.'),
    N(11, 'Keeps walking while p and q are both smaller, or both larger, than node.', 'Then both lie in the same subtree, so a deeper common ancestor exists on that side.', 'Two comparisons per value decide whether they sit on the same side.', 'The first node where they do not is the split point, which is the answer.', 'Binary search on a tree for the point where two searches part.'),
    N(12, 'Steps to the side that holds both values.', 'Both are smaller (go left) or both are larger (go right); checking p alone is enough to tell which.', 'One comparison picks the child; it is never null because p and q are in the tree.', 'Moving one level per pass gives O(h) time and O(1) space.', 'Descending a BST by comparison.'),
    N(14, 'Returns the value where p and q split, or where one of them sits.', 'Here p and q are on different sides, or one of them is this node: no deeper node is an ancestor of both.', 'node is the lowest common ancestor; its value is the answer.', 'Returning the value keeps the output plain.', 'The end of a split-point search.'),
  ],
  complexity: { time: 'O(h)', space: 'O(1)', reason: 'Each pass of the loop moves one level down, so at most h + 1 nodes are looked at (about log n for a balanced tree, n for a chain). Only one pointer is kept.' },
  run({ tree, p, q }, t) {
    const w = traceBuild(t, tree);
    let node = w.root ?? 0;
    const path: number[] = [];
    const pic = () => w.viz({ current: node, visited: path });
    t.emit('start', 10, `node starts at the root, ${w.label(node)}.`, pic(), [['node', w.val(node)]]);
    for (;;) {
      const v = w.val(node);
      const left = p < v && q < v;
      const right = p > v && q > v;
      t.emit('check', 11, left ? `${S(p)} and ${S(q)} are both smaller than ${S(v)}: both are in the left subtree.` : right ? `${S(p)} and ${S(q)} are both larger than ${S(v)}: both are in the right subtree.` : `${S(p)} and ${S(q)} are not on the same side of ${S(v)}: stop here.`, pic());
      if (!left && !right) break;
      path.push(node);
      node = (left ? w.left(node) : w.right(node)) ?? node;
      t.emit('step', 12, `Move ${left ? 'left' : 'right'} to ${w.label(node)}.`, pic(), [['node', w.val(node)]]);
    }
    t.emit('return', 14, `${w.label(node)} is the lowest common ancestor of ${S(p)} and ${S(q)}: return ${S(w.val(node))}.`, pic(), [['answer', w.val(node)]]);
    return w.val(node);
  },
  oracle: ({ tree, p, q }) => {
    const lca = (n: TreeNode | null): TreeNode | null => {
      if (n === null || n.val === p || n.val === q) return n;
      const l = lca(n.left);
      const r = lca(n.right);
      return l !== null && r !== null ? n : (l ?? r);
    };
    return lca(rootOf(tree))?.val ?? 0;
  },
  format: S,
  teaching: {
    statement: 'You are given a binary search tree with distinct values and two values p and q that are both in it. Return the value of their lowest common ancestor: the deepest node that has both p and q in its subtree (a node counts as being in its own subtree).',
    inputFormat: 'The BST written level by level (null or # for a missing child), then p and q, each a value of the tree.',
    outputFormat: 'One number: the value of the lowest common ancestor, e.g. 21.',
    intuition: 'Starting at the root, if p and q are both smaller than the node they share the left subtree, and if both are larger they share the right one. The first node where that stops being true is where their paths split: the answer.',
    bruteForce: 'Ignore the ordering: build the root-to-p and root-to-q paths with a depth-first search and return the last node they share. O(n) time, O(h) space.',
    optimal: 'Walk from the root, stepping left while both values are smaller and right while both are larger; return the first node where they split or one of them is reached. O(h) time, O(1) space.',
    edgeCases: ['p equals q: the answer is that value itself.', 'One value is an ancestor of the other: the walk stops on the higher one.', 'p and q are on different sides of the root: the answer is the root.', 'A single-node tree: p and q are both the root.'],
    mistakes: ['Using the generic binary-tree method and never using the ordering.', 'Stopping only when node equals p or q, and missing the case where they split below a third node.', 'Comparing p and q with each other instead of with the current node.'],
    hints: ['Where must p and q be if both are smaller than the root?', 'At which node does the path to p stop being the path to q?', 'Can the answer be one of p and q itself?'],
    interview: 'Mention the generic LCA first, then point out that the ordering lets you pick the side with one comparison: O(h) time with an iterative loop and no extra space. Note that h is n for a skewed tree.',
  },
  examples: [
    { name: 'Split deep inside', raw: { tree: '30, 14, 52, 7, 21, 41, 66, null, null, 17, 25', p: '17', q: '25' }, why: 'Both values go left at 30 and right at 14, then part at 21, so 21 is the answer.' },
    { name: 'Split at the root', raw: { tree: '30, 14, 52, 7, 21, 41, 66, null, null, 17, 25', p: '7', q: '66' }, why: 'One value is smaller than the root and one larger: the root itself is the answer.' },
    { name: 'One is the ancestor', raw: { tree: '30, 14, 52, 7, 21, 41, 66, null, null, 17, 25', p: '25', q: '14' }, why: 'The walk reaches 14, which is q itself; a node counts as its own ancestor.' },
    { name: 'Negative chain', raw: { tree: '-5, -40, null, null, -12', p: '-40', q: '-12' }, why: 'A skewed tree with negative values; -12 hangs below -40, so -40 is the answer.' },
    { name: 'Single node', raw: { tree: '8', p: '8', q: '8' }, why: 'The smallest tree: p and q are both the root.' },
  ],
};

// ───────────────────────────── 352 BST from preorder ─────────────────────────────

interface PreIn {
  readonly preorder: ReadonlyArray<number>;
}

function preorderOf(root: TreeNode | null): number[] {
  return root === null ? [] : [root.val, ...preorderOf(root.left), ...preorderOf(root.right)];
}

const fmtBound = (b: number): string => (b === Infinity ? '∞' : S(b));

/** A fresh world whose nodes are added as the listing makes them (ids are preorder positions). */
function addNode(w: TreeWorld, id: number, value: number): void {
  w.nodes.push({ id, value, left: null, right: null });
  if (w.root === null) w.root = id;
}

function preNote(does: string): LineNote {
  return N(
    1,
    `Declares solve, which ${does}.`,
    'The playground and the tests call solve with the parsed preorder list of values.',
    'The input object is destructured into preorder, an array of distinct numbers.',
    'Taking a plain array and building the node objects inside solve keeps the whole program visible.',
    'Rebuilding a tree that was saved as a traversal, as in serialisation.',
  );
}

const preBrute: Approach<PreIn, Level> = {
  key: 'brute',
  name: 'Insert the values one by one',
  idea: 'Start from an empty BST and insert each value in the given order, walking down from the root every time. Inserting in preorder order rebuilds exactly the original tree, but each insert can walk the whole height, so a chain costs O(n²).',
  listing: `function solve({ preorder }) {
  let root = null;
  for (const v of preorder) {
    if (root === null) {
      root = { val: v, left: null, right: null };
      continue;
    }
    let cur = root;
    while (v < cur.val ? cur.left !== null : cur.right !== null) {
      cur = v < cur.val ? cur.left : cur.right;
    }
    if (v < cur.val) cur.left = { val: v, left: null, right: null };
    else cur.right = { val: v, left: null, right: null };
  }
${outLines('root')}
}`,
  syntaxLines: [7, 11, 14, outBrace(15), 24],
  notes: [
    preNote('rebuilds the BST by inserting the preorder values one at a time'),
    N(2, 'The tree starts empty.', 'Each value will be inserted into the tree built so far.', 'root stays null until the first value arrives.', 'Starting empty lets the first value be handled by the same loop.', 'Building any BST from a stream of values.'),
    N(3, 'Takes the values in the order they were given.', 'In preorder a parent always comes before its children, so every parent is in place before its children are inserted.', 'for...of visits the array from front to back.', 'Keeping the given order is what makes the rebuilt tree match the original shape.', 'Replaying a traversal to rebuild a tree.'),
    N(4, 'Checks whether this is the very first value.', 'The first preorder value is the root of the whole tree.', 'root is still null only on the first pass.', 'Testing for an empty tree avoids walking from a null root.', 'Inserting into an empty BST.'),
    N(5, 'Makes the first value the root.', 'Nothing else exists yet, so it needs no parent.', 'A fresh node object with no children.', 'Assigning directly is the simplest possible insert.', 'The base case of BST insertion.'),
    N(6, 'Moves on to the next value.', 'The root needs no walk, so the rest of the loop body is skipped.', 'continue jumps straight to the next value of the loop.', 'continue keeps the walking code below unindented.', 'Handling a special first item in a loop.'),
    N(8, 'Starts the walk at the root.', 'Every insert in a BST begins at the top and only moves down.', 'cur is the node the walk stands on.', 'One pointer is enough; no stack is needed for a single downward path.', 'Top-down walks in a BST.'),
    N(9, 'Keeps walking while the child on v’s side already exists.', 'v must end up as a new leaf, hanging off the first missing child on its side.', 'The ternary picks left when v is smaller, right otherwise, and checks that child.', 'Stopping one node early leaves cur as the parent to attach to.', 'Finding the insertion point in a BST.'),
    N(10, 'Steps down to the child on v’s side.', 'Values smaller than cur belong on its left, larger ones on its right.', 'The same comparison as the loop test chooses the child.', 'Each step moves one level; a chain makes this loop run once per node.', 'Descending a BST by comparison.'),
    N(12, 'Attaches v as the left child when it is smaller.', 'cur has no child on that side, so the new node goes right there.', 'A new node object becomes cur.left.', 'A leaf insert never moves existing nodes.', 'Inserting into a BST as a leaf.'),
    N(13, 'Otherwise attaches v as the right child.', 'v is larger than cur, and cur has no right child yet.', 'A new node object becomes cur.right.', 'The else branch covers larger values; values are distinct, so never equal.', 'The other side of a leaf insert.'),
    ...outNotes(15, 'root'),
  ],
  complexity: { time: 'O(n²)', space: 'O(h)', reason: 'Each of the n inserts walks from the root to a leaf, up to h steps; for a chain (sorted input) h is n, so the total is about n²/2. The tree itself is the output; the walk uses one pointer.' },
  run({ preorder }, t) {
    const w = new TreeWorld();
    const seen: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: seen, output: [[...preorder]] });
    t.emit('empty', 2, 'root = null: the tree starts empty.', pic(null), [['root', null]]);
    preorder.forEach((v, id) => {
      t.emit('next', 3, `Next value in preorder: v = ${S(v)}.`, pic(null), [['v', v]]);
      const first = w.root === null;
      t.emit('first', 4, first ? 'The tree is empty, so v becomes the root.' : `The tree already has a root (${w.label(w.root)}); walk down to find v’s place.`, pic(w.root));
      if (first) {
        addNode(w, id, v);
        t.emit('root', 5, `root = node ${S(v)}.`, pic(id), [['root', v]]);
        t.emit('continue', 6, 'Nothing to walk for the root; go to the next value.', pic(id));
        return;
      }
      let cur = w.root ?? 0;
      seen.length = 0;
      seen.push(cur);
      t.emit('cur', 8, `cur starts at the root, ${w.label(cur)}.`, pic(cur), [['cur', w.val(cur)]]);
      for (;;) {
        const goLeft = v < w.val(cur);
        const child = goLeft ? w.left(cur) : w.right(cur);
        t.emit('test', 9, child !== null ? `${S(v)} ${goLeft ? '<' : '>'} ${S(w.val(cur))} and that ${goLeft ? 'left' : 'right'} child exists (${w.label(child)}): keep walking.` : `${S(v)} ${goLeft ? '<' : '>'} ${S(w.val(cur))} and the ${goLeft ? 'left' : 'right'} child is empty: v goes there.`, pic(cur));
        if (child === null) break;
        cur = child;
        seen.push(cur);
        t.emit('down', 10, `Step down to ${w.label(cur)}.`, pic(cur), [['cur', w.val(cur)]]);
      }
      addNode(w, id, v);
      const node = w.get(cur);
      if (v < w.val(cur)) {
        if (node !== undefined) node.left = id;
        t.emit('left', 12, `${S(v)} is smaller than ${S(w.val(cur))}: attach it as the left child.`, pic(id));
      } else {
        t.emit('notleft', 12, `${S(v)} is not smaller than ${S(w.val(cur))}, so the left side is not its place.`, pic(cur));
        if (node !== undefined) node.right = id;
        t.emit('right', 13, `Attach ${S(v)} as the right child of ${w.label(cur)}.`, pic(id));
      }
    });
    t.emit('done', 3, 'Every value has been inserted.', pic(null));
    return traceOut(t, w, w.root ?? 0, 15);
  },
};

const preBetter: Approach<PreIn, Level> = {
  key: 'better',
  name: 'Sort for the inorder, then split by position',
  idea: 'The inorder of a BST is its values sorted, so sorting the preorder gives the inorder for free. Then build as from preorder plus inorder: the next preorder value is the root and its place in the inorder splits the left and right subtrees. The sort makes it O(n log n).',
  listing: `function solve({ preorder }) {
  const inorder = [...preorder].sort((a, b) => a - b);
  const at = new Map(inorder.map((v, j) => [v, j]));
  let i = 0;
  function build(lo, hi) {
    if (lo > hi) return null;
    const node = { val: preorder[i++], left: null, right: null };
    const mid = at.get(node.val);
    node.left = build(lo, mid - 1);
    node.right = build(mid + 1, hi);
    return node;
  }
  const root = build(0, inorder.length - 1);
${outLines('root')}
}`,
  syntaxLines: [12, outBrace(14), 23],
  notes: [
    preNote('rebuilds the BST from its preorder and its sorted values (the inorder)'),
    N(2, 'Sorts a copy of the values: this is the tree’s inorder.', 'An inorder walk of a BST lists its values from smallest to largest.', 'The spread copies the array so the preorder itself stays untouched; the comparator sorts numbers, not text.', 'Sorting costs O(n log n), which is the price of this approach.', 'Getting the inorder of a BST without having the tree.'),
    N(3, 'Maps each value to its position in the inorder.', 'Each root’s position splits the inorder into its left and right subtrees.', 'A Map from value to index, built in one pass.', 'Looking positions up in O(1) avoids searching the inorder for every node.', 'Building a tree from two traversals.'),
    N(4, 'i points at the next preorder value to use.', 'Preorder lists each root before its subtrees, so roots are taken from the front, one by one.', 'i only moves forward, once per node made.', 'A shared counter is simpler than passing slices of the array around.', 'Consuming a traversal while recursing.'),
    N(5, 'Defines build, which makes the subtree holding inorder[lo..hi].', 'A subtree always occupies one contiguous block of the inorder.', 'lo and hi are inclusive bounds into inorder.', 'Index bounds avoid copying parts of arrays at every call.', 'Divide-and-conquer tree construction.'),
    N(6, 'An empty block means an empty subtree.', 'This base case stops the recursion where a child is missing.', 'Returns null when lo has passed hi.', 'Checking the block, not the preorder, keeps the two traversals in step.', 'The base case of interval recursion.'),
    N(7, 'Makes the subtree’s root from the next preorder value.', 'In preorder the root of each subtree comes first.', 'preorder[i++] reads the value and moves i on.', 'Taking values in preorder order matches the order build is called in.', 'Rebuilding from a preorder.'),
    N(8, 'Finds where that root sits in the inorder.', 'Values before it in the block are its left subtree; values after it are its right subtree.', 'One Map lookup by the node’s value gives its index.', 'The Map turns an O(n) search into O(1).', 'Splitting a block around its root.'),
    N(9, 'Builds the left subtree from the part of the block before mid.', 'Preorder lists the whole left subtree before the right one, so left is built first.', 'The recursive call consumes exactly the left subtree’s preorder values.', 'Building left first keeps i pointing at the right root afterwards.', 'Recursive construction of a binary tree.'),
    N(10, 'Builds the right subtree from the part after mid.', 'What remains of the block holds values larger than the root.', 'Same as the left call, with the other half.', 'The two calls together cover the block except the root.', 'The second half of divide-and-conquer.'),
    N(11, 'Returns the finished subtree.', 'The caller attaches it as a child.', 'node now has both children set.', 'Returning the node lets the caller link it in one assignment.', 'Bottom-up assembly in recursion.'),
    N(13, 'Builds the whole tree from the whole inorder.', 'The full block 0..n−1 is the whole tree.', 'The returned node is the root.', 'One call starts the recursion.', 'Kicking off a recursive builder.'),
    ...outNotes(14, 'root'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copy costs O(n log n); after that each node is made once with an O(1) Map lookup. The sorted copy and the Map take O(n) space, plus O(h) for the call stack.' },
  run({ preorder }, t) {
    const w = new TreeWorld();
    const inorder = [...preorder].sort((a, b) => a - b);
    const frames: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: nonNull(w.nodes.map((n) => n.id)), waiting: topFirst(frames), output: [[...preorder], inorder] });
    t.emit('sort', 2, `Sorted copy (the inorder): [${inorder.join(', ')}].`, pic(null), [['inorder', inorder]]);
    t.emit('map', 3, 'Map each value to its position in the inorder.', pic(null), [['at', inorder.map((v, j) => `${S(v)}→${S(j)}`)]]);
    let i = 0;
    t.emit('i', 4, 'i = 0: the first preorder value is the root.', pic(null), [['i', i]]);
    t.emit('define', 5, 'build(lo, hi) is defined. The waiting row shows the call stack, innermost first.', pic(null));
    const build = (lo: number, hi: number): number | null => {
      t.emit('check', 6, lo > hi ? `build(${S(lo)}, ${S(hi)}): the block is empty, return null.` : `build(${S(lo)}, ${S(hi)}): the block [${inorder.slice(lo, hi + 1).join(', ')}] is not empty.`, pic(frames[frames.length - 1] ?? null));
      if (lo > hi) return null;
      const id = i;
      const v = preorder[i] ?? 0;
      addNode(w, id, v);
      i++;
      frames.push(id);
      t.emit('make', 7, `Take preorder[${S(id)}] = ${S(v)} as this block’s root; i moves to ${S(i)}.`, pic(id), [['i', i]]);
      const mid = inorder.indexOf(v);
      t.emit('mid', 8, `${S(v)} sits at position ${S(mid)} of the inorder.`, pic(id), [['mid', mid]]);
      t.emit('left', 9, `Left subtree of ${S(v)}: build(${S(lo)}, ${S(mid - 1)}).`, pic(id));
      const l = build(lo, mid - 1);
      const node = w.get(id);
      if (node !== undefined) node.left = l;
      t.emit('right', 10, `${w.label(id)}.left = ${w.label(l)}. Right subtree: build(${S(mid + 1)}, ${S(hi)}).`, pic(id));
      const r = build(mid + 1, hi);
      if (node !== undefined) node.right = r;
      t.emit('return', 11, `${w.label(id)} is finished (right child ${w.label(r)}); return it.`, pic(id));
      frames.pop();
      return id;
    };
    t.emit('call', 13, `Build the whole tree: build(0, ${S(inorder.length - 1)}).`, pic(null));
    const root = build(0, inorder.length - 1) ?? 0;
    return traceOut(t, w, root, 14);
  },
};

export const bstFromPreorder: AlgorithmDef<PreIn, Level> = {
  id: 'bst-from-preorder',
  title: 'Build a BST from its preorder',
  source: credit(173, 'Construct a BST from a preorder traversal', 352, 'construct-a-bst-from-a-preorder-traversal'),
  family: 'tree',
  catalogueIds: ['t0173'],
  optimalName: 'One pass with an upper bound',
  approaches: [preBrute, preBetter],
  fields: [{ name: 'preorder', label: 'Preorder of a BST', hint: 'Distinct whole numbers in preorder, e.g. 40, 22, 9, 31, 70. Up to 15 values from -99 to 99.' }],
  limits: '1–15 distinct values from -99 to 99, and they must be the preorder of some BST. (The original allows up to 100 values from 1 to 1000.)',
  parse(raw) {
    const list = intList(raw['preorder'], 'preorder', { min: 1, max: 15, lo: -99, hi: 99 });
    if (!list.ok) return list;
    const vals = list.input;
    const dup = vals.find((v, j) => vals.indexOf(v) !== j);
    if (dup !== undefined) return err('preorder', `${S(dup)} appears more than once; a BST here has distinct values.`);
    if (preorderOf(insertAll(vals)).join(',') !== vals.join(',')) return err('preorder', 'Those values are not the preorder of any BST: after a value, everything smaller than it must come before everything larger than it, at every level.');
    return { ok: true, input: { preorder: vals } };
  },
  generate(rand) {
    const values = randomValues(rand, 1, 15, rand() < 0.5 ? -99 : 1, 99);
    return { preorder: preorderOf(insertAll(values)).join(', ') };
  },
  listing: `function solve({ preorder }) {
  let i = 0;
  function build(bound) {
    if (i === preorder.length || preorder[i] > bound) return null;
    const node = { val: preorder[i++], left: null, right: null };
    node.left = build(node.val);
    node.right = build(bound);
    return node;
  }
  const root = build(Infinity);
${outLines('root')}
}`,
  syntaxLines: [9, outBrace(11), 20],
  notes: [
    preNote('rebuilds the BST in one pass, giving every subtree an upper bound'),
    N(2, 'i points at the next preorder value still to be placed.', 'Preorder lists each node before its subtrees, so values are placed strictly from front to back.', 'i only moves forward, once per node made.', 'A shared counter replaces any searching or slicing of the array.', 'Consuming a serialised tree in one pass.'),
    N(3, 'Defines build, which makes the subtree whose values are all below bound.', 'A left child’s subtree must stay below its parent; a right child’s subtree must stay below the parent’s own bound.', 'bound is an exclusive upper limit; the lower limit is implied by preorder order.', 'One bound is enough, because preorder never offers a value that is too small at this point.', 'Validating or rebuilding BSTs with value ranges.'),
    N(4, 'Stops when the values run out or the next one is too large for this subtree.', 'A value above bound belongs to some ancestor’s right side, so this subtree is complete.', 'Returns null without consuming anything.', 'Not consuming the value leaves it for the ancestor that can take it.', 'The base case that makes the pass linear.'),
    N(5, 'Makes a node from the next value and moves i on.', 'In preorder the root of the current subtree comes first.', 'preorder[i++] reads the value, then advances i.', 'Every value is read exactly once, which is why the whole pass is O(n).', 'Rebuilding from a preorder.'),
    N(6, 'Builds the left subtree: values below this node.', 'Everything in a node’s left subtree is smaller than it.', 'node.val becomes the bound for the left call.', 'Passing the bound down replaces walking from the root for each insert.', 'Recursive construction with range limits.'),
    N(7, 'Builds the right subtree: values above this node but still below the old bound.', 'Values larger than the node but under bound belong to its right side.', 'The right call keeps the bound this call received.', 'The lower limit needs no check: anything smaller was already used up on the left.', 'The second half of the range recursion.'),
    N(8, 'Returns the finished subtree to its caller.', 'The caller attaches it as its left or right child.', 'node now has both children set.', 'Returning the node lets the caller link it in one assignment.', 'Bottom-up assembly in recursion.'),
    N(10, 'Builds the whole tree with no upper limit.', 'The root’s subtree may hold any value.', 'Infinity is larger than every number, so only the end of the array stops the top call.', 'Infinity avoids a special case for the top call.', 'Kicking off a bounded recursion.'),
    ...outNotes(11, 'root'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each value is read once on line 5, and every call either makes a node or returns null at once, so there are at most 2n + 1 calls. The call stack is as deep as the tree, O(h).' },
  run({ preorder }, t) {
    const w = new TreeWorld();
    const frames: number[] = [];
    let i = 0;
    const pic = (current: number | null) => w.viz({ current, visited: w.nodes.map((n) => n.id), waiting: topFirst(frames), output: [preorder.slice(i)] });
    t.emit('i', 2, 'i = 0: the first preorder value is the root. The output row shows the values still to place.', pic(null), [['i', i]]);
    t.emit('define', 3, 'build(bound) is defined. The waiting row shows the call stack, innermost first.', pic(null));
    const build = (bound: number): number | null => {
      const end = i === preorder.length;
      const v = preorder[i] ?? 0;
      t.emit('check', 4, end ? `build(${fmtBound(bound)}): no values left, return null.` : v > bound ? `build(${fmtBound(bound)}): the next value ${S(v)} is above ${fmtBound(bound)}, so it is not in this subtree; return null.` : `build(${fmtBound(bound)}): the next value ${S(v)} fits under ${fmtBound(bound)}.`, pic(frames[frames.length - 1] ?? null), [['i', i], ['bound', fmtBound(bound)]]);
      if (end || v > bound) return null;
      const id = i;
      addNode(w, id, v);
      i++;
      frames.push(id);
      t.emit('make', 5, `Make node ${S(v)}; i moves to ${S(i)}.`, pic(id), [['i', i]]);
      t.emit('left', 6, `Left subtree of ${S(v)}: values below ${S(v)}, so build(${S(v)}).`, pic(id));
      const l = build(v);
      const node = w.get(id);
      if (node !== undefined) node.left = l;
      t.emit('right', 7, `${w.label(id)}.left = ${w.label(l)}. Right subtree: values below ${fmtBound(bound)}, so build(${fmtBound(bound)}).`, pic(id));
      const r = build(bound);
      if (node !== undefined) node.right = r;
      t.emit('return', 8, `${w.label(id)} is finished (right child ${w.label(r)}); return it.`, pic(id));
      frames.pop();
      return id;
    };
    t.emit('call', 10, 'Build the whole tree: build(∞).', pic(null));
    const root = build(Infinity) ?? 0;
    return traceOut(t, w, root, 11);
  },
  oracle: ({ preorder }) => {
    // Rebuild from the rule "root first, then smaller values, then larger ones", by slicing.
    const make = (vals: ReadonlyArray<number>): TreeNode | null => {
      const [head, ...rest] = vals;
      if (head === undefined) return null;
      return { val: head, left: make(rest.filter((v) => v < head)), right: make(rest.filter((v) => v > head)) };
    };
    return levelArray(make(preorder));
  },
  format: fmtLevel,
  teaching: {
    statement: 'You are given the preorder traversal of a binary search tree with distinct values. Rebuild that tree and return it. A preorder lists a node, then its whole left subtree, then its whole right subtree.',
    inputFormat: 'The preorder as distinct whole numbers separated by commas or spaces.',
    outputFormat: 'The rebuilt tree written level by level, null for a missing child, e.g. [40, 22, 70, 9, 31].',
    intuition: 'The first value is the root. Every value after it that is smaller belongs on the left, and the first larger one starts the right side. Passing each subtree an upper bound lets one pass decide where every value belongs.',
    bruteForce: 'Insert the values one by one into an empty BST in the given order. Correct, because preorder always places parents first, but O(n²) for a chain.',
    optimal: 'Recurse with an upper bound: take the next value if it is below the bound, build its left side with the value itself as the bound, then its right side with the old bound. Each value is read once: O(n) time, O(h) stack.',
    edgeCases: ['A single value: the tree is one node.', 'Values in increasing order: every node is a right child, a chain.', 'Values in decreasing order: a left chain.', 'Negative values work the same way; only their order matters.'],
    mistakes: ['Splitting at the first larger value with a linear scan at every node, which quietly becomes O(n²).', 'Forgetting that the right subtree still has the parent’s upper bound, not infinity.', 'Sorting the preorder and building a balanced tree, which loses the original shape.'],
    hints: ['Which value is the root, and which values can be in its left subtree?', 'What is the largest value a left child’s subtree may contain?', 'If the next value is too large for this subtree, who should take it?'],
    interview: 'Show the insert-one-by-one idea first, then the sorted-inorder version, then the bound trick, and explain why it is linear: each value is consumed once and every failed call returns immediately.',
  },
  examples: [
    { name: 'Two full levels', raw: { preorder: '40, 22, 9, 31, 70, 55, 88' }, why: 'A complete tree: 40 splits into 22 and 70, each with two children.' },
    { name: 'Zig-zag shape', raw: { preorder: '50, 18, 35, 27, 74, 60' }, why: '18 has only a right child, and 35 only a left one, so gaps appear in the output.' },
    { name: 'Rising chain', raw: { preorder: '3, 11, 26, 48' }, why: 'Every value is larger than the one before: a right chain, the worst case for inserting one by one.' },
    { name: 'Falling negatives', raw: { preorder: '-4, -19, -33' }, why: 'Decreasing negative values make a left chain.' },
    { name: 'Single value', raw: { preorder: '61' }, why: 'The smallest input: the tree is one node.' },
  ],
};

// ───────────────────────────── 353 Inorder predecessor and successor ─────────────────────────────

interface SuccIn {
  readonly tree: Level;
  readonly key: number;
}

const fmtPair = (o: ReadonlyArray<number>): string => `[${o.join(', ')}]`;

const succBrute: Approach<SuccIn, number[]> = {
  key: 'brute',
  name: 'List the inorder, then look beside the key',
  idea: 'Walk the whole tree in inorder to get its values sorted, find the key in that list, and read its neighbours. Simple, but it visits all n nodes and stores all n values when only one path matters.',
  listing: solveFn(
    'tree, key',
    BUILD,
    `  const vals = [];
  function walk(node) {
    if (node === null) return;
    walk(node.left);
    vals.push(node.val);
    walk(node.right);
  }
  walk(root);
  const at = vals.indexOf(key);
  const pred = at > 0 ? vals[at - 1] : -1;
  const succ = at < vals.length - 1 ? vals[at + 1] : -1;
  return [pred, succ];`,
  ),
  syntaxLines: [BUILD_BRACE, 16, 22],
  notes: [
    fnNote('returns the values just before and just after key in sorted order, by listing every value', 'tree and key'),
    ...buildNotes(2),
    N(10, 'Starts the list of values, empty.', 'The inorder of a BST lists its values from smallest to largest.', 'The walk below appends one value per node.', 'A sorted array makes the neighbours trivial to read, at O(n) extra space.', 'Turning a BST into a sorted list.'),
    N(11, 'Defines walk, an inorder traversal of one subtree.', 'Left subtree, then the node, then the right subtree gives increasing order in a BST.', 'walk appends to vals from the enclosing function.', 'Recursion is the shortest correct inorder.', 'Any task that needs a BST’s values in order.'),
    N(12, 'Stops at an empty subtree.', 'A missing child has no values; this base case ends the recursion.', 'Returns at once for null.', 'One null test here is simpler than testing each child before calling.', 'The base case of a recursive traversal.'),
    N(13, 'Lists the left subtree first.', 'Every value there is smaller than this node.', 'The call returns once the whole left subtree is in vals.', 'Left before node is what makes the list sorted.', 'The first part of an inorder walk.'),
    N(14, 'Records this node’s value.', 'All smaller values are already listed, so this is its sorted place.', 'push appends to the end of vals.', 'Doing the work between the two calls is what makes it inorder.', 'The visit step of inorder.'),
    N(15, 'Lists the right subtree last.', 'Every value there is larger than this node.', 'Same call as on the left, with the other child.', 'Right after node keeps the list increasing.', 'The last part of an inorder walk.'),
    N(17, 'Runs the walk over the whole tree.', 'After this call vals holds every value in increasing order.', 'The root’s subtree is the whole tree.', 'One call fills the list.', 'Kicking off a recursive helper.'),
    N(18, 'Finds where the key sits in the sorted list.', 'Its neighbours in sorted order are exactly the predecessor and successor.', 'indexOf scans from the front; the key is always present.', 'A binary search would be faster, but the walk already cost O(n).', 'Locating an item in a list.'),
    N(19, 'The predecessor is the value just before the key, or -1 if the key is first.', 'The previous value in sorted order is the largest value smaller than the key.', 'at > 0 means there is something before it.', 'Tree values are at least 1, so -1 can never be confused with a real value.', 'Reading a neighbour with a missing-value marker.'),
    N(20, 'The successor is the value just after the key, or -1 if the key is last.', 'The next value in sorted order is the smallest value larger than the key.', 'at < vals.length − 1 means there is something after it.', 'The same -1 rule as the predecessor keeps the output uniform.', 'Reading the other neighbour.'),
    N(21, 'Returns the pair, predecessor first.', 'The answer is the two neighbours in that order.', 'A two-element array.', 'An array keeps both answers together in a fixed order.', 'Returning two results at once.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The inorder walk visits every node once and stores all n values; indexOf scans the list once more. The call stack adds O(h).' },
  run({ tree, key }, t) {
    const w = traceBuild(t, tree);
    const vals: number[] = [];
    const frames: number[] = [];
    const seen: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: seen, waiting: topFirst(frames), output: [[...vals]] });
    t.emit('init', 10, 'vals starts empty; it will receive the values in increasing order.', pic(null), [['vals', []]]);
    t.emit('define', 11, 'walk(node) is defined: an inorder traversal. The waiting row shows the call stack.', pic(null));
    t.emit('call', 17, `Call walk on the root, ${w.label(w.root)}.`, pic(w.root));
    const walk = (id: number | null): void => {
      if (id === null) {
        t.emit('base', 12, 'walk(null): an empty subtree has no values; return.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('enter', 12, `walk(${w.label(id)}): not null, so list its subtree.`, pic(id));
      t.emit('left', 13, `First the smaller values: walk(${w.label(w.left(id))}).`, pic(id));
      walk(w.left(id));
      vals.push(w.val(id));
      seen.push(id);
      t.emit('push', 14, `Record ${S(w.val(id))}; vals is now [${vals.join(', ')}].`, pic(id), [['vals', [...vals]]]);
      t.emit('right', 15, `Then the larger values: walk(${w.label(w.right(id))}).`, pic(id));
      walk(w.right(id));
      frames.pop();
    };
    walk(w.root);
    const at = vals.indexOf(key);
    t.emit('find', 18, `${S(key)} is at position ${S(at)} of [${vals.join(', ')}].`, pic(null), [['at', at]]);
    const pred = at > 0 ? (vals[at - 1] ?? -1) : -1;
    t.emit('pred', 19, at > 0 ? `The value before it is ${S(pred)}: that is the predecessor.` : `${S(key)} is the smallest value, so there is no predecessor: -1.`, pic(null), [['pred', pred]]);
    const succ = at < vals.length - 1 ? (vals[at + 1] ?? -1) : -1;
    t.emit('succ', 20, at < vals.length - 1 ? `The value after it is ${S(succ)}: that is the successor.` : `${S(key)} is the largest value, so there is no successor: -1.`, pic(null), [['succ', succ]]);
    t.emit('return', 21, `Return [${S(pred)}, ${S(succ)}].`, pic(null), [['answer', [pred, succ]]]);
    return [pred, succ];
  },
};

export const bstSuccPred: AlgorithmDef<SuccIn, number[]> = {
  id: 'bst-succ-pred',
  title: 'Inorder predecessor and successor in a BST',
  source: credit(177, 'Inorder successor and predecessor in BST', 353, 'inorder-successor-and-predecessor-in-bst'),
  family: 'tree',
  catalogueIds: ['t0177'],
  optimalName: 'Two downward walks',
  approaches: [succBrute],
  fields: [
    { name: 'tree', label: 'Binary search tree, level by level', hint: 'A BST with values from 1 to 99, level by level, null (or #) for a missing child: 45, 20, 63, 11, 33. No repeats, up to 15 nodes.' },
    { name: 'key', label: 'Key (a value in the tree)', hint: 'One of the tree’s values, e.g. 33.' },
  ],
  limits: '1–15 nodes, distinct values from 1 to 99, and the tree must be a valid BST; key must be a value in the tree. (The original allows up to 10^4 nodes with values from 1 to 10^5.)',
  parse(raw) {
    const tree = parseSearchTree(raw);
    if (!tree.ok) return tree;
    const low = tree.input.find((v) => v !== null && v < 1);
    if (low !== undefined && low !== null) return err('tree', `${S(low)} is below 1. Values here run from 1 to 99, so that -1 can safely mean “none”.`);
    const key = valueInTree(raw, 'key', tree.input);
    if (!key.ok) return key;
    return { ok: true, input: { tree: tree.input, key: key.input } };
  },
  generate(rand) {
    const { text, values } = randomSearchTree(rand, 1, 15, true);
    return { tree: text, key: S(pick(rand, values)) };
  },
  listing: solveFn(
    'tree, key',
    BUILD,
    `  let pred = -1;
  let succ = -1;
  let node = root;
  while (node !== null) {
    if (node.val < key) {
      pred = node.val;
      node = node.right;
    } else {
      node = node.left;
    }
  }
  node = root;
  while (node !== null) {
    if (node.val > key) {
      succ = node.val;
      node = node.left;
    } else {
      node = node.right;
    }
  }
  return [pred, succ];`,
  ),
  syntaxLines: [BUILD_BRACE, 17, 19, 20, 26, 28, 29, 31],
  notes: [
    fnNote('finds the values just below and just above key with two walks down the BST', 'tree and key'),
    ...buildNotes(2),
    N(10, 'pred starts as -1, meaning “no smaller value seen yet”.', 'If the key is the smallest value, nothing will ever replace it.', 'Tree values are at least 1, so -1 cannot clash with a real answer.', 'A marker value is simpler than a separate found flag.', 'Searches that may come back empty.'),
    N(11, 'succ starts as -1 too.', 'If the key is the largest value, there is no successor.', 'The same marker as pred.', 'Keeping both markers alike makes the output easy to read.', 'The other half of a two-sided search.'),
    N(12, 'Starts the predecessor walk at the root.', 'Every candidate lies somewhere on the single path toward the key.', 'node is the only pointer the walk needs.', 'A pointer walk uses O(1) space, unlike storing the inorder.', 'Top-down walks in a BST.'),
    N(13, 'Walks until it falls off the tree.', 'The best candidate can be deep, so the walk goes as far as it can.', 'One level per pass.', 'Walking to the bottom costs O(h) and never more.', 'Floor-style searches in a BST.'),
    N(14, 'Checks whether this node is smaller than the key.', 'Only values below the key can be its predecessor.', 'A single comparison with the key.', 'Comparing with the key, not with pred, keeps the walk on the right path.', 'Finding the floor of a value.'),
    N(15, 'Records this node as the best predecessor so far.', 'Any later candidate on this path is larger than this one and still below the key, so it would be closer.', 'pred is overwritten each time a closer value is found.', 'Overwriting is enough: candidates only grow along the walk.', 'Keeping the best answer seen on a search path.'),
    N(16, 'Moves right to look for something closer to the key.', 'The right subtree holds values larger than this node; some may still be below the key.', 'node becomes the right child.', 'The left side holds only smaller values, which can never be closer.', 'Narrowing in on a value from below.'),
    N(18, 'Moves left: this node is not below the key.', 'Equal or larger values cannot be the predecessor, so look among smaller ones.', 'node becomes the left child.', 'Going left on equality skips the key itself and finds the largest smaller value under it.', 'The other branch of a floor search.'),
    N(21, 'Starts the successor walk back at the root.', 'The successor search is the mirror image and needs its own path.', 'The same pointer is reused.', 'Two short walks are clearer than one walk tracking both answers.', 'Running a mirrored search.'),
    N(22, 'Walks until it falls off the tree again.', 'The closest larger value may also be deep.', 'One level per pass.', 'At most h + 1 steps, like the first walk.', 'Ceil-style searches in a BST.'),
    N(23, 'Checks whether this node is larger than the key.', 'Only values above the key can be its successor.', 'A single comparison with the key.', 'This mirrors the test of the first walk.', 'Finding the ceiling of a value.'),
    N(24, 'Records this node as the best successor so far.', 'Later candidates on this path are smaller than this one yet still above the key, so closer.', 'succ is overwritten each time.', 'Candidates only shrink along the walk, so the last one wins.', 'Keeping the best answer on a search path.'),
    N(25, 'Moves left to look for something closer.', 'The left subtree holds smaller values; some may still be above the key.', 'node becomes the left child.', 'The right side only holds larger values, which are further away.', 'Narrowing in on a value from above.'),
    N(27, 'Moves right: this node is not above the key.', 'Equal or smaller values cannot be the successor.', 'node becomes the right child.', 'Going right on equality skips the key itself.', 'The other branch of a ceiling search.'),
    N(30, 'Returns the pair, predecessor first.', 'The two walks found the closest value on each side.', 'A two-element array; -1 marks a missing side.', 'Returning both together matches the expected output.', 'Returning two results at once.'),
  ],
  complexity: { time: 'O(h)', space: 'O(1)', reason: 'Each walk moves one level per pass and stops below a leaf, so each costs at most h + 1 steps (h is the height). Only three variables are kept.' },
  run({ tree, key }, t) {
    const w = traceBuild(t, tree);
    let pred = -1;
    let succ = -1;
    let node: number | null = w.root;
    const path: number[] = [];
    const pic = () => w.viz({ current: node, visited: path, output: [[pred, succ]] });
    t.emit('pred', 10, 'pred = -1: no value below the key has been seen yet.', pic(), [['pred', pred]]);
    t.emit('succ', 11, 'succ = -1: no value above the key has been seen yet.', pic(), [['succ', succ]]);
    t.emit('start', 12, `Predecessor walk: start at the root, ${w.label(node)}.`, pic(), [['node', w.val(node)]]);
    for (;;) {
      t.emit('loop', 13, node === null ? 'node is null: the predecessor walk is over.' : `node is ${w.label(node)}; keep walking.`, pic());
      if (node === null) break;
      const v = w.val(node);
      path.push(node);
      t.emit('test', 14, v < key ? `${S(v)} < ${S(key)}: it could be the predecessor.` : `${S(v)} is not below ${S(key)}, so it cannot be the predecessor.`, pic());
      if (v < key) {
        pred = v;
        t.emit('take', 15, `pred = ${S(v)}, the closest smaller value so far.`, pic(), [['pred', pred]]);
        node = w.right(node);
        t.emit('right', 16, `Look right for something closer: node = ${w.label(node)}.`, pic(), [['node', node === null ? null : w.val(node)]]);
      } else {
        node = w.left(node);
        t.emit('left', 18, `Look left among smaller values: node = ${w.label(node)}.`, pic(), [['node', node === null ? null : w.val(node)]]);
      }
    }
    node = w.root;
    path.length = 0;
    t.emit('restart', 21, `Successor walk: back to the root, ${w.label(node)}.`, pic(), [['node', w.val(node)]]);
    for (;;) {
      t.emit('loop2', 22, node === null ? 'node is null: the successor walk is over.' : `node is ${w.label(node)}; keep walking.`, pic());
      if (node === null) break;
      const v = w.val(node);
      path.push(node);
      t.emit('test2', 23, v > key ? `${S(v)} > ${S(key)}: it could be the successor.` : `${S(v)} is not above ${S(key)}, so it cannot be the successor.`, pic());
      if (v > key) {
        succ = v;
        t.emit('take2', 24, `succ = ${S(v)}, the closest larger value so far.`, pic(), [['succ', succ]]);
        node = w.left(node);
        t.emit('left2', 25, `Look left for something closer: node = ${w.label(node)}.`, pic(), [['node', node === null ? null : w.val(node)]]);
      } else {
        node = w.right(node);
        t.emit('right2', 27, `Look right among larger values: node = ${w.label(node)}.`, pic(), [['node', node === null ? null : w.val(node)]]);
      }
    }
    t.emit('return', 30, `Return [${S(pred)}, ${S(succ)}].`, pic(), [['answer', [pred, succ]]]);
    return [pred, succ];
  },
  oracle: ({ tree, key }) => {
    const vals = tree.filter((v): v is number => v !== null);
    const below = vals.filter((v) => v < key);
    const above = vals.filter((v) => v > key);
    return [below.length > 0 ? Math.max(...below) : -1, above.length > 0 ? Math.min(...above) : -1];
  },
  format: fmtPair,
  teaching: {
    statement: 'You are given a binary search tree with distinct positive values and a key that is one of its values. Return two numbers: the predecessor (the largest value smaller than the key) and the successor (the smallest value larger than the key). Use -1 for a side that has no such value.',
    inputFormat: 'The BST written level by level (null or # for a missing child), values from 1 to 99, then the key.',
    outputFormat: 'Two numbers in brackets, predecessor first, e.g. [26, 45]. -1 stands for “none”.',
    intuition: 'In sorted order the predecessor and successor sit right next to the key. A BST lets you find each without sorting: walk down, and every time you pass a value on the correct side of the key, it is the closest one seen so far.',
    bruteForce: 'Do a full inorder walk to list the values in increasing order, find the key, and read its two neighbours. O(n) time and O(n) space.',
    optimal: 'Walk down once for the predecessor (remember each smaller node, then go right; otherwise go left) and once for the successor (the mirror image). O(h) time, O(1) space.',
    edgeCases: ['The key is the smallest value: the predecessor is -1.', 'The key is the largest value: the successor is -1.', 'The key is the root: the answers sit at the far ends of its two subtrees.', 'A single-node tree: both answers are -1.'],
    mistakes: ['Returning the key’s own children instead of its neighbours in sorted order.', 'Stopping the walk on the key itself, which misses neighbours that lie in its subtrees.', 'Using <= instead of <, which reports the key as its own predecessor.'],
    hints: ['Where would the key’s neighbours be in the sorted list of values?', 'When you pass a value smaller than the key, which way should you go next?', 'Why can each answer only improve as you go deeper?'],
    interview: 'Start from the inorder idea, then show the O(h) walk and point out the case where the key has a subtree on the relevant side (the answer is inside it) and the case where it does not (the answer is an ancestor) — the same walk handles both.',
  },
  examples: [
    { name: 'Neighbours above and below', raw: { tree: '45, 20, 63, 11, 33, 58, 80, null, null, 26', key: '33' }, why: '33’s predecessor 26 is in its own left subtree; its successor 45 is the root, an ancestor.' },
    { name: 'Smallest value', raw: { tree: '45, 20, 63, 11, 33, 58, 80, null, null, 26', key: '11' }, why: 'Nothing is smaller than 11, so the predecessor is -1.' },
    { name: 'Largest value', raw: { tree: '45, 20, 63, 11, 33, 58, 80, null, null, 26', key: '80' }, why: 'Nothing is larger than 80, so the successor is -1.' },
    { name: 'Key at the root', raw: { tree: '45, 20, 63, 11, 33, 58, 80, null, null, 26', key: '45' }, why: 'The answers are the largest value on the left (33) and the smallest on the right (58).' },
    { name: 'Single node', raw: { tree: '9', key: '9' }, why: 'With one node there is no neighbour on either side: [-1, -1].' },
  ],
};

// ───────────────────────────── 354 BST iterator ─────────────────────────────

interface IterIn {
  readonly tree: Level;
  readonly ops: ReadonlyArray<string>;
}

type IterOut = Array<number | boolean>;

const fmtResults = (o: ReadonlyArray<number | boolean>): string => `[${o.map(S).join(', ')}]`;

const nextCount = (ops: ReadonlyArray<string>): number => ops.filter((op) => op === 'next').length;

const iterBrute: Approach<IterIn, IterOut> = {
  key: 'brute',
  name: 'Flatten the tree up front',
  idea: 'Before answering anything, walk the whole tree in inorder and store every value in an array; next reads the array with an index and hasNext compares the index with its length. Each call is O(1), but the array costs O(n) memory even if only a few values are ever asked for.',
  listing: solveFn(
    'tree, ops',
    BUILD,
    `  const vals = [];
  function walk(node) {
    if (node === null) return;
    walk(node.left);
    vals.push(node.val);
    walk(node.right);
  }
  walk(root);
  let i = 0;
  const hasNext = () => i < vals.length;
  const next = () => vals[i++];
  return ops.map((op) => (op === 'next' ? next() : hasNext()));`,
  ),
  syntaxLines: [BUILD_BRACE, 16, 22],
  notes: [
    fnNote('answers a list of next / hasNext calls on an iterator built by flattening the tree', 'tree and ops'),
    ...buildNotes(2),
    N(10, 'Starts the array that will hold every value in sorted order.', 'The iterator must hand values out from smallest to largest, which is the inorder of a BST.', 'The walk below appends one value per node.', 'Storing everything up front makes each later call trivial, at O(n) memory.', 'Precomputing an answer list before serving queries.'),
    N(11, 'Defines walk, an inorder traversal of one subtree.', 'Left subtree, node, right subtree lists a BST’s values in increasing order.', 'walk appends to vals from the enclosing function.', 'Recursion is the shortest correct inorder.', 'Flattening a BST into a sorted array.'),
    N(12, 'Stops at an empty subtree.', 'A missing child has no values; this ends the recursion.', 'Returns at once for null.', 'One null test here saves testing each child before calling.', 'The base case of a recursive traversal.'),
    N(13, 'Lists the smaller values first.', 'Everything in the left subtree is smaller than this node.', 'The call returns once the left subtree is in vals.', 'Left before node is what keeps the array sorted.', 'The first part of inorder.'),
    N(14, 'Records this node’s value.', 'Every smaller value is already listed, so this is its sorted place.', 'push appends to vals.', 'The visit sits between the two calls: that is inorder.', 'The visit step of inorder.'),
    N(15, 'Lists the larger values last.', 'Everything in the right subtree is larger than this node.', 'Same call as on the left, with the other child.', 'Right after node keeps the array increasing.', 'The last part of inorder.'),
    N(17, 'Flattens the whole tree before any call is answered.', 'After this line vals holds every value in increasing order.', 'One call on the root fills the array.', 'Doing all the work here is what makes this the memory-hungry approach.', 'Eager evaluation.'),
    N(18, 'i is the position of the next value to hand out.', 'The iterator only ever moves forward through the sorted values.', 'i starts at the smallest value, position 0.', 'An index is all the state an array iterator needs.', 'Iterating over a precomputed list.'),
    N(19, 'hasNext says whether any value is left.', 'Values remain exactly while i has not reached the end of the array.', 'One comparison, O(1).', 'A comparison is cheaper than any check on the tree.', 'The hasNext half of an iterator protocol.'),
    N(20, 'next hands out the value at i and moves i on.', 'The values come out in sorted order because vals is sorted.', 'vals[i++] reads, then advances.', 'O(1) per call because the work was done up front.', 'The next half of an iterator protocol.'),
    N(21, 'Runs the calls in order and collects their results.', 'The answer is the list of what each call returned.', 'map calls next for "next" and hasNext otherwise.', 'Running the calls in order keeps the iterator’s state correct between them.', 'Replaying a script of operations against an object.'),
  ],
  complexity: { time: 'O(n) set-up, O(1) per call', space: 'O(n)', reason: 'The inorder walk visits all n nodes once before the first call, and every value is stored in vals. After that each next or hasNext is a single array read or comparison.' },
  run({ tree, ops }, t) {
    const w = traceBuild(t, tree);
    const vals: number[] = [];
    const frames: number[] = [];
    const seen: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: seen, waiting: topFirst(frames), output: [[...vals]] });
    t.emit('init', 10, 'vals starts empty; it will receive every value in increasing order.', pic(null), [['vals', []]]);
    t.emit('define', 11, 'walk(node) is defined: an inorder traversal. The waiting row shows the call stack.', pic(null));
    t.emit('call', 17, `Flatten the whole tree first: walk(${w.label(w.root)}).`, pic(w.root));
    const walk = (id: number | null): void => {
      if (id === null) {
        t.emit('base', 12, 'walk(null): an empty subtree has no values; return.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('enter', 12, `walk(${w.label(id)}): not null, so list its subtree.`, pic(id));
      t.emit('left', 13, `First the smaller values: walk(${w.label(w.left(id))}).`, pic(id));
      walk(w.left(id));
      vals.push(w.val(id));
      seen.push(id);
      t.emit('push', 14, `Record ${S(w.val(id))}; vals is now [${vals.join(', ')}].`, pic(id), [['vals', [...vals]]]);
      t.emit('right', 15, `Then the larger values: walk(${w.label(w.right(id))}).`, pic(id));
      walk(w.right(id));
      frames.pop();
    };
    walk(w.root);
    let i = 0;
    t.emit('i', 18, `vals = [${vals.join(', ')}]; i = 0 points at the smallest value.`, pic(null), [['i', i]]);
    t.emit('hasNext', 19, 'hasNext() is defined: a value is left while i < vals.length.', pic(null));
    t.emit('next', 20, 'next() is defined: return vals[i] and move i forward.', pic(null));
    const out: IterOut = [];
    ops.forEach((op, j) => {
      t.emit('op', 21, `Call ${S(j + 1)} of ${S(ops.length)}: ${op}().`, pic(null), [['results', fmtResults(out)]]);
      if (op === 'next') {
        const v = vals[i] ?? 0;
        i++;
        out.push(v);
        t.emit('give', 20, `next() returns vals[${S(i - 1)}] = ${S(v)}; i is now ${S(i)}.`, pic(null), [['i', i], ['results', fmtResults(out)]]);
      } else {
        const more = i < vals.length;
        out.push(more);
        t.emit('more', 19, `hasNext(): i = ${S(i)} ${more ? '<' : 'is not below'} ${S(vals.length)}, so it returns ${S(more)}.`, pic(null), [['results', fmtResults(out)]]);
      }
    });
    t.emit('return', 21, `Return the results: ${fmtResults(out)}.`, pic(null), [['answer', fmtResults(out)]]);
    return out;
  },
};

export const bstIterator: AlgorithmDef<IterIn, IterOut> = {
  id: 'bst-iterator',
  title: 'BST iterator',
  source: tufCredit(230, 'BST iterator', 354, [tufPage('bst-iterator', 'BST iterator'), xArticle('x041')]),
  family: 'tree',
  catalogueIds: ['t0230', 'x041'],
  optimalName: 'Stack of the left spine',
  approaches: [iterBrute],
  fields: [
    { name: 'tree', label: 'Binary search tree, level by level', hint: SEARCH_TREE_HINT },
    { name: 'ops', label: 'Calls, in order', hint: 'next or hasNext, separated by commas or spaces, e.g. next, hasNext, next. Up to 20 calls; next may not be called more times than the tree has nodes.' },
  ],
  limits: '1–15 nodes, distinct values from -99 to 99, and the tree must be a valid BST; 1–20 calls, each next or hasNext, with next called at most once per node. (The original allows up to 10^4 nodes and 10^4 calls.)',
  parse(raw) {
    const tree = parseSearchTree(raw);
    if (!tree.ok) return tree;
    const words = (raw['ops'] ?? '').split(/[\s,]+/).filter((x) => x.length > 0);
    if (words.length === 0) return err('ops', 'Enter at least one call: next or hasNext.');
    if (words.length > 20) return err('ops', `${S(words.length)} calls is over the limit of 20.`);
    const ops: string[] = [];
    for (const word of words) {
      const op = word.replace(/\(\)$/, '').toLowerCase();
      if (op !== 'next' && op !== 'hasnext') return err('ops', `"${word}" is not a call; use next or hasNext.`);
      ops.push(op === 'next' ? 'next' : 'hasNext');
    }
    const size = tree.input.filter((v) => v !== null).length;
    if (nextCount(ops) > size) return err('ops', `next is called ${S(nextCount(ops))} times but the tree has only ${S(size)} value(s); every next must have a value to return.`);
    return { ok: true, input: { tree: tree.input, ops } };
  },
  generate(rand) {
    const { text, values } = randomSearchTree(rand);
    const len = randInt(rand, 1, 20);
    let left = values.length;
    const ops: string[] = [];
    while (ops.length < len) {
      if (left === 0 || rand() < 0.3) ops.push('hasNext');
      else {
        ops.push('next');
        left--;
      }
    }
    return { tree: text, ops: ops.join(', ') };
  },
  listing: solveFn(
    'tree, ops',
    BUILD,
    `  const stack = [];
  function pushLeft(node) {
    while (node !== null) {
      stack.push(node);
      node = node.left;
    }
  }
  pushLeft(root);
  const hasNext = () => stack.length > 0;
  function next() {
    const node = stack.pop();
    pushLeft(node.right);
    return node.val;
  }
  return ops.map((op) => (op === 'next' ? next() : hasNext()));`,
  ),
  syntaxLines: [BUILD_BRACE, 15, 16, 23, 25],
  notes: [
    fnNote('answers a list of next / hasNext calls on an iterator that keeps only a stack of the left spine', 'tree and ops'),
    ...buildNotes(2),
    N(10, 'The stack holds the nodes whose values are still to come, smallest on top.', 'It replaces the call stack of a recursive inorder, paused between calls.', 'At most one node per level is on it at any time.', 'A stack of h nodes uses far less memory than storing all n values.', 'Turning a recursive traversal into a pausable iterator.'),
    N(11, 'Defines pushLeft, which pushes a node and its whole chain of left children.', 'The smallest value of any subtree is at the end of its left spine.', 'The node given is pushed first, its leftmost descendant last (on top).', 'Pushing only the left spine postpones each right subtree until it is needed.', 'Lazy inorder traversal.'),
    N(12, 'Keeps going while there is a node to push.', 'The spine ends at the first missing left child.', 'node moves one level down per pass.', 'A loop is enough; no recursion is needed for a single spine.', 'Walking down one side of a tree.'),
    N(13, 'Pushes the node onto the stack.', 'Its value comes after everything on its left, which will be pushed above it.', 'push puts it on top for now.', 'Holding the node, not just the value, keeps its right subtree reachable.', 'Saving work to resume later.'),
    N(14, 'Moves to the left child.', 'The left child’s values are all smaller, so they must come out first.', 'node becomes node.left, possibly null.', 'Only left moves happen here; right subtrees wait.', 'Descending the left spine.'),
    N(17, 'Loads the root’s left spine before the first call.', 'The top of the stack is now the smallest value in the tree.', 'pushLeft(root) pushes the root and every left descendant.', 'Doing only this much up front costs O(h), not O(n).', 'Initialising a lazy iterator.'),
    N(18, 'hasNext says whether any value is left.', 'Every value not yet returned is on the stack or in the right subtree of a node on it, so an empty stack means nothing remains.', 'One length check, O(1).', 'No need to look at the tree itself.', 'The hasNext half of an iterator protocol.'),
    N(19, 'Defines next, which returns the next value in increasing order.', 'Each call does exactly the work needed to reach one more value.', 'The function pops, then refills the stack.', 'Spreading the traversal across calls gives O(1) average time per call.', 'The next half of an iterator protocol.'),
    N(20, 'Pops the top node: the smallest value not yet returned.', 'Its left subtree was finished before it reached the top.', 'pop removes and returns the top node.', 'A stack gives back the most recently pushed spine node first, the smallest one.', 'Resuming a paused traversal.'),
    N(21, 'Loads the left spine of its right subtree.', 'The values just above this node are in its right subtree, smallest at the end of that subtree’s left spine.', 'pushLeft on a null right child pushes nothing.', 'Postponing the right subtree until now keeps the stack at O(h).', 'The step that makes inorder iterative.'),
    N(22, 'Returns the popped node’s value.', 'That is the next value in increasing order.', 'node.val is a number.', 'Returning the value, not the node, matches the iterator’s contract.', 'Handing out one item from an iterator.'),
    N(24, 'Runs the calls in order and collects their results.', 'The answer is the list of what each call returned.', 'map calls next for "next" and hasNext otherwise; the stack carries the state between calls.', 'Running the calls in order keeps the iterator correct between them.', 'Replaying a script of operations against an object.'),
  ],
  complexity: { time: 'O(1) average per call', space: 'O(h)', reason: 'Every node is pushed once and popped once over all the next calls, so n calls cost O(n) in total: O(1) on average, though one call may push up to h nodes. The stack never holds more than one node per level.' },
  run({ tree, ops }, t) {
    const w = traceBuild(t, tree);
    const stack: number[] = [];
    const done: number[] = [];
    const given: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: done, waiting: topFirst(stack), output: [[...given]] });
    t.emit('stack', 10, 'stack starts empty. The waiting row shows it, top first.', pic(null), [['stack', []]]);
    t.emit('define', 11, 'pushLeft(node) is defined: push node and every left child below it.', pic(null));
    const pushLeft = (start: number | null): void => {
      let node = start;
      for (;;) {
        t.emit('spine', 12, node === null ? 'node is null: the left spine is fully pushed.' : `node is ${w.label(node)}: push it.`, pic(node));
        if (node === null) break;
        stack.push(node);
        t.emit('push', 13, `Push ${S(w.val(node))}; the stack (top first) is [${topFirst(stack).map((id) => w.val(id)).join(', ')}].`, pic(node), [['stack', topFirst(stack).map((id) => w.val(id))]]);
        node = w.left(node);
        t.emit('down', 14, `Move to the left child: ${w.label(node)}.`, pic(node));
      }
    };
    t.emit('init', 17, `Load the root’s left spine: pushLeft(${w.label(w.root)}).`, pic(w.root));
    pushLeft(w.root);
    t.emit('hasNext', 18, 'hasNext() is defined: a value is left while the stack is not empty.', pic(null));
    t.emit('next', 19, 'next() is defined: pop the smallest pending node, then push its right subtree’s left spine.', pic(null));
    const out: IterOut = [];
    ops.forEach((op, j) => {
      t.emit('op', 24, `Call ${S(j + 1)} of ${S(ops.length)}: ${op}().`, pic(null), [['results', fmtResults(out)]]);
      if (op === 'next') {
        const node = stack.pop() ?? 0;
        done.push(node);
        t.emit('pop', 20, `Pop ${w.label(node)}: the smallest value not yet returned.`, pic(node), [['stack', topFirst(stack).map((id) => w.val(id))]]);
        t.emit('refill', 21, `Load the left spine of its right subtree: pushLeft(${w.label(w.right(node))}).`, pic(node));
        pushLeft(w.right(node));
        given.push(w.val(node));
        out.push(w.val(node));
        t.emit('give', 22, `next() returns ${S(w.val(node))}.`, pic(node), [['results', fmtResults(out)]]);
      } else {
        const more = stack.length > 0;
        out.push(more);
        t.emit('more', 18, more ? `hasNext(): the stack holds ${S(stack.length)} node(s), so it returns true.` : 'hasNext(): the stack is empty, so it returns false.', pic(null), [['results', fmtResults(out)]]);
      }
    });
    t.emit('return', 24, `Return the results: ${fmtResults(out)}.`, pic(null), [['answer', fmtResults(out)]]);
    return out;
  },
  oracle: ({ tree, ops }) => {
    const sorted = tree.filter((v): v is number => v !== null).sort((a, b) => a - b);
    let at = 0;
    return ops.map((op) => (op === 'next' ? (sorted[at++] ?? 0) : at < sorted.length));
  },
  format: fmtResults,
  teaching: {
    statement: 'Build an iterator over a binary search tree with distinct values. next() returns the next value in increasing order (the first call returns the smallest), and hasNext() says whether any value is left. You are given the tree and a list of calls; return what each call returns. next is only called when a value is left.',
    inputFormat: 'The BST written level by level (null or # for a missing child), then the calls in order: next or hasNext, separated by commas or spaces.',
    outputFormat: 'The results of the calls in order, e.g. [5, 12, true, 18]: numbers for next, true or false for hasNext.',
    intuition: 'A recursive inorder walk is exactly the order wanted, but it cannot be paused between calls. Keep its pending work on an explicit stack instead: the stack holds the left spine of whatever is still to come, and its top is always the next value.',
    bruteForce: 'Flatten the whole tree into a sorted array with one inorder walk at the start, then hand values out with an index. O(1) per call but O(n) memory.',
    optimal: 'Push the root’s left spine. next pops the top, pushes the left spine of its right child, and returns the popped value; hasNext checks that the stack is not empty. O(1) average time per call, O(h) memory.',
    edgeCases: ['A single node: one next, then hasNext is false.', 'A left chain: the whole tree is pushed at the start, and each next pushes nothing.', 'A right chain: the stack never holds more than one node.', 'hasNext called several times in a row does not move the iterator.'],
    mistakes: ['Pushing the whole tree up front, which is just the flattened array again.', 'Forgetting to push the left spine of the popped node’s right child, which skips values.', 'Making hasNext advance the iterator, so values get lost.'],
    hints: ['Where is the smallest value of a BST?', 'After returning a node’s value, where is the next larger value?', 'What does the call stack of a recursive inorder hold at any moment?'],
    interview: 'Interviewers want the O(h) stack version: explain that each node is pushed and popped exactly once, so although one next may push h nodes, the average over all calls is O(1). Mention that the flattened version is fine when memory does not matter.',
  },
  examples: [
    { name: 'Mixed calls', raw: { tree: '25, 12, 38, 5, 18, null, 47', ops: 'next, next, hasNext, next, next, next, next, hasNext' }, why: 'All six values come out in increasing order, and the last hasNext reports that nothing is left.' },
    { name: 'Left chain', raw: { tree: '9, 6, null, 2', ops: 'hasNext, next, next, next, hasNext' }, why: 'The whole chain is pushed at the start; each next pops one node and pushes nothing.' },
    { name: 'Right chain, negatives', raw: { tree: '-8, null, 3, null, 14', ops: 'next, hasNext, next' }, why: 'Each next pushes the single node on the right, so the stack never grows past one; the iterator stops early with a value left.' },
    { name: 'Single node', raw: { tree: '0', ops: 'hasNext, next, hasNext' }, why: 'The smallest tree: one value, then hasNext turns false.' },
  ],
};

// ───────────────────────────── 355 Two sum in BST ─────────────────────────────

interface TwoSumIn {
  readonly tree: Level;
  readonly k: number;
}

const twoSumBrute: Approach<TwoSumIn, boolean> = {
  key: 'brute',
  name: 'Remember every value seen',
  idea: 'Visit the nodes in any order and keep a set of the values seen so far; for each node, ask whether the value that would complete the sum is already in the set. One pass, O(n) time, but O(n) memory, and it never uses the ordering.',
  listing: solveFn(
    'tree, k: K',
    BUILD,
    `  const seen = new Set();
  function walk(node) {
    if (node === null) return false;
    if (seen.has(K - node.val)) return true;
    seen.add(node.val);
    return walk(node.left) || walk(node.right);
  }
  return walk(root);`,
  ),
  syntaxLines: [BUILD_BRACE, 16, 18],
  notes: [
    fnNote('says whether two different nodes add up to k, using a set of the values seen', 'tree and k (named K inside, because the build lines already use a variable k)'),
    ...buildNotes(2),
    N(10, 'seen will hold every value visited so far.', 'For a node with value v, the pair is complete only if K − v has already been seen.', 'A Set answers “have I seen this value?” in O(1).', 'A set trades O(n) memory for not needing the ordering at all.', 'The classic one-pass two-sum on any collection.'),
    N(11, 'Defines walk, which visits a subtree and reports whether a pair was found.', 'Every node must be checked against the values seen before it.', 'walk returns true as soon as some node completes a pair.', 'A recursive preorder is the shortest way to visit every node.', 'Searching a tree with an early exit.'),
    N(12, 'An empty subtree finds no pair.', 'This base case stops the recursion at missing children.', 'Returns false for null.', 'Testing null first keeps the next line from reading .val of null.', 'The base case of a recursive search.'),
    N(13, 'Reports success if the partner value K − node.val was seen earlier.', 'The partner was seen at a different node, so the pair uses two distinct nodes.', 'One Set lookup, O(1).', 'Checking before adding means a node is never paired with itself.', 'Complement lookup in two-sum.'),
    N(14, 'Remembers this node’s value for the nodes still to come.', 'A later node may need exactly this value as its partner.', 'add puts the value in the set.', 'Adding after the check is what keeps a value from pairing with itself.', 'Building the lookup table as you go.'),
    N(15, 'Searches the left subtree, then the right one if needed.', 'Without the ordering, the partner could be anywhere.', '|| skips the right side once the left side has found a pair.', 'Stopping early saves work once the answer is known.', 'Exhaustive search with early exit.'),
    N(17, 'Runs the search from the root and returns its answer.', 'The whole tree is the subtree under the root.', 'walk(root) is true if any pair adds up to K.', 'One call; the recursion does the rest.', 'Kicking off a recursive helper.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited at most once with one O(1) set lookup and insert. The set may end up holding all n values, plus O(h) for the call stack.' },
  run({ tree, k }, t) {
    const w = traceBuild(t, tree);
    const seen: number[] = [];
    const frames: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: seen, waiting: topFirst(frames), output: [seen.map((id) => w.val(id))] });
    t.emit('seen', 10, `seen starts empty. The output row lists the values seen; the target sum is ${S(k)}.`, pic(null), [['seen', []]]);
    t.emit('define', 11, 'walk(node) is defined. The waiting row shows the call stack.', pic(null));
    t.emit('call', 17, `Start the search at the root, ${w.label(w.root)}.`, pic(w.root));
    const walk = (id: number | null): boolean => {
      if (id === null) {
        t.emit('base', 12, 'walk(null): an empty subtree has no pair; return false.', pic(frames[frames.length - 1] ?? null));
        return false;
      }
      frames.push(id);
      t.emit('enter', 12, `walk(${w.label(id)}): not null, so check it.`, pic(id));
      const v = w.val(id);
      const hit = seen.some((s) => w.val(s) === k - v);
      t.emit('look', 13, hit ? `${S(k)} − ${S(v)} = ${S(k - v)} was seen already: ${S(k - v)} + ${S(v)} = ${S(k)}. Return true.` : `${S(k)} − ${S(v)} = ${S(k - v)} has not been seen yet.`, pic(id));
      if (hit) {
        frames.pop();
        return true;
      }
      seen.push(id);
      t.emit('add', 14, `Remember ${S(v)}; seen is now {${seen.map((s) => w.val(s)).join(', ')}}.`, pic(id), [['seen', seen.map((s) => w.val(s))]]);
      t.emit('down', 15, `Search under ${w.label(id)}: left first, then right if needed.`, pic(id));
      const found = walk(w.left(id)) || walk(w.right(id));
      frames.pop();
      return found;
    };
    const ans = walk(w.root);
    t.emit('return', 17, ans ? 'A pair was found: return true.' : `No two values add up to ${S(k)}: return false.`, pic(null), [['answer', ans]]);
    return ans;
  },
};

export const bstTwoSum: AlgorithmDef<TwoSumIn, boolean> = {
  id: 'bst-two-sum',
  title: 'Two sum in a BST',
  source: credit(122, 'Two sum in BST', 355, 'two-sum-in-bst'),
  family: 'tree',
  catalogueIds: ['t0122'],
  optimalName: 'Two iterators moving inward',
  approaches: [twoSumBrute],
  fields: [
    { name: 'tree', label: 'Binary search tree, level by level', hint: SEARCH_TREE_HINT },
    { name: 'k', label: 'Target sum k', hint: 'One whole number from -198 to 198.' },
  ],
  limits: '1–15 nodes, distinct values from -99 to 99, and the tree must be a valid BST; k from -198 to 198. (The original allows up to 10^4 nodes, values up to 10^4 in size and k up to 10^5 in size.)',
  parse(raw) {
    const tree = parseSearchTree(raw);
    if (!tree.ok) return tree;
    const k = intValue(raw['k'], 'k', -198, 198);
    if (!k.ok) return k;
    return { ok: true, input: { tree: tree.input, k: k.input } };
  },
  generate(rand) {
    const { text, values } = randomSearchTree(rand);
    const k = rand() < 0.5 ? pick(rand, values) + pick(rand, values) : randInt(rand, -198, 198);
    return { tree: text, k: S(k) };
  },
  listing: solveFn(
    'tree, k: K',
    BUILD,
    `  const low = [];
  const high = [];
  function pushSide(stack, node, side) {
    while (node !== null) {
      stack.push(node);
      node = node[side];
    }
  }
  function step(stack, side, other) {
    const node = stack.pop();
    pushSide(stack, node[other], side);
    return node;
  }
  pushSide(low, root, 'left');
  pushSide(high, root, 'right');
  let a = step(low, 'left', 'right');
  let b = step(high, 'right', 'left');
  while (a.val < b.val) {
    const sum = a.val + b.val;
    if (sum === K) return true;
    if (sum < K) a = step(low, 'left', 'right');
    else b = step(high, 'right', 'left');
  }
  return false;`,
  ),
  syntaxLines: [BUILD_BRACE, 16, 17, 22, 32, 34],
  notes: [
    fnNote('says whether two different nodes add up to k, walking inward from both ends of the sorted order', 'tree and k (named K inside, because the build lines already use a variable k)'),
    ...buildNotes(2),
    N(10, 'low is the stack of an iterator that gives values from smallest up.', 'Two pointers on a sorted list need the next larger value on demand, which a BST iterator provides.', 'It holds left-spine nodes, the smallest on top.', 'An iterator needs only O(h) memory, unlike a flattened array.', 'Two-pointer techniques over a BST.'),
    N(11, 'high is the stack of an iterator that gives values from largest down.', 'The right pointer needs the next smaller value on demand.', 'It holds right-spine nodes, the largest on top.', 'The same idea as low, mirrored.', 'Reverse inorder iteration.'),
    N(12, 'Defines pushSide, which pushes a node and its chain of children on one side.', 'The smallest value of a subtree is at the end of its left spine; the largest at the end of its right spine.', 'side is "left" for low and "right" for high.', 'One helper with a side parameter serves both iterators.', 'Lazy inorder and reverse-inorder traversal.'),
    N(13, 'Keeps going while there is a node to push.', 'The spine ends at the first missing child on that side.', 'node moves one level per pass.', 'A loop is enough for a single spine.', 'Walking down one side of a tree.'),
    N(14, 'Pushes the node onto the stack.', 'Its value comes after everything further along the spine, which is pushed above it.', 'push puts it on top for now.', 'Holding the node keeps its other subtree reachable for later.', 'Saving work to resume later.'),
    N(15, 'Moves to the child on the given side.', 'node[side] reads node.left or node.right by name.', 'Bracket access with a string picks the property.', 'Bracket access avoids writing the loop twice.', 'Writing one routine for both directions.'),
    N(18, 'Defines step, which pops the next value of an iterator.', 'Both pointers move the same way, just mirrored.', 'side is the iterator’s spine side; other is the opposite side.', 'One function for both pointers keeps the main loop short.', 'The next() of a BST iterator, in either direction.'),
    N(19, 'Pops the top node: the next value in this iterator’s order.', 'Everything on the spine side of it has already been handed out.', 'pop removes the top node.', 'A stack returns the most recent spine node first, which is the next one in order.', 'Resuming a paused traversal.'),
    N(20, 'Pushes the spine of the popped node’s other subtree.', 'The values just after this one, in this iterator’s order, live in that subtree.', 'For low: the left spine of the right child; for high: the right spine of the left child.', 'Postponing the subtree until now keeps the stack at O(h).', 'The step that makes inorder iterative.'),
    N(21, 'Returns the popped node.', 'The caller compares its value and keeps it as its pointer.', 'The node, not just the value, is returned so pointers can be compared.', 'Returning the node keeps the call sites short.', 'Handing out one item from an iterator.'),
    N(23, 'Loads low with the root’s left spine.', 'Its top is now the smallest value in the tree.', 'pushSide walks left from the root.', 'Only O(h) work up front.', 'Initialising a forward iterator.'),
    N(24, 'Loads high with the root’s right spine.', 'Its top is now the largest value in the tree.', 'pushSide walks right from the root.', 'The mirror of the line above.', 'Initialising a backward iterator.'),
    N(25, 'a is the smallest value: the left pointer.', 'Two pointers start at the two ends of the sorted order.', 'step pops low’s top and refills it.', 'Starting at the ends lets every move rule out a value for good.', 'Two-pointer pair search.'),
    N(26, 'b is the largest value: the right pointer.', 'The pair search squeezes inward from both ends.', 'step pops high’s top and refills it.', 'The mirror of the line above.', 'Two-pointer pair search.'),
    N(27, 'Keeps going while the pointers are on two different nodes, a below b.', 'Once they meet or cross, every pair has been considered.', 'Values are distinct, so a.val < b.val means a and b are different nodes.', 'Stopping at a meeting point keeps a node from pairing with itself.', 'The loop condition of two pointers.'),
    N(28, 'Adds the two pointer values.', 'This is the only pair that needs checking right now.', 'A single addition.', 'Holding the sum in a variable keeps the two tests below readable.', 'Two-pointer pair search.'),
    N(29, 'Stops with true when the pair hits k exactly.', 'Two different nodes add up to K.', 'Returns at once.', 'An early return is all the problem asks for.', 'Finding any pair with a given sum.'),
    N(30, 'When the sum is too small, moves a up to the next larger value.', 'With a this small, no value at or below b can reach K, so a is no use any more.', 'step(low, ...) gives the next value in increasing order.', 'Moving the smaller pointer is the only move that can raise the sum.', 'The greedy move of two pointers.'),
    N(31, 'Otherwise the sum is too big: moves b down to the next smaller value.', 'With b this large, no value at or above a can bring the sum down to K, so b is no use any more.', 'step(high, ...) gives the next value in decreasing order.', 'Moving the larger pointer is the only move that can lower the sum.', 'The other greedy move of two pointers.'),
    N(33, 'Reports that no pair adds up to K.', 'The pointers met without ever hitting K.', 'Returns false once the loop condition fails.', 'Reaching this line means every candidate was ruled out.', 'The failure exit of a pair search.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is pushed and popped at most once by each iterator, so the loop does O(n) work in total. Each stack holds at most one node per level, so memory is O(h).' },
  run({ tree, k }, t) {
    const w = traceBuild(t, tree);
    const low: number[] = [];
    const high: number[] = [];
    let a: number | null = null;
    let b: number | null = null;
    const vals = (s: number[]) => topFirst(s).map((id) => w.val(id));
    const pic = (current: number | null) => w.viz({ current, visited: nonNull([a, b]), waiting: [...topFirst(low), ...topFirst(high)], output: [vals(low), vals(high)] });
    t.emit('low', 10, 'low starts empty: the stack of the smallest-first iterator (first output row, top first).', pic(null), [['low', []]]);
    t.emit('high', 11, 'high starts empty: the stack of the largest-first iterator (second output row, top first).', pic(null), [['high', []]]);
    t.emit('define', 12, 'pushSide(stack, node, side) is defined: push node and its chain of children on one side.', pic(null));
    t.emit('defstep', 18, 'step(stack, side, other) is defined: pop the next node and push the spine of its other subtree.', pic(null));
    const pushSide = (stack: number[], start: number | null, side: 'left' | 'right'): void => {
      let node = start;
      const name = stack === low ? 'low' : 'high';
      for (;;) {
        t.emit('spine', 13, node === null ? `node is null: the ${side} spine is pushed onto ${name}.` : `node is ${w.label(node)}: push it onto ${name}.`, pic(node));
        if (node === null) break;
        stack.push(node);
        t.emit('push', 14, `Push ${S(w.val(node))}; ${name} (top first) is [${vals(stack).join(', ')}].`, pic(node), [[name, vals(stack)]]);
        node = side === 'left' ? w.left(node) : w.right(node);
        t.emit('down', 15, `Move to the ${side} child: ${w.label(node)}.`, pic(node));
      }
    };
    const step = (stack: number[], side: 'left' | 'right', other: 'left' | 'right'): number => {
      const node = stack.pop() ?? 0;
      const name = stack === low ? 'low' : 'high';
      t.emit('pop', 19, `Pop ${w.label(node)} from ${name}: the next value in ${side === 'left' ? 'increasing' : 'decreasing'} order.`, pic(node), [[name, vals(stack)]]);
      const child = other === 'left' ? w.left(node) : w.right(node);
      t.emit('refill', 20, `Push the ${side} spine of its ${other} child, ${w.label(child)}.`, pic(node));
      pushSide(stack, child, side);
      t.emit('give', 21, `step returns ${w.label(node)}.`, pic(node));
      return node;
    };
    t.emit('initlow', 23, `Load low with the left spine from the root, ${w.label(w.root)}.`, pic(w.root));
    pushSide(low, w.root, 'left');
    t.emit('inithigh', 24, `Load high with the right spine from the root, ${w.label(w.root)}.`, pic(w.root));
    pushSide(high, w.root, 'right');
    a = step(low, 'left', 'right');
    t.emit('a', 25, `a = ${S(w.val(a))}, the smallest value.`, pic(a), [['a', w.val(a)]]);
    b = step(high, 'right', 'left');
    t.emit('b', 26, `b = ${S(w.val(b))}, the largest value.`, pic(b), [['b', w.val(b)]]);
    for (;;) {
      const go = w.val(a) < w.val(b);
      t.emit('loop', 27, go ? `${S(w.val(a))} < ${S(w.val(b))}: two different nodes, keep looking.` : `a = ${S(w.val(a))} and b = ${S(w.val(b))} have met or crossed: every pair is ruled out.`, pic(null), [['a', w.val(a)], ['b', w.val(b)]]);
      if (!go) break;
      const sum = w.val(a) + w.val(b);
      t.emit('sum', 28, `sum = ${S(w.val(a))} + ${S(w.val(b))} = ${S(sum)}.`, pic(null), [['sum', sum]]);
      t.emit('test', 29, sum === k ? `${S(sum)} equals ${S(k)}: return true.` : `${S(sum)} is not ${S(k)}.`, pic(null));
      if (sum === k) return true;
      if (sum < k) {
        t.emit('up', 30, `${S(sum)} < ${S(k)}: the sum is too small, so move a to the next larger value.`, pic(a));
        a = step(low, 'left', 'right');
        t.emit('a2', 30, `The left pointer a is now ${S(w.val(a))}.`, pic(a), [['a', w.val(a)]]);
      } else {
        t.emit('notup', 30, `${S(sum)} is not below ${S(k)}, so a stays where it is.`, pic(null));
        t.emit('downb', 31, `${S(sum)} > ${S(k)}: the sum is too big, so move b to the next smaller value.`, pic(b));
        b = step(high, 'right', 'left');
        t.emit('b2', 31, `The right pointer b is now ${S(w.val(b))}.`, pic(b), [['b', w.val(b)]]);
      }
    }
    t.emit('return', 33, `No two different nodes add up to ${S(k)}: return false.`, pic(null), [['answer', false]]);
    return false;
  },
  oracle: ({ tree, k }) => {
    const vals = tree.filter((v): v is number => v !== null);
    return vals.some((x, i) => vals.some((y, j) => i !== j && x + y === k));
  },
  format: S,
  teaching: {
    statement: 'You are given a binary search tree with distinct values and a number k. Return true if two different nodes have values that add up to k, and false otherwise.',
    inputFormat: 'The BST written level by level (null or # for a missing child), then k.',
    outputFormat: 'true if some pair of different nodes adds up to k, otherwise false.',
    intuition: 'On a sorted array, two-sum is solved with one pointer at each end moving inward. A BST is a sorted array in disguise: an inorder iterator gives the values upward and a reverse-inorder iterator gives them downward, each with only a small stack.',
    bruteForce: 'Visit every node and keep a set of the values seen; a node completes a pair if k minus its value is already in the set. O(n) time but O(n) memory, and the ordering is never used.',
    optimal: 'Run two BST iterators, one from the smallest value up and one from the largest down. If the sum is too small, advance the low one; if too big, advance the high one; stop when they meet. O(n) time, O(h) memory.',
    edgeCases: ['A single node: there is no second node, so the answer is false even if twice its value is k.', 'k is twice some value: that one node may not be used twice.', 'Negative values and a negative k.', 'The pair is the smallest and the largest value: found on the first comparison.'],
    mistakes: ['Pairing a node with itself when k is twice its value.', 'Flattening the tree into an array and calling it O(h) memory.', 'Moving the wrong pointer when the sum is too small.'],
    hints: ['How would you solve two-sum on a sorted array?', 'Which traversal gives the values of a BST in sorted order, and how can it be paused?', 'How would you get the values in decreasing order instead?'],
    interview: 'Give the hash-set solution first (it works on any tree), then the two-iterator version that uses the ordering for O(h) memory. Explain why the loop stops when the pointers meet: at that point every pair has been ruled out.',
  },
  examples: [
    { name: 'Pair found', raw: { tree: '30, 14, 52, 7, 21, 41, 66, null, null, 17, 25', k: '58' }, why: '17 + 41 = 58: the pointers move inward from 7 and 66 until they land on that pair.' },
    { name: 'No pair', raw: { tree: '30, 14, 52, 7, 21, 41, 66, null, null, 17, 25', k: '100' }, why: 'The pointers meet without any pair reaching 100, so the answer is false.' },
    { name: 'Negative values', raw: { tree: '-6, -20, 9, null, -11', k: '-17' }, why: '-6 + (-11) = -17; negative numbers and a negative target work the same way.' },
    { name: 'One node, k is double', raw: { tree: '7', k: '14' }, why: 'Only one node: it may not be paired with itself, so the answer is false.' },
  ],
};

// ───────────────────────────── 356 Recover a BST with two values swapped ─────────────────────────────

interface FixIn {
  readonly tree: Level;
}

/** A tree that is a BST with distinct values except that exactly two of its values trade places. */
function parseSwapped(raw: Readonly<Record<string, string>>): Parsed<Level> {
  const tree = parseTree(raw, { min: 2 });
  if (!tree.ok) return tree;
  const vals = tree.input.filter((v): v is number => v !== null);
  const dup = vals.find((v, j) => vals.indexOf(v) !== j);
  if (dup !== undefined) return err('tree', `${S(dup)} appears more than once; every value must be different.`);
  const order = inorderValues(rootOf(tree.input));
  const sorted = [...order].sort((a, b) => a - b);
  const wrong = order.filter((v, j) => v !== sorted[j]).length;
  if (wrong === 0) return err('tree', 'That tree is already a valid BST: there is nothing to repair. Swap two of its values first.');
  if (wrong !== 2) return err('tree', 'That tree is not a BST with exactly two values swapped: putting two values back must be enough to make it a valid BST.');
  return tree;
}

const fixBrute: Approach<FixIn, Level> = {
  key: 'brute',
  name: 'Sort the values and write them back',
  idea: 'List the nodes in inorder, sort their values, and write the sorted values back into the nodes in the same order. That repairs any number of misplaced values, but the sort costs O(n log n) and the list costs O(n) memory, when only two values are wrong.',
  listing: solveFn(
    'tree',
    BUILD,
    `  const order = [];
  function walk(node) {
    if (node === null) return;
    walk(node.left);
    order.push(node);
    walk(node.right);
  }
  walk(root);
  const sorted = order.map((n) => n.val).sort((a, b) => a - b);
  for (let j = 0; j < order.length; j++) order[j].val = sorted[j];`,
    outLines('root'),
  ),
  syntaxLines: [BUILD_BRACE, 16, outBrace(20), 29],
  notes: [
    fnNote('repairs the tree by sorting its values and writing them back in inorder'),
    ...buildNotes(2),
    N(10, 'Starts order, the list of nodes in inorder.', 'In a valid BST the inorder lists the values in increasing order, so each inorder slot has a fixed correct value.', 'The walk below appends one node per visit; the name order avoids clashing with nodes from the build lines.', 'Keeping the nodes, not just values, lets the values be written back in place.', 'Rewriting a BST’s values without changing its shape.'),
    N(11, 'Defines walk, an inorder traversal of one subtree.', 'Left subtree, node, right subtree is the order a BST’s values should rise in.', 'walk appends to order from the enclosing function.', 'Recursion is the shortest correct inorder.', 'Any task that needs a tree’s nodes in inorder.'),
    N(12, 'Stops at an empty subtree.', 'A missing child has no nodes; this base case ends the recursion.', 'Returns at once for null.', 'One null test here saves testing each child before calling.', 'The base case of a recursive traversal.'),
    N(13, 'Lists the left subtree first.', 'In a correct BST everything there would be smaller than this node.', 'The call returns once the left subtree is in order.', 'Left before node is what makes this inorder.', 'The first part of inorder.'),
    N(14, 'Records this node in its inorder slot.', 'This slot must end up holding the slot-th smallest value.', 'push appends the node object itself.', 'The node goes in the list so its value can be overwritten later.', 'The visit step of inorder.'),
    N(15, 'Lists the right subtree last.', 'In a correct BST everything there would be larger than this node.', 'Same call as on the left, with the other child.', 'Right after node completes the inorder.', 'The last part of inorder.'),
    N(17, 'Runs the walk over the whole tree.', 'After this call order holds every node in inorder.', 'The root’s subtree is the whole tree.', 'One call fills the list.', 'Kicking off a recursive helper.'),
    N(18, 'Sorts the values: this is what the inorder should have been.', 'Sorting puts every value, including the two swapped ones, in its proper rank.', 'map copies the values out; the comparator sorts numbers, not text.', 'Sorting is O(n log n): simple, but more than this problem needs.', 'Computing the correct inorder of a BST.'),
    N(19, 'Writes the sorted values back, slot by slot.', 'The j-th node in inorder must hold the j-th smallest value.', 'Only the val fields change; every link stays as it was.', 'Overwriting every slot is safe even though only two actually change.', 'Repairing data in place without changing structure.'),
    ...outNotes(20, 'root'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The inorder walk is O(n), sorting the n values is O(n log n), and writing back is O(n). The node list and the sorted values each take O(n) space.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const nodes: number[] = [];
    const frames: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: nodes, waiting: topFirst(frames), output: [nodes.map((id) => w.val(id))] });
    t.emit('init', 10, 'order starts empty; it will hold the nodes in inorder (output row: their values).', pic(null), [['nodes', []]]);
    t.emit('define', 11, 'walk(node) is defined: an inorder traversal. The waiting row shows the call stack.', pic(null));
    t.emit('call', 17, `Call walk on the root, ${w.label(w.root)}.`, pic(w.root));
    const walk = (id: number | null): void => {
      if (id === null) {
        t.emit('base', 12, 'walk(null): an empty subtree has no nodes; return.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('enter', 12, `walk(${w.label(id)}): not null, so list its subtree.`, pic(id));
      t.emit('left', 13, `First its left subtree: walk(${w.label(w.left(id))}).`, pic(id));
      walk(w.left(id));
      nodes.push(id);
      t.emit('push', 14, `Record ${w.label(id)}; the inorder so far is [${nodes.map((n) => w.val(n)).join(', ')}].`, pic(id), [['inorder', nodes.map((n) => w.val(n))]]);
      t.emit('right', 15, `Then its right subtree: walk(${w.label(w.right(id))}).`, pic(id));
      walk(w.right(id));
      frames.pop();
    };
    walk(w.root);
    const sorted = nodes.map((id) => w.val(id)).sort((a, b) => a - b);
    t.emit('sort', 18, `The inorder [${nodes.map((id) => w.val(id)).join(', ')}] sorted is [${sorted.join(', ')}].`, pic(null), [['sorted', sorted]]);
    nodes.forEach((id, j) => {
      const n = w.get(id);
      const before = w.val(id);
      if (n !== undefined) n.value = sorted[j] ?? before;
      t.emit('write', 19, before === w.val(id) ? `Slot ${S(j)}: ${S(before)} is already the right value.` : `Slot ${S(j)}: replace ${S(before)} with ${S(w.val(id))}.`, pic(id), [['j', j]]);
    });
    return traceOut(t, w, w.root ?? 0, 20);
  },
};

export const bstRecover: AlgorithmDef<FixIn, Level> = {
  id: 'bst-recover',
  title: 'Repair a BST with two values swapped',
  source: tufCredit(323, 'Correct BST with two nodes swapped', 356, [tufPage('correct-bst-with-two-nodes-swapped', 'Correct BST with two nodes swapped'), xArticle('x044')]),
  family: 'tree',
  catalogueIds: ['t0323', 'x044'],
  optimalName: 'One inorder pass: first, middle, last',
  approaches: [fixBrute],
  fields: [{ name: 'tree', label: 'Tree, level by level', hint: 'A BST with exactly two values swapped, level by level, null (or #) for a missing child: 40, 22, 9, 70, 31. Distinct values, 2 to 15 nodes, -99 to 99.' }],
  limits: '2–15 nodes, distinct values from -99 to 99, and the tree must be a valid BST with exactly two values swapped. (The original allows up to 10^4 nodes with any 32-bit values.)',
  parse(raw) {
    const tree = parseSwapped(raw);
    if (!tree.ok) return tree;
    return { ok: true, input: { tree: tree.input } };
  },
  generate(rand) {
    const { tree } = randomSearchTree(rand, 2, 15);
    const slots = tree.map((v, j) => (v === null ? -1 : j)).filter((j) => j >= 0);
    const x = pick(rand, slots);
    let y = pick(rand, slots);
    while (y === x) y = pick(rand, slots);
    const swapped = [...tree];
    swapped[x] = tree[y] ?? null;
    swapped[y] = tree[x] ?? null;
    return { tree: treeText(swapped) };
  },
  listing: solveFn(
    'tree',
    BUILD,
    `  let prev = null;
  let first = null;
  let middle = null;
  let last = null;
  function walk(node) {
    if (node === null) return;
    walk(node.left);
    if (prev !== null && prev.val > node.val) {
      if (first === null) {
        first = prev;
        middle = node;
      } else {
        last = node;
      }
    }
    prev = node;
    walk(node.right);
  }
  walk(root);
  const second = last === null ? middle : last;
  [first.val, second.val] = [second.val, first.val];`,
    outLines('root'),
  ),
  syntaxLines: [BUILD_BRACE, 21, 23, 24, 27, outBrace(31), 40],
  notes: [
    fnNote('repairs the tree in one inorder pass by finding the two misplaced values and swapping them back'),
    ...buildNotes(2),
    N(10, 'prev is the node visited just before the current one in inorder.', 'A correct inorder always rises, so a drop between prev and the current node marks a misplaced value.', 'It starts as null: the first node has nothing before it.', 'Remembering one node is all the comparison needs; no list is stored.', 'Checking a sequence for order while walking it.'),
    N(11, 'first will be the larger value of the first drop: the one swapped too far forward.', 'Swapping two values in a sorted list moves a larger value to the earlier position.', 'Starts as null until a drop is seen.', 'Naming the roles makes the two possible cases easy to handle.', 'Finding two swapped items in a sorted sequence.'),
    N(12, 'middle is the smaller value of the first drop.', 'If the swapped values were next to each other, there is only one drop and middle is the other culprit.', 'Starts as null, like first.', 'Recording it now saves a second pass for the adjacent case.', 'Handling the one-drop case of a swap.'),
    N(13, 'last is the smaller value of a second drop, if there is one.', 'Swapping values that are not neighbours in sorted order causes two drops; the second one’s smaller value is the other culprit.', 'Stays null when there is only one drop.', 'Testing last for null later tells the two cases apart.', 'Handling the two-drop case of a swap.'),
    N(14, 'Defines walk, an inorder traversal that compares each node with prev.', 'The swapped values show up as drops in the inorder sequence.', 'Recursion visits left subtree, node, right subtree.', 'One recursive walk finds both culprits with no extra list.', 'Inspecting a BST’s sorted order without storing it.'),
    N(15, 'Stops at an empty subtree.', 'A missing child has no values; this base case ends the recursion.', 'Returns at once for null.', 'One null test here saves testing each child before calling.', 'The base case of a recursive traversal.'),
    N(16, 'Visits the left subtree first.', 'Smaller values must be seen before this node for the comparison with prev to work.', 'The call returns once the left subtree is done; prev is then its largest node.', 'Inorder is the order in which a valid BST rises.', 'The first part of inorder.'),
    N(17, 'Checks for a drop: the previous value is larger than this one.', 'In a correct BST the inorder never drops, so every drop involves a swapped value.', 'prev !== null skips the very first node.', 'Comparing neighbours is O(1) and needs no sorting.', 'Spotting where a sorted sequence breaks.'),
    N(18, 'Checks whether this is the first drop seen.', 'The first and the second drop name the culprits in different positions.', 'first is still null only before the first drop.', 'Splitting the cases here keeps the swap at the end simple.', 'Telling two events apart in one pass.'),
    N(19, 'Records prev as the first culprit.', 'At the first drop, the too-large value is the earlier one.', 'first now points at that node.', 'Pointing at the node lets its value be changed later.', 'Identifying the first of two swapped items.'),
    N(20, 'Records this node as middle, in case the drop is the only one.', 'With adjacent swapped values, this smaller value is the second culprit.', 'middle points at the current node.', 'Saving it now avoids a second pass.', 'Covering the adjacent-swap case.'),
    N(22, 'Records this node as last: the second culprit.', 'At a second drop, the too-small value is the later one.', 'last points at the current node.', 'There can be at most two drops, so this runs at most once.', 'Identifying the second of two swapped items.'),
    N(25, 'Makes this node the new prev.', 'The next node visited in inorder is compared with this one.', 'prev now points at the current node.', 'Updating after the check keeps prev one step behind.', 'Sliding a one-item window along a sequence.'),
    N(26, 'Visits the right subtree last.', 'Its values come after this node in inorder.', 'Same call as on the left, with the other child.', 'Right after node completes the inorder.', 'The last part of inorder.'),
    N(28, 'Runs the walk over the whole tree.', 'After it, first and middle (and maybe last) name the culprits.', 'The root’s subtree is the whole tree.', 'One pass is enough for any swap.', 'Kicking off a recursive helper.'),
    N(29, 'Picks the second culprit: last if there were two drops, otherwise middle.', 'Two drops mean the values were apart in sorted order; one drop means they were neighbours.', 'A ternary on last.', 'Checking last instead of counting drops keeps the code short.', 'Choosing between two recorded candidates.'),
    N(30, 'Swaps the two values back.', 'Putting each value where the other one is restores the increasing inorder.', 'Array destructuring swaps without a temporary variable.', 'Only two val fields change; no node is moved.', 'Swapping two fields in place.'),
    ...outNotes(31, 'root'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'The inorder walk visits each node once with an O(1) comparison, and the final swap is O(1). Only four node pointers are kept, plus the call stack of depth h.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    let prev: number | null = null;
    let first: number | null = null;
    let middle: number | null = null;
    let last: number | null = null;
    const frames: number[] = [];
    const order: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: nonNull([first, middle, last]), waiting: topFirst(frames), output: [order.map((id) => w.val(id))] });
    const lbl = (id: number | null) => (id === null ? null : w.val(id));
    t.emit('prev', 10, 'prev = null: no node has been visited yet. The output row shows the inorder so far.', pic(null), [['prev', null]]);
    t.emit('first', 11, 'first = null: no drop has been seen yet.', pic(null), [['first', null]]);
    t.emit('middle', 12, 'middle = null: no drop has been seen yet.', pic(null), [['middle', null]]);
    t.emit('last', 13, 'last = null: it is set only by a second drop.', pic(null), [['last', null]]);
    t.emit('define', 14, 'walk(node) is defined: inorder, comparing each node with the one before it.', pic(null));
    t.emit('call', 28, `Call walk on the root, ${w.label(w.root)}.`, pic(w.root));
    const walk = (id: number | null): void => {
      if (id === null) {
        t.emit('base', 15, 'walk(null): an empty subtree; return.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('enter', 15, `walk(${w.label(id)}): not null, so visit its subtree.`, pic(id));
      t.emit('left', 16, `First its left subtree: walk(${w.label(w.left(id))}).`, pic(id));
      walk(w.left(id));
      order.push(id);
      const drop = prev !== null && w.val(prev) > w.val(id);
      t.emit('cmp', 17, prev === null ? `${w.label(id)} is the first node in inorder: nothing to compare with.` : drop ? `prev ${S(w.val(prev))} > ${S(w.val(id))}: the order drops here, so a swapped value is involved.` : `prev ${S(w.val(prev))} < ${S(w.val(id))}: the order rises as it should.`, pic(id));
      if (drop) {
        const isFirst = first === null;
        t.emit('which', 18, isFirst ? 'This is the first drop.' : 'A drop was seen before: this is the second one.', pic(id));
        if (isFirst) {
          first = prev;
          t.emit('setfirst', 19, `first = ${w.label(first)}, the too-large value of the first drop.`, pic(id), [['first', lbl(first)]]);
          middle = id;
          t.emit('setmiddle', 20, `middle = ${w.label(id)}, in case this is the only drop.`, pic(id), [['middle', lbl(middle)]]);
        } else {
          last = id;
          t.emit('setlast', 22, `last = ${w.label(id)}, the too-small value of the second drop.`, pic(id), [['last', lbl(last)]]);
        }
      }
      prev = id;
      t.emit('prev', 25, `prev moves to ${w.label(id)}.`, pic(id), [['prev', lbl(prev)]]);
      t.emit('right', 26, `Then its right subtree: walk(${w.label(w.right(id))}).`, pic(id));
      walk(w.right(id));
      frames.pop();
    };
    walk(w.root);
    const second = last ?? middle;
    t.emit('second', 29, last !== null ? `There were two drops, so the second culprit is last, ${w.label(last)}.` : `There was only one drop, so the second culprit is middle, ${w.label(middle)}.`, pic(second), [['second', lbl(second)]]);
    const a = w.get(first);
    const b = w.get(second);
    if (a !== undefined && b !== undefined) [a.value, b.value] = [b.value, a.value];
    t.emit('swap', 30, `Swap the values of the two culprits back: now ${S(a?.value ?? 0)} and ${S(b?.value ?? 0)} are in their proper places.`, pic(null));
    return traceOut(t, w, w.root ?? 0, 31);
  },
  oracle: ({ tree }) => {
    const order = inorderValues(rootOf(tree));
    const sorted = [...order].sort((a, b) => a - b);
    const wrong = order.filter((v, j) => v !== sorted[j]);
    const [x, y] = wrong;
    return tree.map((v) => (v === x ? (y ?? v) : v === y ? (x ?? v) : v));
  },
  format: fmtLevel,
  teaching: {
    statement: 'You are given a tree that was a binary search tree with distinct values until exactly two of its values were swapped. Put those two values back so it is a valid BST again, without changing the shape of the tree, and return the repaired tree.',
    inputFormat: 'The tree written level by level (null or # for a missing child). It must be a BST with exactly two values swapped.',
    outputFormat: 'The repaired tree written level by level, e.g. [40, 22, 70, 9, 31, 55, 88].',
    intuition: 'The inorder of a BST rises. Swapping two values creates one drop (if they were neighbours in sorted order) or two drops (if they were apart). The first drop’s larger value and the last drop’s smaller value are the two culprits.',
    bruteForce: 'Collect the nodes in inorder, sort their values, and write the sorted values back in the same order. O(n log n) time and O(n) space.',
    optimal: 'Walk inorder once, remembering the previous node. At the first drop record first = prev and middle = current; at a second drop record last = current. Swap first with last, or with middle if there was no second drop. O(n) time, O(h) space.',
    edgeCases: ['The swapped values are neighbours in sorted order: only one drop, and middle is the second culprit.', 'The swapped values are far apart: two drops.', 'The root is one of the swapped values.', 'A two-node tree: the only two values are the swapped ones.'],
    mistakes: ['Handling only the two-drop case, so an adjacent swap is never repaired.', 'Taking the smaller value of the first drop as the first culprit instead of the larger one.', 'Moving nodes around instead of swapping their values, which changes the shape.'],
    hints: ['What does the inorder of a valid BST look like?', 'Swap two numbers in a sorted list: where does the order break?', 'What if the two swapped numbers were next to each other?'],
    interview: 'Start from the sorted-inorder fix, then explain the drop analysis and the first/middle/last bookkeeping for one pass. Mention that Morris traversal brings the space down to O(1) if asked.',
  },
  examples: [
    { name: 'Far-apart values', raw: { tree: '40, 22, 9, 70, 31, 55, 88' }, why: '9 and 70 are swapped; they are far apart in sorted order, so the inorder drops twice.' },
    { name: 'Neighbouring values', raw: { tree: '40, 31, 70, 9, 22, 55, 88' }, why: '22 and 31 are swapped; they are neighbours in sorted order, so there is only one drop and middle is used.' },
    { name: 'Root swapped with a leaf', raw: { tree: '88, 22, 70, 9, 31, 55, 40' }, why: 'The root 40 traded places with the leaf 88; both drops show up and the root is repaired.' },
    { name: 'Two nodes', raw: { tree: '3, 8' }, why: 'The smallest case: 8 sits left of 3, so both values must trade places.' },
    { name: 'Negative values', raw: { tree: '-10, null, -25' }, why: 'A right child smaller than its parent; the repair swaps -10 and -25.' },
  ],
};

// ───────────────────────────── 357 Largest BST in a binary tree ─────────────────────────────

interface BigIn {
  readonly tree: Level;
}

const bigBrute: Approach<BigIn, number> = {
  key: 'brute',
  name: 'Test every subtree separately',
  idea: 'For every node, check from scratch whether its subtree is a BST (with a range check) and, if so, count its nodes. Each check can cost the whole subtree, so the same nodes are examined again and again: O(n²) for a chain.',
  listing: solveFn(
    'tree',
    BUILD,
    `  function isBst(node, lo, hi) {
    if (node === null) return true;
    if (node.val <= lo || node.val >= hi) return false;
    return isBst(node.left, lo, node.val) && isBst(node.right, node.val, hi);
  }
  function size(node) {
    return node === null ? 0 : 1 + size(node.left) + size(node.right);
  }
  let best = 0;
  function visit(node) {
    if (node === null) return;
    if (isBst(node, -Infinity, Infinity)) best = Math.max(best, size(node));
    visit(node.left);
    visit(node.right);
  }
  visit(root);
  return best;`,
  ),
  syntaxLines: [BUILD_BRACE, 14, 17, 24, 27],
  notes: [
    fnNote('returns the size of the largest subtree that is a BST, testing every subtree on its own'),
    ...buildNotes(2),
    N(10, 'Defines isBst, which checks that every value under node lies strictly between lo and hi.', 'A subtree is a BST when each node is above everything on its left and below everything on its right, which ranges express exactly.', 'lo and hi narrow as the check goes down.', 'Range checks catch a value deep down that breaks an ancestor’s rule, which comparing only with the parent misses.', 'Validating a binary search tree.'),
    N(11, 'An empty subtree is a valid BST.', 'Missing children never break the ordering.', 'Returns true for null.', 'Treating null as valid lets leaves pass without a special case.', 'The base case of a recursive check.'),
    N(12, 'Fails when the value is outside the allowed range.', 'Equal values are not allowed either: the left side must be strictly smaller and the right side strictly larger.', '<= and >= reject both out-of-range and equal values.', 'One test covers both bounds.', 'Range validation.'),
    N(13, 'Checks both subtrees with tighter ranges.', 'Everything on the left must stay below this node; everything on the right must stay above it.', '&& stops early if the left side already fails.', 'Passing the node’s value down as a bound is what makes the check complete.', 'Recursive range checking.'),
    N(15, 'Defines size, which counts the nodes of a subtree.', 'The answer is the number of nodes of the best BST subtree.', 'One for the node plus the sizes of its two subtrees.', 'A one-line recursion is the clearest way to count.', 'Counting nodes in any tree.'),
    N(16, 'Returns 0 for an empty subtree, otherwise 1 plus both children’s sizes.', 'Every node is counted once.', 'The ternary handles the base case in the same line.', 'Recounting here is part of why this approach is slow.', 'Recursive aggregation over a tree.'),
    N(18, 'best holds the largest BST size found so far.', 'Every node is a candidate root, so the maximum is kept as they are tried.', 'Starts at 0; any single node will raise it to at least 1.', 'A running maximum needs no list of candidates.', 'Keeping the best answer over many candidates.'),
    N(19, 'Defines visit, which tries every node as the root of a candidate BST.', 'The largest BST could be rooted anywhere.', 'A preorder walk over the whole tree.', 'Trying every root is simple but repeats work in the checks.', 'Exhaustive search over subtrees.'),
    N(20, 'Stops at an empty subtree.', 'There is no candidate root there.', 'Returns at once for null.', 'One null test here saves testing each child before calling.', 'The base case of a recursive walk.'),
    N(21, 'If this subtree is a BST, counts it and keeps the larger size.', 'A BST subtree rooted here is a candidate answer.', 'isBst starts with an unlimited range; size is only called when the check passes.', 'Both calls may walk the whole subtree, which is where the O(n²) comes from.', 'Testing each candidate in turn.'),
    N(22, 'Tries every node in the left subtree as a root.', 'A larger BST may be hidden inside a subtree that fails as a whole.', 'A recursive call on the left child.', 'Visiting even inside valid subtrees keeps the code simple.', 'Exhaustive preorder walk.'),
    N(23, 'Tries every node in the right subtree as a root.', 'The right side may hold the best candidate.', 'A recursive call on the right child.', 'The same as the left side.', 'Exhaustive preorder walk.'),
    N(25, 'Starts the search at the root.', 'Every node of the tree gets tried from here.', 'visit fills best as a side effect.', 'One call; the recursion does the rest.', 'Kicking off a recursive helper.'),
    N(26, 'Returns the largest size found.', 'best is now the maximum over all subtrees.', 'At least 1, since a single node is always a BST.', 'Returning the number is all the problem asks.', 'The end of a maximum search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(h)', reason: 'visit tries n roots, and for each, isBst and size may walk its whole subtree; for a chain the subtrees have sizes n, n−1, …, 1, about n²/2 nodes in total. The call stacks are at most h deep.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const frames: number[] = [];
    const tried: number[] = [];
    let best = 0;
    const pic = (current: number | null) => w.viz({ current, visited: tried, waiting: topFirst(frames), output: [[best]] });
    const fmt = (b: number): string => (b === Infinity ? '∞' : b === -Infinity ? '−∞' : S(b));
    t.emit('defbst', 10, 'isBst(node, lo, hi) is defined: every value below node must lie strictly between lo and hi.', pic(null));
    t.emit('defsize', 15, 'size(node) is defined: it counts the nodes of a subtree.', pic(null));
    t.emit('best', 18, 'best = 0: no BST subtree measured yet. The output row shows best.', pic(null), [['best', best]]);
    t.emit('defvisit', 19, 'visit(node) is defined: try node and every node below it as a root. The waiting row shows visit’s call stack.', pic(null));
    const isBst = (id: number | null, lo: number, hi: number): boolean => {
      if (id === null) {
        t.emit('bstnull', 11, `isBst(null, ${fmt(lo)}, ${fmt(hi)}): an empty subtree is fine.`, pic(frames[frames.length - 1] ?? null));
        return true;
      }
      const v = w.val(id);
      t.emit('bstenter', 11, `isBst(${w.label(id)}, ${fmt(lo)}, ${fmt(hi)}): not null, so check it.`, pic(id));
      const out = v <= lo || v >= hi;
      t.emit('range', 12, out ? `${S(v)} is not strictly between ${fmt(lo)} and ${fmt(hi)}: return false.` : `${S(v)} lies strictly between ${fmt(lo)} and ${fmt(hi)}.`, pic(id));
      if (out) return false;
      t.emit('kids', 13, `Check the left side below ${S(v)} and the right side above ${S(v)}.`, pic(id));
      return isBst(w.left(id), lo, v) && isBst(w.right(id), v, hi);
    };
    const size = (id: number | null): number => {
      if (id === null) return 0;
      const n = 1 + size(w.left(id)) + size(w.right(id));
      t.emit('size', 16, `size(${w.label(id)}) = ${S(n)}.`, pic(id), [['size', n]]);
      return n;
    };
    const visit = (id: number | null): void => {
      if (id === null) {
        t.emit('vnull', 20, 'visit(null): no candidate root here; return.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      tried.push(id);
      t.emit('venter', 20, `visit(${w.label(id)}): try it as the root of a BST.`, pic(id));
      const ok = isBst(id, -Infinity, Infinity);
      if (ok) {
        const n = size(id);
        best = Math.max(best, n);
      }
      t.emit('try', 21, ok ? `The subtree under ${w.label(id)} is a BST; best is now ${S(best)}.` : `The subtree under ${w.label(id)} is not a BST; best stays ${S(best)}.`, pic(id), [['best', best]]);
      t.emit('vleft', 22, `Try the roots in the left subtree: visit(${w.label(w.left(id))}).`, pic(id));
      visit(w.left(id));
      t.emit('vright', 23, `Try the roots in the right subtree: visit(${w.label(w.right(id))}).`, pic(id));
      visit(w.right(id));
      frames.pop();
    };
    t.emit('call', 25, `Start at the root: visit(${w.label(w.root)}).`, pic(w.root));
    visit(w.root);
    t.emit('return', 26, `The largest BST subtree has ${S(best)} node(s): return ${S(best)}.`, pic(null), [['answer', best]]);
    return best;
  },
};

export const largestBst: AlgorithmDef<BigIn, number> = {
  id: 'largest-bst',
  title: 'Largest BST inside a binary tree',
  source: credit(142, 'Largest BST in Binary Tree', 357, 'largest-bst-in-binary-tree'),
  family: 'tree',
  catalogueIds: ['t0142'],
  optimalName: 'Post-order with (min, max, size)',
  approaches: [bigBrute],
  fields: [{ name: 'tree', label: 'Tree, level by level', hint: TREE_HINT }],
  limits: '1–15 nodes, values from -99 to 99 (repeats allowed, but a BST here needs strictly smaller values on the left and strictly larger on the right). (The original allows up to 10^4 nodes with values up to 10^5.)',
  parse(raw) {
    const tree = parseTree(raw, { min: 1 });
    if (!tree.ok) return tree;
    return { ok: true, input: { tree: tree.input } };
  },
  generate(rand) {
    const shape = rand();
    if (shape < 0.4) return { tree: randomTree(rand, 1, 15) };
    const { tree } = randomSearchTree(rand, 1, 15);
    const broken = [...tree];
    const slots = broken.map((v, j) => (v === null ? -1 : j)).filter((j) => j >= 0);
    if (shape < 0.85) broken[pick(rand, slots)] = randInt(rand, -99, 99);
    return { tree: treeText(broken) };
  },
  listing: solveFn(
    'tree',
    BUILD,
    `  let best = 0;
  function info(node) {
    if (node === null) return { ok: true, min: Infinity, max: -Infinity, size: 0 };
    const l = info(node.left);
    const r = info(node.right);
    if (l.ok && r.ok && l.max < node.val && node.val < r.min) {
      const size = l.size + r.size + 1;
      best = Math.max(best, size);
      return { ok: true, min: Math.min(l.min, node.val), max: Math.max(r.max, node.val), size };
    }
    return { ok: false, min: 0, max: 0, size: 0 };
  }
  info(root);
  return best;`,
  ),
  syntaxLines: [BUILD_BRACE, 19, 21, 24],
  notes: [
    fnNote('returns the size of the largest subtree that is a BST, in one post-order pass'),
    ...buildNotes(2),
    N(10, 'best holds the largest BST size found so far.', 'Every node whose subtree turns out to be a BST is a candidate.', 'Starts at 0; the first leaf raises it to 1.', 'A running maximum needs no list of candidates.', 'Keeping the best answer while walking a tree.'),
    N(11, 'Defines info, which reports whether a subtree is a BST, its smallest and largest values, and its size.', 'A node can decide whether its own subtree is a BST from these facts about its two children alone.', 'Returns an object { ok, min, max, size }.', 'Passing summaries up avoids re-walking subtrees, which is what made the brute force O(n²).', 'Bottom-up tree DP: combine children’s answers.'),
    N(12, 'An empty subtree is a BST with no values.', 'min = Infinity and max = -Infinity make every parent comparison pass.', 'Returns ok with size 0.', 'Those sentinels remove any special case for missing children.', 'Neutral values for a bottom-up combination.'),
    N(13, 'Gets the facts about the left subtree first.', 'The node needs both children’s summaries before it can judge itself.', 'A recursive call; l is its summary.', 'Children before parent is post-order, the natural order for bottom-up answers.', 'Post-order traversal.'),
    N(14, 'Gets the facts about the right subtree.', 'The right side is judged the same way.', 'r is the right summary.', 'Same call as the left, with the other child.', 'Post-order traversal.'),
    N(15, 'This subtree is a BST when both sides are, and the node sits strictly between them.', 'Everything on the left must be smaller (its max below the node) and everything on the right larger (its min above the node).', 'Four tests on the two summaries; no subtree is walked again.', 'Comparing with the extremes, not just the children, catches a deep value that breaks the rule.', 'Checking the BST property bottom-up.'),
    N(16, 'Counts the nodes of this BST.', 'Its size is both sides plus the node itself.', 'Adds the two sizes and one.', 'The sizes come from the summaries, so no counting walk is needed.', 'Combining children’s counts.'),
    N(17, 'Keeps the larger of best and this size.', 'This subtree is a BST, so it is a candidate answer.', 'Math.max updates the running best.', 'Updating here sees every BST subtree exactly once.', 'Tracking a maximum during a walk.'),
    N(18, 'Reports this subtree as a BST, with its new extremes and size.', 'The parent will need the smallest and largest values here.', 'min is the left side’s min (or the node if the left is empty); max likewise on the right.', 'Math.min and Math.max handle the empty sides through the sentinels.', 'Passing a summary up the tree.'),
    N(20, 'Reports this subtree as not a BST.', 'No ancestor can be a BST either, since its subtree contains this one.', 'ok is false; the other fields are never read.', 'One failure flag is clearer than the infinite-range trick some solutions use.', 'Propagating failure upward.'),
    N(22, 'Runs info over the whole tree.', 'Every subtree is summarised once, and best is updated along the way.', 'The returned summary of the root is not needed.', 'One call; the recursion does the rest.', 'Kicking off a recursive helper.'),
    N(23, 'Returns the largest BST size.', 'best is the maximum over every BST subtree.', 'At least 1, since every leaf is a BST.', 'Returning the number is all the problem asks.', 'The end of a maximum search.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'info is called once per node and once per missing child, each doing O(1) work on its children’s summaries. The call stack is as deep as the tree, O(h).' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const frames: number[] = [];
    const good: number[] = [];
    let best = 0;
    const pic = (current: number | null) => w.viz({ current, visited: good, waiting: topFirst(frames), output: [[best]] });
    const fmt = (b: number): string => (b === Infinity ? '∞' : b === -Infinity ? '−∞' : S(b));
    interface Info {
      ok: boolean;
      min: number;
      max: number;
      size: number;
    }
    const show = (x: Info): string => (x.ok ? `BST, min ${fmt(x.min)}, max ${fmt(x.max)}, size ${S(x.size)}` : 'not a BST');
    t.emit('best', 10, 'best = 0: no BST subtree measured yet. The output row shows best.', pic(null), [['best', best]]);
    t.emit('define', 11, 'info(node) is defined: is this subtree a BST, and what are its min, max and size? The waiting row shows the call stack.', pic(null));
    const info = (id: number | null): Info => {
      if (id === null) {
        t.emit('null', 12, 'info(null): an empty subtree is a BST with min ∞, max −∞, size 0.', pic(frames[frames.length - 1] ?? null));
        return { ok: true, min: Infinity, max: -Infinity, size: 0 };
      }
      frames.push(id);
      t.emit('enter', 12, `info(${w.label(id)}): not null, so ask both children first.`, pic(id));
      t.emit('left', 13, `Summarise the left subtree: info(${w.label(w.left(id))}).`, pic(id));
      const l = info(w.left(id));
      t.emit('right', 14, `Left of ${S(w.val(id))}: ${show(l)}. Now info(${w.label(w.right(id))}).`, pic(id));
      const r = info(w.right(id));
      const v = w.val(id);
      const ok = l.ok && r.ok && l.max < v && v < r.min;
      t.emit('test', 15, ok ? `Both sides are BSTs and ${fmt(l.max)} < ${S(v)} < ${fmt(r.min)}: this subtree is a BST.` : !l.ok || !r.ok ? `Right of ${S(v)}: ${show(r)}. A side is not a BST, so neither is this subtree.` : `${S(v)} is not strictly between the left max ${fmt(l.max)} and the right min ${fmt(r.min)}: not a BST.`, pic(id));
      frames.pop();
      if (ok) {
        const size = l.size + r.size + 1;
        good.push(id);
        t.emit('size', 16, `size = ${S(l.size)} + ${S(r.size)} + 1 = ${S(size)}.`, pic(id), [['size', size]]);
        best = Math.max(best, size);
        t.emit('max', 17, `Keep the larger size: best is now ${S(best)}.`, pic(id), [['best', best]]);
        const out = { ok: true, min: Math.min(l.min, v), max: Math.max(r.max, v), size };
        t.emit('up', 18, `Report up: ${show(out)}.`, pic(id));
        return out;
      }
      t.emit('fail', 20, `Report up that the subtree under ${w.label(id)} is not a BST.`, pic(id));
      return { ok: false, min: 0, max: 0, size: 0 };
    };
    t.emit('call', 22, `Summarise the whole tree: info(${w.label(w.root)}).`, pic(w.root));
    info(w.root);
    t.emit('return', 23, `The largest BST subtree has ${S(best)} node(s): return ${S(best)}.`, pic(null), [['answer', best]]);
    return best;
  },
  oracle: ({ tree }) => {
    let most = 0;
    const count = (n: TreeNode | null): number => (n === null ? 0 : 1 + count(n.left) + count(n.right));
    const each = (n: TreeNode | null): void => {
      if (n === null) return;
      if (rising(inorderValues(n))) most = Math.max(most, count(n));
      each(n.left);
      each(n.right);
    };
    each(rootOf(tree));
    return most;
  },
  format: S,
  teaching: {
    statement: 'You are given any binary tree. Find the largest subtree that is a binary search tree — a node together with all of its descendants — and return how many nodes it has. In a BST every value in a node’s left subtree is strictly smaller than it and every value in its right subtree strictly larger.',
    inputFormat: 'The tree written level by level (null or # for a missing child). Values may repeat.',
    outputFormat: 'One number: the node count of the largest BST subtree, e.g. 5.',
    intuition: 'Whether a subtree is a BST depends only on its children: both must be BSTs, the left one’s largest value must be below the node, and the right one’s smallest value above it. So pass (is it a BST, min, max, size) up from the leaves.',
    bruteForce: 'For every node, run a full range check on its subtree and, if it passes, count its nodes. O(n²) time for a chain.',
    optimal: 'One post-order pass: each call returns whether its subtree is a BST plus its min, max and size, computed from the two children in O(1); update the best size whenever a BST is found. O(n) time, O(h) space.',
    edgeCases: ['The whole tree is a BST: the answer is n.', 'Repeated values: a node equal to its child breaks the BST rule.', 'A single node: the answer is 1.', 'Only leaves qualify: the answer is 1.'],
    mistakes: ['Checking a node only against its children, which misses a deep value that breaks the rule.', 'Counting a partial subtree (a node with only some descendants) as a BST.', 'Letting a failed subtree report a valid min and max, so an ancestor passes by mistake.'],
    hints: ['What do you need to know about the two subtrees to decide whether a node’s subtree is a BST?', 'Which traversal order gives you the children’s answers before the parent’s?', 'What should an empty subtree report so that leaves pass without a special case?'],
    interview: 'Explain the O(n²) check-every-node approach, then the post-order summary (ok, min, max, size). Interviewers like the sentinel trick for null children and want to hear why one pass is enough.',
  },
  examples: [
    { name: 'BST on one side', raw: { tree: '50, 30, 60, 5, 20, 45, 70, null, null, null, null, null, null, 65, 80' }, why: '20 sits on the right of 30 but is smaller, so the left side fails; the right side under 60 is a BST of 5 nodes.' },
    { name: 'Whole tree is a BST', raw: { tree: '12, 6, 19, 2, 9' }, why: 'Every node respects the rule, so the answer is all 5 nodes.' },
    { name: 'Repeated values', raw: { tree: '7, 7, 7' }, why: 'Equal values break the strict rule, so only the single leaves count: 1.' },
    { name: 'Negatives, broken right side', raw: { tree: '-3, -9, 8, -12, -1, 4, 2' }, why: '2 is the right child of 8 but smaller, so the best is the left subtree -9, -12, -1: 3 nodes.' },
    { name: 'Single node', raw: { tree: '-4' }, why: 'The smallest tree: one node is always a BST.' },
  ],
};
