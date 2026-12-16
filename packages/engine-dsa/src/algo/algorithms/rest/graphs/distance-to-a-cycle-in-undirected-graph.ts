import type { Parsed, Viz } from '../../../types.js';
import { type Edge, edgePairs, edgeText, graphViz, trueAt } from '../../graph/kit.js';
import { N, S, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
  readonly edges: Edge[];
}

const MAX_N = 8;

const header = solveNote(
  'returns, for every node, how many edges it is away from the one cycle of the graph',
  'n and edges (the [u, v] pairs of an undirected graph with exactly one cycle)',
  'A plain function is enough; the adjacency lists are built inside it.',
  'Ring-shaped networks with branches: how far each branch office is from the ring, each station from a circle line.',
);

const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);
const nums = (v: unknown): Array<number | null> => (Array.isArray(v) ? v.map((x) => (typeof x === 'number' && x >= 0 ? x : null)) : []);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const dist = nums(v['dist']);
  const onCycle = Array.isArray(v['onCycle']) ? (v['onCycle'] as unknown[]).map((x) => x === true) : null;
  const deg = Array.isArray(v['deg']) ? (v['deg'] as unknown[]).map((x) => (typeof x === 'number' ? x : 0)) : null;
  const u = at(v['u']);
  const x = at(v['x']);
  const cur = x ?? u;
  const head = at(v['head']) ?? 0;
  const list = (k: string): unknown[] | null => (Array.isArray(v[k]) && (v[k] as unknown[]).length > 0 ? (v[k] as unknown[]) : null);
  const line = list('wave') ?? list('queue');
  const waiting = line !== null ? line.slice(head) : Array.isArray(v['stack']) ? (v['stack'] as unknown[]) : [];
  const settled = onCycle !== null ? trueAt(onCycle) : deg !== null && dist.length !== input.n ? deg.flatMap((d, k) => (d >= 2 ? [k] : [])) : dist.flatMap((d, k) => (d === 0 ? [k] : []));
  return graphViz(input.n, input.edges, {
    current: cur !== null && cur < input.n ? cur : null,
    settled,
    dist: dist.length === input.n ? dist : deg !== null ? deg : undefined,
    frontier: waiting.filter((q): q is number => typeof q === 'number'),
    frontierLabel: 'Waiting',
  });
}

export const distanceToACycleInUndirectedGraph = problem<In, number[]>({
  id: 'distance-to-a-cycle-in-undirected-graph',
  title: 'Distance to a Cycle in Undirected Graph',
  source: restCredit(552, 'Distance to a Cycle in Undirected Graph', [
    tufPage('distance-to-a-cycle-in-undirected-graph', 'Distance to a Cycle in Undirected Graph'),
    doocs(2204, 'Distance to a Cycle in Undirected Graph'),
    page('Code360: "Distance to a Cycle in Undirected Graph" (similar problem)', 'https://www.naukri.com/code360/problems/distance-to-a-cycle-in-undirected-graph_6820962', 'related'),
    leetcode('distance-to-a-cycle-in-undirected-graph', 2204, 'Distance to a Cycle in Undirected Graph'),
  ]),
  family: 'graph',
  catalogueIds: ['t0552'],
  fields: [
    { name: 'n', label: 'Number of nodes', hint: `Nodes are numbered 0 to n − 1. 3 to ${S(MAX_N)}.` },
    { name: 'edges', label: 'Edges', hint: 'Exactly n undirected edges like 0-1, 1-2, commas or new lines between them. The graph must be connected, so it has exactly one cycle.', multiline: true },
  ],
  limits: `3–${S(MAX_N)} nodes and exactly n undirected edges, connected, no self-loops or repeated edges (so there is exactly one cycle). (The original allows 10⁵ nodes; this size keeps every step visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 3, MAX_N);
    if (!n.ok) return n;
    const edges = edgePairs(raw['edges'], 'edges', n.input, { maxEdges: MAX_N, directed: false });
    if (!edges.ok) return edges;
    if (edges.input.length !== n.input) return err('edges', `Give exactly ${S(n.input)} edges (one per node) so the graph has one cycle; ${S(edges.input.length)} were given.`);
    const reach = new Set([0]);
    const todo = [0];
    while (todo.length > 0) {
      const a = todo.pop() ?? 0;
      for (const [p, q] of edges.input) {
        const other = p === a ? q : q === a ? p : -1;
        if (other >= 0 && !reach.has(other)) {
          reach.add(other);
          todo.push(other);
        }
      }
    }
    if (reach.size !== n.input) return err('edges', 'The graph must be connected: every node has to be reachable from node 0.');
    return { ok: true, input: { n: n.input, edges: edges.input } };
  },
  oracle({ n, edges }) {
    const nb = (a: number): number[] => edges.flatMap(([p, q]) => (p === a ? [q] : q === a ? [p] : []));
    const linkedWithout = (from: number, to: number, banned: number): boolean => {
      const got = new Set([from, banned]);
      const todo = [from];
      while (todo.length > 0) {
        const a = todo.pop() ?? 0;
        if (a === to) return true;
        for (const b of nb(a)) if (!got.has(b)) { got.add(b); todo.push(b); }
      }
      return false;
    };
    const ring = Array.from({ length: n }, (_, a) => {
      const ns = nb(a);
      return ns.some((y, i) => ns.some((z, j) => j > i && linkedWithout(y, z, a)));
    });
    return Array.from({ length: n }, (_, s) => {
      const level = new Map([[s, 0]]);
      const order = [s];
      for (let k = 0; k < order.length; k++) {
        const a = order[k] ?? 0;
        for (const b of nb(a)) if (!level.has(b)) { level.set(b, (level.get(a) ?? 0) + 1); order.push(b); }
      }
      return Math.min(...order.filter((a) => ring[a] === true).map((a) => level.get(a) ?? Infinity));
    });
  },
  format: (o) => o.join(', '),
  pic,
  brute: {
    name: 'Test every edge for the cycle, then search from every node',
    idea: 'An edge u–v lies on the cycle exactly when u can still reach v after the edge is removed; its two ends are then cycle nodes. With the cycle nodes known, run a breadth-first search from each node and stop at the first cycle node it meets.',
    watch: ['adj', 'u', 'v', 'onCycle', 'seen', 'stack', 'x', 'y', 'dist', 'level', 'queue', 'head', 's'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  const onCycle = new Array(n).fill(false);
  const dist = [];
  let u = 0;
  let v = 0;
  let seen = [];
  let stack = [];
  let x = 0;
  let y = 0;
  let level = [];
  let queue = [];
  let head = 0;
  let s = 0;
  for ([u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  for ([u, v] of edges) {
    seen = new Array(n).fill(false);
    seen[u] = true;
    stack = [u];
    while (stack.length > 0) {
      x = stack.pop();
      for (y of adj[x]) {
        if (!seen[y] && !(x === u && y === v)) {
          seen[y] = true;
          stack.push(y);
        }
      }
    }
    if (seen[v]) {
      onCycle[u] = true;
      onCycle[v] = true;
    }
  }
  for (s = 0; s < n; s++) {
    level = new Array(n).fill(-1);
    level[s] = 0;
    queue = [s];
    head = 0;
    while (!onCycle[queue[head]]) {
      x = queue[head];
      head++;
      for (y of adj[x]) {
        if (level[y] === -1) {
          level[y] = level[x] + 1;
          queue.push(y);
        }
      }
    }
    dist.push(level[queue[head]]);
  }
  return dist;
}`,
    notes: [
      header,
      N(2, 'Creates an empty neighbour list for every node.', 'Both searches walk from a node to its neighbours.', 'Array.from with a function gives n separate arrays.', 'fill([]) would share one array between all nodes.', 'Building adjacency lists from an edge list.'),
      N(5, 'Declares u, one end of an edge.', 'Declared before the loops so the trace can show it.', 'Starts at 0 until the first edge.', 'Destructuring with const in the loop header would hide it.', 'Keeping loop values visible for tracing.'),
      N(6, 'Declares v, the other end of an edge.', 'Together with u it names the edge.', 'Starts at 0 until the first edge.', 'The same reason as u applies.', 'Keeping loop values visible for tracing.'),
      N(15, 'Walks the edges in the order they were typed.', 'Every edge goes into both endpoints\' lists.', 'Array destructuring into u and v.', 'An index loop over edges works the same.', 'Loading an undirected edge list.'),
      N(16, 'Records v as a neighbour of u.', 'From u you can step to v.', 'push appends, so neighbours stay in edge order.', 'An adjacency matrix costs n² memory.', 'Building adjacency lists.'),
      N(17, 'Records u as a neighbour of v.', 'Edges are two-way.', 'The mirror of the line above.', 'A directed graph would leave this out.', 'Building adjacency lists.'),
      N(3, 'Creates onCycle, one false flag per node.', 'The edge tests below will mark the cycle\'s nodes.', 'new Array(n).fill(false).', 'A Set of cycle nodes would also work.', 'Recording a property per node.'),
      N(7, 'Declares seen, the visited flags of one reachability test.', 'Each test needs a fresh table.', 'Starts as an empty array.', 'Reusing one table with a test number avoids rebuilding it.', 'Keeping loop values visible for tracing.'),
      N(8, 'Declares stack, the nodes waiting in a test.', 'Each test is a depth-first search.', 'Starts as an empty array.', 'A queue (breadth-first) answers the same yes/no question.', 'The stack of an iterative depth-first search.'),
      N(9, 'Declares x, the node being expanded.', 'Its neighbours are tried next.', 'Starts at 0 until the first pop.', 'for (const …) inside would hide it from the trace.', 'Keeping loop values visible for tracing.'),
      N(10, 'Declares y, the neighbour being tried.', 'It may be pushed next.', 'Starts at 0 until the first neighbour.', 'The same reason as x applies.', 'Keeping loop values visible for tracing.'),
      N(19, 'Takes each edge u–v in turn to test it.', 'An edge is on the cycle exactly when u still reaches v without it.', 'Array destructuring into u and v again.', 'Testing nodes instead of edges needs a different rule.', 'Testing each edge by removing it.'),
      N(20, 'Makes a fresh seen table.', 'This test must not be blocked by the previous one.', 'new Array(n).fill(false).', 'A stamp per test avoids the copying.', 'Starting a new reachability test.'),
      N(21, 'Marks u as seen.', 'The search starts at u.', 'Sets seen[u] to true.', 'Marking on pop can push a node twice.', 'Starting a depth-first search.'),
      N(22, 'Puts u on the stack.', 'The search grows from u.', 'A one-entry array [u].', 'A recursive call would use the call stack.', 'Seeding a depth-first search.'),
      N(23, 'Keeps going while nodes are waiting.', 'An empty stack means every node u can reach is found.', 'stack.length > 0 means work remains.', 'Stopping as soon as v is seen would save work.', 'The main loop of an iterative depth-first search.'),
      N(24, 'Takes the most recently added node.', 'Depth-first order; any order finds the same nodes.', 'stack.pop() returns the last entry.', 'shift() would make it breadth-first.', 'Popping in depth-first search.'),
      N(25, 'Tries each neighbour of x.', 'Each one may be reachable without the removed edge.', 'for…of fills y with each neighbour.', 'Indexing the list with a counter works the same.', 'Expanding a node.'),
      N(26, 'Checks y is unseen and the step is not the removed edge u → v.', 'The test must pretend the edge u–v is gone.', 'Skipping only the direct step from u to v is enough, since the search starts at u.', 'Building a copy of the graph without the edge costs more.', 'Searching a graph with one edge removed.'),
      N(27, 'Marks y as seen.', 'It must be pushed only once.', 'Sets seen[y] to true.', 'Marking on pop can push a node twice.', 'Marking on push.'),
      N(28, 'Pushes y onto the stack.', 'Its own neighbours are tried later.', 'push appends y to the stack.', 'A recursive call would do the same.', 'Growing a depth-first search.'),
      N(32, 'Checks whether v was reached without the edge.', 'Then another route joins u and v, so the edge closes a loop.', 'Reads seen[v], set if the search got there.', 'Counting connected parts before and after removal says the same.', 'Detecting an edge that lies on a cycle.'),
      N(33, 'Marks u as a cycle node.', 'It is an end of a cycle edge.', 'Sets onCycle[u] to true.', 'Collecting the edge itself would also work.', 'Recording the cycle.'),
      N(34, 'Marks v as a cycle node.', 'It is the other end of the cycle edge.', 'Sets onCycle[v] to true.', 'The same choice as for u applies.', 'Recording the cycle.'),
      N(4, 'Creates dist, the answer list.', 'Each node\'s distance is pushed in node order.', 'An empty array; push adds in node order.', 'new Array(n) with index writes works too.', 'Collecting one result per node.'),
      N(11, 'Declares level, the distances of one search.', 'Each node runs its own search.', 'Starts as an empty array.', 'A Map from node to distance also works.', 'Keeping loop values visible for tracing.'),
      N(12, 'Declares queue, the nodes waiting in a search.', 'Breadth-first search finds the nearest cycle node first.', 'Starts as an empty array.', 'Depth-first search would not give shortest distances.', 'The queue of breadth-first search.'),
      N(13, 'Declares head, the index of the next node to expand.', 'Reading by index avoids the slow shift().', 'Starts at 0, the front of the queue.', 'queue.shift() reads better but costs O(n).', 'An array used as a queue.'),
      N(14, 'Declares s, the node whose distance is being found.', 'Declared before the loop so the trace can show it.', 'Starts at 0; the loop sets it.', 'let inside the for header would hide it.', 'Keeping loop variables visible for tracing.'),
      N(37, 'Runs one search from every node.', 'Each node needs its own distance to the cycle.', 's runs from 0 to n − 1.', 'One search started from all cycle nodes together does it all at once (the fast method).', 'Trying every starting point.'),
      N(38, 'Marks every node as not reached in this search.', 'A fresh search must not see old distances.', 'new Array(n).fill(-1).', 'A stamp per search avoids the copying.', 'Starting a new breadth-first search.'),
      N(39, 'Sets s\'s own distance to 0.', 'The search starts at s.', 'level[s] = 0 stores the distance.', 'Leaving it -1 would let s be queued again.', 'Seeding a breadth-first search.'),
      N(40, 'Puts s in the queue.', 'It is the first node to look at.', 'A one-entry array [s].', 'A separate first check would also work.', 'Seeding a breadth-first search.'),
      N(41, 'Resets head to the front.', 'The new queue starts at index 0.', 'A plain assignment.', 'Forgetting it would read past the new queue.', 'Starting a queue.'),
      N(42, 'Keeps going until the node at the front is on the cycle.', 'Breadth-first order means the first cycle node at the front is the nearest one.', 'Reads onCycle for queue[head]; the cycle is always reachable, so the queue never runs out first.', 'Checking when pushing would stop one level sooner but needs a second exit.', 'Stopping a search at the first target.'),
      N(43, 'Takes the node at the front.', 'It is not on the cycle, so its neighbours are explored.', 'queue[head] reads it without removing it.', 'shift() removes it but costs more.', 'Dequeuing in breadth-first search.'),
      N(44, 'Moves head past that node.', 'The next read must take the following node.', 'head++ moves the read position by one.', 'shift() would do this implicitly.', 'Advancing an index-based queue.'),
      N(45, 'Tries each neighbour of x.', 'Unreached neighbours are one step further away.', 'for…of fills y with each neighbour.', 'Indexing the list with a counter works the same.', 'Expanding a node.'),
      N(46, 'Checks whether y has not been reached.', 'Each node gets the first (smallest) distance only.', 'level[y] === -1 means unreached.', 'A separate seen table would also work.', 'Avoiding revisits in breadth-first search.'),
      N(47, 'Gives y a distance one more than x.', 'y is reached by one more edge.', 'level[x] + 1, one edge further.', 'Storing the distance in the queue entry also works.', 'Assigning levels in breadth-first search.'),
      N(48, 'Queues y for later.', 'Its neighbours are explored later.', 'push appends y at the back.', 'Pushing to the front would break the distance order.', 'Growing a breadth-first search.'),
      N(52, 'Records s\'s distance: the level of the cycle node at the front.', 'It is the nearest cycle node to s.', 'level[queue[head]] is that node\'s distance from s.', 'Returning early per node needs no change here.', 'Collecting one result per node.'),
      N(54, 'Returns the distances, node 0 first.', 'Every node has its distance to the cycle.', 'dist holds n numbers.', 'Returning the cycle too would answer a bigger question.', 'The end of a per-node method.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n edges runs a reachability search over the whole graph, and each of the n nodes runs its own breadth-first search, so both halves cost O(n · n). Every search keeps O(n) memory.' },
  },
  optimal: {
    name: 'Peel the leaves, then spread outward from the cycle',
    idea: 'A node with one neighbour cannot be on the cycle, so remove it; that may turn its neighbour into a leaf, which is removed next. When no leaves are left, exactly the cycle remains. Then a breadth-first search started from all cycle nodes at once gives every node its distance.',
    watch: ['adj', 'u', 'v', 'deg', 'queue', 'head', 'dist', 'wave'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  let u = 0;
  let v = 0;
  const queue = [];
  const wave = [];
  let head = 0;
  let dist = [];
  for ([u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const deg = adj.map((list) => list.length);
  for (u = 0; u < n; u++) {
    if (deg[u] === 1) {
      queue.push(u);
    }
  }
  while (head < queue.length) {
    u = queue[head];
    head++;
    for (v of adj[u]) {
      deg[v]--;
      if (deg[v] === 1) {
        queue.push(v);
      }
    }
  }
  dist = deg.map((d) => (d >= 2 ? 0 : -1));
  for (u = 0; u < n; u++) {
    if (dist[u] === 0) {
      wave.push(u);
    }
  }
  head = 0;
  while (head < wave.length) {
    u = wave[head];
    head++;
    for (v of adj[u]) {
      if (dist[v] === -1) {
        dist[v] = dist[u] + 1;
        wave.push(v);
      }
    }
  }
  return dist;
}`,
    notes: [
      header,
      N(2, 'Creates an empty neighbour list for every node.', 'Both phases walk from a node to its neighbours.', 'Array.from with a function gives n separate arrays.', 'fill([]) would share one array between all nodes.', 'Building adjacency lists from an edge list.'),
      N(3, 'Declares u, one end of an edge and later the node being processed.', 'Declared before the loops so the trace can show it.', 'Starts at 0 until the first edge.', 'Separate names per loop would be clearer but add watched values.', 'Keeping loop values visible for tracing.'),
      N(4, 'Declares v, the other end of an edge and later a neighbour.', 'Together with u it names an edge.', 'Starts at 0 until the first edge.', 'The same reason as u applies.', 'Keeping loop values visible for tracing.'),
      N(8, 'Declares dist, the distance of every node to the cycle.', 'Declared at the top so the trace can show it from the first step.', 'Starts as an empty array; it is filled once the cycle is known.', 'A const declared later would be unreadable to the trace until then.', 'Keeping values visible for tracing.'),
      N(9, 'Walks the edges in the order they were typed.', 'Every edge goes into both endpoints\' lists.', 'Array destructuring into u and v.', 'An index loop over edges works the same.', 'Loading an undirected edge list.'),
      N(10, 'Records v as a neighbour of u.', 'From u you can step to v.', 'push appends, so neighbours stay in edge order.', 'An adjacency matrix costs n² memory.', 'Building adjacency lists.'),
      N(11, 'Records u as a neighbour of v.', 'Edges are two-way.', 'The mirror of the line above.', 'A directed graph would leave this out.', 'Building adjacency lists.'),
      N(13, 'Copies every node\'s degree into deg.', 'Peeling lowers degrees; a node whose degree drops to 1 becomes a leaf.', 'map turns each list into its length.', 'Counting degrees straight from the edges works the same.', 'Degree counts for topological peeling.'),
      N(5, 'Creates queue, the leaves waiting to be removed.', 'Leaves are removed one at a time, in the order they appear.', 'An empty array used as a queue.', 'A stack works too; the order of peeling does not change the result.', 'The queue of Kahn-style peeling.'),
      N(7, 'Declares head, the index of the next item to process.', 'Reading by index avoids the slow shift().', 'Starts at 0, the front of the queue.', 'queue.shift() reads better but costs O(n).', 'An array used as a queue.'),
      N(14, 'Visits every node to find the first leaves.', 'Nodes with one neighbour start the peeling.', 'u runs from 0 to n − 1.', 'filter over deg would collect them in one line.', 'Seeding a peeling process.'),
      N(15, 'Checks whether u has exactly one neighbour.', 'A node with one neighbour is a dead end, never on a cycle.', 'deg[u] === 1 compares the count.', 'Degree 0 cannot happen: the graph is connected.', 'Spotting leaves.'),
      N(16, 'Queues u for removal.', 'It is a leaf hanging off the rest of the graph.', 'push appends u to the queue.', 'Removing it at once here would change degrees mid-scan.', 'Seeding a peeling process.'),
      N(19, 'Keeps removing while leaves are waiting.', 'When no leaf is left, only the cycle remains.', 'head < queue.length means unread entries remain.', 'Checking queue.length > 0 is the shift() form.', 'The main loop of leaf peeling.'),
      N(20, 'Takes the next leaf.', 'It is removed from the graph now.', 'queue[head] reads it without removing it from the array.', 'shift() removes it but costs more.', 'Dequeuing in a peeling process.'),
      N(21, 'Moves head past that leaf.', 'The next read must take the following leaf.', 'head++ moves the read position by one.', 'shift() would do this implicitly.', 'Advancing an index-based queue.'),
      N(22, 'Tries each neighbour of the removed leaf.', 'Each neighbour loses one edge.', 'for…of fills v with each neighbour.', 'Tracking only the one live neighbour would need a removed flag.', 'Updating degrees after a removal.'),
      N(23, 'Lowers the neighbour\'s degree by one.', 'The edge to the removed leaf is gone.', 'deg[v]-- subtracts one.', 'Already removed neighbours also drop, harmlessly, below 1.', 'Kahn-style degree updates.'),
      N(24, 'Checks whether the neighbour has just become a leaf.', 'Exactly 1 means it now hangs on by one edge; it gets queued once, at that moment.', 'deg[v] === 1 compares the count.', 'Testing <= 1 would queue removed nodes again.', 'Spotting new leaves.'),
      N(25, 'Queues the new leaf for removal.', 'It is no longer part of any cycle.', 'push appends v to the queue.', 'A recursive removal would do the same with deeper calls.', 'Continuing a peeling process.'),
      N(29, 'Fills dist: 0 for nodes still standing, -1 for removed ones.', 'Nodes never peeled keep degree 2 or more: they are exactly the cycle.', 'map turns each degree into 0 or -1.', 'A separate onCycle flag list plus a distance list says the same.', 'Turning a peeling result into a starting set.'),
      N(6, 'Creates wave, the queue of the outward search.', 'The search spreads from all cycle nodes at once.', 'An empty array used as a queue.', 'Reusing queue would also work but is harder to follow.', 'Multi-source breadth-first search.'),
      N(30, 'Visits every node to collect the cycle.', 'All cycle nodes start the search together.', 'u runs from 0 to n − 1.', 'filter over dist would collect them in one line.', 'Seeding a multi-source search.'),
      N(31, 'Checks whether u is on the cycle.', 'Only cycle nodes start at distance 0.', 'dist[u] === 0 marks a cycle node.', 'Reading deg[u] >= 2 is the same test.', 'Picking the sources.'),
      N(32, 'Queues the cycle node.', 'Its branches are explored from it.', 'push appends u to the queue.', 'Pushing in another order changes nothing in the distances.', 'Seeding a multi-source search.'),
      N(35, 'Moves head back to the front, for the new queue.', 'The outward search reads wave from index 0.', 'A plain assignment.', 'A second index variable would avoid the reuse.', 'Starting a queue.'),
      N(36, 'Keeps going while nodes are waiting.', 'When wave is used up, every node has its distance.', 'head < wave.length means unread entries remain.', 'Checking wave.length > 0 is the shift() form.', 'The main loop of breadth-first search.'),
      N(37, 'Takes the next node of the wave.', 'Nodes come out in order of distance from the cycle.', 'wave[head] reads it.', 'shift() removes it but costs more.', 'Dequeuing in breadth-first search.'),
      N(38, 'Moves head past that node.', 'The next read must take the following node.', 'head++ moves the read position by one.', 'shift() would do this implicitly.', 'Advancing an index-based queue.'),
      N(39, 'Tries each neighbour of u.', 'An unreached neighbour is one step further from the cycle.', 'for…of fills v with each neighbour.', 'Indexing the list with a counter works the same.', 'Expanding a node.'),
      N(40, 'Checks whether the neighbour has no distance yet.', 'The first time a node is reached is via its shortest route.', 'dist[v] === -1 means unreached.', 'A separate seen table would also work.', 'Avoiding revisits in breadth-first search.'),
      N(41, 'Gives the neighbour a distance one more than u.', 'It hangs one edge further from the cycle.', 'dist[u] + 1 is written into dist[v].', 'Since the rest is a forest, a depth-first walk would also give right distances.', 'Assigning levels in breadth-first search.'),
      N(42, 'Queues the neighbour.', 'Its own branch is explored later.', 'push appends v at the back.', 'Pushing to the front would break the distance order.', 'Growing a breadth-first search.'),
      N(46, 'Returns the distances, node 0 first.', 'Every node now has its distance to the cycle.', 'dist holds n numbers; cycle nodes are 0.', 'Returning the cycle as well would answer a bigger question.', 'The end of a multi-source search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Peeling removes each node at most once and looks at each edge twice; the outward search does the same. With n edges, both phases are linear, and the lists, degrees and queues take O(n).' },
  },
  teaching: {
    statement: 'A connected undirected graph has n nodes and exactly n edges, so it contains exactly one cycle. For every node, find the smallest number of edges you must walk from it to reach any node of that cycle. Nodes on the cycle have distance 0.',
    inputFormat: 'n: the number of nodes (numbered from 0). edges: exactly n pairs like 0-1, two-way, with no self-loops or repeats, forming a connected graph.',
    outputFormat: 'n numbers separated by commas: the distance to the cycle for node 0, node 1, and so on.',
    intuition: 'The graph is a cycle with trees hanging off it. Leaves of those trees can be shaved off again and again until only the cycle is left. Then distances grow outward from the cycle, one layer at a time.',
    bruteForce: 'Test each edge for lying on the cycle by removing it and checking reachability, then run a breadth-first search from every node to the nearest cycle node: O(n²).',
    optimal: 'Peel leaves with a queue (like Kahn\'s topological sort) to find the cycle, then run one breadth-first search from all cycle nodes together: O(n) time and memory.',
    edgeCases: ['The whole graph is the cycle: every answer is 0.', 'The smallest graph: a triangle of 3 nodes, all 0.', 'A long tail: distances count up 1, 2, 3 along it.', 'A disconnected graph or the wrong number of edges does not fit the promise and is refused.'],
    mistakes: ['Using a cycle-detection DFS that marks only part of the cycle, or nodes on the path into it.', 'Queuing a node again when its degree drops below 1 (test for exactly 1).', 'Running a separate search from every node (correct but O(n²)).', 'Treating the edges as one-way.'],
    hints: ['Which nodes can certainly not be on the cycle?', 'If you remove those, which new nodes become impossible?', 'Once you know the cycle, how do you get every distance in one search?'],
    interview: 'Note that n nodes, n edges and connected means exactly one cycle. Describe leaf peeling (topological sort on an undirected graph) to find the cycle, then multi-source BFS. A DFS that records the cycle via parent pointers is a fine alternative for finding it.',
  },
  examples: [
    { name: 'Triangle with a tail', raw: { n: '6', edges: '0-1, 1-2, 2-0, 2-3, 3-4, 4-5' }, why: 'A three-node cycle with a tail of three nodes: the tail counts 1, 2, 3.' },
    { name: 'Only a cycle', raw: { n: '4', edges: '0-1, 1-2, 2-3, 3-0' }, why: 'Every node is on the cycle, so nothing is peeled and every distance is 0.' },
    { name: 'Branches on two sides', raw: { n: '8', edges: '3-1, 1-5, 5-3, 0-1, 2-0, 4-5, 6-4, 7-4' }, why: 'Two trees hang off different cycle nodes; node 4 has two leaves of its own.' },
    { name: 'Smallest graph', raw: { n: '3', edges: '0-2, 2-1, 1-0' }, why: 'The smallest graph allowed: a triangle, all zeros.' },
  ],
  generate(rand) {
    const n = randInt(rand, 3, MAX_N);
    const perm = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = perm[i] ?? 0;
      perm[i] = perm[j] ?? 0;
      perm[j] = t;
    }
    const pairs: Edge[] = [];
    const has = (a: number, b: number): boolean => pairs.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
    for (let k = 1; k < n; k++) pairs.push([perm[k] ?? 0, perm[randInt(rand, 0, k - 1)] ?? 0]);
    let a = 0;
    let b = 0;
    do {
      a = randInt(rand, 0, n - 1);
      b = randInt(rand, 0, n - 1);
    } while (a === b || has(a, b));
    pairs.push([a, b]);
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = pairs[i] as Edge;
      pairs[i] = pairs[j] as Edge;
      pairs[j] = t;
    }
    return { n: S(n), edges: edgeText(pairs.map(([p, q]) => (rand() < 0.5 ? [p, q] : [q, p]) as Edge)) };
  },
});
