import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Pair = [number, number];

interface In {
  readonly keys: number[];
  readonly updates: Pair[];
}

const MAX_KEYS = 7;
const MAX_UPDATES = 4;
const LO = -99;
const HI = 99;

const header = solveNote(
  'builds a binary search tree from keys, applies each [old, new] update, and returns the rejected-update messages followed by the inorder and preorder listings',
  'keys and updates',
  'Plain functions over small node objects { key, left, right }; the helpers sit beside solve so each step of a search is visible.',
  'Renaming an entry in an ordered index (a sorted price list, a symbol table) when the new name may belong somewhere else in the order.',
);

function parseUpdates(raw: string | undefined): Parsed<Pair[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('updates', 'Type at least one update: two whole numbers "old new" per line (or separated by ";").');
  if (lines.length > MAX_UPDATES) return err('updates', `${S(lines.length)} updates is over the limit of ${S(MAX_UPDATES)} here.`);
  const out: Pair[] = [];
  for (const [i, line] of lines.entries()) {
    const xs = line.split(/[\s,]+/);
    if (xs.length !== 2 || !xs.every((x) => /^-?\d+$/.test(x))) return err('updates', `Update ${S(i + 1)} ("${line}") should be two whole numbers: the old key and the new key.`);
    const a = Number(xs[0]);
    const b = Number(xs[1]);
    if (a < LO || a > HI || b < LO || b > HI) return err('updates', `Update ${S(i + 1)}: keys must be from ${S(LO)} to ${S(HI)}.`);
    out.push([a, b]);
  }
  return { ok: true, input: out };
}

/** Independent check: index arrays, a Set for membership, and the successor node physically moved into place. */
function simulate(keys: number[], updates: Pair[]): string {
  const key: number[] = [];
  const L: number[] = [];
  const R: number[] = [];
  let root = -1;
  const present = new Set<number>();
  const add = (k: number): void => {
    const id = key.length;
    key.push(k);
    L.push(-1);
    R.push(-1);
    present.add(k);
    if (root === -1) {
      root = id;
      return;
    }
    let at = root;
    for (;;) {
      const side = k < (key[at] ?? 0) ? L : R;
      const next = side[at] ?? -1;
      if (next === -1) {
        side[at] = id;
        return;
      }
      at = next;
    }
  };
  const relink = (par: number, old: number, by: number): void => {
    if (par === -1) root = by;
    else if (L[par] === old) L[par] = by;
    else R[par] = by;
  };
  const del = (k: number): void => {
    present.delete(k);
    let par = -1;
    let at = root;
    while ((key[at] ?? 0) !== k) {
      par = at;
      at = k < (key[at] ?? 0) ? (L[at] ?? -1) : (R[at] ?? -1);
    }
    const l = L[at] ?? -1;
    const r = R[at] ?? -1;
    if (l === -1 || r === -1) {
      relink(par, at, l === -1 ? r : l);
      return;
    }
    let sPar = at;
    let s = r;
    while ((L[s] ?? -1) !== -1) {
      sPar = s;
      s = L[s] ?? -1;
    }
    if (sPar !== at) {
      L[sPar] = R[s] ?? -1;
      R[s] = r;
    }
    L[s] = l;
    relink(par, at, s);
  };
  for (const k of keys) add(k);
  const msgs: string[] = [];
  for (const [a, b] of updates) {
    if (!present.has(a)) msgs.push('NOT FOUND');
    else if (a === b) continue;
    else if (present.has(b)) msgs.push('EXISTS');
    else {
      del(a);
      add(b);
    }
  }
  const ino: number[] = [];
  const pre: number[] = [];
  const stack: number[] = [];
  let cur = root;
  while (cur !== -1 || stack.length > 0) {
    while (cur !== -1) {
      pre.push(key[cur] ?? 0);
      stack.push(cur);
      cur = L[cur] ?? -1;
    }
    const top = stack.pop() ?? -1;
    ino.push(key[top] ?? 0);
    cur = R[top] ?? -1;
  }
  return [...msgs, `INORDER: ${ino.join(' ')}`, `PREORDER: ${pre.join(' ')}`].join(' | ');
}

interface KNode {
  readonly key: number;
  readonly left: KNode | null;
  readonly right: KNode | null;
}

const asNode = (x: unknown): KNode | null => (x !== null && typeof x === 'object' && 'key' in x ? (x as KNode) : null);

function picture(v: Vars): Viz {
  const top = asNode(v['root']) ?? asNode(v['node']);
  const nodes: Array<{ id: number; value: number; left: number | null; right: number | null }> = [];
  const ids = new Map<number, number>();
  const q: KNode[] = top === null ? [] : [top];
  for (let h = 0; h < q.length; h++) {
    const t = q[h];
    if (t === undefined) break;
    ids.set(t.key, h);
    if (t.left !== null) q.push(t.left);
    if (t.right !== null) q.push(t.right);
  }
  for (const t of q) nodes.push({ id: ids.get(t.key) ?? 0, value: t.key, left: t.left === null ? null : (ids.get(t.left.key) ?? null), right: t.right === null ? null : (ids.get(t.right.key) ?? null) });
  const focus = asNode(v['cur']) ?? asNode(v['s']) ?? asNode(v['node']);
  const current = focus === null ? null : (ids.get(focus.key) ?? null);
  const output: number[][] = [];
  for (const name of ['ino', 'pre', 'acc']) {
    const arr = v[name];
    if (Array.isArray(arr)) output.push(arr.filter((x): x is number => typeof x === 'number'));
  }
  return { kind: 'tree', nodes, root: top === null ? null : 0, current, visited: [], queue: [], output };
}

export const updateAKeyInABst = problem<In, string>({
  id: 'update-a-key-in-a-bst',
  title: 'Update a Key in a BST',
  source: restCredit(1476, 'Update a Key in a BST', [tufPage('update-a-key-in-a-bst', 'Update a Key in a BST')]),
  family: 'tree',
  catalogueIds: ['t1476'],
  fields: [
    { name: 'keys', label: 'Keys (insert order)', hint: `Distinct whole numbers from ${S(LO)} to ${S(HI)}, separated by commas. 1 to ${S(MAX_KEYS)} of them, inserted left to right.` },
    { name: 'updates', label: 'Updates', hint: `One "old new" pair per line (or separated by ";"). 1 to ${S(MAX_UPDATES)} of them, values ${S(LO)} to ${S(HI)}.` },
  ],
  limits: `1–${S(MAX_KEYS)} distinct keys and 1–${S(MAX_UPDATES)} updates, values ${S(LO)} to ${S(HI)}. (The original allows up to 200,000 keys and updates in total, values up to about ±10^9, and promises the tree height stays at most 64.)`,
  parse(raw): Parsed<In> {
    const k = intList(raw['keys'], 'keys', { min: 1, max: MAX_KEYS, lo: LO, hi: HI });
    if (!k.ok) return k;
    if (new Set(k.input).size !== k.input.length) return err('keys', 'Keys must be distinct: a BST holds each key once.');
    const u = parseUpdates(raw['updates']);
    if (!u.ok) return u;
    return { ok: true, input: { keys: k.input, updates: u.input } };
  },
  oracle({ keys, updates }) {
    return simulate(keys, updates);
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Recursive tree, membership by searching everything',
    idea: 'Build the tree with a recursive insert. For each update, decide NOT FOUND or EXISTS by visiting every node (ignoring the BST order), then delete with the textbook recursive delete and insert the new key. Correct, but each membership test costs O(n).',
    watch: ['root', 'k', 'out', 'a', 'b', 'node', 's', 'acc'],
    listing: `function solve({ keys, updates }) {
  let root = null;
  for (const k of keys) {
    root = insert(root, k);
  }
  const out = [];
  for (const [a, b] of updates) {
    if (!has(root, a)) {
      out.push('NOT FOUND');
    } else if (a !== b && has(root, b)) {
      out.push('EXISTS');
    } else if (a !== b) {
      root = insert(remove(root, a), b);
    }
  }
  out.push('INORDER: ' + walk(root, 'in', []).join(' '));
  out.push('PREORDER: ' + walk(root, 'pre', []).join(' '));
  return out.join(' | ');
}
function insert(node, k) {
  if (node === null) {
    return { key: k, left: null, right: null };
  }
  if (k < node.key) {
    node.left = insert(node.left, k);
  } else {
    node.right = insert(node.right, k);
  }
  return node;
}
function has(node, k) {
  if (node === null) {
    return false;
  }
  return node.key === k || has(node.left, k) || has(node.right, k);
}
function remove(node, k) {
  if (k < node.key) {
    node.left = remove(node.left, k);
  } else if (k > node.key) {
    node.right = remove(node.right, k);
  } else if (node.left === null) {
    return node.right;
  } else if (node.right === null) {
    return node.left;
  } else {
    let s = node.right;
    while (s.left !== null) {
      s = s.left;
    }
    node.key = s.key;
    node.right = remove(node.right, s.key);
  }
  return node;
}
function walk(node, mode, acc) {
  if (node === null) {
    return acc;
  }
  if (mode === 'pre') {
    acc.push(node.key);
  }
  walk(node.left, mode, acc);
  if (mode === 'in') {
    acc.push(node.key);
  }
  walk(node.right, mode, acc);
  return acc;
}`,
    notes: [
      header,
      N(2, 'Starts with an empty tree.', 'Keys are inserted one by one, so the tree begins with no nodes.', 'null stands for "no node".', 'A dummy root node would avoid the null case but adds a fake key.', 'Building a linked structure from nothing.'),
      N(3, 'Takes the keys in the given order.', 'Insert order decides the shape of a BST, so it must be kept.', 'for...of reads keys left to right.', 'Sorting first would build a different (chain) tree.', 'Building a tree from a sequence.'),
      N(4, 'Inserts k and keeps the (possibly new) root.', 'Inserting into an empty tree creates the root, so the result is stored back.', 'insert returns the root of the updated subtree.', 'An insert that mutates a wrapper object avoids reassigning.', 'Recursive insert returning the new subtree.'),
      N(6, 'Starts the list of output pieces.', 'Messages and the two traversals are joined at the end.', 'Each piece is pushed in order.', 'Building one string with += works but needs separator care.', 'Collecting output pieces.'),
      N(7, 'Takes each update [a, b] in order.', 'Later updates see the tree left by earlier ones.', 'Array destructuring names the old key a and the new key b.', 'Indexing updates[i][0] is longer to read.', 'Processing commands in sequence.'),
      N(8, 'Checks whether the old key a is missing.', 'An update of a key that is not there must be refused first.', 'has searches the whole tree.', 'Using the BST order would be faster (see the optimal).', 'Validating a command before applying it.'),
      N(9, 'Records NOT FOUND for this update.', 'The rules say the tree stays as it is and the message is kept.', 'push adds the message in update order.', 'Throwing would stop the remaining updates.', 'Logging a rejected command.'),
      N(10, 'Checks for a real change whose new key b is already in the tree.', 'Keys are unique, so moving a onto an existing b is refused.', 'a !== b first: an update to the same key is a silent no-op, not EXISTS.', 'Testing has(b) alone would report EXISTS for a == b.', 'Ordering the rejection rules.'),
      N(11, 'Records EXISTS for this update.', 'The tree stays as it is.', 'push adds the message in update order.', 'Silently skipping would lose the required message.', 'Logging a rejected command.'),
      N(12, 'Handles a real change: a is present and b is free.', 'Only this case changes the tree.', 'a === b falls through all branches and does nothing.', 'Deleting and re-inserting a when a == b would reshape the tree for no reason.', 'The accepted branch of a validated command.'),
      N(13, 'Deletes a, then inserts b into the result.', 'The new key may belong somewhere else in the order, so it cannot just overwrite a.', 'remove returns the new root; insert takes it and returns the root again.', 'Overwriting the key in place would break the BST order.', 'Update as delete plus insert.'),
      N(16, 'Adds the inorder listing.', 'Inorder of a BST is the keys in sorted order, a check on the order.', 'walk with mode "in" fills a fresh array.', 'A separate inorder function works the same.', 'Reporting a tree by traversal.'),
      N(17, 'Adds the preorder listing.', 'Preorder shows the shape, which inorder alone hides.', 'walk with mode "pre" fills a fresh array.', 'Level order would also show the shape but is not what is asked.', 'Reporting a tree by traversal.'),
      N(18, 'Returns all pieces joined with " | ".', 'That is the required output format.', 'join places the separator between pieces only.', 'Adding separators by hand risks a trailing one.', 'Formatting a multi-part answer.'),
      N(20, 'Declares insert, which places k into the subtree at node.', 'Recursion follows the BST order down to an empty spot.', 'It returns the subtree root so parents can relink.', 'An iterative insert with a parent pointer is the optimal version.', 'Recursive insertion into a BST.'),
      N(21, 'Checks whether this spot is empty.', 'An empty spot is where the new key belongs.', 'null means no node here.', 'Checking the child before recursing avoids the call but repeats code.', 'Base case of a recursive insert.'),
      N(22, 'Creates the new leaf with key k.', 'It becomes the child that the caller stores.', 'An object with key and two empty children.', 'A class Node would do the same with a constructor.', 'Allocating a tree node.'),
      N(24, 'Checks whether k belongs in the left subtree.', 'Smaller keys go left in a BST.', 'Compares k with this node\'s key.', 'k <= node.key would matter only for duplicates, which never occur here.', 'Following the BST order.'),
      N(25, 'Inserts into the left subtree and relinks it.', 'The left subtree may have been empty and now holds the new leaf.', 'The returned subtree root is stored as node.left.', 'Mutating only when null saves a write but needs a second check.', 'Recursive relinking.'),
      N(27, 'Inserts into the right subtree and relinks it.', 'Larger keys go right in a BST.', 'The returned subtree root is stored as node.right.', 'Same as the left side, mirrored.', 'Recursive relinking.'),
      N(29, 'Returns this subtree\'s root, unchanged.', 'Only a descendant changed; this node stays on top.', 'The caller stores it back where it was.', 'Returning nothing would need a different relinking scheme.', 'Recursive insert returning the subtree.'),
      N(31, 'Declares has, which reports whether k appears anywhere under node.', 'This brute force ignores the BST order on purpose.', 'It checks the node, then both subtrees.', 'Following the order (go left or right) is the optimal search.', 'Exhaustive search of a tree.'),
      N(32, 'Checks for an empty subtree.', 'An empty subtree holds no keys.', 'null means no node.', 'Testing children before recursing avoids the call.', 'Base case of a tree search.'),
      N(33, 'Answers false for an empty subtree.', 'k cannot be found where there is nothing.', 'Returned to the caller, which may try the other side.', 'Returning undefined would be falsy but unclear.', 'Base case value.'),
      N(35, 'Answers true if this node or either subtree holds k.', 'k may be anywhere when the order is not used.', '|| stops at the first true, so search ends early on a hit.', 'Going only left or right by comparing keys is the faster search.', 'Short-circuit search of both subtrees.'),
      N(37, 'Declares remove, which deletes k from the subtree at node and returns the new subtree root.', 'Deleting may replace the top node, so the caller relinks the result.', 'k is known to be present, so the search always finds it.', 'An iterative delete with parent pointers is the optimal version.', 'Recursive deletion from a BST.'),
      N(38, 'Checks whether k lies in the left subtree.', 'Smaller keys are on the left.', 'Compares k with node.key.', 'Using the order here is safe because k is present.', 'Following the BST order to the node.'),
      N(39, 'Deletes from the left subtree and relinks it.', 'The left subtree\'s root may change.', 'The returned root is stored as node.left.', 'Returning early here is not possible: this node stays.', 'Recursive relinking after deletion.'),
      N(40, 'Checks whether k lies in the right subtree.', 'Larger keys are on the right.', 'Runs only when k is not smaller.', 'The final else branch handles k === node.key.', 'Following the BST order to the node.'),
      N(41, 'Deletes from the right subtree and relinks it.', 'The right subtree\'s root may change.', 'The returned root is stored as node.right.', 'Mirrors line 39.', 'Recursive relinking after deletion.'),
      N(42, 'Handles the node to delete when it has no left child.', 'Its right subtree (maybe empty) can take its place directly.', 'Reached only when k === node.key.', 'Checking the leaf case separately is not needed: right is then null.', 'Deleting a node with at most one child.'),
      N(43, 'Returns the right subtree in place of the deleted node.', 'Every key there is larger than the parent\'s side requires, so order holds.', 'The caller stores it where the node was.', 'Copying keys up instead would move more data.', 'Splicing out a node.'),
      N(44, 'Handles the node to delete when it has no right child.', 'Its left subtree can take its place.', 'Reached when the left child exists but the right does not.', 'Merging these two cases needs a ternary.', 'Deleting a node with one child.'),
      N(45, 'Returns the left subtree in place of the deleted node.', 'All its keys sit on the correct side of the parent.', 'The caller stores it where the node was.', 'Searching for the predecessor is not needed here.', 'Splicing out a node.'),
      N(47, 'Starts looking for the inorder successor in the right subtree.', 'The node has two children; the rules say the successor replaces it.', 'The successor is the smallest key on the right.', 'Using the predecessor would give a different tree shape.', 'Finding the successor of a two-child node.'),
      N(48, 'Keeps going left while possible.', 'The smallest key in a subtree is its leftmost node.', 'Stops at a node with no left child.', 'A recursive min function does the same.', 'Walking to the minimum of a BST.'),
      N(49, 'Moves s one step left.', 'A smaller key is still available.', 'A plain step, s = s.left.', 'Tracking the parent here would allow relinking without a second delete.', 'Descending to the leftmost node.'),
      N(51, 'Copies the successor\'s key into this node.', 'This node now plays the successor\'s role; the shape matches replacing it.', 'Only the key moves; the children stay.', 'Moving the successor node itself gives the same shape with more relinking.', 'Delete by copying the successor.'),
      N(52, 'Removes the successor\'s old node from the right subtree.', 'Its key now lives here, so the original copy must go.', 'The successor has no left child, so this is the easy case below.', 'Relinking the successor\'s right child by hand avoids the second search.', 'Finishing a two-child deletion.'),
      N(54, 'Returns this subtree\'s root.', 'The node stayed (only a descendant or its key changed).', 'The caller stores it back.', 'Returning nothing would need parent pointers.', 'Recursive delete returning the subtree.'),
      N(56, 'Declares walk, which appends the keys under node to acc in preorder or inorder.', 'One function serves both listings, chosen by mode.', 'acc is shared by all calls and returned at the end.', 'Two separate functions would be clearer but longer.', 'Depth-first traversal with an accumulator.'),
      N(57, 'Checks for an empty subtree.', 'Nothing to list there.', 'null means no node.', 'Testing children before recursing avoids the call.', 'Base case of a traversal.'),
      N(58, 'Returns the list unchanged for an empty subtree.', 'The caller continues with its own work.', 'acc is the same array the caller holds.', 'Returning nothing also works since acc is shared.', 'Base case value.'),
      N(60, 'Checks whether this is the preorder walk.', 'Preorder lists a node before its subtrees.', 'mode is "pre" or "in".', 'A boolean flag would work as well.', 'Choosing the visit point.'),
      N(61, 'Lists this node\'s key before its children (preorder).', 'Preorder puts the parent first.', 'push appends to the shared list.', 'Collecting both orders in one walk is the optimal version.', 'The preorder visit of a node.'),
      N(63, 'Walks the left subtree.', 'Both orders visit the left subtree before the right one.', 'The same acc collects its keys.', 'An explicit stack avoids recursion depth limits.', 'Recursing into the left child.'),
      N(64, 'Checks whether this is the inorder walk.', 'Inorder lists a node between its subtrees.', 'mode is "in" here.', 'A boolean flag would work as well.', 'Choosing the visit point.'),
      N(65, 'Lists this node\'s key between its subtrees (inorder).', 'In a BST this yields sorted order.', 'push appends to the shared list.', 'Sorting the keys instead would not check the tree.', 'The inorder visit of a node.'),
      N(67, 'Walks the right subtree.', 'Right comes last in both orders.', 'The same acc collects its keys.', 'An explicit stack avoids recursion depth limits.', 'Recursing into the right child.'),
      N(68, 'Returns the filled list.', 'The top-level caller joins it into text.', 'acc has every key under node in the chosen order.', 'Returning a fresh concatenation per call copies too much.', 'Returning an accumulator.'),
    ],
    complexity: { time: 'O((n + q) · n)', space: 'O(n)', reason: 'Each membership test visits every node (O(n)) and there are up to two per update; inserts and deletes follow one path. The tree holds n nodes and recursion uses up to its height.' },
  },
  optimal: {
    name: 'Iterative search, insert and delete along one path',
    idea: 'Use the BST order everywhere: membership walks one root-to-leaf path, insert walks to the empty spot with a parent pointer, delete finds the node and its parent, swaps in the inorder successor\'s key when there are two children, and splices out the node that is left with at most one child. Each update costs O(h), and the height is promised to stay at most 64.',
    watch: ['root', 'k', 'out', 'a', 'b', 'ino', 'pre', 'node', 'cur', 'fresh', 'parent', 'sp', 's', 'child'],
    listing: `function solve({ keys, updates }) {
  let root = null;
  for (const k of keys) {
    root = insert(root, k);
  }
  const out = [];
  for (const [a, b] of updates) {
    if (!find(root, a)) {
      out.push('NOT FOUND');
    } else if (a !== b && find(root, b)) {
      out.push('EXISTS');
    } else if (a !== b) {
      root = insert(remove(root, a), b);
    }
  }
  const ino = [];
  const pre = [];
  collect(root, ino, pre);
  out.push('INORDER: ' + ino.join(' '));
  out.push('PREORDER: ' + pre.join(' '));
  return out.join(' | ');
}
function find(node, k) {
  let cur = node;
  while (cur !== null && cur.key !== k) {
    cur = k < cur.key ? cur.left : cur.right;
  }
  return cur !== null;
}
function insert(node, k) {
  const fresh = { key: k, left: null, right: null };
  if (node === null) {
    return fresh;
  }
  let parent = null;
  let cur = node;
  while (cur !== null) {
    parent = cur;
    cur = k < cur.key ? cur.left : cur.right;
  }
  if (k < parent.key) {
    parent.left = fresh;
  } else {
    parent.right = fresh;
  }
  return node;
}
function remove(node, k) {
  let parent = null;
  let cur = node;
  while (cur.key !== k) {
    parent = cur;
    cur = k < cur.key ? cur.left : cur.right;
  }
  if (cur.left !== null && cur.right !== null) {
    let sp = cur;
    let s = cur.right;
    while (s.left !== null) {
      sp = s;
      s = s.left;
    }
    cur.key = s.key;
    parent = sp;
    cur = s;
  }
  const child = cur.left !== null ? cur.left : cur.right;
  if (parent === null) {
    return child;
  }
  if (parent.left === cur) {
    parent.left = child;
  } else {
    parent.right = child;
  }
  return node;
}
function collect(node, ino, pre) {
  if (node === null) {
    return;
  }
  pre.push(node.key);
  collect(node.left, ino, pre);
  ino.push(node.key);
  collect(node.right, ino, pre);
}`,
    notes: [
      header,
      N(2, 'Starts with an empty tree.', 'Keys are inserted one by one, so the tree begins with no nodes.', 'null stands for "no node".', 'A dummy root node would avoid the null case but adds a fake key.', 'Building a linked structure from nothing.'),
      N(3, 'Takes the keys in the given order.', 'Insert order decides the shape, so it must be kept.', 'for...of reads keys left to right.', 'Sorting first would build a different tree.', 'Building a tree from a sequence.'),
      N(4, 'Inserts k and keeps the root.', 'The first insert creates the root, so the result is stored back.', 'insert returns the root of the whole tree.', 'A wrapper object holding root avoids reassigning.', 'Insert returning the root.'),
      N(6, 'Starts the list of output pieces.', 'Messages and the two traversals are joined at the end.', 'Each piece is pushed in order.', 'Building one string with += needs separator care.', 'Collecting output pieces.'),
      N(7, 'Takes each update [a, b] in order.', 'Later updates see the tree left by earlier ones.', 'Destructuring names the old key a and the new key b.', 'Indexing updates[i][0] is longer to read.', 'Processing commands in sequence.'),
      N(8, 'Checks whether the old key a is missing.', 'The rules check "old not present" before anything else.', 'find follows one path down the tree.', 'Searching every node works but costs O(n).', 'Validating a command before applying it.'),
      N(9, 'Records NOT FOUND for this update.', 'The tree stays as it is and the message is kept.', 'push adds it in update order.', 'Throwing would stop later updates.', 'Logging a rejected command.'),
      N(10, 'Checks for a real change whose new key b is already present.', 'Keys are unique, so the update is refused.', 'a !== b first: an update to the same key does nothing and prints nothing.', 'Checking find(b) alone would report EXISTS for a == b.', 'Ordering the rejection rules.'),
      N(11, 'Records EXISTS for this update.', 'The tree stays as it is.', 'push adds it in update order.', 'Skipping silently would lose the required message.', 'Logging a rejected command.'),
      N(12, 'Handles a real change: a present, b free.', 'Only this branch changes the tree.', 'When a === b no branch runs and nothing happens.', 'Re-inserting a would reshape the tree for no reason.', 'The accepted branch of a validated command.'),
      N(13, 'Deletes a, then inserts b.', 'b may belong elsewhere in the order, so a cannot simply be overwritten.', 'remove returns the root; insert takes it and returns the root again.', 'Overwriting the key in place would break the BST order.', 'Update as delete plus insert.'),
      N(16, 'Starts the inorder list.', 'Inorder of a BST is the sorted keys.', 'Filled by collect.', 'A separate walk per order costs a second traversal.', 'Preparing traversal output.'),
      N(17, 'Starts the preorder list.', 'Preorder shows the shape of the tree.', 'Filled by the same collect call.', 'Level order would also show the shape but is not asked.', 'Preparing traversal output.'),
      N(18, 'Fills both lists in one walk.', 'Each node is visited once for both orders.', 'collect pushes to pre before and to ino between the subtrees.', 'Two walks give the same lists with twice the calls.', 'One traversal, two outputs.'),
      N(19, 'Adds the inorder listing.', 'It is the second-to-last piece of the output.', 'Keys joined with single spaces after the label.', 'Template strings would read the same.', 'Formatting a traversal.'),
      N(20, 'Adds the preorder listing.', 'It is the last piece of the output.', 'Keys joined with single spaces after the label.', 'Template strings would read the same.', 'Formatting a traversal.'),
      N(21, 'Returns all pieces joined with " | ".', 'That is the required output format.', 'join puts the separator between pieces only.', 'Adding separators by hand risks a trailing one.', 'Formatting a multi-part answer.'),
      N(23, 'Declares find, which reports whether k is in the tree under node.', 'The BST order points to the only place k could be.', 'It walks one path, never both sides.', 'A recursive version is equally short.', 'Searching a BST.'),
      N(24, 'Starts the walk at the given node.', 'cur moves down; node stays as the starting point.', 'A plain copy of the reference.', 'Reusing the parameter works but hides the intent.', 'A moving pointer for a tree walk.'),
      N(25, 'Keeps going while there is a node and it is not k.', 'Stop when k is found or the path runs out.', 'Both tests are side-effect free.', 'A for (;;) with breaks is harder to read.', 'Loop of a BST search.'),
      N(26, 'Steps left for a smaller k, right for a larger one.', 'Only that side can hold k.', 'A ternary picks the child.', 'An if/else does the same in more lines.', 'Following the BST order.'),
      N(28, 'Answers whether the walk stopped on a node.', 'Stopping on a node means its key is k.', 'cur is null only if the path ran out.', 'Returning cur itself would also be useful to callers.', 'Turning a search result into yes/no.'),
      N(30, 'Declares insert, which adds key k and returns the tree\'s root.', 'Only an empty tree gets a new root; otherwise the root stays.', 'It walks to the empty spot with a parent pointer.', 'Recursion does the same but uses call-stack space.', 'Iterative BST insert.'),
      N(31, 'Creates the new leaf for k.', 'It will be hung under the last node of the walk.', 'An object with key and two empty children.', 'A class Node would do the same with a constructor.', 'Allocating a tree node.'),
      N(32, 'Checks for an empty tree.', 'Then the new leaf is the whole tree.', 'node is null when nothing has been inserted.', 'A dummy root avoids this test.', 'Special case of inserting into nothing.'),
      N(33, 'Returns the new leaf as the root.', 'There is nothing to attach it to.', 'The caller stores it as root.', 'Throwing would wrongly forbid the first insert.', 'Base case of insertion.'),
      N(35, 'Starts with no parent above the walk.', 'The last real node seen becomes the new leaf\'s parent.', 'parent trails one step behind cur.', 'Checking children before stepping avoids the trailing pointer.', 'A trailing pointer for relinking.'),
      N(36, 'Starts the walk at the root.', 'Every insert begins its search from the top.', 'cur moves down the tree.', 'Using node directly would lose the root to return.', 'A moving pointer for a tree walk.'),
      N(37, 'Keeps walking until it falls off the tree.', 'The empty spot reached is where k belongs.', 'cur becomes null exactly at that spot.', 'Stopping one step earlier needs two child tests.', 'Descending to an empty spot.'),
      N(38, 'Remembers the current node as the parent.', 'When cur becomes null, parent is the node to attach to.', 'A plain copy before stepping down.', 'Not tracking it would mean searching again.', 'Advancing a trailing pointer.'),
      N(39, 'Steps left for a smaller k, right for a larger one.', 'The BST order decides the only valid place.', 'A ternary picks the child.', 'Keys are distinct, so ties never happen.', 'Following the BST order.'),
      N(41, 'Checks which side of the parent the new key goes.', 'The same comparison that chose the last step.', 'Compares k with parent.key.', 'Remembering the last direction in a variable also works.', 'Choosing the attachment side.'),
      N(42, 'Hangs the new leaf on the parent\'s left.', 'k is smaller than the parent\'s key.', 'A single pointer write.', 'Recursion would do this write on its way back.', 'Linking a new node.'),
      N(44, 'Hangs the new leaf on the parent\'s right.', 'k is larger than the parent\'s key.', 'A single pointer write.', 'Mirrors line 42.', 'Linking a new node.'),
      N(46, 'Returns the unchanged root.', 'The new key went below an existing node.', 'The caller stores it back as root.', 'Returning nothing would need special-casing the first insert.', 'Insert returning the root.'),
      N(48, 'Declares remove, which deletes key k (known to be present) and returns the tree\'s root.', 'Deleting the root changes which node is on top.', 'It finds the node and its parent, then splices.', 'A recursive delete is the brute version.', 'Iterative BST deletion.'),
      N(49, 'Starts with no parent above the target.', 'If the target is the root, parent stays null.', 'parent trails one step behind cur.', 'Parent pointers stored in nodes would avoid this.', 'A trailing pointer for relinking.'),
      N(50, 'Starts the search at the root.', 'k is present, so the search will find it.', 'cur moves down the tree.', 'Using node directly would lose the root.', 'A moving pointer for a tree walk.'),
      N(51, 'Walks until cur holds k.', 'k is known to be present, so no null check is needed.', 'Stops on the node to delete.', 'Adding cur !== null would be a safe guard for unknown keys.', 'Searching a BST for a node.'),
      N(52, 'Remembers the current node as the parent.', 'The target\'s parent must be relinked later.', 'A plain copy before stepping down.', 'Searching again later would cost another path.', 'Advancing a trailing pointer.'),
      N(53, 'Steps left for a smaller k, right for a larger one.', 'Only that side can hold k.', 'A ternary picks the child.', 'An if/else does the same in more lines.', 'Following the BST order.'),
      N(55, 'Checks whether the target has two children.', 'Such a node cannot be spliced out directly.', 'Both child pointers are non-null.', 'Checking zero and one child first works too.', 'The hard case of BST deletion.'),
      N(56, 'Starts the successor\'s parent at the target.', 'If the successor is the target\'s right child, the target is its parent.', 'sp trails s down the left spine.', 'Searching for the successor\'s parent later costs another walk.', 'A trailing pointer for the successor.'),
      N(57, 'Starts at the target\'s right child.', 'The inorder successor is the smallest key on the right.', 's will walk to the leftmost node.', 'Using the predecessor (largest on the left) gives a different shape.', 'Finding the inorder successor.'),
      N(58, 'Keeps going left while possible.', 'The leftmost node holds the smallest key.', 'Stops at a node with no left child.', 'A recursive min function does the same.', 'Walking to the minimum of a subtree.'),
      N(59, 'Remembers s as the successor\'s parent.', 'It will be relinked when the successor is removed.', 'A plain copy before stepping down.', 'Not tracking it means a second search.', 'Advancing a trailing pointer.'),
      N(60, 'Moves s one step left.', 'A smaller key is still available.', 'A plain step, s = s.left.', 'Nothing else finds the minimum faster in a plain BST.', 'Descending to the leftmost node.'),
      N(62, 'Copies the successor\'s key into the target.', 'The target now holds the next larger key, so the order stays correct.', 'Only the key moves; the target keeps its children.', 'Moving the successor node itself gives the same shape with more relinking.', 'Delete by copying the successor.'),
      N(63, 'Makes the successor\'s parent the node to relink.', 'Now the successor\'s old node is the one to remove.', 'A plain copy, parent = sp.', 'Calling remove again would search the right subtree a second time.', 'Redirecting the splice.'),
      N(64, 'Makes the successor\'s old node the one to splice out.', 'It has no left child, so the simple case below handles it.', 'A plain copy, cur = s.', 'Handling it separately would duplicate lines 66 to 73.', 'Reducing the hard case to the easy one.'),
      N(66, 'Picks the one child (or null) that will take cur\'s place.', 'cur now has at most one child.', 'Left if it exists, otherwise right (which may be null).', 'Two branches for left and right are longer.', 'Splicing out a node with at most one child.'),
      N(67, 'Checks whether cur is the root.', 'Then there is no parent pointer to change.', 'parent is still null only when the root is removed directly.', 'A dummy parent above the root avoids this test.', 'Special case of deleting the root.'),
      N(68, 'Returns the child as the new root.', 'The old root is gone and its only child moves up.', 'The caller stores it as root.', 'Mutating a wrapper object would avoid returning.', 'Replacing the root.'),
      N(70, 'Checks whether cur hangs on the parent\'s left.', 'The same side must be relinked.', 'Compares object identity, not keys (a key may just have been copied).', 'Comparing keys can fail after the successor copy on line 62.', 'Finding which pointer to rewrite.'),
      N(71, 'Hangs the child where cur was, on the left.', 'cur is spliced out of the tree.', 'A single pointer write.', 'Recursion would do this write on the way back.', 'Splicing a node out.'),
      N(73, 'Hangs the child where cur was, on the right.', 'cur is spliced out of the tree.', 'A single pointer write.', 'Mirrors line 71.', 'Splicing a node out.'),
      N(75, 'Returns the unchanged root.', 'Only a lower node was removed.', 'The caller stores it back.', 'Returning nothing would need special-casing the root.', 'Delete returning the root.'),
      N(77, 'Declares collect, which fills the preorder and inorder lists in one walk.', 'Both listings come from one traversal.', 'pre gets the key before the subtrees, ino between them.', 'Two separate walks give the same lists with twice the calls.', 'One traversal, two outputs.'),
      N(78, 'Checks for an empty subtree.', 'Nothing to list there.', 'null means no node.', 'Testing children before recursing avoids the call.', 'Base case of a traversal.'),
      N(79, 'Stops this call for an empty subtree.', 'The caller continues with its own work.', 'A bare return; the lists are shared.', 'Returning the lists is not needed: they are shared.', 'Base case of a traversal.'),
      N(81, 'Lists this node\'s key in preorder.', 'Preorder puts the parent before its subtrees.', 'push appends to pre.', 'A separate preorder walk is the brute version.', 'The preorder visit of a node.'),
      N(82, 'Walks the left subtree.', 'Both orders visit left before right.', 'The same two lists collect its keys.', 'An explicit stack avoids recursion depth limits.', 'Recursing into the left child.'),
      N(83, 'Lists this node\'s key in inorder.', 'In a BST this gives sorted order.', 'push appends to ino, between the two subtrees.', 'Sorting the keys would not check the tree.', 'The inorder visit of a node.'),
      N(84, 'Walks the right subtree.', 'Right comes last in both orders.', 'The same two lists collect its keys.', 'An explicit stack avoids recursion depth limits.', 'Recursing into the right child.'),
    ],
    complexity: { time: 'O((n + q) · h)', space: 'O(n)', reason: 'Every insert, search and delete follows one root-to-leaf path of length at most h (promised ≤ 64); the final traversal is O(n). The tree holds n nodes.' },
  },
  teaching: {
    statement: 'Insert a list of distinct keys, left to right, into an empty binary search tree. Then apply a list of updates [old, new] in order. If old is not in the tree, note NOT FOUND and change nothing. If old equals new, do nothing and note nothing. If new is already in the tree, note EXISTS and change nothing. Otherwise delete old (a node with two children is replaced by its inorder successor) and insert new from the root. Finally report the notes, then the inorder and preorder listings.',
    inputFormat: 'keys: distinct whole numbers in insert order. updates: one "old new" pair per line.',
    outputFormat: 'The notes (NOT FOUND / EXISTS) in update order, then "INORDER: ..." and "PREORDER: ...", each listing\'s keys separated by single spaces, and all pieces joined by " | ".',
    intuition: 'An update cannot just overwrite the key: the new key may belong in a completely different part of the order. So it is a delete followed by an insert. Everything else is the BST rules: smaller keys left, larger right, and a two-child node handing its place to the smallest key on its right.',
    bruteForce: 'Recursive insert and delete, but membership tested by visiting every node: O(n) per check, O((n + q) · n) overall.',
    optimal: 'Follow the BST order for every search, insert and delete, with trailing parent pointers: O(h) per operation, O((n + q) · h) overall, with h at most 64.',
    edgeCases: ['Updating a key that is not in the tree: NOT FOUND, even if old equals new.', 'old equals new and is present: nothing happens and nothing is printed.', 'Deleting the root, including a root with two children.', 'The successor is the target\'s right child itself (it has no left subtree).', 'Negative keys follow the same order rules.'],
    mistakes: ['Overwriting old with new in place, which breaks the BST order.', 'Checking EXISTS before NOT FOUND, or printing EXISTS when old equals new.', 'Comparing keys instead of node identity when relinking after the successor\'s key was copied.', 'Using the inorder predecessor instead of the successor, which gives a different preorder.'],
    hints: ['Can the new key always stay where the old one was? Try replacing 5 by 50 in a small tree.', 'For a node with two children, which key can take its place without breaking the order on either side?'],
    interview: 'Restate the order of the three rejection rules first. Then explain update as delete plus insert, walk through the two-child delete with the successor, and note that h ≤ 64 makes each update cheap even for 200,000 operations.',
  },
  examples: [
    { name: 'Two-child root and a refusal', raw: { keys: '20, 8, 30, 25, 40, 27', updates: '20 9\n30 8\n50 1' }, why: 'Replacing the root (two children) pulls up its successor 25 from deeper in the right subtree; 30 → 8 is refused with EXISTS; 50 is NOT FOUND.' },
    { name: 'One-child and leaf deletions', raw: { keys: '10, 5, 15, 3, 18', updates: '5 12\n15 -4\n7 7' }, why: 'Deleting 5 (only a left child) and 15 (only a right child); new keys land on the left and right of their parents; 7 is not there even though old equals new.' },
    { name: 'Successor is the right child', raw: { keys: '50, 30, 70, 20, 40, 60', updates: '30 35\n40 40' }, why: 'Node 30 has two children and its successor 40 is its own right child; the second update keeps 40 and prints nothing.' },
    { name: 'Single key', raw: { keys: '-7', updates: '-7 -8' }, why: 'The smallest tree: deleting the only node empties the tree, and the new key becomes the root.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_KEYS);
    const span = rand() < 0.5 ? 15 : HI;
    const pool = new Set<number>();
    while (pool.size < n) pool.add(randInt(rand, -span, span));
    const keys = [...pool];
    const m = randInt(rand, 1, MAX_UPDATES);
    const ups: string[] = [];
    for (let i = 0; i < m; i++) {
      const a = rand() < 0.75 ? (keys[randInt(rand, 0, n - 1)] ?? 0) : randInt(rand, -span, span);
      const r = rand();
      const b = r < 0.15 ? a : r < 0.35 ? (keys[randInt(rand, 0, n - 1)] ?? 0) : randInt(rand, -span, span);
      ups.push(`${S(a)} ${S(b)}`);
    }
    return { keys: keys.join(', '), updates: ups.join('\n') };
  },
});
