import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly edges: number[][];
}

const MAX_N = 8;

const header = solveNote(
  'returns a string of n characters with a 1 at every node that ends some longest path (diameter) of the tree, and 0 elsewhere',
  'n (nodes 0 to n - 1) and edges (each [a, b], one undirected tree edge)',
  'A plain function with an adjacency list; nothing here needs a class.',
  'Network layout: finding the machines at the far ends of the longest cable run.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The tree, with the current BFS layer distances drawn on the nodes. */
function treePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const pick = (k: string): unknown[] | null => (Array.isArray(v[k]) ? (v[k] as unknown[]) : null);
  const d = pick('d') ?? pick('db') ?? pick('da') ?? pick('d0') ?? [];
  const dist = Array.from({ length: input.n }, (_, k) => {
    const x = d[k];
    return typeof x === 'number' && x >= 0 ? x : null;
  });
  const queue = pick('queue') ?? [];
  const x = num(v['x']);
  const y = num(v['y']);
  const out = typeof v['out'] === 'string' ? v['out'] : '';
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([a, b]) => ({ u: a ?? 0, v: b ?? 0, w: 1 })),
    directed: false,
    current: x,
    settled: dist.flatMap((t, k) => (t === null ? [] : [k])),
    frontier: out !== '' ? [out] : queue.map(S),
    frontierLabel: out !== '' ? 'answer so far' : 'BFS queue',
    dist,
    edge: x !== null && y !== null ? [x, y] : null,
    treeEdges: [],
  };
}

export const findDiameterEndpointsOfATree = problem<In, string>({
  id: 'find-diameter-endpoints-of-a-tree',
  title: 'Find Diameter Endpoints of a Tree',
  source: restCredit(1096, 'Find Diameter Endpoints of a Tree', [tufPage('find-diameter-endpoints-of-a-tree', 'Find Diameter Endpoints of a Tree')]),
  family: 'tree',
  catalogueIds: ['t1096'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 2 to ${String(MAX_N)}. Nodes are numbered 0 to n - 1.` },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines of "a b", together forming one tree (connected, no cycles).' },
  ],
  limits: `2–${String(MAX_N)} nodes and exactly n - 1 edges forming a tree. (The original allows 100,000 nodes; eight keep every BFS visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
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
    const diameter = Math.max(...g.map((row) => Math.max(...row)));
    return g.map((row) => (row.some((x) => x === diameter) ? '1' : '0')).join('');
  },
  format: (o) => o,
  pic: treePic,
  brute: {
    name: 'BFS from every node',
    idea: 'Run a breadth-first search from every node and keep its eccentricity: the distance to the node farthest from it. The diameter D is the largest eccentricity; a node ends a diameter exactly when its own eccentricity equals D.',
    watch: ['adj', 'ecc', 'D', 'src', 'd', 'queue', 'h', 'x', 'y'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, (_, k) => edges.flatMap(([a, b]) => (a === k ? [b] : b === k ? [a] : [])));
  const ecc = [];
  let D = 0;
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
    D = Math.max(D, ecc[src]);
  }
  return ecc.map((e) => (e === D ? '1' : '0')).join('');
}`,
    notes: [
      header,
      N(2, 'Builds adj: for each node k, the far ends of every edge touching k.', 'BFS needs each node\'s neighbours as a list.', 'For node k, flatMap keeps b from edges [k, b] and a from edges [a, k].', 'Pushing both ends in one pass over the edges is O(n); this scan is O(n²) but fine for the brute force.', 'Turning an edge list into neighbour lists.'),
      N(3, 'Creates ecc, which will hold each node\'s eccentricity.', 'A node ends a diameter exactly when its farthest distance equals the diameter.', 'An empty array; entry src is pushed after the BFS from src.', 'Keeping the full n × n distance table also works but stores far more.', 'Per-node summaries of an all-pairs search.'),
      N(4, 'Starts D, the diameter so far, at 0.', 'D will become the largest eccentricity, which is the diameter.', 'A running maximum, raised after each search.', 'Taking Math.max over ecc after the loop gives the same value.', 'Keeping a global maximum while filling a table.'),
      N(5, 'Picks src, the node this BFS starts from.', 'Every node needs its own farthest distance.', 'src runs over all n nodes.', 'Running BFS only from a few chosen nodes is the faster approach.', 'Repeating a single-source search for all sources.'),
      N(6, 'Creates d, the distances from src, all unknown (-1).', '-1 marks a node not yet reached by this search.', 'A fresh array of n entries for each start node.', 'Infinity also works as "unreached", but -1 prints more simply.', 'Initialising a BFS distance array.'),
      N(7, 'Sets src\'s distance to itself as 0.', 'The search starts here, zero edges away.', 'A plain assignment into d.', 'Nothing else is known before the search begins.', 'Seeding a breadth-first search.'),
      N(8, 'Puts src in the queue.', 'BFS processes nodes in the order they are discovered.', 'An array used as a queue, read by a moving head index.', 'shift() removes the front but costs O(n) per call.', 'Starting a breadth-first search.'),
      N(9, 'Takes the next waiting node, at position h of the queue.', 'Nodes are expanded in order of their distance from src.', 'h moves forward; the loop stops when the queue is used up.', 'A head index avoids shift() and keeps the whole visit order visible.', 'The main loop of a BFS.'),
      N(10, 'Reads that node as x.', 'Its neighbours are about to be examined.', 'queue[h] is the node at the head.', 'Using queue[h] everywhere would make lines harder to read.', 'Dequeuing in a BFS.'),
      N(11, 'Visits each neighbour y of x.', 'An unreached neighbour is exactly one edge further than x.', 'for...of over the adjacency list of x.', 'Scanning the whole edge list instead would cost O(n) per node.', 'Expanding a node in a graph search.'),
      N(12, 'Checks whether y has not been reached yet.', 'The first time BFS reaches a node is along a shortest path.', 'd[y] is still -1 only for unreached nodes.', 'A separate visited array would hold the same information.', 'Avoiding revisits in a BFS.'),
      N(13, 'Sets y\'s distance one more than x\'s.', 'y is reached through x by one extra edge.', 'd[x] + 1 stored in d[y].', 'In a tree the path is unique, so this is also the only path.', 'Recording a BFS layer.'),
      N(14, 'Adds y to the back of the queue.', 'Its own neighbours will be explored later, in order.', 'push appends to the queue array.', 'A stack here would give depth-first order, still fine for trees but not for general graphs.', 'Enqueuing in a BFS.'),
      N(18, 'Saves src\'s eccentricity, its largest distance.', 'Only the farthest distance decides whether src ends a diameter.', 'Math.max over the finished distance array d.', 'Keeping the whole row would store n numbers instead of one.', 'Reducing a search result to one summary value.'),
      N(19, 'Raises D if src reaches farther than any node so far.', 'The diameter is the largest eccentricity of all nodes.', 'Math.max of the old D and the value just saved.', 'An if comparison does the same in two lines.', 'Updating a running maximum.'),
      N(21, 'Returns 1 for each node whose eccentricity is D, else 0, as one string.', 'Exactly those nodes have another node D away, so a longest path ends there.', 'map turns each eccentricity into a character and join glues them in node order.', 'A loop appending one character per node builds the same string.', 'Marking items that meet a condition.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n breadth-first searches each touch all n nodes and n - 1 edges; only one distance array and one eccentricity per node are kept.' },
  },
  optimal: {
    name: 'Three BFS runs from the two ends of one diameter',
    idea: 'BFS from any node; the farthest node a is an end of some diameter. BFS from a gives the diameter D and its other end b. In a tree, every node\'s farthest distance equals the larger of its distances to a and to b, so a node ends a diameter exactly when that larger value is D.',
    watch: ['u', 'v', 'src', 'd', 'queue', 'h', 'x', 'fresh', 'd0', 'a', 'da', 'D', 'b', 'db'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  function bfs(src) {
    const d = Array(n).fill(-1);
    d[src] = 0;
    const queue = [src];
    for (let h = 0; h < queue.length; h++) {
      const x = queue[h];
      const fresh = adj[x].filter((y) => d[y] === -1);
      fresh.forEach((y) => (d[y] = d[x] + 1));
      queue.push(...fresh);
    }
    return d;
  }
  const d0 = bfs(0);
  const a = d0.indexOf(Math.max(...d0));
  const da = bfs(a);
  const D = Math.max(...da);
  const b = da.indexOf(D);
  const db = bfs(b);
  return da.map((x, i) => (Math.max(x, db[i]) === D ? '1' : '0')).join('');
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'Each BFS needs every node\'s neighbours.', 'Array.from with a factory gives n separate empty arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list for a tree.'),
      N(3, 'Takes each edge [u, v] in turn.', 'Both ends of every edge must learn about each other.', 'Array destructuring of the pair.', 'Indexing e[0] and e[1] reads the same values.', 'Reading an edge list into a graph.'),
      N(4, 'Adds v to u\'s neighbour list.', 'From u you can step to v.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an undirected edge.'),
      N(5, 'Adds u to v\'s neighbour list.', 'The edge works both ways.', 'push on the other end\'s list.', 'Leaving this out would strand nodes behind one-way edges.', 'Recording the other direction of an undirected edge.'),
      N(7, 'Defines bfs, which returns every node\'s distance from src.', 'The method needs the same search three times.', 'A nested function that can see n and adj.', 'Copying the loop three times would triple the code.', 'Reusing a single-source shortest path routine.'),
      N(8, 'Creates d, all distances unknown (-1).', '-1 marks a node this search has not reached.', 'A fresh array of n entries per call.', 'Infinity works as well, but -1 prints more simply.', 'Initialising a BFS distance array.'),
      N(9, 'Sets the start node\'s distance to 0.', 'The search begins at src.', 'A plain assignment into d.', 'Nothing else is known yet.', 'Seeding a breadth-first search.'),
      N(10, 'Puts src in the queue.', 'Nodes are expanded in the order they are found.', 'An array read with a moving head index.', 'shift() would cost O(n) each time.', 'Starting a breadth-first search.'),
      N(11, 'Moves the head h to the next waiting node.', 'Each node is expanded once, nearest first.', 'The loop ends when the head passes the queue end.', 'A while loop with the same index is equivalent.', 'The main loop of a BFS.'),
      N(12, 'Reads that node as x.', 'Its neighbours are about to be examined.', 'queue[h] is the node at the head.', 'Writing queue[h] each time reads worse.', 'Dequeuing in a BFS.'),
      N(13, 'Lists fresh: the neighbours of x that this search has not reached yet.', 'The first time BFS reaches a node is along a shortest path, so only unreached neighbours get a distance.', 'filter keeps each y in adj[x] whose distance is still -1.', 'A loop with an if per neighbour does the same one neighbour per step.', 'Expanding a node in a graph search.'),
      N(14, 'Gives every fresh neighbour the distance of x plus one.', 'Each is reached through x by one extra edge; in a tree that path is the only one.', 'forEach writes d[y] for each fresh y.', 'Writing the distances one by one in a loop is equivalent.', 'Recording a BFS layer.'),
      N(15, 'Adds the fresh neighbours to the back of the queue.', 'Their own neighbours will be explored in their turn, nearest first.', 'push with the spread operator appends them all in order.', 'A recursive DFS would also give tree distances.', 'Enqueuing in a BFS.'),
      N(17, 'Returns the finished distance array.', 'The caller reads the farthest node and distances from it.', 'd now holds a distance for every node, since a tree is connected.', 'Returning only the farthest node would lose the per-node distances.', 'Handing a search result back.'),
      N(19, 'Runs BFS from node 0, giving d0.', 'Any start works: the farthest node from it ends some diameter.', 'One call to bfs.', 'Starting from a leaf instead changes nothing.', 'The first sweep of the double-BFS trick.'),
      N(20, 'Picks a, the first node farthest from node 0.', 'A farthest node from any start is an end of a diameter.', 'indexOf finds the first position of the maximum.', 'Any farthest node works; taking the first keeps it deterministic.', 'Finding one diameter end.'),
      N(21, 'Runs BFS from a, giving da.', 'Distances from one diameter end reveal the diameter and its other end.', 'A second call to bfs.', 'Recording parents here would also let you print the path.', 'The second sweep of the double-BFS trick.'),
      N(22, 'Takes D, the diameter, as the largest distance from a.', 'a ends a diameter, so its farthest node is D away.', 'Math.max over da.', 'D also equals the largest distance from b.', 'Reading the tree diameter.'),
      N(23, 'Picks b, a node exactly D away from a.', 'a and b are the two ends of one diameter.', 'indexOf finds the first node at distance D.', 'Any node at distance D works.', 'Finding the second diameter end.'),
      N(24, 'Runs BFS from b, giving db.', 'With da and db every node\'s farthest distance is known.', 'A third call to bfs.', 'Two sweeps would find one diameter; the third is needed to mark all endpoints.', 'Measuring every node against both ends.'),
      N(25, 'Returns 1 for each node that is D away from a or from b, else 0, as one string.', 'The farthest any node gets is max(da, db); a node ends a diameter exactly when that is D. Comparing only with da would miss ends on the far side of a.', 'map turns each node into a character and join glues them in node order.', 'A loop appending one character per node builds the same string, one step per node.', 'Marking nodes by their eccentricity.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Three breadth-first searches each visit n nodes and n - 1 edges once; the adjacency list and three distance arrays take linear memory.' },
  },
  teaching: {
    statement: 'You are given a tree with n nodes numbered 0 to n - 1, as a list of its n - 1 undirected edges. A diameter is a simple path with the largest possible number of edges; a tree can have several. Return a string of n characters where character i is 1 if node i is an end of at least one diameter, and 0 otherwise.',
    inputFormat: 'n: the number of nodes. edges: n - 1 pairs "a b", one per line, forming a tree.',
    outputFormat: 'A string of n characters, each 0 or 1, indexed by node number.',
    intuition: 'Node i ends a diameter exactly when its farthest node is D away. In a tree, the farthest node from anyone is always one of the two ends a, b of a single diameter, so two distance arrays (from a and from b) settle every node.',
    bruteForce: 'BFS from every node to get its eccentricity (farthest distance); D is the largest, and the nodes whose eccentricity is D are marked: O(n²) time.',
    optimal: 'BFS from 0 to find a, BFS from a to find D and b, BFS from b; mark i when max(da[i], db[i]) = D: three linear passes, O(n).',
    edgeCases: ['n = 2 → the single edge is the diameter, so both nodes are 1.', 'A star (one centre) → every leaf ends a diameter of length 2; the centre does not.', 'Several diameters sharing a middle → all their ends are marked, not just one pair.', 'A plain path → only its two ends are marked.'],
    mistakes: ['Marking only the two nodes a and b found by the double BFS, missing other diameters.', 'Checking only the distance from a (one end), which misses ends close to a.', 'Building the adjacency list one way only, so the search cannot walk back up.'],
    hints: ['Which node is the farthest from node i? Must it be one of the ends of a known diameter?', 'If you know distances from a and from b, what is node i\'s farthest distance?'],
    interview: 'Mention the classic double BFS for the diameter, then the eccentricity fact: in a tree, ecc(v) = max(dist(v, a), dist(v, b)). That turns "all endpoints" into a third BFS and a linear scan.',
  },
  examples: [
    { name: 'Two diameters share a middle', raw: { n: '6', edges: '0 1\n1 2\n1 3\n3 4\n3 5' }, why: 'Paths 0-1-3-4, 0-1-3-5, 2-1-3-4 and 2-1-3-5 all have 3 edges, so nodes 0, 2, 4 and 5 are ends.' },
    { name: 'Smallest tree', raw: { n: '2', edges: '0 1' }, why: 'With n = 2 the only edge is the diameter; both nodes are ends.' },
    { name: 'A star', raw: { n: '5', edges: '2 0\n2 1\n2 3\n2 4' }, why: 'Every pair of leaves is 2 apart through the centre, so all leaves are ends and the centre is not.' },
    { name: 'One long spine with a short branch', raw: { n: '7', edges: '0 1\n1 2\n2 3\n1 4\n4 5\n3 6' }, why: 'The unique diameter 5-4-1-2-3-6 has 5 edges; node 0 hangs off the middle and is not an end.' },
  ],
  generate(rand) {
    // Mostly 2-4 nodes: each node is visited by three traced searches. One in five uses 5 to 8 nodes.
    const n = rand() < 0.8 ? randInt(rand, 2, 4) : randInt(rand, 5, MAX_N);
    const lines: string[] = [];
    for (let k = 1; k < n; k++) {
      const p = randInt(rand, 0, k - 1);
      lines.push(rand() < 0.5 ? `${S(p)} ${S(k)}` : `${S(k)} ${S(p)}`);
    }
    return { n: S(n), edges: lines.join('\n') };
  },
});
