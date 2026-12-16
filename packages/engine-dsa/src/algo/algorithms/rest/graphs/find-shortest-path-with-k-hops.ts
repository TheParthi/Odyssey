import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
  readonly edges: Array<[number, number, number]>;
  readonly s: number;
  readonly d: number;
  readonly k: number;
}

const MAX_N = 6;
const MAX_EDGES = 8;
const MAX_W = 20;

const header = solveNote(
  'returns the smallest total weight of a walk from s to d when up to k of the edges on it may be crossed for free (a "hop"), or -1 if d cannot be reached',
  'n (nodes 0 to n - 1), edges (each [u, v, weight], usable both ways), s (start), d (destination) and k (free hops allowed)',
  'A plain function with arrays is enough; nothing needs a class.',
  'Routing where a limited number of legs can be skipped or paid for by a pass: free rides, teleports, toll waivers.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const dist = Array.isArray(v['dist']) ? (v['dist'] as unknown[]) : null;
  const best = Array.from({ length: input.n }, (_, i) => {
    const row = dist?.[i];
    if (!Array.isArray(row)) return null;
    const finite = row.filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
    return finite.length === 0 ? null : Math.min(...finite);
  });
  const onPath = Array.isArray(v['onPath']) ? (v['onPath'] as unknown[]) : [];
  const node = num(v['node']);
  const next = num(v['next']);
  const pq = Array.isArray(v['pq']) ? (v['pq'] as unknown[]) : null;
  const weights = Array.isArray(v['weights']) ? (v['weights'] as unknown[]) : [];
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([a, b, w]) => ({ u: a, v: b, w })),
    directed: false,
    current: node,
    settled: dist === null ? onPath.flatMap((f, i) => (f === true ? [i] : [])) : best.flatMap((x, i) => (x === null ? [] : [i])),
    frontier: pq === null ? weights.map((w) => `weight ${S(w)}`) : pq.map((p) => (Array.isArray(p) ? `node ${S(p[1])}, ${S(p[2])} hops used, cost ${S(p[0])}` : S(p))),
    frontierLabel: pq === null ? 'edge weights on the current path' : 'waiting (cost, node, hops used)',
    dist: best,
    edge: node !== null && next !== null ? [node, next] : null,
    treeEdges: [],
  };
}

export const findShortestPathWithKHops = problem<In, number>({
  id: 'find-shortest-path-with-k-hops',
  title: 'Find Shortest Path with K Hops',
  source: restCredit(664, 'Find Shortest Path with K Hops', [
    tufPage('find-shortest-path-with-k-hops', 'Find Shortest Path with K Hops'),
    doocs(2714, 'Find Shortest Path with K Hops'),
    leetcode('find-shortest-path-with-k-hops', 2714, 'Find Shortest Path with K Hops'),
  ]),
  family: 'graph',
  catalogueIds: ['t0664'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 2 to ${S(MAX_N)}. Nodes are numbered 0 to n - 1.` },
    { name: 'edges', label: 'Edges', hint: `One per line: "u v weight", weight 1 to ${S(MAX_W)}. Edges go both ways. 1 to ${S(MAX_EDGES)} of them, no repeats, no self-loops.`, multiline: true },
    { name: 's', label: 'Start s', hint: 'The node the walk starts from, 0 to n - 1.' },
    { name: 'd', label: 'Destination d', hint: 'The node to reach, 0 to n - 1, different from s.' },
    { name: 'k', label: 'Hops k', hint: 'How many edges may be crossed for free, 0 to n - 1.' },
  ],
  limits: `2–${S(MAX_N)} nodes, 1–${S(MAX_EDGES)} edges with weights 1–${S(MAX_W)}, 0 ≤ k < n. (The original allows 500 nodes, 10,000 edges and weights up to 1,000,000, and promises the graph is connected; here a cut-off destination is allowed and answers -1.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const edges = edgeList(raw['edges'], 'edges', n.input, { weighted: true, maxEdges: MAX_EDGES, maxW: MAX_W });
    if (!edges.ok) return edges;
    if (edges.input.length === 0) return err('edges', 'Enter at least one edge, like "0 1 5".');
    const seen = new Set<string>();
    for (const [i, e] of edges.input.entries()) {
      if (e.u === e.v) return err('edges', `Line ${S(i + 1)} joins node ${S(e.u)} to itself; self-loops are not allowed.`);
      if (e.w < 1) return err('edges', `Line ${S(i + 1)}: weights start at 1.`);
      const key = `${S(Math.min(e.u, e.v))}-${S(Math.max(e.u, e.v))}`;
      if (seen.has(key)) return err('edges', `Line ${S(i + 1)} repeats the edge between ${S(e.u)} and ${S(e.v)}; each pair may appear once.`);
      seen.add(key);
    }
    const s = intValue(raw['s'], 's', 0, n.input - 1);
    if (!s.ok) return s;
    const d = intValue(raw['d'], 'd', 0, n.input - 1);
    if (!d.ok) return d;
    if (d.input === s.input) return err('d', 'The destination must differ from the start.');
    const k = intValue(raw['k'], 'k', 0, n.input - 1);
    if (!k.ok) return k;
    return { ok: true, input: { n: n.input, edges: edges.input.map((e) => [e.u, e.v, e.w] as [number, number, number]), s: s.input, d: d.input, k: k.input } };
  },
  oracle({ n, edges, s, d, k }) {
    const D = Array.from({ length: n }, () => new Array<number>(k + 1).fill(Number.POSITIVE_INFINITY));
    (D[s] as number[])[0] = 0;
    let changed = true;
    while (changed) {
      changed = false;
      for (const [a, b, w] of edges) {
        for (const [x, y] of [[a, b], [b, a]] as const) {
          for (let h = 0; h <= k; h++) {
            const from = (D[x] as number[])[h] as number;
            const to = D[y] as number[];
            if (from + w < (to[h] as number)) {
              to[h] = from + w;
              changed = true;
            }
            if (h < k && from < (to[h + 1] as number)) {
              to[h + 1] = from;
              changed = true;
            }
          }
        }
      }
    }
    const end = Math.min(...(D[d] as number[]));
    return Number.isFinite(end) ? end : -1;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Every simple path, hop its heaviest edges',
    idea: 'Walk every path from s to d that never repeats a node. On one path the free hops save the most on its heaviest edges, so sort the path\'s weights from high to low, drop the first k, and add up the rest. Keep the smallest total.',
    watch: ['adj', 'onPath', 'node', 'next', 'w', 'weights', 'total', 'best'],
    listing: `function solve({ n, edges, s, d, k }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    adj[u].push([v, w]);
    adj[v].push([u, w]);
  }
  const onPath = new Array(n).fill(false);
  const weights = [];
  let best = -1;
  let total = 0;
  function explore(node) {
    if (node === d) {
      total = weights.slice().sort((x, y) => y - x).slice(k).reduce((sum, x) => sum + x, 0);
      if (best === -1 || total < best) {
        best = total;
      }
      return;
    }
    onPath[node] = true;
    for (const [next, w] of adj[node]) {
      if (!onPath[next]) {
        weights.push(w);
        explore(next);
        weights.pop();
      }
    }
    onPath[node] = false;
  }
  explore(s);
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates one empty neighbour list per node.', 'The search keeps asking which edges leave a node.', 'Array.from with a function makes n separate arrays.', 'A weight matrix would also work but wastes space when edges are few.', 'Turning an edge list into adjacency lists.'),
      N(3, 'Walks the edges in the order they were typed.', 'Each edge belongs in the lists of both of its ends.', 'Destructuring names the ends u and v and the weight w.', 'The order only changes the order of the search, not the answer.', 'Loading an undirected weighted graph.'),
      N(4, 'Records that from u you can reach v at weight w.', 'Extending a path needs both the neighbour and the weight.', 'push appends [v, w] to u\'s list.', 'Storing only v would lose the weight.', 'Weighted adjacency lists.'),
      N(5, 'Records the same edge from v back to u.', 'Edges can be crossed both ways.', 'The mirror of the line above.', 'A directed graph would leave this line out.', 'Undirected weighted links.'),
      N(7, 'Marks every node as not on the current path.', 'A path that repeats a node is never cheaper, so the search refuses repeats.', 'One false flag per node.', 'A Set works too; an array indexed by node is simpler.', 'Backtracking without loops.'),
      N(8, 'Starts the list of weights on the current path, empty.', 'At the destination the search needs every weight of the path to pick the hops.', 'Used as a stack: push going forward, pop when backing out.', 'Copying the list into each call would cost more.', 'Building and undoing a path.'),
      N(9, 'Starts best at -1, meaning "no path found yet".', 'If d is never reached, -1 is the answer.', 'The first path found replaces it thanks to the best === -1 test.', 'Infinity would need converting to -1 at the end.', 'Running minimum with a "none yet" marker.'),
      N(10, 'Prepares total, the cost of the path just completed.', 'Declared once outside the search so every step can show it.', 'Set each time a path reaches d.', 'A const inside the function would disappear between paths.', 'Scratch values in a recursive search.'),
      N(11, 'Defines explore, which tries every way to continue from node.', 'Recursion tries each next node and then undoes the choice.', 'Each call adds one node to the path; returning removes it.', 'An explicit stack would avoid recursion but hide the idea.', 'Depth-first search over simple paths.'),
      N(12, 'Checks whether the path has reached the destination.', 'A finished path can be priced now.', 'Compares node with d.', 'Going past d can never make this path cheaper.', 'Stopping rule of a path search.'),
      N(13, 'Prices the path with the k heaviest edges made free.', 'A free hop saves the most on the heaviest edge, so the hops go to the k largest weights.', 'Sort a copy high to low, skip the first k, add the rest.', 'Trying every choice of k edges gives the same number with far more work.', 'Spending a limited number of free passes where they save most.'),
      N(14, 'Checks whether this path beats the best so far.', 'Only a cheaper path should replace the answer.', 'best === -1 accepts the first path; otherwise total must be smaller.', 'Math.min would mishandle the -1 marker.', 'Running minimum.'),
      N(15, 'Records this path\'s cost as the new best.', 'It is the cheapest finished path so far.', 'A plain assignment of total.', 'Saving the path too would let you show it.', 'Updating a running minimum.'),
      N(17, 'Stops this branch of the search.', 'The path is complete; continuing from d is useless.', 'A bare return hands control back to the caller.', 'Not returning would count longer walks through d.', 'Leaving a recursive call at a goal.'),
      N(19, 'Marks node as part of the current path.', 'The search must not come back to it on this path.', 'Sets its flag to true.', 'Marking later would allow stepping straight back.', 'Entering a node in backtracking.'),
      N(20, 'Looks at each edge leaving node.', 'Each edge is a possible next step.', 'for...of gives the neighbour next and the weight w.', 'Sorting edges first only changes the search order.', 'Branching in depth-first search.'),
      N(21, 'Skips neighbours already on the path.', 'Revisiting a node adds weight and could loop forever.', 'Reads the neighbour\'s flag.', 'Allowing repeats would need another stopping rule.', 'Keeping a path simple.'),
      N(22, 'Adds this edge\'s weight to the path.', 'The edge is now on the path and may later be paid or hopped.', 'push appends w to the stack.', 'A running sum would lose which weights are largest.', 'Extending a path before recursing.'),
      N(23, 'Continues the path from the neighbour.', 'Every path that starts this way is tried inside this call.', 'A recursive call; it returns when they are all tried.', 'A manual stack does the same less readably.', 'The recursive step of depth-first search.'),
      N(24, 'Removes the weight after coming back.', 'The next edge tried from node must not carry it.', 'pop removes the last weight, the one just pushed.', 'Copying the list per call would avoid undoing at extra cost.', 'Undoing a choice in backtracking.'),
      N(27, 'Takes node off the current path.', 'Other paths may pass through it differently.', 'Resets its flag before returning.', 'Leaving it true would wrongly block later paths.', 'Leaving a node in backtracking.'),
      N(29, 'Starts the search at s with an empty path.', 'Every walk begins at s.', 'One call; it tries every simple path before returning.', 'Searching backwards from d gives the same totals.', 'Launching a recursive search.'),
      N(30, 'Returns the cheapest total, or -1 if d was never reached.', 'Every simple path has been priced.', 'best stays -1 only when d is cut off from s.', 'Returning the path would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(P · L log L)', space: 'O(n + m)', reason: 'P simple paths (exponential in the worst case), each sorted over its L ≤ n - 1 weights; adjacency lists take O(n + m) and the path stack O(n).' },
  },
  optimal: {
    name: 'Dijkstra on (node, hops used)',
    idea: 'Describe where you are by the node and how many free hops you have spent. Crossing an edge normally adds its weight and keeps the hop count; hopping adds nothing but spends one hop. All moves cost zero or more, so Dijkstra on these (node, hops) states finds the cheapest arrival at d.',
    watch: ['adj', 'dist', 'pq', 'cost', 'node', 'hops', 'next', 'w'],
    listing: `function solve({ n, edges, s, d, k }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    adj[u].push([v, w]);
    adj[v].push([u, w]);
  }
  const dist = Array.from({ length: n }, () => new Array(k + 1).fill(Infinity));
  dist[s][0] = 0;
  const pq = [[0, s, 0]];
  let cost = 0;
  let node = 0;
  let hops = 0;
  while (pq.length > 0) {
    pq.sort((x, y) => x[0] - y[0]);
    [cost, node, hops] = pq.shift();
    if (node === d) {
      return cost;
    }
    if (cost > dist[node][hops]) {
      continue;
    }
    for (const [next, w] of adj[node]) {
      if (cost + w < dist[next][hops]) {
        dist[next][hops] = cost + w;
        pq.push([cost + w, next, hops]);
      }
      if (hops < k && cost < dist[next][hops + 1]) {
        dist[next][hops + 1] = cost;
        pq.push([cost, next, hops + 1]);
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Creates one empty neighbour list per node.', 'Dijkstra repeatedly asks which edges leave a node.', 'Array.from with a function makes n separate arrays.', 'An n × n matrix costs n² space for a sparse graph.', 'Adjacency lists before a graph search.'),
      N(3, 'Walks the edges in the order they were typed.', 'Each edge goes into the lists of both ends.', 'Destructuring gives u, v and the weight w.', 'Order only affects ties, never the answer.', 'Loading a weighted graph.'),
      N(4, 'Records that from u you can reach v at weight w.', 'Relaxing a node\'s edges needs the neighbour and the weight.', 'push appends [v, w] to u\'s list.', 'An object { to, w } reads better but is longer in the listing.', 'Weighted adjacency lists.'),
      N(5, 'Records the same edge from v back to u.', 'Edges are two-way.', 'The mirror of the line above.', 'A directed graph would skip it.', 'Undirected weighted links.'),
      N(7, 'Makes a cost table: one row per node, one column per number of hops used.', 'Reaching a node with 0 hops spent and with 1 spent are different situations; both must be kept.', 'Every entry starts at Infinity, "not reached".', 'One cost per node would forget that a dearer arrival may still have hops left.', 'Shortest paths with a limited resource.'),
      N(8, 'Sets the start: node s with no hops spent costs 0.', 'The walk starts there for free.', 'One assignment into the table.', 'Nothing else is reachable yet.', 'The source of every Dijkstra run.'),
      N(9, 'Puts the start state in the waiting list as [cost, node, hops].', 'Dijkstra always expands the cheapest waiting state next.', 'An array of triples, sorted by cost before each pick.', 'A binary heap picks in O(log size); sorting a tiny list is easier to follow.', 'The priority queue of Dijkstra.'),
      N(10, 'Prepares cost, the price of the state being expanded.', 'Declared before the loop so each step can show it.', 'Filled from the queue each pass.', 'A const inside the loop would hide it between passes.', 'Loop variables of a graph search.'),
      N(11, 'Prepares node, the node being expanded.', 'Declared before the loop so each step can show it.', 'Filled from the queue each pass.', 'Same reason as cost.', 'Loop variables of a graph search.'),
      N(12, 'Prepares hops, the free hops already spent at that state.', 'With node it names the state being expanded.', 'Filled from the queue each pass.', 'Same reason as cost.', 'Loop variables of a search over states.'),
      N(13, 'Keeps going while some state is waiting.', 'An empty queue means every reachable state was expanded.', 'Checks the queue length before each pass.', 'A fixed number of passes would not know when to stop.', 'The main loop of Dijkstra.'),
      N(14, 'Orders the waiting states from cheapest to dearest.', 'The cheapest waiting state cannot get any cheaper, so it is safe to expand.', 'sort by the first number of each triple.', 'A heap does this in O(log size); sorting keeps the listing short.', 'Picking the next state in Dijkstra.'),
      N(15, 'Takes the cheapest state off the queue.', 'It is the one to expand now.', 'shift removes the first triple; destructuring fills cost, node and hops.', 'pop on a reverse-sorted list is faster but less obvious.', 'Popping the minimum of a priority queue.'),
      N(16, 'Checks whether the cheapest state is at the destination.', 'States leave the queue in cost order, so the first time d appears its cost is the answer.', 'Compares node with d, whatever hops were used.', 'Running until the queue empties also works with extra work.', 'Early exit in single-target Dijkstra.'),
      N(17, 'Returns the cost of reaching d.', 'No waiting state is cheaper, so no cheaper arrival exists.', 'Returns cost straight away.', 'Taking the minimum of d\'s row at the end gives the same number.', 'The answer of a single-target search.'),
      N(19, 'Checks whether this queue entry is out of date.', 'A cheaper cost for the same state may have been found after it was queued.', 'Compares cost with the best known cost of (node, hops).', 'Without it the stale entry would be expanded again: correct but wasteful.', 'Lazy deletion in a priority queue.'),
      N(20, 'Skips the out-of-date entry.', 'Its state was already expanded more cheaply.', 'continue starts the next pass of the while loop.', 'Deleting old entries when improving would need a searchable heap.', 'Lazy deletion in Dijkstra.'),
      N(22, 'Looks at each edge leaving node.', 'Each edge gives two moves: pay its weight, or hop it for free.', 'for...of gives the neighbour next and the weight w.', 'Order does not affect the final answer.', 'Relaxing edges in Dijkstra.'),
      N(23, 'Checks whether paying for the edge improves next at the same hop count.', 'Only an improvement is worth recording and queueing.', 'Compares cost + w with the best known cost of (next, hops).', 'Queueing every move unchecked would flood the queue.', 'Edge relaxation.'),
      N(24, 'Records the cheaper paid cost for (next, hops).', 'It is the best known way to stand at next having spent this many hops.', 'Writes into the table.', 'Nothing simpler keeps the table right.', 'Edge relaxation.'),
      N(25, 'Queues (next, hops) at its new cost.', 'It must be expanded later in cost order.', 'push adds the triple; the next sort places it.', 'Updating an entry in place would need its position.', 'Feeding a priority queue.'),
      N(27, 'Checks whether a hop is left and hopping improves next with one more hop spent.', 'A hop moves to the next column of the table, so it is a separate choice.', 'The cost stays the same; hops must stay below k.', 'Spending hops on the first edges greedily can waste them on light edges.', 'Branching on a limited resource.'),
      N(28, 'Records the free arrival at (next, hops + 1).', 'It is the best known way to stand at next having spent one more hop.', 'Writes the unchanged cost into the next column.', 'Nothing simpler keeps the table right.', 'Relaxation in a layered graph.'),
      N(29, 'Queues (next, hops + 1) at the same cost.', 'It must be expanded later in cost order.', 'push adds the triple with no weight added.', 'A 0-1 BFS would need every weight to be 0 or 1, which they are not.', 'Feeding a priority queue.'),
      N(33, 'Returns -1: the destination never left the queue.', 'The queue emptied, so no path joins s to d.', 'A constant reached only when d is cut off.', 'A connectivity check first would add a second search.', 'The "unreachable" answer.'),
    ],
    complexity: { time: 'O(k · m · log(k · m))', space: 'O(k · (n + m))', reason: 'There are (k + 1) copies of every node; each edge is relaxed twice per copy, and with a heap each push or pop costs a log factor. The table holds n · (k + 1) costs.' },
  },
  teaching: {
    statement: 'You are given an undirected graph with n nodes, numbered 0 to n - 1, where every edge has a positive weight. You want to walk from node s to node d. Along the way you may "hop" over up to k edges: a hopped edge is crossed for free. Find the smallest total weight you must pay, or -1 if d cannot be reached from s.',
    inputFormat: 'n: number of nodes. edges: lines "u v weight". s and d: start and destination (different nodes). k: how many edges may be hopped.',
    outputFormat: 'One whole number: the least total weight paid on the way from s to d, or -1 if there is no way to get there.',
    intuition: 'Your position alone does not tell you how cheaply you can finish: the hops left matter too. Make (node, hops used) the state. A normal move keeps the hop count and adds the weight; a hop adds 1 to the count and costs nothing. All costs are non-negative, so it is a shortest-path problem Dijkstra can solve.',
    bruteForce: 'Try every simple path from s to d; on each, make the k heaviest edges free and sum the rest. The number of paths can grow exponentially.',
    optimal: 'Dijkstra over (node, hops used) with k + 1 layers of the graph: about O(k · m log(k · m)) with a heap.',
    edgeCases: ['k = 0: plain Dijkstra.', 'k at least the number of edges on some path: the answer is 0.', 'Destination cut off from the start: -1 (the original promises a connected graph; this version allows it).', 'A cheap detour that beats a direct heavy edge once that edge is hopped.'],
    mistakes: ['Keeping one best cost per node: a dearer arrival with hops left can still win.', 'Hopping the first edges greedily instead of the heaviest ones on the path.', 'Letting the hop count exceed k.', 'Using BFS: the weights are not all equal.'],
    hints: ['Besides the node, what else decides how cheap the rest of the walk will be?', 'Picture k + 1 copies of the graph. Where does a hop take you?', 'All costs are zero or positive; which shortest-path algorithm fits?'],
    interview: 'State the layered graph: (node, hops used) with a paid edge staying in its layer and a hop going to the next layer at cost 0. Then Dijkstra with lazy deletion and an early exit at d. Note this is the same pattern as "cheapest route with k discounts" or "k stops".',
  },
  examples: [
    { name: 'Hop the heavy edge', raw: { n: '5', edges: '0 1 4\n1 4 6\n0 2 2\n2 3 9\n3 4 1\n1 3 7', s: '0', d: '4', k: '1' }, why: 'Without a hop 0-1-4 costs 10; hopping the 9 on 0-2-3-4 leaves 2 + 1 = 3, which wins.' },
    { name: 'No hops, detour wins', raw: { n: '4', edges: '0 2 10\n0 1 1\n1 2 1\n2 3 9', s: '0', d: '3', k: '0' }, why: 'Node 2 is queued at 10, then improved to 2 through node 1; the old entry comes off the queue out of date and is skipped. Answer 11.' },
    { name: 'Destination cut off', raw: { n: '4', edges: '0 1 3\n2 3 4', s: '0', d: '3', k: '2' }, why: 'No path joins 0 and 3, so the answer is -1.' },
    { name: 'Enough hops for everything', raw: { n: '3', edges: '0 1 5\n1 2 8', s: '2', d: '0', k: '2' }, why: 'The only path has two edges and k = 2, so both are free: 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const pairs: Array<[number, number]> = [];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) pairs.push(rand() < 0.5 ? [a, b] : [b, a]);
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = pairs[i] as [number, number];
      pairs[i] = pairs[j] as [number, number];
      pairs[j] = t;
    }
    const m = randInt(rand, 1, Math.min(MAX_EDGES, pairs.length));
    const lines = pairs.slice(0, m).map(([a, b]) => `${S(a)} ${S(b)} ${S(randInt(rand, 1, MAX_W))}`);
    const s = randInt(rand, 0, n - 1);
    let d = randInt(rand, 0, n - 2);
    if (d >= s) d += 1;
    return { n: S(n), edges: lines.join('\n'), s: S(s), d: S(d), k: S(randInt(rand, 0, n - 1)) };
  },
});
