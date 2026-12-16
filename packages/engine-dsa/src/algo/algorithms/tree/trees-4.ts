import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed } from '../../types.js';
import { err, intValue } from '../../inputs.js';
import {
  BUILD,
  BUILD_BRACE,
  N,
  TREE_HINT,
  type Level,
  type TreeIn,
  type TreeNode,
  buildNotes,
  credit,
  fmtList,
  fnNote,
  parseTree,
  randInt,
  randomTree,
  rootOf,
  solveFn,
  traceBuild,
  treeText,
  worldOf,
} from './kit.js';

/**
 * The Odyssey Sheet's binary-tree problems at positions 330–335: root-to-leaf paths, lowest
 * common ancestor, maximum width, nodes at distance k, time to burn the tree, and counting the
 * nodes of a complete tree. Every listing builds its tree with the kit's BUILD lines 2–9.
 */

const S = String;

// ───────────────────────────── shared helpers ─────────────────────────────

const treeField = { name: 'tree', label: 'Tree, level by level', hint: TREE_HINT };

/** The call stack (or a path stack) as the waiting row: top first. */
const topFirst = (ids: ReadonlyArray<number>) => [...ids].reverse();

/** A list of lists printed: `[[8, 3], [8, -6]]`. */
const fmtLists = (o: ReadonlyArray<ReadonlyArray<number>>): string => `[${o.map((p) => fmtList(p)).join(', ')}]`;

/** The level array of a tree typed as text (for generators). */
function levelOf(text: string): Level {
  const p = parseTree({ tree: text });
  return p.ok ? p.input : [];
}

/** A tree whose values are all different: `min`..`max` nodes. */
function parseUniqueTree(raw: Readonly<Record<string, string>>, min: number): Parsed<Level> {
  const tree = parseTree(raw, { min });
  if (!tree.ok) return tree;
  const vals = tree.input.filter((v): v is number => v !== null);
  const dup = vals.find((v, i) => vals.indexOf(v) !== i);
  if (dup !== undefined) return err('tree', `${S(dup)} appears more than once; every value in this tree must be different.`);
  return tree;
}

/** A value field that must name a node of the tree. */
function nodeValue(raw: Readonly<Record<string, string>>, field: string, tree: Level): Parsed<number> {
  const v = intValue(raw[field], field, -99, 99);
  if (!v.ok) return v;
  if (!tree.includes(v.input)) return err(field, `No node holds ${S(v.input)}; pick a value that is in the tree.`);
  return v;
}

/** A random tree with all values different, as text, and its level array. */
function uniqueTree(rand: () => number, min: number, max: number): { text: string; tree: Level } {
  const shape = levelOf(randomTree(rand, min, max));
  const pool = Array.from({ length: 199 }, (_, i) => i - 99);
  const hi = rand() < 0.5 ? 20 : 99;
  const small = pool.filter((v) => Math.abs(v) <= hi && (rand() < 0.5 || v >= 0));
  const from = small.length >= shape.length ? small : pool;
  const tree = shape.map((v) => {
    if (v === null) return null;
    const at = randInt(rand, 0, from.length - 1);
    const [picked] = from.splice(at, 1);
    return picked ?? 0;
  });
  return { text: treeText(tree), tree };
}

/** A random value of a node in the tree. */
function pickValue(rand: () => number, tree: Level): number {
  const vals = tree.filter((v): v is number => v !== null);
  return vals[randInt(rand, 0, vals.length - 1)] ?? 0;
}

/** Oracle helper: the distance (in edges) from the node holding `value` to every node, by id. */
function distancesFrom(tree: Level, value: number): Map<number, number> {
  const w = worldOf(tree);
  const adj = new Map<number, number[]>(w.nodes.map((n) => [n.id, []]));
  for (const n of w.nodes) {
    for (const c of [n.left, n.right]) {
      if (c === null) continue;
      adj.get(n.id)?.push(c);
      adj.get(c)?.push(n.id);
    }
  }
  const startId = w.nodes.find((n) => n.value === value)?.id ?? 0;
  const dist = new Map<number, number>([[startId, 0]]);
  const todo = [startId];
  for (let i = 0; i < todo.length; i++) {
    const at = todo[i] ?? 0;
    for (const nx of adj.get(at) ?? []) {
      if (dist.has(nx)) continue;
      dist.set(nx, (dist.get(at) ?? 0) + 1);
      todo.push(nx);
    }
  }
  return dist;
}

// ───────────────────────────── 330 Root-to-leaf paths ─────────────────────────────

type Paths = number[][];

/** Independent check: the paths of each subtree, with the node put in front. */
function pathsOracle(node: TreeNode | null): Paths {
  if (node === null) return [];
  if (node.left === null && node.right === null) return [[node.val]];
  return [...pathsOracle(node.left), ...pathsOracle(node.right)].map((p) => [node.val, ...p]);
}

const pathsBrute: Approach<TreeIn, Paths> = {
  key: 'brute',
  name: 'Find each leaf, then search for it again',
  idea: 'First collect the leaves from left to right. Then, for every leaf separately, search the whole tree from the root and return the chain of values that leads to it. Each search may visit every node, so the work is about leaves × nodes.',
  listing: solveFn(
    'tree',
    BUILD,
    `  const leaves = [];
  function collect(node) {
    if (node === null) return;
    if (node.left === null && node.right === null) leaves.push(node);
    collect(node.left);
    collect(node.right);
  }
  function find(node, leaf) {
    if (node === null) return null;
    if (node === leaf) return [node.val];
    const below = find(node.left, leaf) ?? find(node.right, leaf);
    return below === null ? null : [node.val, ...below];
  }
  collect(root);
  return leaves.map((leaf) => find(root, leaf));`,
  ),
  syntaxLines: [BUILD_BRACE, 16, 22, 25],
  notes: [
    fnNote('lists every path from the root down to a leaf, left to right'),
    ...buildNotes(2),
    N(10, 'Starts the list of leaves, empty.', 'The answer has one path per leaf, so the leaves are gathered first.', 'Leaf node objects are pushed in the order the walk meets them.', 'Keeping the node objects, not their values, lets find compare by identity.', 'Splitting a problem into "which targets" and "how to reach each one".'),
    N(11, 'Defines collect, which gathers the leaves of one subtree.', 'A leaf is a node with no children; every one of them ends exactly one path.', 'collect looks at the node, then its left subtree, then its right subtree.', 'Visiting left before right puts the leaves in left-to-right order, the order of the answer.', 'Any preorder walk that gathers nodes of one kind.'),
    N(12, 'Stops at an empty subtree.', 'A null child has no leaves to collect; this is the base case.', 'Returning at once ends this branch of the recursion.', 'Testing for null at the top keeps the caller from checking each child.', 'The base case of every recursive tree walk.'),
    N(13, 'Saves the node if it has no children.', 'Only leaves end a root-to-leaf path.', 'Both child pointers are null exactly for a leaf.', 'Checking both sides matters: a node with one child is not a leaf.', 'Recognising leaves in any binary tree.'),
    N(14, 'Collects the leaves of the left subtree.', 'Left-side leaves come first in the answer.', 'The call returns once the whole left subtree has been searched.', 'Recursion keeps the way back up on the call stack.', 'Walking into the left subtree.'),
    N(15, 'Collects the leaves of the right subtree.', 'Right-side leaves come after all left-side ones.', 'The same call as for the left side, on the other child.', 'Two calls in this order give the leaves left to right.', 'Walking into the right subtree.'),
    N(17, 'Defines find, which returns the path from node down to one given leaf, or null.', 'A node does not know its parent, so the only way to get the path is to search downwards from the root.', 'find either returns a list of values starting at node or null when the leaf is not below it.', 'Searching again for each leaf is simple but repeats work; the optimal walk avoids that.', 'Finding the route to one node in a tree without parent pointers.'),
    N(18, 'An empty subtree cannot contain the leaf.', 'This is the base case that ends a failed branch of the search.', 'null means "not found down here".', 'null is easy to test with ?? and with === null on the next lines.', 'The "not found" base case of a recursive search.'),
    N(19, 'Reached the leaf itself: the path is just its value.', 'The leaf is the last value of its path, so the list starts here and grows on the way back up.', 'Nodes are compared as objects, so equal values elsewhere in the tree cannot be mistaken for it.', 'Comparing identities instead of values keeps the search right even when values repeat.', 'The "found" base case of a path search.'),
    N(20, 'Searches the left subtree, and the right one only if the left failed.', 'The leaf lies in at most one of the two subtrees.', '?? calls the right search only when the left search returned null.', 'Skipping the right side after a hit saves half a search on average.', 'Trying the alternatives of a search in order.'),
    N(21, 'Puts this node in front of the path found below, or passes null up.', 'Every ancestor of the leaf belongs to its path, nearest the root first.', 'The spread copies the list below behind this node’s value.', 'Building the list on the way back up needs no extra stack, at the cost of copying.', 'Returning a path out of a recursive search.'),
    N(23, 'Gathers all leaves, left to right.', 'The searches below need the list of leaves first.', 'collect fills the leaves array.', 'One separate pass keeps the two jobs easy to read apart.', 'A first pass that finds what to work on.'),
    N(24, 'Searches from the root once per leaf and returns the paths.', 'Each leaf gives exactly one path, and the leaves are already in answer order.', 'map runs find(root, leaf) for every leaf, a whole new search each time.', 'This repeated search is the slow part: up to every node per leaf.', 'Answering many queries with one search each.'),
  ],
  complexity: { time: 'O(n × L)', space: 'O(h)', reason: 'Collecting leaves is O(n), but then each of the L leaves starts a fresh search that may visit all n nodes, plus copying a path of length up to h. The recursion goes as deep as the height h.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const leaves: number[] = [];
    const out: Paths = [];
    const frames: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: leaves, waiting: topFirst(frames), output: out });
    t.emit('init', 10, 'leaves starts empty; leaf nodes will be added left to right.', pic(null), [['leaves', []]]);
    t.emit('define', 11, 'collect(node) is defined: it gathers the leaves of one subtree.', pic(null));
    t.emit('define', 17, 'find(node, leaf) is defined: it returns the values from node down to leaf, or null.', pic(null));
    const collect = (id: number | null) => {
      if (id === null) {
        t.emit('base', 12, 'collect(null): an empty subtree has no leaves; return.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('enter', 12, `collect(${w.label(id)}): a real node, look at it.`, pic(id));
      const leaf = w.left(id) === null && w.right(id) === null;
      if (leaf) leaves.push(id);
      t.emit('leaf', 13, leaf ? `${w.label(id)} has no children: it is a leaf, save it.` : `${w.label(id)} has a child, so it is not a leaf.`, pic(id), [['leaves', leaves.map((l) => w.val(l))]]);
      t.emit('left', 14, `Collect the leaves under ${w.label(id)}'s left child, ${w.label(w.left(id))}.`, pic(id));
      collect(w.left(id));
      t.emit('right', 15, `Collect the leaves under ${w.label(id)}'s right child, ${w.label(w.right(id))}.`, pic(id));
      collect(w.right(id));
      frames.pop();
    };
    t.emit('call', 23, 'Gather the leaves first, starting at the root. The waiting row shows the call stack, innermost first.', pic(w.root));
    collect(w.root);
    const find = (id: number | null, leaf: number): number[] | null => {
      if (id === null) {
        t.emit('miss', 18, `find reached null: ${w.label(leaf)} is not down this way.`, pic(frames[frames.length - 1] ?? null));
        return null;
      }
      frames.push(id);
      t.emit('enter', 18, `find(${w.label(id)}, leaf ${S(w.val(leaf))}): a real node, keep looking.`, pic(id));
      if (id === leaf) {
        t.emit('hit', 19, `Found the leaf ${S(w.val(leaf))}: the path from here is [${S(w.val(id))}].`, pic(id));
        frames.pop();
        return [w.val(id)];
      }
      t.emit('hit', 19, `${w.label(id)} is not the leaf being searched for.`, pic(id));
      t.emit('left', 20, `Search the left subtree of ${w.label(id)} first.`, pic(id));
      let below = find(w.left(id), leaf);
      if (below === null) {
        t.emit('right', 20, `Not on the left of ${w.label(id)}; search its right subtree.`, pic(id));
        below = find(w.right(id), leaf);
      }
      const res = below === null ? null : [w.val(id), ...below];
      t.emit('up', 21, res === null ? `The leaf is not under ${w.label(id)}: return null.` : `Put ${S(w.val(id))} in front: return ${fmtList(res)}.`, pic(id));
      frames.pop();
      return res;
    };
    for (const leaf of leaves) {
      t.emit('search', 24, `Search from the root for leaf ${S(w.val(leaf))} (a fresh search).`, pic(w.root), [['leaf', w.val(leaf)]]);
      out.push(find(w.root, leaf) ?? []);
      t.emit('found', 24, `The path to ${S(w.val(leaf))} is ${fmtList(out[out.length - 1] ?? [])}.`, pic(null), [['paths', out.map((p) => [...p])]]);
    }
    return out;
  },
};

export const treeRootLeafPaths: AlgorithmDef<TreeIn, Paths> = {
  id: 'tree-root-leaf-paths',
  title: 'Root-to-leaf paths',
  source: credit(195, 'Print root to leaf path in BT', 330, 'print-root-to-leaf-path-in-bt'),
  family: 'tree',
  catalogueIds: ['t0195'],
  optimalName: 'One walk with a path stack',
  approaches: [pathsBrute],
  fields: [treeField],
  limits: '1–15 nodes, each from -99 to 99. (The original allows up to 3,000 nodes with values up to 1,000 in size.)',
  parse(raw) {
    const tree = parseTree(raw, { min: 1 });
    return tree.ok ? { ok: true as const, input: { tree: tree.input } } : tree;
  },
  generate: (rand) => ({ tree: randomTree(rand, 1, 15) }),
  listing: solveFn(
    'tree',
    BUILD,
    `  const paths = [];
  const path = [];
  function dfs(node) {
    if (node === null) return;
    path.push(node.val);
    if (node.left === null && node.right === null) paths.push([...path]);
    dfs(node.left);
    dfs(node.right);
    path.pop();
  }
  dfs(root);
  return paths;`,
  ),
  syntaxLines: [BUILD_BRACE, 19, 22],
  notes: [
    fnNote('lists every path from the root down to a leaf, left to right'),
    ...buildNotes(2),
    N(10, 'Starts the answer: a list of paths, empty.', 'Each leaf will add one finished path to it.', 'paths grows by one copied list per leaf.', 'Storing copies keeps later changes to path from altering saved answers.', 'Collecting many lists during one walk.'),
    N(11, 'path holds the values from the root to the node being visited.', 'At a leaf, this list is exactly the answer for that leaf.', 'A value is pushed on the way down and popped on the way back up.', 'One shared list (backtracking) avoids building a new list at every node.', 'Any search that needs the route to the current position.'),
    N(12, 'Defines dfs, which walks one subtree depth first.', 'Going deep first follows one root-to-leaf path at a time.', 'dfs sees paths and path from the enclosing function.', 'Recursion keeps the way back up for free; an explicit stack would also work.', 'Depth-first search over a tree.'),
    N(13, 'Stops at an empty subtree.', 'A null child adds nothing to any path; this is the base case.', 'Returning at once ends this branch.', 'One check at the top covers both children of every node.', 'The base case of every recursive tree walk.'),
    N(14, 'Adds this node’s value to the end of the current path.', 'Every node on the way down belongs to the paths below it.', 'push appends; the matching pop on line 18 removes it again.', 'Pushing before looking at the children keeps the path in root-to-node order.', 'Extending a path while descending.'),
    N(15, 'At a leaf, saves a copy of the current path.', 'A leaf ends exactly one root-to-leaf path, and path holds it right now.', '[...path] copies the list, because path keeps changing afterwards.', 'Saving path itself would leave every answer pointing at one list that ends up empty.', 'Recording a finished path in backtracking.'),
    N(16, 'Walks into the left subtree.', 'Left-side paths come first in the answer.', 'The call returns when every path through the left child has been saved.', 'Visiting left before right gives the paths in left-to-right order.', 'Exploring the first choice of a backtracking search.'),
    N(17, 'Walks into the right subtree.', 'The paths through the right child come next.', 'path still holds the route to this node, ready for the right side.', 'The same call as for the left side, on the other child.', 'Exploring the second choice of a backtracking search.'),
    N(18, 'Removes this node’s value on the way back up.', 'Once both subtrees are done, this node is no longer on the current path.', 'pop removes the last value, which is this node’s, pushed on line 14.', 'Undoing the push is what lets one shared list serve every path (backtracking).', 'The undo step of any backtracking search.'),
    N(20, 'Starts the walk at the root.', 'Every path starts at the root.', 'The tree has at least one node, so the walk saves at least one path.', 'No special case is needed for a single node: it is a leaf itself.', 'Kicking off a recursive helper.'),
    N(21, 'Returns the paths, left to right.', 'Every leaf has been reached once, so every path has been saved.', 'A single node gives one path holding just its value.', 'Returning the collected list directly.', 'The end of a backtracking search.'),
  ],
  complexity: { time: 'O(n + L × h)', space: 'O(h)', reason: 'Each node is entered once. Copying the path at each of the L leaves costs up to the height h. Apart from the answer, the path list and the call stack each hold at most h entries.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const paths: Paths = [];
    const path: number[] = [];
    const leaves: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: leaves, waiting: topFirst(path), output: paths });
    const pv = () => path.map((id) => w.val(id));
    t.emit('init', 10, 'paths starts empty; each leaf will add one path.', pic(null), [['paths', []]]);
    t.emit('init', 11, 'path starts empty. The waiting row shows it, deepest node first.', pic(null), [['path', []]]);
    t.emit('define', 12, 'dfs(node) is defined: it walks one subtree, keeping path up to date.', pic(null));
    t.emit('call', 20, `Start the walk at the root, ${w.label(w.root)}.`, pic(w.root));
    const dfs = (id: number | null) => {
      if (id === null) {
        t.emit('base', 13, 'dfs(null): no node here, so nothing to add; return.', pic(path[path.length - 1] ?? null));
        return;
      }
      t.emit('enter', 13, `dfs(${w.label(id)}): a real node.`, pic(id));
      path.push(id);
      t.emit('push', 14, `Add ${S(w.val(id))} to the path: ${fmtList(pv())}.`, pic(id), [['path', pv()]]);
      const leaf = w.left(id) === null && w.right(id) === null;
      if (leaf) {
        paths.push(pv());
        leaves.push(id);
      }
      t.emit('leaf', 15, leaf ? `${w.label(id)} is a leaf: save a copy, ${fmtList(pv())}.` : `${w.label(id)} has a child, so no path ends here.`, pic(id), [['paths', paths.map((p) => [...p])]]);
      t.emit('left', 16, `Go left from ${w.label(id)} to ${w.label(w.left(id))}.`, pic(id));
      dfs(w.left(id));
      t.emit('right', 17, `Go right from ${w.label(id)} to ${w.label(w.right(id))}.`, pic(id));
      dfs(w.right(id));
      path.pop();
      t.emit('pop', 18, `Both sides of ${w.label(id)} are done: remove ${S(w.val(id))}, path is ${fmtList(pv())}.`, pic(id), [['path', pv()]]);
    };
    dfs(w.root);
    t.emit('return', 21, `Return ${fmtLists(paths)}: ${S(paths.length)} path(s), one per leaf.`, pic(null), [['answer', paths.map((p) => [...p])]]);
    return paths;
  },
  oracle: ({ tree }) => pathsOracle(rootOf(tree)),
  format: fmtLists,
  teaching: {
    statement: 'Given a binary tree with at least one node, list every path that starts at the root and ends at a leaf (a node with no children). Write each path as its values from top to bottom, and give the paths from the leftmost leaf to the rightmost.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 8, 3, -6, null, 5. At least one node.',
    outputFormat: 'A list of paths, each a list of values from the root to a leaf, leftmost leaf first, e.g. [[8, 3, 5], [8, -6]].',
    intuition: 'Walk down the tree carrying the route you took. Whenever you stand on a leaf, the route in your hand is one answer. On the way back up, drop the last step so the route fits the next branch.',
    bruteForce: 'Collect the leaves first, then for each leaf search the whole tree again from the root to rebuild its path. Correct, but every leaf costs a new search: O(n × L).',
    optimal: 'One depth-first walk with a shared path list: push on the way down, save a copy at each leaf, pop on the way back. Every node is entered once: O(n + L × h) including the copies.',
    edgeCases: ['A single node is its own leaf: the answer is one path holding that value.', 'A chain (every node with one child) has exactly one path, through every node.', 'A node with only one child is not a leaf; no path may stop there.'],
    mistakes: ['Saving path itself instead of a copy, so every saved path ends up as the same emptied list.', 'Forgetting the pop on the way back up, so values from finished branches leak into later paths.', 'Treating a node with one missing child as a leaf, which adds paths that stop too early.'],
    hints: ['At a leaf, what do you need to know to write down its path?', 'How do you keep the route correct when you come back up and go into the other child?', 'Why must the saved path be a copy?'],
    interview: 'Say "backtracking": the path is extended before the recursive calls and undone after them. Variants ask for the paths as strings ("8->3->5"), for paths with a given sum, or for only the count of paths.',
  },
  examples: [
    { name: 'Three leaves at two depths', raw: { tree: '8, 3, -6, null, 5, 2, 9, 1' }, why: 'Node 3 has only a right child, so it is not a leaf; the paths have different lengths.' },
    { name: 'Single node', raw: { tree: '-4' }, why: 'The smallest tree: the root is also the only leaf.' },
    { name: 'Right chain with a repeat', raw: { tree: '2, null, 7, null, 7' }, why: 'One path through every node; the repeated 7 shows paths are built from nodes, not values.' },
    { name: 'Full tree', raw: { tree: '11, 4, 16, 0, 6, 13, 20' }, why: 'Four leaves on the same level: the paths come out left to right.' },
  ],
};

// ───────────────────────────── 331 Lowest common ancestor ─────────────────────────────

export interface LcaIn {
  readonly tree: Level;
  readonly p: number;
  readonly q: number;
}

/** Independent check: climb from q through parent slots until meeting an ancestor of p. */
function lcaOracle({ tree, p, q }: LcaIn): number {
  const w = worldOf(tree);
  const parent = new Map<number, number>();
  for (const n of w.nodes) for (const c of [n.left, n.right]) if (c !== null) parent.set(c, n.id);
  const idOf = (v: number) => w.nodes.find((n) => n.value === v)?.id ?? 0;
  const above = new Set<number>();
  for (let at: number | undefined = idOf(p); at !== undefined; at = parent.get(at)) above.add(at);
  let at: number | undefined = idOf(q);
  while (at !== undefined && !above.has(at)) at = parent.get(at);
  return w.val(at ?? 0);
}

const lcaBrute: Approach<LcaIn, number> = {
  key: 'brute',
  name: 'Compare the two root-to-node paths',
  idea: 'Find the path from the root to p and the path from the root to q, each with its own search. The paths agree from the root down to the answer and then split, so the last value they share is the lowest common ancestor. Two searches and two stored paths.',
  listing: solveFn(
    'tree, p, q',
    BUILD,
    `  function pathTo(node, target, path) {
    if (node === null) return false;
    path.push(node.val);
    if (node.val === target) return true;
    if (pathTo(node.left, target, path) || pathTo(node.right, target, path)) return true;
    path.pop();
    return false;
  }
  const a = [];
  const b = [];
  pathTo(root, p, a);
  pathTo(root, q, b);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return a[i - 1];`,
  ),
  syntaxLines: [BUILD_BRACE, 17, 25],
  notes: [
    fnNote('returns the value of the lowest node that has both p and q in its subtree', 'tree, p and q'),
    ...buildNotes(2),
    N(10, 'Defines pathTo, which fills path with the values from node down to target.', 'Without parent pointers, the route to a node can only be found by searching down from the root.', 'It returns true when target is in this subtree, leaving the route in path; false leaves path as it was.', 'Recording the route while searching (backtracking) avoids a second pass to rebuild it.', 'Finding the route to one node in a tree.'),
    N(11, 'An empty subtree does not contain the target.', 'This base case ends a branch of the search that found nothing.', 'false tells the caller to try elsewhere.', 'Returning a boolean keeps the path itself in the shared list.', 'The "not here" case of a recursive search.'),
    N(12, 'Puts this node on the route for now.', 'If the target is in this subtree, this node is part of its path.', 'push appends the value; line 15 removes it again if the search fails.', 'Values work as names here because every value in the tree is different.', 'Extending a path while descending.'),
    N(13, 'Stops with success when this node is the target.', 'The route from the root to here is now complete in path.', 'true travels back up through every caller unchanged.', 'Checking before going deeper means the target’s own children are never searched.', 'The "found" case of a path search.'),
    N(14, 'Searches the left subtree, then the right one only if needed.', 'The target lies in at most one of them; once found, the route is complete.', '|| skips the right search when the left one already returned true.', 'Short-circuiting saves the rest of the search after a hit.', 'Trying the alternatives of a search in order.'),
    N(15, 'Takes this node off the route.', 'Neither subtree held the target, so this node is not on its path.', 'pop removes this node’s value, pushed on line 12.', 'Undoing the push keeps path holding only the route to the current node.', 'The undo step of a backtracking search.'),
    N(16, 'Reports that the target is not under this node.', 'The caller then tries its other child.', 'false, with path back as the caller left it.', 'A boolean is all the caller needs; the route lives in path.', 'Failing one branch of a search.'),
    N(18, 'a will hold the route from the root to p.', 'Each of the two nodes needs its own route.', 'An empty list filled by pathTo.', 'Two separate lists make the comparison on line 23 simple.', 'Storing a search result for later comparison.'),
    N(19, 'b will hold the route from the root to q.', 'The answer is where the two routes part.', 'An empty list filled by pathTo.', 'The same shape as a, so both can be read side by side.', 'Storing a second search result.'),
    N(20, 'Fills a with the route to p.', 'p is in the tree, so this search always succeeds.', 'A full search from the root, up to every node.', 'Searching for p and q separately is what makes this the slower approach.', 'Answering a query with one search.'),
    N(21, 'Fills b with the route to q.', 'q is in the tree as well, so this search succeeds too.', 'A second full search from the root.', 'The repeated work is small in time but needs two stored paths.', 'Answering a second query with another search.'),
    N(22, 'i will count how many values the two routes share from the root.', 'Both routes start at the root, so they share at least one value.', 'i moves forward while the routes agree.', 'A plain index is enough to walk two lists side by side.', 'Finding the longest common prefix of two lists.'),
    N(23, 'Advances while both routes still have the same value at position i.', 'Below the lowest common ancestor the routes go to different children and never meet again.', 'The loop stops at the first difference or when one route runs out.', 'Checking both lengths first keeps the comparison from reading past an end.', 'Common-prefix scans over paths, strings or lists.'),
    N(24, 'Returns the last shared value: the lowest common ancestor.', 'Position i - 1 is the deepest node that is on both routes.', 'i is at least 1, because both routes begin with the root.', 'Returning the value works because values are unique.', 'Reading the answer off a common prefix.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the two searches visits every node at most once, and the comparison is as long as the shorter route. The two stored routes and the call stack each hold up to the height h, which is n for a chain.' },
  run({ tree, p, q }, t) {
    const w = traceBuild(t, tree);
    const frames: number[] = [];
    let path: number[] = [];
    const found: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: found, waiting: topFirst(frames), output: [path.map((id) => w.val(id))] });
    t.emit('define', 10, 'pathTo(node, target, path) is defined: it records the route from node down to target.', pic(null));
    const pathTo = (id: number | null, target: number): boolean => {
      if (id === null) {
        t.emit('miss', 11, `Reached null: ${S(target)} is not down this way.`, pic(frames[frames.length - 1] ?? null));
        return false;
      }
      t.emit('enter', 11, `pathTo(${w.label(id)}): a real node, look here.`, pic(id));
      frames.push(id);
      path.push(id);
      t.emit('push', 12, `Put ${S(w.val(id))} on the route: ${fmtList(path.map((x) => w.val(x)))}.`, pic(id));
      if (w.val(id) === target) {
        t.emit('hit', 13, `${w.label(id)} is the target ${S(target)}: the route is complete.`, pic(id));
        frames.pop();
        return true;
      }
      t.emit('hit', 13, `${w.label(id)} is not ${S(target)}; search below it.`, pic(id));
      t.emit('left', 14, `Search the left subtree of ${w.label(id)}.`, pic(id));
      let ok = pathTo(w.left(id), target);
      if (!ok) {
        t.emit('right', 14, `Not on the left of ${w.label(id)}; search its right subtree.`, pic(id));
        ok = pathTo(w.right(id), target);
      }
      if (ok) {
        t.emit('up', 14, `${S(target)} was found below ${w.label(id)}: return true.`, pic(id));
        frames.pop();
        return true;
      }
      path.pop();
      t.emit('pop', 15, `${S(target)} is not under ${w.label(id)}: take ${S(w.val(id))} off the route.`, pic(id));
      t.emit('fail', 16, `Return false from ${w.label(id)}.`, pic(id));
      frames.pop();
      return false;
    };
    t.emit('init', 18, 'a starts empty: it will hold the route to p.', pic(null), [['a', []]]);
    t.emit('init', 19, 'b starts empty: it will hold the route to q.', pic(null), [['b', []]]);
    t.emit('call', 20, `Search from the root for p = ${S(p)}. The output row shows the route so far.`, pic(w.root));
    pathTo(w.root, p);
    const a = path.map((id) => w.val(id));
    found.push(...path);
    path = [];
    t.emit('call', 21, `The route to p is ${fmtList(a)}. Now search from the root for q = ${S(q)}.`, pic(w.root), [['a', a]]);
    pathTo(w.root, q);
    const b = path.map((id) => w.val(id));
    const both = (current: number | null) => w.viz({ current, visited: found, waiting: [], output: [a, b] });
    let i = 0;
    t.emit('init', 22, `Route to q is ${fmtList(b)}. i = 0: compare the two routes from the root.`, both(null), [['b', b], ['i', i]]);
    for (;;) {
      const go = i < a.length && i < b.length && a[i] === b[i];
      t.emit('compare', 23, go ? `Both routes have ${S(a[i])} at position ${S(i)}: shared, move on.` : i >= a.length || i >= b.length ? `One route ends at position ${S(i)}: stop.` : `Position ${S(i)}: ${S(a[i])} vs ${S(b[i])}, the routes split here.`, both(null), [['i', i]]);
      if (!go) break;
      i++;
    }
    const ans = a[i - 1] ?? 0;
    t.emit('return', 24, `The last shared value is a[${S(i - 1)}] = ${S(ans)}: that node is the lowest common ancestor.`, both(null), [['answer', ans]]);
    return ans;
  },
};

export const treeLca: AlgorithmDef<LcaIn, number> = {
  id: 'tree-lca',
  title: 'Lowest common ancestor',
  source: credit(88, 'Lowest Common Ancestor in BT', 331, 'lca-in-bt'),
  family: 'tree',
  catalogueIds: ['t0088'],
  optimalName: 'One recursion that reports what it found',
  approaches: [lcaBrute],
  fields: [
    treeField,
    { name: 'p', label: 'p (a value in the tree)', hint: 'One node’s value, e.g. 7.' },
    { name: 'q', label: 'q (a value in the tree)', hint: 'Another node’s value, e.g. 3. It may equal p.' },
  ],
  limits: '2–15 nodes, all values different, each from -99 to 99; p and q must be values in the tree (they may be the same node). (The original allows up to 100,000 nodes with values up to 1,000,000 in size.)',
  parse(raw) {
    const tree = parseUniqueTree(raw, 2);
    if (!tree.ok) return tree;
    const p = nodeValue(raw, 'p', tree.input);
    if (!p.ok) return p;
    const q = nodeValue(raw, 'q', tree.input);
    if (!q.ok) return q;
    return { ok: true as const, input: { tree: tree.input, p: p.input, q: q.input } };
  },
  generate(rand) {
    const { text, tree } = uniqueTree(rand, 2, 15);
    return { tree: text, p: S(pickValue(rand, tree)), q: S(pickValue(rand, tree)) };
  },
  listing: solveFn(
    'tree, p, q',
    BUILD,
    `  function lca(node) {
    if (node === null || node.val === p || node.val === q) return node;
    const left = lca(node.left);
    const right = lca(node.right);
    if (left !== null && right !== null) return node;
    return left !== null ? left : right;
  }
  return lca(root).val;`,
  ),
  syntaxLines: [BUILD_BRACE, 16, 18],
  notes: [
    fnNote('returns the value of the lowest node that has both p and q in its subtree', 'tree, p and q'),
    ...buildNotes(2),
    N(10, 'Defines lca, which reports what it found in one subtree.', 'Each call answers: p or q found here (that node), the meeting point of both (that node), or nothing (null).', 'The result travels up; the first node that receives a hit from both sides is the answer.', 'One recursion replaces the two searches and two stored paths of the brute force.', 'Bottom-up tree recursion that combines answers from both children.'),
    N(11, 'Returns at once for an empty subtree or for p or q itself.', 'null means nothing here; a node equal to p or q is reported upwards as a hit.', 'If p is an ancestor of q, returning at p is already right: p is their lowest common ancestor.', 'Not searching below a hit is safe, because that node is the answer if the other value lies under it.', 'Base cases of searches that stop at the first match.'),
    N(12, 'Asks the left subtree what it found.', 'p, q or their meeting point may lie on the left.', 'left is null or a node.', 'Both children must be asked; one may hold p and the other q.', 'Gathering a result from the first child.'),
    N(13, 'Asks the right subtree what it found.', 'The other value may lie on the right.', 'right is null or a node.', 'Asking both sides before deciding is a postorder pattern.', 'Gathering a result from the second child.'),
    N(14, 'Both sides found something: this node is where p and q meet.', 'p is under one child and q under the other, so no lower node holds both.', 'This node is passed up unchanged by every ancestor from here on.', 'Ancestors receive it from only one side, so none of them overwrites it.', 'Detecting the split point of two searches.'),
    N(15, 'Passes up whichever side found something, or null.', 'One hit (or an already found answer) must reach the ancestors; nothing found stays null.', 'The conditional picks the non-null side; if both are null it returns right, which is null.', 'Returning the node itself, not a flag, carries the final answer up with no extra variable.', 'Forwarding a result through ancestors.'),
    N(17, 'Runs lca on the whole tree and returns the answer’s value.', 'p and q are both in the tree, so the result is never null.', '.val turns the answer node into its value.', 'Returning the value matches the output format; the node itself is what the recursion carries.', 'Calling a bottom-up helper on the root.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited at most once and does constant work. Only the call stack is used, one frame per level of the current path: the height h, which is n for a chain.' },
  run({ tree, p, q }, t) {
    const w = traceBuild(t, tree);
    const frames: number[] = [];
    const done: number[] = [];
    const pic = (current: number | null, hit: number | null = null) => w.viz({ current, visited: done, waiting: topFirst(frames), output: hit === null ? [] : [[w.val(hit)]] });
    t.emit('define', 10, `lca(node) is defined: it reports p = ${S(p)}, q = ${S(q)}, their meeting point, or null.`, pic(null));
    const lca = (id: number | null): number | null => {
      if (id === null) {
        t.emit('base', 11, 'lca(null): an empty subtree has neither value; return null.', pic(frames[frames.length - 1] ?? null));
        return null;
      }
      if (w.val(id) === p || w.val(id) === q) {
        done.push(id);
        t.emit('hit', 11, `${w.label(id)} is ${w.val(id) === p ? 'p' : 'q'}: return it without looking below.`, pic(id, id));
        return id;
      }
      frames.push(id);
      t.emit('enter', 11, `${w.label(id)} is neither p nor q: ask both subtrees. The waiting row is the call stack.`, pic(id));
      t.emit('left', 12, `Ask the left subtree of ${w.label(id)}.`, pic(id));
      const left = lca(w.left(id));
      t.emit('right', 13, `Left of ${w.label(id)} reported ${w.label(left)}. Now ask the right subtree.`, pic(id, left), [['left', left === null ? null : w.val(left)]]);
      const right = lca(w.right(id));
      done.push(id);
      const meet = left !== null && right !== null;
      t.emit('both', 14, meet ? `Left gave ${w.label(left)}, right gave ${w.label(right)}: p and q split here, so ${w.label(id)} is the answer.` : `Left gave ${w.label(left)}, right gave ${w.label(right)}: not both sides.`, pic(id, meet ? id : null), [['right', right === null ? null : w.val(right)]]);
      frames.pop();
      if (meet) return id;
      const up = left !== null ? left : right;
      t.emit('pass', 15, `Pass ${w.label(up)} up from ${w.label(id)}.`, pic(id, up));
      return up;
    };
    t.emit('call', 17, `Call lca on the root, ${w.label(w.root)}.`, pic(w.root));
    const ans = lca(w.root);
    t.emit('return', 17, `lca(root) is ${w.label(ans)}: return ${S(w.val(ans))}.`, pic(ans, ans), [['answer', w.val(ans)]]);
    return w.val(ans);
  },
  oracle: lcaOracle,
  format: S,
  teaching: {
    statement: 'Given a binary tree whose values are all different and two values p and q that are both in it, return the value of their lowest common ancestor: the deepest node that has both p and q in its subtree. A node counts as being in its own subtree.',
    inputFormat: 'The tree level by level (null or # for a missing child), then p and q, two values that appear in the tree. They may be the same.',
    outputFormat: 'One number: the value of the lowest common ancestor.',
    intuition: 'Ask every subtree one question: "did you see p or q?" A node whose left side says yes and whose right side says yes is where the two routes from the root split. If p itself sits above q, the search stops at p, and p is the answer.',
    bruteForce: 'Record the route from the root to p and the route to q, then walk both from the start while they agree. The last shared value is the answer. O(n) time but two searches and O(n) extra space for the routes.',
    optimal: 'One postorder recursion: return the node if it is null, p or q; otherwise combine the answers of the two children. Both non-null means this node is the answer; otherwise pass the non-null one up. O(n) time, O(h) stack.',
    edgeCases: ['p is an ancestor of q (or the other way round): the answer is p itself.', 'p and q are the same value: the answer is that node.', 'p and q on opposite sides of the root: the answer is the root.'],
    mistakes: ['Continuing below a node equal to p and missing that p is itself the answer.', 'Returning true/false instead of the node, which loses which node is the answer.', 'Comparing routes by value in a tree where values repeat (here they are unique, which makes it safe).'],
    hints: ['What can a subtree tell its parent about p and q in one return value?', 'If the left subtree found p and the right subtree found q, where must the answer be?', 'What happens if you stop searching as soon as you reach p?'],
    interview: 'Start with the two-path idea to show you understand the definition, then give the single recursion. Mention the BST version (walk down by comparing values) and the version with parent pointers (climb from both like two linked lists).',
  },
  examples: [
    { name: 'Split below the root', raw: { tree: '14, 6, 21, 3, 9, null, 25, null, null, 7, 11', p: '7', q: '3' }, why: '7 and 3 are on different sides of 6, so 6 is where they meet.' },
    { name: 'Opposite sides of the root', raw: { tree: '14, 6, 21, 3, 9, null, 25, null, null, 7, 11', p: '11', q: '25' }, why: 'One value on each side of the root: the answer is the root.' },
    { name: 'One is the ancestor', raw: { tree: '14, 6, 21, 3, 9, null, 25, null, null, 7, 11', p: '9', q: '11' }, why: '11 sits under 9, so 9 itself is the lowest common ancestor.' },
    { name: 'Two nodes, negative root', raw: { tree: '-5, 8', p: '8', q: '-5' }, why: 'The smallest allowed tree; the root is one of the two values.' },
  ],
};

// ───────────────────────────── 332 Maximum width ─────────────────────────────

/** Independent check: each node's position within its level, as if the tree were complete. */
function widthOracle(tree: Level): number {
  const lo = new Map<number, number>();
  const hi = new Map<number, number>();
  const walk = (node: TreeNode | null, depth: number, pos: number) => {
    if (node === null) return;
    lo.set(depth, Math.min(lo.get(depth) ?? pos, pos));
    hi.set(depth, Math.max(hi.get(depth) ?? pos, pos));
    walk(node.left, depth + 1, pos * 2);
    walk(node.right, depth + 1, pos * 2 + 1);
  };
  walk(rootOf(tree), 0, 0);
  let best = 0;
  for (const [d, a] of lo) best = Math.max(best, (hi.get(d) ?? a) - a + 1);
  return best;
}

const widthBrute: Approach<TreeIn, number> = {
  key: 'brute',
  name: 'Pad every level with nulls',
  idea: 'Lay each level out in full, as if the tree were complete: every slot, null or not, gets two slots below it. Then each level’s width is the distance from its first real node to its last. The rows double every level, so a deep, thin tree costs about 2^h slots.',
  listing: solveFn(
    'tree',
    BUILD,
    `  let best = 0;
  let row = [root];
  while (row.some((n) => n !== null)) {
    const first = row.findIndex((n) => n !== null);
    const last = row.findLastIndex((n) => n !== null);
    best = Math.max(best, last - first + 1);
    row = row.flatMap((n) => (n === null ? [null, null] : [n.left, n.right]));
  }
  return best;`,
  ),
  syntaxLines: [BUILD_BRACE, 17, 19],
  notes: [
    fnNote('returns the largest width of any level, counting the null gaps between its end nodes'),
    ...buildNotes(2),
    N(10, 'best holds the widest level seen so far.', 'Every level is measured, and only the largest width is the answer.', 'It starts at 0 and only grows.', 'Keeping a running maximum avoids storing all the widths.', 'Any "largest over all groups" question.'),
    N(11, 'row is the first level, laid out in full: just the root.', 'Level 0 has exactly one slot.', 'Each later row will have twice as many slots as the one above.', 'Keeping null slots in the row is what makes positions line up with a complete tree.', 'Simulating the slots of a complete binary tree.'),
    N(12, 'Continues while the current row holds at least one real node.', 'A row of nothing but nulls is below the bottom of the tree.', 'some stops at the first real node it meets.', 'Rows keep doubling, so stopping as soon as they are empty matters.', 'Level-by-level loops that end at the last level.'),
    N(13, 'Finds the first slot in the row that holds a node.', 'Nulls before the first real node do not count towards the width.', 'findIndex returns the position of the first match.', 'Scanning the whole padded row is the slow part of this approach.', 'Finding where a level really starts.'),
    N(14, 'Finds the last slot in the row that holds a node.', 'Nulls after the last real node do not count either.', 'findLastIndex scans from the right end.', 'Two scans, one from each side, give both ends of the level.', 'Finding where a level really ends.'),
    N(15, 'Measures this level and keeps the larger width.', 'The width counts every slot from the first real node to the last one, gaps included.', 'last − first + 1 counts the slots between and including both ends.', 'The +1 is easy to forget: one node alone has width 1.', 'Counting the length of an inclusive range.'),
    N(16, 'Builds the next level: two slots under every slot of this one.', 'A null slot still owns two (null) slots below it, so positions stay aligned.', 'flatMap turns each slot into its pair of children, nulls included.', 'Padding nulls is simple but doubles the row every level, even under empty space.', 'Expanding a level of a complete-tree layout.'),
    N(18, 'Returns the widest level found.', 'Every level of the tree has been measured.', 'The tree has at least one node, so the answer is at least 1.', 'The running maximum is already the answer.', 'Finishing a maximum over levels.'),
  ],
  complexity: { time: 'O(2^h)', space: 'O(2^h)', reason: 'Row d has 2^d slots whether or not they hold nodes, so a tree of height h builds and scans about 2^(h+1) slots. For a balanced tree that is O(n); for a chain it is exponential in n.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    let best = 0;
    let row: Array<number | null> = [w.root];
    const real = () => row.filter((x): x is number => x !== null);
    const pic = (ends: number[] = []) => w.viz({ visited: real(), waiting: real(), output: [ends] });
    t.emit('init', 10, 'best = 0: no level measured yet.', pic(), [['best', best]]);
    t.emit('init', 11, `row = [${S(w.val(w.root))}]: level 0 has one slot. The waiting row shows the real nodes of the current level.`, pic(), [['slots', 1]]);
    let depth = 0;
    for (;;) {
      const go = row.some((x) => x !== null);
      t.emit('check', 12, go ? `Level ${S(depth)} has ${S(row.length)} slot(s) and ${S(real().length)} real node(s): measure it.` : `Level ${S(depth)} has ${S(row.length)} slots, all null: the tree has ended.`, pic(), [['slots', row.length]]);
      if (!go) break;
      const first = row.findIndex((x) => x !== null);
      let last = row.length - 1;
      while (row[last] === null) last--;
      t.emit('first', 13, `The first real node, ${w.label(row[first] ?? null)}, is in slot ${S(first)}.`, pic([first]), [['first', first]]);
      t.emit('last', 14, `The last real node, ${w.label(row[last] ?? null)}, is in slot ${S(last)}.`, pic([first, last]), [['last', last]]);
      const width = last - first + 1;
      best = Math.max(best, width);
      t.emit('best', 15, `Width of level ${S(depth)} = ${S(last)} − ${S(first)} + 1 = ${S(width)}; best is ${S(best)}.`, pic([first, last]), [['best', best]]);
      row = row.flatMap((x) => (x === null ? [null, null] : [w.left(x), w.right(x)]));
      depth++;
      t.emit('next', 16, `Lay out level ${S(depth)}: two slots under each of the old ones, ${S(row.length)} slots in all.`, pic(), [['slots', row.length]]);
    }
    t.emit('return', 18, `Return ${S(best)}, the widest level.`, w.viz({ output: [[best]] }), [['answer', best]]);
    return best;
  },
};

export const treeMaxWidth: AlgorithmDef<TreeIn, number> = {
  id: 'tree-max-width',
  title: 'Maximum width of a binary tree',
  source: credit(96, 'Maximum Width of BT', 332, 'maximum-width-of-bt'),
  family: 'tree',
  catalogueIds: ['t0096'],
  optimalName: 'Level order with position numbers',
  approaches: [widthBrute],
  fields: [treeField],
  limits: '1–15 nodes, each from -99 to 99. (The original allows up to 3,000 nodes with values up to 1,000 in size.)',
  parse(raw) {
    const tree = parseTree(raw, { min: 1 });
    return tree.ok ? { ok: true as const, input: { tree: tree.input } } : tree;
  },
  generate: (rand) => ({ tree: randomTree(rand, 1, 15) }),
  listing: solveFn(
    'tree',
    BUILD,
    `  let best = 0;
  const queue = [[root, 0]];
  while (queue.length > 0) {
    const size = queue.length;
    const first = queue[0][1];
    const last = queue[size - 1][1];
    best = Math.max(best, last - first + 1);
    for (let i = 0; i < size; i++) {
      const [node, idx] = queue.shift();
      const pos = idx - first;
      if (node.left !== null) queue.push([node.left, 2 * pos + 1]);
      if (node.right !== null) queue.push([node.right, 2 * pos + 2]);
    }
  }
  return best;`,
  ),
  syntaxLines: [BUILD_BRACE, 22, 23, 25],
  notes: [
    fnNote('returns the largest width of any level, counting the null gaps between its end nodes'),
    ...buildNotes(2),
    N(10, 'best holds the widest level seen so far.', 'The answer is the largest width over all levels.', 'It starts at 0 and only grows.', 'A running maximum needs no list of widths.', 'Any "largest over all groups" question.'),
    N(11, 'The queue starts with the root at position 0.', 'Each real node carries its position in its level, as if the tree were complete.', 'Entries are [node, position] pairs.', 'Storing positions with real nodes only skips every null slot the brute force paid for.', 'Breadth-first search that needs extra data per node.'),
    N(12, 'Handles one level per pass while nodes remain.', 'At the start of each pass the queue holds exactly one whole level.', 'The loop ends after the last level adds no children.', 'Level-by-level BFS is the natural shape for a per-level measurement.', 'The outer loop of level-order traversal.'),
    N(13, 'size is how many nodes this level has.', 'Children pushed during the pass must wait for the next level.', 'Reading the length before the inner loop freezes it.', 'Counting first is simpler than putting a marker in the queue.', 'Processing a queue one level at a time.'),
    N(14, 'first is the position of the level’s leftmost node.', 'The width starts at the leftmost real node.', 'The queue is in left-to-right order, so its front holds the smallest position.', 'Positions only increase along a level, so no search is needed.', 'Reading one end of an ordered level.'),
    N(15, 'last is the position of the level’s rightmost node.', 'The width ends at the rightmost real node.', 'The last entry of this level sits at index size − 1.', 'Both ends come straight from the queue: O(1).', 'Reading the other end of an ordered level.'),
    N(16, 'Measures this level and keeps the larger width.', 'Every slot from first to last counts, null gaps included.', 'last − first + 1 counts the slots between and including both ends.', 'Positions make the gaps count without storing any null.', 'Counting an inclusive range.'),
    N(17, 'Visits each node of this level.', 'Every node hands its children their positions for the next level.', 'i only counts; the node comes from the queue.', 'A counted loop stops before the children just added.', 'The inner loop of level-order traversal.'),
    N(18, 'Takes the next node of this level and its position.', 'The queue gives the level’s nodes left to right.', 'shift removes the front entry; destructuring splits it into node and idx.', 'A queue keeps the order of the levels; a stack would mix them.', 'Taking the next node in BFS.'),
    N(19, 'Shifts the position so the level starts at 0.', 'Positions double every level; in a deep, thin tree they would grow like 2^depth.', 'Subtracting first keeps every number small and does not change any difference.', 'Without this, a chain of a few thousand nodes overflows ordinary integers.', 'Re-basing indices to keep them small.'),
    N(20, 'Queues the left child at position 2·pos + 1.', 'This is heap numbering: slot pos has its children at 2·pos + 1 and 2·pos + 2. The +1 shifts the whole next level equally, so no width changes.', 'Only a real child is queued; a missing one is just a gap in the numbers.', 'Positions describe the gap without storing it.', 'Heap-style child numbering.'),
    N(21, 'Queues the right child at position 2·pos + 2.', 'The right child is always one slot after the left one.', 'Also only when the child exists.', 'Left before right keeps the next level in order.', 'Heap-style child numbering.'),
    N(24, 'Returns the widest level.', 'Every level has been measured.', 'At least one node means the answer is at least 1.', 'The running maximum is the answer.', 'Finishing a maximum over levels.'),
  ],
  complexity: { time: 'O(n)', space: 'O(w)', reason: 'Each node is queued and taken out once with constant work. The queue holds at most one level plus the next one being built, so it is bounded by the widest level w (at most about n/2).' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    let best = 0;
    const queue: Array<[number, number]> = w.root === null ? [] : [[w.root, 0]];
    const visited: number[] = [];
    let current: number | null = null;
    const pic = () => w.viz({ current, visited, waiting: queue.map(([id]) => id), output: [queue.map(([, x]) => x)] });
    t.emit('init', 10, 'best = 0: no level measured yet.', pic(), [['best', best]]);
    t.emit('init', 11, `The queue holds the root, ${w.label(w.root)}, at position 0. The output row shows the queued positions.`, pic(), [['queue', 1]]);
    for (;;) {
      t.emit('check', 12, queue.length > 0 ? `${S(queue.length)} node(s) wait: measure their level.` : 'The queue is empty: every level has been measured.', pic(), [['queue', queue.length]]);
      if (queue.length === 0) break;
      const size = queue.length;
      t.emit('size', 13, `size = ${S(size)}: this level has ${S(size)} node(s).`, pic(), [['size', size]]);
      const first = queue[0]?.[1] ?? 0;
      t.emit('first', 14, `first = ${S(first)}, the leftmost node’s position.`, pic(), [['first', first]]);
      const last = queue[size - 1]?.[1] ?? 0;
      t.emit('last', 15, `last = ${S(last)}, the rightmost node’s position.`, pic(), [['last', last]]);
      const width = last - first + 1;
      best = Math.max(best, width);
      t.emit('best', 16, `Width = ${S(last)} − ${S(first)} + 1 = ${S(width)}; best is ${S(best)}.`, pic(), [['best', best]]);
      for (let i = 0; ; i++) {
        t.emit('loop', 17, i < size ? `i = ${S(i)} of ${S(size)}: take the next node of this level.` : `All ${S(size)} node(s) of this level are done.`, pic(), [['i', i]]);
        if (i >= size) break;
        const [id, idx] = queue.shift() ?? [0, 0];
        current = id;
        visited.push(id);
        t.emit('shift', 18, `Take ${w.label(id)} at position ${S(idx)}.`, pic(), [['node', w.val(id)], ['idx', idx]]);
        const pos = idx - first;
        t.emit('pos', 19, `pos = ${S(idx)} − ${S(first)} = ${S(pos)}: the position counted from the level’s left end.`, pic(), [['pos', pos]]);
        const l = w.left(id);
        if (l !== null) queue.push([l, 2 * pos + 1]);
        t.emit('left', 20, l === null ? `${w.label(id)} has no left child.` : `Queue the left child ${w.label(l)} at position ${S(2 * pos + 1)}.`, pic());
        const r = w.right(id);
        if (r !== null) queue.push([r, 2 * pos + 2]);
        t.emit('right', 21, r === null ? `${w.label(id)} has no right child.` : `Queue the right child ${w.label(r)} at position ${S(2 * pos + 2)}.`, pic());
      }
      current = null;
    }
    t.emit('return', 24, `Return ${S(best)}, the widest level.`, pic(), [['answer', best]]);
    return best;
  },
  oracle: ({ tree }) => widthOracle(tree),
  format: S,
  teaching: {
    statement: 'Given a binary tree with at least one node, find its maximum width. The width of one level is the number of slots from its leftmost node to its rightmost node, counting the empty slots between them as if the tree were laid out as a complete binary tree. Return the largest width over all levels.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 5, 1, 9, -3, null, null, 12. At least one node.',
    outputFormat: 'One number: the largest width of any level.',
    intuition: 'Number the slots of a complete tree level by level: a node in slot p has its children in slots 2p + 1 and 2p + 2. Give every real node its number; then each level’s width is just last − first + 1, and the empty slots never need to exist.',
    bruteForce: 'Build every level in full with nulls padded in, doubling the row each time, and measure from the first real slot to the last. Correct, but a thin, deep tree makes the rows exponentially long: O(2^h).',
    optimal: 'Breadth-first search where each queue entry carries its position. Measure each level from its first and last positions, and re-base positions to start at 0 on every level so they stay small. O(n) time.',
    edgeCases: ['A single node has width 1.', 'A chain (one node per level) has width 1 on every level, however it zigzags.', 'Two nodes far apart at the bottom count every empty slot between them, so the width can exceed the number of nodes.'],
    mistakes: ['Counting only the real nodes of a level, which ignores the gaps between them.', 'Not re-basing positions, so they double every level and overflow in deep trees.', 'Forgetting the +1, which gives 0 for a level with a single node.'],
    hints: ['If the tree were complete, where would the children of slot p be?', 'Do you need to store the empty slots, or only the numbers of the real ones?', 'How can you keep the numbers from growing every level?'],
    interview: 'Explain the heap numbering first, then the overflow risk and the per-level re-basing. In Java or C++ mention using a 64-bit type or the subtraction; in Python or with BigInt the numbers can grow but still cost time.',
  },
  examples: [
    { name: 'Gap in the middle', raw: { tree: '5, 1, 9, -3, null, null, 12' }, why: 'Level 2 has nodes only at its two ends, so its width is 4 with two real nodes.' },
    { name: 'Single node', raw: { tree: '7' }, why: 'The smallest tree: width 1.' },
    { name: 'Zigzag chain', raw: { tree: '4, 2, null, 8, null, null, 6' }, why: 'One node per level, so every level has width 1 even though the path bends.' },
    { name: 'Width beyond the node count', raw: { tree: '20, -4, 13, 9, null, null, 2, -8, null, null, 15' }, why: 'The bottom level spans 8 slots with only 2 nodes in them.' },
  ],
};

// ───────────────────────────── the parent pass shared by 333 and 334 ─────────────────────────────

/** Lines 10–21 of the 333 and 334 listings: a parent map and the node holding `want`. */
const parentPass = (found: string, want: string) => `  const parent = new Map();
  let ${found} = null;
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (node.val === ${want}) ${found} = node;
    for (const child of [node.left, node.right]) {
      if (child === null) continue;
      parent.set(child, node);
      stack.push(child);
    }
  }`;

function parentNotes(found: string, want: string): LineNote[] {
  return [
    N(10, 'Starts an empty map from each node to its parent.', 'Nodes only point down; spreading outwards from a node also needs the way up.', 'Keys and values are node objects, so the map works whatever the values are.', 'A map on the side leaves the tree itself unchanged; adding a parent field to every node would change the input.', 'Any tree problem that must move upwards as well as downwards.'),
    N(11, `${found} will hold the node whose value is ${want}.`, `The input gives ${want} as a value, but the spreading needs the node itself.`, 'It is found during the same walk that fills the parent map.', 'One walk for both jobs saves a second pass.', 'Turning a value from the input into a node.'),
    N(12, 'Starts a stack holding only the root.', 'Every node must be visited once to record its children’s parent.', 'The stack holds nodes still to be looked at.', 'Any order works for recording parents; a stack is the simplest loop.', 'Iterative depth-first walks.'),
    N(13, 'Keeps going while some node is waiting.', 'The walk is finished only when every node has been taken off the stack.', 'Each pass handles one node.', 'A plain while loop; the stack decides the order.', 'The main loop of an iterative walk.'),
    N(14, 'Takes the node on top of the stack.', 'This node’s children are about to be given their parent.', 'pop removes and returns the last node pushed.', 'Popping from the end of an array is O(1).', 'Choosing the next node in a stack-based walk.'),
    N(15, `Remembers this node if its value is ${want}.`, 'Values are all different, so exactly one node matches.', 'The assignment happens once, for the matching node.', 'Checking every node during the walk costs nothing extra.', 'Locating a node by value during a traversal.'),
    N(16, 'Looks at the node’s two children in turn.', 'Each real child gets this node as its parent.', 'The array lists left then right; either may be null.', 'One loop for both children avoids writing the same three lines twice.', 'Handling both children the same way.'),
    N(17, 'Skips a missing child.', 'A null child has no parent to record and nothing to visit.', 'continue moves on to the other child.', 'Skipping here keeps null out of the map and off the stack.', 'Guarding against empty children.'),
    N(18, 'Records this node as the child’s parent.', 'Later, moving from the child to this node is one lookup.', 'set(child, node) adds or overwrites the entry for child.', 'A hash map gives O(1) lookups by node.', 'Building an upward link for a tree.'),
    N(19, 'Puts the child on the stack to visit later.', 'Its own children still need their parent recorded.', 'push adds it on top.', 'Every real node is pushed exactly once, so the walk is O(n).', 'Extending a depth-first walk.'),
  ];
}

/** Steps for lines 10–21: returns the parent ids and the id of the node holding `want`. */
function traceParents(t: Tracer, w: ReturnType<typeof traceBuild>, want: number, found: string): { parent: Map<number, number>; start: number } {
  const parent = new Map<number, number>();
  const seen: number[] = [];
  const stack: number[] = w.root === null ? [] : [w.root];
  let start = -1;
  let cur: number | null = null;
  const pic = () => w.viz({ current: cur, visited: seen, waiting: topFirst(stack), output: [[...parent.keys()].map((c) => w.val(c))] });
  t.emit('init', 10, 'The parent map starts empty. The output row lists the nodes whose parent is known.', pic(), [['parents', 0]]);
  t.emit('init', 11, `${found} = null until the node holding ${S(want)} is met.`, pic(), [[found, null]]);
  t.emit('init', 12, `The stack starts with the root, ${w.label(w.root)}. The waiting row shows it, top first.`, pic(), [['stack', stack.map((x) => w.val(x))]]);
  for (;;) {
    t.emit('check', 13, stack.length > 0 ? `${S(stack.length)} node(s) on the stack: keep walking.` : 'The stack is empty: every parent is recorded.', pic(), [['stack', topFirst(stack).map((x) => w.val(x))]]);
    if (stack.length === 0) break;
    cur = stack.pop() ?? 0;
    seen.push(cur);
    t.emit('pop', 14, `Pop ${w.label(cur)}.`, pic(), [['node', w.val(cur)]]);
    if (w.val(cur) === want) start = cur;
    t.emit('match', 15, w.val(cur) === want ? `${w.label(cur)} holds ${S(want)}: ${found} = this node.` : `${S(w.val(cur))} is not ${S(want)}, so ${found} stays as it is.`, pic(), [[found, start < 0 ? null : w.val(start)]]);
    for (const [side, child] of [['left', w.left(cur)], ['right', w.right(cur)]] as const) {
      t.emit('child', 16, `Look at the ${side} child of ${w.label(cur)}: ${w.label(child)}.`, pic(), [['child', child === null ? null : w.val(child)]]);
      if (child === null) {
        t.emit('skip', 17, `No ${side} child: nothing to record.`, pic());
        continue;
      }
      t.emit('skip', 17, `${w.label(child)} is a real child.`, pic());
      parent.set(child, cur);
      t.emit('set', 18, `parent of ${S(w.val(child))} is ${S(w.val(cur))}.`, pic(), [['parents', parent.size]]);
      stack.push(child);
      t.emit('push', 19, `Push ${w.label(child)} to visit later.`, pic(), [['stack', topFirst(stack).map((x) => w.val(x))]]);
    }
  }
  return { parent, start };
}

// ───────────────────────────── 333 All nodes at distance k ─────────────────────────────

export interface DistIn {
  readonly tree: Level;
  readonly target: number;
  readonly k: number;
}

const distBrute: Approach<DistIn, number[]> = {
  key: 'brute',
  name: 'Measure every node through the shared route',
  idea: 'Record the route from the root to the target. Then walk the whole tree keeping the route to the current node; the two routes agree down to their lowest common ancestor, so the distance is what is left of each route after the shared part. Each node compares routes, about n × h work.',
  listing: solveFn(
    'tree, target, k: K',
    BUILD,
    `  const toTarget = [];
  function find(node) {
    if (node === null) return false;
    toTarget.push(node);
    if (node.val === target || find(node.left) || find(node.right)) return true;
    toTarget.pop();
    return false;
  }
  find(root);
  const out = [];
  const path = [];
  function walk(node) {
    if (node === null) return;
    path.push(node);
    let c = 0;
    while (c < path.length && c < toTarget.length && path[c] === toTarget[c]) c++;
    if (path.length - c + toTarget.length - c === K) out.push(node.val);
    walk(node.left);
    walk(node.right);
    path.pop();
  }
  walk(root);
  return out.sort((a, b) => a - b);`,
  ),
  syntaxLines: [BUILD_BRACE, 17, 30, 33],
  notes: [
    fnNote('returns the values of every node exactly k edges away from the target, smallest first', 'tree, target and k (named K inside, because the build lines already use a variable k)'),
    ...buildNotes(2),
    N(10, 'toTarget will hold the nodes from the root down to the target.', 'Every distance is measured against this route.', 'It is filled by find and then never changes.', 'Storing nodes, not values, lets the comparison on line 25 check identity.', 'Keeping a route for later comparisons.'),
    N(11, 'Defines find, which leaves the route to the target in toTarget.', 'Nodes have no parent pointers, so the route is found by searching down from the root.', 'It returns true when the target is in this subtree.', 'Recording while searching (backtracking) needs no second pass.', 'Finding the route to one node in a tree.'),
    N(12, 'An empty subtree does not contain the target.', 'This base case ends a branch of the search that found nothing.', 'false tells the caller to try elsewhere.', 'A boolean is enough; the route lives in toTarget.', 'The "not here" case of a recursive search.'),
    N(13, 'Puts this node on the route for now.', 'If the target is in this subtree, this node is on its route.', 'push appends; line 15 removes it if the search fails.', 'Push first, undo later: the usual backtracking pattern.', 'Extending a path while descending.'),
    N(14, 'Succeeds if this node is the target or either subtree holds it.', 'The search stops as soon as the target is reached.', '|| stops at the first true, so later searches are skipped.', 'Short-circuiting saves the rest of the search after a hit.', 'Trying the alternatives of a search in order.'),
    N(15, 'Takes this node off the route.', 'The target is not under it, so it is not on the target’s route.', 'pop removes the node pushed on line 13.', 'Undoing keeps toTarget equal to the route to the current node.', 'The undo step of backtracking.'),
    N(16, 'Reports that the target is not here.', 'The caller tries its next option.', 'false, with toTarget as the caller left it.', 'Returning a boolean keeps the search simple.', 'Failing one branch of a search.'),
    N(18, 'Fills toTarget with the route to the target.', 'The target is in the tree, so the search always succeeds.', 'One full search from the root.', 'Doing this once, before the main walk, is the only shared work.', 'Preparing a reference route.'),
    N(19, 'Starts the answer list, empty.', 'Nodes at distance k are added as the walk meets them.', 'Values are sorted at the end.', 'Collecting first and sorting once is simpler than inserting in order.', 'Collecting matches during a walk.'),
    N(20, 'path will hold the route from the root to the current node.', 'Comparing it with toTarget gives the distance.', 'Pushed on the way down, popped on the way up.', 'One shared list (backtracking) serves every node.', 'Tracking the current route in a DFS.'),
    N(21, 'Defines walk, which visits every node of a subtree.', 'Every node must be measured against the target.', 'Preorder: measure the node, then its children.', 'Recursion keeps path correct with one push and one pop per node.', 'Visiting every node with its route at hand.'),
    N(22, 'Stops at an empty subtree.', 'There is no node to measure.', 'Returning at once ends this branch.', 'One check covers both children of every node.', 'The base case of a recursive walk.'),
    N(23, 'Adds the node to the current route.', 'path now runs from the root to this node.', 'push appends; line 29 removes it.', 'Keeping nodes lets the next line compare them by identity.', 'Extending the current route.'),
    N(24, 'c will count the nodes both routes share from the root.', 'The routes agree down to the lowest common ancestor of this node and the target.', 'It starts at 0 and grows on the next line.', 'A fresh count for every node is the brute force part.', 'Starting a common-prefix count.'),
    N(25, 'Counts how many leading nodes the two routes have in common.', 'After the shared part, each route goes its own way; those remaining steps make up the distance.', 'The loop stops at the first difference or at the end of either route.', 'This comparison costs up to h steps for every node: O(n × h) in total.', 'Measuring distance through a lowest common ancestor.'),
    N(26, 'Keeps the node if its distance equals k.', 'Distance = steps from the meeting point down to this node + steps down to the target.', 'Each route has c shared nodes, so the leftover lengths are the two halves of the distance.', 'Using route lengths avoids any search between the two nodes.', 'Distances in a tree through the common ancestor.'),
    N(27, 'Walks into the left subtree.', 'Its nodes need measuring too.', 'path still holds the route to this node.', 'Preorder: node first, then children.', 'Continuing a recursive walk.'),
    N(28, 'Walks into the right subtree.', 'The remaining nodes under this one are there.', 'The same call on the other child.', 'Left then right; the order does not matter because the answer is sorted.', 'Continuing a recursive walk.'),
    N(29, 'Takes this node off the route on the way back up.', 'Both subtrees are done, so it is no longer on the current route.', 'pop removes the node pushed on line 23.', 'Undoing the push lets one list serve the whole walk.', 'The undo step of backtracking.'),
    N(31, 'Measures every node, starting at the root.', 'The root is the start of every route.', 'Every node is visited exactly once.', 'One walk covers the whole tree.', 'Kicking off a recursive helper.'),
    N(32, 'Returns the values found, smallest first.', 'Any order is accepted by the original; sorting gives one fixed answer to compare.', 'sort with a − b sorts numbers, not text.', 'Without the comparator, -5 would sort after 12 as text.', 'Returning a set of values in a fixed order.'),
  ],
  complexity: { time: 'O(n × h)', space: 'O(h)', reason: 'Finding the target route is O(n). Then each of the n nodes compares its route with the target route, up to h steps each. The two routes and the call stack each hold at most h nodes.' },
  run({ tree, target, k }, t) {
    const w = traceBuild(t, tree);
    const to: number[] = [];
    const path: number[] = [];
    const out: number[] = [];
    const hits: number[] = [];
    const frames: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: hits, waiting: topFirst(frames), output: [to.map((x) => w.val(x)), [...out]] });
    t.emit('init', 10, 'toTarget starts empty. The output row shows it, then the answers found.', pic(null), [['toTarget', []]]);
    t.emit('define', 11, 'find(node) is defined: it records the route from the root to the target.', pic(null));
    const find = (id: number | null): boolean => {
      if (id === null) {
        t.emit('miss', 12, 'find(null): the target is not down this way.', pic(frames[frames.length - 1] ?? null));
        return false;
      }
      t.emit('enter', 12, `find(${w.label(id)}): a real node, look here.`, pic(id));
      frames.push(id);
      to.push(id);
      t.emit('push', 13, `Put ${S(w.val(id))} on the route: ${fmtList(to.map((x) => w.val(x)))}.`, pic(id));
      if (w.val(id) === target) {
        t.emit('hit', 14, `${w.label(id)} is the target: the route is complete.`, pic(id));
        frames.pop();
        return true;
      }
      t.emit('try', 14, `${w.label(id)} is not ${S(target)}: search its left subtree.`, pic(id));
      let ok = find(w.left(id));
      if (!ok) {
        t.emit('try', 14, `Not on the left of ${w.label(id)}: search its right subtree.`, pic(id));
        ok = find(w.right(id));
      }
      if (ok) {
        t.emit('hit', 14, `The target was found below ${w.label(id)}: return true.`, pic(id));
        frames.pop();
        return true;
      }
      to.pop();
      t.emit('pop', 15, `The target is not under ${w.label(id)}: take it off the route.`, pic(id));
      t.emit('fail', 16, `Return false from ${w.label(id)}.`, pic(id));
      frames.pop();
      return false;
    };
    t.emit('call', 18, `Find the route to ${S(target)}, searching from the root.`, pic(w.root));
    find(w.root);
    t.emit('init', 19, `The route to the target is ${fmtList(to.map((x) => w.val(x)))}. out starts empty.`, pic(null), [['out', []]]);
    t.emit('init', 20, 'path starts empty: it will follow the walk. The waiting row shows it, deepest first.', pic(null), [['path', []]]);
    t.emit('define', 21, `walk(node) is defined: it measures every node of a subtree against k = ${S(k)}.`, pic(null));
    const pic2 = (current: number | null) => w.viz({ current, visited: hits, waiting: topFirst(path), output: [to.map((x) => w.val(x)), [...out]] });
    const walk = (id: number | null) => {
      if (id === null) {
        t.emit('base', 22, 'walk(null): no node to measure; return.', pic2(path[path.length - 1] ?? null));
        return;
      }
      t.emit('enter', 22, `walk(${w.label(id)}): measure this node.`, pic2(id));
      path.push(id);
      t.emit('push', 23, `path is now ${fmtList(path.map((x) => w.val(x)))}.`, pic2(id));
      t.emit('c', 24, 'c = 0: count the nodes shared with the route to the target.', pic2(id), [['c', 0]]);
      let c = 0;
      while (c < path.length && c < to.length && path[c] === to[c]) c++;
      t.emit('c', 25, `The routes share their first ${S(c)} node(s).`, pic2(id), [['c', c]]);
      const d = path.length - c + to.length - c;
      if (d === k) {
        out.push(w.val(id));
        hits.push(id);
      }
      t.emit('dist', 26, `Distance = (${S(path.length)} − ${S(c)}) + (${S(to.length)} − ${S(c)}) = ${S(d)}${d === k ? `, equal to k: keep ${S(w.val(id))}.` : `, not ${S(k)}.`}`, pic2(id), [['out', [...out]]]);
      t.emit('left', 27, `Walk into the left subtree of ${w.label(id)}.`, pic2(id));
      walk(w.left(id));
      t.emit('right', 28, `Walk into the right subtree of ${w.label(id)}.`, pic2(id));
      walk(w.right(id));
      path.pop();
      t.emit('pop', 29, `Done with ${w.label(id)}: take it off path.`, pic2(id));
    };
    t.emit('call', 31, 'Measure every node, starting at the root.', pic2(w.root));
    walk(w.root);
    out.sort((a, b) => a - b);
    t.emit('return', 32, out.length === 0 ? `No node is exactly ${S(k)} edge(s) away: return [].` : `Return ${fmtList(out)}, sorted.`, pic2(null), [['answer', [...out]]]);
    return out;
  },
};

export const treeDistanceK: AlgorithmDef<DistIn, number[]> = {
  id: 'tree-distance-k',
  title: 'All nodes at distance k',
  source: credit(288, 'Print all nodes at a distance of K in BT', 333, 'print-all-nodes-at-a-distance-of-k-in-bt'),
  family: 'tree',
  catalogueIds: ['t0288'],
  optimalName: 'Parent map, then spread out k steps',
  approaches: [distBrute],
  fields: [
    treeField,
    { name: 'target', label: 'Target (a value in the tree)', hint: 'The value of the node to measure from, e.g. 12.' },
    { name: 'k', label: 'k (distance in edges)', hint: 'A whole number from 0 to 20.' },
  ],
  limits: '1–15 nodes, all values different, each from -99 to 99; target must be a value in the tree; 0 ≤ k ≤ 20. (The original allows up to 1,000 nodes, values up to 10,000 in size and k up to 1,000.)',
  parse(raw) {
    const tree = parseUniqueTree(raw, 1);
    if (!tree.ok) return tree;
    const target = nodeValue(raw, 'target', tree.input);
    if (!target.ok) return target;
    const k = intValue(raw['k'], 'k', 0, 20);
    if (!k.ok) return k;
    return { ok: true as const, input: { tree: tree.input, target: target.input, k: k.input } };
  },
  generate(rand) {
    const { text, tree } = uniqueTree(rand, 1, 15);
    return { tree: text, target: S(pickValue(rand, tree)), k: S(rand() < 0.15 ? randInt(rand, 0, 20) : randInt(rand, 0, 4)) };
  },
  listing: solveFn(
    'tree, target, k: K',
    BUILD,
    `${parentPass('start', 'target')}
  const seen = new Set([start]);
  let level = [start];
  for (let d = 0; d < K && level.length > 0; d++) {
    const next = [];
    for (const node of level) {
      for (const nb of [node.left, node.right, parent.get(node)]) {
        if (nb === null || nb === undefined || seen.has(nb)) continue;
        seen.add(nb);
        next.push(nb);
      }
    }
    level = next;
  }
  return level.map((node) => node.val).sort((a, b) => a - b);`,
  ),
  syntaxLines: [BUILD_BRACE, 20, 21, 31, 32, 34, 36],
  notes: [
    fnNote('returns the values of every node exactly k edges away from the target, smallest first', 'tree, target and k (named K inside, because the build lines already use a variable k)'),
    ...buildNotes(2),
    ...parentNotes('start', 'target'),
    N(22, 'Marks the start node as seen.', 'With parent links the tree behaves like an undirected graph, so the spread must not walk back to a node it has already reached.', 'A Set of node objects answers "seen before?" in O(1).', 'Without it, the walk would bounce between a child and its parent forever.', 'Breadth-first search on any graph.'),
    N(23, 'The current ring is just the target: the nodes at distance 0.', 'Each pass will replace it by the nodes one step further out.', 'level always holds exactly the nodes at distance d.', 'Keeping one ring at a time is all that is needed: only the last one is the answer.', 'Level-by-level breadth-first search.'),
    N(24, 'Moves out one ring at a time, k times, unless the rings run out.', 'After k passes, level holds exactly the nodes k edges away.', 'The loop also stops early if a ring is empty: nothing lies further out.', 'Stopping early keeps a large k from doing useless passes.', 'Breadth-first search to a fixed depth.'),
    N(25, 'Starts the next ring, empty.', 'Nodes one step further out are collected here.', 'It replaces level at the end of the pass.', 'A fresh list per ring keeps rings from mixing.', 'Building the next level in BFS.'),
    N(26, 'Takes each node of the current ring.', 'Every neighbour of a ring node is one step further out (or already seen).', 'A for…of over the ring list.', 'Iterating a list, rather than a queue, keeps whole rings together.', 'Expanding one BFS level.'),
    N(27, 'Looks at the node’s three neighbours: left child, right child and parent.', 'Distance in a tree is counted along edges in any direction.', 'parent.get returns undefined for the root.', 'Listing the three in one array keeps the handling identical.', 'Treating a tree as an undirected graph.'),
    N(28, 'Skips a missing neighbour or one already reached.', 'null children, the root’s missing parent and seen nodes add nothing new.', 'continue moves on to the next neighbour.', 'Checking both null and undefined covers missing children and the missing parent.', 'Filtering neighbours in BFS.'),
    N(29, 'Marks the neighbour as seen.', 'It is reached now, at its true distance, so it must not be added again.', 'add puts the node into the Set.', 'Marking when adding (not when expanding) keeps each node in only one ring.', 'Standard BFS bookkeeping.'),
    N(30, 'Adds the neighbour to the next ring.', 'It is exactly one step further from the target than the current ring.', 'push appends to next.', 'Rings stay in distance order by construction.', 'Building the next BFS level.'),
    N(33, 'The next ring becomes the current one.', 'One more step of distance has been covered.', 'level now holds the nodes at distance d + 1.', 'Swapping lists is O(1).', 'Advancing a level-by-level BFS.'),
    N(35, 'Returns the values of the final ring, smallest first.', 'level holds the nodes exactly k edges away, or nothing if none exist.', 'map takes the values; sort with a − b orders them as numbers.', 'The original accepts any order; sorting gives one fixed answer.', 'Returning one BFS level as the answer.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The parent walk visits each node once. The spread looks at each node at most once with three neighbours. The parent map, the seen set and the stack can each hold up to n entries.' },
  run({ tree, target, k }, t) {
    const w = traceBuild(t, tree);
    const { parent, start } = traceParents(t, w, target, 'start');
    const seen = new Set<number>([start]);
    let level = [start];
    let cur: number | null = null;
    const pic = () => w.viz({ current: cur, visited: [...seen], waiting: level, output: [level.map((x) => w.val(x))] });
    t.emit('seen', 22, `Mark ${w.label(start)} as seen.`, pic(), [['seen', 1]]);
    t.emit('level', 23, `level = [${S(target)}]: the nodes at distance 0. The waiting row shows the current ring.`, pic(), [['level', [target]]]);
    for (let d = 0; ; d++) {
      const go = d < k && level.length > 0;
      t.emit('loop', 24, go ? `d = ${S(d)} < k = ${S(k)}: move one step further out.` : d >= k ? `d = ${S(d)} = k: level holds the nodes at distance ${S(k)}.` : `d = ${S(d)}: the ring is empty, nothing lies further out.`, pic(), [['d', d]]);
      if (!go) break;
      const next: number[] = [];
      t.emit('next', 25, 'next starts empty: it collects the following ring.', pic(), [['next', []]]);
      for (const id of level) {
        cur = id;
        t.emit('node', 26, `Spread from ${w.label(id)}.`, pic(), [['node', w.val(id)]]);
        const up = parent.get(id);
        for (const [what, nb] of [['left child', w.left(id)], ['right child', w.right(id)], ['parent', up ?? null]] as const) {
          t.emit('nb', 27, `Its ${what}: ${w.label(nb)}.`, pic());
          if (nb === null || seen.has(nb)) {
            t.emit('skip', 28, nb === null ? `No ${what}: skip it.` : `${w.label(nb)} is already seen: skip it.`, pic());
            continue;
          }
          t.emit('skip', 28, `${w.label(nb)} is new: keep it.`, pic());
          seen.add(nb);
          t.emit('seen', 29, `Mark ${w.label(nb)} as seen.`, pic(), [['seen', seen.size]]);
          next.push(nb);
          t.emit('push', 30, `${w.label(nb)} is ${S(d + 1)} edge(s) away: add it to next.`, pic(), [['next', next.map((x) => w.val(x))]]);
        }
      }
      cur = null;
      level = next;
      t.emit('swap', 33, `level = ${fmtList(level.map((x) => w.val(x)))}: the nodes at distance ${S(d + 1)}.`, pic(), [['level', level.map((x) => w.val(x))]]);
    }
    const out = level.map((x) => w.val(x)).sort((a, b) => a - b);
    t.emit('return', 35, out.length === 0 ? `No node is exactly ${S(k)} edge(s) away: return [].` : `Return ${fmtList(out)}, sorted.`, pic(), [['answer', out]]);
    return out;
  },
  oracle({ tree, target, k }) {
    const dist = distancesFrom(tree, target);
    const w = worldOf(tree);
    return [...dist].filter(([, d]) => d === k).map(([id]) => w.val(id)).sort((a, b) => a - b);
  },
  format: fmtList,
  teaching: {
    statement: 'Given a binary tree whose values are all different, a target value that is in the tree and a number k, return the values of every node exactly k edges away from the target node. Edges may be followed up to a parent as well as down to a child. Odyssey returns them smallest first.',
    inputFormat: 'The tree level by level (null or # for a missing child), the target value, and k (0 or more).',
    outputFormat: 'The values at distance k in increasing order, e.g. [9, 16, 45]; [] when there are none.',
    intuition: 'Think of the tree as a graph: every edge can be walked both ways. Give each node a link to its parent, then spread out from the target in rings, one edge per ring, never stepping back onto a node already reached. Ring k is the answer.',
    bruteForce: 'Record the route from the root to the target. Walk the tree keeping the route to each node; the routes share a prefix down to the common ancestor, and the leftover lengths add up to the distance. O(n × h).',
    optimal: 'One walk to map every node to its parent (and find the target node), then a breadth-first spread from the target over children and parent, k rings deep, with a seen set. O(n) time and space.',
    edgeCases: ['k = 0: the answer is the target itself.', 'k larger than any distance in the tree: the answer is empty.', 'The target is the root (no parent) or a leaf (no children): the spread goes only one way at first.'],
    mistakes: ['Only searching down from the target and missing nodes reached through its parent.', 'Forgetting the seen set, so the spread walks back from a child to its parent and counts nodes twice.', 'Sorting the values as text, which puts -5 after 12.'],
    hints: ['Which direction can a node not move in a normal binary tree?', 'Once every node knows its parent, what kind of structure is the tree?', 'How does a level-by-level search tell you how far away a node is?'],
    interview: 'Say "turn the tree into an undirected graph" and mention the parent map. Note that the same parent-map plus BFS pattern solves "time to burn the tree" (the next problem), where the answer is the number of rings instead of the last ring.',
  },
  examples: [
    { name: 'Up, down and across', raw: { tree: '30, 12, 45, 7, 18, null, 51, null, 9, 16', target: '12', k: '2' }, why: 'Two answers lie below 12 and one (45) is reached through the parent, then across the root.' },
    { name: 'k = 0', raw: { tree: '30, 12, 45, 7, 18, null, 51, null, 9, 16', target: '51', k: '0' }, why: 'Distance 0 is the target alone.' },
    { name: 'k too large', raw: { tree: '30, 12, 45, 7, 18, null, 51, null, 9, 16', target: '9', k: '6' }, why: 'The farthest node from 9 is 5 edges away, so nothing is at distance 6.' },
    { name: 'Single node', raw: { tree: '-3', target: '-3', k: '1' }, why: 'No neighbours at all: the answer is [].' },
  ],
};

// ───────────────────────────── 334 Time to burn the tree ─────────────────────────────

export interface BurnIn {
  readonly tree: Level;
  readonly start: number;
}

const burnBrute: Approach<BurnIn, number> = {
  key: 'brute',
  name: 'Simulate each second over every node',
  idea: 'List every node once. Then play the fire second by second: in each second, scan the whole list and light every node next to one that was already burning (a burning node lights its children; a node with a burning child catches fire too). Count the seconds until all are burnt. Each second costs a full scan, so the work is about n × time.',
  listing: solveFn(
    'tree, start',
    BUILD,
    `  const all = [];
  const queue = [root];
  while (queue.length > 0) {
    const node = queue.shift();
    all.push(node);
    if (node.left !== null) queue.push(node.left);
    if (node.right !== null) queue.push(node.right);
  }
  let burnt = new Set(all.filter((node) => node.val === start));
  let time = 0;
  while (burnt.size < all.length) {
    const next = new Set(burnt);
    for (const node of all) {
      const kids = [node.left, node.right].filter((c) => c !== null);
      if (burnt.has(node)) kids.forEach((c) => next.add(c));
      else if (kids.some((c) => burnt.has(c))) next.add(node);
    }
    burnt = next;
    time++;
  }
  return time;`,
  ),
  syntaxLines: [BUILD_BRACE, 17, 26, 29, 31],
  notes: [
    fnNote('returns how many seconds a fire started at the node holding start needs to burn the whole tree', 'tree and start'),
    ...buildNotes(2),
    N(10, 'all will list every node of the tree.', 'Each simulated second scans every node, so they are gathered once first.', 'Filled in level order by the loop below.', 'A flat list is the easiest thing to scan again and again.', 'Turning a tree into a plain list of nodes.'),
    N(11, 'Starts a queue holding only the root.', 'Every node must be reached to be listed.', 'Nodes leave from the front and their children join at the back.', 'Any traversal works here; level order is a simple loop.', 'Breadth-first traversal.'),
    N(12, 'Keeps going while nodes wait in the queue.', 'The listing is complete when the queue is empty.', 'Each pass lists one node.', 'A plain while loop over a queue.', 'The main loop of level-order traversal.'),
    N(13, 'Takes the node at the front of the queue.', 'Nodes are listed in the order they were reached.', 'shift removes the first element.', 'For at most 15 nodes, shift is cheap enough.', 'Taking the next node in BFS.'),
    N(14, 'Adds the node to the list of all nodes.', 'The simulation needs every node in one place.', 'push appends to all.', 'Storing node objects lets the Set compare by identity.', 'Collecting nodes during a traversal.'),
    N(15, 'Queues the left child if there is one.', 'Its subtree still needs listing.', 'Only a real child is queued.', 'Testing for null keeps the queue free of empty slots.', 'Extending a BFS.'),
    N(16, 'Queues the right child if there is one.', 'Its subtree still needs listing too.', 'Same as the left side.', 'Left before right keeps level order.', 'Extending a BFS.'),
    N(18, 'At second 0, only the starting node is burning.', 'The fire begins at the node holding start.', 'filter keeps the one node whose value matches (values are all different).', 'A Set answers "is this node burning?" in O(1).', 'Setting the initial state of a simulation.'),
    N(19, 'time counts the seconds that have passed.', 'The answer is the number of seconds until every node burns.', 'It starts at 0: a single node is already fully burnt.', 'Counting rounds of a simulation directly.', 'Round counters in simulations.'),
    N(20, 'Plays another second while some node is still unburnt.', 'The fire is finished when every node is in the burnt set.', 'Comparing sizes is O(1).', 'The tree is connected, so the fire always reaches every node and the loop ends.', 'Running a simulation until a goal state.'),
    N(21, 'next starts as a copy of what is burning now.', 'Nodes lit during this second must not spread fire again in the same second.', 'Reading from burnt and writing to next keeps the two moments apart.', 'Updating burnt in place would let the fire jump several edges in one second.', 'Double-buffering in step-by-step simulations.'),
    N(22, 'Scans every node of the tree.', 'Without parent links, the only way to find who catches fire is to look at everyone.', 'A for…of over the list of all nodes.', 'This full scan every second is what makes the approach slow.', 'Brute-force simulation over all cells or nodes.'),
    N(23, 'kids is the node’s list of real children.', 'Fire passes along the edges to children and from children.', 'filter drops the null children.', 'Collecting them once lets both next lines use them.', 'Gathering a node’s neighbours below it.'),
    N(24, 'A burning node lights all its children.', 'Fire spreads one edge per second, downwards here.', 'Each child is added to next (adding again does nothing).', 'Writing to next, not burnt, delays the effect to the next second.', 'Spreading a state downwards.'),
    N(25, 'An unburnt node with a burning child catches fire.', 'Fire also spreads upwards, from a child to its parent.', 'some checks whether any child was already burning.', 'Looking down from the parent replaces the missing parent pointer.', 'Spreading a state upwards without parent links.'),
    N(27, 'The new burning set takes over.', 'This second is complete.', 'burnt now holds every node burning after this second.', 'Swapping sets keeps the two moments apart.', 'Advancing a double-buffered simulation.'),
    N(28, 'One more second has passed.', 'Each loop pass is exactly one second of fire.', 'time grows by one.', 'Counting passes is the answer itself.', 'Counting simulation rounds.'),
    N(30, 'Returns the number of seconds the fire needed.', 'Every node is burnt now.', 'A single node returns 0.', 'The counter is already the answer.', 'Finishing a simulation.'),
  ],
  complexity: { time: 'O(n × T)', space: 'O(n)', reason: 'Listing the nodes is O(n). Each of the T seconds (T can be close to n) scans all n nodes. The list, the queue and the two burnt sets hold up to n nodes.' },
  run({ tree, start }, t) {
    const w = traceBuild(t, tree);
    const all: number[] = [];
    const queue: number[] = w.root === null ? [] : [w.root];
    let cur: number | null = null;
    const picQ = () => w.viz({ current: cur, visited: all, waiting: queue, output: [all.map((x) => w.val(x))] });
    t.emit('init', 10, 'all starts empty. The output row lists the nodes gathered so far.', picQ(), [['all', []]]);
    t.emit('init', 11, `The queue holds the root, ${w.label(w.root)}. The waiting row shows it, front first.`, picQ());
    for (;;) {
      t.emit('check', 12, queue.length > 0 ? `${S(queue.length)} node(s) in the queue: keep listing.` : `The queue is empty: all ${S(all.length)} node(s) are listed.`, picQ());
      if (queue.length === 0) break;
      cur = queue.shift() ?? 0;
      t.emit('shift', 13, `Take ${w.label(cur)} from the front.`, picQ(), [['node', w.val(cur)]]);
      all.push(cur);
      t.emit('push', 14, `List ${w.label(cur)}; ${S(all.length)} node(s) so far.`, picQ(), [['all', all.map((x) => w.val(x))]]);
      const l = w.left(cur);
      if (l !== null) queue.push(l);
      t.emit('left', 15, l === null ? `${w.label(cur)} has no left child.` : `Queue the left child, ${w.label(l)}.`, picQ());
      const r = w.right(cur);
      if (r !== null) queue.push(r);
      t.emit('right', 16, r === null ? `${w.label(cur)} has no right child.` : `Queue the right child, ${w.label(r)}.`, picQ());
    }
    cur = null;
    let burnt = new Set(all.filter((id) => w.val(id) === start));
    let next = new Set(burnt);
    const pic = () => w.viz({ current: cur, visited: [...next], waiting: [...burnt], output: [[...burnt].map((x) => w.val(x))] });
    t.emit('burnt', 18, `Second 0: only the start node, ${S(start)}, is burning. Highlighted nodes are burnt; the waiting row is what burned before this second.`, pic(), [['burnt', [start]]]);
    let time = 0;
    t.emit('time', 19, 'time = 0: no second has passed yet.', pic(), [['time', time]]);
    for (;;) {
      t.emit('check', 20, burnt.size < all.length ? `${S(burnt.size)} of ${S(all.length)} burnt: play another second.` : `All ${S(all.length)} node(s) are burnt.`, pic(), [['burnt', burnt.size]]);
      if (burnt.size >= all.length) break;
      next = new Set(burnt);
      t.emit('copy', 21, `next starts as a copy of the ${S(burnt.size)} burning node(s).`, pic());
      for (const id of all) {
        cur = id;
        t.emit('node', 22, `Check ${w.label(id)}.`, pic(), [['node', w.val(id)]]);
        const kids = [w.left(id), w.right(id)].filter((c): c is number => c !== null);
        t.emit('kids', 23, kids.length === 0 ? `${w.label(id)} has no children.` : `Its children: ${kids.map((c) => S(w.val(c))).join(', ')}.`, pic());
        if (burnt.has(id)) {
          kids.forEach((c) => next.add(c));
          t.emit('down', 24, kids.length === 0 ? `${w.label(id)} is burning but has no child to light.` : `${w.label(id)} is burning: light its children.`, pic(), [['next', next.size]]);
        } else {
          t.emit('down', 24, `${w.label(id)} is not burning yet, so it lights nothing.`, pic());
          const catches = kids.some((c) => burnt.has(c));
          if (catches) next.add(id);
          t.emit('up', 25, catches ? `A child of ${w.label(id)} is burning: it catches fire.` : `No child of ${w.label(id)} is burning.`, pic(), [['next', next.size]]);
        }
      }
      cur = null;
      burnt = next;
      t.emit('swap', 27, `After this second, ${S(burnt.size)} node(s) are burning.`, pic(), [['burnt', burnt.size]]);
      time++;
      t.emit('tick', 28, `time = ${S(time)}: one more second has passed.`, pic(), [['time', time]]);
    }
    t.emit('return', 30, `Return ${S(time)}: the last node caught fire after ${S(time)} second(s).`, pic(), [['answer', time]]);
    return time;
  },
};

export const treeBurnTime: AlgorithmDef<BurnIn, number> = {
  id: 'tree-burn-time',
  title: 'Time to burn the tree from a node',
  source: credit(123, 'Minimum time taken to burn the BT from a given Node', 334, 'minimum-time-taken-to-burn-the-bt-from-a-given-node'),
  family: 'tree',
  catalogueIds: ['t0123'],
  optimalName: 'Parent map, then spread in rings',
  approaches: [burnBrute],
  fields: [
    treeField,
    { name: 'start', label: 'Start (a value in the tree)', hint: 'The value of the node set on fire, e.g. 18.' },
  ],
  limits: '1–15 nodes, all values different, each from -99 to 99; start must be a value in the tree. (The original allows up to 10,000 nodes with values up to 100,000 in size.)',
  parse(raw) {
    const tree = parseUniqueTree(raw, 1);
    if (!tree.ok) return tree;
    const start = nodeValue(raw, 'start', tree.input);
    if (!start.ok) return start;
    return { ok: true as const, input: { tree: tree.input, start: start.input } };
  },
  generate(rand) {
    const { text, tree } = uniqueTree(rand, 1, 15);
    return { tree: text, start: S(pickValue(rand, tree)) };
  },
  listing: solveFn(
    'tree, start',
    BUILD,
    `${parentPass('fire', 'start')}
  const burnt = new Set([fire]);
  let front = [fire];
  let time = 0;
  while (true) {
    const next = [];
    for (const node of front) {
      for (const nb of [node.left, node.right, parent.get(node)]) {
        if (nb === null || nb === undefined || burnt.has(nb)) continue;
        burnt.add(nb);
        next.push(nb);
      }
    }
    if (next.length === 0) return time;
    front = next;
    time++;
  }`,
  ),
  syntaxLines: [BUILD_BRACE, 20, 21, 32, 33, 37, 38],
  notes: [
    fnNote('returns how many seconds a fire started at the node holding start needs to burn the whole tree', 'tree and start'),
    ...buildNotes(2),
    ...parentNotes('fire', 'start'),
    N(22, 'The starting node is burnt from second 0.', 'A burnt node must never be lit again, or the fire would bounce between a child and its parent.', 'A Set of node objects answers "already burnt?" in O(1).', 'Marking nodes when they catch fire keeps each node in exactly one ring.', 'The visited set of a breadth-first search.'),
    N(23, 'front is the ring of nodes that caught fire most recently.', 'Only the newest ring can spread fire further; older nodes have no unburnt neighbours left.', 'It starts as just the starting node.', 'Keeping one ring at a time is enough to count the seconds.', 'Level-by-level breadth-first search.'),
    N(24, 'time counts the seconds that have passed.', 'Each ring of new fire takes one second.', 'It starts at 0: at that moment only the start node burns.', 'Counting rings directly gives the answer.', 'Measuring depth in a BFS.'),
    N(25, 'Plays one second per pass, until the fire stops spreading.', 'The loop ends from inside, at line 34, when a second lights nothing new.', 'while (true) leaves the stopping test where the answer is known.', 'Testing after building the ring avoids counting a final empty second.', 'Loops whose exit sits in the middle.'),
    N(26, 'Starts the next ring, empty.', 'Nodes lit during this second are collected here.', 'It becomes the front if anything was lit.', 'A fresh list per second keeps the seconds apart.', 'Building the next level in BFS.'),
    N(27, 'Takes each node of the current ring.', 'Every node that just caught fire passes it on to its neighbours.', 'A for…of over the ring.', 'Only the newest ring needs scanning, unlike the brute force.', 'Expanding one BFS level.'),
    N(28, 'Looks at the three neighbours: left child, right child and parent.', 'Fire spreads along every edge, up as well as down.', 'parent.get gives undefined for the root.', 'Listing the three in one array keeps the handling identical.', 'Treating a tree as an undirected graph.'),
    N(29, 'Skips a missing neighbour or one already burnt.', 'Nothing new can catch fire there.', 'continue moves on to the next neighbour.', 'Checking both null and undefined covers missing children and the root’s missing parent.', 'Filtering neighbours in BFS.'),
    N(30, 'Marks the neighbour as burnt.', 'It catches fire in this second and must not be lit again.', 'add puts the node into the Set.', 'Marking at once stops two ring nodes adding the same neighbour twice.', 'BFS bookkeeping.'),
    N(31, 'Adds the neighbour to the next ring.', 'It will spread the fire during the next second.', 'push appends to next.', 'Rings stay in time order by construction.', 'Building the next BFS level.'),
    N(34, 'If nothing new caught fire, the tree is fully burnt: return the time.', 'The last ring that caught fire did so at second time.', 'A single node returns 0 at the first pass.', 'Returning here avoids counting a second in which nothing happened.', 'Stopping a BFS when a level comes out empty.'),
    N(35, 'The new ring becomes the front.', 'These nodes spread the fire in the next second.', 'Swapping lists is O(1).', 'The previous ring is no longer needed.', 'Advancing a level-by-level BFS.'),
    N(36, 'One more second has passed.', 'The ring just built caught fire during this second.', 'time grows by one.', 'Counting rings is the answer itself.', 'Measuring depth in a BFS.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The parent walk visits each node once. Each node then catches fire once and looks at three neighbours. The parent map, the burnt set and the stack each hold up to n nodes.' },
  run({ tree, start }, t) {
    const w = traceBuild(t, tree);
    const { parent, start: fire } = traceParents(t, w, start, 'fire');
    const burnt = new Set<number>([fire]);
    let front = [fire];
    let time = 0;
    let cur: number | null = null;
    const pic = () => w.viz({ current: cur, visited: [...burnt], waiting: front, output: [front.map((x) => w.val(x))] });
    t.emit('burnt', 22, `${w.label(fire)} is burning. Highlighted nodes are burnt.`, pic(), [['burnt', 1]]);
    t.emit('front', 23, `front = [${S(start)}]. The waiting row shows the newest ring of fire.`, pic(), [['front', [start]]]);
    t.emit('time', 24, 'time = 0: the fire has just started.', pic(), [['time', time]]);
    for (;;) {
      t.emit('second', 25, `Play second ${S(time + 1)}: the ring ${fmtList(front.map((x) => w.val(x)))} spreads the fire.`, pic());
      const next: number[] = [];
      t.emit('next', 26, 'next starts empty: it collects the nodes lit this second.', pic(), [['next', []]]);
      for (const id of front) {
        cur = id;
        t.emit('node', 27, `${w.label(id)} spreads fire to its neighbours.`, pic(), [['node', w.val(id)]]);
        const up = parent.get(id);
        for (const [what, nb] of [['left child', w.left(id)], ['right child', w.right(id)], ['parent', up ?? null]] as const) {
          t.emit('nb', 28, `Its ${what}: ${w.label(nb)}.`, pic());
          if (nb === null || burnt.has(nb)) {
            t.emit('skip', 29, nb === null ? `No ${what}: skip it.` : `${w.label(nb)} is already burnt: skip it.`, pic());
            continue;
          }
          t.emit('skip', 29, `${w.label(nb)} is not burnt yet.`, pic());
          burnt.add(nb);
          t.emit('burn', 30, `${w.label(nb)} catches fire.`, pic(), [['burnt', burnt.size]]);
          next.push(nb);
          t.emit('push', 31, `Add ${w.label(nb)} to the next ring.`, pic(), [['next', next.map((x) => w.val(x))]]);
        }
      }
      cur = null;
      t.emit('done', 34, next.length === 0 ? `Nothing new caught fire: every node is burnt. Return time = ${S(time)}.` : `${S(next.length)} node(s) caught fire this second, so keep going.`, pic(), [['next', next.map((x) => w.val(x))]]);
      if (next.length === 0) break;
      front = next;
      t.emit('front', 35, `front = ${fmtList(front.map((x) => w.val(x)))}.`, pic(), [['front', front.map((x) => w.val(x))]]);
      time++;
      t.emit('tick', 36, `time = ${S(time)}: one more second has passed.`, pic(), [['time', time]]);
    }
    return time;
  },
  oracle({ tree, start }) {
    return Math.max(...distancesFrom(tree, start).values());
  },
  format: S,
  teaching: {
    statement: 'A fire starts at the node holding the value start in a binary tree whose values are all different. Every second, it spreads from each burning node to its left child, its right child and its parent. Return the number of seconds until every node is burning.',
    inputFormat: 'The tree level by level (null or # for a missing child), then start, a value that is in the tree.',
    outputFormat: 'One number: the seconds needed to burn the whole tree (0 if the tree is a single node).',
    intuition: 'The time a node catches fire is its distance in edges from the start node, counted up and down. So the answer is the distance to the farthest node. Give every node a parent link and spread out in rings from the start: the number of rings after the first is the answer.',
    bruteForce: 'List all nodes, then play the fire second by second, each second scanning every node: a burning node lights its children, and a node with a burning child catches fire. O(n × T) for T seconds.',
    optimal: 'Map every node to its parent (finding the start node on the way), then a breadth-first spread from the start over children and parent, counting the rings until no new node catches fire. O(n) time and space.',
    edgeCases: ['A single node: it is burnt at second 0, so the answer is 0.', 'The start is a leaf deep in one side: the fire must climb to the root and go down the other side.', 'The start is the root: the answer is simply the height of the tree in edges.'],
    mistakes: ['Only spreading downwards, which never burns the start node’s ancestors.', 'Counting one second too many by adding a final ring in which nothing caught fire.', 'Updating the burning set during a second in the simulation, letting fire jump several edges at once.'],
    hints: ['When does a node catch fire, compared with its distance from the start?', 'Which neighbour can a node not reach in a normal binary tree?', 'How does breadth-first search measure distance?'],
    interview: 'Point out that this is "nodes at distance k" (the previous problem) asked differently: here you want the largest distance rather than one ring. Mention a one-pass alternative that returns depths from a postorder walk and combines them at each ancestor of the start.',
  },
  examples: [
    { name: 'Start in the middle', raw: { tree: '30, 12, 45, 7, 18, null, 51, null, 9, 16', start: '18' }, why: 'The fire goes down to 16, up through 12 and 30, and the last node to burn is 51, four seconds later.' },
    { name: 'Start at the root', raw: { tree: '30, 12, 45, 7, 18, null, 51, null, 9, 16', start: '30' }, why: 'From the root the answer is the tree’s height in edges: 3.' },
    { name: 'Single node', raw: { tree: '-8', start: '-8' }, why: 'Nothing to spread to: the answer is 0.' },
    { name: 'Middle of a chain', raw: { tree: '-2, 6, null, -9', start: '6' }, why: 'Fire reaches both ends of the chain in the same second: 1.' },
  ],
};

// ───────────────────────────── 335 Count nodes in a complete tree ─────────────────────────────

const countBrute: Approach<TreeIn, number> = {
  key: 'brute',
  name: 'Count every node',
  idea: 'Ignore the fact that the tree is complete: visit every node and add one for each. It is correct for any binary tree, but it always costs O(n), even though most of a complete tree is a perfect block whose size has a formula.',
  listing: solveFn(
    'tree',
    BUILD,
    `  function count(node) {
    if (node === null) return 0;
    return 1 + count(node.left) + count(node.right);
  }
  return count(root);`,
  ),
  syntaxLines: [BUILD_BRACE, 13, 15],
  notes: [
    fnNote('returns how many nodes a complete binary tree has'),
    ...buildNotes(2),
    N(10, 'Defines count, which returns the size of one subtree.', 'A tree’s size is one for its root plus the sizes of its two subtrees.', 'Each call returns a number to its caller.', 'Recursion matches the definition of a tree directly.', 'Any total over all nodes: count, sum, maximum.'),
    N(11, 'An empty subtree has no nodes.', 'This base case ends the recursion at every missing child.', 'Returning 0 adds nothing to the caller’s total.', 'Zero is the natural value for "nothing here".', 'The base case of every counting recursion.'),
    N(12, 'Counts this node plus everything in both subtrees.', 'Every node is reached once through its parent, so none is missed or counted twice.', 'The two calls finish before the sum is returned.', 'Visiting every node is what makes this O(n).', 'Postorder totals over a tree.'),
    N(14, 'Returns the size of the whole tree.', 'The whole tree is the subtree under the root.', 'count(root) visits all nodes.', 'One call answers the question.', 'Kicking off a recursive helper.'),
  ],
  complexity: { time: 'O(n)', space: 'O(log n)', reason: 'Every node is visited once and every missing child costs one quick call. A complete tree has height about log₂ n, so the call stack stays that deep.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const frames: number[] = [];
    const done: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited: done, waiting: topFirst(frames), output: [[done.length]] });
    t.emit('define', 10, 'count(node) is defined: it returns the size of one subtree.', pic(null));
    const count = (id: number | null): number => {
      if (id === null) {
        t.emit('base', 11, 'count(null): an empty subtree has 0 nodes.', pic(frames[frames.length - 1] ?? null));
        return 0;
      }
      frames.push(id);
      t.emit('enter', 11, `count(${w.label(id)}): a real node. The waiting row is the call stack.`, pic(id));
      const l = count(w.left(id));
      const r = count(w.right(id));
      done.push(id);
      frames.pop();
      t.emit('sum', 12, `${w.label(id)}: 1 + ${S(l)} (left) + ${S(r)} (right) = ${S(1 + l + r)}.`, pic(id), [['size', 1 + l + r]]);
      return 1 + l + r;
    };
    t.emit('call', 14, `Count the subtree under the root, ${w.label(w.root)}.`, pic(w.root));
    const n = count(w.root);
    t.emit('return', 14, `The tree has ${S(n)} node(s).`, pic(null), [['answer', n]]);
    return n;
  },
};

export const treeCountComplete: AlgorithmDef<TreeIn, number> = {
  id: 'tree-count-complete',
  title: 'Count nodes in a complete binary tree',
  source: credit(263, 'Count total nodes in a complete BT', 335, 'count-total-nodes-in-a-complete-bt'),
  family: 'tree',
  catalogueIds: ['t0263'],
  optimalName: 'Compare the edge heights',
  approaches: [countBrute],
  fields: [{ ...treeField, hint: 'A complete tree: every level full except perhaps the last, which fills from the left, so no null comes before a value. E.g. 40, -7, 15, 3, 22, 8. Up to 15 nodes, -99 to 99.' }],
  limits: '1–15 nodes, each from -99 to 99, and the tree must be complete (no gap before the last node in level order). (The original allows up to 50,000 nodes with values up to 100,000 in size.)',
  parse(raw) {
    const tree = parseTree(raw, { min: 1 });
    if (!tree.ok) return tree;
    const gap = tree.input.indexOf(null);
    if (gap >= 0) return err('tree', `Slot ${S(gap)} is empty but a later slot holds a node, so the tree is not complete. Fill the levels from the left with no gaps.`);
    return { ok: true as const, input: { tree: tree.input } };
  },
  generate(rand) {
    const n = rand() < 0.3 ? [1, 3, 7, 15][randInt(rand, 0, 3)] ?? 7 : randInt(rand, 1, 15);
    return { tree: Array.from({ length: n }, () => S(randInt(rand, -99, 99))).join(', ') };
  },
  listing: solveFn(
    'tree',
    BUILD,
    `  function count(node) {
    if (node === null) return 0;
    let lh = 0;
    for (let n = node; n !== null; n = n.left) lh++;
    let rh = 0;
    for (let n = node; n !== null; n = n.right) rh++;
    if (lh === rh) return 2 ** lh - 1;
    return 1 + count(node.left) + count(node.right);
  }
  return count(root);`,
  ),
  syntaxLines: [BUILD_BRACE, 18, 20],
  notes: [
    fnNote('returns how many nodes a complete binary tree has, without visiting most of them'),
    ...buildNotes(2),
    N(10, 'Defines count, which returns the size of one complete subtree.', 'Every subtree of a complete tree is itself complete, so the same trick works at every level.', 'Each call either answers with a formula or splits into its two subtrees.', 'Recursion keeps the shortcut and the fallback in one small function.', 'Divide and conquer on trees with a known shape.'),
    N(11, 'An empty subtree has no nodes.', 'Below a node with a single child, one side is empty.', 'Returning 0 adds nothing to the caller’s total.', 'Zero is the natural value for "nothing here".', 'The base case of every counting recursion.'),
    N(12, 'lh will be the length of the leftmost path.', 'In a complete tree the leftmost path reaches the deepest level.', 'It starts at 0 and counts nodes on the way down.', 'Counting nodes (not edges) makes the formula on line 16 come out right.', 'Measuring the height of a complete tree.'),
    N(13, 'Walks down the left edge, counting nodes.', 'That is the full height of this subtree.', 'n follows left pointers until it falls off the tree.', 'Only one path is walked: O(height), not O(size).', 'Measuring depth along one edge.'),
    N(14, 'rh will be the length of the rightmost path.', 'Comparing it with lh tells whether the last level is full.', 'It starts at 0 like lh.', 'The same measure on the other edge.', 'Measuring the height of a complete tree.'),
    N(15, 'Walks down the right edge, counting nodes.', 'In a complete tree the rightmost path is either as deep as the leftmost one or one shorter.', 'n follows right pointers until it falls off the tree.', 'Again one path: O(height).', 'Measuring depth along one edge.'),
    N(16, 'Equal edges mean a perfect tree: return 2^lh − 1 at once.', 'If both edges are equally deep, every level is full, and a full tree of lh levels has exactly 2^lh − 1 nodes.', '** is the power operator; no node below is visited.', 'This shortcut is what makes the method fast.', 'Counting a perfect binary tree with a formula.'),
    N(17, 'Otherwise count the root and both subtrees.', 'At least one of the two subtrees is perfect, so one of the two calls ends right away at line 16.', 'Only one path of calls goes deep, so there are about log n calls, each costing O(log n) for its edge walks.', 'Falling back to splitting only where the shape is not perfect gives O(log² n).', 'Recursing only where a shortcut does not apply.'),
    N(19, 'Returns the size of the whole tree.', 'The whole tree is the subtree under the root.', 'count(root) does the work.', 'One call answers the question.', 'Kicking off a recursive helper.'),
  ],
  complexity: { time: 'O(log² n)', space: 'O(log n)', reason: 'Each call walks two edges of length up to log n. Only one subtree per level can be imperfect, so at most about log n calls go further. The call stack holds at most log n frames.' },
  run({ tree }, t) {
    const w = traceBuild(t, tree);
    const frames: number[] = [];
    const seen: number[] = [];
    const pic = (current: number | null, walked: number[] = []) => w.viz({ current, visited: [...seen, ...walked], waiting: topFirst(frames), output: [walked.map((x) => w.val(x))] });
    t.emit('define', 10, 'count(node) is defined: it returns the size of one complete subtree.', pic(null));
    const count = (id: number | null): number => {
      if (id === null) {
        t.emit('base', 11, 'count(null): an empty subtree has 0 nodes.', pic(frames[frames.length - 1] ?? null));
        return 0;
      }
      frames.push(id);
      seen.push(id);
      t.emit('enter', 11, `count(${w.label(id)}): a real node. The waiting row is the call stack.`, pic(id));
      t.emit('lh', 12, 'lh = 0: measure the left edge.', pic(id), [['lh', 0]]);
      const left: number[] = [];
      for (let n: number | null = id; n !== null; n = w.left(n)) left.push(n);
      t.emit('lh', 13, `Down the left edge: ${left.map((x) => S(w.val(x))).join(' → ')}, so lh = ${S(left.length)}. The output row shows the path walked.`, pic(id, left), [['lh', left.length]]);
      t.emit('rh', 14, 'rh = 0: measure the right edge.', pic(id), [['rh', 0]]);
      const right: number[] = [];
      for (let n: number | null = id; n !== null; n = w.right(n)) right.push(n);
      t.emit('rh', 15, `Down the right edge: ${right.map((x) => S(w.val(x))).join(' → ')}, so rh = ${S(right.length)}.`, pic(id, right), [['rh', right.length]]);
      const lh = left.length;
      if (lh === right.length) {
        const size = 2 ** lh - 1;
        t.emit('perfect', 16, `lh = rh = ${S(lh)}: this subtree is perfect, so it has 2^${S(lh)} − 1 = ${S(size)} node(s), with no further visits.`, pic(id), [['size', size]]);
        frames.pop();
        return size;
      }
      t.emit('perfect', 16, `lh = ${S(lh)} but rh = ${S(right.length)}: the last level is not full here.`, pic(id));
      t.emit('split', 17, `Count ${w.label(id)} plus its two subtrees.`, pic(id));
      const l = count(w.left(id));
      const r = count(w.right(id));
      frames.pop();
      t.emit('sum', 17, `${w.label(id)}: 1 + ${S(l)} + ${S(r)} = ${S(1 + l + r)}.`, pic(id), [['size', 1 + l + r]]);
      return 1 + l + r;
    };
    t.emit('call', 19, `Count the tree from the root, ${w.label(w.root)}.`, pic(w.root));
    const n = count(w.root);
    t.emit('return', 19, `The tree has ${S(n)} node(s).`, pic(null), [['answer', n]]);
    return n;
  },
  oracle: ({ tree }) => tree.filter((v) => v !== null).length,
  format: S,
  teaching: {
    statement: 'Given a complete binary tree (every level full except possibly the last, whose nodes sit as far left as possible), return how many nodes it has. Aim to do better than visiting every node.',
    inputFormat: 'The tree level by level, e.g. 40, -7, 15, 3, 22, 8. Because the tree is complete, there is never a null before the last value.',
    outputFormat: 'One number: the count of nodes.',
    intuition: 'Walk down the leftmost edge and the rightmost edge. If they are equally long, the tree is perfect and has 2^h − 1 nodes: no need to look inside. If not, split at the root; one of the two halves is always perfect, so only one side keeps going deep.',
    bruteForce: 'Count every node with a recursive walk: 1 + count(left) + count(right). Works for any tree, O(n) time.',
    optimal: 'At each node compare the left-edge and right-edge heights. Equal: return 2^h − 1. Different: 1 + count(left) + count(right). About log n calls, each with O(log n) edge walking: O(log² n).',
    edgeCases: ['A single node: both edges have length 1, so the answer is 2^1 − 1 = 1.', 'A perfect tree (1, 3, 7 or 15 nodes): the answer comes from the formula at the root.', 'A last level with one node: the root’s edges differ, and the right subtree is perfect but one level shorter.'],
    mistakes: ['Counting edges instead of nodes for the heights, which makes the formula 2^h − 1 off by a level.', 'Measuring only the left height of each child and comparing those, without handling a null child.', 'Using this trick on a tree that is not complete, where equal edge heights do not mean a full tree.'],
    hints: ['How many nodes does a perfect tree of height h have?', 'How can you tell in O(h) whether a complete tree is perfect?', 'If the whole tree is not perfect, what can you say about its two subtrees?'],
    interview: 'Start from the O(n) count, then point out the unused fact that the tree is complete. Explain why one subtree is always perfect, which bounds the calls at O(log n). A binary search over the last level is another O(log² n) solution.',
  },
  examples: [
    { name: 'Last level half full', raw: { tree: '40, -7, 15, 3, 22, 8' }, why: 'The root’s edges differ; its left subtree is perfect and its right subtree has an empty child.' },
    { name: 'Perfect tree', raw: { tree: '5, 9, -1, 0, 4, 12, 6' }, why: 'Both edges are 3 long, so 2^3 − 1 = 7 with no further visits.' },
    { name: 'Single node', raw: { tree: '13' }, why: 'The smallest tree: both edges have length 1.' },
    { name: 'Twelve nodes', raw: { tree: '-20, 14, 3, 8, -6, 31, 0, 17, 2, -11, 9, 4' }, why: 'The split goes two levels deep before every part is perfect.' },
  ],
};
