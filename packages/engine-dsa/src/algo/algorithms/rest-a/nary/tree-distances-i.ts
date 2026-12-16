import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly edges: number[][];
}

const MAX_N = 8;

const header = solveNote(
  'returns, for every node of the tree, the number of edges to the node farthest from it',
  'n (nodes 0 to n - 1) and edges (each [a, b], one undirected tree edge)',
  'A plain function with an adjacency list; nothing here needs a class.',
  'Placing a server in a network tree: each machine\'s worst-case hop count to any other machine.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The tree, with the current search's distances drawn on the nodes. */
function treePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const pick = (k: string): unknown[] | null => (Array.isArray(v[k]) ? (v[k] as unknown[]) : null);
  const d = pick('d') ?? [];
  const dist = Array.from({ length: input.n }, (_, k) => {
    const x = d[k];
    return typeof x === 'number' && x >= 0 ? x : null;
  });
  const queue = pick('queue') ?? [];
  const x = num(v['x']);
  const y = num(v['y']);
  const ans = pick('ans') ?? pick('ecc') ?? [];
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([a, b]) => ({ u: a ?? 0, v: b ?? 0, w: 1 })),
    directed: false,
    current: x,
    settled: dist.flatMap((t, k) => (t === null ? [] : [k])),
    frontier: queue.length > 0 ? queue.map(S) : ans.map(S),
    frontierLabel: queue.length > 0 ? 'BFS queue' : 'answers so far',
    dist,
    edge: x !== null && y !== null ? [x, y] : null,
    treeEdges: [],
  };
}

export const treeDistancesI = problem<In, number[]>({
  id: 'tree-distances-i',
  title: 'Tree Distances I',
  source: restCredit(1132, 'Tree Distances I', [
    tufPage('tree-distances-i', 'Tree Distances I'),
    page('CSES Problem Set: "Tree Distances I"', 'https://cses.fi/problemset/task/1132'),
  ]),
  family: 'tree',
  catalogueIds: ['t1132'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 1 to ${String(MAX_N)}. Nodes are numbered 0 to n - 1.` },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines of "a b", together forming one tree (connected, no cycles). Leave empty when n = 1.' },
  ],
  limits: `1–${String(MAX_N)} nodes, numbered from 0, and exactly n - 1 edges forming a tree. (The original numbers nodes from 1 and allows 200,000 of them; eight keep every search visible.)`,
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
    return g.map((row) => Math.max(...row));
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: treePic,
  brute: {
    name: 'BFS from every node',
    idea: 'Run a breadth-first search from each node in turn. In a tree the first time BFS reaches a node is along the only path to it, so the largest distance found is that start node\'s answer. n searches of O(n) each make O(n²).',
    watch: ['adj', 'ecc', 'src', 'd', 'queue', 'h', 'x', 'y'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const ecc = [];
  for (let src = 0; src < n; src++) {
    const d = Array(n).fill(-1);
    d[src] = 0;
    const queue = [src];
    for (let h = 0; h < queue.length; h++) {
      const x = queue[h];
      for (const y of adj[x]) {
        if (d[y] === -1) {
          d[y] = d[x] + 1;
          queue.push(y);
        }
      }
    }
    ecc.push(Math.max(...d));
  }
  return ecc;
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'Each search needs every node\'s neighbours quickly.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list.'),
      N(3, 'Takes each edge [u, v] in turn.', 'Both ends of every edge must learn about each other.', 'Array destructuring of the pair.', 'Indexing e[0] and e[1] reads the same values.', 'Reading an edge list into a graph.'),
      N(4, 'Adds v to u\'s neighbour list.', 'From u you can step to v.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an undirected edge.'),
      N(5, 'Adds u to v\'s neighbour list.', 'The edge can be walked both ways.', 'push on the other end\'s list.', 'Leaving this out would make some nodes unreachable.', 'Recording the other direction of an edge.'),
      N(7, 'Creates ecc, which will hold each node\'s answer.', 'Entry k is the distance from node k to its farthest node.', 'An empty array; one value is pushed per start node.', 'Keeping the whole n × n distance table also works but stores far more.', 'Per-node summaries of an all-pairs search.'),
      N(8, 'Picks src, the node this search starts from.', 'Every node needs its own farthest distance.', 'src runs over all n nodes in order, so ecc stays in node order.', 'Searching from only two special nodes is the faster method.', 'Repeating a single-source search for every source.'),
      N(9, 'Creates d, the distances from src, all unknown (-1).', '-1 marks a node this search has not reached.', 'A fresh array of n entries for each start.', 'Infinity also works as "unreached", but -1 prints more simply.', 'Initialising a BFS distance array.'),
      N(10, 'Sets src\'s distance to itself to 0.', 'The search starts here, zero edges away.', 'A plain assignment into d.', 'Nothing else is known before the search begins.', 'Seeding a breadth-first search.'),
      N(11, 'Puts src in the queue.', 'BFS expands nodes in the order they are found.', 'An array used as a queue, read with a moving head index.', 'shift() would remove the front but costs O(n) per call.', 'Starting a breadth-first search.'),
      N(12, 'Moves the head h to the next waiting node.', 'Nodes are expanded nearest first.', 'The loop ends when h passes the end of the queue.', 'A while loop with the same index is equivalent.', 'The main loop of a BFS.'),
      N(13, 'Reads that node as x.', 'Its neighbours are about to be examined.', 'queue[h] is the node at the head.', 'Writing queue[h] each time reads worse.', 'Dequeuing in a BFS.'),
      N(14, 'Visits each neighbour y of x.', 'An unreached neighbour is one edge further than x.', 'for...of over x\'s adjacency list.', 'Scanning all edges instead would cost O(n) per node.', 'Expanding a node in a graph search.'),
      N(15, 'Checks whether y is still unreached.', 'A node already reached must not be queued again.', 'd[y] is -1 only for unreached nodes.', 'A separate visited array holds the same facts.', 'Avoiding revisits in a BFS.'),
      N(16, 'Sets y\'s distance to x\'s plus one.', 'y is reached from x by one more edge.', 'd[x] + 1 stored at d[y].', 'In a tree this is the only path, so it is the distance.', 'Recording a BFS layer.'),
      N(17, 'Adds y to the back of the queue.', 'Its own neighbours will be explored in their turn.', 'push appends to the queue array.', 'A DFS with a stack also gives correct tree distances.', 'Enqueuing in a BFS.'),
      N(21, 'Saves src\'s answer: its largest distance.', 'The farthest node from src is exactly the largest entry of d.', 'Math.max over the finished array.', 'Tracking the maximum while searching saves one pass.', 'Reducing a search result to one value.'),
      N(23, 'Returns every node\'s farthest distance, in node order.', 'Each node has had its own search.', 'ecc[k] belongs to node k.', 'Printing as you go would work for the original\'s output.', 'The end of an all-sources search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n breadth-first searches each visit n nodes and n - 1 edges; one distance array is reused per search.' },
  },
  optimal: {
    name: 'Distances to the two ends of a diameter',
    idea: 'BFS from any node; the farthest node a ends a longest path (a diameter). BFS from a; the farthest node b is the other end. For every node, the farthest node in the whole tree is always a or b, so its answer is the larger of its distances to a and to b. Three searches in all.',
    watch: ['adj', 'dist', 'src', 'round', 'd', 'queue', 'h', 'x', 'y'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const dist = [];
  let src = 0;
  for (let round = 0; round < 3; round++) {
    const d = Array(n).fill(-1);
    d[src] = 0;
    const queue = [src];
    for (let h = 0; h < queue.length; h++) {
      const x = queue[h];
      for (const y of adj[x]) {
        if (d[y] === -1) {
          d[y] = d[x] + 1;
          queue.push(y);
        }
      }
    }
    dist.push(d);
    src = d.indexOf(Math.max(...d));
  }
  return dist[1].map((t, k) => Math.max(t, dist[2][k]));
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'All three searches walk these lists.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list.'),
      N(3, 'Takes each edge [u, v] in turn.', 'Both ends of every edge must learn about each other.', 'Array destructuring of the pair.', 'Indexing e[0] and e[1] reads the same values.', 'Reading an edge list into a graph.'),
      N(4, 'Adds v to u\'s neighbour list.', 'From u you can step to v.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an undirected edge.'),
      N(5, 'Adds u to v\'s neighbour list.', 'The edge can be walked both ways.', 'push on the other end\'s list.', 'Leaving this out would make some nodes unreachable.', 'Recording the other direction of an edge.'),
      N(7, 'Creates dist, which will keep the distance table of each search.', 'Searches 2 and 3 (from the two diameter ends) give the answers.', 'An empty array; one table is pushed per round.', 'Three separately named arrays work too but need three copies of the search.', 'Keeping the results of repeated searches.'),
      N(8, 'Sets the first start node, src, to 0.', 'Any start works: the node farthest from it ends some diameter.', 'src is replaced after each search by that search\'s farthest node.', 'Starting from a leaf changes nothing.', 'Seeding the double-BFS trick.'),
      N(9, 'Runs round 0, 1 and 2 of the search.', 'Round 0 finds one diameter end a; round 1, from a, finds the other end b; round 2 runs from b.', 'round counts the three searches.', 'A helper function called three times does the same.', 'The three sweeps of the diameter method.'),
      N(10, 'Creates d, all distances unknown (-1).', '-1 marks a node this search has not reached.', 'A fresh array of n entries per round.', 'Infinity works as well, but -1 prints more simply.', 'Initialising a BFS distance array.'),
      N(11, 'Sets the start node\'s distance to 0.', 'The search begins at src.', 'A plain assignment into d.', 'Nothing else is known yet.', 'Seeding a breadth-first search.'),
      N(12, 'Puts src in the queue.', 'Nodes are expanded in the order they are found.', 'An array read with a moving head index.', 'shift() would cost O(n) each time.', 'Starting a breadth-first search.'),
      N(13, 'Moves the head h to the next waiting node.', 'Each node is expanded once, nearest first.', 'The loop ends when h passes the queue\'s end.', 'A while loop with the same index is equivalent.', 'The main loop of a BFS.'),
      N(14, 'Reads that node as x.', 'Its neighbours are about to be examined.', 'queue[h] is the node at the head.', 'Writing queue[h] each time reads worse.', 'Dequeuing in a BFS.'),
      N(15, 'Visits each neighbour y of x.', 'An unreached neighbour is one edge further than x.', 'for...of over x\'s adjacency list.', 'Scanning all edges would make each search quadratic.', 'Expanding a node in a graph search.'),
      N(16, 'Checks whether y is still unreached.', 'A node already reached must not be queued again.', 'd[y] is -1 only for unreached nodes.', 'A visited array holds the same facts separately.', 'Avoiding revisits in a BFS.'),
      N(17, 'Sets y\'s distance to x\'s plus one.', 'y is reached from x by one more edge.', 'd[x] + 1 stored at d[y].', 'In a tree this path is the only one, so it is the distance.', 'Recording a BFS layer.'),
      N(18, 'Adds y to the back of the queue.', 'Its neighbours will be explored in their turn.', 'push appends to the queue array.', 'A recursive DFS would also give tree distances.', 'Enqueuing in a BFS.'),
      N(22, 'Keeps this round\'s distance table in dist.', 'Rounds 1 and 2 hold every node\'s distance to the two diameter ends.', 'push appends the finished array.', 'Keeping only rounds 1 and 2 saves one array; the code is simpler this way.', 'Saving a search result for later.'),
      N(23, 'Makes the farthest node of this search the next start.', 'The farthest node from any node is an end of a diameter: a after round 0, b after round 1.', 'indexOf of the maximum gives the first farthest node.', 'Any farthest node works; the first keeps the result deterministic.', 'Finding a diameter end.'),
      N(25, 'Returns, for each node, the larger of its distances to a and to b.', 'The farthest node from any node is always one end of the diameter.', 'dist[1] is from a and dist[2] from b; map pairs them up by node.', 'Running BFS from every node gives the same values at O(n) each.', 'The key fact about tree eccentricities.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Three breadth-first searches each visit every node and edge once; the adjacency list and three distance arrays take O(n) memory.' },
  },
  teaching: {
    statement: 'You are given a tree with n nodes, joined by n - 1 undirected edges. For every node, find how many edges lie on the path from it to the node farthest away from it. Return the n answers in node order. (Nodes here are numbered from 0; the original numbers them from 1.)',
    inputFormat: 'n: the number of nodes. edges: n - 1 pairs a b, each an undirected edge of the tree.',
    outputFormat: 'A list of n numbers: entry k is the largest distance from node k to any node.',
    intuition: 'Take any longest path in the tree, with ends a and b. For every node, the node farthest from it is always a or b: if some node c were farther, the path to c could be stitched into a path longer than the diameter. So two distance tables, from a and from b, answer every node.',
    bruteForce: 'BFS from every node and take the largest distance: O(n²), too slow for 200,000 nodes.',
    optimal: 'Find the diameter ends a and b with two BFS runs, run a third from b, and answer max(dist(a, i), dist(b, i)) for every i: O(n) time and memory.',
    edgeCases: ['n = 1 → no edges; the only answer is 0.', 'A path graph → the ends have the largest answers, the middle node the smallest.', 'A star → every leaf has answer 2 (1 if n = 2), the centre 1.', 'Several diameters → any one pair of ends gives the same answers.'],
    mistakes: ['Using only the distances from a (one diameter end), which is wrong for nodes nearer to a than to b.', 'Writing the BFS recursively as DFS on 200,000 nodes, which can overflow the call stack in some languages.', 'Mixing 0- and 1-based node numbers between the input and the arrays.'],
    hints: ['Think about a longest path in the tree. Where can a node\'s farthest node be?', 'How do you find both ends of a longest path with two searches?'],
    interview: 'State and briefly justify the lemma that the farthest node from any node is an end of a diameter. Mention the rerooting DP (down heights plus up values) as the general alternative that also handles weighted or more complex queries.',
  },
  examples: [
    { name: 'Branching tree', raw: { n: '6', edges: '0 1\n1 2\n1 3\n3 4\n4 5' }, why: 'The diameter runs from 0 (or 2) to 5; middle nodes have smaller answers.' },
    { name: 'One node', raw: { n: '1', edges: '' }, why: 'The smallest tree: no edges, answer [0].' },
    { name: 'A straight path', raw: { n: '5', edges: '0 1\n1 2\n2 3\n3 4' }, why: 'The ends score 4, the centre only 2.' },
    { name: 'A star', raw: { n: '5', edges: '2 0\n2 1\n2 3\n2 4' }, why: 'Every leaf is two edges from the other leaves; the centre is one edge from all.' },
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
