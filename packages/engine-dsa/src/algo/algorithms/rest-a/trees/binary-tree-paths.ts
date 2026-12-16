import type { Parsed, Viz } from '../../../types.js';
import { err, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

/** A tree node with a level-order id, so the picture can light the node being worked on. */
interface Node {
  readonly id: number;
  readonly val: number;
  readonly left: Node | null;
  readonly right: Node | null;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: Node;
  readonly shape: ReadonlyArray<Shape>;
}

type Out = string[];

const MAX_NODES = 10;

const header = solveNote(
  'writes every root-to-leaf path as text such as "4->-2->7", leftmost leaf first',
  'root, the top node of a tree with at least one node',
  'A plain function with a recursive helper fits: the text built so far is all a call needs to know.',
  'Printing every full route through a hierarchy, such as every folder path that ends in a file, or every breadcrumb trail to a leaf page.',
);

/** Level-order ids for every node, and the flat shape used by the picture and the oracle. */
function build(root: TreeNode): In {
  const order: TreeNode[] = [];
  const queue: TreeNode[] = [root];
  while (queue.length > 0) {
    const t = queue.shift();
    if (t === undefined) break;
    order.push(t);
    if (t.left !== null) queue.push(t.left);
    if (t.right !== null) queue.push(t.right);
  }
  const ids = new Map(order.map((t, k) => [t, k] as const));
  const shape: Shape[] = order.map((t, k) => ({
    id: k,
    value: t.val,
    left: t.left === null ? null : (ids.get(t.left) ?? null),
    right: t.right === null ? null : (ids.get(t.right) ?? null),
  }));
  const make = (t: TreeNode | null): Node | null => (t === null ? null : { id: ids.get(t) ?? 0, val: t.val, left: make(t.left), right: make(t.right) });
  const top = make(root) ?? { id: 0, val: root.val, left: null, right: null };
  return { root: top, shape };
}

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const current = typeof id === 'number' ? id : null;
  const leaves = v['leaves'];
  const visited = Array.isArray(leaves) ? leaves.filter((x): x is number => typeof x === 'number') : current === null ? [] : [current];
  const leaf = v['leaf'];
  const queue = typeof leaf === 'number' ? [leaf] : [];
  const done = v['paths'];
  const output: number[][] = [[Array.isArray(done) ? done.length : 0]];
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current, visited, queue, output };
}

const fmt = (o: Out): string => `[${o.map((s) => `"${s}"`).join(', ')}]`;

export const binaryTreePaths = problem<In, Out>({
  id: 'binary-tree-paths',
  title: 'Binary Tree Paths',
  source: xCredit('x072', 'Binary Tree Paths', [
    page('TakeUForward article: "Binary Tree Paths"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/binary-tree-paths'),
    doocs(257, 'Binary Tree Paths'),
    leetcode('binary-tree-paths', 257, 'Binary Tree Paths'),
  ]),
  family: 'tree',
  catalogueIds: ['x072'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 4, -2, 9, null, 7, 1. 1 to ${S(MAX_NODES)} nodes, each -100 to 100.` },
  ],
  limits: `1–${S(MAX_NODES)} nodes, each from -100 to 100. (The original allows up to 100 nodes; ten keeps the repeated searches of the brute force readable.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: -100, hi: 100 });
    if (!t.ok) return t;
    if (t.input === null) return err('tree', 'The tree needs at least one node.');
    return { ok: true, input: build(t.input) };
  },
  oracle({ shape }) {
    const out: string[] = [];
    const stack: Array<[number, number[]]> = [[0, [shape[0]?.value ?? 0]]];
    while (stack.length > 0) {
      const top = stack.pop();
      if (top === undefined) break;
      const [id, route] = top;
      const s = shape[id];
      if (s === undefined) continue;
      if (s.left === null && s.right === null) {
        out.push(route.map(String).join('->'));
        continue;
      }
      for (const c of [s.right, s.left]) if (c !== null) stack.push([c, [...route, shape[c]?.value ?? 0]]);
    }
    return out;
  },
  format: fmt,
  pic: picture,
  brute: {
    name: 'Find the leaves, then search the tree again for each one',
    idea: 'First list the leaves (by their level-order number). Then, for each leaf, search the whole tree from the root; the search returns the text of the route on its way back up. Correct, but every leaf costs a fresh search of the tree.',
    watch: ['leaves', 'node.id', 'node.val', 'leaf', 'below', 'paths', 'text'],
    listing: `function solve({ root }) {
  const leaves = [];
  function collect(node) {
    if (node === null) {
      return;
    }
    if (node.left === null && node.right === null) {
      leaves.push(node.id);
    }
    collect(node.left);
    collect(node.right);
  }
  function find(node, leaf) {
    if (node === null) {
      return null;
    }
    if (node.id === leaf) {
      return String(node.val);
    }
    let below = find(node.left, leaf);
    if (below === null) {
      below = find(node.right, leaf);
    }
    if (below === null) {
      return null;
    }
    return node.val + '->' + below;
  }
  collect(root);
  const paths = [];
  for (const leaf of leaves) {
    const text = find(root, leaf);
    paths.push(text);
  }
  return paths;
}`,
    notes: [
      header,
      N(2, 'Creates leaves, the level-order numbers of the leaves.', 'Each leaf ends exactly one path, so the leaves decide how many answers there are.', 'Numbers (ids) are stored, not values, because two leaves may hold equal values.', 'Storing the node objects would also work; ids keep the variables panel readable.', 'Listing the targets before searching for each.'),
      N(3, 'Declares collect(node), which finds the leaves under node.', 'The searches need to know which leaves exist.', 'A depth-first walk; left before right keeps the leaves in left-to-right order.', 'Any traversal finds them; depth first gives the required order directly.', 'Gathering nodes of one kind from a tree.'),
      N(4, 'Checks for an empty spot below a node.', 'A missing child holds no leaf.', 'A comparison with null.', 'Testing children before each call would need two checks per node.', 'The base case of a recursive tree walk.'),
      N(5, 'Leaves the empty spot at once.', 'Nothing to collect there.', 'A bare return goes back to the caller.', 'collect returns nothing: it only fills leaves.', 'Ending a branch of a recursion.'),
      N(7, 'Checks whether this node is a leaf.', 'Only leaves end a root-to-leaf path.', 'Both child links must be null.', 'A node with one child is not a leaf and ends no path.', 'Spotting the end of a route in a tree.'),
      N(8, 'Records this leaf\'s level-order number.', 'Each recorded leaf will get its own search later.', 'push appends, so leaves stay in left-to-right order.', 'Recording the value instead would confuse equal-valued leaves.', 'Collecting search targets.'),
      N(10, 'Looks for leaves in the left subtree.', 'Left leaves come first in the answer.', 'A recursive call on the left child.', 'Visiting right first would reverse the answer\'s order.', 'The first branch of a depth-first walk.'),
      N(11, 'Looks for leaves in the right subtree.', 'Right leaves come after the left ones.', 'A recursive call on the right child.', 'Same call as on the left, on the other child.', 'The second branch of a depth-first walk.'),
      N(13, 'Declares find(node, leaf): the text of the route from node down to that leaf, or null.', 'The brute force rebuilds each path by searching from the root.', 'Returns a string when the leaf is below node, otherwise null.', 'Tracking parents would let each leaf walk straight up instead.', 'Searching a tree for one target and returning the route.'),
      N(14, 'Checks for an empty spot.', 'The leaf cannot be under a missing node.', 'A comparison with null.', 'Checking children before the call needs more tests.', 'The base case of a recursive search.'),
      N(15, 'Reports "not here" with null.', 'The caller will try its other side or pass null upward.', 'null means the leaf is not in this subtree.', 'An empty string would be confused with a real path.', 'Signalling a failed search.'),
      N(17, 'Checks whether this node is the leaf being searched for.', 'The route ends here when the ids match.', 'Ids are compared, so equal values do not confuse the search.', 'Comparing values would stop at the wrong leaf.', 'Recognising the target of a search.'),
      N(18, 'Starts the route text with the leaf\'s value.', 'The leaf is the last value of the path; callers put theirs in front.', 'String turns the number into text, including a minus sign.', 'Building from the root down instead is what the optimal does.', 'Building an answer on the way back up.'),
      N(20, 'Searches the left subtree for the leaf.', 'The leaf might be on the left side.', 'below holds the route text from the left child, or null.', 'Searching right first gives the same result here.', 'The first branch of a recursive search.'),
      N(21, 'Checks whether the left search failed.', 'Only then is the right side worth searching.', 'A comparison with null.', 'Searching both sides always would waste work.', 'Trying the next option after a miss.'),
      N(22, 'Searches the right subtree instead.', 'The leaf was not on the left, so it is on the right or nowhere here.', 'below is replaced by the right side\'s result.', 'A separate variable for the right side would read the same.', 'The second branch of a recursive search.'),
      N(24, 'Checks whether neither side holds the leaf.', 'Then the leaf is not under this node at all.', 'A comparison with null after both searches.', 'Building text without this check would write "null" into paths.', 'Passing a failed search upward.'),
      N(25, 'Reports "not here" to the caller.', 'This whole subtree is free of the leaf.', 'null travels up until a node finds the leaf elsewhere.', 'Throwing an error would be heavier than a plain null.', 'Signalling a failed search.'),
      N(27, 'Puts this node\'s value and an arrow in front of the route below.', 'This node sits on the route between the root and the leaf.', 'A number plus a string makes a string: "4" + "->" + "-2->7".', 'Building an array and joining it at the end avoids long repeated concatenations.', 'Assembling a route on the way back up.'),
      N(29, 'Finds every leaf, left to right.', 'The searches below need the list of leaves.', 'One walk fills leaves.', 'Searching while collecting is the optimal approach.', 'A preparation pass before the main work.'),
      N(30, 'Creates paths, the answer list of route texts.', 'One text is added per leaf.', 'Filled in the order of leaves, which is left to right.', 'Building it with leaves.map would read the same.', 'Collecting results in order.'),
      N(31, 'Takes the leaves one at a time.', 'Each leaf ends one path.', 'leaf is a level-order number from the list.', 'The loop runs once per leaf, so the work grows with the number of leaves.', 'Running one search per target.'),
      N(32, 'Searches the tree from the root for this leaf.', 'The route from the root is exactly the path wanted.', 'text is the finished path; it is never null because the leaf exists.', 'Remembering parents would make this a short climb instead of a full search.', 'Rebuilding a route by search.'),
      N(33, 'Adds this path to the answer.', 'Every leaf contributes one path.', 'push keeps the left-to-right order.', 'paths[paths.length] = text does the same.', 'Collecting results.'),
      N(35, 'Returns every path, leftmost leaf first.', 'Each leaf has been searched once.', 'A tree of one node gives one path, just its value.', 'Returning one joined string would lose the separation.', 'The end of a one-search-per-target method.'),
    ],
    complexity: { time: 'O(L × (n + h²))', space: 'O(n + h²)', reason: 'Each of the L leaves starts a search that can visit all n nodes, and the text is extended once per level on the way back, up to h² characters of copying. The leaf list holds up to n ids; the stack and the texts being built hold O(h²) characters.' },
  },
  optimal: {
    name: 'One walk that carries the text so far',
    idea: 'Walk depth first and hand each child the text of the route down to its parent. Each node adds "->" and its value. At a leaf the text is a finished path; store it and stop.',
    watch: ['paths', 'node.id', 'node.val', 'prefix', 'text'],
    listing: `function solve({ root }) {
  const paths = [];
  function walk(node, prefix) {
    if (node === null) {
      return;
    }
    const text = prefix === '' ? String(node.val) : prefix + '->' + node.val;
    if (node.left === null && node.right === null) {
      paths.push(text);
      return;
    }
    walk(node.left, text);
    walk(node.right, text);
  }
  walk(root, '');
  return paths;
}`,
    notes: [
      header,
      N(2, 'Creates paths, the answer list of route texts.', 'Each leaf reached adds its finished text here.', 'Filled during the walk, left to right.', 'Returning lists from every call and joining them would copy more.', 'Collecting answers during a traversal.'),
      N(3, 'Declares walk(node, prefix): finish every path under node, given the text down to its parent.', 'The text so far is all a node needs to write its own part.', 'prefix is a string; strings never change, so each call has its own safe copy.', 'A shared array with push and pop (backtracking) avoids building strings at every node.', 'Passing a partial answer down a recursion.'),
      N(4, 'Checks for an empty spot.', 'A node with one child sends a call to its missing side.', 'A comparison with null.', 'Testing children before each call would need two checks per node.', 'The base case of a recursive tree walk.'),
      N(5, 'Leaves the empty spot at once.', 'No path ends at a missing node.', 'A bare return goes back to the caller.', 'Treating the null as a leaf would add a path ending at a one-child node.', 'Ending a branch of a recursion.'),
      N(7, 'Builds the text of the route down to this node.', 'Every node on a path appears in its text, joined by arrows.', 'The root (prefix is empty) starts with its value alone; others add "->" and their value.', 'Always adding "->" and trimming the first arrow at the end is clumsier.', 'Building a joined string step by step.'),
      N(8, 'Checks whether this node is a leaf.', 'A leaf ends exactly one path.', 'Both child links must be null.', 'Checking one side only would cut paths short.', 'Spotting the end of a route in a tree.'),
      N(9, 'Saves the finished path text.', 'text holds the whole route from the root to this leaf.', 'push keeps the left-to-right order.', 'No copy is needed: strings cannot be changed later.', 'Recording an answer at a leaf.'),
      N(10, 'Stops here: a leaf has no children to visit.', 'Both calls below would only hit empty spots.', 'A bare return ends this call early.', 'Leaving it out works too, at the cost of two useless calls.', 'Returning early once a case is complete.'),
      N(12, 'Continues into the left subtree with the text so far.', 'Left paths come first in the answer.', 'text becomes the left child\'s prefix.', 'Visiting right first would reverse the answer\'s order.', 'The first branch of a depth-first walk.'),
      N(13, 'Continues into the right subtree with the same text.', 'Both children start from the route to this node.', 'text is a const of this call, untouched by the left call.', 'Same call as on the left, on the other child.', 'The second branch of a depth-first walk.'),
      N(15, 'Starts the walk at the root with an empty prefix.', 'The empty prefix tells the root not to write an arrow first.', 'The tree has at least one node, so at least one path is saved.', 'Passing String(root.val) and starting at the children needs a special case for a single node.', 'Kicking off a recursive helper.'),
      N(16, 'Returns every path, leftmost leaf first.', 'Every leaf has been reached exactly once.', 'A single node gives one path: its value alone.', 'Returning one joined string would lose the separation.', 'The end of a depth-first collection.'),
    ],
    complexity: { time: 'O(n × h)', space: 'O(h²)', reason: 'Each of the n nodes is visited once, but writing its text copies the route above it, up to h values. Along the current route each level holds its own text, up to h² characters, besides the answer itself.' },
  },
  teaching: {
    statement: 'Given a binary tree with at least one node, write down every path that starts at the root and ends at a leaf (a node with no children). Write each path as its values from top to bottom joined by "->", such as "4->-2->7", and list them from the leftmost leaf to the rightmost.',
    inputFormat: 'tree: values level by level with null for a missing child. At least one node.',
    outputFormat: 'A list of texts, one per leaf, e.g. ["4->-2->7", "4->9->1"].',
    intuition: 'Walking down, keep the text of the route so far. When you stand on a leaf, that text is one answer. Because a text is a fresh value at each node, going back up needs no undo.',
    bruteForce: 'List the leaves, then for each leaf search the whole tree from the root and build the text as the search returns: O(L × n) searching plus the text building.',
    optimal: 'One depth-first walk that passes the text down; save it at each leaf: every node visited once, O(n × h) characters copied. A shared array with push and pop, joined only at leaves, cuts the copying to the answer\'s own size.',
    edgeCases: [
      'A single node is its own leaf: the answer is one text, its value alone (no arrow).',
      'Negative values keep their minus sign, as in "4->-2->7".',
      'A chain (skewed tree) has one path through every node.',
      'A node with one child is not a leaf; no path may stop there.',
    ],
    mistakes: [
      'Writing an arrow before the root\'s value, giving "->4->...".',
      'Treating a missing child as the end of a path, which adds paths that stop at one-child nodes.',
      'Sharing one mutable buffer between branches without undoing, so later paths contain values from finished branches.',
    ],
    hints: [
      'What does a node need to know from above to write its part of the text?',
      'How do you avoid an arrow before the first value?',
      'Why does a string passed down need no undo step?',
    ],
    interview: 'This is the root-to-leaf paths walk with text output. Mention the cost of building strings at every node and the alternative of a shared list joined only at leaves. A common variant returns the values as lists, or only the paths with a given sum (Path Sum II).',
  },
  examples: [
    { name: 'Three leaves at two depths', raw: { tree: '4, -2, 9, null, 7, 1, 5' }, why: '-2 has only a right child, so it is not a leaf; the paths are "4->-2->7", "4->9->1" and "4->9->5".' },
    { name: 'Single node', raw: { tree: '-6' }, why: 'The root is the only leaf: one text with no arrow.' },
    { name: 'Left chain', raw: { tree: '3, 8, null, -1' }, why: 'A skewed tree: one path through every node; each one-child node sends a call to an empty spot.' },
    { name: 'Equal leaf values', raw: { tree: '0, 2, 2' }, why: 'Two leaves both hold 2; the search goes by node, not value, so both paths are found.' },
  ],
  generate(rand) {
    const n = rand() < 0.12 ? 1 : randInt(rand, 2, MAX_NODES);
    const value = (): number => randInt(rand, -100, 100);
    const root: TreeNode = { val: value(), left: null, right: null };
    const all: TreeNode[] = [root];
    const line = rand() < 0.2;
    for (let k = 1; k < n; k++) {
      const open = line ? all.slice(-1) : all.filter((x) => x.left === null || x.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      const node: TreeNode = { val: value(), left: null, right: null };
      if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    return { tree: writeLevelTree(root) };
  },
});
