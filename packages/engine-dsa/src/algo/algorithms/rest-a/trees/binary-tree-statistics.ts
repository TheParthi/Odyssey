import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly edges: number[][];
}

type Out = [number, number, number, number];

const MAX_N = 8;

const header = solveNote(
  'returns the height, the number of nodes, the number of leaves and the number of internal nodes of the tree',
  'n, the number of nodes, and edges, a list of [parent, child] pairs',
  'A plain function fits: the edge list is only read and four numbers come back.',
  'Summarising a tree before working on it: depth limits, fan-out, how many nodes are leaves.',
);

function parseTree(rawN: string | undefined, rawEdges: string | undefined): Parsed<In> {
  const nv = intValue(rawN, 'n', 0, MAX_N);
  if (!nv.ok) return nv;
  const n = nv.input;
  const lines = (rawEdges ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const want = Math.max(0, n - 1);
  if (lines.length !== want) return err('edges', `A tree with ${S(n)} node${n === 1 ? '' : 's'} needs exactly ${S(want)} edge${want === 1 ? '' : 's'}; ${S(lines.length)} given.`);
  const edges: number[][] = [];
  const parent: number[] = new Array<number>(n).fill(-1);
  const kids: number[] = new Array<number>(n).fill(0);
  for (const [k, line] of lines.entries()) {
    const p = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Edge ${S(k + 1)} ("${line}")`;
    if (p.length !== 2 || !p.every((x) => /^\d+$/.test(x))) return err('edges', `${at}: write two node numbers, parent then child.`);
    const u = Number(p[0]);
    const v = Number(p[1]);
    if (u >= n || v >= n) return err('edges', `${at}: nodes are numbered 0 to ${S(n - 1)}.`);
    if (v === 0) return err('edges', `${at}: node 0 is the root, so it cannot be a child.`);
    if (u === v) return err('edges', `${at}: a node cannot be its own child.`);
    if (parent[v] !== -1) return err('edges', `${at}: node ${S(v)} already has parent ${S(parent[v] ?? -1)}; each node has one parent.`);
    if ((kids[u] ?? 0) >= 2) return err('edges', `${at}: node ${S(u)} would get a third child; a binary tree allows at most two.`);
    parent[v] = u;
    kids[u] = (kids[u] ?? 0) + 1;
    edges.push([u, v]);
  }
  for (let v = 1; v < n; v++) {
    let cur = v;
    let steps = 0;
    while (cur !== 0 && steps <= n) {
      cur = parent[cur] ?? 0;
      steps++;
    }
    if (cur !== 0) return err('edges', `Node ${S(v)} cannot reach the root 0: the edges form a cycle.`);
  }
  return { ok: true, input: { n, edges } };
}

/** The tree with first child drawn left, second right; the node being looked at is lit and the BFS level is queued. */
function draw(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const left: Array<number | null> = new Array<number | null>(input.n).fill(null);
  const right: Array<number | null> = new Array<number | null>(input.n).fill(null);
  for (const [u, w] of input.edges) {
    if (u === undefined || w === undefined) continue;
    if (left[u] === null) left[u] = w;
    else right[u] = w;
  }
  const nodes = Array.from({ length: input.n }, (_, id) => ({ id, value: id, left: left[id] ?? null, right: right[id] ?? null }));
  const pick = (x: unknown): number | null => (typeof x === 'number' && x >= 0 && x < input.n ? x : null);
  const current = pick(v['node']) ?? pick(v['cur']) ?? pick(v['v']);
  const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);
  return { kind: 'tree', nodes, root: input.n > 0 ? 0 : null, current, visited: nums(v['next']), queue: nums(v['level']), output: [] };
}

function dfs(node: number, kids: number[][]): [number, number] {
  const mine = kids[node] ?? [];
  if (mine.length === 0) return [0, 1];
  let h = 0;
  let leaves = 0;
  for (const c of mine) {
    const [ch, cl] = dfs(c, kids);
    h = Math.max(h, ch + 1);
    leaves += cl;
  }
  return [h, leaves];
}

export const binaryTreeStatistics = problem<In, Out>({
  id: 'binary-tree-statistics',
  title: 'Binary Tree Statistics',
  source: restCredit(1466, 'Binary Tree Statistics', [tufPage('binary-tree-statistics', 'Binary Tree Statistics')]),
  family: 'tree',
  catalogueIds: ['t1466'],
  fields: [
    { name: 'n', label: 'Number of nodes n', hint: `A whole number from 0 to ${S(MAX_N)}. Nodes are numbered 0 to n - 1 and node 0 is the root.` },
    { name: 'edges', label: 'Edges (parent child)', hint: 'Exactly n - 1 lines (or separated by ;), each "parent child". Every node except 0 has one parent; a parent has at most two children.', multiline: true },
  ],
  limits: `n from 0 to ${S(MAX_N)}. (The original allows n up to 10,000; eight nodes keep every walk to the root drawable.)`,
  parse: (raw) => parseTree(raw['n'], raw['edges']),
  oracle({ n, edges }) {
    if (n === 0) return [-1, 0, 0, 0];
    const kids: number[][] = Array.from({ length: n }, (): number[] => []);
    for (const [u, w] of edges) if (u !== undefined && w !== undefined) kids[u]?.push(w);
    const [h, leaves] = dfs(0, kids);
    return [h, n, leaves, n - leaves];
  },
  format: (o) => o.join(' '),
  pic: draw,
  brute: {
    name: 'Walk every node up to the root',
    idea: 'For each node, follow parent links up to the root and count the steps: that is its depth, and the largest depth is the height. To see whether a node is a leaf, search the whole edge list for an edge leaving it. Easy to trust, but each walk searches the edge list again, so it is quadratic or worse.',
    watch: ['height', 'leaves', 'v', 'depth', 'cur', 'hasChild'],
    listing: `function solve({ n, edges }) {
  if (n === 0) return [-1, 0, 0, 0];
  let height = 0;
  let leaves = 0;
  for (let v = 0; v < n; v++) {
    let depth = 0;
    let cur = v;
    while (cur !== 0) {
      cur = edges.find((e) => e[1] === cur)[0];
      depth++;
    }
    height = Math.max(height, depth);
    const hasChild = edges.some((e) => e[0] === v);
    if (!hasChild) leaves++;
  }
  return [height, n, leaves, n - leaves];
}`,
    notes: [
      header,
      N(2, 'Handles the empty tree: height -1 and no nodes of any kind.', 'With no root there is no path to measure; -1 is the agreed height of an empty tree.', 'Returns the four numbers at once when n is 0.', 'Letting the loops run on n = 0 would report height 0, which is wrong.', 'Defining measures on an empty structure.'),
      N(3, 'Starts the height at 0, the height of a single root.', 'Every depth found is compared with it.', 'height only grows.', 'Starting at -1 also works since the root\'s depth 0 is always seen.', 'A running maximum.'),
      N(4, 'Starts the leaf count at 0.', 'Each node without children adds one.', 'leaves only grows.', 'Counting internal nodes instead and subtracting is equivalent.', 'Counting with a tally.'),
      N(5, 'Visits every node v.', 'Each node has a depth and is either a leaf or not.', 'v runs over 0 to n - 1.', 'Visiting only nodes without children would be enough for the height.', 'Examining every node separately.'),
      N(6, 'Starts this node\'s depth at 0.', 'The depth is the number of parent steps up to the root.', 'Reset for every node.', 'Storing depths in an array would let children reuse their parent\'s depth.', 'Counting steps of a walk.'),
      N(7, 'Starts the walk at the node itself.', 'The walk climbs from v up towards 0.', 'cur is the node the walk is at.', 'Recursion on the parent would climb the same way.', 'Walking parent pointers.'),
      N(8, 'Keeps climbing until the walk reaches the root 0.', 'Only the root has no parent, so the walk always ends there.', 'Compares cur with 0 before each step.', 'A parent array would make each step O(1) instead of a search.', 'Walking up to a root.'),
      N(9, 'Moves to the parent of cur by searching the edge list.', 'The edge whose child is cur names its parent.', 'find returns that edge; [0] is its parent end.', 'Building a parent array once makes this constant time.', 'Looking up a parent in an edge list.'),
      N(10, 'Counts one more edge on the way up.', 'Each step up adds one edge to the depth.', 'depth grows by one.', 'Counting nodes instead of edges would give a height one larger.', 'Counting steps of a walk.'),
      N(12, 'Keeps the largest depth seen as the height.', 'The height is the depth of the deepest node.', 'Math.max of the old height and this depth.', 'Only leaves can be deepest, so checking leaves alone would do.', 'A running maximum.'),
      N(13, 'Checks whether any edge leaves v, meaning v has a child.', 'A node with no outgoing edge is a leaf.', 'some stops at the first edge whose parent end is v.', 'A child-count array built once answers this in O(1).', 'Testing for a child in an edge list.'),
      N(14, 'Counts v as a leaf when it has no child.', 'Leaves are exactly the nodes without children.', 'leaves grows only when hasChild is false.', 'Counting the internal ones instead works as well.', 'Classifying nodes.'),
      N(16, 'Returns height, node count, leaves and internal nodes.', 'Every node is either a leaf or internal, so the last is n - leaves.', 'n itself is the node count.', 'Counting internal nodes in the loop would duplicate work.', 'Deriving one count from another.'),
    ],
    complexity: { time: 'O(n · (h + 1) · n)', space: 'O(1)', reason: 'Each of the n nodes climbs up to h levels, and every step searches the n - 1 edges; the leaf test searches them once more.' },
  },
  optimal: {
    name: 'Child lists plus a level-by-level walk',
    idea: 'Turn the edges into a child list per node in one pass. Then walk the tree level by level from the root: the number of levels minus one is the height, and while visiting a node its child list says at once whether it is a leaf. Everything is seen once.',
    watch: ['kids', 'u', 'v', 'level', 'height', 'leaves', 'next', 'node'],
    listing: `function solve({ n, edges }) {
  if (n === 0) return [-1, 0, 0, 0];
  const kids = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    kids[u].push(v);
  }
  let level = [0];
  let height = -1;
  let leaves = 0;
  while (level.length > 0) {
    height++;
    const next = [];
    for (const node of level) {
      if (kids[node].length === 0) leaves++;
      next.push(...kids[node]);
    }
    level = next;
  }
  return [height, n, leaves, n - leaves];
}`,
    notes: [
      header,
      N(2, 'Handles the empty tree: height -1 and no nodes.', 'There is no root to start the walk from.', 'Returns the four numbers at once when n is 0.', 'Starting the walk with an empty level would give the same height -1, but skips nothing clearer.', 'Defining measures on an empty structure.'),
      N(3, 'Makes an empty child list for every node.', 'Each node will list its children so lookups are instant.', 'Array.from with a factory gives each node its own array.', 'new Array(n).fill([]) would share one array between all nodes, a classic bug.', 'Building an adjacency list.'),
      N(4, 'Reads each edge, parent u and child v.', 'Every edge adds one child to one parent.', 'Destructuring splits the pair.', 'Indexing e[0] and e[1] reads the same values.', 'Building an adjacency list.'),
      N(5, 'Adds v to u\'s child list.', 'Later, u\'s list tells both its fan-out and where to go next.', 'push keeps the edge order.', 'Storing only a child count would answer leaves but not the walk.', 'Building an adjacency list.'),
      N(7, 'Starts the first level with the root, node 0.', 'The walk goes down one level at a time from the root.', 'level holds the nodes at the current depth.', 'A single queue with a level-size counter is the other usual form.', 'Breadth-first search by levels.'),
      N(8, 'Starts the height at -1.', 'It grows once per level, and one level means height 0.', 'Counting levels and subtracting one at the end is the same.', 'Starting at 0 would make a single node report height 1.', 'Height in edges, not nodes.'),
      N(9, 'Starts the leaf count at 0.', 'Each childless node met on the walk adds one.', 'leaves only grows.', 'Counting internal nodes instead is equivalent.', 'Counting with a tally.'),
      N(10, 'Keeps going while the current level has nodes.', 'An empty level means the walk has passed the deepest nodes.', 'Compares the level\'s length with 0.', 'A recursive depth-first walk finds the same numbers with a call stack.', 'Breadth-first search by levels.'),
      N(11, 'Counts this level towards the height.', 'Each new non-empty level is one edge deeper.', 'height grows by one.', 'Recording depth per node would also work but needs an array.', 'Height in edges, not nodes.'),
      N(12, 'Starts an empty list for the next level.', 'Children of this level\'s nodes form the next level.', 'next is filled during the inner loop.', 'Appending to one shared queue avoids building new arrays.', 'Breadth-first search by levels.'),
      N(13, 'Visits each node on the current level.', 'Every node is classified and expanded exactly once.', 'node runs over the level array.', 'Index-based loops read the same nodes.', 'Breadth-first search by levels.'),
      N(14, 'Counts the node as a leaf if its child list is empty.', 'A node with no children is a leaf.', 'Reads the length of kids[node].', 'Checking the edges again would bring back the quadratic cost.', 'Classifying nodes.'),
      N(15, 'Adds this node\'s children to the next level.', 'They are exactly the nodes one edge deeper.', 'Spreads the child list into next.', 'A loop of single pushes does the same.', 'Breadth-first expansion.'),
      N(17, 'Moves down to the next level.', 'This level is finished; its children are next.', 'level becomes next.', 'Popping from a queue does the same step by step.', 'Breadth-first search by levels.'),
      N(19, 'Returns height, node count, leaves and internal nodes.', 'Every node is a leaf or internal, so internal = n - leaves.', 'n is the node count given in the input.', 'Counting internal nodes separately would duplicate the leaf test.', 'Deriving one count from another.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each edge is read once to build the child lists and each node is visited once in the level walk; the lists and one level are stored.' },
  },
  teaching: {
    statement: 'A rooted binary tree has n nodes numbered 0 to n - 1 (n may be 0). Node 0 is the root, and the edges are given as [parent, child] pairs; every node has at most two children. Report four numbers: the height (edges on the longest path from the root down to a leaf; -1 for an empty tree, 0 for a single node), the total number of nodes, the number of leaves (nodes with no children), and the number of internal nodes (nodes with at least one child).',
    inputFormat: 'n: the node count. edges: n - 1 lines, each "parent child".',
    outputFormat: 'Four whole numbers separated by single spaces: height, nodes, leaves, internal nodes.',
    intuition: 'Turn the edge list into child lists. A node is a leaf exactly when its list is empty. Walking the tree level by level from the root, the number of levels tells the height. Internal nodes are simply the rest.',
    bruteForce: 'For every node, climb to the root by searching the edge list for its parent, and search again for a child: about O(n² · h) work.',
    optimal: 'Build child lists in one pass, then one breadth-first walk by levels: O(n) time and space.',
    edgeCases: ['n = 0: the answer is "-1 0 0 0".', 'n = 1: the root alone is a leaf, so "0 1 1 0".', 'A chain (every node has one child) has height n - 1 and one leaf.', 'Edges may be listed in any order and labels need not grow with depth.'],
    mistakes: ['Counting height in nodes instead of edges (off by one).', 'Reporting height 0 for an empty tree instead of -1.', 'Sharing one array between all child lists with fill([]).', 'Counting the root as internal when it is the only node.'],
    hints: ['How can you tell a leaf from the edge list without walking anything?', 'If you visit the tree one level at a time, how many levels does a tree of height h have?'],
    interview: 'State the definitions first (height in edges, the empty-tree convention), build the adjacency list, then choose BFS by levels or a DFS returning (height, leaves). Note that internal = n - leaves, so only one count is needed.',
  },
  examples: [
    { name: 'Uneven tree', raw: { n: '7', edges: '0 1\n0 2\n1 3\n2 4\n2 5\n5 6' }, why: 'The longest path 0 → 2 → 5 → 6 has 3 edges; leaves are 3, 4 and 6; the other 4 nodes are internal.' },
    { name: 'Empty tree', raw: { n: '0', edges: '' }, why: 'No nodes: height -1 by convention, and every count is 0.' },
    { name: 'Single node', raw: { n: '1', edges: '' }, why: 'The root alone has height 0 and is a leaf, so there are no internal nodes.' },
    { name: 'Chain with shuffled labels', raw: { n: '4', edges: '0 2\n2 3\n3 1' }, why: 'Every node has one child except node 1: height 3, one leaf, three internal nodes.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 0, 1) : randInt(rand, 2, rand() < 0.4 ? 4 : MAX_N);
    const order = Array.from({ length: Math.max(0, n - 1) }, (_, k): number => k + 1);
    for (let k = order.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const a = order[k] ?? 0;
      order[k] = order[j] ?? 0;
      order[j] = a;
    }
    const placed: number[] = [0];
    const kids: number[] = new Array<number>(Math.max(n, 1)).fill(0);
    const edges: string[] = [];
    for (const v of order) {
      const open = placed.filter((p) => (kids[p] ?? 0) < 2);
      const u = open[randInt(rand, 0, open.length - 1)] ?? 0;
      kids[u] = (kids[u] ?? 0) + 1;
      placed.push(v);
      edges.push(`${S(u)} ${S(v)}`);
    }
    for (let k = edges.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const a = edges[k] ?? '';
      edges[k] = edges[j] ?? '';
      edges[j] = a;
    }
    return { n: S(n), edges: edges.join('\n') };
  },
});
