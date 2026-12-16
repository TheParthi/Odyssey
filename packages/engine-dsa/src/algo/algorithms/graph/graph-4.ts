import { err, intValue } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { ADJ_LINES, adjNotes, credit, graphInput, graphViz, N, randInt, randomGraph, traceAdj, type GraphIn } from './kit.js';

/**
 * The Odyssey Sheet's shortest-path problems (positions 397–400 and 402): shortest paths in a
 * DAG and in a unit-weight graph, the two word ladders, and printing a shortest path. Position
 * 401 (Dijkstra) is the upgraded legacy file algorithms/dijkstra.ts.
 *
 * Weighted edges are typed `0-1:4` (from-to:weight); commas, semicolons or new lines separate
 * them. The kit's edge parser is unweighted, so the weighted one lives here.
 */

const S = String;
const arr = (xs: ReadonlyArray<number | string>) => `[${xs.join(',')}]`;
const inf = (d: number) => (d === Infinity ? '∞' : S(d));

// ───────────────────────────── weighted graph input ─────────────────────────────

export type WEdge = [number, number, number];

export interface WGraphIn {
  readonly n: number;
  readonly edges: WEdge[];
}

interface WOpts {
  readonly maxEdges: number;
  readonly maxW: number;
  readonly directed: boolean;
  /** 0: nodes 0 to n − 1. 1: nodes 1 to n. */
  readonly base: 0 | 1;
}

/** `0-1:4, 1-2:7` → triples. Weights 1 to maxW; refuses self-loops and repeated edges. */
function weightedEdges(raw: string | undefined, field: string, n: number, o: WOpts): Parsed<WEdge[]> {
  const text = (raw ?? '').trim();
  if (text === '') return { ok: true, input: [] };
  const parts = text.split(/[,;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length > o.maxEdges) return err(field, `${S(parts.length)} edges is over the limit of ${S(o.maxEdges)}.`);
  const lo = o.base;
  const hi = n - 1 + o.base;
  const out: WEdge[] = [];
  const seen = new Set<string>();
  for (const p of parts) {
    const m = /^(\d+)\s*(?:-|->)\s*(\d+)\s*:\s*(\d+)$/.exec(p);
    if (m === null) return err(field, `"${p}" is not a weighted edge. Write from-to:weight, like ${S(lo)}-${S(lo + 1)}:4.`);
    const u = Number(m[1]);
    const v = Number(m[2]);
    const w = Number(m[3]);
    if (u < lo || v < lo || u > hi || v > hi) return err(field, `"${p}": nodes are numbered ${S(lo)} to ${S(hi)}.`);
    if (u === v) return err(field, `"${p}" joins a node to itself; self-loops are not allowed here.`);
    if (w < 1 || w > o.maxW) return err(field, `"${p}": weights are whole numbers from 1 to ${S(o.maxW)}.`);
    const key = o.directed ? `${S(u)}>${S(v)}` : `${S(Math.min(u, v))}-${S(Math.max(u, v))}`;
    if (seen.has(key)) return err(field, `"${p}" is listed twice; each edge may appear once.`);
    seen.add(key);
    out.push([u, v, w]);
  }
  return { ok: true, input: out };
}

const wText = (edges: ReadonlyArray<WEdge>) => edges.map(([u, v, w]) => `${S(u)}-${S(v)}:${S(w)}`).join(', ');

/** The `graph` picture with real weights. `n` is the number of drawn nodes (0 to n − 1). */
function wViz(
  n: number,
  edges: ReadonlyArray<WEdge>,
  directed: boolean,
  more: {
    current?: number | null | undefined;
    settled?: ReadonlyArray<number> | undefined;
    frontier?: ReadonlyArray<number | string> | undefined;
    frontierLabel?: string | undefined;
    dist?: ReadonlyArray<number> | undefined;
    edge?: [number, number] | null | undefined;
    tree?: ReadonlyArray<number> | undefined;
  } = {},
): Viz {
  return {
    kind: 'graph',
    n,
    edges: edges.map(([u, v, w]) => ({ u, v, w })),
    directed,
    current: more.current ?? null,
    settled: [...(more.settled ?? [])],
    frontier: (more.frontier ?? []).map((x) => S(x)),
    frontierLabel: more.frontierLabel ?? 'Waiting',
    dist: more.dist ? more.dist.map((d) => (d === Infinity || d < 0 ? null : d)) : new Array<number | null>(n).fill(null),
    edge: more.edge ?? null,
    // tree[v] = parent of v (or a negative / out-of-range value for none).
    treeEdges: (more.tree ?? []).flatMap((p, v) => (p >= 0 && p < n && p !== v ? [[p, v] as const] : [])),
  };
}

/** A shuffled copy (Fisher–Yates with the seeded generator). */
function shuffled<T>(rand: () => number, xs: ReadonlyArray<T>): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(rand, 0, i);
    const t = a[i] as T;
    a[i] = a[j] as T;
    a[j] = t;
  }
  return a;
}

// ───────────────────────────── 397 Shortest path in DAG ─────────────────────────────

const DAG_MAX_N = 7;
const DAG_MAX_E = 10;
const DAG_MAX_W = 20;

/** The cycle check that makes a typed directed graph a DAG (Kahn's count). */
function isAcyclic(n: number, edges: ReadonlyArray<WEdge>): boolean {
  const indeg = new Array<number>(n).fill(0);
  for (const [, v] of edges) indeg[v] = (indeg[v] ?? 0) + 1;
  const ready = indeg.flatMap((d, i) => (d === 0 ? [i] : []));
  let taken = 0;
  while (ready.length > 0) {
    const u = ready.pop() ?? 0;
    taken++;
    for (const [a, b] of edges) {
      if (a !== u) continue;
      indeg[b] = (indeg[b] ?? 0) - 1;
      if (indeg[b] === 0) ready.push(b);
    }
  }
  return taken === n;
}

const dagInput = {
  fields: [
    { name: 'n', label: 'Number of nodes', hint: `Nodes are numbered 0 to n − 1; distances are measured from node 0. 1 to ${S(DAG_MAX_N)}.` },
    { name: 'edges', label: 'Weighted edges', hint: `Directed from-to:weight, like 0-1:4, 1-2:7. Weights 1 to ${S(DAG_MAX_W)}. Up to ${S(DAG_MAX_E)}; no cycles.`, multiline: true },
  ],
  limits: `1–${S(DAG_MAX_N)} nodes, 0–${S(DAG_MAX_E)} directed edges with weights 1–${S(DAG_MAX_W)}, no cycles, self-loops or repeated edges. (The original allows 50 000 nodes and edges; this size keeps every relaxation visible.)`,
  parse(raw: Readonly<Record<string, string>>): Parsed<WGraphIn> {
    const n = intValue(raw['n'], 'n', 1, DAG_MAX_N);
    if (!n.ok) return n;
    const edges = weightedEdges(raw['edges'], 'edges', n.input, { maxEdges: DAG_MAX_E, maxW: DAG_MAX_W, directed: true, base: 0 });
    if (!edges.ok) return edges;
    if (!isAcyclic(n.input, edges.input)) return err('edges', 'These edges form a cycle; a DAG (directed acyclic graph) has none. Remove one edge of the loop.');
    return { ok: true, input: { n: n.input, edges: edges.input } };
  },
};

/** Independent check: memoised "best way in" recursion, valid because the graph has no cycles. */
function dagOracle({ n, edges }: WGraphIn): number[] {
  const memo = new Map<number, number>();
  const best = (v: number): number => {
    if (v === 0) return 0;
    const got = memo.get(v);
    if (got !== undefined) return got;
    let b = Infinity;
    for (const [u, x, w] of edges) if (x === v) b = Math.min(b, best(u) + w);
    memo.set(v, b);
    return b;
  };
  return Array.from({ length: n }, (_, v) => best(v)).map((d) => (d === Infinity ? -1 : d));
}

const dagFn = N(1, 'Declares solve, which returns the shortest distance from node 0 to every node of a weighted DAG.', 'The playground and the tests call solve with the node count and the weighted edge list.', 'Destructuring names n (the node count) and edges (the [from, to, weight] triples in typed order).', 'An edge list is how the graph is typed; the optimal version builds adjacency lists from it first.', 'Any shortest-path routine that takes a node count and a weighted edge list.');
const dagReturn = (line: number) =>
  N(line, 'Returns the distances, turning every Infinity into −1.', 'The problem asks for −1 at nodes that node 0 cannot reach.', 'map rewrites each entry: Infinity becomes −1, a real distance stays as it is.', 'Infinity is kept during the search because it compares correctly; −1 would wrongly look like the smallest distance.', 'Converting an internal "no path" marker into the agreed output value.');

const dagBrute: Approach<WGraphIn, number[]> = {
  key: 'brute',
  name: 'Relax every edge, n − 1 rounds (Bellman-Ford)',
  idea: 'Ignore the DAG shape: sweep the whole edge list n − 1 times, each time letting every edge improve its end node. After n − 1 sweeps every shortest path (at most n − 1 edges long) has been found, but most sweeps redo work, O(V × E).',
  listing: `function solve({ n, edges }) {
  const dist = new Array(n).fill(Infinity);
  dist[0] = 0;
  for (let round = 1; round < n; round++) {
    for (const [u, v, w] of edges) {
      if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
    }
  }
  return dist.map((d) => (d === Infinity ? -1 : d));
}`,
  syntaxLines: [7, 8, 10],
  notes: [
    dagFn,
    N(2, 'Gives every node the distance Infinity: no path is known yet.', 'Any real path must beat the starting value, and Infinity loses to every number.', 'new Array(n).fill(Infinity) makes one entry per node.', 'A huge number like 1e9 works in other languages; Infinity cannot overflow and reads clearly.', 'Starting any minimum search with "nothing found yet".'),
    N(3, 'Sets the distance of node 0, the source, to 0.', 'Every path starts at node 0, which is no distance from itself.', 'A single assignment at index 0.', 'Seeding only the source; other nodes get values only through edges.', 'The first line of every single-source shortest-path search.'),
    N(4, 'Repeats the sweep n − 1 times.', 'A shortest path visits each node at most once, so it has at most n − 1 edges; each sweep fixes at least one more edge of every path.', 'round runs from 1 to n − 1; with one node the loop does not run at all.', 'Stopping early when a sweep changes nothing is a common speed-up; this version keeps the plain bound.', 'Bellman-Ford, the shortest-path method that also survives negative weights.'),
    N(5, 'Walks every edge in typed order.', 'Without using the DAG order, any edge might be the one that improves a node.', 'Destructuring names the start u, the end v and the weight w.', 'Walking edges in topological order would finish in one sweep: that is the optimal approach.', 'Edge-list sweeps in Bellman-Ford and in distance-vector routing.'),
    N(6, 'Relaxes the edge: if going through u is shorter, v takes that distance.', 'This is the only way a distance ever improves.', 'Infinity + w is still Infinity, so an unreached u never changes v.', 'Strict < keeps an equal distance unchanged, so nothing is rewritten needlessly.', 'The relaxation step shared by every shortest-path algorithm.'),
    dagReturn(9),
  ],
  complexity: { time: 'O(V × E)', space: 'O(V)', reason: 'n − 1 sweeps over all E edges, each edge relaxed in O(1); only the distance array is stored besides the input.' },
  run({ n, edges }, t) {
    const dist = new Array<number>(n).fill(Infinity);
    let edge: [number, number] | null = null;
    const pic = () => wViz(n, edges, true, { dist, edge, current: 0 });
    t.emit('init', 2, `Every distance starts at Infinity: ${S(n)} node(s), no path known yet.`, pic(), [['dist', arr(dist.map(inf))]]);
    dist[0] = 0;
    t.emit('init', 3, 'Node 0 is the source, so its distance is 0.', pic(), [['dist', arr(dist.map(inf))]]);
    for (let round = 1; round < n; round++) {
      edge = null;
      t.emit('round', 4, `Sweep ${S(round)} of ${S(n - 1)} over all the edges.`, pic(), [['round', round]]);
      for (const [u, v, w] of edges) {
        edge = [u, v];
        t.emit('edge', 5, `Edge ${S(u)} → ${S(v)} with weight ${S(w)}.`, pic(), [['u', u], ['v', v], ['w', w]]);
        const du = dist[u] ?? Infinity;
        const dv = dist[v] ?? Infinity;
        if (du + w < dv) {
          dist[v] = du + w;
          t.emit('relax', 6, `${S(du)} + ${S(w)} = ${S(du + w)} beats ${inf(dv)}: dist[${S(v)}] becomes ${S(du + w)}.`, pic(), [['dist', arr(dist.map(inf))]]);
        } else {
          t.emit('keep', 6, du === Infinity ? `Node ${S(u)} is not reached yet, so this edge cannot help node ${S(v)}.` : `${S(du)} + ${S(w)} = ${S(du + w)} does not beat ${inf(dv)}; dist[${S(v)}] stays.`, pic(), [['dist', arr(dist.map(inf))]]);
        }
      }
    }
    edge = null;
    const out = dist.map((d) => (d === Infinity ? -1 : d));
    t.emit('return', 9, `Distances from node 0: ${arr(out)} (−1 means unreachable).`, pic(), [['result', arr(out)]]);
    return out;
  },
};

export const shortestPathDag: AlgorithmDef<WGraphIn, number[]> = {
  id: 'shortest-path-dag',
  title: 'Shortest path in DAG',
  source: credit(955, 'Shortest path in DAG', 397, 'shortest-path-in-dag'),
  family: 'graph',
  catalogueIds: ['t0955'],
  ...dagInput,
  optimalName: 'Topological order (Kahn), then relax each node once',
  approaches: [dagBrute],
  listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  const indeg = new Array(n).fill(0);
  for (const [u, v, w] of edges) {
    adj[u].push([v, w]);
    indeg[v]++;
  }
  const queue = [];
  for (let x = 0; x < n; x++) {
    if (indeg[x] === 0) queue.push(x);
  }
  const order = [];
  while (queue.length > 0) {
    const u = queue.shift();
    order.push(u);
    for (const [v] of adj[u]) {
      indeg[v]--;
      if (indeg[v] === 0) queue.push(v);
    }
  }
  const dist = new Array(n).fill(Infinity);
  dist[0] = 0;
  for (const u of order) {
    if (dist[u] === Infinity) continue;
    for (const [v, w] of adj[u]) {
      if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
    }
  }
  return dist.map((d) => (d === Infinity ? -1 : d));
}`,
  syntaxLines: [7, 11, 19, 20, 27, 28, 30],
  notes: [
    dagFn,
    N(2, 'Creates one empty list of outgoing edges per node.', 'Both the topological sort and the relaxation ask "which edges leave u?"', 'Array.from with a function gives every node its own array; fill([]) would share one.', 'Scanning the edge list each time would cost O(E) per node, as in the brute force.', 'Turning a directed edge list into adjacency lists.'),
    N(3, 'Starts every in-degree (number of incoming edges) at 0.', 'Kahn\'s topological sort takes a node once all its incoming edges are used up.', 'new Array(n).fill(0), one counter per node.', 'A DFS finishing order also gives a topological order; counting in-degrees avoids recursion.', 'Scheduling tasks whose prerequisites must finish first.'),
    N(4, 'Walks the edges in typed order.', 'Every edge goes into its start node\'s list and adds one to its end node\'s count.', 'Destructuring names the start u, the end v and the weight w.', 'One pass builds both structures at once.', 'Loading a weighted directed graph.'),
    N(5, 'Stores the edge as [v, w] in u\'s list.', 'Relaxing needs the target and the weight together.', 'push keeps edges in typed order.', 'Two parallel arrays would work but a pair keeps them together.', 'Weighted adjacency lists in every shortest-path code.'),
    N(6, 'Counts one more incoming edge for v.', 'v may only be taken after u, so it must wait for this edge.', 'The ++ operator adds one to the counter in place.', 'Storing the incoming edges themselves is not needed; a count is enough.', 'In-degree counting for Kahn\'s algorithm.'),
    N(8, 'Starts the queue of nodes ready to be ordered.', 'A node is ready when nothing points into it any more.', 'An empty array used first-in, first-out.', 'A stack also works and gives a different valid order; a queue reads most naturally.', 'The ready list of a topological sort.'),
    N(9, 'Looks at every node once.', 'Nodes with no incoming edges at all can start the order.', 'A plain counting loop from 0 to n − 1.', 'Going in index order makes the result predictable.', 'Seeding a topological sort.'),
    N(10, 'Queues the node if its in-degree is 0.', 'Nothing has to come before it.', 'One comparison and a push.', 'Node 0 need not come first: nodes before it simply stay unreachable.', 'Finding the start points of a dependency graph.'),
    N(12, 'Starts the topological order empty.', 'Nodes are appended in an order where every edge goes forwards.', 'An array that grows as nodes leave the queue.', 'Relaxing while sorting is possible; two clear phases are easier to follow.', 'Recording a build or course order.'),
    N(13, 'Repeats while some node is ready.', 'In a DAG every node becomes ready at some point, so the loop takes all n.', 'The condition is checked before each round.', 'A cycle would leave nodes stuck forever; the input check refuses cycles.', 'The main loop of Kahn\'s algorithm.'),
    N(14, 'Takes the oldest ready node off the front.', 'Its incoming edges are all used, so it may go next in the order.', 'shift removes and returns element 0.', 'A head index avoids shift\'s cost on large inputs; at 7 nodes it does not matter.', 'Processing ready jobs in arrival order.'),
    N(15, 'Appends that node to the order.', 'Every node that points to it is already earlier in the list.', 'push adds it at the end.', 'Recording it here lets the relaxation phase walk the list afterwards.', 'Building a topological order.'),
    N(16, 'Walks the edges leaving u.', 'Each of them is now "used": its end node has one fewer edge to wait for.', 'Only the target matters here, so destructuring takes [v].', 'The weight is ignored during sorting and used in the second phase.', 'Releasing dependents in a scheduler.'),
    N(17, 'Subtracts one from v\'s in-degree.', 'The edge from u is now accounted for.', 'The -- operator updates the counter in place.', 'Deleting the edge from a copy of the graph would cost more.', 'Kahn\'s algorithm\'s counter update.'),
    N(18, 'Queues v once its in-degree reaches 0.', 'All nodes pointing to v are now in the order, so v can follow them.', 'A comparison and a push to the back of the queue.', 'Checking for exactly 0 means each node is queued once.', 'Unlocking a task when its last prerequisite finishes.'),
    N(21, 'Gives every node the distance Infinity.', 'No path is known yet; any real path will beat it.', 'new Array(n).fill(Infinity).', 'Infinity rather than a large number cannot overflow and reads clearly.', 'Starting a shortest-path search.'),
    N(22, 'Sets the distance of node 0, the source, to 0.', 'Every path starts at node 0.', 'A single assignment at index 0.', 'Only the source is seeded; every other value comes through edges.', 'The first line of every single-source search.'),
    N(23, 'Walks the nodes in topological order.', 'When u is reached, every edge into u has already been relaxed, so dist[u] is final.', 'for...of over the order built above.', 'This single pass replaces the n − 1 sweeps of Bellman-Ford: that is the whole speed-up.', 'Dynamic programming over a DAG: longest paths, counting paths, critical paths.'),
    N(24, 'Skips a node that node 0 cannot reach.', 'Its distance is still Infinity, so its edges cannot give anyone a real path.', 'continue jumps straight to the next node in the order.', 'Relaxing anyway would also be harmless (Infinity + w stays Infinity); skipping says it plainly.', 'Ignoring unreachable parts of a graph.'),
    N(25, 'Walks the weighted edges leaving u.', 'Each one may give its end node a shorter route through u.', 'Destructuring names the target v and the weight w.', 'Only u\'s own edges, so each edge is relaxed exactly once overall.', 'Expanding a node in a shortest-path search.'),
    N(26, 'Relaxes the edge: if going through u is shorter, v takes that distance.', 'dist[u] is final, so this is the best any path through u can do for v.', 'One comparison and, when it wins, one assignment.', 'Strict < leaves equal distances alone.', 'The relaxation step of every shortest-path algorithm.'),
    dagReturn(29),
  ],
  complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'Building the lists and the topological sort each touch every node and edge once; the relaxation pass relaxes each edge once. The lists hold E entries and the arrays hold V.' },
  run({ n, edges }, t) {
    const adj: Array<Array<[number, number]>> = Array.from({ length: n }, () => []);
    const indeg = new Array<number>(n).fill(0);
    const order: number[] = [];
    const queue: number[] = [];
    const dist = new Array<number>(n).fill(Infinity);
    let phase: 'sort' | 'relax' = 'sort';
    let cur: number | null = null;
    let edge: [number, number] | null = null;
    const pic = () =>
      wViz(n, edges, true, {
        current: cur,
        edge,
        settled: order,
        frontier: phase === 'sort' ? queue : order,
        frontierLabel: phase === 'sort' ? 'Ready (in-degree 0)' : 'Topological order',
        dist: phase === 'relax' ? dist : indeg,
      });
    t.emit('adj', 2, `Make ${S(n)} empty edge list(s), one per node.`, pic(), []);
    t.emit('init', 3, 'Every in-degree starts at 0 (the numbers on the nodes are in-degrees for now).', pic(), [['indeg', arr(indeg)]]);
    for (const [u, v, w] of edges) {
      edge = [u, v];
      t.emit('edge', 4, `Next edge: ${S(u)} → ${S(v)}, weight ${S(w)}.`, pic(), [['u', u], ['v', v], ['w', w]]);
      adj[u]?.push([v, w]);
      t.emit('push', 5, `Add [${S(v)}, ${S(w)}] to the list of node ${S(u)}.`, pic(), [['adj[u]', JSON.stringify(adj[u])]]);
      indeg[v] = (indeg[v] ?? 0) + 1;
      t.emit('count', 6, `Node ${S(v)} now has ${S(indeg[v])} incoming edge(s).`, pic(), [['indeg', arr(indeg)]]);
    }
    if (edges.length === 0) t.emit('edge', 4, 'There are no edges, so every list stays empty and every in-degree stays 0.', pic(), []);
    edge = null;
    t.emit('init', 8, 'Start an empty queue of ready nodes.', pic(), [['queue', '[]']]);
    for (let x = 0; x < n; x++) {
      cur = x;
      t.emit('scan', 9, `Look at node ${S(x)}.`, pic(), [['x', x]]);
      const ready = indeg[x] === 0;
      if (ready) queue.push(x);
      t.emit('seed', 10, ready ? `Node ${S(x)} has in-degree 0: nothing must come first, so it is ready.` : `Node ${S(x)} still waits for ${S(indeg[x])} edge(s).`, pic(), [['queue', arr(queue)]]);
    }
    cur = null;
    t.emit('init', 12, 'The topological order starts empty.', pic(), [['order', '[]']]);
    for (;;) {
      t.emit('loop', 13, queue.length > 0 ? `${S(queue.length)} node(s) are ready: ${queue.join(', ')}.` : `No node is ready: all ${S(n)} node(s) are ordered.`, pic(), [['queue', arr(queue)]]);
      if (queue.length === 0) break;
      const u = queue.shift() ?? 0;
      cur = u;
      t.emit('dequeue', 14, `Take node ${S(u)} from the front of the queue.`, pic(), [['u', u]]);
      order.push(u);
      t.emit('order', 15, `Node ${S(u)} is number ${S(order.length)} in the topological order.`, pic(), [['order', arr(order)]]);
      for (const [v] of adj[u] ?? []) {
        edge = [u, v];
        t.emit('edge', 16, `Edge ${S(u)} → ${S(v)} is now used.`, pic(), [['v', v]]);
        indeg[v] = (indeg[v] ?? 0) - 1;
        t.emit('dec', 17, `Node ${S(v)} now waits for ${S(indeg[v])} edge(s).`, pic(), [['indeg', arr(indeg)]]);
        const ready = indeg[v] === 0;
        if (ready) queue.push(v);
        t.emit('ready', 18, ready ? `Node ${S(v)} has nothing left to wait for: it joins the queue.` : `Node ${S(v)} still has an edge to wait for.`, pic(), [['queue', arr(queue)]]);
      }
      edge = null;
    }
    phase = 'relax';
    cur = null;
    t.emit('init', 21, `Order found: ${order.join(' → ')}. Now every distance starts at Infinity (the numbers on the nodes are distances from here on).`, pic(), [['dist', arr(dist.map(inf))]]);
    dist[0] = 0;
    t.emit('init', 22, 'Node 0 is the source, so its distance is 0.', pic(), [['dist', arr(dist.map(inf))]]);
    for (const u of order) {
      cur = u;
      edge = null;
      t.emit('node', 23, `Next in topological order: node ${S(u)}. Every edge into it is already relaxed, so ${inf(dist[u] ?? Infinity)} is final.`, pic(), [['u', u]]);
      const du = dist[u] ?? Infinity;
      if (du === Infinity) {
        t.emit('skip', 24, `Node ${S(u)} cannot be reached from 0; its edges cannot help anyone.`, pic(), [['dist[u]', '∞']]);
        continue;
      }
      t.emit('reach', 24, `Node ${S(u)} is reached at distance ${S(du)}; try its edges.`, pic(), [['dist[u]', du]]);
      for (const [v, w] of adj[u] ?? []) {
        edge = [u, v];
        t.emit('edge', 25, `Edge ${S(u)} → ${S(v)} with weight ${S(w)}.`, pic(), [['v', v], ['w', w]]);
        const dv = dist[v] ?? Infinity;
        if (du + w < dv) {
          dist[v] = du + w;
          t.emit('relax', 26, `${S(du)} + ${S(w)} = ${S(du + w)} beats ${inf(dv)}: dist[${S(v)}] becomes ${S(du + w)}.`, pic(), [['dist', arr(dist.map(inf))]]);
        } else {
          t.emit('keep', 26, `${S(du)} + ${S(w)} = ${S(du + w)} does not beat ${inf(dv)}; dist[${S(v)}] stays.`, pic(), [['dist', arr(dist.map(inf))]]);
        }
      }
    }
    cur = null;
    edge = null;
    const out = dist.map((d) => (d === Infinity ? -1 : d));
    t.emit('return', 29, `Distances from node 0: ${arr(out)} (−1 means unreachable).`, pic(), [['result', arr(out)]]);
    return out;
  },
  oracle: dagOracle,
  format: (o) => o.join(' '),
  teaching: {
    statement: 'A directed acyclic graph (DAG) has n nodes numbered 0 to n − 1 and weighted edges. Find the length of the shortest path from node 0 to every node. A node that node 0 cannot reach gets −1.',
    inputFormat: 'n (1 to 7), then the edges as from-to:weight, like 0-1:4, 1-2:7. Weights are 1 to 20. The edges must not form a cycle.',
    outputFormat: 'n numbers: the shortest distance from node 0 to each node in index order, −1 for unreachable nodes. Node 0 itself is always 0.',
    intuition: 'In a DAG you can line the nodes up so every edge points forwards. Walk that line from left to right: by the time you reach a node, every edge that could arrive at it has already been tried, so its distance is final, and one pass over the edges is enough.',
    bruteForce: 'Bellman-Ford: sweep the whole edge list n − 1 times, relaxing every edge each time. It works on any graph without negative cycles, but it does not use the DAG shape and costs O(V × E).',
    optimal: 'Topologically sort the DAG (Kahn\'s in-degree queue), set dist[0] = 0 and everything else to Infinity, then take the nodes in that order and relax each one\'s outgoing edges once. Finally turn Infinity into −1. O(V + E).',
    edgeCases: ['A single node with no edges: the answer is [0].', 'Nodes that come before 0 in the topological order can never be reached and stay −1.', 'A node reachable by a direct heavy edge and a light detour takes the detour.', 'A graph split into pieces: only node 0\'s piece gets real distances.'],
    mistakes: ['Relaxing nodes in index order instead of topological order, so a distance is used before it is final.', 'Returning Infinity (or a huge number) instead of −1 for unreachable nodes.', 'Relaxing edges out of unreachable nodes with a fake large distance and producing nonsense values.', 'Running plain BFS, which counts edges instead of adding weights.'],
    hints: ['If every edge pointed left to right, in which order would you want to process the nodes?', 'When you reach a node in that order, can any later node still improve it?', 'How do you get such an order? Think about nodes with nothing pointing into them.'],
    interview: 'Say up front that the DAG property is the key: topological order lets you relax each edge exactly once, O(V + E), and it even works with negative weights. Mention that the same pass gives longest paths in a DAG, and that Dijkstra would also work here (positive weights) but costs a log factor.',
  },
  examples: [
    { name: 'Detour wins', raw: { n: '6', edges: '0-1:7, 0-2:2, 2-1:3, 1-3:1, 2-4:9, 3-4:2, 4-5:4' }, why: 'Node 1 is cheaper through 2 (2 + 3 = 5) than directly (7), and node 4 through 1 and 3 (8) beats 2 → 4 (11): [0, 5, 2, 6, 8, 12].' },
    { name: 'Nodes before the source', raw: { n: '5', edges: '3-0:4, 3-1:2, 0-2:6, 4-2:1' }, why: 'Nodes 3 and 4 come before 0 in the order and node 1 is only reachable from 3, so three nodes stay −1: [0, -1, 6, -1, -1].' },
    { name: 'Single node', raw: { n: '1', edges: '' }, why: 'The smallest graph: node 0 alone, distance 0.' },
    { name: 'Many routes', raw: { n: '7', edges: '0-1:1, 0-2:4, 1-2:2, 1-3:6, 2-3:3, 2-5:8, 3-4:1, 4-5:2, 5-6:3, 3-6:9' }, why: 'Every node has two ways in; the order makes each final before it is used: [0, 1, 3, 6, 7, 9, 12].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, DAG_MAX_N);
    // Edges only go forward in a random line-up of the nodes, so there is never a cycle.
    const line = shuffled(rand, Array.from({ length: n }, (_, i) => i));
    if (rand() < 0.7) line.sort((a, b) => (a === 0 ? -1 : b === 0 ? 1 : 0));
    const p = 0.2 + rand() * 0.4;
    const out: WEdge[] = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (rand() < p) out.push([line[i] ?? 0, line[j] ?? 0, randInt(rand, 1, DAG_MAX_W)]);
    return { n: S(n), edges: wText(shuffled(rand, out).slice(0, DAG_MAX_E)) };
  },
};

// ───────────────────────────── 398 Shortest path with unit weights ─────────────────────────────

const unitInput = graphInput({ maxN: 7, maxEdges: 10, directed: false });

/** Independent check: Floyd–Warshall on the 0/1 adjacency matrix. */
function unitOracle({ n, edges }: GraphIn): number[] {
  const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [u, v] of edges) {
    (d[u] as number[])[v] = 1;
    (d[v] as number[])[u] = 1;
  }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const via = (d[i]?.[k] ?? Infinity) + (d[k]?.[j] ?? Infinity);
    if (via < (d[i]?.[j] ?? Infinity)) (d[i] as number[])[j] = via;
  }
  return (d[0] ?? []).map((x) => (x === Infinity ? -1 : x));
}

const unitFn = N(1, 'Declares solve, which returns how many edges separate node 0 from every node.', 'The playground and the tests call solve with the node count and the edge list.', 'Destructuring names n (the node count) and edges (the [u, v] pairs in typed order).', 'Every edge counts as length 1, so the edge list needs no weights.', 'Any routine that takes an unweighted graph as a node count plus an edge list.');

const unitBrute: Approach<GraphIn, number[]> = {
  key: 'brute',
  name: 'Relax every edge both ways, n − 1 rounds',
  idea: 'Treat each edge as weight 1 and run Bellman-Ford: sweep all edges n − 1 times, letting each end improve the other. It ignores the fact that all weights are equal, so it does O(V × E) work where BFS needs O(V + E).',
  listing: `function solve({ n, edges }) {
  const dist = new Array(n).fill(Infinity);
  dist[0] = 0;
  for (let round = 1; round < n; round++) {
    for (const [u, v] of edges) {
      if (dist[u] + 1 < dist[v]) dist[v] = dist[u] + 1;
      if (dist[v] + 1 < dist[u]) dist[u] = dist[v] + 1;
    }
  }
  return dist.map((d) => (d === Infinity ? -1 : d));
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    unitFn,
    N(2, 'Gives every node the distance Infinity: no path is known yet.', 'Any real path must beat the starting value, and Infinity loses to every number.', 'new Array(n).fill(Infinity), one entry per node.', 'Infinity is safe to add 1 to; −1 would need a special case in every comparison.', 'Starting a minimum search with "nothing found yet".'),
    N(3, 'Sets the distance of node 0, the source, to 0.', 'Every path is measured from node 0.', 'A single assignment at index 0.', 'Only the source is seeded; every other value comes through edges.', 'The first line of every single-source shortest-path search.'),
    N(4, 'Repeats the sweep n − 1 times.', 'A shortest path has at most n − 1 edges, and each sweep extends every path by at least one edge.', 'round runs from 1 to n − 1; with one node it never runs.', 'Stopping when a sweep changes nothing would be faster; the plain bound is easier to trust.', 'Bellman-Ford on any graph without negative cycles.'),
    N(5, 'Walks every edge in typed order.', 'Any edge might shorten one of its two ends.', 'Destructuring names the two endpoints u and v.', 'BFS instead walks each node\'s edges once, in distance order.', 'Edge-list sweeps in Bellman-Ford.'),
    N(6, 'Lets the edge improve v: one step past u.', 'If u is reached, v is at most one edge further.', 'Infinity + 1 is still Infinity, so an unreached u changes nothing.', 'Strict < keeps an equal distance unchanged.', 'Relaxation with weight 1.'),
    N(7, 'Lets the same edge improve u: one step past v.', 'The graph is undirected, so the edge works both ways.', 'The mirror of the line above.', 'A directed graph would leave this line out.', 'Two-way relaxation in undirected graphs.'),
    N(10, 'Returns the distances, turning Infinity into −1.', 'The problem asks for −1 at nodes that node 0 cannot reach.', 'map rewrites each entry: Infinity becomes −1, real distances stay.', 'Converting only at the end keeps the comparisons above simple.', 'Turning an internal marker into the agreed output.'),
  ],
  complexity: { time: 'O(V × E)', space: 'O(V)', reason: 'n − 1 sweeps over all E edges, two O(1) relaxations per edge; only the distance array is stored besides the input.' },
  run({ n, edges }, t) {
    const dist = new Array<number>(n).fill(Infinity);
    let edge: [number, number] | null = null;
    const pic = () => graphViz(n, edges, { current: 0, edge, dist: dist.map((d) => (d === Infinity ? null : d)) });
    t.emit('init', 2, `Every distance starts at Infinity: ${S(n)} node(s), no path known yet.`, pic(), [['dist', arr(dist.map(inf))]]);
    dist[0] = 0;
    t.emit('init', 3, 'Node 0 is the source, so its distance is 0.', pic(), [['dist', arr(dist.map(inf))]]);
    const relax = (line: number, a: number, b: number) => {
      const da = dist[a] ?? Infinity;
      const db = dist[b] ?? Infinity;
      if (da + 1 < db) {
        dist[b] = da + 1;
        t.emit('relax', line, `${S(da)} + 1 = ${S(da + 1)} beats ${inf(db)}: dist[${S(b)}] becomes ${S(da + 1)}.`, pic(), [['dist', arr(dist.map(inf))]]);
      } else {
        t.emit('keep', line, da === Infinity ? `Node ${S(a)} is not reached yet, so it cannot help node ${S(b)}.` : `${S(da)} + 1 = ${S(da + 1)} does not beat ${inf(db)}; dist[${S(b)}] stays.`, pic(), [['dist', arr(dist.map(inf))]]);
      }
    };
    for (let round = 1; round < n; round++) {
      edge = null;
      t.emit('round', 4, `Sweep ${S(round)} of ${S(n - 1)} over all the edges.`, pic(), [['round', round]]);
      for (const [u, v] of edges) {
        edge = [u, v];
        t.emit('edge', 5, `Next edge: ${S(u)}-${S(v)}, length 1.`, pic(), [['u', u], ['v', v]]);
        relax(6, u, v);
        relax(7, v, u);
      }
    }
    edge = null;
    const out = dist.map((d) => (d === Infinity ? -1 : d));
    t.emit('return', 10, `Edges from node 0: ${arr(out)} (−1 means unreachable).`, pic(), [['result', arr(out)]]);
    return out;
  },
};

export const shortestPathUnit: AlgorithmDef<GraphIn, number[]> = {
  id: 'shortest-path-unit',
  title: 'Shortest path in undirected graph with unit weights',
  source: credit(961, 'Shortest path in undirected graph with unit weights', 398, 'shortest-path-in-undirected-graph-with-unit-weights'),
  family: 'graph',
  catalogueIds: ['t0961'],
  ...unitInput,
  optimalName: 'Breadth-first search from node 0',
  approaches: [unitBrute],
  listing: `function solve({ n, edges }) {
${ADJ_LINES}
  const dist = new Array(n).fill(-1);
  dist[0] = 0;
  const queue = [0];
  while (queue.length > 0) {
    const u = queue.shift();
    for (const v of adj[u]) {
      if (dist[v] === -1) {
        dist[v] = dist[u] + 1;
        queue.push(v);
      }
    }
  }
  return dist;
}`,
  syntaxLines: [6, 16, 17, 18, 20],
  notes: [
    unitFn,
    ...adjNotes(2),
    N(7, 'Marks every node unreached with −1.', 'The answer already uses −1 for "cannot be reached", so the array can be returned as it is.', 'new Array(n).fill(-1).', 'A separate seen array plus distances works too; one array doing both is shorter.', 'BFS distance tables, where −1 doubles as "not visited".'),
    N(8, 'Sets the distance of node 0, the source, to 0.', 'Every distance is counted from node 0; this also marks it visited.', 'A single assignment at index 0.', 'Marking it before the loop stops a neighbour from queueing node 0 again.', 'Seeding a breadth-first search.'),
    N(9, 'Puts node 0 in the queue.', 'The search spreads out from it, one ring of neighbours at a time.', 'An array used as a queue: push at the back, shift from the front.', 'A head index avoids shift\'s cost on big graphs; at 7 nodes it does not matter.', 'Starting any BFS.'),
    N(10, 'Repeats while some node waits in the queue.', 'An empty queue means everything reachable has its distance.', 'The condition is checked before each round.', 'The queue grows while it is read, so a fixed-count loop cannot be used.', 'The main loop of BFS.'),
    N(11, 'Takes the oldest waiting node.', 'First in, first out means nodes leave in order of distance: all at 1, then all at 2, and so on.', 'shift removes and returns element 0.', 'That order is exactly why BFS finds shortest paths when every edge costs 1.', 'Level-by-level processing.'),
    N(12, 'Walks the neighbours of u in edge order.', 'Each unreached neighbour is exactly one edge further than u.', 'for...of over the adjacency list.', 'Weighted edges would need Dijkstra instead; here every step costs the same.', 'Expanding a node in BFS.'),
    N(13, 'Checks that the neighbour has no distance yet.', 'The first time BFS reaches a node is along a shortest path; later arrivals are never shorter.', 'dist[v] === -1 means not reached.', 'Without the check a node could be queued and rewritten again with a longer distance.', 'The visited test of every BFS.'),
    N(14, 'Gives the neighbour its distance: one more than u.', 'u is the closest known way in, and the edge costs 1.', 'dist[u] + 1, written once and never changed.', 'Setting it when queued (not when taken out) also marks it visited.', 'Unit-weight shortest paths: fewest moves, fewest hops.'),
    N(15, 'Adds the neighbour to the back of the queue.', 'Its own neighbours will be one edge further still.', 'push appends at the back.', 'A stack here would give depth-first order and wrong distances.', 'Growing a BFS frontier.'),
    N(19, 'Returns the distances.', 'Unreached nodes still hold −1, which is the required answer for them.', 'The array itself, no conversion needed.', 'Choosing −1 as the starting mark is what makes this line so short.', 'The end of a BFS distance search.'),
  ],
  complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'Building the lists touches each edge once; BFS takes each node out of the queue once and reads each list entry once (2E in all). The lists hold 2E entries; the distances and queue hold V.' },
  run({ n, edges }, t) {
    const dist = new Array<number>(n).fill(-1);
    const queue: number[] = [];
    let cur: number | null = null;
    let edge: [number, number] | null = null;
    const pic = () => graphViz(n, edges, { current: cur, edge, frontier: queue, frontierLabel: 'Queue (front first)', dist: dist.map((d) => (d < 0 ? null : d)), settled: dist.flatMap((d, i) => (d >= 0 && !queue.includes(i) ? [i] : [])) });
    const adj = traceAdj(t, 2, n, edges, (_a, e) => graphViz(n, edges, { edge: e }));
    t.emit('init', 7, `Every node starts unreached (−1): ${S(n)} node(s).`, pic(), [['dist', arr(dist)]]);
    dist[0] = 0;
    t.emit('init', 8, 'Node 0 is the source, so its distance is 0.', pic(), [['dist', arr(dist)]]);
    queue.push(0);
    t.emit('queue', 9, 'Put node 0 in the queue.', pic(), [['queue', '[0]']]);
    for (;;) {
      edge = null;
      t.emit('loop', 10, queue.length > 0 ? `${S(queue.length)} node(s) wait: ${queue.join(', ')}.` : 'The queue is empty: every node reachable from 0 has its distance.', pic(), [['queue', arr(queue)]]);
      if (queue.length === 0) break;
      const u = queue.shift() ?? 0;
      cur = u;
      t.emit('dequeue', 11, `Take node ${S(u)} (distance ${S(dist[u])}) from the front.`, pic(), [['u', u]]);
      for (const v of adj[u] ?? []) {
        edge = [u, v];
        t.emit('neighbour', 12, `Neighbour ${S(v)} of node ${S(u)}.`, pic(), [['v', v]]);
        const fresh = dist[v] === -1;
        t.emit('check', 13, fresh ? `Node ${S(v)} has no distance yet: this is the first, and so shortest, way to it.` : `Node ${S(v)} already has distance ${S(dist[v])}; a later arrival is never shorter.`, pic(), [['dist[v]', dist[v]]]);
        if (fresh) {
          dist[v] = (dist[u] ?? 0) + 1;
          t.emit('set', 14, `dist[${S(v)}] = ${S(dist[u])} + 1 = ${S(dist[v])}.`, pic(), [['dist', arr(dist)]]);
          queue.push(v);
          t.emit('enqueue', 15, `Node ${S(v)} joins the back of the queue.`, pic(), [['queue', arr(queue)]]);
        }
      }
    }
    cur = null;
    t.emit('return', 19, `Edges from node 0: ${arr(dist)} (−1 means unreachable).`, pic(), [['result', arr(dist)]]);
    return [...dist];
  },
  oracle: unitOracle,
  format: (o) => o.join(' '),
  teaching: {
    statement: 'An undirected graph has n nodes numbered 0 to n − 1, and every edge has length 1. For every node, find the fewest edges on a path from node 0 to it, or −1 if node 0 cannot reach it.',
    inputFormat: 'n (1 to 7), then the edges as pairs like 0-1, 1-2. Undirected; no self-loops or repeated edges.',
    outputFormat: 'n numbers: the distance from node 0 to each node in index order, −1 for unreachable nodes. Node 0 itself is 0.',
    intuition: 'Drop a stone at node 0 and watch the ripples: first every node one edge away, then two, then three. BFS\'s queue keeps exactly that order, so the first time it touches a node is along a shortest path.',
    bruteForce: 'Treat each edge as weight 1 and run Bellman-Ford: n − 1 sweeps over every edge, each end improving the other. Correct, but O(V × E), because it never uses the fact that all edges are equal.',
    optimal: 'BFS from node 0 with a distance array that starts at −1. When a node is taken from the queue, every unreached neighbour gets its distance + 1 and joins the queue. Each node and edge is handled once: O(V + E).',
    edgeCases: ['A single node: the answer is [0].', 'Nodes in another piece of the graph stay −1.', 'A cycle: the far side is reached from both directions, and the first arrival wins.', 'Node 0 with no edges: everything except node 0 is −1.'],
    mistakes: ['Marking a node when it leaves the queue instead of when it joins, so it gets queued twice.', 'Using a stack (DFS), which finds a path but not the shortest one.', 'Building only one direction of each undirected edge.', 'Returning Infinity or a large number instead of −1.'],
    hints: ['When every edge costs the same, which nodes are at distance 1? Which at distance 2?', 'What data structure hands nodes back in the order you found them?', 'Can a node reached later in BFS ever be closer than when it was first reached?'],
    interview: 'Name it straight away: unit weights mean BFS gives shortest paths in O(V + E). Explain why (the queue hands nodes back in order of distance), and mention that weights 0/1 need a deque and general non-negative weights need Dijkstra.',
  },
  examples: [
    { name: 'Rings of neighbours', raw: { n: '7', edges: '0-2, 2-5, 0-4, 4-5, 5-6, 6-3, 4-1' }, why: 'Nodes 2 and 4 are one edge away, 5 and 1 two, 6 three and 3 four: [0, 2, 1, 4, 1, 2, 3].' },
    { name: 'A piece apart', raw: { n: '5', edges: '0-1, 1-2, 3-4' }, why: 'Nodes 3 and 4 are joined to each other but not to 0, so they stay −1: [0, 1, 2, -1, -1].' },
    { name: 'Lonely source', raw: { n: '4', edges: '2-3, 1-3' }, why: 'Node 0 has no edges at all, so nothing else can be reached: [0, -1, -1, -1].' },
    { name: 'Around a cycle', raw: { n: '6', edges: '0-1, 1-2, 2-3, 3-4, 4-5, 5-0' }, why: 'The far node 3 is three edges away either way round; node 5 is one edge back: [0, 1, 2, 3, 2, 1].' },
  ],
  generate: (rand) => randomGraph(rand, { maxN: 7, maxEdges: 10 }),
};

// ───────────────────────────── 399 / 400 Word ladders: shared input ─────────────────────────────

export interface LadderIn {
  readonly startWord: string;
  readonly targetWord: string;
  readonly wordList: string[];
}

const LADDER_MAX_WORDS = 8;
const LADDER_MAX_LEN = 3;

const ladderInput = {
  fields: [
    { name: 'startWord', label: 'Start word', hint: `Lowercase, 1 to ${S(LADDER_MAX_LEN)} letters. It need not be in the list.` },
    { name: 'targetWord', label: 'Target word', hint: 'Same length as the start word, and different from it.' },
    { name: 'wordList', label: 'Word list', hint: `Up to ${S(LADDER_MAX_WORDS)} different words of the same length, separated by commas or spaces.` },
  ],
  limits: `Words of 1–${S(LADDER_MAX_LEN)} lowercase letters, all the same length; 1–${S(LADDER_MAX_WORDS)} different words in the list; start and target differ. (The original allows 100 words of up to 10 letters; this size keeps every step visible.)`,
  parse(raw: Readonly<Record<string, string>>): Parsed<LadderIn> {
    const one = (field: string): Parsed<string> => {
      const w = (raw[field] ?? '').trim();
      if (!new RegExp(`^[a-z]{1,${S(LADDER_MAX_LEN)}}$`).test(w)) return err(field, `Enter one word of 1 to ${S(LADDER_MAX_LEN)} lowercase letters (a to z).`);
      return { ok: true, input: w };
    };
    const start = one('startWord');
    if (!start.ok) return start;
    const target = one('targetWord');
    if (!target.ok) return target;
    if (target.input.length !== start.input.length) return err('targetWord', `The target has ${S(target.input.length)} letter(s) but the start word has ${S(start.input.length)}; they must match.`);
    if (target.input === start.input) return err('targetWord', 'The target must differ from the start word.');
    const words = (raw['wordList'] ?? '').split(/[\s,;]+/).map((w) => w.trim()).filter((w) => w.length > 0);
    if (words.length === 0) return err('wordList', 'Enter at least one word.');
    if (words.length > LADDER_MAX_WORDS) return err('wordList', `${S(words.length)} words is over the limit of ${S(LADDER_MAX_WORDS)}.`);
    const seen = new Set<string>();
    for (const w of words) {
      if (!/^[a-z]+$/.test(w)) return err('wordList', `"${w}" may only contain lowercase letters a to z.`);
      if (w.length !== start.input.length) return err('wordList', `"${w}" has ${S(w.length)} letter(s); every word must have ${S(start.input.length)}, like the start word.`);
      if (seen.has(w)) return err('wordList', `"${w}" is listed twice; each word may appear once.`);
      seen.add(w);
    }
    return { ok: true, input: { startWord: start.input, targetWord: target.input, wordList: words } };
  },
};

/** Random ladders over a tiny alphabet, so that one-letter neighbours are common. */
function randomLadder(rand: () => number): Record<string, string> {
  const len = randInt(rand, 1, LADDER_MAX_LEN);
  const letters = 'abcd'.slice(0, randInt(rand, 2, len === 1 ? 4 : 3));
  let all = [''];
  for (let i = 0; i < len; i++) all = all.flatMap((w) => [...letters].map((c) => w + c));
  const pool = shuffled(rand, all);
  const start = pool[0] ?? 'a';
  const rest = pool.slice(1);
  const k = randInt(rand, 1, Math.min(LADDER_MAX_WORDS, rest.length));
  const list = rest.slice(0, k);
  if (rand() < 0.2 && list.length < LADDER_MAX_WORDS) list.splice(randInt(rand, 0, list.length), 0, start);
  const target = rand() < 0.85 ? (list.filter((w) => w !== start)[randInt(rand, 0, list.filter((w) => w !== start).length - 1)] ?? rest[0] ?? 'b') : (rest[rest.length - 1] ?? 'b');
  return { startWord: start, targetWord: target, wordList: list.join(', ') };
}

const oneApartCheck = (a: string, b: string) => {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d === 1;
};

/** Independent check: grow the reachable set one layer at a time; layer k holds the words first met after k changes. */
function ladderLayers({ startWord, wordList }: LadderIn): Map<string, number> {
  const depth = new Map<string, number>([[startWord, 1]]);
  let layer = [startWord];
  while (layer.length > 0) {
    const next: string[] = [];
    for (const w of wordList) {
      if (depth.has(w)) continue;
      if (layer.some((x) => oneApartCheck(x, w))) next.push(w);
    }
    for (const w of next) depth.set(w, (depth.get(layer[0] ?? startWord) ?? 0) + 1);
    layer = next;
  }
  return depth;
}

/** The `hash` picture for a ladder: one row per word, its state as the value. */
function ladderViz(words: ReadonlyArray<string>, state: ReadonlyMap<string, string>, hot: string | null, found: boolean | null): Viz {
  return {
    kind: 'hash',
    values: [],
    marks: {},
    highlight: [],
    table: words.map((w) => ({ key: w, value: state.get(w) ?? 'unused' })),
    hot,
    found,
  };
}

/** Start word first (if it is not in the list), then the list in typed order. */
const ladderWords = ({ startWord, wordList }: LadderIn) => (wordList.includes(startWord) ? [...wordList] : [startWord, ...wordList]);

// ───────────────────────────── 399 Word ladder I ─────────────────────────────

const ladder1Fn = N(1, 'Declares solve, which returns how many words the shortest ladder from startWord to targetWord has (0 if none).', 'The playground and the tests call solve with the two words and the word list.', 'Destructuring names the start word, the target word and the list of allowed words.', 'Returning the count only; word ladder II returns the ladders themselves.', 'Shortest-transformation puzzles: one small change per step, every step must be valid.');

const ladder1Brute: Approach<LadderIn, number> = {
  key: 'brute',
  name: 'BFS that compares the current word with every listed word',
  idea: 'Run BFS over the words, but find each word\'s neighbours by comparing it letter by letter with every word in the list. Each comparison costs L, so every dequeued word costs N × L: O(N² × L) in all, slow when the list is long.',
  listing: `function solve({ startWord, targetWord, wordList }) {
  const oneApart = (a, b) => [...a].filter((ch, i) => ch !== b[i]).length === 1;
  const used = new Set([startWord]);
  const queue = [[startWord, 1]];
  while (queue.length > 0) {
    const [word, steps] = queue.shift();
    if (word === targetWord) return steps;
    for (const other of wordList) {
      if (!used.has(other) && oneApart(word, other)) {
        used.add(other);
        queue.push([other, steps + 1]);
      }
    }
  }
  return 0;
}`,
  syntaxLines: [12, 13, 14, 16],
  notes: [
    ladder1Fn,
    N(2, 'Defines oneApart(a, b): true when the two words differ in exactly one position.', 'Two words are joined in the ladder graph exactly when one letter changes.', 'filter keeps the letters of a that differ from b at the same index; exactly one may remain.', 'Counting with a loop and stopping at 2 differences would be a little faster.', 'Edit-distance-one checks in spell checkers and word games.'),
    N(3, 'Remembers which words have already been put in the queue, starting with the start word.', 'A word reached once is reached by a shortest route; queueing it again would only add longer ladders.', 'A Set gives O(1) "already used?" checks.', 'Deleting words from a copy of the list works too.', 'The visited set of every BFS.'),
    N(4, 'Queues the start word with a count of 1 word so far.', 'The ladder length counts words, and the start word is the first one.', 'Each queue entry is a pair [word, words used so far].', 'Storing the count with the word saves a separate distance map.', 'Seeding BFS with a starting state and its depth.'),
    N(5, 'Repeats while some word waits in the queue.', 'An empty queue means every word reachable from the start has been tried.', 'The condition is checked before each round.', 'The queue grows while it is read, so a counted loop cannot be used.', 'The main loop of BFS.'),
    N(6, 'Takes the oldest waiting word and its count.', 'First in, first out hands words back in order of ladder length.', 'shift removes the front pair; destructuring names its two parts.', 'That order is why the first time the target leaves the queue its count is the shortest.', 'Level-by-level search.'),
    N(7, 'Stops with the count if this word is the target.', 'BFS reaches the target first along a shortest ladder.', 'A string comparison and an early return.', 'Checking when a word is queued would end one level sooner; checking here is simpler to trust.', 'Early exit in a shortest-path search.'),
    N(8, 'Tries every word in the list as the next rung.', 'Without an index, any listed word might be one letter away.', 'for...of over the list in typed order.', 'This scan, N words for every dequeued word, is what the optimal approach avoids.', 'Finding neighbours in an implicit graph by brute comparison.'),
    N(9, 'Keeps a word that is not used yet and differs by exactly one letter.', 'Such a word is a valid next rung that no shorter ladder has claimed.', 'The used check runs first, so oneApart is skipped for used words.', 'Swapping the two tests gives the same result but compares more.', 'Filtering candidate moves in a search.'),
    N(10, 'Marks the word used.', 'From now on no other word may queue it.', 'Set.add puts the word in the used set.', 'Marking when queued keeps each word in the queue at most once.', 'Mark-on-enqueue, as in every BFS.'),
    N(11, 'Queues the word with one more word in the ladder.', 'Its own neighbours will be one rung further still.', 'push appends the pair [other, steps + 1].', 'A stack would find a ladder but not the shortest.', 'Growing a BFS frontier.'),
    N(15, 'Returns 0: the target was never reached.', 'Either the target is not in the list or no chain of one-letter changes leads to it.', 'The loop ended with an empty queue, so this line runs.', '0 is the agreed answer for "no ladder", since a real ladder has at least 2 words.', 'The "not found" result of a search.'),
  ],
  complexity: { time: 'O(N² × L)', space: 'O(N)', reason: 'Each of up to N dequeued words is compared with all N listed words, and a comparison reads L letters. The set and the queue hold at most N + 1 words.' },
  run(input, t) {
    const { startWord, targetWord, wordList } = input;
    const words = ladderWords(input);
    const state = new Map<string, string>();
    const used = new Set<string>([startWord]);
    const queue: Array<[string, number]> = [];
    let hot: string | null = null;
    let found: boolean | null = null;
    const pic = () => ladderViz(words, state, hot, found);
    t.emit('define', 2, 'Define oneApart(a, b): true when exactly one position differs.', pic(), []);
    state.set(startWord, 'used: 1 word');
    t.emit('init', 3, `The used set starts with the start word "${startWord}".`, pic(), [['used', `{${[...used].join(',')}}`]]);
    queue.push([startWord, 1]);
    t.emit('init', 4, `Queue ["${startWord}", 1]: a ladder of one word so far.`, pic(), [['queue', queue.map(([w, s]) => `${w}:${S(s)}`).join(' ')]]);
    for (;;) {
      hot = null;
      found = null;
      t.emit('loop', 5, queue.length > 0 ? `${S(queue.length)} word(s) wait: ${queue.map(([w, s]) => `${w} (${S(s)})`).join(', ')}.` : 'The queue is empty: no ladder reaches the target.', pic(), [['queue', queue.map(([w, s]) => `${w}:${S(s)}`).join(' ')]]);
      if (queue.length === 0) break;
      const [word, steps] = queue.shift() ?? ['', 0];
      hot = word;
      t.emit('dequeue', 6, `Take "${word}", reached with ${S(steps)} word(s).`, pic(), [['word', word], ['steps', steps]]);
      const hit = word === targetWord;
      found = hit;
      t.emit('target', 7, hit ? `"${word}" is the target: the shortest ladder has ${S(steps)} words.` : `"${word}" is not the target "${targetWord}".`, pic(), [['word', word]]);
      if (hit) return steps;
      for (const other of wordList) {
        found = null;
        t.emit('try', 8, `Next listed word: "${other}".`, pic(), [['other', other]]);
        const isUsed = used.has(other);
        const near = !isUsed && oneApartCheck(word, other);
        t.emit('check', 9, isUsed ? `"${other}" is already used; skip it.` : near ? `"${other}" is unused and differs from "${word}" in exactly one letter.` : `"${other}" differs from "${word}" in more than one letter (or none); not a rung.`, pic(), [['oneApart', near]]);
        if (near) {
          used.add(other);
          state.set(other, `used: ${S(steps + 1)} words`);
          t.emit('mark', 10, `Mark "${other}" used.`, pic(), [['used', `{${[...used].join(',')}}`]]);
          queue.push([other, steps + 1]);
          t.emit('enqueue', 11, `Queue ["${other}", ${S(steps + 1)}].`, pic(), [['queue', queue.map(([w, s]) => `${w}:${S(s)}`).join(' ')]]);
        }
      }
    }
    t.emit('return', 15, 'Return 0: the target cannot be reached.', pic(), [['result', 0]]);
    return 0;
  },
};

export const wordLadder: AlgorithmDef<LadderIn, number> = {
  id: 'word-ladder',
  title: 'Word ladder I',
  source: credit(37, 'Word ladder I', 399, 'word-ladder-i'),
  family: 'graph',
  catalogueIds: ['t0037'],
  ...ladderInput,
  optimalName: 'BFS that tries every one-letter change against a set',
  approaches: [ladder1Brute],
  listing: `function solve({ startWord, targetWord, wordList }) {
  const unused = new Set(wordList);
  const queue = [[startWord, 1]];
  unused.delete(startWord);
  while (queue.length > 0) {
    const [word, steps] = queue.shift();
    if (word === targetWord) return steps;
    for (let i = 0; i < word.length; i++) {
      for (let c = 97; c <= 122; c++) {
        const next = word.slice(0, i) + String.fromCharCode(c) + word.slice(i + 1);
        if (unused.has(next)) {
          unused.delete(next);
          queue.push([next, steps + 1]);
        }
      }
    }
  }
  return 0;
}`,
  syntaxLines: [14, 15, 16, 17, 19],
  notes: [
    ladder1Fn,
    N(2, 'Puts every listed word in a set of words not used yet.', 'Each candidate change must be checked against the list, and a Set answers that in O(1).', 'new Set(wordList) copies the list into a hash set.', 'Searching the array with includes would cost N per check, which is the brute force again.', 'Dictionary lookups in word games and spell checkers.'),
    N(3, 'Queues the start word with a count of 1 word so far.', 'The ladder length counts words, and the start word is the first one.', 'Each queue entry is a pair [word, words used so far].', 'Storing the count with the word saves a separate distance map.', 'Seeding BFS with a starting state and its depth.'),
    N(4, 'Removes the start word from the unused set.', 'If the start word is also in the list, no later word should lead back to it.', 'Set.delete does nothing when the word is absent, so no check is needed.', 'Removing it here is the same "mark when queued" rule used for every other word.', 'Marking the source of a BFS as visited.'),
    N(5, 'Repeats while some word waits in the queue.', 'An empty queue means every word reachable from the start has been tried.', 'The condition is checked before each round.', 'The queue grows while it is read, so a counted loop cannot be used.', 'The main loop of BFS.'),
    N(6, 'Takes the oldest waiting word and its count.', 'First in, first out hands words back in order of ladder length.', 'shift removes the front pair; destructuring names its two parts.', 'That order is why the first time the target leaves the queue its count is the shortest.', 'Level-by-level search.'),
    N(7, 'Stops with the count if this word is the target.', 'BFS reaches the target first along a shortest ladder.', 'A string comparison and an early return.', 'Checking when a word is queued would end one level sooner; checking here is simpler to trust.', 'Early exit in a shortest-path search.'),
    N(8, 'Picks each position of the word in turn.', 'A rung changes exactly one position, so every position is a place to try.', 'i runs from 0 to the last letter.', 'Comparing with every listed word instead is the brute force; this side costs 26 × L per word no matter how long the list is.', 'Generating neighbours of a string state.'),
    N(9, 'Tries every letter from a to z at that position.', 'The next rung can only be one of these 26 spellings.', 'c runs over the character codes 97 (a) to 122 (z).', 'Using only the letters that appear in the list would be faster; all 26 is simpler and always correct.', 'Enumerating single-character edits.'),
    N(10, 'Builds the word with position i replaced by that letter.', 'This is the candidate next rung.', 'slice keeps the parts before and after i; String.fromCharCode turns the code into a letter.', 'An array of letters changed in place and joined works too but needs undoing.', 'Building string variants by substitution.'),
    N(11, 'Keeps the candidate only if it is a listed word not used yet.', 'Rungs must be real words from the list, and a used word already has a shorter or equal ladder.', 'One O(1) Set lookup; the unchanged word itself is never in the set any more.', 'One set does both jobs, "is listed" and "not used", by deleting words as they are used.', 'Membership tests against a dictionary.'),
    N(12, 'Removes the word from the unused set.', 'No other word may queue it again.', 'Set.delete, the mark-on-enqueue rule of BFS.', 'Deleting instead of keeping a second "used" set saves memory and one lookup.', 'Visited marking in BFS.'),
    N(13, 'Queues the word with one more word in the ladder.', 'Its own neighbours will be one rung further still.', 'push appends the pair [next, steps + 1].', 'A stack would find a ladder but not the shortest.', 'Growing a BFS frontier.'),
    N(18, 'Returns 0: the target was never reached.', 'Either the target is not in the list or no chain of one-letter changes leads to it.', 'The loop ended with an empty queue, so this line runs.', '0 is the agreed answer for "no ladder", since a real ladder has at least 2 words.', 'The "not found" result of a search.'),
  ],
  complexity: { time: 'O(N × L × 26 × L)', space: 'O(N × L)', reason: 'Each of up to N dequeued words tries 26 letters at L positions, and building each candidate costs L. The set and the queue hold at most N words of length L.' },
  run(input, t) {
    const { startWord, targetWord, wordList } = input;
    const words = ladderWords(input);
    const unused = new Set<string>(wordList);
    const state = new Map<string, string>();
    const queue: Array<[string, number]> = [];
    let hot: string | null = null;
    let found: boolean | null = null;
    const pic = () => ladderViz(words, state, hot, found);
    const showQ = () => queue.map(([w, s]) => `${w}:${S(s)}`).join(' ');
    t.emit('init', 2, `The unused set holds all ${S(wordList.length)} listed word(s).`, pic(), [['unused', `{${[...unused].join(',')}}`]]);
    queue.push([startWord, 1]);
    t.emit('init', 3, `Queue ["${startWord}", 1]: a ladder of one word so far.`, pic(), [['queue', showQ()]]);
    unused.delete(startWord);
    state.set(startWord, 'used: 1 word');
    t.emit('init', 4, wordList.includes(startWord) ? `"${startWord}" is in the list; remove it so nothing leads back to it.` : `"${startWord}" is not in the list, so deleting it changes nothing.`, pic(), [['unused', `{${[...unused].join(',')}}`]]);
    for (;;) {
      hot = null;
      found = null;
      t.emit('loop', 5, queue.length > 0 ? `${S(queue.length)} word(s) wait: ${queue.map(([w, s]) => `${w} (${S(s)})`).join(', ')}.` : 'The queue is empty: no ladder reaches the target.', pic(), [['queue', showQ()]]);
      if (queue.length === 0) break;
      const [word, steps] = queue.shift() ?? ['', 0];
      hot = word;
      t.emit('dequeue', 6, `Take "${word}", reached with ${S(steps)} word(s).`, pic(), [['word', word], ['steps', steps]]);
      const hit = word === targetWord;
      found = hit;
      t.emit('target', 7, hit ? `"${word}" is the target: the shortest ladder has ${S(steps)} words.` : `"${word}" is not the target "${targetWord}".`, pic(), [['word', word]]);
      if (hit) return steps;
      found = null;
      for (let i = 0; i < word.length; i++) {
        t.emit('pos', 8, `Change position ${S(i)} of "${word}" (the letter "${word[i] ?? ''}").`, pic(), [['i', i]]);
        const hits: string[] = [];
        for (let c = 97; c <= 122; c++) {
          const next = word.slice(0, i) + String.fromCharCode(c) + word.slice(i + 1);
          if (unused.has(next)) hits.push(next);
        }
        t.emit('letters', 9, hits.length === 0 ? `Try a to z at position ${S(i)}: none of the spellings is an unused listed word.` : `Try a to z at position ${S(i)}: ${hits.map((h) => `"${h}"`).join(', ')} ${hits.length === 1 ? 'is an unused listed word' : 'are unused listed words'}.`, pic(), [['i', i]]);
        for (const next of hits) {
          hot = next;
          t.emit('build', 10, `Letter "${next[i] ?? ''}" at position ${S(i)} spells "${next}".`, pic(), [['next', next]]);
          found = true;
          t.emit('check', 11, `"${next}" is in the unused set.`, pic(), [['next', next]]);
          unused.delete(next);
          state.set(next, `used: ${S(steps + 1)} words`);
          t.emit('mark', 12, `Remove "${next}" from the unused set.`, pic(), [['unused', `{${[...unused].join(',')}}`]]);
          queue.push([next, steps + 1]);
          t.emit('enqueue', 13, `Queue ["${next}", ${S(steps + 1)}].`, pic(), [['queue', showQ()]]);
          found = null;
          hot = word;
        }
      }
    }
    t.emit('return', 18, 'Return 0: the target cannot be reached.', pic(), [['result', 0]]);
    return 0;
  },
  oracle: (input) => ladderLayers(input).get(input.targetWord) ?? 0,
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a start word, a target word and a list of allowed words, all of the same length. One step changes exactly one letter, and every word after the start must be in the list. Return the number of words in the shortest such ladder from start to target, counting both ends, or 0 if there is none.',
    inputFormat: 'The start word, the target word, and up to 8 different listed words, all lowercase and of the same length (1 to 3 letters). The start word may or may not be in the list.',
    outputFormat: 'One number: the words in the shortest ladder, including the start and the target, or 0 when the target cannot be reached (for example when it is not in the list).',
    intuition: 'Picture every word as a node and join two words when they differ in one letter. The question becomes "fewest nodes on a path", and with every step costing the same, BFS from the start word answers it.',
    bruteForce: 'BFS where the neighbours of a word are found by comparing it letter by letter with every word in the list: N comparisons of L letters per dequeued word, O(N² × L) overall.',
    optimal: 'BFS where the neighbours are generated: for each position, try all 26 letters and keep the spellings that are still in a set of unused words, deleting each as it is queued. The cost per word no longer depends on the list size: O(N × L × 26 × L).',
    edgeCases: ['The target is not in the list: the answer is 0 even if it is one letter away.', 'The target is one change away and listed: the answer is 2.', 'The start word is in the list: it must not be used again as a later rung.', 'One-letter words: every listed word is one change from every other.'],
    mistakes: ['Counting changes (edges) instead of words, giving one less than expected.', 'Marking words used when they leave the queue, so the same word is queued many times.', 'Forgetting that the target itself must be in the list.', 'Using DFS, which finds a ladder but not the shortest.'],
    hints: ['If each word were a node, when would two nodes share an edge?', 'Every step costs the same. Which search finds the fewest steps?', 'Instead of comparing with every listed word, how many spellings are one letter away from a given word?'],
    interview: 'Model it as an unweighted graph and say BFS gives the fewest words. Then discuss the two ways to find neighbours (compare with all N words, or generate 26 × L spellings and look them up) and pick by N versus 26 × L. Bidirectional BFS is the usual follow-up for large inputs.',
  },
  examples: [
    { name: 'Two routes, one shorter', raw: { startWord: 'map', targetWord: 'pin', wordList: 'mat, pat, pit, pin, man, pan, pen' }, why: 'map → man → pan → pin uses 4 words, beating map → mat → pat → pit → pin; map and pin differ everywhere, so 4 is the least possible.' },
    { name: 'Target not listed', raw: { startWord: 'sun', targetWord: 'fog', wordList: 'sin, son, fun' }, why: '"fog" is not in the list, so no ladder can end there: 0.' },
    { name: 'Listed but out of reach', raw: { startWord: 'cab', targetWord: 'toy', wordList: 'cob, cub, toy, tot' }, why: 'From "cab" only "cob" and "cub" can be reached; neither leads on to "tot" or "toy": 0.' },
    { name: 'One letter, one step', raw: { startWord: 'a', targetWord: 'c', wordList: 'b, c' }, why: 'Single letters differ in their only position, so "a" → "c" directly: 2 words.' },
    { name: 'Start word in the list', raw: { startWord: 'tan', targetWord: 'tin', wordList: 'tan, ten, tin' }, why: '"tan" is deleted at the start so nothing leads back to it; "tan" → "tin" is one change: 2.' },
  ],
  generate: randomLadder,
};

// ───────────────────────────── 400 Word ladder II ─────────────────────────────

const byText = (a: ReadonlyArray<string>, b: ReadonlyArray<string>) => (a.join(' ') < b.join(' ') ? -1 : 1);

/** Independent check: depth-limited DFS over every simple ladder of the shortest length. */
function ladder2Oracle(input: LadderIn): string[][] {
  const { startWord, targetWord, wordList } = input;
  const len = ladderLayers(input).get(targetWord);
  if (len === undefined) return [];
  const out: string[][] = [];
  const walk = (path: string[]) => {
    const last = path[path.length - 1] ?? '';
    if (last === targetWord) {
      out.push([...path]);
      return;
    }
    if (path.length === len) return;
    for (const w of wordList) if (!path.includes(w) && w !== startWord && oneApartCheck(last, w)) walk([...path, w]);
  };
  walk([startWord]);
  return out.sort(byText);
}

const ladder2Fn = N(1, 'Declares solve, which returns every shortest ladder from startWord to targetWord, sorted.', 'The playground and the tests call solve with the two words and the word list.', 'Destructuring names the start word, the target word and the list of allowed words.', 'Returning whole ladders, not just their length as in word ladder I.', 'Listing every optimal route, not just one: alternatives for a planner or a puzzle hint.');
const sortNote = (line: number) =>
  N(line, 'Sorts the ladders alphabetically, comparing them as space-joined text.', 'Any order is a correct answer, so Odyssey fixes one to make results comparable.', 'All words have the same length, so comparing the joined text compares word by word.', 'Without a fixed order two correct programs could print the ladders differently.', 'Making the output of a search deterministic for tests.');
const showPath = (p: ReadonlyArray<string>) => p.join(' → ');

const ladder2Brute: Approach<LadderIn, string[][]> = {
  key: 'brute',
  name: 'BFS over whole ladders, one layer at a time',
  idea: 'Keep whole ladders in the queue instead of single words. Each layer extends every ladder by every unused listed word that is one letter away; words are only marked used after the whole layer, so several ladders may share a word on the same rung. Every ladder is copied and every word compared with the whole list, which costs far more memory and time than BFS on words plus backtracking.',
  listing: `function solve({ startWord, targetWord, wordList }) {
  const oneApart = (a, b) => [...a].filter((ch, i) => ch !== b[i]).length === 1;
  const used = new Set([startWord]);
  let layer = [[startWord]];
  const found = [];
  while (layer.length > 0 && found.length === 0) {
    const nextLayer = [];
    const usedNow = [];
    for (const path of layer) {
      const last = path[path.length - 1];
      for (const other of wordList) {
        if (used.has(other) || !oneApart(last, other)) continue;
        const longer = [...path, other];
        if (other === targetWord) found.push(longer);
        nextLayer.push(longer);
        usedNow.push(other);
      }
    }
    for (const w of usedNow) used.add(w);
    layer = nextLayer;
  }
  found.sort((a, b) => (a.join(' ') < b.join(' ') ? -1 : 1));
  return found;
}`,
  syntaxLines: [17, 18, 21, 24],
  notes: [
    ladder2Fn,
    N(2, 'Defines oneApart(a, b): true when the two words differ in exactly one position.', 'Two words are neighbouring rungs exactly when one letter changes.', 'filter keeps the letters of a that differ from b at the same index; exactly one may remain.', 'A loop that stops at the second difference would be a little faster.', 'Edit-distance-one checks in word games.'),
    N(3, 'Starts the set of used words with the start word.', 'A word used on an earlier rung can never be part of a shortest ladder later on.', 'A Set gives O(1) membership checks.', 'Deleting words from a copy of the list works too.', 'The visited set of a BFS.'),
    N(4, 'The first layer holds one ladder: just the start word.', 'Each layer holds every shortest ladder to the words first reached at that length.', 'An array of arrays; each inner array is one ladder.', 'Storing whole ladders is simple but copies a lot; the optimal approach stores one number per word instead.', 'BFS over paths, used when the paths themselves are the answer.'),
    N(5, 'Starts the list of finished ladders empty.', 'Ladders that end at the target are collected here.', 'An array that grows only in the layer that reaches the target.', 'Collecting the whole layer\'s finishers is what gives all shortest ladders, not just one.', 'Collecting every optimal answer of a search.'),
    N(6, 'Repeats while there are ladders to extend and none has finished yet.', 'The first layer that reaches the target holds every shortest ladder; longer ones are not wanted.', 'Two conditions joined by &&: an empty layer means no ladder exists.', 'Stopping a whole layer at once, not at the first finisher, keeps the ties.', 'Level-by-level BFS that stops at the first successful level.'),
    N(7, 'Starts the next layer empty.', 'Every ladder one word longer goes here.', 'A fresh array for each round.', 'Swapping two arrays avoids the allocation; a fresh one reads clearer.', 'Layered BFS, one level per round.'),
    N(8, 'Starts a list of the words used in this layer.', 'They are marked used only after the whole layer, so two ladders may both use a word on the same rung.', 'An array; duplicates are harmless because the set ignores them later.', 'Marking at once would lose ties: the second ladder to reach a word would be thrown away.', 'Delaying visited marks to keep every shortest path.'),
    N(9, 'Takes each ladder of the current layer.', 'Every one of them is extended by one word.', 'for...of over the layer array.', 'A queue of ladders works the same; whole layers make the stopping rule easy.', 'Expanding every path of a BFS level.'),
    N(10, 'Reads the last word of the ladder.', 'The next rung must be one letter away from it.', 'path[path.length - 1].', 'Storing the last word separately would save the lookup but duplicate data.', 'Reading the head of a partial path.'),
    N(11, 'Tries every word in the list as the next rung.', 'Without an index, any listed word might be one letter away.', 'for...of over the list in typed order.', 'Generating 26 × L spellings and looking them up is the faster way the optimal approach uses.', 'Brute-force neighbour search.'),
    N(12, 'Skips a word that is already used or not one letter away.', 'Used words belong to shorter ladders; far words are not rungs.', 'continue jumps to the next listed word; the used check runs first.', 'Testing used first avoids comparing letters for nothing.', 'Filtering candidate moves.'),
    N(13, 'Builds the ladder one word longer.', 'The old ladder may also be extended by other words, so it is copied, not changed.', 'The spread [...path, other] makes a new array.', 'Sharing a tail through parent links would save copies; that is what the optimal approach does.', 'Branching paths in a search.'),
    N(14, 'Keeps the ladder if its new word is the target.', 'It is one of the shortest ladders.', 'One comparison and a push.', 'The loop still finishes the layer, so every tie is found.', 'Recording successful paths.'),
    N(15, 'Puts the longer ladder in the next layer.', 'If the target is not reached this round, it will be extended next round.', 'push appends it.', 'Ladders that already reached the target are also kept, but the loop stops before using them.', 'Growing the next BFS level.'),
    N(16, 'Remembers that this word was used in this layer.', 'It must be blocked from the next layers onwards.', 'push into the usedNow list.', 'Adding to used right away would block ties within this layer.', 'Deferred visited marking.'),
    N(19, 'Marks every word used in this layer.', 'Any later ladder through them would be longer than one already found.', 'Set.add for each word; repeats are ignored.', 'Doing it after the layer is what lets ladders share a rung.', 'Closing a BFS level.'),
    N(20, 'Moves on to the next layer.', 'The ladders just built are the ones to extend next.', 'A plain reassignment; the old layer is dropped.', 'Keeping all layers is not needed: only the newest is extended.', 'Advancing a layered search.'),
    sortNote(22),
    N(23, 'Returns the shortest ladders (an empty list if none).', 'They are all the answer, now in a fixed order.', 'The found array.', 'An empty list says "no ladder" without a special value.', 'Returning every optimal solution.'),
  ],
  complexity: { time: 'O(P × N × L)', space: 'O(P × D)', reason: 'Every ladder P built across the layers is compared with all N listed words at L letters each; each ladder of up to D words is stored and copied. P can grow exponentially with the number of tied routes.' },
  run(input, t) {
    const { startWord, targetWord, wordList } = input;
    const words = ladderWords(input);
    const state = new Map<string, string>();
    const used = new Set<string>([startWord]);
    let layer: string[][] = [[startWord]];
    const found: string[][] = [];
    let hot: string | null = null;
    let hit: boolean | null = null;
    const pic = () => ladderViz(words, state, hot, hit);
    t.emit('define', 2, 'Define oneApart(a, b): true when exactly one position differs.', pic(), []);
    state.set(startWord, 'used on rung 1');
    t.emit('init', 3, `The used set starts with "${startWord}".`, pic(), [['used', `{${[...used].join(',')}}`]]);
    t.emit('init', 4, `The first layer holds one ladder: ${startWord}.`, pic(), [['layer', layer.map(showPath).join(' | ')]]);
    t.emit('init', 5, 'No finished ladder yet.', pic(), [['found', '[]']]);
    for (;;) {
      hot = null;
      hit = null;
      const go = layer.length > 0 && found.length === 0;
      t.emit('loop', 6, found.length > 0 ? `${S(found.length)} ladder(s) reached the target in this layer: stop.` : layer.length === 0 ? 'No ladder can be extended any more: the target is out of reach.' : `${S(layer.length)} ladder(s) of ${S(layer[0]?.length ?? 0)} word(s) to extend.`, pic(), [['layer', S(layer.length)], ['found', S(found.length)]]);
      if (!go) break;
      const nextLayer: string[][] = [];
      const usedNow: string[] = [];
      t.emit('init', 7, 'Start an empty next layer.', pic(), [['nextLayer', '[]']]);
      t.emit('init', 8, 'Start an empty list of words used in this layer.', pic(), [['usedNow', '[]']]);
      for (const path of layer) {
        t.emit('path', 9, `Extend the ladder ${showPath(path)}.`, pic(), [['path', showPath(path)]]);
        const last = path[path.length - 1] ?? '';
        hot = last;
        t.emit('last', 10, `Its last word is "${last}".`, pic(), [['last', last]]);
        t.emit('scan', 11, `Try each of the ${S(wordList.length)} listed word(s) after "${last}".`, pic(), [['last', last]]);
        for (const other of wordList) {
          const isUsed = used.has(other);
          const near = !isUsed && oneApartCheck(last, other);
          t.emit('check', 12, isUsed ? `"${other}" was used on an earlier rung; skip it.` : near ? `"${other}" is one letter from "${last}": a possible rung.` : `"${other}" is not one letter from "${last}"; skip it.`, pic(), [['other', other], ['oneApart', near]]);
          if (!near) continue;
          const longer = [...path, other];
          t.emit('copy', 13, `New ladder: ${showPath(longer)}.`, pic(), [['longer', showPath(longer)]]);
          const done = other === targetWord;
          if (done) found.push(longer);
          hit = done;
          t.emit('target', 14, done ? `"${other}" is the target: keep ${showPath(longer)}.` : `"${other}" is not the target yet.`, pic(), [['found', S(found.length)]]);
          hit = null;
          nextLayer.push(longer);
          t.emit('push', 15, `Add it to the next layer (${S(nextLayer.length)} ladder(s) so far).`, pic(), [['nextLayer', S(nextLayer.length)]]);
          usedNow.push(other);
          t.emit('note', 16, `"${other}" was used in this layer; block it from the next one.`, pic(), [['usedNow', usedNow.join(',')]]);
        }
      }
      for (const w of usedNow) {
        used.add(w);
        if (!state.has(w)) state.set(w, `used on rung ${S((layer[0]?.length ?? 0) + 1)}`);
      }
      hot = null;
      t.emit('mark', 19, usedNow.length === 0 ? 'No word was used in this layer.' : `Mark ${[...new Set(usedNow)].join(', ')} used for every later layer.`, pic(), [['used', `{${[...used].join(',')}}`]]);
      layer = nextLayer;
      t.emit('next', 20, `The next layer has ${S(layer.length)} ladder(s).`, pic(), [['layer', S(layer.length)]]);
    }
    found.sort(byText);
    t.emit('sort', 22, found.length === 0 ? 'Nothing to sort: no ladder was found.' : `Sorted: ${found.map(showPath).join(' | ')}.`, pic(), [['found', S(found.length)]]);
    t.emit('return', 23, found.length === 0 ? 'Return an empty list: no ladder reaches the target.' : `Return ${S(found.length)} shortest ladder(s) of ${S(found[0]?.length ?? 0)} words.`, pic(), [['result', found.map(showPath).join(' | ')]]);
    return found;
  },
};

export const wordLadderII: AlgorithmDef<LadderIn, string[][]> = {
  id: 'word-ladder-ii',
  title: 'Word ladder II',
  source: credit(295, 'Word ladder II', 400, 'word-ladder-ii'),
  family: 'graph',
  catalogueIds: ['t0295'],
  ...ladderInput,
  optimalName: 'BFS levels per word, then backtrack from the target',
  approaches: [ladder2Brute],
  listing: `function solve({ startWord, targetWord, wordList }) {
  const level = new Map([[startWord, 1]]);
  const unused = new Set(wordList);
  unused.delete(startWord);
  const queue = [startWord];
  while (queue.length > 0) {
    const word = queue.shift();
    if (word === targetWord) break;
    for (let i = 0; i < word.length; i++) {
      for (let c = 97; c <= 122; c++) {
        const next = word.slice(0, i) + String.fromCharCode(c) + word.slice(i + 1);
        if (unused.has(next)) {
          unused.delete(next);
          level.set(next, level.get(word) + 1);
          queue.push(next);
        }
      }
    }
  }
  if (!level.has(targetWord)) return [];
  const paths = [];
  const back = (word, path) => {
    if (word === startWord) {
      paths.push([...path].reverse());
      return;
    }
    for (let i = 0; i < word.length; i++) {
      for (let c = 97; c <= 122; c++) {
        const prev = word.slice(0, i) + String.fromCharCode(c) + word.slice(i + 1);
        if (level.get(prev) === level.get(word) - 1) back(prev, [...path, prev]);
      }
    }
  };
  back(targetWord, [targetWord]);
  paths.sort((a, b) => (a.join(' ') < b.join(' ') ? -1 : 1));
  return paths;
}`,
  syntaxLines: [16, 17, 18, 19, 26, 31, 32, 33, 37],
  notes: [
    ladder2Fn,
    N(2, 'Records the start word at level 1: the first rung of every ladder.', 'level[w] will be the number of words in the shortest ladder from the start to w.', 'A Map from word to level, seeded with one entry.', 'A level per word is far smaller than storing whole ladders, as the brute force does.', 'BFS distance maps over states that are not numbered.'),
    N(3, 'Puts every listed word in a set of words not reached yet.', 'Candidate spellings are checked against it in O(1).', 'new Set(wordList).', 'Searching the array with includes would cost N per check.', 'Dictionary lookups in word games.'),
    N(4, 'Removes the start word from that set.', 'If the start word is listed, nothing may reach it again at a higher level.', 'Set.delete is harmless when the word is absent.', 'The same "mark when queued" rule as every other word.', 'Marking the source of a BFS as visited.'),
    N(5, 'Queues the start word.', 'BFS spreads out from it one rung at a time.', 'An array used first-in, first-out.', 'The level is kept in the map, so the queue holds only words.', 'Seeding a breadth-first search.'),
    N(6, 'Repeats while some word waits in the queue.', 'An empty queue means every reachable word has its level.', 'The condition is checked before each round.', 'The queue grows while it is read, so a counted loop cannot be used.', 'The main loop of BFS.'),
    N(7, 'Takes the oldest waiting word.', 'First in, first out hands words back in order of level.', 'shift removes and returns the front word.', 'That order guarantees every level is final when it is set.', 'Level-by-level search.'),
    N(8, 'Stops the BFS once the target leaves the queue.', 'Every word on a lower level already has its level, and only those are needed to walk back.', 'break leaves the while loop.', 'Running BFS to the end is also correct; stopping saves the work past the target.', 'Early exit once the goal\'s distance is known.'),
    N(9, 'Picks each position of the word in turn.', 'A rung changes exactly one position.', 'i runs from 0 to the last letter.', 'Comparing with all listed words is the brute force\'s way; this costs 26 × L per word whatever the list size.', 'Generating neighbours of a string state.'),
    N(10, 'Tries every letter from a to z at that position.', 'The next rung can only be one of these spellings.', 'c runs over the character codes 97 (a) to 122 (z).', 'Using only letters that appear in the list would be faster; all 26 is simplest.', 'Enumerating single-character edits.'),
    N(11, 'Builds the spelling with position i replaced.', 'It is a candidate next word.', 'slice before and after i, with String.fromCharCode(c) between.', 'Changing an array of letters in place needs an undo step afterwards.', 'Building string variants by substitution.'),
    N(12, 'Keeps the spelling only if it is a listed word not reached yet.', 'A word reached earlier already has a smaller or equal level.', 'One O(1) Set lookup.', 'Deleting from one set covers both "listed" and "not reached".', 'Membership tests against a dictionary.'),
    N(13, 'Removes the word from the unused set.', 'Its level is decided now; no later word may change it.', 'Set.delete, the mark-on-enqueue rule.', 'Marking later would let it be queued twice.', 'Visited marking in BFS.'),
    N(14, 'Gives the word a level one more than the current word.', 'The current word is on the closest rung that leads to it.', 'level.get(word) + 1 stored with level.set.', 'Storing parents instead would also work but needs a list per word to keep every tie.', 'BFS distances, used later to rebuild paths.'),
    N(15, 'Queues the word.', 'Its own neighbours will be one rung further.', 'push appends it at the back.', 'A stack would give wrong levels.', 'Growing a BFS frontier.'),
    N(20, 'Returns an empty list if the target never got a level.', 'Then no ladder reaches it, possibly because it is not listed at all.', 'Map.has, then an early return.', 'Checking here keeps the backtracking free of that special case.', 'Handling "no path" before rebuilding paths.'),
    N(21, 'Starts the list of finished ladders empty.', 'The backtracking adds one entry per shortest ladder.', 'An array of arrays.', 'Generating the ladders lazily is possible; a list is simplest.', 'Collecting every optimal answer.'),
    N(22, 'Defines back(word, path): walk from word down to the start word, one level at a time.', 'Each step down a level is one rung back along some shortest ladder.', 'A recursive arrow function; path holds the words from the target down to word.', 'Walking from the target means every branch reaches the start: words off the shortest ladders are never visited.', 'Rebuilding all shortest paths from a BFS distance map.'),
    N(23, 'Checks whether the walk has reached the start word.', 'Then path is a complete ladder, written backwards.', 'A string comparison.', 'The start word is the only word at level 1, so this is the only place a walk can end.', 'The base case of path reconstruction.'),
    N(24, 'Saves the ladder in start-to-target order.', 'path was collected backwards from the target.', 'Copies path with the spread, then reverse flips the copy.', 'Copying first keeps the shared path arrays untouched.', 'Turning a backwards-built path around.'),
    N(25, 'Ends this branch of the walk.', 'Nothing comes before the start word.', 'A bare return leaves back early.', 'An else around the loop below would work too; an early return keeps the nesting flat.', 'Base cases of recursive functions.'),
    N(27, 'Picks each position of the current word.', 'The previous rung differs in exactly one position.', 'i runs over every letter position.', 'The same spelling generator as the BFS, used in reverse.', 'Generating neighbours while walking back.'),
    N(28, 'Tries every letter from a to z at that position.', 'Each spelling might be a previous rung.', 'c runs over the codes 97 to 122.', 'Keeping a list of parents per word during the BFS would avoid this second search.', 'Enumerating single-character edits.'),
    N(29, 'Builds the candidate previous word.', 'It must be checked against the level map.', 'slice before and after i, with the new letter between.', 'Identical construction to the BFS keeps the two halves easy to compare.', 'Building string variants by substitution.'),
    N(30, 'Walks on through the candidate if its level is exactly one lower.', 'Only then is it the rung just before the current word on a shortest ladder.', 'Missing words give undefined, which never equals a number; a new path array is passed down.', 'Checking "one lower" rather than "any lower" keeps every ladder the shortest length.', 'Following a distance map downhill to rebuild shortest paths.'),
    N(34, 'Starts the walk at the target with a path holding only the target.', 'Every shortest ladder ends there.', 'One call; the recursion finds every branch.', 'Starting at the start word would also visit dead ends that never reach the target.', 'Kicking off path reconstruction.'),
    sortNote(35),
    N(36, 'Returns the shortest ladders.', 'They are the answer, now in a fixed order.', 'The paths array.', 'An empty list was already returned when no ladder exists.', 'Returning every optimal solution.'),
  ],
  complexity: { time: 'O(N × L × 26 × L + P × D)', space: 'O(N × L + P × D)', reason: 'The BFS tries 26 letters at L positions for each of N words, building each spelling in O(L). The walk back visits only words on shortest ladders and writes each of the P ladders of D words once. The map, set and queue hold N words.' },
  run(input, t) {
    const { startWord, targetWord, wordList } = input;
    const words = ladderWords(input);
    const level = new Map<string, number>([[startWord, 1]]);
    const unused = new Set<string>(wordList);
    const queue: string[] = [];
    const state = new Map<string, string>();
    let hot: string | null = null;
    let found: boolean | null = null;
    const pic = () => ladderViz(words, state, hot, found);
    const lv = (w: string) => `level ${S(level.get(w) ?? 0)}`;
    state.set(startWord, lv(startWord));
    t.emit('init', 2, `"${startWord}" is on level 1, the first rung.`, pic(), [['level', `${startWord}:1`]]);
    t.emit('init', 3, `The unused set holds all ${S(wordList.length)} listed word(s).`, pic(), [['unused', `{${[...unused].join(',')}}`]]);
    unused.delete(startWord);
    t.emit('init', 4, wordList.includes(startWord) ? `Remove "${startWord}" from the unused set.` : `"${startWord}" is not listed, so deleting it changes nothing.`, pic(), [['unused', `{${[...unused].join(',')}}`]]);
    queue.push(startWord);
    t.emit('queue', 5, `Put "${startWord}" in the queue.`, pic(), [['queue', queue.join(' ')]]);
    for (;;) {
      hot = null;
      found = null;
      t.emit('loop', 6, queue.length > 0 ? `${S(queue.length)} word(s) wait: ${queue.join(', ')}.` : 'The queue is empty: every reachable word has a level.', pic(), [['queue', queue.join(' ')]]);
      if (queue.length === 0) break;
      const word = queue.shift() ?? '';
      hot = word;
      t.emit('dequeue', 7, `Take "${word}" (${lv(word)}).`, pic(), [['word', word]]);
      const hit = word === targetWord;
      found = hit;
      t.emit('target', 8, hit ? `"${word}" is the target on ${lv(word)}: stop the BFS.` : `"${word}" is not the target; look for its next rungs.`, pic(), [['word', word]]);
      if (hit) break;
      found = null;
      for (let i = 0; i < word.length; i++) {
        t.emit('pos', 9, `Change position ${S(i)} of "${word}" (the letter "${word[i] ?? ''}").`, pic(), [['i', i]]);
        const hits: string[] = [];
        for (let c = 97; c <= 122; c++) {
          const next = word.slice(0, i) + String.fromCharCode(c) + word.slice(i + 1);
          if (unused.has(next)) hits.push(next);
        }
        t.emit('letters', 10, hits.length === 0 ? `Try a to z at position ${S(i)}: no spelling is an unused listed word.` : `Try a to z at position ${S(i)}: ${hits.map((h) => `"${h}"`).join(', ')} ${hits.length === 1 ? 'is an unused listed word' : 'are unused listed words'}.`, pic(), [['i', i]]);
        for (const next of hits) {
          hot = next;
          t.emit('build', 11, `Letter "${next[i] ?? ''}" at position ${S(i)} spells "${next}".`, pic(), [['next', next]]);
          found = true;
          t.emit('check', 12, `"${next}" is in the unused set.`, pic(), [['next', next]]);
          found = null;
          unused.delete(next);
          t.emit('mark', 13, `Remove "${next}" from the unused set.`, pic(), [['unused', `{${[...unused].join(',')}}`]]);
          level.set(next, (level.get(word) ?? 0) + 1);
          state.set(next, lv(next));
          t.emit('level', 14, `"${next}" is on ${lv(next)}, one past "${word}".`, pic(), [['level', [...level].map(([w, l]) => `${w}:${S(l)}`).join(' ')]]);
          queue.push(next);
          t.emit('enqueue', 15, `Put "${next}" at the back of the queue.`, pic(), [['queue', queue.join(' ')]]);
          hot = word;
        }
      }
    }
    hot = null;
    const reached = level.has(targetWord);
    found = reached;
    t.emit('check', 20, reached ? `The target "${targetWord}" is on ${lv(targetWord)}: walk back from it.` : `The target "${targetWord}" never got a level: return an empty list.`, pic(), [['reached', reached]]);
    if (!reached) return [];
    found = null;
    const paths: string[][] = [];
    t.emit('init', 21, 'No ladder rebuilt yet.', pic(), [['paths', '[]']]);
    t.emit('define', 22, 'Define back(word, path): step down one level at a time until the start word.', pic(), []);
    const back = (word: string, path: string[]) => {
      hot = word;
      const atStart = word === startWord;
      t.emit('base', 23, atStart ? `Reached the start word: ${showPath([...path].reverse())} is complete.` : `back("${word}") with ${showPath(path)}: "${word}" is on ${lv(word)}, look one level lower.`, pic(), [['path', path.join(',')]]);
      if (atStart) {
        paths.push([...path].reverse());
        found = true;
        t.emit('save', 24, `Save ${showPath([...path].reverse())} (${S(paths.length)} ladder(s) so far).`, pic(), [['paths', S(paths.length)]]);
        found = null;
        t.emit('return', 25, 'Nothing comes before the start word; go back.', pic(), []);
        return;
      }
      const want = (level.get(word) ?? 0) - 1;
      for (let i = 0; i < word.length; i++) {
        hot = word;
        t.emit('pos', 27, `Change position ${S(i)} of "${word}" to look for a level-${S(want)} word.`, pic(), [['i', i]]);
        const prevs: string[] = [];
        for (let c = 97; c <= 122; c++) {
          const prev = word.slice(0, i) + String.fromCharCode(c) + word.slice(i + 1);
          if (level.get(prev) === want) prevs.push(prev);
        }
        t.emit('letters', 28, prevs.length === 0 ? `Try a to z at position ${S(i)}: no spelling is on level ${S(want)}.` : `Try a to z at position ${S(i)}: ${prevs.map((p) => `"${p}"`).join(', ')} on level ${S(want)}.`, pic(), [['i', i]]);
        for (const prev of prevs) {
          hot = prev;
          t.emit('build', 29, `Letter "${prev[i] ?? ''}" at position ${S(i)} spells "${prev}".`, pic(), [['prev', prev]]);
          t.emit('down', 30, `"${prev}" is on level ${S(want)}, one below "${word}": walk on through it.`, pic(), [['prev', prev]]);
          back(prev, [...path, prev]);
        }
      }
    };
    t.emit('call', 34, `Start the walk at "${targetWord}".`, pic(), []);
    back(targetWord, [targetWord]);
    hot = null;
    paths.sort(byText);
    t.emit('sort', 35, `Sorted: ${paths.map(showPath).join(' | ')}.`, pic(), [['paths', S(paths.length)]]);
    t.emit('return', 36, `Return ${S(paths.length)} shortest ladder(s) of ${S(paths[0]?.length ?? 0)} words.`, pic(), [['result', paths.map(showPath).join(' | ')]]);
    return paths;
  },
  oracle: ladder2Oracle,
  format: (o) => (o.length === 0 ? 'no ladder (empty list)' : o.map(showPath).join(' | ')),
  teaching: {
    statement: 'You are given a start word, a target word and a list of allowed words, all of the same length. One step changes exactly one letter, and every word after the start must be in the list. Return every shortest ladder from start to target. Any order is accepted by the original; Odyssey sorts the ladders alphabetically so the answer is always the same.',
    inputFormat: 'The start word, the target word, and up to 8 different listed words, all lowercase and of the same length (1 to 3 letters). The start word may or may not be listed.',
    outputFormat: 'Every shortest ladder as a list of words from start to target, the ladders sorted alphabetically (word by word). An empty list when no ladder exists.',
    intuition: 'First learn how far every word is from the start (BFS levels). A shortest ladder then climbs exactly one level per word, so walking down from the target, one level at a time, through words one letter apart, traces every shortest ladder and nothing else.',
    bruteForce: 'BFS over whole ladders: each layer extends every ladder by every unused listed word one letter away, and words are blocked only after the whole layer, so ties survive. It copies every partial ladder and compares every word with the whole list, so memory and time blow up with many tied routes.',
    optimal: 'BFS from the start word with letter substitution, recording each word\'s level and stopping once the target is taken from the queue. Then backtrack from the target: try every one-letter spelling, follow those exactly one level lower, and save the reversed path on reaching the start word. Sort at the end.',
    edgeCases: ['The target is not in the list: the answer is an empty list.', 'Several ladders tie: all of them must be returned, sorted.', 'The start word is in the list: it is never reused as a later rung.', 'The target is one change away: the only ladder is [start, target].'],
    mistakes: ['Marking a word used as soon as one ladder reaches it, which loses the other ladders that tie on that rung.', 'Walking forwards from the start in the backtracking, wandering into dead ends that never reach the target.', 'Accepting any lower level instead of exactly one lower, which produces ladders that skip rungs.', 'Forgetting to reverse the ladder built from the target backwards.'],
    hints: ['Word ladder I gives the length. What extra information per word would let you rebuild the ladders?', 'On a shortest ladder, how do the levels of neighbouring words compare?', 'Why is it safer to walk back from the target than forward from the start?'],
    interview: 'Explain the two phases: BFS for levels (or parent lists) with the per-level marking subtlety, then DFS from the target to rebuild every shortest path. Mention that the number of ladders can be exponential, so the output size dominates, and that walking back from the target avoids the dead ends that make the naive path-BFS time out.',
  },
  examples: [
    { name: 'Four tied ladders', raw: { startWord: 'bat', targetWord: 'pun', wordList: 'bun, but, pat, put, pun, ban' }, why: 'Every letter must change, so ladders have 4 words, and four of them tie: bat ban bun pun, bat but bun pun, bat but put pun, bat pat put pun.' },
    { name: 'Target missing', raw: { startWord: 'ice', targetWord: 'age', wordList: 'ace, ape' }, why: '"age" is not listed, so no ladder can end there: an empty list.' },
    { name: 'Start listed, one step', raw: { startWord: 'tan', targetWord: 'ten', wordList: 'tan, ten, tin' }, why: '"tan" is listed but never reused; the only shortest ladder is tan → ten.' },
    { name: 'Two letters, two ways', raw: { startWord: 'ab', targetWord: 'cd', wordList: 'ad, cb, cd, ax' }, why: 'ab → ad → cd and ab → cb → cd tie at 3 words; "ax" is reached but leads nowhere and is never walked back through.' },
  ],
  generate: randomLadder,
};

// ───────────────────────────── 402 Print Shortest Path ─────────────────────────────

const PSP_MAX_N = 7;
const PSP_MAX_E = 10;
const PSP_MAX_W = 20;

const pspInput = {
  fields: [
    { name: 'n', label: 'Number of nodes', hint: `Nodes are numbered 1 to n; the path runs from node 1 to node n. 2 to ${S(PSP_MAX_N)}.` },
    { name: 'edges', label: 'Weighted edges', hint: `Undirected a-b:weight, like 1-2:4, 2-3:7. Weights 1 to ${S(PSP_MAX_W)}. Up to ${S(PSP_MAX_E)}; may be empty.`, multiline: true },
  ],
  limits: `2–${S(PSP_MAX_N)} nodes numbered from 1, 0–${S(PSP_MAX_E)} undirected edges with weights 1–${S(PSP_MAX_W)}, no self-loops or repeated edges. (The original allows 10 000 nodes and 20 000 edges; this size keeps every step visible.)`,
  parse(raw: Readonly<Record<string, string>>): Parsed<WGraphIn> {
    const n = intValue(raw['n'], 'n', 2, PSP_MAX_N);
    if (!n.ok) return n;
    const edges = weightedEdges(raw['edges'], 'edges', n.input, { maxEdges: PSP_MAX_E, maxW: PSP_MAX_W, directed: false, base: 1 });
    if (!edges.ok) return edges;
    return { ok: true, input: { n: n.input, edges: edges.input } };
  },
};

/** Compare two node lists read backwards (from n towards 1): the tie rule. */
const backwardsLess = (a: ReadonlyArray<number>, b: ReadonlyArray<number>) => {
  const ra = [...a].reverse();
  const rb = [...b].reverse();
  for (let i = 0; i < Math.min(ra.length, rb.length); i++) if (ra[i] !== rb[i]) return (ra[i] ?? 0) < (rb[i] ?? 0);
  return ra.length < rb.length;
};

/** Independent check: every simple path from 1 to n, the lightest kept, ties by the backwards rule. */
function pspOracle({ n, edges }: WGraphIn): number[] {
  let best: { w: number; path: number[] } | null = null;
  const walk = (u: number, path: number[], w: number) => {
    if (u === n) {
      if (best === null || w < best.w || (w === best.w && backwardsLess(path, best.path))) best = { w, path: [...path] };
      return;
    }
    for (const [a, b, x] of edges) {
      const v = a === u ? b : b === u ? a : 0;
      if (v !== 0 && !path.includes(v)) walk(v, [...path, v], w + x);
    }
  };
  walk(1, [1], 0);
  const got = best as { w: number; path: number[] } | null;
  return got === null ? [-1] : [got.w, ...got.path];
}

const pspFn = N(1, 'Declares solve, which returns the length of the shortest path from node 1 to node n followed by its nodes, or [-1].', 'The playground and the tests call solve with the node count and the weighted edge list.', 'Destructuring names n (nodes are 1 to n) and edges (the [a, b, weight] triples).', 'One array carries both answers: the total weight first, then the route.', 'Route planners that must show the route, not only its length.');
const pspNoPath = (line: number) =>
  N(line, 'Returns [-1] when node n was never reached.', 'There is no route from node 1 to node n, and [-1] is the agreed answer for that.', 'dist[n] is still Infinity only if no edge chain reaches n.', 'Checking before rebuilding the path avoids following missing parents.', 'Reporting "no route" in a path finder.');
const pspReturn = (line: number) =>
  N(line, 'Returns the total weight followed by the path from 1 to n.', 'The path was collected from n back to 1, so it is reversed first.', 'reverse flips the array in place; the spread puts its nodes after dist[n].', 'Collecting forwards would need the route known in advance; backwards is natural with parent links.', 'Printing a route found by parent links.');

const pspBrute: Approach<WGraphIn, number[]> = {
  key: 'brute',
  name: 'Bellman-Ford distances, then walk back by scanning every edge',
  idea: 'Find every distance by relaxing all edges n − 1 times, then rebuild the route from n backwards: at each node, scan all edges for the smallest neighbour whose distance plus the edge weight equals this node\'s distance. Nothing is remembered during the search, so both phases redo work: O(V × E).',
  listing: `function solve({ n, edges }) {
  const dist = new Array(n + 1).fill(Infinity);
  dist[1] = 0;
  for (let round = 1; round < n; round++) {
    for (const [a, b, w] of edges) {
      if (dist[a] + w < dist[b]) dist[b] = dist[a] + w;
      if (dist[b] + w < dist[a]) dist[a] = dist[b] + w;
    }
  }
  if (dist[n] === Infinity) return [-1];
  const path = [n];
  while (path[path.length - 1] !== 1) {
    const v = path[path.length - 1];
    let best = 0;
    for (const [a, b, w] of edges) {
      if (b === v && dist[a] + w === dist[v] && (best === 0 || a < best)) best = a;
      if (a === v && dist[b] + w === dist[v] && (best === 0 || b < best)) best = b;
    }
    path.push(best);
  }
  return [dist[n], ...path.reverse()];
}`,
  syntaxLines: [8, 9, 18, 20, 22],
  notes: [
    pspFn,
    N(2, 'Gives every node the distance Infinity; index 0 is unused.', 'Nodes are numbered from 1, so an array of n + 1 lets dist[k] mean node k.', 'new Array(n + 1).fill(Infinity).', 'Shifting every node down by one would save a slot but invites off-by-one slips.', 'Arrays indexed by 1-based ids.'),
    N(3, 'Sets the distance of node 1, the start, to 0.', 'Every route begins at node 1.', 'A single assignment at index 1.', 'Only the start is seeded; every other value comes through edges.', 'The first line of a single-source search.'),
    N(4, 'Repeats the sweep n − 1 times.', 'A shortest route has at most n − 1 edges, and each sweep extends every route by at least one edge.', 'round runs from 1 to n − 1.', 'Dijkstra settles each node once instead of sweeping all edges repeatedly.', 'Bellman-Ford, which also copes with negative weights.'),
    N(5, 'Walks every edge in typed order.', 'Any edge might shorten one of its ends.', 'Destructuring names the ends a and b and the weight w.', 'This full sweep every round is the cost the optimal approach avoids.', 'Edge-list sweeps.'),
    N(6, 'Lets the edge improve b, coming from a.', 'If a is reached, b is at most w further.', 'Infinity + w stays Infinity, so an unreached a changes nothing.', 'Strict < keeps equal distances unchanged.', 'The relaxation step of every shortest-path search.'),
    N(7, 'Lets the same edge improve a, coming from b.', 'The graph is undirected, so edges work both ways.', 'The mirror of the line above.', 'A directed graph would drop this line.', 'Two-way relaxation.'),
    pspNoPath(10),
    N(11, 'Starts the route at node n.', 'The route is rebuilt from the end, one step back at a time.', 'An array holding n.', 'Starting from 1 would need to know which branch leads to n.', 'Rebuilding a path backwards from its goal.'),
    N(12, 'Keeps stepping back until node 1 is reached.', 'Node 1 is the only node at distance 0, so every backward step brings it closer.', 'Reads the last node of the route each time.', 'A for loop is impossible: the route length is not known yet.', 'Walking back along a shortest-path tree.'),
    N(13, 'Reads the node the route currently ends at.', 'The next node back must be one of its neighbours.', 'path[path.length - 1].', 'A separate variable for the current node would duplicate the array.', 'Reading the head of a partial path.'),
    N(14, 'No previous node chosen yet (0 means none).', 'The scan below picks the smallest valid one.', 'Node numbers start at 1, so 0 is free to mean "none".', 'Using −1 works too; 0 matches the empty slot of the arrays.', 'A sentinel while searching for a best candidate.'),
    N(15, 'Scans every edge for ones that touch v.', 'There are no adjacency lists, so the whole edge list is the only way to find v\'s neighbours.', 'Destructuring names both ends and the weight.', 'This O(E) scan per step is part of the cost the optimal approach avoids with parent links.', 'Brute-force neighbour search.'),
    N(16, 'Takes a, if the edge ends at v, is tight and a is smaller than the best so far.', 'Tight means dist[a] + w equals dist[v]: a lies on a shortest route to v.', 'Three checks joined by &&; smaller nodes win ties.', 'The "smaller node" rule makes the answer unique when routes tie.', 'Rebuilding a route from distances alone.'),
    N(17, 'The same test when the edge is written with v first.', 'Undirected edges can be typed either way round.', 'The mirror of the line above, taking b.', 'Storing each edge twice up front would avoid the two tests.', 'Two-way checks in an edge list.'),
    N(19, 'Steps back to the chosen node.', 'It is the smallest node just before v on some shortest route.', 'push adds it to the end of the backwards route.', 'Pushing then reversing once is cheaper than inserting at the front each time.', 'Growing a backwards path.'),
    pspReturn(21),
  ],
  complexity: { time: 'O(V × E)', space: 'O(V)', reason: 'n − 1 sweeps over all E edges find the distances; rebuilding the route scans all E edges once for each of up to V nodes. Only the distance array and the route are stored.' },
  run({ n, edges }, t) {
    const dist = new Array<number>(n + 1).fill(Infinity);
    const path: number[] = [];
    let edge: [number, number] | null = null;
    let cur: number | null = null;
    const pic = () => wViz(n + 1, edges, false, { dist, edge, current: cur, settled: path, frontier: path, frontierLabel: 'Route so far (from n back)' });
    t.emit('init', 2, `Every distance starts at Infinity (slot 0 is unused; nodes are 1 to ${S(n)}).`, pic(), [['dist', arr(dist.slice(1).map(inf))]]);
    dist[1] = 0;
    t.emit('init', 3, 'Node 1 is the start, so its distance is 0.', pic(), [['dist', arr(dist.slice(1).map(inf))]]);
    const relax = (line: number, x: number, y: number, w: number) => {
      const dx = dist[x] ?? Infinity;
      const dy = dist[y] ?? Infinity;
      if (dx + w < dy) {
        dist[y] = dx + w;
        t.emit('relax', line, `${S(dx)} + ${S(w)} = ${S(dx + w)} beats ${inf(dy)}: dist[${S(y)}] becomes ${S(dx + w)}.`, pic(), [['dist', arr(dist.slice(1).map(inf))]]);
      } else {
        t.emit('keep', line, dx === Infinity ? `Node ${S(x)} is not reached yet, so it cannot help node ${S(y)}.` : `${S(dx)} + ${S(w)} = ${S(dx + w)} does not beat ${inf(dy)}; dist[${S(y)}] stays.`, pic(), [['dist', arr(dist.slice(1).map(inf))]]);
      }
    };
    for (let round = 1; round < n; round++) {
      edge = null;
      t.emit('round', 4, `Sweep ${S(round)} of ${S(n - 1)} over all the edges.`, pic(), [['round', round]]);
      for (const [a, b, w] of edges) {
        edge = [a, b];
        t.emit('edge', 5, `Edge ${S(a)}-${S(b)} with weight ${S(w)}.`, pic(), [['a', a], ['b', b], ['w', w]]);
        relax(6, a, b, w);
        relax(7, b, a, w);
      }
    }
    edge = null;
    const dn = dist[n] ?? Infinity;
    t.emit('check', 10, dn === Infinity ? `Node ${S(n)} was never reached: return [-1].` : `Node ${S(n)} is ${S(dn)} away. Now rebuild the route backwards.`, pic(), [['dist[n]', inf(dn)]]);
    if (dn === Infinity) return [-1];
    path.push(n);
    cur = n;
    t.emit('init', 11, `The route starts (from the end) at node ${S(n)}.`, pic(), [['path', arr(path)]]);
    for (;;) {
      const last = path[path.length - 1] ?? 1;
      t.emit('loop', 12, last === 1 ? 'The route has reached node 1: it is complete.' : `Node ${S(last)} is not node 1; step back once more.`, pic(), [['path', arr(path)]]);
      if (last === 1) break;
      const v = last;
      cur = v;
      t.emit('node', 13, `The route ends at node ${S(v)}, distance ${S(dist[v])}.`, pic(), [['v', v]]);
      let best = 0;
      t.emit('init', 14, 'No previous node chosen yet (best = 0).', pic(), [['best', best]]);
      for (const [a, b, w] of edges) {
        edge = [a, b];
        t.emit('edge', 15, `Edge ${S(a)}-${S(b)} with weight ${S(w)}${a === v || b === v ? '' : `: it does not touch node ${S(v)}`}.`, pic(), [['a', a], ['b', b]]);
        if (b === v) {
          const tight = (dist[a] ?? Infinity) + w === dist[v];
          const take = tight && (best === 0 || a < best);
          if (take) best = a;
          t.emit('test', 16, tight ? (take ? `${S(dist[a])} + ${S(w)} = ${S(dist[v])}: node ${S(a)} is on a shortest route and is the smallest so far.` : `Node ${S(a)} is on a shortest route, but ${S(best)} is smaller.`) : `${inf(dist[a] ?? Infinity)} + ${S(w)} ≠ ${S(dist[v])}: node ${S(a)} is not just before ${S(v)} on a shortest route.`, pic(), [['best', best]]);
        }
        if (a === v) {
          const tight = (dist[b] ?? Infinity) + w === dist[v];
          const take = tight && (best === 0 || b < best);
          if (take) best = b;
          t.emit('test', 17, tight ? (take ? `${S(dist[b])} + ${S(w)} = ${S(dist[v])}: node ${S(b)} is on a shortest route and is the smallest so far.` : `Node ${S(b)} is on a shortest route, but ${S(best)} is smaller.`) : `${inf(dist[b] ?? Infinity)} + ${S(w)} ≠ ${S(dist[v])}: node ${S(b)} is not just before ${S(v)} on a shortest route.`, pic(), [['best', best]]);
        }
      }
      edge = null;
      path.push(best);
      t.emit('push', 19, `Step back to node ${S(best)}.`, pic(), [['path', arr(path)]]);
    }
    cur = null;
    const out = [dn, ...path.reverse()];
    t.emit('return', 21, `Weight ${S(dn)}, route ${path.join(' → ')}.`, pic(), [['result', arr(out)]]);
    return out;
  },
};

export const printShortestPath: AlgorithmDef<WGraphIn, number[]> = {
  id: 'print-shortest-path',
  title: 'Print Shortest Path',
  source: credit(969, 'Print Shortest Path', 402, 'print-shortest-path-'),
  family: 'graph',
  catalogueIds: ['t0969'],
  ...pspInput,
  optimalName: 'Dijkstra with a parent array, then follow parents back from n',
  approaches: [pspBrute],
  listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [a, b, w] of edges) {
    adj[a].push([b, w]);
    adj[b].push([a, w]);
  }
  const dist = new Array(n + 1).fill(Infinity);
  const parent = new Array(n + 1).fill(0);
  const done = new Array(n + 1).fill(false);
  dist[1] = 0;
  for (let round = 0; round < n; round++) {
    let u = 0;
    for (let x = 1; x <= n; x++) {
      if (!done[x] && dist[x] < Infinity && (u === 0 || dist[x] < dist[u])) u = x;
    }
    if (u === 0) break;
    done[u] = true;
    for (const [v, w] of adj[u]) {
      const d = dist[u] + w;
      if (d < dist[v] || (d === dist[v] && u < parent[v])) {
        dist[v] = d;
        parent[v] = u;
      }
    }
  }
  if (dist[n] === Infinity) return [-1];
  const path = [n];
  while (path[path.length - 1] !== 1) path.push(parent[path[path.length - 1]]);
  return [dist[n], ...path.reverse()];
}`,
  syntaxLines: [6, 15, 23, 24, 25, 30],
  notes: [
    pspFn,
    N(2, 'Creates one empty neighbour list per node, with slot 0 unused.', 'Nodes are numbered from 1, so n + 1 lists let adj[k] mean node k.', 'Array.from with a function gives every slot its own array.', 'fill([]) would share one array between all nodes, a classic bug.', 'Adjacency lists for 1-based graphs.'),
    N(3, 'Walks the edges in typed order.', 'Each edge must be written into both of its ends\' lists.', 'Destructuring names the ends a and b and the weight w.', 'One pass builds the whole structure before the search starts.', 'Loading a weighted undirected graph.'),
    N(4, 'Records b, with the weight, as a neighbour of a.', 'From a you can reach b at cost w.', 'push stores the pair [b, w].', 'Keeping the weight beside the neighbour avoids a second lookup.', 'Weighted adjacency lists.'),
    N(5, 'Records a as a neighbour of b as well.', 'The graph is undirected, so the edge works both ways.', 'The mirror of the line above.', 'A directed graph would leave this line out.', 'Two-way roads and cables.'),
    N(7, 'Gives every node the distance Infinity.', 'No route is known yet; any real route beats it.', 'new Array(n + 1).fill(Infinity).', 'Infinity cannot overflow and compares correctly with every number.', 'Starting a shortest-path search.'),
    N(8, 'Gives every node the parent 0, meaning "none yet".', 'parent[v] will be the node just before v on its best route; following parents rebuilds the path.', 'new Array(n + 1).fill(0); real nodes start at 1.', 'Storing whole routes per node would copy far more data.', 'Shortest-path trees: one back-pointer per node.'),
    N(9, 'Marks every node as not settled.', 'A settled node\'s distance is final and it is never chosen again.', 'One boolean per node.', 'Removing nodes from a set works too; a flag is O(1) to check.', 'Process-each-node-once searches.'),
    N(10, 'Sets the distance of node 1, the start, to 0.', 'Every route begins there, so it will be settled first.', 'A single assignment at index 1.', 'Only the start is seeded; every other value comes through edges.', 'Starting a single-source search.'),
    N(11, 'Runs at most n rounds, settling one node per round.', 'There are n nodes and each is settled once.', 'Ends early when the rest cannot be reached.', 'A binary heap version loops "while the heap is not empty" instead; JavaScript has no built-in heap.', 'The O(V²) form of Dijkstra, fine for small or dense graphs.'),
    N(12, 'No candidate chosen yet (0 means none).', 'The scan below finds the closest unsettled node.', 'Node numbers start at 1, so 0 is free for "none".', 'A sentinel avoids a separate "found" flag.', 'Finding the best of a set by scanning.'),
    N(13, 'Scans nodes 1 to n.', 'To find the unsettled node with the smallest known distance.', 'x runs from 1 up to and including n.', 'A priority queue finds it in O(log V) instead of O(V).', 'The selection step of Dijkstra.'),
    N(14, 'Keeps the closest reached, unsettled node; smaller numbers win ties.', 'No other route can reach it more cheaply later, because every weight is positive.', 'Strict < keeps the earlier (smaller) node when distances tie.', 'This greedy pick is the heart of Dijkstra, and the reason negative weights break it.', 'Greedy choice by the current best estimate.'),
    N(16, 'Stops when no reachable node is left.', 'The remaining nodes have no route from node 1 and stay at Infinity.', 'break leaves the round loop.', 'Settling an unreachable node would relax nothing anyway.', 'Disconnected graphs.'),
    N(17, 'Settles the chosen node.', 'Its distance and its parent are now final.', 'Sets its done flag.', 'Marking when chosen, not when first reached: reaching is not the same as being final.', 'Every Dijkstra implementation.'),
    N(18, 'Walks the edges leaving u.', 'Each neighbour might be reached more cheaply through u.', 'Destructuring names the neighbour v and the weight w.', 'Only u\'s own edges, so each edge is looked at twice in total.', 'Expanding a node in a shortest-path search.'),
    N(19, 'Computes the length of the route to v through u.', 'It is compared with v\'s best known distance next.', 'Adds the edge weight w to dist[u].', 'Naming it d keeps the long condition below readable.', 'The relaxation step of every shortest-path search.'),
    N(20, 'Accepts the route if it is shorter, or equally short with a smaller parent.', 'Shorter is the usual rule; the tie rule makes the printed path unique.', 'u < parent[v] only matters when the distances are equal; settled nodes never pass because weights are positive.', 'Without the tie rule the path would depend on the order of the edges.', 'Deterministic shortest paths for tests and diffs.'),
    N(21, 'Records the new distance of v.', 'A better (or equally good) route to v has been found.', 'Overwrites the estimate; v may still improve before it is settled.', 'Updating in place is enough because the scan reads the array directly.', 'Updating an estimate.'),
    N(22, 'Records u as v\'s parent.', 'Following parents from n back to 1 will spell out the route.', 'One number per node, overwritten whenever the route to v changes.', 'Keeping all parents of a tie would allow printing every route; one is enough here.', 'Building a shortest-path tree.'),
    pspNoPath(26),
    N(27, 'Starts the route at node n.', 'The parent links point backwards, so the route is read from the end.', 'An array holding n.', 'Recursion could print it forwards, but an array plus reverse is simpler.', 'Rebuilding a path from back-pointers.'),
    N(28, 'Follows parents until node 1 is reached.', 'Each parent is the node just before on the chosen shortest route.', 'Reads the last node, pushes its parent, and repeats.', 'Every parent has a smaller distance, so the walk always ends at node 1.', 'Walking a shortest-path tree back to its root.'),
    pspReturn(29),
  ],
  complexity: { time: 'O(V² + E)', space: 'O(V + E)', reason: 'n rounds each scan n nodes to choose the next, and each edge is relaxed once from each side; the route has at most V nodes. The lists hold 2E entries. With a binary heap the search is O((V + E) log V).' },
  run({ n, edges }, t) {
    const adj: Array<Array<[number, number]>> = Array.from({ length: n + 1 }, () => []);
    const dist = new Array<number>(n + 1).fill(Infinity);
    const parent = new Array<number>(n + 1).fill(0);
    const done = new Array<boolean>(n + 1).fill(false);
    let cur: number | null = null;
    let edge: [number, number] | null = null;
    let route: number[] = [];
    const pic = () =>
      wViz(n + 1, edges, false, {
        current: cur,
        edge,
        dist,
        settled: route.length > 0 ? route : done.flatMap((d, i) => (d ? [i] : [])),
        tree: parent.map((p) => (p === 0 ? -1 : p)),
        frontier: route.length > 0 ? route : dist.flatMap((d, i) => (d !== Infinity && done[i] !== true ? [`${S(i)} (${S(d)})`] : [])),
        frontierLabel: route.length > 0 ? 'Route so far (from n back)' : 'Reached, not settled (distance)',
      });
    t.emit('adj', 2, `Make ${S(n + 1)} empty neighbour lists; slot 0 is unused because nodes are 1 to ${S(n)}.`, pic(), []);
    for (const [a, b, w] of edges) {
      edge = [a, b];
      t.emit('edge', 3, `Next edge: ${S(a)}-${S(b)}, weight ${S(w)}.`, pic(), [['a', a], ['b', b], ['w', w]]);
      adj[a]?.push([b, w]);
      t.emit('push', 4, `Add [${S(b)}, ${S(w)}] to the list of node ${S(a)}.`, pic(), [['adj[a]', JSON.stringify(adj[a])]]);
      adj[b]?.push([a, w]);
      t.emit('push', 5, `Add [${S(a)}, ${S(w)}] to the list of node ${S(b)}.`, pic(), [['adj[b]', JSON.stringify(adj[b])]]);
    }
    if (edges.length === 0) t.emit('edge', 3, 'There are no edges, so every list stays empty.', pic(), []);
    edge = null;
    t.emit('init', 7, 'Every distance starts at Infinity: no route known yet.', pic(), [['dist', arr(dist.slice(1).map(inf))]]);
    t.emit('init', 8, 'Every parent starts at 0, meaning "none yet".', pic(), [['parent', arr(parent.slice(1))]]);
    t.emit('init', 9, 'No node is settled yet.', pic(), []);
    dist[1] = 0;
    t.emit('init', 10, 'Node 1 is the start, so its distance is 0.', pic(), [['dist', arr(dist.slice(1).map(inf))]]);
    for (let round = 0; round < n; round++) {
      cur = null;
      edge = null;
      t.emit('round', 11, `Round ${S(round + 1)} of at most ${S(n)}: settle one more node.`, pic(), [['round', round]]);
      let u = 0;
      t.emit('pick', 12, 'No candidate chosen yet (u = 0).', pic(), [['u', u]]);
      for (let x = 1; x <= n; x++) if (!done[x] && (dist[x] ?? Infinity) < Infinity && (u === 0 || (dist[x] ?? 0) < (dist[u] ?? 0))) u = x;
      const waiting = dist.filter((d, i) => i > 0 && d !== Infinity && done[i] !== true).length;
      t.emit('scan', 13, waiting === 0 ? 'Scan nodes 1 to n for one that is reached but not settled: there are none.' : `Scan nodes 1 to n: ${S(waiting)} reached but not settled.`, pic(), []);
      t.emit('choose', 14, u === 0 ? 'No node qualifies, so u stays 0.' : `Node ${S(u)} has the smallest distance among them, ${S(dist[u])}.`, pic(), [['u', u]]);
      t.emit('check', 16, u === 0 ? 'Every node left is unreachable from node 1: stop.' : `A node was found (u = ${S(u)}); carry on.`, pic(), [['u', u]]);
      if (u === 0) break;
      done[u] = true;
      cur = u;
      t.emit('settle', 17, `Settle node ${S(u)} at distance ${S(dist[u])}.`, pic(), [['u', u]]);
      for (const [v, w] of adj[u] ?? []) {
        edge = [u, v];
        t.emit('edge', 18, `Edge ${S(u)} → ${S(v)}, weight ${S(w)}.`, pic(), [['v', v], ['w', w]]);
        const d = (dist[u] ?? 0) + w;
        t.emit('sum', 19, `Through ${S(u)}: d = ${S(dist[u])} + ${S(w)} = ${S(d)}.`, pic(), [['d', d]]);
        const dv = dist[v] ?? Infinity;
        const shorter = d < dv;
        const tie = !shorter && d === dv && u < (parent[v] ?? 0);
        t.emit('test', 20, shorter ? `${S(d)} beats ${inf(dv)}: take this route to node ${S(v)}.` : tie ? `${S(d)} ties with ${S(dv)}, and parent ${S(u)} is smaller than ${S(parent[v])}: switch to it.` : `${S(d)} does not beat ${inf(dv)}${d === dv ? ` and parent ${S(parent[v])} is already smaller or equal` : ''}; keep node ${S(v)} as it is.`, pic(), [['d', d], ['dist[v]', inf(dv)]]);
        if (shorter || tie) {
          dist[v] = d;
          t.emit('relax', 21, `dist[${S(v)}] = ${S(d)}.`, pic(), [['dist', arr(dist.slice(1).map(inf))]]);
          parent[v] = u;
          t.emit('parent', 22, `parent[${S(v)}] = ${S(u)}: the route to ${S(v)} comes from ${S(u)}.`, pic(), [['parent', arr(parent.slice(1))]]);
        }
      }
    }
    cur = null;
    edge = null;
    const dn = dist[n] ?? Infinity;
    t.emit('check', 26, dn === Infinity ? `Node ${S(n)} was never reached: return [-1].` : `Node ${S(n)} is ${S(dn)} away; follow the parents back.`, pic(), [['dist[n]', inf(dn)]]);
    if (dn === Infinity) return [-1];
    const path = [n];
    route = path;
    t.emit('init', 27, `The route starts (from the end) at node ${S(n)}.`, pic(), [['path', arr(path)]]);
    for (;;) {
      const last = path[path.length - 1] ?? 1;
      if (last === 1) {
        t.emit('loop', 28, 'The route has reached node 1: it is complete.', pic(), [['path', arr(path)]]);
        break;
      }
      path.push(parent[last] ?? 1);
      cur = path[path.length - 1] ?? null;
      t.emit('back', 28, `The parent of node ${S(last)} is ${S(parent[last])}: step back to it.`, pic(), [['path', arr(path)]]);
    }
    route = [...path].reverse();
    const out = [dn, ...route];
    t.emit('return', 29, `Weight ${S(dn)}, route ${route.join(' → ')}.`, pic(), [['result', arr(out)]]);
    return out;
  },
  oracle: pspOracle,
  format: (o) => (o.length === 1 ? '-1 (no route from 1 to n)' : `weight ${S(o[0])}, route ${o.slice(1).join(' → ')}`),
  teaching: {
    statement: 'An undirected graph has n nodes numbered 1 to n and edges with positive weights. Find a shortest route from node 1 to node n and return its total weight followed by its nodes, or [-1] if node n cannot be reached. When several routes tie, Odyssey returns the one whose nodes, read backwards from n, are smallest at the first place they differ (the original accepts any shortest route).',
    inputFormat: 'n (2 to 7), then the edges as a-b:weight, like 1-2:4, 2-3:7. Undirected; weights 1 to 20; no self-loops or repeated edges.',
    outputFormat: 'A list: the total weight, then the nodes from 1 to n in order. [-1] when there is no route.',
    intuition: 'Dijkstra already finds the best way to reach every node; it just forgets how. Remember, for every node, which node it was reached from (its parent). Then the route to n is n, its parent, that node\'s parent, and so on back to 1, read in reverse.',
    bruteForce: 'Bellman-Ford for the distances (all edges, n − 1 times), then rebuild the route from n backwards by scanning every edge for a neighbour whose distance plus the edge weight equals the current node\'s distance. O(V × E) for both phases.',
    optimal: 'Dijkstra with a parent array: when a route to v through u wins (or ties with a smaller u), set dist[v] and parent[v] = u. If dist[n] is Infinity return [-1]; otherwise follow parents from n to 1, reverse, and put dist[n] in front.',
    edgeCases: ['No edges at all: node n cannot be reached, so the answer is [-1].', 'Node n reachable only by a long detour: the detour is printed.', 'Two routes of the same weight: the tie rule picks the one with the smaller node just before n (and so on backwards).', 'n = 2 with a direct edge: [weight, 1, 2].'],
    mistakes: ['Printing the route from n to 1 without reversing it.', 'Forgetting the total weight at the front of the answer.', 'Following parents of an unreachable node instead of returning [-1] first.', 'Mixing 0-based and 1-based numbering, which leaves node n out of the arrays.'],
    hints: ['Dijkstra gives every distance. What one extra number per node would let you rebuild the route?', 'In which direction do those links point, and how do you get the route the right way round?', 'How can you tell, before rebuilding anything, that there is no route?'],
    interview: 'Present it as Dijkstra plus a parent array, with the rebuild in O(V). Mention the heap version\'s O((V + E) log V), that the parent links form a shortest-path tree, and ask whether any shortest route is acceptable or a tie rule is required.',
  },
  examples: [
    { name: 'Detour is cheaper', raw: { n: '5', edges: '1-2:6, 1-3:2, 3-2:1, 2-5:3, 3-4:7, 4-5:1' }, why: 'Going 1 → 3 → 2 costs 3, beating the direct 6, and 2 → 5 adds 3: weight 6, route 1 → 3 → 2 → 5.' },
    { name: 'No route', raw: { n: '4', edges: '1-2:3, 3-4:5' }, why: 'Nodes 1 and 2 are cut off from 3 and 4, so the answer is [-1].' },
    { name: 'Tie: smaller parent wins', raw: { n: '4', edges: '1-3:1, 1-2:2, 3-4:4, 2-4:3' }, why: 'Both 1 → 3 → 4 and 1 → 2 → 4 weigh 5. Node 3 reaches 4 first, then node 2 ties and, being smaller, becomes the parent: 5, 1 → 2 → 4.' },
    { name: 'Two nodes', raw: { n: '2', edges: '1-2:9' }, why: 'The smallest graph: one edge straight from 1 to n, weight 9.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, PSP_MAX_N);
    const p = 0.25 + rand() * 0.45;
    const heavy = rand() < 0.5 ? 4 : PSP_MAX_W;
    const out: WEdge[] = [];
    for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) if (rand() < p) out.push(rand() < 0.5 ? [a, b, randInt(rand, 1, heavy)] : [b, a, randInt(rand, 1, heavy)]);
    return { n: S(n), edges: wText(shuffled(rand, out).slice(0, PSP_MAX_E)) };
  },
};
