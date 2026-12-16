import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly edges: number[][];
}

const MAX_N = 10;

const header = solveNote(
  'returns the most tree edges that can be removed so that every remaining piece has an even number of nodes, or -1 if that is impossible',
  'n (nodes 0 to n - 1) and edges (each [a, b], one undirected tree edge)',
  'A plain function over arrays; the tree needs no node objects.',
  'Splitting a network or an organisation into as many pieces as possible where every piece must pair up evenly.',
);

const numOr = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The tree, with the node being expanded, the visited side of a cut, and the cuts settled so far. */
function cutPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const seen = v['seen'] instanceof Set ? [...(v['seen'] as Set<unknown>)].filter((x): x is number => typeof x === 'number') : Array.isArray(v['seen']) ? (v['seen'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
  const order = Array.isArray(v['order']) ? (v['order'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
  const queue = Array.isArray(v['queue']) ? (v['queue'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
  const size = Array.isArray(v['size']) ? (v['size'] as unknown[]) : null;
  const parent = Array.isArray(v['parent']) ? (v['parent'] as unknown[]) : [];
  const k = numOr(v['k']);
  const cutsDrawn: Array<readonly [number, number]> = [];
  if (size !== null && k !== null) {
    for (let idx = Math.max(1, k); idx < order.length; idx++) {
      const x = order[idx] ?? 0;
      const p = parent[x];
      if (typeof size[x] === 'number' && (size[x] as number) % 2 === 0 && typeof p === 'number' && p >= 0) cutsDrawn.push([x, p]);
    }
  }
  const a = numOr(v['a']);
  const b = numOr(v['b']);
  const x = numOr(v['x']);
  const y = numOr(v['y']);
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([u, w]) => ({ u: u ?? 0, v: w ?? 0, w: 1 })),
    directed: false,
    current: x,
    settled: seen,
    frontier: (queue.length > 0 ? queue : order).map(S),
    frontierLabel: queue.length > 0 ? 'BFS queue on one side of the removed edge' : 'BFS order from node 0',
    dist: Array.from({ length: input.n }, (_, i) => (size !== null && typeof size[i] === 'number' ? (size[i] as number) : null)),
    edge: a !== null && b !== null ? [a, b] : x !== null && y !== null ? [x, y] : null,
    treeEdges: cutsDrawn,
  };
}

export const cuttingEdgesOfATree = problem<In, number>({
  id: 'cutting-edges-of-a-tree',
  title: 'Cutting Edges of a Tree',
  source: restCredit(1284, 'Cutting Edges of a Tree', [tufPage('cutting-edges-of-a-tree', 'Cutting Edges of a Tree')]),
  family: 'tree',
  catalogueIds: ['t1284'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 1 to ${S(MAX_N)}. Nodes are numbered 0 to n - 1.` },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines of "a b", together forming one tree (connected, no cycles). Leave empty when n = 1.' },
  ],
  limits: `1–${S(MAX_N)} nodes, numbered from 0, and exactly n - 1 edges forming one tree. (The original numbers nodes from 1 and allows 100,000 of them; ten keep every pass visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const e = edgeList(raw['edges'], 'edges', n.input, { weighted: false, maxEdges: MAX_N - 1, maxW: 1 });
    if (!e.ok) return e;
    if (e.input.length !== n.input - 1) return err('edges', `A tree on ${S(n.input)} nodes has exactly ${S(n.input - 1)} edges; ${S(e.input.length)} given.`);
    const root = Array.from({ length: n.input }, (_, k): number => k);
    const find = (x: number): number => {
      let r = x;
      while (root[r] !== r) r = root[r] ?? r;
      return r;
    };
    for (const [k, { u, v }] of e.input.entries()) {
      if (u === v) return err('edges', `Line ${S(k + 1)}: an edge must join two different nodes.`);
      const ru = find(u);
      const rv = find(v);
      if (ru === rv) return err('edges', `Line ${S(k + 1)}: this edge closes a cycle (or repeats an edge), so the input is not a tree.`);
      root[ru] = rv;
    }
    return { ok: true, input: { n: n.input, edges: e.input.map(({ u, v }) => [u, v]) } };
  },
  oracle({ n, edges }) {
    let best = -1;
    const m = edges.length;
    for (let mask = 0; mask < 1 << m; mask++) {
      const comp = Array.from({ length: n }, (_, k): number => k);
      const top = (x: number): number => (comp[x] === x ? x : top(comp[x] ?? x));
      let removed = 0;
      for (let i = 0; i < m; i++) {
        if ((mask >> i) & 1) {
          removed++;
          continue;
        }
        const [a, b] = edges[i] ?? [0, 0];
        comp[top(a ?? 0)] = top(b ?? 0);
      }
      const count = new Map<number, number>();
      for (let x = 0; x < n; x++) count.set(top(x), (count.get(top(x)) ?? 0) + 1);
      if ([...count.values()].every((c) => c % 2 === 0)) best = Math.max(best, removed);
    }
    return best;
  },
  format: (o) => S(o),
  pic: cutPic,
  brute: {
    name: 'Remove each edge and measure one side',
    idea: 'With an even total, an edge can be cut exactly when the piece on either side of it is even, and those choices do not interfere. So for every edge, pretend it is gone, run a BFS from one end to count that side, and count the edge when the side is even. One BFS per edge makes it O(n²).',
    watch: ['adj', 'cuts', 'e', 'a', 'b', 'seen', 'queue', 'h', 'x', 'y', 'u', 'v'],
    listing: `function solve({ n, edges }) {
  if (n % 2 === 1) return -1;
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  let cuts = 0;
  for (let e = 0; e < edges.length; e++) {
    const [a, b] = edges[e];
    const seen = new Set([a]);
    const queue = [a];
    for (let h = 0; h < queue.length; h++) {
      const x = queue[h];
      for (const y of adj[x]) {
        if ((x === a && y === b) || seen.has(y)) continue;
        seen.add(y);
        queue.push(y);
      }
    }
    if (seen.size % 2 === 0) cuts++;
  }
  return cuts;
}`,
    notes: [
      header,
      N(2, 'Returns -1 when the number of nodes is odd.', 'Cutting never changes the total, and even pieces always add up to an even total.', 'n % 2 === 1 tests for an odd count.', 'Running the search anyway would just find no valid split.', 'Ruling out impossible inputs with a parity check.'),
      N(3, 'Creates adj, an empty neighbour list for every node.', 'Each BFS walks from a node to its neighbours.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between every node.', 'Building an adjacency list.'),
      N(4, 'Takes each edge [u, v] in turn.', 'Both ends of every edge must learn about each other.', 'Array destructuring of the pair.', 'Indexing e[0] and e[1] reads the same values.', 'Reading an edge list into a graph.'),
      N(5, 'Adds v to u\'s neighbour list.', 'From u you can step to v.', 'push appends to u\'s list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an undirected edge.'),
      N(6, 'Adds u to v\'s neighbour list.', 'The edge can be walked both ways.', 'push appends to v\'s list.', 'Leaving this out would make parts of the tree unreachable.', 'Recording the other direction of an edge.'),
      N(8, 'Starts the cut count at 0.', 'Each edge with an even side adds one.', 'A plain counter.', 'Collecting the cut edges in a list would also show which they are.', 'Counting qualifying items.'),
      N(9, 'Tries every edge e as the one to remove.', 'Each edge is judged on its own: is the piece on one side even?', 'e runs over the n - 1 edge indices.', 'Rooting the tree once answers this for every edge together.', 'Testing each candidate independently.'),
      N(10, 'Reads the ends a and b of edge e.', 'The BFS starts at a and must never cross to b over this edge.', 'Array destructuring of edges[e].', 'Using edges[e][0] each time reads worse.', 'Unpacking an edge.'),
      N(11, 'Creates seen, the set of nodes reached, holding a.', 'The size of a\'s side is the number of nodes the BFS reaches.', 'A Set gives O(1) membership checks.', 'A boolean array of length n works as well.', 'Marking visited nodes in a search.'),
      N(12, 'Starts the BFS queue with a.', 'The search spreads from a across every edge except e.', 'An array used with a moving head index h.', 'shift() would cost O(n) per removal.', 'Seeding a breadth-first search.'),
      N(13, 'Moves the head h through the queue.', 'Each reached node is expanded once.', 'The loop ends when h passes the end of the queue.', 'A recursive DFS would count the same side.', 'The main loop of a BFS.'),
      N(14, 'Reads the node at the head as x.', 'Its neighbours are about to be explored.', 'queue[h] is the next node to expand.', 'Writing queue[h] each time reads worse.', 'Dequeuing in a BFS.'),
      N(15, 'Visits each neighbour y of x.', 'Any neighbour not yet reached belongs to a\'s side.', 'for...of over x\'s adjacency list.', 'Scanning the whole edge list per node would cost more.', 'Expanding a node in a graph search.'),
      N(16, 'Skips the removed edge and nodes already reached.', 'Crossing a–b would reach the other side; revisiting would count a node twice.', 'Only the direction a → b needs blocking: b is never reached, so b → a never comes up.', 'Building a fresh adjacency list without edge e costs O(n) more per edge.', 'Treating one edge as deleted during a search.'),
      N(17, 'Marks y as reached.', 'It is on a\'s side of the removed edge.', 'seen.add(y) puts y in the set.', 'Marking when expanding instead of when adding can queue a node twice.', 'Marking on discovery in a BFS.'),
      N(18, 'Adds y to the queue.', 'Its own neighbours must be explored too.', 'push to the back of the queue.', 'A stack here gives DFS with the same count.', 'Enqueuing in a BFS.'),
      N(21, 'Counts edge e as a cut when a\'s side is even.', 'With an even total, the other side is then even too, so this cut is allowed.', 'seen.size % 2 === 0 tests the side\'s parity.', 'Checking both sides is unnecessary: they add up to the even total.', 'Counting qualifying candidates.'),
      N(23, 'Returns the number of edges that can be cut.', 'Cutting all of them together still leaves only even pieces.', 'cuts after every edge was tested.', 'Returning the edges themselves would show the cut plan.', 'The end of a per-candidate sweep.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n - 1 edges runs a BFS over up to n nodes and their edges; the adjacency list, set and queue take O(n).' },
  },
  optimal: {
    name: 'Subtree sizes from one rooting',
    idea: 'Root the tree at node 0 and list the nodes in BFS order. Walk that list backwards, adding each node\'s subtree size to its parent. The edge above a non-root node can be cut exactly when that node\'s subtree is even, so count those nodes. One pass: O(n).',
    watch: ['adj', 'parent', 'order', 'h', 'x', 'y', 'size', 'cuts', 'k', 'u', 'v'],
    listing: `function solve({ n, edges }) {
  if (n % 2 === 1) return -1;
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const parent = new Array(n).fill(-1);
  const order = [0];
  for (let h = 0; h < order.length; h++) {
    const x = order[h];
    for (const y of adj[x]) {
      if (y !== parent[x]) {
        parent[y] = x;
        order.push(y);
      }
    }
  }
  const size = new Array(n).fill(1);
  let cuts = 0;
  for (let k = n - 1; k > 0; k--) {
    const x = order[k];
    size[parent[x]] += size[x];
    if (size[x] % 2 === 0) cuts++;
  }
  return cuts;
}`,
    notes: [
      header,
      N(2, 'Returns -1 when the number of nodes is odd.', 'Even pieces always add up to an even total, and cutting never changes the total.', 'n % 2 === 1 tests for an odd count.', 'Letting the pass run would count cuts that leave an odd piece.', 'Ruling out impossible inputs with a parity check.'),
      N(3, 'Creates adj, an empty neighbour list for every node.', 'Rooting the tree needs every node\'s neighbours.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list.'),
      N(4, 'Takes each edge [u, v] in turn.', 'Both ends of every edge must learn about each other.', 'Array destructuring of the pair.', 'Indexing e[0] and e[1] reads the same values.', 'Reading an edge list into a graph.'),
      N(5, 'Adds v to u\'s neighbour list.', 'From u you can step to v.', 'push appends to u\'s list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an undirected edge.'),
      N(6, 'Adds u to v\'s neighbour list.', 'The edge can be walked both ways.', 'push appends to v\'s list.', 'Leaving this out would make some nodes unreachable.', 'Recording the other direction of an edge.'),
      N(8, 'Creates parent, -1 for every node.', 'Each non-root node\'s subtree is joined to the rest by the edge to its parent.', 'The root keeps -1: it has no parent edge.', 'A recursive DFS could pass the parent down instead.', 'Rooting a tree before a bottom-up pass.'),
      N(9, 'Starts the BFS order with node 0 as the root.', 'Any root gives the same answer; 0 always exists.', 'order doubles as the BFS queue.', 'A DFS post-order works just as well.', 'Ordering a tree so children come after parents.'),
      N(10, 'Moves the head h through the order list.', 'Each node is expanded once, root first.', 'The loop ends when h passes the end of order.', 'shift() on a queue would cost O(n) per call.', 'The main loop of a BFS.'),
      N(11, 'Reads the node at the head as x.', 'Its children are about to be found.', 'order[h] is the next node to expand.', 'Writing order[h] each time reads worse.', 'Dequeuing in a BFS.'),
      N(12, 'Visits each neighbour y of x.', 'Every neighbour except the parent is a child.', 'for...of over x\'s adjacency list.', 'Scanning all edges instead would cost O(n) per node.', 'Expanding a node in a tree search.'),
      N(13, 'Checks that y is not x\'s parent.', 'Going back up would revisit a node.', 'In a tree the parent is the only visited neighbour.', 'A visited array says the same for general graphs.', 'Avoiding the parent in a tree walk.'),
      N(14, 'Records x as y\'s parent.', 'y\'s subtree size will be added to x later.', 'parent[y] becomes x.', 'Storing children lists instead needs more memory.', 'Rooting a tree before a bottom-up pass.'),
      N(15, 'Appends y to the order.', 'Children land after their parents, so the reverse order is children first.', 'push adds to the back.', 'A DFS stack gives another valid order.', 'Building a BFS order.'),
      N(19, 'Creates size, 1 for every node.', 'Each node counts itself before its children are added.', 'new Array(n).fill(1).', 'Starting at 0 and adding 1 per node later is the same.', 'Initialising subtree sizes.'),
      N(20, 'Starts the cut count at 0.', 'Every non-root node with an even subtree adds one.', 'A plain counter.', 'Counting even sizes at the end in a separate loop works too.', 'Counting qualifying nodes.'),
      N(21, 'Walks the BFS order backwards, skipping the root.', 'A node\'s size is final once all its children, which come later in the order, are added.', 'k runs from n - 1 down to 1; the root has no edge above it.', 'A recursive post-order DFS gives the same sizes.', 'Bottom-up processing of a tree.'),
      N(22, 'Reads the node at position k as x.', 'Its subtree size is now complete.', 'order[k] from the BFS list.', 'Indexing order[k] each time reads worse.', 'Bottom-up processing of a tree.'),
      N(23, 'Adds x\'s subtree size to its parent\'s.', 'The parent\'s subtree contains all of x\'s subtree.', 'size[parent[x]] += size[x].', 'Recomputing each subtree by a fresh search is the O(n²) brute force.', 'Accumulating subtree sizes bottom-up.'),
      N(24, 'Counts a cut when x\'s subtree is even.', 'Cutting the edge above x leaves an even piece below and, with an even total, an even rest.', 'size[x] % 2 === 0 tests the parity.', 'Counting odd subtrees would answer the wrong question.', 'Counting nodes that pass a test.'),
      N(26, 'Returns the number of edges that can be cut.', 'Every node except the root has been checked once.', 'cuts after the backward pass.', 'Returning the edges [x, parent[x]] would show the cut plan.', 'The end of a bottom-up pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One BFS visits every node and edge once and the backward pass touches every node once; the arrays hold n entries each.' },
  },
  teaching: {
    statement: 'You are given a tree with n nodes joined by n - 1 undirected edges. Remove as many edges as you can so that every piece left over (every connected group of nodes) has an even number of nodes. Report the number of edges removed, or -1 if no choice of removals makes every piece even. (Nodes here are numbered from 0; the original numbers them from 1.)',
    inputFormat: 'n: the number of nodes. edges: n - 1 lines "a b", each an undirected edge of the tree.',
    outputFormat: 'One number: the most edges that can be removed, or -1.',
    intuition: 'Removing edges never changes the total number of nodes, and even pieces add up to an even total, so an odd n is hopeless. With an even n, the edge above a node can be cut exactly when that node\'s subtree is even, and cutting such edges never makes another piece odd. So count the non-root nodes with an even subtree.',
    bruteForce: 'For each edge, remove it and count one side with a BFS; count the edge if that side is even: O(n²). (Trying every subset of edges is exponential.)',
    optimal: 'Root the tree, compute every subtree size bottom-up, and count non-root nodes with an even subtree size: O(n) time and memory.',
    edgeCases: ['n = 1 → one node is an odd piece, so the answer is -1.', 'Any odd n → -1, whatever the shape.', 'n = 2 → no cut can be made (each side would have one node): 0.', 'A path of even length n → every second edge can be cut: n / 2 - 1.', 'The input is always one connected tree; disconnected input is refused by the parser.'],
    mistakes: ['Forgetting the odd-n case and returning 0 instead of -1.', 'Counting the root, whose subtree is the whole tree and has no edge above it.', 'Recomputing each subtree size with a fresh search, which is O(n²) on 100,000 nodes.'],
    hints: ['Can cutting edges change the total number of nodes? What does that say about odd n?', 'If you cut the edge above a node, which nodes end up in the piece below it?'],
    interview: 'Start with the parity argument for -1. Then state that an edge is cuttable exactly when the subtree under it is even, and that such cuts are independent. Give the subtree-size pass in O(n), using an iterative traversal for deep trees.',
  },
  examples: [
    { name: 'Branching tree', raw: { n: '6', edges: '0 1\n0 2\n1 3\n1 4\n4 5' }, why: 'The subtree under node 4 has 2 nodes and under node 1 has 4: two cuts leave pieces {4, 5}, {1, 3} and {0, 2}.' },
    { name: 'Odd number of nodes', raw: { n: '5', edges: '0 1\n1 2\n1 3\n3 4' }, why: 'Five nodes can never split into even pieces, so the answer is -1.' },
    { name: 'One node', raw: { n: '1', edges: '' }, why: 'The smallest tree: a single node is an odd piece, so -1.' },
    { name: 'A path', raw: { n: '8', edges: '0 1\n1 2\n2 3\n3 4\n4 5\n5 6\n6 7' }, why: 'Every second edge can be cut, giving four pairs: 3 cuts.' },
    { name: 'Two nodes', raw: { n: '2', edges: '1 0' }, why: 'The only edge would leave two single nodes, so nothing can be cut: 0.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 1, 3) : randInt(rand, 4, MAX_N);
    const label = Array.from({ length: n }, (_, k): number => k);
    for (let k = n - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      [label[k], label[j]] = [label[j] ?? 0, label[k] ?? 0];
    }
    const lines: string[] = [];
    for (let k = 1; k < n; k++) lines.push(`${S(label[k] ?? 0)} ${S(label[randInt(rand, 0, k - 1)] ?? 0)}`);
    return { n: S(n), edges: lines.join('\n') };
  },
});
