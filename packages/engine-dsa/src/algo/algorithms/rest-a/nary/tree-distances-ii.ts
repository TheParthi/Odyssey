import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly edges: number[][];
}

const MAX_N = 8;

const header = solveNote(
  'returns, for every node of the tree, the sum of its distances (in edges) to all other nodes',
  'n (nodes 0 to n - 1) and edges (each [a, b], one undirected tree edge)',
  'A plain function with an adjacency list; nothing here needs a class.',
  'Choosing a warehouse in a road tree: the node with the smallest total distance to every shop.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The tree, with distances (brute) or subtree sizes / answers (optimal) drawn on the nodes. */
function treePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const pick = (k: string): unknown[] | null => (Array.isArray(v[k]) ? (v[k] as unknown[]) : null);
  const shown = pick('d') ?? pick('ans') ?? pick('size') ?? pick('depth') ?? [];
  const dist = Array.from({ length: input.n }, (_, k) => {
    const x = shown[k];
    return typeof x === 'number' && x >= 0 ? x : null;
  });
  const queue = pick('queue') ?? pick('order') ?? [];
  const x = num(v['x']);
  const y = num(v['y']);
  const sums = pick('sums') ?? [];
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([a, b]) => ({ u: a ?? 0, v: b ?? 0, w: 1 })),
    directed: false,
    current: x,
    settled: dist.flatMap((t, k) => (t === null ? [] : [k])),
    frontier: queue.length > 0 ? queue.map(S) : sums.map(S),
    frontierLabel: pick('queue') !== null ? 'BFS queue' : pick('order') !== null ? 'BFS order (root first)' : 'answers so far',
    dist,
    edge: x !== null && y !== null ? [x, y] : null,
    treeEdges: [],
  };
}

export const treeDistancesII = problem<In, number[]>({
  id: 'tree-distances-ii',
  title: 'Tree Distances II',
  source: restCredit(1149, 'Tree Distances II', [
    tufPage('tree-distances-ii-i', 'Tree Distances II'),
    page('CSES Problem Set 1133 (a similar task)', 'https://cses.fi/problemset/task/1133', 'related'),
  ]),
  family: 'tree',
  catalogueIds: ['t1149'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 1 to ${S(MAX_N)}. Nodes are numbered 0 to n - 1.` },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines of "a b", together forming one tree (connected, no cycles). Leave empty when n = 1.' },
  ],
  limits: `1–${S(MAX_N)} nodes, numbered from 0, and exactly n - 1 edges forming a tree. (The original numbers nodes from 1 and allows 200,000 of them; eight keep every search visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const e = edgeList(raw['edges'], 'edges', n.input, { weighted: false, maxEdges: MAX_N - 1, maxW: 1 });
    if (!e.ok) return e;
    if (e.input.length !== n.input - 1) return err('edges', `A tree on ${S(n.input)} nodes has exactly ${S(n.input - 1)} edges; ${S(e.input.length)} given.`);
    const parent = Array.from({ length: n.input }, (_, k) => k);
    const find = (x: number): number => {
      let r = x;
      while (parent[r] !== r) r = parent[r] ?? r;
      return r;
    };
    for (const [k, { u, v }] of e.input.entries()) {
      if (u === v) return err('edges', `Line ${S(k + 1)}: an edge must join two different nodes.`);
      const ru = find(u);
      const rv = find(v);
      if (ru === rv) return err('edges', `Line ${S(k + 1)}: this edge closes a cycle (or repeats an edge), so the input is not a tree.`);
      parent[ru] = rv;
    }
    return { ok: true, input: { n: n.input, edges: e.input.map(({ u, v }) => [u, v]) } };
  },
  oracle({ n, edges }) {
    const INF = 1e9;
    const g = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b): number => (a === b ? 0 : INF)));
    for (const [a, b] of edges) {
      g[a ?? 0]![b ?? 0] = 1;
      g[b ?? 0]![a ?? 0] = 1;
    }
    for (let m = 0; m < n; m++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) g[a]![b] = Math.min(g[a]![b]!, g[a]![m]! + g[m]![b]!);
    return g.map((row) => row.reduce((s, t) => s + t, 0));
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: treePic,
  brute: {
    name: 'BFS from every node, summing the distances',
    idea: 'Run a breadth-first search from each node in turn and add up the distances it finds. In a tree BFS reaches each node along its only path, so the sum is exactly that node\'s answer. n searches of O(n) each make O(n²).',
    watch: ['adj', 'sums', 'src', 'd', 'total', 'queue', 'h', 'x', 'y'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const sums = [];
  for (let src = 0; src < n; src++) {
    const d = Array(n).fill(-1);
    d[src] = 0;
    let total = 0;
    const queue = [src];
    for (let h = 0; h < queue.length; h++) {
      const x = queue[h];
      total += d[x];
      for (const y of adj[x]) {
        if (d[y] === -1) {
          d[y] = d[x] + 1;
          queue.push(y);
        }
      }
    }
    sums.push(total);
  }
  return sums;
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'Each search needs every node\'s neighbours quickly.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list.'),
      N(3, 'Takes each edge [u, v] in turn.', 'Both ends of every edge must learn about each other.', 'Array destructuring of the pair.', 'Indexing e[0] and e[1] reads the same values.', 'Reading an edge list into a graph.'),
      N(4, 'Adds v to u\'s neighbour list.', 'From u you can step to v.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an undirected edge.'),
      N(5, 'Adds u to v\'s neighbour list.', 'The edge can be walked both ways.', 'push on the other end\'s list.', 'Leaving this out would make some nodes unreachable.', 'Recording the other direction of an edge.'),
      N(7, 'Creates sums, which will hold each node\'s answer.', 'Entry k is the total distance from node k to all others.', 'An empty array; one value is pushed per start node.', 'Pre-sizing it with zeros and writing by index works too.', 'Per-node summaries of an all-pairs search.'),
      N(8, 'Picks src, the node this search starts from.', 'Every node needs its own total.', 'src runs over all n nodes, so sums stays in node order.', 'The rerooting method needs only one search instead.', 'Repeating a single-source search for every source.'),
      N(9, 'Creates d, the distances from src, all unknown (-1).', '-1 marks a node this search has not reached.', 'A fresh array of n entries for each start.', 'Infinity also works as "unreached", but -1 prints more simply.', 'Initialising a BFS distance array.'),
      N(10, 'Sets src\'s distance to itself to 0.', 'The search starts here, zero edges away.', 'A plain assignment into d.', 'Nothing else is known before the search begins.', 'Seeding a breadth-first search.'),
      N(11, 'Starts this node\'s running total at 0.', 'Each node\'s distance is added as it leaves the queue.', 'A plain number per search.', 'Summing d after the search costs one more pass.', 'Accumulating while searching.'),
      N(12, 'Puts src in the queue.', 'BFS expands nodes in the order they are found.', 'An array used as a queue, read with a moving head index.', 'shift() would remove the front but costs O(n) per call.', 'Starting a breadth-first search.'),
      N(13, 'Moves the head h to the next waiting node.', 'Nodes are expanded nearest first.', 'The loop ends when h passes the end of the queue.', 'A while loop with the same index is equivalent.', 'The main loop of a BFS.'),
      N(14, 'Reads that node as x.', 'Its distance is counted and its neighbours examined.', 'queue[h] is the node at the head.', 'Writing queue[h] each time reads worse.', 'Dequeuing in a BFS.'),
      N(15, 'Adds x\'s distance to the total.', 'Every node leaves the queue exactly once, so each distance is added once.', 'total grows by d[x].', 'Adding when a node is first reached gives the same sum.', 'Summing distances during a BFS.'),
      N(16, 'Visits each neighbour y of x.', 'An unreached neighbour is one edge further than x.', 'for...of over x\'s adjacency list.', 'Scanning all edges instead would cost O(n) per node.', 'Expanding a node in a graph search.'),
      N(17, 'Checks whether y is still unreached.', 'A node already reached must not be queued again.', 'd[y] is -1 only for unreached nodes.', 'A separate visited array holds the same facts.', 'Avoiding revisits in a BFS.'),
      N(18, 'Sets y\'s distance to x\'s plus one.', 'y is reached from x by one more edge.', 'd[x] + 1 stored at d[y].', 'In a tree this is the only path, so it is the distance.', 'Recording a BFS layer.'),
      N(19, 'Adds y to the back of the queue.', 'Its own neighbours will be explored in their turn.', 'push appends to the queue array.', 'A DFS with a stack also gives correct tree distances.', 'Enqueuing in a BFS.'),
      N(23, 'Saves src\'s total distance.', 'The search has reached every node, so the sum is complete.', 'push appends to sums.', 'Writing sums[src] = total does the same.', 'Reducing a search result to one value.'),
      N(25, 'Returns every node\'s total, in node order.', 'Each node has had its own search.', 'sums[k] belongs to node k.', 'Printing as you go would suit a stream.', 'The end of an all-sources search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n breadth-first searches each visit n nodes and n - 1 edges; one distance array and queue are alive at a time.' },
  },
  optimal: {
    name: 'Rerooting: subtree sizes, then shift the root one edge at a time',
    idea: 'Root the tree at node 0. Its answer is the sum of all depths. Moving the root from a parent p to its child x brings the size[x] nodes in x\'s subtree one edge closer and the other n - size[x] nodes one edge further, so ans[x] = ans[p] + n - 2 · size[x]. One BFS, one pass up for sizes, one pass down for answers.',
    watch: ['adj', 'parent', 'depth', 'order', 'h', 'x', 'y', 'size', 'k', 'ans'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const parent = new Array(n).fill(-1);
  const depth = new Array(n).fill(0);
  const order = [0];
  for (let h = 0; h < order.length; h++) {
    const x = order[h];
    for (const y of adj[x]) {
      if (y !== parent[x]) {
        parent[y] = x;
        depth[y] = depth[x] + 1;
        order.push(y);
      }
    }
  }
  const size = new Array(n).fill(1);
  for (let k = n - 1; k > 0; k--) {
    size[parent[order[k]]] += size[order[k]];
  }
  const ans = new Array(n).fill(0);
  ans[0] = depth.reduce((s, t) => s + t, 0);
  for (let k = 1; k < n; k++) {
    ans[order[k]] = ans[parent[order[k]]] + n - 2 * size[order[k]];
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'Rooting the tree needs every node\'s neighbours.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list.'),
      N(3, 'Takes each edge [u, v] in turn.', 'Both ends of every edge must learn about each other.', 'Array destructuring of the pair.', 'Indexing e[0] and e[1] reads the same values.', 'Reading an edge list into a graph.'),
      N(4, 'Adds v to u\'s neighbour list.', 'From u you can step to v.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an undirected edge.'),
      N(5, 'Adds u to v\'s neighbour list.', 'The edge can be walked both ways.', 'push on the other end\'s list.', 'Leaving this out would make some nodes unreachable.', 'Recording the other direction of an edge.'),
      N(7, 'Creates parent, -1 for every node.', 'Sizes flow up to parents and answers flow down from them.', 'The root keeps -1: it has no parent.', 'A recursive DFS could pass the parent down instead.', 'Rooting a tree for a rerooting DP.'),
      N(8, 'Creates depth, 0 for every node.', 'The root\'s answer is the sum of all depths.', 'Filled in as the BFS reaches each node.', 'Summing distances in a separate search works too.', 'Measuring distances from a root.'),
      N(9, 'Starts the BFS order with node 0 as the root.', 'Any root works; 0 always exists.', 'order doubles as the BFS queue.', 'A DFS pre-order works just as well.', 'Ordering a tree so parents come before children.'),
      N(10, 'Moves the head h through the order list.', 'Each node is expanded once, root first.', 'The loop ends when h passes the end of order.', 'shift() on a queue would cost O(n) per call.', 'The main loop of a BFS.'),
      N(11, 'Reads the node at the head as x.', 'Its children are about to be found.', 'order[h] is the next node to expand.', 'Writing order[h] each time reads worse.', 'Dequeuing in a BFS.'),
      N(12, 'Visits each neighbour y of x.', 'Every neighbour except the parent is a child.', 'for...of over x\'s adjacency list.', 'Scanning all edges instead would cost O(n) per node.', 'Expanding a node in a tree search.'),
      N(13, 'Checks that y is not x\'s parent.', 'Going back up would revisit a node.', 'In a tree the parent is the only visited neighbour.', 'A visited array says the same for general graphs.', 'Avoiding the parent in a tree walk.'),
      N(14, 'Records x as y\'s parent.', 'Both later passes walk between a node and its parent.', 'parent[y] becomes x.', 'Storing children lists instead needs more memory.', 'Rooting a tree for a rerooting DP.'),
      N(15, 'Sets y\'s depth to one more than x\'s.', 'y is one edge further from the root.', 'depth[x] + 1 stored at depth[y].', 'A second pass after the BFS could fill depths too.', 'Recording a BFS layer.'),
      N(16, 'Appends y to the order.', 'Parents come before children, so the reverse order is children first.', 'push adds to the back.', 'A DFS stack gives another valid order.', 'Building a BFS order.'),
      N(20, 'Creates size, 1 for every node.', 'Each node counts itself in its own subtree.', 'new Array(n).fill(1).', 'Starting at 0 and adding 1 later is equivalent.', 'Subtree sizes in a tree DP.'),
      N(21, 'Walks the order backwards, skipping the root.', 'A child\'s size is final before it is added to its parent.', 'k runs from n - 1 down to 1.', 'A post-order DFS gives the same bottom-up order.', 'Bottom-up processing of a tree.'),
      N(22, 'Adds this node\'s subtree size to its parent\'s.', 'A parent\'s subtree contains every child subtree.', 'order[k] is the node; parent[order[k]] its parent.', 'Recursion returning sizes does the same with a call stack.', 'Computing subtree sizes bottom-up.'),
      N(24, 'Creates ans, one total per node.', 'Every entry is filled from the root downwards.', 'new Array(n).fill(0).', 'A Map keyed by node is not needed for 0..n-1.', 'The answer array of a rerooting DP.'),
      N(25, 'Sets the root\'s answer to the sum of all depths.', 'The distance from the root to a node is that node\'s depth.', 'reduce adds the depth array up.', 'A loop with a running sum does the same.', 'The base value of a rerooting DP.'),
      N(26, 'Walks the order forwards, skipping the root.', 'A node\'s answer needs its parent\'s answer first.', 'k runs from 1 to n - 1.', 'A pre-order DFS gives the same top-down order.', 'Top-down processing of a tree.'),
      N(27, 'Moves the root from the parent to this node.', 'size[x] nodes get one edge closer and n - size[x] get one edge further.', 'ans[x] = ans[parent] + (n - size[x]) - size[x].', 'Recomputing every sum from scratch is the O(n²) brute force.', 'The rerooting step.'),
      N(29, 'Returns every node\'s total, in node order.', 'Every entry has been filled.', 'ans[k] belongs to node k.', 'Printing as you go would suit a stream.', 'The end of a rerooting DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One BFS, one backward pass for sizes and one forward pass for answers, each touching every node once; five arrays of n entries.' },
  },
  teaching: {
    statement: 'You are given a tree with n nodes joined by n - 1 undirected edges. For every node, add up its distance (number of edges on the path) to every other node. Return the n sums in node order. (Nodes here are numbered from 0; the original numbers them from 1.)',
    inputFormat: 'n: the number of nodes. edges: n - 1 pairs a b, each an undirected edge of the tree.',
    outputFormat: 'A list of n numbers: entry k is the sum of distances from node k to all nodes.',
    intuition: 'Know the answer for one node, then slide to a neighbour. Crossing the edge from p to x brings everyone in x\'s subtree one step closer and everyone else one step further. With subtree sizes known, each slide costs O(1).',
    bruteForce: 'BFS from every node and add the distances: O(n²), too slow for 200,000 nodes.',
    optimal: 'Root at any node, compute depths and subtree sizes, set the root\'s answer to the sum of depths, then ans[child] = ans[parent] + n - 2 · size[child] going down: O(n). Sums reach about n² / 2 = 2 · 10¹⁰, so use 64-bit integers.',
    edgeCases: ['n = 1 → no edges, the only answer is 0.', 'Two nodes → both answers are 1.', 'A star → the centre has n - 1, every leaf 1 + 2 · (n - 2).', 'A long path → sums near n² / 2, beyond 32-bit integers at full size.'],
    mistakes: ['Writing the step as ans[parent] - size[x] + size[x], forgetting that the nodes outside the subtree move further away.', 'Filling answers in an order where a child is handled before its parent.', 'Storing sums in 32-bit integers.'],
    hints: ['If you know the total for a node p, what changes when you move to its neighbour x?', 'Which nodes get closer, and how many are there?'],
    interview: 'Present it as the standard rerooting technique: one pass up for subtree data, one pass down to move the root. Give the formula with its reasoning, mention 64-bit sums and an iterative traversal for deep trees.',
  },
  examples: [
    { name: 'Branching tree', raw: { n: '6', edges: '0 1\n1 2\n1 3\n3 4\n4 5' }, why: 'Nodes 1 and 3 tie for the smallest total (8); the far leaf 5 has the largest (14).' },
    { name: 'One node', raw: { n: '1', edges: '' }, why: 'The smallest tree: no edges, answer [0].' },
    { name: 'A star', raw: { n: '5', edges: '2 0\n2 1\n2 3\n2 4' }, why: 'The centre is one edge from all four leaves (4); each leaf has 1 + 2 + 2 + 2 = 7.' },
    { name: 'A straight path', raw: { n: '4', edges: '0 1\n1 2\n2 3' }, why: 'The ends total 0 + 1 + 2 + 3 = 6 and the middle nodes 4.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 1, 2) : randInt(rand, 3, MAX_N);
    const label = Array.from({ length: n }, (_, k) => k);
    for (let k = n - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      [label[k], label[j]] = [label[j] ?? 0, label[k] ?? 0];
    }
    const lines: string[] = [];
    for (let k = 1; k < n; k++) lines.push(`${S(label[k] ?? 0)} ${S(label[randInt(rand, 0, k - 1)] ?? 0)}`);
    return { n: S(n), edges: lines.join('\n') };
  },
});
