import { edgeList, intValue, randInt } from '../inputs.js';
import type { Tracer } from '../tracer.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { credit, N } from './maths/kit.js';

interface In {
  readonly n: number;
  readonly edges: Array<[number, number, number]>;
  readonly source: number;
}

const listing = `function solve({ n, edges, source }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    adj[u].push([v, w]);
    adj[v].push([u, w]);
  }
  const dist = new Array(n).fill(Infinity);
  const done = new Array(n).fill(false);
  dist[source] = 0;
  for (let round = 0; round < n; round++) {
    let u = -1;
    for (let x = 0; x < n; x++) {
      if (!done[x] && dist[x] < Infinity && (u === -1 || dist[x] < dist[u])) u = x;
    }
    if (u === -1) break;
    done[u] = true;
    for (const [v, w] of adj[u]) {
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
      }
    }
  }
  return dist;
}`;

const showDist = (d: number) => (d === Infinity ? '∞' : String(d));

function brutePic(n: number, edges: ReadonlyArray<[number, number, number]>, dist: ReadonlyArray<number>, source: number, edge: [number, number] | null): Viz {
  return {
    kind: 'graph',
    n,
    edges: edges.map(([u, v, w]) => ({ u, v, w })),
    directed: false,
    current: source,
    settled: [],
    frontier: [],
    frontierLabel: 'Bellman-Ford keeps no queue',
    dist: dist.map((d) => (d === Infinity ? null : d)),
    edge,
    treeEdges: [],
  };
}

/** Bellman-Ford: the slower method that ignores which node is closest. */
const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Relax every edge both ways, n − 1 rounds (Bellman-Ford)',
  idea: 'Forget about choosing the closest node: sweep the whole edge list n − 1 times, letting each edge improve either end. Every shortest path has at most n − 1 edges, so n − 1 sweeps are enough, but most of the work repeats: O(V × E) instead of Dijkstra\'s O(V² + E).',
  listing: `function solve({ n, edges, source }) {
  const dist = new Array(n).fill(Infinity);
  dist[source] = 0;
  for (let round = 1; round < n; round++) {
    for (const [u, v, w] of edges) {
      if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
      if (dist[v] + w < dist[u]) dist[u] = dist[v] + w;
    }
  }
  return dist;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    N(1, 'Declares the function: node count, edge list and source.', 'Those three things define a single-source shortest-path question.', 'Each edge is [u, v, w]: an undirected edge of weight w.', 'The same input as the Dijkstra version, so the two can be compared directly.', 'Any graph problem given as a list of weighted connections.'),
    N(2, 'Sets every distance to Infinity.', 'Until a path is found, the best known distance is "no path".', 'new Array(n).fill(Infinity); Infinity loses to every real number.', 'Infinity rather than a large number, which could be exceeded or overflow elsewhere.', 'Initialising any minimisation.'),
    N(3, 'The source is at distance 0.', 'It is where every path starts.', 'A single assignment at the source index.', 'Seeding only the source; every other value comes through edges.', 'Starting a shortest-path search.'),
    N(4, 'Repeats the sweep n − 1 times.', 'A shortest path visits each node at most once, so it has at most n − 1 edges; each sweep fixes at least one more edge of every path.', 'round runs from 1 to n − 1; with one node the loop never runs.', 'Stopping early when a sweep changes nothing is a common speed-up; this version keeps the plain bound.', 'Bellman-Ford, which also works with negative weights.'),
    N(5, 'Walks every edge in typed order.', 'Without knowing which node is closest, any edge might improve something.', 'Destructuring names the ends u and v and the weight w.', 'Dijkstra looks only at the edges of the node it settles; this sweep looks at all of them every round.', 'Edge-list sweeps, as in distance-vector routing.'),
    N(6, 'Lets the edge improve v, coming from u.', 'If u is reached, v is at most w further.', 'Infinity + w stays Infinity, so an unreached u changes nothing.', 'Strict < leaves equal distances alone.', 'The relaxation step of every shortest-path algorithm.'),
    N(7, 'Lets the same edge improve u, coming from v.', 'The graph is undirected, so the edge can be used either way.', 'The mirror of the line above.', 'A directed graph would leave this line out.', 'Two-way relaxation for roads, cables and friendships.'),
    N(10, 'Returns every node\'s distance.', 'After n − 1 sweeps no distance can improve any more.', 'Unreachable nodes keep Infinity, printed as ∞.', 'The same output as the Dijkstra version, so the two agree on every input.', 'The end of a single-source shortest-path search.'),
  ],
  complexity: { time: 'O(V × E)', space: 'O(V)', reason: 'n − 1 sweeps over all E edges, two O(1) relaxations per edge; only the distance array is stored besides the input.' },
  run({ n, edges, source }, t: Tracer) {
    const dist = new Array<number>(n).fill(Infinity);
    let edge: [number, number] | null = null;
    const pic = () => brutePic(n, edges, dist, source, edge);
    const vars = () => [['dist', `[${dist.map(showDist).join(', ')}]`]] as const;
    t.emit('init', 2, `Every distance starts as ∞: ${String(n)} node(s), no path known yet.`, pic(), vars());
    dist[source] = 0;
    t.emit('init', 3, `The source, ${String(source)}, is 0 away from itself.`, pic(), vars());
    const relax = (line: number, a: number, b: number, w: number) => {
      const da = dist[a] ?? Infinity;
      const db = dist[b] ?? Infinity;
      if (da + w < db) {
        dist[b] = da + w;
        t.emit('relax', line, `${String(da)} + ${String(w)} = ${String(da + w)} beats ${showDist(db)}: dist[${String(b)}] becomes ${String(da + w)}.`, pic(), vars());
      } else {
        t.emit('keep', line, da === Infinity ? `Node ${String(a)} is not reached yet, so it cannot help node ${String(b)}.` : `${String(da)} + ${String(w)} = ${String(da + w)} does not beat ${showDist(db)}; dist[${String(b)}] stays.`, pic(), vars());
      }
    };
    for (let round = 1; round < n; round++) {
      edge = null;
      t.emit('round', 4, `Sweep ${String(round)} of ${String(n - 1)} over all the edges.`, pic(), [['round', round]]);
      for (const [u, v, w] of edges) {
        edge = [u, v];
        t.emit('edge', 5, `Edge ${String(u)}–${String(v)} with weight ${String(w)}.`, pic(), [['u', u], ['v', v], ['w', w]]);
        relax(6, u, v, w);
        relax(7, v, u, w);
      }
    }
    edge = null;
    t.emit('done', 10, `Final distances from ${String(source)}: [${dist.map(showDist).join(', ')}]. ∞ means unreachable.`, pic(), vars());
    return dist;
  },
};

export const dijkstra: AlgorithmDef<In, number[]> = {
  id: 'dijkstra',
  title: "Dijkstra's shortest paths",
  source: credit(109, "Dijkstra's algorithm", 401, "dijkstra's-algorithm"),
  family: 'graph',
  catalogueIds: ['t0109'],
  optimalName: 'Dijkstra: settle the closest unsettled node each round (array scan)',
  approaches: [brute],
  fields: [
    { name: 'n', label: 'Number of nodes', hint: 'Nodes are numbered 0 to n−1. Up to 8.' },
    { name: 'source', label: 'Source node', hint: 'Where every distance is measured from.' },
    { name: 'edges', label: 'Edges', hint: 'One per line: "from to weight". Undirected; weights 0 to 50. Up to 14.', multiline: true },
  ],
  limits: '1–8 nodes, 0–14 undirected edges, weights from 0 to 50. Negative weights are refused.',
  parse(raw) {
    const n = intValue(raw['n'], 'n', 1, 8);
    if (!n.ok) return n;
    const source = intValue(raw['source'], 'source', 0, n.input - 1);
    if (!source.ok) return source;
    const edges = edgeList(raw['edges'], 'edges', n.input, { weighted: true, maxEdges: 14, maxW: 50 });
    if (!edges.ok) return edges;
    return { ok: true, input: { n: n.input, source: source.input, edges: edges.input.map((e) => [e.u, e.v, e.w]) } };
  },
  run({ n, edges, source }, t) {
    const adj: Array<Array<[number, number]>> = Array.from({ length: n }, () => []);
    const dist: number[] = new Array<number>(n).fill(Infinity);
    const done: boolean[] = new Array<boolean>(n).fill(false);
    const via: Array<number | null> = new Array<number | null>(n).fill(null);
    let current: number | null = null;
    let edge: [number, number] | null = null;
    const pic = (): Viz => ({
      kind: 'graph',
      n,
      edges: edges.map(([u, v, w]) => ({ u, v, w })),
      directed: false,
      current,
      settled: done.flatMap((d, i) => (d ? [i] : [])),
      frontier: dist
        .map((d, i) => [d, i] as const)
        .filter(([d, i]) => d !== Infinity && done[i] !== true)
        .sort((a, b) => a[0] - b[0] || a[1] - b[1])
        .map(([d, i]) => `${String(i)} (${String(d)})`),
      frontierLabel: 'Reached, not yet settled (distance)',
      dist: dist.map((d) => (d === Infinity ? null : d)),
      edge,
      treeEdges: via.flatMap((p, i) => (p === null ? [] : [[p, i] as const])),
    });
    const vars = () => [['dist', [...dist]]] as const;
    t.emit('start', 2, `An adjacency list: for each of the ${String(n)} nodes, the neighbours it connects to and the weight of each edge.`, pic());
    for (const [u, v, w] of edges) {
      t.emit('edge', 3, `Edge ${String(u)}–${String(v)} with weight ${String(w)}.`, pic());
      adj[u]?.push([v, w]);
      t.emit('add', 4, `Record it from ${String(u)}'s side: ${String(u)} → ${String(v)}, ${String(w)}.`, pic());
      adj[v]?.push([u, w]);
      t.emit('add', 5, `And from ${String(v)}'s side, because the edge works both ways.`, pic());
    }
    t.emit('init', 7, 'Every distance starts as ∞: no path is known yet.', pic(), vars());
    t.emit('init', 8, 'No node is settled. A settled node’s distance is final.', pic(), vars());
    dist[source] = 0;
    t.emit('init', 9, `The source, ${String(source)}, is 0 away from itself.`, pic(), vars());
    for (let round = 0; round < n; round++) {
      current = null;
      edge = null;
      t.emit('round', 10, `Round ${String(round + 1)} of at most ${String(n)}: settle one more node.`, pic(), [['round', round], ...vars()]);
      let u = -1;
      t.emit('pick', 11, 'No candidate chosen yet for this round.', pic(), [['u', u]]);
      for (let x = 0; x < n; x++) {
        if (!done[x] && (dist[x] ?? Infinity) < Infinity && (u === -1 || (dist[x] ?? 0) < (dist[u] ?? 0))) u = x;
      }
      const waiting = dist.filter((d, i) => d !== Infinity && done[i] !== true).length;
      t.emit('scan', 12, waiting === 0 ? 'Scan every node for one that is reached but not settled: there are none.' : `Scan every node for the closest one that is reached but not settled: ${String(waiting)} candidate(s).`, pic(), [['u', u]]);
      if (u === -1) {
        t.emit('stuck', 15, 'No unsettled node has a finite distance: every node left is unreachable from the source. Stop.', pic(), vars());
        break;
      }
      current = u;
      t.emit('choose', 13, `Node ${String(u)} has the smallest distance among them, ${String(dist[u])}. Nothing can reach it more cheaply later: every other path would have to leave through a node that is already at least this far, and weights are never negative.`, pic(), [['u', u], ...vars()]);
      done[u] = true;
      t.emit('settle', 16, `Settle node ${String(u)} at distance ${String(dist[u])}.`, pic(), [['u', u], ...vars()]);
      for (const [v, w] of adj[u] ?? []) {
        edge = [u, v];
        const through = (dist[u] ?? 0) + w;
        t.emit('edge', 17, `Edge ${String(u)} → ${String(v)}, weight ${String(w)}.`, pic(), [['u', u], ['v', v], ['w', w]]);
        if (through < (dist[v] ?? Infinity)) {
          t.emit('better', 18, `Through ${String(u)}: ${String(dist[u])} + ${String(w)} = ${String(through)}, which beats ${showDist(dist[v] ?? Infinity)}.`, pic(), [['u', u], ['v', v]]);
          dist[v] = through;
          via[v] = u;
          t.emit('relax', 19, `dist[${String(v)}] = ${String(through)}.`, pic(), vars());
        } else {
          t.emit('no-gain', 18, `Through ${String(u)}: ${String(dist[u])} + ${String(w)} = ${String(through)}, no better than ${showDist(dist[v] ?? Infinity)}. Nothing changes.`, pic(), [['u', u], ['v', v]]);
        }
      }
    }
    current = null;
    edge = null;
    t.emit('done', 23, `Final distances from ${String(source)}: [${dist.map(showDist).join(', ')}]. ∞ means unreachable.`, pic(), vars());
    return dist;
  },
  oracle({ n, edges, source }) {
    // Bellman-Ford: relax every edge in both directions, n − 1 times. A different algorithm, same answer.
    const d: number[] = new Array<number>(n).fill(Infinity);
    d[source] = 0;
    for (let k = 0; k < n - 1; k++) {
      for (const [u, v, w] of edges) {
        if ((d[u] ?? Infinity) + w < (d[v] ?? Infinity)) d[v] = (d[u] ?? 0) + w;
        if ((d[v] ?? Infinity) + w < (d[u] ?? Infinity)) d[u] = (d[v] ?? 0) + w;
      }
    }
    return d;
  },
  format: (o) => `[${o.map(showDist).join(', ')}]`,
  listing,
  syntaxLines: [6, 14, 20, 21, 22, 24],
  notes: [
    { line: 1, what: 'Declares the function: node count, edge list and source.', why: 'Those three things define a single-source shortest-path question.', how: 'Each edge is `[u, v, w]`: an undirected edge of weight w.', choice: 'An edge list as input, because it is how graphs are usually written down; the code builds a faster structure from it next.', when: 'Any graph problem given as a list of connections.' },
    { line: 2, what: 'Creates an empty neighbour list per node.', why: 'Dijkstra repeatedly asks "what are this node’s neighbours?", and an adjacency list answers that in time proportional to the answer.', how: '`Array.from` with a function gives each node its own array.', choice: 'An adjacency list rather than an n×n matrix: O(V + E) memory instead of O(V²), and no scanning past non-edges. `new Array(n).fill([])` would share one array between all nodes — a classic bug.', when: 'Sparse graphs, which most real graphs are.' },
    { line: 3, what: 'Goes through every edge once.', why: 'Each edge must be added to the neighbour lists.', how: 'Destructures the triple into `u`, `v`, `w`.', choice: 'A single pass to build the structure, separate from the search, so the search code stays simple.', when: 'Building any graph representation.' },
    { line: 4, what: 'Adds the edge to u’s list.', why: 'From u you can reach v at cost w.', how: 'Stores the pair `[neighbour, weight]`.', choice: 'Storing the weight alongside the neighbour, so relaxing an edge needs no second lookup.', when: 'Weighted adjacency lists.' },
    { line: 5, what: 'Adds the edge to v’s list as well.', why: 'The graph is undirected: the edge can be used either way.', how: 'The mirror of line 4.', choice: 'For a directed graph, leave this line out — that is the only change.', when: 'Undirected graphs: roads, cables, friendships.' },
    { line: 7, what: 'Sets every distance to infinity.', why: 'Until a path is found, the best known distance is "no path".', how: '`Infinity` compares larger than any number, so any real path beats it.', choice: '`Infinity` rather than a large number like 1e9, which can be exceeded or overflow in other languages.', when: 'Initialising any minimisation.' },
    { line: 8, what: 'Marks every node as not settled.', why: 'A settled node’s distance is final and it is never chosen again.', how: 'One boolean per node.', choice: 'A boolean array rather than removing nodes from a set — simpler and O(1) per check.', when: 'Any "process each node once" search.' },
    { line: 9, what: 'The source is at distance 0.', why: 'It is where every path starts.', how: 'It will be the first node chosen.', choice: 'Seeding only the source; multi-source shortest paths seed several nodes with 0 here.', when: 'Starting a shortest-path search.' },
    { line: 10, what: 'Runs at most n rounds, settling one node per round.', why: 'There are n nodes, and each is settled once.', how: 'Ends early if the remaining nodes are unreachable.', choice: 'A round counter, because this version picks the next node by scanning. The heap version loops "while the priority queue is not empty" instead.', when: 'The O(V²) form of Dijkstra, best on small or dense graphs.' },
    { line: 11, what: 'Starts with no candidate chosen.', why: 'The scan below looks for the closest unsettled node.', how: '-1 means "none found yet".', choice: 'A sentinel index rather than a separate flag.', when: 'Finding the best of a set by scanning.' },
    { line: 12, what: 'Scans every node.', why: 'To find the unsettled node with the smallest known distance.', how: 'O(n) per round, O(n²) in total.', choice: 'A linear scan instead of a priority queue: O(V²) total, which is fine for small or dense graphs; a binary heap makes it O((V + E) log V), better for large sparse graphs.', when: 'Choose the scan for dense graphs or tiny inputs, the heap otherwise.' },
    { line: 13, what: 'Keeps the closest reached, unsettled node.', why: 'That node’s distance can no longer improve: any other route would pass through a node that is already at least as far, and weights are not negative.', how: 'Strict `<` keeps the smaller index on ties, so the order is deterministic.', choice: 'This greedy choice is the whole of Dijkstra’s correctness argument — and why negative weights break it.', when: 'Greedy selection by the current best estimate.' },
    { line: 15, what: 'Stops if no reachable node is left.', why: 'The remaining nodes have no path from the source; their distance stays infinite.', how: 'Leaves the round loop early.', choice: 'Stopping rather than "settling" an unreachable node at infinity, which would relax nothing anyway.', when: 'Disconnected graphs.' },
    { line: 16, what: 'Settles the chosen node.', why: 'Its distance is now final.', how: 'It will never be chosen or improved again.', choice: 'Marking when it is taken, not when it is first reached — reaching is not the same as being final.', when: 'Every Dijkstra implementation.' },
    { line: 17, what: 'Looks at each edge leaving the settled node.', why: 'Its neighbours may be reachable more cheaply through it.', how: 'Each edge is examined once from each side over the whole run.', choice: 'Only the settled node’s edges, so total edge work is O(E).', when: 'Expanding a node in any graph search.' },
    { line: 18, what: 'Tests whether going through u is shorter.', why: 'This is "relaxation": keep the better of the old estimate and the new route.', how: 'Compares the distance to u plus the edge weight with v’s current estimate.', choice: 'Strict `<` so equal routes do not cause extra updates.', when: 'Every shortest-path algorithm relaxes edges; they differ in the order.' },
    { line: 19, what: 'Records the shorter distance.', why: 'A better route to v has been found.', how: 'Overwrites the estimate. v is not settled yet; it may improve again from another node.', choice: 'Storing only the distance; store a parent array too when the path itself is wanted (the picture draws one).', when: 'Updating an estimate.' },
    { line: 23, what: 'Returns every node’s distance.', why: 'That is the answer: the shortest distance from the source to each node.', how: 'Unreachable nodes keep `Infinity`, printed as ∞.', choice: 'Returning `Infinity` rather than -1, so the value still means "a distance" and compares correctly.', when: 'The end of a single-source shortest-path search.' },
  ],
  complexity: { time: 'O(V² + E)', space: 'O(V + E)', reason: 'n rounds, each scanning n nodes to choose the next, plus one look at each edge from each side. The adjacency list holds every edge twice. With a binary heap instead of the scan it is O((V + E) log V).' },
  teaching: {
    statement: 'Given an undirected graph whose edges have non-negative weights, and a source node, find the length of the shortest path from the source to every node. A node that cannot be reached has distance infinity.',
    inputFormat: 'The number of nodes n, a source node, and a list of edges "from to weight".',
    outputFormat: 'One distance per node, ∞ for unreachable nodes.',
    intuition: 'Grow a region of nodes whose distance is final, always adding the closest node not yet in it. Because no edge is negative, nothing outside the region can offer a shorter way back to a node already closer.',
    bruteForce: 'Bellman-Ford: relax every edge n − 1 times. O(V·E), and it also works with negative weights — Odyssey uses it to check this run.',
    optimal: 'Dijkstra: repeatedly settle the closest unsettled node and relax its edges. O(V²) with a scan, O((V + E) log V) with a binary heap.',
    edgeCases: ['A node with no path from the source stays ∞.', 'Weight-0 edges are allowed.', 'Several edges between the same two nodes: the lighter one wins.', 'A one-node graph: the answer is [0].'],
    mistakes: ['Marking a node settled when it is first reached instead of when it is chosen.', 'Running it with negative weights, where the greedy choice is no longer safe.', 'Building the adjacency list with `fill([])`, which makes every node share one list.'],
    hints: ['Which node’s distance can you be sure of first?', 'Once you are sure of a node, what can it tell you about its neighbours?', 'Of the nodes you have reached but are not sure of, which one can you be sure of next — and why does that need non-negative weights?'],
    interview: 'State the invariant (settled distances are final), why non-negative weights make the greedy choice safe, and the heap version’s complexity. Mention Bellman-Ford for negative edges and BFS for unweighted graphs.',
  },
  examples: [
    { name: 'Five nodes', raw: { n: '5', source: '0', edges: '0 1 4\n0 2 1\n2 1 2\n1 3 1\n2 3 5\n3 4 3' }, why: 'The direct edge to 1 costs 4, but going through 2 costs 3; 3 is then reached through 1.' },
    { name: 'Unreachable node', raw: { n: '4', source: '0', edges: '0 1 2\n1 2 2' }, why: 'Node 3 has no edges, so the search stops early and it stays ∞.' },
    { name: 'Parallel edges', raw: { n: '3', source: '1', edges: '1 0 9\n1 0 2\n0 2 0' }, why: 'Two edges between 1 and 0; the lighter one wins. A weight-0 edge reaches 2 at the same distance.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 7);
    const m = randInt(rand, 0, Math.min(10, n * 2));
    const lines: string[] = [];
    for (let k = 0; k < m; k++) lines.push(`${String(randInt(rand, 0, n - 1))} ${String(randInt(rand, 0, n - 1))} ${String(randInt(rand, 0, 12))}`);
    return { n: String(n), source: String(randInt(rand, 0, n - 1)), edges: lines.join('\n') };
  },
};
