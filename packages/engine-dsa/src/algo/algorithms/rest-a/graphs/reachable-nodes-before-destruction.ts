import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface Edge {
  readonly u: number;
  readonly v: number;
  readonly w: number;
}

interface In {
  readonly n: number;
  readonly edges: Edge[];
  readonly destroy: number[];
}

const header = solveNote(
  'returns, for every node, 1 if you can walk to it from node 0 and arrive strictly before it is destroyed, and 0 otherwise',
  'n (nodes 0 to n - 1), edges (each {u, v, w}: a two-way road taking w time) and destroy (each node\'s destruction time)',
  'A plain function holds the arrival times; nothing here needs a class.',
  'Evacuation and rescue planning: which places can be reached before a deadline at each place runs out.',
);

const MAX_N = 6;
const MAX_EDGES = 8;
const MAX_W = 20;
const MAX_T = 40;

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The road map: reached nodes settled, arrival times as distances, the road being tried highlighted. */
function mapPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const dist = Array.isArray(v['dist']) ? (v['dist'] as unknown[]) : [];
  const shown = Array.from({ length: input.n }, (_, k) => {
    const d = dist[k];
    return typeof d === 'number' && Number.isFinite(d) ? d : null;
  });
  const pq = Array.isArray(v['pq']) ? (v['pq'] as unknown[]) : [];
  const x = num(v['x']);
  const y = num(v['y']);
  const a = num(v['u']);
  const b = num(v['v']);
  const edge: readonly [number, number] | null = x !== null && y !== null ? [x, y] : a !== null && b !== null ? [a, b] : null;
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map((e) => ({ u: e.u, v: e.v, w: e.w })),
    directed: false,
    current: x ?? a,
    settled: shown.flatMap((d, k) => (d === null ? [] : [k])),
    frontier: pq.length > 0 ? pq.map((p) => (Array.isArray(p) ? `node ${S(p[1])} at ${S(p[0])}` : S(p))) : [`destroyed at: ${input.destroy.join(', ')}`],
    frontierLabel: pq.length > 0 ? 'waiting (arrival time, node)' : 'destruction times by node',
    dist: shown,
    edge,
    treeEdges: [],
  };
}

export const reachableNodesBeforeDestruction = problem<In, number[]>({
  id: 'reachable-nodes-before-destruction',
  title: 'Reachable Nodes Before Destruction',
  source: restCredit(1057, 'Reachable Nodes Before Destruction', [tufPage('reachable-nodes-before-destruction', 'Reachable Nodes Before Destruction')]),
  family: 'graph',
  catalogueIds: ['t1057'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 1 to ${String(MAX_N)}. Nodes are numbered 0 to n - 1; you start at 0.` },
    { name: 'edges', label: 'Roads', hint: `One per line: "node node time", time 1 to ${String(MAX_W)}. Roads go both ways. 0 to ${String(MAX_EDGES)} roads.` },
    { name: 'destroy', label: 'Destruction times', hint: `n whole numbers from 1 to ${String(MAX_T)}, one per node in order.` },
  ],
  limits: `1–${String(MAX_N)} nodes, 0–${String(MAX_EDGES)} roads with times 1–${String(MAX_W)}, destruction times 1–${String(MAX_T)}. (The original allows 50,000 nodes, 100,000 roads and times up to 100,000; six nodes keep every relaxation visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const edges = edgeList(raw['edges'], 'edges', n.input, { weighted: true, maxEdges: MAX_EDGES, maxW: MAX_W });
    if (!edges.ok) return edges;
    const light = edges.input.findIndex((e) => e.w < 1);
    if (light >= 0) return err('edges', `Line ${String(light + 1)}: a road takes at least 1 unit of time.`);
    const destroy = intList(raw['destroy'], 'destroy', { min: 1, max: MAX_N, lo: 1, hi: MAX_T });
    if (!destroy.ok) return destroy;
    if (destroy.input.length !== n.input) return err('destroy', `Enter exactly ${String(n.input)} time(s), one per node; ${String(destroy.input.length)} given.`);
    return { ok: true, input: { n: n.input, edges: edges.input, destroy: destroy.input } };
  },
  oracle({ n, edges, destroy }) {
    const saved = Array.from({ length: n }, (_, k) => (k === 0 ? 1 : 0));
    const onPath = new Set<number>([0]);
    const walk = (at: number, time: number): void => {
      for (const e of edges) {
        const next = e.u === at ? e.v : e.v === at ? e.u : -1;
        if (next < 0 || onPath.has(next) || time + e.w >= (destroy[next] ?? 0)) continue;
        saved[next] = 1;
        onPath.add(next);
        walk(next, time + e.w);
        onPath.delete(next);
      }
    };
    walk(0, 0);
    return saved;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: (v, input) => mapPic(v, input),
  brute: {
    name: 'Relax every road n - 1 times (Bellman-Ford with deadlines)',
    idea: 'Keep the earliest known arrival time at every node. Go over all roads, in both directions, n - 1 times; a road improves the far end when it gets there earlier and still before that node is destroyed. A shortest valid route uses at most n - 1 roads, so n - 1 rounds are enough.',
    watch: ['pass', 'u', 'v', 'w', 'dist'],
    listing: `function solve({ n, edges, destroy }) {
  const dist = Array(n).fill(Infinity);
  dist[0] = 0;
  for (let pass = 1; pass < n; pass++) {
    for (const { u, v, w } of edges) {
      if (dist[u] + w < dist[v] && dist[u] + w < destroy[v]) {
        dist[v] = dist[u] + w;
      }
      if (dist[v] + w < dist[u] && dist[v] + w < destroy[u]) {
        dist[u] = dist[v] + w;
      }
    }
  }
  return dist.map((d) => (d < Infinity ? 1 : 0));
}`,
    notes: [
      header,
      N(2, 'Marks every node as not reached: arrival time Infinity.', 'Any real arrival time is smaller, so the first valid route always replaces it.', 'Array(n).fill makes n copies of Infinity.', 'Using -1 for "not reached" would need an extra test in every comparison.', 'Starting a shortest-path table.'),
      N(3, 'Sets the arrival time at node 0 to 0.', 'You start at node 0 at time 0, and it is always counted as saved.', 'A single write into the table.', 'Checking node 0\'s own deadline is unnecessary: every deadline is at least 1.', 'Seeding the source of a shortest-path search.'),
      N(4, 'Runs n - 1 rounds over all roads.', 'Each round extends every best route by at least one more road; no useful route has more than n - 1 roads.', 'pass counts from 1 up to n - 1.', 'Stopping early when a round changes nothing is a common speed-up.', 'The outer loop of Bellman-Ford.'),
      N(5, 'Takes each road u–v with travel time w.', 'Every road may shorten the route to one of its ends.', 'for…of with destructuring reads the three fields of each road.', 'Building an adjacency list first only matters for the faster version.', 'Scanning an edge list.'),
      N(6, 'Checks whether going u → v arrives earlier than known and before v is destroyed.', 'Only an arrival strictly before the destruction time saves v and lets it be used as a stepping stone.', 'Infinity + w stays Infinity, so an unreached u never improves anything.', 'Allowing arrival equal to the deadline would save nodes the problem says are lost.', 'Relaxing an edge under a deadline.'),
      N(7, 'Records the earlier arrival time at v.', 'Later roads out of v start from this better time.', 'A plain assignment into the table.', 'Also remembering u as v\'s parent would let the route be printed.', 'Updating a shortest-path estimate.'),
      N(9, 'Checks the same road the other way, v → u.', 'Roads are two-way, so either end may be the one already reached.', 'The same test as above with u and v swapped.', 'Storing every road twice in a directed list would remove this second test.', 'Relaxing an undirected edge in both directions.'),
      N(10, 'Records the earlier arrival time at u.', 'Routes leaving u can now start earlier.', 'A plain assignment into the table.', 'Merging both tests into a helper function would hide the steps.', 'Updating a shortest-path estimate.'),
      N(14, 'Turns arrival times into 1 (saved) or 0 (lost).', 'A node is saved exactly when some valid route reached it, which is when its time is finite.', 'map tests each time against Infinity.', 'Returning the times themselves answers a different question.', 'Converting distances into a yes/no answer per node.'),
    ],
    complexity: { time: 'O(n × E)', space: 'O(n)', reason: 'n - 1 rounds each look at all E roads twice; only the arrival-time table is stored.' },
  },
  optimal: {
    name: 'Dijkstra that only enters nodes still standing',
    idea: 'Run Dijkstra from node 0 with the travel times as weights, but refuse to record an arrival at a node unless it is strictly before that node\'s destruction time. A node refused this way is never used as a stepping stone, which is exactly the rule; arriving earlier is never worse, so the usual greedy argument still holds.',
    watch: ['u', 'v', 'w', 'adj', 'pq', 'd', 'x', 'y', 't', 'dist'],
    listing: `function solve({ n, edges, destroy }) {
  const adj = Array.from({ length: n }, () => []);
  for (const { u, v, w } of edges) {
    adj[u].push([v, w]);
    adj[v].push([u, w]);
  }
  const dist = Array(n).fill(Infinity);
  dist[0] = 0;
  const pq = [[0, 0]];
  while (pq.length > 0) {
    pq.sort((p, q) => p[0] - q[0]);
    const [d, x] = pq.shift();
    if (d > dist[x]) continue;
    for (const [y, w] of adj[x]) {
      const t = d + w;
      if (t < dist[y] && t < destroy[y]) {
        dist[y] = t;
        pq.push([t, y]);
      }
    }
  }
  return dist.map((a) => (a < Infinity ? 1 : 0));
}`,
    notes: [
      header,
      N(2, 'Creates an empty neighbour list for every node.', 'Dijkstra looks at the roads out of one node at a time, so they must be grouped by node.', 'Array.from with a function makes n separate empty arrays.', 'Array(n).fill([]) would share one array between all nodes, a classic bug.', 'Building an adjacency list.'),
      N(3, 'Takes each road u–v with travel time w.', 'Every road has to be filed under both of its ends.', 'for…of with destructuring reads the three fields.', 'Keeping only the edge list would mean scanning all roads at every node.', 'Converting an edge list into adjacency lists.'),
      N(4, 'Files the road under u, pointing to v.', 'From u you can travel to v in w time.', 'push adds the pair [v, w] to u\'s list.', 'Storing objects {to, w} reads well too, but pairs are shorter.', 'Adding a directed half of an undirected edge.'),
      N(5, 'Files the road under v, pointing to u.', 'Roads are two-way, so v reaches u as well.', 'push adds the pair [u, w] to v\'s list.', 'Skipping this line would turn the map into one-way roads.', 'Adding the other half of an undirected edge.'),
      N(7, 'Marks every node as not reached: arrival time Infinity.', 'A finite time will mean the node was reached before its destruction.', 'Array(n).fill makes n copies of Infinity.', 'A separate visited array would duplicate this information.', 'Starting a shortest-path table.'),
      N(8, 'Sets the arrival time at node 0 to 0.', 'You start there at time 0; it always counts as saved.', 'A single write into the table.', 'Deadlines are at least 1, so node 0 never needs its own check.', 'Seeding the source of Dijkstra.'),
      N(9, 'Puts node 0, at time 0, in the waiting list pq.', 'The search grows outward from the earliest known arrivals.', 'Each entry is a pair [arrival time, node].', 'A real binary heap gives O(log size) per operation; sorting this tiny list keeps the listing short.', 'Seeding a priority queue.'),
      N(10, 'Keeps going while some arrival is waiting to be processed.', 'An empty list means no further node can be reached in time.', 'The length is checked at the top of every pass.', 'Stopping when every node is settled is a small extra speed-up.', 'The main loop of Dijkstra.'),
      N(11, 'Orders the waiting list by arrival time, earliest first.', 'Dijkstra must always expand the earliest arrival next.', 'sort with p[0] - q[0] compares arrival times numerically.', 'A binary heap does this in O(log size) instead of re-sorting.', 'Choosing the minimum of a priority queue.'),
      N(12, 'Takes the earliest entry: arrival time d at node x.', 'No later discovery can reach x earlier, because every road takes positive time.', 'shift removes the first pair; destructuring names its two parts.', 'Scanning for the minimum without sorting also works in O(size).', 'Extracting the minimum from a priority queue.'),
      N(13, 'Skips the entry if x was already reached earlier than d.', 'An older, slower entry for x is left over after a better one was pushed.', 'dist[x] holds the best time; a larger d is stale.', 'Removing stale entries from the list when improving would cost a search each time.', 'Lazy deletion in Dijkstra.'),
      N(14, 'Looks at each road from x to a neighbour y taking w time.', 'Each neighbour may be reached earlier through x.', 'for…of over x\'s list of [neighbour, time] pairs.', 'Scanning the whole edge list here would cost O(E) per node.', 'Expanding a node in a graph search.'),
      N(15, 'Works out the arrival time t at y via x.', 'It is compared with y\'s best time and with y\'s destruction time.', 'd + w, the time at x plus the road\'s time.', 'Repeating the sum in the condition would compute it twice.', 'Scoring a candidate route.'),
      N(16, 'Checks that t beats y\'s best time and is strictly before y is destroyed.', 'Arriving at or after the deadline does not save y, and y must not become a stepping stone.', 'Both tests must hold; && stops at the first false one.', 'Recording late arrivals and filtering at the end would let destroyed nodes carry routes onward.', 'Relaxing an edge under a deadline.'),
      N(17, 'Records the earlier arrival time at y.', 'y is saved and routes from y can start at this time.', 'A plain assignment into the table.', 'Also storing x as y\'s parent would let the route be printed.', 'Updating a shortest-path estimate.'),
      N(18, 'Adds y, at time t, to the waiting list.', 'y\'s own roads must be explored from this new time.', 'push appends the pair [t, y].', 'Updating an existing entry for y in place needs an indexed heap.', 'Pushing onto a priority queue.'),
      N(22, 'Turns arrival times into 1 (saved) or 0 (lost).', 'A finite time means some route reached the node before it was destroyed.', 'map tests each time against Infinity.', 'Returning the times themselves answers a different question.', 'Converting distances into a yes/no answer per node.'),
    ],
    complexity: { time: 'O(E log E)', space: 'O(n + E)', reason: 'With a binary heap each of the at most 2E pushes and pops costs O(log E). (This listing re-sorts its tiny waiting list instead, for readability; a heap restores the bound.) The adjacency lists and the waiting list hold O(n + E) entries.' },
  },
  teaching: {
    statement: 'A map has n places joined by two-way roads, each taking some time to travel. Every place i is destroyed at time destroy[i]. You start at place 0 at time 0, and it is always safe. You can save a place if you can reach it strictly before it is destroyed, passing only through places that were still standing when you went through them. Return a list with 1 for each place you can save and 0 for each place you cannot.',
    inputFormat: 'n: the number of places. edges: one road per line, "place place time". destroy: n destruction times, one per place.',
    outputFormat: 'A list of n values, 1 for saved and 0 for not saved, in place order.',
    intuition: 'Arriving earlier is never worse: it beats more deadlines and leaves more time for the next road. So the earliest arrival time at each place decides everything, and earliest arrival times are a shortest-path problem. The only twist is that a place reached too late must not be used to go further.',
    bruteForce: 'Bellman-Ford: relax every road in both directions n - 1 times, accepting an arrival only when it is before the far end\'s deadline. O(n × E).',
    optimal: 'Dijkstra from place 0, recording an arrival only if it is strictly before that place\'s deadline. O(E log E) with a binary heap.',
    edgeCases: [
      'n = 1 → only the starting place, which is always saved: [1].',
      'No roads at all → every place other than 0 is lost.',
      'Arriving exactly at the destruction time does not save a place.',
      'A place reached too late cannot be used as a stepping stone, even if the place beyond it has a later deadline.',
      'A disconnected map → places with no route are 0.',
    ],
    mistakes: [
      'Using <= instead of < against the destruction time.',
      'Running plain Dijkstra and checking deadlines only at the end, which lets routes pass through destroyed places.',
      'Treating the roads as one-way and adding each to one end only.',
      'Not skipping stale queue entries, which re-expands a place from an out-of-date time.',
    ],
    hints: [
      'Is it ever worse to reach a place earlier?',
      'If earliest arrival times are what matter, which classic algorithm computes them?',
      'Where in that algorithm would you refuse a place that is already destroyed?',
    ],
    interview: 'State that earlier arrival is never worse, which makes the deadline a filter on Dijkstra\'s relaxation rather than a new problem. Confirm strict versus non-strict comparison and that roads are two-way; mention the n - 1-round Bellman-Ford as the simpler, slower baseline.',
  },
  examples: [
    {
      name: 'A slow road and a faster detour',
      raw: { n: '4', edges: '0 1 9\n0 2 2\n2 1 3\n3 1 4', destroy: '5, 10, 4, 20' },
      why: 'Node 1 is first reached at time 9, then earlier at 5 through node 2; node 3 is reached at 9 from node 1, before its deadline of 20.',
    },
    {
      name: 'A destroyed stepping stone',
      raw: { n: '3', edges: '1 0 4\n1 2 1', destroy: '9, 4, 30' },
      why: 'Arriving at node 1 at time 4 equals its deadline, so it is lost, and node 2 beyond it cannot be reached even though its deadline is far away.',
    },
    {
      name: 'A single place',
      raw: { n: '1', edges: '', destroy: '1' },
      why: 'The smallest case: only the starting place, which is always saved.',
    },
    {
      name: 'A cut-off place',
      raw: { n: '3', edges: '0 1 2', destroy: '5, 3, 7' },
      why: 'Node 1 is saved at time 2; node 2 has no road at all, so it is 0.',
    },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const lines: string[] = [];
    const m = n === 1 ? randInt(rand, 0, 1) : randInt(rand, 0, MAX_EDGES);
    for (let k = 0; k < m; k++) lines.push(`${S(randInt(rand, 0, n - 1))} ${S(randInt(rand, 0, n - 1))} ${S(randInt(rand, 1, rand() < 0.5 ? 6 : MAX_W))}`);
    const destroy = Array.from({ length: n }, () => randInt(rand, 1, rand() < 0.3 ? 8 : MAX_T));
    return { n: S(n), edges: lines.join('\n'), destroy: destroy.join(', ') };
  },
});
